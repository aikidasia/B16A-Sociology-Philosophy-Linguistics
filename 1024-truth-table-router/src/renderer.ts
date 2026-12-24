import {
  LevelDef,
  NodeDef,
  NodeEvalState,
  TutorialStep,
  Wire,
} from './types';

export interface Point {
  x: number;
  y: number;
}

export interface NodeBox {
  node: NodeDef;
  x: number;
  y: number;
  w: number;
  h: number;
  inPorts: Point[];
  outPorts: Point[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface DragWireState {
  fromNodeId: string;
  fromPortIdx: number;
  startPos: Point;
  currPos: Point;
}

export interface SelectedPortState {
  nodeId: string;
  side: 'in' | 'out';
  portIdx: number;
}

export class CircuitRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 800;
  private height = 500;
  private dpr = 1;
  private bgPattern: CanvasPattern | null = null;
  private bgImage: HTMLImageElement;
  private particles: Particle[] = [];
  private shakeTime = 0;
  private shakeIntensity = 0;
  public time = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;

    this.bgImage = new Image();
    this.bgImage.src = 'assets/bg/chalkboard_slate.png';
    this.bgImage.onload = () => {
      this.bgPattern = this.ctx.createPattern(this.bgImage, 'repeat');
    };
  }

  public resize(cssWidth: number, cssHeight: number): void {
    this.width = Math.max(240, cssWidth);
    this.height = Math.max(200, cssHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
  }

  public getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  public triggerShake(intensity = 7, duration = 0.35): void {
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  public spawnBurst(x: number, y: number, color: string, count = 16): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 45 + Math.random() * 115;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.35,
        color,
        size: 2.2 + Math.random() * 2.8,
      });
    }
    if (this.particles.length > 140) {
      this.particles.splice(0, this.particles.length - 140);
    }
  }

  public update(dt: number): void {
    this.time += dt;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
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
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
    }
  }

  /** Compute responsive pixel bounding boxes & port centers for all nodes in a level */
  public computeLayout(level: LevelDef): NodeBox[] {
    const W = this.width;
    const H = this.height;
    const isDense = level.nodes.length >= 7;
    const padX = Math.max(18, Math.min(44, W * 0.04));
    const padTop = Math.max(14, Math.min(34, H * 0.05));
    const hasTut = Boolean(level.tutorialSteps && level.tutorialSteps.length > 0);
    const padBottom = hasTut ? Math.max(46, H * 0.16) : Math.max(18, Math.min(36, H * 0.06));
    const usableW = Math.max(160, W - padX * 2);
    const usableH = Math.max(120, H - padTop - padBottom);

    const maxCols = level.nodes.some((n) => n.nx > 0.3 && n.nx < 0.45) ? 4 : 3;
    const baseW = Math.min(
      isDense ? 148 : 168,
      Math.max(92, (usableW / maxCols) * 0.78),
    );
    const baseH = Math.min(
      isDense ? 66 : 78,
      Math.max(46, usableH * (isDense ? 0.19 : 0.27)),
    );

    return level.nodes.map((node) => {
      const cx = padX + node.nx * usableW;
      const cy = padTop + node.ny * usableH;
      const w = baseW;
      const h = baseH;
      const x = Math.max(12, Math.min(W - w - 12, cx - w / 2));
      const y = Math.max(10, Math.min(H - padBottom - h + 6, cy - h / 2));

      const inPorts: Point[] = node.inputs.map((_, idx) => ({
        x,
        y: y + ((idx + 1) / (node.inputs.length + 1)) * h,
      }));
      const outPorts: Point[] = node.outputs.map((_, idx) => ({
        x: x + w,
        y: y + ((idx + 1) / (node.outputs.length + 1)) * h,
      }));

      return { node, x, y, w, h, inPorts, outPorts };
    });
  }

  /** Hit-test a point against all ports (generous radius for touch) */
  public hitTestPort(
    boxes: NodeBox[],
    pt: Point,
    radius = 22,
  ): { nodeId: string; side: 'in' | 'out'; portIdx: number; pos: Point } | null {
    let best: { nodeId: string; side: 'in' | 'out'; portIdx: number; pos: Point; dist: number } | null = null;

    for (const box of boxes) {
      box.outPorts.forEach((p, idx) => {
        const d = Math.hypot(pt.x - p.x, pt.y - p.y);
        if (d <= radius && (!best || d < best.dist)) {
          best = { nodeId: box.node.id, side: 'out', portIdx: idx, pos: p, dist: d };
        }
      });
      box.inPorts.forEach((p, idx) => {
        const d = Math.hypot(pt.x - p.x, pt.y - p.y);
        if (d <= radius && (!best || d < best.dist)) {
          best = { nodeId: box.node.id, side: 'in', portIdx: idx, pos: p, dist: d };
        }
      });
    }

    if (!best) return null;
    const found = best as { nodeId: string; side: 'in' | 'out'; portIdx: number; pos: Point; dist: number };
    return {
      nodeId: found.nodeId,
      side: found.side,
      portIdx: found.portIdx,
      pos: found.pos,
    };
  }

  /** Hit-test a point against existing wires to allow click/tap-to-remove */
  public hitTestWire(
    boxes: NodeBox[],
    wires: Wire[],
    pt: Point,
    threshold = 14,
  ): Wire | null {
    const boxMap = new Map(boxes.map((b) => [b.node.id, b]));
    for (const wire of wires) {
      const fromBox = boxMap.get(wire.fromNodeId);
      const toBox = boxMap.get(wire.toNodeId);
      if (!fromBox || !toBox) continue;
      const p0 = fromBox.outPorts[wire.fromPortIdx];
      const p3 = toBox.inPorts[wire.toPortIdx];
      if (!p0 || !p3) continue;

      const dx = Math.max(45, Math.abs(p3.x - p0.x) * 0.5);
      const p1 = { x: p0.x + dx, y: p0.y };
      const p2 = { x: p3.x - dx, y: p3.y };

      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const bx = cubicBezier(p0.x, p1.x, p2.x, p3.x, t);
        const by = cubicBezier(p0.y, p1.y, p2.y, p3.y, t);
        if (Math.hypot(pt.x - bx, pt.y - by) <= threshold) {
          return wire;
        }
      }
    }
    return null;
  }

  public render(
    level: LevelDef,
    boxes: NodeBox[],
    wires: Wire[],
    nodeStates: Record<string, NodeEvalState>,
    dragWire: DragWireState | null,
    selectedPort: SelectedPortState | null,
    hoverWireId: string | null,
    activeTutorialStep: TutorialStep | null,
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Subtle board shake on fallacy buzz
    if (this.shakeTime > 0) {
      const mag = this.shakeIntensity * (this.shakeTime / 0.35);
      ctx.translate(
        (Math.random() - 0.5) * mag * 2,
        (Math.random() - 0.5) * mag * 2,
      );
    }

    this.drawChalkboardBackground(ctx);

    const boxMap = new Map(boxes.map((b) => [b.node.id, b]));

    // Draw tutorial guide dashed arrow behind wires if active
    if (activeTutorialStep?.fromNodeId && activeTutorialStep?.toNodeId) {
      const src = boxMap.get(activeTutorialStep.fromNodeId);
      const dst = boxMap.get(activeTutorialStep.toNodeId);
      if (src && dst && src.outPorts[0] && dst.inPorts[0]) {
        const targetPort =
          dst.inPorts.find((_, idx) => !wires.some((w) => w.toNodeId === dst.node.id && w.toPortIdx === idx)) ||
          dst.inPorts[0];
        this.drawTutorialHintWire(ctx, src.outPorts[0], targetPort);
      }
    }

    // Draw existing wires
    for (const wire of wires) {
      const fromBox = boxMap.get(wire.fromNodeId);
      const toBox = boxMap.get(wire.toNodeId);
      if (!fromBox || !toBox) continue;
      const p0 = fromBox.outPorts[wire.fromPortIdx];
      const p3 = toBox.inPorts[wire.toPortIdx];
      if (!p0 || !p3) continue;

      const srcState = nodeStates[wire.fromNodeId];
      const dstState = nodeStates[wire.toNodeId];

      let color = '#38e8ff';
      let isAnimated = Boolean(srcState?.outputFormula);
      if (srcState?.status === 'fallacy' || dstState?.status === 'fallacy') {
        color = '#ff4d6d';
      } else if (dstState?.status === 'trapped') {
        color = '#ffbe3b';
      } else if (dstState?.status === 'valid' || srcState?.status === 'valid') {
        color = '#39ff88';
      }

      const isHovered = wire.id === hoverWireId;
      this.drawWire(ctx, p0, p3, color, isAnimated, isHovered);
    }

    // Draw in-progress dragged wire
    if (dragWire) {
      this.drawWire(ctx, dragWire.startPos, dragWire.currPos, '#38e8ff', false, true);
    }

    // Draw nodes
    for (const box of boxes) {
      const evalState = nodeStates[box.node.id];
      this.drawNode(ctx, box, evalState, selectedPort);
    }

    // Draw particles
    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawChalkboardBackground(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = '#151e25';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgPattern) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = this.bgPattern;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    // Subtle chalkboard blueprint grid
    const step = 32;
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 195, 220, 0.065)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < this.width; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, this.height);
    }
    for (let y = step; y < this.height; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(this.width, y + 0.5);
    }
    ctx.stroke();

    // Major grid intersections (+)
    ctx.strokeStyle = 'rgba(140, 195, 220, 0.14)';
    ctx.beginPath();
    for (let x = step * 4; x < this.width; x += step * 4) {
      for (let y = step * 4; y < this.height; y += step * 4) {
        ctx.moveTo(x - 4, y + 0.5);
        ctx.lineTo(x + 5, y + 0.5);
        ctx.moveTo(x + 0.5, y - 4);
        ctx.lineTo(x + 0.5, y + 5);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  private drawTutorialHintWire(ctx: CanvasRenderingContext2D, p0: Point, p3: Point): void {
    const dx = Math.max(45, Math.abs(p3.x - p0.x) * 0.5);
    const p1 = { x: p0.x + dx, y: p0.y };
    const p2 = { x: p3.x - dx, y: p3.y };

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -this.time * 42;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawWire(
    ctx: CanvasRenderingContext2D,
    p0: Point,
    p3: Point,
    color: string,
    animated: boolean,
    highlighted: boolean,
  ): void {
    const dx = Math.max(45, Math.abs(p3.x - p0.x) * 0.5);
    const p1 = { x: p0.x + dx, y: p0.y };
    const p2 = { x: p3.x - dx, y: p3.y };

    ctx.save();
    // Outer neon glow
    ctx.strokeStyle = color;
    ctx.lineWidth = highlighted ? 7 : 5;
    ctx.globalAlpha = highlighted ? 0.5 : 0.28;
    ctx.shadowColor = color;
    ctx.shadowBlur = highlighted ? 16 : 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();

    // Crisp inner neon core
    ctx.globalAlpha = 1;
    ctx.lineWidth = highlighted ? 3.4 : 2.6;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
    ctx.stroke();

    // Animated signal pulse beads flowing along active wire
    if (animated) {
      const pulseCount = 2;
      for (let i = 0; i < pulseCount; i++) {
        const t = ((this.time * 0.55 + i / pulseCount) % 1 + 1) % 1;
        const px = cubicBezier(p0.x, p1.x, p2.x, p3.x, t);
        const py = cubicBezier(p0.y, p1.y, p2.y, p3.y, t);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawNode(
    ctx: CanvasRenderingContext2D,
    box: NodeBox,
    evalState: NodeEvalState | undefined,
    selectedPort: SelectedPortState | null,
  ): void {
    const { node, x, y, w, h } = box;
    const status = evalState?.status ?? 'idle';

    // Determine border & glow accent by node kind + status
    let accent = '#38e8ff';
    let bgFill = 'rgba(18, 28, 36, 0.92)';

    if (node.kind === 'premise') {
      accent = '#38e8ff';
    } else if (node.kind === 'gate') {
      const isFallacyGate =
        node.ruleId === 'affirming_consequent' || node.ruleId === 'denying_antecedent';
      if (status === 'fallacy') {
        accent = '#ff4d6d';
        bgFill = 'rgba(46, 18, 26, 0.94)';
      } else if (status === 'valid') {
        accent = '#39ff88';
        bgFill = 'rgba(16, 38, 28, 0.94)';
      } else if (isFallacyGate) {
        accent = '#ffbe3b';
      } else {
        accent = '#7adfff';
      }
    } else if (node.kind === 'validator') {
      if (status === 'valid') {
        accent = '#39ff88';
        bgFill = 'rgba(14, 44, 28, 0.95)';
      } else if (status === 'fallacy') {
        accent = '#ff4d6d';
        bgFill = 'rgba(52, 16, 25, 0.95)';
      } else {
        accent = '#c58aff';
      }
    } else if (node.kind === 'trap') {
      if (status === 'trapped') {
        accent = '#39ff88';
        bgFill = 'rgba(20, 40, 28, 0.95)';
      } else {
        accent = '#ffbe3b';
        bgFill = 'rgba(38, 28, 16, 0.92)';
      }
    }

    ctx.save();
    // Card body
    ctx.fillStyle = bgFill;
    ctx.strokeStyle = accent;
    ctx.lineWidth = status === 'valid' || status === 'fallacy' || status === 'trapped' ? 2.4 : 1.7;
    ctx.shadowColor = accent;
    ctx.shadowBlur = status === 'valid' || status === 'fallacy' || status === 'trapped' ? 14 : 6;
    drawRoundedRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Header label
    const compact = w < 125;
    ctx.fillStyle = accent;
    ctx.font = `700 ${compact ? 9 : 10.5}px SpaceMono, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(node.title.toUpperCase(), x + w / 2, y + 6, w - 14);

    // Main formula or live output badge
    let mainText = node.formula;
    if (node.kind === 'gate' && evalState?.outputFormula) {
      mainText =
        status === 'fallacy'
          ? `INVALID: ${evalState.outputFormula}`
          : `OUT: ${evalState.outputFormula}`;
    } else if (node.kind === 'trap' && status === 'trapped') {
      mainText = 'TRAPPED!';
    } else if (node.kind === 'validator' && status === 'valid') {
      mainText = `${node.formula}  ✓`;
    } else if (node.kind === 'validator' && status === 'fallacy') {
      mainText = 'FALLACY!';
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${compact ? 12 : 14}px SpaceMono, monospace`;
    ctx.textBaseline = 'middle';
    ctx.fillText(mainText, x + w / 2, y + h * 0.52, w - 16);

    // Plain-English subtitle
    if (node.subtitle && h >= 54) {
      ctx.fillStyle = '#a9c1cf';
      ctx.font = `400 ${compact ? 9.5 : 11}px VarelaRound, sans-serif`;
      ctx.textBaseline = 'bottom';
      ctx.fillText(node.subtitle, x + w / 2, y + h - 5, w - 14);
    }

    // Draw Input Ports (Left)
    box.inPorts.forEach((p, idx) => {
      const isSelected =
        selectedPort?.nodeId === node.id &&
        selectedPort.side === 'in' &&
        selectedPort.portIdx === idx;
      const connected = Boolean(evalState?.inputFormulas[idx]);
      this.drawPort(ctx, p, accent, connected, isSelected);
    });

    // Draw Output Ports (Right)
    box.outPorts.forEach((p, idx) => {
      const isSelected =
        selectedPort?.nodeId === node.id &&
        selectedPort.side === 'out' &&
        selectedPort.portIdx === idx;
      const active = Boolean(evalState?.outputFormula);
      this.drawPort(ctx, p, accent, active, isSelected);
    });

    ctx.restore();
  }

  private drawPort(
    ctx: CanvasRenderingContext2D,
    p: Point,
    accent: string,
    active: boolean,
    selected: boolean,
  ): void {
    ctx.save();
    const r = selected ? 8.5 : 6.5;
    if (selected) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 4 + Math.sin(this.time * 8) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = active || selected ? accent : '#1a2833';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.shadowColor = accent;
    ctx.shadowBlur = active || selected ? 10 : 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function cubicBezier(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function drawRoundedRect(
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
