export type MorphemeRole = 'root' | 'tense' | 'plural' | 'polite' | 'helper';

export type TypologyKind = 'intro' | 'isolating' | 'agglutinative';

export type RegionId = 'studio' | 'valley' | 'archipelago';

export interface RoleVisual {
  label: string;
  shortLabel: string;
  fillHex: number;
  darkHex: number;
  cssFill: string;
  cssDark: string;
  description: string;
}

export interface MorphemeTileDef {
  id: string;
  surface: string; // e.g. "cat", "-s", "un-", "ev", "-ler", "le"
  gloss: string; // Leipzig gloss e.g. "CAT", "PL", "PAST", "PFV"
  role: MorphemeRole;
  meaning: string; // plain K-12 tooltip e.g. "more than one"
  bound: boolean; // true = bound morpheme (affix), false = free word/root
}

export interface SlotDef {
  gloss: string;
  role: MorphemeRole;
  acceptedTileId: string;
  slotHint: string;
}

export interface TutorialStep {
  tileId: string;
  slotIndex: number;
  prompt: string;
}

export interface MissionDef {
  id: string;
  index: number;
  regionId: RegionId;
  title: string;
  languageTag: string;
  typology: TypologyKind;
  targetEnglish: string;
  joiner: '-' | ' '; // '-' for agglutinative/affix chaining, ' ' for isolating helper words
  slots: SlotDef[];
  trayTiles: MorphemeTileDef[];
  budget: number;
  rewardLP: number;
  wizardId?: string;
  realWorldNote: string;
  tutorialSteps?: TutorialStep[];
}

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  typology: TypologyKind;
  bgKey: string;
  unlockRequirementCount: number; // missions completed required to unlock
}

export interface WizardDef {
  id: string;
  badge: string;
  typology: TypologyKind;
  title: string;
  body: string;
  exampleLine: string;
  exampleNote: string;
}

export interface FieldNoteEntry {
  id: string;
  title: string;
  roleOrTag: string;
  costLP: number; // 0 = unlocked by default
  summary: string;
  glossExample: string;
}

export interface SaveData {
  schemaVersion: number;
  linguisticPoints: number;
  completedMissionIds: string[];
  unlockedNoteIds: string[];
  seenWizardIds: string[];
  currentMissionIndex: number;
  totalSolved: number;
  highScore: number;
}

export interface GameRuntimeState {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  linguisticPoints: number;
  missionIndex: number;
  missionId: string;
  regionId: RegionId;
  movesLeft: number;
  placedCount: number;
  totalSlots: number;
  wizardOpen: boolean;
  player: {
    x: number;
    y: number;
    completedMissions: number;
  };
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission?(index: number): void;
  solveCurrentForTest?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
