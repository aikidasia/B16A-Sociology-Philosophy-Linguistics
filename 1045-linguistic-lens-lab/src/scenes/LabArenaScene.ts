import Phaser from 'phaser';
import { labAudio } from '../audio';
import {
  COLOR_CATEGORIES,
  LEVEL_BRIEFINGS,
  LEVEL_META,
  MID_LEVEL_RULES,
  buildLevelTrials,
  getSlotCardinals,
} from '../data/experiments';
import { markTutorialComplete, recordLevelProgress } from '../storage';
import type {
  CardinalDir,
  ColorTrialSpec,
  CompassTrialSpec,
  GameStateSnapshot,
  LevelId,
  LevelStats,
  PadSlot,
  ScreenState,
  TrialResult,
  TrialSpec,
} from '../types';
import type { OverlayManager } from '../ui/OverlayManager';

interface PadVisual {
  slot: PadSlot;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  mainText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
  keyText: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
  accentColor: number;
  baseX: number;
  baseY: number;
  radius: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
}

export class LabArenaScene extends Phaser.Scene {
  private overlay!: OverlayManager;

  // Core game state
  private screenState: ScreenState = 'title';
  private levelId: LevelId = 1;
  private trials: TrialSpec[] = [];
  private trialIndex = 0;
  private results: TrialResult[] = [];
  private score = 0;
  private lives = 3;
  private streak = 0;
  private maxStreak = 0;
  private timeRemainingSec = 45;
  private trialElapsedMs = 0;
  private paused = false;
  private pendingBriefingKind: 'levelStart' | 'midRule' | null = null;
  private shownBoundaryRule = false;
  private shownMentalCompassRule = false;
  private lastTickSecond = -1;

  // Tutorial state
  private tutorialStep = 0; // 0: intro color, 1: intro compass, 2: ready
  private tutorialWaitingInput = false;

  // Visual layers
  private bgGraphics!: Phaser.GameObjects.Graphics;
  private radarGraphics!: Phaser.GameObjects.Graphics;
  private arenaGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private titleEmblem!: Phaser.GameObjects.Image;
  private centerContainer!: Phaser.GameObjects.Container;
  private centerSwatchGfx!: Phaser.GameObjects.Graphics;
  private centerMainText!: Phaser.GameObjects.Text;
  private centerSubText!: Phaser.GameObjects.Text;
  private pads: PadVisual[] = [];

  // Layout geometry
  private cx = 640;
  private cy = 360;
  private arenaRadius = 210;
  private padRadius = 62;
  private isCoarse = false;

  // Animation state
  private radarSweepRad = 0;
  private compassCurrentRad = 0;
  private compassTargetRad = 0;
  private pulseRingAlpha = 0;
  private pulseRingRadius = 0;
  private pulseRingColor = 0x38e2ff;
  private particles: BurstParticle[] = [];
  private feedbackCooldownMs = 0;
  private lastGamepadButtons: boolean[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'LabArenaScene' });
  }

  setOverlay(overlay: OverlayManager): void {
    this.overlay = overlay;
  }

  preload(): void {
    if (!this.textures.exists('lab_emblem')) {
      this.load.image('lab_emblem', 'assets/sprites/lab_emblem.png');
    }
  }

  create(): void {
    // Reset per-run flags cleanly
    this.screenState = 'title';
    this.paused = false;
    this.particles = [];
    this.pads = [];
    this.isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);

    this.bgGraphics = this.add.graphics().setDepth(0);
    this.radarGraphics = this.add.graphics().setDepth(2);
    this.arenaGraphics = this.add.graphics().setDepth(5);
    this.fxGraphics = this.add.graphics().setDepth(25);

    // Title emblem sprite floating gently over the radar
    this.titleEmblem = this.add.image(this.cx, this.cy, 'lab_emblem').setDepth(6).setAlpha(0.24);

    // Center Specimen / Compass Target Lens
    this.centerContainer = this.add.container(this.cx, this.cy).setDepth(15).setVisible(false);
    this.centerSwatchGfx = this.add.graphics();
    this.centerMainText = this.add
      .text(0, -6, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '26px',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5);
    this.centerSubText = this.add
      .text(0, 22, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#dbeafe',
        align: 'center',
      })
      .setOrigin(0.5);
    this.centerContainer.add([this.centerSwatchGfx, this.centerMainText, this.centerSubText]);

    // Build 4 interactive radar pads (0: Top, 1: Right, 2: Bottom, 3: Left)
    const keyHints = ['W / ↑', 'D / →', 'S / ↓', 'A / ←'];
    for (let i = 0; i < 4; i++) {
      const slot = i as PadSlot;
      const container = this.add.container(0, 0).setDepth(12).setVisible(false);
      const bg = this.add.graphics();
      const mainText = this.add
        .text(0, -8, '', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '18px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5);
      const subText = this.add
        .text(0, 12, '', {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '13px',
          color: '#dbeafe',
          align: 'center',
        })
        .setOrigin(0.5);
      const keyText = this.add
        .text(0, 30, keyHints[slot], {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#93c5fd',
          align: 'center',
        })
        .setOrigin(0.5);

      const hitZone = this.add.zone(0, 0, 130, 130).setInteractive({ useHandCursor: true });
      hitZone.on('pointerdown', () => {
        labAudio.unlockAndStartBgm();
        this.handleSlotInput(slot);
      });
      hitZone.on('pointerover', () => {
        if (this.screenState === 'playing' || this.screenState === 'tutorial') {
          this.tweens.add({ targets: container, scale: 1.07, duration: 90, ease: 'Quad.easeOut' });
        }
      });
      hitZone.on('pointerout', () => {
        this.tweens.add({ targets: container, scale: 1, duration: 90, ease: 'Quad.easeOut' });
      });

      container.add([bg, mainText, subText, keyText, hitZone]);
      this.pads.push({
        slot,
        container,
        bg,
        mainText,
        subText,
        keyText,
        hitZone,
        accentColor: 0x38e2ff,
        baseX: 0,
        baseY: 0,
        radius: this.padRadius,
      });
    }

    // Keyboard bindings
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (this.paused) return;
      if (this.screenState !== 'playing' && this.screenState !== 'tutorial') return;
      const k = ev.key.toLowerCase();
      if (k === 'arrowup' || k === 'w' || k === '1') {
        ev.preventDefault();
        labAudio.unlockAndStartBgm();
        this.handleSlotInput(0);
      } else if (k === 'arrowright' || k === 'd' || k === '2') {
        ev.preventDefault();
        labAudio.unlockAndStartBgm();
        this.handleSlotInput(1);
      } else if (k === 'arrowdown' || k === 's' || k === '3') {
        ev.preventDefault();
        labAudio.unlockAndStartBgm();
        this.handleSlotInput(2);
      } else if (k === 'arrowleft' || k === 'a' || k === '4') {
        ev.preventDefault();
        labAudio.unlockAndStartBgm();
        this.handleSlotInput(3);
      }
    });

    this.layoutArena(this.scale.width, this.scale.height);

    this.resizeHandler = (size: Phaser.Structs.Size) => {
      this.layoutArena(size.width, size.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });
  }

  private layoutArena(w: number, h: number): void {
    this.cx = w * 0.5;
    // Leave safe room at top for HUD + mission chip, and bottom for control hint / tutorial banner
    const isTut = this.screenState === 'tutorial';
    const isShortLandscape = h <= 460;
    const isNarrowPortrait = w <= 680 && h > 460;
    const topReserve = isShortLandscape
      ? 68
      : isNarrowPortrait
      ? isTut
        ? 112
        : 164
      : isTut
      ? 74
      : 124;
    const bottomReserve = isTut
      ? isShortLandscape
        ? 130
        : 190
      : isShortLandscape
      ? 14
      : 48;
    const usableH = Math.max(160, h - topReserve - bottomReserve);
    const usableW = Math.max(240, w - 32);
    const minDim = Math.min(usableW, usableH);

    this.cy = topReserve + usableH * 0.5;
    this.arenaRadius = Phaser.Math.Clamp(minDim * 0.34, 86, 215);
    this.padRadius = Phaser.Math.Clamp(this.arenaRadius * 0.31, 34, 66);

    const emblemSize = Phaser.Math.Clamp(minDim * 0.72, 180, 420);
    this.titleEmblem.setPosition(w * 0.5, h * 0.5).setDisplaySize(emblemSize, emblemSize);

    this.centerContainer.setPosition(this.cx, this.cy);

    const offsets: Array<[number, number]> = [
      [0, -this.arenaRadius],
      [this.arenaRadius, 0],
      [0, this.arenaRadius],
      [-this.arenaRadius, 0],
    ];

    for (let i = 0; i < 4; i++) {
      const p = this.pads[i];
      p.baseX = this.cx + offsets[i][0];
      p.baseY = this.cy + offsets[i][1];
      p.radius = this.padRadius;
      p.container.setPosition(p.baseX, p.baseY);
      const hitSize = Math.max(88, this.padRadius * 2.15);
      p.hitZone.setSize(hitSize, hitSize);
      p.mainText.setFontSize(this.padRadius < 50 ? '14px' : '17px');
      p.subText.setFontSize(this.padRadius < 50 ? '11px' : '13px');
      p.keyText.setVisible(!this.isCoarse && this.padRadius >= 46);
      p.keyText.setY(this.padRadius * 0.54);
    }

    this.redrawStaticBackdrop(w, h);
    this.refreshCurrentTrialVisuals();
  }

  private redrawStaticBackdrop(w: number, h: number): void {
    this.bgGraphics.clear();
    // Deep laboratory navy background with subtle coordinate grid
    this.bgGraphics.fillStyle(0x0b1324, 1);
    this.bgGraphics.fillRect(0, 0, w, h);

    this.bgGraphics.lineStyle(1, 0x1c3156, 0.35);
    const step = 44;
    for (let x = this.cx % step; x < w; x += step) {
      this.bgGraphics.lineBetween(x, 0, x, h);
    }
    for (let y = this.cy % step; y < h; y += step) {
      this.bgGraphics.lineBetween(0, y, w, y);
    }
  }

  // ---- PUBLIC FLOW METHODS ----

  enterTitle(): void {
    this.screenState = 'title';
    this.paused = false;
    this.centerContainer.setVisible(false);
    this.pads.forEach((p) => p.container.setVisible(false));
    this.titleEmblem.setVisible(true).setAlpha(0.24);
    this.overlay.showTitle();
  }

  startInteractiveTutorial(): void {
    this.screenState = 'tutorial';
    this.paused = false;
    this.tutorialStep = 0;
    this.score = 0;
    this.streak = 0;
    this.titleEmblem.setVisible(false);
    this.layoutArena(this.scale.width, this.scale.height);
    this.setupTutorialStep(0);
  }

  private setupTutorialStep(step: number): void {
    this.tutorialStep = step;
    this.tutorialWaitingInput = step === 0 || step === 1;

    if (step === 0) {
      // Interactive Color Trial
      this.centerContainer.setVisible(true);
      this.pads.forEach((p) => p.container.setVisible(true));
      const demoColor: ColorTrialSpec = {
        kind: 'color',
        category: 'goluboy',
        hex: '#6be0ff',
        colorInt: 0x6be0ff,
        swatchName: 'Sky Blue',
        isBoundaryEdge: false,
        prompt: 'Tutorial: Match Sky Blue (Goluboy) at the TOP!',
      };
      this.trials = [demoColor];
      this.trialIndex = 0;
      this.refreshCurrentTrialVisuals();
      this.overlay.updateHud({
        levelLabel: 'TUTORIAL',
        trialIndex: 0,
        totalTrials: 2,
        score: 0,
        streak: 0,
        multiplier: 1,
        timeRemainingSec: 99,
        missionText: demoColor.prompt,
      });
      this.overlay.showTutorialBanner({
        stepLabel: 'INTERACTIVE TUTORIAL • STEP 1 OF 3',
        text: 'Welcome, Experimenter! In psycholinguistics (the study of language & the brain), we measure reaction speed. Tap the TOP "SKY BLUE (Goluboy)" wedge—or press W / ↑—to sort the glowing center color!',
        actionHint: this.isCoarse ? 'Tap SKY BLUE (Top) to continue' : 'Click SKY BLUE (Top) or press W / ↑',
        showNextBtn: false,
      });
    } else if (step === 1) {
      // Interactive Compass Trial
      this.centerContainer.setVisible(true);
      this.pads.forEach((p) => p.container.setVisible(true));
      const demoCompass: CompassTrialSpec = {
        kind: 'compass',
        targetDir: 'N',
        northAngleDeg: 90,
        mentalCompassMode: false,
        prompt: 'Tutorial: Compass rotated! Tap TRUE NORTH (Right)!',
      };
      this.trials = [demoCompass];
      this.trialIndex = 0;
      this.compassTargetRad = Phaser.Math.DegToRad(90);
      labAudio.playWhoosh();
      this.refreshCurrentTrialVisuals();
      this.overlay.updateHud({
        levelLabel: 'TUTORIAL',
        trialIndex: 1,
        totalTrials: 2,
        score: 100,
        streak: 1,
        multiplier: 1,
        timeRemainingSec: 99,
        missionText: demoCompass.prompt,
      });
      this.overlay.showTutorialBanner({
        stepLabel: 'INTERACTIVE TUTORIAL • STEP 2 OF 3',
        text: 'Awesome! Next, test cardinal directions (fixed North/South/East/West). Notice the red NORTH arrow rotated to the RIGHT. Tap the RIGHT "N" pad—or press D / →!',
        actionHint: this.isCoarse ? 'Tap NORTH (Right) to continue' : 'Click NORTH (Right) or press D / →',
        showNextBtn: false,
      });
    } else {
      // Ready to launch Lab 1
      this.tutorialWaitingInput = false;
      markTutorialComplete();
      labAudio.playUnlock();
      this.overlay.showTutorialBanner({
        stepLabel: 'INTERACTIVE TUTORIAL • STEP 3 OF 3',
        text: 'You are ready! Remember: fast, accurate answers build Streak Multipliers (up to x5). Let us discover whether language traps thought—or gently nudges attention!',
        actionHint: 'Ready for Lab 1: Color Boundary Lab',
        showNextBtn: true,
        nextLabel: 'ENTER LAB 1',
      });
    }
  }

  advanceTutorialNext(): void {
    if (this.screenState !== 'tutorial') return;
    labAudio.playClick();
    this.overlay.hideTutorialBanner();
    this.startLevel(1);
  }

  skipTutorial(): void {
    labAudio.playClick();
    markTutorialComplete();
    this.overlay.hideTutorialBanner();
    this.startLevel(1);
  }

  startLevel(levelId: LevelId): void {
    this.levelId = levelId;
    this.trials = buildLevelTrials(levelId);
    this.trialIndex = 0;
    this.results = [];
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.maxStreak = 0;
    this.timeRemainingSec = LEVEL_META[levelId].durationSec;
    this.trialElapsedMs = 0;
    this.shownBoundaryRule = false;
    this.shownMentalCompassRule = false;
    this.lastTickSecond = -1;
    this.paused = false;

    this.titleEmblem.setVisible(false);
    this.overlay.hideTutorialBanner();
    this.overlay.showGameplayHud(true);
    this.layoutArena(this.scale.width, this.scale.height);

    // Show auto-triggered friendly Lab Briefing first
    this.screenState = 'briefing';
    this.pendingBriefingKind = 'levelStart';
    this.centerContainer.setVisible(true);
    this.pads.forEach((p) => p.container.setVisible(true));
    this.refreshCurrentTrialVisuals();
    this.syncHud();
    this.overlay.showBriefing(LEVEL_BRIEFINGS[levelId]);
  }

  onBriefingDismissed(): void {
    labAudio.playClick();
    this.pendingBriefingKind = null;
    this.screenState = 'playing';
    this.trialElapsedMs = 0;
    this.syncHud();
    this.refreshCurrentTrialVisuals();
  }

  setModalPaused(paused: boolean): void {
    this.paused = paused;
  }

  // ---- INPUT & TRIAL EVALUATION ----

  handleSlotInput(slot: PadSlot): void {
    if (this.paused || this.feedbackCooldownMs > 0) return;

    if (this.screenState === 'tutorial') {
      if (!this.tutorialWaitingInput) return;
      const expected = this.tutorialStep === 0 ? 0 : 1;
      if (slot === expected) {
        labAudio.playCorrect(2);
        this.spawnBurst(this.pads[slot].baseX, this.pads[slot].baseY, this.pads[slot].accentColor, 18);
        this.spawnFloatingText(this.pads[slot].baseX, this.pads[slot].baseY - 24, 'NICE!', '#2ee59d');
        this.tutorialWaitingInput = false;
        this.time.delayedCall(420, () => {
          if (this.screenState === 'tutorial') {
            this.setupTutorialStep(this.tutorialStep + 1);
          }
        });
      } else {
        labAudio.playWrong();
        this.spawnFloatingText(this.pads[slot].baseX, this.pads[slot].baseY - 24, 'Try the highlighted pad!', '#ff6b7a');
        this.highlightCorrectPad(expected as PadSlot);
      }
      return;
    }

    if (this.screenState !== 'playing') return;
    const trial = this.trials[this.trialIndex];
    if (!trial || trial.kind === 'myth') return;

    const reactionMs = Math.max(120, Math.round(this.trialElapsedMs));
    let expectedSlot: PadSlot = 0;
    if (trial.kind === 'color') {
      const cat = COLOR_CATEGORIES.find((c) => c.id === trial.category);
      expectedSlot = cat ? cat.slot : 0;
    } else if (trial.kind === 'compass') {
      const slots = getSlotCardinals(trial.northAngleDeg);
      expectedSlot = Math.max(0, slots.indexOf(trial.targetDir)) as PadSlot;
    }

    const isCorrect = slot === expectedSlot;
    this.results.push({
      kind: trial.kind,
      correct: isCorrect,
      reactionMs,
      isBoundaryEdge: trial.kind === 'color' ? trial.isBoundaryEdge : undefined,
      mentalCompassMode: trial.kind === 'compass' ? trial.mentalCompassMode : undefined,
    });

    const pad = this.pads[slot];
    if (isCorrect) {
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      const mult = this.getMultiplier();
      const speedBonus = reactionMs < 900 ? 60 : reactionMs < 1400 ? 35 : 10;
      const pts = (100 + speedBonus) * mult;
      this.score += pts;

      labAudio.playCorrect(this.streak);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(14);
      }
      this.spawnBurst(pad.baseX, pad.baseY, pad.accentColor, 20);
      this.triggerPulseRing(pad.accentColor);
      this.spawnFloatingText(
        pad.baseX,
        pad.baseY - 28,
        `${reactionMs} ms • +${pts}${mult > 1 ? ` (x${mult})` : ''}`,
        '#2ee59d'
      );
      this.tweens.add({
        targets: this.centerContainer,
        scale: 1.12,
        duration: 90,
        yoyo: true,
        ease: 'Quad.easeOut',
      });
    } else {
      this.streak = 0;
      labAudio.playWrong();
      this.triggerPulseRing(0xff6b7a);
      this.spawnFloatingText(pad.baseX, pad.baseY - 28, 'Missed — Check Highlight', '#ff6b7a');
      this.highlightCorrectPad(expectedSlot);
      this.tweens.add({
        targets: this.centerContainer,
        x: this.cx + 9,
        duration: 50,
        yoyo: true,
        repeat: 2,
        onComplete: () => this.centerContainer.setX(this.cx),
      });
    }

    this.feedbackCooldownMs = 260;
    this.syncHud();

    this.time.delayedCall(280, () => {
      this.advanceToNextTrial();
    });
  }

  onMythAnswered(choice: 'myth' | 'nudge'): void {
    const trial = this.trials[this.trialIndex];
    if (!trial || trial.kind !== 'myth') return;
    const correct = choice === trial.correctAnswer;
    this.results.push({
      kind: 'myth',
      correct,
      reactionMs: Math.round(this.trialElapsedMs),
    });
    if (correct) {
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.score += 200 * this.getMultiplier();
      labAudio.playCorrect(this.streak);
    } else {
      this.streak = 0;
      labAudio.playWrong();
    }
    this.syncHud();
  }

  onMythContinue(): void {
    labAudio.playClick();
    this.screenState = 'playing';
    this.advanceToNextTrial();
  }

  private advanceToNextTrial(): void {
    if (this.screenState !== 'playing' && this.screenState !== 'myth') return;
    this.trialIndex += 1;
    this.trialElapsedMs = 0;

    if (this.trialIndex >= this.trials.length) {
      this.finishLevel(false);
      return;
    }

    const nextTrial = this.trials[this.trialIndex];

    // Auto-trigger friendly explanation pop-up when a new mid-level rule arrives!
    if (
      this.levelId === 1 &&
      nextTrial.kind === 'color' &&
      nextTrial.isBoundaryEdge &&
      !this.shownBoundaryRule
    ) {
      this.shownBoundaryRule = true;
      this.screenState = 'briefing';
      this.pendingBriefingKind = 'midRule';
      this.refreshCurrentTrialVisuals();
      this.syncHud();
      this.overlay.showBriefing(MID_LEVEL_RULES.boundaryEdge);
      return;
    }

    if (
      this.levelId === 2 &&
      nextTrial.kind === 'compass' &&
      nextTrial.mentalCompassMode &&
      !this.shownMentalCompassRule
    ) {
      this.shownMentalCompassRule = true;
      this.screenState = 'briefing';
      this.pendingBriefingKind = 'midRule';
      this.refreshCurrentTrialVisuals();
      this.syncHud();
      this.overlay.showBriefing(MID_LEVEL_RULES.mentalCompass);
      return;
    }

    if (nextTrial.kind === 'myth') {
      this.screenState = 'myth';
      this.syncHud();
      this.overlay.showMythTrial(nextTrial);
      return;
    }

    if (nextTrial.kind === 'compass') {
      this.compassTargetRad = Phaser.Math.DegToRad(nextTrial.northAngleDeg);
      labAudio.playWhoosh();
    }

    this.refreshCurrentTrialVisuals();
    this.syncHud();
  }

  private finishLevel(timedOut: boolean): void {
    this.screenState = timedOut ? 'gameover' : 'report';
    if (!timedOut) {
      // Time bonus
      this.score += Math.round(this.timeRemainingSec * 8);
      labAudio.playUnlock();
    } else {
      labAudio.playWrong();
    }

    const timedResults = this.results.filter((r) => r.kind !== 'myth');
    const avgReactionMs =
      timedResults.length > 0
        ? timedResults.reduce((acc, r) => acc + r.reactionMs, 0) / timedResults.length
        : 0;

    const avgOf = (arr: TrialResult[]) =>
      arr.length > 0 ? arr.reduce((a, r) => a + r.reactionMs, 0) / arr.length : 0;

    const colorCore = this.results.filter((r) => r.kind === 'color' && !r.isBoundaryEdge);
    const colorBound = this.results.filter((r) => r.kind === 'color' && r.isBoundaryEdge);
    const compStd = this.results.filter((r) => r.kind === 'compass' && !r.mentalCompassMode);
    const compMental = this.results.filter((r) => r.kind === 'compass' && r.mentalCompassMode);
    const mythRes = this.results.filter((r) => r.kind === 'myth');

    const correctCount = this.results.filter((r) => r.correct).length;
    const accuracy = this.results.length > 0 ? correctCount / this.results.length : 0;
    const passed = !timedOut && accuracy >= 0.5;

    const stats: LevelStats = {
      levelId: this.levelId,
      score: this.score,
      correctCount,
      totalCount: this.results.length,
      maxStreak: this.maxStreak,
      avgReactionMs,
      colorCoreAvgMs: avgOf(colorCore),
      colorBoundaryAvgMs: avgOf(colorBound),
      compassStandardAvgMs: avgOf(compStd),
      compassMentalAvgMs: avgOf(compMental),
      mythCorrect: mythRes.filter((r) => r.correct).length,
      mythTotal: mythRes.length,
      timeRemainingSec: this.timeRemainingSec,
    };

    recordLevelProgress(this.levelId, Math.round(this.score), avgReactionMs, passed);
    this.overlay.showLabReport(stats, timedOut);
  }

  // ---- VISUAL RENDERING ----

  private refreshCurrentTrialVisuals(): void {
    if (this.screenState === 'title') return;
    const trial = this.trials[this.trialIndex];
    if (!trial || trial.kind === 'myth') return;

    if (trial.kind === 'color') {
      // Draw 4 color-wheel category pads
      for (let i = 0; i < 4; i++) {
        const cat = COLOR_CATEGORIES[i];
        const pad = this.pads[cat.slot];
        pad.accentColor = cat.colorInt;
        pad.mainText.setText(cat.label);
        pad.subText.setText(cat.sublabel);
        this.drawPadCircle(pad, cat.colorInt, true);
      }
      // Draw central color swatch lens
      const swatchR = Math.max(36, this.padRadius * 0.92);
      this.centerSwatchGfx.clear();
      this.centerSwatchGfx.fillStyle(0x0b152a, 1);
      this.centerSwatchGfx.fillCircle(0, 0, swatchR + 10);
      this.centerSwatchGfx.lineStyle(3, 0x38e2ff, 0.7);
      this.centerSwatchGfx.strokeCircle(0, 0, swatchR + 10);
      this.centerSwatchGfx.fillStyle(trial.colorInt, 1);
      this.centerSwatchGfx.fillCircle(0, 0, swatchR);
      this.centerSwatchGfx.lineStyle(2, 0xffffff, 0.5);
      this.centerSwatchGfx.strokeCircle(0, 0, swatchR - 4);

      this.centerMainText.setText('').setVisible(false);
      this.centerSubText
        .setText(trial.isBoundaryEdge ? 'EDGE BLUE' : 'SWATCH')
        .setY(swatchR + 24)
        .setColor(trial.isBoundaryEdge ? '#ffd166' : '#93c5fd')
        .setVisible(true);
    } else if (trial.kind === 'compass') {
      const slotDirs = getSlotCardinals(trial.northAngleDeg);
      const dirNames: Record<CardinalDir, string> = {
        N: 'NORTH',
        E: 'EAST',
        S: 'SOUTH',
        W: 'WEST',
      };
      for (let i = 0; i < 4; i++) {
        const dir = slotDirs[i];
        const pad = this.pads[i];
        const isNorth = dir === 'N';
        const col = isNorth ? 0xff5c74 : 0x2a6df4;
        pad.accentColor = col;
        if (trial.mentalCompassMode && !isNorth) {
          pad.mainText.setText('•');
          pad.subText.setText('Compass');
          this.drawPadCircle(pad, 0x264173, false);
        } else {
          pad.mainText.setText(dir);
          pad.subText.setText(dirNames[dir]);
          this.drawPadCircle(pad, col, isNorth);
        }
      }

      // Draw central compass target mission lens
      const lensR = Math.max(42, this.padRadius * 0.95);
      this.centerSwatchGfx.clear();
      this.centerSwatchGfx.fillStyle(0x0d1b36, 0.96);
      this.centerSwatchGfx.fillCircle(0, 0, lensR + 8);
      this.centerSwatchGfx.lineStyle(3, 0xffd166, 0.9);
      this.centerSwatchGfx.strokeCircle(0, 0, lensR + 8);

      const targetName = dirNames[trial.targetDir];
      this.centerMainText
        .setText(trial.targetDir)
        .setFontSize(this.padRadius < 50 ? '26px' : '34px')
        .setColor('#ffd166')
        .setY(-8)
        .setVisible(true);
      this.centerSubText
        .setText(`FIND ${targetName}`)
        .setY(22)
        .setColor('#f8fafc')
        .setVisible(true);
    }
  }

  private drawPadCircle(pad: PadVisual, fillHex: number, vibrant: boolean): void {
    const r = pad.radius;
    pad.bg.clear();
    // Outer glow ring
    pad.bg.fillStyle(fillHex, vibrant ? 0.24 : 0.14);
    pad.bg.fillCircle(0, 0, r + 7);
    // Main disc
    pad.bg.fillStyle(0x0f1d38, 0.94);
    pad.bg.fillCircle(0, 0, r);
    // Colored top/inner ring
    pad.bg.lineStyle(vibrant ? 4.5 : 3, fillHex, 1);
    pad.bg.strokeCircle(0, 0, r - 2);
    // Color dot indicator at top of disc
    pad.bg.fillStyle(fillHex, 1);
    pad.bg.fillCircle(0, -r + 12, 5);
  }

  private highlightCorrectPad(slot: PadSlot): void {
    const pad = this.pads[slot];
    this.tweens.add({
      targets: pad.container,
      scale: 1.18,
      duration: 130,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 75 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.22,
        radius: 3 + Math.random() * 3.5,
        color,
      });
    }
  }

  private triggerPulseRing(color: number): void {
    this.pulseRingColor = color;
    this.pulseRingAlpha = 0.85;
    this.pulseRingRadius = this.padRadius;
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const txt = this.add
      .text(x, y, text, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        color,
        stroke: '#071022',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.tweens.add({
      targets: txt,
      y: y - 42,
      alpha: 0,
      duration: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private getMultiplier(): number {
    if (this.streak >= 8) return 5;
    if (this.streak >= 5) return 4;
    if (this.streak >= 3) return 3;
    if (this.streak >= 2) return 2;
    return 1;
  }

  private syncHud(): void {
    const trial = this.trials[this.trialIndex];
    const mission =
      trial && trial.kind !== 'myth'
        ? trial.prompt
        : trial?.kind === 'myth'
        ? 'Evaluate the psycholinguistics claim!'
        : LEVEL_META[this.levelId].subtitle;

    this.overlay.updateHud({
      levelLabel: LEVEL_META[this.levelId].shortTitle,
      trialIndex: this.trialIndex,
      totalTrials: this.trials.length || 1,
      score: this.score,
      streak: this.streak,
      multiplier: this.getMultiplier(),
      timeRemainingSec: this.timeRemainingSec,
      missionText: mission,
    });
  }

  // ---- UPDATE & DETERMINISTIC SIM ----

  update(_time: number, delta: number): void {
    const dtMs = Math.min(delta, 50);
    this.simStep(dtMs);
    this.pollHardwareGamepad();
  }

  simStep(dtMs: number): void {
    const dtSec = dtMs / 1000;
    this.radarSweepRad = (this.radarSweepRad + dtSec * 0.75) % (Math.PI * 2);

    if (this.feedbackCooldownMs > 0) {
      this.feedbackCooldownMs = Math.max(0, this.feedbackCooldownMs - dtMs);
    }

    // Smooth compass rotation interpolation
    const diff = Phaser.Math.Angle.Wrap(this.compassTargetRad - this.compassCurrentRad);
    this.compassCurrentRad += diff * Math.min(1, dtSec * 10);

    if (this.screenState === 'title') {
      this.titleEmblem.rotation += dtSec * 0.14;
    }

    if (this.screenState === 'playing' && !this.paused) {
      this.trialElapsedMs += dtMs;
      this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dtSec);

      const secInt = Math.ceil(this.timeRemainingSec);
      if (secInt <= 10 && secInt > 0 && secInt !== this.lastTickSecond) {
        this.lastTickSecond = secInt;
        labAudio.playTick();
      }
      this.syncHud();

      if (this.timeRemainingSec <= 0) {
        this.finishLevel(true);
      }
    }

    // Update burst particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }

    if (this.pulseRingAlpha > 0) {
      this.pulseRingRadius += dtSec * 360;
      this.pulseRingAlpha = Math.max(0, this.pulseRingAlpha - dtSec * 2.1);
    }

    this.drawDynamicRadarAndFx();
  }

  private drawDynamicRadarAndFx(): void {
    this.radarGraphics.clear();
    this.arenaGraphics.clear();
    this.fxGraphics.clear();

    const rOuter = this.arenaRadius + this.padRadius + 14;

    // Concentric Coordinate Radar Plotter rings
    this.radarGraphics.lineStyle(1.5, 0x38e2ff, 0.16);
    this.radarGraphics.strokeCircle(this.cx, this.cy, rOuter);
    this.radarGraphics.strokeCircle(this.cx, this.cy, this.arenaRadius);
    this.radarGraphics.strokeCircle(this.cx, this.cy, this.arenaRadius * 0.52);

    // Polar crosshairs
    this.radarGraphics.lineStyle(1, 0x38e2ff, 0.12);
    this.radarGraphics.lineBetween(this.cx - rOuter, this.cy, this.cx + rOuter, this.cy);
    this.radarGraphics.lineBetween(this.cx, this.cy - rOuter, this.cx, this.cy + rOuter);

    // Subtle rotating radar sweep wedge
    this.radarGraphics.fillStyle(0x38e2ff, 0.055);
    this.radarGraphics.slice(
      this.cx,
      this.cy,
      rOuter,
      this.radarSweepRad,
      this.radarSweepRad + 0.55,
      false
    );
    this.radarGraphics.fillPath();

    // Arena-specific ring highlights (Color Wheel vs Cardinal Compass Needle)
    const trial = this.trials[this.trialIndex];
    if (this.screenState !== 'title' && trial && trial.kind === 'color') {
      // Vibrant 4-quadrant spectral color-wheel arc around the arena
      const arcColors = [0x57d4ff, 0x1c4ed8, 0x1fd689, 0x9354ff];
      for (let i = 0; i < 4; i++) {
        const startA = -Math.PI * 0.75 + i * (Math.PI * 0.5);
        const endA = startA + Math.PI * 0.5;
        this.arenaGraphics.lineStyle(5, arcColors[i], 0.45);
        this.arenaGraphics.beginPath();
        this.arenaGraphics.arc(this.cx, this.cy, this.arenaRadius, startA, endA, false);
        this.arenaGraphics.strokePath();
      }
    } else if (this.screenState !== 'title' && trial && trial.kind === 'compass') {
      // Golden compass ring + animated bright red-gold North needle pointing toward True North!
      this.arenaGraphics.lineStyle(4, 0xffd166, 0.45);
      this.arenaGraphics.strokeCircle(this.cx, this.cy, this.arenaRadius);

      // Degree ticks
      for (let deg = 0; deg < 360; deg += 15) {
        const rad = Phaser.Math.DegToRad(deg);
        const inner = deg % 45 === 0 ? this.arenaRadius - 12 : this.arenaRadius - 6;
        this.arenaGraphics.lineStyle(deg % 45 === 0 ? 2 : 1, 0xffd166, 0.35);
        this.arenaGraphics.lineBetween(
          this.cx + Math.cos(rad) * inner,
          this.cy + Math.sin(rad) * inner,
          this.cx + Math.cos(rad) * this.arenaRadius,
          this.cy + Math.sin(rad) * this.arenaRadius
        );
      }

      // Red North Needle from center toward True North slot
      const northScreenRad = this.compassCurrentRad - Math.PI / 2;
      const needleLen = this.arenaRadius - this.padRadius - 10;
      const tipX = this.cx + Math.cos(northScreenRad) * needleLen;
      const tipY = this.cy + Math.sin(northScreenRad) * needleLen;
      const perp = northScreenRad + Math.PI / 2;
      const baseHalf = 10;
      const startDist = this.padRadius * 0.95 + 12;
      const bx = this.cx + Math.cos(northScreenRad) * startDist;
      const by = this.cy + Math.sin(northScreenRad) * startDist;

      this.arenaGraphics.fillStyle(0xff5c74, 0.95);
      this.arenaGraphics.fillTriangle(
        tipX,
        tipY,
        bx + Math.cos(perp) * baseHalf,
        by + Math.sin(perp) * baseHalf,
        bx - Math.cos(perp) * baseHalf,
        by - Math.sin(perp) * baseHalf
      );
    }

    // Pulse ring & burst particles
    if (this.pulseRingAlpha > 0) {
      this.fxGraphics.lineStyle(4, this.pulseRingColor, this.pulseRingAlpha);
      this.fxGraphics.strokeCircle(this.cx, this.cy, this.pulseRingRadius);
    }
    for (const p of this.particles) {
      const alpha = 1 - p.life / p.maxLife;
      this.fxGraphics.fillStyle(p.color, alpha);
      this.fxGraphics.fillCircle(p.x, p.y, p.radius * alpha);
    }
  }

  private pollHardwareGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads?.[0];
    if (!gp) return;

    const pressed = (idx: number): boolean => Boolean(gp.buttons[idx]?.pressed);
    const edge = (idx: number): boolean => pressed(idx) && !this.lastGamepadButtons[idx];

    if (this.screenState === 'playing' || this.screenState === 'tutorial') {
      if (edge(12) || edge(3)) this.handleSlotInput(0); // D-pad Up / Y
      else if (edge(15) || edge(1)) this.handleSlotInput(1); // D-pad Right / B
      else if (edge(13) || edge(0)) this.handleSlotInput(2); // D-pad Down / A
      else if (edge(14) || edge(2)) this.handleSlotInput(3); // D-pad Left / X
    }

    this.lastGamepadButtons = gp.buttons.map((b) => Boolean(b?.pressed));
  }

  // ---- DEBUG / STATE SNAPSHOT FOR window.game ----

  getStateSnapshot(): GameStateSnapshot {
    const correctCount = this.results.filter((r) => r.correct).length;
    const lastRes = this.results[this.results.length - 1];
    return {
      screen: this.screenState,
      level: this.levelId,
      score: Math.round(this.score),
      lives: this.lives,
      streak: this.streak,
      multiplier: this.getMultiplier(),
      trialIndex: this.trialIndex,
      totalTrials: this.trials.length,
      timeRemaining: Math.round(this.timeRemainingSec * 10) / 10,
      player: {
        activeLab: LEVEL_META[this.levelId].name,
        lastReactionMs: lastRes ? lastRes.reactionMs : 0,
        accuracyPct:
          this.results.length > 0 ? Math.round((correctCount / this.results.length) * 100) : 100,
      },
    };
  }
}
