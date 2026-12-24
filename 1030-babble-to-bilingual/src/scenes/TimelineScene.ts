import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { PHASES, WORLD_WIDTH } from '../data/curriculum';
import { PhaseDefinition, PhaseId, SpeechMilestone } from '../types';

interface BubbleVisual {
  milestone: SpeechMilestone;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  wave1: Phaser.GameObjects.Arc;
  wave2: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  tagText: Phaser.GameObjects.Text;
  baseX: number;
  baseY: number;
  phaseOffset: number;
  completed: boolean;
  unlocked: boolean;
}

interface ChildVisual {
  phase: PhaseDefinition;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  plaque: Phaser.GameObjects.Container;
  baseScale: number;
  baseY: number;
}

interface DustMote {
  dot: Phaser.GameObjects.Arc;
  speedX: number;
  speedY: number;
  alphaPhase: number;
}

export class TimelineScene extends Phaser.Scene {
  private bus!: EventEmitter;
  private bgTile!: Phaser.GameObjects.TileSprite;
  private timelineGfx!: Phaser.GameObjects.Graphics;
  private childVisuals: Map<PhaseId, ChildVisual> = new Map();
  private bubbles: Map<string, BubbleVisual> = new Map();
  private milestoneNodes: Map<string, Phaser.GameObjects.Container> = new Map();
  private dustMotes: DustMote[] = [];

  private completedSet: Set<string> = new Set();
  private unlockedPhase: PhaseId = 1;
  private currentPhase: PhaseId = 1;
  private isPlaying = false;
  private modalOpen = false;
  private inSweetSpot = true;

  private isDragging = false;
  private dragStartX = 0;
  private camStartX = 0;
  private dragMoved = false;
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private elapsed = 0;
  private floorY = 560;
  private worldHeight = 720;
  private camTween?: Phaser.Tweens.Tween;

  constructor() {
    super('TimelineScene');
  }

  init(data?: { bus?: EventEmitter }): void {
    if (data?.bus) {
      this.bus = data.bus;
    }
    this.isDragging = false;
    this.dragMoved = false;
    this.elapsed = 0;
    this.childVisuals.clear();
    this.bubbles.clear();
    this.milestoneNodes.clear();
    this.dustMotes = [];
  }

  preload(): void {
    this.load.image('nursery_bg', 'assets/backgrounds/nursery_panorama.png');
    this.load.image('child_phase1', 'assets/sprites/child_phase1.png');
    this.load.image('child_phase2', 'assets/sprites/child_phase2.png');
    this.load.image('child_phase3', 'assets/sprites/child_phase3.png');
    this.load.image('child_phase4', 'assets/sprites/child_phase4.png');
  }

  create(): void {
    this.worldHeight = 720;
    this.floorY = 545;

    // Seamless horizontally-tiling nursery background
    this.bgTile = this.add.tileSprite(0, 0, WORLD_WIDTH + 600, this.worldHeight, 'nursery_bg');
    this.bgTile.setOrigin(0, 0);
    this.bgTile.setDepth(0);

    // Subtle warm sunlit overlay strip near bottom floor for timeline legibility
    this.timelineGfx = this.add.graphics();
    this.timelineGfx.setDepth(5);

    this.createDustMotes();
    this.createZonesAndChildren();
    this.createSpeechBubbles();
    this.drawTimelinePath();

    // Camera setup
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, this.worldHeight);
    this.cameras.main.setBackgroundColor('#f5e6cf');

    // Keyboard controls
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    }

    // Pointer drag-to-pan
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.modalOpen) return;
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStartX = pointer.x;
      this.camStartX = this.cameras.main.scrollX;
      if (this.camTween) {
        this.camTween.stop();
        this.camTween = undefined;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging || !pointer.isDown || this.modalOpen) return;
      const dx = pointer.x - this.dragStartX;
      if (Math.abs(dx) > 6) {
        this.dragMoved = true;
      }
      const zoom = this.cameras.main.zoom || 1;
      const maxScroll = Math.max(0, WORLD_WIDTH - this.scale.width / zoom);
      this.cameras.main.scrollX = Phaser.Math.Clamp(this.camStartX - dx / zoom, 0, maxScroll);
      this.syncActivePhaseFromCamera();
    });

    this.input.on('pointerup', () => {
      this.isDragging = false;
    });

    // Mouse wheel horizontal pan
    this.input.on('wheel', (_pointer: Phaser.Input.Pointer, _go: Phaser.GameObjects.GameObject[], _dx: number, dy: number) => {
      if (this.modalOpen || !this.isPlaying) return;
      this.panBy(dy * 0.65);
    });

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    // Center gently on Phase 1 initially
    this.focusPhase(1, false);
    this.bus?.emit('scene:ready', this);
  }

  private createDustMotes(): void {
    for (let i = 0; i < 28; i++) {
      const x = Phaser.Math.Between(60, WORLD_WIDTH - 60);
      const y = Phaser.Math.Between(70, this.floorY - 80);
      const r = Phaser.Math.FloatBetween(2.2, 4.8);
      const dot = this.add.circle(x, y, r, 0xfff3c4, 0.45).setDepth(3);
      this.dustMotes.push({
        dot,
        speedX: Phaser.Math.FloatBetween(4, 11),
        speedY: Phaser.Math.FloatBetween(-5, 5),
        alphaPhase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }
  }

  private createZonesAndChildren(): void {
    const targetHeights: Record<PhaseId, number> = {
      1: 215,
      2: 230,
      3: 245,
      4: 260,
    };

    for (const phase of PHASES) {
      const shadow = this.add.ellipse(phase.worldX, this.floorY + 2, 130, 26, 0x5a3e2b, 0.22);
      shadow.setDepth(8);

      const sprite = this.add.image(phase.worldX, this.floorY + 6, phase.spriteKey);
      sprite.setOrigin(0.5, 0.94);
      const texHeight = sprite.height || 512;
      const baseScale = targetHeights[phase.id] / texHeight;
      sprite.setScale(baseScale);
      sprite.setDepth(12);

      // Interactive tap on Maya gives a happy bounce!
      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerup', () => {
        if (this.dragMoved || this.modalOpen || !this.isPlaying) return;
        this.bounceChild(phase.id);
        this.bus?.emit('child:tapped', phase.id);
      });

      // Warm age plaque below Maya along the timeline ribbon
      const plaque = this.add.container(phase.worldX, this.floorY + 58).setDepth(14);
      const pBg = this.add.graphics();
      pBg.fillStyle(0xfff8ee, 0.96);
      pBg.lineStyle(3, 0x5a3e2b, 1);
      pBg.fillRoundedRect(-118, -28, 236, 56, 16);
      pBg.strokeRoundedRect(-118, -28, 236, 56, 16);

      // Colored left accent dot
      pBg.fillStyle(phase.accentColor, 1);
      pBg.fillCircle(-96, 0, 10);

      const ageTxt = this.add.text(-76, -15, `Phase ${phase.id} • ${phase.shortAge}`, {
        fontFamily: 'LilitaOne, VarelaRound, sans-serif',
        fontSize: '16px',
        color: '#3c2a1e',
      });
      const nameTxt = this.add.text(-76, 4, phase.zoneName, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '12px',
        color: '#6a5040',
      });

      plaque.add([pBg, ageTxt, nameTxt]);

      this.childVisuals.set(phase.id, {
        phase,
        sprite,
        shadow,
        plaque,
        baseScale,
        baseY: this.floorY + 6,
      });
    }
  }

  private createSpeechBubbles(): void {
    let idx = 0;
    for (const phase of PHASES) {
      for (const m of phase.milestones) {
        const bx = phase.worldX + m.offsetX;
        const by = this.floorY + m.offsetY;

        const container = this.add.container(bx, by).setDepth(20);

        const borderColor =
          m.languageTag === 'EN' ? 0xd96b43 : m.languageTag === 'ES' ? 0x4a90b8 : 0x5b8c6a;

        // Animated sound-wave rings behind the bubble
        const wave1 = this.add.circle(0, 0, 44, borderColor, 0).setStrokeStyle(3, borderColor, 0.55);
        const wave2 = this.add.circle(0, 0, 56, borderColor, 0).setStrokeStyle(2.5, borderColor, 0.35);

        const bg = this.add.graphics();
        this.drawBubbleShape(bg, borderColor, false);

        const tagText = this.add
          .text(0, -16, `${m.ageLabel} • ${m.languageTag}`, {
            fontFamily: 'VarelaRound, sans-serif',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#6a5040',
          })
          .setOrigin(0.5);

        const label = this.add
          .text(0, 4, m.shortLabel, {
            fontFamily: 'LilitaOne, VarelaRound, sans-serif',
            fontSize: '19px',
            color: '#3c2a1e',
          })
          .setOrigin(0.5);

        container.add([wave2, wave1, bg, tagText, label]);
        container.setSize(166, 72);
        container.setInteractive({ useHandCursor: true });

        container.on('pointerover', () => {
          if (this.modalOpen || !this.isPlaying) return;
          this.tweens.add({
            targets: container,
            scaleX: 1.08,
            scaleY: 1.08,
            duration: 140,
            ease: 'Back.easeOut',
          });
        });

        container.on('pointerout', () => {
          this.tweens.add({
            targets: container,
            scaleX: 1,
            scaleY: 1,
            duration: 140,
            ease: 'Sine.easeOut',
          });
        });

        container.on('pointerup', () => {
          if (this.dragMoved || this.modalOpen || !this.isPlaying) return;
          const b = this.bubbles.get(m.id);
          if (!b || !b.unlocked) {
            this.bus?.emit('bubble:locked', m);
            return;
          }
          this.playBubblePopFx(container.x, container.y, borderColor);
          this.bounceChild(phase.id);
          this.bus?.emit('bubble:selected', m);
        });

        this.bubbles.set(m.id, {
          milestone: m,
          container,
          bg,
          wave1,
          wave2,
          label,
          tagText,
          baseX: bx,
          baseY: by,
          phaseOffset: idx * 1.15,
          completed: false,
          unlocked: phase.id === 1,
        });

        // Milestone node on the timeline ribbon below
        const nodeX = phase.worldX + (m.offsetX * 0.55);
        const nodeY = this.floorY + 18;
        const nodeContainer = this.add.container(nodeX, nodeY).setDepth(11);
        const nodeCircle = this.add.circle(0, 0, 11, 0xfff8ee, 1).setStrokeStyle(3, borderColor, 1);
        const nodeStar = this.add
          .text(0, 0, '•', {
            fontFamily: 'LilitaOne, sans-serif',
            fontSize: '14px',
            color: '#5a3e2b',
          })
          .setOrigin(0.5);
        nodeContainer.add([nodeCircle, nodeStar]);
        this.milestoneNodes.set(m.id, nodeContainer);

        idx++;
      }
    }
  }

  private drawBubbleShape(g: Phaser.GameObjects.Graphics, borderColor: number, completed: boolean): void {
    g.clear();
    const fill = completed ? 0xe6f6ea : 0xfffdf8;
    const stroke = completed ? 0x416d4f : borderColor;

    // Soft drop shadow
    g.fillStyle(0x3c2a1e, 0.14);
    g.fillRoundedRect(-80, -30, 160, 64, 24);

    // Bubble body
    g.fillStyle(fill, 0.98);
    g.lineStyle(3.5, stroke, 1);
    g.fillRoundedRect(-82, -34, 164, 64, 24);
    g.strokeRoundedRect(-82, -34, 164, 64, 24);

    // Speech pointer tail
    g.fillStyle(fill, 0.98);
    g.fillTriangle(-10, 29, 10, 29, 0, 41);
    g.lineStyle(3, stroke, 1);
    g.lineBetween(-10, 30, 0, 41);
    g.lineBetween(10, 30, 0, 41);
  }

  private drawTimelinePath(): void {
    this.timelineGfx.clear();

    // Soft warm translucent floor runner strip
    this.timelineGfx.fillStyle(0xfff5e4, 0.72);
    this.timelineGfx.fillRect(0, this.floorY + 2, WORLD_WIDTH, 110);

    // Winding timeline ribbon connecting the 4 developmental zones
    this.timelineGfx.lineStyle(10, 0xe8cfb0, 1);
    this.timelineGfx.lineBetween(140, this.floorY + 18, WORLD_WIDTH - 140, this.floorY + 18);

    // Progress ribbon fill up to unlocked phase
    const unlockedZone = PHASES.find((p) => p.id === this.unlockedPhase) ?? PHASES[0];
    const progressEndX = Math.min(WORLD_WIDTH - 140, unlockedZone.worldX + 200);
    this.timelineGfx.lineStyle(10, 0x5b8c6a, 0.85);
    this.timelineGfx.lineBetween(140, this.floorY + 18, progressEndX, this.floorY + 18);

    // Dashed storybook stitch line
    this.timelineGfx.lineStyle(2, 0xfff8ee, 0.85);
    for (let x = 160; x < WORLD_WIDTH - 160; x += 26) {
      this.timelineGfx.lineBetween(x, this.floorY + 18, x + 12, this.floorY + 18);
    }
  }

  public syncProgress(
    completedIds: string[],
    unlockedPhase: PhaseId,
    inSweetSpot: boolean,
  ): void {
    this.completedSet = new Set(completedIds);
    this.unlockedPhase = unlockedPhase;
    this.inSweetSpot = inSweetSpot;

    for (const b of this.bubbles.values()) {
      const done = this.completedSet.has(b.milestone.id);
      const unlocked = b.milestone.phaseId <= this.unlockedPhase;
      b.completed = done;
      b.unlocked = unlocked;

      const borderColor =
        b.milestone.languageTag === 'EN'
          ? 0xd96b43
          : b.milestone.languageTag === 'ES'
            ? 0x4a90b8
            : 0x5b8c6a;

      this.drawBubbleShape(b.bg, borderColor, done);
      b.label.setText(done ? `✓ ${b.milestone.shortLabel}` : b.milestone.shortLabel);
      b.label.setColor(done ? '#416d4f' : '#3c2a1e');
      b.container.setAlpha(unlocked ? 1 : 0.42);
      b.wave1.setVisible(unlocked && !done);
      b.wave2.setVisible(unlocked && !done);

      const node = this.milestoneNodes.get(b.milestone.id);
      if (node) {
        const circle = node.getAt(0) as Phaser.GameObjects.Arc;
        const star = node.getAt(1) as Phaser.GameObjects.Text;
        if (done) {
          circle.setFillStyle(0xf5b942, 1);
          circle.setStrokeStyle(3, 0x5a3e2b, 1);
          star.setText('★');
          star.setColor('#3c2a1e');
        } else if (unlocked) {
          circle.setFillStyle(0xfff8ee, 1);
          circle.setStrokeStyle(3, borderColor, 1);
          star.setText('•');
        } else {
          circle.setFillStyle(0xe8d9c5, 1);
          circle.setStrokeStyle(2, 0x9c826b, 1);
          star.setText('');
        }
      }
    }

    // Dim locked children gently so the active phase pops clearly
    for (const [phaseId, cv] of this.childVisuals.entries()) {
      const unlocked = phaseId <= this.unlockedPhase;
      cv.sprite.setAlpha(unlocked ? 1 : 0.62);
      cv.plaque.setAlpha(unlocked ? 1 : 0.68);
    }

    this.drawTimelinePath();
  }

  public setPlaying(playing: boolean): void {
    this.isPlaying = playing;
  }

  public setModalOpen(open: boolean): void {
    this.modalOpen = open;
    if (open) {
      this.isDragging = false;
    }
  }

  public focusPhase(phaseId: PhaseId, animate = true): void {
    const phase = PHASES.find((p) => p.id === phaseId);
    if (!phase) return;
    this.currentPhase = phaseId;

    const cam = this.cameras.main;
    const zoom = cam.zoom || 1;
    const visibleW = this.scale.width / zoom;
    const maxScroll = Math.max(0, WORLD_WIDTH - visibleW);
    const targetX = Phaser.Math.Clamp(phase.worldX - visibleW * 0.5, 0, maxScroll);

    if (this.camTween) {
      this.camTween.stop();
      this.camTween = undefined;
    }

    if (animate) {
      this.camTween = this.tweens.add({
        targets: cam,
        scrollX: targetX,
        duration: 620,
        ease: 'Cubic.easeInOut',
      });
    } else {
      cam.scrollX = targetX;
    }
  }

  public panBy(deltaX: number): void {
    const cam = this.cameras.main;
    const zoom = cam.zoom || 1;
    const maxScroll = Math.max(0, WORLD_WIDTH - this.scale.width / zoom);
    cam.scrollX = Phaser.Math.Clamp(cam.scrollX + deltaX, 0, maxScroll);
    this.syncActivePhaseFromCamera();
  }

  public getCameraX(): number {
    return Math.round(this.cameras.main?.scrollX ?? 0);
  }

  public celebrateActivity(colorHex = 0x5b8c6a): void {
    const cv = this.childVisuals.get(this.currentPhase);
    if (!cv) return;
    this.bounceChild(this.currentPhase);
    this.playBubblePopFx(cv.sprite.x, cv.sprite.y - 120, colorHex);
  }

  public bounceChild(phaseId: PhaseId): void {
    const cv = this.childVisuals.get(phaseId);
    if (!cv) return;
    this.tweens.killTweensOf(cv.sprite);
    cv.sprite.setScale(cv.baseScale);
    this.tweens.add({
      targets: cv.sprite,
      scaleX: cv.baseScale * 1.07,
      scaleY: cv.baseScale * 0.93,
      duration: 90,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: cv.sprite,
          y: cv.baseY - 16,
          duration: 140,
          yoyo: true,
          ease: 'Sine.easeOut',
        });
      },
    });
  }

  public playBubblePopFx(x: number, y: number, color: number): void {
    // Expanding sound-wave ring
    const ring = this.add.circle(x, y, 24, color, 0).setStrokeStyle(4, color, 0.9).setDepth(30);
    this.tweens.add({
      targets: ring,
      scale: 2.6,
      alpha: 0,
      duration: 420,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    // Cheerful popping droplets
    const palette = [color, 0xf5b942, 0xfff8ee, 0xd96b43, 0x5b8c6a];
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10 + Phaser.Math.FloatBetween(-0.2, 0.2);
      const dist = Phaser.Math.Between(36, 86);
      const dot = this.add
        .circle(x, y, Phaser.Math.FloatBetween(4, 7.5), palette[i % palette.length], 0.95)
        .setDepth(31);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 14,
        scale: 0.2,
        alpha: 0,
        duration: Phaser.Math.Between(340, 540),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private syncActivePhaseFromCamera(): void {
    const cam = this.cameras.main;
    const zoom = cam.zoom || 1;
    const centerX = cam.scrollX + (this.scale.width / zoom) * 0.5;
    let closest: PhaseId = 1;
    let bestDist = Infinity;
    for (const p of PHASES) {
      const d = Math.abs(p.worldX - centerX);
      if (d < bestDist) {
        bestDist = d;
        closest = p.id;
      }
    }
    if (closest !== this.currentPhase) {
      this.currentPhase = closest;
      this.bus?.emit('phase:viewed', closest);
    }
  }

  public layoutScene(width: number, height: number): void {
    if (!this.cameras?.main || !this.bgTile) return;
    const cam = this.cameras.main;

    // Fit the vertical 720 world cleanly edge-to-edge on desktop, landscape phones, and portrait phones
    const isPortrait = height > width;
    const baseZoom = isPortrait
      ? Phaser.Math.Clamp(height / this.worldHeight, 0.85, 1.35)
      : Phaser.Math.Clamp(height / this.worldHeight, 0.55, 1.35);

    cam.setZoom(baseZoom);
    cam.setBounds(0, 0, WORLD_WIDTH, this.worldHeight);

    const visibleH = height / baseZoom;
    cam.scrollY = Math.max(0, (this.worldHeight - visibleH) * 0.5);

    // Scale background tile to cover vertical world height cleanly
    const bgTex = this.textures.get('nursery_bg').getSourceImage();
    const bgScale = this.worldHeight / (bgTex?.height || 1024);
    this.bgTile.setTileScale(bgScale, bgScale);
    this.bgTile.setSize(WORLD_WIDTH + 600, this.worldHeight);
  }

  public stepSimulation(dtSeconds: number): void {
    this.elapsed += dtSeconds;

    // Gentle idle breathing for children
    for (const cv of this.childVisuals.values()) {
      const wave = Math.sin(this.elapsed * 2.1 + cv.phase.id * 1.3);
      cv.sprite.scaleY = cv.baseScale * (1 + wave * 0.014);
      cv.sprite.scaleX = cv.baseScale * (1 - wave * 0.008);
    }

    // Floating speech bubbles & pulsing sound waves
    for (const b of this.bubbles.values()) {
      const bob = Math.sin(this.elapsed * 2.2 + b.phaseOffset) * 7;
      b.container.y = b.baseY + bob;

      if (b.unlocked && !b.completed) {
        const pulse1 = (this.elapsed * 0.85 + b.phaseOffset * 0.3) % 1;
        const pulse2 = (pulse1 + 0.5) % 1;
        b.wave1.setScale(0.75 + pulse1 * 0.85);
        b.wave1.setAlpha((1 - pulse1) * (this.inSweetSpot ? 0.65 : 0.42));
        b.wave2.setScale(0.75 + pulse2 * 0.85);
        b.wave2.setAlpha((1 - pulse2) * (this.inSweetSpot ? 0.5 : 0.3));
      }
    }

    // Drifting sunlit motes
    for (const m of this.dustMotes) {
      m.dot.x += m.speedX * dtSeconds;
      m.dot.y += m.speedY * dtSeconds;
      m.dot.alpha = 0.25 + 0.28 * (0.5 + 0.5 * Math.sin(this.elapsed * 1.8 + m.alphaPhase));
      if (m.dot.x > WORLD_WIDTH - 20) m.dot.x = 20;
      if (m.dot.y < 50) m.dot.y = this.floorY - 90;
      if (m.dot.y > this.floorY - 70) m.dot.y = 60;
    }

    // Smooth keyboard panning during gameplay
    if (this.isPlaying && !this.modalOpen) {
      const panSpeed = 520 * dtSeconds;
      if (this.cursors?.left.isDown || this.keyA?.isDown) {
        this.panBy(-panSpeed);
      } else if (this.cursors?.right.isDown || this.keyD?.isDown) {
        this.panBy(panSpeed);
      }
    } else if (!this.isPlaying) {
      // Gentle atmospheric showcase pan on Title screen
      const cam = this.cameras.main;
      const zoom = cam.zoom || 1;
      const maxScroll = Math.max(0, WORLD_WIDTH - this.scale.width / zoom);
      cam.scrollX = (0.5 + 0.5 * Math.sin(this.elapsed * 0.12 - Math.PI / 2)) * Math.min(maxScroll, 950);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }
}
