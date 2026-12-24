import Phaser from 'phaser';
import { CLASSROOM_LOOPS, OPERANT_SCENARIOS } from '../content';
import type { LabAudio } from '../audio';
import type { OverlayUI, Stage3ScheduleViewState } from '../ui/OverlayUI';
import type {
  ConceptId,
  GameScreen,
  HudSnapshot,
  LabStage,
  OperantToolId,
  ScheduleType
} from '../types';

interface DraggableStation {
  id: string;
  container: Phaser.GameObjects.Container;
  homeX: number;
  homeY: number;
  bg: Phaser.GameObjects.Graphics;
  glow: Phaser.GameObjects.Graphics;
  enabled: boolean;
}

const VARIABLE_REWARD_PATTERN = [false, true, false, false, true, true, false, true, false, true];

export class LabScene extends Phaser.Scene {
  private audio!: LabAudio;
  private ui!: OverlayUI;

  // Core game state
  public screen: GameScreen = 'title';
  public stage: LabStage = 'classical';
  public score = 0;
  public habitStrength = 20;
  public distractionWeight = 35;
  public tutorialStep = 0; // 0: try bell alone, 1..3: pair bell+treat, 4: bell-only test
  public classicalPairings = 0;
  public operantIndex = 0;
  public schedulePhase: 'experiment' | 'classroom' = 'experiment';

  private unlockedConcepts = new Set<ConceptId>();
  private seenConcepts = new Set<ConceptId>();

  // Classical pairing state
  private bellWindowTimer = 0;
  private bellWindowMax = 4.5;
  private isDistracted = false;
  private distractionShownInStage1 = false;
  private distractionCooldown = 0;

  // Schedule experiment state (Stage 3A)
  private scheduleType: ScheduleType = 'fixed';
  private fixedTrials = 0;
  private variableTrials = 0;
  private fixedStickiness = 28;
  private variableStickiness = 28;
  private fixedPips: boolean[] = [];
  private variablePips: boolean[] = [];
  private testingPause = false;
  private pauseStep = 0;
  private pauseCompleted = false;

  // Classroom loop state (Stage 3B)
  private classroomIndex = 0;

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private rugHighlight!: Phaser.GameObjects.Graphics;
  private dropZoneRing!: Phaser.GameObjects.Graphics;
  private barnabyShadow!: Phaser.GameObjects.Ellipse;
  private barnaby!: Phaser.GameObjects.Sprite;
  private barnabyBubble!: Phaser.GameObjects.Container;
  private barnabyBubbleBg!: Phaser.GameObjects.Graphics;
  private barnabyBubbleText!: Phaser.GameObjects.Text;
  private propSprite!: Phaser.GameObjects.Sprite;
  private distractionSprite!: Phaser.GameObjects.Sprite;
  private redirectCueContainer!: Phaser.GameObjects.Container;

  // Balance Scale Fulcrum display
  private fulcrumContainer!: Phaser.GameObjects.Container;
  private fulcrumGraphics!: Phaser.GameObjects.Graphics;
  private fulcrumLabel!: Phaser.GameObjects.Text;
  private fulcrumMeterText!: Phaser.GameObjects.Text;
  private currentBeamAngle = 0.14;
  private beamAngularVel = 0;

  // Schedule Meter display (Stage 3A)
  private scheduleMeterContainer!: Phaser.GameObjects.Container;
  private scheduleMeterGraphics!: Phaser.GameObjects.Graphics;
  private scheduleFixedText!: Phaser.GameObjects.Text;
  private scheduleVarText!: Phaser.GameObjects.Text;

  // Interactive draggable stations
  private stations: DraggableStation[] = [];
  private pairingRing!: Phaser.GameObjects.Graphics;
  private sparkles!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Layout coordinates
  private centerX = 640;
  private centerY = 360;
  private matCenterX = 640;
  private matCenterY = 385;
  private isPortrait = false;
  private animTime = 0;
  private celebrateTimer = 0;

  // Bound handlers for cleanup
  private onResizeBound!: (gameSize: Phaser.Structs.Size) => void;

  constructor(audio: LabAudio, ui: OverlayUI) {
    super({ key: 'LabScene' });
    this.audio = audio;
    this.ui = ui;
  }

  init(): void {

    // Reset per-run flags safely for singleton scene restarts
    this.screen = 'title';
    this.stage = 'classical';
    this.score = 0;
    this.habitStrength = 20;
    this.distractionWeight = 38;
    this.tutorialStep = 0;
    this.classicalPairings = 0;
    this.operantIndex = 0;
    this.schedulePhase = 'experiment';
    this.bellWindowTimer = 0;
    this.isDistracted = false;
    this.distractionShownInStage1 = false;
    this.distractionCooldown = 0;

    this.scheduleType = 'fixed';
    this.fixedTrials = 0;
    this.variableTrials = 0;
    this.fixedStickiness = 28;
    this.variableStickiness = 28;
    this.fixedPips = [];
    this.variablePips = [];
    this.testingPause = false;
    this.pauseStep = 0;
    this.pauseCompleted = false;
    this.classroomIndex = 0;
    this.celebrateTimer = 0;

    this.unlockedConcepts.clear();
    this.seenConcepts.clear();
    this.stations = [];
  }

  preload(): void {
    this.load.image('lab_floor', 'assets/backgrounds/lab_floor.png');
    this.load.spritesheet('barnaby', 'assets/sprites/barnaby_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512
    });
    this.load.spritesheet('lab_tools', 'assets/sprites/lab_tools_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512
    });
    this.load.spritesheet('classroom_props', 'assets/sprites/classroom_props_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512
    });
  }

  create(): void {
    this.createSparkleTexture();

    // Background lab floor
    this.bgImage = this.add.image(0, 0, 'lab_floor').setOrigin(0.5);

    // Subtle soft drop-zone highlight on the training mat
    this.rugHighlight = this.add.graphics();
    this.dropZoneRing = this.add.graphics();
    this.pairingRing = this.add.graphics();

    // Barnaby shadow + sprite
    this.barnabyShadow = this.add.ellipse(0, 0, 120, 36, 0x5c4632, 0.18);
    this.barnaby = this.add.sprite(0, 0, 'barnaby', 0).setOrigin(0.5, 0.78);

    // Side prop (vacuum, books, cushion, etc.)
    this.propSprite = this.add.sprite(0, 0, 'classroom_props', 1).setOrigin(0.5).setVisible(false);

    // Distraction butterfly
    this.distractionSprite = this.add
      .sprite(0, 0, 'classroom_props', 0)
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(14);

    // Gentle redirection cue over Barnaby when distracted
    this.redirectCueContainer = this.createRedirectCue();
    this.redirectCueContainer.setVisible(false).setDepth(18);

    // Barnaby speech/thought bubble
    this.barnabyBubble = this.add.container(0, 0).setDepth(16);
    this.barnabyBubbleBg = this.add.graphics();
    this.barnabyBubbleText = this.add
      .text(0, 0, 'Woof! Ready to learn!', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        color: '#473225',
        align: 'center'
      })
      .setOrigin(0.5);
    this.barnabyBubble.add([this.barnabyBubbleBg, this.barnabyBubbleText]);

    // Balance Scale Fulcrum Apparatus
    this.createFulcrumWidget();

    // Schedule Meter Apparatus (Stage 3A)
    this.createScheduleMeterWidget();

    // Sparkling praise particles
    this.sparkles = this.add
      .particles(0, 0, 'sparkle_star', {
        speed: { min: 65, max: 190 },
        angle: { min: 0, max: 360 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 450, max: 850 },
        tint: [0xf5c451, 0x8cc5a2, 0x8ac4e8, 0xf28c7d, 0xffffff],
        emitting: false
      })
      .setDepth(25);

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
    });

    // Global drag handlers
    this.input.on('drag', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container, dragX: number, dragY: number) => {
      obj.x = dragX;
      obj.y = dragY;
      this.updateDropZoneFeedback(dragX, dragY);
    });

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container) => {
      const station = this.stations.find((s) => s.container === obj);
      if (!station) return;
      this.dropZoneRing.clear();

      const distToMat = Phaser.Math.Distance.Between(obj.x, obj.y, this.matCenterX, this.matCenterY);
      const dropRadius = this.isPortrait ? 130 : 165;

      // Return station smoothly to its home slot
      this.tweens.add({
        targets: obj,
        x: station.homeX,
        y: station.homeY,
        duration: 210,
        ease: 'Back.easeOut'
      });

      if (distToMat <= dropRadius) {
        this.handleStationActivated(station.id);
      }
    });

    // Tell UI overlay we are ready to start
    this.ui?.setSceneReady(true);
    this.updateBubble('Hi! I’m Barnaby! 🐾');
    this.pushHudSnapshot();
  }

  private createSparkleTexture(): void {
    if (this.textures.exists('sparkle_star')) return;
    const size = 32;
    const tex = this.textures.createCanvas('sparkle_star', size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    const cx = size / 2;
    const cy = size / 2;
    const outer = 14;
    const inner = 5;
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    tex.refresh();
  }

  private createRedirectCue(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    const bg = this.add.graphics();
    bg.fillStyle(0xfff4ec, 0.96);
    bg.lineStyle(3, 0xf28c7d, 1);
    bg.fillRoundedRect(-96, -24, 192, 48, 24);
    bg.strokeRoundedRect(-96, -24, 192, 48, 24);

    const txt = this.add
      .text(0, 0, '✨ Guide Focus Back', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '17px',
        color: '#C95B4C'
      })
      .setOrigin(0.5);

    c.add([bg, txt]);
    c.setInteractive(new Phaser.Geom.Rectangle(-96, -24, 192, 48), Phaser.Geom.Rectangle.Contains);
    c.on('pointerdown', () => {
      if (!this.isDistracted) return;
      this.resolveGentleRedirection();
    });
    return c;
  }

  private createFulcrumWidget(): void {
    this.fulcrumContainer = this.add.container(0, 0).setDepth(12);
    this.fulcrumGraphics = this.add.graphics();
    this.fulcrumLabel = this.add
      .text(0, -68, 'Balance Scale Fulcrum', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '15px',
        color: '#6B4A35'
      })
      .setOrigin(0.5);
    const leftPanLbl = this.add
      .text(-76, 38, 'Habit', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '11px',
        color: '#4A8B64',
        fontStyle: 'bold'
      })
      .setOrigin(0.5);
    const rightPanLbl = this.add
      .text(76, 38, 'Distraction', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '11px',
        color: '#C95B4C',
        fontStyle: 'bold'
      })
      .setOrigin(0.5);
    this.fulcrumMeterText = this.add
      .text(0, 62, 'Habit Strength: 20%', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#4A8B64',
        fontStyle: 'bold'
      })
      .setOrigin(0.5);

    this.fulcrumContainer.add([
      this.fulcrumGraphics,
      this.fulcrumLabel,
      leftPanLbl,
      rightPanLbl,
      this.fulcrumMeterText
    ]);
  }

  private createScheduleMeterWidget(): void {
    this.scheduleMeterContainer = this.add.container(0, 0).setDepth(12).setVisible(false);
    this.scheduleMeterGraphics = this.add.graphics();
    this.scheduleFixedText = this.add
      .text(-132, -46, 'Fixed Ratio: 28%', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#3A7CA5',
        fontStyle: 'bold'
      })
      .setOrigin(0, 0.5);
    this.scheduleVarText = this.add
      .text(-132, 16, 'Variable Ratio: 28%', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#4A8B64',
        fontStyle: 'bold'
      })
      .setOrigin(0, 0.5);
    this.scheduleMeterContainer.add([
      this.scheduleMeterGraphics,
      this.scheduleFixedText,
      this.scheduleVarText
    ]);
  }

  public startNewGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('click');

    this.screen = 'playing';
    this.stage = 'classical';
    this.score = 0;
    this.habitStrength = 18;
    this.distractionWeight = 42;
    this.tutorialStep = 0;
    this.classicalPairings = 0;
    this.operantIndex = 0;
    this.schedulePhase = 'experiment';
    this.bellWindowTimer = 0;
    this.isDistracted = false;
    this.distractionShownInStage1 = false;

    this.scheduleType = 'fixed';
    this.fixedTrials = 0;
    this.variableTrials = 0;
    this.fixedStickiness = 28;
    this.variableStickiness = 28;
    this.fixedPips = [];
    this.variablePips = [];
    this.testingPause = false;
    this.pauseStep = 0;
    this.pauseCompleted = false;
    this.classroomIndex = 0;

    this.unlockedConcepts.clear();
    this.seenConcepts.clear();

    this.setupStage1Classical();
    this.pushHudSnapshot();
  }

  public skipToStage(target: LabStage): void {
    this.screen = target === 'complete' ? 'gameover' : 'playing';
    this.stage = target;
    if (target === 'classical') {
      this.setupStage1Classical();
    } else if (target === 'operant') {
      this.unlockedConcepts.add('classical');
      this.seenConcepts.add('classical');
      this.setupStage2Operant(false);
    } else if (target === 'schedules') {
      this.unlockedConcepts.add('classical');
      this.unlockedConcepts.add('operant');
      this.unlockedConcepts.add('positive_reinf');
      this.unlockedConcepts.add('negative_reinf');
      this.unlockedConcepts.add('extinction');
      this.setupStage3Schedules(false);
    } else if (target === 'complete') {
      this.finishLab();
    }
    this.pushHudSnapshot();
  }

  // --- STAGE 1: Interactive Tutorial + Classical Conditioning ---
  private setupStage1Classical(): void {
    this.clearStations();
    this.propSprite.setVisible(false);
    this.distractionSprite.setVisible(false);
    this.redirectCueContainer.setVisible(false);
    this.scheduleMeterContainer.setVisible(false);
    this.ui.renderStage3Panel(null);
    this.barnaby.setFrame(0);
    this.updateBubble('Try ringing the Bell!');

    this.createStation('bell', 0, 'Silver Bell', 'Neutral Cue', 0xfff7e1, 0xe8b954);
    this.createStation('treat', 1, 'Treat Bowl', 'Natural Reward', 0xeef9f1, 0x8cc5a2);
    this.layoutStations();
    this.pushHudSnapshot();
  }

  // --- STAGE 2: Operant Conditioning ---
  private setupStage2Operant(showIntroModal = true): void {
    this.stage = 'operant';
    this.operantIndex = 0;
    this.bellWindowTimer = 0;
    this.isDistracted = false;
    this.distractionSprite.setVisible(false);
    this.redirectCueContainer.setVisible(false);
    this.scheduleMeterContainer.setVisible(false);
    this.ui.renderStage3Panel(null);
    this.clearStations();

    this.createStation('positive', 1, '+ Positive Reinf.', 'Add Reward', 0xeef9f1, 0x8cc5a2);
    this.createStation('negative', 2, '− Negative Reinf.', 'Remove Annoyance', 0xedf6fc, 0x8ac4e8);
    this.createStation('extinction', 3, '○ Extinction', 'Withhold Reward', 0xfff3ec, 0xf28c7d);
    this.layoutStations();

    this.loadOperantScenario(0);
    this.unlockedConcepts.add('operant');
    if (showIntroModal && !this.seenConcepts.has('operant')) {
      this.seenConcepts.add('operant');
      this.ui.showConcept('operant');
    }
    this.pushHudSnapshot();
  }

  private loadOperantScenario(index: number): void {
    const scenario = OPERANT_SCENARIOS[index];
    if (!scenario) {
      this.setupStage3Schedules(true);
      return;
    }
    this.operantIndex = index;
    this.barnaby.setFrame(scenario.barnabyFrame);
    this.updateBubble(scenario.subjectLabel);

    if (scenario.propFrame >= 0) {
      this.propSprite.setFrame(scenario.propFrame).setVisible(true);
    } else {
      this.propSprite.setVisible(false);
    }
    this.pushHudSnapshot();
  }

  // --- STAGE 3: Reinforcement Schedules + Classroom Habit-Loop Board ---
  private setupStage3Schedules(showIntroModal = true): void {
    this.stage = 'schedules';
    this.schedulePhase = 'experiment';
    this.clearStations();
    this.isDistracted = false;
    this.distractionSprite.setVisible(false);
    this.redirectCueContainer.setVisible(false);
    this.propSprite.setVisible(false);
    this.barnaby.setFrame(0);
    this.scheduleMeterContainer.setVisible(true);
    this.updateBubble('Test Fixed vs. Variable!');

    this.unlockedConcepts.add('schedules');
    if (showIntroModal && !this.seenConcepts.has('schedules')) {
      this.seenConcepts.add('schedules');
      this.ui.showConcept('schedules');
    }

    this.layoutScene(this.scale.width, this.scale.height);
    this.syncStage3UI();
    this.pushHudSnapshot();
  }

  public handleScheduleSelect(type: ScheduleType): void {
    if (this.stage !== 'schedules' || this.schedulePhase !== 'experiment' || this.testingPause) return;
    this.audio.play('click');
    this.scheduleType = type;
    this.updateBubble(
      type === 'fixed' ? 'Fixed: Treat every 3rd try!' : 'Variable: Surprise treat!'
    );
    this.syncStage3UI();
    this.pushHudSnapshot();
  }

  public handleScheduleTrial(): void {
    if (this.stage !== 'schedules' || this.schedulePhase !== 'experiment') return;

    if (this.testingPause) {
      this.pauseStep += 1;
      this.audio.play('redirect');
      // Fixed ratio drops sharply during extinction pause; variable stays sticky!
      this.fixedStickiness = Math.max(12, this.fixedStickiness - 24);
      this.variableStickiness = Math.max(68, this.variableStickiness - 5);
      this.fixedPips.push(false);
      this.variablePips.push(false);
      if (this.fixedPips.length > 9) this.fixedPips.shift();
      if (this.variablePips.length > 9) this.variablePips.shift();

      this.habitStrength = this.variableStickiness;
      this.distractionWeight = Math.max(18, 100 - this.variableStickiness);
      this.barnaby.setFrame(1);
      this.updateBubble(`No treat! Variable stays ${Math.round(this.variableStickiness)}% sticky!`);

      if (this.pauseStep >= 3) {
        this.testingPause = false;
        this.pauseCompleted = true;
        this.score += 150;
        this.audio.play('stage_clear');
        this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);
        this.ui.showToast(
          'Aha! Fixed Ratio faded fast, while Variable Ratio stayed ultra-sticky! Ready for Classroom Loops!',
          'praise',
          4200
        );
      }
      this.syncStage3UI();
      this.pushHudSnapshot();
      return;
    }

    if (this.scheduleType === 'fixed') {
      if (this.fixedTrials >= 6) {
        this.ui.showToast('Switch to Variable Ratio (Surprise!) to compare both schedules!', 'redirect');
        return;
      }
      this.fixedTrials += 1;
      const rewarded = this.fixedTrials % 3 === 0;
      this.fixedPips.push(rewarded);
      if (this.fixedPips.length > 9) this.fixedPips.shift();

      if (rewarded) {
        this.audio.play('treat');
        this.audio.play('sparkle');
        this.fixedStickiness = Math.min(82, this.fixedStickiness + 24);
        this.score += 25;
        this.barnaby.setFrame(3);
        this.celebrateTimer = 1.0;
        this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 20);
        this.updateBubble('Yum! Reward on try #' + this.fixedTrials + '!');
      } else {
        this.audio.play('click');
        this.fixedStickiness = Math.min(72, this.fixedStickiness + 6);
        this.barnaby.setFrame(0);
        this.updateBubble(`Good sit! (${this.fixedTrials % 3}/3 toward treat)`);
      }
      this.habitStrength = this.fixedStickiness;
      this.distractionWeight = Math.max(20, 95 - this.fixedStickiness);
    } else {
      if (this.variableTrials >= 6) {
        this.ui.showToast('Now tap "Test No-Reward Pause!" to see which habit stays sticky!', 'redirect');
        return;
      }
      this.variableTrials += 1;
      const rewarded = VARIABLE_REWARD_PATTERN[(this.variableTrials - 1) % VARIABLE_REWARD_PATTERN.length];
      this.variablePips.push(rewarded);
      if (this.variablePips.length > 9) this.variablePips.shift();

      if (rewarded) {
        this.audio.play('treat');
        this.audio.play('sparkle');
        this.variableStickiness = Math.min(96, this.variableStickiness + 22);
        this.score += 30;
        this.barnaby.setFrame(3);
        this.celebrateTimer = 1.0;
        this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 20);
        this.updateBubble('Surprise treat! Extra exciting! ✨');
      } else {
        this.audio.play('click');
        this.variableStickiness = Math.min(90, this.variableStickiness + 8);
        this.barnaby.setFrame(1);
        this.updateBubble('Maybe next try! Staying eager!');
      }
      this.habitStrength = this.variableStickiness;
      this.distractionWeight = Math.max(12, 95 - this.variableStickiness);
    }

    this.syncStage3UI();
    this.pushHudSnapshot();
  }

  public handleSchedulePauseTest(): void {
    if (this.stage !== 'schedules' || this.schedulePhase !== 'experiment') return;
    this.audio.play('bell');
    this.testingPause = true;
    this.pauseStep = 0;
    this.updateBubble('Treats paused! Watch both meters!');
    this.ui.showToast('No treats for 3 tries—tap Practice Sit to compare how fast each habit fades!', 'redirect', 3600);
    this.syncStage3UI();
    this.pushHudSnapshot();
  }

  public enterClassroomBoard(): void {
    this.audio.play('click');
    this.schedulePhase = 'classroom';
    this.classroomIndex = 0;
    this.scheduleMeterContainer.setVisible(false);
    this.loadClassroomScenario(0);
    this.syncStage3UI();
    this.pushHudSnapshot();
  }

  private loadClassroomScenario(idx: number): void {
    const sc = CLASSROOM_LOOPS[idx];
    if (!sc) {
      this.finishLab();
      return;
    }
    this.classroomIndex = idx;
    this.propSprite.setFrame(sc.propFrame).setVisible(true);
    this.barnaby.setFrame(1);
    this.updateBubble(sc.setting);
    this.syncStage3UI();
    this.pushHudSnapshot();
  }

  public handleClassroomChoice(optionId: string): void {
    const sc = CLASSROOM_LOOPS[this.classroomIndex];
    if (!sc) return;
    const picked = sc.options.find((o) => o.id === optionId);
    if (!picked) return;

    if (picked.isCorrect) {
      this.audio.play('sparkle');
      this.score += 100;
      this.habitStrength = Math.min(100, this.habitStrength + 12);
      this.distractionWeight = Math.max(10, this.distractionWeight - 8);
      this.barnaby.setFrame(3);
      this.celebrateTimer = 1.2;
      this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);
      this.ui.showToast(picked.feedback, 'praise', 3400);

      this.time.delayedCall(1100, () => {
        if (this.stage === 'schedules' && this.schedulePhase === 'classroom') {
          this.loadClassroomScenario(this.classroomIndex + 1);
        }
      });
    } else {
      this.audio.play('redirect');
      this.distractionWeight = Math.min(60, this.distractionWeight + 5);
      this.ui.showToast(picked.feedback, 'redirect', 3800);
    }
    this.pushHudSnapshot();
  }

  private finishLab(): void {
    this.stage = 'complete';
    this.screen = 'gameover';
    this.audio.play('stage_clear');
    this.barnaby.setFrame(3);
    this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);
    this.ui.renderStage3Panel(null);
    this.ui.showCompletion(this.score, Array.from(this.unlockedConcepts));
    this.pushHudSnapshot();
  }

  // --- STATION CREATION & INTERACTION ---
  private clearStations(): void {
    for (const s of this.stations) {
      s.container.destroy();
    }
    this.stations = [];
  }

  private createStation(
    id: string,
    toolFrame: number,
    title: string,
    subtitle: string,
    fillColor: number,
    borderColor: number
  ): void {
    const cardW = this.isPortrait ? 114 : 158;
    const cardH = this.isPortrait ? 104 : 114;

    const container = this.add.container(0, 0).setDepth(15);
    const glow = this.add.graphics();
    const bg = this.add.graphics();

    bg.fillStyle(fillColor, 0.96);
    bg.lineStyle(3, borderColor, 1);
    bg.fillRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);
    bg.strokeRoundedRect(-cardW / 2, -cardH / 2, cardW, cardH, 18);

    const icon = this.add.sprite(0, -24, 'lab_tools', toolFrame).setOrigin(0.5);
    const iconScale = this.isPortrait ? 0.175 : 0.215;
    icon.setScale(iconScale);

    const lbl = this.add
      .text(0, 24, title, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: this.isPortrait ? '13px' : '15px',
        color: '#473225',
        align: 'center'
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, 42, subtitle, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: this.isPortrait ? '11px' : '12px',
        color: '#6F5342',
        align: 'center'
      })
      .setOrigin(0.5);

    container.add([glow, bg, icon, lbl, sub]);
    container.setSize(cardW, cardH);
    container.setInteractive({ useHandCursor: true, draggable: true });
    this.input.setDraggable(container);

    // Also allow quick tap/click for effortless mobile & desktop ergonomics!
    let pointerDownTime = 0;
    let startX = 0;
    let startY = 0;
    container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointerDownTime = this.time.now;
      startX = pointer.x;
      startY = pointer.y;
    });
    container.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const moved = Phaser.Math.Distance.Between(startX, startY, pointer.x, pointer.y);
      if (moved < 14 && this.time.now - pointerDownTime < 350) {
        this.handleStationActivated(id);
      }
    });

    this.stations.push({
      id,
      container,
      homeX: 0,
      homeY: 0,
      bg,
      glow,
      enabled: true
    });
  }

  private handleStationActivated(stationId: string): void {
    if (this.screen !== 'playing' || this.ui.isModalOpen()) return;

    if (this.isDistracted) {
      this.audio.play('redirect');
      this.ui.showToast('Barnaby spotted a paper butterfly! Tap "Guide Focus Back" gently first.', 'redirect');
      return;
    }

    if (this.stage === 'classical') {
      this.handleClassicalAction(stationId);
    } else if (this.stage === 'operant') {
      this.handleOperantAction(stationId as OperantToolId);
    }
  }

  private handleClassicalAction(stationId: string): void {
    if (stationId === 'bell') {
      this.audio.play('bell');
      this.tweens.add({
        targets: this.barnaby,
        scaleY: this.barnaby.scaleY * 1.07,
        duration: 110,
        yoyo: true
      });

      if (this.tutorialStep === 0) {
        // Step 0: Neutral stimulus demonstration
        this.tutorialStep = 1;
        this.barnaby.setFrame(2);
        this.updateBubble('Hmm? Just a bell sound...');
        this.ui.showToast(
          'Notice: The bell is a NEUTRAL cue right now! Now ring the Bell, then quickly give a Treat to pair them.',
          'redirect',
          4200
        );
        this.pushHudSnapshot();
        return;
      }

      if (this.classicalPairings >= 3) {
        // Final Test: Bell ALONE triggers conditioned happy anticipation!
        this.audio.play('sparkle');
        this.score += 120;
        this.habitStrength = 92;
        this.distractionWeight = 14;
        this.barnaby.setFrame(3);
        this.celebrateTimer = 1.6;
        this.updateBubble('Yay!! Bell means Treat! 🐾✨');
        this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 25);

        this.unlockedConcepts.add('classical');
        this.seenConcepts.add('classical');
        this.time.delayedCall(900, () => {
          this.ui.showConcept('classical', () => {
            this.setupStage2Operant(true);
          });
        });
        this.pushHudSnapshot();
        return;
      }

      // Open pairing window!
      this.bellWindowTimer = this.bellWindowMax;
      this.barnaby.setFrame(0);
      this.updateBubble('Ding! Now drag or tap the Treat!');
      this.pushHudSnapshot();
    } else if (stationId === 'treat') {
      if (this.tutorialStep === 0) {
        this.audio.play('redirect');
        this.ui.showToast('First, try ringing the Silver Bell alone so we can see how Barnaby reacts!', 'redirect');
        return;
      }

      if (this.classicalPairings >= 3) {
        this.audio.play('redirect');
        this.ui.showToast('Test time! Ring the Silver Bell ALONE (no treat) to see if Barnaby anticipates!', 'redirect');
        return;
      }

      if (this.bellWindowTimer > 0) {
        // Successful Classical Pairing!
        this.bellWindowTimer = 0;
        this.classicalPairings += 1;
        this.score += 60;
        this.habitStrength = Math.min(82, 22 + this.classicalPairings * 20);
        this.distractionWeight = Math.max(18, 42 - this.classicalPairings * 7);
        this.audio.play('treat');
        this.audio.play('sparkle');
        this.barnaby.setFrame(1);
        this.celebrateTimer = 1.1;
        this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 20);
        this.updateBubble(`Paired ${this.classicalPairings}/3! Yummy!`);
        this.ui.showToast(
          `Great pairing (${this.classicalPairings}/3)! Barnaby’s brain is linking Bell → Treat!`,
          'praise',
          2800
        );

        // Trigger a gentle playful distraction after pairing #2
        if (this.classicalPairings === 2 && !this.distractionShownInStage1) {
          this.distractionShownInStage1 = true;
          this.time.delayedCall(1250, () => {
            if (this.stage === 'classical' && this.classicalPairings === 2) {
              this.triggerDistraction();
            }
          });
        }
      } else {
        this.audio.play('redirect');
        this.ui.showToast('Ring the Silver Bell FIRST, then quickly give the Treat so they pair together!', 'redirect');
      }
      this.pushHudSnapshot();
    }
  }

  private handleOperantAction(tool: OperantToolId): void {
    const scenario = OPERANT_SCENARIOS[this.operantIndex];
    if (!scenario) return;

    if (tool === scenario.correctTool) {
      this.audio.play('sparkle');
      if (tool === 'positive') this.audio.play('treat');
      this.score += 100;
      this.habitStrength = Math.min(96, this.habitStrength + 14);
      this.distractionWeight = Math.max(12, this.distractionWeight - 8);
      this.barnaby.setFrame(3);
      this.celebrateTimer = 1.2;
      this.updateBubble('Woof! Great choice! ✨');
      this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 22);
      this.ui.showToast(scenario.successMessage, 'praise', 3400);

      this.unlockedConcepts.add(scenario.unlockConcept);
      const shouldShowConcept = !this.seenConcepts.has(scenario.unlockConcept);
      if (shouldShowConcept) {
        this.seenConcepts.add(scenario.unlockConcept);
      }

      this.time.delayedCall(950, () => {
        if (this.stage !== 'operant') return;
        const advance = () => this.loadOperantScenario(this.operantIndex + 1);
        if (shouldShowConcept) {
          this.ui.showConcept(scenario.unlockConcept, advance);
        } else {
          advance();
        }
      });
    } else {
      this.audio.play('redirect');
      this.distractionWeight = Math.min(68, this.distractionWeight + 6);
      this.barnaby.setFrame(2);
      this.ui.showToast(scenario.wrongHints[tool], 'redirect', 4200);
    }
    this.pushHudSnapshot();
  }

  private triggerDistraction(): void {
    this.isDistracted = true;
    this.distractionWeight = Math.min(72, this.distractionWeight + 24);
    this.barnaby.setFrame(2);
    this.distractionSprite.setVisible(true);
    this.redirectCueContainer.setVisible(true);
    this.audio.play('redirect');
    this.updateBubble('Ooh! A paper butterfly!');
    this.pushHudSnapshot();
  }

  private resolveGentleRedirection(): void {
    this.isDistracted = false;
    this.distractionSprite.setVisible(false);
    this.redirectCueContainer.setVisible(false);
    this.distractionWeight = Math.max(18, this.distractionWeight - 24);
    this.score += 40;
    this.audio.play('sparkle');
    this.barnaby.setFrame(1);
    this.celebrateTimer = 0.8;
    this.triggerPraiseBurst(this.matCenterX, this.matCenterY - 16);
    this.updateBubble('Back on the mat! Ready! 🐾');
    this.ui.showToast(
      'Gentle redirection! Guiding focus back calmly—never scolding—keeps learning safe and happy.',
      'praise',
      3500
    );
    this.pushHudSnapshot();
  }

  private triggerPraiseBurst(x: number, y: number): void {
    this.sparkles.explode(22, x, y);
  }

  private updateBubble(text: string): void {
    this.barnabyBubbleText.setText(text);
    const padX = 14;
    const padY = 8;
    const w = Math.max(120, this.barnabyBubbleText.width + padX * 2);
    const h = this.barnabyBubbleText.height + padY * 2;
    this.barnabyBubbleBg.clear();
    this.barnabyBubbleBg.fillStyle(0xfffdf8, 0.96);
    this.barnabyBubbleBg.lineStyle(2.5, 0xd9bfa3, 1);
    this.barnabyBubbleBg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    this.barnabyBubbleBg.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);
    // Small pointer tail
    this.barnabyBubbleBg.fillTriangle(-7, h / 2 - 1, 7, h / 2 - 1, 0, h / 2 + 9);
  }

  private updateDropZoneFeedback(dragX: number, dragY: number): void {
    const dist = Phaser.Math.Distance.Between(dragX, dragY, this.matCenterX, this.matCenterY);
    const radius = this.isPortrait ? 122 : 148;
    this.dropZoneRing.clear();
    const isInside = dist <= radius;
    this.dropZoneRing.lineStyle(isInside ? 5 : 3, isInside ? 0x4a8b64 : 0x8cc5a2, isInside ? 0.9 : 0.5);
    this.dropZoneRing.fillStyle(0x8cc5a2, isInside ? 0.16 : 0.06);
    this.dropZoneRing.fillCircle(this.matCenterX, this.matCenterY, radius * 0.72);
    this.dropZoneRing.strokeCircle(this.matCenterX, this.matCenterY, radius * 0.72);
  }

  private layoutScene(width: number, height: number): void {
    this.centerX = width / 2;
    this.centerY = height / 2;
    this.isPortrait = height > width;

    // Cover-scale background
    if (this.bgImage) {
      const scaleX = width / 2048;
      const scaleY = height / 1024;
      const bgScale = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(this.centerX, this.centerY).setScale(bgScale);
    }

    // Center of training mat leaves room for top HUD/prompt and bottom cards
    const isShortLandscape = !this.isPortrait && height < 460;
    this.matCenterX = this.centerX;
    this.matCenterY = this.isPortrait ? height * 0.60 : isShortLandscape ? height * 0.47 : height * 0.52;

    const dogScale = this.isPortrait
      ? Phaser.Math.Clamp(width / 1180, 0.28, 0.40)
      : isShortLandscape
        ? 0.26
        : Phaser.Math.Clamp(Math.min(width, height) / 1420, 0.36, 0.52);

    this.barnaby.setPosition(this.matCenterX, this.matCenterY + (isShortLandscape ? 16 : 38)).setScale(dogScale);
    this.barnabyShadow
      .setPosition(this.matCenterX, this.matCenterY + (isShortLandscape ? 22 : 46))
      .setSize(134 * (dogScale / 0.44), 36 * (dogScale / 0.44));

    this.barnabyBubble.setPosition(
      this.matCenterX,
      this.matCenterY - (this.isPortrait ? 84 : isShortLandscape ? 58 : 112)
    );

    const propOffsetX = this.isPortrait ? 105 : 165;
    this.propSprite
      .setPosition(this.matCenterX + propOffsetX, this.matCenterY + 18)
      .setScale(dogScale * 0.68);

    this.redirectCueContainer.setPosition(this.matCenterX, this.matCenterY + 72);

    // Position Balance Scale Fulcrum neatly to the left (landscape) or below prompt banner (portrait)
    if (this.isPortrait) {
      this.fulcrumContainer.setPosition(this.centerX, Math.max(242, height * 0.30)).setScale(0.76);
    } else {
      const fx = Math.max(118, width * 0.16);
      const fy = isShortLandscape ? height * 0.56 : height * 0.50;
      const fScale = isShortLandscape ? 0.68 : Math.min(1, width / 1100);
      this.fulcrumContainer.setPosition(fx, fy).setScale(fScale);
    }

    // Position Schedule Meter to the right (landscape) or below fulcrum (portrait)
    if (this.isPortrait) {
      this.scheduleMeterContainer.setPosition(this.centerX, Math.max(378, height * 0.46)).setScale(0.76);
    } else {
      const sx = Math.min(width - 150, width * 0.82);
      const sy = isShortLandscape ? height * 0.56 : height * 0.50;
      const sScale = isShortLandscape ? 0.68 : Math.min(1, width / 1120);
      this.scheduleMeterContainer.setPosition(sx, sy).setScale(sScale);
    }

    this.layoutStations();
  }

  private layoutStations(): void {
    const count = this.stations.length;
    if (count === 0) return;

    const width = this.scale.width;
    const height = this.scale.height;
    const isShortLandscape = !this.isPortrait && height < 460;
    const cardScale = isShortLandscape ? 0.72 : 1;
    const y = this.isPortrait ? height - 105 : isShortLandscape ? height - 52 : height - 92;
    const spacing = this.isPortrait
      ? Math.min(126, (width - 28) / count)
      : Math.min(isShortLandscape ? 142 : 192, (width - 80) / count);
    const startX = this.centerX - ((count - 1) * spacing) / 2;

    this.stations.forEach((s, idx) => {
      s.homeX = startX + idx * spacing;
      s.homeY = y;
      s.container.setPosition(s.homeX, s.homeY).setScale(cardScale);
    });
  }

  public stepSimulation(dtSec: number): void {
    this.animTime += dtSec;

    // Gentle idle breathing on Barnaby
    if (this.barnaby) {
      const baseY = this.matCenterY + 34;
      const bob = Math.sin(this.animTime * 3.0) * 3.5;
      this.barnaby.y = baseY + bob;
    }

    // Celebration timer reset
    if (this.celebrateTimer > 0) {
      this.celebrateTimer -= dtSec;
      if (this.celebrateTimer <= 0 && !this.isDistracted) {
        this.barnaby.setFrame(this.stage === 'schedules' && this.variableStickiness > 65 ? 1 : 0);
      }
    }

    // Classical pairing window timer
    if (this.bellWindowTimer > 0) {
      this.bellWindowTimer = Math.max(0, this.bellWindowTimer - dtSec);
      if (this.bellWindowTimer === 0 && this.stage === 'classical' && this.classicalPairings < 3) {
        this.updateBubble('Oops, window closed! Ring Bell again!');
      }
    }

    // Fluttering distraction butterfly animation
    if (this.isDistracted && this.distractionSprite.visible) {
      const bx = this.matCenterX - 95 + Math.cos(this.animTime * 2.6) * 28;
      const by = this.matCenterY - 46 + Math.sin(this.animTime * 4.4) * 18;
      this.distractionSprite.setPosition(bx, by).setScale(0.18 + Math.sin(this.animTime * 8) * 0.015);
      this.redirectCueContainer.setScale(1 + Math.sin(this.animTime * 5) * 0.04);
    }

    // Spring physics for Balance Scale Fulcrum beam
    // Positive habitStrength tilts beam down on left (negative angle); higher distraction tilts right
    const balanceDelta = (this.distractionWeight - this.habitStrength) / 100;
    const targetAngle = Phaser.Math.Clamp(balanceDelta * 0.42, -0.34, 0.34);
    const springK = 18;
    const damping = 5.2;
    const accel = (targetAngle - this.currentBeamAngle) * springK - this.beamAngularVel * damping;
    this.beamAngularVel += accel * dtSec;
    this.currentBeamAngle += this.beamAngularVel * dtSec;

    this.drawFulcrum();
    this.drawPairingRing();
    this.drawStationHighlights();
    if (this.scheduleMeterContainer.visible) {
      this.drawScheduleMeter();
    }
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    this.stepSimulation(dtSec);
  }

  private drawPairingRing(): void {
    this.pairingRing.clear();
    if (this.stage === 'classical' && this.bellWindowTimer > 0) {
      const pct = this.bellWindowTimer / this.bellWindowMax;
      const radius = this.isPortrait ? 78 : 94;
      this.pairingRing.lineStyle(6, 0xf5c451, 0.9);
      this.pairingRing.beginPath();
      this.pairingRing.arc(
        this.matCenterX,
        this.matCenterY + 6,
        radius,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * pct,
        false
      );
      this.pairingRing.strokePath();
    }
  }

  private drawStationHighlights(): void {
    const pulse = 0.55 + 0.45 * Math.sin(this.animTime * 5.2);
    for (const s of this.stations) {
      s.glow.clear();
      let highlight = false;
      if (this.stage === 'classical' && !this.isDistracted) {
        if (s.id === 'bell' && (this.tutorialStep === 0 || this.bellWindowTimer <= 0)) {
          highlight = true;
        } else if (s.id === 'treat' && this.bellWindowTimer > 0 && this.classicalPairings < 3) {
          highlight = true;
        }
      }
      if (highlight) {
        const w = this.isPortrait ? 122 : 166;
        const h = this.isPortrait ? 112 : 122;
        s.glow.lineStyle(4, 0xf5c451, pulse);
        s.glow.strokeRoundedRect(-w / 2, -h / 2, w, h, 20);
      }
    }
  }

  private drawFulcrum(): void {
    const g = this.fulcrumGraphics;
    g.clear();

    // Soft cream card backing
    g.fillStyle(0xfff9ee, 0.92);
    g.lineStyle(2.5, 0xd9bfa3, 1);
    g.fillRoundedRect(-118, -86, 236, 164, 20);
    g.strokeRoundedRect(-118, -86, 236, 164, 20);

    // Base & triangular coral fulcrum
    g.fillStyle(0xd9a773, 1);
    g.fillRoundedRect(-44, 24, 88, 12, 6);
    g.fillStyle(0xf28c7d, 1);
    g.lineStyle(2, 0x6b4a35, 1);
    g.fillTriangle(0, -14, -18, 24, 18, 24);
    g.strokeTriangle(0, -14, -18, 24, 18, 24);

    // Tilting beam
    const halfLen = 78;
    const cos = Math.cos(this.currentBeamAngle);
    const sin = Math.sin(this.currentBeamAngle);
    const lx = -halfLen * cos;
    const ly = -14 - halfLen * sin;
    const rx = halfLen * cos;
    const ry = -14 + halfLen * sin;

    g.lineStyle(6, 0x6b4a35, 1);
    g.lineBetween(lx, ly, rx, ry);
    g.fillStyle(0xf5c451, 1);
    g.fillCircle(0, -14, 7);

    // Left Pan: Habit Strength (Sage + Gold)
    g.lineStyle(2, 0x6b4a35, 0.8);
    g.lineBetween(lx, ly, lx - 14, ly + 22);
    g.lineBetween(lx, ly, lx + 14, ly + 22);
    g.fillStyle(0x8cc5a2, 1);
    g.fillRoundedRect(lx - 22, ly + 20, 44, 10, 5);
    // Habit star weights proportional to habitStrength
    const starCount = Math.max(1, Math.round(this.habitStrength / 25));
    g.fillStyle(0xf5c451, 1);
    for (let i = 0; i < starCount; i++) {
      g.fillCircle(lx - 10 + i * 7, ly + 15, 4.5);
    }

    // Right Pan: Distraction / Fade (Sky/Coral)
    g.lineStyle(2, 0x6b4a35, 0.8);
    g.lineBetween(rx, ry, rx - 14, ry + 22);
    g.lineBetween(rx, ry, rx + 14, ry + 22);
    g.fillStyle(0xf28c7d, 0.9);
    g.fillRoundedRect(rx - 22, ry + 20, 44, 10, 5);
    const distCount = Math.max(1, Math.round(this.distractionWeight / 28));
    g.fillStyle(0x8ac4e8, 1);
    for (let i = 0; i < distCount; i++) {
      g.fillCircle(rx - 8 + i * 7, ry + 15, 4);
    }

    this.fulcrumMeterText.setText(`Habit Strength: ${Math.round(this.habitStrength)}%`);
  }

  private drawScheduleMeter(): void {
    const g = this.scheduleMeterGraphics;
    g.clear();

    g.fillStyle(0xfff9ee, 0.94);
    g.lineStyle(2.5, 0xd9bfa3, 1);
    g.fillRoundedRect(-146, -86, 292, 164, 20);
    g.strokeRoundedRect(-146, -86, 292, 164, 20);

    // Fixed Ratio bar & pips
    this.scheduleFixedText.setText(`Fixed Ratio Stickiness: ${Math.round(this.fixedStickiness)}%`);
    g.fillStyle(0xe8eff4, 1);
    g.fillRoundedRect(-132, -32, 264, 14, 7);
    g.fillStyle(0x8ac4e8, 1);
    g.fillRoundedRect(-132, -32, (264 * this.fixedStickiness) / 100, 14, 7);

    this.fixedPips.forEach((rewarded, i) => {
      g.fillStyle(rewarded ? 0xf5c451 : 0xd9bfa3, 1);
      g.fillCircle(-124 + i * 28, -8, rewarded ? 6 : 4);
    });

    // Variable Ratio bar & pips
    this.scheduleVarText.setText(`Variable Ratio Stickiness: ${Math.round(this.variableStickiness)}%`);
    g.fillStyle(0xe7f4ec, 1);
    g.fillRoundedRect(-132, 30, 264, 14, 7);
    g.fillStyle(0x4a8b64, 1);
    g.fillRoundedRect(-132, 30, (264 * this.variableStickiness) / 100, 14, 7);

    this.variablePips.forEach((rewarded, i) => {
      g.fillStyle(rewarded ? 0xf5c451 : 0xd9bfa3, 1);
      g.fillCircle(-124 + i * 28, 54, rewarded ? 6 : 4);
    });
  }

  private syncStage3UI(): void {
    if (this.stage !== 'schedules') {
      this.ui.renderStage3Panel(null);
      return;
    }

    const viewState: Stage3ScheduleViewState =
      this.schedulePhase === 'experiment'
        ? {
            mode: 'experiment',
            scheduleType: this.scheduleType,
            fixedTrials: this.fixedTrials,
            variableTrials: this.variableTrials,
            fixedStickiness: this.fixedStickiness,
            variableStickiness: this.variableStickiness,
            testingPause: this.testingPause,
            pauseStep: this.pauseStep,
            canAdvanceToClassroom: this.pauseCompleted
          }
        : {
            mode: 'classroom',
            scheduleType: this.scheduleType,
            fixedTrials: this.fixedTrials,
            variableTrials: this.variableTrials,
            fixedStickiness: this.fixedStickiness,
            variableStickiness: this.variableStickiness,
            testingPause: false,
            pauseStep: 0,
            canAdvanceToClassroom: false,
            classroomScenario: CLASSROOM_LOOPS[this.classroomIndex],
            classroomIndex: this.classroomIndex,
            classroomTotal: CLASSROOM_LOOPS.length
          };

    this.ui.renderStage3Panel(viewState);
  }

  private getCurrentPrompt(): { tag: string; text: string } {
    if (this.stage === 'classical') {
      if (this.isDistracted) {
        return {
          tag: 'Gentle Redirection',
          text: 'Barnaby got distracted by a paper butterfly! Tap "Guide Focus Back" gently to help him refocus.'
        };
      }
      if (this.tutorialStep === 0) {
        return {
          tag: 'Tutorial • Step 1',
          text: 'Drag (or tap) the Silver Bell onto Barnaby to see how he reacts to a brand-new neutral cue.'
        };
      }
      if (this.classicalPairings < 3) {
        return {
          tag: `Stage 1 • Classical Pairing (${this.classicalPairings}/3)`,
          text:
            this.bellWindowTimer > 0
              ? 'Quick! Drag (or tap) the Treat Bowl to Barnaby while the golden pairing ring is active!'
              : 'Ring the Silver Bell first, then quickly give Barnaby a Treat to pair them together!'
        };
      }
      return {
        tag: 'Stage 1 • Conditioning Test!',
        text: 'Now ring the Silver Bell ALONE (no treat!) to test if Barnaby learned the association!'
      };
    }

    if (this.stage === 'operant') {
      const sc = OPERANT_SCENARIOS[this.operantIndex];
      return {
        tag: sc ? sc.title : 'Stage 2 • Operant Conditioning',
        text: sc ? sc.goalText : ''
      };
    }

    if (this.stage === 'schedules') {
      if (this.schedulePhase === 'experiment') {
        if (this.testingPause) {
          return {
            tag: 'Stage 3 • Extinction Resistance Test',
            text: 'Tap "Practice Sit Trial" with NO treats and watch how Variable Ratio stays much stickier than Fixed Ratio!'
          };
        }
        if (this.pauseCompleted) {
          return {
            tag: 'Stage 3 • Discovery Unlocked!',
            text: 'Variable Ratio stayed ultra-sticky! Tap "Classroom Habit Board →" to apply this to real K–12 routines.'
          };
        }
        return {
          tag: 'Stage 3 • Schedule Calibration Lab',
          text: 'Run at least 3 trials on Fixed Ratio AND 3 trials on Variable Ratio, then test a No-Reward Pause!'
        };
      }
      const sc = CLASSROOM_LOOPS[this.classroomIndex];
      return {
        tag: sc ? sc.title : 'Classroom Habit-Loop Board',
        text: sc ? sc.goalText : ''
      };
    }

    return { tag: '', text: '' };
  }

  private pushHudSnapshot(): void {
    if (!this.ui) return;
    const prompt = this.getCurrentPrompt();
    const stageNumber =
      this.stage === 'classical' ? 1 : this.stage === 'operant' ? 2 : 3;
    const stageName =
      this.stage === 'classical'
        ? 'Classical Lab'
        : this.stage === 'operant'
          ? 'Operant Match'
          : this.stage === 'schedules'
            ? this.schedulePhase === 'experiment'
              ? 'Schedule Lab'
              : 'Classroom Board'
            : 'Master Trainer';

    const snapshot: HudSnapshot = {
      screen: this.screen,
      stage: this.stage,
      stageNumber,
      stageName,
      score: this.score,
      habitStrength: this.habitStrength,
      distractionWeight: this.distractionWeight,
      unlockedConcepts: Array.from(this.unlockedConcepts),
      promptTag: prompt.tag,
      promptText: prompt.text
    };
    this.ui.updateHud(snapshot);
  }
}
