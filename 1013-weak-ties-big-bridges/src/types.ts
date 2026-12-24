export type ScreenState = 'title' | 'playing' | 'level_complete' | 'victory';

export type ClusterColorKey = 'cyan' | 'amber' | 'magenta' | 'emerald' | 'violet';

export type ToolId = 'wire' | 'warm_intro' | 'bulletin' | 'interview';

export type ConceptId =
  | 'bonding_tie'
  | 'weak_tie'
  | 'info_distance'
  | 'opportunity_cascade'
  | 'echo_chamber'
  | 'warm_intro'
  | 'civic_tools';

export interface OpportunityType {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  glow: string;
  sourceNodeId: string;
}

export interface ClusterDef {
  id: string;
  name: string;
  subtitle: string;
  colorKey: ClusterColorKey;
  color: string;
  glow: string;
  /** Normalized center position (0..1) inside the safe graph area */
  cx: number;
  cy: number;
  /** Normalized radius hint for cluster halo */
  radius: number;
  /** Whether this cluster starts with Echo Chamber Resistance */
  resistant?: boolean;
}

export interface NodeDef {
  id: string;
  name: string;
  role: string;
  clusterId: string;
  hobby: string;
  hobbyIcon: string;
  /** Normalized position (0..1) inside the safe graph area */
  x: number;
  y: number;
}

export interface StrongEdge {
  from: string;
  to: string;
  clusterId: string;
}

export interface BridgeEdge {
  id: string;
  from: string;
  to: string;
  isWarmIntro: boolean;
  viaInterview?: boolean;
  createdAt: number;
}

export interface LevelDef {
  id: number;
  slug: string;
  name: string;
  districtTag: string;
  briefing: string;
  bridgeBudget: number;
  targetDistance: number;
  targetReach: number; // percentage, e.g. 100
  unlockedTools: ToolId[];
  bulletinCharges: number;
  interviewCharges: number;
  clusters: ClusterDef[];
  nodes: NodeDef[];
  strongEdges: StrongEdge[];
  opportunities: OpportunityType[];
  introConcept?: ConceptId;
}

export interface ConceptEntry {
  id: ConceptId;
  title: string;
  badge: string;
  accent: string;
  summary: string;
  realWorldTip: string;
}

export interface TutorialStep {
  id: string;
  title: string;
  instructionDesktop: string;
  instructionTouch: string;
  highlightNodeIds?: string[];
}

export interface GraphMetrics {
  avgDistance: number;
  initialDistance: number;
  distanceDelta: number;
  opportunityReachPct: number;
  reachedCount: number;
  totalOpportunitySlots: number;
  /** Map from nodeId -> Set of opportunity IDs that have reached this node */
  nodeOpportunities: Map<string, Set<string>>;
  /** Map from nodeId -> shortest hop distance from each opportunity source */
  isolatedPairs: number;
  totalPairs: number;
  connectedClusters: number;
  totalClusters: number;
}

export interface CascadePacket {
  id: number;
  fromNodeId: string;
  toNodeId: string;
  color: string;
  oppId: string;
  progress: number; // 0..1
  speed: number; // progress per second
  delay: number; // seconds before launching
  isBridge: boolean;
}

export interface EchoRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export interface ResistanceFlash {
  clusterId: string;
  nodeId: string;
  timer: number;
  maxTimer: number;
}

export interface SaveData {
  schemaVersion: number;
  completedLevels: number[];
  bestDistances: Record<number, number>;
  unlockedConcepts: ConceptId[];
  tutorialCompleted: boolean;
  currentLevelIndex: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  levelIndex: number;
  levelName: string;
  score: number;
  bridgesUsed: number;
  bridgeBudget: number;
  avgDistance: number;
  targetDistance: number;
  reachPct: number;
  targetReach: number;
  activeTool: ToolId;
  tutorialStep: number;
  unlockedConceptsCount: number;
  muted: boolean;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  loadLevel(index: number): void;
  wireBridge(fromId: string, toId: string): boolean;
  startGame(): void;
  dismissModal(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
