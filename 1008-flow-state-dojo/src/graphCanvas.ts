import type { FloatingText, FlowZone, SparkParticle, TrailPoint } from './types';

export interface GraphRenderSnapshot {
  ambientMode: boolean;
  skill: number;
  challenge: number;
  targetSkill: number;
  flowHalfWidth: number;
  zone: FlowZone;
  flowStreak: number;
  portraitIndex: number;
  accentColor: string;
  learnerName: string;
  trail: TrailPoint[];
  highlightGraph: boolean;
}

export class FlowGraphCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 600;
  private height = 480;
  private dpr = 1;

  private portraitSheet: HTMLImageElement | null = null;
  private portraitLoaded = false;

  // Smooth spring-interpolated display coordinates (0..100)
  private dispSkill = 24;
  private dispChallenge = 16;
  private time = 0;

  private sparks: SparkParticle[] = [];
  private floatTexts: FloatingText[] = [];

  // Graph plot area in CSS pixels
  private plot = { left: 56, top: 28, width: 480, height: 380 };
  private dragging = false;
  private onChallengeDrag: ((challenge: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, onChallengeDrag?: (challenge: number) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
    this.onChallengeDrag = onChallengeDrag ?? null;

    const img = new Image();
    img.src = 'assets/sprites/learners_sheet_4x1.png';
    img.onload = () => {
      this.portraitSheet = img;
      this.portraitLoaded = true;
    };

    this.bindPointer();
    this.resize();
    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      const ro = new ResizeObserver(() => this.resize());
      ro.observe(this.canvas.parentElement);
    }
  }

  private bindPointer(): void {
    const updateFromClient = (clientX: number, clientY: number) => {
      if (!this.onChallengeDrag) return;
      const rect = this.canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (
        x >= this.plot.left - 14 &&
        x <= this.plot.left + this.plot.width + 14 &&
        y >= this.plot.top - 14 &&
        y <= this.plot.top + this.plot.height + 14
      ) {
        const normY = 1 - (y - this.plot.top) / this.plot.height;
        const clamped = Math.round(Math.max(5, Math.min(98, normY * 100)));
        this.onChallengeDrag(clamped);
      }
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.canvas.setPointerCapture?.(e.pointerId);
      updateFromClient(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      updateFromClient(e.clientX, e.clientY);
    });
    const endDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(105, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    const compact = w < 380 || h < 260;
    const padLeft = compact ? 42 : 56;
    const padRight = compact ? 16 : 24;
    const padTop = compact ? 20 : 28;
    const padBottom = compact ? 38 : 48;
    this.plot = {
      left: padLeft,
      top: padTop,
      width: Math.max(120, w - padLeft - padRight),
      height: Math.max(100, h - padTop - padBottom),
    };
  }

  public snapTo(skill: number, challenge: number): void {
    this.dispSkill = skill;
    this.dispChallenge = challenge;
  }

  public toPixel(skill: number, challenge: number): { x: number; y: number } {
    return {
      x: this.plot.left + (skill / 100) * this.plot.width,
      y: this.plot.top + (1 - challenge / 100) * this.plot.height,
    };
  }

  public emitBurst(
    skill: number,
    challenge: number,
    color: string,
    count = 20,
    label?: string,
  ): void {
    const pt = this.toPixel(skill, challenge);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 42 + Math.random() * 125;
      this.sparks.push({
        x: pt.x,
        y: pt.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 18,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.5,
        size: 2.2 + Math.random() * 3.4,
        color,
        glow: true,
      });
    }
    if (label) {
      this.floatTexts.push({
        x: pt.x,
        y: pt.y - 26,
        vy: -36,
        text: label,
        color,
        life: 0,
        maxLife: 1.45,
      });
    }
  }

  public step(dt: number, snap: GraphRenderSnapshot): void {
    this.time += dt;

    const targetS = snap.ambientMode
      ? 50 + Math.sin(this.time * 0.55) * 30
      : snap.skill;
    const targetC = snap.ambientMode
      ? targetS + Math.sin(this.time * 1.3) * 7
      : snap.challenge;

    const ease = Math.min(1, dt * 8.5);
    this.dispSkill += (targetS - this.dispSkill) * ease;
    this.dispChallenge += (targetC - this.dispChallenge) * ease;

    // Emit ambient combo sparks while in Flow State
    if ((snap.ambientMode || snap.zone === 'flow') && Math.random() < dt * (snap.ambientMode ? 10 : 7 + snap.flowStreak * 3)) {
      const pt = this.toPixel(this.dispSkill, this.dispChallenge);
      const col = Math.random() < 0.55 ? '#22d3ee' : '#fbbf24';
      this.sparks.push({
        x: pt.x + (Math.random() - 0.5) * 18,
        y: pt.y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 28,
        vy: -18 - Math.random() * 32,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.6,
        size: 1.8 + Math.random() * 2.6,
        color: col,
        glow: true,
      });
    }

    // Update particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    // Update floating callout texts
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const f = this.floatTexts[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.floatTexts.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }
  }

  public render(snap: GraphRenderSnapshot): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    const { left, top, width: pw, height: ph } = this.plot;
    const compact = this.width < 380 || this.height < 260;

    // 1. Plot card inner backing
    ctx.fillStyle = 'rgba(13, 21, 35, 0.86)';
    this.roundRect(ctx, left, top, pw, ph, 12);
    ctx.fill();

    // Clip to plot area for zones, grid, and Flow Channel
    ctx.save();
    this.roundRect(ctx, left, top, pw, ph, 12);
    ctx.clip();

    const bw = snap.flowHalfWidth;

    // 2. Anxiety / Frustration Zone (top-left polygon)
    const pTopLeft = this.toPixel(0, 100);
    const pUpperLeft = this.toPixel(0, bw);
    const pUpperTop = this.toPixel(100 - bw, 100);
    const anxGrad = ctx.createLinearGradient(left, top, left + pw * 0.6, top + ph * 0.6);
    anxGrad.addColorStop(0, 'rgba(244, 63, 94, 0.24)');
    anxGrad.addColorStop(1, 'rgba(244, 63, 94, 0.04)');
    ctx.fillStyle = anxGrad;
    ctx.beginPath();
    ctx.moveTo(pTopLeft.x, pTopLeft.y);
    ctx.lineTo(pUpperTop.x, pUpperTop.y);
    ctx.lineTo(pUpperLeft.x, pUpperLeft.y);
    ctx.closePath();
    ctx.fill();

    // 3. Boredom / Apathy Zone (bottom-right polygon)
    const pBotRight = this.toPixel(100, 0);
    const pLowerBot = this.toPixel(bw, 0);
    const pLowerRight = this.toPixel(100, 100 - bw);
    const borGrad = ctx.createLinearGradient(left + pw, top + ph, left + pw * 0.4, top + ph * 0.4);
    borGrad.addColorStop(0, 'rgba(148, 163, 184, 0.22)');
    borGrad.addColorStop(1, 'rgba(148, 163, 184, 0.04)');
    ctx.fillStyle = borGrad;
    ctx.beginPath();
    ctx.moveTo(pBotRight.x, pBotRight.y);
    ctx.lineTo(pLowerBot.x, pLowerBot.y);
    ctx.lineTo(pLowerRight.x, pLowerRight.y);
    ctx.closePath();
    ctx.fill();

    // 4. Glowing Diagonal Flow Channel Band
    const p00 = this.toPixel(0, 0);
    const p11 = this.toPixel(100, 100);
    const flowGrad = ctx.createLinearGradient(p00.x, p00.y, p11.x, p11.y);
    const pulse = 0.85 + Math.sin(this.time * 2.6) * 0.15;
    flowGrad.addColorStop(0, `rgba(34, 211, 238, ${0.18 * pulse})`);
    flowGrad.addColorStop(0.5, `rgba(56, 189, 248, ${0.24 * pulse})`);
    flowGrad.addColorStop(1, `rgba(251, 191, 36, ${0.28 * pulse})`);
    ctx.fillStyle = flowGrad;
    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y);
    ctx.lineTo(pUpperLeft.x, pUpperLeft.y);
    ctx.lineTo(pUpperTop.x, pUpperTop.y);
    ctx.lineTo(p11.x, p11.y);
    ctx.lineTo(pLowerRight.x, pLowerRight.y);
    ctx.lineTo(pLowerBot.x, pLowerBot.y);
    ctx.closePath();
    ctx.fill();

    // Glowing diagonal border lines of Flow Channel
    ctx.save();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(pUpperLeft.x, pUpperLeft.y);
    ctx.lineTo(pUpperTop.x, pUpperTop.y);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(pLowerBot.x, pLowerBot.y);
    ctx.lineTo(pLowerRight.x, pLowerRight.y);
    ctx.stroke();
    ctx.restore();

    // Center dashed golden ideal diagonal + animated energy chevrons
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -this.time * 24;
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y);
    ctx.lineTo(p11.x, p11.y);
    ctx.stroke();
    ctx.restore();

    // 5. Crisp coordinate grid lines (every 20)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let v = 20; v <= 80; v += 20) {
      const gx = left + (v / 100) * pw;
      const gy = top + (1 - v / 100) * ph;
      ctx.beginPath();
      ctx.moveTo(gx, top);
      ctx.lineTo(gx, top + ph);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(left, gy);
      ctx.lineTo(left + pw, gy);
      ctx.stroke();
    }

    // 6. Zone Labels
    const labelFont = compact ? '700 10px "ChakraPetch", sans-serif' : '700 12px "ChakraPetch", sans-serif';
    ctx.font = labelFont;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(253, 164, 175, 0.88)';
    ctx.fillText('ANXIETY / FRUSTRATION', left + 12, top + 10);

    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
    ctx.fillText('BOREDOM / APATHY', left + pw - 12, top + ph - 10);

    // Rotated FLOW CHANNEL label along diagonal
    ctx.save();
    const mid = this.toPixel(52, 52);
    const angle = Math.atan2(-ph, pw);
    ctx.translate(mid.x, mid.y);
    ctx.rotate(angle);
    ctx.font = compact ? '700 11px "ChakraPetch", sans-serif' : '700 13px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.fillText('✦  FLOW CHANNEL  ✦', 0, 0);
    ctx.restore();

    // 7. Target Mastery Goal Ring (when playing)
    if (!snap.ambientMode) {
      const targetPt = this.toPixel(snap.targetSkill, snap.targetSkill);
      const tPulse = 1 + Math.sin(this.time * 3.4) * 0.12;
      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(targetPt.x, targetPt.y, (compact ? 11 : 14) * tPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(251, 191, 36, 0.2)';
      ctx.fill();

      ctx.font = compact ? '700 9px "ChakraPetch", sans-serif' : '700 10px "ChakraPetch", sans-serif';
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.shadowBlur = 0;
      ctx.fillText(`GOAL ${snap.targetSkill}`, targetPt.x, targetPt.y - (compact ? 14 : 18));
      ctx.restore();
    }

    // 8. Glowing Learning Path Trail
    if (!snap.ambientMode && snap.trail.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < snap.trail.length; i++) {
        const pt = this.toPixel(snap.trail[i].skill, snap.trail[i].challenge);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      const curPt = this.toPixel(this.dispSkill, this.dispChallenge);
      ctx.lineTo(curPt.x, curPt.y);

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 8;
      ctx.stroke();

      // Breadcrumb nodes
      for (let i = 0; i < snap.trail.length; i++) {
        const tp = snap.trail[i];
        const pt = this.toPixel(tp.skill, tp.challenge);
        ctx.fillStyle =
          tp.zone === 'flow' ? '#fbbf24' : tp.zone === 'anxiety' ? '#fb7185' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 9. Crosshair guide lines from learner token to axes
    const curPt = this.toPixel(this.dispSkill, this.dispChallenge);
    if (!snap.ambientMode) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, curPt.y);
      ctx.lineTo(curPt.x, curPt.y);
      ctx.lineTo(curPt.x, top + ph);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Combo Spark Particles
    for (const p of this.sparks) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 11. Learner Avatar Token (or Ambient Orb on Title Screen)
    const auraColor =
      snap.ambientMode || snap.zone === 'flow'
        ? '#22d3ee'
        : snap.zone === 'anxiety'
          ? '#fb7185'
          : '#94a3b8';
    const tokenR = compact ? 15 : 20;

    ctx.save();
    // Outer pulsing aura
    const ringPulse = 1 + Math.sin(this.time * 4.5) * 0.14;
    ctx.strokeStyle = auraColor;
    ctx.lineWidth = snap.zone === 'flow' ? 3 : 2;
    ctx.shadowColor = auraColor;
    ctx.shadowBlur = snap.zone === 'flow' ? 16 : 8;
    ctx.beginPath();
    ctx.arc(curPt.x, curPt.y, (tokenR + 4) * ringPulse, 0, Math.PI * 2);
    ctx.stroke();

    // Inner circular badge
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(curPt.x, curPt.y, tokenR, 0, Math.PI * 2);
    ctx.fill();

    if (!snap.ambientMode && this.portraitLoaded && this.portraitSheet) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, tokenR - 1.5, 0, Math.PI * 2);
      ctx.clip();
      const sx = snap.portraitIndex * 256;
      ctx.drawImage(
        this.portraitSheet,
        sx,
        0,
        256,
        256,
        curPt.x - tokenR,
        curPt.y - tokenR,
        tokenR * 2,
        tokenR * 2,
      );
      ctx.restore();
    } else {
      // Glowing Flow orb for ambient title screen
      const orbGrad = ctx.createRadialGradient(curPt.x - 4, curPt.y - 4, 2, curPt.x, curPt.y, tokenR);
      orbGrad.addColorStop(0, '#fef3c7');
      orbGrad.addColorStop(0.55, '#22d3ee');
      orbGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(curPt.x, curPt.y, tokenR - 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Border ring
    ctx.strokeStyle = snap.zone === 'flow' ? '#fbbf24' : auraColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(curPt.x, curPt.y, tokenR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 12. Floating Delta Callouts
    for (const f of this.floatTexts) {
      const alpha = Math.max(0, 1 - f.life / f.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = compact ? '700 11px "ChakraPetch", sans-serif' : '700 13px "ChakraPetch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#090f1a';
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore(); // end plot clip

    // 13. Outer plot border (highlight glow during tutorial)
    ctx.save();
    this.roundRect(ctx, left, top, pw, ph, 12);
    ctx.strokeStyle = snap.highlightGraph
      ? '#fbbf24'
      : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = snap.highlightGraph ? 2.5 : 1.5;
    if (snap.highlightGraph) {
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 12;
    }
    ctx.stroke();
    ctx.restore();

    // 14. Axis Ticks & Labels
    ctx.fillStyle = '#cbd5e1';
    ctx.font = compact ? '600 9px "ChakraPetch", sans-serif' : '600 11px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let v = 0; v <= 100; v += 20) {
      const gx = left + (v / 100) * pw;
      ctx.fillText(String(v), gx, top + ph + 6);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let v = 0; v <= 100; v += 20) {
      const gy = top + (1 - v / 100) * ph;
      ctx.fillText(String(v), left - 8, gy);
    }

    // X-Axis title: SKILL LEVEL
    ctx.fillStyle = '#38bdf8';
    ctx.font = compact ? '700 10px "ChakraPetch", sans-serif' : '700 12px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('SKILL LEVEL (0–100)  →', left + pw / 2, this.height - 4);

    // Y-Axis title: CHALLENGE LEVEL
    ctx.save();
    ctx.translate(14, top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CHALLENGE LEVEL (0–100)  →', 0, 0);
    ctx.restore();

    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
