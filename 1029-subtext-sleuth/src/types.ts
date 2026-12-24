export type MaximId = 'quantity' | 'quality' | 'relation' | 'manner';

export type CharacterId = 'maya' | 'leo' | 'sam' | 'chef';

/**
 * 0: neutral/talking
 * 1: teasing/sarcastic/shy/wink
 * 2: surprised/confused/worried/shocked
 * 3: happy/cheering/laughing/proud
 */
export type ExpressionIndex = 0 | 1 | 2 | 3;

export type BackdropId = 'cafeteria' | 'hallway' | 'library';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type GamePhase =
  | 'title'
  | 'tutorial_intro'
  | 'tutorial_puzzle'
  | 'tutorial_replay'
  | 'concept_popup'
  | 'spot_maxim'
  | 'decode_subtext'
  | 'comic_replay'
  | 'rank_up'
  | 'complete';

export interface MaximDefinition {
  id: MaximId;
  name: string;
  shortRule: string;
  color: string;
  plainDefinition: string;
  floutExplanation: string;
  everydayExample: string;
}

export interface SubtextChoice {
  text: string;
  isCorrect: boolean;
  wrongFeedback?: string;
}

export interface CaseData {
  id: string;
  caseNumber: number;
  title: string;
  rankIndex: number;
  backdrop: BackdropId;
  leftChar: CharacterId;
  rightChar: CharacterId;
  setupSpeaker: 'left' | 'right';
  setupText: string;
  setupExpr: ExpressionIndex;
  targetSpeaker: 'left' | 'right';
  targetText: string;
  targetExpr: ExpressionIndex;
  listenerExpr: ExpressionIndex;
  floutedMaxim: MaximId;
  maximHint: string;
  subtextHint: string;
  subtextChoices: SubtextChoice[];
  literalSummary: string;
  intendedSummary: string;
  replayIcon: '!' | '?' | '!?';
  replayLeftExpr: ExpressionIndex;
  replayRightExpr: ExpressionIndex;
  realLifeTip: string;
}

export interface RankInfo {
  index: number;
  title: string;
  badge: string;
  backdrop: BackdropId;
  minSolved: number;
  description: string;
}

export interface SaveData {
  schemaVersion: number;
  tutorialDone: boolean;
  score: number;
  bestScore: number;
  streak: number;
  bestStreak: number;
  currentCaseIndex: number;
  solvedCaseIds: string[];
  seenMaxims: MaximId[];
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    phase: GamePhase;
    score: number;
    streak: number;
    lives: number;
    caseIndex: number;
    rankTitle: string;
    solvedCount: number;
    totalCases: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  jumpToCase?(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
