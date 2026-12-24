export type ScreenMode = 'title' | 'playing' | 'summary' | 'gameover';

export type VanceMood = 'welcome' | 'explain' | 'celebrate' | 'skeptical';

export type ConceptId =
  | 'euphemism'
  | 'hard_metric'
  | 'passive_voice'
  | 'shrinkflation'
  | 'source_check'
  | 'greenwashing'
  | 'cherry_picking';

export interface ConceptDef {
  id: ConceptId;
  title: string;
  tag: string;
  plainDefinition: string;
  exampleSpin: string;
  exampleFact: string;
  whyItMatters: string;
}

export interface SpinChoice {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback: string;
  trapType?: 'still_spin' | 'exaggerated';
}

export interface SpinPhrase {
  id: string;
  original: string;
  plainTruth: string;
  conceptId?: ConceptId;
  requiresSourceCheck?: boolean;
  choices: SpinChoice[];
}

export interface ClaimItem {
  id: string;
  text: string;
  category: 'fact' | 'spin';
  explanation: string;
  requiresSourceCheck?: boolean;
}

export interface SourceDocument {
  title: string;
  sourceLabel: string;
  date: string;
  highlights: string[];
  summaryNote: string;
}

export interface DocumentSegment {
  type: 'text' | 'spin';
  text?: string;
  spinId?: string;
}

export interface CaseData {
  id: string;
  caseNumber: number;
  beat: string;
  company: string;
  companyTagline: string;
  releaseDate: string;
  prHeadline: string;
  plainHeadline: string;
  deadlineSeconds: number;
  isTutorial?: boolean;
  introConcepts: ConceptId[];
  vanceIntro: string;
  vanceMidHint: string;
  vanceReady: string;
  paragraphs: DocumentSegment[][];
  spinPhrases: SpinPhrase[];
  claims: ClaimItem[];
  sourceDoc?: SourceDocument;
  takeaway: string;
}

export interface CaseResult {
  caseId: string;
  score: number;
  accuracy: number;
  timeRemaining: number;
  grade: 'S' | 'A' | 'B' | 'C';
  mistakes: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedCaseIndex: number;
  highScore: number;
  completedCases: Record<string, CaseResult>;
  seenConcepts: ConceptId[];
}

export interface RuntimeGameState {
  screen: ScreenMode;
  score: number;
  lives: number;
  player: {
    caseIndex: number;
    decodedCount: number;
    totalSpinCount: number;
    sortedCount: number;
    totalClaimCount: number;
    sourceChecked: boolean;
    accuracy: number;
    timeRemaining: number;
    stamped: boolean;
  };
  paused: boolean;
  activeSpinId: string | null;
  activeConceptId: ConceptId | null;
  sourceDrawerOpen: boolean;
  glossaryOpen: boolean;
  caseSelectOpen: boolean;
  tutorialStep: number;
}

export interface GameHandle {
  state: RuntimeGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(caseIndex?: number): void;
  openSpin(spinId: string): void;
  selectSpinChoice(spinId: string, choiceId: string): void;
  sortClaim(claimId: string, category: 'fact' | 'spin'): void;
  approveCopy(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
