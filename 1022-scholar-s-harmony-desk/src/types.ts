export type TraditionId = 'confucianism' | 'daoism' | 'buddhism';

export type ScreenState = 'title' | 'playing' | 'gameover';

export interface GlossaryTerm {
  id: string;
  term: string;
  pronunciation: string;
  tradition: TraditionId | 'general';
  shortDef: string;
  plainExplanation: string;
  everydayExample: string;
}

export interface TraditionApproach {
  tradition: TraditionId;
  actionTitle: string;
  actionSummary: string;
  feedbackIfChosen: string;
}

export interface ScenarioData {
  id: string;
  index: number;
  studentName: string;
  studentGrade: string;
  studentPortraitKey: string;
  studentPortraitPath: string;
  category: string;
  title: string;
  dilemmaText: string;
  initialStress: number;
  idealTradition: TraditionId;
  /** Ideal scale range [min, max] on 0 (Patience) to 100 (Action) */
  idealScaleRange: [number, number];
  /** Hint shown if player picks the right tradition but wrong balance */
  balanceHintLow: string;
  balanceHintHigh: string;
  /** Philosophical terms automatically introduced at the start of this scenario */
  introTerms: string[];
  /** Terms highlighted inline in the dilemma */
  highlightTerms: string[];
  approaches: Record<TraditionId, TraditionApproach>;
  resolutionTitle: string;
  resolutionReflection: string;
  realWorldToolName: string;
  realWorldToolSteps: string[];
}

export interface TraditionMeta {
  id: TraditionId;
  name: string;
  subtitle: string;
  emblemPath: string;
  emblemKey: string;
  accentColor: string;
  shortPrinciple: string;
}

export interface JournalEntry {
  scenarioId: string;
  scenarioTitle: string;
  studentName: string;
  tradition: TraditionId;
  scaleValue: number;
  finalStress: number;
  realWorldToolName: string;
  realWorldToolSteps: string[];
  reflection: string;
}

export interface SaveData {
  schemaVersion: number;
  tutorialCompleted: boolean;
  currentScenarioIndex: number;
  harmonyScore: number;
  unlockedTerms: string[];
  journal: JournalEntry[];
}

export interface GameRuntimeState {
  screen: ScreenState;
  score: number;
  lives: number;
  scenarioIndex: number;
  totalScenarios: number;
  stress: number;
  scaleValue: number;
  selectedTradition: TraditionId | null;
  tutorialActive: boolean;
  tutorialStep: number;
  resolvedCurrent: boolean;
  lotusBlooming: boolean;
  player: {
    x: number;
    y: number;
    scaleValue: number;
    selectedTradition: TraditionId | null;
  };
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  setScale(value: number): void;
  selectTradition(tradition: TraditionId): void;
  applyWisdom(): void;
  nextScenario(): void;
  skipTutorial(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
