export type RingIndex = 1 | 2 | 3 | 4;

export type SchemaId =
  | 'everyday'
  | 'botanical'
  | 'culinary'
  | 'classic_sandwich'
  | 'structural_sandwich';

export type ScreenMode = 'title' | 'playing' | 'level_complete' | 'gameover';

export type AccuracyTier = 'bullseye' | 'close' | 'far';

export interface SchemaDef {
  id: SchemaId;
  label: string;
  shortLabel: string;
  badgeIcon: string;
  accentColor: string;
  description: string;
  ruleSummary: string;
}

export interface ItemDef {
  id: string;
  name: string;
  icon: string;
  category: string;
  hint: string;
  traits: string[];
  /** Target ring (1=Core Prototype, 2=Typical, 3=Unusual, 4=Fuzzy Edge) per schema */
  targets: Partial<Record<SchemaId, RingIndex>>;
  /** Plain-language explanation of why this item belongs at that ring under each schema */
  explanations: Partial<Record<SchemaId, string>>;
}

export interface LevelDef {
  id: string;
  number: number;
  title: string;
  categoryLabel: string;
  centerLabel: string;
  subtitle: string;
  defaultSchema: SchemaId;
  availableSchemas: SchemaId[];
  items: string[];
  hasTutorial?: boolean;
  unlocksTool?: 'field_guide' | 'mapping_log' | 'schema_switcher';
  introConcept?: ConceptId;
  enableSchemaClash?: boolean;
  clashSchemas?: [SchemaId, SchemaId];
}

export type ConceptId =
  | 'prototype'
  | 'fuzzy_boundary'
  | 'field_guide'
  | 'mapping_log'
  | 'schema'
  | 'schema_clash';

export interface ConceptExplanation {
  id: ConceptId;
  badge: string;
  title: string;
  term: string;
  definition: string;
  example: string;
  realWorldConnection: string;
  buttonLabel: string;
}

export interface PlacedItem {
  itemId: string;
  ring: RingIndex;
  angle: number;
  radiusNorm: number; // 0..1 normalized to radar outer radius
  schemaUsed: SchemaId;
  targetRing: RingIndex;
  tier: AccuracyTier;
  points: number;
  clashBonus: boolean;
  bounceT: number; // 0..1 animation progress
}

export interface MappingLogEntry {
  id: number;
  levelTitle: string;
  itemName: string;
  itemIcon: string;
  schemaLabel: string;
  placedRing: RingIndex;
  targetRing: RingIndex;
  tier: AccuracyTier;
  points: number;
  explanation: string;
  clashBonus: boolean;
}

export interface FloatingFeedback {
  x: number;
  y: number;
  text: string;
  subtext?: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'star' | 'dot';
}

export interface RadarRipple {
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevelIndex: number;
  highScore: number;
  totalStars: number;
  seenConcepts: ConceptId[];
  unlockedTools: {
    fieldGuide: boolean;
    mappingLog: boolean;
    schemaSwitcher: boolean;
  };
  completedLevels: string[];
  levelBestStars: Record<string, number>;
}

export interface GameHandleState {
  screen: ScreenMode;
  score: number;
  stars: number;
  lives: number;
  levelIndex: number;
  levelId: string;
  activeSchema: SchemaId;
  placedCount: number;
  totalCount: number;
  tutorialStep: number;
  clashActive: boolean;
  clashTimeLeft: number;
  modalOpen: string | null;
  player: { x: number; y: number; selectedItemId: string | null };
}

export interface GameHandle {
  state: GameHandleState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  dismissModal(): void;
  placeItemOnRing(itemId: string, ring: RingIndex): boolean;
  toggleSchema(): void;
  openTool(tool: 'field_guide' | 'mapping_log' | null): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
