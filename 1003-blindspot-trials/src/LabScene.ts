import Phaser from 'phaser';
import { PING_TEMPLATES, TRIAL_META } from './content';
import type { ActivePing, GameScreen, TrialId, TrialMetrics } from './types';

interface ResearcherNode {
  index: number;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  pulseAlpha: number;
}

interface ActiveOrb {
  id: number;
  isFocus: boolean;
  fromIndex: number;
  toIndex: number;
  progress: number;
  durationMs: number;
  sprite: Phaser.GameObjects.Image;
  state: 'flying' | 'catch_window' | 'done';
  windowElapsedMs: number;
  windowDurationMs: number;
  arrivedAtSimMs: number;
  controlX: number;
  controlY: number;
}

interface FloatingFeedback {
  text: Phaser.GameObjects.Text;
  ageMs: number;
  maxAgeMs: number;
}

export interface LabSceneCallbacks {
  onHudUpdate: (data: {
    passesCompleted: number;
    passesTarget: number;
    score: number;
    avgReactionMs: number;
    switchCostActive: boolean;
    switchCostMs: number;
    trialId: TrialId;
  }) => void;
  onTutorialStepChange: (step: number) => void;
  onTutorialFinished: () => void;
  onPingSpawn: (ping: ActivePing) => void;
  onPingTick: (elapsedMs: number) => void;
  onPingDismissed: () => void;
  onTrialComplete: (metrics: TrialMetrics) => void;
  onPlaySfx: (sfx: 'hit' | 'miss' | 'ping' | 'dismiss' | 'anomaly' | 'complete') => void;
}

export class LabScene extends Phaser.Scene {
  private cb!: LabSceneCallbacks;

  // Visual layers
  private floorTile!: Phaser.GameObjects.TileSprite;
  private studioGfx!: Phaser.GameObjects.Graphics;
  private coneGfx!: Phaser.GameObjects.Graphics;
  private stopwatchGfx!: Phaser.GameObjects.Graphics;
  private stopwatchLabel!: Phaser.GameObjects.Text;

  private researchers: ResearcherNode[] = [];
  private consoles: Phaser.GameObjects.Image[] = [];
  private gorillaSprite!: Phaser.GameObjects.Image;
  private orbs: ActiveOrb[] = [];
  private feedbacks: FloatingFeedback[] = [];

  // Layout geometry
  private centerX = 640;
  private centerY = 360;
  private arenaRadius = 210;
  private pointerX = 640;
  private pointerY = 360;
  private hasMovedPointer = false;
  private pointerMoveDistance = 0;

  // Simulation state
  public screen: GameScreen = 'title';
  public currentTrial: TrialId = 0;
  public totalScore = 0;
  public lives = 3;
  public tutorialStep = 0;

  private paused = false;
  private simTimeMs = 0;
  private nextOrbId = 1;
  private nextPingId = 1;

  // Spawners & trial state
  private focusSpawnTimerMs = 0;
  private distractorSpawnTimerMs = 0;
  private pingSpawnTimerMs = 0;
  private focusPassesSpawned = 0;
  private focusPassesResolved = 0;
  private targetPassesRequired = 8;

  private activePing: ActivePing | null = null;
  private switchRecoveryUntilMs = 0;
  private baselineAvgRtMs = 360;

  // Trial 3 anomalies
  private gorillaPhase: 'hidden' | 'walking' | 'paused' | 'leaving' | 'done' = 'hidden';
  private gorillaSpotted = false;
  private gorillaProgress = 0;
  private gorillaY = 200;
  private consoleShifted = false;
  private consoleSpotted = false;

  // Current trial metrics
  private metrics: TrialMetrics = this.createEmptyMetrics(0);

  // Input keys
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyDismiss?: Phaser.Input.Keyboard.Key;
  private keyEnter?: Phaser.Input.Keyboard.Key;
  private keyAnomaly?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'LabScene' });
  }

  setCallbacks(callbacks: LabSceneCallbacks): void {
    this.cb = callbacks;
  }

  setBaselineRt(avgRtMs: number): void {
    if (Number.isFinite(avgRtMs) && avgRtMs > 80) {
      this.baselineAvgRtMs = avgRtMs;
    }
  }

  private createEmptyMetrics(trialId: TrialId): TrialMetrics {
    return {
      trialId,
      targetPassesTotal: TRIAL_META[trialId].targetPasses,
      targetHits: 0,
      targetMisses: 0,
      falseAlarms: 0,
      reactionTimesMs: [],
      avgReactionMs: 0,
      pingsShown: 0,
      pingsDismissed: 0,
      totalPingDistractionMs: 0,
      switchCostMs: 0,
      switchCostPct: 0,
      gorillaAppeared: false,
      gorillaSpotted: false,
      consoleShifted: false,
      consoleSpotted: false,
      scoreEarned: 0,
    };
  }

  preload(): void {
    this.load.image('lab_floor', 'assets/backgrounds/lab_floor.png');
    this.load.image('researcher_node', 'assets/sprites/researcher_node.png');
    this.load.image('orb_focus', 'assets/sprites/orb_focus.png');
    this.load.image('orb_distractor', 'assets/sprites/orb_distractor.png');
    this.load.image('gorilla_cameo', 'assets/sprites/gorilla_cameo.png');
    this.load.image('lab_prop_console', 'assets/sprites/lab_prop_console.png');
  }

  create(): void {
    // Reset arrays & per-run state on scene restart
    this.researchers = [];
    this.consoles = [];
    this.orbs = [];
    this.feedbacks = [];
    this.activePing = null;
    this.simTimeMs = 0;
    this.paused = false;
    this.hasMovedPointer = false;
    this.pointerMoveDistance = 0;
    this.tutorialStep = 0;
    this.focusPassesSpawned = 0;
    this.focusPassesResolved = 0;

    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Seamless repeating lab floor
    this.floorTile = this.add.tileSprite(0, 0, w, h, 'lab_floor').setOrigin(0, 0).setDepth(0);
    this.floorTile.setTint(0xcbd5e1);

    // 2. Studio ring & oscilloscope graphics
    this.studioGfx = this.add.graphics().setDepth(2);

    // 3. Perimeter lab oscilloscope consoles (2 props)
    for (let i = 0; i < 2; i++) {
      const c = this.add.image(0, 0, 'lab_prop_console').setDepth(4).setAlpha(0.88);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerdown', () => {
        if (i === 1 && this.consoleShifted && !this.consoleSpotted && this.screen === 'playing') {
          this.spotConsoleAnomaly();
        }
      });
      this.consoles.push(c);
    }

    // 4. Gorilla cameo sprite (hidden until Trial 3)
    this.gorillaSprite = this.add
      .image(-200, 200, 'gorilla_cameo')
      .setDepth(5)
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.gorillaSprite.on('pointerdown', () => {
      if (this.isGorillaVisible() && !this.gorillaSpotted && this.screen === 'playing') {
        this.spotGorillaAnomaly();
      }
    });

    // 5. Six top-down researcher nodes arranged in a ring
    for (let i = 0; i < 6; i++) {
      const ring = this.add.circle(0, 0, 42, 0x22d3ee, 0).setStrokeStyle(3, 0x22d3ee, 0).setDepth(6);
      const sprite = this.add.image(0, 0, 'researcher_node').setDepth(7);
      this.researchers.push({ index: i, x: 0, y: 0, sprite, ring, pulseAlpha: 0 });
    }

    // 6. Glowing Focus Cone & Stopwatch overlays
    this.coneGfx = this.add.graphics().setDepth(12);
    this.stopwatchGfx = this.add.graphics().setDepth(14);
    this.stopwatchLabel = this.add
      .text(0, 0, '', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fbbf24',
        stroke: '#0b1019',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(15)
      .setVisible(false);

    // Layout for current viewport
    this.layoutArena(w, h);
    this.pointerX = this.centerX;
    this.pointerY = this.centerY;

    // Input handlers
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const dx = p.x - this.pointerX;
      const dy = p.y - this.pointerY;
      this.pointerMoveDistance += Math.hypot(dx, dy);
      this.pointerX = p.x;
      this.pointerY = p.y;
      this.hasMovedPointer = true;
    });

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
      this.hasMovedPointer = true;

      if (this.screen !== 'playing' && this.screen !== 'tutorial') return;

      // Check direct click/tap on Gorilla cameo first (generous 64px hit radius)
      if (this.isGorillaVisible() && !this.gorillaSpotted) {
        const distG = Phaser.Math.Distance.Between(p.x, p.y, this.gorillaSprite.x, this.gorillaSprite.y);
        if (distG <= 64) {
          this.spotGorillaAnomaly();
          return;
        }
      }

      // Check direct click/tap on shifted Console #2
      if (this.consoleShifted && !this.consoleSpotted && this.consoles[1]) {
        const distC = Phaser.Math.Distance.Between(p.x, p.y, this.consoles[1].x, this.consoles[1].y);
        if (distC <= 56) {
          this.spotConsoleAnomaly();
          return;
        }
      }

      // Check click/tap on an arriving Cyan orb or its receiving node
      const catchable = this.orbs.find((o) => o.isFocus && o.state === 'catch_window');
      if (catchable) {
        const node = this.researchers[catchable.toIndex];
        const distOrb = Phaser.Math.Distance.Between(p.x, p.y, catchable.sprite.x, catchable.sprite.y);
        const distNode = Phaser.Math.Distance.Between(p.x, p.y, node.x, node.y);
        if (distOrb <= 76 || distNode <= 76) {
          this.handleCountPass();
          return;
        }
      }
    });

    if (this.input.keyboard) {
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyDismiss = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
      this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
      this.keyAnomaly = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    }

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    // Spawn ambient demo orbs for title screen
    this.spawnOrb(true, 0, 3, 1900);
    this.spawnOrb(false, 2, 5, 2200);
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutArena(gameSize.width, gameSize.height);
  }

  private layoutArena(w: number, h: number): void {
    this.floorTile.setSize(w, h);

    // Reserve clean vertical safe zones for top HUD (+ tutorial banner) and bottom action bar
    const isTutorial = this.screen === 'tutorial';
    const topSafe = h < 480 ? (isTutorial ? 118 : 62) : isTutorial ? 156 : 82;
    const botSafe = h < 480 ? 86 : 106;
    const availH = Math.max(150, h - topSafe - botSafe);
    const availW = Math.max(220, w - 36);

    this.centerX = w * 0.5;
    this.centerY = topSafe + availH * 0.5;
    this.arenaRadius = Math.max(66, Math.min(availW * 0.34, availH * 0.36, 210));

    const nodeScale = Phaser.Math.Clamp(this.arenaRadius / 680, 0.19, 0.34);
    for (let i = 0; i < this.researchers.length; i++) {
      const angle = (i / this.researchers.length) * Math.PI * 2 - Math.PI / 2;
      const rx = this.centerX + Math.cos(angle) * this.arenaRadius;
      const ry = this.centerY + Math.sin(angle) * this.arenaRadius;
      const node = this.researchers[i];
      node.x = rx;
      node.y = ry;
      node.sprite.setPosition(rx, ry).setScale(nodeScale);
      // researcher_node.png faces UP (-PI/2); rotate to face inward toward center
      const toCenter = Math.atan2(this.centerY - ry, this.centerX - rx);
      node.sprite.setRotation(toCenter + Math.PI / 2);
      node.ring.setPosition(rx, ry).setRadius(nodeScale * 135);
    }

    // Position 2 lab consoles flanking the arena
    const consoleScale = Phaser.Math.Clamp(this.arenaRadius / 700, 0.18, 0.32);
    const isPortrait = h > w * 1.1;
    if (this.consoles.length === 2) {
      if (isPortrait) {
        this.consoles[0].setPosition(w * 0.17, topSafe + 42).setScale(consoleScale).setRotation(0.15);
        this.consoles[1].setPosition(w * 0.83, topSafe + 42).setScale(consoleScale).setRotation(-0.15);
      } else {
        const offsetX = Math.min(w * 0.42, this.arenaRadius + 135);
        this.consoles[0].setPosition(this.centerX - offsetX, this.centerY).setScale(consoleScale).setRotation(Math.PI / 2);
        this.consoles[1].setPosition(this.centerX + offsetX, this.centerY).setScale(consoleScale).setRotation(-Math.PI / 2);
      }
    }

    this.stopwatchLabel.setPosition(this.centerX, this.centerY);
  }

  public startMode(screen: GameScreen, trialId: TrialId): void {
    this.screen = screen;
    this.currentTrial = trialId;
    this.paused = false;
    this.clearOrbs();
    this.activePing = null;
    this.cb?.onPingDismissed();
    this.layoutArena(this.scale.width, this.scale.height);

    // Reset consoles tint
    for (const c of this.consoles) {
      c.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    }

    // Reset Gorilla
    this.gorillaPhase = 'hidden';
    this.gorillaSpotted = false;
    this.gorillaProgress = 0;
    this.gorillaSprite.setVisible(false).clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.consoleShifted = false;
    this.consoleSpotted = false;

    this.metrics = this.createEmptyMetrics(trialId);
    this.targetPassesRequired = TRIAL_META[trialId].targetPasses;
    this.focusPassesSpawned = 0;
    this.focusPassesResolved = 0;
    this.switchRecoveryUntilMs = 0;

    if (screen === 'tutorial') {
      this.tutorialStep = 0;
      this.pointerMoveDistance = 0;
      this.focusSpawnTimerMs = 900;
      this.distractorSpawnTimerMs = 3600;
      this.cb?.onTutorialStepChange(0);
    } else if (screen === 'playing') {
      this.focusSpawnTimerMs = 700;
      this.distractorSpawnTimerMs = 1200;
      this.pingSpawnTimerMs = trialId === 2 ? 3200 : trialId === 3 ? 3800 : 999999;
    }

    this.emitHudUpdate();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    if (screen === 'title' || screen === 'audit' || screen === 'concept') {
      this.activePing = null;
      this.cb?.onPingDismissed();
    }
  }

  private clearOrbs(): void {
    for (const o of this.orbs) {
      o.sprite.destroy();
    }
    this.orbs = [];
  }

  public isGorillaVisible(): boolean {
    return (
      this.gorillaPhase === 'walking' ||
      this.gorillaPhase === 'paused' ||
      this.gorillaPhase === 'leaving'
    );
  }

  public getStateSnapshot() {
    return {
      screen: this.screen,
      trial: this.currentTrial,
      score: this.totalScore,
      lives: this.lives,
      passesHit: this.metrics.targetHits,
      passesTotal: this.targetPassesRequired,
      activePing: this.activePing !== null,
      gorillaVisible: this.isGorillaVisible(),
      gorillaSpotted: this.gorillaSpotted,
      tutorialStep: this.tutorialStep,
      avgReactionMs: Math.round(this.metrics.avgReactionMs),
      switchCostMs: Math.round(this.metrics.switchCostMs),
      player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) },
    };
  }

  update(_time: number, delta: number): void {
    // Poll keyboard actions when playing/tutorial
    if (!this.paused && (this.screen === 'playing' || this.screen === 'tutorial')) {
      if (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace)) {
        this.handleCountPass();
      }
      if (
        (this.keyDismiss && Phaser.Input.Keyboard.JustDown(this.keyDismiss)) ||
        (this.keyEnter && Phaser.Input.Keyboard.JustDown(this.keyEnter))
      ) {
        if (this.activePing) {
          this.dismissActivePing();
        }
      }
      if (this.keyAnomaly && Phaser.Input.Keyboard.JustDown(this.keyAnomaly)) {
        this.handleSpotAnomalyButton();
      }
    }

    const dtMs = Math.min(delta, 50);
    this.stepSim(dtMs);
  }

  public stepSim(dtMs: number): void {
    if (this.paused) {
      this.drawStudioOverlay();
      return;
    }

    this.simTimeMs += dtMs;

    // Gentle auto-sweep of spotlight on title/audit screens
    if (this.screen === 'title' || this.screen === 'audit' || this.screen === 'concept') {
      const t = this.simTimeMs * 0.0008;
      this.pointerX = this.centerX + Math.cos(t) * (this.arenaRadius * 0.72);
      this.pointerY = this.centerY + Math.sin(t * 1.3) * (this.arenaRadius * 0.55);
      this.updateAmbientDemo(dtMs);
      this.updateOrbs(dtMs, true);
      this.updateFeedbacks(dtMs);
      this.drawStudioOverlay();
      return;
    }

    // Interactive Tutorial progression
    if (this.screen === 'tutorial') {
      if (this.tutorialStep === 0 && (this.pointerMoveDistance > 110 || this.simTimeMs > 5500)) {
        this.tutorialStep = 1;
        this.cb?.onTutorialStepChange(1);
        this.spawnFocusPass();
      } else if (this.tutorialStep >= 1) {
        this.focusSpawnTimerMs -= dtMs;
        const hasFocusOrb = this.orbs.some((o) => o.isFocus);
        if (!hasFocusOrb && this.focusSpawnTimerMs <= 0 && this.metrics.targetHits < 3) {
          this.spawnFocusPass();
          this.focusSpawnTimerMs = 1350;
        }
        if (this.tutorialStep === 2) {
          this.distractorSpawnTimerMs -= dtMs;
          if (this.distractorSpawnTimerMs <= 0) {
            this.spawnDistractorPass();
            this.distractorSpawnTimerMs = 2100;
          }
        }
      }
    }

    // Main Trial 1, 2, 3 loop
    if (this.screen === 'playing') {
      this.updateTrialSpawners(dtMs);
      this.updatePingSystem(dtMs);
      if (this.currentTrial === 3) {
        this.updateTrial3Anomalies(dtMs);
      }
    }

    this.updateOrbs(dtMs, false);
    this.updateFeedbacks(dtMs);
    this.drawStudioOverlay();
    this.emitHudUpdate();
  }

  private updateAmbientDemo(dtMs: number): void {
    this.focusSpawnTimerMs -= dtMs;
    if (this.focusSpawnTimerMs <= 0 && this.orbs.length < 3) {
      const from = Math.floor(Math.random() * 6);
      const to = (from + 2 + Math.floor(Math.random() * 3)) % 6;
      this.spawnOrb(Math.random() < 0.55, from, to, 1850);
      this.focusSpawnTimerMs = 1100;
    }
  }

  private updateTrialSpawners(dtMs: number): void {
    // Spawn Focus passes until we reach targetPassesRequired
    if (this.focusPassesSpawned < this.targetPassesRequired) {
      this.focusSpawnTimerMs -= dtMs;
      const activeFocusCount = this.orbs.filter((o) => o.isFocus).length;
      if (this.focusSpawnTimerMs <= 0 && activeFocusCount === 0) {
        this.spawnFocusPass();
        const baseInterval = this.currentTrial === 1 ? 1050 : this.currentTrial === 2 ? 980 : 940;
        this.focusSpawnTimerMs = baseInterval;
      }
    }

    // Spawn Amber distractors continuously
    this.distractorSpawnTimerMs -= dtMs;
    const distractorCount = this.orbs.filter((o) => !o.isFocus).length;
    if (this.distractorSpawnTimerMs <= 0 && distractorCount < 2) {
      this.spawnDistractorPass();
      this.distractorSpawnTimerMs = this.currentTrial === 1 ? 1850 : 1450;
    }

    // Check trial completion
    if (
      this.focusPassesResolved >= this.targetPassesRequired &&
      this.orbs.filter((o) => o.isFocus).length === 0
    ) {
      this.finishCurrentTrial();
    }
  }

  private updatePingSystem(dtMs: number): void {
    if (this.currentTrial < 2) return;

    if (this.activePing) {
      const elapsed = this.simTimeMs - this.activePing.spawnTimeMs;
      this.cb?.onPingTick(elapsed);
      return;
    }

    if (this.focusPassesResolved < this.targetPassesRequired - 1) {
      this.pingSpawnTimerMs -= dtMs;
      if (this.pingSpawnTimerMs <= 0) {
        this.spawnPingAlert();
        this.pingSpawnTimerMs = this.currentTrial === 2 ? 4600 : 5400;
      }
    }
  }

  private spawnPingAlert(): void {
    const tpl = PING_TEMPLATES[this.metrics.pingsShown % PING_TEMPLATES.length];
    const positions = [
      { x: 54, y: 24 },
      { x: 14, y: 42 },
      { x: 50, y: 48 },
      { x: 18, y: 22 },
    ];
    const pos = positions[this.metrics.pingsShown % positions.length];

    this.activePing = {
      id: this.nextPingId++,
      app: tpl.app,
      title: tpl.title,
      body: tpl.body,
      spawnTimeMs: this.simTimeMs,
      xPercent: pos.x,
      yPercent: pos.y,
    };
    this.metrics.pingsShown++;
    this.cb?.onPingSpawn(this.activePing);
    this.cb?.onPlaySfx('ping');
  }

  public dismissActivePing(): void {
    if (!this.activePing) return;
    const distractedMs = Math.max(120, this.simTimeMs - this.activePing.spawnTimeMs);
    this.metrics.pingsDismissed++;
    this.metrics.totalPingDistractionMs += distractedMs;
    this.switchRecoveryUntilMs = this.simTimeMs + 2600;
    this.activePing = null;
    this.cb?.onPingDismissed();
    this.cb?.onPlaySfx('dismiss');
    this.spawnFloatingText(this.centerX, this.centerY - 34, `PING CLEARED (+${Math.round(distractedMs)}ms)`, '#f59e0b');
  }

  private updateTrial3Anomalies(dtMs: number): void {
    // Launch Gorilla cameo once ~35% through Trial 3
    if (this.gorillaPhase === 'hidden' && this.focusPassesSpawned >= 4) {
      this.gorillaPhase = 'walking';
      this.gorillaProgress = 0;
      this.metrics.gorillaAppeared = true;
      this.gorillaY = this.centerY - this.arenaRadius * 0.42;
      const gScale = Phaser.Math.Clamp(this.arenaRadius / 560, 0.24, 0.38);
      this.gorillaSprite
        .setVisible(true)
        .setScale(gScale)
        .setPosition(-60, this.gorillaY)
        .setAlpha(0.92);
    }

    if (this.gorillaPhase === 'walking') {
      this.gorillaProgress += dtMs / 3600;
      const startX = -60;
      const midX = this.centerX + this.arenaRadius * 0.32;
      const x = Phaser.Math.Linear(startX, midX, Math.min(1, this.gorillaProgress));
      const bob = Math.sin(this.simTimeMs * 0.012) * 5;
      this.gorillaSprite.setPosition(x, this.gorillaY + bob);
      this.gorillaSprite.setRotation(Math.sin(this.simTimeMs * 0.01) * 0.08);
      if (this.gorillaProgress >= 1) {
        this.gorillaPhase = 'paused';
        this.gorillaProgress = 0;
      }
    } else if (this.gorillaPhase === 'paused') {
      this.gorillaProgress += dtMs / 1300;
      this.gorillaSprite.setRotation(Math.sin(this.simTimeMs * 0.018) * 0.16);
      if (this.gorillaProgress >= 1) {
        this.gorillaPhase = 'leaving';
        this.gorillaProgress = 0;
      }
    } else if (this.gorillaPhase === 'leaving') {
      this.gorillaProgress += dtMs / 2800;
      const midX = this.centerX + this.arenaRadius * 0.32;
      const endX = this.scale.width + 80;
      const x = Phaser.Math.Linear(midX, endX, Math.min(1, this.gorillaProgress));
      const bob = Math.sin(this.simTimeMs * 0.012) * 5;
      this.gorillaSprite.setPosition(x, this.gorillaY + bob);
      if (this.gorillaProgress >= 1) {
        this.gorillaPhase = 'done';
        this.gorillaSprite.setVisible(false);
      }
    }

    // Secondary subtle anomaly: right lab console shifts tint to vivid coral-magenta at pass 6
    if (!this.consoleShifted && this.focusPassesSpawned >= 6 && this.consoles[1]) {
      this.consoleShifted = true;
      this.metrics.consoleShifted = true;
      this.consoles[1].setTint(0xf43f5e);
    }
  }

  public handleSpotAnomalyButton(): void {
    if (this.screen !== 'playing' || this.currentTrial !== 3) return;
    if (this.isGorillaVisible() && !this.gorillaSpotted) {
      this.spotGorillaAnomaly();
    } else if (this.consoleShifted && !this.consoleSpotted) {
      this.spotConsoleAnomaly();
    } else {
      this.spawnFloatingText(this.centerX, this.centerY + 40, 'NO ANOMALY RIGHT NOW', '#94a3b8');
    }
  }

  private spotGorillaAnomaly(): void {
    this.gorillaSpotted = true;
    this.metrics.gorillaSpotted = true;
    this.totalScore += 300;
    this.metrics.scoreEarned += 300;
    this.gorillaSprite.setTint(0x34d399);
    this.cb?.onPlaySfx('anomaly');
    this.spawnFloatingText(this.gorillaSprite.x, this.gorillaSprite.y - 40, 'GORILLA SPOTTED! +300', '#34d399');
  }

  private spotConsoleAnomaly(): void {
    this.consoleSpotted = true;
    this.metrics.consoleSpotted = true;
    this.totalScore += 150;
    this.metrics.scoreEarned += 150;
    this.consoles[1].setTint(0x34d399);
    this.cb?.onPlaySfx('anomaly');
    this.spawnFloatingText(this.consoles[1].x, this.consoles[1].y - 36, 'CONSOLE SHIFT SPOTTED! +150', '#34d399');
  }

  private spawnFocusPass(): void {
    const from = Math.floor(Math.random() * this.researchers.length);
    const offset = 2 + Math.floor(Math.random() * 3);
    const to = (from + offset) % this.researchers.length;
    const dur = this.screen === 'tutorial' ? 1450 : this.currentTrial === 1 ? 1280 : 1180;
    this.spawnOrb(true, from, to, dur);
    this.focusPassesSpawned++;
  }

  private spawnDistractorPass(): void {
    const from = Math.floor(Math.random() * this.researchers.length);
    const offset = 1 + Math.floor(Math.random() * 4);
    const to = (from + offset) % this.researchers.length;
    this.spawnOrb(false, from, to, 1350);
  }

  private spawnOrb(isFocus: boolean, fromIndex: number, toIndex: number, durationMs: number): void {
    const from = this.researchers[fromIndex];
    const to = this.researchers[toIndex];
    const orbScale = Phaser.Math.Clamp(this.arenaRadius / 1100, 0.14, 0.22);

    const sprite = this.add
      .image(from.x, from.y, isFocus ? 'orb_focus' : 'orb_distractor')
      .setScale(orbScale)
      .setDepth(isFocus ? 10 : 8);

    // Subtle curve through offset center
    const midX = (from.x + to.x) * 0.5 + (this.centerX - (from.x + to.x) * 0.5) * 0.35;
    const midY = (from.y + to.y) * 0.5 + (this.centerY - (from.y + to.y) * 0.5) * 0.35;

    this.orbs.push({
      id: this.nextOrbId++,
      isFocus,
      fromIndex,
      toIndex,
      progress: 0,
      durationMs,
      sprite,
      state: 'flying',
      windowElapsedMs: 0,
      windowDurationMs: this.screen === 'tutorial' ? 1400 : 1050,
      arrivedAtSimMs: 0,
      controlX: midX,
      controlY: midY,
    });
  }

  private updateOrbs(dtMs: number, isDemo: boolean): void {
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      const from = this.researchers[orb.fromIndex];
      const to = this.researchers[orb.toIndex];

      if (orb.state === 'flying') {
        orb.progress += dtMs / orb.durationMs;
        const t = Math.min(1, orb.progress);
        const inv = 1 - t;
        const x = inv * inv * from.x + 2 * inv * t * orb.controlX + t * t * to.x;
        const y = inv * inv * from.y + 2 * inv * t * orb.controlY + t * t * to.y;
        orb.sprite.setPosition(x, y);
        orb.sprite.rotation += dtMs * (orb.isFocus ? 0.003 : -0.0022);

        if (orb.progress >= 1) {
          if (isDemo || !orb.isFocus) {
            orb.state = 'done';
            orb.sprite.destroy();
            this.orbs.splice(i, 1);
          } else {
            orb.state = 'catch_window';
            orb.arrivedAtSimMs = this.simTimeMs;
            orb.windowElapsedMs = 0;
            to.pulseAlpha = 1;
          }
        }
      } else if (orb.state === 'catch_window') {
        orb.windowElapsedMs += dtMs;
        const pulse = 1 + Math.sin(orb.windowElapsedMs * 0.025) * 0.16;
        const baseScale = Phaser.Math.Clamp(this.arenaRadius / 1100, 0.14, 0.22);
        orb.sprite.setPosition(to.x, to.y).setScale(baseScale * pulse);
        to.pulseAlpha = Math.max(0.2, 1 - orb.windowElapsedMs / orb.windowDurationMs);

        if (orb.windowElapsedMs >= orb.windowDurationMs) {
          // Missed the pass!
          orb.state = 'done';
          orb.sprite.destroy();
          this.orbs.splice(i, 1);
          to.pulseAlpha = 0;

          if (this.screen === 'playing') {
            this.metrics.targetMisses++;
            this.focusPassesResolved++;
            this.cb?.onPlaySfx('miss');
            this.spawnFloatingText(to.x, to.y - 34, 'MISSED PASS', '#fb7185');
          } else if (this.screen === 'tutorial') {
            this.spawnFloatingText(to.x, to.y - 34, 'TRY AGAIN!', '#f59e0b');
            this.focusSpawnTimerMs = 600;
          }
        }
      }
    }

    // Decay researcher pulse rings
    for (const node of this.researchers) {
      if (node.pulseAlpha > 0) {
        node.ring.setStrokeStyle(3.5, 0x22d3ee, node.pulseAlpha);
        node.ring.setFillStyle(0x22d3ee, node.pulseAlpha * 0.16);
        node.pulseAlpha = Math.max(0, node.pulseAlpha - dtMs * 0.0018);
      } else {
        node.ring.setStrokeStyle(2, 0x22d3ee, 0.14);
        node.ring.setFillStyle(0x22d3ee, 0);
      }
    }
  }

  public handleCountPass(): void {
    if (this.paused || (this.screen !== 'playing' && this.screen !== 'tutorial')) return;

    // Look for a Focus orb in its catch window (or very nearly arriving >= 0.84 progress)
    const idx = this.orbs.findIndex(
      (o) => o.isFocus && (o.state === 'catch_window' || (o.state === 'flying' && o.progress >= 0.84))
    );

    if (idx >= 0) {
      const orb = this.orbs[idx];
      const to = this.researchers[orb.toIndex];
      const rawRt =
        orb.state === 'catch_window'
          ? Math.max(140, this.simTimeMs - orb.arrivedAtSimMs)
          : 180;

      // In Trial 2/3, if a ping is active or just dismissed, record realistic switch-cost overhead
      const underSwitchLoad = this.activePing !== null || this.simTimeMs < this.switchRecoveryUntilMs;
      const recordedRt = underSwitchLoad ? rawRt + (this.activePing ? 140 : 65) : rawRt;

      orb.sprite.destroy();
      this.orbs.splice(idx, 1);
      to.pulseAlpha = 0;

      this.metrics.targetHits++;
      this.metrics.reactionTimesMs.push(recordedRt);
      this.recomputeMetrics();

      const bonus = Math.max(40, Math.round(140 - recordedRt * 0.1));
      this.totalScore += bonus;
      this.metrics.scoreEarned += bonus;
      this.focusPassesResolved++;

      this.cb?.onPlaySfx('hit');
      this.spawnFloatingText(to.x, to.y - 34, `+${bonus} (${Math.round(recordedRt)}ms)`, '#22d3ee');

      // Advance tutorial steps
      if (this.screen === 'tutorial') {
        if (this.tutorialStep === 1 && this.metrics.targetHits >= 1) {
          this.tutorialStep = 2;
          this.cb?.onTutorialStepChange(2);
          this.spawnDistractorPass();
          this.focusSpawnTimerMs = 1100;
        } else if (this.metrics.targetHits >= 3) {
          this.cb?.onPlaySfx('complete');
          this.cb?.onTutorialFinished();
        }
      }
    } else {
      // False alarm!
      if (this.screen === 'playing') {
        this.metrics.falseAlarms++;
        this.totalScore = Math.max(0, this.totalScore - 25);
        this.cb?.onPlaySfx('miss');
        this.spawnFloatingText(this.pointerX, this.pointerY - 26, 'FALSE ALARM (-25)', '#f59e0b');
      } else if (this.screen === 'tutorial') {
        this.cb?.onPlaySfx('miss');
        this.spawnFloatingText(this.pointerX, this.pointerY - 26, 'WAIT FOR CYAN PASS!', '#f59e0b');
      }
    }
  }

  private recomputeMetrics(): void {
    const rts = this.metrics.reactionTimesMs;
    if (rts.length > 0) {
      this.metrics.avgReactionMs = rts.reduce((a, b) => a + b, 0) / rts.length;
    }

    if (this.currentTrial >= 2) {
      const avgPingOverhead =
        this.metrics.pingsDismissed > 0
          ? Math.min(260, (this.metrics.totalPingDistractionMs / Math.max(1, this.metrics.targetPassesTotal)) * 0.45)
          : 0;
      const rtDiff = Math.max(0, this.metrics.avgReactionMs - this.baselineAvgRtMs);
      this.metrics.switchCostMs = Math.max(rtDiff, avgPingOverhead);
      this.metrics.switchCostPct = Math.min(
        48,
        Math.round((this.metrics.switchCostMs / Math.max(220, this.baselineAvgRtMs)) * 100)
      );
    }
  }

  private finishCurrentTrial(): void {
    this.recomputeMetrics();
    this.activePing = null;
    this.cb?.onPingDismissed();
    this.cb?.onPlaySfx('complete');
    this.screen = 'audit';
    this.cb?.onTrialComplete({ ...this.metrics, reactionTimesMs: [...this.metrics.reactionTimesMs] });
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#0b1019',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(18);
    this.feedbacks.push({ text, ageMs: 0, maxAgeMs: 950 });
  }

  private updateFeedbacks(dtMs: number): void {
    for (let i = this.feedbacks.length - 1; i >= 0; i--) {
      const f = this.feedbacks[i];
      f.ageMs += dtMs;
      f.text.y -= dtMs * 0.038;
      f.text.setAlpha(Math.max(0, 1 - f.ageMs / f.maxAgeMs));
      if (f.ageMs >= f.maxAgeMs) {
        f.text.destroy();
        this.feedbacks.splice(i, 1);
      }
    }
  }

  private drawStudioOverlay(): void {
    // 1. Studio floor oscilloscope rings & trajectory guides
    this.studioGfx.clear();
    this.studioGfx.lineStyle(1.5, 0x22d3ee, 0.16);
    this.studioGfx.strokeCircle(this.centerX, this.centerY, this.arenaRadius);
    this.studioGfx.lineStyle(1, 0x38bdf8, 0.09);
    this.studioGfx.strokeCircle(this.centerX, this.centerY, this.arenaRadius * 0.62);

    // Subtle animated center oscilloscope wave
    this.studioGfx.lineStyle(1.5, 0x22d3ee, 0.28);
    this.studioGfx.beginPath();
    const waveW = this.arenaRadius * 0.55;
    for (let s = -16; s <= 16; s++) {
      const px = this.centerX + (s / 16) * waveW;
      const amp = this.activePing ? 14 : 6;
      const py = this.centerY + Math.sin(s * 0.45 + this.simTimeMs * 0.008) * amp * Math.cos((s / 16) * (Math.PI / 2));
      if (s === -16) this.studioGfx.moveTo(px, py);
      else this.studioGfx.lineTo(px, py);
    }
    this.studioGfx.strokePath();

    // 2. Glowing Focus Cone from bottom studio camera toward pointer
    this.coneGfx.clear();
    const originX = this.centerX;
    const originY = this.scale.height + 30;
    const angle = Math.atan2(this.pointerY - originY, this.pointerX - originX);
    const dist = Math.min(this.scale.height * 1.15, Phaser.Math.Distance.Between(originX, originY, this.pointerX, this.pointerY) + 95);
    const halfSpread = 0.21;

    const coneColor = this.activePing ? 0xf59e0b : 0x22d3ee;
    this.coneGfx.fillStyle(coneColor, 0.08);
    this.coneGfx.beginPath();
    this.coneGfx.moveTo(originX, originY);
    this.coneGfx.lineTo(originX + Math.cos(angle - halfSpread) * dist, originY + Math.sin(angle - halfSpread) * dist);
    this.coneGfx.lineTo(originX + Math.cos(angle + halfSpread) * dist, originY + Math.sin(angle + halfSpread) * dist);
    this.coneGfx.closePath();
    this.coneGfx.fillPath();

    // Soft spotlight circle around pointer
    this.coneGfx.fillStyle(coneColor, 0.11);
    this.coneGfx.fillCircle(this.pointerX, this.pointerY, 64);
    this.coneGfx.lineStyle(1.5, coneColor, 0.55);
    this.coneGfx.strokeCircle(this.pointerX, this.pointerY, 34);

    // 3. Live Switch-Cost Stopwatch ring in arena center during Trial 2/3 pings
    this.stopwatchGfx.clear();
    if (this.screen === 'playing' && this.currentTrial >= 2 && (this.activePing || this.simTimeMs < this.switchRecoveryUntilMs)) {
      const elapsed = this.activePing
        ? this.simTimeMs - this.activePing.spawnTimeMs
        : this.switchRecoveryUntilMs - this.simTimeMs;
      const sweep = ((elapsed % 2000) / 2000) * Math.PI * 2;
      const r = Math.min(54, this.arenaRadius * 0.34);

      this.stopwatchGfx.fillStyle(0x0b1019, 0.72);
      this.stopwatchGfx.fillCircle(this.centerX, this.centerY, r);
      this.stopwatchGfx.lineStyle(4, this.activePing ? 0xfb7185 : 0xf59e0b, 0.9);
      this.stopwatchGfx.beginPath();
      this.stopwatchGfx.arc(this.centerX, this.centerY, r, -Math.PI / 2, -Math.PI / 2 + sweep, false);
      this.stopwatchGfx.strokePath();

      this.stopwatchLabel
        .setVisible(true)
        .setText(this.activePing ? `+${Math.round(elapsed)}ms` : 'RECOVERING')
        .setColor(this.activePing ? '#fb7185' : '#fbbf24');
    } else {
      this.stopwatchLabel.setVisible(false);
    }
  }

  private emitHudUpdate(): void {
    this.cb?.onHudUpdate({
      passesCompleted: this.screen === 'tutorial' ? this.metrics.targetHits : this.focusPassesResolved,
      passesTarget: this.targetPassesRequired,
      score: this.totalScore,
      avgReactionMs: this.metrics.avgReactionMs,
      switchCostActive: this.activePing !== null,
      switchCostMs: this.activePing
        ? this.metrics.switchCostMs + (this.simTimeMs - this.activePing.spawnTimeMs)
        : this.metrics.switchCostMs,
      trialId: this.currentTrial,
    });
  }
}
