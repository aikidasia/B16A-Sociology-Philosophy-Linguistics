import {
  CASES,
  CONCEPTS,
  SCAFFOLDING_LEVELS,
  STAGES,
  UPGRADES,
  ageToStage,
  getStageInfo,
} from '../data/curriculum';
import type {
  ConceptId,
  LearnerCase,
  ScaffoldingLevel,
  UpgradeId,
} from '../types';

export interface UIActions {
  onStartWorkshop: (continueSaved: boolean) => void;
  onRunDemo: () => void;
  onSliderChange: (ageYears: number) => void;
  onScaffoldChange: (level: ScaffoldingLevel) => void;
  onApplyCalibration: () => void;
  onNextCase: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onToggleMute: () => void;
  onTutorialComplete: () => void;
  onConceptDismiss: () => void;
  onRestartWorkshop: () => void;
  onSetUpgradesOpen: (open: boolean) => void;
  onSetGlossaryOpen: (open: boolean) => void;
}

export interface UIRenderState {
  screen: 'title' | 'playing' | 'gameover';
  hasSavedProgress: boolean;
  researchPoints: number;
  caseIndex: number;
  totalCases: number;
  masteredCount: number;
  currentCase: LearnerCase;
  sliderAge: number;
  scaffolding: ScaffoldingLevel;
  caseMastered: boolean;
  demoPlayed: boolean;
  unlockedUpgrades: UpgradeId[];
  seenConcepts: ConceptId[];
  muted: boolean;
  feedbackText: string;
  feedbackKind: 'none' | 'success' | 'nudge';
  tutorialStep: number; // -1 when closed, 0..2 when active
  activeConceptModal: ConceptId | null;
  upgradesOpen: boolean;
  glossaryOpen: boolean;
}

const TUTORIAL_STEPS = [
  {
    title: 'Step 1: Observe & Run the Lab Demo',
    body: 'Each learner visits your wooden lab table with a classic cognitive puzzle—like pouring water into a tall skinny glass! Tap the blue Demo button (or tap directly on the table props) to watch how they react.',
  },
  {
    title: 'Step 2: Match Their Stage on the Number Line',
    body: 'Slide the Number Line (0–15+ yrs) to match the learner’s developmental milestone: Sensorimotor, Preoperational, Concrete Operational, or Formal Operational.',
  },
  {
    title: 'Step 3: Tune Vygotsky’s Scaffolding (ZPD)',
    body: 'Pick the right level of coaching—from Minimal Prompt to Full Demo! Watch the student’s expression & Thought Bubble Pips: too little help frustrates them, too much bores them, and the sweet spot triggers a Conceptual Mastery Wave!',
  },
];

export class WorkshopUI {
  private readonly root: HTMLElement;
  private readonly actions: UIActions;
  private lastState: UIRenderState | null = null;

  // Persistent DOM references for smooth slider interaction without full re-render flicker
  private topHudEl!: HTMLElement;
  private tutorialBannerEl!: HTMLElement;
  private feedbackEl!: HTMLElement;
  private dockEl!: HTMLElement;
  private titleOverlayEl!: HTMLElement;
  private modalOverlayEl!: HTMLElement;

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;
    this.buildBaseLayout();
  }

  private buildBaseLayout(): void {
    this.root.innerHTML = '';

    this.topHudEl = document.createElement('div');
    this.topHudEl.className = 'top-hud';

    this.tutorialBannerEl = document.createElement('div');
    this.tutorialBannerEl.className = 'tutorial-banner hidden pointer-auto';

    this.feedbackEl = document.createElement('div');
    this.feedbackEl.className = 'feedback-banner hidden';

    const topWrap = document.createElement('div');
    topWrap.style.display = 'flex';
    topWrap.style.flexDirection = 'column';
    topWrap.style.gap = '4px';
    topWrap.appendChild(this.topHudEl);
    topWrap.appendChild(this.tutorialBannerEl);
    topWrap.appendChild(this.feedbackEl);

    this.dockEl = document.createElement('div');
    this.dockEl.className = 'control-dock pointer-auto';

    this.titleOverlayEl = document.createElement('div');
    this.titleOverlayEl.className = 'overlay-backdrop title-backdrop';

    this.modalOverlayEl = document.createElement('div');
    this.modalOverlayEl.className = 'overlay-backdrop hidden';

    this.root.appendChild(topWrap);
    this.root.appendChild(this.dockEl);
    this.root.appendChild(this.titleOverlayEl);
    this.root.appendChild(this.modalOverlayEl);
  }

  private isBlockingModalOpen(state: UIRenderState): boolean {
    return (
      state.screen === 'gameover' ||
      (state.screen === 'playing' &&
        (Boolean(state.activeConceptModal) || state.upgradesOpen || state.glossaryOpen))
    );
  }

  render(state: UIRenderState): void {
    this.lastState = state;
    this.renderTopHud(state);
    this.renderTutorialBanner(state);
    this.renderFeedback(state);
    this.renderDock(state);
    this.renderTitleOverlay(state);
    this.renderModals(state);
  }

  private renderTopHud(state: UIRenderState): void {
    if (state.screen === 'title' || this.isBlockingModalOpen(state)) {
      this.topHudEl.style.display = 'none';
      return;
    }
    this.topHudEl.style.display = 'flex';

    const canAffordAny = UPGRADES.some(
      (u) => !state.unlockedUpgrades.includes(u.id) && state.researchPoints >= u.cost,
    );

    this.topHudEl.innerHTML = `
      <div class="hud-group pointer-auto">
        <div class="hud-pill" title="Earned Lab Research Points">
          <span>★</span>
          <span class="font-display" style="font-size:17px;color:#b86b11;">${state.researchPoints}</span>
          <span>pts</span>
        </div>
        <div class="hud-pill">
          <span>Case ${Math.min(state.caseIndex + 1, state.totalCases)} / ${state.totalCases}</span>
          <span style="color:#4a9d76;">• ${state.masteredCount} Mastered</span>
        </div>
      </div>
      <div class="hud-group pointer-auto">
        <button class="hud-btn accent" id="btn-upgrades" type="button">
          🧪 Lab Tools
          ${canAffordAny ? '<span class="badge-dot" aria-label="Upgrade available"></span>' : ''}
        </button>
        <button class="hud-btn" id="btn-glossary" type="button">📖 Concepts</button>
        <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle audio">
          ${state.muted ? '🔇' : '🔊'}
        </button>
      </div>
    `;

    this.topHudEl.querySelector('#btn-upgrades')?.addEventListener('click', () => {
      this.actions.onSetUpgradesOpen(true);
    });
    this.topHudEl.querySelector('#btn-glossary')?.addEventListener('click', () => {
      this.actions.onSetGlossaryOpen(true);
    });
    this.topHudEl.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.actions.onToggleMute();
    });
  }

  private renderTutorialBanner(state: UIRenderState): void {
    if (
      state.screen !== 'playing' ||
      state.tutorialStep < 0 ||
      this.isBlockingModalOpen(state)
    ) {
      this.tutorialBannerEl.classList.add('hidden');
      this.tutorialBannerEl.innerHTML = '';
      return;
    }

    const step = TUTORIAL_STEPS[state.tutorialStep] ?? TUTORIAL_STEPS[0];
    const isLast = state.tutorialStep >= TUTORIAL_STEPS.length - 1;
    this.tutorialBannerEl.classList.remove('hidden');
    this.tutorialBannerEl.innerHTML = `
      <div class="tutorial-banner-copy">
        <span class="tutorial-banner-title">${step.title} (${state.tutorialStep + 1}/${TUTORIAL_STEPS.length})</span>
        <span class="tutorial-banner-body">${step.body}</span>
      </div>
      <div class="tutorial-banner-actions">
        <button type="button" class="action-btn secondary" id="btn-tut-skip">Skip</button>
        <button type="button" class="action-btn" id="btn-tut-next">${isLast ? 'Got It!' : 'Next →'}</button>
      </div>
    `;

    this.tutorialBannerEl.querySelector('#btn-tut-skip')?.addEventListener('click', () => {
      this.actions.onTutorialComplete();
    });
    this.tutorialBannerEl.querySelector('#btn-tut-next')?.addEventListener('click', () => {
      if (isLast) {
        this.actions.onTutorialComplete();
      } else if (this.lastState) {
        this.render({ ...this.lastState, tutorialStep: state.tutorialStep + 1 });
      }
    });
  }

  private renderFeedback(state: UIRenderState): void {
    if (
      state.screen !== 'playing' ||
      state.feedbackKind === 'none' ||
      !state.feedbackText ||
      this.isBlockingModalOpen(state)
    ) {
      this.feedbackEl.className = 'feedback-banner hidden';
      this.feedbackEl.textContent = '';
      return;
    }
    this.feedbackEl.className = `feedback-banner ${state.feedbackKind} pointer-auto`;
    this.feedbackEl.textContent = state.feedbackText;
  }

  private renderDock(state: UIRenderState): void {
    if (state.screen !== 'playing' || this.isBlockingModalOpen(state)) {
      this.dockEl.style.display = 'none';
      return;
    }
    this.dockEl.style.display = 'flex';

    const c = state.currentCase;
    const selectedStageId = ageToStage(state.sliderAge);
    const stageInfo = getStageInfo(selectedStageId);
    const hasZpdMeter = state.unlockedUpgrades.includes('zpd_meter');
    const reactionLine = state.demoPlayed ? c.demoReactionPost : c.observationClue;

    const scaffoldButtonsHtml = SCAFFOLDING_LEVELS.map((sc) => {
      const isActive = state.scaffolding === sc.level;
      const isZpd = hasZpdMeter && sc.level >= c.zpdMin && sc.level <= c.zpdMax;
      return `
        <button
          type="button"
          class="scaffold-btn ${isActive ? 'active' : ''} ${isZpd ? 'zpd-hint' : ''}"
          data-scaffold="${sc.level}"
          title="${sc.description}"
        >
          <span>${sc.level}. ${sc.shortLabel}</span>
        </button>
      `;
    }).join('');

    this.dockEl.innerHTML = `
      <div class="dock-header">
        <div class="student-meta">
          <span class="student-name">${c.studentName}</span>
          <span class="age-tag">${c.ageLabel}</span>
          <span class="clue-text">${reactionLine}</span>
        </div>
        <button type="button" class="action-btn demo-btn" id="btn-run-demo">
          ▶ ${c.demoButtonLabel}
        </button>
      </div>

      <div class="dock-controls-grid">
        <div class="control-card">
          <div class="control-label-row">
            <span>Developmental Number Line</span>
            <span class="stage-readout" style="background:${stageInfo.colorHex};color:${stageInfo.id === 'preoperational' ? '#3c2614' : '#fff'};">
              ${stageInfo.shortName} (${state.sliderAge >= 15 ? '15+' : state.sliderAge} yrs)
            </span>
          </div>
          <div class="number-line-wrap">
            <div class="stage-bands">
              <button type="button" class="stage-band-btn sensorimotor" data-jump-age="1">Sensori.<br/>0–2</button>
              <button type="button" class="stage-band-btn preoperational" data-jump-age="4">Preop.<br/>2–7</button>
              <button type="button" class="stage-band-btn concrete" data-jump-age="9">Concrete<br/>7–11</button>
              <button type="button" class="stage-band-btn formal" data-jump-age="14">Formal<br/>12+</button>
            </div>
            <input
              id="age-slider"
              class="stage-slider"
              type="range"
              min="0"
              max="15"
              step="0.5"
              value="${state.sliderAge}"
              aria-label="Developmental stage age number line"
            />
            <div class="age-ticks">
              <span>0y</span><span>2y</span><span>7y</span><span>11y</span><span>15y+</span>
            </div>
          </div>
        </div>

        <div class="control-card">
          <div class="control-label-row">
            <span>Vygotsky Scaffolding (ZPD)</span>
            <span style="font-size:11.5px;color:#6b4e34;">${hasZpdMeter ? '🎯 ZPD Meter On' : 'Tune Help Level'}</span>
          </div>
          <div class="scaffold-buttons">
            ${scaffoldButtonsHtml}
          </div>
        </div>

        <div class="dock-submit-wrap">
          ${
            state.caseMastered
              ? `<button type="button" class="action-btn next-btn" id="btn-next-case">
                  ${state.caseIndex + 1 >= state.totalCases ? 'Finish Lab →' : 'Next Learner →'}
                </button>`
              : `<button type="button" class="action-btn" id="btn-apply">
                  ✓ Test Calibration
                </button>`
          }
        </div>
      </div>
    `;

    this.dockEl.querySelector('#btn-run-demo')?.addEventListener('click', () => {
      this.actions.onRunDemo();
    });

    const slider = this.dockEl.querySelector('#age-slider') as HTMLInputElement | null;
    slider?.addEventListener('input', () => {
      this.actions.onSliderChange(parseFloat(slider.value));
    });

    this.dockEl.querySelectorAll('[data-jump-age]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = parseFloat((btn as HTMLElement).dataset.jumpAge || '4');
        this.actions.onSliderChange(val);
      });
    });

    this.dockEl.querySelectorAll('[data-scaffold]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = parseInt((btn as HTMLElement).dataset.scaffold || '2', 10) as ScaffoldingLevel;
        this.actions.onScaffoldChange(lvl);
      });
    });

    this.dockEl.querySelector('#btn-apply')?.addEventListener('click', () => {
      this.actions.onApplyCalibration();
    });

    this.dockEl.querySelector('#btn-next-case')?.addEventListener('click', () => {
      this.actions.onNextCase();
    });
  }

  private renderTitleOverlay(state: UIRenderState): void {
    if (state.screen !== 'title') {
      this.titleOverlayEl.classList.add('hidden');
      return;
    }
    this.titleOverlayEl.classList.remove('hidden');

    const stagePills = STAGES.map(
      (s) =>
        `<span class="mini-stage-pill" style="background:${s.colorHex};color:${s.id === 'preoperational' ? '#3c2614' : '#fff'};">${s.shortName}</span>`,
    ).join('');

    this.titleOverlayEl.innerHTML = `
      <div class="storybook-card title-card">
        <span class="title-badge">Child Development & Scaffolding Lab</span>
        <h1 class="title-heading">Cognitive Stage Lab</h1>
        <p class="title-sub">
          Step into a sunny developmental-psychology classroom! Run hands-on beaker & puzzle demos, match learners to their cognitive milestone, and tune Vygotsky’s scaffolding right into their Zone of Proximal Development.
        </p>
        <div class="title-pills">${stagePills}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
          <button type="button" class="action-btn" id="btn-start-workshop" style="font-size:20px;padding:12px 28px;">
            ▶ ${state.hasSavedProgress ? 'Continue Workshop' : 'Start Workshop'}
          </button>
          ${
            state.hasSavedProgress
              ? `<button type="button" class="action-btn secondary" id="btn-new-workshop">New Session</button>`
              : ''
          }
        </div>
      </div>
    `;

    this.titleOverlayEl.querySelector('#btn-start-workshop')?.addEventListener('click', () => {
      this.actions.onStartWorkshop(state.hasSavedProgress);
    });
    this.titleOverlayEl.querySelector('#btn-new-workshop')?.addEventListener('click', () => {
      this.actions.onStartWorkshop(false);
    });
  }

  private renderModals(state: UIRenderState): void {
    // Priority: Game Over -> Tutorial -> Concept Popup -> Upgrades -> Glossary
    if (state.screen === 'gameover') {
      this.modalOverlayEl.classList.remove('hidden');
      this.modalOverlayEl.innerHTML = `
        <div class="storybook-card title-card">
          <span class="title-badge">Workshop Complete!</span>
          <h2 class="title-heading" style="font-size:36px;">Master Educator</h2>
          <p class="title-sub">
            You guided all ${CASES.length} young learners through Sensorimotor, Preoperational, Concrete Operational, and Formal Operational milestones—keeping every student in their Zone of Proximal Development!
          </p>
          <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
            <div class="hud-pill">★ ${state.researchPoints} Research Points</div>
            <div class="hud-pill">🧪 ${state.unlockedUpgrades.length} / ${UPGRADES.length} Lab Tools</div>
          </div>
          <div class="tip-box" style="text-align:left;">
            <strong>Takeaway for K–12 & Parents:</strong> Great teaching isn’t about making tasks effortlessly easy or impossibly hard—it’s about matching the learner’s developmental stage and gently fading scaffolding as mastery grows.
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="action-btn" id="btn-replay-workshop">Play Again</button>
          </div>
        </div>
      `;
      this.modalOverlayEl.querySelector('#btn-replay-workshop')?.addEventListener('click', () => {
        this.actions.onRestartWorkshop();
      });
      return;
    }

    if (state.screen === 'playing' && state.activeConceptModal) {
      const concept = CONCEPTS[state.activeConceptModal];
      this.modalOverlayEl.classList.remove('hidden');
      this.modalOverlayEl.innerHTML = `
        <div class="storybook-card">
          <div class="modal-header">
            <div>
              <span class="title-badge" style="margin-bottom:4px;">New Concept Unlocked</span>
              <h3 class="modal-title">${concept.title}</h3>
            </div>
            <button type="button" class="modal-close" id="btn-concept-close" aria-label="Close">✕</button>
          </div>
          <div style="font-size:14px;font-weight:700;color:#b85a2a;">${concept.subtitle}</div>
          <p class="concept-body">${concept.plainExplanation}</p>
          <div class="tip-box">
            <strong>Real-Life Tip:</strong> ${concept.realWorldTip}
          </div>
          <div class="modal-actions">
            <button type="button" class="action-btn" id="btn-concept-ok">Got It!</button>
          </div>
        </div>
      `;
      const dismiss = () => this.actions.onConceptDismiss();
      this.modalOverlayEl.querySelector('#btn-concept-close')?.addEventListener('click', dismiss);
      this.modalOverlayEl.querySelector('#btn-concept-ok')?.addEventListener('click', dismiss);
      return;
    }

    if (state.screen === 'playing' && state.upgradesOpen) {
      const itemsHtml = UPGRADES.map((u) => {
        const owned = state.unlockedUpgrades.includes(u.id);
        const canAfford = state.researchPoints >= u.cost;
        return `
          <div class="upgrade-item ${owned ? 'owned' : ''}">
            <div class="upgrade-info">
              <h4>${u.icon} ${u.name}</h4>
              <p>${u.description}</p>
              <span style="display:inline-block;margin-top:4px;font-size:12px;font-weight:700;color:#2b7a54;">${u.bonusTag}</span>
            </div>
            ${
              owned
                ? `<button type="button" class="upgrade-buy-btn owned-badge" disabled>Equipped ✓</button>`
                : `<button type="button" class="upgrade-buy-btn" data-buy="${u.id}" ${canAfford ? '' : 'disabled'}>★ ${u.cost}</button>`
            }
          </div>
        `;
      }).join('');

      this.modalOverlayEl.classList.remove('hidden');
      this.modalOverlayEl.innerHTML = `
        <div class="storybook-card">
          <div class="modal-header">
            <h3 class="modal-title">🧪 Lab Equipment Upgrades</h3>
            <button type="button" class="modal-close" id="btn-close-upgrades" aria-label="Close">✕</button>
          </div>
          <div style="font-size:14px;color:#6b4e34;">
            Available Research Points: <strong style="color:#b86b11;">★ ${state.researchPoints} pts</strong>
          </div>
          <div class="upgrade-list">${itemsHtml}</div>
        </div>
      `;

      this.modalOverlayEl.querySelector('#btn-close-upgrades')?.addEventListener('click', () => {
        this.actions.onSetUpgradesOpen(false);
      });
      this.modalOverlayEl.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = (btn as HTMLElement).dataset.buy as UpgradeId;
          this.actions.onBuyUpgrade(id);
        });
      });
      return;
    }

    if (state.screen === 'playing' && state.glossaryOpen) {
      const entries = Object.values(CONCEPTS).map((c) => {
        const seen = state.seenConcepts.includes(c.id);
        return `
          <div class="upgrade-item ${seen ? 'owned' : ''}" style="flex-direction:column;align-items:flex-start;gap:6px;">
            <div class="upgrade-info">
              <h4>${seen ? '✓ ' : '• '}${c.title}</h4>
              <p>${c.plainExplanation}</p>
            </div>
            <div style="font-size:12.5px;color:#1f6142;"><strong>Real-Life Tip:</strong> ${c.realWorldTip}</div>
          </div>
        `;
      }).join('');

      this.modalOverlayEl.classList.remove('hidden');
      this.modalOverlayEl.innerHTML = `
        <div class="storybook-card">
          <div class="modal-header">
            <h3 class="modal-title">📖 Developmental Psychology Guide</h3>
            <button type="button" class="modal-close" id="btn-close-glossary" aria-label="Close">✕</button>
          </div>
          <div class="upgrade-list">${entries}</div>
        </div>
      `;
      this.modalOverlayEl.querySelector('#btn-close-glossary')?.addEventListener('click', () => {
        this.actions.onSetGlossaryOpen(false);
      });
      return;
    }

    this.modalOverlayEl.classList.add('hidden');
    this.modalOverlayEl.innerHTML = '';
  }
}
