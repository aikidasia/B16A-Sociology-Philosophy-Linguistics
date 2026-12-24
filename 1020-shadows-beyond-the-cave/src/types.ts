export type ScreenMode = 'title' | 'playing' | 'gameover';
export type WorldStage = 'cave' | 'transition' | 'sunlight';

export interface ConceptEntry {
  id: string;
  term: string;
  tag: string;
  explanation: string;
  realWorldExample: string;
}

export interface PuzzleStep {
  id: string;
  stage: 'cave' | 'sunlight';
  stageLabel: string;
  title: string;
  objective: string;
  modelPath: string;
  /** Target Euler rotation in radians [x, y, z] that produces the goal shadow */
  targetEuler: [number, number, number];
  /** Initial scrambled Euler rotation in radians [x, y, z] */
  startEuler: [number, number, number];
  /** Local 3D coordinates of subtle pivot glint markers on the sculpture */
  glintPoints: Array<[number, number, number]>;
  /** Scale multiplier for the 3D sculpture */
  scale: number;
  /** IoU alignment threshold (0..1) to consider solved */
  matchThreshold: number;
  /** Optional concept ID to auto-pop before this puzzle begins */
  introConceptId?: string;
  /** Optional tutorial guidance text shown in the top banner */
  tutorialText?: string;
  /** Brief insight toast shown on solve */
  solveMessage: string;
  /** Optional checkpoint ID triggered immediately after solving this puzzle */
  afterCheckpointId?: string;
  /** Whether completing this puzzle triggers the Stage 2 blinding glare transition */
  triggersSunlightTransition?: boolean;
}

export interface CheckpointChoice {
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface TruthCheckpoint {
  id: string;
  number: number;
  total: number;
  title: string;
  scenario: string;
  choices: CheckpointChoice[];
  conceptId?: string;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  stage: WorldStage;
  score: number;
  lives: number;
  puzzleIndex: number;
  puzzleId: string;
  alignment: number;
  unlockedConcepts: string[];
  activeModal: string | null;
  player: {
    rotX: number;
    rotY: number;
    rotZ: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  snapToTarget(): void;
  dismissModal(): void;
  selectCheckpointChoice(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
