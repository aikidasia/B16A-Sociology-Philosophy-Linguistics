export type ScreenState =
  | 'title'
  | 'tutorial'
  | 'playing'
  | 'concept_modal'
  | 'shift_complete'
  | 'gameover'
  | 'victory';

export type MediaFormat =
  | 'lifestyle_article'
  | 'social_post'
  | 'influencer_unboxing'
  | 'podcast_clip'
  | 'health_whitepaper'
  | 'consumer_report';

export type ConceptId =
  | 'native_advertorial'
  | 'independent_reporting'
  | 'influencer_unboxing'
  | 'affiliate_link'
  | 'funded_whitepaper'
  | 'podcast_sponsorship';

export type AuditToolId = 'tag_scanner' | 'url_inspector' | 'sponsor_registry';

export interface ClueZone {
  id: string;
  slot: 'url' | 'badge' | 'body' | 'footnote';
  label: string;
  surfaceText: string;
  revealedText: string;
  isSuspicious: boolean;
  requiredTool: AuditToolId;
  explanation: string;
}

export interface MediaCard {
  id: string;
  shift: number;
  format: MediaFormat;
  formatLabel: string;
  conceptId: ConceptId;
  publication: string;
  domain: string;
  urlPath: string;
  author: string;
  headline: string;
  snippet: string;
  thumbnail: string;
  isSponsored: boolean;
  clues: ClueZone[];
  factCheckTitle: string;
  factCheckNote: string;
  sourceNote: string;
}

export interface ConceptDefinition {
  id: ConceptId;
  title: string;
  badge: string;
  plainDefinition: string;
  howToSpot: string;
  realWorldTip: string;
  unlocksTool?: {
    id: AuditToolId;
    name: string;
    description: string;
  };
}

export interface ShiftConfig {
  shift: number;
  title: string;
  subtitle: string;
  beltDurationSeconds: number;
  unlockedTools: AuditToolId[];
  takeawayTip: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestAccuracy: number;
  highestShiftCleared: number;
  seenConcepts: ConceptId[];
  tutorialCompleted: boolean;
}

export interface StampFeedback {
  kind: 'ad_flagged' | 'independent_approved' | 'mistake' | 'missed_gate';
  stampText: string;
  title: string;
  note: string;
  sourceNote: string;
  pointsDelta: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  bestStreak: number;
  shift: number;
  cardIndex: number;
  totalCardsInShift: number;
  beltProgress: number; // 0.0 -> 1.0 toward audit gate
  currentCardId: string | null;
  scannedClueIds: string[];
  correctCount: number;
  wrongCount: number;
  tutorialStep: number;
  player: {
    role: string;
    activeTool: AuditToolId;
    unlockedTools: AuditToolId[];
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(skipTutorial?: boolean): void;
  scanAllClues(): void;
  decide(flagAsSponsored: boolean): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
