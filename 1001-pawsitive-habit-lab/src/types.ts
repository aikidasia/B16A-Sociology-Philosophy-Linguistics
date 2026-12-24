export type GameScreen = 'title' | 'playing' | 'gameover';

export type LabStage = 'classical' | 'operant' | 'schedules' | 'complete';

export type ConceptId =
  | 'classical'
  | 'operant'
  | 'positive_reinf'
  | 'negative_reinf'
  | 'extinction'
  | 'schedules';

export type OperantToolId = 'positive' | 'negative' | 'extinction';

export type ScheduleType = 'fixed' | 'variable';

export interface ConceptEntry {
  id: ConceptId;
  badge: string;
  title: string;
  body: string;
  mythBuster?: string;
  realWorldTip: string;
}

export interface OperantScenario {
  id: string;
  title: string;
  subjectLabel: string;
  goalText: string;
  propFrame: number; // Frame in classroom_props_sheet_4x1 or -1 for none
  barnabyFrame: number; // Starting frame in barnaby_sheet_4x1
  correctTool: OperantToolId;
  successMessage: string;
  unlockConcept: ConceptId;
  wrongHints: Record<OperantToolId, string>;
}

export interface ClassroomLoopScenario {
  id: string;
  title: string;
  setting: string;
  goalText: string;
  propFrame: number;
  options: Array<{
    id: string;
    label: string;
    detail: string;
    isCorrect: boolean;
    feedback: string;
  }>;
}

export interface HudSnapshot {
  screen: GameScreen;
  stage: LabStage;
  stageNumber: number;
  stageName: string;
  score: number;
  habitStrength: number; // 0..100
  distractionWeight: number; // 0..100
  unlockedConcepts: ConceptId[];
  promptTag: string;
  promptText: string;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    stage: LabStage;
    score: number;
    lives: number;
    habitStrength: number;
    distractionWeight: number;
    tutorialStep: number;
    classicalPairings: number;
    operantIndex: number;
    schedulePhase: string;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  skipToStage(stage: LabStage): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
