export type GameScreen = 'title' | 'tutorial' | 'playing' | 'concept' | 'audit' | 'gameover';

export type TrialId = 0 | 1 | 2 | 3; // 0 = Tutorial, 1 = Single-Task, 2 = Multitasking, 3 = Inattentional Blindness

export type ConceptId =
  | 'selective_attention'
  | 'cocktail_party'
  | 'switch_cost'
  | 'inattentional_blindness';

export interface ConceptContent {
  id: ConceptId;
  eyebrow: string;
  title: string;
  body: string;
  example: string;
  buttonLabel: string;
}

export interface PingTemplate {
  app: string;
  title: string;
  body: string;
}

export interface ActivePing {
  id: number;
  app: string;
  title: string;
  body: string;
  spawnTimeMs: number;
  xPercent: number;
  yPercent: number;
}

export interface TrialMetrics {
  trialId: TrialId;
  targetPassesTotal: number;
  targetHits: number;
  targetMisses: number;
  falseAlarms: number;
  reactionTimesMs: number[];
  avgReactionMs: number;
  pingsShown: number;
  pingsDismissed: number;
  totalPingDistractionMs: number;
  switchCostMs: number;
  switchCostPct: number;
  gorillaAppeared: boolean;
  gorillaSpotted: boolean;
  consoleShifted: boolean;
  consoleSpotted: boolean;
  scoreEarned: number;
}

export interface SavedStats {
  schemaVersion: number;
  bestScore: number;
  fastestBaselineMs: number | null;
  lowestSwitchCostPct: number | null;
  tutorialCompleted: boolean;
  runsCompleted: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    trial: TrialId;
    score: number;
    lives: number;
    passesHit: number;
    passesTotal: number;
    activePing: boolean;
    gorillaVisible: boolean;
    gorillaSpotted: boolean;
    tutorialStep: number;
    avgReactionMs: number;
    switchCostMs: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startTrial(trialId: TrialId, skipConcept?: boolean): void;
  triggerCountPass(): void;
  triggerSpotAnomaly(): void;
  dismissActivePing(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
