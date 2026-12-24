export type ScreenState = 'title' | 'playing' | 'gameover';

export type AttachmentTarget = 'VP' | 'NP';

export interface ConceptDefinition {
  id: string;
  term: string;
  tag: string;
  color: string;
  shortDef: string;
  kidExample: string;
  realWorldTip: string;
}

export interface MeaningSpec {
  target: AttachmentTarget;
  promptTitle: string;
  promptQuestion: string;
  sceneImage: string;
  sceneCaption: string;
  grammarExplanation: string;
  clearRewrite: string;
  hintText: string;
}

export interface PuzzleLevel {
  id: number;
  title: string;
  sentence: string;
  subjectNP: string;
  verb: string;
  objectNP: string;
  objectHasRC?: boolean;
  objectRC?: string;
  modifierTag: 'PP' | 'RC';
  modifierText: string;
  /** The target sequence the player must construct to finish the level */
  goalOrder: [AttachmentTarget, AttachmentTarget];
  meanings: Record<AttachmentTarget, MeaningSpec>;
  introConceptIds: string[];
  sticker: {
    id: string;
    name: string;
    subtitle: string;
    image: string;
  };
  realWorldContext: string;
  timerSeconds: number;
}

export interface SavedProgress {
  schemaVersion: number;
  unlockedLevelIndex: number;
  completedLevels: number[];
  earnedStickers: string[];
  seenConcepts: string[];
  bonusHints: number;
  bestScore: number;
  tutorialCompleted: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  player: {
    levelIndex: number;
    levelId: number;
    attachedTo: AttachmentTarget | null;
    discoveredTargets: AttachmentTarget[];
    currentGoalTarget: AttachmentTarget | null;
    timerRemaining: number;
    inGracePeriod: boolean;
    bonusHints: number;
    stickersEarned: number;
  };
  tutorialStep: number;
  activeConceptId: string | null;
  levelCompleteModal: boolean;
  stickerBookOpen: boolean;
  glossaryOpen: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  attachBranch(target: AttachmentTarget): void;
  selectLevel(index: number): void;
  startPlay(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
