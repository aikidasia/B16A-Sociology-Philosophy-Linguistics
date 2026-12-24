import type { AttachmentTarget, PuzzleLevel } from './types';

interface Vec2 {
  x: number;
  y: number;
}

interface NodeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
}

export interface TreeCallbacks {
  onAttach: (target: AttachmentTarget) => void;
  onPickup: () => void;
}

export class SyntaxTreeCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: TreeCallbacks;

  private level: PuzzleLevel | null = null;
  private attachedTo: AttachmentTarget | null = null;
  private goalTarget: AttachmentTarget | null = null;
  private highlightSocket: AttachmentTarget | null = null;
  private interactive = true;

  // Layout coordinates (in CSS pixels)
  private width = 600;
  private height = 420;
  private dpr = 1;

  // Key node centers
  private posS: Vec2 = { x: 300, y: 44 };
  private posSubjNP: Vec2 = { x: 130, y: 122 };
  private posVP: Vec2 = { x: 390, y: 122 };
  private posV: Vec2 = { x: 255, y: 214 };
  private posObjNP: Vec2 = { x: 430, y: 214 };
  private posObjRC: Vec2 = { x: 430, y: 292 };

  // Drop socket hitboxes
  private vpSocketRect: NodeRect = { x: 0, y: 0, w: 0, h: 0 };
  private npSocketRect: NodeRect = { x: 0, y: 0, w: 0, h: 0 };

  // Modifier branch card state
  private modHomePos: Vec2 = { x: 300, y: 360 };
  private modPos: Vec2 = { x: 300, y: 360 };
  private modTargetPos: Vec2 = { x: 300, y: 360 };
  private modSize: Vec2 = { x: 200, y: 54 };

  // Drag / select state
  private dragging = false;
  private selected = false;
  private dragOffset: Vec2 = { x: 0, y: 0 };
  private hoverTarget: AttachmentTarget | null = null;
  private activePointerId: number | null = null;

  // Animation clocks & particles
  private time = 0;
  private snapPulse = 0;
  private particles: Particle[] = [];

  constructor(canvas: HTMLCanvasElement, callbacks: TreeCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for SyntaxTreeCanvas');
    }
    this.ctx = ctx;
    this.callbacks = callbacks;
    this.bindEvents();
  }

  setLevel(level: PuzzleLevel, attachedTo: AttachmentTarget | null, goalTarget: AttachmentTarget | null): void {
    this.level = level;
    this.attachedTo = attachedTo;
    this.goalTarget = goalTarget;
    this.dragging = false;
    this.selected = false;
    this.hoverTarget = null;
    this.computeLayout();
    this.syncModifierTarget(true);
  }

  setAttachment(target: AttachmentTarget | null, burst = false): void {
    this.attachedTo = target;
    this.selected = false;
    this.hoverTarget = null;
    this.syncModifierTarget(false);
    if (target) {
      this.snapPulse = 1.0;
      if (burst) {
        const anchor = target === 'VP' ? this.posVP : this.posObjNP;
        this.spawnCelebration(anchor.x, anchor.y);
      }
    }
  }

  setGoalTarget(goalTarget: AttachmentTarget | null): void {
    this.goalTarget = goalTarget;
  }

  setHighlightSocket(target: AttachmentTarget | null): void {
    this.highlightSocket = target;
  }

  setInteractive(enabled: boolean): void {
    this.interactive = enabled;
    if (!enabled) {
      this.dragging = false;
      this.selected = false;
      this.hoverTarget = null;
    }
  }

  spawnCelebration(cx?: number, cy?: number): void {
    const x = cx ?? this.modPos.x;
    const y = cy ?? this.modPos.y;
    const colors = ['#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6'];
    for (let i = 0; i < 24; i++) {
      const angle = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.3;
      const speed = 75 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        size: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
      });
    }
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.floor(rect.width);
    this.height = Math.floor(rect.height);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.computeLayout();
    this.syncModifierTarget(true);
  }

  private computeLayout(): void {
    const w = this.width;
    const h = this.height;
    const compact = w < 440 || h < 320;

    this.posS = { x: w * 0.44, y: Math.max(28, h * 0.11) };
    this.posSubjNP = { x: w * 0.17, y: h * 0.31 };
    this.posVP = { x: w * 0.56, y: h * 0.31 };
    this.posV = { x: w * 0.24, y: h * 0.57 };
    this.posObjNP = { x: w * 0.54, y: h * 0.57 };
    this.posObjRC = { x: w * 0.54, y: h * 0.74 };

    const modW = Math.min(compact ? 168 : 210, w * 0.42);
    const modH = compact ? 44 : 50;
    this.modSize = { x: modW, y: modH };
    this.modHomePos = { x: w * 0.5, y: h - modH * 0.5 - (compact ? 12 : 18) };

    const sockW = compact ? 112 : 136;
    const sockH = compact ? 50 : 58;
    this.vpSocketRect = {
      x: this.posVP.x - sockW / 2,
      y: this.posVP.y - sockH / 2,
      w: sockW,
      h: sockH,
    };
    this.npSocketRect = {
      x: this.posObjNP.x - sockW / 2,
      y: this.posObjNP.y - sockH / 2,
      w: sockW,
      h: sockH,
    };
  }

  private syncModifierTarget(immediate: boolean): void {
    const w = this.width;
    const h = this.height;
    if (this.attachedTo === 'VP') {
      // Clean ternary right branch from VP without crossing V or Object NP
      const rightX = Math.min(w - this.modSize.x * 0.54, Math.max(this.posObjNP.x + this.modSize.x * 0.62, w * 0.81));
      this.modTargetPos = {
        x: rightX,
        y: h * 0.57,
      };
      // On narrow mobile portrait, tuck cleanly below right of VP
      if (rightX - this.posObjNP.x < this.modSize.x * 0.5 + 52) {
        this.modTargetPos = {
          x: Math.min(w - this.modSize.x * 0.54, w * 0.76),
          y: h * 0.80,
        };
      }
    } else if (this.attachedTo === 'NP') {
      // Attach directly beneath Object NP (or RC)
      const baseY = this.level?.objectHasRC ? h * 0.88 : h * 0.81;
      this.modTargetPos = {
        x: Math.min(w - this.modSize.x * 0.54, Math.max(this.modSize.x * 0.54, this.posObjNP.x + w * 0.08)),
        y: Math.min(h - this.modSize.y * 0.58, baseY),
      };
    } else {
      this.modTargetPos = { ...this.modHomePos };
    }

    if (immediate) {
      this.modPos = { ...this.modTargetPos };
    }
  }

  private getCanvasPoint(e: PointerEvent): Vec2 {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private hitRect(pt: Vec2, r: NodeRect, pad = 12): boolean {
    return pt.x >= r.x - pad && pt.x <= r.x + r.w + pad && pt.y >= r.y - pad && pt.y <= r.y + r.h + pad;
  }

  private hitModifier(pt: Vec2): boolean {
    const hw = this.modSize.x / 2 + 12;
    const hh = this.modSize.y / 2 + 12;
    return (
      pt.x >= this.modPos.x - hw &&
      pt.x <= this.modPos.x + hw &&
      pt.y >= this.modPos.y - hh &&
      pt.y <= this.modPos.y + hh
    );
  }

  private detectSocketTarget(pt: Vec2): AttachmentTarget | null {
    const dVP = Math.hypot(pt.x - this.posVP.x, pt.y - this.posVP.y);
    const dNP = Math.hypot(pt.x - this.posObjNP.x, pt.y - this.posObjNP.y);
    const radius = Math.max(66, Math.min(105, this.width * 0.17));
    if (dVP < radius && dVP <= dNP) return 'VP';
    if (dNP < radius && dNP < dVP) return 'NP';
    if (this.hitRect(pt, this.vpSocketRect, 14)) return 'VP';
    if (this.hitRect(pt, this.npSocketRect, 14)) return 'NP';
    return null;
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.interactive || !this.level) return;
      const pt = this.getCanvasPoint(e);

      // 1. Direct tap on VP or NP socket attaches immediately! (Super friendly on phone & desktop)
      if (!this.hitModifier(pt)) {
        const directTarget = this.detectSocketTarget(pt);
        if (directTarget) {
          this.selected = false;
          this.callbacks.onAttach(directTarget);
          return;
        }
      }

      // 2. Grab modifier branch to drag (or click to toggle selection)
      if (this.hitModifier(pt)) {
        this.dragging = true;
        this.selected = true;
        this.activePointerId = e.pointerId;
        this.dragOffset = { x: pt.x - this.modPos.x, y: pt.y - this.modPos.y };
        this.canvas.setPointerCapture(e.pointerId);
        this.callbacks.onPickup();
        this.canvas.style.cursor = 'grabbing';
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.interactive || !this.level) return;
      const pt = this.getCanvasPoint(e);

      if (this.dragging && this.activePointerId === e.pointerId) {
        this.modPos.x = Math.max(this.modSize.x * 0.4, Math.min(this.width - this.modSize.x * 0.4, pt.x - this.dragOffset.x));
        this.modPos.y = Math.max(this.modSize.y * 0.5, Math.min(this.height - this.modSize.y * 0.5, pt.y - this.dragOffset.y));
        this.hoverTarget = this.detectSocketTarget(this.modPos);
      } else {
        const overMod = this.hitModifier(pt);
        const overSock = this.detectSocketTarget(pt);
        this.hoverTarget = overSock;
        this.canvas.style.cursor = overMod ? 'grab' : overSock ? 'pointer' : 'default';
      }
    });

    const endDrag = (e: PointerEvent) => {
      if (!this.dragging || this.activePointerId !== e.pointerId) return;
      this.dragging = false;
      this.activePointerId = null;
      this.canvas.style.cursor = 'default';
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }

      const dropTarget = this.detectSocketTarget(this.modPos);
      if (dropTarget) {
        this.selected = false;
        this.callbacks.onAttach(dropTarget);
      } else {
        // Return smoothly to current attachment or dock
        this.syncModifierTarget(false);
      }
      this.hoverTarget = null;
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  update(dt: number): void {
    this.time += dt;
    if (this.snapPulse > 0) {
      this.snapPulse = Math.max(0, this.snapPulse - dt * 2.4);
    }

    if (!this.dragging) {
      const lerp = 1 - Math.exp(-14 * dt);
      this.modPos.x += (this.modTargetPos.x - this.modPos.x) * lerp;
      this.modPos.y += (this.modTargetPos.y - this.modPos.y) * lerp;
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 280 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }
  }

  render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const w = this.width;
    const h = this.height;
    const compact = w < 440 || h < 320;

    // 1. Warm Drafting Notebook Background
    ctx.fillStyle = '#FDFBF7';
    ctx.fillRect(0, 0, w, h);

    // Subtle blueprint grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    const step = 24;
    ctx.beginPath();
    for (let x = step; x < w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = step; y < h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    if (!this.level) {
      ctx.restore();
      return;
    }

    const lvl = this.level;

    // 2. Draw Truss / Bezier Tree Branches
    this.drawBranch(ctx, this.posS, this.posSubjNP, '#64748B', 3, false);
    this.drawBranch(ctx, this.posS, this.posVP, '#0D9488', 3.5, false);
    this.drawBranch(ctx, this.posVP, this.posV, '#0F766E', 3, false);
    this.drawBranch(ctx, this.posVP, this.posObjNP, '#2563EB', 3.5, false);

    if (lvl.objectHasRC) {
      this.drawBranch(ctx, this.posObjNP, this.posObjRC, '#DB2777', 2.8, false);
    }

    // 3. Draw Active or Preview Modifier Branch
    const previewTarget = this.dragging ? this.hoverTarget : this.attachedTo;
    if (previewTarget) {
      const from =
        previewTarget === 'VP'
          ? this.posVP
          : lvl.objectHasRC
            ? this.posObjRC
            : this.posObjNP;
      const color = previewTarget === 'VP' ? '#0D9488' : '#2563EB';
      this.drawBranch(ctx, from, this.modPos, color, 4, this.dragging);

      // Animated pulse dot traveling along the attached branch
      if (!this.dragging && this.attachedTo) {
        const t = (this.time * 0.85) % 1;
        const dot = this.evalBezier(from, this.modPos, t);
        ctx.save();
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Draw Drop Target Halos on VP and Object NP
    const showHints = this.dragging || this.selected || this.attachedTo === null || this.highlightSocket !== null;
    if (showHints) {
      this.drawSocketHalo(
        ctx,
        this.posVP,
        '#0D9488',
        'Attach to VP (Action)',
        this.hoverTarget === 'VP' || this.highlightSocket === 'VP',
        this.attachedTo === 'VP',
        compact,
      );
      this.drawSocketHalo(
        ctx,
        this.posObjNP,
        '#2563EB',
        lvl.objectHasRC ? 'Attach to NP / RC' : 'Attach to NP (Thing)',
        this.hoverTarget === 'NP' || this.highlightSocket === 'NP',
        this.attachedTo === 'NP',
        compact,
      );
    }

    // 5. Draw Syntax Tree Nodes
    this.drawNodePill(ctx, this.posS, 'S', 'Sentence', '#4338CA', '#EEF2FF', false, compact);
    this.drawNodePill(ctx, this.posSubjNP, 'NP', lvl.subjectNP, '#3B82F6', '#EFF6FF', false, compact);
    this.drawNodePill(
      ctx,
      this.posVP,
      'VP',
      'Verb Phrase',
      '#0D9488',
      '#F0FDFA',
      this.attachedTo === 'VP' || this.hoverTarget === 'VP',
      compact,
    );
    this.drawNodePill(ctx, this.posV, 'V', lvl.verb, '#0F766E', '#CCFBF1', false, compact);
    this.drawNodePill(
      ctx,
      this.posObjNP,
      'NP',
      lvl.objectNP,
      '#2563EB',
      '#DBEAFE',
      this.attachedTo === 'NP' || this.hoverTarget === 'NP',
      compact,
    );

    if (lvl.objectHasRC && lvl.objectRC) {
      this.drawNodePill(
        ctx,
        this.posObjRC,
        'RC',
        lvl.objectRC,
        '#DB2777',
        '#FCE7F3',
        this.attachedTo === 'NP',
        compact,
      );
    }

    // 6. Draw Dock Prompt if Unattached
    if (!this.attachedTo && !this.dragging) {
      ctx.save();
      ctx.font = `700 ${compact ? 11 : 12}px "Varela Round", sans-serif`;
      ctx.fillStyle = '#92400E';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Drag this branch onto VP or NP — or tap a glowing node!',
        this.modHomePos.x,
        this.modHomePos.y - this.modSize.y * 0.5 - 10,
      );
      ctx.restore();
    }

    // 7. Draw Draggable Modifier Branch Card
    this.drawModifierCard(ctx, lvl, compact);

    // 8. Draw Celebration Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }

    ctx.restore();
  }

  private evalBezier(a: Vec2, b: Vec2, t: number): Vec2 {
    const midY = (a.y + b.y) * 0.5;
    const c1 = { x: a.x, y: midY };
    const c2 = { x: b.x, y: midY };
    const mt = 1 - t;
    return {
      x: mt * mt * mt * a.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * b.x,
      y: mt * mt * mt * a.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * b.y,
    };
  }

  private drawBranch(
    ctx: CanvasRenderingContext2D,
    from: Vec2,
    to: Vec2,
    color: string,
    lineWidth: number,
    dashed: boolean,
  ): void {
    const midY = (from.y + to.y) * 0.5;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    if (dashed) {
      ctx.setLineDash([8, 6]);
    }
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.bezierCurveTo(from.x, midY, to.x, midY, to.x, to.y);
    ctx.stroke();

    // Truss joint pins
    ctx.setLineDash([]);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(from.x, from.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawSocketHalo(
    ctx: CanvasRenderingContext2D,
    pos: Vec2,
    color: string,
    _label: string,
    active: boolean,
    attached: boolean,
    compact: boolean,
  ): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);
    const rx = (compact ? 58 : 70) + (active ? 6 : pulse * 4);
    const ry = (compact ? 29 : 34) + (active ? 4 : pulse * 3);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = active ? 0.95 : attached ? 0.45 : 0.45 + pulse * 0.35;
    ctx.lineWidth = active ? 3 : 2;
    ctx.setLineDash(active ? [] : [6, 5]);
    this.roundRectPath(ctx, pos.x - rx, pos.y - ry, rx * 2, ry * 2, 18);
    ctx.stroke();

    if (active) {
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.12;
      ctx.fill();
    }
    ctx.restore();
  }

  private drawNodePill(
    ctx: CanvasRenderingContext2D,
    pos: Vec2,
    tag: string,
    text: string,
    strokeColor: string,
    fillColor: string,
    emphasized: boolean,
    compact: boolean,
  ): void {
    ctx.save();
    const tagFont = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
    const bodyFont = `700 ${compact ? 12 : 14}px "Varela Round", sans-serif`;

    ctx.font = bodyFont;
    const textW = ctx.measureText(text).width;
    const padX = compact ? 14 : 18;
    const w = Math.max(compact ? 84 : 104, textW + padX * 2 + 28);
    const h = compact ? 38 : 44;

    const scale = emphasized && this.snapPulse > 0 ? 1 + this.snapPulse * 0.08 : 1;
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.10)';
    this.roundRectPath(ctx, -w / 2, -h / 2 + 3, w, h, 14);
    ctx.fill();

    // Pill body
    ctx.fillStyle = fillColor;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = emphasized ? 3 : 2;
    this.roundRectPath(ctx, -w / 2, -h / 2, w, h, 14);
    ctx.fill();
    ctx.stroke();

    // Tag badge on left
    const badgeW = tag.length > 2 ? 32 : 28;
    const badgeH = h - 10;
    ctx.fillStyle = strokeColor;
    this.roundRectPath(ctx, -w / 2 + 5, -badgeH / 2, badgeW, badgeH, 9);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = tagFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, -w / 2 + 5 + badgeW / 2, 1);

    // Node label text
    ctx.fillStyle = '#0F172A';
    ctx.font = bodyFont;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, badgeW / 2 + 2, 1);

    ctx.restore();
  }

  private drawModifierCard(ctx: CanvasRenderingContext2D, lvl: PuzzleLevel, compact: boolean): void {
    const w = this.modSize.x;
    const h = this.modSize.y;
    const hoverLift = this.dragging ? -4 : Math.sin(this.time * 3.2) * (this.attachedTo ? 0 : 2.5);
    const scale = this.dragging ? 1.06 : 1 + this.snapPulse * 0.07;

    ctx.save();
    ctx.translate(this.modPos.x, this.modPos.y + hoverLift);
    ctx.scale(scale, scale);

    // Drop shadow
    ctx.fillStyle = this.dragging ? 'rgba(217, 119, 6, 0.28)' : 'rgba(15, 23, 42, 0.16)';
    this.roundRectPath(ctx, -w / 2, -h / 2 + (this.dragging ? 8 : 4), w, h, 16);
    ctx.fill();

    // Warm Amber card fill
    const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, '#FEF3C7');
    grad.addColorStop(1, '#FDE68A');
    ctx.fillStyle = grad;
    ctx.strokeStyle = this.selected || this.dragging ? '#B45309' : '#D97706';
    ctx.lineWidth = this.selected || this.dragging ? 3.5 : 2.5;
    this.roundRectPath(ctx, -w / 2, -h / 2, w, h, 16);
    ctx.fill();
    ctx.stroke();

    // Tag pill
    const tag = lvl.modifierTag;
    ctx.fillStyle = '#D97706';
    this.roundRectPath(ctx, -w / 2 + 8, -h / 2 + 9, 32, h - 18, 9);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${compact ? 11 : 12}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tag, -w / 2 + 24, 1);

    // Modifier phrase text
    ctx.fillStyle = '#78350F';
    ctx.font = `700 ${compact ? 13 : 15}px "Varela Round", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`"${lvl.modifierText}"`, 14, 1);

    // Grip dots on right
    ctx.fillStyle = 'rgba(180, 83, 9, 0.45)';
    for (let row = -1; row <= 1; row++) {
      ctx.beginPath();
      ctx.arc(w / 2 - 12, row * 7, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private roundRectPath(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}
