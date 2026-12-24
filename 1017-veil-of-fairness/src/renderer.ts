import { CITIZEN_ARCHETYPES } from './data';
import { GameScreen, PlayPhase } from './types';

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface WheelHitRect {
  cx: number;
  cy: number;
  radius: number;
}

export interface RenderState {
  screen: GameScreen;
  phase: PlayPhase;
  targetScaleTilt: number; // -1 to 1
  fairnessIndex: number; // 0 to 100
  budgetBalance: number;
  veilTargetOpen: number; // 0 = closed (behind veil), 1 = parted open
  wheelAngle: number; // radians
  wheelSpinning: boolean;
  clapperKick: number; // 0..1
  highlightedSegment: number | null;
  shockActive: boolean;
}

export class VectorSceneRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  // Smooth spring physics for the Balance Scale Fulcrum
  private scaleAngle = 0;
  private scaleVelocity = 0;
  private veilOpen = 0;

  private motes: DustMote[] = [];
  private sparkles: Sparkle[] = [];
  public wheelRect: WheelHitRect = { cx: 0, cy: 0, radius: 0 };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;
    this.initMotes();
    this.resize();
  }

  private initMotes(): void {
    this.motes = [];
    for (let i = 0; i < 42; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.005 - Math.random() * 0.012,
        alpha: 0.2 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth || 1280;
    this.height = window.innerHeight || 720;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  }

  public burstSparkles(cx: number, cy: number, color = '#FDE68A', count = 20): void {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const spd = 45 + Math.random() * 140;
      this.sparkles.push({
        x: cx,
        y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  public update(dt: number, state: RenderState): void {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    // Spring-damper physics for the Balance Scale Fulcrum
    const targetAngle =
      state.screen === 'title'
        ? Math.sin(this.time * 0.9) * 0.09
        : state.targetScaleTilt * 0.34;
    const stiffness = 24;
    const damping = 5.4;
    const accel = (targetAngle - this.scaleAngle) * stiffness - this.scaleVelocity * damping;
    this.scaleVelocity += accel * clampedDt;
    this.scaleAngle += this.scaleVelocity * clampedDt;

    // Smooth Veil of Ignorance curtain transition
    const veilSpeed = 2.6;
    this.veilOpen += (state.veilTargetOpen - this.veilOpen) * Math.min(1, clampedDt * veilSpeed);

    // Update ambient motes
    for (const m of this.motes) {
      m.x += m.vx * clampedDt;
      m.y += m.vy * clampedDt;
      if (m.y < -0.04) {
        m.y = 1.04;
        m.x = Math.random();
      }
      if (m.x < -0.04) m.x = 1.04;
      if (m.x > 1.04) m.x = -0.04;
    }

    // Update sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += clampedDt;
      s.x += s.vx * clampedDt;
      s.y += s.vy * clampedDt;
      s.vx *= 0.95;
      s.vy *= 0.95;
      if (s.life >= s.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  public render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawBackdrop(ctx, state);
    this.drawSacredGeometry(ctx);
    this.drawMotes(ctx);

    const isPortrait = this.height > this.width && this.width < 700;
    const isShortLandscape = this.height < 460 && this.width > this.height;

    if (state.screen === 'title') {
      const scaleX = this.width * 0.5;
      const scaleY = isShortLandscape ? this.height * 0.28 : isPortrait ? this.height * 0.31 : this.height * 0.33;
      const scaleSize = Math.min(this.width * 0.32, this.height * 0.33, 205);
      this.drawBalanceScale(ctx, scaleX, scaleY, scaleSize, state);
      this.drawVeilCurtain(ctx, 1 - this.veilOpen);
      this.wheelRect = { cx: 0, cy: 0, radius: 0 };
    } else if (state.phase === 'testing') {
      // Wheel takes center-left hero space; subtle scale sits behind/above
      const wheelCx = isPortrait ? this.width * 0.5 : this.width * 0.27;
      const wheelCy = isPortrait ? this.height * 0.295 : this.height * 0.49;
      const wheelRadius = isPortrait
        ? Math.min(this.width * 0.25, this.height * 0.12, 98)
        : isShortLandscape
        ? Math.min(this.width * 0.18, this.height * 0.33, 125)
        : Math.min(this.width * 0.21, this.height * 0.31, 192);

      this.wheelRect = { cx: wheelCx, cy: wheelCy, radius: wheelRadius };
      this.drawBirthWheel(ctx, wheelCx, wheelCy, wheelRadius, state);
      if (this.veilOpen < 0.98) {
        this.drawVeilCurtain(ctx, 1 - this.veilOpen);
      }
    } else {
      // Drafting, Review, or Complete: prominent animated Balance Scale Fulcrum
      const scaleX = isPortrait ? this.width * 0.5 : this.width * 0.23;
      const scaleY = isPortrait ? this.height * 0.22 : this.height * 0.44;
      const scaleSize = isPortrait
        ? Math.min(this.width * 0.27, this.height * 0.15, 115)
        : isShortLandscape
        ? Math.min(this.width * 0.17, this.height * 0.28, 110)
        : Math.min(this.width * 0.19, this.height * 0.28, 178);
      this.drawBalanceScale(ctx, scaleX, scaleY, scaleSize, state);
      this.drawVeilCurtain(ctx, (1 - this.veilOpen) * 0.72);
      this.wheelRect = { cx: 0, cy: 0, radius: 0 };
    }

    this.drawSparkles(ctx);
    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const grad = ctx.createRadialGradient(
      this.width * 0.42,
      this.height * 0.32,
      20,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.85,
    );
    if (state.shockActive && state.screen === 'playing') {
      grad.addColorStop(0, '#2E1A47');
      grad.addColorStop(0.55, '#1E1B4B');
      grad.addColorStop(1, '#0B1120');
    } else {
      grad.addColorStop(0, '#23205D');
      grad.addColorStop(0.52, '#15193B');
      grad.addColorStop(1, '#0A0F24');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawSacredGeometry(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    const cx = this.width * 0.5;
    const cy = this.height * 0.48;
    const maxR = Math.min(this.width, this.height) * 0.55;

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * (i * 0.34), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Slowly rotating compass ticks
    ctx.translate(cx, cy);
    ctx.rotate(this.time * 0.03);
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.07)';
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * maxR * 0.34, Math.sin(a) * maxR * 0.34);
      ctx.lineTo(Math.cos(a) * maxR * 1.02, Math.sin(a) * maxR * 1.02);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawMotes(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const m of this.motes) {
      const twinkle = 0.55 + 0.45 * Math.sin(this.time * 2.1 + m.phase);
      ctx.fillStyle = `rgba(253, 230, 138, ${m.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBalanceScale(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    state: RenderState,
  ): void {
    ctx.save();
    ctx.translate(cx, cy);

    // Aura glow behind fulcrum reflecting fairness/balance
    const isBalanced = Math.abs(this.scaleAngle) < 0.08 && state.budgetBalance >= 0 && state.fairnessIndex >= 60;
    const auraColor =
      state.budgetBalance < 0
        ? 'rgba(251, 113, 133, 0.24)'
        : isBalanced
        ? 'rgba(52, 211, 153, 0.24)'
        : 'rgba(245, 158, 11, 0.22)';

    const aura = ctx.createRadialGradient(0, -size * 0.1, size * 0.1, 0, -size * 0.1, size * 1.15);
    aura.addColorStop(0, auraColor);
    aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -size * 0.1, size * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Base pedestal
    const baseY = size * 0.62;
    const goldGrad = ctx.createLinearGradient(-size * 0.45, baseY - 20, size * 0.45, baseY + 14);
    goldGrad.addColorStop(0, '#B45309');
    goldGrad.addColorStop(0.5, '#FDE68A');
    goldGrad.addColorStop(1, '#B45309');

    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.roundRect(-size * 0.42, baseY, size * 0.84, size * 0.1, 6);
    ctx.fill();

    ctx.beginPath();
    ctx.roundRect(-size * 0.26, baseY - size * 0.08, size * 0.52, size * 0.09, 5);
    ctx.fill();

    // Central Fulcrum Pillar
    const pillarTopY = -size * 0.48;
    const pillarGrad = ctx.createLinearGradient(-10, pillarTopY, 10, baseY);
    pillarGrad.addColorStop(0, '#FDE68A');
    pillarGrad.addColorStop(0.5, '#F59E0B');
    pillarGrad.addColorStop(1, '#92400E');

    ctx.fillStyle = pillarGrad;
    ctx.beginPath();
    ctx.moveTo(-size * 0.04, pillarTopY);
    ctx.lineTo(size * 0.04, pillarTopY);
    ctx.lineTo(size * 0.08, baseY - size * 0.07);
    ctx.lineTo(-size * 0.08, baseY - size * 0.07);
    ctx.closePath();
    ctx.fill();

    // Fulcrum Pivot Crest
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, pillarTopY, size * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner glowing diamond at fulcrum
    ctx.fillStyle = isBalanced ? '#34D399' : state.budgetBalance < 0 ? '#FB7185' : '#FDE68A';
    ctx.beginPath();
    ctx.moveTo(0, pillarTopY - size * 0.045);
    ctx.lineTo(size * 0.045, pillarTopY);
    ctx.lineTo(0, pillarTopY + size * 0.045);
    ctx.lineTo(-size * 0.045, pillarTopY);
    ctx.closePath();
    ctx.fill();

    // Tilting Beam
    const beamHalf = size * 0.78;
    const leftX = -Math.cos(this.scaleAngle) * beamHalf;
    const leftY = pillarTopY - Math.sin(this.scaleAngle) * beamHalf;
    const rightX = Math.cos(this.scaleAngle) * beamHalf;
    const rightY = pillarTopY + Math.sin(this.scaleAngle) * beamHalf;

    ctx.save();
    ctx.translate(0, pillarTopY);
    ctx.rotate(this.scaleAngle);
    const beamGrad = ctx.createLinearGradient(-beamHalf, -6, beamHalf, 6);
    beamGrad.addColorStop(0, '#F59E0B');
    beamGrad.addColorStop(0.5, '#FEF3C7');
    beamGrad.addColorStop(1, '#F59E0B');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = Math.max(4, size * 0.045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-beamHalf, 0);
    ctx.lineTo(beamHalf, 0);
    ctx.stroke();

    // Decorative end finials
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.arc(-beamHalf, 0, size * 0.045, 0, Math.PI * 2);
    ctx.arc(beamHalf, 0, size * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Left Pan ("Fairness") & Right Pan ("Prosperity")
    this.drawScalePan(ctx, leftX, leftY, size, 'Fairness', '#FDE68A');
    this.drawScalePan(ctx, rightX, rightY, size, 'Prosperity', '#93C5FD');

    ctx.restore();
  }

  private drawScalePan(
    ctx: CanvasRenderingContext2D,
    anchorX: number,
    anchorY: number,
    size: number,
    label: string,
    accent: string,
  ): void {
    const chainLen = size * 0.44;
    const panW = size * 0.42;
    const panY = anchorY + chainLen;

    // Hanging chains
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(anchorX - panW * 0.45, panY);
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(anchorX + panW * 0.45, panY);
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(anchorX, panY);
    ctx.stroke();

    // Dish bowl
    const dishGrad = ctx.createLinearGradient(anchorX - panW * 0.5, panY, anchorX + panW * 0.5, panY + size * 0.14);
    dishGrad.addColorStop(0, '#B45309');
    dishGrad.addColorStop(0.5, '#FDE68A');
    dishGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = dishGrad;
    ctx.beginPath();
    ctx.moveTo(anchorX - panW * 0.52, panY);
    ctx.quadraticCurveTo(anchorX, panY + size * 0.2, anchorX + panW * 0.52, panY);
    ctx.closePath();
    ctx.fill();

    // Subtle glowing orb resting on pan
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(anchorX, panY - size * 0.04, size * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Label below pan
    if (size >= 95) {
      ctx.font = `700 ${Math.max(11, Math.round(size * 0.085))}px VarelaRound, sans-serif`;
      ctx.fillStyle = 'rgba(254, 252, 232, 0.88)';
      ctx.textAlign = 'center';
      ctx.fillText(label, anchorX, panY + size * 0.21);
    }
  }

  private drawVeilCurtain(ctx: CanvasRenderingContext2D, intensity: number): void {
    if (intensity <= 0.02) return;
    ctx.save();
    ctx.globalAlpha = intensity;

    // Left and right flowing translucent silk curtains that part outward as veilOpen increases
    const openOffset = (1 - intensity) * this.width * 0.52;

    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      const baseX = side === -1 ? -openOffset : this.width + openOffset;
      const grad = ctx.createLinearGradient(
        side === -1 ? baseX : baseX - this.width * 0.45,
        0,
        side === -1 ? baseX + this.width * 0.45 : baseX,
        0,
      );
      if (side === -1) {
        grad.addColorStop(0, 'rgba(30, 27, 75, 0.52)');
        grad.addColorStop(0.7, 'rgba(67, 56, 202, 0.18)');
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else {
        grad.addColorStop(0, 'rgba(245, 158, 11, 0)');
        grad.addColorStop(0.3, 'rgba(67, 56, 202, 0.18)');
        grad.addColorStop(1, 'rgba(30, 27, 75, 0.52)');
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      const edgeStart = side === -1 ? baseX : baseX;
      ctx.moveTo(edgeStart, 0);
      for (let y = 0; y <= this.height; y += 28) {
        const wave = Math.sin(y * 0.012 + this.time * 1.4 + side) * 18;
        const x =
          side === -1
            ? baseX + this.width * 0.36 + wave
            : baseX - this.width * 0.36 + wave;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(edgeStart, this.height);
      ctx.closePath();
      ctx.fill();

      // Golden shimmering thread along curtain hem
      ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let y = 0; y <= this.height; y += 24) {
        const wave = Math.sin(y * 0.012 + this.time * 1.4 + side) * 18;
        const x =
          side === -1
            ? baseX + this.width * 0.36 + wave
            : baseX - this.width * 0.36 + wave;
        if (y === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBirthWheel(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    state: RenderState,
  ): void {
    const count = CITIZEN_ARCHETYPES.length;
    const segAngle = (Math.PI * 2) / count;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer glow
    const glow = ctx.createRadialGradient(0, 0, radius * 0.7, 0, 0, radius * 1.25);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.25)');
    glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Rotating wheel body
    ctx.save();
    ctx.rotate(state.wheelAngle);

    for (let i = 0; i < count; i++) {
      const a0 = i * segAngle - Math.PI / 2;
      const a1 = a0 + segAngle;
      const citizen = CITIZEN_ARCHETYPES[i];
      const isHighlight = state.highlightedSegment === i;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, a0, a1);
      ctx.closePath();

      ctx.fillStyle = isHighlight ? '#B45309' : citizen.wheelColor;
      ctx.fill();

      ctx.strokeStyle = isHighlight ? '#FDE68A' : 'rgba(245, 158, 11, 0.45)';
      ctx.lineWidth = isHighlight ? 2.5 : 1.2;
      ctx.stroke();

      // Segment text
      ctx.save();
      ctx.rotate(a0 + segAngle * 0.5);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isHighlight ? '#FEFCE8' : '#FDE68A';
      const fontSize = Math.max(10, Math.min(13, Math.round(radius * 0.08)));
      ctx.font = `700 ${fontSize}px VarelaRound, sans-serif`;
      ctx.fillText(citizen.name, radius - 14, -4);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
      ctx.font = `400 ${Math.max(8, fontSize - 2)}px VarelaRound, sans-serif`;
      const shortWealth = citizen.wealth === 'Middle-Class' ? 'Mid' : citizen.wealth === 'Low-Income' ? 'Low' : 'Wealthy';
      ctx.fillText(`${shortWealth} • ${citizen.location.slice(0, 3)}`, radius - 14, 8);
      ctx.restore();
    }

    // Brass outer rim
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = Math.max(5, radius * 0.045);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // 10 golden rim pegs
    for (let i = 0; i < count; i++) {
      const a = i * segAngle - Math.PI / 2;
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * radius, Math.sin(a) * radius, Math.max(3, radius * 0.024), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore(); // end rotating body

    // Center hub button
    const hubR = Math.max(24, radius * 0.22);
    const hubGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, hubR);
    hubGrad.addColorStop(0, '#FDE68A');
    hubGrad.addColorStop(0.65, '#F59E0B');
    hubGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = hubGrad;
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 ${Math.max(11, Math.round(hubR * 0.42))}px VarelaRound, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.wheelSpinning ? '...' : 'SPIN', 0, 1);

    // Top Pointer Clapper
    ctx.save();
    ctx.translate(0, -radius - 6);
    ctx.rotate(-state.clapperKick * 0.42);
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 22);
    ctx.lineTo(-12, -4);
    ctx.lineTo(12, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawSparkles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const s of this.sparkles) {
      const alpha = 1 - s.life / s.maxLife;
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
