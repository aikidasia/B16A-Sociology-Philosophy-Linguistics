export type GameScreen = 'title' | 'playing' | 'gameover';

export type ExhibitId = 'drydock' | 'biolab' | 'teleporter' | 'courtroom';

export type CriterionKey = 'material' | 'pattern' | 'memory';
export type CriterionVerdict = 'holds' | 'breaks' | null;

export interface CriteriaMapping {
  material: CriterionVerdict;
  pattern: CriterionVerdict;
  memory: CriterionVerdict;
}

export interface LogbookEntry {
  id: string;
  exhibitId: ExhibitId;
  timestamp: string;
  title: string;
  summary: string;
  criteria: CriteriaMapping;
  realWorldLink: string;
}

export interface DryDockState {
  /** 10 planks: true = replaced with new pine, false = original oak */
  planksReplaced: boolean[];
  /** Number of original oak planks assembled into Ship B (0..10) */
  shipBPlanks: number;
  year: number;
  mapping: CriteriaMapping;
  logged: boolean;
}

export interface BioLabState {
  year: number;
  mapping: CriteriaMapping;
  logged: boolean;
}

export type TeleporterMode = 'destructive' | 'copy';

export interface TeleporterState {
  mode: TeleporterMode;
  hasRunDestructive: boolean;
  hasRunCopy: boolean;
  lastRunMode: TeleporterMode | null;
  mapping: CriteriaMapping;
  logged: boolean;
}

export interface CourtroomState {
  roundIndex: number;
  selectedEvidenceId: string | null;
  selectedStance: string | null;
  roundSubmitted: boolean;
  roundFeedback: string | null;
  pointsEarned: number;
  completed: boolean;
  chosenStances: string[];
}

export interface OutageState {
  active: boolean;
  timeRemaining: number;
  maxTime: number;
  switchesFixed: [boolean, boolean, boolean];
  outagesTriggered: number;
  outagesResolved: number;
  notesSecured: boolean;
}

export interface TutorialState {
  active: boolean;
  step: number; // 0: move/inspect, 1: logbook intro, 2: drydock plank, 3: done
  seenConcepts: string[];
}

export interface ActiveWizard {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  example: string;
}

export interface LabGameState {
  screen: GameScreen;
  score: number;
  activeModal: ExhibitId | 'logbook' | 'glossary' | null;
  activeWizard: ActiveWizard | null;
  tutorial: TutorialState;
  drydock: DryDockState;
  biolab: BioLabState;
  teleporter: TeleporterState;
  courtroom: CourtroomState;
  outage: OutageState;
  logbook: LogbookEntry[];
  playerPos: { x: number; y: number };
  muted: boolean;
  toast: string | null;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    player: { x: number; y: number };
    exhibitsLogged: number;
    activeModal: string | null;
    outageActive: boolean;
    courtroomCompleted: boolean;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openExhibit(id: ExhibitId): void;
  triggerOutage(): void;
  getFullState(): LabGameState;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
