export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type ConceptId =
  | 'chunking'
  | 'working_memory'
  | 'forgetting_curve'
  | 'static_bursts'
  | 'attention_filter';

export interface ConceptEntry {
  id: ConceptId;
  badge: string;
  badgeStyle?: 'cyan' | 'amber' | 'magenta';
  title: string;
  body: string;
  realLifeTip: string;
}

export interface ChunkBlueprint {
  id: string;
  tokens: string[];
  label: string;
  story: string;
  color: number;
  hexColor: string;
}

export interface StageDefinition {
  stageNumber: number;
  title: string;
  realWorldContext: string;
  conveyorSpeed: number;
  spawnInterval: number;
  enableStaticBursts: boolean;
  staticInterval: number;
  enableDistractors: boolean;
  distractorChance: number;
  decayRateMultiplier: number;
  chunks: ChunkBlueprint[];
}

export interface BrainBoost {
  id: string;
  tag: string;
  name: string;
  description: string;
  apply: (mods: PlayerModifiers) => void;
}

export interface PlayerModifiers {
  bufferCapacity: number;
  decayMultiplier: number;
  staticWarningBonus: number;
  autoFilterDistractors: boolean;
  scoreMultiplier: number;
  conveyorSlowFactor: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  highestStage: number;
  totalChunksEncoded: number;
  seenConcepts: ConceptId[];
  tutorialCompleted: boolean;
}

export interface GameHandleState {
  screen: GameScreen;
  score: number;
  lives: number;
  stage: number;
  chunksEncoded: number;
  reviewsCompleted: number;
  bufferCount: number;
  bufferCapacity: number;
  activeTokens: number;
  ltmCount: number;
  staticThreat: 'none' | 'top' | 'bottom';
  tutorialStep: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(withTutorial?: boolean): void;
  triggerStaticForTest?: () => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
