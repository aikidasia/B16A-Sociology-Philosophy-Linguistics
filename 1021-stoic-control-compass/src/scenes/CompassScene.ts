import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import {
  buildSessionDeck,
  CONCEPT_GUIDES,
  TUTORIAL_SAMPLE_ITEM,
} from '../data/stressors';
import { sound } from '../audio';
import { attachAutoSave, loadProfile, saveProfile } from '../storage';
import type {
  ConceptGuide,
  ConceptId,
  ControlSide,
  GameStateSnapshot,
  HudSnapshot,
  PracticeTier,
  SaveData,
  SessionSummaryData,
  StressorItem,
} from '../types';

export interface SceneEvents {
  ready: [SaveData];
  hud: [HudSnapshot];
  title: [boolean];
  concept: [ConceptGuide];
  conceptClose: [];
  tutorialLive: [string | null];
  hint: [string, string];
  summary: [SessionSummaryData];
}

interface ActiveCard {
  item: StressorItem;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Graphics;
  catText: Phaser.GameObjects.Text;
  bodyText: Phaser.GameObjects.Text;
  progress: number; // 0..1 along conveyor
  laneOffset: number;
  dragging: boolean;
  hadMistake: boolean;
  isTutorialCard?: boolean;
  wobbleTime: number;
}

interface LayoutMetrics {
  w: number;
  h: number;
  isPortrait: boolean;
  centerX: number;
  centerY: number;
  compassScale: number;
  insideX: number;
  insideY: number;
  outsideX: number;
  outsideY: number;
  ringRadius: number;
  conveyorStartY: number;
  conveyorEndY: number;
  conveyorX: number;
  cardScale: number;
}

export class CompassScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<SceneEvents>();

  private profile: SaveData = {
    schemaVersion: 1,
    advancedUnlocked: false,
    tutorialCompleted: false,
    seenConcepts: [],
    totalCalmTokens: 0,
    bestStreak: 0,
    perfectSessions: 0,
    sessionsCompleted: 0,
  };

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private tier: PracticeTier = 'foundations';
  private deck: StressorItem[] = [];
  private deckIndex = 0;
  private sessionTotal = 12;
  private sortedCount = 0;
  private mistakes = 0;
  private streak = 0;
  private sessionBestStreak = 0;
  private calmEnergy = 0;
  private calmTokens = 0;

  private focusSparkRemaining = 0;
  private calmBreezeRemaining = 0;
  private nextBreezeStreakThreshold = 4;

  // Tutorial & Concept modal state
  private tutorialStep = 0; // 0=none, 1=intro modal, 2=live drag card, 3=flow modal
  private modalPaused = false;
  private activeConceptId: ConceptId | null = null;
  private pendingSummary: SessionSummaryData | null = null;
  private collectedActionTips: string[] = [];

  private spawnTimer = 0;
  private elapsedTime = 0;
  private needleTargetAngle = 0;
  private needleFlashAlpha = 0;
  private gamepadCooldown = 0;

  private layout!: LayoutMetrics;

  // Display objects
  private marbleBg!: Phaser.GameObjects.TileSprite;
  private conveyorGfx!: Phaser.GameObjects.Graphics;
  private breezeGfx!: Phaser.GameObjects.Graphics;
  private pulseGfx!: Phaser.GameObjects.Graphics;
  private guideArrowGfx!: Phaser.GameObjects.Graphics;

  private compassRose!: Phaser.GameObjects.Image;
  private compassNeedle!: Phaser.GameObjects.Image;
  private insideRingImg!: Phaser.GameObjects.Image;
  private outsideRingImg!: Phaser.GameObjects.Image;
  private insideRingGlow!: Phaser.GameObjects.Arc;
  private outsideRingGlow!: Phaser.GameObjects.Arc;

  private insideLabelContainer!: Phaser.GameObjects.Container;
  private outsideLabelContainer!: Phaser.GameObjects.Container;

  private cards: ActiveCard[] = [];
  private pulses: Array<{ x: number; y: number; radius: number; maxRadius: number; alpha: number; color: number }> = [];
  private breezePhase = 0;

  private unsubscribeAutoSave?: () => void;
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private keyLeft?: Phaser.Input.Keyboard.Key;
  private keyRight?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'CompassScene' });
  }

  init(): void {
    this.screen = 'title';
    this.modalPaused = false;
    this.tutorialStep = 0;
    this.activeConceptId = null;
    this.pendingSummary = null;
    this.cards = [];
    this.pulses = [];
  }

  preload(): void {
    this.load.image('marble_table', 'assets/backgrounds/marble_table.png');
    this.load.image('compass_rose', 'assets/sprites/compass_rose.png');
    this.load.image('compass_needle', 'assets/sprites/compass_needle.png');
    this.load.image('ring_inside', 'assets/sprites/ring_inside.png');
    this.load.image('ring_outside', 'assets/sprites/ring_outside.png');
    this.load.image('stressor_note', 'assets/sprites/stressor_note.png');
    this.load.image('calm_token', 'assets/sprites/calm_token.png');
  }

  create(): void {
    // Enable seamless hardware repeat on marble backdrop
    const marbleTex = this.textures.get('marble_table');
    if (marbleTex?.source?.[0]?.glTexture) {
      const gl = (this.game.renderer as Phaser.Renderer.WebGL.WebGLRenderer)?.gl;
      if (gl) {
        const glTex = marbleTex.source[0].glTexture;
        glTex.wrapS = Phaser.Textures.WrapMode.REPEAT;
        glTex.wrapT = Phaser.Textures.WrapMode.REPEAT;
      }
    }

    this.createParticleTexture();

    const w = this.scale.width;
    const h = this.scale.height;

    this.marbleBg = this.add.tileSprite(0, 0, w, h, 'marble_table').setOrigin(0, 0).setDepth(0);
    this.marbleBg.setAlpha(0.92);

    this.conveyorGfx = this.add.graphics().setDepth(2);
    this.pulseGfx = this.add.graphics().setDepth(4);

    this.compassRose = this.add.image(w / 2, h / 2, 'compass_rose').setDepth(3).setAlpha(0.62);
    this.compassNeedle = this.add.image(w / 2, h / 2, 'compass_needle').setDepth(5).setAlpha(0.85);

    this.insideRingGlow = this.add.circle(0, 0, 100, 0x76a687, 0.08).setDepth(3);
    this.outsideRingGlow = this.add.circle(0, 0, 100, 0x7b93a6, 0.08).setDepth(3);

    this.insideRingImg = this.add.image(0, 0, 'ring_inside').setDepth(6);
    this.outsideRingImg = this.add.image(0, 0, 'ring_outside').setDepth(6);

    this.insideLabelContainer = this.createRingLabel('INSIDE CONTROL', 'My choices & effort', '#2f5241', '#eaf3ec');
    this.outsideLabelContainer = this.createRingLabel('OUTSIDE CONTROL', 'Weather, others, past', '#334652', '#e8eef2');

    this.breezeGfx = this.add.graphics().setDepth(14);
    this.guideArrowGfx = this.add.graphics().setDepth(15);

    this.applyLayout(w, h);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.bindInputHandlers();

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      this.unsubscribeAutoSave?.();
    });

    // Hydrate saved progression asynchronously
    void loadProfile().then((loaded) => {
      this.profile = loaded;
      this.unsubscribeAutoSave = attachAutoSave(() => this.profile);
      this.bus.emit('ready', this.profile);
      if (this.screen === 'title') {
        this.bus.emit('title', this.profile.advancedUnlocked);
      }
    });
  }

  private createParticleTexture(): void {
    if (this.textures.exists('soft_spark')) return;
    const canvasTex = this.textures.createCanvas('soft_spark', 32, 32);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255,252,240,1)');
    grad.addColorStop(0.5, 'rgba(184,214,192,0.75)');
    grad.addColorStop(1, 'rgba(184,214,192,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    canvasTex.refresh();
  }

  private createRingLabel(title: string, sub: string, color: string, pillBg: string): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0).setDepth(7);
    const bg = this.add.graphics();
    bg.fillStyle(Phaser.Display.Color.HexStringToColor(pillBg).color, 0.92);
    bg.lineStyle(1.5, 0xb8954e, 0.72);
    bg.fillRoundedRect(-96, -24, 192, 48, 22);
    bg.strokeRoundedRect(-96, -24, 192, 48, 22);

    const t1 = this.add
      .text(0, -8, title, {
        fontFamily: 'Spectral, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5);

    const t2 = this.add
      .text(0, 11, sub, {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: '12px',
        color: '#4e5d56',
      })
      .setOrigin(0.5);

    container.add([bg, t1, t2]);
    return container;
  }

  private computeLayout(w: number, h: number): LayoutMetrics {
    const isPortrait = w < h * 0.98;
    const topSafe = isPortrait ? 116 : 92;
    const bottomSafe = isPortrait ? 26 : 30;
    const playH = Math.max(240, h - topSafe - bottomSafe);
    const centerX = w / 2;

    if (!isPortrait) {
      const ringRadius = Phaser.Math.Clamp(Math.min(w * 0.145, playH * 0.30), 74, 138);
      const centerY = topSafe + playH * 0.50;
      const sideOffset = Phaser.Math.Clamp(w * 0.32, ringRadius + 120, Math.max(ringRadius + 120, w * 0.35));
      const compassScale = Phaser.Math.Clamp(Math.min(w, playH) / 680, 0.42, 0.88);
      const cardScale = Phaser.Math.Clamp(Math.min(w / 1180, playH / 640), 0.50, 0.78);
      return {
        w,
        h,
        isPortrait: false,
        centerX,
        centerY,
        compassScale,
        insideX: Math.max(ringRadius + 24, centerX - sideOffset),
        insideY: centerY,
        outsideX: Math.min(w - ringRadius - 24, centerX + sideOffset),
        outsideY: centerY,
        ringRadius,
        conveyorStartY: topSafe + 28,
        conveyorEndY: h - bottomSafe - 24,
        conveyorX: centerX,
        cardScale,
      };
    }

    // Portrait layout: conveyor in upper-middle, Inside & Outside rings side by side in lower half
    const ringRadius = Phaser.Math.Clamp(Math.min(w * 0.215, playH * 0.165), 62, 102);
    const ringsY = h - bottomSafe - ringRadius - 36;
    const centerY = topSafe + (ringsY - ringRadius - topSafe) * 0.52;
    const compassScale = Phaser.Math.Clamp(w / 640, 0.42, 0.68);
    const cardScale = Phaser.Math.Clamp(w / 560, 0.54, 0.74);

    return {
      w,
      h,
      isPortrait: true,
      centerX,
      centerY,
      compassScale,
      insideX: w * 0.27,
      insideY: ringsY,
      outsideX: w * 0.73,
      outsideY: ringsY,
      ringRadius,
      conveyorStartY: topSafe + 24,
      conveyorEndY: Math.max(topSafe + 150, ringsY - ringRadius - 42),
      conveyorX: centerX,
      cardScale,
    };
  }

  private applyLayout(w: number, h: number): void {
    this.layout = this.computeLayout(w, h);
    const L = this.layout;

    this.marbleBg.setSize(w, h);

    this.compassRose.setPosition(L.centerX, L.centerY).setScale(L.compassScale);
    this.compassNeedle.setPosition(L.centerX, L.centerY).setScale(L.compassScale * 1.12);

    // ring_inside / ring_outside have opaque body 384x384 inside 512x512
    const ringScale = (L.ringRadius * 2) / 384;
    this.insideRingImg.setPosition(L.insideX, L.insideY).setScale(ringScale);
    this.outsideRingImg.setPosition(L.outsideX, L.outsideY).setScale(ringScale);

    this.insideRingGlow.setPosition(L.insideX, L.insideY).setRadius(L.ringRadius * 0.92);
    this.outsideRingGlow.setPosition(L.outsideX, L.outsideY).setRadius(L.ringRadius * 0.92);

    const labelOffsetY = L.ringRadius + 24;
    const labelScale = L.isPortrait ? 0.84 : 0.96;
    this.insideLabelContainer.setPosition(L.insideX, Math.min(h - 32, L.insideY + labelOffsetY)).setScale(labelScale);
    this.outsideLabelContainer.setPosition(L.outsideX, Math.min(h - 32, L.outsideY + labelOffsetY)).setScale(labelScale);

    this.drawConveyorTrack();

    // Reposition active non-dragged cards smoothly
    for (const card of this.cards) {
      card.container.setScale(card.dragging ? L.cardScale * 1.07 : L.cardScale);
      if (!card.dragging) {
        const pos = this.getCardTrackPos(card);
        card.container.setPosition(pos.x, pos.y);
      }
    }
  }

  private drawConveyorTrack(): void {
    const L = this.layout;
    const g = this.conveyorGfx;
    g.clear();

    const trackW = L.isPortrait ? Math.min(L.w * 0.72, 260) : Math.min(L.w * 0.26, 265);
    const x0 = L.conveyorX - trackW / 2;
    const y0 = L.conveyorStartY;
    const trackH = Math.max(120, L.conveyorEndY - L.conveyorStartY);

    // Soft marble recessed conveyor ribbon
    g.fillStyle(0xebe5d7, 0.45);
    g.fillRoundedRect(x0, y0, trackW, trackH, 24);
    g.lineStyle(1.5, 0xb8954e, 0.35);
    g.strokeRoundedRect(x0, y0, trackW, trackH, 24);

    // Subtle chevron flow markers
    g.lineStyle(1.5, 0x6f8f7a, 0.28);
    const steps = 4;
    for (let i = 1; i <= steps; i++) {
      const cy = y0 + (trackH / (steps + 1)) * i;
      g.beginPath();
      g.moveTo(L.conveyorX - 18, cy - 6);
      g.lineTo(L.conveyorX, cy + 6);
      g.lineTo(L.conveyorX + 18, cy - 6);
      g.strokePath();
    }
  }

  private bindInputHandlers(): void {
    this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject) => {
      const card = this.cards.find((c) => c.container === go);
      if (!card || this.modalPaused) return;
      sound.unlockAndStartBgm();
      sound.playSfx('pickup');
      card.dragging = true;
      card.container.setDepth(40);
      this.tweens.add({
        targets: card.container,
        scale: this.layout.cardScale * 1.07,
        angle: 0,
        duration: 110,
        ease: 'Quad.easeOut',
      });
    });

    this.input.on('drag', (_pointer: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject, dragX: number, dragY: number) => {
      const card = this.cards.find((c) => c.container === go);
      if (!card || !card.dragging) return;
      card.container.setPosition(dragX, dragY);
      this.updateRingHoverHighlight(dragX, dragY);
    });

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject) => {
      const card = this.cards.find((c) => c.container === go);
      if (!card) return;
      card.dragging = false;
      this.resetRingHoverHighlight();

      const droppedSide = this.detectDropSide(card.container.x, card.container.y);
      if (droppedSide) {
        this.evaluateCardSort(card, droppedSide);
      } else {
        card.container.setDepth(20);
        const pos = this.getCardTrackPos(card);
        this.tweens.add({
          targets: card.container,
          x: pos.x,
          y: pos.y,
          scale: this.layout.cardScale,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    });

    if (this.input.keyboard) {
      this.keyLeft = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.keyRight = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    }
  }

  private detectDropSide(x: number, y: number): ControlSide | null {
    const L = this.layout;
    const distInside = Phaser.Math.Distance.Between(x, y, L.insideX, L.insideY);
    const distOutside = Phaser.Math.Distance.Between(x, y, L.outsideX, L.outsideY);
    const snapDist = L.ringRadius * 1.32;

    if (distInside <= snapDist && distInside < distOutside) return 'inside';
    if (distOutside <= snapDist && distOutside < distInside) return 'outside';

    // Also allow generous side-zone drops in landscape
    if (!L.isPortrait) {
      if (x < L.insideX + L.ringRadius * 0.6) return 'inside';
      if (x > L.outsideX - L.ringRadius * 0.6) return 'outside';
    } else if (y > L.insideY - L.ringRadius * 0.9) {
      return x < L.centerX ? 'inside' : 'outside';
    }
    return null;
  }

  private updateRingHoverHighlight(x: number, y: number): void {
    const side = this.detectDropSide(x, y);
    this.insideRingGlow.setFillStyle(0x6da683, side === 'inside' ? 0.28 : 0.08);
    this.outsideRingGlow.setFillStyle(0x6e8fa6, side === 'outside' ? 0.28 : 0.08);
    const baseScale = (this.layout.ringRadius * 2) / 384;
    this.insideRingImg.setScale(side === 'inside' ? baseScale * 1.06 : baseScale);
    this.outsideRingImg.setScale(side === 'outside' ? baseScale * 1.06 : baseScale);
  }

  private resetRingHoverHighlight(): void {
    this.insideRingGlow.setFillStyle(0x76a687, 0.08);
    this.outsideRingGlow.setFillStyle(0x7b93a6, 0.08);
    const baseScale = (this.layout.ringRadius * 2) / 384;
    this.insideRingImg.setScale(baseScale);
    this.outsideRingImg.setScale(baseScale);
  }

  // ===================== PUBLIC SESSION FLOW =====================

  public startSession(tier: PracticeTier = 'foundations', forceSkipTutorial = false): void {
    sound.unlockAndStartBgm();
    this.tier = tier === 'advanced' && this.profile.advancedUnlocked ? 'advanced' : 'foundations';
    this.clearAllCards();

    this.deck = buildSessionDeck(this.tier);
    this.deckIndex = 0;
    this.sessionTotal = this.deck.length;
    this.sortedCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.sessionBestStreak = 0;
    this.calmEnergy = 0;
    this.calmTokens = 0;
    this.focusSparkRemaining = 0;
    this.calmBreezeRemaining = 0;
    this.nextBreezeStreakThreshold = 4;
    this.collectedActionTips = [];
    this.pendingSummary = null;
    this.spawnTimer = 0.2;
    this.screen = 'playing';

    this.emitHud();

    if (!forceSkipTutorial && !this.profile.tutorialCompleted) {
      this.tutorialStep = 1;
      this.openConceptModal('tutorial_intro');
    } else {
      this.tutorialStep = 0;
      this.modalPaused = false;
      this.spawnNextCard();
    }
  }

  public showTitleScreen(): void {
    this.clearAllCards();
    this.screen = 'title';
    this.modalPaused = false;
    this.tutorialStep = 0;
    this.activeConceptId = null;
    this.guideArrowGfx.clear();
    this.bus.emit('tutorialLive', null);
    this.bus.emit('title', this.profile.advancedUnlocked);
  }

  public openHelpModal(): void {
    if (this.screen !== 'playing') return;
    this.openConceptModal('tutorial_intro');
  }

  public openConceptModal(id: ConceptId): void {
    this.activeConceptId = id;
    this.modalPaused = true;
    this.bus.emit('concept', CONCEPT_GUIDES[id]);
  }

  public handleConceptPrimary(): void {
    const id = this.activeConceptId;
    this.activeConceptId = null;
    this.bus.emit('conceptClose');

    if (id === 'tutorial_intro' && this.tutorialStep === 1) {
      this.tutorialStep = 2;
      this.modalPaused = false;
      this.spawnTutorialCard();
      this.bus.emit(
        'tutorialLive',
        '<strong>Step 2 of 3 · Try It!</strong> Drag this note into the <strong>Inside Control</strong> ring (or press ←).',
      );
      return;
    }

    if (id === 'tutorial_flow' && this.tutorialStep === 3) {
      this.tutorialStep = 0;
      this.profile.tutorialCompleted = true;
      void saveProfile(this.profile);
      this.modalPaused = false;
      this.spawnTimer = 0.15;
      this.spawnNextCard();
      return;
    }

    if (id === 'advanced_tier' && this.pendingSummary) {
      const summary = this.pendingSummary;
      this.pendingSummary = null;
      this.bus.emit('summary', summary);
      return;
    }

    this.modalPaused = false;
  }

  public skipTutorial(): void {
    this.activeConceptId = null;
    this.tutorialStep = 0;
    this.modalPaused = false;
    this.profile.tutorialCompleted = true;
    void saveProfile(this.profile);
    this.guideArrowGfx.clear();
    this.bus.emit('conceptClose');
    this.bus.emit('tutorialLive', null);
    this.clearAllCards();
    if (this.screen === 'playing') {
      this.spawnNextCard();
    }
  }

  public sortFrontCard(side: ControlSide): boolean {
    if (this.screen !== 'playing' || this.modalPaused) return false;
    const candidate = this.cards
      .filter((c) => !c.dragging)
      .sort((a, b) => b.progress - a.progress)[0];
    if (!candidate) return false;
    sound.unlockAndStartBgm();
    this.evaluateCardSort(candidate, side);
    return true;
  }

  // ===================== CARD SPAWNING & EVALUATION =====================

  private spawnTutorialCard(): void {
    this.clearAllCards();
    const card = this.createCardObject(TUTORIAL_SAMPLE_ITEM, 0.45, true);
    this.cards.push(card);
  }

  private spawnNextCard(): void {
    if (this.deckIndex >= this.deck.length) return;
    if (this.cards.length >= 3) return;
    // Prevent overlapping cards near the top of the conveyor
    if (this.cards.some((c) => !c.dragging && c.progress < 0.36)) return;
    const item = this.deck[this.deckIndex++];
    const card = this.createCardObject(item, 0.02, false);
    this.cards.push(card);
    this.spawnTimer = this.focusSparkRemaining > 0 ? 1.85 : this.tier === 'advanced' ? 2.55 : 2.95;
  }

  private createCardObject(item: StressorItem, startProgress: number, isTutorialCard: boolean): ActiveCard {
    const L = this.layout;
    const container = this.add.container(L.conveyorX, L.conveyorStartY).setDepth(20);

    const glow = this.add.graphics();
    const bg = this.add.image(0, 0, 'stressor_note').setOrigin(0.5);

    const catText = this.add
      .text(0, -68, item.category.toUpperCase(), {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: '15px',
        color: '#5b7e6b',
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    const bodyText = this.add
      .text(0, 8, item.text, {
        fontFamily: 'Spectral, serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#25312c',
        align: 'center',
        wordWrap: { width: 326, useAdvancedWrap: true },
        lineSpacing: 4,
      })
      .setOrigin(0.5);

    container.add([glow, bg, catText, bodyText]);
    container.setScale(L.cardScale);

    // Hitbox sized to plaque body (384x213 centered inside 512x256)
    container.setSize(384, 213);
    container.setInteractive({ useHandCursor: true, draggable: true });

    const laneOffset = isTutorialCard ? 0 : Phaser.Math.FloatBetween(-16, 16);
    const card: ActiveCard = {
      item,
      container,
      bg,
      glow,
      catText,
      bodyText,
      progress: startProgress,
      laneOffset,
      dragging: false,
      hadMistake: false,
      isTutorialCard,
      wobbleTime: 0,
    };

    const pos = this.getCardTrackPos(card);
    container.setPosition(pos.x, pos.y);

    // Gentle entrance fade-in
    container.setAlpha(0);
    this.tweens.add({
      targets: container,
      alpha: 1,
      duration: 240,
      ease: 'Quad.easeOut',
    });

    return card;
  }

  private getCardTrackPos(card: ActiveCard): { x: number; y: number } {
    const L = this.layout;
    const y = Phaser.Math.Linear(L.conveyorStartY + 46, L.conveyorEndY - 46, card.progress);

    // During Calm Breeze, matching cards gently drift toward their matching ring side!
    let breezeShift = 0;
    if (this.calmBreezeRemaining > 0 && !card.isTutorialCard) {
      const maxShift = L.isPortrait ? L.w * 0.14 : Math.min(95, L.w * 0.085);
      breezeShift = card.item.side === 'inside' ? -maxShift : maxShift;
    }

    const x = L.conveyorX + card.laneOffset + breezeShift;
    return { x, y };
  }

  private evaluateCardSort(card: ActiveCard, chosenSide: ControlSide): void {
    const isCorrect = card.item.side === chosenSide;
    const ringX = chosenSide === 'inside' ? this.layout.insideX : this.layout.outsideX;
    const ringY = chosenSide === 'inside' ? this.layout.insideY : this.layout.outsideY;

    if (isCorrect) {
      // Remove from active list immediately
      this.cards = this.cards.filter((c) => c !== card);
      card.container.disableInteractive();

      // Compass Pulse & audio
      sound.playSfx('correct', Math.min(1.24, 1 + this.streak * 0.03));
      this.triggerCompassPulse(chosenSide);
      this.spawnCalmTokenArc(ringX, ringY);

      // Snap and dissolve card gracefully into the ring
      this.tweens.add({
        targets: card.container,
        x: ringX,
        y: ringY,
        scale: this.layout.cardScale * 0.32,
        alpha: 0,
        duration: 260,
        ease: 'Quad.easeIn',
        onComplete: () => card.container.destroy(),
      });

      if (card.isTutorialCard) {
        this.guideArrowGfx.clear();
        this.bus.emit('tutorialLive', null);
        this.tutorialStep = 3;
        this.time.delayedCall(340, () => {
          this.openConceptModal('tutorial_flow');
        });
        return;
      }

      // Update session metrics
      this.sortedCount += 1;
      this.streak += 1;
      this.sessionBestStreak = Math.max(this.sessionBestStreak, this.streak);

      const tokenGain = this.focusSparkRemaining > 0 ? 2 : 1;
      this.calmTokens += tokenGain;
      this.profile.totalCalmTokens += tokenGain;
      this.profile.bestStreak = Math.max(this.profile.bestStreak, this.sessionBestStreak);

      if (card.item.side === 'inside' || this.collectedActionTips.length < 3) {
        if (!this.collectedActionTips.includes(card.item.actionTip)) {
          this.collectedActionTips.push(card.item.actionTip);
        }
      }

      // Fill Calm Energy if Focus Spark isn't currently active
      if (this.focusSparkRemaining <= 0) {
        this.calmEnergy = Math.min(100, this.calmEnergy + 20);
        if (this.calmEnergy >= 100) {
          this.activateFocusSpark();
        }
      }

      // Check Calm Breeze activation on streak milestones
      if (this.streak >= this.nextBreezeStreakThreshold) {
        this.nextBreezeStreakThreshold += 4;
        this.activateCalmBreeze();
      }

      this.emitHud();

      if (this.sortedCount >= this.sessionTotal) {
        this.completeSession();
      } else if (this.cards.length === 0) {
        this.spawnTimer = 0.2;
      }
    } else {
      // Gentle penalty: small Calm Energy drop, reset streak, helpful hint, return card smoothly
      sound.playSfx('hint');
      if (!card.isTutorialCard) {
        this.mistakes += 1;
        card.hadMistake = true;
        this.streak = 0;
        this.nextBreezeStreakThreshold = 4;
        this.calmEnergy = Math.max(0, this.calmEnergy - 15);
        this.emitHud();
      }

      const targetLabel = card.item.side === 'inside' ? 'Inside Control' : 'Outside Control';
      this.bus.emit('hint', `Try ${targetLabel}`, card.item.hint);

      // Gentle wobble back to track
      card.container.setDepth(20);
      const pos = this.getCardTrackPos(card);
      this.tweens.add({
        targets: card.container,
        x: pos.x,
        y: pos.y,
        scale: this.layout.cardScale,
        angle: { from: -5, to: 0 },
        duration: 280,
        ease: 'Back.easeOut',
      });
    }
  }

  private activateFocusSpark(): void {
    this.focusSparkRemaining = 9.0;
    sound.playSfx('focus_spark');
    this.pulses.push({
      x: this.layout.centerX,
      y: this.layout.centerY,
      radius: 26,
      maxRadius: Math.max(this.layout.w, this.layout.h) * 0.45,
      alpha: 0.65,
      color: 0xe0be71,
    });

    if (!this.profile.seenConcepts.includes('focus_spark')) {
      this.profile.seenConcepts.push('focus_spark');
      void saveProfile(this.profile);
      this.openConceptModal('focus_spark');
    }
  }

  private activateCalmBreeze(): void {
    this.calmBreezeRemaining = 7.0;
    sound.playSfx('calm_breeze');

    if (!this.profile.seenConcepts.includes('calm_breeze')) {
      this.profile.seenConcepts.push('calm_breeze');
      void saveProfile(this.profile);
      this.openConceptModal('calm_breeze');
    }
  }

  private triggerCompassPulse(side: ControlSide): void {
    this.needleTargetAngle = 0;
    this.needleFlashAlpha = 1.0;

    // Spin needle gracefully to true north
    this.tweens.killTweensOf(this.compassNeedle);
    this.compassNeedle.setAngle(side === 'inside' ? -28 : 28);
    this.tweens.add({
      targets: this.compassNeedle,
      angle: 0,
      duration: 520,
      ease: 'Elastic.easeOut',
    });

    // Soft sage-green compass pulse wave
    this.pulses.push({
      x: this.layout.centerX,
      y: this.layout.centerY,
      radius: 28,
      maxRadius: this.layout.ringRadius * 2.4,
      alpha: 0.55,
      color: 0x629977,
    });

    // Ring feedback ripple
    const ringX = side === 'inside' ? this.layout.insideX : this.layout.outsideX;
    const ringY = side === 'inside' ? this.layout.insideY : this.layout.outsideY;
    this.pulses.push({
      x: ringX,
      y: ringY,
      radius: this.layout.ringRadius * 0.72,
      maxRadius: this.layout.ringRadius * 1.45,
      alpha: 0.5,
      color: side === 'inside' ? 0x629977 : 0x6b8fa8,
    });
  }

  private spawnCalmTokenArc(fromX: number, fromY: number): void {
    const token = this.add.image(fromX, fromY, 'calm_token').setDepth(45).setScale(0.18);
    const destX = this.layout.w - 110;
    const destY = 34;

    this.tweens.add({
      targets: token,
      x: destX,
      y: destY,
      scale: { from: 0.24, to: 0.11 },
      angle: 180,
      duration: 540,
      ease: 'Cubic.easeInOut',
      onComplete: () => token.destroy(),
    });
  }

  private completeSession(): void {
    this.screen = 'gameover';
    const isPerfect = this.mistakes === 0;
    const newlyUnlockedAdvanced = isPerfect && !this.profile.advancedUnlocked;

    this.profile.sessionsCompleted += 1;
    if (isPerfect) {
      this.profile.perfectSessions += 1;
      this.profile.advancedUnlocked = true;
      sound.playSfx('perfect_echo');
      // Celebratory triple golden-sage pulse
      for (let i = 0; i < 3; i++) {
        this.time.delayedCall(i * 220, () => {
          this.pulses.push({
            x: this.layout.centerX,
            y: this.layout.centerY,
            radius: 24,
            maxRadius: Math.max(this.layout.w, this.layout.h) * 0.52,
            alpha: 0.6,
            color: i === 1 ? 0xe0be71 : 0x629977,
          });
        });
      }
    } else {
      sound.playSfx('focus_spark');
    }

    const totalAttempts = this.sortedCount + this.mistakes;
    const accuracy = totalAttempts > 0 ? Math.round((this.sortedCount / totalAttempts) * 100) : 100;
    const actionTips = this.collectedActionTips.slice(0, 3);
    if (actionTips.length === 0) {
      actionTips.push('Take three slow breaths before starting your next homework or chore.');
    }

    const summary: SessionSummaryData = {
      tier: this.tier,
      tokensEarned: this.calmTokens,
      sortedCount: this.sortedCount,
      mistakes: this.mistakes,
      accuracy,
      bestStreak: this.sessionBestStreak,
      isPerfect,
      newlyUnlockedAdvanced,
      actionTips,
    };

    if (newlyUnlockedAdvanced && !this.profile.seenConcepts.includes('advanced_tier')) {
      this.profile.seenConcepts.push('advanced_tier');
      this.pendingSummary = summary;
      void saveProfile(this.profile);
      this.time.delayedCall(450, () => {
        this.openConceptModal('advanced_tier');
      });
    } else {
      void saveProfile(this.profile);
      this.time.delayedCall(450, () => {
        this.bus.emit('summary', summary);
      });
    }
  }

  private clearAllCards(): void {
    for (const c of this.cards) {
      c.container.destroy();
    }
    this.cards = [];
  }

  // ===================== UPDATE & DETERMINISTIC STEP =====================

  public stepSimulation(dt: number): void {
    this.elapsedTime += dt;

    // Gentle ambient compass rotation on title & gameplay
    this.compassRose.rotation += dt * (this.focusSparkRemaining > 0 ? 0.14 : 0.045);

    if (this.needleFlashAlpha > 0) {
      this.needleFlashAlpha = Math.max(0, this.needleFlashAlpha - dt * 1.9);
      this.compassRose.setTint(
        Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.ValueToColor(0xffffff),
          Phaser.Display.Color.ValueToColor(0x9be0b5),
          100,
          Math.round(this.needleFlashAlpha * 100),
        ).color,
      );
    } else if (this.focusSparkRemaining > 0) {
      const glowPulse = 0.5 + 0.5 * Math.sin(this.elapsedTime * 6);
      this.compassRose.setTint(
        Phaser.Display.Color.Interpolate.ColorWithColor(
          Phaser.Display.Color.ValueToColor(0xffffff),
          Phaser.Display.Color.ValueToColor(0xf6dfa0),
          100,
          Math.round(glowPulse * 55),
        ).color,
      );
    } else {
      this.compassRose.clearTint();
    }

    // Update radial pulse waves
    this.pulseGfx.clear();
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.radius += dt * 320;
      p.alpha -= dt * 0.72;
      if (p.alpha <= 0 || p.radius >= p.maxRadius) {
        this.pulses.splice(i, 1);
        continue;
      }
      this.pulseGfx.lineStyle(3.5, p.color, p.alpha);
      this.pulseGfx.strokeCircle(p.x, p.y, p.radius);
      this.pulseGfx.fillStyle(p.color, p.alpha * 0.14);
      this.pulseGfx.fillCircle(p.x, p.y, p.radius * 0.96);
    }

    // Draw interactive tutorial arrow in step 2
    this.guideArrowGfx.clear();
    if (this.tutorialStep === 2 && this.cards.length > 0 && !this.cards[0].dragging) {
      const c = this.cards[0].container;
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsedTime * 5);
      const tx = this.layout.insideX + this.layout.ringRadius * 0.45;
      const ty = this.layout.insideY;
      const sx = c.x - (this.layout.isPortrait ? 20 : 86);
      const sy = c.y + (this.layout.isPortrait ? 38 : 0);
      const ang = Math.atan2(ty - sy, tx - sx);
      this.guideArrowGfx.lineStyle(3.5, 0x4b7a5e, pulse);
      this.guideArrowGfx.beginPath();
      this.guideArrowGfx.moveTo(sx, sy);
      this.guideArrowGfx.lineTo(tx, ty);
      this.guideArrowGfx.moveTo(tx - Math.cos(ang - 0.5) * 14, ty - Math.sin(ang - 0.5) * 14);
      this.guideArrowGfx.lineTo(tx, ty);
      this.guideArrowGfx.lineTo(tx - Math.cos(ang + 0.5) * 14, ty - Math.sin(ang + 0.5) * 14);
      this.guideArrowGfx.strokePath();
    }

    // Draw Calm Breeze swirling ribbons
    this.breezeGfx.clear();
    if (this.calmBreezeRemaining > 0 && !this.modalPaused) {
      this.breezePhase += dt * 2.8;
      this.drawCalmBreezeRibbons();
    }

    if (this.screen !== 'playing' || this.modalPaused) {
      return;
    }

    // Poll keyboard & hardware gamepad shortcuts
    this.pollQuickSortInputs(dt);

    // Update Focus Spark & Calm Breeze timers
    let hudDirty = false;
    if (this.focusSparkRemaining > 0) {
      this.focusSparkRemaining = Math.max(0, this.focusSparkRemaining - dt);
      this.calmEnergy = (this.focusSparkRemaining / 9.0) * 100;
      hudDirty = true;
    }

    if (this.calmBreezeRemaining > 0) {
      this.calmBreezeRemaining = Math.max(0, this.calmBreezeRemaining - dt);
      hudDirty = true;
    }

    if (hudDirty) {
      this.emitHud();
    }

    // Tutorial step 2 holds a single practice card in place
    if (this.tutorialStep === 2) {
      for (const card of this.cards) {
        if (!card.dragging) {
          const base = this.getCardTrackPos(card);
          card.container.setPosition(base.x, base.y + Math.sin(this.elapsedTime * 2.5) * 5);
        }
      }
      return;
    }

    // Conveyor spawning
    const spawnInterval = this.focusSparkRemaining > 0 ? 1.85 : this.tier === 'advanced' ? 2.55 : 2.95;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.deckIndex < this.deck.length && this.cards.length < 3) {
      this.spawnNextCard();
      this.spawnTimer = spawnInterval;
    }

    // Advance cards smoothly along the conveyor
    const speedMult = this.focusSparkRemaining > 0 ? 1.45 : this.tier === 'advanced' ? 1.12 : 1.0;
    const baseProgressSpeed = 0.082 * speedMult;

    for (const card of this.cards) {
      if (card.dragging) continue;
      card.progress += baseProgressSpeed * dt;
      if (card.progress > 1.0) {
        // Serene loop back to top of stream so player never loses unfairly
        card.progress = 0.0;
      }

      const target = this.getCardTrackPos(card);
      card.container.x = Phaser.Math.Linear(card.container.x, target.x, Math.min(1, dt * 6.5));
      card.container.y = Phaser.Math.Linear(card.container.y, target.y, Math.min(1, dt * 8.5));

      // Subtle breeze highlight border when Calm Breeze groups matching notes
      card.glow.clear();
      if (this.calmBreezeRemaining > 0) {
        const tint = card.item.side === 'inside' ? 0x629977 : 0x6b8fa8;
        card.glow.lineStyle(5, tint, 0.55);
        card.glow.strokeRoundedRect(-194, -108, 388, 216, 16);
      } else if (this.focusSparkRemaining > 0) {
        card.glow.lineStyle(4, 0xe0be71, 0.5);
        card.glow.strokeRoundedRect(-194, -108, 388, 216, 16);
      }
    }
  }

  private drawCalmBreezeRibbons(): void {
    const L = this.layout;
    const g = this.breezeGfx;
    const alpha = Math.min(0.42, this.calmBreezeRemaining * 0.25);

    for (let r = 0; r < 3; r++) {
      const yBase = L.conveyorStartY + (L.conveyorEndY - L.conveyorStartY) * (0.22 + r * 0.28);
      g.lineStyle(2.5, r % 2 === 0 ? 0x6d9c80 : 0x82a0b3, alpha);
      g.beginPath();
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = L.w * 0.14 + t * L.w * 0.72;
        const y = yBase + Math.sin(t * Math.PI * 3 + this.breezePhase + r * 1.4) * 16;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
  }

  private pollQuickSortInputs(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
    }

    if (
      (this.keyLeft && Phaser.Input.Keyboard.JustDown(this.keyLeft)) ||
      (this.keyA && Phaser.Input.Keyboard.JustDown(this.keyA))
    ) {
      this.sortFrontCard('inside');
      return;
    }
    if (
      (this.keyRight && Phaser.Input.Keyboard.JustDown(this.keyRight)) ||
      (this.keyD && Phaser.Input.Keyboard.JustDown(this.keyD))
    ) {
      this.sortFrontCard('outside');
      return;
    }

    // Hardware gamepad support
    if (this.gamepadCooldown <= 0 && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        const axisX = pad.axes?.[0] ?? 0;
        const dpadLeft = pad.buttons?.[14]?.pressed;
        const dpadRight = pad.buttons?.[15]?.pressed;
        if (axisX < -0.6 || dpadLeft) {
          this.sortFrontCard('inside');
          this.gamepadCooldown = 0.28;
          break;
        } else if (axisX > 0.6 || dpadRight) {
          this.sortFrontCard('outside');
          this.gamepadCooldown = 0.28;
          break;
        }
      }
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  private emitHud(): void {
    this.bus.emit('hud', {
      tier: this.tier,
      sortedCount: this.sortedCount,
      sessionTotal: this.sessionTotal,
      streak: this.streak,
      calmEnergy: this.calmEnergy,
      calmTokens: this.calmTokens,
      focusSparkActive: this.focusSparkRemaining > 0,
      focusSparkRemaining: this.focusSparkRemaining,
      calmBreezeActive: this.calmBreezeRemaining > 0,
      calmBreezeRemaining: this.calmBreezeRemaining,
    });
  }

  public getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.calmTokens,
      lives: Math.max(1, 3 - this.mistakes),
      calmTokens: this.calmTokens,
      calmEnergy: Math.round(this.calmEnergy),
      streak: this.streak,
      bestStreak: this.sessionBestStreak,
      mistakes: this.mistakes,
      sortedCount: this.sortedCount,
      sessionTotal: this.sessionTotal,
      tier: this.tier,
      advancedUnlocked: this.profile.advancedUnlocked,
      focusSparkActive: this.focusSparkRemaining > 0,
      calmBreezeActive: this.calmBreezeRemaining > 0,
      tutorialStep: this.tutorialStep,
      modalOpen: this.modalPaused,
      activeCards: this.cards.length,
      player: {
        x: Math.round(this.layout?.centerX ?? 0),
        y: Math.round(this.layout?.centerY ?? 0),
      },
    };
  }
}
