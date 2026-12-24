import {
  depthToStage,
  formatNightClock,
  NIGHT_MINUTES,
  sampleEegWave,
} from './simulation';
import { NightSimulationResult, SleepStage } from './types';

interface MemoryOrb {
  x: number; // normalized 0..1 along plot width
  yOffset: number;
  vx: number;
  phase: number;
  healed: number; // 0 = tense coral spark, 1 = calm golden orb
  size: number;
}

const STAGE_COLORS: Record<SleepStage, string> = {
  awake: '#8FA8D6',
  rem: '#F5A962',
  n1n2: '#4FD1C5',
  n3: '#8B7BFF',
};

const STAGE_GLOW: Record<SleepStage, string> = {
  awake: 'rgba(143, 168, 214, 0.35)',
  rem: 'rgba(245, 169, 98, 0.48)',
  n1n2: 'rgba(79, 209, 197, 0.42)',
  n3: 'rgba(139, 123, 255, 0.52)',
};

const STAGE_FREQ_LABEL: Record<SleepStage, string> = {
  awake: 'Beta · 15–30 Hz',
  n1n2: 'Theta + Spindles · 4–14 Hz',
  n3: 'Slow-Wave Delta · 0.5–4 Hz',
  rem: 'REM Dream Waves · Vivid',
};

export class OscilloscopeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;

  // Plot rectangle cached for pointer scrubbing
  private plotRect = { x: 74, y: 100, w: 900, h: 360 };
  private orbs: MemoryOrb[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/bg_sleep_lab.png';

    // Initialize floating memory consolidation orbs
    for (let i = 0; i < 14; i++) {
      this.orbs.push({
        x: (i + 0.5) / 14,
        yOffset: (Math.sin(i * 2.3) * 0.5 + 0.5) * 28 - 14,
        vx: 0.012 + (i % 4) * 0.004,
        phase: i * 0.9,
        healed: i > 8 ? 0.8 : 0.15,
        size: 3.2 + (i % 3) * 1.1,
      });
    }

    this.resize();
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /**
   * Maps a client X coordinate on the canvas to a night minute (0..480) if inside plot bounds.
   */
  public clientXToNightMinute(clientX: number, clientY: number): number | null {
    const r = this.plotRect;
    if (
      clientX < r.x - 16 ||
      clientX > r.x + r.w + 16 ||
      clientY < r.y - 24 ||
      clientY > r.y + r.h + 24
    ) {
      return null;
    }
    const t = Math.max(0, Math.min(1, (clientX - r.x) / Math.max(1, r.w)));
    return t * NIGHT_MINUTES;
  }

  public render(
    sim: NightSimulationResult,
    nightMinute: number,
    elapsedSec: number,
    isTitle: boolean,
    topInsetPx: number,
    bottomInsetPx: number
  ): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Midnight-indigo backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#090E22');
    grad.addColorStop(0.55, '#0E1531');
    grad.addColorStop(1, '#141B38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (this.bgLoaded) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      const dw = this.bgImage.width * scale;
      const dh = this.bgImage.height * scale;
      ctx.drawImage(this.bgImage, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
      ctx.restore();
    }

    // 2. Compute safe plot area between top HUD and bottom dock
    const compact = w < 680 || h < 450;
    const leftPad = compact ? 54 : 84;
    const rightPad = compact ? 18 : 28;
    const topSafe = isTitle ? Math.max(48, h * 0.14) : Math.max(topInsetPx + 14, 78);
    const botSafe = isTitle ? Math.max(48, h * 0.14) : Math.max(bottomInsetPx + 14, 150);

    const availH = Math.max(130, h - topSafe - botSafe);
    const plotY = topSafe + (compact ? 14 : 30);
    const plotH = Math.max(110, availH - (compact ? 32 : 48));
    const plotX = leftPad;
    const plotW = Math.max(200, w - leftPad - rightPad);
    this.plotRect = { x: plotX, y: plotY, w: plotW, h: plotH };

    const depthToY = (depth: number): number => {
      // 0 = Awake (top), 3.1 = Deep N3 (bottom)
      const norm = Math.max(0, Math.min(1, depth / 3.15));
      return plotY + norm * plotH;
    };

    const minToX = (m: number): number => plotX + (m / NIGHT_MINUTES) * plotW;

    // 3. Stage ambient bands & subtle oscilloscope grid
    this.drawGridAndStages(ctx, plotX, plotY, plotW, plotH, depthToY, minToX, compact, isTitle);

    // 4. Ideal target architecture dashed ghost curve
    ctx.save();
    ctx.beginPath();
    sim.samples.forEach((s, idx) => {
      const x = minToX(s.minute);
      const y = depthToY(s.idealDepth);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(180, 205, 255, 0.24)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 5. Glowing area fill under live hypnogram
    ctx.save();
    ctx.beginPath();
    sim.samples.forEach((s, idx) => {
      const x = minToX(s.minute);
      const y = depthToY(s.depth);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(plotX + plotW, plotY + plotH);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.closePath();
    const areaGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
    areaGrad.addColorStop(0, 'rgba(245, 169, 98, 0.08)');
    areaGrad.addColorStop(0.55, 'rgba(79, 209, 197, 0.10)');
    areaGrad.addColorStop(1, 'rgba(139, 123, 255, 0.16)');
    ctx.fillStyle = areaGrad;
    ctx.fill();
    ctx.restore();

    // 6. Multi-pass glowing live hypnogram curve colored by stage
    for (let i = 1; i < sim.samples.length; i++) {
      const prev = sim.samples[i - 1];
      const curr = sim.samples[i];
      const x0 = minToX(prev.minute);
      const y0 = depthToY(prev.depth);
      const x1 = minToX(curr.minute);
      const y1 = depthToY(curr.depth);

      const col = STAGE_COLORS[curr.stage];
      const glow = STAGE_GLOW[curr.stage];

      // Outer glow stroke
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Crisp luminous core
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    // 7. Floating memory consolidation orbs along the wave
    this.drawMemoryOrbs(ctx, sim, plotX, plotW, depthToY, elapsedSec);

    // 8. Diagnostic alert markers (only in gameplay mode)
    if (!isTitle) {
      this.drawDiagnostics(ctx, sim, minToX, depthToY, elapsedSec, compact);
    }

    // 9. Active night cursor + pulsing circadian rhythm rings
    const sampleIdx = Math.min(
      sim.samples.length - 1,
      Math.max(0, Math.round((nightMinute / NIGHT_MINUTES) * (sim.samples.length - 1)))
    );
    const activeSample = sim.samples[sampleIdx];
    const cursorX = minToX(nightMinute);
    const cursorY = depthToY(activeSample.depth);
    const stageColor = STAGE_COLORS[activeSample.stage];

    // Vertical scanline
    ctx.save();
    const lineGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
    lineGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
    lineGrad.addColorStop(0.5, stageColor);
    lineGrad.addColorStop(1, 'rgba(255,255,255,0.06)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cursorX, plotY);
    ctx.lineTo(cursorX, plotY + plotH);
    ctx.stroke();

    // Pulsing concentric rhythm rings (pulse speed reflects brainwave stage)
    const pulseRate =
      activeSample.stage === 'n3' ? 0.9 : activeSample.stage === 'n1n2' ? 1.5 : 2.3;
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const p = (elapsedSec * pulseRate + rIdx * 0.33) % 1;
      const radius = 8 + p * 36;
      const alpha = (1 - p) * 0.55;
      ctx.beginPath();
      ctx.arc(cursorX, cursorY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = stageColor;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Bright center orb
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = stageColor;
    ctx.shadowBlur = 16;
    ctx.fill();
    ctx.restore();

    // 10. Live EEG Oscilloscope Wave Inset (top-right of plot area)
    if (!isTitle && plotW > 260 && plotH > 125) {
      this.drawLiveEegInset(ctx, activeSample.stage, plotX + plotW, plotY, elapsedSec, compact);
    }
  }

  private drawGridAndStages(
    ctx: CanvasRenderingContext2D,
    plotX: number,
    plotY: number,
    plotW: number,
    plotH: number,
    depthToY: (d: number) => number,
    minToX: (m: number) => number,
    compact: boolean,
    isTitle: boolean
  ): void {
    // Subtle stage guide rows
    const stages: Array<{ label: string; depth: number; color: string }> = [
      { label: 'AWAKE', depth: 0.25, color: STAGE_COLORS.awake },
      { label: 'REM', depth: 1.0, color: STAGE_COLORS.rem },
      { label: 'N1/N2', depth: 2.0, color: STAGE_COLORS.n1n2 },
      { label: 'N3 DEEP', depth: 2.9, color: STAGE_COLORS.n3 },
    ];

    ctx.save();
    ctx.font = compact ? '700 10px ChakraPetch, sans-serif' : '700 12px ChakraPetch, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';

    stages.forEach((st) => {
      const y = depthToY(st.depth);
      ctx.strokeStyle = 'rgba(130, 165, 240, 0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotX, y);
      ctx.lineTo(plotX + plotW, y);
      ctx.stroke();

      ctx.fillStyle = st.color;
      ctx.fillText(st.label, plotX - 10, y);
    });

    // 90-minute cycle dividers & clock timestamps
    ctx.textAlign = 'center';
    for (let c = 0; c <= 5; c++) {
      const m = Math.min(NIGHT_MINUTES, c * 90);
      const x = minToX(m);
      ctx.strokeStyle = 'rgba(130, 165, 240, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, plotY);
      ctx.lineTo(x, plotY + plotH);
      ctx.stroke();

      // Cycle label along top
      if (c < 5) {
        const nextM = Math.min(NIGHT_MINUTES, (c + 1) * 90);
        const midX = minToX((m + nextM) * 0.5);
        ctx.fillStyle = 'rgba(169, 184, 223, 0.55)';
        ctx.font = compact ? '700 10px ChakraPetch, sans-serif' : '700 11px ChakraPetch, sans-serif';
        ctx.fillText(`CYCLE ${c + 1}`, midX, plotY - 9);
      }

      // Clock timestamp along bottom
      if (!compact || c % 2 === 0 || c === 5) {
        ctx.fillStyle = 'rgba(169, 184, 223, 0.72)';
        ctx.font = compact ? '400 10px VarelaRound, sans-serif' : '400 11px VarelaRound, sans-serif';
        ctx.fillText(formatNightClock(m), x, plotY + plotH + 14);
      }
    }

    // Subtle legend note for dashed ideal wave (placed cleanly above Cycle labels without overlapping)
    if (!compact && !isTitle) {
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(180, 205, 255, 0.58)';
      ctx.font = '400 11px VarelaRound, sans-serif';
      ctx.fillText('--- Dashed: Healthy Target   ·   Tap or drag wave to scrub night', plotX, plotY - 24);
    }

    ctx.restore();
  }

  private drawMemoryOrbs(
    ctx: CanvasRenderingContext2D,
    sim: NightSimulationResult,
    plotX: number,
    plotW: number,
    depthToY: (d: number) => number,
    elapsedSec: number
  ): void {
    ctx.save();
    for (const orb of this.orbs) {
      const nx = (orb.x + elapsedSec * orb.vx) % 1;
      const idx = Math.min(
        sim.samples.length - 1,
        Math.floor(nx * (sim.samples.length - 1))
      );
      const sample = sim.samples[idx];
      if (sample.stage === 'awake') continue;

      const x = plotX + nx * plotW;
      const y = depthToY(sample.depth) + Math.sin(elapsedSec * 2 + orb.phase) * 9 + orb.yOffset * 0.35;

      // In REM, orbs glow warm golden-amber (emotional charge stripped); in N3, soft violet; in N2, cyan
      const isRem = sample.stage === 'rem';
      const isN3 = sample.stage === 'n3';
      const color = isRem ? '#FFD38A' : isN3 ? '#B4A7FF' : '#7EECE2';

      ctx.beginPath();
      ctx.arc(x, y, isRem ? orb.size * 1.15 : orb.size * 0.85, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = isRem ? 0.75 : 0.45;
      ctx.fill();
    }
    ctx.restore();
  }

  private drawDiagnostics(
    ctx: CanvasRenderingContext2D,
    sim: NightSimulationResult,
    minToX: (m: number) => number,
    depthToY: (d: number) => number,
    elapsedSec: number,
    compact: boolean
  ): void {
    ctx.save();
    ctx.font = compact ? '700 10px ChakraPetch, sans-serif' : '700 11px ChakraPetch, sans-serif';
    ctx.textBaseline = 'middle';

    sim.diagnostics.forEach((diag, idx) => {
      const x = minToX(diag.minute);
      const y = depthToY(diag.depth);
      const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * 3.2 + idx);
      const accent =
        diag.tone === 'rose' ? '#F28C82' : diag.tone === 'amber' ? '#F5A962' : '#A99BFF';

      // Pulsing halo ring
      ctx.beginPath();
      ctx.arc(x, y, 10 + pulse * 6, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.35 + pulse * 0.35;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Pill badge
      ctx.globalAlpha = 0.94;
      const textW = ctx.measureText(diag.label).width;
      const padX = 8;
      const boxW = textW + padX * 2;
      const boxH = 22;
      const boxX = Math.max(this.plotRect.x + 4, Math.min(this.plotRect.x + this.plotRect.w - boxW - 4, x - boxW * 0.5));
      const boxY = Math.max(this.plotRect.y + 4, y - 32);

      ctx.fillStyle = 'rgba(13, 19, 44, 0.9)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, boxX, boxY, boxW, boxH, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(diag.label, boxX + boxW * 0.5, boxY + boxH * 0.5 + 0.5);
    });

    ctx.restore();
  }

  private drawLiveEegInset(
    ctx: CanvasRenderingContext2D,
    stage: SleepStage,
    plotRightX: number,
    plotTopY: number,
    elapsedSec: number,
    compact: boolean
  ): void {
    const boxW = compact ? 168 : 228;
    const boxH = compact ? 64 : 78;
    const x = plotRightX - boxW - 6;
    const y = plotTopY + 6;
    const color = STAGE_COLORS[stage];

    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 36, 0.84)';
    ctx.strokeStyle = STAGE_GLOW[stage];
    ctx.lineWidth = 1.4;
    this.roundRect(ctx, x, y, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    // Header text
    ctx.fillStyle = color;
    ctx.font = compact ? '700 10px ChakraPetch, sans-serif' : '700 11px ChakraPetch, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const compactLabel: Record<SleepStage, string> = {
      awake: 'EEG · Beta Awake',
      n1n2: 'EEG · Theta Spindles',
      n3: 'EEG · Slow Delta',
      rem: 'EEG · REM Dreaming',
    };
    const headerText = compact ? compactLabel[stage] : `LIVE EEG · ${STAGE_FREQ_LABEL[stage]}`;
    ctx.fillText(headerText, x + 10, y + 7);

    // Live scrolling EEG oscilloscope trace
    const traceX = x + 10;
    const traceW = boxW - 20;
    const traceMidY = y + boxH * 0.64;
    const traceAmp = compact ? 14 : 18;

    ctx.beginPath();
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const frac = i / steps;
      const sx = traceX + frac * traceW;
      const sampleT = elapsedSec * 1.35 + frac * 3.2;
      const sy = traceMidY - sampleEegWave(stage, sampleT) * traceAmp;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = STAGE_GLOW[stage];
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();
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

export function getStageDisplayName(stage: SleepStage): string {
  switch (stage) {
    case 'awake':
      return 'Awake';
    case 'rem':
      return 'REM Dreaming';
    case 'n1n2':
      return 'N1/N2 Light';
    case 'n3':
      return 'N3 Deep Delta';
  }
}

export { depthToStage };
