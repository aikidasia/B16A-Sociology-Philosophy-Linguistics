export type CaseId = 'housing' | 'education' | 'health';
export type ScaleLayer = 'micro' | 'macro';
export type ConceptId =
  | 'sociological_imagination'
  | 'personal_trouble'
  | 'public_issue'
  | 'structural_solution'
  | 'policy_map'
  | 'community_summit';

export interface Clue {
  id: string;
  scale: ScaleLayer;
  label: string;
  title: string;
  summary: string;
  detail: string;
  quote?: string;
  dataStat?: string;
  /** Normalized position [0..1] on the backdrop artwork */
  x: number;
  y: number;
}

export interface LinkOption {
  id: string;
  title: string;
  description: string;
  isCorrect: boolean;
  feedback: string;
}

export interface PolicyOption {
  id: string;
  title: string;
  kind: 'individual' | 'partial' | 'systemic';
  summary: string;
  impactScore: number;
  wellBeingDelta: {
    housing: number;
    education: number;
    health: number;
    trust: number;
  };
  feedback: string;
  unlockedPolicyName: string;
}

export interface CaseStudy {
  id: CaseId;
  domain: string;
  title: string;
  residentName: string;
  residentRole: string;
  residentPortrait: string;
  microBackground: string;
  interviewIntro: string;
  interviewLines: { speaker: string; text: string }[];
  clues: Clue[];
  linkPrompt: string;
  linkOptions: LinkOption[];
  policyPrompt: string;
  policies: PolicyOption[];
  policyMapConnection: string;
}

export interface ConceptDefinition {
  id: ConceptId;
  term: string;
  shortTag: string;
  plainDefinition: string;
  everydayExample: string;
}

export interface SummitRound {
  id: string;
  topic: string;
  speaker: string;
  dilemma: string;
  choices: {
    id: string;
    label: string;
    approach: 'individual' | 'compromise' | 'systemic';
    description: string;
    outcome: string;
    deltas: { housing: number; education: number; health: number; trust: number };
  }[];
}

export interface CaseProgress {
  discoveredClues: string[];
  linked: boolean;
  chosenPolicyId: string | null;
  solved: boolean;
}

export interface WellBeingMetrics {
  housing: number;
  education: number;
  health: number;
  trust: number;
}

export interface SaveStateData {
  schemaVersion: number;
  activeCase: CaseId;
  zoom: number;
  tutorialStep: number;
  tutorialDone: boolean;
  seenConcepts: ConceptId[];
  cases: Record<CaseId, CaseProgress>;
  summitCompleted: boolean;
  summitScore: number;
  metrics: WellBeingMetrics;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    player: {
      activeCase: CaseId;
      zoom: number;
      scaleMode: 'micro' | 'bridge' | 'macro';
      solvedCases: number;
      discoveredClues: number;
      tutorialStep: number;
      summitCompleted: boolean;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setZoom(value: number): void;
  selectCase(id: CaseId): void;
  openPolicyMap(): void;
  openSummit(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
