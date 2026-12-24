export type BeliefCategory = 'empirical' | 'rational' | 'opinion' | 'gettier';

export type GameScreen = 'title' | 'playing' | 'gameover' | 'victory';

export interface BeliefCard {
  id: string;
  statement: string;
  category: BeliefCategory;
  /** Real-world verification hint shown when Architect's Lens is active */
  sourceMethod: string;
  /** Short plain-language explanation shown if the player misclassifies this card */
  mistakeHint: string;
  /** Short reinforcement shown when sorted correctly */
  successNote: string;
  /** Marks the special final Cogito capstone card */
  isCogito?: boolean;
}

export interface ConceptIntro {
  badge: string;
  title: string;
  summary: string;
  bullets: Array<{ label: string; text: string; color: 'cyan' | 'violet' | 'rose' | 'amber' | 'gold' }>;
  ctaLabel: string;
}

export interface TierConfig {
  id: number;
  name: string;
  subtitle: string;
  unlockedCategories: BeliefCategory[];
  hasLens: boolean;
  hasDemon: boolean;
  intro: ConceptIntro;
  cards: BeliefCard[];
}

export interface GlossaryEntry {
  term: string;
  tag: string;
  color: 'cyan' | 'violet' | 'rose' | 'amber' | 'gold';
  plainDefinition: string;
  example: string;
}

export interface LockedBlock {
  tierIndex: number; // 0 = base (4), 1 = mid (3), 2 = upper (2), 3 = capstone (1)
  slotIndex: number;
  category: 'empirical' | 'rational';
  label: string;
  isCogito?: boolean;
  lockAnim: number; // 0 -> 1 animation progress
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  maxLives: number;
  tierIndex: number;
  tierName: string;
  tutorialActive: boolean;
  tutorialStep: number;
  modalOpen: boolean;
  glossaryOpen: boolean;
  lensActive: boolean;
  lensUnlocked: boolean;
  cardsRemaining: number;
  blocksLocked: number;
  totalMistakes: number;
  totalCorrect: number;
  streak: number;
  demonActive: boolean;
  player: {
    x: number;
    y: number;
    activeCardId: string | null;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  skipTutorial(): void;
  dismissModal(): void;
  sortActiveCard(category: BeliefCategory): boolean;
  startNewGame(skipTut?: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
