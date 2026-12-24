export type VerdictType = 'authentic' | 'misleading' | 'fabricated';

export type ForensicTab = 'date' | 'uncrop' | 'inspect' | 'outlets' | 'report';

export type ScreenMode = 'title' | 'playing' | 'gameover';

export type SceneId =
  | 'flood_2014'
  | 'rally_crop'
  | 'solar_high'
  | 'jellyfish_ai'
  | 'deepfake_press';

export interface VisualClue {
  id: string;
  label: string;
  shortTag: string;
  description: string;
  /** Normalized coordinates (0..1) in the FULL uncropped scene */
  x: number;
  y: number;
  radius: number;
  /** If true, clue is only visible/clickable after Widen Frame (Uncrop) */
  requiresUncrop?: boolean;
  /** Hint category */
  category: 'texture' | 'lighting' | 'text' | 'context' | 'date' | 'audio';
}

export interface OutletReport {
  id: string;
  outletName: string;
  tagline: string;
  stance: 'corroborates' | 'contradicts' | 'no_record';
  headline: string;
  summary: string;
  timestamp: string;
}

export interface MetadataReadout {
  captureDate: string;
  cameraDevice: string;
  gpsLocation: string;
  cropStatus: string;
  softwareTag: string;
  audioSyncStatus: string;
  isSuspicious: boolean;
  suspiciousReason: string;
}

export interface ReverseImageResult {
  foundEarlier: boolean;
  firstSeenDate: string;
  originalSource: string;
  originalContext: string;
  similarityPct: number;
  pinLabel: string;
}

export interface CaseData {
  id: string;
  caseNumber: number;
  sceneId: SceneId;
  mediaType: 'PHOTO' | 'VIDEO CLIP';
  claimedHeadline: string;
  claimedSource: string;
  claimedTimestamp: string;
  claimedCaption: string;
  /** Initial crop box in normalized [0..1] coordinates of the full 960x540 scene */
  initialCrop: { x: number; y: number; w: number; h: number };
  /** Whether widening the frame reveals major hidden context */
  hasDeceptiveCrop: boolean;
  uncropSummary: string;
  uncropPinLabel: string;
  reverseImage: ReverseImageResult;
  metadata: MetadataReadout;
  visualClues: VisualClue[];
  outlets: OutletReport[];
  correctVerdict: VerdictType;
  verdictExplanation: string;
  keyTakeaway: string;
  /** Optional concept popup triggered when entering this case */
  introConceptId?: string;
}

export interface PinnedClue {
  id: string;
  source: 'date' | 'uncrop' | 'loupe' | 'metadata' | 'outlet';
  label: string;
  detail: string;
}

export interface ConceptPopup {
  id: string;
  badge: string;
  title: string;
  whatItIs: string;
  realLifeTip: string;
  accent: 'cyan' | 'amber' | 'emerald' | 'rose';
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
  highlightTarget?: string;
}

export interface CaseOutcome {
  caseId: string;
  caseNumber: number;
  headline: string;
  chosenVerdict: VerdictType;
  correctVerdict: VerdictType;
  isCorrect: boolean;
  wasFullyVerified: boolean;
  trustDelta: number;
  cluesPinned: number;
  outletsChecked: number;
}

export interface SavedProgress {
  schemaVersion: number;
  bestScore: number;
  shiftsCompleted: number;
  bestTrust: number;
  muted: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  player: {
    trust: number;
    quota: number;
    quotaTarget: number;
    caseIndex: number;
    totalCases: number;
  };
  activeTab: ForensicTab;
  loupeActive: boolean;
  uncropped: boolean;
  pinnedCount: number;
  outletsChecked: number;
  tutorialStep: number;
  paused: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
