export type ScenarioId = 'kitchen' | 'court' | 'townhall';

export type RegisterType = 'family' | 'peer' | 'formal';

export type ScreenMode = 'title' | 'map' | 'scenario' | 'complete';

export interface DialectRule {
  id: string;
  title: string;
  variety: string;
  scenarioId: ScenarioId;
  highlightPhrase: string;
  exampleQuote: string;
  plainRule: string;
  whyItMatters: string;
  glossaryLink?: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  shortTag: string;
  plainDefinition: string;
  everydayExample: string;
  realWorldTip: string;
}

export interface DialogueChoice {
  id: string;
  toneLabel: string;
  toneKind: 'match' | 'too-formal' | 'too-casual' | 'dismissive';
  text: string;
  isMatch: boolean;
  comfortDelta: number;
  reactionTitle: string;
  reactionText: string;
  linguisticNote?: string;
  burstColor?: 'warm' | 'gold' | 'sage';
}

export interface DialogueTurn {
  id: string;
  speakerName: string;
  speakerRole: string;
  portraitPath: string;
  prompt: string;
  /** Exact substring inside `prompt` that can be clicked to collect a DialectRule */
  discoverableRuleId?: string;
  /** Concept term ID to auto-pop an accessible explanation card on first encounter */
  introduceConceptId?: string;
  /** Optional guidance shown on the register compass */
  audienceCue: string;
  choices: DialogueChoice[];
}

export interface ScenarioData {
  id: ScenarioId;
  title: string;
  shortName: string;
  register: RegisterType;
  registerLabel: string;
  registerSubtitle: string;
  accentColor: string;
  bgKey: string;
  portraitKey: string;
  portraitPath: string;
  /** Normalized coordinates (0..1) on community_map.png */
  mapX: number;
  mapY: number;
  summary: string;
  turns: DialogueTurn[];
  completionTakeaway: string;
}

export interface SavedProgress {
  schemaVersion: number;
  discoveredRules: string[];
  seenConcepts: string[];
  completedScenarios: ScenarioId[];
  tutorialCompleted: boolean;
  comfortByScenario: Record<ScenarioId, number>;
  totalScore: number;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  view: ScreenMode;
  activeScenario: ScenarioId | null;
  turnIndex: number;
  score: number;
  comfort: number;
  lives: number;
  discoveredRulesCount: number;
  totalRulesCount: number;
  completedScenariosCount: number;
  tutorialStep: number;
  player: {
    x: number;
    y: number;
    location: string;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openMap(): void;
  startScenario(id: ScenarioId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
