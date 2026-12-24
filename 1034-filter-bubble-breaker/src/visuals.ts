import { SimState } from './types';

interface DataParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
}

export class CivicVisuals {
  private bgCanvas: HTMLCanvasElement;
  private bgCtx: CanvasRenderingContext2D;
  private fulcrumCanvas: HTMLCanvasElement;
  private fulcrumCtx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgLoaded = false;
  private particles: DataParticle[] = [];
  private time = 0;

  constructor(bgCanvas: HTMLCanvasElement, fulcrumCanvas: HTMLCanvasElement) {
    this.bgCanvas = bgCanvas;
    this.bgCtx = bgCanvas.getContext('2d')!;
    this.fulcrumCanvas = fulcrumCanvas;
    this.fulcrumCtx = fulcrumCanvas.getContext('2d')!;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/backgrounds/civic_console_bg.png';

    for (let i = 0; i < 36; i++) {
      this.particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.015,
        vy: -0.008 - Math.random() * 0.014,
        size: 1.5 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.5,
        color: i % 3 === 0 ? '#f59e0b' : '#22d3ee',
      });
    }

    this.resize();
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.bgCanvas.width = Math.floor(w * dpr);
    this.bgCanvas.height = Math.floor(h * dpr);
    this.bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rect = this.fulcrumCanvas.getBoundingClientRect();
    const fw = Math.max(240, Math.floor(rect.width || 420));
    const fh = Math.max(64, Math.floor(rect.height || 104));
    this.fulcrumCanvas.width = Math.floor(fw * dpr);
    this.fulcrumCanvas.height = Math.floor(fh * dpr);
    this.fulcrumCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render(state: SimState, dt: number): void {
    this.time += dt;
    this.renderBackground(state, dt);
    if (state.screen === 'playing') {
      this.renderFulcrum(state);
    }
  }

  private renderBackground(state: SimState, dt: number): void {
    const ctx = this.bgCtx;
    const w = window.innerWidth;
    const h = window.innerHeight;

    ctx.fillStyle = '#070d19';
    ctx.fillRect(0, 0, w, h);

    if (this.bgLoaded) {
      // Cover fit preserving aspect ratio
      const imgRatio = this.bgImage.width / this.bgImage.height;
      const winRatio = w / h;
      let drawW = w;
      let drawH = h;
      let ox = 0;
      let oy = 0;
      if (winRatio > imgRatio) {
        drawH = w / imgRatio;
        oy = (h - drawH) * 0.5;
      } else {
        drawW = h * imgRatio;
        ox = (w - drawW) * 0.5;
      }
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
      ctx.globalAlpha = 1;
    }

    // Floating civic data-stream particles
    const dangerTint = state.glitchIntensity > 0.25;
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -0.05) {
        p.y = 1.05;
        p.x = Math.random();
      }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;

      const px = p.x * w;
      const py = p.y * h;
      ctx.fillStyle = dangerTint && p.color === '#f59e0b' ? '#f43f5e' : p.color;
      ctx.globalAlpha = p.alpha * 0.65;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Subtle glitch static + pulsing crimson edge vignette when polarization is high
    if (state.glitchIntensity > 0.02) {
      const g = state.glitchIntensity;
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 8.5);

      // Crimson edge warning vignette
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
      grad.addColorStop(1, `rgba(244, 63, 94, ${(0.18 + 0.16 * pulse) * g})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Horizontal glitch static bars
      const bars = Math.floor(3 + g * 8);
      for (let i = 0; i < bars; i++) {
        const seed = Math.sin(this.time * 43 + i * 19.3) * 10000;
        const frac = seed - Math.floor(seed);
        const y = frac * h;
        const bh = 1.5 + (i % 3) * 1.5;
        ctx.fillStyle = i % 2 === 0 ? `rgba(244, 63, 94, ${0.18 * g})` : `rgba(34, 211, 238, ${0.15 * g})`;
        ctx.fillRect(0, y, w, bh);
      }
    }
  }

  private renderFulcrum(state: SimState): void {
    const ctx = this.fulcrumCtx;
    const rect = this.fulcrumCanvas.getBoundingClientRect();
    const w = Math.max(240, rect.width || 420);
    const h = Math.max(64, rect.height || 104);

    ctx.clearRect(0, 0, w, h);

    const cx = w * 0.5;
    const pivotY = h * 0.68;
    const beamHalf = Math.min(w * 0.36, 148);
    // Negative fulcrumTilt = Watch-Time heavier (left tilts down), Positive = Civic Quality heavier (right tilts down)
    const angle = state.fulcrumTilt * 0.24;

    const isBalanced = Math.abs(state.fulcrumTilt) <= 0.28 && state.polarization < 62;
    const isDanger = state.polarization >= 65;

    // Subtle civic balance target arc behind pivot
    ctx.save();
    ctx.strokeStyle = isBalanced
      ? 'rgba(52, 211, 153, 0.35)'
      : isDanger
      ? 'rgba(244, 63, 94, 0.35)'
      : 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.beginPath();
    ctx.arc(cx, pivotY, Math.min(h * 0.52, 46), Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.restore();

    // Fulcrum triangle base
    ctx.save();
    ctx.fillStyle = '#112240';
    ctx.strokeStyle = isDanger ? '#f43f5e' : isBalanced ? '#34d399' : '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY);
    ctx.lineTo(cx - 16, h - 6);
    ctx.lineTo(cx + 16, h - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Tilting beam
    const leftX = cx - Math.cos(angle) * beamHalf;
    const leftY = pivotY - Math.sin(angle) * beamHalf;
    const rightX = cx + Math.cos(angle) * beamHalf;
    const rightY = pivotY + Math.sin(angle) * beamHalf;

    ctx.save();
    const beamGrad = ctx.createLinearGradient(leftX, leftY, rightX, rightY);
    beamGrad.addColorStop(0, isDanger ? '#f43f5e' : '#f59e0b');
    beamGrad.addColorStop(0.5, '#e2e8f0');
    beamGrad.addColorStop(1, '#22d3ee');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.shadowColor = isDanger ? 'rgba(244,63,94,0.6)' : 'rgba(34,211,238,0.5)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(leftX, leftY);
    ctx.lineTo(rightX, rightY);
    ctx.stroke();
    ctx.restore();

    // Left weighted orb (Watch-Time / Outrage pressure)
    const leftRadius = 11 + (state.weights.watchTime / 100) * 9;
    this.drawGlowingOrb(ctx, leftX, leftY - leftRadius - 2, leftRadius, isDanger ? '#f43f5e' : '#f59e0b', `${state.weights.watchTime}`);

    // Right weighted orb (Credibility + Diversity civic quality)
    const civicAvg = Math.round((state.weights.credibility + state.weights.diversity) * 0.5);
    const rightRadius = 11 + (civicAvg / 100) * 9;
    this.drawGlowingOrb(ctx, rightX, rightY - rightRadius - 2, rightRadius, isBalanced ? '#34d399' : '#22d3ee', `${civicAvg}`);

    // Center pivot ring
    ctx.save();
    ctx.fillStyle = '#070d19';
    ctx.strokeStyle = isBalanced ? '#34d399' : isDanger ? '#f43f5e' : '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, pivotY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawGlowingOrb(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string,
    label: string
  ): void {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#070d19';
    ctx.font = '700 11px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.restore();
  }
}
