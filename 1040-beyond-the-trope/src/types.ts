export type GameMode = 'story' | 'speedrun';
export type ScreenName = 'title' | 'playing' | 'gameover';

export type SlotCategory = 'motivation' | 'flawGrowth' | 'authenticDetail';

export type ConsultantId =
  | 'cultural'
  | 'youth'
  | 'lived'
  | 'age';

export interface GlossaryEntry {
  id: string;
  term: string;
  shortTag: string;
  plainDefinition: string;
  whyItMatters: string;
  realWorldExample: string;
}

export interface ConsultantDef {
  id: ConsultantId;
  name: string;
  role: string;
  cost: number;
  specialty: string;
  icon: string;
  resonanceBonus: number;
  glossaryId?: string;
}

export interface TraitOption {
  id: string;
  slot: SlotCategory;
  title: string;
  description: string;
  isCliche: boolean;
  depthPoints: number;
  criticalBonus: number;
  audienceBonus: number;
  requiresConsultant?: ConsultantId;
  focusQuote: string;
}

export interface TropeAuditChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  feedback: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  role: string;
  portrait: string;
  accentColor: string;
  flatSummary: string;
  flatTropeName: string;
  auditPrompt: string;
  auditChoices: TropeAuditChoice[];
  traits: Record<SlotCategory, TraitOption[]>;
  glossaryOnOpen?: string;
}

export interface ProjectDef {
  id: string;
  episodeLabel: string;
  title: string;
  genre: string;
  studio: string;
  logline: string;
  budget: number;
  passThreshold: number;
  execObjection: string;
  execWinLine: string;
  execRejectLine: string;
  characters: CharacterDef[];
}

export interface CharacterProgress {
  audited: boolean;
  selectedTraits: Partial<Record<SlotCategory, string>>;
}

export interface FocusGroupResult {
  globalScore: number;
  youthScore: number;
  criticsScore: number;
  buzzScore: number;
  overallScore: number;
  passed: boolean;
  quotes: Array<{ segment: string; quote: string; positive: boolean }>;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  bestSpeedrunScore: number;
  greenlitProjects: string[];
  unlockedGlossary: string[];
}

export interface GameHandle {
  state: {
    screen: ScreenName;
    mode: GameMode;
    score: number;
    lives: number;
    projectIndex: number;
    projectTitle: string;
    budget: number;
    lineupAuthenticity: number;
    tutorialStep: number;
    timerSeconds: number;
    player: {
      role: string;
      greenlitCount: number;
      consultantsHired: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startStory(): void;
  startSpeedrun(): void;
  openCharacter(charId: string): void;
  openPitch(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
