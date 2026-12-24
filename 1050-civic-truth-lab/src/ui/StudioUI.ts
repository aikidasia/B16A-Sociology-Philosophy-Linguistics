import type { ConceptGuide, DeskId, GameStateSnapshot } from '../types';
import { CONCEPT_GUIDES, DESK_META, ROUNDS, TUTORIAL_STEPS } from '../data/content';
import type { GameStore } from '../state/gameState';
import type { StudioAudio } from '../audio/studioAudio';
import { DeskPanels } from './DeskPanels';

export class StudioUI {
  private root: HTMLElement;
  private panels: DeskPanels;
  private pendingConcept: ConceptGuide | null = null;
  private pendingDeskAfterConcept: DeskId | null = null;
  private briefsOpen = false;

  // Cached DOM references
  private titleEl!: HTMLElement;
  private hudTopEl!: HTMLElement;
  private hudBottomEl!: HTMLElement;
  private tutorialEl!: HTMLElement;
  private consoleBackdropEl!: HTMLElement;
  private consoleKickerEl!: HTMLElement;
  private consoleTitleEl!: HTMLElement;
  private consoleBodyEl!: HTMLElement;
  private consoleFooterEl!: HTMLElement;
  private consoleHelpBtn!: HTMLButtonElement;
  private conceptOverlayEl!: HTMLElement;
  private briefsOverlayEl!: HTMLElement;
  private roundOverlayEl!: HTMLElement;
  private outcomeOverlayEl!: HTMLElement;

  constructor(
    root: HTMLElement,
    private store: GameStore,
    private audio: StudioAudio,
  ) {
    this.root = root;
    this.panels = new DeskPanels(store, audio, {
      onComplete: (desk, taskId, trustDelta, polarDelta, brief) => {
        this.audio.playSuccess();
        const completed = this.store.completeTask(desk, taskId, trustDelta, polarDelta, brief);
        if (completed) {
          setTimeout(() => this.audio.playUnlock(), 220);
        }
      },
      onClose: () => {
        this.store.openDesk(null);
      },
    });

    this.buildShell();
    this.store.on('change', (snap) => this.render(snap));
    this.store.on('roundAdvanced', () => {
      this.audio.playRoundUp();
      this.store.openDesk(null);
    });
    this.store.on('gameOver', () => {
      this.audio.playRoundUp();
    });

    this.render(this.store.getSnapshot());
  }

  public requestOpenDesk(desk: DeskId): void {
    if (this.store.screen !== 'playing') return;
    this.audio.playDeskOpen();

    // Auto-show plain-language concept guide the first time a desk is opened
    const guide = CONCEPT_GUIDES[desk];
    if (guide && !this.store.seenConcepts.has(guide.id)) {
      this.store.markConceptSeen(guide.id);
      this.pendingConcept = guide;
      this.pendingDeskAfterConcept = desk;
      if (this.store.tutorialStep === TUTORIAL_STEPS.length - 1 && desk === 'psych') {
        this.store.skipTutorial();
      }
      this.renderConceptModal();
      this.render(this.store.getSnapshot());
      return;
    }

    this.store.openDesk(desk);
    this.renderConsole(desk);
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <!-- Top HUD -->
      <header class="hud-top interactive hidden" id="hud-top">
        <div class="hud-brand">
          <span class="hud-round-badge" id="hud-round-badge">Round 1 of 4</span>
          <span class="hud-round-title" id="hud-round-title">Rumors on the Bus Line</span>
        </div>

        <div class="hud-meters">
          <div class="meter-box">
            <div class="meter-label"><span>Public Trust</span><strong id="val-trust">45%</strong></div>
            <div class="meter-track"><div class="meter-fill trust" id="bar-trust" style="width:45%"></div></div>
          </div>
          <div class="meter-box">
            <div class="meter-label"><span>Polarization</span><strong id="val-polar">55%</strong></div>
            <div class="meter-track"><div class="meter-fill polar" id="bar-polar" style="width:55%"></div></div>
          </div>
          <div class="meter-box">
            <div class="meter-label"><span>Voter Readiness</span><strong id="val-ready">10%</strong></div>
            <div class="meter-track"><div class="meter-fill ready" id="bar-ready" style="width:10%"></div></div>
          </div>
        </div>

        <div class="hud-actions">
          <button class="hud-btn" id="btn-briefs" type="button">
            Briefs <span class="brief-pill" id="val-briefs">0/16</span>
          </button>
          <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle audio">🔊</button>
        </div>
      </header>

      <!-- Bottom Quick-Switch Desk Dock -->
      <footer class="hud-bottom interactive hidden" id="hud-bottom">
        <div class="desk-dock" id="desk-dock">
          ${(['media', 'psych', 'ethics', 'ling'] as DeskId[])
            .map((id) => {
              const m = DESK_META[id];
              return `
              <button class="dock-btn" data-desk="${id}" type="button">
                <span class="dock-dot" style="background:${m.colorHex}"></span>
                <span>${m.shortName}</span>
                <span class="dock-status pending" id="dock-status-${id}">NEW</span>
              </button>`;
            })
            .join('')}
        </div>
      </footer>

      <!-- Title Overlay -->
      <section class="title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="title-badge">Metrovale Civic Simulation · Measure T-7</div>
          <h1 class="title-heading">Civic Truth Lab</h1>
          <p class="title-subtitle">
            Step into the Civic Humanities Director’s studio. Guide a diverse city through a controversial Transit &amp; AI ballot measure by harmonizing psychology, media literacy, ethics, and clear language.
          </p>
          <div class="title-pillars">
            <div class="pillar-pill" style="border-color:rgba(245,158,11,0.45)">Psychology<span>Tone Reframing</span></div>
            <div class="pillar-pill" style="border-color:rgba(34,211,238,0.45)">Media Audit<span>Spot Misinfo</span></div>
            <div class="pillar-pill" style="border-color:rgba(192,132,252,0.45)">Ethics<span>Veil of Ignorance</span></div>
            <div class="pillar-pill" style="border-color:rgba(52,211,153,0.45)">Linguistics<span>Plain Language</span></div>
          </div>
          <button class="btn-primary" id="btn-start-game" type="button">Enter Civic Studio</button>
        </div>
      </section>

      <!-- Interactive Tutorial Card -->
      <aside class="tutorial-card hidden" id="tutorial-card">
        <div class="tutorial-header">
          <span class="tutorial-step-tag" id="tut-step-tag">GUIDED TOUR · 1 / 4</span>
          <button class="btn-secondary" id="tut-skip-btn" type="button" style="min-height:32px;padding:4px 10px;font-size:12px;">Skip Tour</button>
        </div>
        <h2 class="tutorial-title" id="tut-title"></h2>
        <p class="tutorial-body" id="tut-body"></p>
        <div class="tutorial-actions">
          <span id="tut-hint" style="font-size:12px;color:var(--gold)"></span>
          <button class="btn-primary" id="tut-next-btn" type="button" style="padding:9px 20px;font-size:15px;">Next →</button>
        </div>
      </aside>

      <!-- Desk Console Modal -->
      <div class="console-backdrop hidden" id="console-backdrop">
        <div class="console-panel" role="dialog" aria-modal="true">
          <div class="console-header">
            <div class="console-title-group">
              <span class="console-kicker" id="console-kicker">PSYCHOLOGY DESK</span>
              <h2 class="console-title" id="console-title">Task Title</h2>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <button class="hud-btn" id="console-help-btn" type="button">? Concept Guide</button>
              <button class="hud-btn" id="console-x-btn" type="button" aria-label="Close desk">✕</button>
            </div>
          </div>
          <div class="console-body" id="console-body"></div>
          <div class="console-footer" id="console-footer"></div>
        </div>
      </div>

      <!-- Automatic Concept Guide Pop-Up -->
      <div class="modal-overlay hidden" id="concept-overlay">
        <div class="modal-card" id="concept-card"></div>
      </div>

      <!-- Policy Briefs Drawer Modal -->
      <div class="modal-overlay hidden" id="briefs-overlay">
        <div class="modal-card" id="briefs-card"></div>
      </div>

      <!-- Round Synthesis Banner Modal -->
      <div class="modal-overlay hidden" id="round-overlay">
        <div class="modal-card" id="round-card"></div>
      </div>

      <!-- Final Ballot Outcome Modal -->
      <div class="modal-overlay hidden" id="outcome-overlay">
        <div class="modal-card" id="outcome-card"></div>
      </div>
    `;

    this.titleEl = this.root.querySelector('#title-overlay')!;
    this.hudTopEl = this.root.querySelector('#hud-top')!;
    this.hudBottomEl = this.root.querySelector('#hud-bottom')!;
    this.tutorialEl = this.root.querySelector('#tutorial-card')!;
    this.consoleBackdropEl = this.root.querySelector('#console-backdrop')!;
    this.consoleKickerEl = this.root.querySelector('#console-kicker')!;
    this.consoleTitleEl = this.root.querySelector('#console-title')!;
    this.consoleBodyEl = this.root.querySelector('#console-body')!;
    this.consoleFooterEl = this.root.querySelector('#console-footer')!;
    this.consoleHelpBtn = this.root.querySelector('#console-help-btn')!;
    this.conceptOverlayEl = this.root.querySelector('#concept-overlay')!;
    this.briefsOverlayEl = this.root.querySelector('#briefs-overlay')!;
    this.roundOverlayEl = this.root.querySelector('#round-overlay')!;
    this.outcomeOverlayEl = this.root.querySelector('#outcome-overlay')!;

    // Wire primary buttons
    this.root.querySelector('#btn-start-game')!.addEventListener('click', () => {
      void this.audio.unlockAndStart();
      this.audio.playClick();
      this.panels.reset();
      this.store.startGame();
    });

    this.root.querySelector('#btn-mute')!.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      const btn = this.root.querySelector('#btn-mute')!;
      btn.textContent = muted ? 'Sound: Off' : 'Sound: On';
    });

    this.root.querySelector('#btn-briefs')!.addEventListener('click', () => {
      this.audio.playClick();
      this.briefsOpen = !this.briefsOpen;
      this.renderBriefsModal();
    });

    this.root.querySelectorAll<HTMLButtonElement>('.dock-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const desk = btn.dataset.desk as DeskId;
        this.requestOpenDesk(desk);
      });
    });

    this.root.querySelector('#tut-next-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      if (this.store.tutorialStep === TUTORIAL_STEPS.length - 1) {
        this.requestOpenDesk('psych');
      } else {
        this.store.advanceTutorial();
      }
    });

    this.root.querySelector('#tut-skip-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      this.store.skipTutorial();
    });

    this.root.querySelector('#console-x-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      this.store.openDesk(null);
    });

    this.consoleHelpBtn.addEventListener('click', () => {
      if (!this.store.activeDesk) return;
      this.audio.playClick();
      this.pendingConcept = CONCEPT_GUIDES[this.store.activeDesk];
      this.pendingDeskAfterConcept = null;
      this.renderConceptModal();
      this.render(this.store.getSnapshot());
    });
  }

  private render(snap: GameStateSnapshot): void {
    const isPlaying = snap.screen === 'playing';
    const isTitle = snap.screen === 'title';
    const isOver = snap.screen === 'gameover';

    const anyFullModal =
      isTitle ||
      isOver ||
      Boolean(this.pendingConcept) ||
      this.briefsOpen ||
      this.store.pendingRoundBanner !== null;

    this.titleEl.classList.toggle('hidden', !isTitle);
    this.hudTopEl.classList.toggle('hidden', anyFullModal);
    this.hudBottomEl.classList.toggle('hidden', !isPlaying || anyFullModal || Boolean(snap.activeDesk));

    // Update HUD meters & round text
    const round = this.store.getCurrentRound();
    this.root.querySelector('#hud-round-badge')!.textContent = round.badge;
    this.root.querySelector('#hud-round-title')!.textContent = round.title;
    this.root.querySelector('#val-trust')!.textContent = `${snap.publicTrust}%`;
    this.root.querySelector('#val-polar')!.textContent = `${snap.polarization}%`;
    this.root.querySelector('#val-ready')!.textContent = `${snap.voterReadiness}%`;
    (this.root.querySelector('#bar-trust') as HTMLElement).style.width = `${snap.publicTrust}%`;
    (this.root.querySelector('#bar-polar') as HTMLElement).style.width = `${snap.polarization}%`;
    (this.root.querySelector('#bar-ready') as HTMLElement).style.width = `${snap.voterReadiness}%`;
    this.root.querySelector('#val-briefs')!.textContent = `${snap.unlockedBriefIds.length}/${ROUNDS.length * 4}`;

    // Update bottom desk dock
    for (const id of ['media', 'psych', 'ethics', 'ling'] as DeskId[]) {
      const btn = this.root.querySelector(`.dock-btn[data-desk="${id}"]`)!;
      btn.classList.toggle('active', snap.activeDesk === id);
      const badge = this.root.querySelector(`#dock-status-${id}`)!;
      const done = this.store.isTaskCompleted(this.store.getTaskIdForDesk(id));
      badge.textContent = done ? 'DONE ✓' : 'NEW';
      badge.className = `dock-status ${done ? 'done' : 'pending'}`;
    }

    // Tutorial card visibility
    const showTut =
      isPlaying &&
      snap.tutorialStep >= 0 &&
      snap.tutorialStep < TUTORIAL_STEPS.length &&
      !snap.activeDesk &&
      !this.pendingConcept &&
      this.store.pendingRoundBanner === null;

    this.tutorialEl.classList.toggle('hidden', !showTut);
    if (showTut) {
      const step = TUTORIAL_STEPS[snap.tutorialStep];
      this.root.querySelector('#tut-step-tag')!.textContent = `GUIDED TOUR · ${snap.tutorialStep + 1} / ${TUTORIAL_STEPS.length}`;
      this.root.querySelector('#tut-title')!.textContent = step.title;
      this.root.querySelector('#tut-body')!.textContent = step.body;
      this.root.querySelector('#tut-hint')!.textContent = step.actionRequired
        ? 'Tap the glowing amber Psychology Desk or click Start First Task →'
        : '';
      this.root.querySelector('#tut-next-btn')!.textContent = step.actionRequired
        ? 'Open Psychology Desk →'
        : 'Next →';
    }

    // Desk console visibility
    if (isPlaying && snap.activeDesk && !this.pendingConcept) {
      this.renderConsole(snap.activeDesk);
      this.consoleBackdropEl.classList.remove('hidden');
    } else {
      this.consoleBackdropEl.classList.add('hidden');
    }

    // Round advance banner
    if (isPlaying && this.store.pendingRoundBanner !== null) {
      this.renderRoundBanner(this.store.pendingRoundBanner);
      this.roundOverlayEl.classList.remove('hidden');
    } else {
      this.roundOverlayEl.classList.add('hidden');
    }

    // Ballot Outcome screen
    if (isOver) {
      this.renderOutcomeModal(snap);
      this.outcomeOverlayEl.classList.remove('hidden');
    } else {
      this.outcomeOverlayEl.classList.add('hidden');
    }
  }

  private renderConsole(desk: DeskId): void {
    const meta = DESK_META[desk];
    const round = this.store.getCurrentRound();
    const taskTitle = round[desk].title;

    this.consoleKickerEl.textContent = `${meta.name} · ${meta.discipline}`;
    this.consoleKickerEl.style.color = meta.colorHex;
    this.consoleTitleEl.textContent = taskTitle;
    this.panels.renderDesk(desk, this.consoleBodyEl, this.consoleFooterEl);
  }

  private renderConceptModal(): void {
    const guide = this.pendingConcept;
    if (!guide) {
      this.conceptOverlayEl.classList.add('hidden');
      return;
    }
    const card = this.root.querySelector('#concept-card')!;
    card.innerHTML = `
      <div class="modal-kicker">${guide.kicker}</div>
      <h2 class="modal-title">${guide.title}</h2>
      <p class="modal-body">${guide.plainDefinition}</p>
      <div class="example-box">${guide.realWorldExample}</div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="btn-primary" id="concept-ok-btn" type="button">${guide.ctaLabel}</button>
      </div>
    `;
    this.conceptOverlayEl.classList.remove('hidden');

    card.querySelector('#concept-ok-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      const targetDesk = this.pendingDeskAfterConcept;
      this.pendingConcept = null;
      this.pendingDeskAfterConcept = null;
      this.conceptOverlayEl.classList.add('hidden');
      if (targetDesk) {
        this.store.openDesk(targetDesk);
        this.renderConsole(targetDesk);
      }
    });
  }

  private renderBriefsModal(): void {
    if (!this.briefsOpen) {
      this.briefsOverlayEl.classList.add('hidden');
      return;
    }
    const card = this.root.querySelector('#briefs-card')!;
    const unlocked = this.store.unlockedBriefs;

    card.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <div>
          <div class="modal-kicker">Civic Archive · Policy Briefs</div>
          <h2 class="modal-title" style="margin-bottom:2px;">Unlocked Insights (${unlocked.length} / ${ROUNDS.length * 4})</h2>
        </div>
        <button class="hud-btn" id="briefs-close-btn" type="button">✕ Close</button>
      </div>
      <div class="brief-list">
        ${
          unlocked.length === 0
            ? `<div class="brief-item">Complete your first desk assignment to unlock your first real-world Policy Brief and glossary card!</div>`
            : unlocked
                .map(
                  (b) => `
              <div class="brief-item" style="border-left:4px solid ${DESK_META[b.desk].colorHex}">
                <div style="font-family:var(--font-display);font-size:12px;color:${DESK_META[b.desk].colorHex};text-transform:uppercase;">
                  ${DESK_META[b.desk].name} · Round ${b.roundIndex + 1}
                </div>
                <div style="font-family:var(--font-display);font-size:16px;color:#fff;margin:2px 0 4px 0;">${b.title}</div>
                <p style="font-size:13px;color:var(--text-main);margin:0 0 6px 0;line-height:1.45;">${b.summary}</p>
                <div style="font-size:12px;color:var(--text-muted);">
                  <strong style="color:#fde68a">${b.keyTerm}:</strong> ${b.keyDefinition}
                </div>
              </div>`,
                )
                .join('')
        }
      </div>
    `;

    this.briefsOverlayEl.classList.remove('hidden');
    card.querySelector('#briefs-close-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      this.briefsOpen = false;
      this.briefsOverlayEl.classList.add('hidden');
      this.render(this.store.getSnapshot());
    });
  }

  private renderRoundBanner(roundIndex: number): void {
    const r = ROUNDS[roundIndex];
    const card = this.root.querySelector('#round-card')!;
    card.innerHTML = `
      <div class="modal-kicker">Round Complete · Metrovale Update</div>
      <h2 class="modal-title">${r.badge}: ${r.title}</h2>
      <p class="modal-body">${r.cityPulse}</p>
      <div class="example-box">
        Public Trust is now <strong>${this.store.publicTrust}%</strong> and Polarization has shifted to <strong>${this.store.polarization}%</strong>. All four desks have fresh assignments ready!
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="btn-primary" id="round-continue-btn" type="button">Begin ${r.badge} →</button>
      </div>
    `;
    card.querySelector('#round-continue-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      this.store.dismissRoundBanner();
    });
  }

  private renderOutcomeModal(snap: GameStateSnapshot): void {
    const harmony = Math.round((snap.publicTrust + (100 - snap.polarization)) / 2);
    const tier =
      harmony >= 80
        ? {
            title: 'United & Informed Civic Model',
            desc: 'Metrovale cast a record-turnout, well-informed vote on Measure T-7! Neighbors debated calmly, misinformation fell flat, fairness safeguards protected every ward, and multilingual guides reached every home.',
          }
        : harmony >= 60
          ? {
              title: 'Constructive Civic Consensus',
              desc: 'Residents went to the polls with strong clarity and lower polarization. Your four humanities desks turned a heated transit debate into a thoughtful community decision.',
            }
          : {
              title: 'Close & Spirited Ballot',
              desc: 'Metrovale completed its vote on Measure T-7, though some neighborhoods still felt hesitant. Replay to boost Public Trust even higher!',
            };

    const card = this.root.querySelector('#outcome-card')!;
    card.innerHTML = `
      <div class="modal-kicker">Measure T-7 · Final Ballot Outcome</div>
      <h2 class="modal-title">${tier.title}</h2>
      <p class="modal-body">${tier.desc}</p>
      <div class="outcome-stats">
        <div class="stat-tile">
          <div class="num" style="color:var(--trust)">${snap.publicTrust}%</div>
          <div class="lbl">Public Trust</div>
        </div>
        <div class="stat-tile">
          <div class="num" style="color:var(--polar)">${snap.polarization}%</div>
          <div class="lbl">Polarization</div>
        </div>
        <div class="stat-tile">
          <div class="num" style="color:var(--gold)">${snap.unlockedBriefIds.length}</div>
          <div class="lbl">Policy Briefs</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <button class="btn-secondary" id="outcome-briefs-btn" type="button">Review Policy Briefs</button>
        <button class="btn-primary" id="outcome-replay-btn" type="button">Play Again</button>
      </div>
    `;

    card.querySelector('#outcome-briefs-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      this.briefsOpen = true;
      this.renderBriefsModal();
    });

    card.querySelector('#outcome-replay-btn')!.addEventListener('click', () => {
      this.audio.playClick();
      this.panels.reset();
      this.store.resetToPlaying();
    });
  }
}
