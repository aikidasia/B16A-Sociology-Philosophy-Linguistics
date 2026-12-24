import { ITEMS, RING_INFO, SCHEMAS } from './data';
import { drawItemIcon } from './icons';
import {
  FloatingFeedback,
  PlacedItem,
  RadarRipple,
  RingIndex,
  SchemaId,
  ScreenMode,
  StarParticle,
} from './types';

export interface RadarGeometry {
  cx: number;
  cy: number;
  outerRadius: number;
  ringRadii: [number, number, number, number]; // outer radius of rings 1, 2, 3, 4
  isPortrait: boolean;
}

export interface RenderSnapshot {
  screen: ScreenMode;
  time: number;
  centerLabel: string;
  activeSchema: SchemaId;
  clashActive: boolean;
  clashTimeLeft: number;
  placedItems: PlacedItem[];
  hoveredRing: RingIndex | null;
  draggingItemId: string | null;
  dragX: number;
  dragY: number;
  selectedItemId: string | null;
  tutorialTargetRing: RingIndex | null;
  tutorialTargetLabel: string | null;
  particles: StarParticle[];
  feedbacks: FloatingFeedback[];
  ripples: RadarRipple[];
  inspectedItemId: string | null;
}

const RING_FRACTIONS: [number, number, number, number] = [0.27, 0.51, 0.75, 1.0];

export function computeRadarGeometry(width: number, height: number): RadarGeometry {
  const isPortrait = height >= width * 1.05;
  if (isPortrait) {
    // Top HUD ~76px, bottom tray + tool dock ~215px
    const topPad = 84;
    const bottomPad = 220;
    const availH = Math.max(180, height - topPad - bottomPad);
    const availW = Math.max(180, width - 28);
    const outerRadius = Math.max(84, Math.min(availW * 0.47, availH * 0.47));
    const cx = width * 0.5;
    const cy = topPad + availH * 0.5;
    return {
      cx,
      cy,
      outerRadius,
      ringRadii: [
        outerRadius * RING_FRACTIONS[0],
        outerRadius * RING_FRACTIONS[1],
        outerRadius * RING_FRACTIONS[2],
        outerRadius * RING_FRACTIONS[3],
      ],
      isPortrait,
    };
  } else {
    // Landscape / Desktop: Top HUD ~72px, Right Tray ~276px (or 220px on compact landscape), bottom margin ~24px
    const compactH = height < 460;
    const topPad = compactH ? 58 : 74;
    const bottomPad = compactH ? 18 : 60;
    const rightPanelW = width < 900 ? Math.min(250, width * 0.34) : 296;
    const leftPad = 24;
    const availW = Math.max(200, width - rightPanelW - leftPad);
    const availH = Math.max(180, height - topPad - bottomPad);
    const outerRadius = Math.max(90, Math.min(availW * 0.45, availH * 0.47, 266));
    const cx = leftPad + availW * 0.5;
    const cy = topPad + availH * 0.49;
    return {
      cx,
      cy,
      outerRadius,
      ringRadii: [
        outerRadius * RING_FRACTIONS[0],
        outerRadius * RING_FRACTIONS[1],
        outerRadius * RING_FRACTIONS[2],
        outerRadius * RING_FRACTIONS[3],
      ],
      isPortrait,
    };
  }
}

export function getRingAtPoint(geom: RadarGeometry, x: number, y: number): RingIndex | null {
  const dx = x - geom.cx;
  const dy = y - geom.cy;
  const dist = Math.hypot(dx, dy);
  if (dist > geom.outerRadius * 1.12) return null;
  if (dist <= geom.ringRadii[0]) return 1;
  if (dist <= geom.ringRadii[1]) return 2;
  if (dist <= geom.ringRadii[2]) return 3;
  return 4;
}

export function getRingMidRadiusNorm(ring: RingIndex): number {
  const inner = ring === 1 ? 0.04 : RING_FRACTIONS[ring - 2];
  const outer = RING_FRACTIONS[ring - 1];
  return (inner + outer) * 0.5;
}

function drawStarShape(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number,
  fill: string,
  stroke?: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.46;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(a) * rad;
    const py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

export class RadarRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public width = 1280;
  public height = 720;
  public geom: RadarGeometry = computeRadarGeometry(1280, 720);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;
    this.resize();
  }

  public resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.geom = computeRadarGeometry(this.width, this.height);
  }

  public render(snap: RenderSnapshot): void {
    const ctx = this.ctx;
    const { width, height, geom } = this;

    // 1. Warm cartographic drafting backdrop
    ctx.fillStyle = snap.clashActive ? '#FDF2F4' : '#FBF6EC';
    ctx.fillRect(0, 0, width, height);

    // Subtle drafting grid
    ctx.save();
    ctx.strokeStyle = snap.clashActive ? 'rgba(217, 56, 108, 0.07)' : 'rgba(65, 86, 118, 0.065)';
    ctx.lineWidth = 1;
    const step = 32;
    ctx.beginPath();
    for (let x = (geom.cx % step); x < width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = (geom.cy % step); y < height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.restore();

    // 2. Radar base plate shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(geom.cx, geom.cy, geom.outerRadius + 10, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF8';
    ctx.shadowColor = 'rgba(36, 48, 70, 0.12)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;
    ctx.fill();
    ctx.restore();

    // Outer compass border
    const schemaDef = SCHEMAS[snap.activeSchema];
    ctx.save();
    ctx.beginPath();
    ctx.arc(geom.cx, geom.cy, geom.outerRadius + 10, 0, Math.PI * 2);
    ctx.strokeStyle = snap.clashActive ? '#E83B6D' : schemaDef.accentColor;
    ctx.lineWidth = snap.clashActive ? 4 : 2.5;
    ctx.stroke();

    // Compass tick marks around outer edge
    ctx.strokeStyle = 'rgba(36, 48, 70, 0.22)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 36; i++) {
      const a = (i * Math.PI * 2) / 36;
      const major = i % 9 === 0;
      const r0 = geom.outerRadius + 3;
      const r1 = geom.outerRadius + (major ? 10 : 7);
      ctx.beginPath();
      ctx.moveTo(geom.cx + Math.cos(a) * r0, geom.cy + Math.sin(a) * r0);
      ctx.lineTo(geom.cx + Math.cos(a) * r1, geom.cy + Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Concentric bullseye rings (outermost 4 -> innermost 1)
    for (let rIdx = 4 as RingIndex; rIdx >= 1; rIdx = (rIdx - 1) as RingIndex) {
      const r = geom.ringRadii[rIdx - 1];
      const info = RING_INFO[rIdx];
      const isHovered = snap.hoveredRing === rIdx && (snap.draggingItemId !== null || snap.selectedItemId !== null);
      ctx.save();
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, r, 0, Math.PI * 2);
      ctx.fillStyle = info.fill;
      ctx.fill();

      if (isHovered) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fill();
      }

      ctx.strokeStyle = isHovered ? info.stroke : `${info.stroke}88`;
      ctx.lineWidth = isHovered ? 3.5 : 1.8;
      if (rIdx === 4 && !isHovered) {
        ctx.setLineDash([7, 5]);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4. Radial crosshairs (subtle cartographic spokes)
    ctx.save();
    ctx.strokeStyle = 'rgba(36, 48, 70, 0.1)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(geom.cx + Math.cos(a) * geom.ringRadii[0], geom.cy + Math.sin(a) * geom.ringRadii[0]);
      ctx.lineTo(geom.cx + Math.cos(a) * geom.outerRadius, geom.cy + Math.sin(a) * geom.outerRadius);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Animated Radar Sweep Beam
    ctx.save();
    const sweepAngle = (snap.time * (snap.clashActive ? 2.1 : 0.65)) % (Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(geom.cx, geom.cy);
    ctx.arc(geom.cx, geom.cy, geom.outerRadius, sweepAngle - 0.55, sweepAngle);
    ctx.closePath();
    const grad = ctx.createRadialGradient(geom.cx, geom.cy, 8, geom.cx, geom.cy, geom.outerRadius);
    if (snap.clashActive) {
      grad.addColorStop(0, 'rgba(232, 59, 109, 0.18)');
      grad.addColorStop(1, 'rgba(232, 59, 109, 0.01)');
    } else {
      grad.addColorStop(0, `${schemaDef.accentColor}26`);
      grad.addColorStop(1, `${schemaDef.accentColor}04`);
    }
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    // 6. Expanding ripples (from bullseye / schema shifts)
    for (const rip of snap.ripples) {
      const alpha = Math.max(0, 1 - rip.life / rip.maxLife);
      ctx.save();
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, rip.radius, 0, Math.PI * 2);
      ctx.strokeStyle = rip.color;
      ctx.globalAlpha = alpha * 0.75;
      ctx.lineWidth = 3.5 * alpha + 1;
      ctx.stroke();
      ctx.restore();
    }

    // 7a. Tutorial pulsing dashed guide ring (drawn behind ring label pills)
    const fontScale = Math.max(0.76, Math.min(1.05, geom.outerRadius / 235));
    if (snap.screen === 'playing' && snap.tutorialTargetRing !== null) {
      const tRing = snap.tutorialTargetRing;
      const midR = tRing === 1 ? geom.ringRadii[0] * 0.58 : getRingMidRadiusNorm(tRing) * geom.outerRadius;
      const pulse = 0.5 + 0.5 * Math.sin(snap.time * 5.2);
      ctx.save();
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, midR, 0, Math.PI * 2);
      ctx.strokeStyle = '#FF5A36';
      ctx.lineWidth = 3.5 + pulse * 2;
      ctx.setLineDash([10, 6]);
      ctx.stroke();
      ctx.restore();
    }

    // 7b. Ring Labels along top axis + Center Category Label
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Center category label
    ctx.font = `700 ${Math.round(16 * fontScale)}px "Lilita One", sans-serif`;
    ctx.fillStyle = '#B8391B';
    ctx.fillText(snap.centerLabel, geom.cx, geom.cy - 6 * fontScale);
    ctx.font = `700 ${Math.round(9.5 * fontScale)}px "Varela Round", sans-serif`;
    ctx.fillStyle = 'rgba(184, 57, 27, 0.78)';
    ctx.fillText('PROTOTYPE', geom.cx, geom.cy + 10 * fontScale);

    // Outer ring labels (Rings 2, 3, 4) placed cleanly at top of each ring band
    const labelSpecs: Array<{ ring: RingIndex; text: string }> = [
      { ring: 2, text: 'TYPICAL' },
      { ring: 3, text: 'UNUSUAL' },
      { ring: 4, text: 'FUZZY EDGE' },
    ];
    for (const spec of labelSpecs) {
      const midR = getRingMidRadiusNorm(spec.ring) * geom.outerRadius;
      const ly = geom.cy - midR;
      const info = RING_INFO[spec.ring];
      ctx.font = `700 ${Math.round(10.5 * fontScale)}px "Varela Round", sans-serif`;
      const tw = ctx.measureText(spec.text).width;
      // Soft pill backing so ring label is always legible
      ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
      ctx.beginPath();
      ctx.roundRect(geom.cx - tw / 2 - 7, ly - 9, tw + 14, 18, 9);
      ctx.fill();
      ctx.fillStyle = info.labelColor;
      ctx.fillText(spec.text, geom.cx, ly + 0.5);
    }
    ctx.restore();

    // 8. Tutorial callout badge (drawn cleanly over rings)
    if (snap.screen === 'playing' && snap.tutorialTargetRing !== null && snap.tutorialTargetLabel) {
      const tRing = snap.tutorialTargetRing;
      const midR = tRing === 1 ? geom.ringRadii[0] * 0.58 : getRingMidRadiusNorm(tRing) * geom.outerRadius;
      const badgeY = geom.cy + (tRing === 1 ? 34 : midR);
      ctx.save();
      ctx.font = `700 ${Math.round(12 * fontScale)}px "Varela Round", sans-serif`;
      const w = ctx.measureText(snap.tutorialTargetLabel).width + 20;
      ctx.fillStyle = '#243046';
      ctx.beginPath();
      ctx.roundRect(geom.cx - w / 2, badgeY - 13, w, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#FFE066';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(snap.tutorialTargetLabel, geom.cx, badgeY);
      ctx.restore();
    }

    // 9. Title screen ambient orbiting showcase icons
    if (snap.screen === 'title') {
      const showcase: Array<{ icon: string; ring: RingIndex; baseAngle: number }> = [
        { icon: 'robin', ring: 1, baseAngle: 0.3 },
        { icon: 'eagle', ring: 2, baseAngle: 1.9 },
        { icon: 'penguin', ring: 3, baseAngle: 3.4 },
        { icon: 'bat', ring: 4, baseAngle: 4.8 },
        { icon: 'tomato', ring: 3, baseAngle: 0.9 },
        { icon: 'hotdog', ring: 4, baseAngle: 2.5 },
      ];
      for (const sItem of showcase) {
        const a = sItem.baseAngle + snap.time * (0.14 + (5 - sItem.ring) * 0.04);
        const r = getRingMidRadiusNorm(sItem.ring) * geom.outerRadius;
        const px = geom.cx + Math.cos(a) * r;
        const py = geom.cy + Math.sin(a) * r;
        const pinR = Math.max(18, 23 * fontScale);
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, pinR, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFDF8';
        ctx.shadowColor = 'rgba(36, 48, 70, 0.16)';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = RING_INFO[sItem.ring].stroke;
        ctx.stroke();
        ctx.restore();
        drawItemIcon(ctx, sItem.icon, px, py, pinR * 1.45);
      }
    }

    // 10. Placed items on the radar
    const pinRadius = Math.max(19, Math.min(26, geom.outerRadius * 0.115));
    for (const p of snap.placedItems) {
      const item = ITEMS[p.itemId];
      if (!item) continue;
      const px = geom.cx + Math.cos(p.angle) * (p.radiusNorm * geom.outerRadius);
      const py = geom.cy + Math.sin(p.angle) * (p.radiusNorm * geom.outerRadius);
      // Elastic pop-in scale
      const bounce = p.bounceT < 1 ? 1 + Math.sin(p.bounceT * Math.PI) * 0.28 : 1;
      const r = pinRadius * bounce;
      const isInspected = snap.inspectedItemId === p.itemId;

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(36, 48, 70, 0.22)';
      ctx.shadowBlur = isInspected ? 16 : 8;
      ctx.shadowOffsetY = 3;
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = isInspected ? 3.5 : 2.5;
      ctx.strokeStyle =
        p.tier === 'bullseye' ? '#F5A623' : p.tier === 'close' ? '#2BB3A3' : '#6B5CE7';
      ctx.stroke();
      ctx.restore();

      drawItemIcon(ctx, item.icon, px, py, r * 1.42);

      // Accuracy mini badge on top-right of pin
      if (p.tier === 'bullseye') {
        drawStarShape(ctx, px + r * 0.72, py - r * 0.72, 7.5, 0, '#FFD43B', '#B87208');
      }

      // Crisp name tag underneath pin
      ctx.save();
      ctx.font = `700 ${Math.max(10, Math.round(11 * fontScale))}px "Varela Round", sans-serif`;
      const tw = ctx.measureText(item.name).width;
      const tagY = py + r + 10;
      ctx.fillStyle = 'rgba(36, 48, 70, 0.88)';
      ctx.beginPath();
      ctx.roundRect(px - tw / 2 - 6, tagY - 8, tw + 12, 16, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.name, px, tagY + 0.5);
      ctx.restore();
    }

    // 11. Active dragged item floating under pointer
    if (snap.draggingItemId) {
      const item = ITEMS[snap.draggingItemId];
      if (item) {
        const dragR = pinRadius * 1.24;
        ctx.save();
        ctx.beginPath();
        ctx.arc(snap.dragX, snap.dragY, dragR, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFDF8';
        ctx.shadowColor = 'rgba(36, 48, 70, 0.3)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 8;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = snap.hoveredRing ? RING_INFO[snap.hoveredRing].stroke : '#243046';
        ctx.stroke();
        ctx.restore();
        drawItemIcon(ctx, item.icon, snap.dragX, snap.dragY, dragR * 1.48);

        // Live ring indicator pill above dragged item
        if (snap.hoveredRing) {
          const rInfo = RING_INFO[snap.hoveredRing];
          const label = `Ring ${snap.hoveredRing}: ${rInfo.name}`;
          ctx.save();
          ctx.font = '700 12px "Varela Round", sans-serif';
          const tw = ctx.measureText(label).width;
          const by = snap.dragY - dragR - 18;
          ctx.fillStyle = '#243046';
          ctx.beginPath();
          ctx.roundRect(snap.dragX - tw / 2 - 10, by - 11, tw + 20, 22, 11);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, snap.dragX, by);
          ctx.restore();
        }
      }
    }

    // 12. Star & confetti particles
    for (const pt of snap.particles) {
      const alpha = Math.max(0, 1 - pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === 'star') {
        drawStarShape(ctx, pt.x, pt.y, pt.size, pt.rotation, pt.color, '#9C6208');
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
      }
      ctx.restore();
    }

    // 13. Floating pop scores
    for (const fb of snap.feedbacks) {
      const progress = fb.life / fb.maxLife;
      const alpha = progress < 0.7 ? 1 : Math.max(0, 1 - (progress - 0.7) / 0.3);
      const scale = progress < 0.15 ? 0.7 + (progress / 0.15) * 0.42 : 1.02;
      ctx.save();
      ctx.translate(fb.x, fb.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px "Lilita One", sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(fb.text, 0, 0);
      ctx.fillStyle = fb.color;
      ctx.fillText(fb.text, 0, 0);
      if (fb.subtext) {
        ctx.font = '700 13px "Varela Round", sans-serif';
        ctx.strokeText(fb.subtext, 0, 20);
        ctx.fillStyle = '#243046';
        ctx.fillText(fb.subtext, 0, 20);
      }
      ctx.restore();
    }
  }
}
