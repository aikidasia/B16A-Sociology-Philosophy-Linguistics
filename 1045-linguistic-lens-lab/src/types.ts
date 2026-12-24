export type ScreenState =
  | 'title'
  | 'tutorial'
  | 'briefing'
  | 'playing'
  | 'myth'
  | 'report'
  | 'gameover';

export type LevelId = 1 | 2 | 3;

export type ColorCategoryId = 'goluboy' | 'siniy' | 'emerald' | 'violet';

export type CardinalDir = 'N' | 'E' | 'S' | 'W';

export type PadSlot = 0 | 1 | 2 | 3; // 0: Top, 1: Right, 2: Bottom, 3: Left

export interface ColorTrialSpec {
  kind: 'color';
  category: ColorCategoryId;
  hex: string;
  colorInt: number;
  swatchName: string;
  isBoundaryEdge: boolean;
  prompt: string;
}

export interface CompassTrialSpec {
  kind: 'compass';
  targetDir: CardinalDir;
  /** Clockwise rotation of True North in degrees (0=Top, 90=Right, 180=Bottom, 270=Left) */
  northAngleDeg: 0 | 90 | 180 | 270;
  /** In Mental Compass Mode, only the red N marker is labeled while E/S/W dim to compass ticks */
  mentalCompassMode: boolean;
  prompt: string;
}

export interface MythTrialSpec {
  kind: 'myth';
  statement: string;
  correctAnswer: 'myth' | 'nudge';
  explanation: string;
  realWorldTip: string;
}

export type TrialSpec = ColorTrialSpec | CompassTrialSpec | MythTrialSpec;

export interface TrialResult {
  kind: 'color' | 'compass' | 'myth';
  correct: boolean;
  reactionMs: number;
  isBoundaryEdge?: boolean;
  mentalCompassMode?: boolean;
}

export interface LevelStats {
  levelId: LevelId;
  score: number;
  correctCount: number;
  totalCount: number;
  maxStreak: number;
  avgReactionMs: number;
  colorCoreAvgMs: number;
  colorBoundaryAvgMs: number;
  compassStandardAvgMs: number;
  compassMentalAvgMs: number;
  mythCorrect: number;
  mythTotal: number;
  timeRemainingSec: number;
}

export interface BriefingSpec {
  tag: string;
  title: string;
  body: string;
  glossaryTerm: string;
  glossaryDef: string;
  realWorld: string;
  buttonLabel: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  unlockedLevel: LevelId;
  completedTutorial: boolean;
  bestLevelScores: Record<string, number>;
  bestAvgMs: number | null;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  level: LevelId;
  score: number;
  lives: number;
  streak: number;
  multiplier: number;
  trialIndex: number;
  totalTrials: number;
  timeRemaining: number;
  player: {
    activeLab: string;
    lastReactionMs: number;
    accuracyPct: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelId: LevelId): void;
  answerSlot(slot: PadSlot): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
