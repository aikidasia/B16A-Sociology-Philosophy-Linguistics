export type SourceCategory =
  | 'primary'
  | 'wire'
  | 'expert'
  | 'oped_a'
  | 'oped_b'
  | 'clickbait';

export type GameScreen = 'title' | 'playing' | 'review' | 'gameover';

export type BadgeId = 'clarity' | 'balance' | 'factchecker';

export type ToolId = 'stamp' | 'lens' | 'highlighter';

export interface DocumentCard {
  id: string;
  category: SourceCategory;
  categoryLabel: string;
  headline: string;
  outlet: string;
  date: string;
  excerpt: string;
  /** Revealed by the Credibility Lens (Week 2+) */
  credibilityClue: string;
  credibilityLevel: 'high' | 'opinion' | 'low';
  /** Revealed by the Consensus Highlighter (Week 3+) */
  consensusNote?: string;
  divergenceNote?: string;
  /** Plain-language educational feedback shown in review */
  reviewNote: string;
  /** True if this card is misleading/clickbait and should be flagged & discarded */
  isClickbait: boolean;
}

export interface WeekConfig {
  weekNumber: number;
  title: string;
  topicTag: string;
  briefingPrompt: string;
  timeLimitSeconds: number;
  unlockedTools: ToolId[];
  /** Shown as an explanation popup at the start of the week (for new mechanics) */
  introExplanation?: {
    id: string;
    title: string;
    badge: string;
    body: string;
    tip: string;
    toolIcon?: string;
  };
  consensusSummary: string;
  divergenceSummary: string;
  documents: DocumentCard[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  shortDef: string;
  plainExplanation: string;
  realLifeTip: string;
  color: string;
}

export interface CardRuntimeState {
  id: string;
  location: 'desk' | 'folder' | 'discard';
  slotIndex: number | null;
  redFlagged: boolean;
}

export interface WeekResult {
  weekNumber: number;
  clarityScore: number;
  balanceScore: number;
  clickbaitFiltered: number;
  totalClickbait: number;
  redFlagsCorrect: number;
  redFlagsWrong: number;
  triangulated: boolean;
  totalScore: number;
  badgesEarned: BadgeId[];
  feedbackItems: {
    headline: string;
    categoryLabel: string;
    outcome: 'good' | 'warn' | 'bad';
    detail: string;
  }[];
}

export interface PlayerSaveData {
  schemaVersion: number;
  highestWeekUnlocked: number;
  totalScore: number;
  badges: BadgeId[];
  bestWeekScores: Record<number, number>;
  seenExplanations: string[];
  tutorialCompleted: boolean;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  weekNumber: number;
  score: number;
  lives: number;
  timeRemaining: number;
  folderCount: number;
  discardCount: number;
  redFlaggedCount: number;
  activeTool: ToolId | null;
  tutorialStep: number;
  paused: boolean;
  badges: BadgeId[];
  player: {
    x: number;
    y: number;
    role: string;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startWeek(weekNumber?: number): void;
  submitBriefing(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
