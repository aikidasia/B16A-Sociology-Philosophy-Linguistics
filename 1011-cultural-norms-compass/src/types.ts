export type NormCategory = 'folkways' | 'mores' | 'taboos';

export type IconKey = 'icon_dining' | 'icon_greeting' | 'icon_community' | 'icon_sacred';

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface CustomCardData {
  id: string;
  wave: number;
  title: string;
  region: string;
  shortDesc: string;
  category: NormCategory;
  icon: IconKey;
  explanation: string;
  sanctionNote: string;
  isTutorial?: boolean;
  tutorialHint?: string;
}

export interface ConceptVocabEntry {
  term: string;
  definition: string;
  tone: 'folkway' | 'more' | 'taboo' | 'relativism' | 'ethno';
}

export interface ConceptPopupData {
  id: string;
  kicker: string;
  title: string;
  speaker: string;
  body: string;
  vocab: ConceptVocabEntry[];
  ctaLabel: string;
}

export interface ScenarioChoice {
  id: string;
  label: string;
  isRelativism: boolean;
  feedback: string;
}

export interface TravelerScenarioData {
  id: string;
  afterWave: number;
  location: string;
  stampTitle: string;
  travelerRole: string;
  situation: string;
  choices: [ScenarioChoice, ScenarioChoice];
}

export interface RewindNoticeData {
  card: CustomCardData;
  chosenGate: NormCategory | 'missed';
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestBadges: number;
  completedExpeditions: number;
  unlockedStamps: string[];
}

export interface HudSnapshot {
  screen: GameScreen;
  score: number;
  badges: number;
  wave: number;
  totalWaves: number;
  sortedInWave: number;
  totalInWave: number;
  stamps: string[];
  rewindsUsed: number;
  unlockedConcepts: string[];
  isPaused: boolean;
  activeModal: 'none' | 'concept' | 'rewind' | 'scenario' | 'journal' | 'victory';
  tutorialStep: number;
}

export interface GameHandle {
  state: HudSnapshot & {
    lives: number;
    player: { activeCardId: string | null; selectedCardId: string | null };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startExpedition(): void;
  sortActiveCard(category: NormCategory): boolean;
  advanceModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
