import { ScaleToken } from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  shape: 'diamond' | 'circle' | 'ring';
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
  phase: number;
}

export interface ScaleVisualState {
  mode: 'title' | 'playing' | 'gameover';
  leftLabel: string;
  rightLabel: string;
  leftSubtext: string;
  rightSubtext: string;
  tokens: ScaleToken[];
  soldierMeter: number; // 0..100
  scoutMeter: number; // 0..100
  isBalanced: boolean;
}

export class ScaleCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  // Physics state of the beam (radians: negative = tilted left/down, positive = tilted right/down)
  private angle = -0.22;
  private angularVel = 0;
  private targetAngle = -0.22;
  private equilibriumGlow = 0;
  private pulseRing = 0;

  private particles: Particle[] = [];
  private dust: DustMote[] = [];

  private state: ScaleVisualState = {
    mode: 'title',
    leftLabel: 'OLD BELIEF',
    rightLabel: 'NEW EVIDENCE',
    leftSubtext: '',
    rightSubtext: '',
    tokens: [],
    soldierMeter: 60,
    scoutMeter: 20,
    isBalanced: false
  };

  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    for (let i = 0; i < 36; i++) {
      this.dust.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.1,
        speed: 0.008 + Math.random() * 0.014,
        alpha: 0.14 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2
      });
    }

    this.onResizeBound = () => this.resize();
    window.addEventListener('resize', this.onResizeBound);
    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public setState(next: Partial<ScaleVisualState>): void {
    this.state = { ...this.state, ...next };
    this.recomputeTargetAngle();
  }

  public getAngle(): number {
    return this.angle;
  }

  private recomputeTargetAngle(): void {
    if (this.state.mode === 'title') {
      this.targetAngle = 0;
      return;
    }
    if (this.state.isBalanced) {
      this.targetAngle = 0;
      return;
    }
    let leftW = 1.0;
    let rightW = 1.0;
    for (const t of this.state.tokens) {
      if (t.side === 'left') leftW += t.weight;
      else rightW += t.weight;
    }
    const diff = rightW - leftW; // positive => right heavier => positive angle
    const clamped = Math.max(-0.34, Math.min(0.34, diff * 0.055));
    this.targetAngle = clamped;
  }

  public triggerClearBurst(side: 'left' | 'right', color = '#38d9c0'): void {
    const geom = this.getScaleGeometry();
    const pan = side === 'left' ? geom.leftPan : geom.rightPan;
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        x: pan.x + (Math.random() - 0.5) * 30,
        y: pan.y - 12 + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 35,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        size: 3 + Math.random() * 4,
        color,
        shape: i % 2 === 0 ? 'diamond' : 'circle'
      });
    }
    // Kick beam slightly
    this.angularVel += side === 'left' ? 0.55 : -0.45;
  }

  public triggerBalanceCelebration(): void {
    const geom = this.getScaleGeometry();
    this.pulseRing = 1.0;
    for (let i = 0; i < 34; i++) {
      const a = (Math.PI * 2 * i) / 34;
      const spd = 70 + Math.random() * 130;
      this.particles.push({
        x: geom.cx,
        y: geom.pivotY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.45,
        size: 3.5 + Math.random() * 4.5,
        color: i % 3 === 0 ? '#f5d78e' : '#38d9c0',
        shape: 'diamond'
      });
    }
  }

  public triggerSoldierShake(): void {
    this.angularVel -= 0.7;
    const geom = this.getScaleGeometry();
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 65;
      this.particles.push({
        x: geom.leftPan.x,
        y: geom.leftPan.y - 10,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 15,
        life: 0,
        maxLife: 0.45,
        size: 3,
        color: '#ef5b5b',
        shape: 'circle'
      });
    }
  }

  public step(dt: number): void {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    // Target angle with gentle breathing sway on title
    let goal = this.targetAngle;
    if (this.state.mode === 'title') {
      goal = Math.sin(this.time * 0.85) * 0.14;
    } else if (this.state.isBalanced) {
      goal = Math.sin(this.time * 1.1) * 0.012;
    }

    // Spring-damper physics
    const stiffness = 24.0;
    const damping = 5.4;
    const accel = (goal - this.angle) * stiffness - this.angularVel * damping;
    this.angularVel += accel * clampedDt;
    this.angle += this.angularVel * clampedDt;

    const targetGlow = this.state.isBalanced ? 1 : 0;
    this.equilibriumGlow += (targetGlow - this.equilibriumGlow) * Math.min(1, clampedDt * 4.5);

    if (this.pulseRing > 0) {
      this.pulseRing = Math.max(0, this.pulseRing - clampedDt * 1.15);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vy += 40 * clampedDt;
      p.vx *= 0.985;
    }
  }

  private getScaleGeometry() {
    const w = this.width;
    const h = this.height;
    const isShort = h < 500;
    const isNarrow = w < 640;

    const cx = w * 0.5;
    let pivotY: number;
    if (this.state.mode === 'title') {
      pivotY = h * 0.48;
    } else if (isShort) {
      pivotY = h * 0.28;
    } else if (isNarrow) {
      pivotY = h * 0.37;
    } else {
      pivotY = h * 0.37;
    }

    const halfBeam = Math.min(w * 0.26, isShort ? 145 : isNarrow ? 102 : 215);
    const chainLen = Math.min(h * 0.13, isShort ? 48 : isNarrow ? 64 : 88);
    const panWidth = Math.min(halfBeam * 0.78, isNarrow ? 84 : 132);

    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);

    const leftHookX = cx - halfBeam * cos;
    const leftHookY = pivotY - halfBeam * sin;
    const rightHookX = cx + halfBeam * cos;
    const rightHookY = pivotY + halfBeam * sin;

    const sway = Math.sin(this.time * 2.1) * 2.2 - this.angularVel * 8;

    return {
      cx,
      pivotY,
      halfBeam,
      chainLen,
      panWidth,
      leftHook: { x: leftHookX, y: leftHookY },
      rightHook: { x: rightHookX, y: rightHookY },
      leftPan: { x: leftHookX + sway, y: leftHookY + chainLen },
      rightPan: { x: rightHookX + sway, y: rightHookY + chainLen }
    };
  }

  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Deep slate/navy radial backdrop
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, '#162844');
    bg.addColorStop(0.52, '#0d1a2e');
    bg.addColorStop(1, '#070e1a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const geom = this.getScaleGeometry();

    // 2. Mirror-and-compass geometric vector backdrop
    this.drawCompassBackdrop(ctx, geom.cx, geom.pivotY, Math.min(w, h));

    // 3. Ambient dust motes
    for (const d of this.dust) {
      const yPos = ((d.y - this.time * d.speed) % 1 + 1) % 1;
      const xPos = d.x + Math.sin(this.time * 0.5 + d.phase) * 0.012;
      ctx.fillStyle = `rgba(217, 177, 95, ${d.alpha * (0.65 + 0.35 * Math.sin(this.time * 1.4 + d.phase))})`;
      ctx.beginPath();
      ctx.arc(xPos * w, yPos * h, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Equilibrium expansion ring
    if (this.pulseRing > 0) {
      const progress = 1 - this.pulseRing;
      ctx.save();
      ctx.strokeStyle = `rgba(56, 217, 192, ${this.pulseRing * 0.65})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(geom.cx, geom.pivotY, 32 + progress * 210, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Draw Balance Scale Fulcrum
    this.drawFulcrumStand(ctx, geom);
    this.drawBeamAndPans(ctx, geom);

    // 6. Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      if (p.shape === 'diamond') {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawCompassBackdrop(ctx: CanvasRenderingContext2D, cx: number, cy: number, minDim: number): void {
    ctx.save();
    ctx.translate(cx, cy);

    // Mirror vertical reflection axis
    const axisGrad = ctx.createLinearGradient(0, -minDim * 0.55, 0, minDim * 0.55);
    axisGrad.addColorStop(0, 'rgba(56, 217, 192, 0)');
    axisGrad.addColorStop(0.5, 'rgba(217, 177, 95, 0.22)');
    axisGrad.addColorStop(1, 'rgba(56, 217, 192, 0)');
    ctx.strokeStyle = axisGrad;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -minDim * 0.55);
    ctx.lineTo(0, minDim * 0.55);
    ctx.stroke();

    // Subtle mirror sheen diagonal lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 90 - 160, -minDim * 0.5);
      ctx.lineTo(i * 90 + 160, minDim * 0.5);
      ctx.stroke();
    }

    // Rotating outer astrolabe compass ring
    const outerR = Math.min(minDim * 0.44, 300);
    ctx.save();
    ctx.rotate(this.time * 0.035);
    ctx.strokeStyle = 'rgba(217, 177, 95, 0.16)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 177, 95, 0.1)';
    ctx.beginPath();
    ctx.arc(0, 0, outerR * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick marks
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const major = i % 9 === 0;
      const r1 = outerR * (major ? 0.91 : 0.95);
      const r2 = outerR;
      ctx.strokeStyle = major ? 'rgba(245, 215, 142, 0.34)' : 'rgba(217, 177, 95, 0.16)';
      ctx.lineWidth = major ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }
    ctx.restore();

    // Counter-rotating inner compass star
    ctx.save();
    ctx.rotate(-this.time * 0.025);
    const innerR = outerR * 0.52;
    ctx.strokeStyle = 'rgba(56, 217, 192, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();

    // 4-point compass rose behind pivot
    ctx.fillStyle = 'rgba(217, 177, 95, 0.06)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -innerR * 0.92);
      ctx.lineTo(10, -10);
      ctx.lineTo(0, 0);
      ctx.lineTo(-10, -10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  private drawFulcrumStand(
    ctx: CanvasRenderingContext2D,
    geom: ReturnType<ScaleCanvas['getScaleGeometry']>
  ): void {
    const { cx, pivotY, chainLen } = geom;
    const baseY = pivotY + chainLen + 36;

    // Soft ambient glow behind pivot based on Soldier vs Scout
    const glowColor =
      this.equilibriumGlow > 0.35
        ? `rgba(56, 217, 192, ${0.24 + this.equilibriumGlow * 0.25})`
        : this.state.soldierMeter > this.state.scoutMeter
          ? 'rgba(239, 91, 91, 0.2)'
          : 'rgba(56, 217, 192, 0.2)';
    const pivotGlow = ctx.createRadialGradient(cx, pivotY, 4, cx, pivotY, 86);
    pivotGlow.addColorStop(0, glowColor);
    pivotGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pivotGlow;
    ctx.beginPath();
    ctx.arc(cx, pivotY, 86, 0, Math.PI * 2);
    ctx.fill();

    // Central brass pillar
    const pillarGrad = ctx.createLinearGradient(cx - 10, pivotY, cx + 10, pivotY);
    pillarGrad.addColorStop(0, '#7c5d24');
    pillarGrad.addColorStop(0.5, '#f2d388');
    pillarGrad.addColorStop(1, '#7c5d24');

    ctx.fillStyle = pillarGrad;
    ctx.beginPath();
    ctx.moveTo(cx - 5, pivotY + 12);
    ctx.lineTo(cx + 5, pivotY + 12);
    ctx.lineTo(cx + 12, baseY - 12);
    ctx.lineTo(cx - 12, baseY - 12);
    ctx.closePath();
    ctx.fill();

    // Triangular fulcrum prism
    ctx.fillStyle = '#15253f';
    ctx.strokeStyle = '#d9b15f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY - 2);
    ctx.lineTo(cx + 22, pivotY + 34);
    ctx.lineTo(cx - 22, pivotY + 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pedestal base
    ctx.fillStyle = pillarGrad;
    ctx.beginPath();
    ctx.roundRect(cx - 64, baseY - 12, 128, 12, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 244, 214, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Equilibrium indicator needle at top of pivot
    const needleLen = 28;
    ctx.save();
    ctx.translate(cx, pivotY);
    // Ideal vertical marker
    ctx.strokeStyle = 'rgba(245, 215, 142, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -needleLen - 10);
    ctx.lineTo(0, -needleLen - 3);
    ctx.stroke();

    // Moving needle
    ctx.rotate(this.angle);
    ctx.strokeStyle = this.state.isBalanced ? '#64f4dc' : '#f5d78e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -needleLen);
    ctx.stroke();
    ctx.beginPath();
    ctx.fillStyle = this.state.isBalanced ? '#64f4dc' : '#f5d78e';
    ctx.arc(0, -needleLen, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawBeamAndPans(
    ctx: CanvasRenderingContext2D,
    geom: ReturnType<ScaleCanvas['getScaleGeometry']>
  ): void {
    const { cx, pivotY, halfBeam, panWidth, leftHook, rightHook, leftPan, rightPan } = geom;

    // 1. Suspension chains
    ctx.strokeStyle = 'rgba(217, 177, 95, 0.72)';
    ctx.lineWidth = 1.6;
    const drawChains = (hook: { x: number; y: number }, pan: { x: number; y: number }) => {
      ctx.beginPath();
      ctx.moveTo(hook.x, hook.y);
      ctx.lineTo(pan.x - panWidth * 0.44, pan.y);
      ctx.moveTo(hook.x, hook.y);
      ctx.lineTo(pan.x + panWidth * 0.44, pan.y);
      ctx.stroke();
    };
    drawChains(leftHook, leftPan);
    drawChains(rightHook, rightPan);

    // 2. Balance Beam
    ctx.save();
    ctx.translate(cx, pivotY);
    ctx.rotate(this.angle);

    const beamGrad = ctx.createLinearGradient(-halfBeam, -5, halfBeam, 5);
    beamGrad.addColorStop(0, '#9b7733');
    beamGrad.addColorStop(0.25, '#f2d388');
    beamGrad.addColorStop(0.5, '#d9b15f');
    beamGrad.addColorStop(0.75, '#f2d388');
    beamGrad.addColorStop(1, '#9b7733');

    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.roundRect(-halfBeam - 6, -4.5, (halfBeam + 6) * 2, 9, 4.5);
    ctx.fill();

    // End caps
    ctx.fillStyle = '#fff0c4';
    ctx.beginPath();
    ctx.arc(-halfBeam, 0, 5.5, 0, Math.PI * 2);
    ctx.arc(halfBeam, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Central compass jewel
    ctx.fillStyle = '#0f1c31';
    ctx.strokeStyle = '#f5d78e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.state.isBalanced ? '#38d9c0' : '#ef5b5b';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Pans + Weight Tokens + Labels
    this.drawPan(ctx, leftPan.x, leftPan.y, panWidth, 'left');
    this.drawPan(ctx, rightPan.x, rightPan.y, panWidth, 'right');
  }

  private drawPan(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    panWidth: number,
    side: 'left' | 'right'
  ): void {
    const isLeft = side === 'left';
    const accent = isLeft
      ? this.state.isBalanced
        ? '#38d9c0'
        : '#ef5b5b'
      : '#38d9c0';

    // Pan tokens stacked cleanly on the dish
    const tokens = this.state.tokens.filter((t) => t.side === side);
    const cols = Math.min(3, Math.max(1, tokens.length));
    tokens.forEach((tok, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const spacing = 22;
      const startX = px - ((cols - 1) * spacing) / 2;
      const tx = startX + col * spacing;
      const ty = py - 11 - row * 17;

      ctx.save();
      ctx.translate(tx, ty);
      if (tok.kind === 'rationalization' || tok.kind === 'sunk') {
        // Jagged crimson-amber rationalization weight
        ctx.fillStyle = tok.kind === 'sunk' ? '#c93c3c' : '#ef6b5b';
        ctx.strokeStyle = '#ffd1c2';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(9, -2);
        ctx.lineTo(6, 7);
        ctx.lineTo(-6, 7);
        ctx.lineTo(-9, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (tok.kind === 'fact') {
        // Warm brass square fact token
        ctx.fillStyle = '#d9b15f';
        ctx.strokeStyle = '#fff3cf';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(-7, -7, 14, 14, 3);
        ctx.fill();
        ctx.stroke();
      } else {
        // Glowing cyan-teal Scout/Evidence crystal
        ctx.fillStyle = '#38d9c0';
        ctx.strokeStyle = '#c8fff5';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(8, 0);
        ctx.lineTo(0, 8);
        ctx.lineTo(-8, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    });

    // Brass pan dish
    const dishGrad = ctx.createLinearGradient(px - panWidth * 0.5, py, px + panWidth * 0.5, py);
    dishGrad.addColorStop(0, '#8d6a29');
    dishGrad.addColorStop(0.5, '#f5d78e');
    dishGrad.addColorStop(1, '#8d6a29');

    ctx.fillStyle = dishGrad;
    ctx.beginPath();
    ctx.moveTo(px - panWidth * 0.5, py);
    ctx.lineTo(px + panWidth * 0.5, py);
    ctx.quadraticCurveTo(px, py + 18, px - panWidth * 0.5, py);
    ctx.closePath();
    ctx.fill();

    // Subtle neon rim glow under pan
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px - panWidth * 0.48, py + 1);
    ctx.lineTo(px + panWidth * 0.48, py + 1);
    ctx.stroke();

    // Labels under pans (only during playing mode to avoid cluttering Title)
    if (this.state.mode === 'playing') {
      const label = isLeft ? this.state.leftLabel : this.state.rightLabel;
      const sub = isLeft ? this.state.leftSubtext : this.state.rightSubtext;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '700 12px VarelaBody, sans-serif';
      ctx.fillStyle = isLeft && !this.state.isBalanced ? '#ffb4b4' : '#9ff7e8';
      ctx.fillText(label, px, py + 26);

      if (sub && this.width >= 520) {
        ctx.font = '400 12px VarelaBody, sans-serif';
        ctx.fillStyle = 'rgba(226, 236, 248, 0.85)';
        const clipped = sub.length > 34 ? sub.slice(0, 33) + '…' : sub;
        ctx.fillText(clipped, px, py + 43);
      }
      ctx.restore();
    }
  }

  public dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
  }
}
