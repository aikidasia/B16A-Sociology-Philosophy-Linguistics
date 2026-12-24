interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'mote' | 'gold' | 'pin';
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export class AmbientCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImage: HTMLImageElement;
  private bgLoaded = false;
  private width = 1280;
  private height = 720;
  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private calmTone = 55; // 0..100
  private waveFlash = 0; // 0..1
  private elapsed = 0;
  private resizeHandler: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;

    this.bgImage = new Image();
    this.bgImage.onload = () => {
      this.bgLoaded = true;
    };
    this.bgImage.src = 'assets/backgrounds/civic_desk.png';

    this.resizeHandler = () => this.resize();
    window.addEventListener('resize', this.resizeHandler);
    this.resize();
    this.seedAmbientMotes();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private seedAmbientMotes(): void {
    this.particles = [];
    for (let i = 0; i < 24; i++) {
      this.particles.push({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        vx: (Math.random() - 0.5) * 10,
        vy: -5 - Math.random() * 8,
        radius: 1.8 + Math.random() * 2.8,
        alpha: 0.25 + Math.random() * 0.35,
        life: Math.random() * 6,
        maxLife: 6 + Math.random() * 6,
        color: '#f2c76e',
        kind: 'mote',
      });
    }
  }

  public setCalmTone(tone: number): void {
    this.calmTone = Math.max(0, Math.min(100, tone));
  }

  public burstGold(normX = 0.45, normY = 0.5): void {
    const cx = this.width * normX;
    const cy = this.height * normY;
    this.ripples.push({
      x: cx,
      y: cy,
      radius: 14,
      maxRadius: Math.min(this.width, this.height) * 0.36,
      alpha: 0.55,
      color: '#f4c14e',
    });

    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + Math.random() * 0.25;
      const speed = 55 + Math.random() * 110;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        radius: 2.5 + Math.random() * 3.5,
        alpha: 0.95,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.65,
        color: i % 3 === 0 ? '#6ab37a' : '#f4c14e',
        kind: 'gold',
      });
    }
  }

  public burstPin(normX = 0.35, normY = 0.28): void {
    const cx = this.width * normX;
    const cy = this.height * normY;
    this.ripples.push({
      x: cx,
      y: cy,
      radius: 10,
      maxRadius: Math.min(this.width, this.height) * 0.28,
      alpha: 0.5,
      color: '#2a7b84',
    });
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14;
      const speed = 40 + Math.random() * 75;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 2.5,
        alpha: 0.85,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.45,
        color: '#46a3ad',
        kind: 'pin',
      });
    }
  }

  public triggerWavePulse(): void {
    this.waveFlash = 1;
  }

  public update(dt: number): void {
    this.elapsed += dt;
    if (this.waveFlash > 0) {
      this.waveFlash = Math.max(0, this.waveFlash - dt * 1.1);
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 4.5);
      r.alpha -= dt * 0.7;
      if (r.alpha <= 0.01) {
        this.ripples.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.kind === 'mote') {
        p.x += Math.sin(this.elapsed * 0.7 + i) * 4 * dt;
        if (p.y < -12) {
          p.y = this.height + 12;
          p.x = Math.random() * this.width;
        }
        if (p.x < -12) p.x = this.width + 12;
        if (p.x > this.width + 12) p.x = -12;
      } else {
        p.vy += 45 * dt; // soft gravity
        p.alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
        }
      }
    }
  }

  public render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // Base warm parchment fill
    ctx.fillStyle = '#f6efe2';
    ctx.fillRect(0, 0, this.width, this.height);

    // Cover-draw illustrated civic desk backdrop
    if (this.bgLoaded && this.bgImage.naturalWidth > 0) {
      const iw = this.bgImage.naturalWidth;
      const ih = this.bgImage.naturalHeight;
      const scale = Math.max(this.width / iw, this.height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;
      ctx.drawImage(this.bgImage, dx, dy, dw, dh);
    }

    // Subtle atmospheric calm-tone tint (warm coral when heated -> golden sage when calm)
    const calmNorm = this.calmTone / 100;
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.35,
      this.width * 0.08,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    if (calmNorm >= 0.6) {
      const glowAlpha = (calmNorm - 0.6) * 0.25;
      grad.addColorStop(0, `rgba(244, 193, 78, ${glowAlpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(75, 127, 82, ${(glowAlpha * 0.45).toFixed(3)})`);
    } else {
      const heatAlpha = (0.6 - calmNorm) * 0.22;
      grad.addColorStop(0, `rgba(245, 198, 120, ${(heatAlpha * 0.25).toFixed(3)})`);
      grad.addColorStop(1, `rgba(214, 85, 54, ${heatAlpha.toFixed(3)})`);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Escalation wave pulse edge
    if (this.waveFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(214, 85, 54, ${(this.waveFlash * 0.55).toFixed(3)})`;
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, this.width - 14, this.height - 14);
      ctx.restore();
    }

    // Ripples
    for (const r of this.ripples) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.max(0, r.alpha);
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  public dispose(): void {
    window.removeEventListener('resize', this.resizeHandler);
  }
}
