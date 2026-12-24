export type Direction = 0 | 1 | 2 | 3; // 0=N, 1=E, 2=S, 3=W

export type SignalType = 'genetics' | 'environment' | 'habit' | 'reflection' | 'coercion';

export type TileKind = 'empty' | 'origin' | 'pipe' | 'deliberation' | 'outcome' | 'coercion';

export type PipeShape = 'straight' | 'elbow' | 'tee' | 'cross';

export interface DeliberationOption {
  label: string;
  outDir: Direction;
  description: string;
}

export interface DeliberationConfig {
  title: string;
  inputDirs: Direction[];
  options: [DeliberationOption, DeliberationOption];
  initialOption: 0 | 1;
}

export interface OutcomeConfig {
  label: string;
  sublabel?: string;
  inputDirs: Direction[];
  requiredSignals: SignalType[];
  isGoal: boolean;
  forbidCoercion?: boolean;
  feedbackText?: string;
}

export interface OriginConfig {
  signal: SignalType;
  label: string;
  sublabel?: string;
  outDirs: Direction[];
}

export interface CoercionNodeConfig {
  label: string;
  outDirs: Direction[];
  initiallyActive: boolean;
}

export interface TileDef {
  col: number;
  row: number;
  kind: TileKind;
  shape?: PipeShape;
  initialRot?: number;
  locked?: boolean;
  origin?: OriginConfig;
  deliberation?: DeliberationConfig;
  outcome?: OutcomeConfig;
  coercion?: CoercionNodeConfig;
  tutorialStep?: number;
}

export interface TileState {
  col: number;
  row: number;
  kind: TileKind;
  shape?: PipeShape;
  rotation: number;        // 0..3 logical rotation
  visualAngle: number;     // smooth interpolated radians for rendering
  locked: boolean;
  coercionClamped: boolean;
  origin?: OriginConfig;
  deliberation?: DeliberationConfig;
  selectedOption: 0 | 1;
  outcome?: OutcomeConfig;
  coercion?: CoercionNodeConfig;
  coercionActive: boolean;
  tutorialStep?: number;
  // Computed by simulation
  signals: Set<SignalType>;
  powered: boolean;
  satisfied: boolean;
  pulsePhase: number;
}

export interface CoercionEventDef {
  triggerAfterMoves: number;
  triggerOnTilePowered?: { col: number; row: number };
  activateNode: { col: number; row: number };
  clampTiles: Array<{ col: number; row: number; forceRot?: number }>;
  alertTitle: string;
  alertBody: string;
  conceptId: string;
}

export interface ConceptDef {
  id: string;
  term: string;
  shortBadge: string;
  accentColor: string;
  summary: string;
  everydayExample: string;
  keyQuestion: string;
}

export interface LevelSummaryDef {
  chainBadges: Array<{ label: string; color: string }>;
  takeawayTitle: string;
  takeawayBody: string;
  reflectionPrompt: string;
}

export interface LevelDef {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  conceptId: string;
  secondaryConceptId?: string;
  cols: number;
  rows: number;
  objectiveText: string;
  introTitle: string;
  introBody: string;
  tiles: TileDef[];
  coercionEvent?: CoercionEventDef;
  summary: LevelSummaryDef;
  isTutorial?: boolean;
}

export interface PoweredEdge {
  fromCol: number;
  fromRow: number;
  toCol: number;
  toRow: number;
  signals: SignalType[];
}

export interface SimulationResult {
  poweredCount: number;
  totalActiveTiles: number;
  completionRatio: number;
  goalSatisfied: boolean;
  nonGoalTriggered: TileState | null;
  coercionContaminatedGoal: boolean;
  edges: PoweredEdge[];
}

export interface SaveData {
  schemaVersion: number;
  highestUnlocked: number;
  completedLevels: number[];
  bestMoves: Record<string, number>;
  seenConcepts: string[];
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  player: { col: number; row: number };
  levelIndex: number;
  levelId: string;
  moves: number;
  solved: boolean;
  coercionTriggered: boolean;
  modalOpen: boolean;
  completionRatio: number;
  muted: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  loadLevel(index: number): void;
  dismissModal(): void;
  rotateTile(col: number, row: number, delta?: 1 | -1): boolean;
  toggleGate(col: number, row: number): boolean;
  resetLevel(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
