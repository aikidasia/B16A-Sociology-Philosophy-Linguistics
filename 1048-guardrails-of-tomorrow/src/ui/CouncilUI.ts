import EventEmitter from 'eventemitter3';
import { ADVISORS, METER_META, POLICY_BRIEFS } from '../data/briefs';
import { DEBATE_SCENARIOS } from '../data/debates';
import { escapeHtml, findGlossaryEntry, GLOSSARY_ENTRIES, linkGlossaryTerms } from '../data/glossary';
import type {
  AdvisorId,
  DebateScenario,
  DecisionRecord,
  GameScreen,
  LifetimeRecords,
  MeterKey,
  MeterState,
  PolicyBrief,
  SavedRunState,
} from '../types';

const METER_KEYS: MeterKey[] = ['innovation', 'rights', 'equity', 'safety'];
const HEALTHY_MIN = 25;
const HEALTHY_MAX = 85;
const DEBATE_ROUND_SECONDS = 15;

interface TutorialStep {
  eyebrow: string;
  title: string;
  body: string;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    eyebrow: 'Onboarding • Step 1 of 4',
    title: 'Welcome, Council Chair!',
    body: 'Technology moves faster than laws. Across 5 emerging-tech policy briefs, you will craft practical guardrails—protecting human dignity without blocking life-saving innovation.',
  },
  {
    eyebrow: 'Onboarding • Step 2 of 4',
    title: 'Watch the Four Ethical Balance Meters',
    body: 'At the top of your screen are 4 synchronized meters: Innovation Speed, Individual Rights, Equity, and Safety. Keep all four inside the dashed 25%–85% Healthy Zone.',
  },
  {
    eyebrow: 'Onboarding • Step 3 of 4',
    title: 'Consult Advisors & Preview Trade-Offs',
    body: 'Tap any of the 4 multidisciplinary advisors to hear their perspective. Hover or tap a Policy Clause to preview how it shifts all four meters before you ratify. Tap any dotted blue word for a Plain-Language Definition!',
  },
  {
    eyebrow: 'Onboarding • Step 4 of 4',
    title: 'Civic Tools & Town Hall Debates',
    body: 'Each brief unlocks a realistic governance tool (like Consent Checklists and Impact Assessments). If any meter drifts outside 25%–85%, an Emergency Town Hall Debate begins—use the timed Response Wheel to calm citizens and restore balance!',
  },
];

export interface CouncilEvents {
  metersChanged: [MeterState];
  advisorSelected: [AdvisorId];
  alertModeChanged: [boolean];
  gavelPulse: [number];
  sfx: ['click' | 'meter_up' | 'meter_down' | 'gavel' | 'alert' | 'chime' | 'tick' | 'ratify'];
  bgmMode: ['council' | 'debate'];
  unlockAudio: ['council' | 'debate'];
  toggleMute: [];
  saveCheckpoint: [SavedRunState];
  clearSave: [];
  recordLifetime: [LifetimeRecords];
}

export class CouncilUI extends EventEmitter<CouncilEvents> {
  private root: HTMLElement;
  private screen: GameScreen = 'title';
  private briefIndex = 0;
  private meters: MeterState = { innovation: 55, rights: 55, equity: 55, safety: 55 };
  private publicTrust = 75;
  private score = 0;
  private decisions: DecisionRecord[] = [];
  private seenWizards = new Set<string>();
  private midtermDone = false;
  private tutorialCompleted = false;
  private tutorialStep = 0;

  private activeAdvisor: AdvisorId = 'ethicist';
  private selectedClauseId: string | null = null;
  private hoveredClauseId: string | null = null;
  private selectedToolIds = new Set<string>();

  // Debate state
  private activeDebate: DebateScenario | null = null;
  private debateRoundIndex = 0;
  private debateTimeLeft = DEBATE_ROUND_SECONDS;
  private debateLocked = false;
  private debateFeedback = '';
  private lastTickWhole = DEBATE_ROUND_SECONDS;

  // Modal state
  private wizardQueue: Array<{ eyebrow: string; title: string; body: string }> = [];
  private activeWizard: { eyebrow: string; title: string; body: string } | null = null;
  private glossaryOpen = false;
  private focusedGlossaryTerm: string | null = null;

  // Persistence
  private savedRun: SavedRunState | null = null;
  private lifetime: LifetimeRecords = { bestScore: 0, bestRating: 'None Yet', completedTerms: 0 };
  private isMuted = false;
  private paused = false;

  // Cached DOM refs
  private hudTop!: HTMLElement;
  private titleOverlay!: HTMLElement;
  private briefShell!: HTMLElement;
  private debateOverlay!: HTMLElement;
  private modalBackdrop!: HTMLElement;
  private toastBanner!: HTMLElement;
  private toastTimer: number | null = null;

  constructor(root: HTMLElement) {
    super();
    this.root = root;
    for (const adv of ADVISORS) {
      const img = new Image();
      img.src = adv.imagePath;
    }
    this.buildShellDOM();
    this.bindGlobalKeys();
    this.renderAll();
  }

  public hydratePersistence(saved: SavedRunState | null, lifetime: LifetimeRecords, muted: boolean): void {
    this.savedRun = saved && saved.briefIndex < POLICY_BRIEFS.length ? saved : null;
    this.lifetime = lifetime;
    this.isMuted = muted;
    this.renderTitle();
    this.renderHudTop();
  }

  public setMutedState(muted: boolean): void {
    this.isMuted = muted;
    this.renderHudTop();
    this.renderTitle();
  }

  public getScreen(): GameScreen {
    return this.screen;
  }

  public getPublicState() {
    const inHealthyZone = METER_KEYS.every(
      (k) => this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX,
    );
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.publicTrust / 25)),
      briefIndex: this.briefIndex,
      meters: { ...this.meters },
      publicTrust: this.publicTrust,
      inHealthyZone,
      player: {
        chairName: 'Council Chair',
        decisionsMade: this.decisions.length,
      },
    };
  }

  public getSnapshotForSave(): SavedRunState {
    return {
      schemaVersion: 1,
      briefIndex: this.briefIndex,
      meters: { ...this.meters },
      publicTrust: this.publicTrust,
      score: this.score,
      decisions: [...this.decisions],
      seenWizards: Array.from(this.seenWizards),
      midtermDone: this.midtermDone,
      tutorialCompleted: this.tutorialCompleted,
    };
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  /**
   * Advances real-time debate timer (called from rAF loop and window.game.sim).
   */
  public tick(dtSeconds: number): void {
    if (this.paused) return;
    if (this.screen !== 'debate' || !this.activeDebate || this.debateLocked || this.activeWizard || this.glossaryOpen) {
      return;
    }

    this.debateTimeLeft = Math.max(0, this.debateTimeLeft - dtSeconds);
    const whole = Math.ceil(this.debateTimeLeft);
    if (whole !== this.lastTickWhole && whole > 0 && whole <= 5) {
      this.lastTickWhole = whole;
      this.emit('sfx', 'tick');
    }
    this.updateDebateTimerDOM();

    if (this.debateTimeLeft <= 0) {
      this.handleDebateTimeout();
    }
  }

  public startNewGame(skipTutorial = false): void {
    this.emit('unlockAudio', 'council');
    this.emit('sfx', 'gavel');
    this.emit('clearSave');
    this.savedRun = null;

    this.briefIndex = 0;
    this.meters = { innovation: 55, rights: 55, equity: 55, safety: 55 };
    this.publicTrust = 75;
    this.score = 0;
    this.decisions = [];
    this.seenWizards.clear();
    this.midtermDone = false;
    this.selectedClauseId = null;
    this.hoveredClauseId = null;
    this.selectedToolIds.clear();
    this.activeAdvisor = 'ethicist';
    this.activeDebate = null;
    this.activeWizard = null;
    this.wizardQueue = [];
    this.glossaryOpen = false;

    this.emit('metersChanged', { ...this.meters });
    this.emit('advisorSelected', this.activeAdvisor);
    this.emit('alertModeChanged', false);
    this.emit('gavelPulse', 0xe6c16c);

    if (!skipTutorial) {
      this.screen = 'tutorial';
      this.tutorialStep = 0;
    } else {
      this.tutorialCompleted = true;
      this.screen = 'playing';
      this.queueBriefWizardIfNeeded();
    }
    this.renderAll();
  }

  public continueSavedGame(): void {
    if (!this.savedRun) {
      this.startNewGame(false);
      return;
    }
    this.emit('unlockAudio', 'council');
    this.emit('sfx', 'gavel');

    this.briefIndex = Math.min(this.savedRun.briefIndex, POLICY_BRIEFS.length - 1);
    this.meters = { ...this.savedRun.meters };
    this.publicTrust = this.savedRun.publicTrust;
    this.score = this.savedRun.score;
    this.decisions = [...this.savedRun.decisions];
    this.seenWizards = new Set(this.savedRun.seenWizards);
    this.midtermDone = this.savedRun.midtermDone;
    this.tutorialCompleted = true;
    this.selectedClauseId = null;
    this.hoveredClauseId = null;
    this.selectedToolIds.clear();
    this.activeAdvisor = 'ethicist';
    this.screen = 'playing';

    this.emit('metersChanged', { ...this.meters });
    this.emit('advisorSelected', this.activeAdvisor);
    this.emit('alertModeChanged', false);
    this.renderAll();
  }

  public triggerEmergencyDebate(key: MeterKey | 'midterm'): void {
    const scenario = DEBATE_SCENARIOS[key];
    this.activeDebate = scenario;
    this.debateRoundIndex = 0;
    this.debateTimeLeft = DEBATE_ROUND_SECONDS;
    this.lastTickWhole = DEBATE_ROUND_SECONDS;
    this.debateLocked = false;
    this.debateFeedback = '';
    this.screen = 'debate';

    this.emit('alertModeChanged', true);
    this.emit('bgmMode', 'debate');
    this.emit('sfx', 'alert');
    this.emit('gavelPulse', 0xf87171);

    if (!this.seenWizards.has('debate_intro')) {
      this.seenWizards.add('debate_intro');
      this.enqueueWizard({
        eyebrow: 'New System • Real-Time Town Hall',
        title: 'Emergency Town Hall & Response Wheel',
        body: 'Citizens have gathered to challenge your council! Read each speaker’s concern and pick a balanced response on the Timed Response Wheel (or press keys 1–4) before the clock runs out to restore Public Trust and stabilize your meters.',
      });
    }

    this.renderAll();
  }

  private buildShellDOM(): void {
    this.root.innerHTML = `
      <header class="hud-top interactive" id="hud-top"></header>
      <main class="stage-workspace">
        <section class="brief-shell interactive" id="brief-shell"></section>
      </main>
      <div class="title-overlay interactive" id="title-overlay"></div>
      <div class="debate-overlay interactive" id="debate-overlay"></div>
      <div class="modal-backdrop interactive" id="modal-backdrop"></div>
      <div class="toast-banner" id="toast-banner"></div>
    `;

    this.hudTop = this.root.querySelector('#hud-top')!;
    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.briefShell = this.root.querySelector('#brief-shell')!;
    this.debateOverlay = this.root.querySelector('#debate-overlay')!;
    this.modalBackdrop = this.root.querySelector('#modal-backdrop')!;
    this.toastBanner = this.root.querySelector('#toast-banner')!;

    // Delegated click handler for inline plain-language glossary terms anywhere in #ui-root
    this.root.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement | null;
      const termBtn = target?.closest('.term-link') as HTMLElement | null;
      if (termBtn && termBtn.dataset.term) {
        ev.stopPropagation();
        this.openGlossary(termBtn.dataset.term);
      }
    });
  }

  private bindGlobalKeys(): void {
    window.addEventListener('keydown', (ev) => {
      if (this.glossaryOpen && ev.key === 'Escape') {
        this.closeGlossary();
        return;
      }
      if (this.screen === 'tutorial' && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        if (this.tutorialStep >= TUTORIAL_STEPS.length - 1) {
          this.tutorialCompleted = true;
          this.screen = 'playing';
          this.queueBriefWizardIfNeeded();
          this.renderAll();
        } else {
          this.tutorialStep += 1;
          this.renderModal();
        }
        return;
      }
      if (this.activeWizard && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        this.activeWizard = this.wizardQueue.shift() ?? null;
        this.renderAll();
        return;
      }
      if (this.screen === 'playing' && !this.glossaryOpen && !this.activeWizard) {
        const brief = POLICY_BRIEFS[this.briefIndex];
        if (brief) {
          const idx = parseInt(ev.key, 10) - 1;
          if (idx >= 0 && idx < brief.clauses.length) {
            this.selectedClauseId = brief.clauses[idx].id;
            this.emit('sfx', 'click');
            this.renderHudTop();
            this.renderBrief();
            return;
          }
          if ((ev.key === 'Enter' || ev.key === ' ') && this.selectedClauseId) {
            ev.preventDefault();
            this.ratifyCurrentBrief();
            return;
          }
          if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
            const cur = brief.clauses.findIndex((c) => c.id === this.selectedClauseId);
            const next = (cur + 1) % brief.clauses.length;
            this.selectedClauseId = brief.clauses[next].id;
            this.emit('sfx', 'click');
            this.renderHudTop();
            this.renderBrief();
            return;
          }
          if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
            const cur = brief.clauses.findIndex((c) => c.id === this.selectedClauseId);
            const prev = cur <= 0 ? brief.clauses.length - 1 : cur - 1;
            this.selectedClauseId = brief.clauses[prev].id;
            this.emit('sfx', 'click');
            this.renderHudTop();
            this.renderBrief();
            return;
          }
        }
      }
      if (this.screen === 'debate' && !this.debateLocked && !this.activeWizard && !this.glossaryOpen) {
        const idx = parseInt(ev.key, 10) - 1;
        if (idx >= 0 && idx < 4) {
          this.chooseDebateOption(idx);
        }
      }
    });
  }

  private showToast(msg: string): void {
    this.toastBanner.textContent = msg;
    this.toastBanner.classList.add('show');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('show');
      this.toastTimer = null;
    }, 2400);
  }

  private enqueueWizard(w: { eyebrow: string; title: string; body: string }): void {
    if (!this.activeWizard) {
      this.activeWizard = w;
    } else {
      this.wizardQueue.push(w);
    }
  }

  private queueBriefWizardIfNeeded(): void {
    const brief = POLICY_BRIEFS[this.briefIndex];
    if (!brief) return;
    const key = `tool_${brief.civicTool.id}`;
    if (!this.seenWizards.has(key)) {
      this.seenWizards.add(key);
      this.enqueueWizard({
        eyebrow: `Civic Governance Tool • Brief ${brief.number}`,
        title: brief.civicTool.wizardTitle,
        body: brief.civicTool.wizardBody,
      });
    }
  }

  private getCurrentPreviewDeltas(): MeterState {
    const deltas: MeterState = { innovation: 0, rights: 0, equity: 0, safety: 0 };
    if (this.screen !== 'playing') return deltas;
    const brief = POLICY_BRIEFS[this.briefIndex];
    if (!brief) return deltas;

    const previewClauseId = this.hoveredClauseId ?? this.selectedClauseId;
    if (previewClauseId) {
      const clause = brief.clauses.find((c) => c.id === previewClauseId);
      if (clause) {
        for (const k of METER_KEYS) deltas[k] += clause.deltas[k];
      }
    }

    for (const opt of brief.civicTool.options) {
      if (this.selectedToolIds.has(opt.id)) {
        for (const k of METER_KEYS) {
          deltas[k] += opt.deltas[k] ?? 0;
        }
      }
    }

    return deltas;
  }

  private renderAll(): void {
    this.renderTitle();
    this.renderHudTop();
    this.renderBrief();
    this.renderDebate();
    this.renderModal();
  }

  private renderTitle(): void {
    if (this.screen !== 'title') {
      this.titleOverlay.classList.add('hidden');
      return;
    }
    this.titleOverlay.classList.remove('hidden');

    const continueBtn = this.savedRun
      ? `<button type="button" class="btn-secondary" id="btn-continue">Continue Brief ${this.savedRun.briefIndex + 1}/5</button>`
      : '';
    const recordLine =
      this.lifetime.completedTerms > 0
        ? `<div class="pillar-tag" style="color: var(--gold); border-color: rgba(230,193,108,0.45);">Best Rating: ${escapeHtml(this.lifetime.bestRating)} (${this.lifetime.bestScore} pts)</div>`
        : '';

    this.titleOverlay.innerHTML = `
      <div class="title-card">
        <img class="title-seal" src="assets/sprites/council_seal.png" alt="Council Seal" />
        <div class="title-eyebrow">Ethical Tech &amp; Bioethics Advisory Council</div>
        <h1 class="title-heading">Guardrails of Tomorrow</h1>
        <p class="title-sub">
          Technology races ahead of laws. Chair a multidisciplinary advisory council to craft practical guardrails across 5 emerging-tech policy briefs—protecting human dignity without blocking life-saving innovation.
        </p>
        <div class="title-pillars">
          <span class="pillar-tag" style="color: var(--innovation);">Innovation Speed</span>
          <span class="pillar-tag" style="color: var(--rights);">Individual Rights</span>
          <span class="pillar-tag" style="color: var(--equity);">Equity</span>
          <span class="pillar-tag" style="color: var(--safety);">Safety</span>
          ${recordLine}
        </div>
        <div class="title-cta-row">
          <button type="button" class="btn-primary" id="btn-start">Start Council Session</button>
          ${continueBtn}
          <button type="button" class="btn-mini" id="btn-title-mute" aria-label="Toggle Audio">${this.isMuted ? '🔇 Muted' : '🔊 Audio On'}</button>
        </div>
      </div>
    `;

    this.titleOverlay.querySelector('#btn-start')?.addEventListener('click', () => {
      this.startNewGame(false);
    });
    this.titleOverlay.querySelector('#btn-continue')?.addEventListener('click', () => {
      this.continueSavedGame();
    });
    this.titleOverlay.querySelector('#btn-title-mute')?.addEventListener('click', () => {
      this.emit('toggleMute');
    });
  }

  private renderHudTop(): void {
    const showHud = this.screen !== 'title';
    this.hudTop.classList.toggle('visible', showHud);
    if (!showHud) return;

    const deltas = this.getCurrentPreviewDeltas();
    const briefNum = Math.min(this.briefIndex + 1, POLICY_BRIEFS.length);

    const meterCardsHtml = METER_KEYS.map((key) => {
      const meta = METER_META[key];
      const val = Math.round(this.meters[key]);
      const d = deltas[key];
      const projected = Math.max(0, Math.min(100, val + d));
      const isOut = val < HEALTHY_MIN || val > HEALTHY_MAX;

      const deltaClass = d > 0 ? 'pos show' : d < 0 ? 'neg show' : '';
      const deltaText = d > 0 ? `+${d}` : d < 0 ? `${d}` : '';

      // Preview bar segment
      const prevLeft = Math.min(val, projected);
      const prevWidth = Math.abs(projected - val);
      const prevColor = d >= 0 ? '#6ee7b7' : '#f87171';
      const prevShow = d !== 0 ? 'show' : '';

      return `
        <div class="meter-card ${isOut ? 'alert' : ''}" title="${escapeHtml(meta.desc)} (Healthy Zone: 25%–85%)">
          <div class="meter-header">
            <span class="meter-label">
              <span class="meter-dot" style="background:${meta.color};"></span>
              ${escapeHtml(meta.label)}
            </span>
            <span class="meter-val-wrap">
              <span>${val}%</span>
              <span class="meter-delta ${deltaClass}">${deltaText}</span>
            </span>
          </div>
          <div class="meter-track">
            <div class="meter-safe-zone" title="Healthy Zone: 25%–85%"></div>
            <div class="meter-fill" style="width:${val}%; background:${meta.color};"></div>
            <div class="meter-preview ${prevShow}" style="left:${prevLeft}%; width:${prevWidth}%; background:${prevColor};"></div>
          </div>
        </div>
      `;
    }).join('');

    this.hudTop.innerHTML = `
      <div class="hud-meta-row">
        <div class="hud-brand">
          <span>⚖️ Guardrails of Tomorrow</span>
          <span class="hud-pill">Brief ${briefNum} / ${POLICY_BRIEFS.length}</span>
          <span class="hud-pill">Trust: ${this.publicTrust}%</span>
          <span class="hud-pill" style="color: var(--text-muted);">Target: 25–85%</span>
        </div>
        <div class="hud-actions">
          <button type="button" class="btn-mini" id="btn-glossary">📖 Glossary</button>
          <button type="button" class="btn-mini" id="btn-mute">${this.isMuted ? '🔇' : '🔊'}</button>
        </div>
      </div>
      <div class="meters-grid">
        ${meterCardsHtml}
      </div>
    `;

    this.hudTop.querySelector('#btn-glossary')?.addEventListener('click', () => {
      this.openGlossary(null);
    });
    this.hudTop.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.emit('toggleMute');
    });
  }

  private renderBrief(): void {
    const show = this.screen === 'playing' && !this.activeWizard && !this.glossaryOpen;
    this.briefShell.classList.toggle('visible', show);
    if (!show) return;

    const brief: PolicyBrief | undefined = POLICY_BRIEFS[this.briefIndex];
    if (!brief) return;

    const advisorButtonsHtml = ADVISORS.map((adv) => {
      const isActive = adv.id === this.activeAdvisor;
      return `
        <button type="button" class="advisor-btn ${isActive ? 'active' : ''}" data-advisor="${adv.id}">
          <img class="advisor-avatar" src="${adv.imagePath}" alt="${escapeHtml(adv.name)}" />
          <div class="advisor-meta">
            <div class="advisor-name">${escapeHtml(adv.name)}</div>
            <div class="advisor-role">${escapeHtml(adv.role)}</div>
          </div>
        </button>
      `;
    }).join('');

    const activeAdvObj = ADVISORS.find((a) => a.id === this.activeAdvisor) ?? ADVISORS[0];
    const activeNoteHtml = linkGlossaryTerms(brief.advisorNotes[this.activeAdvisor]);

    const clausesHtml = brief.clauses
      .map((clause) => {
        const isSel = clause.id === this.selectedClauseId;
        const chips = METER_KEYS.map((k) => {
          const v = clause.deltas[k];
          if (v === 0) return '';
          const cls = v > 0 ? 'pos' : 'neg';
          const sign = v > 0 ? '+' : '';
          return `<span class="delta-chip ${cls}">${METER_META[k].short} ${sign}${v}</span>`;
        }).join('');
        return `
          <div role="button" tabindex="0" class="clause-card ${isSel ? 'selected' : ''}" data-clause="${clause.id}">
            <div>
              <div class="clause-title">${escapeHtml(clause.title)}</div>
              <div class="clause-desc">${linkGlossaryTerms(clause.description)}</div>
            </div>
            <div class="clause-badges">${chips}</div>
          </div>
        `;
      })
      .join('');

    const tool = brief.civicTool;
    const toolOptionsHtml = tool.options
      .map((opt) => {
        const active = this.selectedToolIds.has(opt.id);
        return `
          <button type="button" class="tool-toggle ${active ? 'active' : ''}" data-tool="${opt.id}">
            <span>${active ? '☑' : '☐'}</span>
            <span>${escapeHtml(opt.label)} <em style="color:var(--gold); font-style:normal;">(${escapeHtml(opt.hint)})</em></span>
          </button>
        `;
      })
      .join('');

    this.briefShell.innerHTML = `
      <div class="brief-top">
        <div>
          <div class="brief-kicker">${escapeHtml(brief.category)}</div>
          <h2 class="brief-title">${escapeHtml(brief.title)}</h2>
          <p class="brief-scenario">${linkGlossaryTerms(brief.scenario)}</p>
        </div>
      </div>

      <div class="advisors-bar">${advisorButtonsHtml}</div>
      <div class="advisor-quote">
        <strong>${escapeHtml(activeAdvObj.name)} (${escapeHtml(activeAdvObj.role)}):</strong>
        ${activeNoteHtml}
      </div>

      <div class="clauses-grid">${clausesHtml}</div>

      <div class="civic-tool-box">
        <div class="civic-tool-head">
          <span class="civic-tool-title">🛠️ ${escapeHtml(tool.name)}</span>
          <span class="civic-tool-sub">${escapeHtml(tool.prompt)} (${this.selectedToolIds.size}/${tool.maxSelections} selected)</span>
        </div>
        <div class="tool-options">${toolOptionsHtml}</div>
      </div>

      <div class="brief-footer">
        <span class="brief-hint">
          ${this.selectedClauseId ? 'Review the live meter preview above, then ratify your guardrail.' : 'Select a Policy Clause above to preview its trade-offs on all 4 meters.'}
        </span>
        <button type="button" class="btn-primary" id="btn-ratify" ${this.selectedClauseId ? '' : 'disabled'}>
          Ratify Policy Clause ⚖️
        </button>
      </div>
    `;

    // Bind advisor clicks
    this.briefShell.querySelectorAll<HTMLButtonElement>('[data-advisor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.advisor as AdvisorId;
        this.activeAdvisor = id;
        this.emit('advisorSelected', id);
        this.emit('sfx', 'chime');
        this.renderBrief();
      });
    });

    // Bind clause hover/focus/click
    this.briefShell.querySelectorAll<HTMLButtonElement>('[data-clause]').forEach((btn) => {
      const id = btn.dataset.clause!;
      btn.addEventListener('mouseenter', () => {
        this.hoveredClauseId = id;
        this.renderHudTop();
      });
      btn.addEventListener('mouseleave', () => {
        if (this.hoveredClauseId === id) {
          this.hoveredClauseId = null;
          this.renderHudTop();
        }
      });
      btn.addEventListener('focus', () => {
        this.hoveredClauseId = id;
        this.renderHudTop();
      });
      btn.addEventListener('click', (ev) => {
        if ((ev.target as HTMLElement)?.closest('.term-link')) return;
        this.selectedClauseId = id;
        this.emit('sfx', 'click');
        this.renderHudTop();
        this.renderBrief();
      });
    });

    // Bind civic tool toggles
    this.briefShell.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.tool!;
        if (this.selectedToolIds.has(id)) {
          this.selectedToolIds.delete(id);
        } else {
          if (tool.mode === 'single') {
            this.selectedToolIds.clear();
          } else if (this.selectedToolIds.size >= tool.maxSelections) {
            const first = this.selectedToolIds.values().next().value;
            if (first) this.selectedToolIds.delete(first);
          }
          this.selectedToolIds.add(id);
        }
        this.emit('sfx', 'click');
        this.renderHudTop();
        this.renderBrief();
      });
    });

    // Bind ratify button
    this.briefShell.querySelector('#btn-ratify')?.addEventListener('click', () => {
      this.ratifyCurrentBrief();
    });
  }

  private ratifyCurrentBrief(): void {
    const brief = POLICY_BRIEFS[this.briefIndex];
    if (!brief || !this.selectedClauseId) return;
    const clause = brief.clauses.find((c) => c.id === this.selectedClauseId);
    if (!clause) return;

    const deltas = this.getCurrentPreviewDeltas();
    const nextMeters: MeterState = {
      innovation: Math.max(0, Math.min(100, this.meters.innovation + deltas.innovation)),
      rights: Math.max(0, Math.min(100, this.meters.rights + deltas.rights)),
      equity: Math.max(0, Math.min(100, this.meters.equity + deltas.equity)),
      safety: Math.max(0, Math.min(100, this.meters.safety + deltas.safety)),
    };

    this.meters = nextMeters;

    // Score calculation: reward staying inside 25–85% healthy zone + civic tool adoption
    let healthyCount = 0;
    for (const k of METER_KEYS) {
      if (this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX) {
        healthyCount++;
      }
    }
    const briefScore = healthyCount * 45 + this.selectedToolIds.size * 20;
    this.score += briefScore;
    if (healthyCount === 4) {
      this.publicTrust = Math.min(100, this.publicTrust + 5);
    } else {
      this.publicTrust = Math.max(15, this.publicTrust - (4 - healthyCount) * 6);
    }

    const chosenTools = brief.civicTool.options
      .filter((o) => this.selectedToolIds.has(o.id))
      .map((o) => o.label);

    this.decisions.push({
      briefNumber: brief.number,
      briefTitle: brief.title,
      clauseTitle: clause.title,
      toolChoices: chosenTools,
      metersAfter: { ...this.meters },
    });

    this.emit('metersChanged', { ...this.meters });
    this.emit('sfx', 'gavel');
    this.emit('gavelPulse', healthyCount === 4 ? 0x34d399 : 0xfbbf24);
    this.showToast(`Brief ${brief.number} Ratified: ${clause.title}`);

    // Advance brief index
    this.briefIndex += 1;
    this.selectedClauseId = null;
    this.hoveredClauseId = null;
    this.selectedToolIds.clear();

    // Persist checkpoint
    if (this.briefIndex < POLICY_BRIEFS.length) {
      this.emit('saveCheckpoint', this.getSnapshotForSave());
    }

    // Check for out-of-range Emergency Review!
    const worstOut = this.findOutOfZoneMeter();
    if (worstOut) {
      this.triggerEmergencyDebate(worstOut);
      return;
    }

    // Mid-Term Public Town Hall after Brief 3 if no emergency debate happened yet
    if (this.briefIndex === 3 && !this.midtermDone) {
      this.midtermDone = true;
      this.triggerEmergencyDebate('midterm');
      return;
    }

    // Check if all 5 briefs complete
    if (this.briefIndex >= POLICY_BRIEFS.length) {
      this.finishTerm();
      return;
    }

    this.queueBriefWizardIfNeeded();
    this.renderAll();
  }

  private findOutOfZoneMeter(): MeterKey | null {
    let worstKey: MeterKey | null = null;
    let worstDist = 0;
    for (const k of METER_KEYS) {
      const v = this.meters[k];
      if (v < HEALTHY_MIN) {
        const d = HEALTHY_MIN - v;
        if (d > worstDist) {
          worstDist = d;
          worstKey = k;
        }
      } else if (v > HEALTHY_MAX) {
        const d = v - HEALTHY_MAX;
        if (d > worstDist) {
          worstDist = d;
          worstKey = k;
        }
      }
    }
    return worstKey;
  }

  private renderDebate(): void {
    const show = this.screen === 'debate' && !!this.activeDebate && !this.activeWizard && !this.glossaryOpen;
    this.debateOverlay.classList.toggle('visible', show);
    if (!show || !this.activeDebate) return;

    const round = this.activeDebate.rounds[this.debateRoundIndex];
    if (!round) return;

    const wheelBtnsHtml = round.options
      .map(
        (opt, idx) => `
          <button type="button" class="wheel-btn" data-wheel="${idx}" ${this.debateLocked ? 'disabled' : ''}>
            <span class="wheel-btn-tag">[${idx + 1}] ${escapeHtml(opt.stance)}</span>
            <span class="wheel-btn-text">${escapeHtml(opt.text)}</span>
          </button>
        `,
      )
      .join('');

    this.debateOverlay.innerHTML = `
      <div class="debate-card">
        <div class="debate-header">
          <span class="debate-badge">🚨 ${escapeHtml(this.activeDebate.title)}</span>
          <span class="trust-pill">Round ${this.debateRoundIndex + 1} / ${this.activeDebate.rounds.length} • Public Trust: ${this.publicTrust}%</span>
        </div>
        <div style="font-size:13px; color: var(--text-muted);">${escapeHtml(this.activeDebate.reason)}</div>
        <div class="citizen-box">
          <div class="citizen-speaker">${escapeHtml(round.speaker)} — ${escapeHtml(round.role)}</div>
          <div class="citizen-quote">${linkGlossaryTerms(round.concern)}</div>
        </div>
        <div class="wheel-layout">
          ${wheelBtnsHtml.split('</button>').slice(0, 2).join('</button>') + '</button>'}
          <div class="wheel-timer-center">
            <svg class="wheel-timer-svg" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="8"></circle>
              <circle id="wheel-timer-arc" cx="50" cy="50" r="42" fill="none" stroke="#e6c16c" stroke-width="8" stroke-linecap="round" stroke-dasharray="263.89" stroke-dashoffset="0"></circle>
            </svg>
            <div class="wheel-timer-text">
              <span id="wheel-timer-num">${Math.ceil(this.debateTimeLeft)}</span>
              <span class="wheel-timer-sub">SEC</span>
            </div>
          </div>
          ${wheelBtnsHtml.split('</button>').slice(2, 4).join('</button>') + '</button>'}
        </div>
        <div class="debate-feedback">${escapeHtml(this.debateFeedback)}</div>
      </div>
    `;

    this.updateDebateTimerDOM();

    this.debateOverlay.querySelectorAll<HTMLButtonElement>('[data-wheel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.wheel!, 10);
        this.chooseDebateOption(idx);
      });
    });
  }

  private updateDebateTimerDOM(): void {
    const arc = this.debateOverlay.querySelector('#wheel-timer-arc') as SVGCircleElement | null;
    const num = this.debateOverlay.querySelector('#wheel-timer-num');
    const ratio = Math.max(0, Math.min(1, this.debateTimeLeft / DEBATE_ROUND_SECONDS));
    const circumference = 263.89;
    if (arc) {
      arc.setAttribute('stroke-dashoffset', String(circumference * (1 - ratio)));
      arc.setAttribute('stroke', this.debateTimeLeft <= 5 ? '#f87171' : '#e6c16c');
    }
    if (num) {
      num.textContent = String(Math.ceil(this.debateTimeLeft));
    }
  }

  private chooseDebateOption(index: number): void {
    if (!this.activeDebate || this.debateLocked) return;
    const round = this.activeDebate.rounds[this.debateRoundIndex];
    const opt = round?.options[index];
    if (!opt) return;

    this.debateLocked = true;
    this.publicTrust = Math.max(5, Math.min(100, this.publicTrust + opt.trustDelta));
    this.score = Math.max(0, this.score + (opt.trustDelta > 0 ? opt.trustDelta * 5 : 0));

    for (const k of METER_KEYS) {
      const d = opt.meterDeltas[k] ?? 0;
      if (d !== 0) {
        // Pull meters gently back toward healthy center when corrective
        if (this.meters[k] > HEALTHY_MAX && d > 0) {
          this.meters[k] = Math.max(55, this.meters[k] - Math.round(d * 0.65));
        } else {
          this.meters[k] = Math.max(0, Math.min(100, this.meters[k] + d));
        }
      }
    }

    this.debateFeedback = opt.feedback;
    this.emit('metersChanged', { ...this.meters });
    this.emit('sfx', opt.trustDelta >= 0 ? 'meter_up' : 'meter_down');
    this.emit('gavelPulse', opt.trustDelta >= 0 ? 0x34d399 : 0xf87171);

    this.renderHudTop();
    this.renderDebate();

    window.setTimeout(() => this.advanceDebateRound(), 1150);
  }

  private handleDebateTimeout(): void {
    if (this.debateLocked) return;
    this.debateLocked = true;
    this.publicTrust = Math.max(5, this.publicTrust - 10);
    this.debateFeedback = 'Time expired! The audience grew restless waiting for an answer (-10% Trust).';
    this.emit('sfx', 'meter_down');
    this.renderHudTop();
    this.renderDebate();
    window.setTimeout(() => this.advanceDebateRound(), 1150);
  }

  private advanceDebateRound(): void {
    if (!this.activeDebate) return;
    this.debateRoundIndex += 1;
    if (this.debateRoundIndex < this.activeDebate.rounds.length) {
      this.debateTimeLeft = DEBATE_ROUND_SECONDS;
      this.lastTickWhole = DEBATE_ROUND_SECONDS;
      this.debateLocked = false;
      this.debateFeedback = '';
      this.renderDebate();
      return;
    }

    // Debate finished!
    this.activeDebate = null;
    this.emit('alertModeChanged', false);
    this.emit('bgmMode', 'council');
    this.emit('sfx', 'ratify');
    this.showToast('Town Hall Concluded — Council Reconvened!');

    if (this.briefIndex >= POLICY_BRIEFS.length) {
      this.finishTerm();
      return;
    }

    this.screen = 'playing';
    this.emit('saveCheckpoint', this.getSnapshotForSave());
    this.queueBriefWizardIfNeeded();
    this.renderAll();
  }

  private finishTerm(): void {
    this.screen = 'gameover';
    this.emit('alertModeChanged', false);
    this.emit('bgmMode', 'council');
    this.emit('sfx', 'ratify');
    this.emit('gavelPulse', 0xe6c16c);
    this.emit('clearSave');
    this.savedRun = null;

    const healthyCount = METER_KEYS.filter(
      (k) => this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX,
    ).length;

    const finalScore = this.score + this.publicTrust * 4 + healthyCount * 75;
    this.score = finalScore;

    const rating = this.computeRating(healthyCount, this.publicTrust);
    const nextLifetime: LifetimeRecords = {
      bestScore: Math.max(this.lifetime.bestScore, finalScore),
      bestRating: finalScore >= this.lifetime.bestScore ? rating.title : this.lifetime.bestRating,
      completedTerms: this.lifetime.completedTerms + 1,
    };
    this.lifetime = nextLifetime;
    this.emit('recordLifetime', nextLifetime);

    this.renderAll();
  }

  private computeRating(healthyCount: number, trust: number): { title: string; summary: string } {
    if (healthyCount === 4 && trust >= 80) {
      return {
        title: 'Luminary Civic Architect',
        summary: 'All four ethical pillars finished inside the Healthy Zone with soaring Public Trust!',
      };
    }
    if (healthyCount >= 3 && trust >= 60) {
      return {
        title: 'Balanced Tech Steward',
        summary: 'You navigated tough real-world trade-offs with thoughtful guardrails and steady public confidence.',
      };
    }
    if (healthyCount >= 2) {
      return {
        title: 'Pragmatic Policy Reformer',
        summary: 'You passed practical rules under pressure, though a few ethical pillars still need future tuning.',
      };
    }
    return {
      title: 'Turbulent Trailblazer',
      summary: 'Your council pushed bold decisions—replay to discover how Civic Tools and balanced clauses keep all 4 meters healthy!',
    };
  }

  private openGlossary(term: string | null): void {
    this.glossaryOpen = true;
    this.focusedGlossaryTerm = term;
    this.emit('sfx', 'chime');
    this.renderModal();
  }

  private closeGlossary(): void {
    this.glossaryOpen = false;
    this.focusedGlossaryTerm = null;
    this.emit('sfx', 'click');
    this.renderModal();
  }

  private renderModal(): void {
    // Priority: Glossary > Tutorial > Wizard > End-of-Term Summary
    if (this.glossaryOpen) {
      this.modalBackdrop.classList.add('visible');
      const focused = this.focusedGlossaryTerm ? findGlossaryEntry(this.focusedGlossaryTerm) : null;
      const entries = focused ? [focused] : GLOSSARY_ENTRIES;

      this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">Plain-Language Civic Glossary</div>
          <h2 class="modal-title">${focused ? escapeHtml(focused.plainTitle) : 'Key Terms in Plain Language'}</h2>
          <div class="glossary-list">
            ${entries
              .map(
                (e) => `
              <div class="glossary-item">
                <div class="glossary-term">${escapeHtml(e.plainTitle)}</div>
                <div class="glossary-def">${escapeHtml(e.definition)}</div>
                <div class="glossary-def" style="margin-top:4px; color:#e6c16c;"><strong>Example:</strong> ${escapeHtml(e.example)}</div>
              </div>
            `,
              )
              .join('')}
          </div>
          <div class="modal-actions">
            ${focused ? '<button type="button" class="btn-secondary" id="btn-all-terms">View All Terms</button>' : ''}
            <button type="button" class="btn-primary" id="btn-close-glossary">Got It</button>
          </div>
        </div>
      `;

      this.modalBackdrop.querySelector('#btn-all-terms')?.addEventListener('click', () => {
        this.focusedGlossaryTerm = null;
        this.renderModal();
      });
      this.modalBackdrop.querySelector('#btn-close-glossary')?.addEventListener('click', () => {
        this.closeGlossary();
      });
      return;
    }

    if (this.screen === 'tutorial') {
      this.modalBackdrop.classList.add('visible');
      const step = TUTORIAL_STEPS[this.tutorialStep];
      const isLast = this.tutorialStep >= TUTORIAL_STEPS.length - 1;

      this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">${escapeHtml(step.eyebrow)}</div>
          <h2 class="modal-title">${escapeHtml(step.title)}</h2>
          <div class="modal-body">${escapeHtml(step.body)}</div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" id="btn-skip-tut">Skip Tutorial</button>
            <button type="button" class="btn-primary" id="btn-next-tut">${isLast ? 'Begin Brief 1' : 'Next →'}</button>
          </div>
        </div>
      `;

      this.modalBackdrop.querySelector('#btn-skip-tut')?.addEventListener('click', () => {
        this.emit('sfx', 'click');
        this.tutorialCompleted = true;
        this.screen = 'playing';
        this.queueBriefWizardIfNeeded();
        this.renderAll();
      });
      this.modalBackdrop.querySelector('#btn-next-tut')?.addEventListener('click', () => {
        this.emit('sfx', 'click');
        if (isLast) {
          this.tutorialCompleted = true;
          this.screen = 'playing';
          this.queueBriefWizardIfNeeded();
          this.renderAll();
        } else {
          this.tutorialStep += 1;
          this.renderModal();
        }
      });
      return;
    }

    if (this.activeWizard) {
      this.modalBackdrop.classList.add('visible');
      this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">${escapeHtml(this.activeWizard.eyebrow)}</div>
          <h2 class="modal-title">${escapeHtml(this.activeWizard.title)}</h2>
          <div class="modal-body">${linkGlossaryTerms(this.activeWizard.body)}</div>
          <div class="modal-actions">
            <button type="button" class="btn-primary" id="btn-dismiss-wizard">Continue</button>
          </div>
        </div>
      `;
      this.modalBackdrop.querySelector('#btn-dismiss-wizard')?.addEventListener('click', () => {
        this.emit('sfx', 'click');
        this.activeWizard = this.wizardQueue.shift() ?? null;
        this.renderAll();
      });
      return;
    }

    if (this.screen === 'gameover') {
      this.modalBackdrop.classList.add('visible');
      const healthyCount = METER_KEYS.filter(
        (k) => this.meters[k] >= HEALTHY_MIN && this.meters[k] <= HEALTHY_MAX,
      ).length;
      const rating = this.computeRating(healthyCount, this.publicTrust);

      const metersHtml = METER_KEYS.map((k) => {
        const val = Math.round(this.meters[k]);
        const ok = val >= HEALTHY_MIN && val <= HEALTHY_MAX;
        return `
          <div class="summary-meter" style="border: 1px solid ${ok ? 'rgba(52,211,153,0.45)' : 'rgba(248,113,113,0.55)'};">
            <span style="color:${METER_META[k].color};">${escapeHtml(METER_META[k].label)}</span>
            <span>${val}% ${ok ? '✓' : '⚠️'}</span>
          </div>
        `;
      }).join('');

      const logHtml = this.decisions
        .map(
          (d) => `
          <div class="summary-log-item">
            <strong>Brief ${d.briefNumber}:</strong> ${escapeHtml(d.clauseTitle)}
            ${d.toolChoices.length ? `<br/><span style="color:var(--text-muted);">Guardrails: ${escapeHtml(d.toolChoices.join(' • '))}</span>` : ''}
          </div>
        `,
        )
        .join('');

      this.modalBackdrop.innerHTML = `
        <div class="modal-card">
          <div class="modal-eyebrow">End-of-Term Council Summary</div>
          <h2 class="modal-title">🏆 ${escapeHtml(rating.title)}</h2>
          <div class="modal-body">${escapeHtml(rating.summary)}</div>
          <div class="hud-meta-row" style="justify-content:flex-start;">
            <span class="hud-pill" style="color:var(--gold);">Civic Score: ${this.score}</span>
            <span class="hud-pill">Public Trust: ${this.publicTrust}%</span>
            <span class="hud-pill">Healthy Pillars: ${healthyCount} / 4</span>
          </div>
          <div class="summary-meters">${metersHtml}</div>
          <div class="summary-log">${logHtml}</div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" id="btn-summary-title">Main Menu</button>
            <button type="button" class="btn-primary" id="btn-new-term">Start New Term</button>
          </div>
        </div>
      `;

      this.modalBackdrop.querySelector('#btn-new-term')?.addEventListener('click', () => {
        this.startNewGame(true);
      });
      this.modalBackdrop.querySelector('#btn-summary-title')?.addEventListener('click', () => {
        this.emit('sfx', 'click');
        this.screen = 'title';
        this.renderAll();
      });
      return;
    }

    this.modalBackdrop.classList.remove('visible');
    this.modalBackdrop.innerHTML = '';
  }
}
