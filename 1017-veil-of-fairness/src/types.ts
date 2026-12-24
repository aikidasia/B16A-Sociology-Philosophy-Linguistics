export type PillarId = 'taxes' | 'schools' | 'healthcare' | 'accessibility';

export type WealthTier = 'Wealthy' | 'Middle-Class' | 'Low-Income';
export type HealthStatus = 'Healthy' | 'Chronic Condition' | 'Mobility Disability';
export type LocationType = 'Urban' | 'Suburban' | 'Rural';

export type GameScreen = 'title' | 'playing' | 'gameover';
export type PlayPhase = 'drafting' | 'testing' | 'review' | 'complete';

export interface PolicyOption {
  id: string;
  pillar: PillarId;
  name: string;
  shortLabel: string;
  budgetDelta: number; // Positive for tax revenue, negative for program cost
  fairnessImpact: number; // -20 to +30
  prosperityImpact: number; // -15 to +25
  description: string;
  realWorldNote: string;
  glossaryTerm?: string;
}

export interface PillarMeta {
  id: PillarId;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export interface PolicySelection {
  taxes: string;
  schools: string;
  healthcare: string;
  accessibility: string;
}

export interface EconomicShock {
  id: string;
  roundNumber: number;
  title: string;
  shortName: string;
  description: string;
  realWorldContext: string;
  financialPenaltyLowIncome: number;
  financialPenaltyRural: number;
  healthPenaltyChronic: number;
  accessPenaltyDisability: number;
  budgetPressure: number; // Extra revenue drain or cost
  minFloorTarget: number;
  minAvgTarget: number;
}

export interface CitizenArchetype {
  id: number;
  name: string;
  shortTag: string;
  wealth: WealthTier;
  health: HealthStatus;
  location: LocationType;
  bio: string;
  wheelColor: string;
}

export interface CitizenOutcome {
  archetype: CitizenArchetype;
  education: number;
  healthcare: number;
  financial: number;
  wellbeing: number;
  status: 'thriving' | 'decent' | 'struggling';
  reason: string;
}

export interface ConstitutionMetrics {
  budgetBalance: number;
  fairnessIndex: number;
  prosperityIndex: number;
  scaleTilt: number; // -1 (inequality tilt) to +1 (strain/over-budget tilt); 0 is balanced
  projectedFloor: number;
}

export interface GlossaryEntry {
  term: string;
  plainDefinition: string;
  example: string;
}

export interface TutorialStep {
  id: number;
  title: string;
  body: string;
  actionHint: string;
  highlightPillar?: PillarId;
}

export interface ConceptPopup {
  id: string;
  title: string;
  body: string;
  tip: string;
}

export interface MentorVerdict {
  passed: boolean;
  headline: string;
  message: string;
  focusPillar?: PillarId;
  leastAdvantaged: CitizenOutcome;
  avgWellbeing: number;
  budgetBalance: number;
}

export interface SavedProgress {
  bestFairnessScore: number;
  highestRoundCleared: number;
  tutorialCompleted: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    phase: PlayPhase;
    round: number;
    score: number;
    lives: number;
    spinsDone: number;
    budgetBalance: number;
    leastAdvantagedScore: number | null;
    tutorialActive: boolean;
    player: {
      policies: PolicySelection;
      muted: boolean;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(skipTutorial?: boolean): void;
  selectPolicy(pillar: PillarId, policyId: string): void;
  lockConstitution(): void;
  spinWheel(): void;
  spinAllRemaining(): void;
  nextRound(): void;
  reviseConstitution(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
