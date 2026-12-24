import { GLOSSARY_TERMS, SCENARIOS, TRADITIONS, TUTORIAL_STEPS } from './data';
import { GlossaryTerm, JournalEntry, ScenarioData, ScreenState, TraditionId } from './types';

export interface UIActions {
  onStart: (resume: boolean) => void;
  onSelectTradition: (t: TraditionId) => void;
  onScaleChange: (val: number) => void;
  onApplyWisdom: () => void;
  onNextScenario: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onTutorialNext: () => void;
  onTutorialSkip: () => void;
  onDismissTermPopup: () => void;
  onOpenTerm: (termId: string) => void;
  onOpenGlossary: () => void;
  onOpenJournal: () => void;
  onCloseModal: () => void;
}

export interface UIViewState {
  screen: ScreenState;
  hasSavedProgress: boolean;
  scenarioIndex: number;
  score: number;
  stress: number;
  scaleValue: number;
  selectedTradition: TraditionId | null;
  muted: boolean;
  tutorialActive: boolean;
  tutorialStep: number;
  activeTermPopup: GlossaryTerm | null;
  feedbackBanner: { kind: 'hint' | 'success'; text: string } | null;
  resolvedCurrent: boolean;
  unlockedTerms: string[];
  journal: JournalEntry[];
  openModal: 'none' | 'glossary' | 'journal';
}

export class HarmonyUI {
  private root: HTMLElement;
  private actions: UIActions;
  private isCoarsePointer = false;

  // Cached DOM references
  private titleOverlay!: HTMLElement;
  private titleStartBtn!: HTMLButtonElement;
  private titleContinueBtn!: HTMLButtonElement;
  private titleMuteBtn!: HTMLButtonElement;

  private hudBar!: HTMLElement;
  private hudProgress!: HTMLElement;
  private hudScore!: HTMLElement;
  private hudStressPill!: HTMLElement;
  private hudStressText!: HTMLElement;
  private hudStressStatus!: HTMLElement;
  private hudHeartIcon!: HTMLElement;
  private hudMuteBtn!: HTMLButtonElement;

  private deskPanel!: HTMLElement;
  private scenarioCategory!: HTMLElement;
  private scenarioTitle!: HTMLElement;
  private scenarioMeta!: HTMLElement;
  private scenarioBody!: HTMLElement;
  private feedbackEl!: HTMLElement;

  private scaleSlider!: HTMLInputElement;
  private scaleReadout!: HTMLElement;
  private scaleHintCopy!: HTMLElement;

  private cardsContainer!: HTMLElement;
  private cardButtons = new Map<TraditionId, HTMLButtonElement>();
  private applyBtn!: HTMLButtonElement;

  private resolutionBox!: HTMLElement;
  private resolutionTitle!: HTMLElement;
  private resolutionText!: HTMLElement;
  private resolutionToolName!: HTMLElement;
  private resolutionToolList!: HTMLElement;
  private nextScenarioBtn!: HTMLButtonElement;

  private tutorialModal!: HTMLElement;
  private tutorialBadge!: HTMLElement;
  private tutorialTitle!: HTMLElement;
  private tutorialBody!: HTMLElement;
  private tutorialTip!: HTMLElement;
  private tutorialNextBtn!: HTMLButtonElement;

  private termModal!: HTMLElement;
  private termBadge!: HTMLElement;
  private termTitle!: HTMLElement;
  private termPron!: HTMLElement;
  private termPlain!: HTMLElement;
  private termExample!: HTMLElement;

  private drawerModal!: HTMLElement;
  private drawerTitle!: HTMLElement;
  private drawerBody!: HTMLElement;

  private summaryOverlay!: HTMLElement;
  private summaryScore!: HTMLElement;
  private summaryJournalList!: HTMLElement;

  private lastScenarioRendered = -1;

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    this.buildDOM();
  }

  private buildDOM(): void {
    this.root.innerHTML = `
      <!-- Title Overlay -->
      <div class="hd-title-overlay" id="hd-title-overlay">
        <div class="hd-title-card">
          <div class="hd-crest-row">
            <img src="assets/sprites/emblem_confucian.png" alt="Confucianism" class="hd-mini-emblem" />
            <img src="assets/sprites/lotus_bloom.png" alt="Harmony Lotus" class="hd-mini-emblem hd-mini-lotus" />
            <img src="assets/sprites/emblem_daoist.png" alt="Daoism" class="hd-mini-emblem" />
            <img src="assets/sprites/emblem_buddhist.png" alt="Buddhism" class="hd-mini-emblem" />
          </div>
          <p class="hd-kicker">Comparative Philosophy Studio</p>
          <h1 class="hd-title">Scholar’s Harmony Desk</h1>
          <p class="hd-subtitle">
            Guide K–12 students through everyday school conflicts, peer pressure, and personal stress
            by balancing <strong>Action</strong> and <strong>Patience</strong> with timeless Eastern wisdom.
          </p>
          <div class="hd-title-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-start-btn">Begin Practice</button>
            <button type="button" class="hd-btn hd-btn-secondary hd-hidden" id="hd-continue-btn">Continue Journey</button>
            <button type="button" class="hd-btn hd-btn-ghost" id="hd-title-mute-btn">Sound: On</button>
          </div>
        </div>
      </div>

      <!-- Top HUD Bar -->
      <header class="hd-hud hd-hidden" id="hd-hud">
        <div class="hd-hud-left">
          <div class="hd-pill" id="hd-progress-pill">Scenario 1 / 5</div>
          <div class="hd-pill hd-pill-amber" id="hd-score-pill">Harmony: 0</div>
        </div>
        <div class="hd-hud-center">
          <div class="hd-stress-pill" id="hd-stress-pill" aria-live="polite">
            <span class="hd-heart-icon" id="hd-heart-icon" aria-hidden="true">♥</span>
            <span class="hd-stress-label">Stress</span>
            <strong id="hd-stress-val">72%</strong>
            <span class="hd-stress-status" id="hd-stress-status">Tense</span>
          </div>
        </div>
        <div class="hd-hud-right">
          <button type="button" class="hd-icon-btn" id="hd-glossary-btn" title="Philosophical Glossary">Terms</button>
          <button type="button" class="hd-icon-btn" id="hd-journal-btn" title="Harmony Journal">Journal</button>
          <button type="button" class="hd-icon-btn" id="hd-hud-mute-btn" title="Toggle Audio">Sound</button>
        </div>
      </header>

      <!-- Main Gameplay Desk Control Panel -->
      <section class="hd-panel hd-hidden" id="hd-desk-panel">
        <div class="hd-scenario-head">
          <span class="hd-tag" id="hd-scenario-cat">School Teamwork</span>
          <span class="hd-meta" id="hd-scenario-meta">Maya · 7th Grade</span>
        </div>
        <h2 class="hd-scenario-title" id="hd-scenario-title">The Unfinished Science Board</h2>
        <p class="hd-scenario-body" id="hd-scenario-body"></p>

        <div class="hd-feedback hd-hidden" id="hd-feedback"></div>

        <!-- Active Decision Controls -->
        <div id="hd-decision-zone">
          <div class="hd-scale-box">
            <div class="hd-scale-header">
              <span class="hd-scale-end hd-end-patience">Patience</span>
              <span class="hd-scale-readout" id="hd-scale-readout">Balanced (50)</span>
              <span class="hd-scale-end hd-end-action">Action</span>
            </div>
            <div class="hd-scale-controls">
              <button type="button" class="hd-nudge-btn" id="hd-scale-minus" aria-label="More Patience">−</button>
              <input type="range" min="0" max="100" value="50" id="hd-scale-slider" class="hd-slider" aria-label="Balance Scale between Patience and Action" />
              <button type="button" class="hd-nudge-btn" id="hd-scale-plus" aria-label="More Action">+</button>
            </div>
            <p class="hd-scale-hint" id="hd-scale-hint"></p>
          </div>

          <div class="hd-cards" id="hd-cards"></div>

          <div class="hd-apply-row">
            <button type="button" class="hd-btn hd-btn-primary hd-apply-btn" id="hd-apply-btn" disabled>
              Select a Tradition to Apply Wisdom
            </button>
          </div>
        </div>

        <!-- Resolution Reflection Box -->
        <div class="hd-resolution hd-hidden" id="hd-resolution-box">
          <div class="hd-res-header">
            <img src="assets/sprites/lotus_bloom.png" alt="Lotus Bloom" class="hd-res-lotus" />
            <div>
              <p class="hd-kicker">Harmony Restored</p>
              <h3 class="hd-res-title" id="hd-res-title"></h3>
            </div>
          </div>
          <p class="hd-res-text" id="hd-res-text"></p>
          <div class="hd-tool-card">
            <p class="hd-tool-label">Real-World Skill Added to Harmony Journal</p>
            <strong class="hd-tool-name" id="hd-res-tool-name"></strong>
            <ul class="hd-tool-list" id="hd-res-tool-list"></ul>
          </div>
          <button type="button" class="hd-btn hd-btn-primary hd-next-btn" id="hd-next-btn">Next Student →</button>
        </div>
      </section>

      <!-- Interactive Tutorial Wizard -->
      <div class="hd-modal-backdrop hd-hidden" id="hd-tutorial-modal">
        <div class="hd-modal-card hd-tutorial-card">
          <div class="hd-modal-top">
            <span class="hd-tag" id="hd-tut-badge">Step 1 of 4</span>
            <button type="button" class="hd-link-btn" id="hd-tut-skip">Skip Tutorial</button>
          </div>
          <h3 class="hd-modal-title" id="hd-tut-title"></h3>
          <p class="hd-modal-body" id="hd-tut-body"></p>
          <div class="hd-tip-box" id="hd-tut-tip"></div>
          <div class="hd-modal-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-tut-next">Next Step →</button>
          </div>
        </div>
      </div>

      <!-- Automatic Term Explanation Pop-up -->
      <div class="hd-modal-backdrop hd-hidden" id="hd-term-modal">
        <div class="hd-modal-card hd-term-card">
          <div class="hd-modal-top">
            <span class="hd-tag" id="hd-term-badge">New Concept</span>
            <span class="hd-pron" id="hd-term-pron"></span>
          </div>
          <h3 class="hd-modal-title" id="hd-term-title"></h3>
          <p class="hd-modal-body" id="hd-term-plain"></p>
          <div class="hd-example-box">
            <strong>Everyday K–12 Example:</strong>
            <span id="hd-term-example"></span>
          </div>
          <div class="hd-modal-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-term-ok">Got It — Continue</button>
          </div>
        </div>
      </div>

      <!-- Glossary / Journal Drawer Modal -->
      <div class="hd-modal-backdrop hd-hidden" id="hd-drawer-modal">
        <div class="hd-modal-card hd-drawer-card">
          <div class="hd-modal-top">
            <h3 class="hd-modal-title" id="hd-drawer-title">Glossary</h3>
            <button type="button" class="hd-icon-btn" id="hd-drawer-close" aria-label="Close">✕</button>
          </div>
          <div class="hd-drawer-scroll" id="hd-drawer-body"></div>
        </div>
      </div>

      <!-- End-of-Journey Harmony Journal & Real-Life Action Plan -->
      <div class="hd-title-overlay hd-hidden" id="hd-summary-overlay">
        <div class="hd-summary-card">
          <div class="hd-res-header">
            <img src="assets/sprites/lotus_bloom.png" alt="Lotus" class="hd-res-lotus" />
            <div>
              <p class="hd-kicker">Practice Complete</p>
              <h2 class="hd-title hd-summary-title">Your Harmony Journal & Real-Life Action Plan</h2>
            </div>
          </div>
          <p class="hd-summary-score" id="hd-summary-score"></p>
          <div class="hd-summary-scroll" id="hd-summary-list"></div>
          <div class="hd-title-actions">
            <button type="button" class="hd-btn hd-btn-primary" id="hd-replay-btn">Practice Again</button>
          </div>
        </div>
      </div>
    `;

    this.titleOverlay = this.q('#hd-title-overlay');
    this.titleStartBtn = this.q('#hd-start-btn');
    this.titleContinueBtn = this.q('#hd-continue-btn');
    this.titleMuteBtn = this.q('#hd-title-mute-btn');

    this.hudBar = this.q('#hd-hud');
    this.hudProgress = this.q('#hd-progress-pill');
    this.hudScore = this.q('#hd-score-pill');
    this.hudStressPill = this.q('#hd-stress-pill');
    this.hudStressText = this.q('#hd-stress-val');
    this.hudStressStatus = this.q('#hd-stress-status');
    this.hudHeartIcon = this.q('#hd-heart-icon');
    this.hudMuteBtn = this.q('#hd-hud-mute-btn');

    this.deskPanel = this.q('#hd-desk-panel');
    this.scenarioCategory = this.q('#hd-scenario-cat');
    this.scenarioTitle = this.q('#hd-scenario-title');
    this.scenarioMeta = this.q('#hd-scenario-meta');
    this.scenarioBody = this.q('#hd-scenario-body');
    this.feedbackEl = this.q('#hd-feedback');

    this.scaleSlider = this.q('#hd-scale-slider');
    this.scaleReadout = this.q('#hd-scale-readout');
    this.scaleHintCopy = this.q('#hd-scale-hint');
    this.cardsContainer = this.q('#hd-cards');
    this.applyBtn = this.q('#hd-apply-btn');

    this.resolutionBox = this.q('#hd-resolution-box');
    this.resolutionTitle = this.q('#hd-res-title');
    this.resolutionText = this.q('#hd-res-text');
    this.resolutionToolName = this.q('#hd-res-tool-name');
    this.resolutionToolList = this.q('#hd-res-tool-list');
    this.nextScenarioBtn = this.q('#hd-next-btn');

    this.tutorialModal = this.q('#hd-tutorial-modal');
    this.tutorialBadge = this.q('#hd-tut-badge');
    this.tutorialTitle = this.q('#hd-tut-title');
    this.tutorialBody = this.q('#hd-tut-body');
    this.tutorialTip = this.q('#hd-tut-tip');
    this.tutorialNextBtn = this.q('#hd-tut-next');

    this.termModal = this.q('#hd-term-modal');
    this.termBadge = this.q('#hd-term-badge');
    this.termTitle = this.q('#hd-term-title');
    this.termPron = this.q('#hd-term-pron');
    this.termPlain = this.q('#hd-term-plain');
    this.termExample = this.q('#hd-term-example');

    this.drawerModal = this.q('#hd-drawer-modal');
    this.drawerTitle = this.q('#hd-drawer-title');
    this.drawerBody = this.q('#hd-drawer-body');

    this.summaryOverlay = this.q('#hd-summary-overlay');
    this.summaryScore = this.q('#hd-summary-score');
    this.summaryJournalList = this.q('#hd-summary-list');

    // Device-aware scale instructions
    this.scaleHintCopy.textContent = this.isCoarsePointer
      ? 'Slide or tap − / + (or drag the desk scale) to balance Patience and Action.'
      : 'Drag the scale on the desk, move the slider, or press Left / Right keys.';

    // Bind events
    this.titleStartBtn.addEventListener('click', () => this.actions.onStart(false));
    this.titleContinueBtn.addEventListener('click', () => this.actions.onStart(true));
    this.titleMuteBtn.addEventListener('click', () => this.actions.onToggleMute());
    this.hudMuteBtn.addEventListener('click', () => this.actions.onToggleMute());

    this.q('#hd-glossary-btn').addEventListener('click', () => this.actions.onOpenGlossary());
    this.q('#hd-journal-btn').addEventListener('click', () => this.actions.onOpenJournal());
    this.q('#hd-drawer-close').addEventListener('click', () => this.actions.onCloseModal());

    this.scaleSlider.addEventListener('input', () => {
      this.actions.onScaleChange(Number(this.scaleSlider.value));
    });
    this.q('#hd-scale-minus').addEventListener('click', () => {
      this.actions.onScaleChange(Math.max(0, Number(this.scaleSlider.value) - 8));
    });
    this.q('#hd-scale-plus').addEventListener('click', () => {
      this.actions.onScaleChange(Math.min(100, Number(this.scaleSlider.value) + 8));
    });

    this.applyBtn.addEventListener('click', () => this.actions.onApplyWisdom());
    this.nextScenarioBtn.addEventListener('click', () => this.actions.onNextScenario());
    this.q('#hd-replay-btn').addEventListener('click', () => this.actions.onRestart());

    this.tutorialNextBtn.addEventListener('click', () => this.actions.onTutorialNext());
    this.q('#hd-tut-skip').addEventListener('click', () => this.actions.onTutorialSkip());
    this.q('#hd-term-ok').addEventListener('click', () => this.actions.onDismissTermPopup());

    this.buildTraditionCards();
  }

  private buildTraditionCards(): void {
    this.cardsContainer.innerHTML = '';
    this.cardButtons.clear();
    const order: TraditionId[] = ['confucianism', 'daoism', 'buddhism'];
    for (const id of order) {
      const meta = TRADITIONS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hd-trad-card';
      btn.dataset.tradition = id;
      btn.innerHTML = `
        <img src="${meta.emblemPath}" alt="${meta.name}" class="hd-trad-emblem" />
        <div class="hd-trad-text">
          <div class="hd-trad-head">
            <strong class="hd-trad-name">${meta.name}</strong>
            <span class="hd-trad-sub">${meta.subtitle}</span>
          </div>
          <p class="hd-trad-action" data-role="action-title"></p>
          <p class="hd-trad-desc" data-role="action-desc"></p>
        </div>
      `;
      btn.addEventListener('click', () => this.actions.onSelectTradition(id));
      this.cardsContainer.appendChild(btn);
      this.cardButtons.set(id, btn);
    }
  }

  public render(state: UIViewState): void {
    // 1. Screen visibility
    const showTerm =
      state.screen === 'playing' && !state.tutorialActive && state.activeTermPopup !== null;
    const showDrawer = state.screen === 'playing' && state.openModal !== 'none';
    const hasModalOpen =
      state.screen === 'playing' && (state.tutorialActive || showTerm || showDrawer);

    this.toggle(this.titleOverlay, state.screen === 'title');
    this.toggle(this.hudBar, state.screen === 'playing' && !state.tutorialActive);
    this.toggle(this.deskPanel, state.screen === 'playing' && !hasModalOpen);
    this.toggle(this.summaryOverlay, state.screen === 'gameover');

    // Title buttons
    this.toggle(this.titleContinueBtn, state.hasSavedProgress);
    this.titleMuteBtn.textContent = state.muted ? 'Sound: Off' : 'Sound: On';
    this.hudMuteBtn.textContent = state.muted ? 'Muted' : 'Sound';

    if (state.screen === 'playing') {
      const scenario = SCENARIOS[Math.min(state.scenarioIndex, SCENARIOS.length - 1)];

      // HUD
      this.hudProgress.textContent = `Scenario ${state.scenarioIndex + 1} / ${SCENARIOS.length}`;
      this.hudScore.textContent = `Harmony: ${state.score}`;

      // Stress heartbeat meter
      const roundedStress = Math.round(state.stress);
      this.hudStressText.textContent = `${roundedStress}%`;
      const level = roundedStress < 38 ? 'calm' : roundedStress < 68 ? 'steady' : 'tense';
      this.hudStressPill.dataset.level = level;
      this.hudStressStatus.textContent =
        level === 'calm' ? 'Serene' : level === 'steady' ? 'Steady' : 'Tense';
      const beatDur = (1.15 - (roundedStress / 100) * 0.62).toFixed(2);
      this.hudHeartIcon.style.animationDuration = `${beatDur}s`;

      // Scenario text (only rebuild clickable chips when scenario changes)
      if (this.lastScenarioRendered !== state.scenarioIndex) {
        this.lastScenarioRendered = state.scenarioIndex;
        this.renderScenarioContent(scenario);
      }

      // Scale readout
      this.scaleSlider.value = String(Math.round(state.scaleValue));
      const v = Math.round(state.scaleValue);
      const zoneLabel =
        v < 35 ? 'Reflective Patience' : v > 65 ? 'Proactive Action' : 'Centered Balance';
      this.scaleReadout.textContent = `${zoneLabel} (${v})`;

      // Tradition card selection
      for (const [id, btn] of this.cardButtons.entries()) {
        btn.classList.toggle('is-selected', state.selectedTradition === id);
      }

      // Apply button state
      if (state.selectedTradition) {
        this.applyBtn.disabled = false;
        this.applyBtn.textContent = `Apply ${TRADITIONS[state.selectedTradition].name}`;
      } else {
        this.applyBtn.disabled = true;
        this.applyBtn.textContent = 'Choose a Tradition Above';
      }

      // Feedback banner
      if (state.feedbackBanner) {
        this.feedbackEl.classList.remove('hd-hidden', 'is-hint', 'is-success');
        this.feedbackEl.classList.add(
          state.feedbackBanner.kind === 'success' ? 'is-success' : 'is-hint',
        );
        this.feedbackEl.textContent = state.feedbackBanner.text;
      } else {
        this.feedbackEl.classList.add('hd-hidden');
      }

      // Decision vs Resolution view
      this.toggle(this.q('#hd-decision-zone'), !state.resolvedCurrent);
      this.toggle(this.resolutionBox, state.resolvedCurrent);
      if (state.resolvedCurrent) {
        this.resolutionTitle.textContent = scenario.resolutionTitle;
        this.resolutionText.textContent = scenario.resolutionReflection;
        this.resolutionToolName.textContent = scenario.realWorldToolName;
        this.resolutionToolList.innerHTML = scenario.realWorldToolSteps
          .map((step) => `<li>${step}</li>`)
          .join('');
        this.nextScenarioBtn.textContent =
          state.scenarioIndex >= SCENARIOS.length - 1
            ? 'View Harmony Journal →'
            : 'Next Student →';
      }
    }

    // Tutorial modal
    this.toggle(this.tutorialModal, state.screen === 'playing' && state.tutorialActive);
    if (state.tutorialActive) {
      const step = TUTORIAL_STEPS[Math.min(state.tutorialStep, TUTORIAL_STEPS.length - 1)];
      this.tutorialBadge.textContent = `Guide · Step ${state.tutorialStep + 1} of ${TUTORIAL_STEPS.length}`;
      this.tutorialTitle.textContent = step.title;
      this.tutorialBody.textContent = step.body;
      this.tutorialTip.textContent = `Tip: ${step.tip}`;
      this.tutorialNextBtn.textContent =
        state.tutorialStep >= TUTORIAL_STEPS.length - 1 ? 'Start Helping Students' : 'Next Step →';
    }

    // Automatic term explanation popup (shown after tutorial is dismissed)
    this.toggle(this.termModal, showTerm);
    if (showTerm && state.activeTermPopup) {
      const t = state.activeTermPopup;
      this.termBadge.textContent =
        t.tradition === 'general' ? 'New Scholar Tool' : `${TRADITIONS[t.tradition].name} Concept`;
      this.termTitle.textContent = t.term;
      this.termPron.textContent = t.pronunciation;
      this.termPlain.textContent = t.plainExplanation;
      this.termExample.textContent = t.everydayExample;
    }

    // Glossary / Journal drawer
    this.toggle(this.drawerModal, showDrawer);
    if (showDrawer) {
      this.renderDrawer(state.openModal, state.unlockedTerms, state.journal);
    }

    // End summary
    if (state.screen === 'gameover') {
      this.renderSummary(state.score, state.journal);
    }
  }

  private renderScenarioContent(scenario: ScenarioData): void {
    this.scenarioCategory.textContent = scenario.category;
    this.scenarioMeta.textContent = `${scenario.studentName} · ${scenario.studentGrade}`;
    this.scenarioTitle.textContent = scenario.title;

    // Dilemma text + interactive term chips
    this.scenarioBody.innerHTML = '';
    const textSpan = document.createElement('span');
    textSpan.textContent = scenario.dilemmaText;
    this.scenarioBody.appendChild(textSpan);

    if (scenario.highlightTerms.length > 0) {
      const chipRow = document.createElement('div');
      chipRow.className = 'hd-term-chips';
      for (const tid of scenario.highlightTerms) {
        const term = GLOSSARY_TERMS[tid];
        if (!term) continue;
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'hd-term-chip';
        chip.textContent = `? ${term.term}`;
        chip.addEventListener('click', () => this.actions.onOpenTerm(tid));
        chipRow.appendChild(chip);
      }
      this.scenarioBody.appendChild(chipRow);
    }

    // Update tradition card actions for this scenario
    for (const [id, btn] of this.cardButtons.entries()) {
      const app = scenario.approaches[id];
      const titleEl = btn.querySelector('[data-role="action-title"]');
      const descEl = btn.querySelector('[data-role="action-desc"]');
      if (titleEl) titleEl.textContent = app.actionTitle;
      if (descEl) descEl.textContent = app.actionSummary;
    }
  }

  private renderDrawer(
    mode: 'none' | 'glossary' | 'journal',
    unlockedTerms: string[],
    journal: JournalEntry[],
  ): void {
    if (mode === 'glossary') {
      this.drawerTitle.textContent = 'Philosophical Terms (Plain-English Guide)';
      const ids = unlockedTerms.length > 0 ? unlockedTerms : Object.keys(GLOSSARY_TERMS);
      this.drawerBody.innerHTML = ids
        .map((id) => GLOSSARY_TERMS[id])
        .filter(Boolean)
        .map(
          (t) => `
          <article class="hd-drawer-item">
            <div class="hd-drawer-item-head">
              <strong>${t.term}</strong>
              <span class="hd-pron">${t.pronunciation}</span>
            </div>
            <p>${t.plainExplanation}</p>
            <p class="hd-drawer-ex"><em>In everyday life:</em> ${t.everydayExample}</p>
          </article>
        `,
        )
        .join('');
    } else if (mode === 'journal') {
      this.drawerTitle.textContent = 'Harmony Journal & Real-Life Skills';
      if (journal.length === 0) {
        this.drawerBody.innerHTML =
          '<p class="hd-empty-note">Resolve your first student dilemma to record your first real-world harmony skill here.</p>';
      } else {
        this.drawerBody.innerHTML = journal
          .map(
            (entry) => `
            <article class="hd-drawer-item">
              <div class="hd-drawer-item-head">
                <strong>${entry.realWorldToolName}</strong>
                <span class="hd-tag">${TRADITIONS[entry.tradition].name}</span>
              </div>
              <p class="hd-drawer-sub">${entry.studentName} — ${entry.scenarioTitle}</p>
              <ul class="hd-tool-list">
                ${entry.realWorldToolSteps.map((s) => `<li>${s}</li>`).join('')}
              </ul>
            </article>
          `,
          )
          .join('');
      }
    }
  }

  private renderSummary(score: number, journal: JournalEntry[]): void {
    this.summaryScore.textContent = `Total Harmony Score: ${score} · ${journal.length} Real-World Life Skills Collected`;
    this.summaryJournalList.innerHTML = journal
      .map(
        (entry, i) => `
        <article class="hd-drawer-item">
          <div class="hd-drawer-item-head">
            <strong>${i + 1}. ${entry.realWorldToolName}</strong>
            <span class="hd-tag">${TRADITIONS[entry.tradition].name}</span>
          </div>
          <p class="hd-drawer-sub">${entry.studentName} · Final Stress ${Math.round(entry.finalStress)}%</p>
          <p>${entry.reflection}</p>
          <ul class="hd-tool-list">
            ${entry.realWorldToolSteps.map((s) => `<li>${s}</li>`).join('')}
          </ul>
        </article>
      `,
      )
      .join('');
  }

  private toggle(el: HTMLElement, visible: boolean): void {
    el.classList.toggle('hd-hidden', !visible);
  }

  private q<T extends HTMLElement>(selector: string): T {
    const el = this.root.querySelector<T>(selector);
    if (!el) throw new Error(`Missing UI element: ${selector}`);
    return el;
  }
}
