export type ScreenState = 'title' | 'playing' | 'gameover';

export type PostTone = 'outrage' | 'mixed' | 'constructive' | 'factcheck';

export type FeedChannel = 'echo' | 'commons';

export interface AlgorithmWeights {
  watchTime: number;    // 0-100
  credibility: number;  // 0-100
  diversity: number;    // 0-100
}

export interface FeedPost {
  id: number;
  channel: FeedChannel;
  author: string;
  avatarIndex: number; // 0..3
  text: string;
  tone: PostTone;
  tagLabel: string;
  timestamp: number;
}

export interface FactCheckCase {
  id: string;
  day: number;
  author: string;
  claim: string;
  reason: string;
  verifiedFact: string;
}

export interface DayScenario {
  day: number;
  topic: string;
  durationSeconds: number;
  introSummary: string;
  surgeTime?: number; // Optional viral rumor surge mid-day
  surgeMessage?: string;
  outragePosts: Array<{ author: string; avatarIndex: number; text: string }>;
  mixedPosts: Array<{ author: string; avatarIndex: number; text: string }>;
  constructivePosts: Array<{ author: string; avatarIndex: number; text: string }>;
  factCheck: FactCheckCase;
  unlockTool?: 'audit' | 'bridge' | 'report';
  unlockConceptId?: string;
}

export interface ConceptEntry {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  tip: string;
}

export interface TutorialStep {
  title: string;
  subtitle: string;
  body: string;
  tip: string;
  highlightId?: string;
}

export interface ToolState {
  unlocked: boolean;
  cooldown: number;
  maxCooldown: number;
}

export interface SimState {
  screen: ScreenState;
  paused: boolean;
  day: number; // 1..5
  dayElapsed: number;
  dayDuration: number;
  score: number;
  bestScore: number;
  won: boolean;
  failReason: string;

  // Algorithm weights
  weights: AlgorithmWeights;

  // Town gauges (0..100)
  polarization: number;
  trust: number;
  feedGrowth: number;
  unrest: number;
  growthBlocked: boolean;

  // Visual fulcrum tilt (-1 = outrage heavy, 0 = balanced, +1 = civic quality heavy)
  fulcrumTilt: number;
  glitchIntensity: number;

  // Active feeds
  echoPosts: FeedPost[];
  commonsPosts: FeedPost[];
  nextPostId: number;
  postSpawnTimer: number;

  // Fact-Check Spotlight state
  spotlightActive: boolean;
  spotlightCase: FactCheckCase | null;
  spotlightCooldown: number;
  daySpotlightShown: boolean;
  surgeTriggered: boolean;
  factChecksResolved: number;

  // Real-world civic tools
  tools: {
    audit: ToolState;
    bridge: ToolState;
    report: ToolState;
  };
  transparencyShield: number; // seconds remaining

  // Educational progression
  tutorialActive: boolean;
  tutorialStep: number;
  seenConcepts: string[];
  pendingConcept: ConceptEntry | null;
  daySummaryPending: boolean;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    day: number;
    polarization: number;
    trust: number;
    feedGrowth: number;
    unrest: number;
    growthBlocked: boolean;
    weights: AlgorithmWeights;
    player: { role: string; factChecksResolved: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setWeights(watchTime: number, credibility: number, diversity: number): void;
  startGame(skipTutorial?: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
