export interface ClueData {
  id: string;
  spriteKey: string;
  spritePath: string;
  /** Normalized X (0..1) relative to background display rect */
  normX: number;
  /** Normalized Y (0..1) relative to background display rect */
  normY: number;
  /** Display scale factor relative to scene height */
  scaleFactor: number;
  /** Harsh automatic snap-judgment label shown before flip */
  harshTrait: string;
  harshBlurb: string;
  /** Glowing situational context shown after comic-panel flip */
  contextTitle: string;
  contextDetail: string;
  /** Short reminder tag for dialogue rewriter */
  chipLabel: string;
  /** Weight added to the Situational Context side of the fulcrum */
  weight: number;
}

export interface DialogueOption {
  id: string;
  text: string;
  grade: 'A+' | 'A' | 'B' | 'C';
  points: number;
  headline: string;
  feedback: string;
}

export interface ToolkitItem {
  id: string;
  title: string;
  biasName: string;
  setting: string;
  summary: string;
  tryThisScript: string;
}

export interface ConceptGuide {
  biasName: string;
  kicker: string;
  plainDefinition: string;
  realLifeExample: string;
  howToSpot: string;
}

export interface ScenarioData {
  id: string;
  caseNumber: number;
  title: string;
  settingLabel: string;
  bgKey: string;
  bgPath: string;
  subjectKey: string;
  subjectPath: string;
  subjectName: string;
  harshSpeaker: string;
  harshQuote: string;
  concept: ConceptGuide;
  clues: ClueData[];
  dialogueOptions: DialogueOption[];
  toolkit: ToolkitItem;
}

export interface MediationLogEntry {
  scenarioId: string;
  scenarioTitle: string;
  biasName: string;
  chosenQuote: string;
  grade: string;
  points: number;
}

export interface SavedProgress {
  bestScore: number;
  unlockedToolkits: string[];
  mediationLog: MediationLogEntry[];
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  scenarioIndex: number;
  scenarioId: string;
  cluesFound: number;
  totalClues: number;
  scaleBalance: number; // -1 (heavy judgment) to +1 (balanced/empathy)
  unlockedToolkits: number;
  tutorialStep: number;
  player: {
    name: string;
    role: string;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  discoverClue(index: number): void;
  openRewriter(): void;
  selectDialogue(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
