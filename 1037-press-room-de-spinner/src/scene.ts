interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

export class DeskScene {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private bgImg: HTMLImageElement;
  private bgReady = false;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private shakeTime = 0;
  private shakeStrength = 0;
  private lensGlow = 0;
  private lensTargetX = 0.5;
  private lensTargetY = 0.5;
  private urgentMode = false;

  private motes: DustMote[] = [];
  private particles: BurstParticle[] = [];
  private rings: ShockRing[] = [];
  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;

    this.bgImg = new Image();
    this.bgImg.onload = () => {
      this.bgReady = true;
    };
    this.bgImg.src = 'assets/backgrounds/desk_bg.png';

    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.007,
        r: 1.2 + Math.random() * 2.2,
        alpha: 0.14 + Math.random() * 0.25,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.onResizeBound = () => this.resize();
    window.addEventListener('resize', this.onResizeBound);
    this.resize();
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  setLensActive(active: boolean, normX = 0.5, normY = 0.45): void {
    this.lensGlow = active ? 1 : 0;
    this.lensTargetX = normX;
    this.lensTargetY = normY;
  }

  setUrgent(urgent: boolean): void {
    this.urgentMode = urgent;
  }

  triggerDecodeSpark(clientX?: number, clientY?: number): void {
    const x = clientX ?? this.width * 0.42;
    const y = clientY ?? this.height * 0.48;
    const colors = ['#2dd4bf', '#38bdf8', '#fbbf24', '#fef3c7'];
    for (let i = 0; i < 18; i++) {
      const ang = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.35;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: 3 + Math.random() * 4,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.3,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
    this.rings.push({
      x,
      y,
      radius: 12,
      maxRadius: 110,
      color: '#2dd4bf',
      alpha: 0.75,
      lineWidth: 3.5,
    });
  }

  triggerStampSlam(clientX?: number, clientY?: number): void {
    const x = clientX ?? this.width * 0.45;
    const y = clientY ?? this.height * 0.52;
    this.shakeTime = 0.38;
    this.shakeStrength = 10;

    const colors = ['#dc2626', '#b91c1c', '#ef4444', '#991b1b', '#fbbf24'];
    for (let i = 0; i < 36; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 4 + Math.random() * 7,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.4,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
    this.rings.push({
      x,
      y,
      radius: 20,
      maxRadius: 210,
      color: '#dc2626',
      alpha: 0.85,
      lineWidth: 6,
    });
  }

  triggerWrongShake(): void {
    this.shakeTime = 0.22;
    this.shakeStrength = 5;
  }

  update(dt: number): void {
    this.time += dt;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
    }

    for (const m of this.motes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -0.02) {
        m.y = 1.02;
        m.x = Math.random();
      }
      if (m.x < -0.02) m.x = 1.02;
      if (m.x > 1.02) m.x = -0.02;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.vx *= 0.96;
      p.rot += p.vrot * dt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8);
      r.alpha -= dt * 1.65;
      if (r.alpha <= 0) {
        this.rings.splice(i, 1);
      }
    }
  }

  render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    let ox = 0;
    let oy = 0;
    if (this.shakeTime > 0) {
      const mag = this.shakeStrength * (this.shakeTime / 0.38);
      ox = (Math.random() - 0.5) * mag * 2;
      oy = (Math.random() - 0.5) * mag * 2;
      ctx.translate(ox, oy);
    }

    // Fallback rich mahogany gradient while image loads
    const woodGrad = ctx.createRadialGradient(
      this.width * 0.78,
      this.height * 0.14,
      30,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.9
    );
    woodGrad.addColorStop(0, '#5a3822');
    woodGrad.addColorStop(0.45, '#3b2214');
    woodGrad.addColorStop(1, '#1d1009');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(-16, -16, this.width + 32, this.height + 32);

    // Draw generated press-room desk background cover-fitted
    if (this.bgReady && this.bgImg.naturalWidth > 0) {
      const imgW = this.bgImg.naturalWidth;
      const imgH = this.bgImg.naturalHeight;
      const scale = Math.max(
        (this.width + 24) / imgW,
        (this.height + 24) / imgH
      );
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const dx = (this.width - drawW) * 0.5;
      const dy = (this.height - drawH) * 0.5;
      ctx.drawImage(this.bgImg, dx, dy, drawW, drawH);
    }

    // Warm banker's lamp glow breathing from top-right
    const lampPulse = 0.22 + Math.sin(this.time * 1.6) * 0.04;
    const lampGrad = ctx.createRadialGradient(
      this.width * 0.86,
      this.height * 0.12,
      10,
      this.width * 0.82,
      this.height * 0.2,
      Math.max(this.width, this.height) * 0.62
    );
    lampGrad.addColorStop(0, `rgba(255, 224, 130, ${lampPulse})`);
    lampGrad.addColorStop(0.45, `rgba(45, 168, 120, ${lampPulse * 0.35})`);
    lampGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = lampGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle dark vignette for crisp paper/UI contrast
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.5,
      Math.min(this.width, this.height) * 0.28,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78
    );
    vig.addColorStop(0, 'rgba(15, 9, 5, 0.12)');
    vig.addColorStop(1, 'rgba(10, 6, 3, 0.56)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);

    // Urgent deadline pulse along edges when < 20s
    if (this.urgentMode) {
      const urgAlpha = 0.08 + Math.abs(Math.sin(this.time * 5)) * 0.14;
      ctx.strokeStyle = `rgba(239, 68, 68, ${urgAlpha})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, this.width, this.height);
    }

    // Active De-Spinner Lens subtle cyan halo
    if (this.lensGlow > 0.01) {
      const lx = this.width * this.lensTargetX;
      const ly = this.height * this.lensTargetY;
      const r = 130 + Math.sin(this.time * 4) * 14;
      const g = ctx.createRadialGradient(lx, ly, 12, lx, ly, r);
      g.addColorStop(0, 'rgba(45, 212, 191, 0.20)');
      g.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating warm dust motes
    for (const m of this.motes) {
      const twinkle = 0.65 + 0.35 * Math.sin(this.time * 2 + m.phase);
      ctx.fillStyle = `rgba(255, 232, 175, ${m.alpha * twinkle})`;
      ctx.beginPath();
      ctx.arc(m.x * this.width, m.y * this.height, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shock rings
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

    // Ink / Spark particles
    for (const p of this.particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size);
      ctx.restore();
    }

    ctx.restore();
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
  }
}
