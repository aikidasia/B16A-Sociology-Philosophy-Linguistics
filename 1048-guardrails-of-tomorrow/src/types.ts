export type MeterKey = 'innovation' | 'rights' | 'equity' | 'safety';

export interface MeterState {
  innovation: number;
  rights: number;
  equity: number;
  safety: number;
}

export type AdvisorId = 'ethicist' | 'engineer' | 'advocate' | 'legal';

export interface AdvisorProfile {
  id: AdvisorId;
  name: string;
  role: string;
  accent: string;
  spriteKey: string;
  imagePath: string;
  focusMeter: MeterKey;
}

export interface PolicyClause {
  id: string;
  title: string;
  description: string;
  deltas: MeterState;
  outcomeNote: string;
}

export interface CivicToolOption {
  id: string;
  label: string;
  hint: string;
  deltas: Partial<MeterState>;
}

export interface CivicToolConfig {
  id: string;
  name: string;
  wizardTitle: string;
  wizardBody: string;
  prompt: string;
  mode: 'multi' | 'single';
  maxSelections: number;
  options: CivicToolOption[];
}

export interface PolicyBrief {
  id: string;
  number: number;
  title: string;
  category: string;
  scenario: string;
  realWorldContext: string;
  advisorNotes: Record<AdvisorId, string>;
  clauses: PolicyClause[];
  civicTool: CivicToolConfig;
}

export interface GlossaryEntry {
  term: string;
  plainTitle: string;
  definition: string;
  example: string;
}

export interface DebateOption {
  stance: string;
  text: string;
  trustDelta: number;
  meterDeltas: Partial<MeterState>;
  feedback: string;
}

export interface DebateRound {
  speaker: string;
  role: string;
  concern: string;
  options: DebateOption[];
}

export interface DebateScenario {
  id: string;
  title: string;
  reason: string;
  triggerMeter: MeterKey | 'midterm';
  rounds: DebateRound[];
}

export interface DecisionRecord {
  briefNumber: number;
  briefTitle: string;
  clauseTitle: string;
  toolChoices: string[];
  metersAfter: MeterState;
}

export type GameScreen = 'title' | 'tutorial' | 'playing' | 'debate' | 'gameover';

export interface SavedRunState {
  schemaVersion: number;
  briefIndex: number;
  meters: MeterState;
  publicTrust: number;
  score: number;
  decisions: DecisionRecord[];
  seenWizards: string[];
  midtermDone: boolean;
  tutorialCompleted: boolean;
}

export interface LifetimeRecords {
  bestScore: number;
  bestRating: string;
  completedTerms: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    briefIndex: number;
    meters: MeterState;
    publicTrust: number;
    inHealthyZone: boolean;
    player: {
      chairName: string;
      decisionsMade: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewGame(skipTutorial?: boolean): void;
  triggerEmergencyDemo?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
