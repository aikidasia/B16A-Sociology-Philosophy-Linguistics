import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { sound } from './audio';
import { PyramidRenderer } from './canvas/PyramidRenderer';
import {
  CATEGORY_META,
  GLOSSARY_ENTRIES,
  REAL_WORLD_TAKEAWAYS,
  TIERS,
  TUTORIAL_CARDS,
} from './data/content';
import type {
  BeliefCard,
  BeliefCategory,
  ConceptIntro,
  GameHandle,
  GameScreen,
  GameStateSnapshot,
  LockedBlock,
} from './types';

interface SavedProgress {
  bestScore: number;
  victories: number;
}

const MAX_STABILITY = 5;
const TOTAL_PYRAMID_BLOCKS = 10;

class PyramidOfProofGame {
  private renderer: PyramidRenderer;
  private screen: GameScreen = 'title';
  private paused = false;

  // Progression state
  private tutorialActive = false;
  private tutorialStep = 0;
  private tierIndex = 0; // 0..3 corresponding to TIERS[0..3]
  private cardQueue: BeliefCard[] = [];
  private activeCard: BeliefCard | null = null;
  private cardTotalInStage = 0;
  private cardsCompletedInStage = 0;

  private lockedBlocks: LockedBlock[] = [];
  private tierSlotsFilled = [0, 0, 0, 0];

  private score = 0;
  private lives = MAX_STABILITY;
  private streak = 0;
  private totalCorrect = 0;
  private totalMistakes = 0;
  private lensUnlocked = false;
  private lensActive = false;
  private demonActive = false;
  private demonBanished = false;
  private demonWaveTimer = 0;
  private demonBannerTimer = 0;

  private modalOpen = false;
  private glossaryOpen = false;
  private pendingOnModalClose: (() => void) | null = null;

  private saved: SavedProgress = { bestScore: 0, victories: 0 };

  // Drag state
  private dragging = false;
  private dragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private hoveredZone: BeliefCategory | null = null;

  // Gamepad edge-detection
  private prevGamepadButtons: boolean[] = [];

  // Animation loop
  private rafId = 0;
  private lastTimestamp = 0;
  private simClock = 0;

  // DOM refs
  private elTitleScreen = document.getElementById('title-screen')!;
  private elGameplayUi = document.getElementById('gameplay-ui')!;
  private elBestScorePill = document.getElementById('best-score-pill')!;
  private elTitleControlHint = document.getElementById('title-control-hint')!;

  private elHudTier = document.getElementById('hud-tier-label')!;
  private elHudProgress = document.getElementById('hud-progress-label')!;
  private elHudScore = document.getElementById('hud-score')!;
  private elStabilityPillars = document.getElementById('stability-pillars')!;
  private elBtnLens = document.getElementById('btn-lens')!;
  private elBtnGlossary = document.getElementById('btn-glossary')!;
  private elBtnMute = document.getElementById('btn-mute')!;
  private elDemonBanner = document.getElementById('demon-banner')!;

  private elFeedbackStrip = document.getElementById('feedback-strip')!;
  private elFeedbackText = document.getElementById('feedback-text')!;
  private elBtnSkipTutorial = document.getElementById('btn-skip-tutorial')!;

  private elBeliefCard = document.getElementById('belief-card')!;
  private elCardBadge = document.getElementById('card-badge')!;
  private elCardCounter = document.getElementById('card-counter')!;
  private elCardStatement = document.getElementById('card-statement')!;
  private elCardLensBox = document.getElementById('card-lens-box')!;
  private elCardLensText = document.getElementById('card-lens-text')!;
  private elCardDragHint = document.getElementById('card-drag-hint')!;
  private elDragGhost = document.getElementById('drag-ghost')!;

  private elZoneButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>('.drop-zone')
  );

  // Modals
  private elConceptModal = document.getElementById('concept-modal')!;
  private elConceptBadge = document.getElementById('concept-badge')!;
  private elConceptTitle = document.getElementById('concept-title')!;
  private elConceptSummary = document.getElementById('concept-summary')!;
  private elConceptBullets = document.getElementById('concept-bullets')!;
  private elBtnConceptContinue = document.getElementById('btn-concept-continue')!;

  private elGlossaryModal = document.getElementById('glossary-modal')!;
  private elGlossaryList = document.getElementById('glossary-list')!;

  private elGameoverModal = document.getElementById('gameover-modal')!;
  private elGameoverStats = document.getElementById('gameover-stats')!;

  private elVictoryModal = document.getElementById('victory-modal')!;
  private elVictoryStats = document.getElementById('victory-stats')!;
  private elTakeawaysGrid = document.getElementById('takeaways-grid')!;

  constructor() {
    const canvas = document.getElementById('pyramid-canvas') as HTMLCanvasElement;
    this.renderer = new PyramidRenderer(canvas);

    this.populateGlossary();
    this.populateTakeaways();
    this.applyDeviceCopy();
    this.bindEvents();
    this.exposeWindowHandle();

    // Load saved progress and audio asynchronously
    void this.initAsync();
    this.startLoop();
  }

  private async initAsync(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
    try {
      this.saved = await loadState<SavedProgress>('pyramid_of_proof_save_v1', {
        bestScore: 0,
        victories: 0,
      });
      this.renderBestScorePill();
    } catch {
      // ignore storage errors
    }
    try {
      await sound.init();
      this.updateMuteIcon();
    } catch {
      // ignore audio load failures
    }
  }

  private applyDeviceCopy(): void {
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    if (isCoarse) {
      this.elTitleControlHint.textContent =
        'Drag belief tiles into zones or tap any zone directly to sort.';
      this.elCardDragHint.textContent = 'Drag into a zone or tap a zone below';
    }
  }

  private renderBestScorePill(): void {
    if (this.saved.bestScore > 0) {
      this.elBestScorePill.textContent = `Best Score: ${this.saved.bestScore}  •  Pyramids Built: ${this.saved.victories}`;
      this.elBestScorePill.classList.remove('hidden');
    }
  }

  private populateGlossary(): void {
    this.elGlossaryList.innerHTML = GLOSSARY_ENTRIES.map(
      (entry) => `
      <div class="glossary-item">
        <div class="glossary-item-head">
          <span class="glossary-term">${entry.term}</span>
          <span class="glossary-tag">${entry.tag}</span>
        </div>
        <p class="glossary-def">${entry.plainDefinition}</p>
        <p class="glossary-ex">Example: ${entry.example}</p>
      </div>
    `
    ).join('');
  }

  private populateTakeaways(): void {
    this.elTakeawaysGrid.innerHTML = REAL_WORLD_TAKEAWAYS.map(
      (t) => `
      <div class="takeaway-card">
        <strong>${t.title}</strong>
        <span>${t.text}</span>
      </div>
    `
    ).join('');
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    // Title actions
    document.getElementById('btn-start')!.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.startNewGame(false);
    });
    document.getElementById('btn-skip-tut-title')!.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.startNewGame(true);
    });

    // HUD buttons
    this.elBtnLens.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.toggleLens();
    });
    this.elBtnGlossary.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.openGlossary();
    });
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.closeGlossary();
    });
    this.elBtnMute.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      sound.toggleMute();
      this.updateMuteIcon();
    });
    this.elBtnSkipTutorial.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.skipTutorial();
    });

    // Concept modal
    this.elBtnConceptContinue.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.dismissConceptModal();
    });

    // Gameover & Victory
    document.getElementById('btn-retry-tier')!.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.retryCurrentTier();
    });
    document.getElementById('btn-restart-all')!.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.startNewGame(true);
    });
    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      sound.unlockAndStartBgm();
      this.startNewGame(true);
    });

    // Zone direct click/tap
    for (const btn of this.elZoneButtons) {
      btn.addEventListener('click', () => {
        if (this.dragging) return;
        const cat = btn.dataset.category as BeliefCategory;
        if (!cat) return;
        sound.unlockAndStartBgm();
        this.attemptSort(cat);
      });
    }

    // Pointer Drag & Drop on Active Belief Card
    this.elBeliefCard.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.modalOpen || this.glossaryOpen || !this.activeCard) {
        return;
      }
      sound.unlockAndStartBgm();
      this.dragPointerId = e.pointerId;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragging = true;
      this.elBeliefCard.setPointerCapture(e.pointerId);
      this.elBeliefCard.classList.add('dragging');
      this.elDragGhost.textContent = this.activeCard.statement;
      this.elDragGhost.classList.remove('hidden');
      this.updateDragPosition(e.clientX, e.clientY);
      sound.playSfx('pickup', { rate: 1.0, jitter: 0.05 });
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.dragging || e.pointerId !== this.dragPointerId) return;
      this.updateDragPosition(e.clientX, e.clientY);
    });

    const finishDrag = (e: PointerEvent) => {
      if (!this.dragging || e.pointerId !== this.dragPointerId) return;
      this.dragging = false;
      this.dragPointerId = null;
      this.elBeliefCard.classList.remove('dragging');
      this.elDragGhost.classList.add('hidden');
      const targetCat = this.hoveredZone;
      this.clearHoveredZones();

      if (targetCat) {
        this.attemptSort(targetCat, e.clientX, e.clientY);
      } else {
        // If user just clicked the card without dragging, do nothing
        const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
        if (dist > 40) {
          sound.playSfx('pickup', { rate: 0.8 });
        }
      }
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        sound.unlockAndStartBgm();
        this.startNewGame(false);
        return;
      }

      if (this.glossaryOpen) {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'g') {
          e.preventDefault();
          this.closeGlossary();
        }
        return;
      }

      if (this.modalOpen) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          this.dismissConceptModal();
        }
        return;
      }

      if (this.screen !== 'playing') return;

      const key = e.key.toLowerCase();
      if (key === '1') this.attemptSort('empirical');
      else if (key === '2') this.attemptSort('rational');
      else if (key === '3') this.attemptSort('opinion');
      else if (key === '4') this.attemptSort('gettier');
      else if (key === 'l' && this.lensUnlocked) this.toggleLens();
      else if (key === 'g') this.openGlossary();
      else if (key === 'm') {
        sound.toggleMute();
        this.updateMuteIcon();
      }
    });
  }

  private updateDragPosition(x: number, y: number): void {
    this.elDragGhost.style.left = `${x}px`;
    this.elDragGhost.style.top = `${y}px`;

    let found: BeliefCategory | null = null;
    for (const btn of this.elZoneButtons) {
      if (btn.classList.contains('locked')) continue;
      const rect = btn.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        found = btn.dataset.category as BeliefCategory;
        btn.classList.add('drag-over');
      } else {
        btn.classList.remove('drag-over');
      }
    }
    this.hoveredZone = found;
  }

  private clearHoveredZones(): void {
    this.hoveredZone = null;
    for (const btn of this.elZoneButtons) {
      btn.classList.remove('drag-over');
    }
  }

  private updateMuteIcon(): void {
    const muted = sound.isMuted();
    this.elBtnMute.innerHTML = muted
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
    this.elBtnMute.setAttribute('aria-pressed', String(muted));
  }

  // ==================== GAME FLOW ====================

  startNewGame(skipTutorial = false): void {
    this.screen = 'playing';
    this.score = 0;
    this.lives = MAX_STABILITY;
    this.streak = 0;
    this.totalCorrect = 0;
    this.totalMistakes = 0;
    this.lockedBlocks = [];
    this.tierSlotsFilled = [0, 0, 0, 0];
    this.lensUnlocked = false;
    this.lensActive = false;
    this.demonActive = false;
    this.demonBanished = false;
    this.demonWaveTimer = 0;
    this.demonBannerTimer = 0;

    this.elTitleScreen.classList.add('hidden');
    this.elGameoverModal.classList.add('hidden');
    this.elVictoryModal.classList.add('hidden');
    this.elGameplayUi.classList.remove('hidden');
    this.elDemonBanner.classList.add('hidden');
    this.elBtnLens.classList.add('hidden');
    this.elBtnLens.classList.remove('active');

    this.renderer.setMode('playing');
    this.renderer.setState(this.lockedBlocks, false, false);
    this.renderHud();

    if (skipTutorial) {
      this.tutorialActive = false;
      this.startTier(0);
    } else {
      this.startTutorial();
    }
  }

  private startTutorial(): void {
    this.tutorialActive = true;
    this.tutorialStep = 0;
    this.cardQueue = [...TUTORIAL_CARDS];
    this.cardTotalInStage = TUTORIAL_CARDS.length;
    this.cardsCompletedInStage = 0;
    this.activeCard = this.cardQueue.shift() ?? null;

    this.showConceptModal(
      {
        badge: 'WELCOME • EPISTEMOLOGY ARCHITECT',
        title: 'Build the Pyramid of Proof',
        summary:
          'Epistemology is the study of how we know what is truly true. Let\'s practice sorting 2 beliefs before we build the real pyramid!',
        bullets: [
          {
            label: 'Step 1: Lock Solid Evidence',
            text: 'Drag or tap "Empirical Evidence" for facts we can measure and test with our senses.',
            color: 'cyan',
          },
          {
            label: 'Step 2: Toss Out Mere Opinion',
            text: 'Drag or tap "Mere Opinion" to discard personal tastes and guesses so they never weaken your tower.',
            color: 'rose',
          },
        ],
        ctaLabel: 'Start Practice',
      },
      () => {
        this.renderTutorialState();
      }
    );
  }

  private renderTutorialState(): void {
    this.updateZoneAvailability(['empirical', 'opinion']);
    this.renderActiveCard();
    this.renderHud();

    if (this.tutorialStep === 0) {
      this.setFeedback(
        'Practice 1 of 2: This fact can be measured with a thermometer. Drag it into Empirical Evidence (or tap the cyan zone)!',
        'tutorial',
        true
      );
      this.setTutorialSpotlight('empirical');
    } else {
      this.setFeedback(
        'Practice 2 of 2: Pizza toppings are personal taste, not testable truth. Send it to the Mere Opinion discard bin!',
        'tutorial',
        true
      );
      this.setTutorialSpotlight('opinion');
    }
  }

  skipTutorial(): void {
    if (!this.tutorialActive) return;
    this.tutorialActive = false;
    this.clearTutorialSpotlight();
    this.lockedBlocks = [];
    this.tierSlotsFilled = [0, 0, 0, 0];
    this.renderer.setState(this.lockedBlocks, false, false);
    this.startTier(0);
  }

  private startTier(index: number): void {
    this.tierIndex = index;
    const tier = TIERS[index];
    this.tutorialActive = false;
    this.clearTutorialSpotlight();

    // Restore 1 stability pillar between tiers (up to max)
    if (index > 0 && this.lives < MAX_STABILITY) {
      this.lives = Math.min(MAX_STABILITY, this.lives + 1);
    }

    this.cardQueue = [...tier.cards];
    this.cardTotalInStage = tier.cards.length;
    this.cardsCompletedInStage = 0;
    this.activeCard = this.cardQueue.shift() ?? null;

    if (tier.hasLens && !this.lensUnlocked) {
      this.lensUnlocked = true;
      this.lensActive = true;
      this.elBtnLens.classList.remove('hidden');
      this.elBtnLens.classList.add('active');
    }

    this.demonActive = tier.hasDemon;
    this.demonBanished = false;
    this.demonWaveTimer = 4.2;
    this.renderer.setState(this.lockedBlocks, this.demonActive, this.demonBanished);

    this.updateZoneAvailability(tier.unlockedCategories);
    this.renderActiveCard();
    this.renderHud();
    this.hideFeedback();

    this.showConceptModal(tier.intro, () => {
      this.renderActiveCard();
      this.renderHud();
      if (tier.hasDemon) {
        this.setFeedback(
          "Descartes's Demon is watching! Sort each belief carefully to reach the Cogito Capstone.",
          'tutorial',
          false
        );
      }
    });
  }

  private retryCurrentTier(): void {
    this.elGameoverModal.classList.add('hidden');
    this.screen = 'playing';
    this.lives = MAX_STABILITY;
    this.streak = 0;
    // Remove only blocks locked in the current tier so earlier tiers stay intact
    this.lockedBlocks = this.lockedBlocks.filter((b) => b.tierIndex < this.tierIndex);
    this.tierSlotsFilled[this.tierIndex] = 0;
    this.renderer.setMode('playing');
    this.renderer.setState(this.lockedBlocks, this.demonActive, false);
    this.startTier(this.tierIndex);
  }

  private updateZoneAvailability(unlocked: BeliefCategory[]): void {
    for (const btn of this.elZoneButtons) {
      const cat = btn.dataset.category as BeliefCategory;
      const isUnlocked = unlocked.includes(cat);
      btn.classList.toggle('locked', !isUnlocked);
      btn.disabled = !isUnlocked;
      const lockLabel = btn.querySelector('.zone-lock-label');
      if (lockLabel) {
        lockLabel.classList.toggle('hidden', isUnlocked);
      }
    }
  }

  private setTutorialSpotlight(cat: BeliefCategory): void {
    for (const btn of this.elZoneButtons) {
      btn.classList.toggle('tutorial-spotlight', btn.dataset.category === cat);
    }
  }

  private clearTutorialSpotlight(): void {
    for (const btn of this.elZoneButtons) {
      btn.classList.remove('tutorial-spotlight');
    }
  }

  // ==================== SORTING LOGIC ====================

  attemptSort(chosen: BeliefCategory, originX?: number, originY?: number): boolean {
    if (this.screen !== 'playing' || this.modalOpen || this.glossaryOpen || !this.activeCard) {
      return false;
    }

    // Ignore clicks on locked zones
    const allowed = this.tutorialActive
      ? (['empirical', 'opinion'] as BeliefCategory[])
      : TIERS[this.tierIndex].unlockedCategories;
    if (!allowed.includes(chosen)) return false;

    const card = this.activeCard;

    if (chosen === card.category) {
      // CORRECT!
      this.totalCorrect += 1;
      this.streak += 1;
      const points = this.tutorialActive ? 50 : 100 + Math.min(this.streak - 1, 5) * 20;
      this.score += points;
      this.cardsCompletedInStage += 1;

      const isPyramidStone = chosen === 'empirical' || chosen === 'rational';

      if (isPyramidStone) {
        if (this.tutorialActive) {
          // Practice stone pulse
          this.renderer.triggerGoldenPulse(0, chosen, false);
          sound.playSfx('lock');
        } else {
          this.lockPyramidBlock(card, chosen);
        }
      } else {
        sound.playSfx('discard');
        this.renderer.triggerDiscardPuff(CATEGORY_META[chosen].colorHex);
      }

      if (navigator.vibrate) {
        try {
          navigator.vibrate(14);
        } catch {
          // ignore
        }
      }

      this.setFeedback(card.successNote, 'success', this.tutorialActive);
      this.advanceCard();
      return true;
    } else {
      // MISTAKE!
      this.totalMistakes += 1;
      this.streak = 0;
      sound.playSfx('shatter');
      this.renderer.triggerShatter(originX, originY);

      if (navigator.vibrate) {
        try {
          navigator.vibrate([25, 30, 25]);
        } catch {
          // ignore
        }
      }

      // Shake belief card
      this.elBeliefCard.classList.remove('shake-error');
      void this.elBeliefCard.offsetWidth;
      this.elBeliefCard.classList.add('shake-error');

      this.setFeedback(card.mistakeHint, 'error', this.tutorialActive);

      // In tutorial, don't penalize stability; in gameplay, stability drops by 1
      if (!this.tutorialActive) {
        this.lives = Math.max(0, this.lives - 1);
        this.renderHud();
        if (this.lives <= 0) {
          this.triggerGameOver();
        }
      }
      return false;
    }
  }

  private lockPyramidBlock(card: BeliefCard, category: 'empirical' | 'rational'): void {
    const rowCapacities = [4, 3, 2, 1];
    let targetRow = this.tierIndex;

    if (card.isCogito) {
      targetRow = 3;
      this.tierSlotsFilled[3] = 1;
      this.lockedBlocks.push({
        tierIndex: 3,
        slotIndex: 0,
        category: 'rational',
        label: 'Cogito',
        isCogito: true,
        lockAnim: 0,
      });
      this.demonBanished = true;
      this.demonActive = false;
      this.elDemonBanner.classList.add('hidden');
      this.renderer.setState(this.lockedBlocks, false, true);
      this.renderer.triggerGoldenPulse(3, 'rational', true);
      sound.playSfx('tier_clear');
      return;
    }

    // For Tier 4 non-Cogito proofs, they reinforce the pyramid with a golden shield pulse
    if (this.tierIndex === 3) {
      this.renderer.triggerGoldenPulse(2, category, false);
      sound.playSfx('lock', { rate: 1.08 });
      return;
    }

    const slot = this.tierSlotsFilled[targetRow];
    if (slot < rowCapacities[targetRow]) {
      this.tierSlotsFilled[targetRow] += 1;
      this.lockedBlocks.push({
        tierIndex: targetRow,
        slotIndex: slot,
        category,
        label: CATEGORY_META[category].shortTitle,
        lockAnim: 0,
      });
      this.renderer.setState(this.lockedBlocks, this.demonActive, this.demonBanished);
      this.renderer.triggerGoldenPulse(targetRow, category, false);
      sound.playSfx('lock', { rate: 0.96 + slot * 0.04 });
    }
  }

  private advanceCard(): void {
    if (this.cardQueue.length > 0) {
      this.activeCard = this.cardQueue.shift() ?? null;
      if (this.tutorialActive) {
        this.tutorialStep += 1;
        this.renderTutorialState();
      } else {
        this.renderActiveCard();
        this.renderHud();
      }
      return;
    }

    // Stage complete!
    this.activeCard = null;
    if (this.tutorialActive) {
      this.tutorialActive = false;
      this.clearTutorialSpotlight();
      sound.playSfx('tier_clear');
      this.startTier(0);
    } else if (this.tierIndex + 1 < TIERS.length) {
      sound.playSfx('tier_clear');
      this.startTier(this.tierIndex + 1);
    } else {
      this.triggerVictory();
    }
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.renderer.setMode('gameover');
    this.elGameoverStats.innerHTML = `
      <div class="stat-box"><div class="stat-value">${this.score}</div><div class="stat-label">Score</div></div>
      <div class="stat-box"><div class="stat-value">${this.lockedBlocks.length} / ${TOTAL_PYRAMID_BLOCKS}</div><div class="stat-label">Blocks Locked</div></div>
      <div class="stat-box"><div class="stat-value">Tier ${this.tierIndex + 1}</div><div class="stat-label">Current Tier</div></div>
    `;
    this.elGameoverModal.classList.remove('hidden');
  }

  private triggerVictory(): void {
    this.screen = 'victory';
    this.demonActive = false;
    this.demonBanished = true;
    const stabilityBonus = this.lives * 120;
    this.score += stabilityBonus;
    const totalAttempts = this.totalCorrect + this.totalMistakes;
    const accuracy = totalAttempts > 0 ? Math.round((this.totalCorrect / totalAttempts) * 100) : 100;

    this.renderer.setMode('victory');
    this.renderer.setState(this.lockedBlocks, false, true);
    this.renderHud();

    // Persist best score
    this.saved = {
      bestScore: Math.max(this.saved.bestScore, this.score),
      victories: this.saved.victories + 1,
    };
    void saveState('pyramid_of_proof_save_v1', this.saved);

    this.elVictoryStats.innerHTML = `
      <div class="stat-box"><div class="stat-value">${this.score}</div><div class="stat-label">Final Score</div></div>
      <div class="stat-box"><div class="stat-value">${accuracy}%</div><div class="stat-label">Accuracy</div></div>
      <div class="stat-box"><div class="stat-value">+${stabilityBonus}</div><div class="stat-label">Stability Bonus</div></div>
    `;
    this.elVictoryModal.classList.remove('hidden');
  }

  // ==================== UI RENDERING ====================

  private renderHud(): void {
    const tierName = this.tutorialActive ? 'Interactive Tutorial' : TIERS[this.tierIndex].name;
    this.elHudTier.textContent = tierName;
    this.elHudProgress.textContent = `${this.lockedBlocks.length} / ${TOTAL_PYRAMID_BLOCKS} Blocks`;
    this.elHudScore.textContent = String(this.score);

    this.elStabilityPillars.innerHTML = '';
    for (let i = 0; i < MAX_STABILITY; i++) {
      const pip = document.createElement('span');
      pip.className = i < this.lives ? 'pillar-pip' : 'pillar-pip cracked';
      this.elStabilityPillars.appendChild(pip);
    }
  }

  private renderActiveCard(): void {
    const card = this.activeCard;
    if (!card) return;

    this.elCardBadge.textContent = card.isCogito
      ? 'FINAL CAPSTONE • THE COGITO'
      : this.tutorialActive
        ? 'PRACTICE BELIEF'
        : 'INCOMING BELIEF';
    this.elCardCounter.textContent = `${Math.min(this.cardsCompletedInStage + 1, this.cardTotalInStage)} / ${this.cardTotalInStage}`;
    this.elCardStatement.textContent = card.statement;
    this.elBeliefCard.classList.toggle('cogito-card', Boolean(card.isCogito));

    if (this.lensUnlocked && this.lensActive) {
      this.elCardLensBox.classList.remove('hidden');
      this.elCardLensText.textContent = card.sourceMethod;
    } else {
      this.elCardLensBox.classList.add('hidden');
    }
  }

  private toggleLens(): void {
    if (!this.lensUnlocked) return;
    this.lensActive = !this.lensActive;
    this.elBtnLens.classList.toggle('active', this.lensActive);
    sound.playSfx('lens');
    this.renderActiveCard();
  }

  private setFeedback(
    text: string,
    tone: 'success' | 'error' | 'tutorial',
    showSkipTutorial: boolean
  ): void {
    this.elFeedbackText.textContent = text;
    this.elFeedbackStrip.classList.remove('hidden', 'tone-success', 'tone-error', 'tone-tutorial');
    this.elFeedbackStrip.classList.add(`tone-${tone}`);
    this.elBtnSkipTutorial.classList.toggle('hidden', !showSkipTutorial);
  }

  private hideFeedback(): void {
    this.elFeedbackStrip.classList.add('hidden');
  }

  // ==================== MODALS ====================

  private showConceptModal(intro: ConceptIntro, onClose: () => void): void {
    this.modalOpen = true;
    this.pendingOnModalClose = onClose;
    this.elConceptBadge.textContent = intro.badge;
    this.elConceptTitle.textContent = intro.title;
    this.elConceptSummary.textContent = intro.summary;
    this.elBtnConceptContinue.textContent = intro.ctaLabel;
    this.elConceptBullets.innerHTML = intro.bullets
      .map(
        (b) => `
      <div class="concept-bullet color-${b.color}">
        <strong>${b.label}</strong>
        <span>${b.text}</span>
      </div>
    `
      )
      .join('');
    this.elConceptModal.classList.remove('hidden');
  }

  dismissConceptModal(): void {
    if (!this.modalOpen) return;
    this.modalOpen = false;
    this.elConceptModal.classList.add('hidden');
    const cb = this.pendingOnModalClose;
    this.pendingOnModalClose = null;
    if (cb) cb();
  }

  private openGlossary(): void {
    this.glossaryOpen = true;
    this.elGlossaryModal.classList.remove('hidden');
  }

  private closeGlossary(): void {
    this.glossaryOpen = false;
    this.elGlossaryModal.classList.add('hidden');
  }

  // ==================== SIMULATION & LOOP ====================

  private stepSimulation(dt: number): void {
    this.simClock += dt;
    this.renderer.update(dt);

    // Descartes's Demon periodic doubt-waves in Tier 4
    if (
      this.screen === 'playing' &&
      this.demonActive &&
      !this.demonBanished &&
      !this.modalOpen &&
      !this.glossaryOpen
    ) {
      this.demonWaveTimer -= dt;
      if (this.demonWaveTimer <= 0) {
        this.demonWaveTimer = 7.5;
        this.renderer.spawnDoubtWave();
        sound.playSfx('wave', { volume: 0.55 });
        this.demonBannerTimer = 2.8;
        this.elDemonBanner.classList.remove('hidden');
      }
    }

    if (this.demonBannerTimer > 0) {
      this.demonBannerTimer -= dt;
      if (this.demonBannerTimer <= 0) {
        this.elDemonBanner.classList.add('hidden');
      }
    }

    this.pollGamepad();
  }

  private pollGamepad(): void {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => pressed[idx] && !this.prevGamepadButtons[idx];

    if (this.screen === 'title' && (justPressed(0) || justPressed(9))) {
      sound.unlockAndStartBgm();
      this.startNewGame(false);
    } else if (this.modalOpen && (justPressed(0) || justPressed(1))) {
      this.dismissConceptModal();
    } else if (this.screen === 'playing' && !this.modalOpen && !this.glossaryOpen) {
      // Face buttons: A(0)=Empirical, B(1)=Opinion, X(2)=Rational, Y(3)=Gettier
      if (justPressed(0)) this.attemptSort('empirical');
      else if (justPressed(2)) this.attemptSort('rational');
      else if (justPressed(1)) this.attemptSort('opinion');
      else if (justPressed(3)) this.attemptSort('gettier');
      else if (justPressed(4) && this.lensUnlocked) this.toggleLens();
    }

    this.prevGamepadButtons = pressed;
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
      this.lastTimestamp = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderer.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  // ==================== WINDOW.GAME DEBUG/PLAYTEST HANDLE ====================

  private getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      maxLives: MAX_STABILITY,
      tierIndex: this.tierIndex,
      tierName: this.tutorialActive ? 'Tutorial' : TIERS[this.tierIndex].name,
      tutorialActive: this.tutorialActive,
      tutorialStep: this.tutorialStep,
      modalOpen: this.modalOpen,
      glossaryOpen: this.glossaryOpen,
      lensActive: this.lensActive,
      lensUnlocked: this.lensUnlocked,
      cardsRemaining: (this.activeCard ? 1 : 0) + this.cardQueue.length,
      blocksLocked: this.lockedBlocks.length,
      totalMistakes: this.totalMistakes,
      totalCorrect: this.totalCorrect,
      streak: this.streak,
      demonActive: this.demonActive,
      player: {
        x: Math.round(this.simClock * 10),
        y: this.lockedBlocks.length * 40,
        activeCardId: this.activeCard?.id ?? null,
      },
    };
  }

  private exposeWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderer.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      skipTutorial() {
        self.skipTutorial();
      },
      dismissModal() {
        self.dismissConceptModal();
      },
      sortActiveCard(category: BeliefCategory) {
        return self.attemptSort(category);
      },
      startNewGame(skipTut = false) {
        self.startNewGame(skipTut);
      },
    };
    window.game = handle;
  }
}

new PyramidOfProofGame();
