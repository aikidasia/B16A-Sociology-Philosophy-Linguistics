import { GameAudio } from '../audio';
import { DeskCanvas } from '../canvas/deskCanvas';
import { CASES } from '../data/cases';
import { BIAS_LIST, CONCEPTS } from '../data/glossary';
import { GameState } from '../state';
import { BiasId, ConceptId, FolderTab } from '../types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export class DeskUI {
  private root: HTMLElement;
  private state: GameState;
  private audio: GameAudio;
  private canvas: DeskCanvas;

  private showQueueDrawer = false;
  private showGlossaryModal = false;
  private lastStampAnimKey = '';
  private isCoarsePointer = false;

  constructor(
    root: HTMLElement,
    state: GameState,
    audio: GameAudio,
    canvas: DeskCanvas
  ) {
    this.root = root;
    this.state = state;
    this.audio = audio;
    this.canvas = canvas;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;

    this.state.subscribe(() => this.render());
    this.root.addEventListener('click', (e) => this.handleClick(e));
    this.render();
  }

  private handleClick(e: MouseEvent): void {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
    if (!target) return;

    const action = target.dataset.action;
    if (!action) return;

    void this.audio.unlockAndStartBgm();

    switch (action) {
      case 'start-shift': {
        this.audio.playSfx('paper_rustle');
        this.canvas.triggerRadarPing(0.5, 0.5, '#1CA3A3');
        this.state.startShift();
        break;
      }
      case 'reset-progress': {
        this.audio.playSfx('paper_rustle');
        this.showQueueDrawer = false;
        void this.state.resetProgress();
        break;
      }
      case 'toggle-mute': {
        this.audio.toggleMute();
        this.render();
        break;
      }
      case 'toggle-clock': {
        this.audio.playSfx('check_tick');
        this.state.toggleDeadlineClock();
        break;
      }
      case 'toggle-queue': {
        this.audio.playSfx('paper_rustle');
        this.showQueueDrawer = !this.showQueueDrawer;
        this.showGlossaryModal = false;
        this.render();
        break;
      }
      case 'close-queue': {
        this.showQueueDrawer = false;
        this.render();
        break;
      }
      case 'open-case': {
        const idx = Number(target.dataset.index);
        if (Number.isFinite(idx) && idx <= this.state.maxUnlockedIndex) {
          this.audio.playSfx('paper_rustle');
          this.showQueueDrawer = false;
          this.state.startCase(idx);
        }
        break;
      }
      case 'open-glossary': {
        this.audio.playSfx('paper_rustle');
        this.showGlossaryModal = true;
        this.showQueueDrawer = false;
        this.render();
        break;
      }
      case 'close-glossary': {
        this.showGlossaryModal = false;
        this.render();
        break;
      }
      case 'set-tab': {
        const tab = target.dataset.tab as FolderTab;
        if (tab) {
          this.audio.playSfx('paper_rustle');
          this.state.setTab(tab);
        }
        break;
      }
      case 'inspect-clue': {
        const clueId = target.dataset.clueId;
        if (clueId) {
          const isNew = this.state.inspectClue(clueId);
          this.audio.playSfx(isNew ? 'radar_ping' : 'check_tick', {
            rate: isNew ? 1.08 : 1.0,
          });
          if (isNew) {
            this.canvas.triggerRadarPing(0.32, 0.52, '#F4A259');
          }
        }
        break;
      }
      case 'toggle-tool': {
        this.audio.playSfx('radar_ping', { rate: 1.15 });
        this.canvas.triggerRadarPing(0.34, 0.56, '#1CA3A3');
        this.state.toggleToolActivated();
        break;
      }
      case 'select-bias': {
        const bias = target.dataset.bias as BiasId;
        if (bias) {
          this.audio.playSfx('radar_ping');
          this.canvas.triggerRadarPing(0.72, 0.36, '#F26A4F');
          this.state.selectBias(bias);
        }
        break;
      }
      case 'peek-concept': {
        e.stopPropagation();
        const cid = target.dataset.concept as ConceptId;
        if (cid && CONCEPTS[cid]) {
          this.audio.playSfx('paper_rustle');
          this.state.openConceptHelp(cid);
        }
        break;
      }
      case 'dismiss-concept': {
        this.audio.playSfx('check_tick');
        this.state.dismissConceptModal();
        break;
      }
      case 'toggle-check': {
        const itemId = target.dataset.itemId;
        if (itemId) {
          this.audio.playSfx('check_tick');
          this.state.toggleChecklistItem(itemId);
        }
        break;
      }
      case 'slam-stamp': {
        if (this.state.caseStamped) return;
        const result = this.state.submitAudit();
        if (result.ok) {
          this.lastStampAnimKey = `${this.state.currentCase.id}-${Date.now()}`;
          this.audio.playSfx('stamp_thud');
          if (result.rankUpTitle || result.nextCaseUnlocked || result.allComplete) {
            setTimeout(() => this.audio.playSfx('unlock_chime'), 240);
          }
          this.canvas.triggerStampBurst(0.42, 0.45, true);
          navigator.vibrate?.(25);
        } else {
          this.audio.playSfx('error_buzz');
          this.canvas.triggerStampBurst(0.72, 0.72, false);
          navigator.vibrate?.(12);
        }
        this.render();
        break;
      }
      case 'next-case': {
        this.audio.playSfx('paper_rustle');
        if (this.state.currentCaseIndex + 1 < CASES.length) {
          this.state.startCase(this.state.currentCaseIndex + 1);
        } else {
          this.audio.playSfx('unlock_chime');
          this.state.finishShift();
        }
        break;
      }
      case 'finish-shift': {
        this.audio.playSfx('unlock_chime');
        this.state.finishShift();
        break;
      }
      case 'return-desk': {
        this.audio.playSfx('paper_rustle');
        this.state.startCase(0);
        break;
      }
    }
  }

  render(): void {
    if (this.state.screen === 'title') {
      this.root.innerHTML = this.renderTitleScreen();
      return;
    }

    if (this.state.screen === 'gameover') {
      this.root.innerHTML = this.renderShiftCompleteScreen();
      return;
    }

    this.root.innerHTML = `
      <div class="desk-shell">
        ${this.renderHud()}
        ${this.renderTutorialBar()}
        <main class="desk-workspace">
          ${this.renderCaseFolder()}
          ${this.renderRadarPanel()}
        </main>
      </div>
      ${this.showQueueDrawer ? this.renderQueueDrawer() : ''}
      ${this.showGlossaryModal ? this.renderGlossaryModal() : ''}
      ${this.state.activeConceptModal ? this.renderConceptModal(this.state.activeConceptModal) : ''}
    `;

    if (this.state.lastFeedback) {
      const rp = this.root.querySelector<HTMLElement>('.radar-panel');
      if (rp) {
        rp.scrollTop = rp.scrollHeight;
      }
    }
  }

  private renderTitleScreen(): string {
    const hasProgress = this.state.save.completedCases.length > 0;
    const ctaLabel = hasProgress
      ? `Continue Shift (${this.state.save.completedCases.length}/${CASES.length})`
      : 'Start Analyst Shift';
    const actionWord = this.isCoarsePointer ? 'Tap' : 'Click';

    return `
      <div class="overlay-screen">
        <div class="title-card">
          <div class="dual-pill-row">
            <span class="pill pill-s1">SYSTEM 1 • FAST INTUITION</span>
            <span class="pill-vs">⇄</span>
            <span class="pill pill-s2">SYSTEM 2 • SLOW DELIBERATION</span>
          </div>
          <div class="title-emblem-wrap">
            <img class="title-emblem" src="assets/sprites/radar_emblem.png" alt="Cognitive Bias Radar Emblem" />
          </div>
          <h1 class="title-heading">COGNITIVE BIAS RADAR</h1>
          <p class="title-sub">
            Step up to the Evidence Desk! Spot sneaky mental shortcuts across everyday shopping, medical, and hiring cases—then run your System 2 checklist and slam the official approval stamp.
          </p>
          <div class="title-actions">
            <button class="btn-primary btn-lg" data-action="start-shift">${escapeHtml(ctaLabel)}</button>
            ${
              hasProgress
                ? `<button class="btn-ghost" data-action="reset-progress">Start Fresh</button>`
                : ''
            }
          </div>
          <p class="title-hint">${actionWord} Start to open Case 00 (Guided Tutorial) • Sound on after start</p>
        </div>
      </div>
    `;
  }

  private renderShiftCompleteScreen(): string {
    const rank = this.state.rank;
    const cal = this.state.calibrationPct;
    const completed = this.state.save.completedCases.length;

    return `
      <div class="overlay-screen">
        <div class="title-card complete-card">
          <span class="pill pill-s2">AUDIT SHIFT COMPLETE</span>
          <div class="title-emblem-wrap">
            <img class="title-emblem badge-emblem" src="assets/sprites/analyst_badge.png" alt="Analyst Credential Badge" />
          </div>
          <h1 class="title-heading">${escapeHtml(rank.title)}</h1>
          <p class="title-sub">${escapeHtml(rank.tagline)}</p>
          <div class="summary-stats">
            <div class="stat-box">
              <span class="stat-label">TOTAL SCORE</span>
              <span class="stat-val">${this.state.save.score}</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">CALIBRATION</span>
              <span class="stat-val">${cal}%</span>
            </div>
            <div class="stat-box">
              <span class="stat-label">CASES AUDITED</span>
              <span class="stat-val">${completed}/${CASES.length}</span>
            </div>
          </div>
          <div class="title-actions">
            <button class="btn-primary btn-lg" data-action="return-desk">Replay Cases</button>
            <button class="btn-ghost" data-action="reset-progress">New Analyst Career</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderHud(): string {
    const c = this.state.currentCase;
    const rank = this.state.rank;
    const cal = this.state.calibrationPct;
    const completed = this.state.save.completedCases.length;
    const muted = this.audio.isMuted();

    let clockLabel = 'RELAXED';
    let clockClass = 'hud-clock-off';
    if (c.deadlineSeconds > 0 && this.state.save.clockEnabled) {
      clockLabel = this.state.clockExpired
        ? 'OVERTIME'
        : formatClock(this.state.timeLeft);
      clockClass =
        this.state.clockExpired || this.state.timeLeft <= 15
          ? 'hud-clock-warn'
          : 'hud-clock-on';
    } else if (c.deadlineSeconds === 0) {
      clockLabel = this.state.save.clockEnabled ? 'TUTORIAL' : 'CLOCK OFF';
    }

    return `
      <header class="hud-bar">
        <div class="hud-group hud-brand">
          <img class="hud-badge-img" src="assets/sprites/analyst_badge.png" alt="Rank Badge" />
          <div class="hud-rank-text">
            <span class="hud-rank-title">${escapeHtml(rank.title)}</span>
            <span class="hud-rank-sub">SCORE ${this.state.save.score} • CAL ${cal}%</span>
          </div>
        </div>

        <div class="hud-group hud-controls">
          <button class="hud-pill hud-queue-btn" data-action="toggle-queue" title="Open Audit Queue">
            <span class="hud-pill-k">QUEUE</span>
            <span class="hud-pill-v">${completed}/${CASES.length} ▾</span>
          </button>

          <button class="hud-pill ${clockClass}" data-action="toggle-clock" title="Toggle Deadline Pressure Clock">
            <span class="hud-pill-k">CLOCK</span>
            <span class="hud-pill-v mono">${clockLabel}</span>
          </button>

          <button class="hud-icon-btn" data-action="open-glossary" title="Bias & Tool Glossary" aria-label="Glossary">?</button>
          <button class="hud-icon-btn" data-action="toggle-mute" title="${muted ? 'Unmute Audio' : 'Mute Audio'}" aria-label="Toggle Audio">${muted ? '🔇' : '🔊'}</button>
        </div>
      </header>
    `;
  }

  private renderTutorialBar(): string {
    const step = this.state.tutorialStep;
    if (step === 0) return '';

    const steps = [
      { n: 1, label: 'Inspect Evidence Clues' },
      { n: 2, label: 'Spot Bias on Radar' },
      { n: 3, label: 'Check System 2 Steps' },
      { n: 4, label: 'Slam Approval Stamp!' },
    ];

    const hints: Record<number, string> = {
      1: 'Step 1: Open the "Evidence Clues" tab and tap a clue card to inspect it!',
      2: 'Step 2: On the Bias Radar (right), select "Anchoring" — the inflated $999 tag!',
      3: 'Step 3: Check off the 2 smart System 2 steps (skip the rushed System 1 trap!).',
      4: 'Step 4: Ready! Click the official Approval Stamp to certify your first case!',
    };

    return `
      <div class="tutorial-banner">
        <div class="tutorial-steps">
          ${steps
            .map(
              (s) => `
            <span class="tut-chip ${s.n < step ? 'done' : s.n === step ? 'active' : ''}">
              ${s.n < step ? '✓' : s.n}. ${s.label}
            </span>`
            )
            .join('')}
        </div>
        <div class="tutorial-hint">${escapeHtml(hints[step] ?? '')}</div>
      </div>
    `;
  }

  private renderCaseFolder(): string {
    const c = this.state.currentCase;
    const tab = this.state.activeTab;
    const inspectedCount = this.state.inspectedClues.size;
    const totalClues = c.clues.length;
    const hasTool = Boolean(c.toolData);
    const tutStep = this.state.tutorialStep;

    const domainMeta: Record<string, { label: string; cls: string }> = {
      consumer: { label: 'CONSUMER', cls: 'dom-consumer' },
      medical: { label: 'MEDICAL', cls: 'dom-medical' },
      hiring: { label: 'HIRING', cls: 'dom-hiring' },
    };
    const dom = domainMeta[c.domain] ?? domainMeta.consumer;

    return `
      <section class="folder-panel">
        <div class="folder-tabs" role="tablist">
          <button class="folder-tab ${tab === 'brief' ? 'active' : ''}" data-action="set-tab" data-tab="brief">
            1. Brief
          </button>
          <button class="folder-tab ${tab === 'clues' ? 'active' : ''} ${tutStep === 1 && tab !== 'clues' ? 'pulse-guide' : ''}" data-action="set-tab" data-tab="clues">
            2. Clues (${inspectedCount}/${totalClues})
          </button>
          ${
            hasTool
              ? `<button class="folder-tab tab-tool ${tab === 'tools' ? 'active' : ''}" data-action="set-tab" data-tab="tools">
                  3. Analyst Tool ★
                </button>`
              : ''
          }
        </div>

        <div class="folder-body">
          ${
            this.state.caseStamped
              ? `<div class="stamp-ink-mark" data-anim="${escapeHtml(this.lastStampAnimKey)}">
                  <div class="stamp-ink-inner">
                    <span class="stamp-ink-top">SYSTEM 2 VERIFIED</span>
                    <span class="stamp-ink-main">DEBIASED</span>
                    <span class="stamp-ink-bot">APPROVED</span>
                  </div>
                </div>`
              : ''
          }

          <div class="case-header">
            <div class="case-meta-row">
              <span class="case-code mono">${escapeHtml(c.code)}</span>
              <span class="domain-tag ${dom.cls}">${dom.label}</span>
            </div>
            <h2 class="case-title">${escapeHtml(c.title)}</h2>
          </div>

          ${
            tab === 'brief'
              ? this.renderBriefTab()
              : tab === 'clues'
              ? this.renderCluesTab()
              : this.renderToolsTab()
          }
        </div>
      </section>
    `;
  }

  private renderBriefTab(): string {
    const c = this.state.currentCase;
    const tutStep = this.state.tutorialStep;
    return `
      <div class="tab-content">
        <div class="s1-quote-box">
          <div class="track-label s1-label">⚡ SYSTEM 1 GUT REACTION</div>
          <p class="s1-quote">${escapeHtml(c.system1Quote)}</p>
        </div>

        <div class="brief-copy">
          <div class="track-label s2-label">📋 SCENARIO BRIEF</div>
          <p>${escapeHtml(c.scenarioBrief)}</p>
        </div>

        <div class="brief-footer">
          <button class="btn-secondary ${tutStep === 1 ? 'pulse-guide' : ''}" data-action="set-tab" data-tab="clues">
            Inspect Evidence Clues (${this.state.inspectedClues.size}/${c.clues.length}) →
          </button>
          ${
            c.toolData
              ? `<button class="btn-tool-cta" data-action="set-tab" data-tab="tools">Open ${escapeHtml(c.toolData.title)}</button>`
              : ''
          }
        </div>
      </div>
    `;
  }

  private renderCluesTab(): string {
    const c = this.state.currentCase;
    const tutStep = this.state.tutorialStep;
    return `
      <div class="tab-content">
        <p class="tab-intro">
          Tap each evidence card to inspect it. Watch out for <strong>Red Herrings</strong> (distracting details that do not cause the bias)!
        </p>
        <div class="clue-list">
          ${c.clues
            .map((clue, i) => {
              const inspected = this.state.inspectedClues.has(clue.id);
              const badge = inspected
                ? clue.isMisdirection
                  ? '<span class="clue-badge badge-herring">RED HERRING</span>'
                  : '<span class="clue-badge badge-core">CORE EVIDENCE</span>'
                : '<span class="clue-badge badge-unseen">TAP TO INSPECT</span>';
              return `
                <button class="clue-card ${inspected ? (clue.isMisdirection ? 'is-herring' : 'is-core') : ''} ${tutStep === 1 && i === 0 ? 'pulse-guide' : ''}"
                  data-action="inspect-clue" data-clue-id="${escapeHtml(clue.id)}">
                  <div class="clue-top">
                    <span class="clue-name">${escapeHtml(clue.label)}</span>
                    ${badge}
                  </div>
                  <p class="clue-detail">${escapeHtml(clue.detail)}</p>
                  ${
                    inspected
                      ? `<div class="clue-note"><strong>Analyst Note:</strong> ${escapeHtml(clue.analystNote)}</div>`
                      : ''
                  }
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  private renderToolsTab(): string {
    const tool = this.state.currentCase.toolData;
    if (!tool) return '<div class="tab-content"><p>No extra tool needed on this case.</p></div>';

    const active = this.state.toolActivated;
    let baseRateHtml = '';
    if (active && typeof tool.baseRatePercent === 'number') {
      const pct = Math.max(0, Math.min(100, Math.round(tool.baseRatePercent)));
      const dots = Array.from({ length: 100 }, (_, i) =>
        `<span class="br-dot ${i < pct ? 'br-hit' : ''}"></span>`
      ).join('');
      baseRateHtml = `
        <div class="base-rate-box">
          <div class="br-grid">${dots}</div>
          <div class="br-caption">${escapeHtml(tool.baseRateCaption ?? `${pct}% base rate`)}</div>
        </div>
      `;
    }

    return `
      <div class="tab-content">
        <div class="tool-card">
          <div class="tool-head">
            <span class="track-label s2-label">🧰 REAL-WORLD ANALYST TOOL</span>
            <h3 class="tool-title">${escapeHtml(tool.title)}</h3>
            <p class="tool-prompt">${escapeHtml(tool.prompt)}</p>
          </div>

          <button class="btn-tool-toggle ${active ? 'is-on' : ''}" data-action="toggle-tool">
            ${active ? '✓ System 2 Filter Active (Tap to Compare)' : '▶ Run ' + escapeHtml(tool.title)}
          </button>

          <div class="tool-compare ${active ? 'show-after' : 'show-before'}">
            <div class="tool-pane pane-before">
              <div class="pane-tag s1-label">${escapeHtml(tool.beforeLabel)}</div>
              <p>${escapeHtml(tool.beforeText)}</p>
            </div>
            ${
              active
                ? `
              <div class="tool-pane pane-after">
                <div class="pane-tag s2-label">${escapeHtml(tool.afterLabel)}</div>
                <p>${escapeHtml(tool.afterText)}</p>
                ${baseRateHtml}
                <div class="tool-takeaway">💡 ${escapeHtml(tool.takeaway)}</div>
              </div>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderRadarPanel(): string {
    const c = this.state.currentCase;
    const tutStep = this.state.tutorialStep;
    const feedback = this.state.lastFeedback;
    const readyToStamp =
      Boolean(this.state.selectedBias) &&
      this.state.checkedItems.size > 0 &&
      !this.state.caseStamped;

    return `
      <section class="radar-panel">
        <!-- SYSTEM 1 BIAS RADAR -->
        <div class="panel-card radar-card">
          <div class="panel-card-head">
            <img class="mini-radar-icon ${this.state.selectedBias ? 'locked' : ''}" src="assets/sprites/radar_emblem.png" alt="Radar" />
            <div>
              <div class="track-label s1-label">STEP A • SYSTEM 1 BIAS RADAR</div>
              <div class="panel-card-sub">Which mental shortcut is steering System 1?</div>
            </div>
          </div>

          <div class="bias-grid">
            ${BIAS_LIST.map((b) => {
              const selected = this.state.selectedBias === b.id;
              const guidePulse = tutStep === 2 && b.id === c.correctBias;
              return `
                <div class="bias-btn-wrap ${selected ? 'selected' : ''} ${guidePulse ? 'pulse-guide' : ''}">
                  <button class="bias-btn" data-action="select-bias" data-bias="${b.id}" ${this.state.caseStamped ? 'disabled' : ''}>
                    <span class="bias-name">${escapeHtml(b.name)}</span>
                    <span class="bias-tag">${escapeHtml(b.shortTag)}</span>
                  </button>
                  <button class="bias-peek" data-action="peek-concept" data-concept="${b.id}" title="Explain ${escapeHtml(b.name)}" aria-label="Explain ${escapeHtml(b.name)}">?</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <!-- SYSTEM 2 DEBIASING CHECKLIST -->
        <div class="panel-card checklist-card">
          <div class="panel-card-head compact-head">
            <div>
              <div class="track-label s2-label">STEP B • SYSTEM 2 DEBIASING CHECKLIST</div>
              <div class="panel-card-sub">Check the smart System 2 steps (skip any System 1 traps):</div>
            </div>
          </div>

          <div class="checklist-list">
            ${c.checklist
              .map((item) => {
                const checked = this.state.checkedItems.has(item.id);
                const guidePulse = tutStep === 3 && item.isCorrect && !checked;
                return `
                  <button class="check-row ${checked ? 'checked' : ''} ${guidePulse ? 'pulse-guide' : ''}"
                    data-action="toggle-check" data-item-id="${escapeHtml(item.id)}" ${this.state.caseStamped ? 'disabled' : ''}>
                    <span class="check-box">${checked ? '✓' : ''}</span>
                    <span class="check-text">${escapeHtml(item.text)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>

        <!-- FEEDBACK / STAMP DOCK -->
        ${
          feedback
            ? this.renderFeedbackCard()
            : `
          <div class="stamp-dock">
            <button class="stamp-btn ${readyToStamp ? 'ready' : ''} ${tutStep === 4 ? 'pulse-guide' : ''}"
              data-action="slam-stamp" ${this.state.caseStamped ? 'disabled' : ''}>
              <img class="stamp-sprite" src="assets/sprites/stamp_approved.png" alt="Approval Stamp" />
              <div class="stamp-btn-copy">
                <span class="stamp-btn-title">SLAM APPROVAL STAMP</span>
                <span class="stamp-btn-sub">Certify System 2 Debiased Audit</span>
              </div>
            </button>
          </div>`
        }
      </section>
    `;
  }

  private renderFeedbackCard(): string {
    const fb = this.state.lastFeedback;
    if (!fb) return '';

    if (!fb.ok) {
      return `
        <div class="feedback-card fb-coach">
          <div class="fb-head">🧭 ${escapeHtml(fb.headline)}</div>
          <p class="fb-body">${escapeHtml(fb.body)}</p>
          <ul class="fb-hints">
            ${fb.coachHints.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
          <button class="stamp-btn ready compact-stamp" data-action="slam-stamp">
            <img class="stamp-sprite sm" src="assets/sprites/stamp_approved.png" alt="Stamp" />
            <span>Try Stamping Again</span>
          </button>
        </div>
      `;
    }

    const hasNext = this.state.currentCaseIndex + 1 < CASES.length;
    return `
      <div class="feedback-card fb-success">
        <div class="fb-top-row">
          <span class="fb-head">✓ ${escapeHtml(fb.headline)}</span>
          ${fb.scoreEarned > 0 ? `<span class="fb-pts mono">+${fb.scoreEarned} PTS</span>` : ''}
        </div>
        ${
          fb.rankUpTitle
            ? `<div class="rank-up-pill">🏅 PROMOTED TO ${escapeHtml(fb.rankUpTitle.toUpperCase())}!</div>`
            : ''
        }
        <p class="fb-body">${escapeHtml(fb.body)}</p>
        <div class="fb-takeaway">
          <strong>Real-Life Tip:</strong> ${escapeHtml(fb.coachHints[0] ?? '')}
        </div>
        <div class="fb-actions">
          ${
            hasNext
              ? `<button class="btn-primary" data-action="next-case">Next Case File →</button>`
              : `<button class="btn-primary" data-action="finish-shift">View Final Credentials →</button>`
          }
        </div>
      </div>
    `;
  }

  private renderConceptModal(conceptId: ConceptId): string {
    const info = CONCEPTS[conceptId];
    if (!info) return '';
    const remaining = this.state.conceptQueue.length;

    return `
      <div class="modal-backdrop">
        <div class="modal-card track-${info.track}">
          <div class="modal-badge">${escapeHtml(info.badge)}</div>
          <h2 class="modal-title">${escapeHtml(info.title)}</h2>
          <p class="modal-def">${escapeHtml(info.plainDefinition)}</p>
          <div class="modal-box">
            <div class="modal-box-label">EVERYDAY EXAMPLE</div>
            <p>${escapeHtml(info.everydayExample)}</p>
          </div>
          <div class="modal-box tip-box">
            <div class="modal-box-label">SYSTEM 2 SUPERPOWER TIP</div>
            <p>${escapeHtml(info.debiasTip)}</p>
          </div>
          <button class="btn-primary btn-lg modal-cta" data-action="dismiss-concept">
            ${remaining > 0 ? `Next Tip (${remaining} more) →` : "Got It — Let's Audit!"}
          </button>
        </div>
      </div>
    `;
  }

  private renderQueueDrawer(): string {
    const maxUnlocked = this.state.maxUnlockedIndex;
    return `
      <div class="modal-backdrop" data-action="close-queue">
        <div class="drawer-card" onclick="event.stopPropagation()">
          <div class="drawer-head">
            <h3>Audit Case Queue</h3>
            <button class="hud-icon-btn" data-action="close-queue" aria-label="Close">✕</button>
          </div>
          <div class="queue-list">
            ${CASES.map((c, idx) => {
              const done = this.state.save.completedCases.includes(c.id);
              const unlocked = idx <= maxUnlocked;
              const current = idx === this.state.currentCaseIndex;
              return `
                <button class="queue-item ${current ? 'current' : ''} ${done ? 'done' : ''} ${!unlocked ? 'locked' : ''}"
                  data-action="open-case" data-index="${idx}" ${!unlocked ? 'disabled' : ''}>
                  <div class="q-left">
                    <span class="q-code mono">${escapeHtml(c.code)}</span>
                    <span class="q-title">${escapeHtml(c.title)}</span>
                  </div>
                  <span class="q-status">${done ? '✓ Audited' : unlocked ? 'Open' : '🔒 Locked'}</span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderGlossaryModal(): string {
    const keys: ConceptId[] = [
      'dual_track',
      'anchoring',
      'framing',
      'sunk_cost',
      'availability',
      'representativeness',
      'cost_benefit_sheet',
      'base_rate_calc',
      'blind_review_filter',
    ];
    return `
      <div class="modal-backdrop" data-action="close-glossary">
        <div class="drawer-card glossary-card" onclick="event.stopPropagation()">
          <div class="drawer-head">
            <h3>Analyst Field Glossary</h3>
            <button class="hud-icon-btn" data-action="close-glossary" aria-label="Close">✕</button>
          </div>
          <div class="glossary-list">
            ${keys
              .map((k) => {
                const c = CONCEPTS[k];
                return `
                  <div class="gloss-entry track-${c.track}">
                    <div class="gloss-title">${escapeHtml(c.title)}</div>
                    <p class="gloss-def">${escapeHtml(c.plainDefinition)}</p>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }
}
