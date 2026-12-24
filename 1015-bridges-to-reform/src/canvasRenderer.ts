import { CAMPAIGNS, TOTAL_QUARTERS } from './data';
import type { CivicGameEngine } from './engine';

interface RibbonParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  vAngle: number;
  color: string;
  life: number;
  maxLife: number;
}

interface NodePosition {
  x: number;
  y: number;
  r: number;
  index: number;
}

export class TimelineCanvasRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private engine: CivicGameEngine;

  private bgImage: HTMLImageElement;
  private emblemImage: HTMLImageElement;
  private bridgeImage: HTMLImageElement;
  private roadblockImage: HTMLImageElement;

  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;

  private nodePositions: NodePosition[] = [];
  private particles: RibbonParticle[] = [];
  private hazardFlash = 0;

  constructor(canvas: HTMLCanvasElement, engine: CivicGameEngine) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not acquire 2D canvas context');
    this.ctx = context;
    this.engine = engine;

    this.bgImage = this.loadImage('assets/backgrounds/parchment_poster.png');
    this.emblemImage = this.loadImage('assets/sprites/civic_emblem.png');
    this.bridgeImage = this.loadImage('assets/sprites/icon_coalition.png');
    this.roadblockImage = this.loadImage('assets/sprites/icon_roadblock.png');

    this.engine.on('cardPlayedFX', ({ quarterIndex, color, bridgeBuilt }) => {
      const pos = this.nodePositions[quarterIndex];
      if (pos) {
        this.spawnBurst(pos.x, pos.y, color, bridgeBuilt ? 28 : 16);
      }
    });

    this.engine.on('roadblockFX', () => {
      this.hazardFlash = 1.0;
    });

    this.engine.on('victoryFX', () => {
      this.spawnBurst(this.width * 0.5, this.height * 0.45, '#d9a234', 44);
      this.spawnBurst(this.width * 0.35, this.height * 0.45, '#2d6a4f', 28);
      this.spawnBurst(this.width * 0.65, this.height * 0.45, '#c44933', 28);
    });

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.resize();
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.engine.state.screen !== 'playing') return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (const node of this.nodePositions) {
      const dx = x - node.x;
      const dy = y - node.y;
      if (dx * dx + dy * dy <= (node.r + 14) * (node.r + 14)) {
        this.engine.inspectQuarter(node.index);
        return;
      }
    }
  };

  private spawnBurst(x: number, y: number, primaryColor: string, count: number): void {
    const palette = [primaryColor, '#d9a234', '#2d6a4f', '#1b3049', '#c44933'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 70 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 6 + Math.random() * 7,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 8,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 0.9 + Math.random() * 0.7,
      });
    }
  }

  public update(dt: number): void {
    const clamped = Math.min(dt, 0.1);
    this.time += clamped;
    if (this.hazardFlash > 0) {
      this.hazardFlash = Math.max(0, this.hazardFlash - clamped * 1.4);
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
      p.vy += 180 * clamped;
      p.angle += p.vAngle * clamped;
    }
  }

  public render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // 1. Background editorial parchment poster
    this.drawBackground();

    // 2. Title screen ambient animated poster or active 5-Year Timeline Map
    if (this.engine.state.screen === 'title') {
      this.drawTitleAmbientPoster();
    } else {
      this.drawGameplayTimelineMap();
    }

    // 3. Particles & Floating Callouts
    this.drawParticles();
    this.drawCallouts();

    // 4. Hazard vignette flash on roadblock
    if (this.hazardFlash > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(196, 73, 51, ${this.hazardFlash * 0.65})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  private drawBackground(): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#f5efe1';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgImage.complete && this.bgImage.naturalWidth > 0) {
      const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
      const viewAspect = this.width / this.height;
      let drawW = this.width;
      let drawH = this.height;
      let ox = 0;
      let oy = 0;
      if (viewAspect > imgAspect) {
        drawH = this.width / imgAspect;
        oy = (this.height - drawH) * 0.5;
      } else {
        drawW = this.height * imgAspect;
        ox = (this.width - drawW) * 0.5;
      }
      ctx.drawImage(this.bgImage, ox, oy, drawW, drawH);
    }
  }

  private drawTitleAmbientPoster(): void {
    const ctx = this.ctx;
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const maxR = Math.min(this.width, this.height) * 0.44;

    ctx.save();
    ctx.translate(cx, cy);
    // Slowly rotating dignified geometric sunbeams
    ctx.rotate(this.time * 0.04);
    for (let i = 0; i < 16; i++) {
      ctx.rotate((Math.PI * 2) / 16);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(maxR * 1.4, -18);
      ctx.lineTo(maxR * 1.4, 18);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 162, 52, 0.09)' : 'rgba(27, 48, 73, 0.05)';
      ctx.fill();
    }
    ctx.restore();

    // Sweeping bridge arch silhouette behind title poster
    ctx.save();
    ctx.strokeStyle = 'rgba(45, 106, 79, 0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, this.height * 0.92, this.width * 0.36, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(196, 73, 51, 0.18)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(cx, this.height * 0.96, this.width * 0.42, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();
    ctx.restore();
  }

  private drawGameplayTimelineMap(): void {
    const ctx = this.ctx;
    const state = this.engine.state;
    const campaign = CAMPAIGNS[state.campaignId];

    const isPortrait = this.height > this.width && this.width < 650;
    const isShortLandscape = this.height < 460;

    // Safe vertical band between top HUD masthead and bottom Strategy Card dock
    const topMargin = isShortLandscape ? 64 : isPortrait ? 186 : 92;
    const bottomMargin = isShortLandscape ? 126 : isPortrait ? 310 : 220;
    const usableH = Math.max(120, this.height - topMargin - bottomMargin);
    const centerY = topMargin + usableH * 0.56;

    // 1. Campaign Banner Header (subtle editorial ribbon above coalition row)
    if (!isShortLandscape && !isPortrait) {
      ctx.save();
      const bannerY = topMargin + 14;
      ctx.fillStyle = 'rgba(27, 48, 73, 0.08)';
      const bw = Math.min(this.width - 36, 580);
      this.roundRect(ctx, (this.width - bw) * 0.5, bannerY - 14, bw, 28, 14);
      ctx.fill();

      ctx.fillStyle = '#1b3049';
      ctx.font = `700 ${isPortrait ? 13 : 15}px Spectral, Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        `${campaign.title.toUpperCase()}  ·  5-YEAR CRISIS TIMELINE MAP`,
        this.width * 0.5,
        bannerY
      );
      ctx.restore();
    }

    // 2. Coalition Network Row (4 Community Groups + Animated Arched Bridges)
    const coalitionY = isShortLandscape ? topMargin + 26 : isPortrait ? topMargin + 22 : topMargin + 66;
    const groupSpanW = Math.min(this.width - 48, 760);
    const groupStartX = (this.width - groupSpanW) * 0.5;
    const groupStep = groupSpanW / Math.max(1, state.groups.length - 1);

    const groupPoints = state.groups.map((g, idx) => ({
      x: groupStartX + idx * groupStep,
      y: coalitionY,
      group: g,
    }));

    // Draw arched Coalition Bridges between adjacent groups
    for (let i = 0; i < groupPoints.length - 1; i++) {
      const a = groupPoints[i];
      const b = groupPoints[i + 1];
      const bothConnected = a.group.connected && b.group.connected;
      const oneConnected = a.group.connected || b.group.connected;

      ctx.save();
      const midX = (a.x + b.x) * 0.5;
      const archLift = isShortLandscape ? 16 : 26;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, a.y - archLift, b.x, b.y);

      if (bothConnected) {
        ctx.strokeStyle = '#2d6a4f';
        ctx.lineWidth = 5;
        ctx.stroke();

        // Animated gold pulse traveling along active bridge
        const t = (this.time * 0.45 + i * 0.33) % 1;
        const px = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX + t * t * b.x;
        const py = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * (a.y - archLift) + t * t * b.y;
        ctx.fillStyle = '#d9a234';
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = oneConnected ? 'rgba(45, 106, 79, 0.4)' : 'rgba(27, 48, 73, 0.2)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw each Community Group medallion
    for (const pt of groupPoints) {
      const r = isShortLandscape ? 14 : isPortrait ? 16 : 20;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fillStyle = pt.group.connected ? '#2d6a4f' : '#fbf7ed';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = pt.group.connected ? '#d9a234' : '#1b3049';
      ctx.stroke();

      if (pt.group.connected && this.bridgeImage.complete && this.bridgeImage.naturalWidth > 0) {
        const iconS = r * 1.35;
        ctx.drawImage(this.bridgeImage, pt.x - iconS * 0.5, pt.y - iconS * 0.5, iconS, iconS);
      } else {
        ctx.fillStyle = pt.group.connected ? '#fbf7ed' : '#1b3049';
        ctx.font = `700 ${isShortLandscape ? 10 : 12}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pt.group.connected ? '✓' : '+', pt.x, pt.y + 0.5);
      }

      // Label under medallion
      ctx.fillStyle = pt.group.connected ? '#1f4d39' : '#4b5768';
      ctx.font = `700 ${isShortLandscape ? 10 : isPortrait ? 11 : 12.5}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(pt.group.shortName, pt.x, pt.y + r + 4);
      ctx.restore();
    }

    // 3. 5-Year Crisis Timeline Track (20 Quarters grouped into Years 1–5)
    this.nodePositions = [];
    const trackMarginX = isPortrait ? 26 : 56;
    const trackW = Math.max(240, this.width - trackMarginX * 2);
    const timelineY = isShortLandscape
      ? topMargin + usableH * 0.72
      : Math.max(coalitionY + (isPortrait ? 66 : 82), centerY + 26);

    if (isPortrait) {
      // Serpentine 2-row timeline on tall portrait phones (Years 1-3 top row, Years 4-5 bottom row)
      this.drawPortraitSerpentineTimeline(trackMarginX, trackW, timelineY);
    } else {
      this.drawHorizontalTimeline(trackMarginX, trackW, timelineY, isShortLandscape);
    }
  }

  private drawHorizontalTimeline(
    startX: number,
    trackW: number,
    baseY: number,
    compact: boolean
  ): void {
    const ctx = this.ctx;
    const state = this.engine.state;
    const stepX = trackW / (TOTAL_QUARTERS - 1);

    // Draw 5 Year geometric banner blocks behind the nodes
    for (let y = 0; y < 5; y++) {
      const x0 = startX + y * 4 * stepX - 10;
      const x1 = startX + (y * 4 + 3) * stepX + 10;
      const bw = x1 - x0;
      const bh = compact ? 52 : 76;
      const by = baseY - bh * 0.5;
      const isCurrentYear = state.year === y + 1;

      ctx.save();
      ctx.fillStyle = isCurrentYear
        ? 'rgba(217, 162, 52, 0.16)'
        : y % 2 === 0
          ? 'rgba(27, 48, 73, 0.06)'
          : 'rgba(45, 106, 79, 0.06)';
      ctx.strokeStyle = isCurrentYear ? '#d9a234' : 'rgba(27, 48, 73, 0.2)';
      ctx.lineWidth = isCurrentYear ? 2 : 1;
      this.roundRect(ctx, x0, by, bw, bh, 8);
      ctx.fill();
      ctx.stroke();

      // Year geometric header flag
      const flagW = compact ? 56 : 74;
      const flagH = compact ? 18 : 22;
      ctx.fillStyle = isCurrentYear ? '#1b3049' : '#4b5768';
      this.roundRect(ctx, x0 + (bw - flagW) * 0.5, by - flagH * 0.65, flagW, flagH, 4);
      ctx.fill();

      ctx.fillStyle = '#fbf7ed';
      ctx.font = `700 ${compact ? 10 : 12}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`YEAR ${y + 1}`, x0 + bw * 0.5, by - flagH * 0.15);
      ctx.restore();
    }

    // Connecting timeline spine
    ctx.save();
    ctx.strokeStyle = 'rgba(27, 48, 73, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.lineTo(startX + trackW, baseY);
    ctx.stroke();

    // Progress spine in bold navy/forest
    const progX = startX + state.quarterIndex * stepX;
    ctx.strokeStyle = '#2d6a4f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(startX, baseY);
    ctx.lineTo(progX, baseY);
    ctx.stroke();
    ctx.restore();

    // Draw 20 Quarter nodes
    for (let i = 0; i < TOTAL_QUARTERS; i++) {
      const nx = startX + i * stepX;
      const ny = baseY;
      const r = i === state.quarterIndex ? (compact ? 10 : 13) : compact ? 7 : 9;
      this.nodePositions.push({ x: nx, y: ny, r, index: i });
      this.drawQuarterNode(nx, ny, r, i, compact);
    }

    // Final Goal Seal at Year 5 Q4
    if (!compact && this.emblemImage.complete && this.emblemImage.naturalWidth > 0) {
      const endX = startX + trackW;
      const sealSize = 36;
      ctx.save();
      ctx.globalAlpha = state.signatures >= state.signatureGoal ? 1 : 0.45;
      ctx.drawImage(
        this.emblemImage,
        endX - sealSize * 0.5,
        baseY + 24,
        sealSize,
        sealSize
      );
      ctx.restore();
    }
  }

  private drawPortraitSerpentineTimeline(startX: number, trackW: number, baseY: number): void {
    const ctx = this.ctx;
    const state = this.engine.state;
    // 2 rows of 10 quarters each (Row 1: Q0..Q9, Row 2: Q10..Q19)
    const rowGap = 78;
    const row1Y = baseY - rowGap * 0.35;
    const row2Y = baseY + rowGap * 0.65;
    const stepX = trackW / 9;

    // Spine lines
    ctx.save();
    ctx.strokeStyle = 'rgba(27, 48, 73, 0.25)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(startX, row1Y);
    ctx.lineTo(startX + trackW, row1Y);
    ctx.lineTo(startX + trackW, row2Y);
    ctx.lineTo(startX, row2Y);
    ctx.stroke();
    ctx.restore();

    // Row year captions
    ctx.save();
    ctx.fillStyle = '#1b3049';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('YEARS 1 – 3 (Q1–Q10)', startX, row1Y - 24);
    ctx.fillText('YEARS 3 – 5 (Q11–Q20 · VOTE DEADLINE)', startX, row2Y - 24);
    ctx.restore();

    for (let i = 0; i < TOTAL_QUARTERS; i++) {
      const isRow1 = i < 10;
      const col = isRow1 ? i : 19 - i; // serpentine right-to-left on row 2
      const nx = startX + col * stepX;
      const ny = isRow1 ? row1Y : row2Y;
      const r = i === state.quarterIndex ? 11 : 8;
      this.nodePositions.push({ x: nx, y: ny, r, index: i });
      this.drawQuarterNode(nx, ny, r, i, true);
    }
  }

  private drawQuarterNode(
    nx: number,
    ny: number,
    r: number,
    index: number,
    compact: boolean
  ): void {
    const ctx = this.ctx;
    const state = this.engine.state;
    const rec = state.history[index];
    const isPast = index < state.quarterIndex;
    const isCurrent = index === state.quarterIndex;

    ctx.save();

    // Active pulsing gold compass halo
    if (isCurrent) {
      const pulse = 1 + Math.sin(this.time * 4.5) * 0.22;
      ctx.beginPath();
      ctx.arc(nx, ny, r * 1.55 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(217, 162, 52, 0.32)';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(nx, ny, r, 0, Math.PI * 2);
    if (isCurrent) {
      ctx.fillStyle = '#d9a234';
      ctx.strokeStyle = '#1b3049';
      ctx.lineWidth = 3;
    } else if (isPast) {
      ctx.fillStyle = rec.cardsPlayed.length > 0 ? rec.bannerColor : '#8e99a8';
      ctx.strokeStyle = '#1b3049';
      ctx.lineWidth = 2;
    } else {
      ctx.fillStyle = '#fbf7ed';
      ctx.strokeStyle = 'rgba(27, 48, 73, 0.45)';
      ctx.lineWidth = 2;
    }
    ctx.fill();
    ctx.stroke();

    // Small roadblock badge above node if roadblock occurred there
    if (rec.roadblockTitle && this.roadblockImage.complete && this.roadblockImage.naturalWidth > 0) {
      const sz = compact ? 16 : 20;
      ctx.drawImage(this.roadblockImage, nx - sz * 0.5, ny - r - sz - 2, sz, sz);
    }

    // Quarter number label (Q1..Q4)
    if (!compact || isCurrent || index % 4 === 0) {
      ctx.fillStyle = isCurrent ? '#1b3049' : '#4b5768';
      ctx.font = `${isCurrent ? '800' : '600'} ${compact ? 9.5 : 11}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`Q${rec.quarter}`, nx, ny + r + 5);
    }

    ctx.restore();
  }

  private drawParticles(): void {
    const ctx = this.ctx;
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.restore();
    }
  }

  private drawCallouts(): void {
    const ctx = this.ctx;
    for (const c of this.engine.callouts) {
      const pos = this.nodePositions[c.quarterIndex];
      if (!pos) continue;
      const progress = c.age / c.maxAge;
      const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
      const y = pos.y - 26 - progress * 44;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '700 14px system-ui, sans-serif';
      const w = ctx.measureText(c.text).width + 16;
      const cx = Math.max(w * 0.5 + 12, Math.min(this.width - w * 0.5 - 12, pos.x));
      ctx.fillStyle = '#fbf7ed';
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 2;
      this.roundRect(ctx, cx - w * 0.5, y - 12, w, 24, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.text, cx, y);
      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  public destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
  }
}
