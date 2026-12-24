import type {
  BridgeEdge,
  CascadePacket,
  ClusterDef,
  EchoRing,
  GraphMetrics,
  LevelDef,
  NodeDef,
  ResistanceFlash,
  ToolId,
} from './types';

export interface PlayRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RenderState {
  level: LevelDef;
  bridges: BridgeEdge[];
  metrics: GraphMetrics;
  time: number;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  hoveredBridgeId: string | null;
  draggingFromNodeId: string | null;
  pointerX: number;
  pointerY: number;
  activeTool: ToolId;
  clearedClusters: Set<string>;
  bulletinNodeIds: Set<string>;
  interviewedNodes: Set<string>;
  cascadePackets: CascadePacket[];
  echoRings: EchoRing[];
  resistanceFlashes: ResistanceFlash[];
  tutorialHighlightIds: string[];
  isTouchDevice: boolean;
  isTitleScreen: boolean;
}

interface AmbientMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

export class GraphRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private playRect: PlayRect = { x: 40, y: 90, w: 1200, h: 540 };
  private motes: AmbientMote[] = [];
  private nodeScreenPos = new Map<string, { x: number; y: number }>();

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D canvas context');
    this.ctx = ctx;

    // Seed deterministic ambient bokeh motes
    for (let i = 0; i < 38; i++) {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const s2 = Math.sin(i * 78.233) * 43758.5453;
      this.motes.push({
        x: s1 - Math.floor(s1),
        y: s2 - Math.floor(s2),
        r: 1.2 + (i % 4) * 0.75,
        vx: ((i % 2 === 0 ? 1 : -1) * (0.004 + (i % 5) * 0.0015)),
        vy: -0.003 - (i % 3) * 0.002,
        alpha: 0.12 + (i % 5) * 0.05,
      });
    }
  }

  resize(width: number, height: number, topInset: number, bottomInset: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(320, height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    const padX = Math.max(22, Math.min(64, this.width * 0.05));
    const safeTop = Math.max(68, topInset + 18);
    const safeBottom = Math.max(68, bottomInset + 18);
    this.playRect = {
      x: padX,
      y: safeTop,
      w: Math.max(240, this.width - padX * 2),
      h: Math.max(200, this.height - safeTop - safeBottom),
    };
  }

  getNodeRadius(): number {
    const minDim = Math.min(this.playRect.w, this.playRect.h);
    return Math.max(13, Math.min(20, minDim * 0.033));
  }

  getHitRadius(isTouch: boolean): number {
    return Math.max(this.getNodeRadius() + (isTouch ? 18 : 10), isTouch ? 28 : 22);
  }

  projectPoint(nx: number, ny: number): { x: number; y: number } {
    return {
      x: this.playRect.x + nx * this.playRect.w,
      y: this.playRect.y + ny * this.playRect.h,
    };
  }

  getNodePosition(node: NodeDef): { x: number; y: number } {
    const cached = this.nodeScreenPos.get(node.id);
    if (cached) return cached;
    return this.projectPoint(node.x, node.y);
  }

  hitTestNode(px: number, py: number, level: LevelDef, isTouch: boolean): NodeDef | null {
    const hitR = this.getHitRadius(isTouch);
    let best: NodeDef | null = null;
    let bestDistSq = hitR * hitR;
    for (const node of level.nodes) {
      const pos = this.getNodePosition(node);
      const dx = px - pos.x;
      const dy = py - pos.y;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestDistSq) {
        bestDistSq = d2;
        best = node;
      }
    }
    return best;
  }

  hitTestBridge(
    px: number,
    py: number,
    bridges: BridgeEdge[],
    isTouch: boolean,
  ): BridgeEdge | null {
    const threshold = isTouch ? 20 : 13;
    let best: BridgeEdge | null = null;
    let bestDist = threshold;

    for (const b of bridges) {
      const p1 = this.nodeScreenPos.get(b.from);
      const p2 = this.nodeScreenPos.get(b.to);
      if (!p1 || !p2) continue;
      const ctrl = this.getBridgeControlPoint(p1, p2);

      // Sample 16 points along quadratic Bezier
      for (let i = 1; i <= 15; i++) {
        const t = i / 16;
        const bx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
        const by = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
        const d = Math.hypot(px - bx, py - by);
        if (d < bestDist) {
          bestDist = d;
          best = b;
        }
      }
    }
    return best;
  }

  private getBridgeControlPoint(
    p1: { x: number; y: number },
    p2: { x: number; y: number },
  ): { x: number; y: number } {
    const mx = (p1.x + p2.x) * 0.5;
    const my = (p1.y + p2.y) * 0.5;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy) || 1;
    // Slight consistent upward/outward arc
    const curveOffset = Math.min(46, dist * 0.14);
    const nx = -dy / dist;
    const ny = dx / dist;
    const sign = ny < 0 ? 1 : -1;
    return {
      x: mx + nx * curveOffset * sign,
      y: my + ny * curveOffset * sign,
    };
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Update cached node screen positions (with gentle organic float)
    this.nodeScreenPos.clear();
    for (let i = 0; i < state.level.nodes.length; i++) {
      const node = state.level.nodes[i];
      const base = this.projectPoint(node.x, node.y);
      const floatX = Math.sin(state.time * 0.85 + i * 1.7) * 2.2;
      const floatY = Math.cos(state.time * 0.72 + i * 2.1) * 2.2;
      this.nodeScreenPos.set(node.id, { x: base.x + floatX, y: base.y + floatY });
    }

    this.drawBackdrop(ctx, state.time);
    this.drawClusters(ctx, state);
    this.drawStrongEdges(ctx, state);
    this.drawEchoRings(ctx, state.echoRings);
    this.drawBridges(ctx, state);
    this.drawDragOrSelectPreview(ctx, state);
    this.drawCascadePackets(ctx, state);
    this.drawNodes(ctx, state);

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
    // Deep luminous midnight navy gradient
    const bg = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      20,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.78,
    );
    bg.addColorStop(0, '#0f1d38');
    bg.addColorStop(0.55, '#091225');
    bg.addColorStop(1, '#050a16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle topological grid dots
    const gridSpacing = 44;
    ctx.fillStyle = 'rgba(148, 185, 255, 0.085)';
    for (let x = gridSpacing * 0.5; x < this.width; x += gridSpacing) {
      for (let y = gridSpacing * 0.5; y < this.height; y += gridSpacing) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    // Subtle concentric radar rings in background center
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.lineWidth = 1;
    const cx = this.playRect.x + this.playRect.w * 0.5;
    const cy = this.playRect.y + this.playRect.h * 0.5;
    const maxR = Math.min(this.playRect.w, this.playRect.h) * 0.55;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (maxR / 3) * i, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Floating ambient bokeh motes
    for (const m of this.motes) {
      const mx = ((m.x + time * m.vx) % 1 + 1) % 1;
      const my = ((m.y + time * m.vy) % 1 + 1) % 1;
      ctx.beginPath();
      ctx.arc(mx * this.width, my * this.height, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(125, 211, 252, ${m.alpha})`;
      ctx.fill();
    }
  }

  private drawClusters(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const minPlay = Math.min(this.playRect.w, this.playRect.h);
    const isCompact = this.width < 680;

    for (const cluster of state.level.clusters) {
      const center = this.projectPoint(cluster.cx, cluster.cy);
      // Compute bounding radius around this cluster's actual projected nodes
      let maxNodeDist = minPlay * cluster.radius * 0.72;
      let minNodeY = center.y;
      for (const n of state.level.nodes) {
        if (n.clusterId !== cluster.id) continue;
        const pos = this.getNodePosition(n);
        const d = Math.hypot(pos.x - center.x, pos.y - center.y);
        if (d > maxNodeDist) maxNodeDist = d;
        if (pos.y < minNodeY) minNodeY = pos.y;
      }
      const haloR = maxNodeDist + this.getNodeRadius() + (isCompact ? 20 : 28);

      // Soft radial neighborhood aura
      const grad = ctx.createRadialGradient(
        center.x,
        center.y,
        haloR * 0.1,
        center.x,
        center.y,
        haloR * 1.18,
      );
      grad.addColorStop(0, cluster.glow);
      grad.addColorStop(0.68, cluster.glow.replace('0.35', '0.11'));
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(center.x, center.y, haloR * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed neighborhood perimeter
      const isResistant =
        Boolean(cluster.resistant) && !state.clearedClusters.has(cluster.id);
      const flash = state.resistanceFlashes.find((f) => f.clusterId === cluster.id);
      const flashStrength = flash ? flash.timer / flash.maxTimer : 0;

      ctx.save();
      if (isResistant) {
        // Echo Chamber Resistance pulsing magenta barrier ring!
        const pulse = 0.65 + Math.sin(state.time * 3.4) * 0.25;
        ctx.translate(center.x, center.y);
        ctx.rotate(state.time * 0.18);
        ctx.strokeStyle =
          flashStrength > 0
            ? `rgba(255, 92, 138, ${0.7 + flashStrength * 0.3})`
            : `rgba(244, 114, 182, ${pulse})`;
        ctx.lineWidth = flashStrength > 0 ? 3.5 : 2.2;
        ctx.setLineDash([10, 7]);
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = flashStrength > 0 ? 22 : 12;
        ctx.beginPath();
        ctx.arc(0, 0, haloR + (flashStrength > 0 ? Math.sin(flashStrength * 28) * 3 : 0), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = cluster.color;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(center.x, center.y, haloR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Cluster title pill above top-most node of cluster
      const labelY = Math.max(this.playRect.y + 8, minNodeY - this.getNodeRadius() - (isCompact ? 22 : 28));
      this.drawClusterHeader(ctx, cluster, center.x, labelY, isResistant, isCompact);
    }
  }

  private drawClusterHeader(
    ctx: CanvasRenderingContext2D,
    cluster: ClusterDef,
    cx: number,
    y: number,
    isResistant: boolean,
    isCompact: boolean,
  ): void {
    ctx.save();
    const fontSize = isCompact ? 11 : 13;
    ctx.font = `700 ${fontSize}px "Chakra Petch", sans-serif`;
    const text = isResistant ? `🛡 ${cluster.name.toUpperCase()}` : cluster.name.toUpperCase();
    const metrics = ctx.measureText(text);
    const padX = isCompact ? 8 : 11;
    const pillW = metrics.width + padX * 2;
    const pillH = isCompact ? 20 : 24;
    const x = Math.max(12, Math.min(this.width - pillW - 12, cx - pillW * 0.5));

    ctx.fillStyle = 'rgba(7, 14, 28, 0.84)';
    ctx.strokeStyle = isResistant ? 'rgba(244, 114, 182, 0.8)' : cluster.color;
    ctx.lineWidth = 1.2;
    this.roundRect(ctx, x, y - pillH * 0.5, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isResistant ? '#fda4af' : '#f1f5f9';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + pillW * 0.5, y + 0.5);
    ctx.restore();
  }

  private drawStrongEdges(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const clusterMap = new Map(state.level.clusters.map((c) => [c.id, c]));

    for (const edge of state.level.strongEdges) {
      const p1 = this.nodeScreenPos.get(edge.from);
      const p2 = this.nodeScreenPos.get(edge.to);
      if (!p1 || !p2) continue;
      const cluster = clusterMap.get(edge.clusterId);
      const color = cluster?.color ?? '#38bdf8';

      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    // Draw subtle trapped-lead bouncing pulses inside isolated clusters
    for (const opp of state.level.opportunities) {
      const srcNode = state.level.nodes.find((n) => n.id === opp.sourceNodeId);
      if (!srcNode) continue;
      // Check if this opportunity has escaped its home cluster
      const escaped = state.level.nodes.some(
        (n) =>
          n.clusterId !== srcNode.clusterId &&
          state.metrics.nodeOpportunities.get(n.id)?.has(opp.id),
      );
      if (escaped) continue;

      const clusterEdges = state.level.strongEdges.filter(
        (e) => e.clusterId === srcNode.clusterId,
      );
      for (let i = 0; i < Math.min(3, clusterEdges.length); i++) {
        const e = clusterEdges[i];
        const p1 = this.nodeScreenPos.get(e.from);
        const p2 = this.nodeScreenPos.get(e.to);
        if (!p1 || !p2) continue;
        const t = (state.time * 0.65 + i * 0.33) % 1;
        const px = p1.x + (p2.x - p1.x) * t;
        const py = p1.y + (p2.y - p1.y) * t;
        ctx.save();
        ctx.fillStyle = opp.color;
        ctx.shadowColor = opp.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  private drawEchoRings(ctx: CanvasRenderingContext2D, rings: EchoRing[]): void {
    for (const ring of rings) {
      if (ring.alpha <= 0.01) continue;
      ctx.save();
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = ring.alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawBridges(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const b of state.bridges) {
      const p1 = this.nodeScreenPos.get(b.from);
      const p2 = this.nodeScreenPos.get(b.to);
      if (!p1 || !p2) continue;
      const ctrl = this.getBridgeControlPoint(p1, p2);
      const isHovered = state.hoveredBridgeId === b.id;

      const primaryColor = b.isWarmIntro ? '#fbbf24' : '#e0f2fe';
      const glowColor = b.isWarmIntro ? '#f59e0b' : '#38bdf8';

      ctx.save();
      // Outer soft glow
      ctx.strokeStyle = isHovered ? '#fb7185' : glowColor;
      ctx.globalAlpha = isHovered ? 0.55 : 0.32;
      ctx.lineWidth = isHovered ? 10 : 8;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
      ctx.stroke();

      // Core dashed luminous weak-tie arc
      ctx.globalAlpha = 0.96;
      ctx.strokeStyle = isHovered ? '#fda4af' : primaryColor;
      ctx.lineWidth = isHovered ? 3.4 : 2.8;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -state.time * 28;
      ctx.shadowColor = isHovered ? '#fb7185' : glowColor;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Traveling spark bead along the bridge
      const t = (state.time * 0.45 + b.createdAt * 0.13) % 1;
      const sx = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
      const sy = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Midpoint badge (Warm Intro star or hover-to-remove X)
      const mt = 0.5;
      const mx = (1 - mt) * (1 - mt) * p1.x + 2 * (1 - mt) * mt * ctrl.x + mt * mt * p2.x;
      const my = (1 - mt) * (1 - mt) * p1.y + 2 * (1 - mt) * mt * ctrl.y + mt * mt * p2.y;

      if (isHovered) {
        ctx.fillStyle = 'rgba(136, 19, 55, 0.92)';
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mx, my, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 13px "Varela Round", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('×', mx, my + 0.5);
      } else if (b.isWarmIntro) {
        ctx.fillStyle = 'rgba(120, 53, 15, 0.92)';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = '700 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', mx, my + 0.5);
      }

      ctx.restore();
    }
  }

  private drawDragOrSelectPreview(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const sourceId = state.draggingFromNodeId ?? state.selectedNodeId;
    if (!sourceId || state.activeTool === 'bulletin' || state.activeTool === 'interview') return;
    const sourceNode = state.level.nodes.find((n) => n.id === sourceId);
    const p1 = this.nodeScreenPos.get(sourceId);
    if (!sourceNode || !p1) return;

    let targetPos = { x: state.pointerX, y: state.pointerY };
    let targetNode: NodeDef | null = null;
    if (state.hoveredNodeId && state.hoveredNodeId !== sourceId) {
      targetNode = state.level.nodes.find((n) => n.id === state.hoveredNodeId) ?? null;
      const hp = this.nodeScreenPos.get(state.hoveredNodeId);
      if (hp) targetPos = hp;
    }

    // Only draw preview line when actively dragging OR when hovering a target node while selected
    if (!state.draggingFromNodeId && !targetNode) return;

    let strokeColor = '#7dd3fc';
    if (targetNode) {
      if (targetNode.clusterId === sourceNode.clusterId) {
        strokeColor = '#fb7185';
      } else if (
        state.level.unlockedTools.includes('warm_intro') &&
        targetNode.hobby === sourceNode.hobby
      ) {
        strokeColor = '#fbbf24';
      } else {
        const tc = state.level.clusters.find((c) => c.id === targetNode!.clusterId);
        const sc = state.level.clusters.find((c) => c.id === sourceNode.clusterId);
        const blocked =
          (tc?.resistant && !state.clearedClusters.has(tc.id) && !state.interviewedNodes.has(targetNode.id)) ||
          (sc?.resistant && !state.clearedClusters.has(sc.id) && !state.interviewedNodes.has(sourceNode.id));
        strokeColor = blocked ? '#fb7185' : '#38bdf8';
      }
    }

    const ctrl = this.getBridgeControlPoint(p1, targetPos);
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 6]);
    ctx.lineDashOffset = -state.time * 32;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, targetPos.x, targetPos.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawCascadePackets(ctx: CanvasRenderingContext2D, state: RenderState): void {
    for (const pkt of state.cascadePackets) {
      if (pkt.delay > 0 || pkt.progress <= 0 || pkt.progress >= 1) continue;
      const p1 = this.nodeScreenPos.get(pkt.fromNodeId);
      const p2 = this.nodeScreenPos.get(pkt.toNodeId);
      if (!p1 || !p2) continue;

      let x: number;
      let y: number;
      if (pkt.isBridge) {
        const ctrl = this.getBridgeControlPoint(p1, p2);
        const t = pkt.progress;
        x = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * ctrl.x + t * t * p2.x;
        y = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * ctrl.y + t * t * p2.y;
      } else {
        x = p1.x + (p2.x - p1.x) * pkt.progress;
        y = p1.y + (p2.y - p1.y) * pkt.progress;
      }

      ctx.save();
      ctx.fillStyle = pkt.color;
      ctx.shadowColor = pkt.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(x, y, pkt.isBridge ? 6 : 4.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, pkt.isBridge ? 2.6 : 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawNodes(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const r = this.getNodeRadius();
    const isCompact = this.width < 680;
    const clusterMap = new Map(state.level.clusters.map((c) => [c.id, c]));
    const oppMap = new Map(state.level.opportunities.map((o) => [o.id, o]));
    const sourceNodeToOpp = new Map(state.level.opportunities.map((o) => [o.sourceNodeId, o]));

    const activeSourceId = state.draggingFromNodeId ?? state.selectedNodeId;
    const activeSourceNode = activeSourceId
      ? state.level.nodes.find((n) => n.id === activeSourceId) ?? null
      : null;

    const showHobbies =
      state.activeTool === 'warm_intro' ||
      state.level.unlockedTools.includes('warm_intro');

    for (const node of state.level.nodes) {
      const pos = this.getNodePosition(node);
      const cluster = clusterMap.get(node.clusterId)!;
      const isSelected = state.selectedNodeId === node.id || state.draggingFromNodeId === node.id;
      const isHovered = state.hoveredNodeId === node.id;
      const isTutorialTarget = state.tutorialHighlightIds.includes(node.id);
      const isBulletin = state.bulletinNodeIds.has(node.id);
      const isInterviewed = state.interviewedNodes.has(node.id);
      const sourceOpp = sourceNodeToOpp.get(node.id);

      const isWarmMatch =
        Boolean(activeSourceNode) &&
        activeSourceNode!.id !== node.id &&
        activeSourceNode!.clusterId !== node.clusterId &&
        activeSourceNode!.hobby === node.hobby &&
        state.level.unlockedTools.includes('warm_intro');

      ctx.save();

      // Tutorial beacon ring or Warm Intro match ring
      if (isTutorialTarget || isWarmMatch) {
        const pulse = 1 + Math.sin(state.time * 5) * 0.16;
        ctx.strokeStyle = isWarmMatch ? '#fbbf24' : '#ffffff';
        ctx.lineWidth = 2.4;
        ctx.shadowColor = isWarmMatch ? '#fbbf24' : '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, (r + 9) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Bulletin or Interview special halo
      if (isBulletin || isInterviewed) {
        ctx.strokeStyle = isBulletin ? '#a78bfa' : '#34d399';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Node outer glow
      ctx.shadowColor = isSelected ? '#ffffff' : cluster.color;
      ctx.shadowBlur = isSelected || isHovered ? 20 : 11;

      // Node body
      const fillGrad = ctx.createRadialGradient(
        pos.x - r * 0.3,
        pos.y - r * 0.3,
        2,
        pos.x,
        pos.y,
        r,
      );
      fillGrad.addColorStop(0, '#1e293b');
      fillGrad.addColorStop(1, '#0b1325');
      ctx.fillStyle = fillGrad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, isHovered || isSelected ? r + 2 : r, 0, Math.PI * 2);
      ctx.fill();

      // Node crisp glowing border
      ctx.strokeStyle = isSelected ? '#ffffff' : cluster.color;
      ctx.lineWidth = isSelected ? 3.2 : isHovered ? 2.8 : 2.1;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner glyph: opportunity source star, bulletin board, or hobby icon
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (isBulletin) {
        ctx.fillStyle = '#ddd6fe';
        ctx.font = `700 ${Math.round(r * 0.95)}px sans-serif`;
        ctx.fillText('⚑', pos.x, pos.y + 0.5);
      } else if (sourceOpp) {
        ctx.fillStyle = sourceOpp.color;
        ctx.font = `700 ${Math.round(r * 0.95)}px sans-serif`;
        ctx.fillText('✦', pos.x, pos.y + 0.5);
      } else if (showHobbies) {
        ctx.fillStyle = isWarmMatch ? '#fef08a' : '#e2e8f0';
        ctx.font = `${Math.round(r * 0.85)}px sans-serif`;
        ctx.fillText(node.hobbyIcon, pos.x, pos.y + 0.5);
      } else {
        ctx.fillStyle = cluster.color;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Opportunity badges orbiting the top-right perimeter of the node
      const reachedOpps = state.metrics.nodeOpportunities.get(node.id);
      if (reachedOpps && reachedOpps.size > 0) {
        const oppList = Array.from(reachedOpps);
        const startAngle = -Math.PI * 0.78;
        const step = 0.44;
        oppList.forEach((oppId, idx) => {
          const opp = oppMap.get(oppId);
          if (!opp) return;
          const angle = startAngle + idx * step;
          const ox = pos.x + Math.cos(angle) * (r + 3);
          const oy = pos.y + Math.sin(angle) * (r + 3);
          ctx.fillStyle = opp.color;
          ctx.strokeStyle = '#070d1c';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(ox, oy, 3.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      }

      // Node name label below node (with subtle dark backing for crisp contrast)
      if (!state.isTitleScreen) {
        const labelFont = isCompact ? 10.5 : 11.5;
        ctx.font = `600 ${labelFont}px "Varela Round", sans-serif`;
        const label = showHobbies && (isHovered || isSelected || isWarmMatch || state.activeTool === 'warm_intro')
          ? `${node.name} · ${node.hobby}`
          : node.name;
        const tw = ctx.measureText(label).width;
        const ly = pos.y + r + (isCompact ? 11 : 13);
        ctx.fillStyle = 'rgba(6, 12, 24, 0.78)';
        this.roundRect(ctx, pos.x - tw * 0.5 - 5, ly - 7.5, tw + 10, 15, 6);
        ctx.fill();

        ctx.fillStyle = isWarmMatch ? '#fef08a' : isSelected || isHovered ? '#ffffff' : '#cbd5e1';
        ctx.fillText(label, pos.x, ly + 0.5);
      }

      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}
