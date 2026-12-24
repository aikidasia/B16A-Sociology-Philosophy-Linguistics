import { OCEAN_KEYS, TRAIT_INFO } from './data';
import { OceanKey, OceanProfile } from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface AxisHitbox {
  key: OceanKey;
  x: number;
  y: number;
  r: number;
}

export class RadarRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private width = 640;
  private height = 480;

  private currentValues: OceanProfile = { O: 0, C: 0, E: 0, A: 0, S: 0 };
  private targetValues: OceanProfile = { O: 0, C: 0, E: 0, A: 0, S: 0 };
  private thresholdValues: OceanProfile = { O: 65, C: 65, E: 60, A: 65, S: 65 };
  private previewValues: OceanProfile | null = null;
  private previewColor = '#c084fc';
  private memberOverlays: Array<{ profile: OceanProfile; color: string }> = [];

  private activeTrait: OceanKey | null = null;
  private hoveredTrait: OceanKey | null = null;
  private titleDemoMode = true;
  private animTime = 0;

  private axisHitboxes: AxisHitbox[] = [];
  private particles: Particle[] = [];
  private onTraitSelect: (key: OceanKey) => void;

  private centerX = 320;
  private centerY = 240;
  private radius = 140;

  constructor(canvas: HTMLCanvasElement, onTraitSelect: (key: OceanKey) => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.onTraitSelect = onTraitSelect;

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
  }

  dispose(): void {
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(200, Math.round(rect.width));
    this.height = Math.max(200, Math.round(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  setTitleDemoMode(enabled: boolean): void {
    this.titleDemoMode = enabled;
  }

  setThresholds(thresholds: OceanProfile): void {
    this.thresholdValues = { ...thresholds };
  }

  setSquadProfile(
    combined: OceanProfile,
    overlays: Array<{ profile: OceanProfile; color: string }>,
  ): void {
    this.targetValues = { ...combined };
    this.memberOverlays = overlays;
  }

  setPreviewProfile(profile: OceanProfile | null, color = '#c084fc'): void {
    this.previewValues = profile ? { ...profile } : null;
    this.previewColor = color;
  }

  setActiveTrait(key: OceanKey | null): void {
    this.activeTrait = key;
  }

  burstAtTrait(key: OceanKey): void {
    const idx = OCEAN_KEYS.indexOf(key);
    if (idx < 0) return;
    const angle = this.axisAngle(idx);
    const val = Math.max(20, this.targetValues[key]) / 100;
    const x = this.centerX + Math.cos(angle) * this.radius * val;
    const y = this.centerY + Math.sin(angle) * this.radius * val;
    const color = TRAIT_INFO[key].color;
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14 + Math.random() * 0.3;
      const spd = 35 + Math.random() * 75;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        color,
        size: 2.5 + Math.random() * 3,
      });
    }
  }

  burstCelebration(): void {
    for (const key of OCEAN_KEYS) {
      this.burstAtTrait(key);
    }
  }

  update(dt: number): void {
    this.animTime += dt;
    const lerpSpeed = Math.min(1, dt * 8.5);
    for (const key of OCEAN_KEYS) {
      let goal = this.targetValues[key];
      if (this.titleDemoMode) {
        const idx = OCEAN_KEYS.indexOf(key);
        goal = 62 + Math.sin(this.animTime * 1.1 + idx * 1.25) * 22;
      }
      this.currentValues[key] += (goal - this.currentValues[key]) * lerpSpeed;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }
  }

  render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.clearRect(0, 0, this.width, this.height);

    const minDim = Math.min(this.width, this.height);
    const labelPadding = minDim < 320 ? 52 : 68;
    this.radius = Math.max(58, minDim * 0.5 - labelPadding);
    this.centerX = this.width * 0.5;
    this.centerY = this.height * 0.52;

    // Subtle radial glow behind radar
    const bgGlow = ctx.createRadialGradient(
      this.centerX,
      this.centerY,
      this.radius * 0.1,
      this.centerX,
      this.centerY,
      this.radius * 1.35,
    );
    bgGlow.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
    bgGlow.addColorStop(0.55, 'rgba(139, 92, 246, 0.05)');
    bgGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, this.width, this.height);

    // Draw concentric pentagon web rings (20, 40, 60, 80, 100)
    for (let ring = 1; ring <= 5; ring++) {
      const frac = ring / 5;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = this.axisAngle(i);
        const x = this.centerX + Math.cos(a) * this.radius * frac;
        const y = this.centerY + Math.sin(a) * this.radius * frac;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle =
        ring === 5 ? 'rgba(148, 163, 184, 0.36)' : 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = ring === 5 ? 1.5 : 1;
      ctx.stroke();

      if (ring === 3 || ring === 5) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.font = '600 10px "VarelaRound", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          `${ring * 20}`,
          this.centerX + 12,
          this.centerY - this.radius * frac + 2,
        );
      }
    }

    // Draw axis spokes
    for (let i = 0; i < 5; i++) {
      const a = this.axisAngle(i);
      const key = OCEAN_KEYS[i];
      const info = TRAIT_INFO[key];
      const isHighlighted = this.activeTrait === key || this.hoveredTrait === key;

      ctx.beginPath();
      ctx.moveTo(this.centerX, this.centerY);
      ctx.lineTo(
        this.centerX + Math.cos(a) * this.radius,
        this.centerY + Math.sin(a) * this.radius,
      );
      ctx.strokeStyle = isHighlighted
        ? info.color
        : 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = isHighlighted ? 2.2 : 1;
      ctx.stroke();
    }

    // Draw Target Zone polygon (dashed emerald)
    if (!this.titleDemoMode) {
      this.drawPolygon(
        this.thresholdValues,
        'rgba(52, 211, 153, 0.08)',
        'rgba(52, 211, 153, 0.85)',
        2,
        [6, 5],
      );
    }

    // Draw individual slotted member translucent overlays
    if (!this.titleDemoMode && this.memberOverlays.length > 0) {
      for (const member of this.memberOverlays) {
        this.drawPolygon(
          member.profile,
          this.hexToRgba(member.color, 0.08),
          this.hexToRgba(member.color, 0.42),
          1.2,
        );
      }
    }

    // Draw combined squad polygon (main vibrant layer)
    const grad = ctx.createLinearGradient(
      this.centerX - this.radius,
      this.centerY - this.radius,
      this.centerX + this.radius,
      this.centerY + this.radius,
    );
    grad.addColorStop(0, 'rgba(192, 132, 252, 0.34)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.32)');
    grad.addColorStop(1, 'rgba(52, 211, 153, 0.36)');

    this.drawPolygon(
      this.currentValues,
      grad,
      '#38bdf8',
      2.8,
      undefined,
      'rgba(56, 189, 248, 0.5)',
    );

    // Draw hovered/selected candidate preview overlay
    if (!this.titleDemoMode && this.previewValues) {
      this.drawPolygon(
        this.previewValues,
        this.hexToRgba(this.previewColor, 0.16),
        this.previewColor,
        2.2,
        [4, 4],
      );
    }

    // Draw vertex dots on combined polygon
    for (let i = 0; i < 5; i++) {
      const key = OCEAN_KEYS[i];
      const val = Math.max(0, Math.min(100, this.currentValues[key]));
      const a = this.axisAngle(i);
      const x = this.centerX + Math.cos(a) * this.radius * (val / 100);
      const y = this.centerY + Math.sin(a) * this.radius * (val / 100);
      const met = !this.titleDemoMode && this.targetValues[key] >= this.thresholdValues[key];

      ctx.beginPath();
      ctx.arc(x, y, met ? 5.5 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = TRAIT_INFO[key].color;
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Draw interactive axis badges & labels
    this.axisHitboxes = [];
    const compact = minDim < 320;
    const badgeOffset = compact ? 30 : 40;

    for (let i = 0; i < 5; i++) {
      const key = OCEAN_KEYS[i];
      const info = TRAIT_INFO[key];
      const a = this.axisAngle(i);
      const bx = this.centerX + Math.cos(a) * (this.radius + badgeOffset);
      const by = this.centerY + Math.sin(a) * (this.radius + badgeOffset);
      const isActive = this.activeTrait === key || this.hoveredTrait === key;
      const met =
        !this.titleDemoMode &&
        this.targetValues[key] >= this.thresholdValues[key] &&
        this.targetValues[key] > 0;

      const badgeR = compact ? 15 : 18;
      this.axisHitboxes.push({ key, x: bx, y: by, r: badgeR + 12 });

      // Glow ring
      if (isActive || met) {
        ctx.beginPath();
        ctx.arc(bx, by, badgeR + 4, 0, Math.PI * 2);
        ctx.fillStyle = met ? 'rgba(52, 211, 153, 0.2)' : info.glow;
        ctx.fill();
      }

      // Badge circle
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? info.color : 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = met ? '#34d399' : info.color;
      ctx.lineWidth = isActive ? 2.5 : 2;
      ctx.stroke();

      // Letter inside badge
      ctx.fillStyle = isActive ? '#0f172a' : info.color;
      ctx.font = `700 ${compact ? 11 : 13}px "ChakraPetch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.letter, bx, by + 0.5);

      // Trait name & score readout
      const labelY = by + (Math.sin(a) > 0.35 ? badgeR + 13 : -(badgeR + 12));
      const scoreVal = Math.round(this.targetValues[key]);
      const threshVal = this.thresholdValues[key];
      const labelText = this.titleDemoMode
        ? info.shortName
        : `${info.shortName} ${scoreVal}/${threshVal}`;

      ctx.font = `700 ${compact ? 10 : 12}px "VarelaRound", sans-serif`;
      const textWidth = ctx.measureText(labelText).width;
      const pillW = textWidth + 14;
      const pillH = compact ? 17 : 20;
      const clampedX = Math.max(
        pillW * 0.5 + 4,
        Math.min(this.width - pillW * 0.5 - 4, bx),
      );
      const clampedY = Math.max(
        pillH * 0.5 + 4,
        Math.min(this.height - pillH * 0.5 - 4, labelY),
      );

      this.roundRect(
        ctx,
        clampedX - pillW * 0.5,
        clampedY - pillH * 0.5,
        pillW,
        pillH,
        9,
      );
      ctx.fillStyle = met
        ? 'rgba(6, 78, 59, 0.9)'
        : 'rgba(15, 23, 42, 0.88)';
      ctx.fill();
      ctx.strokeStyle = met
        ? 'rgba(52, 211, 153, 0.8)'
        : 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = met ? '#a7f3d0' : '#f1f5f9';
      ctx.fillText(labelText, clampedX, clampedY + 0.5);
    }

    // Draw particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawPolygon(
    profile: OceanProfile,
    fillStyle: string | CanvasGradient,
    strokeStyle: string,
    lineWidth: number,
    dash?: number[],
    shadowColor?: string,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const key = OCEAN_KEYS[i];
      const val = Math.max(0, Math.min(100, profile[key])) / 100;
      const a = this.axisAngle(i);
      const x = this.centerX + Math.cos(a) * this.radius * val;
      const y = this.centerY + Math.sin(a) * this.radius * val;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (dash) ctx.setLineDash(dash);
    if (shadowColor) {
      ctx.shadowColor = shadowColor;
      ctx.shadowBlur = 12;
    }
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.restore();
  }

  private axisAngle(index: number): number {
    return -Math.PI / 2 + (index * Math.PI * 2) / 5;
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  private hexToRgba(hex: string, alpha: number): string {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return `rgba(56, 189, 248, ${alpha})`;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  private hitTest(clientX: number, clientY: number): OceanKey | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (const hb of this.axisHitboxes) {
      const dx = x - hb.x;
      const dy = y - hb.y;
      if (dx * dx + dy * dy <= hb.r * hb.r) {
        return hb.key;
      }
    }
    return null;
  }

  private handlePointerMove(e: PointerEvent): void {
    const hit = this.hitTest(e.clientX, e.clientY);
    this.hoveredTrait = hit;
    this.canvas.style.cursor = hit ? 'pointer' : 'default';
  }

  private handlePointerDown(e: PointerEvent): void {
    const hit = this.hitTest(e.clientX, e.clientY);
    if (hit) {
      this.onTraitSelect(hit);
    }
  }
}
