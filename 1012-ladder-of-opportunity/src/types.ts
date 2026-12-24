export type ScreenState = 'title' | 'playing' | 'gameover';

export type PillarId = 'literacy' | 'transit' | 'broadband' | 'apprenticeship';

export type TaxBracketId = 'low' | 'balanced' | 'progressive';

export interface NeighborhoodStats {
  name: string;
  studentName: string;
  talent: number;
  schoolFunding: number;
  transitAccess: number;
  mentorship: number;
  mobilityIndex: number;
}

export interface PolicyPillarConfig {
  id: PillarId;
  name: string;
  icon: string;
  costPerLevel: number;
  maxLevelPerGen: number;
  unlockGen: number;
  shortDesc: string;
  realWorldNote: string;
}

export interface TaxBracketConfig {
  id: TaxBracketId;
  label: string;
  ratePercent: number;
  revenueDelta: number;
  growthModifier: number;
  tradeoffText: string;
}

export interface DownturnChoice {
  id: string;
  title: string;
  effectSummary: string;
  schoolDelta: number;
  transitDelta: number;
  mentorDelta: number;
  budgetDelta: number;
  taxShift?: TaxBracketId;
  civicLesson: string;
}

export interface DownturnEventConfig {
  id: string;
  generation: number;
  title: string;
  badge: string;
  description: string;
  revenueDrop: number;
  choices: DownturnChoice[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  definition: string;
  example: string;
}

export interface TutorialStep {
  badge: string;
  title: string;
  bodyHtml: string;
  callout: string;
}

export interface GenerationSnapshot {
  generation: number;
  mobilityA: number;
  mobilityB: number;
  gap: number;
  taxBracket: TaxBracketId;
  downturnOccurred: boolean;
}

export interface SimulationState {
  screen: ScreenState;
  generation: number;
  maxGenerations: number;
  score: number;
  budgetRemaining: number;
  budgetTotal: number;
  taxBracket: TaxBracketId;
  inDownturn: boolean;
  downturnResolved: boolean;
  allocations: Record<PillarId, number>;
  cumulativeInvested: Record<PillarId, number>;
  neighborhoodA: NeighborhoodStats;
  neighborhoodB: NeighborhoodStats;
  history: GenerationSnapshot[];
  seenExplanations: Record<string, boolean>;
  lastDecisionNote: string;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    score: number;
    lives: number;
    generation: number;
    gap: number;
    budget: number;
    player: {
      mobilityA: number;
      mobilityB: number;
      taxBracket: TaxBracketId;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  advanceGeneration(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
