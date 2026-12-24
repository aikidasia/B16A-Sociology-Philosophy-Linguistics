export type GameScreen = 'title' | 'playing' | 'levelComplete' | 'gameover' | 'victory';

export interface PhraseToken {
  id: string;
  text: string;
  isStrawman?: boolean;
  clickable?: boolean;
  feedback?: string;
}

export interface SteelmanOption {
  id: string;
  text: string;
  isCorrect: boolean;
  kind: 'steelman' | 'strawman' | 'dismissive';
  feedback: string;
}

export interface ResponseOption {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback: string;
}

export interface CommentData {
  id: string;
  author: string;
  role: string;
  avatarIndex: number; // 0..3
  isOpeningPost?: boolean;
  initialHeated?: boolean;
  waveIndex?: number; // 0 = initial, 1+ = arrives in escalation wave
  heatDrainPerSec?: number; // trust drain while unresolved
  rawText: string;
  tokens?: PhraseToken[];
  strawmanExplanation?: string;
  steelmanOptions?: SteelmanOption[];
  responseOptions?: ResponseOption[];
  steelmannedSummary?: string;
  calmResponse?: string;
}

export interface ContextPinData {
  id: string;
  title: string;
  source: string;
  summary: string;
  trustBoost: number;
  coolBonus: number; // reduces active heat drain & wave speed
}

export interface ConceptWizardData {
  id: string;
  title: string;
  icon: 'steward' | 'pin' | 'badge';
  subtitle: string;
  paragraphs: string[];
  bulletTips: string[];
  buttonLabel: string;
}

export interface ForumThread {
  id: string;
  levelNumber: number;
  title: string;
  subtitle: string;
  isTutorial?: boolean;
  introWizardId?: string;
  targetTrust: number;
  startingTrust: number;
  waveIntervalSec: number; // 0 = no timed waves
  badgeName: string;
  badgeDesc: string;
  skillTakeaway: string;
  pins: ContextPinData[];
  comments: CommentData[];
}

export interface GlossaryEntry {
  term: string;
  plainDef: string;
  example: string;
}

export interface CommentRuntimeState {
  id: string;
  visible: boolean;
  status: 'neutral' | 'heated' | 'steelmanned';
  justTransformed: boolean;
}

export interface WorkbenchState {
  commentId: string | null;
  step: 1 | 2 | 3;
  feedbackText: string | null;
  feedbackTone: 'info' | 'good' | 'nudge';
  wrongTokenId: string | null;
  wrongOptionId: string | null;
  selectedSteelmanText: string | null;
}

export interface SavedProgress {
  completedThreadIds: string[];
  earnedBadges: string[];
  highScore: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  trust: number;
  calmTone: number; // 0..100
  levelIndex: number;
  resolvedCount: number;
  totalHeated: number;
  badges: string[];
  paused: boolean;
  player: {
    selectedCommentId: string | null;
    workbenchStep: number;
    pinsDeployed: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
