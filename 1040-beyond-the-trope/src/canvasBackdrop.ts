interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  w: number;
  h: number;
  color: string;
  life: number;
}

export class StudioCanvasBackdrop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private time = 0;
  private motes: DustMote[] = [];
  private confetti: ConfettiPiece[] = [];
  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/bg_studio.png';

    this.initMotes();
    this.onResizeBound = () => this.resize();
    window.addEventListener('resize', this.onResizeBound);
    this.resize();
  }

  private initMotes(): void {
    this.motes = [];
    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.012,
        vy: -0.008 - Math.random() * 0.012,
        r: 1.5 + Math.random() * 3.0,
        alpha: 0.2 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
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

  public triggerConfetti(): void {
    const colors = ['#f5b82e', '#2ea89c', '#e65f5c', '#5c7cfa', '#f7f1e1', '#88c94b'];
    for (let i = 0; i < 90; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
      const speed = 260 + Math.random() * 380;
      this.confetti.push({
        x: this.width * (0.25 + Math.random() * 0.5),
        y: this.height * 0.55,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        w: 7 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 2.2 + Math.random() * 1.4,
      });
    }
  }

  public step(dt: number): void {
    const clamped = Math.min(dt, 0.1);
    this.time += clamped;

    for (const m of this.motes) {
      m.x += m.vx * clamped;
      m.y += m.vy * clamped;
      if (m.y < -0.05) {
        m.y = 1.05;
        m.x = Math.random();
      }
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;
    }

    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.x += c.vx * clamped;
      c.y += c.vy * clamped;
      c.vy += 420 * clamped;
      c.vx *= 0.99;
      c.rot += c.vrot * clamped;
      c.life -= clamped;
      if (c.life <= 0) {
        this.confetti.splice(i, 1);
      }
    }
  }

  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Warm base fill while image loads
    const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
    baseGrad.addColorStop(0, '#3e291d');
    baseGrad.addColorStop(1, '#261811');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, w, h);

    // Draw studio storyboard background with cover scaling
    if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
      const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const viewRatio = w / h;
      let drawW = w;
      let drawH = h;
      let offsetX = 0;
      let offsetY = 0;
      if (viewRatio > imgRatio) {
        drawW = w;
        drawH = w / imgRatio;
        offsetY = (h - drawH) * 0.45;
      } else {
        drawH = h;
        drawW = h * imgRatio;
        offsetX = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImg, offsetX, offsetY, drawW, drawH);
    }

    // Subtle warm sunlit beam sweeping gently across the studio
    const beamShift = Math.sin(this.time * 0.35) * w * 0.04;
    const beamGrad = ctx.createRadialGradient(
      w * 0.78 + beamShift,
      h * 0.18,
      20,
      w * 0.65 + beamShift,
      h * 0.45,
      Math.max(w, h) * 0.72,
    );
    beamGrad.addColorStop(0, 'rgba(255, 232, 168, 0.22)');
    beamGrad.addColorStop(0.5, 'rgba(255, 200, 120, 0.07)');
    beamGrad.addColorStop(1, 'rgba(30, 18, 12, 0.36)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle drifting cinema dust motes
    for (const m of this.motes) {
      const twinkle = 0.55 + 0.45 * Math.sin(this.time * 1.8 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 240, 195, ${(m.alpha * twinkle).toFixed(3)})`;
      ctx.fill();
    }

    // Celebratory confetti on greenlight
    for (const c of this.confetti) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
      ctx.restore();
    }
  }

  public destroy(): void {
    window.removeEventListener('resize', this.onResizeBound);
  }
}
