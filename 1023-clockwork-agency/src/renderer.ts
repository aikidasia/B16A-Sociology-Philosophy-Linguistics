import { SIGNAL_COLORS } from './concepts';
import {
  DIR_DX,
  DIR_DY,
  getTileAllPorts,
  getTileOutputPorts,
} from './simulation';
import type {
  Direction,
  LevelDef,
  PoweredEdge,
  SignalType,
  SimulationResult,
  TileState,
} from './types';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface BoardMetrics {
  tileSize: number;
  originX: number;
  originY: number;
  boardW: number;
  boardH: number;
}

export class BrassClockworkRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private sparks: Spark[] = [];
  private expansionProgress = 0; // smoothly animates with levelIndex (0..4)
  private targetExpansion = 0;
  private coercionFlash = 0;
  private solveFlash = 0;
  private metrics: BoardMetrics = {
    tileSize: 96,
    originX: 160,
    originY: 120,
    boardW: 600,
    boardH: 400,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D canvas context unavailable');
    this.ctx = context;
    this.resize();
  }

  public resize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect?.width || window.innerWidth));
    this.height = Math.max(320, Math.round(rect?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  public getMetrics(): BoardMetrics {
    return this.metrics;
  }

  public setExpansionLevel(levelIndex: number): void {
    this.targetExpansion = Math.max(0, Math.min(4, levelIndex));
  }

  public triggerCoercionFlash(): void {
    this.coercionFlash = 1.0;
  }

  public triggerSolveFlash(): void {
    this.solveFlash = 1.0;
  }

  public spawnSparks(
    col: number,
    row: number,
    color: string,
    count = 14,
    speed = 110,
  ): void {
    const cx = this.metrics.originX + (col + 0.5) * this.metrics.tileSize;
    const cy = this.metrics.originY + (row + 0.5) * this.metrics.tileSize;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3,
        color,
        size: 1.8 + Math.random() * 2.4,
      });
    }
  }

  public screenToGrid(clientX: number, clientY: number, cols: number, rows: number): { col: number; row: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const col = Math.floor((x - this.metrics.originX) / this.metrics.tileSize);
    const row = Math.floor((y - this.metrics.originY) / this.metrics.tileSize);
    if (col < 0 || col >= cols || row < 0 || row >= rows) return null;
    return { col, row };
  }

  public step(dt: number, grid: TileState[][]): void {
    this.time += dt;
    this.expansionProgress += (this.targetExpansion - this.expansionProgress) * Math.min(1, dt * 3.5);
    this.coercionFlash = Math.max(0, this.coercionFlash - dt * 1.4);
    this.solveFlash = Math.max(0, this.solveFlash - dt * 0.9);

    // Smooth visual rotation on all pipe tiles
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const t = grid[r][c];
        const target = (t.rotation * Math.PI) / 2;
        let diff = target - t.visualAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        t.visualAngle += diff * Math.min(1, dt * 16);
      }
    }

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
      }
    }
  }

  public computeMetrics(cols: number, rows: number): BoardMetrics {
    const isNarrow = this.width < 640;
    const isShort = this.height < 460;
    const topSafe = isShort ? 58 : isNarrow ? 112 : 86;
    const bottomSafe = isShort ? 56 : isNarrow ? 104 : 96;
    const sideSafe = isNarrow ? 16 : 56;

    const availW = Math.max(220, this.width - sideSafe * 2);
    const availH = Math.max(180, this.height - topSafe - bottomSafe);
    const tileSize = Math.floor(Math.min(availW / cols, availH / rows, 118));

    const boardW = tileSize * cols;
    const boardH = tileSize * rows;
    const originX = Math.round((this.width - boardW) / 2);
    const originY = Math.round(topSafe + (availH - boardH) / 2);

    this.metrics = { tileSize, originX, originY, boardW, boardH };
    return this.metrics;
  }

  public render(
    level: LevelDef,
    grid: TileState[][],
    sim: SimulationResult,
    hoverTile: { col: number; row: number } | null,
    selectedTile: { col: number; row: number } | null,
    activeTutorialStep: number | null,
    isTitle: boolean,
  ): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    this.computeMetrics(level.cols, level.rows);

    // 1. Deep slate / midnight-indigo radial backdrop
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bgGrad.addColorStop(0, '#16203a');
    bgGrad.addColorStop(0.55, '#0e1427');
    bgGrad.addColorStop(1, '#070a14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle astrolabe rings & blueprint lines
    this.drawBlueprintBackdrop(ctx, w, h, sim.completionRatio);

    // 3. Organic edge-snapping brass clockwork gears & glowing circuit traces
    this.drawEdgeClockwork(ctx, w, h, sim.completionRatio, isTitle);

    // 4. Board brass plate backdrop
    this.drawBoardPlate(ctx, level);

    // 5a. Render empty cells & pipe tiles first
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const tile = grid[r][c];
        if (tile.kind !== 'empty' && tile.kind !== 'pipe') continue;
        const isHovered = hoverTile?.col === c && hoverTile?.row === r;
        const isSelected = selectedTile?.col === c && selectedTile?.row === r;
        const isTutorialTarget =
          activeTutorialStep !== null && tile.tutorialStep === activeTutorialStep && !sim.goalSatisfied;
        this.drawTile(ctx, tile, isHovered, isSelected, isTutorialTarget);
      }
    }

    // 5b. Flowing light packets along energized edges (above pipes, underneath node medallions)
    this.drawFlowingLightPackets(ctx, sim.edges);

    // 5c. Render node medallions (origin, deliberation, outcome, coercion) cleanly over pipe ends
    for (let r = 0; r < level.rows; r++) {
      for (let c = 0; c < level.cols; c++) {
        const tile = grid[r][c];
        if (tile.kind === 'empty' || tile.kind === 'pipe') continue;
        const isHovered = hoverTile?.col === c && hoverTile?.row === r;
        const isSelected = selectedTile?.col === c && selectedTile?.row === r;
        const isTutorialTarget =
          activeTutorialStep !== null && tile.tutorialStep === activeTutorialStep && !sim.goalSatisfied;
        this.drawTile(ctx, tile, isHovered, isSelected, isTutorialTarget);
      }
    }

    // 6. Sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. Coercion / Solve screen flashes
    if (this.coercionFlash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 58, 76, ${this.coercionFlash * 0.22})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (this.solveFlash > 0.01) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 224, 128, ${this.solveFlash * 0.16})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  private drawBlueprintBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    harmony: number,
  ): void {
    ctx.save();
    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(130, 165, 220, 0.045)';
    ctx.lineWidth = 1;
    const step = 48;
    ctx.beginPath();
    for (let x = (w % step) / 2; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = (h % step) / 2; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Concentric faint astrolabe rings behind the puzzle
    const cx = w * 0.5;
    const cy = h * 0.5;
    const baseR = Math.min(w, h) * 0.34;
    ctx.strokeStyle = `rgba(218, 178, 102, ${0.07 + harmony * 0.08})`;
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + i * 54, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawEdgeClockwork(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    harmony: number,
    isTitle: boolean,
  ): void {
    const exp = isTitle ? 2.5 : this.expansionProgress;
    const spinSpeed = 0.18 + harmony * 0.35;

    // Corner gears that organically snap/expand onto screen edges as levels progress
    const cornerGears = [
      { x: 0, y: 0, r: 58 + exp * 12, teeth: 14, dir: 1, minExp: -1 },
      { x: w, y: 0, r: 54 + exp * 11, teeth: 12, dir: -1, minExp: -1 },
      { x: 0, y: h, r: 62 + exp * 12, teeth: 16, dir: -1, minExp: -1 },
      { x: w, y: h, r: 58 + exp * 12, teeth: 14, dir: 1, minExp: -1 },
      // Secondary interlocking edge gears that snap in as levels advance
      { x: 74 + exp * 10, y: 12, r: 34, teeth: 10, dir: -1.4, minExp: 0.5 },
      { x: w - 74 - exp * 10, y: h - 12, r: 36, teeth: 10, dir: -1.4, minExp: 0.5 },
      { x: 14, y: h * 0.5, r: 44, teeth: 12, dir: 1.1, minExp: 1.5 },
      { x: w - 14, y: h * 0.5, r: 44, teeth: 12, dir: -1.1, minExp: 1.5 },
      { x: w * 0.25, y: h - 4, r: 32, teeth: 10, dir: 1.3, minExp: 2.5 },
      { x: w * 0.75, y: 4, r: 32, teeth: 10, dir: -1.3, minExp: 2.5 },
    ];

    for (const g of cornerGears) {
      const vis = Math.max(0, Math.min(1, exp - g.minExp));
      if (vis <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = 0.28 + vis * 0.32;
      this.drawBrassGear(
        ctx,
        g.x,
        g.y,
        g.r * (0.65 + 0.35 * vis),
        g.teeth,
        this.time * spinSpeed * g.dir,
        harmony,
      );
      ctx.restore();
    }

    // Glowing edge circuit traces snapping along screen borders
    ctx.save();
    const traceAlpha = 0.16 + harmony * 0.35 + this.solveFlash * 0.35;
    ctx.strokeStyle = `rgba(245, 190, 88, ${traceAlpha})`;
    ctx.lineWidth = 2;
    const inset = 10;
    const span = Math.min(w * 0.36, 90 + exp * 55);

    ctx.beginPath();
    // Top-left & bottom-right expanding circuit arms
    ctx.moveTo(inset, inset + span * 0.65);
    ctx.lineTo(inset, inset);
    ctx.lineTo(inset + span, inset);
    ctx.moveTo(w - inset, h - inset - span * 0.65);
    ctx.lineTo(w - inset, h - inset);
    ctx.lineTo(w - inset - span, h - inset);
    // Top-right & bottom-left
    ctx.moveTo(w - inset - span, inset);
    ctx.lineTo(w - inset, inset);
    ctx.lineTo(w - inset, inset + span * 0.65);
    ctx.moveTo(inset + span, h - inset);
    ctx.lineTo(inset, h - inset);
    ctx.lineTo(inset, h - inset - span * 0.65);
    ctx.stroke();

    // Glowing circuit nodes at trace endpoints
    ctx.fillStyle = harmony > 0.5 ? '#ffe680' : '#38d9f5';
    for (const [px, py] of [
      [inset + span, inset],
      [w - inset - span, inset],
      [inset + span, h - inset],
      [w - inset - span, h - inset],
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBrassGear(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    teeth: number,
    angle: number,
    harmony: number,
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    const outerR = radius;
    const innerR = radius * 0.84;
    const step = (Math.PI * 2) / teeth;

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.25;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.75;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(0, 0, radius * 0.15, 0, 0, outerR);
    grad.addColorStop(0, '#785a2a');
    grad.addColorStop(0.65, '#b68c44');
    grad.addColorStop(1, '#5d431d');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = harmony > 0.6 ? '#ffe680' : '#d8b26a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner cutout ring & spokes
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(20, 26, 46, 0.75)';
    ctx.lineWidth = radius * 0.12;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#0e1427';
    ctx.fill();
    ctx.strokeStyle = '#d8b26a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }

  private drawBoardPlate(ctx: CanvasRenderingContext2D, level: LevelDef): void {
    const { originX, originY, boardW, boardH, tileSize } = this.metrics;
    const pad = 12;

    ctx.save();
    // Subtle dark glass plate with brushed brass bevel border
    this.roundRect(ctx, originX - pad, originY - pad, boardW + pad * 2, boardH + pad * 2, 16);
    ctx.fillStyle = 'rgba(11, 16, 32, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(208, 168, 92, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle cell grid lines
    ctx.strokeStyle = 'rgba(180, 198, 232, 0.08)';
    ctx.lineWidth = 1;
    for (let r = 0; r <= level.rows; r++) {
      ctx.beginPath();
      ctx.moveTo(originX, originY + r * tileSize);
      ctx.lineTo(originX + boardW, originY + r * tileSize);
      ctx.stroke();
    }
    for (let c = 0; c <= level.cols; c++) {
      ctx.beginPath();
      ctx.moveTo(originX + c * tileSize, originY);
      ctx.lineTo(originX + c * tileSize, originY + boardH);
      ctx.stroke();
    }
    ctx.restore();
  }

  private getCompositeSignalColor(signals: Set<SignalType>): string {
    if (signals.has('coercion')) return SIGNAL_COLORS.coercion.hex;
    const active: SignalType[] = [];
    for (const s of ['genetics', 'environment', 'habit', 'reflection'] as SignalType[]) {
      if (signals.has(s)) active.push(s);
    }
    if (active.length === 0) return '#5c6b89';
    if (active.length === 1) return SIGNAL_COLORS[active[0]].hex;
    if (active.length >= 3) return '#ffe999'; // Harmonized Compatibilist Gold-White!
    // Blend two signals nicely
    if (active.includes('genetics') && active.includes('environment')) return '#8be8c2';
    if (active.includes('environment') && active.includes('habit')) return '#7cb8ff';
    if (active.includes('genetics') && active.includes('habit')) return '#e288c4';
    return '#ffd670';
  }

  private drawTile(
    ctx: CanvasRenderingContext2D,
    tile: TileState,
    isHovered: boolean,
    isSelected: boolean,
    isTutorialTarget: boolean,
  ): void {
    const { originX, originY, tileSize } = this.metrics;
    const x = originX + tile.col * tileSize;
    const y = originY + tile.row * tileSize;
    const cx = x + tileSize / 2;
    const cy = y + tileSize / 2;

    if (tile.kind === 'empty') {
      // Faint decorative brass stud in empty cells
      ctx.save();
      ctx.fillStyle = 'rgba(200, 165, 95, 0.09)';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Hover / keyboard selection glow
    if (isHovered || isSelected) {
      ctx.save();
      this.roundRect(ctx, x + 3, y + 3, tileSize - 6, tileSize - 6, 10);
      ctx.fillStyle = isSelected ? 'rgba(255, 224, 128, 0.13)' : 'rgba(255, 224, 128, 0.08)';
      ctx.fill();
      ctx.strokeStyle = isSelected ? 'rgba(255, 230, 128, 0.75)' : 'rgba(218, 178, 102, 0.48)';
      ctx.lineWidth = isSelected ? 2 : 1.4;
      ctx.stroke();
      ctx.restore();
    }

    // Tutorial spotlight pulsing ring
    if (isTutorialTarget) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 5.2);
      ctx.save();
      ctx.strokeStyle = `rgba(255, 230, 128, ${0.45 + pulse * 0.5})`;
      ctx.lineWidth = 2.8;
      ctx.shadowColor = '#ffe680';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, tileSize * (0.4 + pulse * 0.05), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (tile.kind === 'pipe') {
      this.drawPipeTile(ctx, tile, cx, cy, tileSize);
    } else if (tile.kind === 'origin') {
      this.drawOriginTile(ctx, tile, cx, cy, tileSize);
    } else if (tile.kind === 'deliberation') {
      this.drawDeliberationTile(ctx, tile, cx, cy, tileSize);
    } else if (tile.kind === 'outcome') {
      this.drawOutcomeTile(ctx, tile, cx, cy, tileSize);
    } else if (tile.kind === 'coercion') {
      this.drawCoercionTile(ctx, tile, cx, cy, tileSize);
    }
  }

  private drawPipeTile(
    ctx: CanvasRenderingContext2D,
    tile: TileState,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const powered = tile.powered;
    const sigColor = this.getCompositeSignalColor(tile.signals);
    const isCoerced = tile.coercionClamped || tile.signals.has('coercion');

    ctx.save();
    ctx.translate(cx, cy);

    // Subtle brass gear collar behind rotatable pipes
    if (!tile.locked && !tile.coercionClamped) {
      ctx.save();
      ctx.globalAlpha = powered ? 0.5 : 0.28;
      this.drawBrassGear(ctx, 0, 0, size * 0.34, 8, tile.visualAngle, powered ? 0.8 : 0.2);
      ctx.restore();
    }

    // Rotate pipe canvas using smooth visualAngle
    ctx.rotate(tile.visualAngle);

    const half = size * 0.5;
    const pipeOuter = Math.max(10, size * 0.19);
    const pipeInner = Math.max(4, size * 0.085);

    const baseDirs: Direction[] =
      tile.shape === 'straight'
        ? [1, 3]
        : tile.shape === 'elbow'
          ? [0, 1]
          : tile.shape === 'tee'
            ? [0, 1, 3]
            : [0, 1, 2, 3];

    // Outer brushed-brass casing
    ctx.lineCap = 'butt';
    ctx.strokeStyle = isCoerced ? '#8a2b36' : tile.locked ? '#6b6356' : '#a88342';
    ctx.lineWidth = pipeOuter;
    for (const d of baseDirs) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();
    }

    // Inner recessed dark channel
    ctx.strokeStyle = '#101729';
    ctx.lineWidth = pipeOuter * 0.62;
    for (const d of baseDirs) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();
    }

    // Energized or dormant light filament
    ctx.strokeStyle = powered ? sigColor : 'rgba(130, 152, 190, 0.28)';
    ctx.lineWidth = powered ? pipeInner : pipeInner * 0.7;
    if (powered) {
      ctx.shadowColor = sigColor;
      ctx.shadowBlur = 12;
    }
    for (const d of baseDirs) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Central brass hub
    ctx.beginPath();
    ctx.arc(0, 0, pipeOuter * 0.62, 0, Math.PI * 2);
    ctx.fillStyle = isCoerced ? '#581922' : tile.locked ? '#3e3d42' : '#73582a';
    ctx.fill();
    ctx.strokeStyle = isCoerced ? '#ff4d5a' : powered ? sigColor : '#d4ae64';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner glowing core dot
    ctx.beginPath();
    ctx.arc(0, 0, pipeInner * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = powered ? sigColor : '#25314d';
    ctx.fill();

    // Rivets or crimson coercion clamps
    if (tile.coercionClamped) {
      ctx.strokeStyle = '#ff4d5a';
      ctx.lineWidth = 2.4;
      const r = size * 0.27;
      ctx.beginPath();
      ctx.moveTo(-r, -r);
      ctx.lineTo(r, r);
      ctx.moveTo(r, -r);
      ctx.lineTo(-r, r);
      ctx.stroke();
    } else if (tile.locked) {
      ctx.fillStyle = '#b9b4a8';
      for (const [rx, ry] of [
        [-pipeOuter * 0.45, -pipeOuter * 0.45],
        [pipeOuter * 0.45, -pipeOuter * 0.45],
        [-pipeOuter * 0.45, pipeOuter * 0.45],
        [pipeOuter * 0.45, pipeOuter * 0.45],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawOriginTile(
    ctx: CanvasRenderingContext2D,
    tile: TileState,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const origin = tile.origin!;
    const meta = SIGNAL_COLORS[origin.signal];
    const half = size * 0.5;
    const r = size * 0.38;

    ctx.save();
    ctx.translate(cx, cy);

    // Output conduit stub
    for (const d of origin.outDirs) {
      ctx.strokeStyle = '#a88342';
      ctx.lineWidth = size * 0.18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();

      ctx.strokeStyle = meta.hex;
      ctx.lineWidth = size * 0.08;
      ctx.shadowColor = meta.hex;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Outer brass medallion
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 3.2 + tile.pulsePhase * 6);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, r);
    grad.addColorStop(0, '#1e2845');
    grad.addColorStop(1, '#0d1324');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = meta.hex;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = meta.hex;
    ctx.shadowBlur = 12 * pulse;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Label (constrained to fit comfortably inside medallion)
    const fontSize = Math.max(8, Math.min(11, Math.floor(size * 0.11)));
    const maxTextW = r * 1.68;
    ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = '#f8f5ec';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(origin.label.toUpperCase(), 0, origin.sublabel ? -fontSize * 0.5 : 0, maxTextW);

    if (origin.sublabel) {
      ctx.font = `600 ${Math.max(8, fontSize - 1.5)}px "Chakra Petch", sans-serif`;
      ctx.fillStyle = meta.hex;
      ctx.fillText(origin.sublabel, 0, fontSize * 0.68, maxTextW);
    }

    ctx.restore();
  }

  private drawDeliberationTile(
    ctx: CanvasRenderingContext2D,
    tile: TileState,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const delib = tile.deliberation!;
    const activeOpt = delib.options[tile.selectedOption];
    const half = size * 0.5;
    const powered = tile.powered;
    const sigColor = this.getCompositeSignalColor(tile.signals);

    ctx.save();
    ctx.translate(cx, cy);

    // Draw all port stubs (inactive output dim, active output glowing)
    const allPorts = getTileAllPorts(tile);
    const outPorts = getTileOutputPorts(tile);
    for (const d of allPorts) {
      const isOut = delib.options.some((o) => o.outDir === d);
      const isActiveOut = outPorts.includes(d);
      const isIn = delib.inputDirs.includes(d);

      ctx.strokeStyle = isActiveOut || isIn ? '#c69e54' : 'rgba(130, 145, 175, 0.25)';
      ctx.lineWidth = size * 0.17;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();

      if ((isIn && powered) || (isActiveOut && powered)) {
        ctx.strokeStyle = sigColor;
        ctx.lineWidth = size * 0.08;
        ctx.shadowColor = sigColor;
        ctx.shadowBlur = 11;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (isOut && isActiveOut) {
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = size * 0.055;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
      }
    }

    // Diamond brass gate frame
    const r = size * 0.37;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();

    ctx.fillStyle = '#131d36';
    ctx.fill();
    ctx.strokeStyle = powered ? '#67e8f9' : '#d8b26a';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = powered ? '#38d9f5' : 'rgba(216, 178, 106, 0.4)';
    ctx.shadowBlur = powered ? 14 : 6;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Direction pointer arrow inside diamond
    const adx = DIR_DX[activeOpt.outDir];
    const ady = DIR_DY[activeOpt.outDir];
    ctx.fillStyle = '#ffe680';
    ctx.beginPath();
    ctx.arc(adx * r * 0.66, ady * r * 0.66, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Active choice badge pill centered on gate
    const fontSize = Math.max(9, Math.min(11, Math.floor(size * 0.115)));
    ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
    const labelText = activeOpt.label;
    const textW = ctx.measureText(labelText).width;
    const pillW = Math.min(size * 0.94, textW + 12);
    const pillH = fontSize + 7;

    this.roundRect(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 5);
    ctx.fillStyle = 'rgba(10, 18, 36, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, 0, 0.5);

    // Small "TAP" cue below pill
    const tiny = Math.max(7, fontSize - 2.5);
    ctx.font = `600 ${tiny}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = 'rgba(255, 230, 128, 0.85)';
    ctx.fillText('SWITCH', 0, pillH * 0.82);

    ctx.restore();
  }

  private drawOutcomeTile(
    ctx: CanvasRenderingContext2D,
    tile: TileState,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const out = tile.outcome!;
    const half = size * 0.5;
    const satisfied = tile.satisfied;
    const isGoal = out.isGoal;
    const hasCoercion = tile.signals.has('coercion');
    const borderCol = satisfied
      ? isGoal
        ? '#4ade80'
        : '#f97316'
      : hasCoercion && out.forbidCoercion
        ? '#ff4d5a'
        : isGoal
          ? '#d8b26a'
          : '#64748b';

    ctx.save();
    ctx.translate(cx, cy);

    // Input conduit stub
    for (const d of out.inputDirs) {
      ctx.strokeStyle = isGoal ? '#a88342' : '#52607a';
      ctx.lineWidth = size * 0.18;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();

      if (tile.powered) {
        const sc = this.getCompositeSignalColor(tile.signals);
        ctx.strokeStyle = sc;
        ctx.lineWidth = size * 0.08;
        ctx.shadowColor = sc;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // Rounded octagonal / plaque node
    const boxW = size * 0.86;
    const boxH = size * 0.78;
    this.roundRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 10);
    ctx.fillStyle = satisfied
      ? isGoal
        ? 'rgba(20, 62, 46, 0.94)'
        : 'rgba(66, 32, 18, 0.92)'
      : 'rgba(15, 22, 42, 0.94)';
    ctx.fill();

    ctx.strokeStyle = borderCol;
    ctx.lineWidth = satisfied ? 3 : 2;
    if (satisfied) {
      ctx.shadowColor = borderCol;
      ctx.shadowBlur = 16;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Title label (wrap into 2 lines if needed)
    const fontSize = Math.max(8, Math.min(11, Math.floor(size * 0.115)));
    ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = satisfied ? '#ffffff' : isGoal ? '#f8f2e2' : '#cbd5e1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const words = out.label.split(' ');
    if (words.length >= 2) {
      const mid = Math.ceil(words.length / 2);
      const line1 = words.slice(0, mid).join(' ');
      const line2 = words.slice(mid).join(' ');
      ctx.fillText(line1, 0, -boxH * 0.2);
      ctx.fillText(line2, 0, -boxH * 0.2 + fontSize + 2);
    } else {
      ctx.fillText(out.label, 0, -boxH * 0.14);
    }

    // Required signal pips at bottom of outcome card
    const reqs = out.requiredSignals;
    const pipSpacing = Math.min(15, (boxW - 16) / Math.max(1, reqs.length));
    const startX = -((reqs.length - 1) * pipSpacing) / 2;
    const pipY = boxH * 0.26;
    reqs.forEach((sig, i) => {
      const met = tile.signals.has(sig);
      const col = SIGNAL_COLORS[sig].hex;
      ctx.beginPath();
      ctx.arc(startX + i * pipSpacing, pipY, met ? 4.4 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = met ? col : 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    });

    ctx.restore();
  }

  private drawCoercionTile(
    ctx: CanvasRenderingContext2D,
    tile: TileState,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const cfg = tile.coercion!;
    const active = tile.coercionActive;
    const half = size * 0.5;
    const r = size * 0.34;

    ctx.save();
    ctx.translate(cx, cy);

    for (const d of cfg.outDirs) {
      ctx.strokeStyle = active ? '#8f2532' : 'rgba(130, 145, 175, 0.25)';
      ctx.lineWidth = size * 0.17;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
      ctx.stroke();

      if (active) {
        ctx.strokeStyle = '#ff4d5a';
        ctx.lineWidth = size * 0.08;
        ctx.shadowColor = '#ff4d5a';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(DIR_DX[d] * half, DIR_DY[d] * half);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // Spiky warning octagon
    ctx.beginPath();
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a = (Math.PI * 2 * i) / sides - Math.PI / 6;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    ctx.fillStyle = active ? '#3b1019' : '#181e30';
    ctx.fill();
    ctx.strokeStyle = active ? '#ff4d5a' : '#64748b';
    ctx.lineWidth = active ? 2.8 : 1.8;
    if (active) {
      ctx.shadowColor = '#ff4d5a';
      ctx.shadowBlur = 14 + 4 * Math.sin(this.time * 7);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    const fontSize = Math.max(8, Math.min(10.5, Math.floor(size * 0.11)));
    ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
    ctx.fillStyle = active ? '#ffd5d9' : '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const parts = cfg.label.split(' ');
    if (parts.length >= 2) {
      ctx.fillText(parts[0].toUpperCase(), 0, -fontSize * 0.52);
      ctx.fillText(parts.slice(1).join(' ').toUpperCase(), 0, fontSize * 0.58);
    } else {
      ctx.fillText(cfg.label.toUpperCase(), 0, 0);
    }

    ctx.restore();
  }

  private drawFlowingLightPackets(ctx: CanvasRenderingContext2D, edges: PoweredEdge[]): void {
    const { originX, originY, tileSize } = this.metrics;
    ctx.save();
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const x0 = originX + (e.fromCol + 0.5) * tileSize;
      const y0 = originY + (e.fromRow + 0.5) * tileSize;
      const x1 = originX + (e.toCol + 0.5) * tileSize;
      const y1 = originY + (e.toRow + 0.5) * tileSize;

      const sig = e.signals[0];
      const col = e.signals.includes('coercion')
        ? SIGNAL_COLORS.coercion.hex
        : e.signals.length >= 3
          ? '#ffe999'
          : SIGNAL_COLORS[sig].hex;

      // Two flowing pulses per energized edge
      for (let p = 0; p < 2; p++) {
        const t = (this.time * 0.95 + p * 0.5 + (i * 0.13)) % 1;
        const px = x0 + (x1 - x0) * t;
        const py = y0 + (y1 - y0) * t;

        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(2.6, tileSize * 0.042), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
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
}
