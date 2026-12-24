export type GameScreen = 'title' | 'playing' | 'gameover';

export type ClueId =
  | 'byline'
  | 'sponsor'
  | 'headline'
  | 'photo'
  | 'counterdata';

export type MediaQuestionId = 'q1' | 'q2' | 'q3' | 'q4' | 'q5';

export type DossierTab = 'article' | 'disclosure';

export type VerdictId =
  | 'transparent'
  | 'needs_context'
  | 'misleading_sponsored';

export interface MediaQuestionDef {
  id: MediaQuestionId;
  number: number;
  question: string;
  clueId: ClueId;
  shortAnswer: string;
}

export interface ConceptCardDef {
  id: string;
  term: string;
  plainDefinition: string;
  realWorldTip: string;
  questionLabel: string;
}

export interface ClueDef {
  id: ClueId;
  label: string;
  questionId: MediaQuestionId;
  requiresCrossReference?: boolean;
  revealNote: string;
  concept: ConceptCardDef;
  points: number;
}

export interface DisclosureEntry {
  id: string;
  date: string;
  amount: string;
  from: string;
  to: string;
  memo: string;
  isSponsorMatch: boolean;
  isBylineBonus?: boolean;
  matchFeedback: string;
}

export interface VerdictOption {
  id: VerdictId;
  title: string;
  description: string;
  isCorrect: boolean;
}

export interface AuditBadgeDef {
  id: string;
  name: string;
  description: string;
}

export interface TutorialStep {
  id: string;
  tag: string;
  message: string;
  targetClue?: ClueId;
  targetTab?: DossierTab;
  targetDisclosureId?: string;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  timeRemaining: number;
  paused: boolean;
  activeTab: DossierTab;
  foundClues: ClueId[];
  sponsorStarted: boolean;
  sponsorLinked: boolean;
  tutorialStepIndex: number;
  tutorialActive: boolean;
  activeConcept: ConceptCardDef | null;
  verdictModalOpen: boolean;
  selectedVerdict: VerdictId | null;
  verdictSubmitted: boolean;
  verdictCorrect: boolean;
  earnedBadges: AuditBadgeDef[];
  player: {
    x: number;
    y: number;
    cluesFound: number;
    totalClues: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startAudit(): void;
  inspectClue(clueId: ClueId): void;
  selectDisclosure(entryId: string): void;
  submitVerdict(verdictId: VerdictId): void;
  resetCase(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
