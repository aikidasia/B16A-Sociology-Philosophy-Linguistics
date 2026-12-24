import Phaser from 'phaser';
import { ADVISORS, METER_META } from '../data/briefs';
import type { AdvisorId, MeterKey, MeterState } from '../types';

interface AdvisorNode {
  id: AdvisorId;
  container: Phaser.GameObjects.Container;
  ring: Phaser.GameObjects.Graphics;
  avatar: Phaser.GameObjects.Image;
  badgeBg: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  angle: number;
  baseYOffset: number;
}

export class CouncilScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private alertOverlay!: Phaser.GameObjects.Rectangle;
  private tableGraphics!: Phaser.GameObjects.Graphics;
  private sealSprite!: Phaser.GameObjects.Image;
  private advisorNodes: AdvisorNode[] = [];
  private rippleRings: Array<{ x: number; y: number; radius: number; maxRadius: number; alpha: number; color: number }> = [];
  private ambientDust: Array<{ x: number; y: number; vx: number; vy: number; r: number; alpha: number }> = [];
  private fxGraphics!: Phaser.GameObjects.Graphics;

  private meters: MeterState = { innovation: 55, rights: 55, equity: 55, safety: 55 };
  private displayMeters: MeterState = { innovation: 55, rights: 55, equity: 55, safety: 55 };
  private activeAdvisor: AdvisorId = 'ethicist';
  private alertMode = false;
  private elapsed = 0;

  private resizeHandler?: () => void;

  constructor() {
    super('CouncilScene');
  }

  preload(): void {
    this.load.image('council_chamber', 'assets/backgrounds/council_chamber.png');
    this.load.image('council_seal', 'assets/sprites/council_seal.png');
    for (const adv of ADVISORS) {
      this.load.image(adv.spriteKey, adv.imagePath);
    }
  }

  create(): void {
    this.advisorNodes = [];
    this.rippleRings = [];
    this.ambientDust = [];
    this.elapsed = 0;

    // Full-bleed top-down council chamber
    this.bg = this.add.image(0, 0, 'council_chamber').setOrigin(0.5);

    // Subtle dark vignette / alert tint overlay
    this.alertOverlay = this.add.rectangle(0, 0, 100, 100, 0x0b1322, 0.28).setOrigin(0.5);

    // Table holographic ethical balance ring graphics
    this.tableGraphics = this.add.graphics();

    // Central brass & navy council seal emblem
    this.sealSprite = this.add.image(0, 0, 'council_seal').setOrigin(0.5);

    // Particle / ripple layer
    this.fxGraphics = this.add.graphics();

    // 4 Advisor medallions seated cleanly along the upper-left and upper-right arcs of the treaty table
    const angles = [-Math.PI * 0.90, -Math.PI * 0.68, -Math.PI * 0.32, -Math.PI * 0.10];
    ADVISORS.forEach((adv, idx) => {
      const container = this.add.container(0, 0);
      const ring = this.add.graphics();
      const avatar = this.add.image(0, 0, adv.spriteKey).setOrigin(0.5);
      const badgeBg = this.add.graphics();
      const shortName = adv.name.replace(/^Dr\.\s+/, '').split(' ')[0];
      const nameText = this.add
        .text(0, 38, shortName, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '12px',
          color: '#f3f6fc',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);

      container.add([ring, avatar, badgeBg, nameText]);
      this.advisorNodes.push({
        id: adv.id,
        container,
        ring,
        avatar,
        badgeBg,
        nameText,
        angle: angles[idx],
        baseYOffset: idx * 1.3,
      });
    });

    // Seed gentle floating dust motes
    for (let i = 0; i < 24; i++) {
      this.ambientDust.push({
        x: Math.random() * this.scale.width,
        y: Math.random() * this.scale.height,
        vx: (Math.random() - 0.5) * 10,
        vy: -4 - Math.random() * 8,
        r: 1.2 + Math.random() * 1.8,
        alpha: 0.14 + Math.random() * 0.25,
      });
    }

    this.layoutScene();

    this.resizeHandler = () => this.layoutScene();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });
  }

  public setMeters(next: MeterState): void {
    this.meters = { ...next };
  }

  public setActiveAdvisor(id: AdvisorId): void {
    this.activeAdvisor = id;
  }

  public setAlertMode(active: boolean): void {
    this.alertMode = active;
  }

  public triggerGavelPulse(color = 0xe6c16c): void {
    const { cx, cy, tableRadius } = this.getTableGeometry();
    this.rippleRings.push({
      x: cx,
      y: cy,
      radius: tableRadius * 0.24,
      maxRadius: tableRadius * 1.45,
      alpha: 0.9,
      color,
    });
    if (this.sealSprite) {
      this.tweens.killTweensOf(this.sealSprite);
      const baseScale = this.sealSprite.getData('baseScale') || 0.42;
      this.sealSprite.setScale(baseScale * 1.16);
      this.tweens.add({
        targets: this.sealSprite,
        scale: baseScale,
        duration: 320,
        ease: 'Back.easeOut',
      });
    }
  }

  private getTableGeometry(): { cx: number; cy: number; tableRadius: number } {
    const w = this.scale.width;
    const h = this.scale.height;
    const isShort = h < 520;
    const cx = w * 0.5;
    const cy = isShort ? h * 0.40 : h * 0.36;
    const tableRadius = Math.max(70, Math.min(w * 0.20, h * 0.19, 165));
    return { cx, cy, tableRadius };
  }

  private layoutScene(): void {
    if (!this.bg || !this.scale) return;
    const w = this.scale.width;
    const h = this.scale.height;

    // Cover scaling for council_chamber.png (2048x1024) — always fill full viewport edge-to-edge
    const scaleX = w / this.bg.width;
    const scaleY = h / this.bg.height;
    const coverScale = Math.max(scaleX, scaleY) * 1.06;
    const { cx, cy, tableRadius } = this.getTableGeometry();

    this.bg.setPosition(w * 0.5, h * 0.5);
    this.bg.setScale(coverScale);

    this.alertOverlay.setPosition(w * 0.5, h * 0.5);
    this.alertOverlay.setSize(w, h);

    const sealScale = Math.max(0.24, Math.min(0.46, (tableRadius * 0.84) / 256));
    this.sealSprite.setPosition(cx, cy);
    this.sealSprite.setScale(sealScale);
    this.sealSprite.setData('baseScale', sealScale);

    const avatarScale = Math.max(0.18, Math.min(0.28, (tableRadius * 0.44) / 256));
    const seatRadius = tableRadius * 1.24;

    for (const node of this.advisorNodes) {
      const ax = cx + Math.cos(node.angle) * seatRadius * 1.35;
      const ay = cy + Math.sin(node.angle) * seatRadius * 0.82;
      node.container.setPosition(ax, ay);
      node.avatar.setScale(avatarScale);
      const r = 128 * avatarScale;
      node.nameText.setPosition(0, r + 13);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsed += dt;

    // Smoothly interpolate displayed meters
    const keys: MeterKey[] = ['innovation', 'rights', 'equity', 'safety'];
    for (const k of keys) {
      this.displayMeters[k] += (this.meters[k] - this.displayMeters[k]) * Math.min(1, dt * 6);
    }

    // Subtle alert tint
    if (this.alertMode) {
      const pulse = 0.34 + Math.sin(this.elapsed * 4.5) * 0.08;
      this.alertOverlay.setFillStyle(0x2a0c14, pulse);
    } else {
      this.alertOverlay.setFillStyle(0x0b1322, 0.28);
    }

    // Gentle seal rotation
    if (this.sealSprite) {
      this.sealSprite.rotation = Math.sin(this.elapsed * 0.35) * 0.04;
    }

    this.drawTableRings();
    this.drawAdvisors();
    this.drawEffects(dt);
  }

  private drawTableRings(): void {
    const g = this.tableGraphics;
    g.clear();

    const { cx, cy, tableRadius } = this.getTableGeometry();

    // Outer subtle gold halo
    const haloColor = this.alertMode ? 0xf87171 : 0xe6c16c;
    const haloAlpha = this.alertMode
      ? 0.24 + Math.sin(this.elapsed * 5) * 0.1
      : 0.16 + Math.sin(this.elapsed * 1.5) * 0.04;

    g.lineStyle(2, haloColor, haloAlpha);
    g.strokeCircle(cx, cy, tableRadius * 0.92);

    // 4 Synchronized Ethical Balance Arcs around the central council seal
    const arcRadius = tableRadius * 0.68;
    const arcThickness = Math.max(5, tableRadius * 0.055);
    const quadrantSpecs: Array<{ key: MeterKey; startDeg: number; endDeg: number }> = [
      { key: 'innovation', startDeg: -172, endDeg: -98 },
      { key: 'rights', startDeg: -82, endDeg: -8 },
      { key: 'equity', startDeg: 8, endDeg: 82 },
      { key: 'safety', startDeg: 98, endDeg: 172 },
    ];

    for (const spec of quadrantSpecs) {
      const val = Phaser.Math.Clamp(this.displayMeters[spec.key], 0, 100);
      const isOutOfZone = val < 25 || val > 85;
      const hex = parseInt(METER_META[spec.key].color.replace('#', ''), 16);
      const startRad = Phaser.Math.DegToRad(spec.startDeg);
      const fullEndRad = Phaser.Math.DegToRad(spec.endDeg);
      const fillEndRad = Phaser.Math.Linear(startRad, fullEndRad, val / 100);

      // Track background
      g.lineStyle(arcThickness, 0x0f1a2e, 0.72);
      g.beginPath();
      g.arc(cx, cy, arcRadius, startRad, fullEndRad, false);
      g.strokePath();

      // Active value fill
      const strokeColor = isOutOfZone && Math.sin(this.elapsed * 7) > 0 ? 0xf87171 : hex;
      g.lineStyle(arcThickness, strokeColor, 0.92);
      g.beginPath();
      g.arc(cx, cy, arcRadius, startRad, fillEndRad, false);
      g.strokePath();
    }
  }

  private drawAdvisors(): void {
    const { cx, cy, tableRadius } = this.getTableGeometry();
    const seatRadius = tableRadius * 1.24;

    for (const node of this.advisorNodes) {
      const isActive = node.id === this.activeAdvisor;
      const bob = Math.sin(this.elapsed * 2.1 + node.baseYOffset) * 2.2;
      const ax = cx + Math.cos(node.angle) * seatRadius * 1.35;
      const ay = cy + Math.sin(node.angle) * seatRadius * 0.82 + bob;
      node.container.setPosition(ax, ay);

      const profile = ADVISORS.find((a) => a.id === node.id)!;
      const accentHex = parseInt(profile.accent.replace('#', ''), 16);
      const r = 128 * node.avatar.scaleX + 5;

      node.ring.clear();
      // Soft dark backing disc
      node.ring.fillStyle(0x0d1729, 0.86);
      node.ring.fillCircle(0, 0, r);

      if (isActive) {
        const pulseR = r + 4 + Math.sin(this.elapsed * 5) * 2.5;
        node.ring.lineStyle(2.5, accentHex, 0.92);
        node.ring.strokeCircle(0, 0, pulseR);
      } else {
        node.ring.lineStyle(1.5, 0xe6c16c, 0.42);
        node.ring.strokeCircle(0, 0, r);
      }

      node.badgeBg.clear();
      const tw = node.nameText.width + 12;
      node.badgeBg.fillStyle(0x0b1322, 0.84);
      node.badgeBg.fillRoundedRect(-tw / 2, r + 4, tw, 18, 6);
    }
  }

  private drawEffects(dt: number): void {
    const g = this.fxGraphics;
    g.clear();

    // Update & draw ripple rings
    for (let i = this.rippleRings.length - 1; i >= 0; i--) {
      const ring = this.rippleRings[i];
      ring.radius += dt * 210;
      ring.alpha -= dt * 1.15;
      if (ring.alpha <= 0 || ring.radius >= ring.maxRadius) {
        this.rippleRings.splice(i, 1);
        continue;
      }
      g.lineStyle(3, ring.color, ring.alpha);
      g.strokeCircle(ring.x, ring.y, ring.radius);
    }

    // Update & draw subtle ambient dust
    const w = this.scale.width;
    const h = this.scale.height;
    for (const p of this.ambientDust) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
      g.fillStyle(this.alertMode ? 0xfca5a5 : 0xe6c16c, p.alpha);
      g.fillCircle(p.x, p.y, p.r);
    }
  }
}
