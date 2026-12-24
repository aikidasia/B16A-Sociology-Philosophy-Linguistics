import Phaser from 'phaser';
import { audio } from '../audio';
import {
  CONCEPTS,
  CUSTOM_CARDS,
  GATE_META,
  TOTAL_WAVES,
  TRAVELER_SCENARIOS,
} from '../data/curriculum';
import { gameEvents } from '../events';
import type {
  CustomCardData,
  GameScreen,
  HudSnapshot,
  NormCategory,
  SaveData,
} from '../types';

interface GateVisual {
  category: NormCategory;
  container: Phaser.GameObjects.Container;
  glow: Phaser.GameObjects.Graphics;
  plate: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Image;
  titleText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
  keyBadge: Phaser.GameObjects.Text;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ActiveCard {
  data: CustomCardData;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  selectRing: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Image;
  regionText: Phaser.GameObjects.Text;
  titleText: Phaser.GameObjects.Text;
  descText: Phaser.GameObjects.Text;
  width: number;
  height: number;
  isDragging: boolean;
  isRewinding: boolean;
  beltX: number;
  beltY: number;
}

const CATEGORIES: NormCategory[] = ['folkways', 'mores', 'taboos'];

export class MainScene extends Phaser.Scene {
  private screen: GameScreen = 'title';
  private score = 0;
  private badges = 0;
  private wave = 1;
  private sortedInWave = 0;
  private rewindsUsed = 0;
  private stamps: string[] = [];
  private unlockedConcepts: string[] = [];
  private activeModal: HudSnapshot['activeModal'] = 'none';
  private isPaused = false;
  private tutorialStep = 0;

  private waveQueue: CustomCardData[] = [];
  private activeCards: ActiveCard[] = [];
  private selectedCardId: string | null = null;
  private spawnTimer = 0;
  private tickTimer = 0;
  private beltRewindTimer = 0;
  private pendingConceptAfterScenario: string | null = null;
  private pendingScenarioId: string | null = null;

  // Visual objects
  private bgImage!: Phaser.GameObjects.Image;
  private conveyorShadow!: Phaser.GameObjects.Graphics;
  private conveyorBelt!: Phaser.GameObjects.TileSprite;
  private conveyorRails!: Phaser.GameObjects.Graphics;
  private tutorialGuideGfx!: Phaser.GameObjects.Graphics;
  private tutorialBannerBg!: Phaser.GameObjects.Graphics;
  private tutorialBannerText!: Phaser.GameObjects.Text;
  private gates: Record<NormCategory, GateVisual> = {} as Record<NormCategory, GateVisual>;

  // Layout metrics
  private beltY = 260;
  private beltH = 156;
  private beltLeft = 24;
  private beltRight = 1256;
  private cardW = 216;
  private cardH = 124;

  // Save callback hook
  public onMilestoneSave?: (snapshot: HudSnapshot) => void;
  public initialSave?: SaveData;

  private boundKeyHandler?: (e: KeyboardEvent) => void;

  constructor() {
    super('MainScene');
  }

  init(): void {
    this.screen = 'title';
    this.score = 0;
    this.badges = 0;
    this.wave = 1;
    this.sortedInWave = 0;
    this.rewindsUsed = 0;
    this.stamps = [];
    this.unlockedConcepts = ['welcome'];
    this.activeModal = 'none';
    this.isPaused = false;
    this.tutorialStep = 0;
    this.waveQueue = [];
    this.activeCards = [];
    this.selectedCardId = null;
    this.spawnTimer = 0;
    this.tickTimer = 0;
    this.beltRewindTimer = 0;
    this.pendingConceptAfterScenario = null;
    this.pendingScenarioId = null;
  }

  preload(): void {
    this.load.image('desk_parchment', 'assets/backgrounds/desk_parchment.png');
    this.load.image('conveyor_tile', 'assets/sprites/conveyor_tile.png');
    this.load.image('mentor_portrait', 'assets/sprites/mentor_portrait.png');
    this.load.image('compass_badge', 'assets/sprites/compass_badge.png');
    this.load.image('passport_stamp', 'assets/sprites/passport_stamp.png');
    this.load.image('gate_folkways', 'assets/sprites/gate_folkways.png');
    this.load.image('gate_mores', 'assets/sprites/gate_mores.png');
    this.load.image('gate_taboos', 'assets/sprites/gate_taboos.png');
    this.load.image('icon_dining', 'assets/sprites/icon_dining.png');
    this.load.image('icon_greeting', 'assets/sprites/icon_greeting.png');
    this.load.image('icon_community', 'assets/sprites/icon_community.png');
    this.load.image('icon_sacred', 'assets/sprites/icon_sacred.png');
  }

  create(): void {
    // 1. Background desk parchment
    this.bgImage = this.add.image(0, 0, 'desk_parchment').setOrigin(0.5).setDepth(0);

    // 2. Conveyor shadow, TileSprite belt, and decorative brass rollers
    this.conveyorShadow = this.add.graphics().setDepth(2);
    this.conveyorBelt = this.add.tileSprite(0, 0, 800, 160, 'conveyor_tile').setOrigin(0.5).setDepth(3);
    this.conveyorRails = this.add.graphics().setDepth(4);

    // 3. Sorting Gates
    this.gates = {} as Record<NormCategory, GateVisual>;
    for (const cat of CATEGORIES) {
      this.gates[cat] = this.createGateVisual(cat);
    }

    // 4. Tutorial guide graphics & mentor hint strip
    this.tutorialGuideGfx = this.add.graphics().setDepth(15);
    this.tutorialBannerBg = this.add.graphics().setDepth(16);
    this.tutorialBannerText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaBody, sans-serif',
        fontSize: '15px',
        color: '#fffaf0',
        align: 'center',
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5)
      .setDepth(17)
      .setVisible(false);

    // 5. Layout for initial viewport
    this.layoutScene(this.scale.width, this.scale.height);

    // 6. Resize listener (cleaned up on shutdown)
    const onResize = (gameSize: Phaser.Structs.Size) => {
      if (!this.scene.isActive()) return;
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    // 7. Pointer drag handlers
    this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject) => {
      if (this.screen !== 'playing' || this.activeModal !== 'none') return;
      const card = this.activeCards.find((c) => c.container === go);
      if (!card || card.isRewinding) return;
      audio.unlockAndStartBgm();
      audio.playSfx('pickup');
      card.isDragging = true;
      this.selectedCardId = card.data.id;
      card.container.setDepth(40);
      this.tweens.add({ targets: card.container, scale: 1.06, duration: 90, ease: 'Quad.easeOut' });
      this.refreshSelectionRings();
    });

    this.input.on(
      'drag',
      (_pointer: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject, dragX: number, dragY: number) => {
        const card = this.activeCards.find((c) => c.container === go);
        if (!card || !card.isDragging) return;
        card.container.setPosition(dragX, dragY);
        this.highlightHoveredGate(dragX, dragY);
      }
    );

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject) => {
      const card = this.activeCards.find((c) => c.container === go);
      if (!card || !card.isDragging) return;
      card.isDragging = false;
      this.clearGateHighlights();

      const gate = this.findGateAt(card.container.x, card.container.y);
      if (gate) {
        this.evaluateSort(card, gate.category);
      } else {
        card.container.setDepth(20);
        this.tweens.add({
          targets: card.container,
          x: card.beltX,
          y: card.beltY,
          scale: 1,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    });

    // 8. Event bus bindings
    const onStart = () => this.startExpedition();
    const onRestart = () => this.restartExpedition();
    const onDismissConcept = () => this.handleDismissConcept();
    const onDismissRewind = () => this.handleDismissRewind();
    const onScenarioComplete = (scenarioId: string, stampTitle: string) =>
      this.handleScenarioComplete(scenarioId, stampTitle);
    const onToggleJournal = (open: boolean) => this.handleToggleJournal(open);
    const onSortShortcut = (cat: NormCategory) => this.sortActiveCard(cat);

    gameEvents.on('ui:start', onStart);
    gameEvents.on('ui:restart', onRestart);
    gameEvents.on('ui:dismiss-concept', onDismissConcept);
    gameEvents.on('ui:dismiss-rewind', onDismissRewind);
    gameEvents.on('ui:scenario-complete', onScenarioComplete);
    gameEvents.on('ui:toggle-journal', onToggleJournal);
    gameEvents.on('ui:sort-shortcut', onSortShortcut);

    // Keyboard shortcuts (1/2/3 to sort, M to mute, J for journal, Enter/Space to advance)
    this.boundKeyHandler = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'm') {
        audio.toggleMute();
        return;
      }
      if (this.screen === 'title' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.startExpedition();
        return;
      }
      if (this.screen !== 'playing') return;
      if (this.activeModal === 'none') {
        if (key === '1') this.sortActiveCard('folkways');
        else if (key === '2') this.sortActiveCard('mores');
        else if (key === '3') this.sortActiveCard('taboos');
        else if (key === 'j') gameEvents.emit('ui:toggle-journal', true);
      } else if (this.activeModal === 'concept' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.handleDismissConcept();
      } else if (this.activeModal === 'rewind' && (key === 'enter' || key === ' ')) {
        e.preventDefault();
        this.handleDismissRewind();
      } else if (this.activeModal === 'journal' && (key === 'escape' || key === 'j')) {
        gameEvents.emit('ui:toggle-journal', false);
      }
    };
    window.addEventListener('keydown', this.boundKeyHandler);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      gameEvents.off('ui:start', onStart);
      gameEvents.off('ui:restart', onRestart);
      gameEvents.off('ui:dismiss-concept', onDismissConcept);
      gameEvents.off('ui:dismiss-rewind', onDismissRewind);
      gameEvents.off('ui:scenario-complete', onScenarioComplete);
      gameEvents.off('ui:toggle-journal', onToggleJournal);
      gameEvents.off('ui:sort-shortcut', onSortShortcut);
      if (this.boundKeyHandler) {
        window.removeEventListener('keydown', this.boundKeyHandler);
      }
    });

    this.emitHud();
  }

  private createGateVisual(category: NormCategory): GateVisual {
    const meta = GATE_META[category];
    const container = this.add.container(0, 0).setDepth(10);
    const glow = this.add.graphics();
    const plate = this.add.graphics();
    const sprite = this.add.image(0, -14, meta.spriteKey).setOrigin(0.5);
    const titleText = this.add
      .text(0, 52, meta.title, {
        fontFamily: 'SpectralDisplay, Georgia, serif',
        fontSize: '19px',
        color: '#fffaf0',
        stroke: '#2b1a12',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    const subText = this.add
      .text(0, 73, meta.subtitle, {
        fontFamily: 'VarelaBody, sans-serif',
        fontSize: '12px',
        color: '#f6ecd7',
      })
      .setOrigin(0.5);
    const keyBadge = this.add
      .text(0, 0, meta.keyHint, {
        fontFamily: 'VarelaBody, sans-serif',
        fontSize: '13px',
        color: '#3b281e',
        backgroundColor: '#f6ecd7',
        padding: { left: 6, right: 6, top: 2, bottom: 2 },
      })
      .setOrigin(0.5);

    container.add([glow, plate, sprite, titleText, subText, keyBadge]);

    // Click / tap gate to sort currently selected (or leading) card
    container.setInteractive(new Phaser.Geom.Rectangle(-100, -90, 200, 180), Phaser.Geom.Rectangle.Contains);
    container.on('pointerdown', () => {
      if (this.screen !== 'playing' || this.activeModal !== 'none') return;
      audio.unlockAndStartBgm();
      this.sortActiveCard(category);
    });

    return {
      category,
      container,
      glow,
      plate,
      sprite,
      titleText,
      subText,
      keyBadge,
      x: 0,
      y: 0,
      w: 200,
      h: 170,
    };
  }

  private layoutScene(width: number, height: number): void {
    const isPortrait = height > width;
    const isCompactLandscape = height < 460;

    // 1. Cover background desk nicely
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);

    // 2. Conveyor band metrics
    const topSafe = isCompactLandscape ? 48 : isPortrait ? 78 : 66;
    const bottomSafe = isCompactLandscape ? 24 : 38;
    const usableH = Math.max(240, height - topSafe - bottomSafe);

    this.beltH = Phaser.Math.Clamp(Math.round(usableH * (isPortrait ? 0.25 : 0.28)), 108, 174);
    this.beltY = Math.round(topSafe + usableH * (isPortrait ? 0.34 : 0.33));
    this.beltLeft = Math.max(12, Math.round(width * 0.03));
    this.beltRight = width - this.beltLeft;
    const beltW = this.beltRight - this.beltLeft;

    this.conveyorBelt.setPosition(width / 2, this.beltY);
    this.conveyorBelt.setSize(beltW, this.beltH);
    const tileScale = this.beltH / 1024;
    this.conveyorBelt.setTileScale(tileScale, tileScale);

    this.conveyorShadow.clear();
    this.conveyorShadow.fillStyle(0x26160d, 0.38);
    this.conveyorShadow.fillRoundedRect(
      this.beltLeft - 6,
      this.beltY - this.beltH / 2 + 8,
      beltW + 12,
      this.beltH + 4,
      14
    );

    this.conveyorRails.clear();
    this.conveyorRails.lineStyle(4, 0x3b281e, 0.95);
    this.conveyorRails.strokeRoundedRect(
      this.beltLeft,
      this.beltY - this.beltH / 2,
      beltW,
      this.beltH,
      10
    );
    // Brass end rollers
    this.conveyorRails.fillStyle(0xd9a441, 1);
    this.conveyorRails.fillRoundedRect(this.beltLeft - 8, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);
    this.conveyorRails.fillRoundedRect(this.beltRight - 6, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);
    this.conveyorRails.lineStyle(2, 0x3b281e, 1);
    this.conveyorRails.strokeRoundedRect(this.beltLeft - 8, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);
    this.conveyorRails.strokeRoundedRect(this.beltRight - 6, this.beltY - this.beltH / 2 - 4, 14, this.beltH + 8, 6);

    // 3. Card dimensions scaled to belt
    this.cardH = Math.round(this.beltH * (isCompactLandscape ? 0.86 : 0.8));
    this.cardW = Phaser.Math.Clamp(
      Math.round(this.cardH * (isCompactLandscape ? 2.15 : isPortrait ? 1.55 : 1.74)),
      176,
      246
    );

    // Reposition active cards smoothly onto updated beltY
    for (const card of this.activeCards) {
      card.beltY = this.beltY;
      if (!card.isDragging) {
        card.container.y = this.beltY;
      }
    }

    // 4. Three sorting gates evenly spaced below the conveyor
    const gateAreaTop = this.beltY + this.beltH / 2 + (isCompactLandscape ? 10 : 20);
    const gateAreaBottom = height - bottomSafe - 6;
    const gateAreaH = Math.max(115, gateAreaBottom - gateAreaTop);
    const gateCenterY = Math.round(gateAreaTop + gateAreaH * 0.5);

    const sidePad = Math.max(12, Math.round(width * 0.04));
    const gap = isPortrait ? 10 : 22;
    const gateW = Math.min(265, Math.floor((width - sidePad * 2 - gap * 2) / 3));
    const gateH = Phaser.Math.Clamp(Math.round(gateAreaH * 0.92), 116, 210);
    const totalGatesW = gateW * 3 + gap * 2;
    const startX = Math.round((width - totalGatesW) / 2 + gateW / 2);

    const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;

    CATEGORIES.forEach((cat, idx) => {
      const g = this.gates[cat];
      const meta = GATE_META[cat];
      g.x = startX + idx * (gateW + gap);
      g.y = gateCenterY;
      g.w = gateW;
      g.h = gateH;
      g.container.setPosition(g.x, g.y);

      // Update interactive hit area
      if (g.container.input?.hitArea) {
        (g.container.input.hitArea as Phaser.Geom.Rectangle).setTo(-gateW / 2, -gateH / 2, gateW, gateH);
      }

      // Draw warm reception plate
      g.plate.clear();
      g.plate.fillStyle(0x2d1b12, 0.32);
      g.plate.fillRoundedRect(-gateW / 2 + 4, -gateH / 2 + 6, gateW, gateH, 16);
      g.plate.fillStyle(0xf6ecd7, 0.92);
      g.plate.fillRoundedRect(-gateW / 2, -gateH / 2, gateW, gateH, 16);
      g.plate.lineStyle(3, meta.color, 1);
      g.plate.strokeRoundedRect(-gateW / 2, -gateH / 2, gateW, gateH, 16);

      // Label banner bar at bottom of gate plate
      const bannerH = isCompactLandscape ? 38 : isPortrait ? 44 : 48;
      g.plate.fillStyle(meta.color, 0.96);
      g.plate.fillRoundedRect(-gateW / 2 + 4, gateH / 2 - bannerH - 4, gateW - 8, bannerH, 11);

      // Scale gate raster sprite uniformly inside upper bay
      const maxSpriteH = gateH - bannerH - 18;
      const maxSpriteW = gateW - 22;
      const tex = this.textures.get(meta.spriteKey).getSourceImage() as HTMLImageElement;
      const srcW = tex?.width || 256;
      const srcH = tex?.height || 256;
      // gate_taboos is 512x512 with wider tray; normalize visual fill
      const visualBoost = cat === 'taboos' ? 1.24 : 1.04;
      const scale = Math.min(maxSpriteW / srcW, maxSpriteH / srcH) * visualBoost;
      g.sprite.setScale(scale);
      g.sprite.setPosition(0, -bannerH / 2 - 2);

      // Text sizes
      const titleSize = isPortrait ? (gateW < 120 ? 13 : 15) : isCompactLandscape ? 14 : 18;
      const subSize = isPortrait ? 10 : isCompactLandscape ? 10 : 12;
      g.titleText
        .setFontSize(titleSize)
        .setPosition(0, gateH / 2 - bannerH + (isCompactLandscape ? 10 : 13));
      g.subText
        .setFontSize(subSize)
        .setPosition(0, gateH / 2 - (isCompactLandscape ? 12 : 14));

      g.keyBadge
        .setPosition(gateW / 2 - 18, -gateH / 2 + 16)
        .setVisible(!isCoarsePointer && gateW >= 130);
    });

    // 5. Tutorial banner placement above conveyor
    this.updateTutorialVisuals();
  }

  public startExpedition(): void {
    audio.unlockAndStartBgm();
    audio.playSfx('dialogue');
    this.screen = 'playing';
    this.score = 0;
    this.badges = 0;
    this.wave = 1;
    this.sortedInWave = 0;
    this.rewindsUsed = 0;
    this.stamps = [];
    this.unlockedConcepts = ['welcome'];
    this.tutorialStep = 0;
    this.clearActiveCards();
    this.loadWaveQueue(1);
    this.showConcept('welcome');
  }

  public restartExpedition(): void {
    this.startExpedition();
  }

  private loadWaveQueue(waveNum: number): void {
    this.wave = waveNum;
    this.sortedInWave = 0;
    this.waveQueue = CUSTOM_CARDS.filter((c) => c.wave === waveNum);
    this.spawnTimer = 0.25;
  }

  private showConcept(conceptId: string): void {
    const concept = CONCEPTS[conceptId];
    if (!concept) return;
    if (!this.unlockedConcepts.includes(conceptId)) {
      this.unlockedConcepts.push(conceptId);
    }
    this.activeModal = 'concept';
    audio.playSfx('dialogue');
    gameEvents.emit('modal:concept', concept);
    this.emitHud();
  }

  private handleDismissConcept(): void {
    if (this.activeModal !== 'concept') return;
    this.activeModal = 'none';
    audio.playSfx('pickup');

    if (this.pendingScenarioId) {
      const scenario = TRAVELER_SCENARIOS.find((s) => s.id === this.pendingScenarioId);
      this.pendingScenarioId = null;
      if (scenario) {
        this.activeModal = 'scenario';
        audio.playSfx('dialogue');
        gameEvents.emit('modal:scenario', scenario);
        this.emitHud();
        return;
      }
    }

    // Spawn first card immediately if belt is empty
    if (this.activeCards.length === 0 && this.waveQueue.length > 0) {
      this.spawnNextCard();
    }
    this.emitHud();
  }

  private handleDismissRewind(): void {
    if (this.activeModal !== 'rewind') return;
    this.activeModal = 'none';
    audio.playSfx('pickup');
    this.emitHud();
  }

  private handleToggleJournal(open: boolean): void {
    if (open && this.activeModal === 'none') {
      this.activeModal = 'journal';
      audio.playSfx('pickup');
      this.emitHud();
    } else if (!open && this.activeModal === 'journal') {
      this.activeModal = 'none';
      audio.playSfx('pickup');
      this.emitHud();
    }
  }

  private handleScenarioComplete(_scenarioId: string, stampTitle: string): void {
    if (!this.stamps.includes(stampTitle)) {
      this.stamps.push(stampTitle);
    }
    this.score += 250;
    this.badges += 1;
    this.activeModal = 'none';
    audio.playSfx('stamp');
    this.spawnCelebrationBurst(this.scale.width / 2, this.scale.height / 2, 'passport_stamp');

    this.onMilestoneSave?.(this.getSnapshot());

    if (this.wave < TOTAL_WAVES) {
      const nextWave = this.wave + 1;
      this.loadWaveQueue(nextWave);
      const conceptId = this.pendingConceptAfterScenario;
      this.pendingConceptAfterScenario = null;
      if (conceptId) {
        this.showConcept(conceptId);
      } else {
        this.emitHud();
      }
    } else {
      // Expedition Complete!
      this.screen = 'gameover';
      this.activeModal = 'victory';
      audio.playSfx('victory');
      const snap = this.getSnapshot();
      this.onMilestoneSave?.(snap);
      gameEvents.emit('modal:victory', snap);
      this.emitHud();
    }
  }

  private clearActiveCards(): void {
    for (const c of this.activeCards) {
      c.container.destroy();
    }
    this.activeCards = [];
    this.selectedCardId = null;
  }

  private spawnNextCard(): void {
    const data = this.waveQueue.shift();
    if (!data) return;

    const w = this.cardW;
    const h = this.cardH;
    const startX = this.beltLeft + w * 0.45;
    const startY = this.beltY;

    const container = this.add.container(startX, startY).setDepth(20);
    const selectRing = this.add.graphics();
    const bg = this.add.graphics();

    // Warm parchment card with walnut border
    bg.fillStyle(0x2b1a10, 0.28);
    bg.fillRoundedRect(-w / 2 + 3, -h / 2 + 5, w, h, 14);
    bg.fillStyle(0xfffaf0, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    bg.lineStyle(3, 0x3b281e, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);

    // Subtle inner antique gold trim
    bg.lineStyle(1.5, 0xd9a441, 0.65);
    bg.strokeRoundedRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 10);

    // Icon on left
    const iconSize = Math.min(72, Math.round(h * 0.62));
    const iconX = -w / 2 + iconSize * 0.56 + 10;
    const icon = this.add.image(iconX, 0, data.icon).setDisplaySize(iconSize, iconSize);

    // Text column on right
    const textLeft = iconX + iconSize * 0.5 + 10;
    const textWrapW = Math.max(82, w / 2 - textLeft - 10);

    const regionText = this.add
      .text(textLeft, -h / 2 + (h < 105 ? 10 : 14), data.region.toUpperCase(), {
        fontFamily: 'VarelaBody, sans-serif',
        fontSize: h < 105 ? '10px' : '11px',
        color: '#1e6f73',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0);

    const titleText = this.add
      .text(textLeft, -h / 2 + (h < 105 ? 24 : 30), data.title, {
        fontFamily: 'SpectralDisplay, Georgia, serif',
        fontSize: h < 105 ? '13px' : '15.5px',
        color: '#3b281e',
        wordWrap: { width: textWrapW },
      })
      .setOrigin(0, 0);

    const descY = Math.min(h / 2 - (h < 105 ? 28 : 34), titleText.y + titleText.height + 5);
    const descText = this.add
      .text(textLeft, descY, data.shortDesc, {
        fontFamily: 'VarelaBody, sans-serif',
        fontSize: h < 105 ? '10px' : '11.5px',
        color: '#6b4d3b',
        wordWrap: { width: textWrapW },
      })
      .setOrigin(0, 0);

    container.add([selectRing, bg, icon, regionText, titleText, descText]);
    container.setSize(w, h);
    container.setInteractive({ draggable: true, useHandCursor: true });

    container.on('pointerdown', () => {
      if (this.screen !== 'playing' || this.activeModal !== 'none') return;
      audio.unlockAndStartBgm();
      this.selectedCardId = data.id;
      this.refreshSelectionRings();
    });

    const card: ActiveCard = {
      data,
      container,
      bg,
      selectRing,
      icon,
      regionText,
      titleText,
      descText,
      width: w,
      height: h,
      isDragging: false,
      isRewinding: false,
      beltX: startX,
      beltY: startY,
    };

    this.activeCards.push(card);
    if (!this.selectedCardId) {
      this.selectedCardId = data.id;
    }

    // Pop-in entrance
    container.setScale(0.75);
    this.tweens.add({ targets: container, scale: 1, duration: 220, ease: 'Back.easeOut' });
    this.refreshSelectionRings();
    this.updateTutorialVisuals();
  }

  private refreshSelectionRings(): void {
    for (const card of this.activeCards) {
      card.selectRing.clear();
      if (card.data.id === this.selectedCardId) {
        card.selectRing.lineStyle(4, 0xd9a441, 0.95);
        card.selectRing.strokeRoundedRect(
          -card.width / 2 - 5,
          -card.height / 2 - 5,
          card.width + 10,
          card.height + 10,
          17
        );
      }
    }
  }

  private findGateAt(x: number, y: number): GateVisual | null {
    for (const cat of CATEGORIES) {
      const g = this.gates[cat];
      if (
        x >= g.x - g.w / 2 - 14 &&
        x <= g.x + g.w / 2 + 14 &&
        y >= g.y - g.h / 2 - 14 &&
        y <= g.y + g.h / 2 + 14
      ) {
        return g;
      }
    }
    return null;
  }

  private highlightHoveredGate(x: number, y: number): void {
    const hovered = this.findGateAt(x, y);
    for (const cat of CATEGORIES) {
      const g = this.gates[cat];
      g.glow.clear();
      if (hovered && hovered.category === cat) {
        g.glow.lineStyle(6, 0xd9a441, 0.95);
        g.glow.strokeRoundedRect(-g.w / 2 - 6, -g.h / 2 - 6, g.w + 12, g.h + 12, 20);
        g.container.setScale(1.04);
      } else {
        g.container.setScale(1);
      }
    }
  }

  private clearGateHighlights(): void {
    for (const cat of CATEGORIES) {
      const g = this.gates[cat];
      g.glow.clear();
      g.container.setScale(1);
    }
  }

  public sortActiveCard(category: NormCategory): boolean {
    if (this.screen !== 'playing' || this.activeModal !== 'none') return false;
    if (this.activeCards.length === 0) return false;

    let card = this.activeCards.find((c) => c.data.id === this.selectedCardId && !c.isRewinding);
    if (!card) {
      // Pick the furthest-right active card on the conveyor
      const eligible = this.activeCards.filter((c) => !c.isRewinding);
      if (eligible.length === 0) return false;
      eligible.sort((a, b) => b.beltX - a.beltX);
      card = eligible[0];
    }

    const gate = this.gates[category];
    card.isDragging = false;
    card.container.setDepth(40);
    this.tweens.add({
      targets: card.container,
      x: gate.x,
      y: gate.y - 12,
      scale: 0.85,
      duration: 160,
      ease: 'Quad.easeInOut',
      onComplete: () => {
        this.evaluateSort(card!, category);
      },
    });
    return true;
  }

  private evaluateSort(card: ActiveCard, chosenGate: NormCategory): void {
    if (!this.activeCards.includes(card)) return;
    const gate = this.gates[chosenGate];

    if (card.data.category === chosenGate) {
      // CORRECT SORT!
      audio.playSfx('correct');
      audio.playSfx('badge_spin', { volume: 0.6 });

      this.score += 100;
      this.badges += 1;
      this.sortedInWave += 1;
      if (card.data.isTutorial) {
        this.tutorialStep += 1;
      }

      // Remove card cleanly
      this.activeCards = this.activeCards.filter((c) => c !== card);
      card.container.destroy();

      if (this.selectedCardId === card.data.id) {
        this.selectedCardId = this.activeCards[0]?.data.id ?? null;
        this.refreshSelectionRings();
      }

      // Gate bounce & spinning glowing compass badge!
      this.tweens.add({
        targets: gate.container,
        scale: 1.09,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      this.spawnCelebrationBurst(gate.x, gate.y - 26, 'compass_badge');
      this.spawnFloatingText(gate.x, gate.y - 54, '+100 • Compass Badge!', '#fffaf0', GATE_META[chosenGate].hex);

      this.updateTutorialVisuals();
      this.checkWaveComplete();
      this.emitHud();
    } else {
      // GENTLE REWIND SAFETY NET!
      this.triggerGentleRewind(card, chosenGate);
    }
  }

  private triggerGentleRewind(card: ActiveCard, chosenGate: NormCategory | 'missed'): void {
    if (card.isRewinding) return;
    card.isRewinding = true;
    this.rewindsUsed += 1;
    this.beltRewindTimer = 0.55;
    audio.playSfx('rewind');

    const safeX = this.beltLeft + card.width * 0.55;
    card.beltX = safeX;
    card.beltY = this.beltY;
    card.container.setDepth(20);

    this.tweens.add({
      targets: card.container,
      x: safeX,
      y: this.beltY,
      scale: 1,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        card.isRewinding = false;
      },
    });

    this.selectedCardId = card.data.id;
    this.refreshSelectionRings();
    this.activeModal = 'rewind';
    gameEvents.emit('modal:rewind', { card: card.data, chosenGate });
    this.emitHud();
  }

  private checkWaveComplete(): void {
    if (this.waveQueue.length > 0 || this.activeCards.length > 0) {
      // Spawn next card sooner if belt is empty
      if (this.activeCards.length === 0 && this.waveQueue.length > 0) {
        this.spawnTimer = 0.25;
      }
      return;
    }

    // All cards in current wave sorted! Trigger traveler scenario.
    const scenario = TRAVELER_SCENARIOS.find((s) => s.afterWave === this.wave);
    if (!scenario) return;

    if (this.wave === 1) {
      this.pendingScenarioId = scenario.id;
      this.pendingConceptAfterScenario = 'sanctions';
      this.showConcept('relativism');
    } else if (this.wave === 2) {
      this.pendingConceptAfterScenario = 'socialization';
      this.activeModal = 'scenario';
      audio.playSfx('dialogue');
      gameEvents.emit('modal:scenario', scenario);
      this.emitHud();
    } else {
      this.pendingConceptAfterScenario = null;
      this.activeModal = 'scenario';
      audio.playSfx('dialogue');
      gameEvents.emit('modal:scenario', scenario);
      this.emitHud();
    }
  }

  private spawnCelebrationBurst(x: number, y: number, textureKey: string): void {
    // Spinning, glowing Cultural-Compass Badge or Passport Stamp
    const glowRing = this.add.circle(x, y, 42, 0xf7d274, 0.55).setDepth(48);
    this.tweens.add({
      targets: glowRing,
      scale: 2.1,
      alpha: 0,
      duration: 680,
      ease: 'Cubic.easeOut',
      onComplete: () => glowRing.destroy(),
    });

    const badge = this.add.image(x, y, textureKey).setDisplaySize(78, 78).setDepth(50).setScale(0.25);
    this.tweens.add({
      targets: badge,
      scale: 0.44,
      angle: 360,
      y: y - 34,
      duration: 620,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: badge,
          alpha: 0,
          y: y - 62,
          duration: 360,
          onComplete: () => badge.destroy(),
        });
      },
    });

    // Warm confetti dots
    const colors = [0xd9a441, 0x1e6f73, 0xc85a32, 0xfffaf0];
    for (let i = 0; i < 12; i++) {
      const ang = (Math.PI * 2 * i) / 12;
      const dist = Phaser.Math.Between(36, 78);
      const dot = this.add.circle(x, y, Phaser.Math.Between(3, 6), colors[i % colors.length], 1).setDepth(49);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 14,
        alpha: 0,
        scale: 0.2,
        duration: 560,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string, bgColor: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'VarelaBody, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        backgroundColor: bgColor,
        padding: { left: 10, right: 10, top: 4, bottom: 4 },
      })
      .setOrigin(0.5)
      .setDepth(55);

    this.tweens.add({
      targets: txt,
      y: y - 42,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private updateTutorialVisuals(): void {
    this.tutorialGuideGfx.clear();
    this.tutorialBannerBg.clear();

    const tutCard = this.activeCards.find((c) => c.data.isTutorial);
    if (!tutCard || this.screen !== 'playing' || this.activeModal !== 'none') {
      this.tutorialBannerText.setVisible(false);
      return;
    }

    const hint = tutCard.data.tutorialHint ?? '';
    const w = this.scale.width;
    const isCompact = this.scale.height < 460;
    const bannerW = Math.min(680, w - 28);
    const bannerY = Math.max(isCompact ? 54 : 74, this.beltY - this.beltH / 2 - (isCompact ? 20 : 28));

    this.tutorialBannerText
      .setFontSize(isCompact ? '12px' : '14px')
      .setWordWrapWidth(bannerW - 26)
      .setText(hint)
      .setPosition(w / 2, bannerY)
      .setVisible(true);

    const bH = Math.max(30, this.tutorialBannerText.height + 12);
    this.tutorialBannerBg.fillStyle(0x2b1d15, 0.9);
    this.tutorialBannerBg.fillRoundedRect(w / 2 - bannerW / 2, bannerY - bH / 2, bannerW, bH, 12);
    this.tutorialBannerBg.lineStyle(2, 0xd9a441, 0.95);
    this.tutorialBannerBg.strokeRoundedRect(w / 2 - bannerW / 2, bannerY - bH / 2, bannerW, bH, 12);

    // Highlight target gate with pulsing golden halo & guide line
    const targetGate = this.gates[tutCard.data.category];
    const pulse = 0.65 + 0.35 * Math.sin(this.time.now * 0.006);
    this.tutorialGuideGfx.lineStyle(5, 0xf2c14e, pulse);
    this.tutorialGuideGfx.strokeRoundedRect(
      targetGate.x - targetGate.w / 2 - 7,
      targetGate.y - targetGate.h / 2 - 7,
      targetGate.w + 14,
      targetGate.h + 14,
      20
    );

    // Subtle guiding line from card to target gate
    this.tutorialGuideGfx.lineStyle(3, 0xf2c14e, 0.72 * pulse);
    this.tutorialGuideGfx.beginPath();
    this.tutorialGuideGfx.moveTo(tutCard.container.x, tutCard.container.y + tutCard.height / 2);
    this.tutorialGuideGfx.lineTo(targetGate.x, targetGate.y - targetGate.h / 2 - 8);
    this.tutorialGuideGfx.strokePath();
  }

  public stepSimulation(dtSec: number): void {
    if (this.isPaused) return;

    // Gentle ambient conveyor motion on Title screen
    if (this.screen === 'title') {
      this.conveyorBelt.tilePositionX -= 28 * dtSec;
      return;
    }

    if (this.screen !== 'playing') return;

    // Brief visual rewind animation on belt
    if (this.beltRewindTimer > 0) {
      this.beltRewindTimer = Math.max(0, this.beltRewindTimer - dtSec);
      this.conveyorBelt.tilePositionX += 110 * dtSec;
    }

    if (this.activeModal !== 'none') return;

    // Tutorial card gently pauses near center so students can read without stress
    const hasTutorialCard = this.activeCards.some((c) => c.data.isTutorial);
    const centerStopX = this.scale.width * 0.5;
    const baseSpeed = this.wave === 1 ? 48 : this.wave === 2 ? 62 : 76;

    let anyMoving = false;
    for (const card of this.activeCards) {
      if (card.isDragging || card.isRewinding) continue;

      if (card.data.isTutorial && card.beltX >= centerStopX) {
        // Hold gently at center during guided tutorial
        continue;
      }

      card.beltX += baseSpeed * dtSec;
      card.container.x = card.beltX;
      card.container.y = card.beltY;
      anyMoving = true;

      // Reached end of conveyor without being sorted -> gentle rewind!
      if (card.beltX + card.width * 0.42 >= this.beltRight) {
        this.triggerGentleRewind(card, 'missed');
        return;
      }
    }

    if (anyMoving) {
      this.conveyorBelt.tilePositionX -= baseSpeed * dtSec;
      this.tickTimer += dtSec;
      if (this.tickTimer >= 1.15) {
        this.tickTimer = 0;
        audio.playSfx('tick', { volume: 0.25 });
      }
    }

    // Spawn next card when spacing allows (never spawn a second card during guided tutorial)
    if (this.waveQueue.length > 0 && !hasTutorialCard) {
      const maxConcurrent = this.wave === 1 ? 1 : 2;
      if (this.activeCards.length < maxConcurrent) {
        const leftmost = this.activeCards.reduce(
          (minX, c) => Math.min(minX, c.beltX),
          Number.POSITIVE_INFINITY
        );
        const minGap = this.cardW + 76;
        if (this.activeCards.length === 0 || leftmost - this.beltLeft > minGap) {
          this.spawnTimer -= dtSec;
          if (this.spawnTimer <= 0) {
            this.spawnNextCard();
            this.spawnTimer = this.wave === 2 ? 2.4 : 1.9;
          }
        }
      }
    }

    if (hasTutorialCard) {
      this.updateTutorialVisuals();
    }
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dtSec);
  }

  public getSnapshot(): HudSnapshot {
    const totalInWave = CUSTOM_CARDS.filter((c) => c.wave === this.wave).length;
    return {
      screen: this.screen,
      score: this.score,
      badges: this.badges,
      wave: this.wave,
      totalWaves: TOTAL_WAVES,
      sortedInWave: this.sortedInWave,
      totalInWave,
      stamps: [...this.stamps],
      rewindsUsed: this.rewindsUsed,
      unlockedConcepts: [...this.unlockedConcepts],
      isPaused: this.isPaused,
      activeModal: this.activeModal,
      tutorialStep: this.tutorialStep,
    };
  }

  public getActiveCardId(): string | null {
    return this.activeCards[0]?.data.id ?? null;
  }

  public getSelectedCardId(): string | null {
    return this.selectedCardId;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.emitHud();
  }

  public advanceActiveModal(): void {
    if (this.activeModal === 'concept') this.handleDismissConcept();
    else if (this.activeModal === 'rewind') this.handleDismissRewind();
    else if (this.activeModal === 'journal') this.handleToggleJournal(false);
  }

  private emitHud(): void {
    gameEvents.emit('hud:update', this.getSnapshot());
  }
}
