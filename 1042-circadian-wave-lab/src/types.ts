export type SleepStage = 'awake' | 'rem' | 'n1n2' | 'n3';

export type InterventionId =
  | 'caffeine'
  | 'screens'
  | 'bedtime'
  | 'winddown'
  | 'climate';

export interface InterventionStep {
  value: number; // 0 (worst) to 3 (optimal)
  shortLabel: string;
  detail: string;
}

export interface InterventionConfig {
  id: InterventionId;
  name: string;
  subtitle: string;
  steps: InterventionStep[];
}

export type InterventionState = Record<InterventionId, number>;

export interface ConceptExplanation {
  tag: string;
  title: string;
  summary: string;
  bullets: string[];
  callout: string;
  calloutTone: 'cyan' | 'amber' | 'violet';
}

export interface CaseDefinition {
  id: number;
  code: string;
  patientName: string;
  roleLabel: string;
  shortTitle: string;
  story: string;
  symptomNote: string;
  unlockedTools: InterventionId[];
  initialInterventions: InterventionState;
  targets: {
    restorativity: number;
    memory: number;
    emotion: number;
  };
  introConcept: ConceptExplanation;
  successTakeaway: string;
}

export interface TutorialStep {
  id: number;
  title: string;
  body: string;
  highlightTool?: InterventionId;
  requireAction?: 'caffeine_fix';
}

export interface GlossaryEntry {
  term: string;
  tag: string;
  definition: string;
}

export interface HypnogramSample {
  minute: number; // 0..480 (8 hours)
  stage: SleepStage;
  depth: number; // 0 = Awake, 1 = REM, 2 = N1/N2, 3 = N3 Deep Delta
  idealDepth: number;
}

export interface DiagnosticMarker {
  minute: number;
  depth: number;
  label: string;
  tone: 'amber' | 'rose' | 'violet';
}

export interface NightSimulationResult {
  samples: HypnogramSample[];
  restorativity: number; // 0..100
  memory: number; // 0..100
  emotion: number; // 0..100
  stageMinutes: Record<SleepStage, number>;
  diagnostics: DiagnosticMarker[];
  primaryIssue: string;
}

export interface SaveData {
  schemaVersion: number;
  highestUnlockedCase: number;
  completedCases: number[];
  bestScores: Record<number, number>;
  tutorialCompleted: boolean;
  seenConcepts: number[];
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    player: {
      caseId: number;
      nightMinute: number;
      currentStage: SleepStage;
      restorativity: number;
      memory: number;
      emotion: number;
    };
    tutorialActive: boolean;
    tutorialStep: number;
    completedCases: number[];
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectCase(caseId: number): void;
  setIntervention(id: InterventionId, value: number): void;
  verifyNight(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
