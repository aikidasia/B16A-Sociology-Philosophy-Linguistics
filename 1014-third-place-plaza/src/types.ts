export type BuildingType =
  | 'home'
  | 'office'
  | 'library'
  | 'park'
  | 'transit_stop'
  | 'community_center'
  | 'night_market';

export type ThirdPlaceType =
  | 'library'
  | 'park'
  | 'transit_stop'
  | 'community_center'
  | 'night_market';

export type ToolMode = ThirdPlaceType | 'inspect' | 'demolish';

export type TileKind = 'empty' | 'road' | 'building';

export type TutorialStep = 'intro' | 'place_library' | 'place_park' | 'done';

export interface TileData {
  gx: number;
  gy: number;
  kind: TileKind;
  building: BuildingType | null;
  starter: boolean;
  placedAt: number;
}

export interface BuildingDef {
  id: BuildingType;
  name: string;
  shortName: string;
  placeCategory: 'First Place' | 'Second Place' | 'Third Place';
  cost: number;
  baseTrust: number;
  baseSafety: number;
  baseHappiness: number;
  incomeBonus: number;
  spriteKey: string;
  spritePath: string;
  baseWidthPx: number;
  summary: string;
  proximityRule: string;
  realWorldNote: string;
}

export interface ProximityResult {
  trustDelta: number;
  safetyDelta: number;
  happinessDelta: number;
  synergyTiles: Array<{ gx: number; gy: number; reason: string }>;
}

export interface ConceptCard {
  id: string;
  tag: string;
  isAlert?: boolean;
  title: string;
  body: string;
  tip: string;
  buttonLabel?: string;
}

export interface ProtestState {
  active: boolean;
  gx: number;
  gy: number;
  elapsed: number;
  cooldown: number;
  count: number;
}

export interface NeighborhoodState {
  screen: 'title' | 'playing' | 'gameover';
  budget: number;
  civicTrust: number;
  footTrafficSafety: number;
  happiness: number;
  score: number;
  incomeRate: number;
  incomeProgress: number; // 0..1
  tutorialStep: TutorialStep;
  selectedTool: ToolMode;
  protest: ProtestState;
  charterWon: boolean;
  thirdPlaceCount: number;
  seenConcepts: string[];
  elapsedSeconds: number;
}

export interface GameHandle {
  state: {
    screen: string;
    score: number;
    budget: number;
    civicTrust: number;
    footTrafficSafety: number;
    happiness: number;
    tutorialStep: TutorialStep;
    protestActive: boolean;
    thirdPlaceCount: number;
    charterWon: boolean;
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  placeBuilding?(gx: number, gy: number, type: ThirdPlaceType): boolean;
  triggerProtest?(): void;
  dismissModal?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
