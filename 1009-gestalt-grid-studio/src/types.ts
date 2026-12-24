export type ShapeKind =
  | 'pacman'
  | 'circle'
  | 'square'
  | 'triangle'
  | 'arc'
  | 'bar'
  | 'chevron'
  | 'frameBlock'
  | 'diamondRing';

export type GestaltLawId =
  | 'closure'
  | 'proximity'
  | 'similarity'
  | 'continuity'
  | 'figure-ground'
  | 'common-fate';

export interface GridCoord {
  col: number;
  row: number;
}

export interface FixedProp {
  kind: ShapeKind | 'stationLabel' | 'columnRail' | 'posterBg' | 'flowGuide' | 'regMark';
  col: number;
  row: number;
  color: string;
  rotation?: number; // degrees
  scale?: number;
  label?: string;
  widthCells?: number;
  heightCells?: number;
}

export interface TargetSlot {
  id: string;
  col: number;
  row: number;
  /** Accepted piece group/tag (e.g. 'pacman_top', 'dot', 'blue_circle', 'arc_0', etc.) */
  acceptTag: string;
  /** Optional hint label shown when Inspector or Hint is active */
  hintLabel?: string;
  /** Optional ghost preview shape kind & rotation */
  ghostKind: ShapeKind;
  ghostRotation?: number;
}

export interface PieceDef {
  id: string;
  kind: ShapeKind;
  color: string;
  rotation: number; // degrees
  tag: string;
  label?: string;
}

export interface LevelDef {
  id: GestaltLawId;
  index: number;
  lawName: string;
  briefTitle: string;
  clientSubtitle: string;
  cols: number;
  rows: number;
  /** Plain-language K-12 definition shown before/during the level */
  plainDefinition: string;
  /** Concrete task instruction */
  briefTask: string;
  /** Celebratory explanation shown upon solving */
  solveWhy: string;
  /** Real-world design takeaway */
  solveRealWorld: string;
  /** Visual reveal effect on solve */
  revealType:
    | 'kanizsa-triangle'
    | 'proximity-clusters'
    | 'similarity-columns'
    | 'continuity-pulse'
    | 'figure-ground-pop'
    | 'common-fate-stream';
  fixedProps: FixedProp[];
  targets: TargetSlot[];
  pieces: PieceDef[];
  /** Optional interactive step-by-step tutorial copy (used for Level 1) */
  tutorialSteps?: string[];
}

export interface RuntimePiece {
  def: PieceDef;
  /** Current pixel position in canvas CSS coordinates */
  x: number;
  y: number;
  /** Home position in tray */
  trayX: number;
  trayY: number;
  /** Placed target slot ID, or null if in tray */
  placedSlotId: string | null;
  /** Placed grid coord (for sandbox or puzzle) */
  gridCol: number | null;
  gridRow: number | null;
  /** Current rotation in degrees (can be rotated in Sandbox) */
  rotation: number;
  /** Animation state for smooth drift-back or snap */
  animating: boolean;
  animStartX: number;
  animStartY: number;
  animTargetX: number;
  animTargetY: number;
  animProgress: number; // 0..1
  animDuration: number; // seconds
  /** Red error glow timer (seconds remaining) */
  errorGlow: number;
  /** Sage lock pulse timer (seconds remaining) */
  snapPulse: number;
}

export interface SandboxItem {
  id: string;
  kind: ShapeKind;
  color: string;
  col: number;
  row: number;
  rotation: number;
  x: number;
  y: number;
  snapPulse: number;
}

export type GameScreen = 'title' | 'playing' | 'gameover';
export type StudioMode = 'campaign' | 'sandbox';

export interface SaveData {
  schemaVersion: number;
  completedLevels: GestaltLawId[];
  seenBriefs: GestaltLawId[];
  currentLevelIndex: number;
  inspectorEnabled: boolean;
  muted: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    mode: StudioMode;
    score: number;
    lives: number;
    levelIndex: number;
    levelId: GestaltLawId;
    placedCount: number;
    totalTargets: number;
    completedCount: number;
    solved: boolean;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCampaign(levelIdx?: number): void;
  openSandbox(): void;
  solveCurrentLevel(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
