interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ScanWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
}

export class WorkstationCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgLoaded = false;

  private width = 1280;
  private height = 720;
  private dpr = 1;

  private beltOffset = 0;
  private pulseTime = 0;
  private pointerX = -999;
  private pointerY = -999;
  private pointerActive = false;

  private particles: Particle[] = [];
  private waves: ScanWave[] = [];

  private beltSpeedPx = 42;
  private gateUrgency = 0; // 0..1
  private isPaused = false;

  private onResizeBound: () => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerLeaveBound: () => void;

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
    this.bgImg.src = 'assets/backgrounds/audit_desk_bg.png';

    this.onResizeBound = () => this.resize();
    this.onPointerMoveBound = (e: PointerEvent) => {
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.pointerActive = true;
    };
    this.onPointerLeaveBound = () => {
      this.pointerActive = false;
    };

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerleave', this.onPointerLeaveBound);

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

  public setMotionState(beltSpeedPx: number, gateUrgency: number, isPaused: boolean): void {
    this.beltSpeedPx = beltSpeedPx;
    this.gateUrgency = Math.max(0, Math.min(1, gateUrgency));
    this.isPaused = isPaused;
  }

  public triggerScanWave(x: number, y: number, color = '#4ade80'): void {
    this.waves.push({
      x,
      y,
      radius: 12,
      maxRadius: 150,
      color,
    });
  }

  public spawnBurst(x: number, y: number, color: string, count = 22): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 190;
      const maxLife = 0.45 + Math.random() * 0.4;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 3 + Math.random() * 4,
        alpha: 1,
        life: 0,
        maxLife,
        color,
      });
    }
  }

  public step(dt: number): void {
    const safeDt = Math.min(dt, 0.1);
    this.pulseTime += safeDt;

    if (!this.isPaused) {
      this.beltOffset = (this.beltOffset + this.beltSpeedPx * safeDt) % 56;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += safeDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.vy += 260 * safeDt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.radius += 360 * safeDt;
      if (w.radius >= w.maxRadius) {
        this.waves.splice(i, 1);
      }
    }

    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    // 1. Base background
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, w, h);

    if (this.bgLoaded) {
      // Cover-fit the background image
      const imgAspect = this.bgImg.width / this.bgImg.height;
      const viewAspect = w / h;
      let dw = w;
      let dh = h;
      let dx = 0;
      let dy = 0;
      if (viewAspect > imgAspect) {
        dh = w / imgAspect;
        dy = (h - dh) * 0.5;
      } else {
        dw = h * imgAspect;
        dx = (w - dw) * 0.5;
      }
      ctx.globalAlpha = 0.72;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Subtle dark vignette for crisp card contrast
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.18, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.18)');
    grad.addColorStop(1, 'rgba(5, 10, 20, 0.72)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 2. Animated Conveyor Track Band
    const trackY = h * 0.5;
    const trackH = Math.min(260, Math.max(130, h * 0.36));
    const trackTop = trackY - trackH * 0.5;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(0, trackTop, w, trackH);

    // Metallic rails
    ctx.fillStyle = 'rgba(51, 65, 85, 0.85)';
    ctx.fillRect(0, trackTop, w, 6);
    ctx.fillRect(0, trackTop + trackH - 6, w, 6);

    // Moving conveyor chevrons & roller bars
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, trackTop + 6, w, trackH - 12);
    ctx.clip();

    const step = 56;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.13)';
    ctx.lineWidth = 3;
    for (let x = -step + this.beltOffset; x < w + step; x += step) {
      // Roller vertical line
      ctx.beginPath();
      ctx.moveTo(x, trackTop + 8);
      ctx.lineTo(x, trackTop + trackH - 8);
      ctx.stroke();

      // Subtle directional chevron
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.14)';
      ctx.beginPath();
      ctx.moveTo(x + 14, trackY - 22);
      ctx.lineTo(x + 28, trackY);
      ctx.lineTo(x + 14, trackY + 22);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.13)';
    }
    ctx.restore();

    // 3. Publication / Audit Laser Gate on the right edge
    const gateX = w - Math.max(22, w * 0.035);
    const pulse = 0.65 + 0.35 * Math.sin(this.pulseTime * (this.gateUrgency > 0.7 ? 12 : 4));
    const gateColor =
      this.gateUrgency > 0.72
        ? `rgba(239, 68, 68, ${0.55 * pulse})`
        : this.gateUrgency > 0.45
          ? `rgba(245, 158, 11, ${0.45 * pulse})`
          : `rgba(56, 189, 248, ${0.35 * pulse})`;

    ctx.save();
    ctx.strokeStyle = gateColor;
    ctx.lineWidth = 4;
    ctx.shadowColor = this.gateUrgency > 0.72 ? '#ef4444' : '#38bdf8';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(gateX, trackTop - 16);
    ctx.lineTo(gateX, trackTop + trackH + 16);
    ctx.stroke();
    ctx.restore();

    // 4. Scan waves
    for (const wave of this.waves) {
      const alpha = Math.max(0, 1 - wave.radius / wave.maxRadius);
      ctx.save();
      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = alpha * 0.75;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Subtle glowing scanner reticle under pointer (desktop)
    if (this.pointerActive && this.pointerX > 0 && this.pointerY > 0) {
      ctx.save();
      const g = ctx.createRadialGradient(
        this.pointerX,
        this.pointerY,
        4,
        this.pointerX,
        this.pointerY,
        74
      );
      g.addColorStop(0, 'rgba(74, 222, 128, 0.16)');
      g.addColorStop(0.6, 'rgba(34, 197, 94, 0.06)');
      g.addColorStop(1, 'rgba(34, 197, 94, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(this.pointerX, this.pointerY, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 6. Celebration / alert particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  public dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerleave', this.onPointerLeaveBound);
  }
}
