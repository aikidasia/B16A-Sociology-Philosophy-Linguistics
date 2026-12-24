import { PALETTE } from './levels';
import type {
  FixedProp,
  LevelDef,
  RuntimePiece,
  SandboxItem,
  ShapeKind,
  TargetSlot,
} from './types';

export interface StudioLayout {
  width: number;
  height: number;
  isPortrait: boolean;
  /** Grid bounding box */
  gridX: number;
  gridY: number;
  gridW: number;
  gridH: number;
  cellSize: number;
  cols: number;
  rows: number;
  /** Tray bounding box */
  trayX: number;
  trayY: number;
  trayW: number;
  trayH: number;
}

export function computeLayout(
  width: number,
  height: number,
  cols: number,
  rows: number,
  _isSandbox: boolean,
): StudioLayout {
  const isPortrait = height > width * 1.05 || width < 640;
  const pad = isPortrait ? 14 : 24;
  const usableH = Math.max(200, height);

  if (isPortrait) {
    // Grid on top, Tray on bottom
    const trayH = Math.max(92, Math.min(132, usableH * 0.24));
    const availW = Math.max(180, width - pad * 2);
    const availH = Math.max(160, usableH - trayH - pad * 2 - 12);
    const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
    const gridW = cellSize * cols;
    const gridH = cellSize * rows;
    const gridX = Math.floor((width - gridW) / 2);
    const gridY = Math.floor(pad + (availH - gridH) / 2);

    return {
      width,
      height,
      isPortrait,
      gridX,
      gridY,
      gridW,
      gridH,
      cellSize,
      cols,
      rows,
      trayX: pad,
      trayY: Math.floor(usableH - trayH - pad / 2),
      trayW: width - pad * 2,
      trayH: Math.floor(trayH),
    };
  } else {
    // Grid on left/center, Tray docked on right
    const trayW = Math.max(150, Math.min(230, width * 0.24));
    const availW = Math.max(240, width - trayW - pad * 3);
    const availH = Math.max(200, usableH - pad * 2);
    const cellSize = Math.floor(Math.min(availW / cols, availH / rows));
    const gridW = cellSize * cols;
    const gridH = cellSize * rows;
    const gridX = Math.floor(pad + (availW - gridW) / 2);
    const gridY = Math.floor(pad + (availH - gridH) / 2);

    return {
      width,
      height,
      isPortrait,
      gridX,
      gridY,
      gridW,
      gridH,
      cellSize,
      cols,
      rows,
      trayX: Math.floor(width - trayW - pad),
      trayY: pad,
      trayW: Math.floor(trayW),
      trayH: Math.floor(usableH - pad * 2),
    };
  }
}

export function gridToPixel(layout: StudioLayout, col: number, row: number): { x: number; y: number } {
  return {
    x: layout.gridX + col * layout.cellSize,
    y: layout.gridY + row * layout.cellSize,
  };
}

export function pixelToGrid(layout: StudioLayout, x: number, y: number): { col: number; row: number } {
  return {
    col: Math.round((x - layout.gridX) / layout.cellSize),
    row: Math.round((y - layout.gridY) / layout.cellSize),
  };
}

export function drawShape(
  ctx: CanvasRenderingContext2D,
  kind: ShapeKind,
  x: number,
  y: number,
  size: number,
  color: string,
  rotationDeg = 0,
  alpha = 1,
  time = 0,
  animateMotion = false,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate((rotationDeg * Math.PI) / 180);

  if (animateMotion && kind === 'chevron') {
    const wave = Math.sin(time * 4.2 + x * 0.015) * (size * 0.09);
    ctx.translate(wave, 0);
  }

  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  const r = size * 0.42;

  switch (kind) {
    case 'pacman': {
      // Notched circle with crisp 60-degree wedge cut out facing +X
      const mouthHalf = Math.PI / 6; // 30 deg each side -> 60 deg total
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 1.12, mouthHalf, Math.PI * 2 - mouthHalf, false);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'circle': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'square': {
      const s = r * 1.56;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      break;
    }

    case 'triangle': {
      const h = r * 1.65;
      const w = r * 1.75;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.56);
      ctx.lineTo(w / 2, h * 0.44);
      ctx.lineTo(-w / 2, h * 0.44);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'bar': {
      const thickness = Math.max(8, size * 0.24);
      const len = size * 1.02;
      ctx.fillRect(-len / 2, -thickness / 2, len, thickness);
      break;
    }

    case 'arc': {
      // Connects South (0, +half) to East (+half, 0) at rotation 0
      // Center is at (+half, +half), radius = half
      const half = size * 0.5;
      const thickness = Math.max(8, size * 0.24);
      ctx.lineWidth = thickness;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(half, half, half, Math.PI, Math.PI * 1.5, false);
      ctx.stroke();
      break;
    }

    case 'chevron': {
      const w = r * 1.3;
      const h = r * 1.45;
      const t = Math.max(5, size * 0.16);
      ctx.lineWidth = t;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(-w * 0.45, -h * 0.55);
      ctx.lineTo(w * 0.48, 0);
      ctx.lineTo(-w * 0.45, h * 0.55);
      ctx.stroke();
      break;
    }

    case 'frameBlock': {
      const bw = size * 0.72;
      const bh = size * 1.38;
      ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      // Inner Swiss accent line
      ctx.strokeStyle = PALETTE.paper;
      ctx.lineWidth = 2;
      ctx.strokeRect(-bw / 2 + 5, -bh / 2 + 5, bw - 10, bh - 10);
      break;
    }

    case 'diamondRing': {
      const outer = r * 1.25;
      const inner = r * 0.52;
      ctx.beginPath();
      ctx.moveTo(0, -outer);
      ctx.lineTo(outer, 0);
      ctx.lineTo(0, outer);
      ctx.lineTo(-outer, 0);
      ctx.closePath();
      ctx.fill();

      // Inner negative-space circle (cutout look using paper color)
      ctx.fillStyle = PALETTE.paper;
      ctx.beginPath();
      ctx.arc(0, 0, inner, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export interface RenderState {
  layout: StudioLayout;
  time: number;
  screen: 'title' | 'playing' | 'gameover';
  mode: 'campaign' | 'sandbox';
  level: LevelDef;
  pieces: RuntimePiece[];
  sandboxItems: SandboxItem[];
  sandboxPalette: { kind: ShapeKind; x: number; y: number; label: string }[];
  sandboxColor: string;
  selectedPieceId: string | null;
  selectedSandboxId: string | null;
  draggingPieceId: string | null;
  inspectorEnabled: boolean;
  hintTargetId: string | null;
  hintPulse: number;
  solved: boolean;
  solveAnim: number; // 0..1
  hoverGrid: { col: number; row: number } | null;
}

export function renderStudio(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { layout, time } = state;
  const { width, height } = layout;

  // 1. Clean Swiss Paper Background
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, width, height);

  if (state.screen === 'title') {
    drawTitleBackdrop(ctx, width, height, time);
    return;
  }

  // 2. Architectural Drafting Grid Surface
  drawDraftingGrid(ctx, layout, state.inspectorEnabled);

  // 3. Campaign Mode vs Sandbox Mode
  if (state.mode === 'campaign') {
    drawFixedProps(ctx, layout, state.level.fixedProps, time);
    drawTargetSlots(
      ctx,
      layout,
      state.level.targets,
      state.pieces,
      state.inspectorEnabled,
      state.hintTargetId,
      state.hintPulse,
      state.hoverGrid,
      time,
    );

    if (state.solved) {
      drawSolveReveal(ctx, layout, state.level, state.solveAnim, time);
    }

    drawTrayPanel(ctx, layout, 'SHAPE TRAY', state.pieces.filter((p) => !p.placedSlotId).length);

    // Draw pieces: placed first, tray next, dragging last (top z-order)
    for (const p of state.pieces) {
      if (p.placedSlotId && p.def.id !== state.draggingPieceId) {
        drawRuntimePiece(ctx, layout, p, false, p.def.id === state.selectedPieceId, time, state.level.id === 'common-fate');
      }
    }
    for (const p of state.pieces) {
      if (!p.placedSlotId && p.def.id !== state.draggingPieceId) {
        drawRuntimePiece(ctx, layout, p, false, p.def.id === state.selectedPieceId, time, state.level.id === 'common-fate');
      }
    }
    if (state.draggingPieceId) {
      const dp = state.pieces.find((p) => p.def.id === state.draggingPieceId);
      if (dp) {
        drawRuntimePiece(ctx, layout, dp, true, true, time, false);
      }
    }
  } else {
    // Sandbox Mode
    if (state.hoverGrid) {
      const pt = gridToPixel(layout, state.hoverGrid.col, state.hoverGrid.row);
      ctx.save();
      ctx.strokeStyle = PALETTE.cobalt;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(
        pt.x - layout.cellSize * 0.45,
        pt.y - layout.cellSize * 0.45,
        layout.cellSize * 0.9,
        layout.cellSize * 0.9,
      );
      ctx.restore();
    }

    // Inspector alignment guides for sandbox items
    if (state.inspectorEnabled && state.sandboxItems.length > 1) {
      drawSandboxGuides(ctx, layout, state.sandboxItems);
    }

    for (const item of state.sandboxItems) {
      const isSelected = item.id === state.selectedSandboxId;
      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = PALETTE.red;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 3]);
        ctx.strokeRect(
          item.x - layout.cellSize * 0.48,
          item.y - layout.cellSize * 0.48,
          layout.cellSize * 0.96,
          layout.cellSize * 0.96,
        );
        ctx.restore();
      }
      if (item.snapPulse > 0) {
        ctx.save();
        ctx.strokeStyle = PALETTE.sage;
        ctx.globalAlpha = item.snapPulse;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(item.x, item.y, layout.cellSize * (0.45 + (1 - item.snapPulse) * 0.25), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      drawShape(ctx, item.kind, item.x, item.y, layout.cellSize * 0.92, item.color, item.rotation, 1, time, true);
    }

    // Sandbox Palette Tray
    drawTrayPanel(ctx, layout, 'SANDBOX PALETTE', state.sandboxPalette.length);
    const iconSize = Math.min(layout.cellSize * 0.78, layout.isPortrait ? 40 : 48);
    for (const entry of state.sandboxPalette) {
      drawShape(ctx, entry.kind, entry.x, entry.y, iconSize, state.sandboxColor, 0, 1, time, false);
      ctx.save();
      ctx.fillStyle = PALETTE.inkMuted;
      ctx.font = '700 9px SpaceMono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(entry.label, entry.x, entry.y + iconSize * 0.62);
      ctx.restore();
    }
  }
}

function drawTitleBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  // Subtle Swiss grid lines across full screen
  const step = 48;
  ctx.save();
  ctx.strokeStyle = PALETTE.gridMinor;
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(width, y + 0.5);
    ctx.stroke();
  }

  // Animated Swiss geometric poster compositions around the perimeter
  const cx = width * 0.16;
  const cy = height * 0.26;
  const s = Math.min(width, height) * 0.14;
  const rotOffset = Math.sin(time * 0.7) * 6;
  drawShape(ctx, 'pacman', cx, cy - s * 0.65, s, PALETTE.ink, 90 + rotOffset, 0.88);
  drawShape(ctx, 'pacman', cx - s * 0.65, cy + s * 0.45, s, PALETTE.ink, -30 - rotOffset, 0.88);
  drawShape(ctx, 'pacman', cx + s * 0.65, cy + s * 0.45, s, PALETTE.ink, 210 + rotOffset, 0.88);

  // Right side animated Common Fate chevrons
  const rx = width * 0.84;
  const ry = height * 0.72;
  for (let i = -1; i <= 1; i++) {
    drawShape(ctx, 'chevron', rx + i * (s * 0.48), ry, s * 0.68, PALETTE.sage, 0, 0.82, time, true);
  }

  // Top-right Cobalt & Red Bauhaus/Swiss circles
  const pulse = 1 + Math.sin(time * 1.4) * 0.05;
  drawShape(ctx, 'circle', width * 0.86, height * 0.2, s * 0.9 * pulse, PALETTE.cobalt, 0, 0.85);
  drawShape(ctx, 'square', width * 0.14, height * 0.78, s * 0.75, PALETTE.red, time * 8, 0.85);
  drawShape(ctx, 'triangle', width * 0.24, height * 0.82, s * 0.55, PALETTE.ochre, 0, 0.9);
  ctx.restore();
}

function drawDraftingGrid(ctx: CanvasRenderingContext2D, layout: StudioLayout, inspector: boolean): void {
  const { gridX, gridY, gridW, gridH, cellSize, cols, rows } = layout;
  ctx.save();

  // Crisp paper canvas frame
  ctx.fillStyle = '#FAF8F4';
  ctx.fillRect(gridX, gridY, gridW, gridH);

  // Minor grid lines
  ctx.strokeStyle = inspector ? PALETTE.gridMajor : PALETTE.gridMinor;
  ctx.lineWidth = 1;
  for (let c = 0; c <= cols; c++) {
    const x = gridX + c * cellSize + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, gridY);
    ctx.lineTo(x, gridY + gridH);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r++) {
    const y = gridY + r * cellSize + 0.5;
    ctx.beginPath();
    ctx.moveTo(gridX, y);
    ctx.lineTo(gridX + gridW, y);
    ctx.stroke();
  }

  // Inspector sub-grid & golden-ratio / center axis crosshairs
  if (inspector) {
    ctx.strokeStyle = 'rgba(29, 53, 87, 0.22)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(gridX + gridW / 2, gridY);
    ctx.lineTo(gridX + gridW / 2, gridY + gridH);
    ctx.moveTo(gridX, gridY + gridH / 2);
    ctx.lineTo(gridX + gridW, gridY + gridH / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Intersection dots
  ctx.fillStyle = PALETTE.gridMajor;
  for (let c = 1; c < cols; c++) {
    for (let r = 1; r < rows; r++) {
      ctx.fillRect(gridX + c * cellSize - 1, gridY + r * cellSize - 1, 2, 2);
    }
  }

  // Outer architectural border
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(gridX, gridY, gridW, gridH);

  // Coordinate labels (A..H, 1..6)
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 10px SpaceMono, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let c = 0; c <= cols; c++) {
    if (c > 0 && c < cols) {
      ctx.fillText(String.fromCharCode(64 + c), gridX + c * cellSize, gridY - 4);
    }
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let r = 0; r <= rows; r++) {
    if (r > 0 && r < rows) {
      ctx.fillText(String(r), gridX - 6, gridY + r * cellSize);
    }
  }

  ctx.restore();
}

function drawFixedProps(
  ctx: CanvasRenderingContext2D,
  layout: StudioLayout,
  props: FixedProp[],
  time: number,
): void {
  for (const prop of props) {
    const pt = gridToPixel(layout, prop.col, prop.row);

    if (prop.kind === 'posterBg') {
      const w = (prop.widthCells ?? 4) * layout.cellSize;
      const h = (prop.heightCells ?? 4) * layout.cellSize;
      ctx.save();
      ctx.fillStyle = prop.color;
      ctx.fillRect(pt.x - w / 2, pt.y - h / 2, w, h);
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(pt.x - w / 2, pt.y - h / 2, w, h);
      ctx.restore();
    } else if (prop.kind === 'flowGuide') {
      const w = (prop.widthCells ?? 6) * layout.cellSize;
      const h = (prop.heightCells ?? 2) * layout.cellSize;
      ctx.save();
      ctx.fillStyle = 'rgba(42, 157, 143, 0.08)';
      ctx.fillRect(pt.x - w / 2, pt.y - h / 2 - layout.cellSize * 0.45, w, h + layout.cellSize * 0.9);
      // Subtle animated stream dashed lines
      ctx.strokeStyle = 'rgba(42, 157, 143, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -time * 28;
      for (const dy of [-layout.cellSize, layout.cellSize]) {
        ctx.beginPath();
        ctx.moveTo(pt.x - w / 2 + 8, pt.y + dy);
        ctx.lineTo(pt.x + w / 2 - 8, pt.y + dy);
        ctx.stroke();
      }
      ctx.restore();
    } else if (prop.kind === 'stationLabel') {
      ctx.save();
      ctx.font = '700 11px SpaceMono, monospace';
      const label = prop.label ?? '';
      const tw = ctx.measureText(label).width;
      const bw = tw + 14;
      const bh = 22;
      ctx.fillStyle = prop.color;
      ctx.fillRect(pt.x - bw / 2, pt.y - bh / 2, bw, bh);
      ctx.fillStyle = PALETTE.paper;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pt.x, pt.y + 0.5);
      ctx.restore();
    } else if (prop.kind === 'columnRail') {
      ctx.save();
      // Header pill + vertical rail
      const railH = layout.cellSize * 3.4;
      ctx.strokeStyle = prop.color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y + 12);
      ctx.lineTo(pt.x, pt.y + railH);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.font = '700 11px SpaceMono, monospace';
      const label = prop.label ?? '';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = prop.color;
      ctx.fillRect(pt.x - tw / 2 - 8, pt.y - 11, tw + 16, 22);
      ctx.fillStyle = prop.color === PALETTE.ochre ? PALETTE.ink : PALETTE.paper;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, pt.x, pt.y + 0.5);
      ctx.restore();
    } else if (prop.kind === 'regMark') {
      ctx.save();
      ctx.strokeStyle = PALETTE.gridMajor;
      ctx.lineWidth = 1;
      const s = layout.cellSize * 0.3;
      ctx.beginPath();
      ctx.moveTo(pt.x - s, pt.y);
      ctx.lineTo(pt.x + s, pt.y);
      ctx.moveTo(pt.x, pt.y - s);
      ctx.lineTo(pt.x, pt.y + s);
      ctx.stroke();
      ctx.restore();
    } else {
      // Regular fixed geometric shape
      drawShape(
        ctx,
        prop.kind,
        pt.x,
        pt.y,
        layout.cellSize * (prop.scale ?? 0.94),
        prop.color,
        prop.rotation ?? 0,
        1,
        time,
        prop.kind === 'chevron',
      );
    }
  }
}

function drawTargetSlots(
  ctx: CanvasRenderingContext2D,
  layout: StudioLayout,
  targets: TargetSlot[],
  pieces: RuntimePiece[],
  inspector: boolean,
  hintTargetId: string | null,
  hintPulse: number,
  hoverGrid: { col: number; row: number } | null,
  time: number,
): void {
  for (const target of targets) {
    const occupied = pieces.some((p) => p.placedSlotId === target.id);
    if (occupied) continue;

    const pt = gridToPixel(layout, target.col, target.row);
    const isHint = hintTargetId === target.id && hintPulse > 0;
    const isHover = hoverGrid !== null && hoverGrid.col === target.col && hoverGrid.row === target.row;
    const r = layout.cellSize * 0.36;

    ctx.save();

    // Subtle target crosshair ring
    ctx.strokeStyle = isHint ? PALETTE.red : isHover ? PALETTE.cobalt : PALETTE.gridMajor;
    ctx.lineWidth = isHint ? 2.5 : isHover ? 2 : 1.5;
    ctx.setLineDash(isHint ? [5, 4] : [3, 3]);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, isHint ? r * (1.06 + Math.sin(time * 7) * 0.08) : r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small center crosshair
    ctx.strokeStyle = isHint ? PALETTE.red : PALETTE.inkMuted;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(pt.x - 5, pt.y);
    ctx.lineTo(pt.x + 5, pt.y);
    ctx.moveTo(pt.x, pt.y - 5);
    ctx.lineTo(pt.x, pt.y + 5);
    ctx.stroke();

    // Ghost preview shape when Hint or Inspector is active
    if (isHint || inspector) {
      const ghostAlpha = isHint ? 0.28 + Math.sin(time * 6) * 0.12 : 0.14;
      drawShape(
        ctx,
        target.ghostKind,
        pt.x,
        pt.y,
        layout.cellSize * 0.92,
        isHint ? PALETTE.red : PALETTE.cobalt,
        target.ghostRotation ?? 0,
        ghostAlpha,
        time,
        false,
      );
    }

    ctx.restore();
  }
}

function drawSolveReveal(
  ctx: CanvasRenderingContext2D,
  layout: StudioLayout,
  level: LevelDef,
  solveAnim: number,
  time: number,
): void {
  const ease = 1 - Math.pow(1 - Math.min(1, solveAnim), 3);
  ctx.save();

  if (level.revealType === 'kanizsa-triangle') {
    const p1 = gridToPixel(layout, 4, 1);
    const p2 = gridToPixel(layout, 2, 4);
    const p3 = gridToPixel(layout, 6, 4);

    // Subtle paper-white implied triangle glow + crisp dashed outline
    ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * ease})`;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = `rgba(42, 157, 143, ${0.85 * ease})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 5]);
    ctx.lineDashOffset = -time * 18;
    ctx.stroke();
  } else if (level.revealType === 'proximity-clusters') {
    const wLeft = gridToPixel(layout, 1, 3);
    const wRight = gridToPixel(layout, 3, 3);
    const eLeft = gridToPixel(layout, 5, 3);
    const eRight = gridToPixel(layout, 7, 3);
    const pad = layout.cellSize * 0.56;

    ctx.strokeStyle = PALETTE.cobalt;
    ctx.globalAlpha = 0.85 * ease;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(wLeft.x - pad, wLeft.y - pad, wRight.x - wLeft.x + pad * 2, pad * 2);

    ctx.strokeStyle = PALETTE.red;
    ctx.strokeRect(eLeft.x - pad, eLeft.y - pad, eRight.x - eLeft.x + pad * 2, pad * 2);
  } else if (level.revealType === 'similarity-columns') {
    const cols = [
      { col: 2, color: PALETTE.cobalt },
      { col: 4, color: PALETTE.red },
      { col: 6, color: PALETTE.ochre },
    ];
    for (const c of cols) {
      const top = gridToPixel(layout, c.col, 2);
      const bot = gridToPixel(layout, c.col, 4);
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.12 * ease;
      ctx.fillRect(
        top.x - layout.cellSize * 0.52,
        top.y - layout.cellSize * 0.52,
        layout.cellSize * 1.04,
        bot.y - top.y + layout.cellSize * 1.04,
      );
    }
  } else if (level.revealType === 'continuity-pulse') {
    // Glowing commuter dot traveling smoothly along the continuous path
    const waypoints = [
      gridToPixel(layout, 1.5, 2),
      gridToPixel(layout, 3, 2),
      gridToPixel(layout, 3, 4),
      gridToPixel(layout, 6.5, 4),
    ];
    const cycle = (time * 0.45) % 1;
    const totalSegs = waypoints.length - 1;
    const segPos = cycle * totalSegs;
    const idx = Math.min(totalSegs - 1, Math.floor(segPos));
    const localT = segPos - idx;
    const px = waypoints[idx].x + (waypoints[idx + 1].x - waypoints[idx].x) * localT;
    const py = waypoints[idx].y + (waypoints[idx + 1].y - waypoints[idx].y) * localT;

    ctx.fillStyle = PALETTE.red;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(7, layout.cellSize * 0.16), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.paper;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (level.revealType === 'figure-ground-pop') {
    const center = gridToPixel(layout, 4, 3);
    ctx.strokeStyle = PALETTE.red;
    ctx.globalAlpha = (0.4 + Math.sin(time * 4) * 0.25) * ease;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(center.x, center.y, layout.cellSize * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  } else if (level.revealType === 'common-fate-stream') {
    const start = gridToPixel(layout, 1.4, 3);
    const end = gridToPixel(layout, 6.6, 3);
    ctx.strokeStyle = PALETTE.sage;
    ctx.globalAlpha = 0.75 * ease;
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -time * 55;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }

  ctx.restore();
}

function drawTrayPanel(
  ctx: CanvasRenderingContext2D,
  layout: StudioLayout,
  title: string,
  remainingCount: number,
): void {
  const { trayX, trayY, trayW, trayH } = layout;
  ctx.save();
  ctx.fillStyle = PALETTE.paperAlt;
  ctx.fillRect(trayX, trayY, trayW, trayH);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(trayX, trayY, trayW, trayH);

  // Header strip
  const headerH = 24;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(trayX, trayY, trayW, headerH);

  ctx.fillStyle = PALETTE.paper;
  ctx.font = '700 10px SpaceMono, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, trayX + 10, trayY + headerH / 2 + 0.5);

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ochre;
  ctx.fillText(`${remainingCount}`, trayX + trayW - 10, trayY + headerH / 2 + 0.5);

  ctx.restore();
}

function drawRuntimePiece(
  ctx: CanvasRenderingContext2D,
  layout: StudioLayout,
  piece: RuntimePiece,
  isDragging: boolean,
  isSelected: boolean,
  time: number,
  animateCommonFate: boolean,
): void {
  const inTray = piece.placedSlotId === null && !isDragging && !piece.animating;
  const size = inTray
    ? Math.min(layout.cellSize * 0.82, layout.isPortrait ? 46 : 56)
    : layout.cellSize * 0.94;

  ctx.save();

  // Soft red error glow when mismatched and drifting back
  if (piece.errorGlow > 0) {
    ctx.save();
    ctx.fillStyle = PALETTE.red;
    ctx.globalAlpha = Math.min(0.45, piece.errorGlow * 0.7);
    ctx.beginPath();
    ctx.arc(piece.x, piece.y, size * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sage lock confirmation ring on valid snap
  if (piece.snapPulse > 0) {
    ctx.save();
    ctx.strokeStyle = PALETTE.sage;
    ctx.globalAlpha = piece.snapPulse;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(piece.x, piece.y, size * (0.48 + (1 - piece.snapPulse) * 0.35), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Selection ring (for tap-to-select + tap-to-place accessibility)
  if (isSelected && !isDragging && !piece.placedSlotId) {
    ctx.save();
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(piece.x, piece.y, size * 0.58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Dragging drop shadow
  if (isDragging) {
    ctx.save();
    ctx.shadowColor = 'rgba(26, 26, 26, 0.28)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 8;
    drawShape(
      ctx,
      piece.def.kind,
      piece.x,
      piece.y - 3,
      size * 1.06,
      piece.def.color,
      piece.rotation,
      1,
      time,
      false,
    );
    ctx.restore();
  } else {
    drawShape(
      ctx,
      piece.def.kind,
      piece.x,
      piece.y,
      size,
      piece.errorGlow > 0.15 ? PALETTE.red : piece.def.color,
      piece.rotation,
      1,
      time,
      animateCommonFate && piece.placedSlotId !== null,
    );
  }

  ctx.restore();
}

function drawSandboxGuides(
  ctx: CanvasRenderingContext2D,
  layout: StudioLayout,
  items: SandboxItem[],
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(230, 57, 70, 0.32)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      const dist = Math.hypot(a.col - b.col, a.row - b.row);
      if (dist <= 1.5) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
