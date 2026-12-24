import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { SCENARIOS, SCENARIO_ORDER } from '../data/linguistics';
import { ScenarioId, ScreenMode } from '../types';

export interface SceneBusEvents {
  'map:select': (scenarioId: ScenarioId) => void;
  'scene:ready': () => void;
}

interface MapPinVisual {
  id: ScenarioId;
  container: Phaser.GameObjects.Container;
  pulseRing: Phaser.GameObjects.Arc;
  checkBadge: Phaser.GameObjects.Container;
  baseY: number;
}

export class AtlasScene extends Phaser.Scene {
  public bus: EventEmitter<SceneBusEvents>;
  private mode: ScreenMode = 'title';
  private activeScenario: ScenarioId | null = null;
  private completedSet: Set<ScenarioId> = new Set();

  private bgImage!: Phaser.GameObjects.Image;
  private vignetteOverlay!: Phaser.GameObjects.Rectangle;
  private pinLayer!: Phaser.GameObjects.Container;
  private pins: MapPinVisual[] = [];
  private ambientMotes: Array<{
    sprite: Phaser.GameObjects.Arc;
    vx: number;
    vy: number;
    phase: number;
  }> = [];

  private bgRect = { x: 0, y: 0, width: 1280, height: 720 };
  private elapsed = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor(bus: EventEmitter<SceneBusEvents>) {
    super({ key: 'AtlasScene' });
    this.bus = bus;
  }

  init(): void {
    this.pins = [];
    this.ambientMotes = [];
    this.elapsed = 0;
  }

  preload(): void {
    this.load.image('community_map', 'assets/backgrounds/community_map.png');
    this.load.image('bg_kitchen', 'assets/backgrounds/bg_kitchen.png');
    this.load.image('bg_court', 'assets/backgrounds/bg_court.png');
    this.load.image('bg_townhall', 'assets/backgrounds/bg_townhall.png');
    this.load.image('char_grandma', 'assets/sprites/char_grandma.png');
    this.load.image('char_peer', 'assets/sprites/char_peer.png');
    this.load.image('char_council', 'assets/sprites/char_council.png');
  }

  create(): void {
    this.createParticleTexture();

    this.bgImage = this.add.image(0, 0, 'community_map').setOrigin(0.5, 0.5).setDepth(0);
    this.vignetteOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x1e2d40, 0.12)
      .setOrigin(0.5, 0.5)
      .setDepth(5);

    this.createAmbientMotes();
    this.pinLayer = this.add.container(0, 0).setDepth(10);
    this.createMapPins();

    this.layout(this.scale.width, this.scale.height);
    this.syncVisualMode();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      if (!this.scene || !this.bgImage) return;
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.bus.emit('scene:ready');
  }

  private createParticleTexture(): void {
    if (this.textures.exists('burst_spark')) return;
    const canvasTex = this.textures.createCanvas('burst_spark', 24, 24);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    const grad = ctx.createRadialGradient(12, 12, 2, 12, 12, 12);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.5, 'rgba(255,248,225,0.9)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 24, 24);
    canvasTex.refresh();
  }

  private createAmbientMotes(): void {
    const colors = [0xfaf4e8, 0xe0a82e, 0xe87a5d, 0x89c2a5];
    for (let i = 0; i < 20; i++) {
      const sprite = this.add
        .circle(
          Phaser.Math.Between(0, Math.max(400, this.scale.width)),
          Phaser.Math.Between(0, Math.max(400, this.scale.height)),
          Phaser.Math.Between(2, 5),
          colors[i % colors.length],
          Phaser.Math.FloatBetween(0.25, 0.55)
        )
        .setDepth(6);
      this.ambientMotes.push({
        sprite,
        vx: Phaser.Math.FloatBetween(-10, 14),
        vy: Phaser.Math.FloatBetween(-12, -4),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2)
      });
    }
  }

  private createMapPins(): void {
    const colorMap: Record<ScenarioId, number> = {
      kitchen: 0xc85a32,
      court: 0x5a8f76,
      townhall: 0x1e2d40
    };

    for (const id of SCENARIO_ORDER) {
      const data = SCENARIOS[id];
      const container = this.add.container(0, 0);

      const pulseRing = this.add.circle(0, 0, 38, colorMap[id], 0.28);
      const shadow = this.add.ellipse(0, 38, 48, 14, 0x1e2d40, 0.32);

      // Pin teardrop / medallion backing
      const outerBadge = this.add.circle(0, 0, 32, 0xfaf4e8, 1);
      outerBadge.setStrokeStyle(4, colorMap[id], 1);

      const portrait = this.add.image(0, 1, data.portraitKey).setDisplaySize(54, 54);
      const maskShape = this.make.graphics({ x: 0, y: 0 });
      maskShape.fillCircle(0, 0, 26);

      // Clean rounded label plate below pin
      const labelBg = this.add.graphics();
      const labelW = 148;
      const labelH = 38;
      labelBg.fillStyle(0xfaf4e8, 0.96);
      labelBg.lineStyle(2.5, colorMap[id], 1);
      labelBg.fillRoundedRect(-labelW / 2, 34, labelW, labelH, 12);
      labelBg.strokeRoundedRect(-labelW / 2, 34, labelW, labelH, 12);

      const titleTxt = this.add
        .text(0, 44, data.shortName, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#1E2D40',
          align: 'center'
        })
        .setOrigin(0.5, 0.5);

      const subTxt = this.add
        .text(0, 61, data.registerLabel, {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: '11px',
          color: data.accentColor,
          align: 'center'
        })
        .setOrigin(0.5, 0.5);

      // Checkmark badge (shown when scenario completed)
      const checkBadge = this.add.container(24, -24);
      const checkCircle = this.add.circle(0, 0, 12, 0x5a8f76, 1).setStrokeStyle(2, 0xfaf4e8, 1);
      const checkText = this.add
        .text(0, 0, '✓', {
          fontFamily: '"Varela Round", sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#FAF4E8'
        })
        .setOrigin(0.5, 0.5);
      checkBadge.add([checkCircle, checkText]);
      checkBadge.setVisible(this.completedSet.has(id));

      // Interactive hit zone covering medallion + label
      const hitArea = this.add
        .rectangle(0, 18, 152, 114, 0x000000, 0.001)
        .setInteractive({ useHandCursor: true });

      hitArea.on('pointerover', () => {
        this.tweens.add({
          targets: container,
          scale: 1.08,
          duration: 140,
          ease: 'Back.easeOut'
        });
      });
      hitArea.on('pointerout', () => {
        this.tweens.add({
          targets: container,
          scale: 1.0,
          duration: 140,
          ease: 'Sine.easeOut'
        });
      });
      hitArea.on('pointerdown', () => {
        if (this.mode === 'map') {
          this.bus.emit('map:select', id);
        }
      });

      container.add([shadow, pulseRing, outerBadge, portrait, labelBg, titleTxt, subTxt, checkBadge, hitArea]);
      this.pinLayer.add(container);

      this.pins.push({
        id,
        container,
        pulseRing,
        checkBadge,
        baseY: 0
      });
    }
  }

  public setMode(mode: ScreenMode, scenarioId: ScenarioId | null, completed: ScenarioId[]): void {
    this.mode = mode;
    this.activeScenario = scenarioId;
    this.completedSet = new Set(completed);
    this.syncVisualMode();
  }

  private syncVisualMode(): void {
    if (!this.bgImage || !this.pinLayer) return;

    const targetTex =
      this.mode === 'scenario' && this.activeScenario
        ? SCENARIOS[this.activeScenario].bgKey
        : 'community_map';

    if (this.bgImage.texture.key !== targetTex && this.textures.exists(targetTex)) {
      this.bgImage.setTexture(targetTex);
      this.bgImage.setAlpha(0.75);
      this.tweens.add({
        targets: this.bgImage,
        alpha: 1,
        duration: 280,
        ease: 'Sine.easeOut'
      });
    }

    const showPins = this.mode === 'map';
    this.pinLayer.setVisible(showPins);

    for (const pin of this.pins) {
      pin.checkBadge.setVisible(this.completedSet.has(pin.id));
    }

    if (this.mode === 'scenario') {
      this.vignetteOverlay.setFillStyle(0x1e2d40, 0.24);
    } else if (this.mode === 'title') {
      this.vignetteOverlay.setFillStyle(0x1e2d40, 0.34);
    } else {
      this.vignetteOverlay.setFillStyle(0x1e2d40, 0.08);
    }

    this.layout(this.scale.width, this.scale.height);
  }

  public triggerBurst(kind: 'warm' | 'gold' | 'sage' = 'warm'): void {
    if (!this.textures.exists('burst_spark')) return;
    const palettes: Record<'warm' | 'gold' | 'sage', number[]> = {
      warm: [0xc85a32, 0xe87a5d, 0xe0a82e, 0xfaf4e8],
      gold: [0xe0a82e, 0xf6d365, 0xfaf4e8, 0xc85a32],
      sage: [0x5a8f76, 0x89c2a5, 0xe0a82e, 0xfaf4e8]
    };
    const colors = palettes[kind];
    const cx = this.scale.width * 0.5;
    const cy = this.scale.height * 0.34;

    const emitter = this.add
      .particles(cx, cy, 'burst_spark', {
        speed: { min: 110, max: 320 },
        angle: { min: 0, max: 360 },
        scale: { start: 1.35, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 650, max: 1100 },
        gravityY: 160,
        tint: colors,
        quantity: 28,
        emitting: false
      })
      .setDepth(25);

    emitter.explode(28);
    this.time.delayedCall(1200, () => {
      emitter.destroy();
    });
  }

  private layout(width: number, height: number): void {
    if (!this.bgImage || width <= 0 || height <= 0) return;

    const texW = this.bgImage.width || 2048;
    const texH = this.bgImage.height || 1024;
    const scale = Math.max(width / texW, height / texH);
    const dispW = texW * scale;
    const dispH = texH * scale;

    this.bgImage.setPosition(width * 0.5, height * 0.5);
    this.bgImage.setDisplaySize(dispW, dispH);

    this.bgRect = {
      x: width * 0.5 - dispW * 0.5,
      y: height * 0.5 - dispH * 0.5,
      width: dispW,
      height: dispH
    };

    this.vignetteOverlay.setPosition(width * 0.5, height * 0.5);
    this.vignetteOverlay.setSize(width, height);

    // Position the 3 pins cleanly within visible viewport bounds
    const marginX = Math.min(92, width * 0.16);
    const marginTop = 96;
    const marginBottom = 104;
    const pinScale = width < 540 ? 0.82 : width < 900 ? 0.92 : 1.0;

    for (const pin of this.pins) {
      const data = SCENARIOS[pin.id];
      const rawX = this.bgRect.x + data.mapX * this.bgRect.width;
      const rawY = this.bgRect.y + data.mapY * this.bgRect.height;

      const clampedX = Phaser.Math.Clamp(rawX, marginX, width - marginX);
      const clampedY = Phaser.Math.Clamp(rawY, marginTop, height - marginBottom);

      pin.baseY = clampedY;
      pin.container.setPosition(clampedX, clampedY);
      pin.container.setScale(pinScale);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.elapsed += dt;

    // Gentle pin bobbing and pulse rings on the Community Map
    if (this.mode === 'map') {
      for (let i = 0; i < this.pins.length; i++) {
        const pin = this.pins[i];
        const wave = Math.sin(this.elapsed * 2.4 + i * 1.4);
        pin.container.y = pin.baseY + wave * 4;
        const pulse = 1 + 0.24 * (0.5 + 0.5 * Math.sin(this.elapsed * 3.1 + i));
        pin.pulseRing.setScale(pulse);
        pin.pulseRing.setAlpha(0.36 - (pulse - 1) * 0.9);
      }
    }

    // Floating warm sunlight motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const mote of this.ambientMotes) {
      mote.sprite.x += (mote.vx + Math.sin(this.elapsed + mote.phase) * 6) * dt;
      mote.sprite.y += mote.vy * dt;
      if (mote.sprite.y < -10) {
        mote.sprite.y = h + 10;
        mote.sprite.x = Phaser.Math.Between(0, Math.max(100, w));
      }
      if (mote.sprite.x < -10) mote.sprite.x = w + 10;
      if (mote.sprite.x > w + 10) mote.sprite.x = -10;
    }
  }
}
