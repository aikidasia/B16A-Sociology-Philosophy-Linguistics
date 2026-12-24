export type BiasId =
  | 'anchoring'
  | 'availability'
  | 'representativeness'
  | 'sunk_cost'
  | 'framing';

export type DomainId = 'consumer' | 'medical' | 'hiring';

export type ToolId =
  | 'cost_benefit_sheet'
  | 'base_rate_calc'
  | 'blind_review_filter';

export type ConceptId = BiasId | ToolId | 'dual_track' | 'deadline_clock';

export type FolderTab = 'brief' | 'clues' | 'tools';

export interface EvidenceClue {
  id: string;
  label: string;
  detail: string;
  isMisdirection: boolean;
  analystNote: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  isCorrect: boolean;
  coachTip: string;
}

export interface ToolInteractiveData {
  toolId: ToolId;
  title: string;
  prompt: string;
  beforeLabel: string;
  beforeText: string;
  afterLabel: string;
  afterText: string;
  takeaway: string;
  /** Optional visual ratio for Base-Rate Calculator (e.g., 1 out of 250,000 or 78 out of 100) */
  baseRatePercent?: number;
  baseRateCaption?: string;
}

export interface CaseFile {
  id: string;
  caseNumber: number;
  code: string;
  title: string;
  domain: DomainId;
  isTutorial?: boolean;
  deadlineSeconds: number;
  defaultClockOn: boolean;
  introConcepts: ConceptId[];
  unlockedTool?: ToolId;
  system1Quote: string;
  scenarioBrief: string;
  clues: EvidenceClue[];
  correctBias: BiasId;
  checklist: ChecklistItem[];
  toolData?: ToolInteractiveData;
  successSummary: string;
  realWorldTakeaway: string;
}

export interface ConceptExplanation {
  id: ConceptId;
  badge: string;
  track: 'system1' | 'system2' | 'tool' | 'clock';
  title: string;
  plainDefinition: string;
  everydayExample: string;
  debiasTip: string;
}

export interface AnalystRank {
  id: string;
  title: string;
  minScore: number;
  tagline: string;
}

export interface CaseResult {
  caseId: string;
  completed: boolean;
  firstTryPerfect: boolean;
  attempts: number;
  scoreEarned: number;
  timeRemaining: number;
}

export interface SaveData {
  schemaVersion: number;
  score: number;
  completedCases: string[];
  results: Record<string, CaseResult>;
  seenConcepts: ConceptId[];
  unlockedTools: ToolId[];
  clockEnabled: boolean;
  currentCaseIndex: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    player: {
      rank: string;
      caseIndex: number;
      caseId: string;
      calibrationPct: number;
      completedCount: number;
      totalCases: number;
      tutorialStep: number;
      selectedBias: BiasId | null;
      checkedCount: number;
      clockEnabled: boolean;
      timeLeft: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openCase?(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
