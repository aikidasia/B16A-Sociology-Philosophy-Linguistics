interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  shape: 'circle' | 'rect' | 'drop';
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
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
  private bgImage: HTMLImageElement;
  private bgLoaded = false;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private elapsed = 0;

  private particles: Particle[] = [];
  private rings: PulseRing[] = [];
  private motes: DustMote[] = [];

  private shakeIntensity = 0;
  private shakeTimer = 0;

  private boundResize: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D context for desk canvas');
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/backgrounds/desk_bg.png';

    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.008,
        r: 1.1 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.boundResize = () => this.resize();
    window.addEventListener('resize', this.boundResize);
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  triggerRadarPing(normX = 0.72, normY = 0.38, color = '#1CA3A3'): void {
    const x = this.width * normX;
    const y = this.height * normY;
    this.rings.push({
      x,
      y,
      radius: 16,
      maxRadius: Math.min(this.width, this.height) * 0.32,
      color,
      alpha: 0.75,
      lineWidth: 3,
    });
  }

  triggerStampBurst(normX = 0.5, normY = 0.52, celebrate = true): void {
    const x = this.width * normX;
    const y = this.height * normY;
    this.shakeIntensity = celebrate ? 7 : 4;
    this.shakeTimer = celebrate ? 0.24 : 0.16;

    this.rings.push({
      x,
      y,
      radius: 20,
      maxRadius: Math.min(this.width, this.height) * 0.42,
      color: celebrate ? '#1CA3A3' : '#F26A4F',
      alpha: 0.9,
      lineWidth: 5,
    });
    if (celebrate) {
      this.rings.push({
        x,
        y,
        radius: 8,
        maxRadius: Math.min(this.width, this.height) * 0.28,
        color: '#F4A259',
        alpha: 0.8,
        lineWidth: 3,
      });
    }

    const palette = celebrate
      ? ['#1CA3A3', '#29C7AC', '#F4A259', '#FFD166', '#FFFDF5']
      : ['#F26A4F', '#F4A259', '#FFB4A2'];

    const count = celebrate ? 42 : 16;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 110 + Math.random() * (celebrate ? 300 : 160);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (celebrate ? 40 : 0),
        size: 3.5 + Math.random() * 5.5,
        color: palette[i % palette.length],
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.55,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 9,
        shape: celebrate && i % 3 === 0 ? 'rect' : 'drop',
      });
    }
  }

  step(dt: number): void {
    const clamped = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += clamped;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - clamped);
    }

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

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, clamped * 6.5) + 45 * clamped;
      r.alpha -= clamped * 1.45;
      if (r.alpha <= 0.01) {
        this.rings.splice(i, 1);
      }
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
      p.vx *= 1 - clamped * 2.4;
      p.vy = p.vy * (1 - clamped * 2.0) + 180 * clamped;
      p.rotation += p.vRot * clamped;
      p.alpha = 1 - p.life / p.maxLife;
    }

    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      const decay = this.shakeTimer / 0.24;
      sx = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      sy = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      ctx.translate(sx, sy);
    }

    // Fallback slate desk base
    ctx.fillStyle = '#152236';
    ctx.fillRect(-12, -12, this.width + 24, this.height + 24);

    // Draw generated top-down evidence desk background with cover fit
    if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
      const imgW = this.bgImage.naturalWidth;
      const imgH = this.bgImage.naturalHeight;
      const scale = Math.max((this.width + 20) / imgW, (this.height + 20) / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const dx = (this.width - drawW) * 0.5;
      const dy = (this.height - drawH) * 0.5;
      ctx.drawImage(this.bgImage, dx, dy, drawW, drawH);
    }

    // Subtle overhead warm analyst desk lamp glow
    const lamp = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.35,
      30,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    lamp.addColorStop(0, 'rgba(255, 244, 214, 0.08)');
    lamp.addColorStop(0.55, 'rgba(28, 163, 163, 0.03)');
    lamp.addColorStop(1, 'rgba(10, 18, 30, 0.36)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle ambient dual-track radar sweep line in background
    const cx = this.width * 0.5;
    const cy = this.height * 0.52;
    const sweepAngle = this.elapsed * 0.45;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sweepAngle);
    const sweepGrad = ctx.createLinearGradient(0, 0, Math.max(this.width, this.height) * 0.45, 0);
    sweepGrad.addColorStop(0, 'rgba(28, 163, 163, 0.07)');
    sweepGrad.addColorStop(1, 'rgba(28, 163, 163, 0)');
    ctx.strokeStyle = sweepGrad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.max(this.width, this.height) * 0.45, 0);
    ctx.stroke();
    ctx.restore();

    // Floating warm dust motes
    for (const m of this.motes) {
      const pulse = 0.2 + 0.25 * Math.sin(this.elapsed * 1.4 + m.phase);
      ctx.fillStyle = `rgba(255, 236, 198, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Radar / Stamp pulse rings
    for (const r of this.rings) {
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Ink / celebration particles
    for (const p of this.particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.globalAlpha = Math.max(0, p.alpha);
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

    ctx.restore();
  }

  dispose(): void {
    window.removeEventListener('resize', this.boundResize);
  }
}
