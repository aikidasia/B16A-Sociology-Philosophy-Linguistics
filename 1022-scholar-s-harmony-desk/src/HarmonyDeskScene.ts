import Phaser from 'phaser';
import { SCENARIOS, TRADITIONS } from './data';
import { TraditionId } from './types';

interface FloatingPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: number;
  alpha: number;
}

interface RippleRing {
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
}

interface BloomSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export interface DeskSceneCallbacks {
  onScaleDrag: (value: number) => void;
  onHeartbeatPulse: (stress: number) => void;
  onSceneReady: () => void;
}

export class HarmonyDeskScene extends Phaser.Scene {
  private callbacks: DeskSceneCallbacks | null = null;
  private bgImage!: Phaser.GameObjects.Image;
  private ambientGraphics!: Phaser.GameObjects.Graphics;
  private auraGraphics!: Phaser.GameObjects.Graphics;
  private lotusSprite!: Phaser.GameObjects.Image;
  private lotusHaloSprite!: Phaser.GameObjects.Image;
  private portraitMaskGfx!: Phaser.GameObjects.Graphics;
  private studentSprite!: Phaser.GameObjects.Image;
  private emblemSprite!: Phaser.GameObjects.Image;
  private scaleGraphics!: Phaser.GameObjects.Graphics;
  private scaleHitZone!: Phaser.GameObjects.Zone;
  private patienceLabel!: Phaser.GameObjects.Text;
  private actionLabel!: Phaser.GameObjects.Text;
  private studentNameText!: Phaser.GameObjects.Text;

  private petals: FloatingPetal[] = [];
  private ripples: RippleRing[] = [];
  private sparkles: BloomSparkle[] = [];

  // Visual state synced from game controller
  private screenMode: 'title' | 'playing' | 'gameover' = 'title';
  private stress = 68;
  private displayStress = 68;
  private targetScaleValue = 50;
  private currentScaleValue = 50;
  private scaleVelocity = 0;
  private selectedTradition: TraditionId | null = null;
  private lotusActive = false;
  private lotusProgress = 0;

  // Layout anchors
  private deskCenterX = 640;
  private studentY = 210;
  private scaleCenterY = 390;
  private deskScaleFactor = 1;

  // Animation timers
  private elapsed = 0;
  private beatPhase = 0;
  private draggingScale = false;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'HarmonyDeskScene' });
  }

  public setCallbacks(callbacks: DeskSceneCallbacks): void {
    this.callbacks = callbacks;
  }

  public preload(): void {
    this.load.image('harmony_desk_bg', 'assets/backgrounds/harmony_desk_bg.png');
    this.load.image('lotus_bloom', 'assets/sprites/lotus_bloom.png');

    for (const s of SCENARIOS) {
      this.load.image(s.studentPortraitKey, s.studentPortraitPath);
    }
    for (const key of Object.keys(TRADITIONS) as TraditionId[]) {
      const t = TRADITIONS[key];
      this.load.image(t.emblemKey, t.emblemPath);
    }
  }

  public create(): void {
    this.elapsed = 0;
    this.beatPhase = 0;
    this.draggingScale = false;
    this.ripples = [];
    this.sparkles = [];

    // 1. Background desk image
    this.bgImage = this.add.image(0, 0, 'harmony_desk_bg').setOrigin(0.5);

    // 2. Ambient petals & ink ripples
    this.ambientGraphics = this.add.graphics();
    this.auraGraphics = this.add.graphics();

    // 3. Ink-wash lotus bloom beneath student feet/avatar
    this.lotusHaloSprite = this.add
      .image(0, 0, 'lotus_bloom')
      .setOrigin(0.5)
      .setAlpha(0)
      .setScale(0.2);

    this.lotusSprite = this.add
      .image(0, 0, 'lotus_bloom')
      .setOrigin(0.5)
      .setAlpha(0)
      .setScale(0.2);

    // 4. Student portrait with clean circular mask
    this.studentSprite = this.add
      .image(0, 0, SCENARIOS[0].studentPortraitKey)
      .setOrigin(0.5);
    this.portraitMaskGfx = this.make.graphics({ x: 0, y: 0 }, false);
    this.studentSprite.setMask(this.portraitMaskGfx.createGeometryMask());

    this.studentNameText = this.add
      .text(0, 0, SCENARIOS[0].studentName, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#2C302E',
      })
      .setOrigin(0.5);

    // 5. Selected tradition emblem floating softly on the fulcrum center
    this.emblemSprite = this.add
      .image(0, 0, TRADITIONS.confucianism.emblemKey)
      .setOrigin(0.5)
      .setAlpha(0)
      .setScale(0.2);

    // 6. Tactile Balance Scale graphics & labels
    this.scaleGraphics = this.add.graphics();
    this.patienceLabel = this.add
      .text(0, 0, 'PATIENCE', {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#48685D',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5);
    this.actionLabel = this.add
      .text(0, 0, 'ACTION', {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#9A6525',
        letterSpacing: 1.5,
      })
      .setOrigin(0.5);

    // Interactive zone over the Balance Scale for direct canvas dragging/tapping
    this.scaleHitZone = this.add
      .zone(0, 0, 320, 140)
      .setInteractive({ useHandCursor: true });

    this.scaleHitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screenMode !== 'playing') return;
      this.draggingScale = true;
      this.updateScaleFromPointer(pointer.x);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.draggingScale && pointer.isDown && this.screenMode === 'playing') {
        this.updateScaleFromPointer(pointer.x);
      }
    });

    this.input.on('pointerup', () => {
      this.draggingScale = false;
    });

    // Seed gentle floating ink-wash petals
    this.initPetals(this.scale.width, this.scale.height);

    // Initial responsive layout + subscribe to resize
    this.relayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.relayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.callbacks?.onSceneReady();
  }

  private initPetals(width: number, height: number): void {
    this.petals = [];
    const palette = [0x7fa99b, 0xa8c6b8, 0xd99b52, 0xc7d9cf];
    for (let i = 0; i < 16; i++) {
      this.petals.push({
        x: Math.random() * Math.max(width, 400),
        y: Math.random() * Math.max(height, 400),
        vx: 8 + Math.random() * 14,
        vy: 5 + Math.random() * 10,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.9,
        size: 4 + Math.random() * 6,
        color: palette[i % palette.length],
        alpha: 0.16 + Math.random() * 0.2,
      });
    }
  }

  private relayout(width: number, height: number): void {
    if (!this.bgImage) return;
    const w = Math.max(width, 320);
    const h = Math.max(height, 320);

    // Cover-scale background
    const bgScale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale * 1.02);

    const isPortrait = h > w * 1.05;
    const isCompactLandscape = !isPortrait && h < 500;

    if (this.screenMode === 'title') {
      this.deskCenterX = w * 0.5;
      this.studentY = h * 0.31;
      this.scaleCenterY = h * 0.58;
      this.deskScaleFactor = Phaser.Math.Clamp(Math.min(w, h) / 680, 0.58, 1.1);
    } else if (isPortrait) {
      // Portrait phone: desk centerpiece sits cleanly between top HUD (~78px) and bottom card (~49dvh)
      this.deskCenterX = w * 0.5;
      this.studentY = Math.max(148, h * 0.19);
      this.scaleCenterY = Math.max(284, h * 0.345);
      this.deskScaleFactor = Phaser.Math.Clamp(w / 530, 0.56, 0.74);
    } else if (isCompactLandscape) {
      // Phone landscape (e.g. 844x390): left column is live Harmony Desk, right column is scenario & cards
      this.deskCenterX = w * 0.25;
      this.studentY = h * 0.36;
      this.scaleCenterY = h * 0.72;
      this.deskScaleFactor = Phaser.Math.Clamp(h / 520, 0.55, 0.78);
    } else {
      // Desktop / tablet landscape: left-center open desk area, right panel holds scenario & wisdom cards
      this.deskCenterX = w * 0.29;
      this.studentY = h * 0.34;
      this.scaleCenterY = h * 0.67;
      this.deskScaleFactor = Phaser.Math.Clamp(Math.min(w * 0.52, h) / 660, 0.72, 1.12);
    }

    const avatarRadius = 56 * this.deskScaleFactor;
    this.studentSprite
      .setPosition(this.deskCenterX, this.studentY)
      .setDisplaySize(avatarRadius * 2.02, avatarRadius * 2.02);

    this.portraitMaskGfx.clear();
    this.portraitMaskGfx.fillStyle(0xffffff, 1);
    this.portraitMaskGfx.fillCircle(this.deskCenterX, this.studentY, avatarRadius);

    this.studentNameText
      .setPosition(this.deskCenterX, this.studentY + avatarRadius + 20 * this.deskScaleFactor)
      .setFontSize(`${Math.round(16 * Math.max(0.85, this.deskScaleFactor))}px`);

    this.lotusSprite.setPosition(this.deskCenterX, this.studentY + 8 * this.deskScaleFactor);
    this.lotusHaloSprite.setPosition(this.deskCenterX, this.studentY + 8 * this.deskScaleFactor);

    const beamHalf = 128 * this.deskScaleFactor;
    this.scaleHitZone
      .setPosition(this.deskCenterX, this.scaleCenterY)
      .setSize(beamHalf * 2.4, 150 * this.deskScaleFactor);

    this.patienceLabel
      .setPosition(this.deskCenterX - beamHalf * 0.92, this.scaleCenterY + 76 * this.deskScaleFactor)
      .setFontSize(`${Math.max(10, Math.round(12 * this.deskScaleFactor))}px`);
    this.actionLabel
      .setPosition(this.deskCenterX + beamHalf * 0.92, this.scaleCenterY + 76 * this.deskScaleFactor)
      .setFontSize(`${Math.max(10, Math.round(12 * this.deskScaleFactor))}px`);

    this.emblemSprite.setPosition(this.deskCenterX, this.scaleCenterY - 46 * this.deskScaleFactor);

    // Hide student portrait on title screen so the title card stays clean and uncluttered
    const showDeskActors = this.screenMode === 'playing';
    this.studentSprite.setVisible(showDeskActors);
    this.studentNameText.setVisible(showDeskActors);
    this.patienceLabel.setVisible(showDeskActors);
    this.actionLabel.setVisible(showDeskActors);
    this.emblemSprite.setVisible(showDeskActors && this.selectedTradition !== null);
  }

  private updateScaleFromPointer(pointerX: number): void {
    const beamHalf = 128 * this.deskScaleFactor;
    const raw = ((pointerX - (this.deskCenterX - beamHalf)) / (beamHalf * 2)) * 100;
    const clamped = Math.round(Phaser.Math.Clamp(raw, 0, 100));
    if (clamped !== Math.round(this.targetScaleValue)) {
      this.targetScaleValue = clamped;
      this.callbacks?.onScaleDrag(clamped);
    }
  }

  public syncState(params: {
    screen: 'title' | 'playing' | 'gameover';
    scenarioIndex: number;
    stress: number;
    scaleValue: number;
    selectedTradition: TraditionId | null;
    lotusBlooming: boolean;
  }): void {
    const prevScreen = this.screenMode;
    this.screenMode = params.screen;
    this.stress = params.stress;
    this.targetScaleValue = params.scaleValue;
    this.selectedTradition = params.selectedTradition;

    const scenario = SCENARIOS[Phaser.Math.Clamp(params.scenarioIndex, 0, SCENARIOS.length - 1)];
    if (this.studentSprite && this.textures.exists(scenario.studentPortraitKey)) {
      this.studentSprite.setTexture(scenario.studentPortraitKey);
      this.studentNameText.setText(`${scenario.studentName}`);
    }

    if (this.emblemSprite) {
      if (params.selectedTradition) {
        const emblemKey = TRADITIONS[params.selectedTradition].emblemKey;
        if (this.textures.exists(emblemKey)) {
          this.emblemSprite.setTexture(emblemKey);
        }
        this.emblemSprite.setVisible(this.screenMode === 'playing');
        this.emblemSprite.setAlpha(0.95);
      } else {
        this.emblemSprite.setVisible(false);
      }
    }

    if (params.lotusBlooming && !this.lotusActive) {
      this.triggerLotusBloom();
    } else if (!params.lotusBlooming) {
      this.lotusActive = false;
      this.lotusProgress = 0;
      if (this.lotusSprite) {
        this.lotusSprite.setAlpha(0).setScale(0.2);
        this.lotusHaloSprite.setAlpha(0).setScale(0.2);
      }
    }

    if (prevScreen !== this.screenMode) {
      this.relayout(this.scale.width, this.scale.height);
    }
  }

  public triggerLotusBloom(): void {
    this.lotusActive = true;
    this.lotusProgress = 0;
    const baseR = 62 * this.deskScaleFactor;
    this.ripples.push(
      { radius: baseR * 0.7, maxRadius: baseR * 2.6, alpha: 0.75, color: 0x7fa99b },
      { radius: baseR * 0.5, maxRadius: baseR * 2.1, alpha: 0.65, color: 0xd99b52 },
    );
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.25;
      const spd = 28 + Math.random() * 44;
      this.sparkles.push({
        x: this.deskCenterX + Math.cos(ang) * baseR * 0.7,
        y: this.studentY + Math.sin(ang) * baseR * 0.7,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 16,
        life: 0,
        maxLife: 1.1 + Math.random() * 0.7,
        size: 2.5 + Math.random() * 3.5,
      });
    }
  }

  public triggerStressPulse(): void {
    const baseR = 58 * this.deskScaleFactor;
    this.ripples.push({
      radius: baseR * 0.9,
      maxRadius: baseR * 2.0,
      alpha: 0.7,
      color: 0xc9644a,
    });
  }

  public stepSimulation(dtSeconds: number): void {
    const dt = Math.min(dtSeconds, 0.05);
    this.elapsed += dt;

    // Smooth stress interpolation
    this.displayStress += (this.stress - this.displayStress) * Math.min(1, dt * 6);

    // Gentle idle scale sway on title screen, spring physics during play
    const desiredScale =
      this.screenMode === 'title' ? 50 + Math.sin(this.elapsed * 0.9) * 14 : this.targetScaleValue;
    const stiffness = 120;
    const damping = 14;
    const accel = (desiredScale - this.currentScaleValue) * stiffness - this.scaleVelocity * damping;
    this.scaleVelocity += accel * dt;
    this.currentScaleValue += this.scaleVelocity * dt;

    // Heartbeat cadence proportional to stress (56 BPM calm -> 118 BPM high stress)
    const bpm = 56 + (this.displayStress / 100) * 62;
    const prevBeat = Math.floor(this.beatPhase);
    this.beatPhase += (bpm / 60) * dt;
    const currBeat = Math.floor(this.beatPhase);
    if (currBeat > prevBeat && this.screenMode === 'playing' && this.displayStress >= 72 && !this.lotusActive) {
      this.callbacks?.onHeartbeatPulse(this.displayStress);
    }

    // Lotus bloom progression
    if (this.lotusActive) {
      this.lotusProgress = Math.min(1, this.lotusProgress + dt * 1.15);
      const ease = 1 - Math.pow(1 - this.lotusProgress, 3);
      const targetScale = 0.48 * this.deskScaleFactor;
      this.lotusSprite
        .setAlpha(ease * 0.92)
        .setScale(0.16 + ease * targetScale)
        .setRotation(this.elapsed * 0.14);
      this.lotusHaloSprite
        .setAlpha(ease * 0.32 * (0.85 + 0.15 * Math.sin(this.elapsed * 2.2)))
        .setScale(0.2 + ease * targetScale * 1.24)
        .setRotation(-this.elapsed * 0.09);
    }

    // Update floating petals
    const w = this.scale.width;
    const h = this.scale.height;
    for (const p of this.petals) {
      p.x += (p.vx + Math.sin(this.elapsed * 0.8 + p.rot) * 6) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      if (p.x > w + 24) p.x = -24;
      if (p.y > h + 24) {
        p.y = -24;
        p.x = Math.random() * w;
      }
    }

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 3.4);
      r.alpha -= dt * 0.65;
      if (r.alpha <= 0.02) {
        this.ripples.splice(i, 1);
      }
    }

    // Update bloom sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      sp.life += dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.97;
      sp.vy *= 0.97;
      if (sp.life >= sp.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }

    this.drawAmbient();
    this.drawStudentAura();
    this.drawBalanceScale();
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  private drawAmbient(): void {
    const g = this.ambientGraphics;
    g.clear();

    for (const p of this.petals) {
      g.fillStyle(p.color, p.alpha);
      const rx = p.size * 1.4;
      const ry = p.size * 0.72;
      g.fillEllipse(p.x, p.y, rx, ry);
    }

    for (const r of this.ripples) {
      g.lineStyle(3 * this.deskScaleFactor, r.color, Math.max(0, r.alpha));
      g.strokeCircle(this.deskCenterX, this.studentY, r.radius);
    }

    for (const sp of this.sparkles) {
      const t = 1 - sp.life / sp.maxLife;
      g.fillStyle(0xd99b52, t * 0.85);
      g.fillCircle(sp.x, sp.y, sp.size * t);
    }
  }

  private drawStudentAura(): void {
    const g = this.auraGraphics;
    g.clear();
    if (this.screenMode !== 'playing') return;

    const s = this.deskScaleFactor;
    const cx = this.deskCenterX;
    const cy = this.studentY;
    const baseR = 58 * s;

    // Heartbeat double-peak envelope
    const frac = this.beatPhase - Math.floor(this.beatPhase);
    const beat1 = Math.exp(-Math.pow((frac - 0.12) / 0.055, 2));
    const beat2 = 0.65 * Math.exp(-Math.pow((frac - 0.28) / 0.06, 2));
    const pulse = beat1 + beat2;

    // Color interpolates from jade (#7FA99B) -> amber (#D99B52) -> warm terracotta (#C9644A)
    const auraColor =
      this.displayStress < 38 ? 0x7fa99b : this.displayStress < 68 ? 0xd99b52 : 0xc9644a;

    // Soft ink-wash mat ring
    g.fillStyle(0xf5efe6, 0.88);
    g.fillCircle(cx, cy, baseR + 12 * s);

    // Pulsing stress halo
    const pulseAmp = (4 + (this.displayStress / 100) * 11) * s;
    g.fillStyle(auraColor, 0.14 + pulse * 0.18);
    g.fillCircle(cx, cy, baseR + 10 * s + pulse * pulseAmp);

    g.lineStyle(3.2 * s, auraColor, 0.72 + pulse * 0.25);
    g.strokeCircle(cx, cy, baseR + 2 * s);

    // Subtle thin charcoal ink ring
    g.lineStyle(1.4 * s, 0x2c302e, 0.45);
    g.strokeCircle(cx, cy, baseR + 11 * s);

    // Live mini ECG heartbeat line right below student name
    const ecgY = cy + baseR + 40 * s;
    const ecgW = 136 * s;
    const ecgX0 = cx - ecgW * 0.5;
    g.lineStyle(2 * s, auraColor, 0.8);
    g.beginPath();
    const samples = 36;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const x = ecgX0 + u * ecgW;
      // Moving wave position
      const phase = (u * 1.4 - this.beatPhase * 0.65) % 1;
      const pNorm = phase < 0 ? phase + 1 : phase;
      let amp = 0;
      if (pNorm > 0.42 && pNorm < 0.48) amp = -0.35;
      else if (pNorm >= 0.48 && pNorm < 0.53) amp = 1.0;
      else if (pNorm >= 0.53 && pNorm < 0.58) amp = -0.55;
      else if (pNorm >= 0.62 && pNorm < 0.70) amp = 0.28;
      const spikeScale = (5 + (this.displayStress / 100) * 9) * s;
      const y = ecgY - amp * spikeScale;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();
  }

  private drawBalanceScale(): void {
    const g = this.scaleGraphics;
    g.clear();

    const s = this.deskScaleFactor;
    const cx = this.deskCenterX;
    const cy = this.scaleCenterY;
    const beamHalf = 122 * s;

    // Subtle parchment backdrop medallion for the scale
    g.fillStyle(0xf5efe6, this.screenMode === 'title' ? 0.45 : 0.72);
    g.fillEllipse(cx, cy + 16 * s, beamHalf * 2.45, 138 * s);
    g.lineStyle(1.5 * s, 0xa8c6b8, 0.55);
    g.strokeEllipse(cx, cy + 16 * s, beamHalf * 2.45, 138 * s);

    // Fulcrum pillar & base
    g.fillStyle(0x2c302e, 0.88);
    g.fillRoundedRect(cx - 48 * s, cy + 44 * s, 96 * s, 11 * s, 5 * s);
    g.fillStyle(0x7fa99b, 0.9);
    g.fillRoundedRect(cx - 32 * s, cy + 37 * s, 64 * s, 8 * s, 4 * s);
    g.fillStyle(0x2c302e, 0.9);
    g.fillRoundedRect(cx - 5 * s, cy - 22 * s, 10 * s, 62 * s, 4 * s);

    // Balance arc indicator above fulcrum
    const arcR = 54 * s;
    g.lineStyle(3 * s, 0xa8c6b8, 0.6);
    g.beginPath();
    g.arc(cx, cy - 16 * s, arcR, Phaser.Math.DegToRad(210), Phaser.Math.DegToRad(330), false);
    g.strokePath();

    // Beam tilt angle: scaleValue 0 -> -18deg (Patience pan lowered), 50 -> 0deg, 100 -> +18deg (Action pan lowered)
    const norm = (this.currentScaleValue - 50) / 50; // -1..+1
    const angleRad = norm * Phaser.Math.DegToRad(17);

    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);

    const lx = cx - beamHalf * cosA;
    const ly = cy - 18 * s - beamHalf * sinA;
    const rx = cx + beamHalf * cosA;
    const ry = cy - 18 * s + beamHalf * sinA;

    // Balance beam
    g.lineStyle(6 * s, 0x2c302e, 0.92);
    g.beginPath();
    g.moveTo(lx, ly);
    g.lineTo(rx, ry);
    g.strokePath();

    // Inner amber inlay along beam
    g.lineStyle(2 * s, 0xd99b52, 0.85);
    g.beginPath();
    g.moveTo(lx + 10 * s * cosA, ly + 10 * s * sinA);
    g.lineTo(rx - 10 * s * cosA, ry - 10 * s * sinA);
    g.strokePath();

    // Fulcrum pivot jewel
    g.fillStyle(0xd99b52, 1);
    g.fillCircle(cx, cy - 18 * s, 9 * s);
    g.lineStyle(2 * s, 0x2c302e, 0.9);
    g.strokeCircle(cx, cy - 18 * s, 9 * s);

    // Pointer needle rising from fulcrum
    const needleAngle = -Math.PI / 2 + angleRad * 1.45;
    const nx = cx + Math.cos(needleAngle) * (arcR - 4 * s);
    const ny = cy - 16 * s + Math.sin(needleAngle) * (arcR - 4 * s);
    g.lineStyle(2.6 * s, 0xd99b52, 0.95);
    g.beginPath();
    g.moveTo(cx, cy - 18 * s);
    g.lineTo(nx, ny);
    g.strokePath();
    g.fillStyle(0xd99b52, 1);
    g.fillCircle(nx, ny, 4.5 * s);

    // Hanging chains & pans (Left: Patience / Jade, Right: Action / Amber)
    const chainLen = 44 * s;
    const panW = 54 * s;
    const drawPan = (px: number, py: number, fillHex: number, rimHex: number) => {
      const panY = py + chainLen;
      g.lineStyle(1.6 * s, 0x2c302e, 0.65);
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px - panW * 0.44, panY);
      g.moveTo(px, py);
      g.lineTo(px + panW * 0.44, panY);
      g.strokePath();

      // Pan bowl
      g.fillStyle(fillHex, 0.92);
      g.fillEllipse(px, panY + 3 * s, panW, 14 * s);
      g.lineStyle(2 * s, rimHex, 0.95);
      g.strokeEllipse(px, panY + 3 * s, panW, 14 * s);

      // Anchor bead on beam end
      g.fillStyle(0x2c302e, 1);
      g.fillCircle(px, py, 3.8 * s);
    };

    drawPan(lx, ly, 0xa8c6b8, 0x48685d);
    drawPan(rx, ry, 0xe8bc80, 0x9a6525);

    // Position floating tradition emblem cleanly above fulcrum
    if (this.emblemSprite && this.selectedTradition && this.screenMode === 'playing') {
      const emSize = 36 * s;
      this.emblemSprite
        .setPosition(cx, cy - 42 * s + Math.sin(this.elapsed * 2.1) * 2.5 * s)
        .setDisplaySize(emSize, emSize);
    }
  }
}
