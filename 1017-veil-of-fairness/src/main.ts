import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import {
  CITIZEN_ARCHETYPES,
  CONCEPT_POPUPS,
  DEFAULT_POLICIES,
  ROUNDS,
  TUTORIAL_STEPS,
} from './data';
import { VectorSceneRenderer } from './renderer';
import {
  evaluateCitizen,
  evaluateConstitution,
  generateMentorFeedback,
} from './simulation';
import {
  CitizenOutcome,
  ConceptPopup,
  GameScreen,
  MentorVerdict,
  PillarId,
  PlayPhase,
  PolicySelection,
  SavedProgress,
} from './types';
import { GameUI } from './ui';

const SAVE_KEY = 'veil_of_fairness_progress_v1';

class VeilOfFairnessGame {
  private canvas: HTMLCanvasElement;
  private renderer: VectorSceneRenderer;
  private audio: GameAudio;
  private ui: GameUI;

  private screen: GameScreen = 'title';
  private phase: PlayPhase = 'drafting';
  private roundIndex = 0;
  private activePillar: PillarId = 'taxes';
  private policies: PolicySelection = { ...DEFAULT_POLICIES };

  private outcomes: CitizenOutcome[] = [];
  private remainingCitizenIds: number[] = [];
  private selectedOutcomeIndex = 0;
  private verdict: MentorVerdict | null = null;

  // Tutorial & just-in-time concept popups
  private tutorialActive = false;
  private tutorialStep = 0;
  private seenConcepts = new Set<string>();
  private conceptPopup: ConceptPopup | null = null;
  private glossaryOpen = false;
  private glossaryFocusTerm: string | null = null;

  // Wheel animation state
  private wheelAngle = 0;
  private wheelStartAngle = 0;
  private wheelTargetAngle = 0;
  private wheelSpinElapsed = 0;
  private wheelSpinDuration = 1.45;
  private wheelSpinning = false;
  private pendingCitizenId: number | null = null;
  private lastTickIndex = -1;
  private clapperKick = 0;
  private highlightedSegment: number | null = null;

  // Score & persistence
  private score = 0;
  private bestScore = 0;
  private paused = false;
  private rafId = 0;
  private lastFrameTime = 0;

  constructor() {
    const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
    const uiRoot = document.getElementById('ui-root');
    if (!canvas || !uiRoot) {
      throw new Error('Missing required #game-canvas or #ui-root elements');
    }

    this.canvas = canvas;
    this.renderer = new VectorSceneRenderer(canvas);
    this.audio = new GameAudio();
    this.ui = new GameUI(uiRoot, {
      onStart: (skip) => this.startGame(skip),
      onSelectPillar: (pillar) => this.selectPillar(pillar),
      onSelectPolicy: (pillar, policyId) => this.selectPolicy(pillar, policyId),
      onLockConstitution: () => this.lockConstitution(),
      onSpinWheel: () => this.spinWheel(),
      onSpinAllRemaining: () => this.spinAllRemaining(),
      onSelectOutcome: (index) => {
        this.audio.playClick();
        this.selectedOutcomeIndex = index;
        this.syncUI();
      },
      onOpenMentorReview: () => this.openMentorReview(),
      onReviseConstitution: () => this.reviseConstitution(),
      onNextRound: () => this.nextRound(),
      onPlayAgain: () => this.playAgain(),
      onTutorialNext: () => this.advanceTutorial(),
      onTutorialSkip: () => this.skipTutorial(),
      onDismissConceptPopup: () => {
        this.audio.playClick();
        this.conceptPopup = null;
        this.syncUI();
      },
      onOpenGlossary: (term) => {
        this.audio.playClick();
        this.glossaryFocusTerm = term ?? null;
        this.glossaryOpen = true;
        this.syncUI();
      },
      onCloseGlossary: () => {
        this.audio.playClick();
        this.glossaryOpen = false;
        this.syncUI();
      },
      onToggleMute: () => {
        this.audio.toggleMute();
        this.syncUI();
      },
      onReopenTutorial: () => {
        this.audio.playClick();
        if (this.phase === 'drafting') {
          this.tutorialActive = true;
          this.tutorialStep = 0;
          this.syncUI();
        } else {
          this.glossaryOpen = true;
          this.glossaryFocusTerm = 'Veil of Ignorance';
          this.syncUI();
        }
      },
    });

    this.bindEvents();
    this.registerWindowHandle();
    this.bootstrap();
  }

  private async bootstrap(): Promise<void> {
    // Load saved best score & preload audio/fonts
    this.audio.preload();
    try {
      const saved = await loadState<SavedProgress>(SAVE_KEY, {
        bestFairnessScore: 0,
        highestRoundCleared: 0,
        tutorialCompleted: false,
      });
      this.bestScore = saved.bestFairnessScore || 0;
    } catch {
      // Ignore storage errors
    }

    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {});
    }

    this.syncUI(true);
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);
    window.addEventListener('keydown', this.handleKeyDown);
  }

  private handleResize = (): void => {
    this.renderer.resize();
  };

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    this.audio.unlockAndStartBgm();
    if (this.screen === 'playing' && this.phase === 'testing' && !this.wheelSpinning && !this.conceptPopup && !this.glossaryOpen) {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const w = this.renderer.wheelRect;
      const dx = x - w.cx;
      const dy = y - w.cy;
      if (w.radius > 0 && dx * dx + dy * dy <= (w.radius + 18) * (w.radius + 18)) {
        this.spinWheel();
      }
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      if (this.glossaryOpen) {
        this.glossaryOpen = false;
        this.syncUI();
      } else if (this.conceptPopup) {
        this.conceptPopup = null;
        this.syncUI();
      }
    } else if (e.key === ' ' || e.key === 'Enter') {
      if (this.screen === 'playing' && this.phase === 'testing' && !this.wheelSpinning && !this.conceptPopup && !this.glossaryOpen && this.outcomes.length < 10) {
        e.preventDefault();
        this.spinWheel();
      }
    }
  };

  private currentShock() {
    return ROUNDS[Math.min(this.roundIndex, ROUNDS.length - 1)];
  }

  public startGame(skipTutorial = false): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSelect();
    this.screen = 'playing';
    this.phase = 'drafting';
    this.roundIndex = 0;
    this.activePillar = 'taxes';
    this.policies = { ...DEFAULT_POLICIES };
    this.outcomes = [];
    this.verdict = null;
    this.score = 0;
    this.tutorialActive = !skipTutorial;
    this.tutorialStep = 0;
    this.glossaryOpen = false;
    this.conceptPopup = null;
    this.syncUI(true);
  }

  public selectPillar(pillar: PillarId): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.activePillar = pillar;
    this.syncUI();
  }

  public selectPolicy(pillar: PillarId, policyId: string): void {
    this.audio.unlockAndStartBgm();
    if (this.policies[pillar] === policyId) return;
    this.policies = { ...this.policies, [pillar]: policyId };
    this.audio.playSelect();
    this.audio.playScale();
    this.syncUI();
  }

  public advanceTutorial(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
      this.tutorialStep += 1;
      const nextPillar = TUTORIAL_STEPS[this.tutorialStep]?.highlightPillar;
      if (nextPillar) this.activePillar = nextPillar;
    } else {
      this.tutorialActive = false;
    }
    this.syncUI();
  }

  public skipTutorial(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.tutorialActive = false;
    this.syncUI();
  }

  public lockConstitution(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playVeil();
    this.tutorialActive = false;
    this.phase = 'testing';
    this.outcomes = [];
    this.selectedOutcomeIndex = 0;
    this.verdict = null;
    this.highlightedSegment = null;
    this.wheelSpinning = false;

    // Shuffle all 10 realistic citizen seats so every 10-spin run tests the entire society fairly
    this.remainingCitizenIds = CITIZEN_ARCHETYPES.map((c) => c.id);
    for (let i = this.remainingCitizenIds.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.remainingCitizenIds[i], this.remainingCitizenIds[j]] = [
        this.remainingCitizenIds[j],
        this.remainingCitizenIds[i],
      ];
    }

    if (!this.seenConcepts.has('wheel_intro')) {
      this.seenConcepts.add('wheel_intro');
      this.conceptPopup = CONCEPT_POPUPS.wheel_intro;
    }

    this.syncUI(true);
  }

  public spinWheel(): void {
    this.audio.unlockAndStartBgm();
    if (this.phase !== 'testing' || this.wheelSpinning || this.remainingCitizenIds.length === 0) {
      return;
    }

    const nextId = this.remainingCitizenIds.shift()!;
    this.pendingCitizenId = nextId;
    this.wheelSpinning = true;
    this.wheelSpinElapsed = 0;
    this.wheelSpinDuration = 1.25;
    this.wheelStartAngle = this.wheelAngle;

    // Compute target angle so segment `nextId` lands directly under the top pointer (-PI/2)
    const count = CITIZEN_ARCHETYPES.length;
    const segAngle = (Math.PI * 2) / count;
    const desiredCenter = -(nextId + 0.5) * segAngle;
    const fullSpins = 3 + Math.floor(Math.random() * 2);
    const currentNorm = ((this.wheelAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const targetNorm = ((desiredCenter % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let delta = targetNorm - currentNorm;
    if (delta <= 0) delta += Math.PI * 2;
    this.wheelTargetAngle = this.wheelStartAngle + fullSpins * Math.PI * 2 + delta;
    this.lastTickIndex = Math.floor(this.wheelAngle / segAngle);

    this.audio.playClick();
    this.syncUI();
  }

  public spinAllRemaining(): void {
    this.audio.unlockAndStartBgm();
    if (this.phase !== 'testing' || this.wheelSpinning) return;
    const shock = this.currentShock();
    while (this.remainingCitizenIds.length > 0) {
      const cid = this.remainingCitizenIds.shift()!;
      const archetype = CITIZEN_ARCHETYPES[cid];
      const outcome = evaluateCitizen(archetype, this.policies, shock);
      this.outcomes.push(outcome);
      this.highlightedSegment = cid;
    }
    if (this.outcomes.length > 0) {
      this.selectedOutcomeIndex = this.outcomes.length - 1;
      const count = CITIZEN_ARCHETYPES.length;
      const segAngle = (Math.PI * 2) / count;
      this.wheelAngle = -(this.highlightedSegment! + 0.5) * segAngle;
    }
    this.audio.playLand();
    this.openMentorReview();
  }

  private finishWheelSpin(): void {
    this.wheelSpinning = false;
    this.wheelAngle = this.wheelTargetAngle;
    if (this.pendingCitizenId === null) return;

    const cid = this.pendingCitizenId;
    this.pendingCitizenId = null;
    this.highlightedSegment = cid;

    const archetype = CITIZEN_ARCHETYPES[cid];
    const outcome = evaluateCitizen(archetype, this.policies, this.currentShock());
    this.outcomes.push(outcome);
    this.selectedOutcomeIndex = this.outcomes.length - 1;

    this.audio.playLand();
    const w = this.renderer.wheelRect;
    if (w.radius > 0) {
      const burstColor =
        outcome.status === 'thriving' ? '#34D399' : outcome.status === 'decent' ? '#FDE68A' : '#FB7185';
      this.renderer.burstSparkles(w.cx, w.cy - w.radius * 0.65, burstColor, 22);
    }

    if (this.outcomes.length >= 10) {
      this.openMentorReview();
    } else {
      this.syncUI();
    }
  }

  public openMentorReview(): void {
    const shock = this.currentShock();
    const metrics = evaluateConstitution(this.policies, shock);
    this.verdict = generateMentorFeedback(this.outcomes, this.policies, shock, metrics.budgetBalance);
    this.phase = 'review';

    if (this.verdict.passed) {
      const roundScore = Math.round(
        this.verdict.leastAdvantaged.wellbeing * 6 + this.verdict.avgWellbeing * 4 + Math.min(20, this.verdict.budgetBalance) * 2,
      );
      this.score = Math.max(this.score, roundScore);
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        saveState<SavedProgress>(SAVE_KEY, {
          bestFairnessScore: this.bestScore,
          highestRoundCleared: this.roundIndex + 1,
          tutorialCompleted: true,
        }).catch(() => {});
      }
      this.audio.playVictory();
    } else {
      this.audio.playMentor();
    }

    this.syncUI(true);
  }

  public reviseConstitution(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    if (this.verdict?.focusPillar) {
      this.activePillar = this.verdict.focusPillar;
    }
    this.phase = 'drafting';
    this.verdict = null;
    this.outcomes = [];
    this.syncUI(true);
  }

  public nextRound(): void {
    this.audio.unlockAndStartBgm();
    if (this.roundIndex >= ROUNDS.length - 1) {
      this.phase = 'complete';
      this.screen = 'gameover';
      this.audio.playVictory();
      this.syncUI(true);
      return;
    }

    this.roundIndex += 1;
    this.phase = 'drafting';
    this.verdict = null;
    this.outcomes = [];
    this.audio.playShock();

    if (!this.seenConcepts.has('shock_intro')) {
      this.seenConcepts.add('shock_intro');
      this.conceptPopup = CONCEPT_POPUPS.shock_intro;
    }

    this.syncUI(true);
  }

  public playAgain(): void {
    this.startGame(true);
  }

  private stepSimulation(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);

    if (this.wheelSpinning) {
      this.wheelSpinElapsed += clampedDt;
      const t = Math.min(1, this.wheelSpinElapsed / this.wheelSpinDuration);
      // Cubic ease-out for satisfying wheel deceleration
      const eased = 1 - Math.pow(1 - t, 3);
      this.wheelAngle = this.wheelStartAngle + (this.wheelTargetAngle - this.wheelStartAngle) * eased;

      const segAngle = (Math.PI * 2) / CITIZEN_ARCHETYPES.length;
      const tickIdx = Math.floor(this.wheelAngle / segAngle);
      if (tickIdx !== this.lastTickIndex) {
        this.lastTickIndex = tickIdx;
        this.clapperKick = 1;
        this.audio.playTick();
      }

      if (t >= 1) {
        this.finishWheelSpin();
      }
    }

    this.clapperKick = Math.max(0, this.clapperKick - clampedDt * 8.5);

    const shock = this.currentShock();
    const metrics = evaluateConstitution(this.policies, shock);

    this.renderer.update(clampedDt, {
      screen: this.screen,
      phase: this.phase,
      targetScaleTilt: metrics.scaleTilt,
      fairnessIndex: metrics.fairnessIndex,
      budgetBalance: metrics.budgetBalance,
      veilTargetOpen: this.phase === 'testing' || this.phase === 'review' || this.phase === 'complete' ? 1 : 0,
      wheelAngle: this.wheelAngle,
      wheelSpinning: this.wheelSpinning,
      clapperKick: this.clapperKick,
      highlightedSegment: this.highlightedSegment,
      shockActive: shock.roundNumber > 1,
    });
  }

  private renderFrame(): void {
    const shock = this.currentShock();
    const metrics = evaluateConstitution(this.policies, shock);

    this.renderer.render({
      screen: this.screen,
      phase: this.phase,
      targetScaleTilt: metrics.scaleTilt,
      fairnessIndex: metrics.fairnessIndex,
      budgetBalance: metrics.budgetBalance,
      veilTargetOpen: this.phase === 'testing' || this.phase === 'review' || this.phase === 'complete' ? 1 : 0,
      wheelAngle: this.wheelAngle,
      wheelSpinning: this.wheelSpinning,
      clapperKick: this.clapperKick,
      highlightedSegment: this.highlightedSegment,
      shockActive: shock.roundNumber > 1,
    });
  }

  private loop = (now: number): void => {
    const dt = Math.max(0, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderFrame();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private syncUI(force = false): void {
    const shock = this.currentShock();
    const metrics = evaluateConstitution(this.policies, shock);

    this.ui.render(
      {
        screen: this.screen,
        phase: this.phase,
        roundIndex: this.roundIndex,
        shock,
        activePillar: this.activePillar,
        policies: this.policies,
        metrics,
        outcomes: this.outcomes,
        selectedOutcomeIndex: this.selectedOutcomeIndex,
        wheelSpinning: this.wheelSpinning,
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        conceptPopup: this.conceptPopup,
        glossaryOpen: this.glossaryOpen,
        glossaryFocusTerm: this.glossaryFocusTerm,
        verdict: this.verdict,
        score: this.score,
        bestScore: this.bestScore,
        muted: this.audio.isMuted(),
      },
      force,
    );
    this.updateWindowState();
  }

  private updateWindowState(): void {
    if (!window.game) return;
    const metrics = evaluateConstitution(this.policies, this.currentShock());
    const lowest =
      this.outcomes.length > 0 ? Math.min(...this.outcomes.map((o) => o.wellbeing)) : null;

    window.game.state = {
      screen: this.screen,
      phase: this.phase,
      round: this.roundIndex + 1,
      score: this.score,
      lives: 3,
      spinsDone: this.outcomes.length,
      budgetBalance: metrics.budgetBalance,
      leastAdvantagedScore: lowest,
      tutorialActive: this.tutorialActive,
      player: {
        policies: { ...this.policies },
        muted: this.audio.isMuted(),
      },
    };
  }

  private registerWindowHandle(): void {
    const metrics = evaluateConstitution(this.policies, this.currentShock());
    window.game = {
      state: {
        screen: this.screen,
        phase: this.phase,
        round: 1,
        score: 0,
        lives: 3,
        spinsDone: 0,
        budgetBalance: metrics.budgetBalance,
        leastAdvantagedScore: null,
        tutorialActive: false,
        player: {
          policies: { ...this.policies },
          muted: this.audio.isMuted(),
        },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(stepDt);
        }
        this.renderFrame();
        this.updateWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastFrameTime = performance.now();
      },
      startGame: (skip?: boolean) => this.startGame(skip),
      selectPolicy: (pillar, policyId) => this.selectPolicy(pillar, policyId),
      lockConstitution: () => this.lockConstitution(),
      spinWheel: () => this.spinWheel(),
      spinAllRemaining: () => this.spinAllRemaining(),
      nextRound: () => this.nextRound(),
      reviseConstitution: () => this.reviseConstitution(),
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new VeilOfFairnessGame();
});
