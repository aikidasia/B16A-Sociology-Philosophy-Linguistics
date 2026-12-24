export type AestheticLensId = 'form' | 'expression' | 'context' | 'craft';

export interface AestheticLensDef {
  id: AestheticLensId;
  name: string;
  formalTerm: string;
  shortDef: string;
  plainExample: string;
  guidingQuestion: string;
  colorHex: string;
  colorInt: number;
}

export type DisplayType = 'wall' | 'pedestal';
export type VisitorKind = 'student' | 'skeptic' | 'lover';

export interface DialogueChoiceDef {
  id: string;
  lensId: AestheticLensId | 'weak';
  label: string;
  text: string;
  visitorReply: string;
  insight: string;
  reputationBase: number;
  sparkBase: number;
}

export interface VisitorCritiqueDef {
  visitorKind: VisitorKind;
  visitorName: string;
  visitorRole: string;
  quote: string;
  choices: DialogueChoiceDef[];
}

export interface ArtworkDef {
  id: string;
  title: string;
  artistLine: string;
  medium: string;
  displayType: DisplayType;
  textureKey: string;
  thumbPath: string;
  shortDesc: string;
  strongLenses: AestheticLensId[];
  plaqueOptions: string[];
  critique: VisitorCritiqueDef;
}

export interface RoomSlotConfig {
  id: string;
  label: string;
  displayType: DisplayType;
  /** Normalized room coordinates (0..1) */
  nx: number;
  ny: number;
}

export interface RoomConfig {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  themeGoal: string;
  requirePlaque: boolean;
  minDistinctLenses: number;
  slots: RoomSlotConfig[];
}

export type TutorialStep =
  | 'select_slot'
  | 'curate_first'
  | 'answer_visitor'
  | 'finish_room'
  | 'done';

export type ConceptPopupId =
  | 'intro_welcome'
  | 'concept_lenses'
  | 'concept_critique'
  | 'concept_plaque'
  | 'concept_balance';

export interface ExhibitSlotState {
  slotId: string;
  artworkId: string | null;
  lensId: AestheticLensId | null;
  plaqueText: string | null;
  visitorArrived: boolean;
  critiqueAnswered: boolean;
  visitorQuoteEarned: string | null;
  lastReputationEarned: number;
}

export interface GameScreenState {
  screen: 'title' | 'playing' | 'gameover';
  roomIndex: number;
  score: number;
  spark: number;
  lives: number;
  curatedCount: number;
  answeredCount: number;
  totalSlots: number;
  tutorialStep: TutorialStep;
  activeModal: string | null;
  player: { x: number; y: number };
}

export interface SavedProfile {
  schemaVersion: number;
  highScore: number;
  bestSpark: number;
  bestRank: string;
  roomsCompleted: number;
}

export interface GameHandle {
  state: GameScreenState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  openSlot(slotIndex: number): void;
  openCritique(slotIndex: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
