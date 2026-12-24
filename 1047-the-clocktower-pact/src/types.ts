export type LandmarkId =
  | 'clocktower'
  | 'station'
  | 'library'
  | 'fountain'
  | 'pier'
  | 'market'
  | 'observatory';

export type SignalType = 'none' | 'cheap_talk' | 'costly_signal';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type RoundPhase = 'intro' | 'signal' | 'choose' | 'resolving' | 'debrief';

export interface LandmarkMeta {
  id: LandmarkId;
  name: string;
  textureKey: string;
  spritePath: string;
  /** Normalized position (0..1) on the 2048x1024 city_map.png */
  nx: number;
  ny: number;
  /** Uniform sprite scale relative to native 256px art */
  baseScale: number;
  shortTag: string;
}

export interface ScenarioLandmarkState {
  id: LandmarkId;
  description: string;
  tags: Array<{ label: string; kind: 'shared' | 'private' | 'costly' | 'cheap' }>;
  closed?: boolean;
  closedReason?: string;
  subtleHint?: boolean;
  incomingSignal?: SignalType;
  incomingSignalText?: string;
  /** Override display name if needed (e.g. Festival Main Stage) */
  displayName?: string;
}

export interface ConceptPopup {
  conceptId: string;
  eyebrow: string;
  title: string;
  plainExplanation: string;
  realWorldExample: string;
}

export interface TutorialStep {
  badge: string;
  text: string;
  highlightLandmark?: LandmarkId;
}

export interface ScenarioConfig {
  id: number;
  title: string;
  subtitle: string;
  conceptId: string;
  objectiveText: string;
  hintText: string;
  weather?: 'clear' | 'rain' | 'festival';
  /** Whether the player can send a signal before choosing */
  playerCanSignal: boolean;
  startingEnergy: number;
  costlySignalCost: number;
  landmarks: ScenarioLandmarkState[];
  /** Tutorial steps for Level 1 */
  tutorialSteps?: TutorialStep[];
  /** Automatic concept explanation popup shown when entering the scenario */
  conceptPopup: ConceptPopup;
  /** Determine where the AI Stranger goes given player's optional outgoing signal */
  resolvePartnerChoice: (playerSignal: {
    landmarkId: LandmarkId | null;
    type: SignalType;
  }) => {
    partnerLandmark: LandmarkId;
    partnerThought: string;
  };
  /** Debrief copy on success vs mismatch */
  debriefSuccess: {
    headline: string;
    whyItWorked: string;
    realWorldTakeaway: string;
  };
  debriefMiss: {
    headline: string;
    whyItMissed: string;
    tip: string;
  };
}

export interface GlossaryEntry {
  id: string;
  term: string;
  plainDefinition: string;
  realWorldExample: string;
}

export interface GameSaveData {
  schemaVersion: number;
  highestLevel: number;
  completedLevels: number[];
  bestScore: number;
  unlockedConcepts: string[];
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    level: number;
    phase: RoundPhase;
    energy: number;
    selectedLandmark: LandmarkId | null;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelId: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
