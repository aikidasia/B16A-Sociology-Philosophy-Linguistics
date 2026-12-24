import Phaser from 'phaser';
import type {
  LearnerCase,
  ScaffoldingLevel,
  StageId,
  UpgradeId,
  ZpdState,
} from '../types';
import { getStageInfo } from '../data/curriculum';

interface MasteryWaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
  lineWidth: number;
}

interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: number;
  life: number;
  maxLife: number;
}

interface DustMote {
  nx: number;
  ny: number;
  radius: number;
  speed: number;
  phase: number;
}

export class LabScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private tableOverlay!: Phaser.GameObjects.Graphics;
  private dustGraphics!: Phaser.GameObjects.Graphics;
  private studentSprite!: Phaser.GameObjects.Sprite;
  private thoughtGraphics!: Phaser.GameObjects.Graphics;
  private thoughtStatusText!: Phaser.GameObjects.Text;
  private thoughtQuoteText!: Phaser.GameObjects.Text;
  private demoGraphics!: Phaser.GameObjects.Graphics;
  private demoLabelA!: Phaser.GameObjects.Text;
  private demoLabelB!: Phaser.GameObjects.Text;
  private demoHitZone!: Phaser.GameObjects.Zone;
  private waveGraphics!: Phaser.GameObjects.Graphics;
  private floatingPointsText!: Phaser.GameObjects.Text;

  private activeCase: LearnerCase | null = null;
  private titleMode = true;
  private selectedStage: StageId = 'preoperational';
  private scaffolding: ScaffoldingLevel = 2;
  private zpdState: ZpdState = 'zpd';
  private upgrades: Set<UpgradeId> = new Set();

  private demoPlaying = false;
  private demoPlayed = false;
  private demoProgress = 0; // 0 to 1
  private elapsedTime = 0;
  private studentBaseY = 0;
  private studentBaseScale = 0.55;
  private studentHopOffset = 0;
  private expressionFrame = 0;

  // Layout anchors
  private studentX = 360;
  private studentY = 380;
  private apparatusX = 760;
  private apparatusY = 420;
  private apparatusScale = 1;
  private thoughtX = 360;
  private thoughtY = 170;

  private waveRings: MasteryWaveRing[] = [];
  private sparkles: SparkleParticle[] = [];
  private dustMotes: DustMote[] = [];

  private onTableDemoClick?: () => void;
  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'LabScene' });
  }

  setCallbacks(cbs: {
    onTableDemoClick: () => void;
    onReady: () => void;
  }): void {
    this.onTableDemoClick = cbs.onTableDemoClick;
    this.onReadyCallback = cbs.onReady;
  }

  preload(): void {
    this.load.image('classroom_bg', 'assets/backgrounds/classroom_bg.png');
    this.load.spritesheet('student_infant', 'assets/sprites/student_infant_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('student_preschool', 'assets/sprites/student_preschool_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('student_elementary', 'assets/sprites/student_elementary_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('student_teen', 'assets/sprites/student_teen_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  create(): void {
    this.elapsedTime = 0;
    this.demoPlaying = false;
    this.demoPlayed = false;
    this.demoProgress = 0;
    this.waveRings = [];
    this.sparkles = [];

    this.dustMotes = Array.from({ length: 18 }, (_, i) => ({
      nx: (i * 0.067 + 0.05) % 0.92,
      ny: (i * 0.113 + 0.08) % 0.65,
      radius: 2 + (i % 3) * 1.3,
      speed: 0.25 + (i % 4) * 0.12,
      phase: i * 1.1,
    }));

    this.bgImage = this.add.image(0, 0, 'classroom_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.dustGraphics = this.add.graphics().setDepth(2);

    this.studentSprite = this.add
      .sprite(0, 0, 'student_preschool', 0)
      .setOrigin(0.5, 0.98)
      .setDepth(4);

    // Subtle wooden lab table edge overlay so student sits naturally behind the desk
    this.tableOverlay = this.add.graphics().setDepth(6);

    // Interactive apparatus layer
    this.demoGraphics = this.add.graphics().setDepth(8);
    this.demoLabelA = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#3c2614',
        backgroundColor: '#fff9ec',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(9)
      .setVisible(false);

    this.demoLabelB = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#1b5e3d',
        backgroundColor: '#e7f9ef',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(9)
      .setVisible(false);

    this.demoHitZone = this.add
      .zone(0, 0, 260, 200)
      .setOrigin(0.5)
      .setDepth(10)
      .setInteractive({ useHandCursor: true });

    this.demoHitZone.on('pointerdown', () => {
      this.onTableDemoClick?.();
    });

    // Thought bubble with active learning stage pips
    this.thoughtGraphics = this.add.graphics().setDepth(12);
    this.thoughtStatusText = this.add
      .text(0, 0, 'Observing...', {
        fontFamily: 'LilitaOne, VarelaRound, sans-serif',
        fontSize: '16px',
        color: '#3c2614',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(13);

    this.thoughtQuoteText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '12.5px',
        color: '#5a381e',
        align: 'center',
        wordWrap: { width: 210 },
      })
      .setOrigin(0.5)
      .setDepth(13);

    // Conceptual Mastery Wave + floating points
    this.waveGraphics = this.add.graphics().setDepth(15);
    this.floatingPointsText = this.add
      .text(0, 0, '', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '28px',
        color: '#1f7a53',
        stroke: '#fffdf7',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(16)
      .setAlpha(0);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    this.layout(this.scale.width, this.scale.height);
    this.onReadyCallback?.();
  }

  getExpressionFrame(): number {
    return this.expressionFrame;
  }

  loadCase(
    learnerCase: LearnerCase,
    selectedStage: StageId,
    scaffolding: ScaffoldingLevel,
    upgrades: UpgradeId[],
  ): void {
    this.activeCase = learnerCase;
    this.selectedStage = selectedStage;
    this.scaffolding = scaffolding;
    this.upgrades = new Set(upgrades);
    this.demoPlaying = false;
    this.demoPlayed = false;
    this.demoProgress = 0;
    this.studentHopOffset = 0;

    if (this.studentSprite) {
      this.studentSprite.setTexture(learnerCase.spriteKey, 0);
      this.expressionFrame = 0;
    }
    this.updateLivePreview(selectedStage, scaffolding, false);
    this.layout(this.scale.width, this.scale.height);
  }

  setTitleMode(isTitle: boolean): void {
    this.titleMode = isTitle;
    if (isTitle && this.studentSprite) {
      this.studentSprite.setFrame(0);
    }
  }

  setUpgrades(upgrades: UpgradeId[]): void {
    this.upgrades = new Set(upgrades);
  }

  updateLivePreview(
    selectedStage: StageId,
    scaffolding: ScaffoldingLevel,
    mastered: boolean,
  ): void {
    this.selectedStage = selectedStage;
    this.scaffolding = scaffolding;

    if (!this.activeCase) return;

    if (this.titleMode) {
      this.zpdState = 'zpd';
      this.expressionFrame = 0;
    } else if (mastered) {
      this.zpdState = 'mastered';
      this.expressionFrame = 2;
    } else if (scaffolding < this.activeCase.zpdMin) {
      this.zpdState = 'frustrated';
      this.expressionFrame = 1;
    } else if (scaffolding > this.activeCase.zpdMax) {
      this.zpdState = 'bored';
      this.expressionFrame = 3;
    } else {
      this.zpdState = 'zpd';
      this.expressionFrame = 0;
    }

    if (this.studentSprite && this.studentSprite.texture.key === this.activeCase.spriteKey) {
      this.studentSprite.setFrame(this.expressionFrame);
    }
  }

  triggerDemo(): void {
    this.demoPlaying = true;
    this.demoPlayed = false;
    this.demoProgress = 0;
  }

  triggerMasteryWave(pointsAwarded: number): void {
    this.zpdState = 'mastered';
    this.expressionFrame = 2;
    if (this.studentSprite) {
      this.studentSprite.setFrame(2);
    }

    const cx = (this.studentX + this.apparatusX) * 0.5;
    const cy = this.studentY - 70;
    const colors = [0xffd166, 0x4a9d76, 0x3d8fd6, 0xf4a261];
    const maxR = Math.max(this.scale.width, this.scale.height) * 0.58;

    for (let i = 0; i < 4; i++) {
      this.waveRings.push({
        x: cx,
        y: cy,
        radius: 14 + i * 24,
        maxRadius: maxR,
        alpha: 0.92 - i * 0.14,
        color: colors[i % colors.length],
        lineWidth: 7 - i,
      });
    }

    for (let i = 0; i < 22; i++) {
      const angle = (Math.PI * 2 * i) / 22 + (i % 3) * 0.12;
      const speed = 110 + (i % 5) * 42;
      this.sparkles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 5 + (i % 4) * 2,
        alpha: 1,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 1.05 + (i % 3) * 0.25,
      });
    }

    this.floatingPointsText
      .setText(`+${pointsAwarded} Research Pts!`)
      .setPosition(cx, cy - 30)
      .setAlpha(1)
      .setScale(0.85);

    this.tweens.add({
      targets: this.floatingPointsText,
      y: cy - 115,
      alpha: 0,
      scale: 1.15,
      duration: 1350,
      ease: 'Cubic.easeOut',
    });

    // Celebratory hop
    this.studentHopOffset = -18;
  }

  /** Deterministic simulation step used both by Phaser update and window.game.sim() */
  stepSimulation(dtSec: number): void {
    this.elapsedTime += dtSec;

    if (this.demoPlaying) {
      this.demoProgress = Math.min(1, this.demoProgress + dtSec * 0.62);
      if (this.demoProgress >= 1) {
        this.demoPlaying = false;
        this.demoPlayed = true;
      }
    }

    if (this.studentHopOffset < 0) {
      this.studentHopOffset = Math.min(0, this.studentHopOffset + dtSec * 48);
    }

    // Update mastery waves
    for (let i = this.waveRings.length - 1; i >= 0; i--) {
      const ring = this.waveRings[i];
      ring.radius += dtSec * 420;
      ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius);
      if (ring.alpha <= 0.01) {
        this.waveRings.splice(i, 1);
      }
    }

    // Update sparkles
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.life += dtSec;
      s.x += s.vx * dtSec;
      s.y += s.vy * dtSec;
      s.vy += 120 * dtSec;
      s.alpha = Math.max(0, 1 - s.life / s.maxLife);
      if (s.life >= s.maxLife) {
        this.sparkles.splice(i, 1);
      }
    }
  }

  override update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dtSec);

    // Subtle idle breathing on student
    if (this.studentSprite) {
      const breathe = Math.sin(this.elapsedTime * 2.4) * 2.5;
      this.studentSprite.setY(this.studentBaseY + breathe + this.studentHopOffset);
    }

    this.drawDustMotes();
    this.drawThoughtBubble();
    this.drawApparatus();
    this.drawMasteryWaves();
  }

  private layout(width: number, height: number): void {
    if (!this.bgImage) return;

    const isPortrait = height > width * 1.05;
    const isShortLandscape = height < 460 && !isPortrait;

    // Cover-scale classroom background cleanly
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(width * 0.5, height * 0.45).setScale(bgScale);

    // Reserve space for bottom control dock so student + apparatus sit clearly in view
    const dockReserve = isPortrait
      ? Math.min(height * 0.49, 415)
      : isShortLandscape
        ? Math.min(height * 0.42, 165)
        : Math.min(height * 0.34, 245);
    const topReserve = isPortrait ? 104 : isShortLandscape ? 46 : 64;
    const stageH = Math.max(180, height - dockReserve - topReserve);
    const tableY = topReserve + stageH * 0.88;

    // Student & apparatus positions
    if (isPortrait) {
      this.studentX = width * 0.27;
      this.apparatusX = width * 0.72;
      this.studentBaseScale = Phaser.Math.Clamp((width * 0.38) / 512, 0.26, 0.44);
      this.apparatusScale = Phaser.Math.Clamp(width / 640, 0.56, 0.78);
    } else {
      this.studentX = width * 0.33;
      this.apparatusX = width * 0.67;
      this.studentBaseScale = Phaser.Math.Clamp((stageH * 0.68) / 512, 0.30, 0.64);
      this.apparatusScale = Phaser.Math.Clamp(stageH / 380, 0.66, 1.12);
    }

    this.studentY = tableY + 8;
    this.studentBaseY = this.studentY;
    this.apparatusY = tableY;

    this.studentSprite
      .setPosition(this.studentX, this.studentBaseY)
      .setScale(this.studentBaseScale);

    // Thought bubble positioned above student, clamped inside safe top margin
    const headTop = this.studentBaseY - 340 * this.studentBaseScale;
    this.thoughtX = Phaser.Math.Clamp(this.studentX + (isPortrait ? 18 : 26), 118, width - 118);
    this.thoughtY = Math.max(topReserve + 48, headTop - (isShortLandscape ? 26 : 44));

    this.demoHitZone
      .setPosition(this.apparatusX, this.apparatusY - 60 * this.apparatusScale)
      .setSize(250 * this.apparatusScale, 180 * this.apparatusScale);

    // Draw warm wooden lab table foreground strip
    this.tableOverlay.clear();
    const tableTopH = 26;
    this.tableOverlay.fillStyle(0xe5b97b, 1);
    this.tableOverlay.fillRect(0, tableY, width, height - tableY);
    this.tableOverlay.fillStyle(0xd39c58, 1);
    this.tableOverlay.fillRect(0, tableY + tableTopH, width, height - tableY - tableTopH);
    this.tableOverlay.lineStyle(3.5, 0x5a381e, 1);
    this.tableOverlay.lineBetween(0, tableY, width, tableY);
    this.tableOverlay.lineStyle(2, 0x8f5b2c, 0.5);
    this.tableOverlay.lineBetween(0, tableY + tableTopH, width, tableY + tableTopH);
  }

  private drawDustMotes(): void {
    const g = this.dustGraphics;
    g.clear();
    const w = this.scale.width;
    const h = this.scale.height;
    for (const m of this.dustMotes) {
      const x = m.nx * w + Math.sin(this.elapsedTime * m.speed + m.phase) * 14;
      const y = m.ny * h + Math.cos(this.elapsedTime * m.speed * 0.8 + m.phase) * 10;
      const alpha = 0.16 + 0.14 * Math.sin(this.elapsedTime * 1.4 + m.phase);
      g.fillStyle(0xfff5c8, alpha);
      g.fillCircle(x, y, m.radius);
    }
  }

  private drawThoughtBubble(): void {
    const g = this.thoughtGraphics;
    g.clear();
    if (!this.activeCase || this.titleMode) {
      this.thoughtStatusText.setVisible(false);
      this.thoughtQuoteText.setVisible(false);
      return;
    }
    this.thoughtStatusText.setVisible(true);

    const bx = this.thoughtX;
    const by = this.thoughtY;
    const hasLens = this.upgrades.has('thought_lens');
    const bw = Math.min(238, this.scale.width * 0.52);
    const bh = hasLens ? 84 : 62;

    // Small trailing cloud bubbles leading down to student's head
    g.fillStyle(0xfffdf7, 0.96);
    g.lineStyle(2.5, 0x5a381e, 1);
    g.fillCircle(bx - 24, by + bh * 0.5 + 14, 7);
    g.strokeCircle(bx - 24, by + bh * 0.5 + 14, 7);
    g.fillCircle(bx - 36, by + bh * 0.5 + 28, 4.5);
    g.strokeCircle(bx - 36, by + bh * 0.5 + 28, 4.5);

    // Main rounded thought cloud
    const borderCol =
      this.zpdState === 'mastered'
        ? 0x268256
        : this.zpdState === 'zpd'
          ? 0x4a9d76
          : this.zpdState === 'frustrated'
            ? 0xd95f43
            : 0xc29329;

    g.fillStyle(0xfffdf7, 0.97);
    g.lineStyle(3, borderCol, 1);
    g.fillRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 22);
    g.strokeRoundedRect(bx - bw / 2, by - bh / 2, bw, bh, 22);

    // 4 Active Learning Stage Pips along top of thought bubble
    const stageOrder: StageId[] = ['sensorimotor', 'preoperational', 'concrete', 'formal'];
    const activeIdx = stageOrder.indexOf(this.selectedStage);
    const pipSpacing = 24;
    const startX = bx - ((stageOrder.length - 1) * pipSpacing) / 2;
    const pipY = by - bh / 2 + 16;

    stageOrder.forEach((stId, idx) => {
      const info = getStageInfo(stId);
      const isLit = idx <= activeIdx;
      const isCurrent = idx === activeIdx;
      const r = isCurrent ? 7.5 : 5.5;
      g.fillStyle(isLit ? info.colorInt : 0xe5d8c0, 1);
      g.fillCircle(startX + idx * pipSpacing, pipY, r);
      g.lineStyle(2, 0x5a381e, isLit ? 0.95 : 0.35);
      g.strokeCircle(startX + idx * pipSpacing, pipY, r);
    });

    const statusLabel =
      this.zpdState === 'mastered'
        ? 'Eureka! Mastered!'
        : this.zpdState === 'zpd'
          ? 'In the ZPD Sweet Spot'
          : this.zpdState === 'frustrated'
            ? 'Frustrated (Needs Help)'
            : 'Bored (Too Easy)';

    this.thoughtStatusText
      .setText(statusLabel)
      .setColor(
        this.zpdState === 'mastered' || this.zpdState === 'zpd'
          ? '#1d6b47'
          : this.zpdState === 'frustrated'
            ? '#b84327'
            : '#946812',
      )
      .setPosition(bx, pipY + 21);

    if (hasLens) {
      this.thoughtQuoteText
        .setText(`Lens: ${this.activeCase.thoughtLensText}`)
        .setWordWrapWidth(bw - 18)
        .setPosition(bx, pipY + 46)
        .setVisible(true);
    } else {
      this.thoughtQuoteText.setVisible(false);
    }
  }

  private drawApparatus(): void {
    const g = this.demoGraphics;
    g.clear();
    this.demoLabelA.setVisible(false);
    this.demoLabelB.setVisible(false);

    if (!this.activeCase) return;

    switch (this.activeCase.demoType) {
      case 'conservation':
        this.drawConservationBeakers(g);
        break;
      case 'object_permanence':
        this.drawObjectPermanence(g);
        break;
      case 'theory_of_mind':
        this.drawTheoryOfMind(g);
        break;
      case 'balance_scale':
        this.drawBalanceScale(g);
        break;
    }
  }

  private drawConservationBeakers(g: Phaser.GameObjects.Graphics): void {
    const cx = this.apparatusX;
    const baseY = this.apparatusY + 12;
    const s = this.apparatusScale;
    const p = this.demoProgress;
    const hasMarkings = this.upgrades.has('beaker_markings');

    // Pour curve: 0..0.18 lift, 0.18..0.84 pour, 0.84..1 return
    const pourFrac = Phaser.Math.Clamp((p - 0.18) / 0.66, 0, 1);
    const liftFrac =
      p < 0.18
        ? p / 0.18
        : p > 0.84
          ? 1 - (p - 0.84) / 0.16
          : 1;

    // 1. Reference wide beaker (left) - stays full
    const refX = cx - 96 * s;
    this.drawGlassVessel(g, refX, baseY, 64 * s, 72 * s, 0.68, hasMarkings, s);

    // 2. Active wide beaker (center) - lifts & empties into tall glass
    const wideX = cx - 8 * s + liftFrac * 24 * s;
    const wideY = baseY - liftFrac * 78 * s;
    const wideFill = 0.68 * (1 - pourFrac);
    this.drawGlassVessel(g, wideX, wideY, 64 * s, 72 * s, wideFill, hasMarkings, s, liftFrac * 0.42);

    // 3. Tall skinny glass (right) - fills much higher for the same volume!
    const tallX = cx + 82 * s;
    const tallFill = 0.88 * pourFrac;
    this.drawGlassVessel(g, tallX, baseY, 34 * s, 128 * s, tallFill, hasMarkings, s);

    // Animated sparkling pour stream while pouring
    if (p > 0.2 && p < 0.84) {
      const startX = wideX + 26 * s;
      const startY = wideY - 58 * s;
      const endX = tallX;
      const endY = baseY - 8 * s - tallFill * (116 * s);

      g.lineStyle(6 * s, 0x4cc0f0, 0.88);
      g.beginPath();
      g.moveTo(startX, startY);
      g.lineTo(endX, endY);
      g.strokePath();

      // Animated bubbles in the tall glass
      const bubblePhase = this.elapsedTime * 8;
      g.fillStyle(0xdcf6ff, 0.9);
      for (let i = 0; i < 4; i++) {
        const bx = tallX + Math.sin(bubblePhase + i * 1.7) * 8 * s;
        const by = endY + ((i * 11 + bubblePhase * 6) % 24) * s;
        if (by < baseY - 6 * s) {
          g.fillCircle(bx, by, 2.5 * s);
        }
      }
    }

    // Labels
    if (hasMarkings) {
      this.demoLabelA
        .setText('250 mL')
        .setPosition(refX, baseY + 18 * s)
        .setVisible(true);
      this.demoLabelB
        .setText(pourFrac > 0.85 ? 'Still 250 mL!' : `${Math.round(250 * pourFrac)} mL`)
        .setPosition(tallX, baseY + 18 * s)
        .setVisible(true);
    } else if (this.demoPlayed || pourFrac > 0.85) {
      this.demoLabelA
        .setText('Same Water?')
        .setPosition(cx + 38 * s, baseY + 18 * s)
        .setVisible(true);
    }
  }

  private drawGlassVessel(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    bottomY: number,
    w: number,
    h: number,
    fillRatio: number,
    showMarkings: boolean,
    s: number,
    tilt = 0,
  ): void {
    const left = cx - w / 2;
    const top = bottomY - h;
    const tiltDx = Math.sin(tilt) * 14 * s;

    // Glass body backdrop
    g.fillStyle(0xffffff, 0.42);
    g.fillRoundedRect(left + tiltDx * 0.4, top, w, h, 8 * s);

    // Liquid inside
    if (fillRatio > 0.01) {
      const liqH = Math.max(4 * s, (h - 10 * s) * fillRatio);
      const liqTop = bottomY - 4 * s - liqH;
      g.fillStyle(0x47b5eb, 0.86);
      g.fillRoundedRect(left + 4 * s + tiltDx * 0.3, liqTop, w - 8 * s, liqH, 5 * s);
      // Meniscus highlight
      g.fillStyle(0x9be2ff, 0.9);
      g.fillEllipse(cx + tiltDx * 0.3, liqTop + 2 * s, w - 10 * s, 6 * s);
    }

    // Graduated measurement markings (upgrade)
    if (showMarkings) {
      g.lineStyle(1.6, 0x3c2614, 0.72);
      for (let i = 1; i <= 3; i++) {
        const my = bottomY - (h * 0.24 * i);
        g.lineBetween(left + 4 * s, my, left + w * 0.42, my);
      }
    }

    // Crisp storybook outline
    g.lineStyle(3, 0x5a381e, 1);
    g.strokeRoundedRect(left + tiltDx * 0.4, top, w, h, 8 * s);
    // Rim highlight
    g.lineStyle(2, 0xffffff, 0.7);
    g.lineBetween(left + 6 * s + tiltDx * 0.4, top + 6 * s, left + 6 * s + tiltDx * 0.4, bottomY - 10 * s);
  }

  private drawObjectPermanence(g: Phaser.GameObjects.Graphics): void {
    const cx = this.apparatusX;
    const baseY = this.apparatusY + 10;
    const s = this.apparatusScale;
    const p = this.demoProgress;
    const hasXray = this.upgrades.has('xray_cloth');

    // Drape motion: 0..0.65 cloth moves over toy; if developing variant, peeks at 0.75..1
    const coverFrac = Phaser.Math.Clamp(p / 0.65, 0, 1);
    const peekLift =
      this.activeCase?.demoVariant === 'developing' && p > 0.72
        ? Math.sin(((p - 0.72) / 0.28) * Math.PI) * 28 * s
        : 0;

    // Coaster mat
    g.fillStyle(0xf2d399, 1);
    g.lineStyle(2.5, 0x5a381e, 1);
    g.fillEllipse(cx, baseY + 2 * s, 118 * s, 26 * s);
    g.strokeEllipse(cx, baseY + 2 * s, 118 * s, 26 * s);

    // Draw cute wooden yellow ducky (visible before covered, or faintly under X-Ray cloth)
    const drawDuck = (alpha: number) => {
      g.fillStyle(0xffd24c, alpha);
      g.lineStyle(3, 0x5a381e, alpha);
      // Body
      g.fillEllipse(cx, baseY - 22 * s, 56 * s, 40 * s);
      g.strokeEllipse(cx, baseY - 22 * s, 56 * s, 40 * s);
      // Head
      g.fillCircle(cx - 18 * s, baseY - 48 * s, 20 * s);
      g.strokeCircle(cx - 18 * s, baseY - 48 * s, 20 * s);
      // Orange beak
      g.fillStyle(0xf27d42, alpha);
      g.fillTriangle(
        cx - 35 * s, baseY - 50 * s,
        cx - 48 * s, baseY - 44 * s,
        cx - 34 * s, baseY - 39 * s,
      );
      g.strokeTriangle(
        cx - 35 * s, baseY - 50 * s,
        cx - 48 * s, baseY - 44 * s,
        cx - 34 * s, baseY - 39 * s,
      );
      // Eye
      g.fillStyle(0x3c2614, alpha);
      g.fillCircle(cx - 22 * s, baseY - 52 * s, 3.5 * s);
    };

    if (coverFrac < 0.85 || hasXray) {
      drawDuck(1);
    }

    // Soft quilted cloth sliding from right to cover ducky
    const clothX = Phaser.Math.Linear(cx + 115 * s, cx, coverFrac);
    const clothY = baseY - 42 * s - Math.sin(coverFrac * Math.PI) * 34 * s - peekLift;
    const clothAlpha = hasXray && coverFrac > 0.5 ? 0.45 : 0.97;

    g.fillStyle(0x7ac7b4, clothAlpha);
    g.lineStyle(3, 0x5a381e, 1);
    g.fillRoundedRect(clothX - 54 * s, clothY - 42 * s, 108 * s, 84 * s, 18 * s);
    g.strokeRoundedRect(clothX - 54 * s, clothY - 42 * s, 108 * s, 84 * s, 18 * s);

    // Gingham stripes on cloth
    g.lineStyle(2, 0xffffff, 0.45);
    g.lineBetween(clothX - 36 * s, clothY - 36 * s, clothX - 36 * s, clothY + 36 * s);
    g.lineBetween(clothX, clothY - 36 * s, clothX, clothY + 36 * s);
    g.lineBetween(clothX + 36 * s, clothY - 36 * s, clothX + 36 * s, clothY + 36 * s);

    if (hasXray && coverFrac > 0.5) {
      this.demoLabelB
        .setText('X-Ray: Still Underneath!')
        .setPosition(cx, baseY + 24 * s)
        .setVisible(true);
    } else if (coverFrac > 0.8) {
      this.demoLabelA
        .setText(this.activeCase?.demoVariant === 'developing' ? 'Peek-a-boo!' : 'Hidden!')
        .setPosition(cx, baseY + 24 * s)
        .setVisible(true);
    }
  }

  private drawTheoryOfMind(g: Phaser.GameObjects.Graphics): void {
    const cx = this.apparatusX;
    const baseY = this.apparatusY + 10;
    const s = this.apparatusScale;
    const p = this.demoProgress;
    const hasLens = this.upgrades.has('thought_lens');

    const blueX = cx - 64 * s;
    const yellowX = cx + 64 * s;
    const boxW = 68 * s;
    const boxH = 54 * s;

    // Sam figurine steps away behind screen during 0.2..0.75
    const samAway = p > 0.15 && p < 0.78;
    const samX = samAway ? cx - 132 * s : cx;
    const samY = baseY - 88 * s;

    // Draw Sam mini storybook figure
    g.fillStyle(0xf6c9a0, 1);
    g.lineStyle(2.5, 0x5a381e, 1);
    g.fillCircle(samX, samY - 18 * s, 16 * s);
    g.strokeCircle(samX, samY - 18 * s, 16 * s);
    g.fillStyle(0x7c68c4, 1);
    g.fillRoundedRect(samX - 15 * s, samY - 2 * s, 30 * s, 26 * s, 8 * s);
    g.strokeRoundedRect(samX - 15 * s, samY - 2 * s, 30 * s, 26 * s, 8 * s);
    // Eyes
    g.fillStyle(0x3c2614, 1);
    g.fillCircle(samX - 5 * s, samY - 20 * s, 2.2 * s);
    g.fillCircle(samX + 5 * s, samY - 20 * s, 2.2 * s);

    // Blue Box (Left)
    g.fillStyle(0x4b9ce2, 1);
    g.lineStyle(3, 0x5a381e, 1);
    g.fillRoundedRect(blueX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);
    g.strokeRoundedRect(blueX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);

    // Yellow Box (Right)
    g.fillStyle(0xf4c542, 1);
    g.fillRoundedRect(yellowX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);
    g.strokeRoundedRect(yellowX - boxW / 2, baseY - boxH, boxW, boxH, 8 * s);

    // Red Marble arcing from Blue Box -> Yellow Box during 0.3..0.72
    const swapFrac = Phaser.Math.Clamp((p - 0.3) / 0.42, 0, 1);
    const marbleX = Phaser.Math.Linear(blueX, yellowX, swapFrac);
    const marbleY =
      baseY - boxH - 12 * s - Math.sin(swapFrac * Math.PI) * 52 * s;
    g.fillStyle(0xe8524a, 1);
    g.lineStyle(2.5, 0x5a381e, 1);
    g.fillCircle(marbleX, marbleY, 11 * s);
    g.strokeCircle(marbleX, marbleY, 11 * s);

    this.demoLabelA
      .setText(samAway ? 'Sam stepped out!' : p >= 0.78 ? 'Where will Sam look?' : 'Sam sees Blue Box')
      .setPosition(cx, baseY + 20 * s)
      .setVisible(true);

    if (hasLens && p > 0.35) {
      this.demoLabelB
        .setText('Sam remembers: Blue Box')
        .setPosition(cx, samY - 46 * s)
        .setVisible(true);
    }
  }

  private drawBalanceScale(g: Phaser.GameObjects.Graphics): void {
    const cx = this.apparatusX;
    const baseY = this.apparatusY + 12;
    const s = this.apparatusScale;
    const p = this.demoProgress;
    const hasLens = this.upgrades.has('thought_lens');

    // Fulcrum stand
    g.fillStyle(0xc88d4b, 1);
    g.lineStyle(3, 0x5a381e, 1);
    g.fillRoundedRect(cx - 56 * s, baseY - 14 * s, 112 * s, 16 * s, 6 * s);
    g.strokeRoundedRect(cx - 56 * s, baseY - 14 * s, 112 * s, 16 * s, 6 * s);
    g.fillTriangle(
      cx - 18 * s, baseY - 14 * s,
      cx + 18 * s, baseY - 14 * s,
      cx, baseY - 82 * s,
    );
    g.strokeTriangle(
      cx - 18 * s, baseY - 14 * s,
      cx + 18 * s, baseY - 14 * s,
      cx, baseY - 82 * s,
    );

    // Beam tilt settles cleanly to 0 (balanced) with damped oscillation
    const settleFrac = Phaser.Math.Clamp((p - 0.35) / 0.65, 0, 1);
    const angle =
      p < 0.35
        ? -0.22 * (1 - p / 0.35) + 0.16 * (p / 0.35)
        : Math.cos(settleFrac * Math.PI * 3) * 0.16 * (1 - settleFrac);

    const pivotY = baseY - 80 * s;
    const halfLen = 112 * s;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Beam bar
    g.lineStyle(9 * s, 0xd4a448, 1);
    g.lineBetween(
      cx - halfLen * cosA,
      pivotY - halfLen * sinA,
      cx + halfLen * cosA,
      pivotY + halfLen * sinA,
    );
    g.lineStyle(2.5, 0x5a381e, 1);
    g.strokeCircle(cx, pivotY, 7 * s);

    // Pegs 1..4 on each arm
    for (let peg = 1; peg <= 4; peg++) {
      const dist = (peg / 4) * (halfLen - 10 * s);
      for (const dir of [-1, 1]) {
        const px = cx + dir * dist * cosA;
        const py = pivotY + dir * dist * sinA;
        g.fillStyle(0x5a381e, 1);
        g.fillCircle(px, py, 3.2 * s);
      }
    }

    // Weights: Case 5 (2 @ peg 3 vs 3 @ peg 2) or Case 8 (4 @ peg 2 vs 2 @ peg 4)
    const isCapstone = this.activeCase?.id.includes('case_8');
    const leftCount = isCapstone ? 4 : 2;
    const leftPeg = isCapstone ? 2 : 3;
    const rightCount = isCapstone ? 2 : 3;
    const rightPeg = isCapstone ? 4 : 2;

    const dropFrac = Phaser.Math.Clamp(p / 0.35, 0, 1);
    const drawStack = (dir: -1 | 1, peg: number, count: number, color: number) => {
      const dist = (peg / 4) * (halfLen - 10 * s);
      const px = cx + dir * dist * cosA;
      const py = pivotY + dir * dist * sinA;
      for (let i = 0; i < count; i++) {
        const wy = py + 12 * s + i * 13 * s - (1 - dropFrac) * 28 * s;
        g.fillStyle(color, 1);
        g.lineStyle(2, 0x5a381e, 1);
        g.fillRoundedRect(px - 12 * s, wy, 24 * s, 11 * s, 3 * s);
        g.strokeRoundedRect(px - 12 * s, wy, 24 * s, 11 * s, 3 * s);
      }
    };

    drawStack(-1, leftPeg, leftCount, 0xe86f51);
    drawStack(1, rightPeg, rightCount, 0x3d8fd6);

    if (hasLens) {
      this.demoLabelB
        .setText(`${leftCount}×${leftPeg} = ${rightCount}×${rightPeg} (Torque!)`)
        .setPosition(cx, pivotY - 38 * s)
        .setVisible(true);
    } else if (p > 0.85) {
      this.demoLabelA
        .setText('Balanced!')
        .setPosition(cx, pivotY - 36 * s)
        .setVisible(true);
    }
  }

  private drawMasteryWaves(): void {
    const g = this.waveGraphics;
    g.clear();

    for (const ring of this.waveRings) {
      g.lineStyle(ring.lineWidth, ring.color, ring.alpha);
      g.strokeCircle(ring.x, ring.y, ring.radius);
    }

    for (const s of this.sparkles) {
      g.fillStyle(s.color, s.alpha);
      g.fillCircle(s.x, s.y, s.size);
      g.fillStyle(0xffffff, s.alpha * 0.8);
      g.fillCircle(s.x, s.y, s.size * 0.45);
    }
  }
}
