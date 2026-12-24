export type NodeKind = 'premise' | 'gate' | 'validator' | 'trap';

export type GateRuleId =
  | 'modus_ponens'
  | 'modus_tollens'
  | 'contrapositive'
  | 'affirming_consequent'
  | 'denying_antecedent';

export interface PortDef {
  id: string;
  label: string;
  side: 'in' | 'out';
  /** Normalized offset index among ports on that side */
  index: number;
}

export interface NodeDef {
  id: string;
  kind: NodeKind;
  title: string;
  /** Symbolic formula displayed on premise/validator, or rule tag on gate */
  formula: string;
  /** Plain-English subtitle on the node */
  subtitle?: string;
  /** Normalized board position (0..1) so the circuit scales cleanly to any viewport */
  nx: number;
  ny: number;
  /** Rule identifier if kind === 'gate' */
  ruleId?: GateRuleId;
  /** Expected target formula if kind === 'validator' */
  expectedFormula?: string;
  /** Input port labels */
  inputs: string[];
  /** Output port labels */
  outputs: string[];
}

export interface Wire {
  id: string;
  fromNodeId: string;
  fromPortIdx: number;
  toNodeId: string;
  toPortIdx: number;
}

export interface ConceptIntro {
  kicker: string;
  title: string;
  formula: string;
  body: string;
  example: string;
  theme: 'cyan' | 'green' | 'amber' | 'red';
}

export interface TutorialStep {
  badge: string;
  text: string;
  /** Optional hint arrow between two nodes */
  fromNodeId?: string;
  toNodeId?: string;
}

export interface LevelGoal {
  /** Validator node IDs that must receive their valid target formula */
  requiredValidators: string[];
  /** Fallacy gate IDs that must be wired (with matching fallacy premises) into a trap node */
  requiredTrappedGates: string[];
}

export interface LevelDef {
  id: string;
  index: number;
  name: string;
  badge: string;
  isCoffeeBreak?: boolean;
  verbalArgument: string;
  variables: Record<string, string>;
  goalText: string;
  /** Variables shown in the truth table, e.g. ['P', 'Q'] or ['P', 'Q', 'R'] */
  tableVars: string[];
  /** Base premise formulas always shown in the truth table */
  tablePremises: string[];
  /** Target conclusion formula shown in the truth table */
  tableConclusion: string;
  nodes: NodeDef[];
  goal: LevelGoal;
  intro?: ConceptIntro;
  tutorialSteps?: TutorialStep[];
  /** Custom counterexample text when a specific fallacy is triggered in this level */
  fallacyExplanations?: Partial<Record<GateRuleId, { title: string; formula: string; body: string; counterexample: string }>>;
  completionSummary: string;
}

export interface NodeEvalState {
  outputFormula: string | null;
  status: 'idle' | 'active' | 'valid' | 'fallacy' | 'trapped';
  /** If this node triggered a fallacy, which rule */
  fallacyRule?: GateRuleId;
  /** Active input formulas fed into this node */
  inputFormulas: (string | null)[];
}

export interface TruthTableRow {
  assignment: Record<string, boolean>;
  premiseValues: boolean[];
  extraValues: boolean[];
  conclusionValue: boolean | null;
  allPremisesTrue: boolean;
  isValidMatch: boolean;
  isCounterexample: boolean;
}

export interface TruthTableData {
  vars: string[];
  premises: string[];
  extraCols: string[];
  conclusionLabel: string;
  rows: TruthTableRow[];
  status: 'awaiting' | 'valid' | 'invalid';
}

export interface GlossaryEntry {
  term: string;
  tag: string;
  tagKind: 'valid' | 'fallacy' | 'symbol';
  formula: string;
  plainMeaning: string;
  example: string;
}

export interface SaveProgress {
  completedLevels: string[];
  bestScore: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  levelIndex: number;
  levelId: string;
  score: number;
  lives: number;
  wireCount: number;
  completedLevels: string[];
  validatorStatus: 'awaiting' | 'valid' | 'invalid';
  trappedCount: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  startGame(levelIndex?: number): void;
  loadLevel(levelIndex: number): void;
  clearWires(): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
