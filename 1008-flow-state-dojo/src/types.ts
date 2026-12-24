export type FlowZone = 'anxiety' | 'flow' | 'boredom';

export type GameScreen = 'title' | 'playing' | 'stage_clear' | 'gameover';

export type ActivityPhase =
  | 'coaching'     // Adjusting challenge, using study tools, launching next puzzle
  | 'puzzle'       // Solving a K-12 logic puzzle
  | 'setback'      // Learner hit a setback; coach picks Growth vs. Fixed feedback
  | 'feedback';    // Brief celebratory or coaching insight result before next turn

export type ToolId = 'error_log' | 'flashcards' | 'focus_timer' | 'peer_study';

export interface StudyTool {
  id: ToolId;
  name: string;
  shortLabel: string;
  icon: string;
  realWorldTip: string;
  effectSummary: string;
  unlockStage: number; // 0-indexed stage where it unlocks
  maxUsesPerStage: number;
}

export interface LearnerProfile {
  id: string;
  name: string;
  grade: string;
  subject: string;
  portraitIndex: number; // 0..3 in learners_sheet_4x1.png
  accentColor: string;
  startSkill: number;
  startChallenge: number;
  targetSkill: number;
  targetFlowStreak: number;
  mindsetSummary: string;
  introQuote: string;
  unlocksTool?: ToolId;
  introConceptIds: string[];
}

export interface LogicPuzzle {
  id: string;
  tier: 1 | 2 | 3; // 1: Challenge 0-39, 2: 40-69, 3: 70-100
  category: 'Pattern Sequence' | 'Logic Grid' | 'Deduction Riddle' | 'Algorithm Step';
  prompt: string;
  visualDisplay?: string; // Optional grid / sequence monospace visual
  choices: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export type MindsetType = 'growth' | 'fixed_trait' | 'fixed_deficit';

export interface FeedbackOption {
  id: string;
  text: string;
  mindsetType: MindsetType;
  tag: string;
  skillDelta: number;
  challengeDelta: number;
  gritDelta: number;
  efficacyDelta: number;
  takeaway: string;
}

export interface SetbackScenario {
  id: string;
  learnerThought: string;
  context: string;
  options: [FeedbackOption, FeedbackOption, FeedbackOption];
}

export interface ConceptPopup {
  id: string;
  badge: string;
  title: string;
  plainDefinition: string;
  whyItMatters: string;
  realLifeExample: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  actionHint: string;
  highlightTarget?: 'graph' | 'challenge' | 'launch' | 'meters' | 'tools';
}

export interface TrailPoint {
  skill: number;
  challenge: number;
  zone: FlowZone;
  timestamp: number;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  glow: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  completedStages: number[];
  seenConcepts: string[];
  tutorialDone: boolean;
}

export interface GameRuntimeState {
  screen: GameScreen;
  phase: ActivityPhase;
  score: number;
  lives: number; // Resilience hearts (0..3)
  stageIndex: number;
  learnerName: string;
  skill: number;
  challenge: number;
  grit: number;
  efficacy: number;
  zone: FlowZone;
  flowStreak: number;
  puzzlesSolved: number;
  tutorialActive: boolean;
  tutorialStepIndex: number;
  activeConceptId: string | null;
  player: {
    x: number;
    y: number;
    zone: FlowZone;
    flowStreak: number;
  };
  [key: string]: unknown;
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewRun(): void;
  setChallenge(val: number): void;
  launchPuzzle(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
