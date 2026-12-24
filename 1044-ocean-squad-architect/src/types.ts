export type OceanKey = 'O' | 'C' | 'E' | 'A' | 'S';

export interface OceanProfile {
  O: number; // Openness (0-100)
  C: number; // Conscientiousness (0-100)
  E: number; // Extraversion (0-100)
  A: number; // Agreeableness (0-100)
  S: number; // Emotional Stability (positive pole of Neuroticism, 0-100)
}

export interface TraitInfo {
  key: OceanKey;
  letter: string;
  name: string;
  shortName: string;
  color: string;
  glow: string;
  plainDefinition: string;
  highExample: string;
  lowExample: string;
  realLifeTip: string;
}

export type RoleId = 'none' | 'creative' | 'planner' | 'presenter' | 'mediator';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  shortLabel: string;
  boostTrait: OceanKey | null;
  boostAmount: number;
  description: string;
}

export interface Candidate {
  id: string;
  name: string;
  archetype: string;
  portrait: string;
  accentColor: string;
  traits: OceanProfile;
  strength: string;
  blindSpot: string;
  bio: string;
  bestTrait: OceanKey;
  lowTrait: OceanKey;
}

export interface SquadSlot {
  candidateId: string | null;
  role: RoleId;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  focusTrait: OceanKey;
  description: string;
}

export interface ProjectScenario {
  id: string;
  index: number;
  title: string;
  category: string;
  subtitle: string;
  description: string;
  slotCount: number;
  targets: OceanProfile;
  milestones: ProjectMilestone[];
  unlocksTool?: 'roles' | 'checkin' | 'playbook';
  unlockLabel?: string;
  realLifeTakeaway: string;
  candidatePoolIds: string[];
}

export interface MediationChoice {
  id: string;
  label: string;
  traitTag: string;
  outcome: 'great' | 'okay' | 'poor';
  moraleDelta: number;
  qualityDelta: number;
  explanation: string;
}

export interface FrictionEvent {
  id: string;
  title: string;
  category: string;
  triggerHint: 'O_vs_C' | 'E_imbalance' | 'low_S' | 'low_A' | 'general';
  story: (names: [string, string]) => string;
  choices: MediationChoice[];
}

export interface ConceptExplainer {
  id: string;
  badge: string;
  title: string;
  body: string;
  realWorldLink: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  body: string;
  highlightSelector: string | null;
  actionHint: string;
  requiresAction?: 'inspect_trait' | 'slot_first' | 'meet_targets' | 'launch';
}

export type ScreenMode =
  | 'title'
  | 'build'
  | 'running'
  | 'debrief';

export interface SaveData {
  schemaVersion: number;
  unlockedProjectIndex: number;
  completedStars: Record<string, number>;
  bestScore: number;
  seenExplainers: string[];
  tutorialCompleted: boolean;
}

export interface ActiveFriction {
  event: FrictionEvent;
  pair: [Candidate, Candidate];
  milestoneIndex: number;
  resolvedChoice: MediationChoice | null;
}

export interface SynergyAnalysis {
  combined: OceanProfile;
  metCount: number;
  totalTargets: number;
  allMet: boolean;
  synergyBonus: number;
  complementaryNotes: string[];
  blindSpotCovered: boolean;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    mode: ScreenMode;
    score: number;
    lives: number;
    projectIndex: number;
    slottedCount: number;
    targetsMet: number;
    quality: number;
    morale: number;
    milestoneProgress: number;
    tutorialStep: number;
    player: { x: number; y: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
