import type { FrameworkId } from '../types';

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface RippleWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

const FRAMEWORK_COLORS: Record<FrameworkId, string> = {
  utilitarian: 'rgba(26, 122, 86, 0.36)',
  kantian: 'rgba(34, 78, 152, 0.36)',
  virtue: 'rgba(186, 98, 38, 0.36)',
};

export class TableBackdrop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsed = 0;
  private motes: DustMote[] = [];
  private ripples: RippleWave[] = [];
  private activeLenses: Record<FrameworkId, boolean> = {
    utilitarian: false,
    kantian: false,
    virtue: false,
  };
  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImg.src = 'assets/backgrounds/treaty_table.png';

    this.initMotes();
    this.resize();

    this.onResizeBound = () => this.resize();
    window.addEventListener('resize', this.onResizeBound);
  }

  private initMotes(): void {
    this.motes = [];
    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.2 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.008,
        alpha: 0.14 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth || 1280;
    this.height = window.innerHeight || 720;
    this.canvas.width = Math.max(1, Math.floor(this.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * this.dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public setActiveLenses(lenses: Record<FrameworkId, boolean>): void {
    this.activeLenses = { ...lenses };
  }

  public triggerLensPulse(lens: FrameworkId): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    this.ripples.push({
      x: cx,
      y: cy,
      radius: 24,
      maxRadius: Math.max(this.width, this.height) * 0.55,
      color: FRAMEWORK_COLORS[lens],
      alpha: 0.65,
    });
  }

  public triggerSealBurst(): void {
    const cx = this.width * 0.5;
    const cy = this.height * 0.52;
    this.ripples.push(
      {
        x: cx,
        y: cy,
        radius: 16,
        maxRadius: Math.max(this.width, this.height) * 0.48,
        color: 'rgba(155, 35, 42, 0.45)',
        alpha: 0.85,
      },
      {
        x: cx,
        y: cy,
        radius: 8,
        maxRadius: Math.max(this.width, this.height) * 0.34,
        color: 'rgba(196, 154, 68, 0.5)',
        alpha: 0.9,
      }
    );
  }

  public update(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += clamped;

    for (const m of this.motes) {
      m.x += m.vx * clamped;
      m.y += m.vy * clamped;
      if (m.y < -0.02) {
        m.y = 1.02;
        m.x = Math.random();
      }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.radius += (rp.maxRadius - rp.radius) * Math.min(1, clamped * 3.6) + 90 * clamped;
      rp.alpha -= clamped * 1.1;
      if (rp.alpha <= 0.01 || rp.radius >= rp.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }
  }

  public render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Warm marble base fallback
    ctx.fillStyle = '#f3eee4';
    ctx.fillRect(0, 0, this.width, this.height);

    // Draw generated diplomacy treaty table background (cover mode)
    if (this.bgLoaded && this.bgImg.naturalWidth > 0) {
      const iw = this.bgImg.naturalWidth;
      const ih = this.bgImg.naturalHeight;
      const scale = Math.max(this.width / iw, this.height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
    }

    // Soft museum vignette for foreground card readability
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const maxR = Math.hypot(cx, cy);
    const vig = ctx.createRadialGradient(cx, cy, maxR * 0.25, cx, cy, maxR);
    vig.addColorStop(0, 'rgba(252, 249, 242, 0.14)');
    vig.addColorStop(1, 'rgba(26, 36, 52, 0.22)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle slow-rotating brass infographic compass rings in center
    ctx.save();
    ctx.translate(cx, cy);
    const ringR = Math.min(this.width, this.height) * 0.34;
    ctx.rotate(this.elapsed * 0.035);
    ctx.strokeStyle = 'rgba(176, 138, 66, 0.16)';
    ctx.lineWidth = 1.25;
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(-this.elapsed * 0.06);
    ctx.setLineDash([3, 9]);
    ctx.strokeStyle = 'rgba(42, 62, 86, 0.13)';
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Subtle active-lens halo glow along top edge
    const activeList = (['utilitarian', 'kantian', 'virtue'] as FrameworkId[]).filter(
      (k) => this.activeLenses[k]
    );
    if (activeList.length > 0) {
      activeList.forEach((lens, idx) => {
        const frac = (idx + 1) / (activeList.length + 1);
        const gx = this.width * frac;
        const gy = this.height * 0.18;
        const g = ctx.createRadialGradient(gx, gy, 10, gx, gy, Math.min(this.width, this.height) * 0.38);
        g.addColorStop(0, FRAMEWORK_COLORS[lens]);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.width, this.height);
      });
    }

    // Animated ripples from lens toggles & wax seal stamps
    for (const rp of this.ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Floating sunlit marble dust motes
    for (const m of this.motes) {
      const shimmer = 0.6 + 0.4 * Math.sin(this.elapsed * 1.4 + m.phase);
      ctx.fillStyle = `rgba(196, 160, 88, ${(m.alpha * shimmer).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  public dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
  }
}
