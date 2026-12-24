export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type AppraisalMode = 'threat' | 'balancing' | 'challenge';

export type CopingToolId = 'box_breathing' | 'grounding_54321' | 'cue_cards';

export type ConceptId =
  | 'arousal_appraisal'
  | 'catastrophizing'
  | 'thought_triangle'
  | 'box_breathing'
  | 'all_or_nothing'
  | 'grounding_54321'
  | 'mind_reading'
  | 'excitement_reframe';

export interface ConceptEntry {
  id: ConceptId;
  title: string;
  badge: string;
  summary: string;
  realLifeTip: string;
}

export interface ReframeCard {
  id: string;
  text: string;
  tag: string;
  weight: number; // positive adds counterweight, <= 0 is an avoidance/perfectionism trap
  kind: 'strong' | 'helpful' | 'trap';
  feedback: string;
}

export interface ThoughtLayer {
  id: string;
  distortionLabel: string;
  conceptId?: ConceptId;
  anxiousThought: string;
  fearWeight: number;
  threatTriangle: {
    thought: string;
    feeling: string;
    action: string;
  };
  challengeTriangle: {
    thought: string;
    feeling: string;
    action: string;
  };
  cards: ReframeCard[];
}

export interface ScenarioDef {
  id: string;
  shortTitle: string;
  title: string;
  setting: string;
  durationSec: number;
  startBpm: number;
  targetBpm: number;
  distractionTheme: 'none' | 'clock' | 'crowd';
  distractionPhrases: string[];
  unlockTool: CopingToolId;
  unlockToolName: string;
  layers: ThoughtLayer[];
}

export interface PlacedWeight {
  id: string;
  label: string;
  weight: number;
  kind: 'strong' | 'helpful' | 'tool';
  dropProgress: number; // 0..1 bounce-in animation
}

export interface DistractionBubble {
  id: number;
  text: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  dismissing: boolean;
}

export interface CelebrationParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SaveProgress {
  schemaVersion: number;
  completedScenarios: string[];
  unlockedTools: CopingToolId[];
  seenConcepts: ConceptId[];
  tutorialCompleted: boolean;
  highScore: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  scenarioId: string;
  layerIndex: number;
  bpm: number;
  appraisal: AppraisalMode;
  fearWeight: number;
  reframeWeight: number;
  timeRemaining: number;
  paused: boolean;
  player: {
    expression: number; // 0 nervous, 1 curious, 2 calm, 3 confident
    unlockedTools: CopingToolId[];
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectScenario(id: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
