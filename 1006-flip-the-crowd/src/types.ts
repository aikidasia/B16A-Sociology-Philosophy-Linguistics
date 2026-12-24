export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';
export type ScenarioKind = 'boardroom' | 'plaza';

export type ConceptId =
  | 'conformity'
  | 'dissenter'
  | 'groupthink'
  | 'bystander_effect'
  | 'rhythm_sync';

export interface ConceptCard {
  id: ConceptId;
  badge: string;
  title: string;
  plainDefinition: string;
  realWorldSkill: string;
}

export type SeatRole = 'conformist' | 'hesitant' | 'empty' | 'dissenter';

export interface BoardroomSeatConfig {
  id: string;
  label: string;
  /** Normalized offset relative to table center (-1..1 X, -1..1 Y) */
  nx: number;
  ny: number;
  initialRole: SeatRole;
  /** Which hesitant seat(s) this conformist pressures or this dissenter protects */
  cluster: number;
  wrongVoteLabel: string;
  honestVoteLabel: string;
}

export interface BoardroomExhibit {
  title: string;
  kind: 'asch_lines' | 'bridge_fact' | 'storm_alert';
  wrongConsensus: string;
  honestTruth: string;
}

export interface PlazaRoleDef {
  id: string;
  label: string;
  shortAction: string;
  colorHex: string;
  colorInt: number;
}

export interface PlazaBystanderConfig {
  id: string;
  name: string;
  /** Angle around the emergency center in degrees */
  angleDeg: number;
  /** Distance multiplier from center (0.55..0.95) */
  radiusRatio: number;
}

export interface ScenarioConfig {
  id: string;
  levelNumber: number;
  title: string;
  kicker: string;
  kind: ScenarioKind;
  isTutorial?: boolean;
  introConcept: ConceptId;
  secondaryConcept?: ConceptId;
  objectiveText: string;
  successTitle: string;
  successTakeaway: string;

  // Boardroom fields
  exhibit?: BoardroomExhibit;
  seats?: BoardroomSeatConfig[];
  dissenterTokens?: number;
  pressureRatePerSec?: number; // 0 in tutorial so learners aren't rushed

  // Plaza fields
  emergencyLabel?: string;
  requiredRoles?: PlazaRoleDef[];
  bystanders?: PlazaBystanderConfig[];
  rhythmTargetHits?: number;
  rhythmBpm?: number;
}

export interface RhythmState {
  active: boolean;
  bpm: number;
  beatIntervalSec: number;
  elapsedSec: number;
  hits: number;
  targetHits: number;
  combo: number;
  bestCombo: number;
  crowdSynced: boolean;
  lastFeedback: string;
  /** Normalized positions (-1 to 1, where 0 is center target zone) of upcoming beats */
  beatOffsets: number[];
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  level: number;
  totalLevels: number;
  scenarioId: string;
  scenarioKind: ScenarioKind;
  phase:
    | 'title'
    | 'concept_modal'
    | 'boardroom_place'
    | 'boardroom_panic'
    | 'boardroom_flipped'
    | 'plaza_assign'
    | 'plaza_rhythm'
    | 'scenario_complete'
    | 'scenario_failed'
    | 'victory';
  conceptModalOpen: boolean;
  dissenterTokensLeft: number;
  pressurePercent: number;
  assignedRoles: number;
  requiredRoles: number;
  rhythmProgress: number;
  rhythmCombo: number;
  crowdSynced: boolean;
  unlockedConcepts: ConceptId[];
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  startGame(): void;
  dismissConcept(): void;
  loadLevel(index: number): void;
  triggerRhythmInput(): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
