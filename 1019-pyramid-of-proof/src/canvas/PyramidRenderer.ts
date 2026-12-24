import type { LockedBlock } from '../types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'shard' | 'spark' | 'ring';
}

interface PulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface DoubtWave {
  y: number;
  targetY: number;
  speed: number;
  alpha: number;
  phase: number;
  hitPyramid: boolean;
}

export class PyramidRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private bgImg: HTMLImageElement | null = null;
  private demonImg: HTMLImageElement | null = null;
  private capstoneImg: HTMLImageElement | null = null;

  private particles: Particle[] = [];
  private pulses: PulseWave[] = [];
  private doubtWaves: DoubtWave[] = [];

  private shakeTime = 0;
  private shakeMagnitude = 0;
  private flashAlpha = 0;
  private flashColor = '#f5c542';

  private lockedBlocks: LockedBlock[] = [];
  private demonActive = false;
  private demonBanished = false;
  private mode: 'title' | 'playing' | 'gameover' | 'victory' = 'title';
  private pyramidCenterYRatio = 0.29;

  // Ambient floating dust motes
  private motes: Array<{ x: number; y: number; r: number; speed: number; phase: number }> = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;

    for (let i = 0; i < 36; i++) {
      this.motes.push({
        x: (i * 97.3) % 100,
        y: (i * 53.7) % 100,
        r: 1.1 + (i % 3) * 0.7,
        speed: 0.008 + (i % 5) * 0.004,
        phase: i * 0.9,
      });
    }

    this.loadImage('assets/backgrounds/observatory_bg.png', (img) => {
      this.bgImg = img;
    });
    this.loadImage('assets/sprites/demon_emblem.png', (img) => {
      this.demonImg = img;
    });
    this.loadImage('assets/sprites/prism_capstone.png', (img) => {
      this.capstoneImg = img;
    });

    this.resize();
  }

  private loadImage(src: string, onLoad: (img: HTMLImageElement) => void): void {
    const img = new Image();
    img.onload = () => onLoad(img);
    img.src = src;
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, window.innerWidth);
    this.height = Math.max(320, window.innerHeight);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Adjust pyramid vertical placement based on aspect ratio
    if (this.height < 460) {
      this.pyramidCenterYRatio = 0.27;
    } else if (this.width < 600) {
      this.pyramidCenterYRatio = 0.31;
    } else {
      this.pyramidCenterYRatio = 0.28;
    }
  }

  setMode(mode: 'title' | 'playing' | 'gameover' | 'victory'): void {
    this.mode = mode;
  }

  setState(blocks: LockedBlock[], demonActive: boolean, demonBanished: boolean): void {
    this.lockedBlocks = blocks;
    this.demonActive = demonActive;
    this.demonBanished = demonBanished;
  }

  getPyramidGeometry(): {
    cx: number;
    baseY: number;
    pyrWidth: number;
    pyrHeight: number;
    rowHeight: number;
  } {
    const cx = this.width * 0.5;
    const isShort = this.height < 460;
    const isPortrait = this.width < 600;
    let pyrHeight: number;
    if (this.mode === 'title' || this.mode === 'victory') {
      pyrHeight = Math.min(this.height * 0.42, this.width * 0.55, 300);
    } else if (isShort) {
      pyrHeight = Math.min(this.height * 0.34, 130);
    } else if (isPortrait) {
      pyrHeight = Math.min(this.height * 0.20, 165);
    } else {
      pyrHeight = Math.min(this.height * 0.31, 220);
    }
    const pyrWidth = pyrHeight * 1.56;
    const centerY =
      this.mode === 'title'
        ? this.height * 0.46
        : this.mode === 'victory'
          ? this.height * 0.31
          : this.height * this.pyramidCenterYRatio;
    const baseY = centerY + pyrHeight * 0.52;
    const rowHeight = pyrHeight / 4;
    return { cx, baseY, pyrWidth, pyrHeight, rowHeight };
  }

  triggerGoldenPulse(tierIndex: number, category: 'empirical' | 'rational', isCogito = false): void {
    const { cx, baseY, rowHeight } = this.getPyramidGeometry();
    const y = baseY - (tierIndex + 0.5) * rowHeight;
    const accent = isCogito ? '#ffd97d' : category === 'empirical' ? '#38e8ff' : '#b87aff';

    this.pulses.push({
      x: cx,
      y,
      radius: 16,
      maxRadius: isCogito ? 340 : 190,
      alpha: 0.95,
      color: '#f5c542',
      lineWidth: isCogito ? 5 : 3,
    });
    this.pulses.push({
      x: cx,
      y,
      radius: 8,
      maxRadius: isCogito ? 260 : 140,
      alpha: 0.85,
      color: accent,
      lineWidth: 2,
    });

    this.flashColor = '#f5c542';
    this.flashAlpha = isCogito ? 0.24 : 0.11;

    const count = isCogito ? 36 : 18;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const spd = 70 + Math.random() * (isCogito ? 200 : 120);
      this.particles.push({
        x: cx + (Math.random() - 0.5) * 60,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 3 + Math.random() * 4,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 6,
        alpha: 1,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        color: i % 2 === 0 ? '#ffd97d' : accent,
        shape: 'spark',
      });
    }
  }

  triggerShatter(originX?: number, originY?: number): void {
    const { cx, baseY, pyrHeight } = this.getPyramidGeometry();
    const x = originX ?? cx;
    const y = originY ?? baseY - pyrHeight * 0.4;

    this.shakeTime = 0.42;
    this.shakeMagnitude = 11;
    this.flashColor = '#e86f7c';
    this.flashAlpha = 0.18;

    const colors = ['#e86f7c', '#ff9c47', '#ffd97d', '#94a3b8'];
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 110 + Math.random() * 240;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 50,
        y: y + (Math.random() - 0.5) * 30,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        size: 6 + Math.random() * 9,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 14,
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        color: colors[i % colors.length],
        shape: 'shard',
      });
    }
  }

  triggerDiscardPuff(color: string): void {
    const x = this.width * 0.5;
    const y = this.height * 0.65;
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: 3 + Math.random() * 3,
        angle: 0,
        vAngle: 3,
        alpha: 0.9,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.2,
        color,
        shape: 'spark',
      });
    }
  }

  spawnDoubtWave(): void {
    const { baseY, pyrHeight } = this.getPyramidGeometry();
    const startY = Math.max(48, baseY - pyrHeight - 54);
    this.doubtWaves.push({
      y: startY,
      targetY: baseY + 24,
      speed: 135,
      alpha: 0.95,
      phase: Math.random() * Math.PI * 2,
      hitPyramid: false,
    });
  }

  update(dt: number): void {
    const clampedDt = Math.min(dt, 0.1);
    this.time += clampedDt;

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - clampedDt * 0.55);
    }

    for (const block of this.lockedBlocks) {
      if (block.lockAnim < 1) {
        block.lockAnim = Math.min(1, block.lockAnim + clampedDt * 3.2);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vy += (p.shape === 'shard' ? 420 : 60) * clampedDt;
      p.angle += p.vAngle * clampedDt;
      p.alpha = 1 - p.life / p.maxLife;
    }

    // Update pulse waves
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const w = this.pulses[i];
      w.radius += (w.maxRadius - w.radius) * Math.min(1, clampedDt * 4.5) + 40 * clampedDt;
      w.alpha -= clampedDt * 1.25;
      if (w.alpha <= 0 || w.radius >= w.maxRadius) {
        this.pulses.splice(i, 1);
      }
    }

    // Update Descartes's Demon doubt waves
    const { cx, baseY, pyrHeight } = this.getPyramidGeometry();
    for (let i = this.doubtWaves.length - 1; i >= 0; i--) {
      const dw = this.doubtWaves[i];
      dw.y += dw.speed * clampedDt;
      dw.phase += clampedDt * 8;
      if (!dw.hitPyramid && dw.y >= baseY - pyrHeight * 0.55) {
        dw.hitPyramid = true;
        // Golden deflection sparks off the sturdy knowledge blocks!
        for (let k = 0; k < 10; k++) {
          this.particles.push({
            x: cx + (Math.random() - 0.5) * 140,
            y: dw.y,
            vx: (Math.random() - 0.5) * 110,
            vy: -40 - Math.random() * 80,
            size: 2.5 + Math.random() * 3,
            angle: 0,
            vAngle: 4,
            alpha: 0.9,
            life: 0,
            maxLife: 0.45,
            color: '#ffd97d',
            shape: 'spark',
          });
        }
      }
      if (dw.y > dw.targetY) {
        dw.alpha -= clampedDt * 2.5;
      }
      if (dw.alpha <= 0) {
        this.doubtWaves.splice(i, 1);
      }
    }
  }

  render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Screen shake transform
    if (this.shakeTime > 0) {
      const intensity = (this.shakeTime / 0.42) * this.shakeMagnitude;
      const sx = (Math.random() - 0.5) * 2 * intensity;
      const sy = (Math.random() - 0.5) * 2 * intensity;
      ctx.translate(sx, sy);
    }

    // 1. Background plate
    this.drawBackground(ctx);

    // 2. Ambient prism dust motes
    this.drawMotes(ctx);

    // 3. Classical Knowledge Pyramid Truss & Locked Prism Blocks
    this.drawPyramid(ctx);

    // 4. Descartes's Demon & Doubt-Waves (Tier 4)
    if (this.demonActive && !this.demonBanished) {
      this.drawDemon(ctx);
    }
    this.drawDoubtWaves(ctx);

    // 5. Golden pulse rings & shatter particles
    this.drawPulses(ctx);
    this.drawParticles(ctx);

    // 6. Subtle screen flash on lock or shatter
    if (this.flashAlpha > 0.005) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(-20, -20, this.width + 40, this.height + 40);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawBackground(ctx: CanvasRenderingContext2D): void {
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.3,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.85
    );
    grad.addColorStop(0, '#16213e');
    grad.addColorStop(0.55, '#0e1529');
    grad.addColorStop(1, '#070b16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgImg && this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      const imgAspect = this.bgImg.naturalWidth / this.bgImg.naturalHeight;
      const canvasAspect = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let drawX = 0;
      let drawY = 0;
      if (canvasAspect > imgAspect) {
        drawH = this.width / imgAspect;
        drawY = (this.height - drawH) * 0.5;
      } else {
        drawW = this.height * imgAspect;
        drawX = (this.width - drawW) * 0.5;
      }
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(this.bgImg, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    // Subtle dark vignette for foreground card readability
    const vig = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      Math.min(this.width, this.height) * 0.25,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.72
    );
    vig.addColorStop(0, 'rgba(11, 16, 32, 0.10)');
    vig.addColorStop(1, 'rgba(6, 9, 20, 0.74)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawMotes(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const m of this.motes) {
      const mx = ((m.x + this.time * m.speed * 18) % 100) * 0.01 * this.width;
      const my =
        ((m.y - this.time * m.speed * 26 + 1000) % 100) * 0.01 * this.height +
        Math.sin(this.time * 1.2 + m.phase) * 6;
      const alpha = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(this.time * 1.8 + m.phase));
      ctx.fillStyle = `rgba(255, 217, 125, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPyramid(ctx: CanvasRenderingContext2D): void {
    const { cx, baseY, pyrWidth, pyrHeight, rowHeight } = this.getPyramidGeometry();
    const apexY = baseY - pyrHeight;

    ctx.save();

    // Soft golden aura behind pyramid
    const aura = ctx.createRadialGradient(
      cx,
      baseY - pyrHeight * 0.45,
      10,
      cx,
      baseY - pyrHeight * 0.45,
      pyrWidth * 0.75
    );
    const auraIntensity = this.mode === 'victory' ? 0.34 : 0.16;
    aura.addColorStop(0, `rgba(245, 197, 66, ${auraIntensity})`);
    aura.addColorStop(0.55, 'rgba(56, 232, 255, 0.07)');
    aura.addColorStop(1, 'rgba(11, 16, 32, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, baseY - pyrHeight * 0.45, pyrWidth * 0.75, 0, Math.PI * 2);
    ctx.fill();

    // Classical blueprint compass arc behind apex
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(cx, baseY - pyrHeight * 0.45, pyrHeight * 0.64, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Base pedestal line
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - pyrWidth * 0.58, baseY + 4);
    ctx.lineTo(cx + pyrWidth * 0.58, baseY + 4);
    ctx.stroke();

    // Draw the 4 pyramid tiers: row 0 (4 slots), row 1 (3 slots), row 2 (2 slots), row 3 (1 capstone)
    const rowSlotCounts = [4, 3, 2, 1];

    for (let row = 0; row < 4; row++) {
      const slots = rowSlotCounts[row];
      const yBottom = baseY - row * rowHeight;
      const yTop = yBottom - rowHeight;

      // Interpolate left/right pyramid edges at yBottom and yTop
      const tBot = row / 4;
      const tTop = (row + 1) / 4;
      const halfWBot = (pyrWidth * 0.5) * (1 - tBot);
      const halfWTop = (pyrWidth * 0.5) * (1 - tTop);

      for (let slot = 0; slot < slots; slot++) {
        const f0 = slot / slots;
        const f1 = (slot + 1) / slots;

        const blX = cx - halfWBot + f0 * halfWBot * 2;
        const brX = cx - halfWBot + f1 * halfWBot * 2;
        const tlX = cx - halfWTop + f0 * halfWTop * 2;
        const trX = cx - halfWTop + f1 * halfWTop * 2;

        // Slight bevel inset between blocks
        const pad = 2.5;
        const locked = this.lockedBlocks.find(
          (b) => b.tierIndex === row && b.slotIndex === slot
        );

        // On title screen, animate a gentle demo shimmer
        const titleDemo = this.mode === 'title';

        ctx.beginPath();
        if (row === 3) {
          // Triangular capstone
          ctx.moveTo(cx, yTop + pad);
          ctx.lineTo(brX - pad, yBottom - pad);
          ctx.lineTo(blX + pad, yBottom - pad);
        } else {
          ctx.moveTo(tlX + pad, yTop + pad);
          ctx.lineTo(trX - pad, yTop + pad);
          ctx.lineTo(brX - pad, yBottom - pad);
          ctx.lineTo(blX + pad, yBottom - pad);
        }
        ctx.closePath();

        if (locked) {
          const anim = locked.lockAnim;
          const isEmp = locked.category === 'empirical';
          const isCap = Boolean(locked.isCogito) || row === 3;
          const fillGrad = ctx.createLinearGradient(cx, yTop, cx, yBottom);
          if (isCap) {
            fillGrad.addColorStop(0, '#fff3b0');
            fillGrad.addColorStop(0.5, '#f5c542');
            fillGrad.addColorStop(1, '#c88a1e');
          } else if (isEmp) {
            fillGrad.addColorStop(0, 'rgba(56, 232, 255, 0.85)');
            fillGrad.addColorStop(1, 'rgba(18, 92, 138, 0.92)');
          } else {
            fillGrad.addColorStop(0, 'rgba(184, 122, 255, 0.86)');
            fillGrad.addColorStop(1, 'rgba(78, 38, 138, 0.94)');
          }

          ctx.save();
          ctx.globalAlpha = 0.25 + 0.75 * anim;
          ctx.fillStyle = fillGrad;
          ctx.fill();

          // Luminous gold bevel stroke
          ctx.strokeStyle = isCap ? '#fff5c0' : '#f5c542';
          ctx.lineWidth = isCap ? 2.5 : 1.75;
          ctx.stroke();

          // Internal prism highlight facet
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (row === 3) {
            ctx.moveTo(cx, yTop + pad + 4);
            ctx.lineTo(cx, yBottom - pad - 4);
          } else {
            ctx.moveTo((tlX + trX) * 0.5, yTop + pad + 3);
            ctx.lineTo((blX + brX) * 0.5, yBottom - pad - 3);
          }
          ctx.stroke();
          ctx.restore();

          // If capstone is locked and sprite is loaded, draw radiant prism_capstone sprite
          if (row === 3 && this.capstoneImg && this.capstoneImg.complete) {
            const capSize = rowHeight * 1.48;
            ctx.save();
            ctx.shadowColor = '#ffd97d';
            ctx.shadowBlur = 18 + Math.sin(this.time * 3) * 6;
            ctx.drawImage(
              this.capstoneImg,
              cx - capSize * 0.5,
              yTop - capSize * 0.14,
              capSize,
              capSize
            );
            ctx.restore();
          }
        } else {
          // Blueprint truss empty slot
          const shimmer = titleDemo
            ? 0.14 + 0.08 * Math.sin(this.time * 2 + row * 0.8 + slot * 0.6)
            : 0.09;
          ctx.fillStyle = `rgba(30, 48, 86, ${shimmer + 0.24})`;
          ctx.fill();
          ctx.strokeStyle = titleDemo
            ? 'rgba(245, 197, 66, 0.55)'
            : 'rgba(148, 178, 224, 0.34)';
          ctx.lineWidth = 1.25;
          ctx.stroke();

          // Diagonal truss cross-brace inside empty blueprint slot
          if (row < 3) {
            ctx.strokeStyle = 'rgba(148, 178, 224, 0.14)';
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(tlX + pad, yTop + pad);
            ctx.lineTo(brX - pad, yBottom - pad);
            ctx.moveTo(trX - pad, yTop + pad);
            ctx.lineTo(blX + pad, yBottom - pad);
            ctx.stroke();
          }
        }
      }
    }

    // Outer classical golden pyramid outline
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, apexY);
    ctx.lineTo(cx + pyrWidth * 0.5, baseY);
    ctx.lineTo(cx - pyrWidth * 0.5, baseY);
    ctx.closePath();
    ctx.stroke();

    // Floating capstone preview on title screen
    if (this.mode === 'title' && this.capstoneImg && this.capstoneImg.complete) {
      const hover = Math.sin(this.time * 2.1) * 5;
      const capSize = rowHeight * 1.45;
      ctx.save();
      ctx.shadowColor = '#ffd97d';
      ctx.shadowBlur = 16;
      ctx.drawImage(
        this.capstoneImg,
        cx - capSize * 0.5,
        apexY - capSize * 0.28 + hover,
        capSize,
        capSize
      );
      ctx.restore();
    }

    ctx.restore();
  }

  private drawDemon(ctx: CanvasRenderingContext2D): void {
    const { cx, baseY, pyrHeight } = this.getPyramidGeometry();
    const hoverX = cx + Math.sin(this.time * 1.4) * 28;
    const hoverY = Math.max(58, baseY - pyrHeight - 36) + Math.cos(this.time * 2.3) * 5;
    const size = this.height < 460 ? 54 : 76;

    ctx.save();
    // Eerie violet halo behind Descartes's Demon
    const halo = ctx.createRadialGradient(hoverX, hoverY, 4, hoverX, hoverY, size * 0.9);
    halo.addColorStop(0, 'rgba(184, 122, 255, 0.45)');
    halo.addColorStop(0.6, 'rgba(232, 111, 124, 0.16)');
    halo.addColorStop(1, 'rgba(11, 16, 32, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(hoverX, hoverY, size * 0.9, 0, Math.PI * 2);
    ctx.fill();

    if (this.demonImg && this.demonImg.complete && this.demonImg.naturalWidth > 0) {
      ctx.drawImage(this.demonImg, hoverX - size * 0.5, hoverY - size * 0.5, size, size);
    } else {
      ctx.fillStyle = '#b87aff';
      ctx.beginPath();
      ctx.arc(hoverX, hoverY, size * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawDoubtWaves(ctx: CanvasRenderingContext2D): void {
    if (this.doubtWaves.length === 0) return;
    const { cx, pyrWidth } = this.getPyramidGeometry();
    ctx.save();
    for (const dw of this.doubtWaves) {
      const halfSpan = pyrWidth * 0.72;
      ctx.strokeStyle = `rgba(184, 122, 255, ${(dw.alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = cx - halfSpan + t * halfSpan * 2;
        const waveY = dw.y + Math.sin(t * Math.PI * 5 + dw.phase) * 7;
        if (i === 0) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      ctx.stroke();

      ctx.strokeStyle = `rgba(232, 111, 124, ${(dw.alpha * 0.45).toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = cx - halfSpan + t * halfSpan * 2;
        const waveY = dw.y - 5 + Math.cos(t * Math.PI * 5 + dw.phase) * 5;
        if (i === 0) ctx.moveTo(x, waveY);
        else ctx.lineTo(x, waveY);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPulses(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const w of this.pulses) {
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = Math.max(0, w.alpha);
      ctx.lineWidth = w.lineWidth;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      if (p.shape === 'shard') {
        // Sharp triangular prism shard
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.72, p.size * 0.65);
        ctx.lineTo(-p.size * 0.6, p.size * 0.4);
        ctx.closePath();
        ctx.fill();
      } else {
        // Glowing diamond spark
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.65, 0);
        ctx.lineTo(0, p.size);
        ctx.lineTo(-p.size * 0.65, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
