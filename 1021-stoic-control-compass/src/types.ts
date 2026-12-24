export type ControlSide = 'inside' | 'outside';

export type PracticeTier = 'foundations' | 'advanced';

export type ConceptId = 'focus_spark' | 'calm_breeze' | 'advanced_tier' | 'tutorial_intro' | 'tutorial_flow';

export interface StressorItem {
  id: string;
  text: string;
  side: ControlSide;
  category: 'School' | 'Friends' | 'Home' | 'Sports' | 'Online' | 'Daily Life';
  hint: string;
  actionTip: string;
  tier: PracticeTier;
}

export interface ConceptGuide {
  id: ConceptId;
  eyebrow: string;
  title: string;
  body: string;
  bullets?: string[];
  primaryLabel: string;
  secondaryLabel?: string;
}

export interface SaveData {
  schemaVersion: number;
  advancedUnlocked: boolean;
  tutorialCompleted: boolean;
  seenConcepts: ConceptId[];
  totalCalmTokens: number;
  bestStreak: number;
  perfectSessions: number;
  sessionsCompleted: number;
}

export interface SessionSummaryData {
  tier: PracticeTier;
  tokensEarned: number;
  sortedCount: number;
  mistakes: number;
  accuracy: number;
  bestStreak: number;
  isPerfect: boolean;
  newlyUnlockedAdvanced: boolean;
  actionTips: string[];
}

export interface HudSnapshot {
  tier: PracticeTier;
  sortedCount: number;
  sessionTotal: number;
  streak: number;
  calmEnergy: number;
  calmTokens: number;
  focusSparkActive: boolean;
  focusSparkRemaining: number;
  calmBreezeActive: boolean;
  calmBreezeRemaining: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  calmTokens: number;
  calmEnergy: number;
  streak: number;
  bestStreak: number;
  mistakes: number;
  sortedCount: number;
  sessionTotal: number;
  tier: PracticeTier;
  advancedUnlocked: boolean;
  focusSparkActive: boolean;
  calmBreezeActive: boolean;
  tutorialStep: number;
  modalOpen: boolean;
  activeCards: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSession(tier?: PracticeTier): void;
  skipTutorial(): void;
  sortFrontCard(side: ControlSide): boolean;
  triggerConcept?(id: ConceptId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
