export type ScreenMode = 'title' | 'playing' | 'gameover';

export type ScenarioPhase = 'rationalizations' | 'tool' | 'conclusion' | 'summary';

export type ConceptId =
  | 'cognitive_dissonance'
  | 'soldier_vs_scout'
  | 'rationalization'
  | 'sunk_cost'
  | 'identity_vs_hypothesis'
  | 'cherry_picking'
  | 'perspective_mirror'
  | 'future_value_matrix';

export interface GlossaryConcept {
  id: ConceptId;
  term: string;
  plainDefinition: string;
  realLifeExample: string;
}

export interface ThoughtItem {
  id: string;
  text: string;
  isRationalization: boolean;
  label: string;
  weight: number;
  feedback: string;
}

export interface SplitterCard {
  id: string;
  statement: string;
  correctBucket: 'identity' | 'hypothesis';
  feedback: string;
}

export interface EvidenceTrial {
  id: string;
  trialName: string;
  result: string;
  correctVerdict: 'supports' | 'challenges';
  feedback: string;
}

export interface MirrorPair {
  id: string;
  soldierThought: string;
  scoutReframe: string;
}

export interface MatrixRow {
  id: string;
  criterion: string;
  optionAScore: number;
  optionBScore: number;
  isFutureFocused: boolean;
}

export interface ConclusionOption {
  id: string;
  text: string;
  isScoutChoice: boolean;
  feedback: string;
}

export type ScenarioToolConfig =
  | { type: 'none' }
  | {
      type: 'identity_splitter';
      title: string;
      instruction: string;
      conceptId: ConceptId;
      cards: SplitterCard[];
    }
  | {
      type: 'evidence_log';
      title: string;
      instruction: string;
      conceptId: ConceptId;
      hypothesisText: string;
      trials: EvidenceTrial[];
    }
  | {
      type: 'perspective_mirror';
      title: string;
      instruction: string;
      conceptId: ConceptId;
      pairs: MirrorPair[];
    }
  | {
      type: 'future_matrix';
      title: string;
      instruction: string;
      conceptId: ConceptId;
      optionAName: string;
      optionBName: string;
      sunkCostNote: string;
      rows: MatrixRow[];
    };

export interface ScenarioData {
  id: string;
  shortTitle: string;
  title: string;
  category: string;
  isTutorial?: boolean;
  introConceptIds: ConceptId[];
  dilemma: string;
  leftPanLabel: string;
  rightPanLabel: string;
  beliefSummary: string;
  evidenceSummary: string;
  thoughts: ThoughtItem[];
  tool: ScenarioToolConfig;
  conclusionPrompt: string;
  conclusions: ConclusionOption[];
  scoutTakeaway: string;
  badgeName: string;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  completedIds: string[];
  unlockedConcepts: ConceptId[];
}

export interface ScaleToken {
  id: string;
  side: 'left' | 'right';
  kind: 'rationalization' | 'sunk' | 'fact' | 'evidence' | 'scout';
  weight: number;
  label: string;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  soldierMeter: number;
  scoutMeter: number;
  scenarioIndex: number;
  scenarioId: string;
  phase: ScenarioPhase;
  completedCount: number;
  totalScenarios: number;
  scaleAngle: number;
  isBalanced: boolean;
  modalOpen: boolean;
  player: {
    rank: string;
    scoutUpdates: number;
    rationalizationsCleared: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectScenario(index: number): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
