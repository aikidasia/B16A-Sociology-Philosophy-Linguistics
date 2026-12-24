import { MAX_GENERATIONS } from './data';
import { CivicSimulation } from './simulation';

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const LADDER_RUNGS = [
  { value: 20, label: 'Literacy' },
  { value: 40, label: 'High School' },
  { value: 60, label: 'College/Trade' },
  { value: 80, label: 'Career' },
  { value: 95, label: 'Thriving' },
];

export class MobilityChartRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private slotEl: HTMLElement | null;
  private sim: CivicSimulation;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsed = 0;
  private curveReveal = 1;
  private lastHistoryLen = 1;
  private particles: SparkleParticle[] = [];

  constructor(canvas: HTMLCanvasElement, slotEl: HTMLElement | null, sim: CivicSimulation) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.slotEl = slotEl;
    this.sim = sim;
    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public triggerGenerationAnimation(celebrate: boolean): void {
    this.curveReveal = 0;
    if (celebrate) {
      const rect = this.getChartRect();
      const cx = rect.x + rect.w * 0.65;
      const cy = rect.y + rect.h * 0.45;
      const colors = ['#0F766E', '#14B8A6', '#D97706', '#059669', '#E05A47'];
      for (let i = 0; i < 24; i++) {
        const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.3;
        const speed = 50 + Math.random() * 110;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.45,
          color: colors[i % colors.length],
          size: 3 + Math.random() * 3.5,
        });
      }
    }
  }

  public update(dt: number): void {
    this.elapsed += dt;
    if (this.sim.state.history.length !== this.lastHistoryLen) {
      this.lastHistoryLen = this.sim.state.history.length;
      this.curveReveal = 0;
    }
    if (this.curveReveal < 1) {
      this.curveReveal = Math.min(1, this.curveReveal + dt * 2.1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }
  }

  private getChartRect(): { x: number; y: number; w: number; h: number } {
    if (this.sim.state.screen === 'playing' && this.slotEl) {
      const r = this.slotEl.getBoundingClientRect();
      if (r.width > 120 && r.height > 90) {
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      }
    }
    // Fallback / Title screen panoramic chart area
    const padX = Math.max(36, this.width * 0.08);
    const padY = Math.max(60, this.height * 0.14);
    return {
      x: padX,
      y: padY,
      w: Math.max(260, this.width - padX * 2),
      h: Math.max(200, this.height - padY * 2),
    };
  }

  public render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Warm ivory civic blueprint backdrop
    ctx.fillStyle = '#F6F3EB';
    ctx.fillRect(0, 0, this.width, this.height);
    this.drawBlueprintGrid(ctx);

    // 2. Render live chart either on title screen (ambient preview) or inside chart slot
    const rect = this.getChartRect();
    if (this.sim.state.screen === 'title') {
      this.drawTitlePreviewCurves(ctx, rect);
    } else {
      this.drawMobilityChart(ctx, rect);
    }

    // 3. Celebratory particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  private drawBlueprintGrid(ctx: CanvasRenderingContext2D): void {
    const step = 36;
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x < this.width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
    }
    for (let y = 0; y < this.height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
    }
    ctx.stroke();
  }

  private drawTitlePreviewCurves(
    ctx: CanvasRenderingContext2D,
    rect: { x: number; y: number; w: number; h: number }
  ): void {
    const wave = Math.sin(this.elapsed * 0.9) * 0.5 + 0.5;
    const ptsA = [78, 81, 83, 86, 89];
    const ptsB = [32, 42 + wave * 4, 52 + wave * 8, 64 + wave * 10, 76 + wave * 10];
    this.renderCurvesCore(ctx, rect, ptsA, ptsB, null, 1, true);
  }

  private drawMobilityChart(
    ctx: CanvasRenderingContext2D,
    rect: { x: number; y: number; w: number; h: number }
  ): void {
    // Crisp high-contrast chart surface inside the transparent DOM slot
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    const history = this.sim.state.history;
    const ptsA = history.map((h) => h.mobilityA);
    const ptsB = history.map((h) => h.mobilityB);

    const projected =
      this.sim.state.screen === 'playing' && this.sim.state.generation < MAX_GENERATIONS
        ? this.sim.getProjectedNextGen()
        : null;

    const ease = 1 - Math.pow(1 - this.curveReveal, 3);
    this.renderCurvesCore(ctx, rect, ptsA, ptsB, projected, ease, false);
  }

  private renderCurvesCore(
    ctx: CanvasRenderingContext2D,
    rect: { x: number; y: number; w: number; h: number },
    ptsA: number[],
    ptsB: number[],
    projected: { mobilityA: number; mobilityB: number; gap: number } | null,
    ease: number,
    ambientMode: boolean
  ): void {
    const padLeft = rect.w < 420 ? 34 : 122;
    const padRight = 24;
    const padTop = 18;
    const padBottom = 28;

    const plotX = rect.x + padLeft;
    const plotY = rect.y + padTop;
    const plotW = Math.max(80, rect.w - padLeft - padRight);
    const plotH = Math.max(60, rect.h - padTop - padBottom);

    const xForGen = (genIndex: number) =>
      plotX + (genIndex / (MAX_GENERATIONS - 1)) * plotW;
    const yForVal = (val: number) =>
      plotY + plotH - ((val - 10) / 90) * plotH;

    // Horizontal Ladder Rungs
    ctx.save();
    ctx.font = '11px VarelaCivic, sans-serif';
    ctx.textBaseline = 'middle';
    for (const rung of LADDER_RUNGS) {
      const y = yForVal(rung.value);
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.16)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plotX, y);
      ctx.lineTo(plotX + plotW, y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = ambientMode ? 'rgba(71, 85, 105, 0.4)' : '#64748B';
      ctx.textAlign = 'right';
      const lbl = rect.w < 420 ? `${rung.value}` : `${rung.label} (${rung.value})`;
      ctx.fillText(lbl, plotX - 8, y);
    }

    // Vertical Generation Guides & X-Axis Labels
    for (let g = 0; g < MAX_GENERATIONS; g++) {
      const x = xForGen(g);
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, plotY);
      ctx.lineTo(x, plotY + plotH);
      ctx.stroke();

      ctx.fillStyle = ambientMode ? 'rgba(30, 41, 59, 0.45)' : '#475569';
      ctx.font = '700 11px SpaceMonoCivic, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Gen ${g + 1}`, x, plotY + plotH + 16);
    }

    // Build animated coordinates
    const coordsA: Array<{ x: number; y: number; val: number }> = [];
    const coordsB: Array<{ x: number; y: number; val: number }> = [];

    for (let i = 0; i < ptsA.length; i++) {
      const isLastSegment = i === ptsA.length - 1 && i > 0;
      const prevA = i > 0 ? ptsA[i - 1] : ptsA[i];
      const prevB = i > 0 ? ptsB[i - 1] : ptsB[i];
      const x = isLastSegment
        ? xForGen(i - 1) + (xForGen(i) - xForGen(i - 1)) * ease
        : xForGen(i);
      const valA = isLastSegment ? prevA + (ptsA[i] - prevA) * ease : ptsA[i];
      const valB = isLastSegment ? prevB + (ptsB[i] - prevB) * ease : ptsB[i];

      coordsA.push({ x, y: yForVal(valA), val: Math.round(valA) });
      coordsB.push({ x, y: yForVal(valB), val: Math.round(valB) });
    }

    // Shaded Opportunity Gap Ribbon between A and B
    if (coordsA.length >= 2) {
      const grad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
      grad.addColorStop(0, ambientMode ? 'rgba(15, 118, 110, 0.10)' : 'rgba(15, 118, 110, 0.16)');
      grad.addColorStop(1, ambientMode ? 'rgba(217, 83, 79, 0.10)' : 'rgba(217, 83, 79, 0.18)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(coordsA[0].x, coordsA[0].y);
      for (let i = 1; i < coordsA.length; i++) {
        const cx = (coordsA[i - 1].x + coordsA[i].x) / 2;
        ctx.bezierCurveTo(cx, coordsA[i - 1].y, cx, coordsA[i].y, coordsA[i].x, coordsA[i].y);
      }
      for (let i = coordsB.length - 1; i >= 0; i--) {
        if (i === coordsB.length - 1) {
          ctx.lineTo(coordsB[i].x, coordsB[i].y);
        } else {
          const cx = (coordsB[i + 1].x + coordsB[i].x) / 2;
          ctx.bezierCurveTo(cx, coordsB[i + 1].y, cx, coordsB[i].y, coordsB[i].x, coordsB[i].y);
        }
      }
      ctx.closePath();
      ctx.fill();
    }

    // Live Dashed Next-Generation Projection Preview
    if (projected && coordsA.length > 0 && coordsA.length < MAX_GENERATIONS) {
      const lastIdx = coordsA.length - 1;
      const nextX = xForGen(lastIdx + 1);
      const nextYA = yForVal(projected.mobilityA);
      const nextYB = yForVal(projected.mobilityB);
      const pulse = 0.55 + 0.35 * Math.sin(this.elapsed * 3.5);

      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2.5;

      // Projected A
      ctx.strokeStyle = `rgba(15, 118, 110, ${pulse})`;
      ctx.beginPath();
      ctx.moveTo(coordsA[lastIdx].x, coordsA[lastIdx].y);
      ctx.lineTo(nextX, nextYA);
      ctx.stroke();

      // Projected B
      ctx.strokeStyle = `rgba(217, 83, 79, ${pulse + 0.1})`;
      ctx.beginPath();
      ctx.moveTo(coordsB[lastIdx].x, coordsB[lastIdx].y);
      ctx.lineTo(nextX, nextYB);
      ctx.stroke();

      // Projected target rings + value labels
      ctx.setLineDash([]);
      this.drawProjectedRing(ctx, nextX, nextYA, '#0F766E', projected.mobilityA, -12);
      this.drawProjectedRing(ctx, nextX, nextYB, '#D9534F', projected.mobilityB, 14);
      ctx.restore();
    }

    // Solid Mobility Curves
    this.drawSmoothLine(ctx, coordsA, '#0F766E', ambientMode ? 3 : 3.5);
    this.drawSmoothLine(ctx, coordsB, '#D9534F', ambientMode ? 3 : 3.5);

    // Nodes & Value Badges
    if (!ambientMode) {
      for (let i = 0; i < coordsA.length; i++) {
        this.drawNode(ctx, coordsA[i].x, coordsA[i].y, '#0F766E', coordsA[i].val, -14);
        this.drawNode(ctx, coordsB[i].x, coordsB[i].y, '#D9534F', coordsB[i].val, 15);
      }

      // Live Gap Callout Bracket at latest generation
      const lastA = coordsA[coordsA.length - 1];
      const lastB = coordsB[coordsB.length - 1];
      const gap = Math.max(0, lastA.val - lastB.val);
      const midY = (lastA.y + lastB.y) / 2;

      if (Math.abs(lastB.y - lastA.y) > 14) {
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(lastA.x, lastA.y + 7);
        ctx.lineTo(lastB.x, lastB.y - 7);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const badgeText = `Gap: ${gap} pts`;
      ctx.font = '700 11px SpaceMonoCivic, monospace';
      const tw = ctx.measureText(badgeText).width + 14;
      const bx = Math.min(plotX + plotW - tw - 4, lastA.x + 12);
      const by = midY - 11;
      ctx.fillStyle = gap <= 16 ? '#059669' : gap <= 30 ? '#D97706' : '#1E293B';
      this.roundRect(ctx, bx, by, tw, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + tw / 2, by + 11);
    }

    ctx.restore();
  }

  private drawSmoothLine(
    ctx: CanvasRenderingContext2D,
    pts: Array<{ x: number; y: number }>,
    color: string,
    lineWidth: number
  ): void {
    if (pts.length < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const cx = (pts[i - 1].x + pts[i].x) / 2;
      ctx.bezierCurveTo(cx, pts[i - 1].y, cx, pts[i].y, pts[i].x, pts[i].y);
    }
    ctx.stroke();
  }

  private drawNode(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    val: number,
    labelOffsetY: number
  ): void {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = '700 11px SpaceMonoCivic, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${val}`, x, y + labelOffsetY);
  }

  private drawProjectedRing(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    val: number,
    labelOffsetY: number
  ): void {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = '700 10.5px SpaceMonoCivic, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`→${val}`, x, y + labelOffsetY);
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
