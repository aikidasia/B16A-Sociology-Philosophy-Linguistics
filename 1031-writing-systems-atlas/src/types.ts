export type ScriptFamilyId =
  | 'logogram'
  | 'syllabary'
  | 'abjad'
  | 'abugida'
  | 'alphabet';

export type HazardType = 'none' | 'loanword' | 'false_cognate';

export type ScreenMode = 'title' | 'tutorial' | 'playing' | 'shift_complete' | 'gameover';

export interface ScriptFamilyDef {
  id: ScriptFamilyId;
  name: string;
  shortName: string;
  keyNumber: number; // 1..5
  colorHex: string;
  colorInt: number;
  emblem: string;
  tagline: string;
  plainDefinition: string;
  realWorldExample: string;
  anatomyExample: string;
  anatomyNote: string;
  acousticDescription: string;
  sortingTip: string;
}

export interface WordEntry {
  id: string;
  family: ScriptFamilyId;
  scriptText: string;
  pronunciation: string;
  meaning: string;
  language: string;
  category: 'greeting' | 'place' | 'word';
  structureHint: string;
  outageHint: string;
  hazard: HazardType;
  hazardNote?: string;
  minShift: number;
}

export interface ShiftDef {
  shiftNumber: number;
  title: string;
  subtitle: string;
  activeFamilies: ScriptFamilyId[];
  targetSorts: number;
  beltSpeed: number; // pixels per second (relative to baseline 720px height)
  spawnInterval: number; // seconds
  loanwordChance: number;
  falseCognateChance: number;
  hasPowerOutage: boolean;
  outageAtSortIndex?: number;
  outageDurationSorts?: number;
}

export interface GuideModalPayload {
  id: string;
  badge: string;
  badgeColor: string;
  title: string;
  body: string;
  exampleGlyph: string;
  exampleNote: string;
  tip: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  highestShift: number;
  tutorialCompleted: boolean;
  unlockedWords: string[];
  seenGuides: string[];
}

export interface ActiveTokenSnapshot {
  id: string;
  wordId: string;
  family: ScriptFamilyId;
  scriptText: string;
  hazard: HazardType;
  progress: number; // 0..1 down the belt
  obscured: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  shift: number;
  score: number;
  highScore: number;
  lives: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  totalAttempts: number;
  accuracy: number;
  shiftProgress: number;
  shiftTarget: number;
  selectedGateIndex: number;
  activeGates: ScriptFamilyId[];
  powerOutage: boolean;
  modalOpen: boolean;
  tutorialStep: number;
  activeToken: ActiveTokenSnapshot | null;
  player: {
    selectedGate: ScriptFamilyId;
    score: number;
    streak: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  routeToGate(gateIndex: number): boolean;
  startGame(skipTutorial?: boolean): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
