import { GameAudio } from './audio';
import { CONCEPTS, PUZZLE_LEVELS } from './data/puzzles';
import { bindAutoSave, DEFAULT_PROGRESS, hydrateProgress, persistProgress } from './storage';
import { SyntaxTreeCanvas } from './treeRenderer';
import type {
  AttachmentTarget,
  GameStateSnapshot,
  PuzzleLevel,
  SavedProgress,
  ScreenState,
} from './types';

interface TutorialStepSpec {
  badge: string;
  text: string;
  highlight: AttachmentTarget | null;
  requiresTarget?: AttachmentTarget;
  showNextBtn: boolean;
}

const TUTORIAL_STEPS: TutorialStepSpec[] = [
  {
    badge: 'TUTORIAL 1/4',
    text: 'Welcome, Syntactician! One sentence can hide TWO meanings. Look at the highlighted phrase "with the telescope"—where it hooks onto the tree changes the story!',
    highlight: null,
    showNextBtn: true,
  },
  {
    badge: 'TUTORIAL 2/4',
    text: 'Try it! Drag the amber branch onto the teal VP (Verb Phrase) node—or tap VP—to show that YOU used the telescope to see!',
    highlight: 'VP',
    requiresTarget: 'VP',
    showNextBtn: false,
  },
  {
    badge: 'TUTORIAL 3/4',
    text: 'Whoa, the cartoon flipped! Hooking to VP changed HOW the action happened. Now drag or tap the blue NP (Noun Phrase) node to give the telescope to the astronomer!',
    highlight: 'NP',
    requiresTarget: 'NP',
    showNextBtn: false,
  },
  {
    badge: 'TUTORIAL 4/4',
    text: 'Brilliant! You unlocked both meanings and earned your first sticker. Every puzzle works just like this—have fun untangling!',
    highlight: null,
    showNextBtn: true,
  },
];

class AmbiguityTreeGame {
  private audio = new GameAudio();
  private treeCanvas: SyntaxTreeCanvas;
  private progress: SavedProgress = structuredClone(DEFAULT_PROGRESS);

  // Runtime state
  private screen: ScreenState = 'title';
  private paused = false;
  private levelIndex = 0;
  private score = 0;
  private attachedTo: AttachmentTarget | null = null;
  private discoveredTargets: AttachmentTarget[] = [];
  private timerRemaining = 45;
  private inGracePeriod = false;
  private earnedBonusThisLevel = false;

  // Modals & tutorial
  private tutorialStep = -1; // -1 = inactive, 0..3 = active step
  private conceptQueue: string[] = [];
  private activeConceptId: string | null = null;
  private levelCompleteModal = false;
  private stickerBookOpen = false;
  private glossaryOpen = false;

  // Title preview animation timer
  private titlePreviewClock = 0;
  private titlePreviewTarget: AttachmentTarget = 'VP';

  // Game loop
  private rafId = 0;
  private lastTimestamp = 0;
  private lastGamepadButtons: boolean[] = [];
  private flipTimeout: number | null = null;

  // DOM references
  private elApp = document.getElementById('app') as HTMLElement;
  private elHudBar = document.getElementById('hud-bar') as HTMLElement;
  private elHudLevelNum = document.getElementById('hud-level-num') as HTMLElement;
  private elHudLevelTitle = document.getElementById('hud-level-title') as HTMLElement;
  private elHudScore = document.getElementById('hud-score') as HTMLElement;
  private elTimerBox = document.getElementById('timer-box') as HTMLElement;
  private elTimerLabel = document.getElementById('timer-label') as HTMLElement;
  private elTimerValue = document.getElementById('timer-value') as HTMLElement;
  private elTimerFill = document.getElementById('timer-fill') as HTMLElement;
  private elHintCount = document.getElementById('hud-hint-count') as HTMLElement;
  private elStickerCount = document.getElementById('hud-sticker-count') as HTMLElement;
  private elMuteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

  private elSentenceText = document.getElementById('sentence-text') as HTMLElement;
  private elGoalStepPill = document.getElementById('goal-step-pill') as HTMLElement;
  private elDotVP = document.getElementById('dot-vp') as HTMLElement;
  private elDotNP = document.getElementById('dot-np') as HTMLElement;
  private elGoalTitle = document.getElementById('goal-title') as HTMLElement;
  private elGoalQuestion = document.getElementById('goal-question') as HTMLElement;

  private elCartoonCard = document.getElementById('cartoon-card') as HTMLElement;
  private elCartoonImg = document.getElementById('cartoon-img') as HTMLImageElement;
  private elCartoonVeil = document.getElementById('cartoon-unattached-veil') as HTMLElement;
  private elCartoonTagBadge = document.getElementById('cartoon-tag-badge') as HTMLElement;
  private elCartoonCaption = document.getElementById('cartoon-caption') as HTMLElement;

  private elHintBanner = document.getElementById('hint-banner') as HTMLElement;
  private elHintText = document.getElementById('hint-text') as HTMLElement;
  private elBtnAttachVP = document.getElementById('btn-attach-vp') as HTMLButtonElement;
  private elBtnAttachNP = document.getElementById('btn-attach-np') as HTMLButtonElement;

  private elTitleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private elControlsNote = document.getElementById('title-controls-note') as HTMLElement;

  private elTutorialCard = document.getElementById('tutorial-card') as HTMLElement;
  private elTutorialBadge = document.getElementById('tutorial-step-badge') as HTMLElement;
  private elTutorialText = document.getElementById('tutorial-text') as HTMLElement;
  private elBtnTutorialNext = document.getElementById('btn-tutorial-next') as HTMLButtonElement;

  private elConceptModal = document.getElementById('concept-modal') as HTMLElement;
  private elConceptTag = document.getElementById('concept-tag') as HTMLElement;
  private elConceptTitle = document.getElementById('concept-title') as HTMLElement;
  private elConceptDef = document.getElementById('concept-def') as HTMLElement;
  private elConceptExample = document.getElementById('concept-example') as HTMLElement;
  private elConceptTip = document.getElementById('concept-tip') as HTMLElement;

  private elCompleteModal = document.getElementById('complete-modal') as HTMLElement;
  private elCompleteRibbon = document.getElementById('complete-ribbon') as HTMLElement;
  private elCompleteTitle = document.getElementById('complete-title') as HTMLElement;
  private elCompleteStickerImg = document.getElementById('complete-sticker-img') as HTMLImageElement;
  private elCompleteStickerName = document.getElementById('complete-sticker-name') as HTMLElement;
  private elCompleteStickerSub = document.getElementById('complete-sticker-sub') as HTMLElement;
  private elCompleteBonusBadge = document.getElementById('complete-bonus-badge') as HTMLElement;
  private elCompleteContext = document.getElementById('complete-context') as HTMLElement;
  private elRewriteVP = document.getElementById('rewrite-vp') as HTMLElement;
  private elRewriteNP = document.getElementById('rewrite-np') as HTMLElement;
  private elBtnNextLevel = document.getElementById('btn-next-level') as HTMLButtonElement;

  private elStickerModal = document.getElementById('sticker-modal') as HTMLElement;
  private elStickerGrid = document.getElementById('sticker-grid') as HTMLElement;

  private elGlossaryModal = document.getElementById('glossary-modal') as HTMLElement;
  private elGlossaryList = document.getElementById('glossary-list') as HTMLElement;

  private elVictoryOverlay = document.getElementById('victory-overlay') as HTMLElement;
  private elVictoryStickerStrip = document.getElementById('victory-sticker-strip') as HTMLElement;
  private elVictoryScore = document.getElementById('victory-score') as HTMLElement;
  private elVictoryStickers = document.getElementById('victory-stickers') as HTMLElement;

  constructor() {
    const canvas = document.getElementById('tree-canvas') as HTMLCanvasElement;
    this.treeCanvas = new SyntaxTreeCanvas(canvas, {
      onAttach: (target) => this.handleAttach(target),
      onPickup: () => {
        this.audio.unlockAndStartBgm();
        this.audio.playPickup();
      },
    });

    this.adaptControlsCopy();
    this.bindUI();
    this.registerWindowHandle();
  }

  async init(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback fonts
    }

    this.progress = await hydrateProgress(PUZZLE_LEVELS.length - 1);
    this.score = this.progress.bestScore;
    bindAutoSave(() => this.progress);

    this.treeCanvas.resize();
    window.addEventListener('resize', () => this.treeCanvas.resize());

    // Preload Level 1 in live preview behind the title card
    this.setupTitlePreview();
    this.updateMuteIcon();

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private adaptControlsCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.elControlsNote.textContent = 'Drag the amber branch or tap VP / NP nodes!';
    }
  }

  private getCurrentLevel(): PuzzleLevel {
    return PUZZLE_LEVELS[this.levelIndex] ?? PUZZLE_LEVELS[0];
  }

  private getCurrentGoalTarget(): AttachmentTarget | null {
    const lvl = this.getCurrentLevel();
    for (const target of lvl.goalOrder) {
      if (!this.discoveredTargets.includes(target)) {
        return target;
      }
    }
    return null;
  }

  private syncOverlayClasses(): void {
    const isTitle = this.screen === 'title';
    const hasModal =
      this.screen === 'gameover' ||
      this.levelCompleteModal ||
      this.activeConceptId !== null ||
      this.stickerBookOpen ||
      this.glossaryOpen;
    this.elApp.classList.toggle('is-title', isTitle);
    this.elApp.classList.toggle('has-modal', hasModal);
  }

  private setupTitlePreview(): void {
    this.screen = 'title';
    this.elTitleOverlay.classList.remove('hidden');
    this.elHudBar.classList.add('hidden');
    this.elVictoryOverlay.classList.add('hidden');
    this.treeCanvas.setInteractive(false);
    this.syncOverlayClasses();

    const lvl = PUZZLE_LEVELS[0];
    this.titlePreviewTarget = 'VP';
    this.treeCanvas.setLevel(lvl, 'VP', 'VP');
    this.renderSentence(lvl);
    this.renderCartoon(lvl, 'VP', false);
    this.renderGoalCard(lvl);
  }

  startPlay(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.elTitleOverlay.classList.add('hidden');
    this.elVictoryOverlay.classList.add('hidden');
    this.elHudBar.classList.remove('hidden');
    this.screen = 'playing';
    this.treeCanvas.setInteractive(true);
    this.syncOverlayClasses();

    const startIdx = this.progress.completedLevels.length >= PUZZLE_LEVELS.length
      ? 0
      : Math.min(this.progress.unlockedLevelIndex, PUZZLE_LEVELS.length - 1);
    this.loadLevel(startIdx);
    requestAnimationFrame(() => this.treeCanvas.resize());
  }

  loadLevel(index: number): void {
    this.levelIndex = Math.max(0, Math.min(PUZZLE_LEVELS.length - 1, index));
    const lvl = this.getCurrentLevel();
    this.attachedTo = null;
    this.discoveredTargets = [];
    this.timerRemaining = lvl.timerSeconds;
    this.inGracePeriod = false;
    this.earnedBonusThisLevel = false;
    this.levelCompleteModal = false;
    this.elCompleteModal.classList.add('hidden');
    this.elHintBanner.classList.add('hidden');

    this.treeCanvas.setLevel(lvl, null, this.getCurrentGoalTarget());
    this.treeCanvas.setHighlightSocket(null);
    this.renderSentence(lvl);
    this.renderCartoon(lvl, null, false);
    this.renderGoalCard(lvl);
    this.renderHud();
    this.updateQuickButtons();

    // Queue concept pop-ups for concepts not yet seen
    this.conceptQueue = lvl.introConceptIds.filter((id) => !this.progress.seenConcepts.includes(id));

    // Level 1 interactive tutorial if not yet completed
    if (this.levelIndex === 0 && !this.progress.tutorialCompleted) {
      this.tutorialStep = 0;
      this.renderTutorial();
    } else {
      this.tutorialStep = -1;
      this.elTutorialCard.classList.add('hidden');
      this.flushConceptQueue();
    }
  }

  private renderSentence(lvl: PuzzleLevel): void {
    const idx = lvl.sentence.toLowerCase().indexOf(lvl.modifierText.toLowerCase());
    if (idx >= 0) {
      const before = lvl.sentence.slice(0, idx);
      const match = lvl.sentence.slice(idx, idx + lvl.modifierText.length);
      const after = lvl.sentence.slice(idx + lvl.modifierText.length);
      this.elSentenceText.innerHTML = `${this.escapeHtml(before)}<span class="hl-mod">${this.escapeHtml(match)}</span>${this.escapeHtml(after)}`;
    } else {
      this.elSentenceText.textContent = lvl.sentence;
    }
  }

  private escapeHtml(str: string): string {
    return str.replace(/[&<>"']/g, (ch) => {
      switch (ch) {
        case '&':
          return '&amp;';
        case '<':
          return '&lt;';
        case '>':
          return '&gt;';
        case '"':
          return '&quot;';
        default:
          return '&#39;';
      }
    });
  }

  private renderGoalCard(lvl: PuzzleLevel): void {
    const goalTarget = this.getCurrentGoalTarget();
    const doneCount = this.discoveredTargets.length;

    this.elDotVP.className = `goal-dot${this.discoveredTargets.includes('VP') ? ' done-vp' : ''}`;
    this.elDotNP.className = `goal-dot${this.discoveredTargets.includes('NP') ? ' done-np' : ''}`;

    if (goalTarget) {
      const spec = lvl.meanings[goalTarget];
      this.elGoalStepPill.textContent = `GOAL ${doneCount + 1} OF 2`;
      this.elGoalTitle.textContent = spec.promptTitle;
      this.elGoalQuestion.textContent = spec.promptQuestion;
    } else {
      this.elGoalStepPill.textContent = 'BOTH FOUND!';
      this.elGoalTitle.textContent = 'Every meaning untangled!';
      this.elGoalQuestion.textContent = 'Tap VP or NP anytime to watch the cartoon flip back and forth.';
    }
  }

  private renderCartoon(lvl: PuzzleLevel, target: AttachmentTarget | null, animateFlip: boolean): void {
    if (!target) {
      // Show neutral blurred preview of first meaning
      this.elCartoonImg.src = lvl.meanings[lvl.goalOrder[0]].sceneImage;
      this.elCartoonVeil.classList.remove('hidden');
      this.elCartoonTagBadge.textContent = 'UNATTACHED';
      this.elCartoonTagBadge.className = 'cartoon-tag-badge tag-none';
      this.elCartoonCaption.textContent = `Attach "${lvl.modifierText}" to VP or NP to flip the cartoon live!`;
      return;
    }

    const spec = lvl.meanings[target];
    this.elCartoonVeil.classList.add('hidden');
    this.elCartoonTagBadge.textContent = target === 'VP' ? 'VP MEANING (ACTION)' : 'NP MEANING (THING)';
    this.elCartoonTagBadge.className = `cartoon-tag-badge ${target === 'VP' ? 'tag-vp' : 'tag-np'}`;
    this.elCartoonCaption.textContent = spec.sceneCaption;

    if (animateFlip) {
      this.elCartoonCard.classList.add('flipping');
      if (this.flipTimeout !== null) {
        window.clearTimeout(this.flipTimeout);
      }
      this.flipTimeout = window.setTimeout(() => {
        this.elCartoonImg.src = spec.sceneImage;
        this.elCartoonCard.classList.remove('flipping');
        this.flipTimeout = null;
      }, 130);
    } else {
      this.elCartoonImg.src = spec.sceneImage;
      this.elCartoonCard.classList.remove('flipping');
    }
  }

  private renderHud(): void {
    const lvl = this.getCurrentLevel();
    this.elHudLevelNum.textContent = `LVL ${lvl.id}/${PUZZLE_LEVELS.length}`;
    this.elHudLevelTitle.textContent = lvl.title;
    this.elHudScore.textContent = String(this.score);
    this.elHintCount.textContent = String(this.progress.bonusHints);
    this.elStickerCount.textContent = `${this.progress.earnedStickers.length}/${PUZZLE_LEVELS.length}`;
    this.renderTimer();
  }

  private renderTimer(): void {
    const lvl = this.getCurrentLevel();
    if (this.inGracePeriod) {
      this.elTimerBox.classList.add('grace');
      this.elTimerLabel.textContent = 'GRACE TIME';
      this.elTimerValue.textContent = 'NO PENALTY';
      this.elTimerFill.style.width = '100%';
    } else {
      this.elTimerBox.classList.remove('grace');
      this.elTimerLabel.textContent = 'BONUS HINT';
      const secs = Math.max(0, Math.ceil(this.timerRemaining));
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      this.elTimerValue.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
      const pct = Math.max(0, Math.min(100, (this.timerRemaining / lvl.timerSeconds) * 100));
      this.elTimerFill.style.width = `${pct}%`;
    }
  }

  private updateQuickButtons(): void {
    this.elBtnAttachVP.classList.toggle('active', this.attachedTo === 'VP');
    this.elBtnAttachNP.classList.toggle('active', this.attachedTo === 'NP');
  }

  handleAttach(target: AttachmentTarget): void {
    if (this.screen !== 'playing' || this.activeConceptId || this.stickerBookOpen || this.glossaryOpen) {
      return;
    }

    this.audio.unlockAndStartBgm();
    const lvl = this.getCurrentLevel();
    const wasSame = this.attachedTo === target;
    this.attachedTo = target;

    const currentGoal = this.getCurrentGoalTarget();
    const matchedGoal = currentGoal === target;
    const isNewDiscovery = !this.discoveredTargets.includes(target);

    this.audio.playAttach();
    if (!wasSame) {
      this.audio.playFlip();
    }

    this.treeCanvas.setAttachment(target, matchedGoal || isNewDiscovery);
    this.renderCartoon(lvl, target, !wasSame);
    this.updateQuickButtons();
    this.elHintBanner.classList.add('hidden');

    if (navigator.vibrate) {
      try {
        navigator.vibrate(matchedGoal ? 18 : 10);
      } catch {
        // Ignore
      }
    }

    // Track discovery
    if (isNewDiscovery) {
      this.discoveredTargets.push(target);
      this.score += matchedGoal ? 150 : 100;
      if (this.score > this.progress.bestScore) {
        this.progress.bestScore = this.score;
      }
      this.audio.playCorrect();

      // Introduce VP / NP concepts cleanly after first attachment on Level 1 if tutorial is skipped
      if (this.tutorialStep === -1) {
        if (target === 'VP' && !this.progress.seenConcepts.includes('vp')) {
          this.conceptQueue.push('vp');
        } else if (target === 'NP' && !this.progress.seenConcepts.includes('np')) {
          this.conceptQueue.push('np');
        }
      }
    }

    this.treeCanvas.setGoalTarget(this.getCurrentGoalTarget());
    this.renderGoalCard(lvl);
    this.renderHud();

    // Advance interactive tutorial if waiting for this target (or if player eagerly attached VP on step 0)
    if (this.tutorialStep >= 0 && this.tutorialStep < TUTORIAL_STEPS.length) {
      const step = TUTORIAL_STEPS[this.tutorialStep];
      if (step.requiresTarget === target) {
        this.tutorialStep++;
        this.renderTutorial();
      } else if (this.tutorialStep === 0 && target === 'VP') {
        this.tutorialStep = 2;
        this.renderTutorial();
      }
    }

    // Check if both meanings discovered!
    if (this.discoveredTargets.length >= 2 && !this.levelCompleteModal) {
      // If tutorial is still on final celebration step, let user dismiss or open after brief delay
      if (this.tutorialStep === 3) {
        this.progress.tutorialCompleted = true;
      }
      this.completeCurrentLevel();
    } else if (this.tutorialStep === -1) {
      this.flushConceptQueue();
    }
  }

  private completeCurrentLevel(): void {
    const lvl = this.getCurrentLevel();
    this.levelCompleteModal = true;
    this.earnedBonusThisLevel = !this.inGracePeriod;

    if (this.earnedBonusThisLevel) {
      this.progress.bonusHints += 1;
      this.score += 100;
    }

    if (!this.progress.completedLevels.includes(lvl.id)) {
      this.progress.completedLevels.push(lvl.id);
    }
    if (!this.progress.earnedStickers.includes(lvl.sticker.id)) {
      this.progress.earnedStickers.push(lvl.sticker.id);
    }
    if (this.levelIndex + 1 > this.progress.unlockedLevelIndex && this.levelIndex + 1 < PUZZLE_LEVELS.length) {
      this.progress.unlockedLevelIndex = this.levelIndex + 1;
    }
    if (this.score > this.progress.bestScore) {
      this.progress.bestScore = this.score;
    }

    // Mark VP/NP as seen after completing Level 1
    if (lvl.id === 1) {
      for (const cid of ['ambiguity', 'vp', 'np']) {
        if (!this.progress.seenConcepts.includes(cid)) {
          this.progress.seenConcepts.push(cid);
        }
      }
      this.progress.tutorialCompleted = true;
      this.tutorialStep = -1;
      this.elTutorialCard.classList.add('hidden');
    }

    void persistProgress(this.progress);
    this.renderHud();
    this.treeCanvas.spawnCelebration();
    this.audio.playSticker();

    // Populate Level Complete modal
    this.elCompleteRibbon.textContent = `LEVEL ${lvl.id} UNTANGLED!`;
    this.elCompleteTitle.textContent = `${lvl.title} — Complete!`;
    this.elCompleteStickerImg.src = lvl.sticker.image;
    this.elCompleteStickerName.textContent = lvl.sticker.name;
    this.elCompleteStickerSub.textContent = lvl.sticker.subtitle;
    this.elCompleteBonusBadge.textContent = this.earnedBonusThisLevel
      ? '⚡ Solved in time! +1 Bonus Hint & +100 pts'
      : '💛 Completed in Grace Time — No Penalty!';
    this.elCompleteContext.textContent = lvl.realWorldContext;
    this.elRewriteVP.textContent = lvl.meanings.VP.clearRewrite;
    this.elRewriteNP.textContent = lvl.meanings.NP.clearRewrite;
    this.elBtnNextLevel.textContent =
      this.levelIndex < PUZZLE_LEVELS.length - 1 ? 'Next Puzzle →' : 'Finish & Celebrate! 🏆';

    this.elCompleteModal.classList.remove('hidden');
  }

  private advanceFromCompleteModal(): void {
    this.audio.playClick();
    this.elCompleteModal.classList.add('hidden');
    this.levelCompleteModal = false;

    if (this.levelIndex < PUZZLE_LEVELS.length - 1) {
      this.loadLevel(this.levelIndex + 1);
    } else {
      this.showVictoryScreen();
    }
  }

  private showVictoryScreen(): void {
    this.screen = 'gameover';
    this.elVictoryScore.textContent = String(this.score);
    this.elVictoryStickers.textContent = `${this.progress.earnedStickers.length}/${PUZZLE_LEVELS.length}`;
    this.elVictoryStickerStrip.innerHTML = '';
    for (const lvl of PUZZLE_LEVELS) {
      const img = document.createElement('img');
      img.src = lvl.sticker.image;
      img.alt = lvl.sticker.name;
      img.title = lvl.sticker.name;
      this.elVictoryStickerStrip.appendChild(img);
    }
    this.elVictoryOverlay.classList.remove('hidden');
  }

  private renderTutorial(): void {
    if (this.tutorialStep < 0 || this.tutorialStep >= TUTORIAL_STEPS.length) {
      this.elTutorialCard.classList.add('hidden');
      this.treeCanvas.setHighlightSocket(null);
      requestAnimationFrame(() => this.treeCanvas.resize());
      return;
    }
    const step = TUTORIAL_STEPS[this.tutorialStep];
    this.elTutorialBadge.textContent = step.badge;
    this.elTutorialText.textContent = step.text;
    this.elBtnTutorialNext.classList.toggle('hidden', !step.showNextBtn);
    this.elTutorialCard.classList.remove('hidden');
    this.treeCanvas.setHighlightSocket(step.highlight);
    this.audio.playPopup();
    requestAnimationFrame(() => this.treeCanvas.resize());
  }

  private flushConceptQueue(): void {
    if (this.activeConceptId || this.levelCompleteModal || this.stickerBookOpen || this.glossaryOpen) {
      return;
    }
    const nextId = this.conceptQueue.shift();
    if (!nextId) return;
    const concept = CONCEPTS[nextId];
    if (!concept) return;

    this.activeConceptId = nextId;
    if (!this.progress.seenConcepts.includes(nextId)) {
      this.progress.seenConcepts.push(nextId);
      void persistProgress(this.progress);
    }

    this.elConceptTag.textContent = concept.tag;
    this.elConceptTag.style.background = concept.color;
    this.elConceptTitle.textContent = concept.term;
    this.elConceptDef.textContent = concept.shortDef;
    this.elConceptExample.textContent = concept.kidExample;
    this.elConceptTip.textContent = concept.realWorldTip;
    this.elConceptModal.classList.remove('hidden');
    this.audio.playPopup();
  }

  private dismissConceptModal(): void {
    this.audio.playClick();
    this.activeConceptId = null;
    this.elConceptModal.classList.add('hidden');
    this.flushConceptQueue();
  }

  private triggerHint(): void {
    this.audio.unlockAndStartBgm();
    const lvl = this.getCurrentLevel();
    const goal = this.getCurrentGoalTarget() ?? lvl.goalOrder[0];
    const spec = lvl.meanings[goal];

    if (this.progress.bonusHints > 0) {
      this.progress.bonusHints -= 1;
      void persistProgress(this.progress);
      this.renderHud();
      this.treeCanvas.setHighlightSocket(goal);
    }

    this.elHintText.textContent = spec.hintText;
    this.elHintBanner.classList.remove('hidden');
    this.audio.playHint();
  }

  private openStickerBook(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.stickerBookOpen = true;
    this.elStickerGrid.innerHTML = '';

    for (let i = 0; i < PUZZLE_LEVELS.length; i++) {
      const lvl = PUZZLE_LEVELS[i];
      const earned = this.progress.earnedStickers.includes(lvl.sticker.id);
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `sticker-tile${earned ? '' : ' locked'}`;
      tile.innerHTML = `
        <img src="${lvl.sticker.image}" alt="${this.escapeHtml(lvl.sticker.name)}" />
        <div class="sticker-tile-title">${earned ? this.escapeHtml(lvl.sticker.name) : '??? Locked'}</div>
        <div class="sticker-tile-lvl">Level ${lvl.id}: ${this.escapeHtml(lvl.title)}</div>
      `;
      tile.addEventListener('click', () => {
        this.audio.playClick();
        this.closeStickerBook();
        this.elCompleteModal.classList.add('hidden');
        this.elVictoryOverlay.classList.add('hidden');
        this.screen = 'playing';
        this.elHudBar.classList.remove('hidden');
        this.loadLevel(i);
      });
      this.elStickerGrid.appendChild(tile);
    }

    this.elStickerModal.classList.remove('hidden');
  }

  private closeStickerBook(): void {
    this.stickerBookOpen = false;
    this.elStickerModal.classList.add('hidden');
  }

  private openGlossary(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.glossaryOpen = true;
    this.elGlossaryList.innerHTML = '';

    for (const key of Object.keys(CONCEPTS)) {
      const c = CONCEPTS[key];
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `
        <div class="glossary-item-head">
          <span class="glossary-tag" style="background:${c.color}">${this.escapeHtml(c.tag)}</span>
          <strong>${this.escapeHtml(c.term)}</strong>
        </div>
        <p>${this.escapeHtml(c.shortDef)}</p>
        <p><strong>Example:</strong> ${this.escapeHtml(c.kidExample)}</p>
      `;
      this.elGlossaryList.appendChild(item);
    }

    this.elGlossaryModal.classList.remove('hidden');
  }

  private closeGlossary(): void {
    this.glossaryOpen = false;
    this.elGlossaryModal.classList.add('hidden');
  }

  private updateMuteIcon(): void {
    this.elMuteBtn.textContent = this.audio.isMuted() ? '🔇' : '🔊';
  }

  private bindUI(): void {
    const startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    startBtn.addEventListener('click', () => this.startPlay());

    // Allow tapping anywhere on title overlay to start cleanly
    this.elTitleOverlay.addEventListener('click', (e) => {
      if (e.target === this.elTitleOverlay) {
        this.startPlay();
      }
    });

    this.elBtnAttachVP.addEventListener('click', () => this.handleAttach('VP'));
    this.elBtnAttachNP.addEventListener('click', () => this.handleAttach('NP'));

    (document.getElementById('btn-hint') as HTMLButtonElement).addEventListener('click', () => this.triggerHint());
    (document.getElementById('btn-close-hint') as HTMLButtonElement).addEventListener('click', () => {
      this.elHintBanner.classList.add('hidden');
    });

    (document.getElementById('btn-stickers') as HTMLButtonElement).addEventListener('click', () =>
      this.openStickerBook(),
    );
    (document.getElementById('btn-close-stickers') as HTMLButtonElement).addEventListener('click', () => {
      this.audio.playClick();
      this.closeStickerBook();
    });

    (document.getElementById('btn-glossary') as HTMLButtonElement).addEventListener('click', () =>
      this.openGlossary(),
    );
    (document.getElementById('btn-close-glossary') as HTMLButtonElement).addEventListener('click', () => {
      this.audio.playClick();
      this.closeGlossary();
    });

    this.elMuteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteIcon();
    });

    // Tutorial controls
    this.elBtnTutorialNext.addEventListener('click', () => {
      this.audio.playClick();
      if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
        this.renderTutorial();
      } else {
        this.tutorialStep = -1;
        this.progress.tutorialCompleted = true;
        void persistProgress(this.progress);
        this.elTutorialCard.classList.add('hidden');
        this.treeCanvas.setHighlightSocket(null);
      }
    });
    (document.getElementById('btn-tutorial-skip') as HTMLButtonElement).addEventListener('click', () => {
      this.audio.playClick();
      this.tutorialStep = -1;
      this.progress.tutorialCompleted = true;
      void persistProgress(this.progress);
      this.elTutorialCard.classList.add('hidden');
      this.treeCanvas.setHighlightSocket(null);
      this.flushConceptQueue();
    });

    // Concept modal
    (document.getElementById('btn-concept-ok') as HTMLButtonElement).addEventListener('click', () =>
      this.dismissConceptModal(),
    );

    // Complete modal
    this.elBtnNextLevel.addEventListener('click', () => this.advanceFromCompleteModal());
    (document.getElementById('btn-complete-stickers') as HTMLButtonElement).addEventListener('click', () =>
      this.openStickerBook(),
    );

    // Victory overlay
    (document.getElementById('btn-victory-book') as HTMLButtonElement).addEventListener('click', () =>
      this.openStickerBook(),
    );
    (document.getElementById('btn-play-again') as HTMLButtonElement).addEventListener('click', () => {
      this.audio.playClick();
      this.elVictoryOverlay.classList.add('hidden');
      this.screen = 'playing';
      this.loadLevel(0);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startPlay();
        return;
      }
      if (this.activeConceptId && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        this.dismissConceptModal();
        return;
      }
      if (this.levelCompleteModal && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.advanceFromCompleteModal();
        return;
      }
      if (this.stickerBookOpen && e.key === 'Escape') {
        this.closeStickerBook();
        return;
      }
      if (this.glossaryOpen && e.key === 'Escape') {
        this.closeGlossary();
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.key === '1' || e.key === 'ArrowLeft') {
        this.handleAttach('VP');
      } else if (e.key === '2' || e.key === 'ArrowRight') {
        this.handleAttach('NP');
      } else if (e.key.toLowerCase() === 'h') {
        this.triggerHint();
      } else if (e.key.toLowerCase() === 'm') {
        this.audio.toggleMute();
        this.updateMuteIcon();
      }
    });
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => pressed[idx] && !this.lastGamepadButtons[idx];

    if (this.screen === 'title' && (justPressed(0) || justPressed(9))) {
      this.startPlay();
    } else if (this.activeConceptId && justPressed(0)) {
      this.dismissConceptModal();
    } else if (this.levelCompleteModal && justPressed(0)) {
      this.advanceFromCompleteModal();
    } else if (this.screen === 'playing') {
      if (justPressed(4) || justPressed(14) || justPressed(2)) {
        this.handleAttach('VP');
      } else if (justPressed(5) || justPressed(15) || justPressed(1)) {
        this.handleAttach('NP');
      } else if (justPressed(3)) {
        this.triggerHint();
      }
    }
    this.lastGamepadButtons = pressed;
  }

  private stepSimulation(dt: number): void {
    this.syncOverlayClasses();
    if (this.paused) return;

    this.treeCanvas.update(dt);

    if (this.screen === 'title') {
      this.titlePreviewClock += dt;
      if (this.titlePreviewClock >= 3.2) {
        this.titlePreviewClock = 0;
        this.titlePreviewTarget = this.titlePreviewTarget === 'VP' ? 'NP' : 'VP';
        const lvl = PUZZLE_LEVELS[0];
        this.treeCanvas.setAttachment(this.titlePreviewTarget, false);
        this.renderCartoon(lvl, this.titlePreviewTarget, true);
      }
      return;
    }

    if (
      this.screen === 'playing' &&
      !this.levelCompleteModal &&
      !this.activeConceptId &&
      !this.stickerBookOpen &&
      !this.glossaryOpen &&
      this.tutorialStep === -1
    ) {
      if (!this.inGracePeriod) {
        this.timerRemaining = Math.max(0, this.timerRemaining - dt);
        if (this.timerRemaining <= 0) {
          this.inGracePeriod = true;
        }
        this.renderTimer();
      }
    }
  }

  private loop(ts: number): void {
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastTimestamp) / 1000));
    this.lastTimestamp = ts;

    this.pollGamepad();
    this.stepSimulation(dt);
    this.treeCanvas.render();

    this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
  }

  getStateSnapshot(): GameStateSnapshot {
    const lvl = this.getCurrentLevel();
    return {
      screen: this.screen,
      score: this.score,
      lives: 3, // No harsh lives loss — K-12 forgiving grace period
      player: {
        levelIndex: this.levelIndex,
        levelId: lvl.id,
        attachedTo: this.attachedTo,
        discoveredTargets: [...this.discoveredTargets],
        currentGoalTarget: this.getCurrentGoalTarget(),
        timerRemaining: Math.round(this.timerRemaining * 10) / 10,
        inGracePeriod: this.inGracePeriod,
        bonusHints: this.progress.bonusHints,
        stickersEarned: this.progress.earnedStickers.length,
      },
      tutorialStep: this.tutorialStep,
      activeConceptId: this.activeConceptId,
      levelCompleteModal: this.levelCompleteModal,
      stickerBookOpen: this.stickerBookOpen,
      glossaryOpen: this.glossaryOpen,
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.treeCanvas.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      attachBranch(target: AttachmentTarget) {
        self.handleAttach(target);
      },
      selectLevel(index: number) {
        self.loadLevel(index);
      },
      startPlay() {
        self.startPlay();
      },
    };
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
  }
}

const game = new AmbiguityTreeGame();
void game.init();
