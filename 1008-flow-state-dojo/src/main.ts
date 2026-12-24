import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { dojoAudio } from './audio';
import {
  CONCEPTS,
  FLOW_HALF_WIDTH_BASE,
  LEARNERS,
  PUZZLES,
  SETBACK_SCENARIOS,
  STUDY_TOOLS,
  TUTORIAL_STEPS,
} from './data';
import { FlowGraphCanvas, type GraphRenderSnapshot } from './graphCanvas';
import type {
  ActivityPhase,
  FeedbackOption,
  FlowZone,
  GameHandle,
  GameRuntimeState,
  GameScreen,
  LearnerProfile,
  LogicPuzzle,
  SaveData,
  SetbackScenario,
  ToolId,
  TrailPoint,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  completedStages: [],
  seenConcepts: [],
  tutorialDone: false,
};

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

class FlowStateDojoApp {
  private graph!: FlowGraphCanvas;
  private saveData: SaveData = { ...DEFAULT_SAVE };

  // Core game state
  private screen: GameScreen = 'title';
  private phase: ActivityPhase = 'coaching';
  private stageIndex = 0;
  private score = 0;
  private lives = 3; // Grit / Resilience hearts
  private skill = 24;
  private challenge = 16;
  private grit = 60;
  private efficacy = 60;
  private flowStreak = 0;
  private bestRunStreak = 0;
  private puzzlesSolved = 0;
  private stagePuzzlesAttempted = 0;
  private usedPuzzleIds = new Set<string>();
  private usedSetbackIdx = 0;
  private trail: TrailPoint[] = [];

  // Study tools state
  private toolUsesLeft: Record<ToolId, number> = {
    error_log: 2,
    flashcards: 2,
    focus_timer: 2,
    peer_study: 2,
  };
  private activeErrorLog = false;
  private flashcardsTurns = 0;
  private activeFocusTimer = false;
  private activePeerHint = false;

  // Current puzzle / setback / feedback
  private currentPuzzle: LogicPuzzle | null = null;
  private currentSetback: SetbackScenario | null = null;
  private shuffledFeedbackOptions: FeedbackOption[] = [];
  private lastFeedbackTitle = '';
  private lastFeedbackBody = '';
  private lastFeedbackGood = true;
  private lastFeedbackSub = '';

  // Tutorial & Concept pop-ups
  private tutorialActive = false;
  private tutorialStepIndex = 0;
  private conceptQueue: string[] = [];
  private activeConceptId: string | null = null;
  private sessionSeenConcepts = new Set<string>();

  // Loop
  private paused = false;
  private lastFrameMs = 0;
  private rafId = 0;

  // Cached DOM
  private elHudStage!: HTMLElement;
  private elHudScore!: HTMLElement;
  private elHudStreak!: HTMLElement;
  private elHudLives!: HTMLElement;
  private elHudPortrait!: HTMLElement;
  private elHudLearnerName!: HTMLElement;
  private elHudLearnerSubject!: HTMLElement;
  private elHudZoneBadge!: HTMLElement;
  private elChallengeControls!: HTMLElement;
  private elChallengeSlider!: HTMLInputElement;
  private elChallengeVal!: HTMLElement;
  private elMeterSkillVal!: HTMLElement;
  private elMeterSkillBar!: HTMLElement;
  private elMeterGritVal!: HTMLElement;
  private elMeterGritBar!: HTMLElement;
  private elMeterEffVal!: HTMLElement;
  private elMeterEffBar!: HTMLElement;
  private elActivityPanel!: HTMLElement;
  private elTutorialBanner!: HTMLElement;
  private elTutTitle!: HTMLElement;
  private elTutBody!: HTMLElement;
  private elBtnTutNext!: HTMLButtonElement;
  private elTitleOverlay!: HTMLElement;
  private elTitleBestScore!: HTMLElement;
  private elTitleBestVal!: HTMLElement;
  private elConceptOverlay!: HTMLElement;
  private elConceptBadge!: HTMLElement;
  private elConceptTitle!: HTMLElement;
  private elConceptPlain!: HTMLElement;
  private elConceptWhy!: HTMLElement;
  private elConceptExample!: HTMLElement;
  private elGlossaryOverlay!: HTMLElement;
  private elGlossaryList!: HTMLElement;
  private elEndOverlay!: HTMLElement;
  private elEndBadge!: HTMLElement;
  private elEndTitle!: HTMLElement;
  private elEndSummary!: HTMLElement;
  private elEndStats!: HTMLElement;
  private elBtnEndPrimary!: HTMLButtonElement;
  private elBtnEndSecondary!: HTMLButtonElement;
  private elBtnMute!: HTMLButtonElement;

  public async boot(): Promise<void> {
    this.cacheDom();
    await document.fonts.ready.catch(() => undefined);

    const canvas = document.getElementById('flow-canvas') as HTMLCanvasElement;
    this.graph = new FlowGraphCanvas(canvas, (newChallenge) => {
      if (this.screen === 'playing' && this.phase === 'coaching' && !this.activeConceptId) {
        this.setChallenge(newChallenge, true);
      }
    });

    this.bindEvents();
    await dojoAudio.init();
    this.updateMuteIcon();

    // Hydrate saved data defensively
    const raw = await loadState<Partial<SaveData>>('flow_dojo_save', DEFAULT_SAVE);
    this.saveData = {
      ...DEFAULT_SAVE,
      ...raw,
      highScore: Number.isFinite(raw?.highScore) ? (raw.highScore as number) : 0,
      bestStreak: Number.isFinite(raw?.bestStreak) ? (raw.bestStreak as number) : 0,
      completedStages: Array.isArray(raw?.completedStages) ? raw.completedStages : [],
      seenConcepts: Array.isArray(raw?.seenConcepts) ? raw.seenConcepts : [],
      tutorialDone: Boolean(raw?.tutorialDone),
    };

    if (this.saveData.highScore > 0) {
      this.elTitleBestScore.style.display = 'inline-flex';
      this.elTitleBestVal.textContent = String(this.saveData.highScore);
    }

    registerAutoSave(
      () => ({
        flow_dojo_save: {
          ...this.saveData,
          highScore: Math.max(this.saveData.highScore, this.score),
          bestStreak: Math.max(this.saveData.bestStreak, this.bestRunStreak),
        },
      }),
      { intervalMs: 12000 },
    );

    this.registerWindowHandle();
    this.renderGlossary();
    this.syncHud();

    window.addEventListener('resize', () => this.graph.resize());
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame((now) => this.tick(now));
  }

  private cacheDom(): void {
    const q = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
    this.elHudStage = q('hud-stage');
    this.elHudScore = q('hud-score');
    this.elHudStreak = q('hud-streak');
    this.elHudLives = q('hud-lives');
    this.elHudPortrait = q('hud-portrait');
    this.elHudLearnerName = q('hud-learner-name');
    this.elHudLearnerSubject = q('hud-learner-subject');
    this.elHudZoneBadge = q('hud-zone-badge');
    this.elChallengeControls = q('challenge-controls');
    this.elChallengeSlider = q<HTMLInputElement>('challenge-slider');
    this.elChallengeVal = q('hud-challenge-val');
    this.elMeterSkillVal = q('meter-skill-val');
    this.elMeterSkillBar = q('meter-skill-bar');
    this.elMeterGritVal = q('meter-grit-val');
    this.elMeterGritBar = q('meter-grit-bar');
    this.elMeterEffVal = q('meter-eff-val');
    this.elMeterEffBar = q('meter-eff-bar');
    this.elActivityPanel = q('activity-panel');
    this.elTutorialBanner = q('tutorial-banner');
    this.elTutTitle = q('tut-title');
    this.elTutBody = q('tut-body');
    this.elBtnTutNext = q<HTMLButtonElement>('btn-tut-next');
    this.elTitleOverlay = q('title-overlay');
    this.elTitleBestScore = q('title-best-score');
    this.elTitleBestVal = q('title-best-val');
    this.elConceptOverlay = q('concept-overlay');
    this.elConceptBadge = q('concept-badge');
    this.elConceptTitle = q('concept-title');
    this.elConceptPlain = q('concept-plain');
    this.elConceptWhy = q('concept-why');
    this.elConceptExample = q('concept-example');
    this.elGlossaryOverlay = q('glossary-overlay');
    this.elGlossaryList = q('glossary-list');
    this.elEndOverlay = q('end-overlay');
    this.elEndBadge = q('end-badge');
    this.elEndTitle = q('end-title');
    this.elEndSummary = q('end-summary');
    this.elEndStats = q('end-stats');
    this.elBtnEndPrimary = q<HTMLButtonElement>('btn-end-primary');
    this.elBtnEndSecondary = q<HTMLButtonElement>('btn-end-secondary');
    this.elBtnMute = q<HTMLButtonElement>('btn-mute');
  }

  private bindEvents(): void {
    // Title Start button
    document.getElementById('btn-start-game')?.addEventListener('click', () => {
      dojoAudio.unlockAndStartBgm();
      dojoAudio.play('flowEntry');
      this.startNewRun();
    });

    // Challenge controls
    this.elChallengeSlider.addEventListener('input', () => {
      dojoAudio.unlockAndStartBgm();
      this.setChallenge(Number(this.elChallengeSlider.value), true);
    });
    document.getElementById('btn-ch-minus')?.addEventListener('click', () => {
      dojoAudio.unlockAndStartBgm();
      dojoAudio.play('click', 0.92);
      this.setChallenge(this.challenge - 6, true);
    });
    document.getElementById('btn-ch-plus')?.addEventListener('click', () => {
      dojoAudio.unlockAndStartBgm();
      dojoAudio.play('click', 1.08);
      this.setChallenge(this.challenge + 6, true);
    });

    // Audio mute toggle
    this.elBtnMute.addEventListener('click', () => {
      dojoAudio.toggleMute();
      this.updateMuteIcon();
    });

    // Glossary
    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      dojoAudio.play('click');
      this.elGlossaryOverlay.classList.remove('hidden');
    });
    document.getElementById('btn-glossary-close')?.addEventListener('click', () => {
      dojoAudio.play('click');
      this.elGlossaryOverlay.classList.add('hidden');
    });

    // Concept modal dismiss
    document.getElementById('btn-concept-ok')?.addEventListener('click', () => {
      dojoAudio.play('click', 1.1);
      this.dismissConceptPopup();
    });

    // Tutorial controls
    this.elBtnTutNext.addEventListener('click', () => {
      dojoAudio.play('click');
      this.advanceTutorial();
    });
    document.getElementById('btn-tut-skip')?.addEventListener('click', () => {
      dojoAudio.play('click');
      this.endTutorial();
    });

    // End overlay buttons
    this.elBtnEndPrimary.addEventListener('click', () => {
      dojoAudio.play('flowEntry');
      if (this.screen === 'stage_clear' && this.stageIndex < LEARNERS.length - 1) {
        this.loadStage(this.stageIndex + 1);
      } else {
        this.startNewRun();
      }
    });
    this.elBtnEndSecondary.addEventListener('click', () => {
      dojoAudio.play('click');
      this.startNewRun();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        dojoAudio.toggleMute();
        this.updateMuteIcon();
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        dojoAudio.unlockAndStartBgm();
        dojoAudio.play('flowEntry');
        this.startNewRun();
        return;
      }
      if (this.activeConceptId && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.dismissConceptPopup();
        return;
      }
      if (this.screen !== 'playing' || this.activeConceptId) return;

      if (this.phase === 'coaching') {
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          this.setChallenge(this.challenge + 5, true);
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          e.preventDefault();
          this.setChallenge(this.challenge - 5, true);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.launchPuzzle();
        }
      } else if (this.phase === 'puzzle' && this.currentPuzzle) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < this.currentPuzzle.choices.length) {
          this.submitPuzzleAnswer(idx);
        }
      } else if (this.phase === 'setback') {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < this.shuffledFeedbackOptions.length) {
          this.submitSetbackChoice(this.shuffledFeedbackOptions[idx]);
        }
      } else if (this.phase === 'feedback' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.continueAfterFeedback();
      }
    });
  }

  private get currentLearner(): LearnerProfile {
    return LEARNERS[this.stageIndex] ?? LEARNERS[0];
  }

  private get flowHalfWidth(): number {
    return FLOW_HALF_WIDTH_BASE + (this.flashcardsTurns > 0 ? 8 : 0);
  }

  private get currentZone(): FlowZone {
    const diff = this.challenge - this.skill;
    if (diff > this.flowHalfWidth) return 'anxiety';
    if (diff < -this.flowHalfWidth) return 'boredom';
    return 'flow';
  }

  public startNewRun(): void {
    document.body.classList.remove('on-title');
    this.elTitleOverlay.classList.add('hidden');
    this.elEndOverlay.classList.add('hidden');
    this.score = 0;
    this.lives = 3;
    this.flowStreak = 0;
    this.bestRunStreak = 0;
    this.puzzlesSolved = 0;
    this.usedPuzzleIds.clear();
    this.sessionSeenConcepts.clear();
    this.screen = 'playing';
    this.loadStage(0);
  }

  private loadStage(index: number): void {
    this.stageIndex = clamp(index, 0, LEARNERS.length - 1);
    const learner = this.currentLearner;
    this.skill = learner.startSkill;
    this.challenge = learner.startChallenge;
    this.grit = 62;
    this.efficacy = 60;
    this.flowStreak = 0;
    this.stagePuzzlesAttempted = 0;
    this.phase = 'coaching';
    this.screen = 'playing';
    this.elEndOverlay.classList.add('hidden');

    // Reset stage study tools
    this.toolUsesLeft = {
      error_log: 2,
      flashcards: 2,
      focus_timer: 2,
      peer_study: 2,
    };
    this.activeErrorLog = false;
    this.flashcardsTurns = 0;
    this.activeFocusTimer = false;
    this.activePeerHint = false;

    this.trail = [
      {
        skill: this.skill,
        challenge: this.challenge,
        zone: this.currentZone,
        timestamp: performance.now(),
      },
    ];
    this.graph.snapTo(this.skill, this.challenge);
    this.graph.resize();

    // Start interactive onboarding tutorial on Stage 1
    if (this.stageIndex === 0) {
      this.tutorialActive = true;
      this.tutorialStepIndex = 0;
    } else {
      this.tutorialActive = false;
    }

    // Queue stage concept popups
    for (const cid of learner.introConceptIds) {
      this.queueConcept(cid);
    }

    this.syncHud();
    this.renderActivityPanel();
    this.renderTutorialBanner();
    this.showNextConceptIfReady();
  }

  public setChallenge(val: number, fromUser = false): void {
    const prevZone = this.currentZone;
    this.challenge = clamp(Math.round(val), 5, 98);
    const nextZone = this.currentZone;

    if (fromUser && prevZone !== 'flow' && nextZone === 'flow') {
      dojoAudio.play('flowEntry');
      this.graph.emitBurst(this.skill, this.challenge, '#22d3ee', 14, 'IN FLOW!');
    }

    // Auto-advance tutorial step 2 when player moves Maya into Flow
    if (
      this.tutorialActive &&
      this.tutorialStepIndex === 1 &&
      nextZone === 'flow'
    ) {
      this.tutorialStepIndex = 2;
      this.renderTutorialBanner();
    }

    this.syncHud();
    if (this.phase === 'coaching') {
      this.renderActivityPanel();
    }
  }

  private queueConcept(conceptId: string): void {
    if (!CONCEPTS[conceptId]) return;
    if (this.sessionSeenConcepts.has(conceptId)) return;
    if (!this.conceptQueue.includes(conceptId)) {
      this.conceptQueue.push(conceptId);
    }
  }

  private showNextConceptIfReady(): void {
    if (this.activeConceptId || this.conceptQueue.length === 0) return;
    const nextId = this.conceptQueue.shift()!;
    const concept = CONCEPTS[nextId];
    if (!concept) return;

    this.activeConceptId = nextId;
    this.sessionSeenConcepts.add(nextId);
    if (!this.saveData.seenConcepts.includes(nextId)) {
      this.saveData.seenConcepts.push(nextId);
    }

    this.elConceptBadge.textContent = concept.badge;
    this.elConceptTitle.textContent = concept.title;
    this.elConceptPlain.textContent = concept.plainDefinition;
    this.elConceptWhy.textContent = concept.whyItMatters;
    this.elConceptExample.textContent = concept.realLifeExample;
    this.elConceptOverlay.classList.remove('hidden');
  }

  private dismissConceptPopup(): void {
    this.activeConceptId = null;
    this.elConceptOverlay.classList.add('hidden');
    this.showNextConceptIfReady();
  }

  private advanceTutorial(): void {
    if (!this.tutorialActive) return;
    if (this.tutorialStepIndex < TUTORIAL_STEPS.length - 1) {
      this.tutorialStepIndex += 1;
      this.renderTutorialBanner();
    } else {
      this.endTutorial();
    }
  }

  private endTutorial(): void {
    this.tutorialActive = false;
    this.saveData.tutorialDone = true;
    this.renderTutorialBanner();
    this.renderActivityPanel();
  }

  private renderTutorialBanner(): void {
    if (!this.tutorialActive || this.screen !== 'playing') {
      this.elTutorialBanner.classList.add('hidden');
      this.elChallengeControls.classList.remove('highlight-pulse');
      return;
    }
    const step = TUTORIAL_STEPS[this.tutorialStepIndex];
    if (!step) {
      this.endTutorial();
      return;
    }
    this.elTutorialBanner.classList.remove('hidden');
    this.elTutTitle.textContent = `${step.title} (${this.tutorialStepIndex + 1}/${TUTORIAL_STEPS.length})`;
    this.elTutBody.textContent = step.body;
    this.elBtnTutNext.style.display = this.tutorialStepIndex === 0 ? 'inline-flex' : 'none';

    this.elChallengeControls.classList.toggle(
      'highlight-pulse',
      step.highlightTarget === 'challenge',
    );
  }

  private activateTool(toolId: ToolId): void {
    if (this.toolUsesLeft[toolId] <= 0) return;

    if (toolId === 'error_log' && !this.activeErrorLog) {
      this.activeErrorLog = true;
      this.toolUsesLeft[toolId] -= 1;
      dojoAudio.play('tool');
      this.graph.emitBurst(this.skill, this.challenge, '#34d399', 12, 'ERROR LOG ARMED');
    } else if (toolId === 'flashcards' && this.flashcardsTurns === 0) {
      this.flashcardsTurns = 2;
      this.toolUsesLeft[toolId] -= 1;
      dojoAudio.play('tool', 1.1);
      this.graph.emitBurst(this.skill, this.challenge, '#22d3ee', 14, 'FLOW WIDENED!');
    } else if (toolId === 'focus_timer' && !this.activeFocusTimer) {
      this.activeFocusTimer = true;
      this.toolUsesLeft[toolId] -= 1;
      dojoAudio.play('tool', 1.18);
      this.graph.emitBurst(this.skill, this.challenge, '#fbbf24', 14, '2× FOCUS SPRINT!');
    } else if (toolId === 'peer_study' && !this.activePeerHint) {
      this.activePeerHint = true;
      this.toolUsesLeft[toolId] -= 1;
      this.efficacy = clamp(this.efficacy + 10, 0, 100);
      dojoAudio.play('tool', 1.05);
      this.graph.emitBurst(this.skill, this.challenge, '#818cf8', 14, '+10 EFFICACY');
    }

    this.syncHud();
    this.renderActivityPanel();
  }

  public launchPuzzle(): void {
    if (this.screen !== 'playing' || this.phase !== 'coaching') return;
    dojoAudio.unlockAndStartBgm();
    dojoAudio.play('click');

    if (this.tutorialActive) {
      this.endTutorial();
    }

    this.stagePuzzlesAttempted += 1;

    // Pick a puzzle matching current Challenge tier
    const tier: 1 | 2 | 3 = this.challenge < 40 ? 1 : this.challenge < 70 ? 2 : 3;
    let pool = PUZZLES.filter((p) => p.tier === tier && !this.usedPuzzleIds.has(p.id));
    if (pool.length === 0) {
      pool = PUZZLES.filter((p) => p.tier === tier);
    }
    const puzzle = pool[Math.floor(Math.random() * pool.length)] ?? PUZZLES[0];
    this.usedPuzzleIds.add(puzzle.id);
    this.currentPuzzle = puzzle;

    // Realistic simulated setback check:
    // If learner is deep in Anxiety OR on Maya's 2nd puzzle (to guarantee teaching Fixed vs Growth praise early)
    const zone = this.currentZone;
    const guaranteedIntroSetback = this.stageIndex === 0 && this.stagePuzzlesAttempted === 2;
    const anxietySpike = zone === 'anxiety' && Math.random() < 0.55;

    if (guaranteedIntroSetback || anxietySpike) {
      this.triggerSetback(
        anxietySpike
          ? `${this.currentLearner.name} feels overwhelmed in the Anxiety Zone! Choose how to coach them:`
          : `${this.currentLearner.name} hit a tricky wall on this puzzle! Choose your coaching feedback:`,
      );
      return;
    }

    this.phase = 'puzzle';
    this.renderActivityPanel();
  }

  private submitPuzzleAnswer(choiceIdx: number): void {
    if (this.phase !== 'puzzle' || !this.currentPuzzle) return;
    const puzzle = this.currentPuzzle;
    const correct = choiceIdx === puzzle.correctIndex;
    const zone = this.currentZone;

    if (correct) {
      this.puzzlesSolved += 1;
      let skillGain = zone === 'flow' ? 12 : zone === 'anxiety' ? 9 : 4;
      let gritGain = zone === 'flow' ? 8 : zone === 'anxiety' ? 4 : -4;
      let effGain = zone === 'flow' ? 9 : zone === 'anxiety' ? 5 : 1;
      let pts = zone === 'flow' ? 150 : zone === 'anxiety' ? 100 : 40;

      if (zone === 'flow') {
        this.flowStreak += 1;
        this.bestRunStreak = Math.max(this.bestRunStreak, this.flowStreak);
        pts += this.flowStreak * 40;
      } else {
        this.flowStreak = 0;
      }

      if (this.activeFocusTimer) {
        pts *= 2;
        skillGain += 6;
        this.activeFocusTimer = false;
      }
      if (this.flashcardsTurns > 0) {
        this.flashcardsTurns -= 1;
      }
      this.activePeerHint = false;

      this.skill = clamp(this.skill + skillGain, 0, 100);
      this.grit = clamp(this.grit + gritGain, 0, 100);
      this.efficacy = clamp(this.efficacy + effGain, 0, 100);
      this.score += pts;

      this.trail.push({
        skill: this.skill,
        challenge: this.challenge,
        zone: this.currentZone,
        timestamp: performance.now(),
      });

      if (zone === 'flow') {
        dojoAudio.play('flowEntry', 1 + Math.min(0.25, this.flowStreak * 0.05));
        this.graph.emitBurst(
          this.skill,
          this.challenge,
          '#fbbf24',
          26,
          `+${skillGain} SKILL • FLOW ×${this.flowStreak}!`,
        );
      } else {
        dojoAudio.play('puzzleOk');
        this.graph.emitBurst(
          this.skill,
          this.challenge,
          '#22d3ee',
          14,
          zone === 'boredom' ? `+${skillGain} SKILL (TOO EASY!)` : `+${skillGain} SKILL`,
        );
      }

      this.lastFeedbackGood = true;
      this.lastFeedbackTitle =
        zone === 'flow'
          ? `✦ Flow Mastery! (+${pts} pts)`
          : zone === 'boredom'
            ? `Solved — Too Easy! (+${pts} pts)`
            : `Solved Under Pressure! (+${pts} pts)`;
      this.lastFeedbackBody = puzzle.explanation;
      this.lastFeedbackSub =
        zone === 'boredom'
          ? 'Tip: In the Boredom Zone, Skill barely grows. Raise Challenge into the glowing Flow Channel!'
          : zone === 'anxiety'
            ? 'Great grit! Lowering Challenge slightly into Flow will make progress smoother.'
            : `Combo Sparks ignited! Skill rose by +${skillGain}. Keep Challenge matched to Skill!`;

      this.phase = 'feedback';
      this.syncHud();
      this.renderActivityPanel();
      this.persistHighScore();
    } else {
      // Wrong answer triggers a Growth vs. Fixed Mindset Setback Coaching moment!
      this.triggerSetback(
        `Missed! (${puzzle.explanation}) Now ${this.currentLearner.name} feels rattled—choose your coaching response:`,
      );
    }
  }

  private triggerSetback(customContext: string): void {
    dojoAudio.play('setback');
    this.graph.emitBurst(this.skill, this.challenge, '#fb7185', 14, 'SETBACK!');

    const scenario = SETBACK_SCENARIOS[this.usedSetbackIdx % SETBACK_SCENARIOS.length];
    this.usedSetbackIdx += 1;
    this.currentSetback = { ...scenario, context: customContext };
    this.shuffledFeedbackOptions = shuffle(scenario.options);
    this.phase = 'setback';

    this.queueConcept('fixed_vs_growth');
    this.syncHud();
    this.renderActivityPanel();
    this.showNextConceptIfReady();
  }

  private submitSetbackChoice(option: FeedbackOption): void {
    if (this.phase !== 'setback') return;

    let skillDelta = option.skillDelta;
    let gritDelta = option.gritDelta;
    let effDelta = option.efficacyDelta;
    let chDelta = option.challengeDelta;

    const isGrowth = option.mindsetType === 'growth';

    if (isGrowth) {
      let bonusNote = '';
      if (this.activeErrorLog) {
        skillDelta += 10;
        gritDelta += 12;
        this.activeErrorLog = false;
        bonusNote = ' Error-Log Journal turned this mistake into a +10 Skill breakthrough!';
      }
      this.skill = clamp(this.skill + skillDelta, 0, 100);
      this.grit = clamp(this.grit + gritDelta, 0, 100);
      this.efficacy = clamp(this.efficacy + effDelta, 0, 100);
      this.score += 120;

      dojoAudio.play('growthSpark');
      this.graph.emitBurst(this.skill, this.challenge, '#34d399', 24, `+${skillDelta} SKILL • +GRIT!`);

      this.lastFeedbackGood = true;
      this.lastFeedbackTitle = `✦ Growth-Mindset Boost! (${option.tag})`;
      this.lastFeedbackBody = option.takeaway + bonusNote;
      this.lastFeedbackSub = `Skill +${skillDelta}, Grit +${gritDelta}, Self-Efficacy +${effDelta}.`;
    } else {
      // Fixed-mindset praise or deficit label hurts resilience!
      this.lives = Math.max(0, this.lives - 1);
      this.flowStreak = 0;
      this.skill = clamp(this.skill + skillDelta, 5, 100);
      this.challenge = clamp(this.challenge + chDelta, 5, 98);
      this.grit = clamp(this.grit + gritDelta, 0, 100);
      this.efficacy = clamp(this.efficacy + effDelta, 0, 100);

      dojoAudio.play('setback', 0.85);
      this.graph.emitBurst(this.skill, this.challenge, '#fb7185', 18, 'FIXED MINDSET TRAP');

      this.lastFeedbackGood = false;
      this.lastFeedbackTitle = `Fixed-Mindset Backfire (${option.tag})`;
      this.lastFeedbackBody = option.takeaway;
      this.lastFeedbackSub = `Resilience Heart −1 (${this.lives} left). Re-center Challenge into Flow and praise effort & strategy next time!`;
    }

    this.trail.push({
      skill: this.skill,
      challenge: this.challenge,
      zone: this.currentZone,
      timestamp: performance.now(),
    });

    this.phase = 'feedback';
    this.syncHud();
    this.renderActivityPanel();
    this.persistHighScore();
  }

  private continueAfterFeedback(): void {
    dojoAudio.play('click');
    if (this.lives <= 0) {
      this.triggerGameOver();
      return;
    }

    const learner = this.currentLearner;
    if (this.skill >= learner.targetSkill) {
      this.triggerStageClear();
      return;
    }

    this.phase = 'coaching';
    this.currentPuzzle = null;
    this.currentSetback = null;
    this.syncHud();
    this.renderActivityPanel();
  }

  private triggerStageClear(): void {
    this.screen = 'stage_clear';
    dojoAudio.play('stageClear');
    this.score += 300;
    if (!this.saveData.completedStages.includes(this.stageIndex)) {
      this.saveData.completedStages.push(this.stageIndex);
    }
    this.persistHighScore();

    const learner = this.currentLearner;
    const isFinal = this.stageIndex >= LEARNERS.length - 1;

    this.elEndBadge.textContent = isFinal ? 'GRAND DOJO MASTER' : `STAGE ${this.stageIndex + 1} COMPLETE`;
    this.elEndTitle.textContent = isFinal
      ? 'All 4 Learners Reached Sustainable Flow!'
      : `${learner.name} Mastered ${learner.subject}!`;
    this.elEndSummary.textContent = isFinal
      ? 'Outstanding coaching! You guided learners out of Anxiety and Boredom using growth-mindset feedback and real-world study tools.'
      : `You steered ${learner.name} to Skill ${this.skill} with ${this.grit} Grit! Ready to coach the next student and unlock new study tools?`;

    this.elEndStats.innerHTML = `
      <div class="stat-pill gold"><span class="lbl">SCORE</span><span class="val">${this.score}</span></div>
      <div class="stat-pill"><span class="lbl">SKILL</span><span class="val">${this.skill}</span></div>
      <div class="stat-pill"><span class="lbl">BEST FLOW</span><span class="val">${this.bestRunStreak}</span></div>
    `;

    this.elBtnEndPrimary.textContent = isFinal ? 'Coach Again' : `Next: ${LEARNERS[this.stageIndex + 1].name} →`;
    this.elBtnEndSecondary.style.display = isFinal ? 'none' : 'inline-flex';
    this.elEndOverlay.classList.remove('hidden');
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    dojoAudio.play('setback', 0.75);
    this.persistHighScore();

    this.elEndBadge.textContent = 'SETBACK MOMENT — NOT THERE YET!';
    this.elEndTitle.textContent = 'Resilience Depleted';
    this.elEndSummary.textContent =
      'Fixed-mindset praise drained your learner\'s resilience hearts—but just like in real learning, every attempt builds your coaching strategy! Try again and focus on process praise.';
    this.elEndStats.innerHTML = `
      <div class="stat-pill gold"><span class="lbl">SCORE</span><span class="val">${this.score}</span></div>
      <div class="stat-pill"><span class="lbl">PUZZLES</span><span class="val">${this.puzzlesSolved}</span></div>
    `;
    this.elBtnEndPrimary.textContent = 'Retry Coaching Run';
    this.elBtnEndSecondary.style.display = 'none';
    this.elEndOverlay.classList.remove('hidden');
  }

  private persistHighScore(): void {
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.bestRunStreak);
    void saveState('flow_dojo_save', this.saveData);
  }

  private updateMuteIcon(): void {
    this.elBtnMute.textContent = dojoAudio.isMuted() ? '♪ OFF' : '♪ ON';
  }

  private syncHud(): void {
    const learner = this.currentLearner;
    const zone = this.currentZone;

    this.elHudStage.textContent = `${this.stageIndex + 1}/${LEARNERS.length}`;
    this.elHudScore.textContent = String(this.score);
    this.elHudStreak.textContent = String(this.flowStreak);
    this.elHudLives.textContent = '♥'.repeat(this.lives) + '♡'.repeat(Math.max(0, 3 - this.lives));

    // Portrait crop from 4x1 sheet
    const pct = (learner.portraitIndex / 3) * 100;
    this.elHudPortrait.style.backgroundPosition = `${pct}% 0%`;
    this.elHudLearnerName.textContent = `${learner.name} • ${learner.grade}`;
    this.elHudLearnerSubject.textContent = learner.subject;

    this.elHudZoneBadge.className = `zone-badge ${zone}`;
    this.elHudZoneBadge.textContent =
      zone === 'flow'
        ? '✦ FLOW STATE'
        : zone === 'anxiety'
          ? '⚠ ANXIETY ZONE'
          : '☁ BOREDOM ZONE';

    this.elChallengeSlider.value = String(this.challenge);
    this.elChallengeVal.textContent = String(this.challenge);

    this.elMeterSkillVal.textContent = `${this.skill}/${learner.targetSkill}`;
    this.elMeterSkillBar.style.width = `${clamp(this.skill, 0, 100)}%`;
    this.elMeterGritVal.textContent = String(this.grit);
    this.elMeterGritBar.style.width = `${clamp(this.grit, 0, 100)}%`;
    this.elMeterEffVal.textContent = String(this.efficacy);
    this.elMeterEffBar.style.width = `${clamp(this.efficacy, 0, 100)}%`;
  }

  private renderActivityPanel(): void {
    const learner = this.currentLearner;
    const zone = this.currentZone;

    if (this.phase === 'coaching') {
      const unlockedTools = STUDY_TOOLS.filter((t) => t.unlockStage <= this.stageIndex);
      const zoneAdvice =
        zone === 'flow'
          ? 'Sweet spot! Challenge matches Skill—launch a puzzle for maximum Flow combo sparks.'
          : zone === 'anxiety'
            ? 'Challenge is too high for current Skill. Lower Challenge into the glowing channel (or arm a Study Tool)!'
            : 'Challenge is too easy—Skill growth will stall. Raise Challenge up into the glowing Flow Channel!';

      const toolsHtml =
        unlockedTools.length > 0
          ? `
            <div class="tools-section">
              <div class="panel-kicker">REAL-WORLD STUDY TOOLS</div>
              <div class="tools-grid">
                ${unlockedTools
                  .map((tool) => {
                    const uses = this.toolUsesLeft[tool.id];
                    const isActive =
                      (tool.id === 'error_log' && this.activeErrorLog) ||
                      (tool.id === 'flashcards' && this.flashcardsTurns > 0) ||
                      (tool.id === 'focus_timer' && this.activeFocusTimer) ||
                      (tool.id === 'peer_study' && this.activePeerHint);
                    return `
                      <button class="tool-btn ${isActive ? 'active' : ''}" data-tool="${tool.id}" ${
                        uses <= 0 && !isActive ? 'disabled' : ''
                      } title="${tool.realWorldTip}">
                        <span class="tool-icon">${tool.icon}</span>
                        <span class="tool-info">
                          <span class="tool-name">${tool.shortLabel}</span>
                          <span class="tool-uses">${isActive ? 'ACTIVE' : `${uses} left`}</span>
                        </span>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `
          : '';

      const launchPulse =
        this.tutorialActive && this.tutorialStepIndex === 2 ? 'highlight-pulse' : '';

      this.elActivityPanel.innerHTML = `
        <div class="panel-kicker">COACHING DASHBOARD • ${learner.grade.toUpperCase()}</div>
        <h3 class="panel-title">Guide ${learner.name} into Flow</h3>
        <div class="quote-box">"${learner.introQuote}"</div>
        <div class="goal-strip">
          <span>Stage Mastery Goal</span>
          <strong>Reach Skill ${learner.targetSkill}</strong>
        </div>
        <p class="panel-desc">${zoneAdvice}</p>
        ${toolsHtml}
        <button id="btn-launch-puzzle" class="primary-btn gold-cta ${launchPulse}" type="button">
          Start Logic Puzzle (Challenge ${this.challenge})
        </button>
      `;

      document.getElementById('btn-launch-puzzle')?.addEventListener('click', () => this.launchPuzzle());
      this.elActivityPanel.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const tid = btn.dataset.tool as ToolId;
          this.activateTool(tid);
        });
      });
    } else if (this.phase === 'puzzle' && this.currentPuzzle) {
      const p = this.currentPuzzle;
      const tierLabel = p.tier === 1 ? 'Foundations' : p.tier === 2 ? 'Intermediate' : 'Honors Challenge';

      this.elActivityPanel.innerHTML = `
        <div class="panel-kicker">${p.category} • ${tierLabel}</div>
        <h3 class="panel-title">${p.prompt}</h3>
        ${p.visualDisplay ? `<div class="puzzle-visual">${p.visualDisplay}</div>` : ''}
        ${
          this.activePeerHint
            ? `<div class="hint-banner">🤝 <strong>Peer-Study Hint:</strong> ${p.hint}</div>`
            : ''
        }
        <div class="choices-grid">
          ${p.choices
            .map(
              (c, i) =>
                `<button class="choice-btn" data-choice="${i}" type="button"><strong>${i + 1}.</strong> ${c}</button>`,
            )
            .join('')}
        </div>
      `;

      this.elActivityPanel.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.submitPuzzleAnswer(Number(btn.dataset.choice));
        });
      });
    } else if (this.phase === 'setback' && this.currentSetback) {
      const sb = this.currentSetback;
      this.elActivityPanel.innerHTML = `
        <div class="panel-kicker" style="color: var(--coral)">SETBACK COACHING MOMENT</div>
        <h3 class="panel-title">Choose Your Feedback Prompt</h3>
        <div class="quote-box">${sb.learnerThought}</div>
        <p class="panel-desc">${sb.context}</p>
        <div class="feedback-stack">
          ${this.shuffledFeedbackOptions
            .map(
              (opt, idx) =>
                `<button class="feedback-option-btn" data-fb="${idx}" type="button"><strong>${idx + 1}.</strong> ${opt.text}</button>`,
            )
            .join('')}
        </div>
      `;

      this.elActivityPanel.querySelectorAll<HTMLButtonElement>('[data-fb]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const opt = this.shuffledFeedbackOptions[Number(btn.dataset.fb)];
          if (opt) this.submitSetbackChoice(opt);
        });
      });
    } else if (this.phase === 'feedback') {
      this.elActivityPanel.innerHTML = `
        <div class="panel-kicker">${this.lastFeedbackGood ? 'COACHING INSIGHT' : 'MINDSET CHECK'}</div>
        <h3 class="panel-title">${this.lastFeedbackTitle}</h3>
        <div class="result-banner ${this.lastFeedbackGood ? 'good' : 'warn'}">
          <strong>Takeaway:</strong> ${this.lastFeedbackBody}
        </div>
        <p class="panel-desc">${this.lastFeedbackSub}</p>
        <button id="btn-continue-turn" class="primary-btn gold-cta" type="button">
          Continue Coaching →
        </button>
      `;

      document
        .getElementById('btn-continue-turn')
        ?.addEventListener('click', () => this.continueAfterFeedback());
    }
  }

  private renderGlossary(): void {
    this.elGlossaryList.innerHTML = Object.values(CONCEPTS)
      .map(
        (c) => `
          <div class="concept-block">
            <strong>${c.title}</strong>
            <div>${c.plainDefinition}</div>
            <div style="margin-top:4px; color:#fde68a; font-size:12.5px;">Tip: ${c.realLifeExample}</div>
          </div>
        `,
      )
      .join('');
  }

  private buildGraphSnapshot(): GraphRenderSnapshot {
    const learner = this.currentLearner;
    return {
      ambientMode: this.screen === 'title',
      skill: this.skill,
      challenge: this.challenge,
      targetSkill: learner.targetSkill,
      flowHalfWidth: this.flowHalfWidth,
      zone: this.currentZone,
      flowStreak: this.flowStreak,
      portraitIndex: learner.portraitIndex,
      accentColor: learner.accentColor,
      learnerName: learner.name,
      trail: this.trail,
      highlightGraph: this.tutorialActive && this.tutorialStepIndex === 0,
    };
  }

  private stepSimulation(dt: number): void {
    const snap = this.buildGraphSnapshot();
    this.graph.step(dt, snap);
    this.graph.render(snap);
  }

  private tick(nowMs: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.rafId = requestAnimationFrame((t) => this.tick(t));
  }

  private registerWindowHandle(): void {
    const app = this;
    const handle: GameHandle = {
      get state(): GameRuntimeState {
        return {
          screen: app.screen,
          phase: app.phase,
          score: app.score,
          lives: app.lives,
          stageIndex: app.stageIndex,
          learnerName: app.currentLearner.name,
          skill: app.skill,
          challenge: app.challenge,
          grit: app.grit,
          efficacy: app.efficacy,
          zone: app.currentZone,
          flowStreak: app.flowStreak,
          puzzlesSolved: app.puzzlesSolved,
          tutorialActive: app.tutorialActive,
          tutorialStepIndex: app.tutorialStepIndex,
          activeConceptId: app.activeConceptId,
          player: {
            x: app.skill,
            y: app.challenge,
            zone: app.currentZone,
            flowStreak: app.flowStreak,
          },
        };
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          app.stepSimulation(1 / 60);
        }
      },
      pause(): void {
        app.paused = true;
      },
      resume(): void {
        app.paused = false;
      },
      startNewRun(): void {
        app.startNewRun();
      },
      setChallenge(val: number): void {
        app.setChallenge(val, true);
      },
      launchPuzzle(): void {
        app.launchPuzzle();
      },
    };
    window.game = handle;
  }
}

const app = new FlowStateDojoApp();
void app.boot();
