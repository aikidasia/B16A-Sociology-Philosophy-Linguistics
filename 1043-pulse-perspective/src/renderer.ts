import type {
  AppraisalMode,
  CelebrationParticle,
  DistractionBubble,
  PlacedWeight,
  ThoughtLayer,
} from './types';

export interface ScaleGeometry {
  cx: number;
  fulcrumY: number;
  beamHalfLen: number;
  leftPanX: number;
  leftPanY: number;
  rightPanX: number;
  rightPanY: number;
  panRadius: number;
}

export interface StudioRenderState {
  time: number;
  angle: number; // radians: negative = left pan down (fear), positive = right pan down (grounded)
  appraisal: AppraisalMode;
  fearWeight: number;
  reframeWeight: number;
  layer: ThoughtLayer | null;
  placedWeights: PlacedWeight[];
  distractions: DistractionBubble[];
  particles: CelebrationParticle[];
  isDraggingCard: boolean;
  dragOverRightPan: boolean;
  bpm: number;
  screen: string;
}

export class StudioRenderer {
  private bgImg: HTMLImageElement | null = null;
  private portraitImg: HTMLImageElement | null = null;
  private ecgSamples: number[] = [];
  private ecgPhase = 0;
  public lastScaleGeo: ScaleGeometry = {
    cx: 640,
    fulcrumY: 360,
    beamHalfLen: 180,
    leftPanX: 460,
    leftPanY: 420,
    rightPanX: 820,
    rightPanY: 420,
    panRadius: 72,
  };

  constructor() {
    for (let i = 0; i < 90; i++) {
      this.ecgSamples.push(0);
    }
  }

  public async loadAssets(): Promise<void> {
    const loadImage = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const [bg, portraits] = await Promise.all([
      loadImage('assets/backgrounds/studio_bg.png'),
      loadImage('assets/sprites/student_portraits_4x1.png'),
    ]);
    this.bgImg = bg;
    this.portraitImg = portraits;
  }

  public drawPortrait(canvas: HTMLCanvasElement, expressionIndex: number): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (this.portraitImg && this.portraitImg.complete && this.portraitImg.naturalWidth > 0) {
      const idx = Math.max(0, Math.min(3, Math.floor(expressionIndex)));
      const fw = this.portraitImg.naturalWidth / 4;
      const fh = this.portraitImg.naturalHeight;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.portraitImg, idx * fw, 0, fw, fh, 0, 0, w, h);
    } else {
      // Soft fallback circle while loading
      ctx.fillStyle = '#FFD8BE';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, w * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  public stepEcg(dt: number, bpm: number): void {
    const beatsPerSec = Math.max(0.8, bpm / 60);
    this.ecgPhase = (this.ecgPhase + dt * beatsPerSec) % 1;

    // Synthesize classic P-QRS-T heartbeat waveform
    const p = this.ecgPhase;
    let y = 0;
    if (p > 0.1 && p < 0.2) {
      y = Math.sin(((p - 0.1) / 0.1) * Math.PI) * 0.22; // P wave
    } else if (p >= 0.24 && p < 0.27) {
      y = -((p - 0.24) / 0.03) * 0.25; // Q dip
    } else if (p >= 0.27 && p < 0.32) {
      y = Math.sin(((p - 0.27) / 0.05) * Math.PI) * 0.98; // R spike
    } else if (p >= 0.32 && p < 0.36) {
      y = -Math.sin(((p - 0.32) / 0.04) * Math.PI) * 0.35; // S dip
    } else if (p >= 0.44 && p < 0.62) {
      y = Math.sin(((p - 0.44) / 0.18) * Math.PI) * 0.32; // T wave
    }

    this.ecgSamples.push(y);
    if (this.ecgSamples.length > 90) {
      this.ecgSamples.shift();
    }
  }

  public drawEcg(canvas: HTMLCanvasElement, appraisal: AppraisalMode): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle graph paper lines
    ctx.strokeStyle = 'rgba(232, 213, 196, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.55);
    ctx.lineTo(w, h * 0.55);
    ctx.stroke();

    const strokeColor =
      appraisal === 'challenge' ? '#3FA77B' : appraisal === 'balancing' ? '#E9964B' : '#E76F51';

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();

    const midY = h * 0.58;
    const amp = h * 0.44;
    const len = this.ecgSamples.length;
    for (let i = 0; i < len; i++) {
      const x = (i / (len - 1)) * w;
      const y = midY - this.ecgSamples[i] * amp;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Glowing leading pulse dot
    const lastY = midY - this.ecgSamples[len - 1] * amp;
    ctx.fillStyle = strokeColor;
    ctx.beginPath();
    ctx.arc(w - 2, lastY, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  public drawStudio(canvas: HTMLCanvasElement, state: StudioRenderState): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Draw Studio Background (cover fit)
    this.drawBackground(ctx, w, h, state.appraisal);

    // 2. Subtle ambient heartbeat wave ribbon behind scale
    this.drawAmbientPulseRibbon(ctx, w, h, state.time, state.bpm, state.appraisal);

    // 3. Draw Balance Scale Fulcrum
    this.drawBalanceScale(ctx, w, h, state);

    // 4. Draw Distraction Bubbles
    this.drawDistractions(ctx, w, h, state.distractions, state.time);

    // 5. Draw Celebration Particles
    this.drawParticles(ctx, state.particles);

    ctx.restore();
  }

  private drawBackground(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    appraisal: AppraisalMode
  ): void {
    ctx.fillStyle = '#FFF8F0';
    ctx.fillRect(0, 0, w, h);

    if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      const iw = this.bgImg.naturalWidth;
      const ih = this.bgImg.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (w - dw) / 2;
      const dy = (h - dh) / 2;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
    }

    // Subtle atmospheric mood tint that warms/brightens into mint-cream as scale stabilizes
    if (appraisal === 'challenge') {
      ctx.fillStyle = 'rgba(218, 246, 232, 0.24)';
      ctx.fillRect(0, 0, w, h);
    } else if (appraisal === 'threat') {
      ctx.fillStyle = 'rgba(255, 224, 212, 0.16)';
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawAmbientPulseRibbon(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    bpm: number,
    appraisal: AppraisalMode
  ): void {
    const yBase = h * 0.43;
    const freq = (bpm / 60) * 1.4;
    ctx.save();
    ctx.strokeStyle =
      appraisal === 'challenge'
        ? 'rgba(79, 178, 134, 0.22)'
        : appraisal === 'balancing'
          ? 'rgba(244, 162, 97, 0.22)'
          : 'rgba(231, 111, 81, 0.20)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 12) {
      const nx = x / w;
      const wave =
        Math.sin(nx * 10 - time * freq * 2.2) * 8 +
        Math.sin(nx * 24 - time * freq * 3.5) * 3;
      const y = yBase + wave;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawBalanceScale(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: StudioRenderState
  ): void {
    const isShort = h < 480;
    const isNarrow = w < 600;

    // Position the balance scale cleanly between top HUD and bottom card tray
    const cx = w * 0.5;
    const fulcrumY = isShort ? h * 0.48 : isNarrow ? h * 0.41 : h * 0.43;
    const beamHalfLen = Math.min(w * (isNarrow ? 0.34 : 0.25), isShort ? 155 : 230);
    const panDrop = isShort ? 50 : isNarrow ? 66 : 82;
    const panRadius = Math.min(beamHalfLen * 0.42, isShort ? 54 : 78);

    const cosA = Math.cos(state.angle);
    const sinA = Math.sin(state.angle);

    const leftEndX = cx - cosA * beamHalfLen;
    const leftEndY = fulcrumY - sinA * beamHalfLen;
    const rightEndX = cx + cosA * beamHalfLen;
    const rightEndY = fulcrumY + sinA * beamHalfLen;

    const leftPanX = leftEndX;
    const leftPanY = leftEndY + panDrop;
    const rightPanX = rightEndX;
    const rightPanY = rightEndY + panDrop;

    this.lastScaleGeo = {
      cx,
      fulcrumY,
      beamHalfLen,
      leftPanX,
      leftPanY,
      rightPanX,
      rightPanY,
      panRadius,
    };

    const baseHeight = isShort ? 78 : isNarrow ? 110 : 126;
    const baseY = fulcrumY + baseHeight;

    // Soft ground shadow under fulcrum base
    ctx.fillStyle = 'rgba(62, 47, 43, 0.12)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 6, Math.min(115, beamHalfLen * 0.65), 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fulcrum pillar & warm rounded triangle pedestal
    ctx.fillStyle = '#F4A261';
    ctx.strokeStyle = '#3E2F2B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, fulcrumY + 6);
    ctx.lineTo(cx + 12, fulcrumY + 6);
    ctx.lineTo(cx + 34, baseY - 12);
    ctx.lineTo(cx - 34, baseY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Base plinth
    this.roundRect(ctx, cx - 72, baseY - 14, 144, 22, 11);
    ctx.fillStyle = '#E8B892';
    ctx.fill();
    ctx.stroke();

    // Balance Beam
    ctx.save();
    ctx.translate(cx, fulcrumY);
    ctx.rotate(state.angle);

    this.roundRect(ctx, -beamHalfLen - 10, -8, (beamHalfLen + 10) * 2, 16, 8);
    ctx.fillStyle = '#FFE3C6';
    ctx.fill();
    ctx.strokeStyle = '#3E2F2B';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Decorative end knobs
    ctx.fillStyle = '#E76F51';
    ctx.beginPath();
    ctx.arc(-beamHalfLen, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4FB286';
    ctx.beginPath();
    ctx.arc(beamHalfLen, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Center fulcrum dial & balance needle
    ctx.fillStyle =
      state.appraisal === 'challenge'
        ? '#4FB286'
        : state.appraisal === 'balancing'
          ? '#F4A261'
          : '#E76F51';
    ctx.beginPath();
    ctx.arc(cx, fulcrumY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3E2F2B';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#FFF8F0';
    ctx.beginPath();
    ctx.arc(cx, fulcrumY, 10, 0, Math.PI * 2);
    ctx.fill();

    // Hanging cords for left and right pans
    const drawPan = (
      endX: number,
      endY: number,
      panX: number,
      panY: number,
      tint: string,
      borderTint: string,
      isRight: boolean
    ) => {
      ctx.strokeStyle = '#6E5952';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(endX, endY + 6);
      ctx.lineTo(panX - panRadius * 0.78, panY - 2);
      ctx.moveTo(endX, endY + 6);
      ctx.lineTo(panX + panRadius * 0.78, panY - 2);
      ctx.stroke();

      // Highlight drop zone ring when dragging a card
      if (isRight && state.isDraggingCard) {
        ctx.save();
        ctx.strokeStyle = state.dragOverRightPan ? '#2E8B63' : '#4FB286';
        ctx.lineWidth = state.dragOverRightPan ? 4 : 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(panX, panY - 26, panRadius + 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Pan bowl
      ctx.fillStyle = tint;
      ctx.strokeStyle = borderTint;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(panX - panRadius, panY - 2);
      ctx.quadraticCurveTo(panX, panY + 26, panX + panRadius, panY - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pan rim
      ctx.fillStyle = '#FFFDF9';
      this.roundRect(ctx, panX - panRadius - 4, panY - 8, (panRadius + 4) * 2, 10, 5);
      ctx.fill();
      ctx.stroke();
    };

    drawPan(leftEndX, leftEndY, leftPanX, leftPanY, '#FFD2C6', '#3E2F2B', false);
    drawPan(rightEndX, rightEndY, rightPanX, rightPanY, '#C9F0DF', '#3E2F2B', true);

    // Weight indicator pills below pans
    if (state.screen === 'playing') {
      this.drawWeightPill(
        ctx,
        leftPanX,
        leftPanY + 28,
        `Fear Weight: ${state.fearWeight}`,
        '#FFE4DC',
        '#B54328'
      );
      this.drawWeightPill(
        ctx,
        rightPanX,
        rightPanY + 28,
        `Evidence: ${state.reframeWeight} / ${state.fearWeight}`,
        state.reframeWeight >= state.fearWeight ? '#DFF6EC' : '#FFF4E6',
        state.reframeWeight >= state.fearWeight ? '#1F6B49' : '#6E5952'
      );
    }

    // Left Pan: Catastrophic Thought Bubble
    if (state.layer && state.screen === 'playing') {
      this.drawThoughtBubble(
        ctx,
        leftPanX,
        leftPanY - 14,
        state.layer.distortionLabel,
        state.layer.anxiousThought,
        Math.min(w * (isNarrow ? 0.44 : 0.3), 290),
        isShort
      );
    }

    // Right Pan: Stacked Evidence / Reframe Weight Blocks
    if (state.screen === 'playing') {
      this.drawPlacedWeights(ctx, rightPanX, rightPanY - 10, state.placedWeights, panRadius);
    }
  }

  private drawWeightPill(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    text: string,
    bg: string,
    fg: string
  ): void {
    ctx.save();
    ctx.font = '700 12.5px "Varela Round", sans-serif';
    const tw = ctx.measureText(text).width;
    const pw = tw + 18;
    const ph = 24;
    this.roundRect(ctx, x - pw / 2, y - ph / 2, pw, ph, 12);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(62, 47, 43, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  private drawThoughtBubble(
    ctx: CanvasRenderingContext2D,
    panX: number,
    bottomY: number,
    distortionLabel: string,
    thoughtText: string,
    maxWidth: number,
    isShort: boolean
  ): void {
    ctx.save();
    const fontSize = isShort ? 12 : 13.5;
    ctx.font = `400 ${fontSize}px "Varela Round", sans-serif`;

    // Wrap text cleanly
    const padX = 14;
    const innerW = Math.max(130, maxWidth - padX * 2);
    const lines = this.wrapText(ctx, `"${thoughtText}"`, innerW);
    const lineH = fontSize * 1.32;
    const headerH = 22;
    const boxH = headerH + lines.length * lineH + 18;
    const boxW = innerW + padX * 2;

    const bx = Math.max(12, panX - boxW * 0.58);
    const by = bottomY - boxH - 10;

    // Thought bubble tail circles
    ctx.fillStyle = '#FFF3EE';
    ctx.strokeStyle = '#E76F51';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(panX, bottomY - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Main bubble card
    this.roundRect(ctx, bx, by, boxW, boxH, 18);
    ctx.fillStyle = 'rgba(255, 245, 240, 0.96)';
    ctx.fill();
    ctx.strokeStyle = '#E76F51';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Distortion badge pill
    const badgeText = distortionLabel.toUpperCase();
    ctx.font = '700 10.5px "Varela Round", sans-serif';
    const bw = ctx.measureText(badgeText).width + 14;
    this.roundRect(ctx, bx + padX, by + 8, bw, 18, 9);
    ctx.fillStyle = '#FFE0D4';
    ctx.fill();
    ctx.fillStyle = '#B54328';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + padX + 7, by + 17.5);

    // Thought text lines
    ctx.font = `400 ${fontSize}px "Varela Round", sans-serif`;
    ctx.fillStyle = '#3E2F2B';
    ctx.textBaseline = 'top';
    let ty = by + headerH + 9;
    for (const line of lines) {
      ctx.fillText(line, bx + padX, ty);
      ty += lineH;
    }

    ctx.restore();
  }

  private drawPlacedWeights(
    ctx: CanvasRenderingContext2D,
    panX: number,
    panTopY: number,
    weights: PlacedWeight[],
    panRadius: number
  ): void {
    ctx.save();
    if (weights.length === 0) {
      // Clean pill hint above empty right pan so cords never obscure text
      const hint = 'Drop Reframes Here';
      ctx.font = '700 12px "Varela Round", sans-serif';
      const tw = ctx.measureText(hint).width;
      const pw = tw + 18;
      const ph = 24;
      this.roundRect(ctx, panX - pw / 2, panTopY - ph - 8, pw, ph, 12);
      ctx.fillStyle = 'rgba(255, 250, 244, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#84C7AE';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#2B6E50';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hint, panX, panTopY - ph / 2 - 7.5);
      ctx.restore();
      return;
    }

    const blockH = 26;
    const gap = 5;
    const maxBlockW = Math.max(118, panRadius * 1.9);

    weights.forEach((wItem, idx) => {
      const targetY = panTopY - (idx + 1) * (blockH + gap);
      // Bounce drop animation
      const dropOffset = (1 - wItem.dropProgress) * 48;
      const y = targetY - dropOffset;
      const bw = Math.min(maxBlockW, 110 + wItem.weight * 12);

      this.roundRect(ctx, panX - bw / 2, y, bw, blockH, 12);
      ctx.fillStyle =
        wItem.kind === 'strong' ? '#4FB286' : wItem.kind === 'tool' ? '#6BBF9B' : '#84C7AE';
      ctx.fill();
      ctx.strokeStyle = '#265E46';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFDF9';
      ctx.font = '700 12px "Varela Round", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = `${wItem.label} (+${wItem.weight})`;
      ctx.fillText(label, panX, y + blockH / 2 + 0.5, bw - 12);
    });

    ctx.restore();
  }

  private drawDistractions(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    distractions: DistractionBubble[],
    time: number
  ): void {
    ctx.save();
    for (const d of distractions) {
      const px = d.x * w;
      const py = d.y * h + Math.sin(time * 3 + d.id) * 4;
      ctx.globalAlpha = Math.max(0, Math.min(1, d.alpha));

      ctx.font = '700 12px "Varela Round", sans-serif';
      const tw = ctx.measureText(d.text).width;
      const bw = Math.max(d.radius * 2, tw + 24);
      const bh = 32;

      this.roundRect(ctx, px - bw / 2, py - bh / 2, bw, bh, 16);
      ctx.fillStyle = 'rgba(255, 240, 224, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#E76F51';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#8E3E26';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.text, px, py + 0.5);
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, particles: CelebrationParticle[]): void {
    ctx.save();
    for (const p of particles) {
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = ratio;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * ratio), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
