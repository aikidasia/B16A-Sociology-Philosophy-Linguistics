export type PhaseId = 1 | 2 | 3 | 4;

export type LanguageTag = 'EN' | 'ES' | 'EN+ES';

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface SpeechChoice {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface SpeechMilestone {
  id: string;
  phaseId: PhaseId;
  ageLabel: string;
  utterance: string;
  shortLabel: string;
  context: string;
  languageTag: LanguageTag;
  ruleName: string;
  choices: SpeechChoice[];
  hint: string;
  takeaway: string;
  homeTip: string;
  /** Positive shifts toward EN (lower balance value), negative shifts toward ES (higher balance value) */
  driftDelta: number;
  /** Local offset relative to the phase zone anchor */
  offsetX: number;
  offsetY: number;
}

export interface PhaseDefinition {
  id: PhaseId;
  shortAge: string;
  title: string;
  subtitle: string;
  zoneName: string;
  spriteKey: string;
  worldX: number;
  accentColor: number;
  accentHex: string;
  wizardIntro: string;
  glossary: GlossaryTerm[];
  milestones: SpeechMilestone[];
}

export interface ExposureActivity {
  id: 'story_en' | 'story_es' | 'song_bi' | 'dinner_bi';
  label: string;
  effectText: string;
  /** Shift on balance scale (0 = 100% EN, 50 = balanced, 100 = 100% ES) */
  balanceShift: number;
  /** Pulls toward 50 when > 0 */
  centerPull: number;
  focusBonus: number;
  toastMessage: string;
}

export interface FieldLogEntry {
  milestoneId: string;
  phaseId: PhaseId;
  ageLabel: string;
  utterance: string;
  ruleName: string;
  takeaway: string;
  homeTip: string;
}

export interface GameSaveData {
  schemaVersion: number;
  currentPhase: PhaseId;
  unlockedPhase: PhaseId;
  score: number;
  focusBonusCount: number;
  /** 0..100 where 50 is 50% EN / 50% ES; 40..60 is the Sweet Spot */
  exposureBalance: number;
  completedMilestones: string[];
  seenPhaseWizards: PhaseId[];
  tutorialSeen: boolean;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  highScore: number;
  currentPhase: PhaseId;
  unlockedPhase: PhaseId;
  exposureBalance: number;
  inSweetSpot: boolean;
  milestonesCompleted: number;
  totalMilestones: number;
  focusBonusCount: number;
  modalOpen: boolean;
  player: {
    cameraX: number;
    phase: PhaseId;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewGame(): void;
  openMilestone(milestoneId: string): void;
  triggerActivity(activityId: ExposureActivity['id']): void;
  focusPhase(phaseId: PhaseId): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
