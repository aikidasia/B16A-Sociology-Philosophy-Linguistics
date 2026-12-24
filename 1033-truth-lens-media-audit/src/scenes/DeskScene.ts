import Phaser from 'phaser';
import { bus, type FlashFxPayload, type PulseFxPayload } from '../events';

export class DeskScene extends Phaser.Scene {
  private bgImage?: Phaser.GameObjects.Image;
  private lampGlow?: Phaser.GameObjects.Arc;
  private coffeeProp?: Phaser.GameObjects.Image;
  private pressProp?: Phaser.GameObjects.Image;
  private lensSprite?: Phaser.GameObjects.Image;
  private lensRing?: Phaser.GameObjects.Arc;
  private flashRect?: Phaser.GameObjects.Rectangle;

  private targetLensX = 0;
  private targetLensY = 0;
  private lensInitialized = false;
  private lampTime = 0;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private onPulseBound?: (payload: PulseFxPayload) => void;
  private onFlashBound?: (payload: FlashFxPayload) => void;
  private onCelebrateBound?: () => void;
  private onPointerLensBound?: (pos: { x: number; y: number }) => void;

  constructor() {
    super({ key: 'DeskScene' });
  }

  preload(): void {
    if (!this.textures.exists('newsroom_desk')) {
      this.load.image('newsroom_desk', 'assets/backgrounds/newsroom_desk.png');
    }
    if (!this.textures.exists('magnifying_lens')) {
      this.load.image('magnifying_lens', 'assets/sprites/magnifying_lens.png');
    }
    if (!this.textures.exists('audit_badge')) {
      this.load.image('audit_badge', 'assets/sprites/audit_badge.png');
    }
    if (!this.textures.exists('desk_coffee')) {
      this.load.image('desk_coffee', 'assets/sprites/desk_coffee.png');
    }
    if (!this.textures.exists('desk_presspass')) {
      this.load.image('desk_presspass', 'assets/sprites/desk_presspass.png');
    }
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.lensInitialized = false;
    this.lampTime = 0;

    // 1. Background walnut & emerald leather blotter desk
    this.bgImage = this.add.image(w / 2, h / 2, 'newsroom_desk').setDepth(0);

    // 2. Subtle warm desk lamp glow in upper-left corner
    this.lampGlow = this.add
      .circle(w * 0.12, h * 0.12, Math.max(w, h) * 0.34, 0xffd580, 0.08)
      .setDepth(1)
      .setBlendMode(Phaser.BlendModes.ADD);

    // 3. Decorative top-down newsroom desk props framing the edges
    this.coffeeProp = this.add
      .image(w - 78, 86, 'desk_coffee')
      .setDepth(2)
      .setAlpha(0.92);

    this.pressProp = this.add
      .image(82, h - 78, 'desk_presspass')
      .setDepth(2)
      .setRotation(-0.18)
      .setAlpha(0.9);

    // 4. Interactive glowing magnifying glass + optical reticle ring
    this.targetLensX = w * 0.5;
    this.targetLensY = h * 0.45;
    this.lensRing = this.add
      .circle(this.targetLensX, this.targetLensY, 34, 0x2dd4bf, 0.08)
      .setStrokeStyle(2.5, 0x2dd4bf, 0.72)
      .setDepth(18);

    this.lensSprite = this.add
      .image(this.targetLensX, this.targetLensY, 'magnifying_lens')
      .setOrigin(0.35, 0.35)
      .setDepth(19)
      .setAlpha(0.92);

    // 5. Screen flash overlay
    this.flashRect = this.add
      .rectangle(w / 2, h / 2, w, h, 0x2dd4bf, 0)
      .setDepth(30)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.applyLayout(w, h);

    // Pointer tracking on canvas itself
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.targetLensX = pointer.x;
      this.targetLensY = pointer.y;
      this.lensInitialized = true;
    });

    // Event bus listeners
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.onPointerLensBound = (pos: { x: number; y: number }) => {
      this.targetLensX = pos.x;
      this.targetLensY = pos.y;
      this.lensInitialized = true;
    };
    bus.on('pointer:lens', this.onPointerLensBound);

    this.onPulseBound = (payload: PulseFxPayload) => {
      const px = payload.x ?? this.targetLensX;
      const py = payload.y ?? this.targetLensY;
      this.targetLensX = px;
      this.targetLensY = py;
      this.spawnLensPulse(px, py, payload.color ?? 0x2dd4bf);
    };
    bus.on('fx:pulse', this.onPulseBound);

    this.onFlashBound = (payload: FlashFxPayload) => {
      this.triggerScreenFlash(payload.color ?? 0x2dd4bf, payload.alpha ?? 0.2);
    };
    bus.on('fx:flash', this.onFlashBound);

    this.onCelebrateBound = () => {
      this.spawnBadgeCelebration();
    };
    bus.on('fx:celebrate', this.onCelebrateBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) this.scale.off('resize', this.onResizeBound);
      if (this.onPointerLensBound) bus.off('pointer:lens', this.onPointerLensBound);
      if (this.onPulseBound) bus.off('fx:pulse', this.onPulseBound);
      if (this.onFlashBound) bus.off('fx:flash', this.onFlashBound);
      if (this.onCelebrateBound) bus.off('fx:celebrate', this.onCelebrateBound);
    });
  }

  private applyLayout(w: number, h: number): void {
    if (this.bgImage) {
      this.bgImage.setPosition(w / 2, h / 2);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      const coverScale = Math.max(scaleX, scaleY);
      this.bgImage.setScale(coverScale);
    }

    if (this.lampGlow) {
      this.lampGlow.setPosition(w * 0.1, h * 0.1);
      this.lampGlow.setRadius(Math.max(w, h) * 0.32);
    }

    const propScale = Phaser.Math.Clamp(Math.min(w, h) / 1400, 0.34, 0.56);
    if (this.coffeeProp) {
      this.coffeeProp.setScale(propScale);
      this.coffeeProp.setPosition(w - 64 * propScale * 2, 74);
    }

    if (this.pressProp) {
      this.pressProp.setScale(propScale * 1.05);
      this.pressProp.setPosition(76, h - 66);
    }

    const lensScale = Phaser.Math.Clamp(Math.min(w, h) / 2100, 0.24, 0.36);
    if (this.lensSprite) {
      this.lensSprite.setScale(lensScale);
    }

    if (this.flashRect) {
      this.flashRect.setPosition(w / 2, h / 2);
      this.flashRect.setSize(w, h);
    }

    if (!this.lensInitialized) {
      this.targetLensX = w * 0.5;
      this.targetLensY = h * 0.45;
    }
  }

  private spawnLensPulse(x: number, y: number, color: number): void {
    // Primary expanding bright pulse ring
    const ring1 = this.add
      .circle(x, y, 22, color, 0.14)
      .setStrokeStyle(4, color, 0.95)
      .setDepth(24);

    this.tweens.add({
      targets: ring1,
      scale: 3.1,
      alpha: 0,
      duration: 540,
      ease: 'Cubic.easeOut',
      onComplete: () => ring1.destroy(),
    });

    // Secondary gold shimmer ring
    const ring2 = this.add
      .circle(x, y, 16, 0xfde047, 0.08)
      .setStrokeStyle(2.5, 0xfde047, 0.85)
      .setDepth(23);

    this.tweens.add({
      targets: ring2,
      scale: 2.3,
      alpha: 0,
      delay: 75,
      duration: 480,
      ease: 'Quad.easeOut',
      onComplete: () => ring2.destroy(),
    });

    // Crisp sparkle bursts
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      const spark = this.add
        .circle(x, y, 4, i % 2 === 0 ? 0xfde047 : color, 0.95)
        .setDepth(25);
      const dist = 48 + (i % 3) * 18;
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        scale: 0.2,
        alpha: 0,
        duration: 460,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
  }

  private triggerScreenFlash(color: number, alpha: number): void {
    if (!this.flashRect) return;
    this.tweens.killTweensOf(this.flashRect);
    this.flashRect.setFillStyle(color, alpha);
    this.flashRect.setAlpha(1);
    this.tweens.add({
      targets: this.flashRect,
      alpha: 0,
      duration: 360,
      ease: 'Quad.easeOut',
    });
  }

  private spawnBadgeCelebration(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.triggerScreenFlash(0xfde047, 0.24);
    for (let i = 0; i < 6; i++) {
      const bx = w * (0.18 + i * 0.13);
      const by = h + 40;
      const badge = this.add
        .image(bx, by, 'audit_badge')
        .setScale(0.24)
        .setDepth(26)
        .setAlpha(0.95);
      this.tweens.add({
        targets: badge,
        y: h * (0.22 + (i % 3) * 0.12),
        rotation: (i % 2 === 0 ? 1 : -1) * 0.45,
        alpha: 0,
        duration: 1400 + i * 110,
        ease: 'Cubic.easeOut',
        onComplete: () => badge.destroy(),
      });
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.lampTime += dt;

    if (this.lampGlow) {
      this.lampGlow.setAlpha(0.065 + Math.sin(this.lampTime * 1.4) * 0.02);
    }

    if (this.lensSprite && this.lensRing) {
      const lerpFactor = Math.min(1, dt * 14);
      const nextX = Phaser.Math.Linear(this.lensSprite.x, this.targetLensX, lerpFactor);
      const nextY = Phaser.Math.Linear(this.lensSprite.y, this.targetLensY, lerpFactor);
      this.lensSprite.setPosition(nextX, nextY);
      this.lensRing.setPosition(nextX, nextY);
      const ringPulse = 1 + Math.sin(this.lampTime * 4.2) * 0.06;
      this.lensRing.setScale(ringPulse);
    }
  }
}
