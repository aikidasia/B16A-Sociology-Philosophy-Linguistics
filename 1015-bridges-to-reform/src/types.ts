export type ScreenMode = 'title' | 'playing' | 'gameover';

export type CampaignId = 'clean_air' | 'library';

export type CardCategory = 'grassroots' | 'petition' | 'coalition' | 'education';

export interface CoalitionGroup {
  id: string;
  name: string;
  shortName: string;
  role: string;
  connected: boolean;
}

export interface CampaignConfig {
  id: CampaignId;
  title: string;
  billName: string;
  badge: string;
  summary: string;
  realWorldContext: string;
  groups: Omit<CoalitionGroup, 'connected'>[];
  councilMembers: { name: string; district: string; focus: string }[];
}

export interface StrategyCardDef {
  id: string;
  title: string;
  category: CardCategory;
  cost: number;
  signatures: number;
  momentum: number;
  buildsBridge?: boolean;
  icon: string;
  summary: string;
  realWorldTool: string;
  realWorldDetail: string;
}

export interface StrategyCardInstance extends StrategyCardDef {
  instanceId: string;
  playedThisTurn: boolean;
}

export interface RoadblockChoice {
  id: string;
  title: string;
  cost: number;
  momentumDelta: number;
  signaturesDelta: number;
  description: string;
  outcomeText: string;
}

export interface RoadblockEvent {
  id: string;
  title: string;
  type: string;
  description: string;
  realWorldExplanation: string;
  choices: RoadblockChoice[];
}

export interface QuarterRecord {
  index: number; // 0..19 (Y1 Q1 to Y5 Q4)
  year: number; // 1..5
  quarter: number; // 1..4
  cardsPlayed: string[];
  roadblockTitle?: string;
  roadblockResolved?: boolean;
  bannerColor: string;
}

export interface ConceptExplainer {
  id: string;
  kicker: string;
  title: string;
  body: string;
  realWorldConnection: string;
  icon: string;
}

export interface GlossaryEntry {
  term: string;
  category: string;
  definition: string;
  example: string;
}

export interface CouncilSeatResult {
  name: string;
  district: string;
  vote: 'pending' | 'aye' | 'nay';
  reason: string;
}

export interface HearingState {
  active: boolean;
  phase: 'testimony' | 'result';
  seats: CouncilSeatResult[];
  chosenTestimony?: string;
  passed?: boolean;
  ayes: number;
}

export interface FloatingCallout {
  id: number;
  text: string;
  color: string;
  quarterIndex: number;
  age: number;
  maxAge: number;
}

export interface SavedProfile {
  bestScore: number;
  victories: number;
  completedCampaigns: CampaignId[];
  tutorialCompleted: boolean;
}

export interface CivicGameState {
  screen: ScreenMode;
  campaignId: CampaignId;
  quarterIndex: number; // 0..19
  year: number;
  quarter: number;
  tp: number;
  maxTp: number;
  momentum: number; // 0..100
  signatures: number;
  signatureGoal: number;
  groups: CoalitionGroup[];
  bridgesCount: number;
  hand: StrategyCardInstance[];
  history: QuarterRecord[];
  activeRoadblock: RoadblockEvent | null;
  pendingExplainer: ConceptExplainer | null;
  seenExplainers: string[];
  tutorialStep: number; // 0 = inactive, 1..4 = active steps
  hearing: HearingState;
  lastLog: string;
  score: number;
  victory: boolean;
  endReason: string;
  roadblocksOvercome: number;
  cardsPlayedTotal: number;
  selectedQuarterInspect: number | null;
}

export interface GameHandle {
  state: {
    screen: ScreenMode;
    score: number;
    lives: number;
    player: {
      year: number;
      quarter: number;
      tp: number;
      momentum: number;
      signatures: number;
      bridges: number;
    };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  engine?: unknown;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
