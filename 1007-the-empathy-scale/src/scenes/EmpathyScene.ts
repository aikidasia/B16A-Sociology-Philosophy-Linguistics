import Phaser from 'phaser';
import { SCENARIOS } from '../data/scenarios';
import type { ClueData, ScenarioData } from '../types';

interface ClueVisual {
  data: ClueData;
  index: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Graphics;
  badge: Phaser.GameObjects.Text;
  discovered: boolean;
  pulseBoost: number;
  baseY: number;
}

interface DustMote {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export interface SceneCallbacks {
  onClueClicked: (clueIndex: number) => void;
  onSceneReady: () => void;
}

export class EmpathyScene extends Phaser.Scene {
  private callbacks: SceneCallbacks;
  private scenarioIndex = 0;
  private bgImage?: Phaser.GameObjects.Image;
  private comicFrame?: Phaser.GameObjects.Graphics;
  private subjectSprite?: Phaser.GameObjects.Image;
  private mediatorSprite?: Phaser.GameObjects.Image;
  private subjectShadow?: Phaser.GameObjects.Ellipse;
  private mediatorShadow?: Phaser.GameObjects.Ellipse;
  private clueVisuals: ClueVisual[] = [];
  private dustMotes: DustMote[] = [];

  // Balance Scale Fulcrum graphics
  private scaleContainer?: Phaser.GameObjects.Container;
  private scaleGfx?: Phaser.GameObjects.Graphics;
  private scaleStatusText?: Phaser.GameObjects.Text;
  private leftPanLabel?: Phaser.GameObjects.Text;
  private rightPanLabel?: Phaser.GameObjects.Text;

  // Physics spring for Balance Scale (-1 = heavy left/judgment, 0 = balanced)
  private targetBalance = -1.0;
  private currentBalance = -1.0;
  private balanceVelocity = 0;
  private cluesFoundCount = 0;
  private dialogueRewritten = false;
  private simTime = 0;
  private activePlay = false;

  // Cached background display bounds for responsive layout
  private bgRect = { x: 0, y: 0, w: 1280, h: 720 };

  constructor(callbacks: SceneCallbacks) {
    super({ key: 'EmpathyScene' });
    this.callbacks = callbacks;
  }

  public preload(): void {
    // Load all scenario backgrounds, characters, and clue props
    for (const s of SCENARIOS) {
      if (!this.textures.exists(s.bgKey)) {
        this.load.image(s.bgKey, s.bgPath);
      }
      if (!this.textures.exists(s.subjectKey)) {
        this.load.image(s.subjectKey, s.subjectPath);
      }
      for (const c of s.clues) {
        if (!this.textures.exists(c.spriteKey)) {
          this.load.image(c.spriteKey, c.spritePath);
        }
      }
    }
    if (!this.textures.exists('char_mediator')) {
      this.load.image('char_mediator', 'assets/sprites/char_mediator.png');
    }
  }

  public create(): void {
    this.simTime = 0;
    this.clueVisuals = [];
    this.dustMotes = [];

    // Background image
    this.bgImage = this.add.image(0, 0, SCENARIOS[0].bgKey).setOrigin(0.5, 0.5).setDepth(0);

    // Warm comic vignette / border frame
    this.comicFrame = this.add.graphics().setDepth(20);

    // Ambient warm sunlight dust motes
    for (let i = 0; i < 18; i++) {
      const mote = this.add.circle(
        Phaser.Math.Between(60, 1220),
        Phaser.Math.Between(60, 620),
        Phaser.Math.Between(2, 4),
        0xfef08a,
        0.35
      );
      mote.setDepth(2);
      this.dustMotes.push({
        gfx: mote,
        vx: Phaser.Math.FloatBetween(6, 16),
        vy: Phaser.Math.FloatBetween(-5, 5),
        baseAlpha: Phaser.Math.FloatBetween(0.2, 0.45),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Character shadows
    this.subjectShadow = this.add.ellipse(0, 0, 120, 26, 0x241914, 0.28).setDepth(3);
    this.mediatorShadow = this.add.ellipse(0, 0, 120, 26, 0x241914, 0.28).setDepth(3);

    // Characters
    this.subjectSprite = this.add
      .image(0, 0, SCENARIOS[0].subjectKey)
      .setOrigin(0.5, 1)
      .setDepth(4);

    this.mediatorSprite = this.add
      .image(0, 0, 'char_mediator')
      .setOrigin(0.5, 1)
      .setDepth(4);

    // Central Balance Scale Fulcrum container
    this.scaleContainer = this.add.container(0, 0).setDepth(15);
    this.scaleGfx = this.add.graphics();
    this.scaleContainer.add(this.scaleGfx);

    this.leftPanLabel = this.add
      .text(0, 0, 'JUDGMENT', {
        fontFamily: 'Bangers, sans-serif',
        fontSize: '15px',
        color: '#991b1b',
        stroke: '#fff8eb',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);

    this.rightPanLabel = this.add
      .text(0, 0, 'CONTEXT', {
        fontFamily: 'Bangers, sans-serif',
        fontSize: '15px',
        color: '#0f766e',
        stroke: '#fff8eb',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);

    this.scaleStatusText = this.add
      .text(0, 64, 'TIPPED BY SNAP JUDGMENT', {
        fontFamily: 'Bangers, sans-serif',
        fontSize: '16px',
        color: '#fff8eb',
        stroke: '#241914',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);

    this.scaleContainer.add([this.leftPanLabel, this.rightPanLabel, this.scaleStatusText]);

    // Load initial scenario visuals
    this.loadScenario(0, false);

    // Responsive resize listener (clean up on shutdown)
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.layoutScene();
    this.callbacks.onSceneReady();
  }

  public setActivePlay(active: boolean): void {
    this.activePlay = active;
    for (const cv of this.clueVisuals) {
      cv.badge.setVisible(active && !cv.discovered);
    }
  }

  public loadScenario(index: number, animateTransition = true): void {
    this.scenarioIndex = index;
    const scenario: ScenarioData = SCENARIOS[index];
    this.cluesFoundCount = 0;
    this.dialogueRewritten = false;
    this.targetBalance = -1.0;
    this.currentBalance = -1.0;
    this.balanceVelocity = 0;

    if (this.bgImage) {
      this.bgImage.setTexture(scenario.bgKey);
    }
    if (this.subjectSprite) {
      this.subjectSprite.setTexture(scenario.subjectKey);
    }

    // Clear old clues
    for (const cv of this.clueVisuals) {
      cv.container.destroy(true);
    }
    this.clueVisuals = [];

    // Create interactive clues for this scenario
    scenario.clues.forEach((clue, idx) => {
      const container = this.add.container(0, 0).setDepth(8);
      const ring = this.add.graphics();
      const sprite = this.add.image(0, 0, clue.spriteKey).setOrigin(0.5, 0.5);
      const badge = this.add
        .text(0, -48, idx === 0 && index === 0 ? 'TAP CLUE!' : 'CLUE', {
          fontFamily: 'Bangers, sans-serif',
          fontSize: '15px',
          color: '#241914',
          backgroundColor: '#fef08a',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 1);

      container.add([ring, sprite, badge]);

      // Generous interactive hit area for mobile & desktop
      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', () => {
        if (!this.activePlay) return;
        this.callbacks.onClueClicked(idx);
      });
      sprite.on('pointerover', () => {
        if (!this.activePlay) return;
        this.tweens.add({
          targets: sprite,
          scale: sprite.scale * 1.08,
          duration: 120,
          ease: 'Quad.easeOut',
        });
      });
      sprite.on('pointerout', () => {
        this.layoutClueScale(cv);
      });

      const cv: ClueVisual = {
        data: clue,
        index: idx,
        container,
        sprite,
        ring,
        badge,
        discovered: false,
        pulseBoost: 0,
        baseY: 0,
      };
      this.clueVisuals.push(cv);
    });

    this.layoutScene();

    if (animateTransition && this.cameras.main) {
      this.cameras.main.fadeIn(280, 36, 25, 20);
    }
  }

  public markClueDiscovered(clueIndex: number): void {
    const cv = this.clueVisuals[clueIndex];
    if (!cv || cv.discovered) return;
    cv.discovered = true;
    cv.badge.setVisible(false);
    cv.ring.clear();
    cv.sprite.setAlpha(0.58);
    cv.sprite.disableInteractive();

    this.cluesFoundCount++;
    // Each clue shifts the balance toward equilibrium (-1 -> -0.15 across 3 clues; dialogue rewrite finishes to 0)
    const clueProgress = Math.min(1, this.cluesFoundCount / SCENARIOS[this.scenarioIndex].clues.length);
    this.targetBalance = -1.0 + clueProgress * 0.85;
    this.balanceVelocity += 2.2;

    // Celebratory sparkle burst + floating comic callout
    this.spawnClueBurst(cv.container.x, cv.container.y, '+CONTEXT!');

    // Subtle happy bounce on characters
    if (this.subjectSprite) {
      this.tweens.add({
        targets: this.subjectSprite,
        scaleY: this.subjectSprite.scaleY * 1.04,
        duration: 140,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    }
  }

  public pulseClueHint(clueIndex: number): void {
    const cv = this.clueVisuals[clueIndex];
    if (!cv || cv.discovered) return;
    cv.pulseBoost = 1.0;
    this.spawnClueBurst(cv.container.x, cv.container.y, 'LOOK HERE!');
  }

  public markDialogueBalanced(grade: string): void {
    this.dialogueRewritten = true;
    this.targetBalance = grade === 'C' ? -0.25 : 0.0;
    this.balanceVelocity += 2.8;

    if (this.scaleContainer) {
      this.spawnClueBurst(
        this.scaleContainer.x,
        this.scaleContainer.y - 10,
        grade === 'C' ? 'ALMOST BALANCED!' : 'SCALE BALANCED!'
      );
    }
  }

  public getScaleBalance(): number {
    return Number(this.currentBalance.toFixed(3));
  }

  private spawnClueBurst(x: number, y: number, label: string): void {
    // Golden comic sparkles
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const dist = Phaser.Math.Between(34, 72);
      const star = this.add
        .circle(x, y, Phaser.Math.Between(4, 7), i % 2 === 0 ? 0xfde047 : 0x14b8a6, 1)
        .setDepth(25);
      this.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 520,
        ease: 'Cubic.easeOut',
        onComplete: () => star.destroy(),
      });
    }

    const pop = this.add
      .text(x, y - 16, label, {
        fontFamily: 'Bangers, sans-serif',
        fontSize: '26px',
        color: '#fde047',
        stroke: '#241914',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(26);

    this.tweens.add({
      targets: pop,
      y: y - 78,
      alpha: 0,
      scale: 1.15,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => pop.destroy(),
    });
  }

  private handleResize(): void {
    this.layoutScene();
  }

  private layoutClueScale(cv: ClueVisual): void {
    const tex = this.textures.get(cv.data.spriteKey).getSourceImage() as HTMLImageElement | undefined;
    const texH = tex?.height || 256;
    const targetH = Math.max(54, Math.min(110, this.bgRect.h * cv.data.scaleFactor));
    const scale = targetH / texH;
    cv.sprite.setScale(scale);
    cv.badge.setPosition(0, -targetH * 0.55 - 4);
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (w <= 0 || h <= 0) return;

    const isPortrait = h > w * 1.05;
    const isShort = h < 460;

    // Cover-fit background
    if (this.bgImage) {
      const tex = this.bgImage.texture.getSourceImage() as HTMLImageElement | undefined;
      const texW = tex?.width || 2048;
      const texH = tex?.height || 1024;
      const coverScale = Math.max(w / texW, h / texH);
      const dispW = texW * coverScale;
      const dispH = texH * coverScale;
      this.bgImage.setPosition(w / 2, h / 2);
      this.bgImage.setDisplaySize(dispW, dispH);
      this.bgRect = {
        x: (w - dispW) / 2,
        y: (h - dispH) / 2,
        w: dispW,
        h: dispH,
      };
    }

    // Comic border frame around viewport
    if (this.comicFrame) {
      this.comicFrame.clear();
      this.comicFrame.lineStyle(8, 0x241914, 1);
      this.comicFrame.strokeRect(4, 4, w - 8, h - 8);
    }

    // Ground line sits above the bottom flip-card tray
    const bottomReserve = isPortrait ? Math.min(270, h * 0.34) : isShort ? 105 : 148;
    const groundY = h - bottomReserve;
    const charTargetH = Math.max(135, Math.min(310, (h - bottomReserve) * (isPortrait ? 0.42 : 0.56)));

    const leftCharX = isPortrait ? w * 0.18 : w * 0.15;
    const rightCharX = isPortrait ? w * 0.82 : w * 0.85;

    if (this.subjectSprite) {
      const scale = charTargetH / 512;
      this.subjectSprite.setScale(scale).setPosition(leftCharX, groundY);
      this.subjectShadow?.setPosition(leftCharX, groundY - 4).setDisplaySize(charTargetH * 0.42, 18);
    }

    if (this.mediatorSprite) {
      const scale = charTargetH / 512;
      this.mediatorSprite.setScale(scale).setPosition(rightCharX, groundY);
      this.mediatorShadow?.setPosition(rightCharX, groundY - 4).setDisplaySize(charTargetH * 0.42, 18);
    }

    // Position central Balance Scale Fulcrum cleanly below the top HUD + quote banner
    if (this.scaleContainer) {
      const topSafe = isShort ? 132 : isPortrait ? 232 : 234;
      const scaleY = Math.min(groundY - 145, Math.max(topSafe, h * 0.34));
      const scaleZoom = isShort ? 0.66 : isPortrait ? 0.78 : Math.min(1.0, Math.max(0.84, w / 1280));
      this.scaleContainer.setPosition(w / 2, scaleY).setScale(scaleZoom);
    }

    // Position clues within the visible lower-middle play area below the fulcrum
    const playLeft = w * (isPortrait ? 0.25 : 0.25);
    const playRight = w * (isPortrait ? 0.75 : 0.75);
    const playTop = isShort ? groundY - 75 : Math.max(isPortrait ? 330 : 345, groundY - charTargetH * 0.65);
    const playBottom = groundY - 26;

    this.clueVisuals.forEach((cv) => {
      // Remap normalized coordinates into the safe visible play zone
      const tX = Phaser.Math.Clamp((cv.data.normX - 0.22) / 0.58, 0, 1);
      const tY = Phaser.Math.Clamp((cv.data.normY - 0.45) / 0.32, 0, 1);
      const cx = Phaser.Math.Linear(playLeft, playRight, tX);
      const cy = Phaser.Math.Linear(playTop, playBottom, tY);
      cv.baseY = cy;
      cv.container.setPosition(cx, cy);
      this.layoutClueScale(cv);
      cv.badge.setVisible(this.activePlay && !cv.discovered);
    });

    this.drawBalanceScale();
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(Math.min(delta / 1000, 0.05));
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;

    // Spring physics for the Balance Scale Fulcrum
    const stiffness = 24;
    const damping = 5.5;
    const force = (this.targetBalance - this.currentBalance) * stiffness;
    this.balanceVelocity += (force - this.balanceVelocity * damping) * dt;
    this.currentBalance += this.balanceVelocity * dt;
    if (Math.abs(this.targetBalance - this.currentBalance) < 0.001 && Math.abs(this.balanceVelocity) < 0.001) {
      this.currentBalance = this.targetBalance;
      this.balanceVelocity = 0;
    }

    // Gentle breathing idle on characters
    if (this.subjectSprite) {
      const breathe = 1 + Math.sin(this.simTime * 2.4) * 0.012;
      this.subjectSprite.setScale(this.subjectSprite.scaleX, Math.abs(this.subjectSprite.scaleX) * breathe);
    }
    if (this.mediatorSprite) {
      const breathe = 1 + Math.sin(this.simTime * 2.1 + 1.2) * 0.012;
      this.mediatorSprite.setScale(this.mediatorSprite.scaleX, Math.abs(this.mediatorSprite.scaleX) * breathe);
    }

    // Floating dust motes
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    for (const m of this.dustMotes) {
      m.gfx.x += m.vx * dt;
      m.gfx.y += (m.vy + Math.sin(this.simTime * 1.4 + m.phase) * 4) * dt;
      m.gfx.alpha = m.baseAlpha + Math.sin(this.simTime * 2.0 + m.phase) * 0.12;
      if (m.gfx.x > w + 10) m.gfx.x = -10;
      if (m.gfx.y < 20) m.gfx.y = h - 120;
      if (m.gfx.y > h - 100) m.gfx.y = 30;
    }

    // Pulsing glow rings & gentle bob on undiscovered clues
    for (const cv of this.clueVisuals) {
      if (!cv.discovered) {
        cv.pulseBoost = Math.max(0, cv.pulseBoost - dt * 1.4);
        const bob = Math.sin(this.simTime * 3.1 + cv.index * 1.7) * 5;
        cv.container.y = cv.baseY + bob;

        const pulse = 0.5 + 0.5 * Math.sin(this.simTime * 4.2 + cv.index);
        const radius = 36 + pulse * 12 + cv.pulseBoost * 20;
        cv.ring.clear();
        cv.ring.fillStyle(0xfde047, 0.16 + pulse * 0.14 + cv.pulseBoost * 0.25);
        cv.ring.fillCircle(0, 0, radius);
        cv.ring.lineStyle(3, 0xf59e0b, 0.75 + pulse * 0.25);
        cv.ring.strokeCircle(0, 0, radius);
      }
    }

    this.drawBalanceScale();
  }

  private drawBalanceScale(): void {
    const g = this.scaleGfx;
    if (!g) return;
    g.clear();

    const balanced = Math.abs(this.currentBalance) < 0.08 && this.dialogueRewritten;
    const tiltRad = this.currentBalance * 0.32; // -0.32 rad = left side heavy/down

    // Backing comic medallion plate for high contrast over any background
    g.fillStyle(0x241914, 0.42);
    g.fillRoundedRect(-158, -56, 316, 132, 22);
    g.lineStyle(3, balanced ? 0xfde047 : 0x241914, 0.9);
    g.strokeRoundedRect(-158, -56, 316, 132, 22);

    // Golden aura when balanced
    if (balanced) {
      const glowAlpha = 0.18 + 0.1 * Math.sin(this.simTime * 4.5);
      g.fillStyle(0xfde047, glowAlpha);
      g.fillRoundedRect(-154, -52, 308, 124, 18);
    }

    // Pedestal base & center pillar
    g.fillStyle(0xb45309, 1);
    g.lineStyle(3, 0x241914, 1);
    g.fillRoundedRect(-44, 28, 88, 14, 6);
    g.strokeRoundedRect(-44, 28, 88, 14, 6);

    g.fillStyle(0xd97706, 1);
    g.fillRect(-6, -24, 12, 54);
    g.strokeRect(-6, -24, 12, 54);

    // Fulcrum triangle
    g.fillStyle(0xf59e0b, 1);
    g.fillTriangle(0, -34, -14, -14, 14, -14);
    g.strokeTriangle(0, -34, -14, -14, 14, -14);

    // Rotating beam endpoints
    const halfBeam = 104;
    const cos = Math.cos(tiltRad);
    const sin = Math.sin(tiltRad);
    const leftX = -halfBeam * cos;
    const leftY = -28 - halfBeam * sin;
    const rightX = halfBeam * cos;
    const rightY = -28 + halfBeam * sin;

    // Beam bar
    g.lineStyle(9, 0x241914, 1);
    g.beginPath();
    g.moveTo(leftX, leftY);
    g.lineTo(rightX, rightY);
    g.strokePath();

    g.lineStyle(5, balanced ? 0xfde047 : 0xfbbf24, 1);
    g.beginPath();
    g.moveTo(leftX, leftY);
    g.lineTo(rightX, rightY);
    g.strokePath();

    // Center pivot pin
    g.fillStyle(0xfff8eb, 1);
    g.lineStyle(3, 0x241914, 1);
    g.fillCircle(0, -28, 7);
    g.strokeCircle(0, -28, 7);

    // Hanging pans
    const chainLen = 36;
    const leftPanY = leftY + chainLen;
    const rightPanY = rightY + chainLen;

    // Left chains & pan (Character Judgments)
    g.lineStyle(2, 0xfff8eb, 0.9);
    g.beginPath();
    g.moveTo(leftX, leftY);
    g.lineTo(leftX - 24, leftPanY);
    g.moveTo(leftX, leftY);
    g.lineTo(leftX + 24, leftPanY);
    g.strokePath();

    g.fillStyle(0xfecaca, 1);
    g.lineStyle(3, 0x241914, 1);
    g.fillRoundedRect(leftX - 30, leftPanY, 60, 11, 5);
    g.strokeRoundedRect(leftX - 30, leftPanY, 60, 11, 5);

    // Remaining harsh judgment weights on left pan
    const remainingJudgments = Math.max(0, 3 - this.cluesFoundCount);
    for (let i = 0; i < remainingJudgments; i++) {
      const bx = leftX - 16 + i * 16;
      g.fillStyle(0xb91c1c, 1);
      g.lineStyle(2, 0x241914, 1);
      g.fillRoundedRect(bx - 6, leftPanY - 12, 12, 12, 2);
      g.strokeRoundedRect(bx - 6, leftPanY - 12, 12, 12, 2);
    }

    // Right chains & pan (Situational Context)
    g.lineStyle(2, 0xfff8eb, 0.9);
    g.beginPath();
    g.moveTo(rightX, rightY);
    g.lineTo(rightX - 24, rightPanY);
    g.moveTo(rightX, rightY);
    g.lineTo(rightX + 24, rightPanY);
    g.strokePath();

    g.fillStyle(0xfef08a, 1);
    g.lineStyle(3, 0x241914, 1);
    g.fillRoundedRect(rightX - 30, rightPanY, 60, 11, 5);
    g.strokeRoundedRect(rightX - 30, rightPanY, 60, 11, 5);

    // Glowing situational context orbs on right pan
    const contextOrbs = this.cluesFoundCount + (this.dialogueRewritten ? 1 : 0);
    for (let i = 0; i < Math.min(4, contextOrbs); i++) {
      const ox = rightX - 18 + i * 12;
      g.fillStyle(0x14b8a6, 1);
      g.lineStyle(2, 0x241914, 1);
      g.fillCircle(ox, rightPanY - 7, 6);
      g.strokeCircle(ox, rightPanY - 7, 6);
    }

    // Position labels above/below pans
    this.leftPanLabel?.setPosition(leftX, leftPanY + 22);
    this.rightPanLabel?.setPosition(rightX, rightPanY + 22);

    if (this.scaleStatusText) {
      if (balanced) {
        this.scaleStatusText.setText('EMPATHY BALANCED!');
        this.scaleStatusText.setColor('#fde047');
      } else if (this.cluesFoundCount === 0) {
        this.scaleStatusText.setText('HEAVY ON SNAP JUDGMENT');
        this.scaleStatusText.setColor('#fca5a5');
      } else if (this.cluesFoundCount < 3) {
        this.scaleStatusText.setText(`CONTEXT FOUND: ${this.cluesFoundCount}/3`);
        this.scaleStatusText.setColor('#fef08a');
      } else {
        this.scaleStatusText.setText('READY TO REWRITE DIALOGUE!');
        this.scaleStatusText.setColor('#5eead4');
      }
    }
  }
}
