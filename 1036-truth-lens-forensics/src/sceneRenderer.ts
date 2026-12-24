import type { CaseData, SceneId, VisualClue } from './types';

export interface RenderState {
  caseData: CaseData;
  time: number;
  cropProgress: number; // 0 = initialCrop, 1 = full frame (uncropped)
  scanProgress: number; // 0..1 when reverse-image scan is sweeping, <0 when idle
  loupeActive: boolean;
  pointerNormX: number; // 0..1 inside displayed canvas
  pointerNormY: number;
  pointerInside: boolean;
  pinnedClueIds: Set<string>;
  hoveredClueId: string | null;
}

const SCENE_W = 960;
const SCENE_H = 540;

export class EvidenceRenderer {
  private offscreen: HTMLCanvasElement;
  private offCtx: CanvasRenderingContext2D;

  constructor() {
    this.offscreen = document.createElement('canvas');
    this.offscreen.width = SCENE_W;
    this.offscreen.height = SCENE_H;
    const ctx = this.offscreen.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D offscreen context');
    }
    this.offCtx = ctx;
  }

  /** Computes the current visible normalized rectangle in full-scene coordinates */
  public getCurrentCropRect(caseData: CaseData, cropProgress: number): {
    x: number;
    y: number;
    w: number;
    h: number;
  } {
    const t = easeOutCubic(Math.max(0, Math.min(1, cropProgress)));
    const ic = caseData.initialCrop;
    return {
      x: ic.x * (1 - t),
      y: ic.y * (1 - t),
      w: ic.w + (1 - ic.w) * t,
      h: ic.h + (1 - ic.h) * t,
    };
  }

  /** Converts a canvas-normalized point (0..1) into full-scene normalized coordinates (0..1) */
  public viewToScene(
    nx: number,
    ny: number,
    caseData: CaseData,
    cropProgress: number,
  ): { x: number; y: number } {
    const crop = this.getCurrentCropRect(caseData, cropProgress);
    return {
      x: crop.x + nx * crop.w,
      y: crop.y + ny * crop.h,
    };
  }

  /** Converts a full-scene normalized point (0..1) into canvas-normalized coordinates (0..1) */
  public sceneToView(
    sx: number,
    sy: number,
    caseData: CaseData,
    cropProgress: number,
  ): { x: number; y: number } {
    const crop = this.getCurrentCropRect(caseData, cropProgress);
    return {
      x: (sx - crop.x) / crop.w,
      y: (sy - crop.y) / crop.h,
    };
  }

  /** Returns the visual clue under a canvas-normalized coordinate, if any */
  public hitTestClue(
    viewNx: number,
    viewNy: number,
    caseData: CaseData,
    cropProgress: number,
  ): VisualClue | null {
    const scenePt = this.viewToScene(viewNx, viewNy, caseData, cropProgress);
    let best: VisualClue | null = null;
    let bestDist = Infinity;

    for (const clue of caseData.visualClues) {
      if (clue.requiresUncrop && cropProgress < 0.7) continue;
      const dx = scenePt.x - clue.x;
      const dy = (scenePt.y - clue.y) * (SCENE_H / SCENE_W);
      const dist = Math.hypot(dx, dy);
      if (dist <= clue.radius * 1.15 && dist < bestDist) {
        best = clue;
        bestDist = dist;
      }
    }
    return best;
  }

  public render(canvas: HTMLCanvasElement, state: RenderState): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    if (w === 0 || h === 0) return;

    // 1. Render full high-res scene onto offscreen 960x540 canvas
    this.drawScene(this.offCtx, state.caseData.sceneId, state.time);

    // 2. Blit cropped/widened region onto main evidence canvas
    const crop = this.getCurrentCropRect(state.caseData, state.cropProgress);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(
      this.offscreen,
      crop.x * SCENE_W,
      crop.y * SCENE_H,
      crop.w * SCENE_W,
      crop.h * SCENE_H,
      0,
      0,
      w,
      h,
    );

    // 3. If uncropped on a deceptive-crop case, draw the original crop frame outline!
    if (state.caseData.hasDeceptiveCrop && state.cropProgress > 0.15) {
      const ic = state.caseData.initialCrop;
      const tl = this.sceneToView(ic.x, ic.y, state.caseData, state.cropProgress);
      const br = this.sceneToView(ic.x + ic.w, ic.y + ic.h, state.caseData, state.cropProgress);
      const rx = tl.x * w;
      const ry = tl.y * h;
      const rw = (br.x - tl.x) * w;
      const rh = (br.y - tl.y) * h;

      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = Math.max(2, w * 0.0025);
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);

      // Label badge on original crop box
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      const badgeW = Math.min(rw, 165);
      ctx.fillRect(rx, Math.max(6, ry - 22), badgeW, 20);
      ctx.fillStyle = '#fbbf24';
      ctx.font = `700 ${Math.max(10, Math.round(w * 0.013))}px "SpaceMono", monospace`;
      ctx.fillText('ORIGINAL TIGHT CROP', rx + 6, Math.max(20, ry - 8));
      ctx.restore();
    }

    // 4. Draw subtle forensic reticle corners + camera metadata watermark
    this.drawViewfinderOverlay(ctx, w, h, state);

    // 5. Draw Clue Hotspots (pinned = emerald checkmark, discoverable = cyan pulse)
    this.drawClueMarkers(ctx, w, h, state);

    // 6. Draw Reverse-Image Scan Sweep if active
    if (state.scanProgress >= 0 && state.scanProgress <= 1) {
      const scanY = state.scanProgress * h;
      ctx.save();
      const grad = ctx.createLinearGradient(0, scanY - 48, 0, scanY + 12);
      grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      grad.addColorStop(0.78, 'rgba(34, 211, 238, 0.25)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0.85)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, scanY - 48, w, 60);

      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(w, scanY);
      ctx.stroke();

      // Subtle scan grid lines
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, Math.max(0, scanY - 48));
        ctx.lineTo(gx, scanY);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Draw Interactive Zoom Loupe when active
    if (state.loupeActive) {
      const lx = (state.pointerInside ? state.pointerNormX : 0.52) * w;
      const ly = (state.pointerInside ? state.pointerNormY : 0.48) * h;
      this.drawZoomLoupe(ctx, w, h, lx, ly, state);
    }
  }

  private drawViewfinderOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: RenderState,
  ): void {
    ctx.save();
    const pad = 12;
    const len = 16;
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 2;

    // 4 corner brackets
    const corners = [
      [pad, pad, 1, 1],
      [w - pad, pad, -1, 1],
      [pad, h - pad, 1, -1],
      [w - pad, h - pad, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * len, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + dy * len);
      ctx.stroke();
    }

    // Media type + Timestamp stamp in top-left of evidence frame
    const fontSize = Math.max(11, Math.round(w * 0.015));
    ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
    const stampText = `${state.caseData.mediaType} • ${state.caseData.claimedTimestamp}`;
    const textW = ctx.measureText(stampText).width;
    ctx.fillStyle = 'rgba(9, 14, 24, 0.78)';
    ctx.fillRect(pad + 6, pad + 6, textW + 16, fontSize + 12);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad + 6, pad + 6, textW + 16, fontSize + 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(stampText, pad + 14, pad + 6 + fontSize + 2);

    ctx.restore();
  }

  private drawClueMarkers(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    state: RenderState,
  ): void {
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.2);

    for (const clue of state.caseData.visualClues) {
      if (clue.requiresUncrop && state.cropProgress < 0.7) continue;

      const vp = this.sceneToView(clue.x, clue.y, state.caseData, state.cropProgress);
      if (vp.x < 0.02 || vp.x > 0.98 || vp.y < 0.02 || vp.y > 0.98) continue;

      const px = vp.x * w;
      const py = vp.y * h;
      const isPinned = state.pinnedClueIds.has(clue.id);
      const isHovered = state.hoveredClueId === clue.id;

      ctx.save();
      if (isPinned) {
        // Emerald verified clue marker
        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Checkmark
        ctx.beginPath();
        ctx.moveTo(px - 6, py);
        ctx.lineTo(px - 1, py + 5);
        ctx.lineTo(px + 7, py - 5);
        ctx.strokeStyle = '#a7f3d0';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Compact tag pill
        const tag = clue.shortTag;
        ctx.font = `700 ${Math.max(10, Math.round(w * 0.013))}px "SpaceMono", monospace`;
        const tw = ctx.measureText(tag).width + 12;
        const tx = Math.max(8, Math.min(w - tw - 8, px - tw / 2));
        const ty = py + 22 > h - 24 ? py - 38 : py + 20;
        ctx.fillStyle = 'rgba(6, 78, 59, 0.92)';
        ctx.fillRect(tx, ty, tw, 19);
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, ty, tw, 19);
        ctx.fillStyle = '#ecfdf5';
        ctx.fillText(tag, tx + 6, ty + 13);
      } else {
        // Unpinned clue: subtle pulsing reticle (stronger when loupe is active or hovered)
        const baseAlpha = state.loupeActive || isHovered ? 0.9 : 0.58;
        const r = (isHovered ? 20 : 15) + pulse * 4;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.strokeStyle = isHovered
          ? `rgba(251, 191, 36, ${baseAlpha})`
          : `rgba(34, 211, 238, ${baseAlpha * (0.65 + 0.35 * pulse)})`;
        ctx.lineWidth = isHovered ? 2.5 : 2;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = isHovered ? '#fbbf24' : '#22d3ee';
        ctx.fill();

        if (isHovered) {
          const tip = `TAP TO PIN: ${clue.shortTag}`;
          ctx.font = `700 ${Math.max(10, Math.round(w * 0.013))}px "SpaceMono", monospace`;
          const tw = ctx.measureText(tip).width + 14;
          const tx = Math.max(8, Math.min(w - tw - 8, px - tw / 2));
          const ty = py - 34 < 8 ? py + 26 : py - 34;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
          ctx.fillRect(tx, ty, tw, 21);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(tx, ty, tw, 21);
          ctx.fillStyle = '#fde68a';
          ctx.fillText(tip, tx + 7, ty + 14);
        }
      }
      ctx.restore();
    }
  }

  private drawZoomLoupe(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    lx: number,
    ly: number,
    state: RenderState,
  ): void {
    const radius = Math.max(54, Math.min(92, Math.min(w, h) * 0.21));
    const zoom = 2.45;

    const scenePt = this.viewToScene(lx / w, ly / h, state.caseData, state.cropProgress);
    const crop = this.getCurrentCropRect(state.caseData, state.cropProgress);
    const srcW = (radius * 2 * (crop.w * SCENE_W)) / (w * zoom);
    const srcH = (radius * 2 * (crop.h * SCENE_H)) / (h * zoom);
    const sx = scenePt.x * SCENE_W - srcW / 2;
    const sy = scenePt.y * SCENE_H - srcH / 2;

    ctx.save();
    // Outer drop shadow
    ctx.beginPath();
    ctx.arc(lx, ly, radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.fill();

    // Clip to lens circle
    ctx.beginPath();
    ctx.arc(lx, ly, radius, 0, Math.PI * 2);
    ctx.clip();

    // Dark lens backdrop
    ctx.fillStyle = '#090f1d';
    ctx.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);

    // Draw magnified region from offscreen high-res canvas
    ctx.drawImage(
      this.offscreen,
      sx,
      sy,
      srcW,
      srcH,
      lx - radius,
      ly - radius,
      radius * 2,
      radius * 2,
    );

    // Subtle forensic lens grid & crosshair
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx - radius, ly);
    ctx.lineTo(lx - 12, ly);
    ctx.moveTo(lx + 12, ly);
    ctx.lineTo(lx + radius, ly);
    ctx.moveTo(lx, ly - radius);
    ctx.lineTo(lx, ly - 12);
    ctx.moveTo(lx, ly + 12);
    ctx.lineTo(lx, ly + radius);
    ctx.stroke();

    // Glass specular arc
    const glassGrad = ctx.createRadialGradient(
      lx - radius * 0.3,
      ly - radius * 0.3,
      radius * 0.1,
      lx,
      ly,
      radius,
    );
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    glassGrad.addColorStop(0.7, 'rgba(34, 211, 238, 0.03)');
    glassGrad.addColorStop(1, 'rgba(34, 211, 238, 0.24)');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(lx - radius, ly - radius, radius * 2, radius * 2);
    ctx.restore();

    // Metallic rim ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, radius, 0, Math.PI * 2);
    ctx.strokeStyle = state.hoveredClueId ? '#fbbf24' : '#22d3ee';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Zoom pill badge
    const badge = state.hoveredClueId ? 'CLUE DETECTED • TAP' : '2.4× LOUPE';
    ctx.font = '700 11px "SpaceMono", monospace';
    const bw = ctx.measureText(badge).width + 12;
    const bx = Math.max(8, Math.min(w - bw - 8, lx - bw / 2));
    const by = ly + radius + 8 > h - 22 ? ly - radius - 26 : ly + radius + 6;
    ctx.fillStyle = 'rgba(9, 14, 24, 0.92)';
    ctx.fillRect(bx, by, bw, 18);
    ctx.strokeStyle = state.hoveredClueId ? '#fbbf24' : '#22d3ee';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, 18);
    ctx.fillStyle = state.hoveredClueId ? '#fde68a' : '#67e8f9';
    ctx.fillText(badge, bx + 6, by + 13);
    ctx.restore();
  }

  private drawScene(ctx: CanvasRenderingContext2D, sceneId: SceneId, time: number): void {
    switch (sceneId) {
      case 'flood_2014':
        this.drawFlood2014(ctx, time);
        break;
      case 'rally_crop':
        this.drawRallyCrop(ctx, time);
        break;
      case 'solar_high':
        this.drawSolarHigh(ctx, time);
        break;
      case 'jellyfish_ai':
        this.drawJellyfishAI(ctx, time);
        break;
      case 'deepfake_press':
        this.drawDeepfakePress(ctx, time);
        break;
    }
  }

  // =========================================================================
  // SCENE 1: 2014 HARBOR FLOOD (Recycled Photo)
  // =========================================================================
  private drawFlood2014(ctx: CanvasRenderingContext2D, time: number): void {
    // Stormy dusk sky
    const sky = ctx.createLinearGradient(0, 0, 0, 310);
    sky.addColorStop(0, '#162033');
    sky.addColorStop(0.6, '#2b3a55');
    sky.addColorStop(1, '#475569');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    // Distant cloud bands
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(120 + i * 165, 70 + (i % 2) * 28, 120, 32, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Left brick building
    ctx.fillStyle = '#4a2e2b';
    ctx.fillRect(0, 95, 290, 260);
    ctx.fillStyle = '#362120';
    ctx.fillRect(275, 95, 20, 260);
    // Windows (warm glow)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillStyle = (row + col) % 2 === 0 ? '#f59e0b' : '#1e293b';
        ctx.fillRect(36 + col * 78, 130 + row * 85, 48, 56);
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 3;
        ctx.strokeRect(36 + col * 78, 130 + row * 85, 48, 56);
      }
    }

    // Center distant skyline
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(295, 170, 250, 185);
    ctx.fillStyle = '#334155';
    ctx.fillRect(320, 145, 85, 210);
    ctx.fillRect(430, 190, 95, 165);

    // Right brick storefront (holds the 2014 banner clue!)
    ctx.fillStyle = '#5c342e';
    ctx.fillRect(545, 80, 415, 275);
    // Subtle brick courses
    ctx.strokeStyle = 'rgba(20, 10, 10, 0.25)';
    ctx.lineWidth = 1.5;
    for (let by = 92; by < 345; by += 18) {
      ctx.beginPath();
      ctx.moveTo(545, by);
      ctx.lineTo(960, by);
      ctx.stroke();
    }
    // Storefront awning
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(565, 235, 360, 26);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(580, 261, 330, 88);
    // Warm shop interior windows
    ctx.fillStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.fillRect(600, 272, 120, 68);
    ctx.fillRect(750, 272, 135, 68);

    // KEY CLUE: Faded Banner on Right Brick Building ("AUTUMN HARVEST EXPO 2014")
    ctx.save();
    ctx.fillStyle = '#e7dcc5';
    ctx.fillRect(592, 142, 206, 74);
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    ctx.strokeRect(596, 146, 198, 66);
    ctx.fillStyle = '#7c2d12';
    ctx.font = '700 15px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AUTUMN HARVEST', 695, 168);
    ctx.fillStyle = '#b45309';
    ctx.font = '700 14px "ChakraPetch", sans-serif';
    ctx.fillText('STREET EXPO', 695, 186);
    ctx.fillStyle = '#991b1b';
    ctx.font = '700 20px "SpaceMono", monospace';
    ctx.fillText('OCT 2014', 695, 207);
    ctx.restore();

    // Flooded Street Water
    const water = ctx.createLinearGradient(0, 340, 0, SCENE_H);
    water.addColorStop(0, '#1e3a52');
    water.addColorStop(0.5, '#172d40');
    water.addColorStop(1, '#0c1a26');
    ctx.fillStyle = water;
    ctx.fillRect(0, 340, SCENE_W, 200);

    // Animated water ripples & streetlamp reflections
    ctx.save();
    for (let i = 0; i < 24; i++) {
      const rx = ((i * 73 + time * 14) % (SCENE_W + 80)) - 40;
      const ry = 355 + (i % 7) * 26;
      ctx.strokeStyle = 'rgba(148, 197, 232, 0.2)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx + 46 + (i % 3) * 18, ry);
      ctx.stroke();
    }
    // Amber lamp reflection column
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    for (let r = 0; r < 10; r++) {
      const wobble = Math.sin(time * 2.5 + r) * 8;
      ctx.fillRect(508 + wobble, 355 + r * 17, 36 - r * 1.4, 7);
    }
    ctx.restore();

    // Vintage Blue Delivery Van half-submerged in floodwater
    ctx.save();
    // Van body
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(185, 262, 235, 118, [16, 26, 6, 6]);
    ctx.fill();
    // Roof stripe
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(195, 318, 220, 12);
    // Windshield & side window
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(338, 276, 68, 42, 6);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(210, 276, 110, 36);
    // Van side lettering
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 11px "ChakraPetch", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HARBOR BAKERY', 265, 298);
    ctx.textAlign = 'left';
    // Glowing headlights
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(410, 336, 12, 16);
    const beam = ctx.createLinearGradient(422, 344, 560, 360);
    beam.addColorStop(0, 'rgba(254, 240, 138, 0.45)');
    beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(422, 334);
    ctx.lineTo(560, 315);
    ctx.lineTo(560, 385);
    ctx.lineTo(422, 356);
    ctx.closePath();
    ctx.fill();
    // Water splash line covering lower tires
    ctx.fillStyle = '#173044';
    ctx.fillRect(170, 368, 275, 26);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(175, 370);
    ctx.quadraticCurveTo(300, 362, 435, 370);
    ctx.stroke();
    ctx.restore();

    // Streetlamp pole on curb
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(520, 95, 10, 255);
    ctx.fillRect(500, 95, 38, 8);
    // Lamp glow
    const glow = ctx.createRadialGradient(508, 108, 4, 508, 108, 72);
    glow.addColorStop(0, 'rgba(254, 243, 199, 0.95)');
    glow.addColorStop(0.35, 'rgba(251, 191, 36, 0.35)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(508, 108, 72, 0, Math.PI * 2);
    ctx.fill();

    // Slanted rain streaks
    ctx.save();
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.25)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 53 + time * 110) % (SCENE_W + 60)) - 30;
      const ry = ((i * 89 + time * 320) % (SCENE_H + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // SCENE 2: TIGHT CROP RALLY (12 Actors in an Empty Parking Lot)
  // =========================================================================
  private drawRallyCrop(ctx: CanvasRenderingContext2D, time: number): void {
    // Overcast daylight sky
    const sky = ctx.createLinearGradient(0, 0, 0, 230);
    sky.addColorStop(0, '#64748b');
    sky.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENE_W, 230);

    // Distant warehouse & chain-link fence (proves it's an empty lot, not Civic Plaza)
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 175, SCENE_W, 65);
    ctx.fillStyle = '#334155';
    ctx.fillRect(45, 130, 210, 105);
    ctx.fillRect(720, 120, 215, 115);
    ctx.fillStyle = '#64748b';
    ctx.font = '700 14px "SpaceMono", monospace';
    ctx.fillText('LOT B WAREHOUSE', 78, 168);

    // Vast empty gray asphalt parking lot
    const lot = ctx.createLinearGradient(0, 230, 0, SCENE_H);
    lot.addColorStop(0, '#475569');
    lot.addColorStop(1, '#1e293b');
    ctx.fillStyle = lot;
    ctx.fillRect(0, 230, SCENE_W, 310);

    // Empty white parking space stripes across left and right
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.lineWidth = 4;
    for (const x of [90, 200, 310, 650, 760, 870]) {
      ctx.beginPath();
      ctx.moveTo(x, 260);
      ctx.lineTo(x + (x < 480 ? -55 : 55), 510);
      ctx.stroke();
    }

    // Orange traffic cones on empty sides
    for (const [cx, cy] of [
      [115, 425],
      [255, 390],
      [710, 395],
      [885, 440],
    ]) {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 30);
      ctx.lineTo(cx - 14, cy);
      ctx.lineTo(cx + 14, cy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 7, cy - 16, 14, 5);
    }

    // CLUE 2 (Left side, outside tight crop): Yellow "COMMERCIAL FILM PERMIT — SET B" sign
    ctx.save();
    ctx.fillStyle = '#334155';
    ctx.fillRect(148, 355, 10, 80);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.roundRect(78, 285, 152, 82, 6);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.strokeRect(83, 290, 142, 72);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '700 13px "ChakraPetch", sans-serif';
    ctx.fillText('COMMERCIAL', 154, 312);
    ctx.fillText('FILM PERMIT', 154, 330);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 16px "SpaceMono", monospace';
    ctx.fillText('SET LOT B', 154, 352);
    ctx.restore();

    // CLUE 1 (Right side, outside tight crop): Studio Light Tripod + Boom Mic Operator
    ctx.save();
    // Tripod & studio softbox light
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(825, 225);
    ctx.lineTo(825, 375);
    ctx.moveTo(825, 345);
    ctx.lineTo(790, 410);
    ctx.moveTo(825, 345);
    ctx.lineTo(860, 410);
    ctx.stroke();
    // Softbox face glowing toward the 12 actors
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(800, 185, 50, 48);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(796, 191, 14, 36);
    // Light cone
    const lcone = ctx.createLinearGradient(796, 210, 620, 260);
    lcone.addColorStop(0, 'rgba(254, 249, 195, 0.25)');
    lcone.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = lcone;
    ctx.beginPath();
    ctx.moveTo(796, 190);
    ctx.lineTo(620, 180);
    ctx.lineTo(620, 350);
    ctx.lineTo(796, 228);
    ctx.closePath();
    ctx.fill();

    // Boom mic operator silhouette
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(765, 252, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(754, 266, 22, 54);
    ctx.fillRect(755, 320, 9, 46);
    ctx.fillRect(767, 320, 9, 46);
    // Boom pole extending over the small crowd
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(780, 278);
    ctx.lineTo(645, 192);
    ctx.stroke();
    // Fuzzy boom microphone windjammer
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(640, 190, 16, 7, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // CENTER TIGHT-CROP CLUSTER: 12 tightly packed people holding bright signs
    // Centered inside x: [0.33..0.67] = [316..644], y: [0.27..0.71] = [145..383]
    const colors = [
      '#ef4444',
      '#3b82f6',
      '#10b981',
      '#f59e0b',
      '#8b5cf6',
      '#ec4899',
      '#06b6d4',
      '#f97316',
    ];
    const people = [
      // Back row
      [365, 250, 0],
      [410, 245, 1],
      [455, 248, 2],
      [500, 244, 3],
      [545, 249, 4],
      [590, 252, 5],
      // Front row
      [350, 290, 6],
      [395, 286, 7],
      [445, 292, 0],
      [495, 288, 2],
      [545, 292, 1],
      [595, 290, 3],
    ];

    // Protest signs held above the cluster
    const signs = [
      { x: 382, y: 174, w: 94, h: 42, bg: '#fef08a', txt: 'SAVE PARK!' },
      { x: 486, y: 168, w: 102, h: 44, bg: '#bae6fd', txt: 'ACT NOW!' },
      { x: 432, y: 205, w: 96, h: 38, bg: '#fecaca', txt: 'OUR CITY!' },
    ];
    for (const s of signs) {
      const bob = Math.sin(time * 2.5 + s.x) * 2.5;
      ctx.fillStyle = '#78350f';
      ctx.fillRect(s.x + s.w / 2 - 3, s.y + s.h + bob, 6, 48);
      ctx.fillStyle = s.bg;
      ctx.fillRect(s.x, s.y + bob, s.w, s.h);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(s.x, s.y + bob, s.w, s.h);
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 13px "ChakraPetch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.txt, s.x + s.w / 2, s.y + 26 + bob);
    }

    // Draw the 12 people tightly packed
    for (const [px, py, ci] of people) {
      // Head
      ctx.fillStyle = ci % 2 === 0 ? '#f1c27d' : '#c68642';
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fill();
      // Hair cap
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(px, py - 4, 14, Math.PI, Math.PI * 2);
      ctx.fill();
      // Jacket torso
      ctx.fillStyle = colors[ci % colors.length];
      ctx.beginPath();
      ctx.roundRect(px - 18, py + 14, 36, 54, [10, 10, 4, 4]);
      ctx.fill();
      // Pants
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px - 14, py + 66, 12, 32);
      ctx.fillRect(px + 2, py + 66, 12, 32);
    }
  }

  // =========================================================================
  // SCENE 3: PINECREST HIGH SOLAR CANOPY (Authentic Breaking News!)
  // =========================================================================
  private drawSolarHigh(ctx: CanvasRenderingContext2D, time: number): void {
    // Crisp sunny morning sky
    const sky = ctx.createLinearGradient(0, 0, 0, 290);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.65, '#38bdf8');
    sky.addColorStop(1, '#bae6fd');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENE_W, 300);

    // Bright sun in top-left (southwest) -> all shadows cast cleanly to the right (northeast)!
    const sunGlow = ctx.createRadialGradient(115, 78, 12, 115, 78, 95);
    sunGlow.addColorStop(0, '#fef9c3');
    sunGlow.addColorStop(0.35, 'rgba(254, 240, 138, 0.5)');
    sunGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath();
    ctx.arc(115, 78, 95, 0, Math.PI * 2);
    ctx.fill();

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const drift = (time * 6) % 120;
    for (const [cx, cy] of [
      [340 + drift * 0.4, 64],
      [710 - drift * 0.3, 86],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 32, cy - 8, 42, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // School building facade in background
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(140, 155, 680, 165);
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(140, 145, 680, 16);
    for (let wx = 175; wx < 780; wx += 72) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(wx, 185, 44, 54);
    }

    // Trees on left and right courtyard edges
    for (const tx of [70, 890]) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx - 10, 235, 20, 88);
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(tx, 215, 52, 0, Math.PI * 2);
      ctx.fill();
    }

    // Local News Van parked on far left (visible cleanly in widened frame)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(14, 276, 118, 66, 8);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(14, 308, 118, 14);
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 10px "SpaceMono", monospace';
    ctx.fillText('LOCAL NEWS', 24, 300);

    // Sunny courtyard pavement
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 315, SCENE_W, 225);
    // Courtyard brick walkway stripes
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = 2;
    for (let y = 340; y < SCENE_H; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SCENE_W, y);
      ctx.stroke();
    }

    // CONSISTENT NORTHEAST-CAST SHADOWS (Key authentic clue!)
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
    // Canopy post shadows all angled consistently down-right
    ctx.beginPath();
    ctx.moveTo(260, 415);
    ctx.lineTo(360, 445);
    ctx.lineTo(385, 445);
    ctx.lineTo(285, 415);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(690, 415);
    ctx.lineTo(790, 445);
    ctx.lineTo(815, 445);
    ctx.lineTo(715, 415);
    ctx.closePath();
    ctx.fill();

    // Student shadows all angled consistently to the right
    for (const sx of [380, 455, 525, 600]) {
      ctx.beginPath();
      ctx.ellipse(sx + 38, 434, 44, 10, 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Sleek Solar Panel Canopy
    ctx.fillStyle = '#334155';
    ctx.fillRect(264, 195, 16, 224);
    ctx.fillRect(686, 195, 16, 224);

    // Slanted blue photovoltaic array
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(215, 178);
    ctx.lineTo(750, 178);
    ctx.lineTo(780, 228);
    ctx.lineTo(185, 228);
    ctx.closePath();
    ctx.fill();

    // Solar panel grid cells
    ctx.fillStyle = '#1d4ed8';
    for (let col = 0; col < 8; col++) {
      ctx.fillRect(222 + col * 65, 184, 58, 36);
    }
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 1.5;
    for (let col = 0; col < 8; col++) {
      ctx.strokeRect(222 + col * 65, 184, 58, 36);
    }
    ctx.restore();

    // CRISP LEGIBLE BANNER: "PINECREST SOLAR LAB"
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(322, 118, 316, 46);
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 3;
    ctx.strokeRect(324, 120, 312, 42);
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.font = '700 22px "ChakraPetch", sans-serif';
    ctx.fillText('PINECREST SOLAR LAB', 480, 149);
    ctx.restore();

    // Students & Principal cutting teal ribbon
    const team = [
      { x: 380, shirt: '#0d9488', skin: '#e0ac69' },
      { x: 455, shirt: '#1d4ed8', skin: '#8d5524' },
      { x: 525, shirt: '#334155', skin: '#f1c27d' }, // Principal
      { x: 600, shirt: '#059669', skin: '#c68642' },
    ];
    for (const p of team) {
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.arc(p.x, 326, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(p.x, 321, 16, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.shirt;
      ctx.beginPath();
      ctx.roundRect(p.x - 18, 342, 36, 54, [10, 10, 4, 4]);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(p.x - 14, 394, 11, 36);
      ctx.fillRect(p.x + 3, 394, 11, 36);
    }

    // Ceremonial teal ribbon across the front
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(310, 372);
    ctx.lineTo(660, 372);
    ctx.stroke();

    // Giant gold scissors in center
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(485, 362);
    ctx.lineTo(512, 378);
    ctx.moveTo(485, 382);
    ctx.lineTo(512, 366);
    ctx.stroke();
  }

  // =========================================================================
  // SCENE 4: AI-FABRICATED GIANT JELLYFISH OVER HARBOR BRIDGE
  // =========================================================================
  private drawJellyfishAI(ctx: CanvasRenderingContext2D, time: number): void {
    // Twilight magenta-navy sky
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, '#090d1f');
    sky.addColorStop(0.55, '#1e1b4b');
    sky.addColorStop(1, '#3b1d5a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, SCENE_W, 340);

    // Harbor water (DELIBERATELY NO JELLYFISH REFLECTION — lighting clue!)
    const water = ctx.createLinearGradient(0, 340, 0, SCENE_H);
    water.addColorStop(0, '#0f172a');
    water.addColorStop(1, '#020617');
    ctx.fillStyle = water;
    ctx.fillRect(0, 340, SCENE_W, 200);

    // Bridge towers
    ctx.fillStyle = '#334155';
    ctx.fillRect(210, 120, 26, 225);
    ctx.fillRect(720, 120, 26, 225);
    ctx.fillRect(195, 160, 56, 12);
    ctx.fillRect(705, 160, 56, 12);

    // Bridge road deck
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 315, SCENE_W, 28);

    // CLUE 1: MELTING / WAVY SUSPENSION CABLES ON LEFT TOWER (AI artifact!)
    ctx.save();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(223, 130);
    // Wavy, melting spaghetti curve instead of a clean catenary!
    ctx.bezierCurveTo(255, 240, 280, 155, 315, 255);
    ctx.bezierCurveTo(350, 310, 410, 265, 480, 290);
    ctx.bezierCurveTo(560, 312, 650, 220, 733, 130);
    ctx.stroke();

    // Vertical suspender cables near left tower also melt/squiggle
    ctx.lineWidth = 2;
    for (let cx = 190; cx <= 310; cx += 24) {
      ctx.beginPath();
      ctx.moveTo(cx, 175 + Math.abs(cx - 223) * 0.5);
      ctx.bezierCurveTo(cx + 14, 235, cx - 16, 275, cx + 6, 315);
      ctx.stroke();
    }
    ctx.restore();

    // GIANT BIOLUMINESCENT JELLYFISH floating impossibly over bridge
    const floatY = Math.sin(time * 2.0) * 6;
    ctx.save();
    const jGlow = ctx.createRadialGradient(480, 155 + floatY, 15, 480, 155 + floatY, 170);
    jGlow.addColorStop(0, 'rgba(244, 114, 182, 0.9)');
    jGlow.addColorStop(0.45, 'rgba(192, 38, 211, 0.45)');
    jGlow.addColorStop(1, 'rgba(192, 38, 211, 0)');
    ctx.fillStyle = jGlow;
    ctx.beginPath();
    ctx.arc(480, 155 + floatY, 170, 0, Math.PI * 2);
    ctx.fill();

    // Tentacles
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.78)';
    ctx.lineWidth = 3.5;
    for (let t = -4; t <= 4; t++) {
      ctx.beginPath();
      ctx.moveTo(480 + t * 18, 170 + floatY);
      ctx.quadraticCurveTo(
        480 + t * 22 + Math.sin(time * 3 + t) * 12,
        240 + floatY,
        480 + t * 15,
        296 + floatY,
      );
      ctx.stroke();
    }

    // Translucent bell dome
    const bell = ctx.createRadialGradient(465, 130 + floatY, 10, 480, 155 + floatY, 105);
    bell.addColorStop(0, '#fdf4ff');
    bell.addColorStop(0.45, '#e879f9');
    bell.addColorStop(1, '#a21caf');
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.ellipse(480, 155 + floatY, 108, 66, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(480, 182 + floatY, 372, 155 + floatY);
    ctx.fill();
    ctx.restore();

    // Foreground boardwalk deck
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 405, SCENE_W, 135);
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 405, SCENE_W, 10);

    // CLUE 3: IMPOSSIBLE OPPOSING SHADOWS ON BOARDWALK!
    // Left lamp shadow goes LEFT, pedestrian shadow goes RIGHT, and water has NO pink reflection!
    ctx.save();
    // Streetlamp on boardwalk
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(390, 328, 8, 102);
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(394, 328, 8, 0, Math.PI * 2);
    ctx.fill();
    // Shadow 1 pointing LEFT
    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.beginPath();
    ctx.moveTo(390, 430);
    ctx.lineTo(285, 452);
    ctx.lineTo(300, 458);
    ctx.lineTo(398, 430);
    ctx.closePath();
    ctx.fill();

    // Pedestrian standing nearby
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(510, 386, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(501, 396, 18, 34);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(502, 430, 7, 22);
    ctx.fillRect(511, 430, 7, 22);
    // Shadow 2 pointing RIGHT (impossible!)
    ctx.fillStyle = 'rgba(2, 6, 23, 0.68)';
    ctx.beginPath();
    ctx.moveTo(504, 452);
    ctx.lineTo(615, 466);
    ctx.lineTo(605, 476);
    ctx.lineTo(518, 452);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // CLUE 2: GARBLED AI HIGHWAY SIGN ("H4R8ØR 8R1D6Ξ")
    ctx.save();
    ctx.fillStyle = '#475569';
    ctx.fillRect(745, 388, 10, 78);
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.roundRect(660, 315, 180, 74, 8);
    ctx.fill();
    ctx.strokeStyle = '#ecfdf5';
    ctx.lineWidth = 3;
    ctx.strokeRect(666, 321, 168, 62);
    ctx.fillStyle = '#f0fdf4';
    ctx.textAlign = 'center';
    ctx.font = '700 18px "SpaceMono", monospace';
    ctx.fillText('H4R8ØR 8R1D6Ξ', 750, 349);
    ctx.font = '700 13px "SpaceMono", monospace';
    ctx.fillText('ΞX1T 9Ψ • NØRTH', 750, 372);
    ctx.restore();
  }

  // =========================================================================
  // SCENE 5: DEEPFAKE PRESS BRIEFING CLIP (Director Elena Vance)
  // =========================================================================
  private drawDeepfakePress(ctx: CanvasRenderingContext2D, time: number): void {
    // Dark newsroom press backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, SCENE_H);
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    // Repeating faint backdrop logo grid
    ctx.save();
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.font = '700 20px "ChakraPetch", sans-serif';
    for (let y = 48; y < 380; y += 64) {
      for (let x = 24; x < SCENE_W; x += 210) {
        ctx.fillText('CITY TRANSIT', x + (y % 128 === 0 ? 40 : 0), y);
      }
    }
    ctx.restore();

    // Overhead studio spotlight cones
    const spot = ctx.createRadialGradient(480, 120, 20, 480, 220, 340);
    spot.addColorStop(0, 'rgba(226, 232, 240, 0.16)');
    spot.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);

    // Original Character: Director Elena Vance
    ctx.save();
    // Shoulders & blazer
    ctx.fillStyle = '#1e3a5f';
    ctx.beginPath();
    ctx.roundRect(350, 250, 260, 155, [48, 48, 0, 0]);
    ctx.fill();
    // Crisp white shirt collar
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(445, 250);
    ctx.lineTo(480, 310);
    ctx.lineTo(515, 250);
    ctx.closePath();
    ctx.fill();

    // Neck
    ctx.fillStyle = '#d9a06c';
    ctx.fillRect(460, 218, 40, 42);

    // Hair back
    ctx.fillStyle = '#271c19';
    ctx.beginPath();
    ctx.ellipse(480, 162, 68, 76, 0, 0, Math.PI * 2);
    ctx.fill();

    // CLUE 1: SKIN WARPING / DEEPFAKE JAWLINE SEAM HALO
    const glitchJitter = Math.sin(time * 9) * 1.6;
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.42)';
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(480 + glitchJitter, 174, 52, 62, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.setLineDash([]);

    // Face
    ctx.fillStyle = '#e5b283';
    ctx.beginPath();
    ctx.ellipse(480, 168, 48, 58, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle discolored deepfake cheek patch (skin warp clue)
    ctx.fillStyle = 'rgba(217, 119, 87, 0.35)';
    ctx.beginPath();
    ctx.ellipse(455, 192, 18, 12, -0.3, 0, Math.PI * 2);
    ctx.ellipse(506, 190, 16, 10, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Hair bangs
    ctx.fillStyle = '#271c19';
    ctx.beginPath();
    ctx.arc(480, 146, 50, Math.PI, Math.PI * 2);
    ctx.fill();

    // Glasses (one rim slightly warped!)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeRect(444, 154, 28, 18);
    ctx.beginPath();
    ctx.ellipse(502, 164, 15, 11, 0.12, 0, Math.PI * 2); // asymmetric warped frame
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(472, 162);
    ctx.lineTo(487, 162);
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(458, 163, 3.5, 0, Math.PI * 2);
    ctx.arc(502, 163, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Mouth — deliberately out of sync with the audio waveform below!
    const mouthOpen = Math.sin(time * 5.2) > 0.55 ? 8 : 1.5;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(480, 198, 14, mouthOpen, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Wooden Press Podium
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.moveTo(310, 340);
    ctx.lineTo(650, 340);
    ctx.lineTo(625, 470);
    ctx.lineTo(335, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(300, 332, 360, 16);

    // Press Microphones
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(420, 332);
    ctx.quadraticCurveTo(435, 290, 455, 278);
    ctx.moveTo(540, 332);
    ctx.quadraticCurveTo(525, 290, 505, 278);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.ellipse(457, 276, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.ellipse(503, 276, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // CLUE 2: GARBLED PODIUM SEAL & 6-FINGERED HAND ON PODIUM
    ctx.save();
    // Podium circular seal with garbled AI text
    ctx.beginPath();
    ctx.arc(480, 396, 38, 0, Math.PI * 2);
    ctx.fillStyle = '#1e3a8a';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.textAlign = 'center';
    ctx.font = '700 10px "SpaceMono", monospace';
    ctx.fillText('MΞTRØ', 480, 392);
    ctx.fillText('TR4NS1T', 480, 406);

    // Hand resting on right edge of podium with 6 distorted fingers!
    ctx.fillStyle = '#e5b283';
    ctx.beginPath();
    ctx.roundRect(565, 326, 48, 22, 8);
    ctx.fill();
    for (let f = 0; f < 6; f++) {
      ctx.beginPath();
      ctx.roundRect(566 + f * 7.8, 342, 6, 17 + (f % 2) * 4, 3);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // Broadcast LIVE badge top-right
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(838, 22, 94, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px "SpaceMono", monospace';
    ctx.fillText('● CLIP 0:14', 846, 40);

    // CLUE 3: AUDIO-VISUAL SYNC TIMELINE BAR AT BOTTOM OF CLIP
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
    ctx.fillRect(0, 454, SCENE_W, 86);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 454);
    ctx.lineTo(SCENE_W, 454);
    ctx.stroke();

    ctx.fillStyle = '#fda4af';
    ctx.font = '700 12px "SpaceMono", monospace';
    ctx.fillText('AUDIO WAVEFORM vs. LIP-SYNC MONITOR  •  DRIFT: +340ms (SPLICE DETECTED)', 22, 474);

    // Animated waveform bars (spiking loudly even when mouth is closed!)
    for (let i = 0; i < 64; i++) {
      const bx = 22 + i * 14.4;
      const amp =
        6 +
        Math.abs(Math.sin(time * 7 + i * 0.45)) * 22 +
        (i % 7 === 0 ? 12 : 0);
      const isSpike = amp > 25;
      ctx.fillStyle = isSpike ? '#f43f5e' : '#22d3ee';
      ctx.fillRect(bx, 508 - amp / 2, 8, amp);
    }
    ctx.restore();
  }
}

/** Ambient animated dark-forensics-bench background for the Title Screen */
export function drawTitleBackdrop(
  canvas: HTMLCanvasElement,
  time: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w === 0 || h === 0) return;

  ctx.clearRect(0, 0, w, h);

  // Deep slate gradient
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  grad.addColorStop(0, '#132036');
  grad.addColorStop(0.55, '#0b111e');
  grad.addColorStop(1, '#060a12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle millimeter workbench grid
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.065)';
  ctx.lineWidth = 1;
  const step = 44;
  for (let x = 0; x < w; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Animated forensic lens rings orbiting slowly
  const cx = w * 0.5;
  const cy = h * 0.48;
  const baseR = Math.min(w, h) * 0.28;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(time * 0.14);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, baseR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.rotate(-time * 0.28);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 16]);
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 1.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Horizontal scan line sweep
  const scanY = ((time * 55) % (h + 120)) - 60;
  const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 4);
  scanGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
  scanGrad.addColorStop(1, 'rgba(34, 211, 238, 0.14)');
  ctx.fillStyle = scanGrad;
  ctx.fillRect(0, scanY - 40, w, 44);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}
