export type DeskId = 'psych' | 'media' | 'ethics' | 'ling';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface ConceptGuide {
  id: string;
  desk?: DeskId;
  kicker: string;
  title: string;
  plainDefinition: string;
  realWorldExample: string;
  ctaLabel: string;
}

export interface TutorialStep {
  id: number;
  title: string;
  body: string;
  highlightDesk?: DeskId;
  actionRequired?: boolean;
}

export interface PolicyBrief {
  id: string;
  roundIndex: number;
  desk: DeskId;
  title: string;
  summary: string;
  keyTerm: string;
  keyDefinition: string;
}

export interface PsychTask {
  id: string;
  roundIndex: number;
  title: string;
  sourceLabel: string;
  originalQuote: string;
  slider1Label: [string, string]; // e.g., Alarmist <-> Evidence-Based
  slider2Label: [string, string]; // e.g., Us-vs-Them <-> Shared Community
  target1: [number, number]; // sweet-spot min..max (0..100)
  target2: [number, number];
  previews: {
    low: string;
    mid: string;
    balanced: string;
  };
  successNote: string;
  brief: PolicyBrief;
}

export interface MediaTask {
  id: string;
  roundIndex: number;
  title: string;
  handle: string;
  viralStat: string;
  postBody: string;
  tactics: { id: string; label: string; isPresent: boolean }[];
  actions: { id: string; label: string; isBest: boolean; feedback: string }[];
  explanation: string;
  brief: PolicyBrief;
}

export type ImpactLevel = 'fair' | 'strained' | 'excluded';

export interface ResidentGroup {
  id: string;
  name: string;
  role: string;
  baseImpact: ImpactLevel;
  baseNote: string;
}

export interface FairnessClause {
  id: string;
  label: string;
  description: string;
  helps: Partial<Record<string, ImpactLevel>>;
  isRecommended: boolean;
}

export interface EthicsTask {
  id: string;
  roundIndex: number;
  title: string;
  proposedRule: string;
  residents: ResidentGroup[];
  clauses: FairnessClause[];
  maxClauses: number;
  successNote: string;
  brief: PolicyBrief;
}

export interface JargonItem {
  id: string;
  term: string;
  options: { id: string; text: string; isClear: boolean }[];
}

export interface LingTask {
  id: string;
  roundIndex: number;
  title: string;
  clauseParts: (string | { jargonId: string })[];
  jargonItems: JargonItem[];
  outreachChannels: { id: string; label: string; recommended: boolean }[];
  successNote: string;
  brief: PolicyBrief;
}

export interface RoundData {
  index: number;
  badge: string;
  title: string;
  cityPulse: string;
  psych: PsychTask;
  media: MediaTask;
  ethics: EthicsTask;
  ling: LingTask;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  roundIndex: number;
  publicTrust: number;
  polarization: number;
  voterReadiness: number;
  completedTaskIds: string[];
  unlockedBriefIds: string[];
  activeDesk: DeskId | null;
  tutorialStep: number;
  player: {
    role: string;
    activeDesk: DeskId | null;
    completedCount: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openDesk(desk: DeskId): void;
  completeCurrentDeskForTest?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
