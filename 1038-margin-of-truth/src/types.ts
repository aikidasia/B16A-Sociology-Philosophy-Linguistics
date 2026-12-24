export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type ConceptId =
  | 'margin_of_error'
  | 'overlap_tie'
  | 'clear_lead'
  | 'small_sample'
  | 'leading_bias'
  | 'order_bias'
  | 'likely_voters';

export interface PollOption {
  id: string;
  label: string;
  partyOrTag: string;
  percent: number; // e.g., 49
  color: string;
}

export interface SurveySpan {
  id: string;
  text: string;
  isBias: boolean;
  biasReason?: string;
}

export interface SurveyQuestion {
  label: string; // e.g., "Q1" or "Survey Question"
  spans: SurveySpan[];
}

export interface HeadlineChoice {
  id: string;
  text: string;
  isCorrect: boolean;
  feedbackTitle: string;
  feedbackBody: string;
  flawTag: 'hype' | 'accurate' | 'too_vague' | 'missed_bias' | 'missed_sample' | 'wrong_math';
}

export interface PollCase {
  id: string;
  caseNumber: number;
  category: 'ELECTION POLL' | 'CONSUMER POLL' | 'CIVIC REFERENDUM';
  title: string;
  outlet: string;
  hypedHeadline: string;
  sampleSize: number;
  moe: number; // e.g., 3.5 means ±3.5%
  populationLabel: string; // e.g., "Likely Voters", "All Adults (Unscreened)", "Online Volunteers"
  populationWarning?: string;
  options: PollOption[];
  isStatisticalTie: boolean;
  requiresSmallSampleFlag: boolean;
  requiresBiasHighlight: boolean;
  requiredBiasCount: number;
  surveyQuestions?: SurveyQuestion[];
  headlines: HeadlineChoice[];
  introConcepts: ConceptId[];
  tutorialMode?: boolean;
  analystBrief: string;
  successNote: string;
  breakdownSummary: string;
}

export interface ConceptWizardData {
  id: ConceptId;
  badge: string;
  title: string;
  plainSummary: string;
  realWorldAnalogy: string;
  exampleFormula: string;
  takeaway: string;
}

export interface SaveData {
  schemaVersion: number;
  caseIndex: number;
  score: number;
  credibility: number;
  seenConcepts: ConceptId[];
  completedCases: string[];
}

export interface LifetimeRecord {
  highScore: number;
  bestCredibility: number;
  casesMastered: number;
}

export interface GameHandleState {
  screen: ScreenState;
  score: number;
  lives: number;
  credibility: number;
  caseIndex: number;
  totalCases: number;
  rank: string;
  tutorialStep: number;
  moeVisible: boolean;
  player: {
    rank: string;
    credibility: number;
    score: number;
  };
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
