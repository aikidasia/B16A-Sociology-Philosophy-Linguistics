interface DeskParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'circle' | 'rect';
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

export class DeskCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsed = 0;
  private particles: DeskParticle[] = [];
  private motes: DustMote[] = [];
  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/backgrounds/editorial_desk.png';

    for (let i = 0; i < 24; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.003 - Math.random() * 0.006,
        r: 1.2 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);
    this.resize();
  }

  public resize(): void {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public spawnBurst(
    clientX: number,
    clientY: number,
    kind: 'stamp' | 'folder' | 'discard' | 'confetti'
  ): void {
    const count = kind === 'confetti' ? 36 : kind === 'stamp' ? 18 : 12;
    const palettes: Record<typeof kind, string[]> = {
      stamp: ['#c82333', '#9e1c28', '#e55353', '#f5c2c7'],
      folder: ['#d4a438', '#f2cf75', '#2c6e63', '#f7f1e1'],
      discard: ['#94a3b8', '#cbd5e1', '#64748b'],
      confetti: ['#d4a438', '#2c6e63', '#1f4e79', '#c82333', '#f8fafc'],
    };
    const colors = palettes[kind];

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed =
        kind === 'confetti'
          ? 120 + Math.random() * 240
          : kind === 'stamp'
            ? 50 + Math.random() * 140
            : 40 + Math.random() * 110;
      this.particles.push({
        x: clientX,
        y: clientY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (kind === 'confetti' ? 90 : 20),
        size: kind === 'confetti' ? 5 + Math.random() * 5 : 3 + Math.random() * 4,
        alpha: 1,
        life: 0,
        maxLife: kind === 'confetti' ? 1.1 + Math.random() * 0.5 : 0.45 + Math.random() * 0.25,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        shape: kind === 'confetti' || kind === 'folder' ? 'rect' : 'circle',
      });
    }
  }

  public step(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += clamped;

    for (const m of this.motes) {
      m.x += m.vx * clamped;
      m.y += m.vy * clamped;
      if (m.x < -0.05) m.x = 1.05;
      if (m.x > 1.05) m.x = -0.05;
      if (m.y < -0.05) m.y = 1.05;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clamped;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clamped;
      p.y += p.vy * clamped;
      p.vy += 260 * clamped;
      p.vx *= 0.96;
      p.rotation += p.vRot * clamped;
      p.alpha = 1 - p.life / p.maxLife;
    }
  }

  public render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // Fallback warm walnut tone before background image finishes decoding
    ctx.fillStyle = '#3d281a';
    ctx.fillRect(0, 0, w, h);

    if (this.bgReady && this.bgImg.naturalWidth > 0) {
      const imgRatio = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const viewRatio = w / h;
      let drawW = w;
      let drawH = h;
      let drawX = 0;
      let drawY = 0;
      if (viewRatio > imgRatio) {
        drawH = w / imgRatio;
        drawY = (h - drawH) * 0.5;
      } else {
        drawW = h * imgRatio;
        drawX = (w - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
    }

    // Subtle warm overhead editorial lamp breathing glow
    const lampPulse = 0.08 + Math.sin(this.elapsed * 0.9) * 0.02;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.18, 20, w * 0.5, h * 0.45, Math.max(w, h) * 0.75);
    grad.addColorStop(0, `rgba(255, 232, 185, ${lampPulse})`);
    grad.addColorStop(0.65, 'rgba(18, 24, 34, 0.08)');
    grad.addColorStop(1, 'rgba(12, 14, 20, 0.42)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle drifting warm dust motes
    for (const m of this.motes) {
      const a = 0.12 + 0.1 * Math.sin(this.elapsed * 1.4 + m.phase);
      ctx.fillStyle = `rgba(255, 241, 208, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Action particles (ink bursts, folder sparkles, badge confetti)
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
  }
}
