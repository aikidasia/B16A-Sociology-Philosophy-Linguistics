import Phaser from 'phaser';
import { CHARACTER_META } from '../data/curriculum';
import type { BackdropId, CharacterId, ExpressionIndex } from '../types';

export interface StageCastConfig {
  backdrop: BackdropId;
  leftChar: CharacterId;
  rightChar: CharacterId;
  leftExpr: ExpressionIndex;
  rightExpr: ExpressionIndex;
  activeSide?: 'left' | 'right' | 'both' | 'none';
}

interface FloatingIcon {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  spin: number;
}

export class StageScene extends Phaser.Scene {
  private bgSprites: Partial<Record<BackdropId, Phaser.GameObjects.Image>> = {};
  private currentBackdrop: BackdropId = 'cafeteria';
  private leftSprite!: Phaser.GameObjects.Image;
  private rightSprite!: Phaser.GameObjects.Image;
  private deskGraphic!: Phaser.GameObjects.Graphics;
  private leftCharId: CharacterId = 'maya';
  private rightCharId: CharacterId = 'leo';
  private activeSide: 'left' | 'right' | 'both' | 'none' = 'both';
  private elapsed = 0;
  private leftBaseY = 0;
  private rightBaseY = 0;
  private leftBaseScale = 1;
  private rightBaseScale = 1;
  private floatingIcons: FloatingIcon[] = [];
  private onReadyCallback?: () => void;
  private resizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('StageScene');
  }

  setReadyCallback(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  preload(): void {
    this.load.image('bg_cafeteria', 'assets/backgrounds/cafeteria.png');
    this.load.image('bg_hallway', 'assets/backgrounds/hallway.png');
    this.load.image('bg_library', 'assets/backgrounds/library.png');

    this.load.spritesheet('char_maya', 'assets/sprites/char_maya_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('char_leo', 'assets/sprites/char_leo_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('char_sam', 'assets/sprites/char_sam_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('char_chef', 'assets/sprites/char_chef_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  create(): void {
    this.elapsed = 0;
    this.floatingIcons = [];
    this.createComicIconTextures();

    const backdrops: BackdropId[] = ['cafeteria', 'hallway', 'library'];
    for (const id of backdrops) {
      const img = this.add.image(0, 0, `bg_${id}`).setOrigin(0.5, 0.5).setDepth(0);
      img.setAlpha(id === this.currentBackdrop ? 1 : 0);
      this.bgSprites[id] = img;
    }

    // Characters sit behind the warm comic Evidence Desk rim
    this.leftSprite = this.add.image(0, 0, 'char_maya', 0).setOrigin(0.5, 1).setDepth(5);
    this.rightSprite = this.add.image(0, 0, 'char_leo', 0).setOrigin(0.5, 1).setDepth(5);

    this.deskGraphic = this.add.graphics().setDepth(8);

    this.applyCast({
      backdrop: 'cafeteria',
      leftChar: 'maya',
      rightChar: 'leo',
      leftExpr: 0,
      rightExpr: 0,
      activeSide: 'both',
    });

    this.layoutStage(this.scale.width, this.scale.height);

    this.resizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layoutStage(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeBound);

    this.events.once('shutdown', () => {
      if (this.resizeBound) {
        this.scale.off('resize', this.resizeBound);
      }
      this.floatingIcons = [];
    });

    this.onReadyCallback?.();
  }

  private createComicIconTextures(): void {
    const specs: Array<{ key: string; label: string; bg: string; fg: string }> = [
      { key: 'comic_bang', label: '!', bg: '#ff595e', fg: '#ffffff' },
      { key: 'comic_q', label: '?', bg: '#3a86ff', fg: '#ffffff' },
      { key: 'comic_both', label: '!?', bg: '#ffca3a', fg: '#1e2436' },
      { key: 'comic_star', label: '★', bg: '#2ec4b6', fg: '#ffffff' },
    ];

    for (const spec of specs) {
      if (this.textures.exists(spec.key)) continue;
      const canvasTex = this.textures.createCanvas(spec.key, 96, 96);
      if (!canvasTex) continue;
      const ctx = canvasTex.getContext();
      ctx.clearRect(0, 0, 96, 96);

      // Spiky comic starburst badge
      ctx.save();
      ctx.translate(48, 48);
      ctx.beginPath();
      const spikes = 12;
      for (let i = 0; i < spikes * 2; i++) {
        const r = i % 2 === 0 ? 42 : 30;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = spec.bg;
      ctx.fill();
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#1e2436';
      ctx.stroke();

      ctx.fillStyle = spec.fg;
      ctx.font = 'bold 42px Bangers, Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.label, 0, 3);
      ctx.restore();
      canvasTex.refresh();
    }
  }

  applyCast(cfg: StageCastConfig): void {
    if (!this.leftSprite || !this.rightSprite) return;

    // Clear any leftover comic burst icons from a previous case
    for (const item of this.floatingIcons) {
      item.sprite.destroy();
    }
    this.floatingIcons = [];

    // Cross-fade backdrop
    if (cfg.backdrop !== this.currentBackdrop) {
      const prev = this.bgSprites[this.currentBackdrop];
      const next = this.bgSprites[cfg.backdrop];
      this.currentBackdrop = cfg.backdrop;
      if (next) {
        this.tweens.add({ targets: next, alpha: 1, duration: 350, ease: 'Sine.easeOut' });
      }
      if (prev && prev !== next) {
        this.tweens.add({ targets: prev, alpha: 0, duration: 350, ease: 'Sine.easeOut' });
      }
    }

    this.leftCharId = cfg.leftChar;
    this.rightCharId = cfg.rightChar;
    this.activeSide = cfg.activeSide ?? 'both';

    const leftMeta = CHARACTER_META[cfg.leftChar];
    const rightMeta = CHARACTER_META[cfg.rightChar];

    this.leftSprite.setTexture(leftMeta.textureKey, cfg.leftExpr);
    // Left character should face RIGHT toward the center
    this.leftSprite.setFlipX(leftMeta.nativeFacing === 'left');

    this.rightSprite.setTexture(rightMeta.textureKey, cfg.rightExpr);
    // Right character should face LEFT toward the center
    this.rightSprite.setFlipX(rightMeta.nativeFacing === 'right');

    // Subtle pop bounce on active speaker
    if (this.activeSide === 'left' || this.activeSide === 'both') {
      this.popSprite(this.leftSprite, this.leftBaseScale);
    }
    if (this.activeSide === 'right' || this.activeSide === 'both') {
      this.popSprite(this.rightSprite, this.rightBaseScale);
    }

    this.updateSpeakerFocusVisuals();
  }

  setExpressions(leftExpr: ExpressionIndex, rightExpr: ExpressionIndex, activeSide?: 'left' | 'right' | 'both'): void {
    if (!this.leftSprite || !this.rightSprite) return;
    this.leftSprite.setFrame(leftExpr);
    this.rightSprite.setFrame(rightExpr);
    if (activeSide) {
      this.activeSide = activeSide;
    }
    this.popSprite(this.leftSprite, this.leftBaseScale);
    this.popSprite(this.rightSprite, this.rightBaseScale);
    this.updateSpeakerFocusVisuals();
  }

  private updateSpeakerFocusVisuals(): void {
    const leftFocus = this.activeSide === 'left' || this.activeSide === 'both';
    const rightFocus = this.activeSide === 'right' || this.activeSide === 'both';
    this.leftSprite.setAlpha(leftFocus ? 1 : 0.88);
    this.rightSprite.setAlpha(rightFocus ? 1 : 0.88);
  }

  private popSprite(sprite: Phaser.GameObjects.Image, baseScale: number): void {
    this.tweens.killTweensOf(sprite);
    sprite.setScale(baseScale * 0.94, baseScale * 1.05);
    this.tweens.add({
      targets: sprite,
      scaleX: baseScale,
      scaleY: baseScale,
      duration: 210,
      ease: 'Back.easeOut',
    });
  }

  spawnComicBurst(icon: '!' | '?' | '!?' | 'star', side: 'left' | 'right' | 'both'): void {
    const key =
      icon === '!'
        ? 'comic_bang'
        : icon === '?'
          ? 'comic_q'
          : icon === '!?'
            ? 'comic_both'
            : 'comic_star';

    const targets: Phaser.GameObjects.Image[] = [];
    if (side === 'left' || side === 'both') targets.push(this.leftSprite);
    if (side === 'right' || side === 'both') targets.push(this.rightSprite);

    for (const sp of targets) {
      if (!sp) continue;
      const baseX = sp.x;
      const baseY = sp.y - sp.displayHeight * 0.72;
      const count = icon === 'star' ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const offsetX = (i - (count - 1) / 2) * 52 + (Math.random() - 0.5) * 18;
        const img = this.add
          .image(baseX + offsetX, baseY - i * 10, key)
          .setDepth(12)
          .setScale(0.2);

        this.tweens.add({
          targets: img,
          scale: 0.75 + Math.random() * 0.25,
          duration: 220,
          ease: 'Back.easeOut',
        });

        this.floatingIcons.push({
          sprite: img,
          vx: (Math.random() - 0.5) * 28,
          vy: -36 - Math.random() * 24,
          life: 0,
          maxLife: 1.35 + Math.random() * 0.35,
          spin: (Math.random() - 0.5) * 0.8,
        });
      }
    }
  }

  layoutStage(width: number, height: number): void {
    const cx = width * 0.5;
    const cy = height * 0.5;

    // Cover-scale all backgrounds
    for (const img of Object.values(this.bgSprites)) {
      if (!img) continue;
      const scale = Math.max(width / img.width, height / img.height) * 1.03;
      img.setPosition(cx, cy).setScale(scale);
    }

    const isPortrait = height > width;
    const isCompactLandscape = height < 460 && !isPortrait;

    // Desk rim line sits just behind the bottom HTML Evidence Desk
    const deskTopY = isPortrait
      ? height * 0.62
      : isCompactLandscape
        ? height * 0.64
        : height * 0.69;

    const charHeight = isPortrait
      ? Math.min(width * 0.56, height * 0.31)
      : isCompactLandscape
        ? height * 0.48
        : Math.min(height * 0.48, width * 0.34);

    const baseScale = charHeight / 512;
    this.leftBaseScale = baseScale;
    this.rightBaseScale = baseScale;
    this.leftBaseY = deskTopY + charHeight * 0.08;
    this.rightBaseY = deskTopY + charHeight * 0.08;

    const spread = isPortrait ? width * 0.26 : Math.min(width * 0.27, 310);

    if (this.leftSprite && this.rightSprite) {
      this.leftSprite.setPosition(cx - spread, this.leftBaseY).setScale(baseScale);
      this.rightSprite.setPosition(cx + spread, this.rightBaseY).setScale(baseScale);
    }

    // Draw warm wooden Courtroom/Evidence Desk backdrop bar
    if (this.deskGraphic) {
      this.deskGraphic.clear();
      this.deskGraphic.fillStyle(0x5c331c, 0.96);
      this.deskGraphic.fillRect(0, deskTopY, width, height - deskTopY);
      this.deskGraphic.fillStyle(0x7c4a2b, 1);
      this.deskGraphic.fillRect(0, deskTopY, width, 16);
      this.deskGraphic.lineStyle(4, 0x1e2436, 1);
      this.deskGraphic.lineBetween(0, deskTopY, width, deskTopY);
    }
  }

  stepSimulation(dtSec: number): void {
    this.elapsed += dtSec;

    // Gentle lively idle breathing bob on both speakers
    if (this.leftSprite && this.rightSprite) {
      const leftBob = Math.sin(this.elapsed * 2.4) * 3.5;
      const rightBob = Math.sin(this.elapsed * 2.4 + 1.4) * 3.5;
      this.leftSprite.y = this.leftBaseY + leftBob;
      this.rightSprite.y = this.rightBaseY + rightBob;
    }

    // Update floating comic burst icons
    for (let i = this.floatingIcons.length - 1; i >= 0; i--) {
      const item = this.floatingIcons[i];
      item.life += dtSec;
      item.sprite.x += item.vx * dtSec;
      item.sprite.y += item.vy * dtSec;
      item.sprite.rotation += item.spin * dtSec;
      const t = item.life / item.maxLife;
      if (t > 0.65) {
        item.sprite.setAlpha(Math.max(0, 1 - (t - 0.65) / 0.35));
      }
      if (item.life >= item.maxLife) {
        item.sprite.destroy();
        this.floatingIcons.splice(i, 1);
      }
    }
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dtSec);
  }
}
