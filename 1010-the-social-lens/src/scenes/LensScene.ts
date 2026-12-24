import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { CASE_STUDIES } from '../data/cases';
import { CaseId, Clue } from '../types';

interface PinVisual {
  clue: Clue;
  container: Phaser.GameObjects.Container;
  outerRing: Phaser.GameObjects.Arc;
  coreDot: Phaser.GameObjects.Arc;
  labelBg: Phaser.GameObjects.Rectangle;
  labelText: Phaser.GameObjects.Text;
  checkText: Phaser.GameObjects.Text;
}

export class LensScene extends Phaser.Scene {
  public bus!: EventEmitter;
  private activeCase: CaseId = 'housing';
  private targetZoom = 0.12;
  private currentZoom = 0.12;
  private discoveredSet = new Set<string>();
  private isTitleMode = true;
  private elapsed = 0;

  private pointerOffsetX = 0;
  private pointerOffsetY = 0;

  private macroImg!: Phaser.GameObjects.Image;
  private microImg!: Phaser.GameObjects.Image;
  private residentSprite!: Phaser.GameObjects.Image;
  private lensGfx!: Phaser.GameObjects.Graphics;
  private waveGfx!: Phaser.GameObjects.Graphics;
  private pinVisuals: PinVisual[] = [];
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'LensScene' });
  }

  init(data?: { bus?: EventEmitter; activeCase?: CaseId; zoom?: number }): void {
    this.bus = data?.bus ?? this.bus ?? new EventEmitter();
    this.activeCase = data?.activeCase ?? 'housing';
    this.targetZoom = data?.zoom ?? 0.12;
    this.currentZoom = this.targetZoom;
    this.pinVisuals = [];
    this.elapsed = 0;
  }

  preload(): void {
    this.load.image('macro_city', 'assets/backgrounds/macro_city.png');
    this.load.image('micro_housing', 'assets/backgrounds/micro_housing.png');
    this.load.image('micro_education', 'assets/backgrounds/micro_education.png');
    this.load.image('micro_health', 'assets/backgrounds/micro_health.png');
    this.load.image('resident_maya', 'assets/sprites/resident_maya.png');
    this.load.image('resident_leo', 'assets/sprites/resident_leo.png');
    this.load.image('resident_samira', 'assets/sprites/resident_samira.png');
  }

  create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Layer 0: Macro Cityscape (Alderbrook)
    this.macroImg = this.add.image(w / 2, h / 2, 'macro_city').setDepth(1);

    // Layer 1: Micro Resident Interior (cross-zooms seamlessly over Macro)
    const caseData = CASE_STUDIES[this.activeCase];
    this.microImg = this.add.image(w / 2, h / 2, caseData.microBackground).setDepth(2);

    // Resident Portrait softly integrated in bottom-right of Micro scene
    this.residentSprite = this.add
      .image(w * 0.84, h * 0.72, this.getPortraitKey(this.activeCase))
      .setOrigin(0.5, 1)
      .setDepth(3);

    // Optical Lens Rings & Oscilloscope Wave Graphics
    this.lensGfx = this.add.graphics().setDepth(8);
    this.waveGfx = this.add.graphics().setDepth(9);

    this.rebuildPins();
    this.layoutScene(w, h);

    // Subtle parallax on pointer move
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const nx = (p.x / Math.max(1, this.scale.width) - 0.5) * 2;
      const ny = (p.y / Math.max(1, this.scale.height) - 0.5) * 2;
      this.pointerOffsetX = Phaser.Math.Clamp(nx, -1, 1);
      this.pointerOffsetY = Phaser.Math.Clamp(ny, -1, 1);
    });

    // Mouse wheel zooms smoothly between Micro and Macro
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _go: unknown[], _dx: number, dy: number) => {
      if (this.isTitleMode) return;
      const step = dy > 0 ? 0.065 : -0.065;
      const next = Phaser.Math.Clamp(this.targetZoom + step, 0, 1);
      this.setTargetZoom(next);
      this.bus.emit('scene:zoomChanged', next);
    });

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.clearPins();
    });

    this.bus.emit('scene:ready');
  }

  private getPortraitKey(caseId: CaseId): string {
    if (caseId === 'housing') return 'resident_maya';
    if (caseId === 'education') return 'resident_leo';
    return 'resident_samira';
  }

  public setTitleMode(on: boolean): void {
    this.isTitleMode = on;
    if (on) {
      this.targetZoom = 0.88;
      this.currentZoom = 0.88;
    }
    this.updatePinVisibility();
  }

  public setTargetZoom(zoom: number): void {
    this.targetZoom = Phaser.Math.Clamp(zoom, 0, 1);
  }

  public getCurrentZoom(): number {
    return this.currentZoom;
  }

  public setCase(caseId: CaseId, discoveredIds: string[]): void {
    this.activeCase = caseId;
    this.discoveredSet = new Set(discoveredIds);
    const data = CASE_STUDIES[caseId];
    if (this.microImg && this.textures.exists(data.microBackground)) {
      this.microImg.setTexture(data.microBackground);
    }
    const pKey = this.getPortraitKey(caseId);
    if (this.residentSprite && this.textures.exists(pKey)) {
      this.residentSprite.setTexture(pKey);
    }
    this.rebuildPins();
    this.layoutScene(this.scale.width, this.scale.height);
  }

  public setDiscoveredClues(ids: string[]): void {
    this.discoveredSet = new Set(ids);
    this.refreshPinStyles();
  }

  private clearPins(): void {
    for (const p of this.pinVisuals) {
      p.container.destroy(true);
    }
    this.pinVisuals = [];
  }

  private rebuildPins(): void {
    this.clearPins();
    const caseData = CASE_STUDIES[this.activeCase];

    for (const clue of caseData.clues) {
      const container = this.add.container(0, 0).setDepth(12);
      const isMicro = clue.scale === 'micro';
      const accentColor = isMicro ? 0xd9822b : 0x1e7f7c;

      const outerRing = this.add.circle(0, 0, 24, accentColor, 0.22);
      outerRing.setStrokeStyle(2.5, accentColor, 0.9);

      const coreDot = this.add.circle(0, 0, 13, accentColor, 1);
      coreDot.setStrokeStyle(2.5, 0xfaf6ee, 1);

      const checkText = this.add
        .text(0, 0, '?', {
          fontFamily: 'VarelaBody, sans-serif',
          fontSize: '14px',
          color: '#ffffff',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      const labelText = this.add
        .text(0, 28, clue.label, {
          fontFamily: 'VarelaBody, sans-serif',
          fontSize: '13px',
          color: '#22303c',
        })
        .setOrigin(0.5, 0.5);

      const padX = 10;
      const labelBg = this.add
        .rectangle(0, 28, labelText.width + padX * 2, 24, 0xfaf6ee, 0.94)
        .setStrokeStyle(1.5, accentColor, 0.7);

      container.add([outerRing, coreDot, checkText, labelBg, labelText]);

      // Generous 56x56 interactive hit area for mobile thumbs and desktop clicks
      const hitZone = new Phaser.Geom.Circle(0, 4, 34);
      container.setInteractive(hitZone, Phaser.Geom.Circle.Contains);
      if (container.input) {
        container.input.cursor = 'pointer';
      }

      container.on('pointerdown', () => {
        if (this.isTitleMode) return;
        this.bus.emit('scene:clueClicked', clue);
      });

      this.pinVisuals.push({
        clue,
        container,
        outerRing,
        coreDot,
        labelBg,
        labelText,
        checkText,
      });
    }

    this.refreshPinStyles();
    this.updatePinVisibility();
  }

  private refreshPinStyles(): void {
    for (const pv of this.pinVisuals) {
      const found = this.discoveredSet.has(pv.clue.id);
      const isMicro = pv.clue.scale === 'micro';
      const baseColor = found ? 0x2e8b57 : isMicro ? 0xd9822b : 0x1e7f7c;
      pv.coreDot.setFillStyle(baseColor, 1);
      pv.outerRing.setFillStyle(baseColor, found ? 0.14 : 0.24);
      pv.outerRing.setStrokeStyle(2.5, baseColor, found ? 0.65 : 0.95);
      pv.labelBg.setStrokeStyle(1.5, baseColor, 0.75);
      pv.checkText.setText(found ? '✓' : '!');
    }
  }

  private layoutScene(w: number, h: number): void {
    if (!this.macroImg || !this.microImg) return;
    this.updateBackdropTransforms(w, h);
    this.positionPins(w, h);
  }

  private getCoverTransform(imgW: number, imgH: number, viewW: number, viewH: number, extraScale: number) {
    const coverScale = Math.max(viewW / imgW, viewH / imgH) * extraScale;
    return {
      scale: coverScale,
      drawW: imgW * coverScale,
      drawH: imgH * coverScale,
    };
  }

  private updateBackdropTransforms(w: number, h: number): void {
    const z = this.currentZoom;
    const px = this.pointerOffsetX * 10;
    const py = this.pointerOffsetY * 6;

    // Macro cityscape gently zooms out from 1.26x (close) to 1.03x (wide town view)
    const macroExtra = Phaser.Math.Linear(1.26, 1.03, z);
    const macroT = this.getCoverTransform(2048, 1024, w, h, macroExtra);
    this.macroImg.setPosition(w / 2 - px * 0.8, h / 2 - py * 0.8);
    this.macroImg.setScale(macroT.scale);

    // Micro interior smoothly shrinks inward & fades out as zoom moves past 0.35 -> 0.65
    const microFade = 1 - Phaser.Math.Clamp((z - 0.3) / 0.36, 0, 1);
    const microExtra = Phaser.Math.Linear(1.04, 0.72, Phaser.Math.Clamp(z / 0.68, 0, 1));
    const microT = this.getCoverTransform(2048, 1024, w, h, microExtra);
    this.microImg.setPosition(w / 2 - px * 1.1, h / 2 - py * 1.1);
    this.microImg.setScale(microT.scale);
    this.microImg.setAlpha(microFade);
    this.microImg.setVisible(microFade > 0.01);

    // Resident portrait gently breathes in Micro view, anchored cleanly at bottom-right
    if (this.residentSprite) {
      const targetHeight = Math.min(h * 0.36, 235);
      const texH = this.residentSprite.height || 512;
      const baseScale = targetHeight / texH;
      const breathe = 1 + Math.sin(this.elapsed * 2.1) * 0.012;
      this.residentSprite.setScale(baseScale * breathe * Phaser.Math.Linear(1, 0.85, z));
      this.residentSprite.setPosition(w * 0.88 - px * 1.1, h - 18 - py * 0.5);
      this.residentSprite.setAlpha(microFade * 0.96);
      this.residentSprite.setVisible(microFade > 0.02 && !this.isTitleMode);
    }
  }

  private positionPins(w: number, h: number): void {
    const z = this.currentZoom;
    const px = this.pointerOffsetX * 10;
    const py = this.pointerOffsetY * 6;

    const macroExtra = Phaser.Math.Linear(1.26, 1.03, z);
    const macroT = this.getCoverTransform(2048, 1024, w, h, macroExtra);
    const microExtra = Phaser.Math.Linear(1.04, 0.72, Phaser.Math.Clamp(z / 0.68, 0, 1));
    const microT = this.getCoverTransform(2048, 1024, w, h, microExtra);

    for (const pv of this.pinVisuals) {
      const isMicro = pv.clue.scale === 'micro';
      const t = isMicro ? microT : macroT;
      const offsetX = isMicro ? px * 1.1 : px * 0.8;
      const offsetY = isMicro ? py * 1.1 : py * 0.8;
      const left = w / 2 - t.drawW / 2 - offsetX;
      const top = h / 2 - t.drawH / 2 - offsetY;

      const rawX = left + pv.clue.x * t.drawW;
      const rawY = top + pv.clue.y * t.drawH;

      // Clamp inside safe interactive band so pins never hide behind top/bottom HUD
      const clampedX = Phaser.Math.Clamp(rawX, 58, Math.max(60, w - 58));
      const clampedY = Phaser.Math.Clamp(rawY, 118, Math.max(130, h - 135));
      pv.container.setPosition(clampedX, clampedY);
    }
  }

  private updatePinVisibility(): void {
    const z = this.currentZoom;
    for (const pv of this.pinVisuals) {
      if (this.isTitleMode) {
        pv.container.setVisible(false);
        continue;
      }
      const isMicro = pv.clue.scale === 'micro';
      const alpha = isMicro
        ? 1 - Phaser.Math.Clamp((z - 0.36) / 0.22, 0, 1)
        : Phaser.Math.Clamp((z - 0.42) / 0.22, 0, 1);

      pv.container.setAlpha(alpha);
      pv.container.setVisible(alpha > 0.08);
      if (pv.container.input) {
        pv.container.input.enabled = alpha > 0.35;
      }
    }
  }

  private drawOpticalRings(w: number, h: number): void {
    this.lensGfx.clear();
    this.waveGfx.clear();

    const cx = w / 2;
    const cy = h / 2;
    const minDim = Math.min(w, h);
    const z = this.currentZoom;

    // Color shifts smoothly from warm Amber (Micro) -> Gold (Bridge) -> Teal (Macro)
    const bridgeFactor = Math.max(0, 1 - Math.abs(z - 0.5) * 3.6);
    const ringColor = z < 0.42 ? 0xd9822b : z > 0.58 ? 0x1e7f7c : 0xe5a93c;

    // Concentric optical zoom rings that expand/contract smoothly with zoom
    const r1 = minDim * (0.24 + (1 - z) * 0.09);
    const r2 = minDim * (0.34 + z * 0.08);
    const r3 = minDim * 0.44;

    this.lensGfx.lineStyle(2, ringColor, 0.26 + bridgeFactor * 0.28);
    this.lensGfx.strokeCircle(cx, cy, r1);

    this.lensGfx.lineStyle(1.5, 0xfaf6ee, 0.34 + bridgeFactor * 0.25);
    this.lensGfx.strokeCircle(cx, cy, r2);

    // Subtle tick marks around outer calibration ring
    const tickCount = 36;
    const rot = z * Math.PI * 0.9 + this.elapsed * 0.08;
    this.lensGfx.lineStyle(1.5, 0xfaf6ee, 0.28);
    for (let i = 0; i < tickCount; i++) {
      const a = rot + (i / tickCount) * Math.PI * 2;
      const len = i % 3 === 0 ? 10 : 5;
      const x1 = cx + Math.cos(a) * (r3 - len);
      const y1 = cy + Math.sin(a) * (r3 - len);
      const x2 = cx + Math.cos(a) * r3;
      const y2 = cy + Math.sin(a) * r3;
      this.lensGfx.lineBetween(x1, y1, x2, y2);
    }

    // Optics Wave Oscilloscope resonance ribbon along the ring perimeter (peaks at Bridge 0.4..0.6)
    const waveAlpha = 0.2 + bridgeFactor * 0.55;
    this.waveGfx.lineStyle(2.2, bridgeFactor > 0.25 ? 0xf5d77f : ringColor, waveAlpha);
    const samples = 72;
    const waveAmp = 4 + bridgeFactor * 10;
    const freq = 6 + Math.round(z * 6);
    this.waveGfx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * Math.PI * 2;
      const wobble = Math.sin(t * freq + this.elapsed * 3.4) * waveAmp;
      const rad = r1 + wobble;
      const vx = cx + Math.cos(t) * rad;
      const vy = cy + Math.sin(t) * rad;
      if (i === 0) this.waveGfx.moveTo(vx, vy);
      else this.waveGfx.lineTo(vx, vy);
    }
    this.waveGfx.closePath();
    this.waveGfx.strokePath();
  }

  public stepSimulation(dtSeconds: number): void {
    this.elapsed += dtSeconds;

    if (this.isTitleMode) {
      // Gentle living breathing zoom motion behind title overlay
      this.currentZoom = 0.72 + Math.sin(this.elapsed * 0.45) * 0.16;
    } else {
      const lerpFactor = Math.min(1, dtSeconds * 9.5);
      this.currentZoom = Phaser.Math.Linear(this.currentZoom, this.targetZoom, lerpFactor);
      if (Math.abs(this.currentZoom - this.targetZoom) < 0.001) {
        this.currentZoom = this.targetZoom;
      }
    }

    const w = this.scale.width;
    const h = this.scale.height;
    this.updateBackdropTransforms(w, h);
    this.positionPins(w, h);
    this.updatePinVisibility();
    this.drawOpticalRings(w, h);

    // Gentle pulse animation on undiscovered pins
    const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.14;
    for (const pv of this.pinVisuals) {
      if (!pv.container.visible) continue;
      const found = this.discoveredSet.has(pv.clue.id);
      pv.outerRing.setScale(found ? 1.0 : pulse);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }
}
