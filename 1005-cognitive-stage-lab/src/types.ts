export type StageId =
  | 'sensorimotor'
  | 'preoperational'
  | 'concrete'
  | 'formal';

export type DemoType =
  | 'conservation'
  | 'object_permanence'
  | 'theory_of_mind'
  | 'balance_scale';

export type ScaffoldingLevel = 1 | 2 | 3 | 4;

export type StudentSpriteKey =
  | 'student_infant'
  | 'student_preschool'
  | 'student_elementary'
  | 'student_teen';

export type ZpdState = 'bored' | 'zpd' | 'frustrated' | 'mastered';

export type ConceptId =
  | 'zpd'
  | 'conservation'
  | 'object_permanence'
  | 'theory_of_mind'
  | 'hypothetical_logic';

export type UpgradeId =
  | 'beaker_markings'
  | 'zpd_meter'
  | 'xray_cloth'
  | 'thought_lens';

export interface StageInfo {
  id: StageId;
  name: string;
  shortName: string;
  ageLabel: string;
  minAge: number;
  maxAge: number;
  colorHex: string;
  colorInt: number;
  summary: string;
}

export interface ScaffoldingInfo {
  level: ScaffoldingLevel;
  label: string;
  shortLabel: string;
  description: string;
}

export interface LearnerCase {
  id: string;
  studentName: string;
  ageLabel: string;
  ageYears: number;
  spriteKey: StudentSpriteKey;
  demoType: DemoType;
  demoButtonLabel: string;
  targetStage: StageId;
  /** Inclusive scaffolding levels that land inside this learner's ZPD sweet spot. */
  zpdMin: ScaffoldingLevel;
  zpdMax: ScaffoldingLevel;
  /** Concept pop-up triggered automatically when this case begins (if unseen). */
  introConcept: ConceptId;
  observationClue: string;
  demoReactionPre: string;
  demoReactionPost: string;
  thoughtLensText: string;
  masteryInsight: string;
  basePoints: number;
  /** Demo-specific tuning flags */
  demoVariant: 'novice' | 'developing' | 'mastery';
}

export interface ConceptEntry {
  id: ConceptId;
  title: string;
  subtitle: string;
  plainExplanation: string;
  realWorldTip: string;
}

export interface UpgradeItem {
  id: UpgradeId;
  name: string;
  cost: number;
  icon: string;
  description: string;
  bonusTag: string;
}

export interface GameSaveData {
  schemaVersion: number;
  researchPoints: number;
  totalMastered: number;
  currentCaseIndex: number;
  completedCaseIds: string[];
  unlockedUpgrades: UpgradeId[];
  seenConcepts: ConceptId[];
  tutorialDone: boolean;
}

export interface CalibrationResult {
  success: boolean;
  stageCorrect: boolean;
  zpdState: ZpdState;
  pointsAwarded: number;
  message: string;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    caseIndex: number;
    totalCases: number;
    masteredCount: number;
    sliderAge: number;
    selectedStage: StageId;
    scaffolding: ScaffoldingLevel;
    zpdState: ZpdState;
    demoPlayed: boolean;
    upgrades: UpgradeId[];
    player: {
      name: string;
      stage: StageId;
      expressionFrame: number;
    };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startWorkshop(): void;
  runDemo(): void;
  setCalibration(ageYears: number, scaffolding: ScaffoldingLevel): void;
  applyCalibration(): CalibrationResult;
  nextCase(): void;
  buyUpgrade(id: UpgradeId): boolean;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
