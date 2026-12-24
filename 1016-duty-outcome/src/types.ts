export type FrameworkId = 'utilitarian' | 'kantian' | 'virtue';

export type VirtueTraitId = 'honesty' | 'courage' | 'compassion' | 'justice';

export type CategoryId = 'tutorial' | 'tech' | 'medical' | 'civic';

export type ToolId = 'impact_audit' | 'duty_checklist' | 'character_reflection';

export type ScreenMode = 'title' | 'tutorial' | 'playing' | 'gameover';

export interface GlossaryTerm {
  id: string;
  term: string;
  shortTag: string;
  plainDefinition: string;
  everydayExample: string;
  framework?: FrameworkId;
}

export interface VirtueTrait {
  id: VirtueTraitId;
  name: string;
  excess: string;
  deficiency: string;
  plainMeaning: string;
}

export interface PolicyToolDef {
  id: ToolId;
  name: string;
  shortLabel: string;
  framework: FrameworkId;
  unlockAfterCompleted: number; // number of main dilemmas completed (0 = right after tutorial)
  plainDescription: string;
  realWorldWorkflow: string;
}

export interface OptionFrameworkNote {
  verdict: 'favored' | 'mixed' | 'opposed';
  scoreLabel: string; // e.g., "+18 Well-Being", "Duty Kept", "Courage + Justice"
  summary: string;
}

export interface OptionToolData {
  impactAudit: {
    helped: string;
    harmed: string;
    longTerm: string;
  };
  dutyChecklist: {
    universalLaw: boolean;
    respectsPersons: boolean;
    promiseKept: boolean;
    note: string;
  };
  characterReflection: {
    habitBuilt: string;
    goldenMeanStatus: string;
    institutionalCulture: string;
  };
}

export interface DilemmaOption {
  id: string;
  label: string;
  shortTitle: string;
  description: string;
  utilitarian: OptionFrameworkNote & { netScore: number };
  kantian: OptionFrameworkNote;
  virtue: OptionFrameworkNote & { traits: VirtueTraitId[] };
  trustDelta: number;
  outcomeNarrative: string;
  realWorldConnection: string;
  toolData: OptionToolData;
}

export interface Dilemma {
  id: string;
  index: number;
  isTutorial?: boolean;
  tutorialStep?: 1 | 2 | 3;
  tutorialLensFocus?: FrameworkId;
  category: CategoryId;
  categoryLabel: string;
  title: string;
  subtitle: string;
  briefing: string;
  stakeholders: string[];
  newConcepts: string[]; // glossary IDs to auto-introduce on first encounter
  frameworkAgreement: 'agree' | 'clash' | 'partial';
  agreementSummary: string;
  options: DilemmaOption[];
}

export interface DecisionRecord {
  dilemmaId: string;
  dilemmaTitle: string;
  category: CategoryId;
  optionId: string;
  optionTitle: string;
  trustDelta: number;
  alignedFrameworks: FrameworkId[];
  clashedFrameworks: FrameworkId[];
  agreementType: 'agree' | 'clash' | 'partial';
}

export interface SavedLedger {
  schemaVersion: number;
  tutorialCompleted: boolean;
  chosenVirtues: VirtueTraitId[];
  currentDilemmaIndex: number;
  publicTrust: number;
  alignment: Record<FrameworkId, number>;
  unlockedTools: ToolId[];
  seenConcepts: string[];
  history: DecisionRecord[];
  sessionsCompleted: number;
  bestPublicTrust: number;
}

export interface ActivePopup {
  kind: 'concept' | 'tool_unlock' | 'glossary' | 'ledger';
  conceptIds?: string[];
  toolId?: ToolId;
  highlightTermId?: string;
}

export interface GameState {
  screen: ScreenMode;
  score: number; // mirrors publicTrust for platform contract compatibility
  lives: number; // mirrors remaining dilemmas for contract readability
  player: {
    publicTrust: number;
    alignment: Record<FrameworkId, number>;
    chosenVirtues: VirtueTraitId[];
    unlockedTools: ToolId[];
  };
  tutorialStep: 1 | 2 | 3;
  tutorialCompleted: boolean;
  currentDilemmaIndex: number;
  activeLenses: Record<FrameworkId, boolean>;
  compareMode: boolean;
  activeTools: Record<ToolId, boolean>;
  selectedOptionId: string | null;
  debriefRecord: DecisionRecord | null;
  popup: ActivePopup | null;
  seenConcepts: string[];
  history: DecisionRecord[];
  muted: boolean;
  ready: boolean;
}

export interface GameHandle {
  state: GameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startTutorial(): void;
  startMainCases(): void;
  toggleLens(lens: FrameworkId): void;
  selectOption(optionId: string): void;
  ratifySelection(): void;
  dismissPopup(): void;
  nextDilemma(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
