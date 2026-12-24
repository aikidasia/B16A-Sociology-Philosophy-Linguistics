import type { PollCase, PollOption } from '../types';

export interface TruthBarInspectInfo {
  option: PollOption;
  low: number;
  high: number;
}

/**
 * Ambient 2D broadcast-analytics background canvas:
 * subtle scrolling studio grid, soft data telemetry waves, and light scan pulses.
 */
export class BroadcastBackdropCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for backdrop canvas');
    }
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public tick(dt: number): void {
    this.time += dt;
    this.render();
  }

  private render(): void {
    const { ctx, width, height, time } = this;
    ctx.clearRect(0, 0, width, height);

    // Subtle animated broadcast perspective grid
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
    ctx.lineWidth = 1;
    const spacing = 48;
    const offsetX = (time * 8) % spacing;
    for (let x = -spacing + offsetX; x < width + spacing; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Subtle live telemetry sine curves near lower backdrop
    const drawWave = (amp: number, freq: number, speed: number, yBase: number, color: string) => {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= width; x += 18) {
        const y =
          yBase +
          Math.sin(x * freq + time * speed) * amp +
          Math.cos(x * freq * 0.5 - time * speed * 0.7) * (amp * 0.45);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    drawWave(14, 0.006, 0.9, height * 0.82, 'rgba(56, 189, 248, 0.14)');
    drawWave(10, 0.0085, -0.65, height * 0.87, 'rgba(245, 158, 11, 0.11)');
    ctx.restore();
  }
}

/**
 * Interactive Margin-of-Error Truth Bar Chart rendered in crisp 2D Canvas.
 * Displays candidate/option point estimates, ±MOE confidence-interval whiskers,
 * and glowing OVERLAP (Statistical Tie) or CLEAR GAP (Real Lead) annotations.
 */
export class TruthBarCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 600;
  private height = 220;
  private currentCase: PollCase | null = null;
  private showMoe = false;
  private animProgress = 0; // 0..1 for bar entrance
  private moeProgress = 0; // 0..1 for MOE whisker reveal
  private pulseTime = 0;
  private hoveredIndex = -1;
  private selectedIndex = -1;
  private rowRects: Array<{ y: number; h: number }> = [];
  private onInspectCallback?: (info: TruthBarInspectInfo | null) => void;

  constructor(
    canvas: HTMLCanvasElement,
    onInspect?: (info: TruthBarInspectInfo | null) => void
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D context for TruthBarCanvas');
    }
    this.ctx = ctx;
    this.onInspectCallback = onInspect;
    this.bindPointerEvents();
    this.resize();
  }

  private bindPointerEvents(): void {
    const getRowAt = (clientY: number): number => {
      const rect = this.canvas.getBoundingClientRect();
      const y = clientY - rect.top;
      for (let i = 0; i < this.rowRects.length; i++) {
        const r = this.rowRects[i];
        if (y >= r.y && y <= r.y + r.h) return i;
      }
      return -1;
    };

    this.canvas.addEventListener('pointermove', (e) => {
      const idx = getRowAt(e.clientY);
      if (idx !== this.hoveredIndex) {
        this.hoveredIndex = idx;
        this.canvas.style.cursor = idx >= 0 ? 'pointer' : 'default';
        this.emitInspect();
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredIndex = -1;
      this.emitInspect();
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      const idx = getRowAt(e.clientY);
      if (idx >= 0) {
        this.selectedIndex = this.selectedIndex === idx ? -1 : idx;
        this.emitInspect();
      }
    });
  }

  private emitInspect(): void {
    if (!this.onInspectCallback || !this.currentCase) return;
    const idx = this.hoveredIndex >= 0 ? this.hoveredIndex : this.selectedIndex;
    if (idx < 0 || idx >= this.currentCase.options.length) {
      this.onInspectCallback(null);
      return;
    }
    const opt = this.currentCase.options[idx];
    const moe = this.currentCase.moe;
    this.onInspectCallback({
      option: opt,
      low: Math.max(0, +(opt.percent - moe).toFixed(1)),
      high: Math.min(100, +(opt.percent + moe).toFixed(1)),
    });
  }

  public setCase(pollCase: PollCase, showMoe: boolean): void {
    this.currentCase = pollCase;
    this.showMoe = showMoe;
    this.animProgress = 0;
    this.moeProgress = showMoe ? 1 : 0;
    this.hoveredIndex = -1;
    this.selectedIndex = -1;
    this.resize();
    this.render();
  }

  public setShowMoe(show: boolean): void {
    this.showMoe = show;
  }

  public resize(): void {
    const parent = this.canvas.parentElement;
    const rect = parent ? parent.getBoundingClientRect() : this.canvas.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width));
    const count = this.currentCase?.options.length ?? 2;
    const shortLandscape = window.innerHeight < 500;
    const targetH = shortLandscape
      ? count >= 3
        ? 156
        : 132
      : count >= 3
        ? w < 460
          ? 225
          : 240
        : w < 460
          ? 185
          : 196;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = w;
    this.height = targetH;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${targetH}px`;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(targetH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public tick(dt: number): void {
    this.pulseTime += dt;
    if (this.animProgress < 1) {
      this.animProgress = Math.min(1, this.animProgress + dt * 2.8);
    }
    const targetMoe = this.showMoe ? 1 : 0;
    if (this.moeProgress < targetMoe) {
      this.moeProgress = Math.min(1, this.moeProgress + dt * 3.6);
    } else if (this.moeProgress > targetMoe) {
      this.moeProgress = Math.max(0, this.moeProgress - dt * 4.2);
    }
    this.render();
  }

  private easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  public render(): void {
    const { ctx, width, height, currentCase } = this;
    ctx.clearRect(0, 0, width, height);

    if (!currentCase) return;

    const compact = width < 480;
    const padLeft = compact ? 102 : 146;
    const padRight = compact ? 22 : 32;
    const padTop = 34;
    const padBottom = 30;
    const plotW = Math.max(120, width - padLeft - padRight);
    const plotH = Math.max(80, height - padTop - padBottom);

    // Compute clean smart axis bounds so ±MOE error bars are super readable
    const lows = currentCase.options.map((o) => o.percent - currentCase.moe);
    const highs = currentCase.options.map((o) => o.percent + currentCase.moe);
    const minVal = Math.max(0, Math.floor((Math.min(...lows) - 6) / 10) * 10);
    const maxVal = Math.min(100, Math.ceil((Math.max(...highs) + 6) / 10) * 10);
    const span = Math.max(20, maxVal - minVal);
    const xOf = (pct: number) => padLeft + ((pct - minVal) / span) * plotW;

    // Background chart plate
    ctx.fillStyle = 'rgba(8, 16, 30, 0.72)';
    ctx.fillRect(padLeft, padTop, plotW, plotH);

    // Vertical percentage gridlines
    const step = span <= 40 ? 5 : 10;
    ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let v = minVal; v <= maxVal; v += step) {
      const gx = xOf(v);
      ctx.strokeStyle = v === 50 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = v === 50 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(gx, padTop);
      ctx.lineTo(gx, padTop + plotH);
      ctx.stroke();

      ctx.fillStyle = v === 50 ? '#7dd3fc' : '#94a3b8';
      ctx.fillText(`${v}%`, gx, padTop + plotH + 7);
    }

    // Overlap or Clear-Gap zone between top 2 options (when MOE lens is active)
    const moeEase = this.easeOutCubic(this.moeProgress);
    const barEase = this.easeOutCubic(this.animProgress);
    const sorted = [...currentCase.options].sort((a, b) => b.percent - a.percent);
    if (moeEase > 0.02 && sorted.length >= 2) {
      const top1 = sorted[0];
      const top2 = sorted[1];
      const low1 = top1.percent - currentCase.moe;
      const high2 = top2.percent + currentCase.moe;
      const pulse = 0.78 + 0.22 * Math.sin(this.pulseTime * 4.5);

      if (high2 >= low1) {
        // OVERLAP ZONE (Statistical Tie!)
        const ox1 = xOf(low1);
        const ox2 = xOf(high2);
        ctx.save();
        ctx.globalAlpha = moeEase;
        ctx.fillStyle = `rgba(244, 63, 94, ${0.18 * pulse})`;
        ctx.fillRect(ox1, padTop, Math.max(2, ox2 - ox1), plotH);

        // Diagonal hazard stripes inside overlap band
        ctx.beginPath();
        ctx.rect(ox1, padTop, Math.max(2, ox2 - ox1), plotH);
        ctx.clip();
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.25)';
        ctx.lineWidth = 2;
        for (let sx = ox1 - plotH; sx < ox2 + plotH; sx += 12) {
          ctx.beginPath();
          ctx.moveTo(sx, padTop + plotH);
          ctx.lineTo(sx + plotH, padTop);
          ctx.stroke();
        }
        ctx.restore();

        // Top badge callout for Overlap
        ctx.save();
        ctx.globalAlpha = moeEase;
        const midX = Math.max(padLeft + 74, Math.min(padLeft + plotW - 74, (ox1 + ox2) / 2));
        const badgeText = `OVERLAP: ${low1.toFixed(1)}%–${high2.toFixed(1)}% (TIE)`;
        ctx.font = `700 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
        const tw = ctx.measureText(badgeText).width + 16;
        ctx.fillStyle = '#be123c';
        this.roundRect(ctx, midX - tw / 2, 6, tw, 21, 5);
        ctx.fill();
        ctx.fillStyle = '#fff1f2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, midX, 16.5);
        ctx.restore();
      } else {
        // CLEAR GAP (Real Statistical Lead!)
        const gx1 = xOf(high2);
        const gx2 = xOf(low1);
        ctx.save();
        ctx.globalAlpha = moeEase;
        ctx.fillStyle = `rgba(34, 197, 94, ${0.15 * pulse})`;
        ctx.fillRect(gx1, padTop, Math.max(2, gx2 - gx1), plotH);

        ctx.strokeStyle = 'rgba(74, 222, 128, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(gx1, padTop);
        ctx.lineTo(gx1, padTop + plotH);
        ctx.moveTo(gx2, padTop);
        ctx.lineTo(gx2, padTop + plotH);
        ctx.stroke();
        ctx.setLineDash([]);

        const midX = Math.max(padLeft + 74, Math.min(padLeft + plotW - 74, (gx1 + gx2) / 2));
        const gapPts = (low1 - high2).toFixed(1);
        const badgeText = `CLEAR GAP: +${gapPts}% (NO OVERLAP)`;
        ctx.font = `700 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
        const tw = ctx.measureText(badgeText).width + 16;
        ctx.fillStyle = '#15803d';
        this.roundRect(ctx, midX - tw / 2, 6, tw, 21, 5);
        ctx.fill();
        ctx.fillStyle = '#f0fdf4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, midX, 16.5);
        ctx.restore();
      }
    } else if (moeEase <= 0.02) {
      // Hint banner when Truth Bars are OFF
      ctx.font = `700 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('RAW HEADLINE NUMBERS ONLY — TOGGLE TRUTH BARS (±MOE) TO INSPECT', padLeft, 16);
    }

    // Draw each candidate/option row
    const count = currentCase.options.length;
    const rowH = plotH / count;
    this.rowRects = [];

    currentCase.options.forEach((opt, i) => {
      const ry = padTop + i * rowH;
      const cy = ry + rowH / 2;
      this.rowRects.push({ y: ry, h: rowH });

      const isActive = i === this.hoveredIndex || i === this.selectedIndex;
      if (isActive) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fillRect(0, ry + 2, width, rowH - 4);
      }

      // Row divider
      if (i > 0) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padLeft, ry);
        ctx.lineTo(padLeft + plotW, ry);
        ctx.stroke();
      }

      // Left label (Candidate Name + Tag)
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${compact ? 12 : 14}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(opt.label, padLeft - 12, cy - 7);

      ctx.font = `400 ${compact ? 10 : 11}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(opt.partyOrTag, padLeft - 12, cy + 9);

      // Bar fill from axis left up to point estimate
      const barH = count >= 3 ? 22 : 28;
      const targetX = xOf(opt.percent);
      const animatedX = padLeft + (targetX - padLeft) * barEase;

      ctx.save();
      ctx.fillStyle = opt.color;
      ctx.globalAlpha = this.showMoe ? 0.34 : 0.85;
      this.roundRect(ctx, padLeft, cy - barH / 2, Math.max(4, animatedX - padLeft), barH, 4);
      ctx.fill();
      ctx.restore();

      // Point estimate vertical marker / dot
      ctx.fillStyle = opt.color;
      ctx.beginPath();
      ctx.arc(animatedX, cy, isActive ? 6 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#08101e';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Point estimate numeric label
      ctx.font = `700 ${compact ? 12 : 13}px "Space Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      if (moeEase < 0.3) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`${opt.percent}%`, animatedX + 10, cy);
      }

      // Margin-of-Error Truth Bar Whiskers (±MOE)
      if (moeEase > 0.02) {
        const lowPct = Math.max(0, opt.percent - currentCase.moe);
        const highPct = Math.min(100, opt.percent + currentCase.moe);
        const lx = xOf(opt.percent - currentCase.moe * moeEase);
        const hx = xOf(opt.percent + currentCase.moe * moeEase);

        ctx.save();
        ctx.globalAlpha = moeEase;

        // Confidence interval glowing capsule
        ctx.fillStyle = opt.color;
        ctx.globalAlpha = 0.25 * moeEase;
        this.roundRect(ctx, lx, cy - barH / 2 + 2, Math.max(4, hx - lx), barH - 4, 4);
        ctx.fill();

        // Crisp whisker line + end caps
        ctx.globalAlpha = moeEase;
        ctx.strokeStyle = opt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(lx, cy);
        ctx.lineTo(hx, cy);
        // Left cap
        ctx.moveTo(lx, cy - 9);
        ctx.lineTo(lx, cy + 9);
        // Right cap
        ctx.moveTo(hx, cy - 9);
        ctx.lineTo(hx, cy + 9);
        ctx.stroke();

        // Center point dot on top of whisker
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(targetX, cy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = opt.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Exact range text pill above/beside whisker
        const rangeText = `${lowPct.toFixed(1)}%–${highPct.toFixed(1)}%`;
        ctx.font = `700 ${compact ? 10 : 11}px "Space Mono", monospace`;
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(rangeText, (lx + hx) / 2, cy - 11);

        ctx.restore();
      }
    });

    // Outer crisp border for chart area
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(padLeft, padTop, plotW, plotH);
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}
