import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ITEMS, LEVELS, RING_INFO, SCHEMAS } from './data';
import { getRingAtPoint, getRingMidRadiusNorm, RadarRenderer } from './renderer';
import {
  AccuracyTier,
  ConceptId,
  FloatingFeedback,
  GameHandle,
  GameHandleState,
  LevelDef,
  MappingLogEntry,
  PlacedItem,
  RadarRipple,
  RingIndex,
  SaveData,
  SchemaId,
  ScreenMode,
  StarParticle,
} from './types';
import { GameUI } from './ui';

const SAVE_KEY = 'fuzzy_radar_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevelIndex: 0,
  highScore: 0,
  totalStars: 0,
  seenConcepts: [],
  unlockedTools: {
    fieldGuide: false,
    mappingLog: false,
    schemaSwitcher: false,
  },
  completedLevels: [],
  levelBestStars: {},
};

const ENDLESS_LEVEL_TEMPLATE: LevelDef = {
  id: 'endless_clash',
  number: 6,
  title: 'Endless Schema-Clash Lab',
  categoryLabel: 'Category: FRUIT',
  centerLabel: 'FRUIT',
  subtitle: 'Schemas swap rapidly! Watch the glowing lens banner and plot fast for 2× stars.',
  defaultSchema: 'botanical',
  availableSchemas: ['botanical', 'culinary'],
  items: ['tomato', 'cucumber', 'strawberry', 'avocado', 'apple', 'banana', 'peanut'],
  enableSchemaClash: true,
  clashSchemas: ['botanical', 'culinary'],
};

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  const r = raw as Partial<SaveData>;
  return {
    schemaVersion: 1,
    unlockedLevelIndex:
      Number.isFinite(r.unlockedLevelIndex) && (r.unlockedLevelIndex as number) >= 0
        ? Math.min(LEVELS.length - 1, Math.floor(r.unlockedLevelIndex as number))
        : 0,
    highScore: Number.isFinite(r.highScore) && (r.highScore as number) >= 0 ? Math.floor(r.highScore as number) : 0,
    totalStars: Number.isFinite(r.totalStars) && (r.totalStars as number) >= 0 ? Math.floor(r.totalStars as number) : 0,
    seenConcepts: Array.isArray(r.seenConcepts) ? [...r.seenConcepts] : [],
    unlockedTools: {
      fieldGuide: Boolean(r.unlockedTools?.fieldGuide),
      mappingLog: Boolean(r.unlockedTools?.mappingLog),
      schemaSwitcher: Boolean(r.unlockedTools?.schemaSwitcher),
    },
    completedLevels: Array.isArray(r.completedLevels) ? [...r.completedLevels] : [],
    levelBestStars:
      r.levelBestStars && typeof r.levelBestStars === 'object' ? { ...r.levelBestStars } : {},
  };
}

export class FuzzyRadarGame {
  private renderer: RadarRenderer;
  private ui: GameUI;
  private audio: AudioManager;
  private audioLoaded = false;
  private bgmStarted = false;

  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private unsubscribeAutoSave: (() => void) | null = null;

  private screen: ScreenMode = 'title';
  private paused = false;
  private time = 0;
  private rafId = 0;
  private lastFrameMs = 0;

  // Current level state
  private levelIndex = 0;
  private endlessMode = false;
  private currentLevel: LevelDef = LEVELS[0];
  private activeSchema: SchemaId = LEVELS[0].defaultSchema;
  private remainingItems: string[] = [];
  private placedItems: PlacedItem[] = [];
  private selectedItemId: string | null = null;
  private inspectedItemId: string | null = null;

  // Tutorial state (Level 1: 0=Robin, 1=Penguin, 2=Bat, 3=done)
  private tutorialStep = 3;

  // Score & stats
  private score = 0;
  private stars = 0;
  private streak = 0;
  private levelStarsEarned = 0;
  private levelAccuracyPct = 100;
  private mappingLog: MappingLogEntry[] = [];
  private nextLogId = 1;

  // Schema-Clash Event state
  private clashActive = false;
  private clashTimeLeft = 0;
  private clashDuration = 14;
  private clashCooldown = 9;
  private clashCountThisLevel = 0;

  // Modals & feedback
  private activeConcept: ConceptId | null = null;
  private openModal: 'field_guide' | 'mapping_log' | 'levels' | null = null;
  private lastFeedbackBanner: { title: string; body: string; tone: 'bullseye' | 'close' | 'far' } | null = null;
  private feedbackBannerTimer = 0;

  // Drag / Pointer state
  private draggingItemId: string | null = null;
  private dragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragX = 0;
  private dragY = 0;
  private dragPointerType = 'mouse';
  private hoveredRing: RingIndex | null = null;
  private keyboardRing: RingIndex = 1;

  // Visual effects
  private particles: StarParticle[] = [];
  private feedbacks: FloatingFeedback[] = [];
  private ripples: RadarRipple[] = [];

  // Gamepad edge detection
  private prevGamepadButtons: boolean[] = [];

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.renderer = new RadarRenderer(canvas);
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'fuzzy_radar_muted',
      defaultSfxMinGapMs: 45,
    });

    this.ui = new GameUI(uiRoot, {
      onStartGame: (resumeSaved) => this.handleStartGame(resumeSaved),
      onDismissConcept: () => this.dismissModal(),
      onSelectTrayItem: (id) => this.selectTrayItem(id),
      onBeginDragFromTray: (id, cx, cy, pid, pType) => this.beginDrag(id, cx, cy, pid, pType),
      onToggleSchema: () => this.toggleSchema(),
      onOpenModal: (modal) => this.openToolModal(modal),
      onToggleMute: () => this.toggleMute(),
      onNextLevel: () => this.loadLevel(Math.min(LEVELS.length - 1, this.levelIndex + 1), false),
      onReplayLevel: () => this.loadLevel(this.levelIndex, this.endlessMode),
      onJumpToLevel: (idx) => {
        this.openModal = null;
        this.loadLevel(idx, false);
      },
      onStartEndlessClash: () => {
        this.openModal = null;
        this.loadLevel(LEVELS.length - 1, true);
      },
    });

    this.bindEvents(canvas);
    this.initPlatformAndAudio();
    this.syncUI();
    this.startLoop();
  }

  private async initPlatformAndAudio(): Promise<void> {
    try {
      const loaded = await loadState<unknown>(SAVE_KEY, null);
      this.saveData = hydrateSave(loaded);
      this.syncUI();
    } catch {
      // Fallback to default save
    }

    this.unsubscribeAutoSave = registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
      intervalMs: 12000,
    });

    try {
      await this.audio.load({
        bgm: 'assets/audio/bgm_lab.mp3',
        pickup: 'assets/audio/sfx_pickup.wav',
        drop: 'assets/audio/sfx_drop.wav',
        bullseye: 'assets/audio/sfx_bullseye.wav',
        good: 'assets/audio/sfx_good.wav',
        miss: 'assets/audio/sfx_miss.wav',
        schema: 'assets/audio/sfx_schema.wav',
        clash: 'assets/audio/sfx_clash.wav',
        complete: 'assets/audio/sfx_complete.wav',
        click: 'assets/audio/sfx_click.wav',
      });
      this.audioLoaded = true;
      if (this.screen !== 'title' && !this.bgmStarted) {
        this.tryStartBgm();
      }
    } catch {
      // Audio failure shouldn't block gameplay
    }
  }

  private unlockAudioOnGesture(): void {
    this.audio.unlock();
    this.tryStartBgm();
  }

  private tryStartBgm(): void {
    if (!this.audioLoaded || this.bgmStarted || this.audio.isMuted()) return;
    if (this.audio.context && this.audio.context.state === 'running') {
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
      this.bgmStarted = true;
    }
  }

  private playSfx(key: string, jitter = 0.04): void {
    if (!this.audioLoaded || this.audio.isMuted()) return;
    this.audio.playSfx(key, { jitter });
  }

  private toggleMute(): void {
    this.unlockAudioOnGesture();
    this.audio.toggleMute();
    if (!this.audio.isMuted() && !this.bgmStarted) {
      this.tryStartBgm();
    }
    this.playSfx('click', 0);
    this.syncUI();
  }

  private buildSaveSnapshot(): SaveData {
    return {
      ...this.saveData,
      highScore: Math.max(this.saveData.highScore, this.score),
      totalStars: Math.max(this.saveData.totalStars, this.stars),
    };
  }

  private persistSave(): void {
    this.saveData = this.buildSaveSnapshot();
    void saveState(SAVE_KEY, this.saveData);
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);

    canvas.addEventListener('pointerdown', (e) => {
      this.unlockAudioOnGesture();
      if (this.screen !== 'playing' || this.activeConcept || this.openModal) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Check if tapping a placed item to inspect its explanation
      const hitPlaced = this.findPlacedItemAt(x, y);
      if (hitPlaced && !this.selectedItemId) {
        this.inspectedItemId = hitPlaced.itemId;
        const item = ITEMS[hitPlaced.itemId];
        const exp = item?.explanations[hitPlaced.schemaUsed] ?? item?.hint ?? '';
        this.lastFeedbackBanner = {
          title: `${item?.name ?? ''} (Ring ${hitPlaced.ring})`,
          body: exp,
          tone: hitPlaced.tier,
        };
        this.feedbackBannerTimer = 6.5;
        this.playSfx('click', 0.02);
        this.syncUI();
        return;
      }

      // If an item is selected in the tray, tapping a ring places it directly!
      const ring = getRingAtPoint(this.renderer.geom, x, y);
      if (ring && this.selectedItemId) {
        const angle = Math.atan2(y - this.renderer.geom.cy, x - this.renderer.geom.cx);
        this.placeItemOnRing(this.selectedItemId, ring, angle);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing' || this.draggingItemId) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      this.hoveredRing = getRingAtPoint(this.renderer.geom, x, y);
    });
  }

  private handleResize = (): void => {
    this.renderer.resize();
  };

  private beginDrag(
    itemId: string,
    clientX: number,
    clientY: number,
    pointerId: number,
    pointerType: string
  ): void {
    this.unlockAudioOnGesture();
    if (this.screen !== 'playing' || this.activeConcept || this.openModal) return;
    if (!this.remainingItems.includes(itemId)) return;
    const tutHighlight = this.getTutorialHighlightItemId();
    if (tutHighlight && tutHighlight !== itemId) return;

    this.draggingItemId = itemId;
    this.dragPointerId = pointerId;
    this.dragPointerType = pointerType;
    this.dragStartX = clientX;
    this.dragStartY = clientY;
    const yLift = pointerType === 'touch' ? 46 : 0;
    this.dragX = clientX;
    this.dragY = clientY - yLift;
    this.hoveredRing = getRingAtPoint(this.renderer.geom, this.dragX, this.dragY);
    this.playSfx('pickup', 0.06);
  }

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.draggingItemId) return;
    if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
    const yLift = this.dragPointerType === 'touch' ? 46 : 0;
    this.dragX = e.clientX;
    this.dragY = e.clientY - yLift;
    this.hoveredRing = getRingAtPoint(this.renderer.geom, this.dragX, this.dragY);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.draggingItemId) return;
    if (this.dragPointerId !== null && e.pointerId !== this.dragPointerId) return;
    const itemId = this.draggingItemId;
    const yLift = this.dragPointerType === 'touch' ? 46 : 0;
    const dropX = e.clientX;
    const dropY = e.clientY - yLift;
    const movedDist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);

    this.draggingItemId = null;
    this.dragPointerId = null;

    if (movedDist < 10) {
      // Treated as a tap-to-select!
      this.selectTrayItem(itemId);
      return;
    }

    const ring = getRingAtPoint(this.renderer.geom, dropX, dropY);
    if (ring) {
      const angle = Math.atan2(dropY - this.renderer.geom.cy, dropX - this.renderer.geom.cx);
      this.placeItemOnRing(itemId, ring, angle);
    } else {
      this.playSfx('drop', 0.05);
    }
    this.hoveredRing = null;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.handleStartGame(this.saveData.unlockedLevelIndex > 0);
      return;
    }
    if (this.activeConcept && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
      e.preventDefault();
      this.dismissModal();
      return;
    }
    if (this.openModal && e.key === 'Escape') {
      e.preventDefault();
      this.openToolModal(null);
      return;
    }
    if (this.screen !== 'playing' || this.activeConcept || this.openModal) return;

    if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
      this.keyboardRing = Number(e.key) as RingIndex;
      this.hoveredRing = this.keyboardRing;
      this.playSfx('click', 0.04);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this.keyboardRing = Math.max(1, this.keyboardRing - 1) as RingIndex;
      this.hoveredRing = this.keyboardRing;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      this.keyboardRing = Math.min(4, this.keyboardRing + 1) as RingIndex;
      this.hoveredRing = this.keyboardRing;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.cycleSelectedItem(e.key === 'ArrowRight' ? 1 : -1);
    } else if ((e.key === 'Enter' || e.key === ' ') && this.selectedItemId) {
      e.preventDefault();
      this.placeItemOnRing(this.selectedItemId, this.keyboardRing);
    } else if (e.key.toLowerCase() === 's') {
      this.toggleSchema();
    } else if (e.key.toLowerCase() === 'g') {
      this.openToolModal('field_guide');
    } else if (e.key.toLowerCase() === 'l') {
      this.openToolModal('mapping_log');
    } else if (e.key.toLowerCase() === 'm') {
      this.toggleMute();
    }
  };

  private pollGamepad(): void {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads?.[0];
    if (!gp) return;

    const pressed = (idx: number): boolean => {
      const cur = Boolean(gp.buttons[idx]?.pressed);
      const prev = Boolean(this.prevGamepadButtons[idx]);
      return cur && !prev;
    };

    if (this.screen === 'title' && pressed(0)) {
      this.handleStartGame(this.saveData.unlockedLevelIndex > 0);
    } else if (this.activeConcept && pressed(0)) {
      this.dismissModal();
    } else if (this.screen === 'playing' && !this.activeConcept && !this.openModal) {
      if (pressed(12)) {
        this.keyboardRing = Math.max(1, this.keyboardRing - 1) as RingIndex;
        this.hoveredRing = this.keyboardRing;
      }
      if (pressed(13)) {
        this.keyboardRing = Math.min(4, this.keyboardRing + 1) as RingIndex;
        this.hoveredRing = this.keyboardRing;
      }
      if (pressed(14)) this.cycleSelectedItem(-1);
      if (pressed(15)) this.cycleSelectedItem(1);
      if (pressed(0) && this.selectedItemId) {
        this.placeItemOnRing(this.selectedItemId, this.keyboardRing);
      }
      if (pressed(3)) this.toggleSchema();
    }

    this.prevGamepadButtons = gp.buttons.map((b) => Boolean(b.pressed));
  }

  private cycleSelectedItem(dir: number): void {
    const tut = this.getTutorialHighlightItemId();
    if (tut) {
      this.selectedItemId = tut;
      this.syncUI();
      return;
    }
    if (this.remainingItems.length === 0) return;
    const idx = this.selectedItemId ? this.remainingItems.indexOf(this.selectedItemId) : -1;
    const next = (idx + dir + this.remainingItems.length) % this.remainingItems.length;
    this.selectedItemId = this.remainingItems[next];
    this.playSfx('click', 0.04);
    this.syncUI();
  }

  public handleStartGame(resumeSaved: boolean): void {
    this.unlockAudioOnGesture();
    this.playSfx('click', 0);
    if (resumeSaved && this.saveData.unlockedLevelIndex > 0) {
      this.loadLevel(this.saveData.unlockedLevelIndex, false);
    } else {
      this.score = 0;
      this.stars = 0;
      this.streak = 0;
      this.loadLevel(0, false);
    }
  }

  public loadLevel(index: number, endless: boolean): void {
    this.endlessMode = endless;
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.currentLevel = endless ? structuredClone(ENDLESS_LEVEL_TEMPLATE) : LEVELS[this.levelIndex];
    this.activeSchema = this.currentLevel.defaultSchema;
    this.remainingItems = [...this.currentLevel.items];
    this.placedItems = [];
    this.inspectedItemId = null;
    this.lastFeedbackBanner = null;
    this.feedbackBannerTimer = 0;
    this.clashActive = false;
    this.clashTimeLeft = 0;
    this.clashCooldown = endless ? 5 : 9;
    this.clashCountThisLevel = 0;
    this.openModal = null;
    this.screen = 'playing';

    // Unlock tools associated with this level
    if (this.currentLevel.unlocksTool === 'field_guide') {
      this.saveData.unlockedTools.fieldGuide = true;
    } else if (this.currentLevel.unlocksTool === 'mapping_log') {
      this.saveData.unlockedTools.mappingLog = true;
    } else if (this.currentLevel.unlocksTool === 'schema_switcher') {
      this.saveData.unlockedTools.schemaSwitcher = true;
    }

    // Set up interactive tutorial on Map 1
    this.tutorialStep = this.currentLevel.hasTutorial ? 0 : 3;
    this.selectedItemId = this.remainingItems[0] ?? null;

    // Trigger intro concept dialogue if present
    if (!endless && this.currentLevel.introConcept) {
      this.triggerConcept(this.currentLevel.introConcept, true);
    } else {
      this.activeConcept = null;
    }

    this.spawnRipple(SCHEMAS[this.activeSchema].accentColor);
    this.persistSave();
    this.syncUI();
  }

  private triggerConcept(conceptId: ConceptId, alwaysOnLevelStart = false): void {
    if (!alwaysOnLevelStart && this.saveData.seenConcepts.includes(conceptId)) return;
    if (!this.saveData.seenConcepts.includes(conceptId)) {
      this.saveData.seenConcepts.push(conceptId);
    }
    this.activeConcept = conceptId;
    this.syncUI();
  }

  public dismissModal(): void {
    this.unlockAudioOnGesture();
    this.playSfx('click', 0);
    if (this.activeConcept) {
      this.activeConcept = null;
      this.syncUI();
      return;
    }
    if (this.openModal) {
      this.openModal = null;
      this.syncUI();
    }
  }

  public openToolModal(modal: 'field_guide' | 'mapping_log' | 'levels' | null): void {
    this.unlockAudioOnGesture();
    this.playSfx('click', 0);
    this.openModal = modal;
    this.syncUI();
  }

  private selectTrayItem(itemId: string): void {
    const tut = this.getTutorialHighlightItemId();
    if (tut && tut !== itemId) return;
    this.selectedItemId = itemId;
    this.inspectedItemId = null;
    this.syncUI();
  }

  public toggleSchema(): void {
    this.unlockAudioOnGesture();
    const avail = this.currentLevel.availableSchemas;
    if (avail.length <= 1) return;
    const idx = avail.indexOf(this.activeSchema);
    this.activeSchema = avail[(idx + 1) % avail.length];
    this.playSfx('schema', 0.03);
    this.spawnRipple(SCHEMAS[this.activeSchema].accentColor);
    this.syncUI();
  }

  private getTutorialHighlightItemId(): string | null {
    if (!this.currentLevel.hasTutorial) return null;
    if (this.tutorialStep === 0 && this.remainingItems.includes('robin')) return 'robin';
    if (this.tutorialStep === 1 && this.remainingItems.includes('penguin')) return 'penguin';
    if (this.tutorialStep === 2 && this.remainingItems.includes('bat')) return 'bat';
    return null;
  }

  private getTutorialTargetRing(): RingIndex | null {
    if (!this.currentLevel.hasTutorial) return null;
    if (this.tutorialStep === 0) return 1;
    if (this.tutorialStep === 1) return 3;
    if (this.tutorialStep === 2) return 4;
    return null;
  }

  private getTutorialTargetLabel(): string | null {
    if (!this.currentLevel.hasTutorial) return null;
    if (this.tutorialStep === 0) return 'DROP ROBIN IN THE CENTER!';
    if (this.tutorialStep === 1) return 'DROP PENGUIN ON RING 3 (UNUSUAL)!';
    if (this.tutorialStep === 2) return 'DROP BAT ON RING 4 (FUZZY EDGE)!';
    return null;
  }

  private getTutorialHintText(): string | null {
    if (!this.currentLevel.hasTutorial) return null;
    if (this.tutorialStep === 0) {
      return 'Drag Robin onto Ring 1 (Core Prototype)—the most classic example of a Bird!';
    }
    if (this.tutorialStep === 1) {
      return 'Penguins swim instead of flying—drag Penguin to Ring 3 (Unusual Member)!';
    }
    if (this.tutorialStep === 2) {
      return 'Bats fly like birds, but have fur! Drag Bat to Ring 4 (Fuzzy Edge)!';
    }
    return null;
  }

  public placeItemOnRing(itemId: string, ring: RingIndex, preferredAngle?: number): boolean {
    if (this.screen !== 'playing' || !this.remainingItems.includes(itemId)) return false;
    const item = ITEMS[itemId];
    if (!item) return false;

    const targetRing: RingIndex =
      item.targets[this.activeSchema] ?? item.targets.everyday ?? 2;
    const diff = Math.abs(ring - targetRing);
    const tier: AccuracyTier = diff === 0 ? 'bullseye' : diff === 1 ? 'close' : 'far';

    const basePoints = tier === 'bullseye' ? 100 : tier === 'close' ? 60 : 25;
    const clashMult = this.clashActive ? 2 : 1;
    const streakBonus = tier === 'bullseye' ? Math.min(50, this.streak * 10) : 0;
    const points = basePoints * clashMult + streakBonus;

    if (tier === 'bullseye') {
      this.streak += 1;
      this.stars += this.clashActive ? 2 : 1;
    } else if (tier === 'close') {
      this.streak = Math.max(0, this.streak);
    } else {
      this.streak = 0;
    }
    this.score += points;

    // Pick a clean non-overlapping angle on that ring
    const angle = this.pickCleanAngle(ring, preferredAngle);
    const radiusNorm = getRingMidRadiusNorm(ring);

    const placed: PlacedItem = {
      itemId,
      ring,
      angle,
      radiusNorm,
      schemaUsed: this.activeSchema,
      targetRing,
      tier,
      points,
      clashBonus: this.clashActive,
      bounceT: 0,
    };
    this.placedItems.push(placed);
    this.remainingItems = this.remainingItems.filter((id) => id !== itemId);

    // Record to Mapping Log
    const schemaDef = SCHEMAS[this.activeSchema];
    const explanation = item.explanations[this.activeSchema] ?? item.explanations.everyday ?? item.hint;
    this.mappingLog.push({
      id: this.nextLogId++,
      levelTitle: this.currentLevel.title,
      itemName: item.name,
      itemIcon: item.icon,
      schemaLabel: schemaDef.shortLabel,
      placedRing: ring,
      targetRing,
      tier,
      points,
      explanation,
      clashBonus: this.clashActive,
    });

    // Screen position of placed pin for particles & pop score
    const px = this.renderer.geom.cx + Math.cos(angle) * (radiusNorm * this.renderer.geom.outerRadius);
    const py = this.renderer.geom.cy + Math.sin(angle) * (radiusNorm * this.renderer.geom.outerRadius);

    if (tier === 'bullseye') {
      this.playSfx('bullseye', 0.03);
      this.spawnStarBurst(px, py, this.clashActive ? 16 : 11);
      this.spawnRipple('#F5A623');
      this.feedbacks.push({
        x: px,
        y: py - 14,
        text: this.clashActive ? `+${points} CLASH BULLSEYE! ★` : `+${points} BULLSEYE! ★`,
        subtext: RING_INFO[ring].name,
        color: '#E85D3B',
        life: 0,
        maxLife: 1.45,
      });
      navigator.vibrate?.(18);
    } else if (tier === 'close') {
      this.playSfx('good', 0.04);
      this.spawnStarBurst(px, py, 5);
      this.feedbacks.push({
        x: px,
        y: py - 14,
        text: `+${points} CLOSE!`,
        subtext: `Best fit: Ring ${targetRing}`,
        color: '#1E9B78',
        life: 0,
        maxLife: 1.35,
      });
    } else {
      this.playSfx('miss', 0.04);
      this.feedbacks.push({
        x: px,
        y: py - 14,
        text: `+${points} PLOT`,
        subtext: `Usually Ring ${targetRing} (${RING_INFO[targetRing].shortName})`,
        color: '#6B5CE7',
        life: 0,
        maxLife: 1.45,
      });
    }

    this.lastFeedbackBanner = {
      title:
        tier === 'bullseye'
          ? `★ Bullseye! ${item.name}`
          : tier === 'close'
            ? `Close! ${item.name} (Best: Ring ${targetRing})`
            : `Interesting! ${item.name} usually sits on Ring ${targetRing}`,
      body: explanation,
      tone: tier,
    };
    this.feedbackBannerTimer = 6.0;

    // Advance interactive tutorial steps on Map 1
    if (this.currentLevel.hasTutorial) {
      if (this.tutorialStep === 0 && itemId === 'robin') {
        this.tutorialStep = 1;
      } else if (this.tutorialStep === 1 && itemId === 'penguin') {
        this.tutorialStep = 2;
        this.triggerConcept('fuzzy_boundary', true);
      } else if (this.tutorialStep === 2 && itemId === 'bat') {
        this.tutorialStep = 3;
      }
    }

    // Trigger Schema-Clash event after 2 items on Level 5
    if (
      this.currentLevel.enableSchemaClash &&
      !this.clashActive &&
      this.clashCountThisLevel === 0 &&
      this.placedItems.length >= 2 &&
      this.remainingItems.length > 0
    ) {
      this.startSchemaClash();
    }

    // Auto-select next item in tray
    this.selectedItemId = this.getTutorialHighlightItemId() ?? this.remainingItems[0] ?? null;

    // Check level completion (or wave refill in Endless Mode)
    if (this.remainingItems.length === 0) {
      if (this.endlessMode) {
        this.refillEndlessWave();
      } else {
        this.completeCurrentLevel();
      }
    }

    this.persistSave();
    this.syncUI();
    return true;
  }

  private refillEndlessWave(): void {
    // Alternate between Fruit (Botanical/Culinary) and Sandwich (Classic/Structural) waves!
    const nextIsSandwich = this.currentLevel.centerLabel === 'FRUIT';
    if (nextIsSandwich) {
      this.currentLevel.centerLabel = 'SANDWICH';
      this.currentLevel.availableSchemas = ['classic_sandwich', 'structural_sandwich'];
      this.currentLevel.clashSchemas = ['classic_sandwich', 'structural_sandwich'];
      this.activeSchema = 'structural_sandwich';
      this.remainingItems = ['club_sandwich', 'burger', 'hotdog', 'taco', 'burrito', 'pizza'];
    } else {
      this.currentLevel.centerLabel = 'FRUIT';
      this.currentLevel.availableSchemas = ['botanical', 'culinary'];
      this.currentLevel.clashSchemas = ['botanical', 'culinary'];
      this.activeSchema = 'botanical';
      this.remainingItems = ['apple', 'tomato', 'cucumber', 'strawberry', 'avocado', 'banana', 'peanut'];
    }
    this.placedItems = [];
    this.selectedItemId = this.remainingItems[0] ?? null;
    this.playSfx('complete', 0);
    this.spawnRipple('#E83B6D');
    this.startSchemaClash();
  }

  private completeCurrentLevel(): void {
    const total = Math.max(1, this.placedItems.length);
    const bullseyes = this.placedItems.filter((p) => p.tier === 'bullseye').length;
    const close = this.placedItems.filter((p) => p.tier === 'close').length;
    const acc = Math.round(((bullseyes + close * 0.65) / total) * 100);
    const earned = acc >= 88 ? 3 : acc >= 65 ? 2 : 1;

    this.levelAccuracyPct = acc;
    this.levelStarsEarned = earned;
    this.clashActive = false;

    if (!this.saveData.completedLevels.includes(this.currentLevel.id)) {
      this.saveData.completedLevels.push(this.currentLevel.id);
    }
    const prevBest = this.saveData.levelBestStars[this.currentLevel.id] ?? 0;
    this.saveData.levelBestStars[this.currentLevel.id] = Math.max(prevBest, earned);
    this.saveData.unlockedLevelIndex = Math.min(
      LEVELS.length - 1,
      Math.max(this.saveData.unlockedLevelIndex, this.levelIndex + 1)
    );

    this.playSfx('complete', 0);
    this.spawnStarBurst(this.renderer.geom.cx, this.renderer.geom.cy, 24);
    this.screen = 'level_complete';
    this.persistSave();
    this.syncUI();
  }

  private startSchemaClash(): void {
    const pair = this.currentLevel.clashSchemas;
    if (!pair) return;
    this.clashActive = true;
    this.clashDuration = 14;
    this.clashTimeLeft = this.clashDuration;
    this.clashCountThisLevel += 1;
    // Flip active schema to the opposite lens!
    this.activeSchema = this.activeSchema === pair[0] ? pair[1] : pair[0];
    this.playSfx('clash', 0);
    this.spawnRipple('#E83B6D');
    this.syncUI();
  }

  private pickCleanAngle(ring: RingIndex, preferred?: number): number {
    const sameRing = this.placedItems.filter((p) => p.ring === ring);
    let angle = preferred ?? -Math.PI * 0.25 + sameRing.length * 1.15;
    // Keep away from the top ring labels (around -PI/2)
    const normalize = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
    angle = normalize(angle);
    if (Math.abs(normalize(angle + Math.PI / 2)) < 0.32) {
      angle = normalize(angle + 0.48);
    }
    // Nudge away from any existing pin on the same ring
    for (let attempt = 0; attempt < 10; attempt++) {
      const tooClose = sameRing.some((p) => Math.abs(normalize(p.angle - angle)) < 0.44);
      if (!tooClose) break;
      angle = normalize(angle + 0.55);
    }
    return angle;
  }

  private findPlacedItemAt(x: number, y: number): PlacedItem | null {
    const geom = this.renderer.geom;
    for (const p of this.placedItems) {
      const px = geom.cx + Math.cos(p.angle) * (p.radiusNorm * geom.outerRadius);
      const py = geom.cy + Math.sin(p.angle) * (p.radiusNorm * geom.outerRadius);
      if (Math.hypot(x - px, y - py) <= 28) return p;
    }
    return null;
  }

  private spawnStarBurst(x: number, y: number, count: number): void {
    const palette = ['#FFD43B', '#FF6B4A', '#2BB3A3', '#8B7AE8', '#F5A623'];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 55 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        size: i % 2 === 0 ? 7 + Math.random() * 5 : 4 + Math.random() * 3,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        kind: i % 2 === 0 ? 'star' : 'dot',
      });
    }
  }

  private spawnRipple(color: string): void {
    this.ripples.push({
      radius: 14,
      maxRadius: this.renderer.geom.outerRadius + 16,
      color,
      life: 0,
      maxLife: 0.75,
    });
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;
    this.pollGamepad();

    // Animate placed item pop-in bounce
    for (const p of this.placedItems) {
      if (p.bounceT < 1) {
        p.bounceT = Math.min(1, p.bounceT + clampedDt * 3.8);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += clampedDt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * clampedDt;
      pt.y += pt.vy * clampedDt;
      pt.vy += 170 * clampedDt; // gentle gravity
      pt.rotation += pt.vRot * clampedDt;
    }

    // Update floating feedback
    for (let i = this.feedbacks.length - 1; i >= 0; i--) {
      const fb = this.feedbacks[i];
      fb.life += clampedDt;
      fb.y -= 28 * clampedDt;
      if (fb.life >= fb.maxLife) {
        this.feedbacks.splice(i, 1);
      }
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rip = this.ripples[i];
      rip.life += clampedDt;
      rip.radius = 14 + (rip.life / rip.maxLife) * (rip.maxRadius - 14);
      if (rip.life >= rip.maxLife) {
        this.ripples.splice(i, 1);
      }
    }

    // Feedback banner auto-fade
    if (this.feedbackBannerTimer > 0) {
      this.feedbackBannerTimer -= clampedDt;
      if (this.feedbackBannerTimer <= 0) {
        this.lastFeedbackBanner = null;
        this.syncUI();
      }
    }

    // Schema-Clash timer during active gameplay
    if (this.screen === 'playing' && !this.activeConcept && !this.openModal && this.currentLevel.enableSchemaClash) {
      if (this.clashActive) {
        this.clashTimeLeft -= clampedDt;
        if (this.clashTimeLeft <= 0) {
          this.clashActive = false;
          this.clashCooldown = this.endlessMode ? 7 : 12;
          this.syncUI();
        } else {
          // Smoothly update countdown bar
          this.syncUI();
        }
      } else if (this.remainingItems.length > 0 && this.clashCountThisLevel > 0) {
        this.clashCooldown -= clampedDt;
        if (this.clashCooldown <= 0) {
          this.startSchemaClash();
        }
      }
    }
  }

  private renderFrame(): void {
    this.renderer.render({
      screen: this.screen,
      time: this.time,
      centerLabel: this.currentLevel.centerLabel,
      activeSchema: this.activeSchema,
      clashActive: this.clashActive,
      clashTimeLeft: this.clashTimeLeft,
      placedItems: this.placedItems,
      hoveredRing: this.hoveredRing,
      draggingItemId: this.draggingItemId,
      dragX: this.dragX,
      dragY: this.dragY,
      selectedItemId: this.selectedItemId,
      tutorialTargetRing: this.getTutorialTargetRing(),
      tutorialTargetLabel: this.getTutorialTargetLabel(),
      particles: this.particles,
      feedbacks: this.feedbacks,
      ripples: this.ripples,
      inspectedItemId: this.inspectedItemId,
    });
  }

  private startLoop(): void {
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const dt = (now - this.lastFrameMs) / 1000;
      this.lastFrameMs = now;
      if (!this.paused) {
        this.step(dt);
      }
      this.renderFrame();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private syncUI(): void {
    this.ui.sync({
      screen: this.screen,
      level: this.currentLevel,
      levelIndex: this.levelIndex,
      score: this.score,
      stars: this.stars,
      streak: this.streak,
      activeSchema: this.activeSchema,
      remainingItems: this.remainingItems,
      placedCount: this.placedItems.length,
      totalCount: this.currentLevel.items.length,
      selectedItemId: this.selectedItemId,
      tutorialHighlightItemId: this.getTutorialHighlightItemId(),
      tutorialHintText: this.getTutorialHintText(),
      lastFeedbackBanner: this.lastFeedbackBanner,
      activeConcept: this.activeConcept,
      openModal: this.openModal,
      clashActive: this.clashActive,
      clashTimeLeft: this.clashTimeLeft,
      clashDuration: this.clashDuration,
      muted: this.audio.isMuted(),
      saveData: this.saveData,
      mappingLog: this.mappingLog,
      levelStarsEarned: this.levelStarsEarned,
      levelAccuracyPct: this.levelAccuracyPct,
      endlessMode: this.endlessMode,
    });
  }

  public getState(): GameHandleState {
    return {
      screen: this.screen,
      score: this.score,
      stars: this.stars,
      lives: 3,
      levelIndex: this.levelIndex,
      levelId: this.currentLevel.id,
      activeSchema: this.activeSchema,
      placedCount: this.placedItems.length,
      totalCount: this.currentLevel.items.length,
      tutorialStep: this.tutorialStep,
      clashActive: this.clashActive,
      clashTimeLeft: Math.round(this.clashTimeLeft * 10) / 10,
      modalOpen: this.activeConcept ?? this.openModal,
      player: {
        x: Math.round(this.renderer.geom.cx),
        y: Math.round(this.renderer.geom.cy),
        selectedItemId: this.selectedItemId,
      },
    };
  }

  public createHandle(): GameHandle {
    const gameRef = this;
    return {
      get state() {
        return gameRef.getState();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.renderFrame();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.handleStartGame(false),
      dismissModal: () => this.dismissModal(),
      placeItemOnRing: (itemId: string, ring: RingIndex) => this.placeItemOnRing(itemId, ring),
      toggleSchema: () => this.toggleSchema(),
      openTool: (tool) => this.openToolModal(tool),
    };
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    this.unsubscribeAutoSave?.();
    this.audio.dispose();
  }
}
