export interface TractState {
  /** 0.0 = Front (Lips/Teeth) -> 1.0 = Back (Velar/Pharynx) */
  tongueX: number;
  /** 0.0 = Open/Low Vowel -> 1.0 = Constricted/High Consonant */
  tongueY: number;
  /** True = vocal cords vibrating (voiced), False = voiceless */
  voiced: boolean;
  /** True = velum lowered (nasal passage open), False = oral */
  nasal: boolean;
  /** True = lips rounded/pursed, False = spread/unrounded */
  rounded: boolean;
}

export interface Acoustics {
  f0: number;
  f1: number;
  f2: number;
  f3: number;
  fricativeFreq: number;
  fricativeGain: number;
  voicingGain: number;
  nasalGain: number;
  /** Normalized spectral energy bins [0..1] for visualization */
  spectrum: number[];
}

export type LanguageCode = 'English' | 'French' | 'Japanese' | 'Burmese';

export type ConceptId =
  | 'voicing'
  | 'formants'
  | 'rounding'
  | 'nasalization'
  | 'place';

export interface ConceptInfo {
  id: ConceptId;
  eyebrow: string;
  title: string;
  body: string;
  tryIt: string;
}

export interface PhonemeTarget {
  id: string;
  ipa: string;
  language: LanguageCode;
  exampleWord: string;
  name: string;
  hint: string;
  target: TractState;
  /** Allowed Euclidean distance in tongue (x, y) space */
  tongueTolerance: number;
  /** Optional concept modal triggered when first reaching this phoneme */
  introConcept?: ConceptId;
  /** Optional step-by-step guided assistant cue */
  tutorialPrompt?: string;
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface GameSaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  completedIds: string[];
  seenConcepts: ConceptId[];
}

export interface GamePublicState {
  screen: ScreenMode;
  score: number;
  lives: number;
  stageIndex: number;
  totalStages: number;
  streak: number;
  multiplier: number;
  matchPercent: number;
  holdProgress: number;
  targetIpa: string;
  player: TractState;
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setTract(partial: Partial<TractState>): void;
  startGame(skipTutorial?: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
