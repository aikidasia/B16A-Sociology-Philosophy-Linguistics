import Phaser from 'phaser';
import { AtlasAudio } from '../audio/atlasAudio';
import {
  CONCEPT_GUIDES,
  SCRIPT_FAMILIES,
  SHIFTS,
  WORD_ENTRIES
} from '../data/scripts';
import {
  ActiveTokenSnapshot,
  GameStateSnapshot,
  GuideModalPayload,
  SaveData,
  ScreenMode,
  ScriptFamilyId,
  ShiftDef,
  WordEntry
} from '../types';
import { OverlayController } from '../ui/overlay';

interface GateView {
  family: ScriptFamilyId;
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  highlightRect: Phaser.GameObjects.Graphics;
  badgeBg: Phaser.GameObjects.Graphics;
  emblemText: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
  subText: Phaser.GameObjects.Text;
  keyBadge: Phaser.GameObjects.Text;
}

interface ScrollToken {
  id: string;
  word: WordEntry;
  progress: number; // 0 (top of belt) -> 1 (diverter hub)
  state: 'belt' | 'routing';
  routeTargetGateIndex: number;
  routeT: number;
  startX: number;
  startY: number;
  obscured: boolean;
  cuePlayed: boolean;
  container: Phaser.GameObjects.Container;
  bgSprite: Phaser.GameObjects.Image;
  scriptTextObj: Phaser.GameObjects.Text;
  pronTextObj: Phaser.GameObjects.Text;
  hintTextObj: Phaser.GameObjects.Text;
  hazardPill: Phaser.GameObjects.Text;
}

export interface AtlasSceneBridge {
  audio: AtlasAudio;
  overlay: OverlayController;
  saveData: SaveData;
  onSaveChanged: () => void;
}

export class AtlasScene extends Phaser.Scene {
  private bridge!: AtlasSceneBridge;

  // Visual layers
  private deskBg!: Phaser.GameObjects.Image;
  private beltSprite!: Phaser.GameObjects.TileSprite;
  private railGraphics!: Phaser.GameObjects.Graphics;
  private diverterHub!: Phaser.GameObjects.Image;
  private outageOverlay!: Phaser.GameObjects.Graphics;
  private particleGraphics!: Phaser.GameObjects.Graphics;

  // Layout geometry
  private cx = 640;
  private beltTop = 80;
  private hubY = 410;
  private beltWidth = 170;

  // Gates & tokens
  private gates: GateView[] = [];
  private tokens: ScrollToken[] = [];
  private particles: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: number;
    size: number;
  }> = [];

  // Gameplay state
  private screen: ScreenMode = 'title';
  private currentShiftNum = 1;
  private activeShift: ShiftDef = SHIFTS[0];
  private score = 0;
  private lives = 5;
  private streak = 0;
  private bestStreak = 0;
  private correctCount = 0;
  private totalAttempts = 0;
  private shiftProgress = 0;
  private selectedGateIndex = 0;
  private powerOutage = false;
  private outageSortsRemaining = 0;
  private outageTriggeredThisShift = false;
  private paused = false;
  private guideQueue: GuideModalPayload[] = [];
  private spawnTimer = 0;
  private tokenSeq = 0;
  private recentWordIds: string[] = [];
  private tutorialStep = 0;
  private hubTargetAngle = 0;
  private pulseClock = 0;
  private gamepadCooldown = 0;
  private resizeBound = false;

  constructor() {
    super({ key: 'AtlasScene' });
  }

  setBridge(bridge: AtlasSceneBridge): void {
    this.bridge = bridge;
  }

  preload(): void {
    this.load.image('atlas_desk', 'assets/backgrounds/atlas_desk.png');
    this.load.image('conveyor_belt', 'assets/backgrounds/conveyor_belt_strip.png');
    this.load.image('scroll_token', 'assets/sprites/scroll_token.png');
    this.load.image('hazard_token', 'assets/sprites/hazard_token.png');
    this.load.image('sorting_gate', 'assets/sprites/sorting_gate.png');
    this.load.image('diverter_hub', 'assets/sprites/diverter_hub.png');
  }

  create(): void {
    // Reset per-run state cleanly
    this.tokens = [];
    this.gates = [];
    this.particles = [];
    this.guideQueue = [];
    this.paused = false;
    this.selectedGateIndex = 0;
    this.screen = 'title';

    // 1. Background desk
    this.deskBg = this.add.image(0, 0, 'atlas_desk').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Decorative brass guide rails from diverter hub to gates
    this.railGraphics = this.add.graphics().setDepth(2);

    // 3. Scrolling conveyor belt TileSprite (256x1024 power-of-two)
    this.beltSprite = this.add.tileSprite(0, 0, 170, 360, 'conveyor_belt').setOrigin(0.5, 0).setDepth(3);

    // 4. Diverter Astrolabe Hub
    this.diverterHub = this.add.image(0, 0, 'diverter_hub').setOrigin(0.5, 0.5).setDepth(12);

    // 5. Archival Power Outage warm darkness veil
    this.outageOverlay = this.add.graphics().setDepth(15);

    // 6. Particle burst layer
    this.particleGraphics = this.add.graphics().setDepth(25);

    // Build default 5-gate showcase behind title screen
    this.rebuildGates(['logogram', 'syllabary', 'abjad', 'abugida', 'alphabet']);
    this.handleResize();

    if (!this.resizeBound) {
      this.scale.on('resize', this.handleResize, this);
      this.resizeBound = true;
    }

    this.events.once('shutdown', () => {
      if (this.resizeBound) {
        this.scale.off('resize', this.handleResize, this);
        this.resizeBound = false;
      }
    });

    this.bindKeyboard();
    this.bridge.overlay.showTitle();
    this.bridge.overlay.updateHud(this.getSnapshot());
  }

  private bindKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    kb.on('keydown', (ev: KeyboardEvent) => {
      if (ev.repeat) return;

      if (ev.key === 'Escape') {
        if (this.bridge.overlay.isModalOpen()) {
          this.bridge.overlay.closeGuide();
          this.bridge.overlay.closeLexicon();
        }
        return;
      }

      if (ev.key === 'm' || ev.key === 'M') {
        const muted = this.bridge.audio.toggleMute();
        this.bridge.overlay.setMuted(muted);
        return;
      }

      if (ev.key === 'l' || ev.key === 'L') {
        if (this.screen === 'playing' || this.screen === 'tutorial' || this.screen === 'title') {
          this.bridge.overlay.toggleLexicon();
        }
        return;
      }

      if (this.bridge.overlay.isModalOpen()) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          this.bridge.overlay.closeGuide();
        }
        return;
      }

      if (this.screen !== 'playing' && this.screen !== 'tutorial') return;

      if (ev.key === 'r' || ev.key === 'R') {
        this.replayCurrentTokenCue();
        return;
      }

      // Number keys 1-5 route directly to gate matching that family keyNumber (or visible gate index)
      if (ev.key >= '1' && ev.key <= '5') {
        const num = Number(ev.key);
        const byKeyNum = this.gates.findIndex((g) => SCRIPT_FAMILIES[g.family].keyNumber === num);
        const targetIdx = byKeyNum >= 0 ? byKeyNum : num - 1;
        if (targetIdx >= 0 && targetIdx < this.gates.length) {
          this.selectGate(targetIdx);
          this.routeActiveTokenToGate(targetIdx);
        }
        return;
      }

      if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        this.selectGate((this.selectedGateIndex - 1 + this.gates.length) % this.gates.length);
        return;
      }

      if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        this.selectGate((this.selectedGateIndex + 1) % this.gates.length);
        return;
      }

      if (ev.key === ' ' || ev.key === 'Enter' || ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault();
        this.routeActiveTokenToGate(this.selectedGateIndex);
      }
    });
  }

  // --- Public Control Methods (called from Overlay & window.game) ---

  startGame(skipTutorial = false): void {
    this.bridge.audio.unlockAndStartBgm();
    this.bridge.overlay.hideTitle();
    this.score = 0;
    this.bestStreak = 0;
    this.streak = 0;
    this.correctCount = 0;
    this.totalAttempts = 0;

    if (!skipTutorial && !this.bridge.saveData.tutorialCompleted) {
      this.startTutorial();
    } else {
      const startShift = skipTutorial ? Math.max(1, this.bridge.saveData.highestShift) : 1;
      this.startShift(startShift);
    }
  }

  startTutorial(): void {
    this.clearTokens();
    this.screen = 'tutorial';
    this.tutorialStep = 0;
    this.lives = 5;
    this.powerOutage = false;
    this.rebuildGates(['logogram', 'alphabet']);
    this.selectGate(0);
    this.handleResize();

    // Spawn first guided scroll (Chinese Logogram: 你好)
    const nihao = WORD_ENTRIES.find((w) => w.id === 'logo_nihao') ?? WORD_ENTRIES[0];
    const tok = this.spawnSpecificToken(nihao, false);
    tok.progress = 0.62;
    this.positionTokenOnBelt(tok);

    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const actionHint = isCoarse ? 'Tap the <strong>Logograms</strong> gate' : 'Click the <strong>Logograms</strong> gate (or press <strong>1</strong>)';
    this.bridge.overlay.showTutorialBanner(
      'Step 1 / 3',
      `Welcome, Curator! This scroll shows <strong>你好 (nǐ hǎo)</strong>—two Chinese meaning+sound blocks. ${actionHint} to sort it!`,
      false
    );
    this.bridge.overlay.updateHud(this.getSnapshot());
  }

  advanceTutorialBanner(): void {
    if (this.screen !== 'tutorial') return;
    if (this.tutorialStep >= 2) {
      this.finishTutorial();
    }
  }

  skipTutorial(): void {
    this.finishTutorial();
  }

  private finishTutorial(): void {
    this.bridge.overlay.hideTutorialBanner();
    this.bridge.saveData.tutorialCompleted = true;
    this.bridge.onSaveChanged();
    this.startShift(1);
  }

  startShift(shiftNumber: number): void {
    const clamped = Math.max(1, Math.min(SHIFTS.length, shiftNumber));
    this.currentShiftNum = clamped;
    this.activeShift = SHIFTS[clamped - 1];
    this.screen = 'playing';
    this.lives = 5;
    this.shiftProgress = 0;
    this.streak = 0;
    this.powerOutage = false;
    this.outageSortsRemaining = 0;
    this.outageTriggeredThisShift = false;
    this.spawnTimer = 0.5;
    this.recentWordIds = [];
    this.clearTokens();

    this.rebuildGates(this.activeShift.activeFamilies);
    this.selectGate(0);
    this.handleResize();

    // Queue automatic plain-language guides for newly unlocked script families
    this.guideQueue = [];
    for (const fam of this.activeShift.activeFamilies) {
      const guideKey = `family_${fam}`;
      if (!this.bridge.saveData.seenGuides.includes(guideKey) && CONCEPT_GUIDES[guideKey]) {
        this.guideQueue.push(CONCEPT_GUIDES[guideKey]);
      }
    }

    this.presentNextGuideIfAny();
    this.bridge.overlay.updateHud(this.getSnapshot());
  }

  startNextShift(): void {
    if (this.currentShiftNum < SHIFTS.length) {
      this.startShift(this.currentShiftNum + 1);
    } else {
      this.score = 0;
      this.correctCount = 0;
      this.totalAttempts = 0;
      this.bestStreak = 0;
      this.startShift(1);
    }
  }

  retryCurrentShift(): void {
    this.startShift(this.currentShiftNum);
  }

  onGuideDismissed(): void {
    if (this.guideQueue.length > 0) {
      this.presentNextGuideIfAny();
    } else {
      this.paused = false;
    }
  }

  setModalPaused(isPaused: boolean): void {
    this.paused = isPaused;
  }

  replayCurrentTokenCue(): void {
    const active = this.getFrontBeltToken();
    if (active) {
      this.bridge.audio.unlockAndStartBgm();
      this.bridge.audio.playScriptCue(active.word.family);
      this.bridge.overlay.showFeedback(
        `Acoustic Cue: ${SCRIPT_FAMILIES[active.word.family].acousticDescription}`,
        'info'
      );
    }
  }

  // --- Core Simulation Loop ---

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    this.pollHardwareGamepad(dt);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.pulseClock += dt;

    // Smoothly rotate diverter hub pointer toward selected gate
    const currentRad = this.diverterHub.rotation;
    const diff = Phaser.Math.Angle.Wrap(this.hubTargetAngle - currentRad);
    this.diverterHub.rotation = currentRad + diff * Math.min(1, dt * 14);

    // Update particles even if paused
    this.updateParticles(dt);

    // Scroll belt gently on title screen for living atmosphere
    if (this.screen === 'title') {
      this.beltSprite.tilePositionY -= 36 * dt;
      return;
    }

    if (this.paused || this.bridge.overlay.isModalOpen()) {
      this.renderGateHighlights();
      return;
    }

    if (this.screen === 'tutorial') {
      this.beltSprite.tilePositionY -= 22 * dt;
      this.updateRoutingTokens(dt);
      this.renderGateHighlights();
      return;
    }

    if (this.screen !== 'playing') {
      return;
    }

    // Active gameplay
    const speedFactor = this.powerOutage ? 0.72 : 1.0;
    const visualSpeed = this.activeShift.beltSpeed * speedFactor;
    this.beltSprite.tilePositionY -= visualSpeed * dt;

    // Spawn new scroll if needed
    const beltTokens = this.tokens.filter((t) => t.state === 'belt');
    this.spawnTimer -= dt;
    if (beltTokens.length === 0 && this.spawnTimer > 0.45) {
      this.spawnTimer = 0.45;
    }
    if (this.spawnTimer <= 0 && beltTokens.length < 3) {
      const topOccupied = beltTokens.some((t) => t.progress < 0.34);
      if (!topOccupied) {
        this.spawnNextShiftToken();
        this.spawnTimer = this.activeShift.spawnInterval;
      }
    }

    // Advance belt tokens
    const beltLength = Math.max(160, this.hubY - this.beltTop);
    const progressRate = (visualSpeed / beltLength) * (this.scale.height / 720);

    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const tok = this.tokens[i];
      if (tok.state === 'belt') {
        tok.progress += progressRate * dt;
        this.positionTokenOnBelt(tok);

        // Play acoustic cue automatically once during outage as soon as token becomes frontmost
        if (tok.obscured && !tok.cuePlayed && tok === this.getFrontBeltToken()) {
          tok.cuePlayed = true;
          this.bridge.audio.playScriptCue(tok.word.family);
        }

        // If scroll reaches the bottom of the conveyor without being sorted, auto-route to currently selected gate
        if (tok.progress >= 1.0) {
          this.dispatchTokenToGate(tok, this.selectedGateIndex);
        }
      }
    }

    this.updateRoutingTokens(dt);
    this.renderGateHighlights();
  }

  private updateRoutingTokens(dt: number): void {
    for (let i = this.tokens.length - 1; i >= 0; i--) {
      const tok = this.tokens[i];
      if (tok.state !== 'routing') continue;

      tok.routeT += dt * 3.8;
      const t = Math.min(1, tok.routeT);
      const ease = 1 - Math.pow(1 - t, 3);
      const gate = this.gates[tok.routeTargetGateIndex];
      if (gate) {
        tok.container.x = Phaser.Math.Linear(tok.startX, gate.x, ease);
        tok.container.y = Phaser.Math.Linear(tok.startY, gate.y - 6, ease);
        tok.container.setScale(Phaser.Math.Linear(1, 0.72, ease));
      }

      if (t >= 1) {
        this.evaluateTokenArrival(tok);
        tok.container.destroy();
        this.tokens.splice(i, 1);
      }
    }
  }

  private pollHardwareGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const ax = pad.axes[0] ?? 0;
      const left = pad.buttons[14]?.pressed || ax < -0.5;
      const right = pad.buttons[15]?.pressed || ax > 0.5;
      const aBtn = pad.buttons[0]?.pressed;
      const xBtn = pad.buttons[2]?.pressed;

      if (left && this.gates.length > 0) {
        this.selectGate((this.selectedGateIndex - 1 + this.gates.length) % this.gates.length);
        this.gamepadCooldown = 0.22;
        return;
      }
      if (right && this.gates.length > 0) {
        this.selectGate((this.selectedGateIndex + 1) % this.gates.length);
        this.gamepadCooldown = 0.22;
        return;
      }
      if (aBtn) {
        if (this.screen === 'title') {
          this.startGame(false);
        } else if (this.bridge.overlay.isModalOpen()) {
          this.bridge.overlay.closeGuide();
        } else {
          this.routeActiveTokenToGate(this.selectedGateIndex);
        }
        this.gamepadCooldown = 0.26;
        return;
      }
      if (xBtn) {
        this.replayCurrentTokenCue();
        this.gamepadCooldown = 0.35;
        return;
      }
    }
  }

  // --- Gate & Token Mechanics ---

  public routeActiveTokenToGate(gateIndex: number): boolean {
    if (this.paused || this.bridge.overlay.isModalOpen()) return false;
    if (this.screen !== 'playing' && this.screen !== 'tutorial') return false;
    if (gateIndex < 0 || gateIndex >= this.gates.length) return false;

    this.selectGate(gateIndex);
    const active = this.getFrontBeltToken();
    if (!active) return false;

    // Tutorial guardrail: gently prompt if player picks the wrong gate during tutorial
    if (this.screen === 'tutorial') {
      const targetGate = this.gates[gateIndex];
      if (targetGate.family !== active.word.family) {
        this.bridge.audio.playWrong();
        const rightFam = SCRIPT_FAMILIES[active.word.family];
        this.bridge.overlay.showFeedback(
          `Not quite! "${active.word.scriptText}" belongs in ${rightFam.name} (${rightFam.tagline}). Try that gate!`,
          'wrong'
        );
        return false;
      }
    }

    this.dispatchTokenToGate(active, gateIndex);
    return true;
  }

  private dispatchTokenToGate(tok: ScrollToken, gateIndex: number): void {
    const safeIdx = Math.max(0, Math.min(this.gates.length - 1, gateIndex));
    tok.state = 'routing';
    tok.routeTargetGateIndex = safeIdx;
    tok.routeT = 0;
    tok.startX = tok.container.x;
    tok.startY = tok.container.y;
    this.bridge.audio.playRoute();
    if (navigator.vibrate) {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore unsupported
      }
    }
  }

  private evaluateTokenArrival(tok: ScrollToken): void {
    const gate = this.gates[tok.routeTargetGateIndex];
    if (!gate) return;

    const isCorrect = gate.family === tok.word.family;
    const expectedFam = SCRIPT_FAMILIES[tok.word.family];

    if (this.screen === 'tutorial') {
      this.spawnBurst(gate.x, gate.y, expectedFam.colorInt, 18);
      this.bridge.audio.playCorrect(1);
      this.unlockWord(tok.word.id);

      if (this.tutorialStep === 0) {
        this.tutorialStep = 1;
        const hello = WORD_ENTRIES.find((w) => w.id === 'alpha_hello') ?? WORD_ENTRIES[7];
        const nextTok = this.spawnSpecificToken(hello, false);
        nextTok.progress = 0.62;
        this.positionTokenOnBelt(nextTok);
        this.selectGate(1);
        const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
        const hint = isCoarse ? 'Tap the <strong>Alphabets</strong> gate' : 'Click the <strong>Alphabets</strong> gate (or press <strong>5</strong>)';
        this.bridge.overlay.showTutorialBanner(
          'Step 2 / 3',
          `Splendid! Now inspect <strong>Hello</strong>—separate consonant &amp; vowel letters side-by-side. ${hint}!`,
          false
        );
      } else if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
        this.bridge.overlay.showTutorialBanner(
          'Step 3 / 3',
          `You’re ready! Sort scrolls before they reach the hub, build Streaks, and open the <strong>Lexicon</strong> anytime to review decoded words.`,
          true,
          'Start Shift 1'
        );
      }
      this.bridge.overlay.updateHud(this.getSnapshot());
      return;
    }

    // Normal shift evaluation
    this.totalAttempts += 1;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      const hazardBonus = tok.word.hazard !== 'none' ? 50 : 0;
      const outageBonus = tok.obscured ? 40 : 0;
      const points = 100 + Math.min(this.streak - 1, 8) * 20 + hazardBonus + outageBonus;
      this.score += points;
      this.shiftProgress += 1;
      this.unlockWord(tok.word.id);

      this.bridge.audio.playCorrect(this.streak);
      this.spawnBurst(gate.x, gate.y, expectedFam.colorInt, 20);

      const meaningNote = `${tok.word.scriptText} (${tok.word.pronunciation}) = "${tok.word.meaning}" · +${points}`;
      this.bridge.overlay.showFeedback(meaningNote, 'correct');

      if (this.score > this.bridge.saveData.highScore) {
        this.bridge.saveData.highScore = this.score;
        this.bridge.onSaveChanged();
      }

      // Handle power outage progression
      if (this.powerOutage) {
        this.outageSortsRemaining -= 1;
        if (this.outageSortsRemaining <= 0) {
          this.setPowerOutage(false);
          this.bridge.overlay.showFeedback('Lanterns restored! Full archival visibility is back.', 'correct');
        }
      } else if (
        this.activeShift.hasPowerOutage &&
        !this.outageTriggeredThisShift &&
        this.activeShift.outageAtSortIndex !== undefined &&
        this.shiftProgress >= this.activeShift.outageAtSortIndex
      ) {
        this.triggerPowerOutage();
      }

      // Check shift completion
      if (this.shiftProgress >= this.activeShift.targetSorts) {
        this.completeShift();
      }
    } else {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.bridge.audio.playWrong();
      this.spawnBurst(gate.x, gate.y, 0xd9483b, 12);
      this.cameras.main.shake(180, 0.004);

      const explanation =
        tok.word.hazardNote ??
        `${tok.word.scriptText} (${tok.word.language}) is ${expectedFam.name}: ${tok.word.structureHint}.`;
      this.bridge.overlay.showFeedback(explanation, 'wrong');

      if (this.lives <= 0) {
        this.triggerGameOver();
      }
    }

    this.bridge.overlay.updateHud(this.getSnapshot());
  }

  private triggerPowerOutage(): void {
    this.outageTriggeredThisShift = true;
    this.outageSortsRemaining = this.activeShift.outageDurationSorts ?? 3;
    this.setPowerOutage(true);
    this.bridge.audio.playOutage();

    // Veil any currently active belt tokens
    for (const tok of this.tokens) {
      if (tok.state === 'belt') {
        this.applyTokenObscuredState(tok, true);
      }
    }

    this.queueGuideOnce('event_power_outage');
  }

  private setPowerOutage(active: boolean): void {
    this.powerOutage = active;
    this.drawOutageOverlay();
    this.bridge.overlay.updateHud(this.getSnapshot());
  }

  private completeShift(): void {
    this.screen = 'shift_complete';
    this.setPowerOutage(false);
    this.clearTokens();
    this.bridge.audio.playShiftClear();

    const nextUnlocked = Math.min(SHIFTS.length, this.currentShiftNum + 1);
    if (nextUnlocked > this.bridge.saveData.highestShift) {
      this.bridge.saveData.highestShift = nextUnlocked;
    }
    this.bridge.saveData.highScore = Math.max(this.bridge.saveData.highScore, this.score);
    this.bridge.onSaveChanged();

    this.bridge.overlay.showSummary({
      won: true,
      shift: this.currentShiftNum,
      hasNextShift: this.currentShiftNum < SHIFTS.length,
      score: this.score,
      accuracy: this.getAccuracy(),
      bestStreak: this.bestStreak,
      shiftTitle: this.activeShift.title
    });
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.setPowerOutage(false);
    this.clearTokens();

    this.bridge.overlay.showSummary({
      won: false,
      shift: this.currentShiftNum,
      hasNextShift: false,
      score: this.score,
      accuracy: this.getAccuracy(),
      bestStreak: this.bestStreak,
      shiftTitle: this.activeShift.title
    });
  }

  // --- Spawning & Guides ---

  private spawnNextShiftToken(): void {
    const activeSet = new Set(this.activeShift.activeFamilies);
    const eligible = WORD_ENTRIES.filter(
      (w) => activeSet.has(w.family) && w.minShift <= this.currentShiftNum
    );

    const roll = Math.random();
    let pool = eligible.filter((w) => w.hazard === 'none');
    if (roll < this.activeShift.loanwordChance) {
      const loans = eligible.filter((w) => w.hazard === 'loanword');
      if (loans.length > 0) pool = loans;
    } else if (roll < this.activeShift.loanwordChance + this.activeShift.falseCognateChance) {
      const fcs = eligible.filter((w) => w.hazard === 'false_cognate');
      if (fcs.length > 0) pool = fcs;
    }

    const fresh = pool.filter((w) => !this.recentWordIds.includes(w.id));
    const pickPool = fresh.length > 0 ? fresh : pool.length > 0 ? pool : eligible;
    const word = pickPool[Math.floor(Math.random() * pickPool.length)];

    this.recentWordIds.push(word.id);
    if (this.recentWordIds.length > 4) this.recentWordIds.shift();

    this.spawnSpecificToken(word, this.powerOutage);

    if (word.hazard === 'loanword') {
      this.queueGuideOnce('hazard_loanword');
    } else if (word.hazard === 'false_cognate') {
      this.queueGuideOnce('hazard_false_cognate');
    }
  }

  private spawnSpecificToken(word: WordEntry, obscured: boolean): ScrollToken {
    const isHazard = word.hazard !== 'none';
    const texKey = isHazard ? 'hazard_token' : 'scroll_token';
    const container = this.add.container(this.cx, this.beltTop).setDepth(10);

    const bgSprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.5);
    const scale = this.getTokenScale();
    bgSprite.setScale(scale);

    const scriptTextObj = this.add
      .text(0, -18, word.scriptText, {
        fontFamily: '"Spectral", "Noto Sans", "Segoe UI", sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#1e2330',
        align: 'center'
      })
      .setOrigin(0.5, 0.5);

    const pronTextObj = this.add
      .text(0, 12, word.pronunciation, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#5a4328',
        align: 'center'
      })
      .setOrigin(0.5, 0.5);

    const hintTextObj = this.add
      .text(0, 31, word.structureHint, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: '12px',
        color: '#4b463d',
        align: 'center',
        wordWrap: { width: 210 }
      })
      .setOrigin(0.5, 0.5);

    const hazardLabel =
      word.hazard === 'loanword'
        ? 'LOANWORD'
        : word.hazard === 'false_cognate'
        ? 'LOOKALIKE'
        : '';

    const hazardPill = this.add
      .text(0, -45, hazardLabel, {
        fontFamily: '"Spectral", Georgia, serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fffaf0',
        backgroundColor: '#b83b2e',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5, 0.5)
      .setVisible(isHazard);

    container.add([bgSprite, scriptTextObj, pronTextObj, hintTextObj, hazardPill]);

    const tok: ScrollToken = {
      id: `tok_${++this.tokenSeq}`,
      word,
      progress: 0,
      state: 'belt',
      routeTargetGateIndex: 0,
      routeT: 0,
      startX: this.cx,
      startY: this.beltTop,
      obscured,
      cuePlayed: false,
      container,
      bgSprite,
      scriptTextObj,
      pronTextObj,
      hintTextObj,
      hazardPill
    };

    this.applyTokenObscuredState(tok, obscured);
    this.tokens.push(tok);
    this.positionTokenOnBelt(tok);
    return tok;
  }

  private applyTokenObscuredState(tok: ScrollToken, obscured: boolean): void {
    tok.obscured = obscured;
    if (obscured) {
      tok.scriptTextObj.setText('✦  • • •  ✦');
      tok.scriptTextObj.setColor('#7b5b2a');
      tok.pronTextObj.setText(`Cue: ${tok.word.pronunciation}`);
      tok.hintTextObj.setText(tok.word.outageHint);
    } else {
      tok.scriptTextObj.setText(tok.word.scriptText);
      tok.scriptTextObj.setColor('#1e2330');
      tok.pronTextObj.setText(tok.word.pronunciation);
      tok.hintTextObj.setText(tok.word.structureHint);
    }
  }

  private positionTokenOnBelt(tok: ScrollToken): void {
    const y = Phaser.Math.Linear(this.beltTop + 26, this.hubY - 46, Math.min(1, tok.progress));
    tok.container.setPosition(this.cx, y);
  }

  private getFrontBeltToken(): ScrollToken | null {
    let front: ScrollToken | null = null;
    for (const tok of this.tokens) {
      if (tok.state !== 'belt') continue;
      if (!front || tok.progress > front.progress) {
        front = tok;
      }
    }
    return front;
  }

  private clearTokens(): void {
    for (const tok of this.tokens) {
      tok.container.destroy();
    }
    this.tokens = [];
  }

  private queueGuideOnce(guideId: string): void {
    if (this.bridge.saveData.seenGuides.includes(guideId)) return;
    const guide = CONCEPT_GUIDES[guideId];
    if (!guide) return;
    if (this.guideQueue.some((g) => g.id === guideId)) return;
    this.guideQueue.push(guide);
    if (!this.bridge.overlay.isModalOpen()) {
      this.presentNextGuideIfAny();
    }
  }

  private presentNextGuideIfAny(): void {
    const next = this.guideQueue.shift();
    if (!next) return;
    if (!this.bridge.saveData.seenGuides.includes(next.id)) {
      this.bridge.saveData.seenGuides.push(next.id);
      this.bridge.onSaveChanged();
    }
    this.paused = true;
    this.bridge.audio.playGuide();
    this.bridge.overlay.showGuide(next);
  }

  private unlockWord(wordId: string): void {
    if (!this.bridge.saveData.unlockedWords.includes(wordId)) {
      this.bridge.saveData.unlockedWords.push(wordId);
      this.bridge.overlay.unlockWord(wordId);
      this.bridge.onSaveChanged();
    }
  }

  // --- Gate Construction & Responsive Layout ---

  private rebuildGates(families: ScriptFamilyId[]): void {
    for (const g of this.gates) {
      g.container.destroy();
    }
    this.gates = [];

    families.forEach((famId, idx) => {
      const def = SCRIPT_FAMILIES[famId];
      const container = this.add.container(0, 0).setDepth(8);

      const sprite = this.add.image(0, 0, 'sorting_gate').setOrigin(0.5, 0.5);
      const highlightRect = this.add.graphics();
      const badgeBg = this.add.graphics();

      const emblemText = this.add
        .text(0, -18, def.emblem, {
          fontFamily: '"Spectral", "Noto Sans", sans-serif',
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#fffaf0'
        })
        .setOrigin(0.5, 0.5);

      const nameText = this.add
        .text(0, 12, def.name, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#fffaf0',
          stroke: '#1e160d',
          strokeThickness: 3
        })
        .setOrigin(0.5, 0.5);

      const subText = this.add
        .text(0, 29, def.tagline, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: '11px',
          color: '#f7ead0',
          stroke: '#1e160d',
          strokeThickness: 2
        })
        .setOrigin(0.5, 0.5);

      const keyBadge = this.add
        .text(0, -42, `${def.keyNumber}`, {
          fontFamily: '"Spectral", Georgia, serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#fffaf0',
          backgroundColor: def.colorHex,
          padding: { x: 6, y: 1 }
        })
        .setOrigin(0.5, 0.5);

      container.add([highlightRect, sprite, badgeBg, emblemText, nameText, subText, keyBadge]);

      const gateView: GateView = {
        family: famId,
        index: idx,
        x: 0,
        y: 0,
        width: 160,
        height: 112,
        container,
        sprite,
        highlightRect,
        badgeBg,
        emblemText,
        nameText,
        subText,
        keyBadge
      };

      sprite.setInteractive({ useHandCursor: true });
      sprite.on('pointerdown', () => {
        this.bridge.audio.unlockAndStartBgm();
        this.routeActiveTokenToGate(idx);
      });
      sprite.on('pointerover', () => {
        if (this.screen === 'playing' || this.screen === 'tutorial') {
          this.selectGate(idx);
        }
      });

      this.gates.push(gateView);
    });

    this.selectedGateIndex = Math.min(this.selectedGateIndex, Math.max(0, this.gates.length - 1));
  }

  private selectGate(index: number): void {
    if (this.gates.length === 0) return;
    this.selectedGateIndex = Math.max(0, Math.min(this.gates.length - 1, index));
    const gate = this.gates[this.selectedGateIndex];
    if (gate) {
      // Diverter hub pointer image points straight down (PI/2); compute angle from hub to gate
      const angleToGate = Phaser.Math.Angle.Between(this.cx, this.hubY, gate.x, gate.y);
      this.hubTargetAngle = angleToGate - Math.PI / 2;
    }
    this.renderGateHighlights();
  }

  private renderGateHighlights(): void {
    const pulse = 0.55 + 0.45 * Math.sin(this.pulseClock * 6);
    const activeToken = this.getFrontBeltToken();
    const tutorialTargetFam = this.screen === 'tutorial' ? activeToken?.word.family : null;

    for (let i = 0; i < this.gates.length; i++) {
      const g = this.gates[i];
      const def = SCRIPT_FAMILIES[g.family];
      const isSelected = i === this.selectedGateIndex;
      const isTutTarget = tutorialTargetFam === g.family;

      g.highlightRect.clear();
      if (isSelected || isTutTarget) {
        const strokeColor = isTutTarget ? 0xffe07d : def.colorInt;
        const alpha = isTutTarget ? 0.65 + pulse * 0.35 : 0.85;
        g.highlightRect.lineStyle(isTutTarget ? 5 : 4, strokeColor, alpha);
        g.highlightRect.strokeRoundedRect(
          -g.width / 2 - 4,
          -g.height / 2 - 4,
          g.width + 8,
          g.height + 8,
          12
        );
      }

      // Color-coded ink plate behind emblem & label for strong contrast
      g.badgeBg.clear();
      g.badgeBg.fillStyle(def.colorInt, 0.88);
      g.badgeBg.fillRoundedRect(-g.width * 0.38, -g.height * 0.34, g.width * 0.76, g.height * 0.68, 8);
      g.badgeBg.lineStyle(1.5, 0xe7c678, 0.9);
      g.badgeBg.strokeRoundedRect(-g.width * 0.38, -g.height * 0.34, g.width * 0.76, g.height * 0.68, 8);
    }
  }

  private getTokenScale(): number {
    const w = this.scale.width;
    const h = this.scale.height;
    const base = Math.min(w / 1000, h / 680);
    return Phaser.Math.Clamp(base * 0.72, 0.48, 0.72);
  }

  private handleResize(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (w <= 0 || h <= 0) return;

    const isPortrait = h > w * 1.05;
    this.cx = w / 2;

    // Cover background desk cleanly
    const bgScale = Math.max(w / 2048, h / 1024);
    this.deskBg.setPosition(w / 2, h / 2).setScale(bgScale);

    // Belt & diverter geometry
    this.beltTop = isPortrait ? Math.max(136, h * 0.16) : Math.max(60, h * 0.09);
    const twoRowGates = isPortrait && this.gates.length >= 4;
    this.hubY = twoRowGates ? h * 0.52 : h * 0.61;
    this.beltWidth = Phaser.Math.Clamp(w * (isPortrait ? 0.44 : 0.19), 130, 210);

    const beltHeight = Math.max(120, this.hubY - this.beltTop + 10);
    const beltScale = this.beltWidth / 256;
    this.beltSprite
      .setPosition(this.cx, this.beltTop)
      .setSize(this.beltWidth, beltHeight)
      .setTileScale(beltScale, beltScale);

    const hubSize = Phaser.Math.Clamp(Math.min(w, h) * 0.17, 74, 118);
    this.diverterHub.setPosition(this.cx, this.hubY).setDisplaySize(hubSize, hubSize);

    // Arrange gates cleanly across bottom safe zone
    const count = this.gates.length;
    const marginX = isPortrait ? 14 : 28;
    const bottomMargin = isPortrait ? 18 : 20;

    if (twoRowGates) {
      const topCount = Math.ceil(count / 2);
      const botCount = count - topCount;
      const availH = h - (this.hubY + hubSize * 0.55) - bottomMargin;
      const rowH = Math.min(106, Math.max(76, (availH - 14) / 2));
      const row1Y = this.hubY + hubSize * 0.55 + rowH * 0.5 + 4;
      const row2Y = row1Y + rowH + 12;

      const placeRow = (startIdx: number, rowCount: number, yPos: number) => {
        const gap = 10;
        const gateW = Math.min(148, (w - marginX * 2 - gap * (rowCount - 1)) / rowCount);
        const totalW = gateW * rowCount + gap * (rowCount - 1);
        const startX = this.cx - totalW / 2 + gateW / 2;
        for (let i = 0; i < rowCount; i++) {
          this.layoutSingleGate(this.gates[startIdx + i], startX + i * (gateW + gap), yPos, gateW, rowH);
        }
      };

      placeRow(0, topCount, row1Y);
      placeRow(topCount, botCount, row2Y);
    } else {
      const gap = isPortrait ? 12 : 16;
      const maxGateW = count <= 2 ? 210 : count === 3 ? 195 : 178;
      const gateW = Math.min(maxGateW, (w - marginX * 2 - gap * Math.max(0, count - 1)) / Math.max(1, count));
      const gateH = Phaser.Math.Clamp(h * 0.2, 84, 126);
      const totalW = gateW * count + gap * Math.max(0, count - 1);
      const startX = this.cx - totalW / 2 + gateW / 2;
      const gateY = Math.min(h - gateH / 2 - bottomMargin, this.hubY + hubSize * 0.65 + gateH * 0.62);

      for (let i = 0; i < count; i++) {
        this.layoutSingleGate(this.gates[i], startX + i * (gateW + gap), gateY, gateW, gateH);
      }
    }

    // Draw brass guide rails connecting diverter hub to each gate
    this.railGraphics.clear();
    for (const g of this.gates) {
      const def = SCRIPT_FAMILIES[g.family];
      this.railGraphics.lineStyle(6, 0x3a2a1c, 0.55);
      this.railGraphics.beginPath();
      this.railGraphics.moveTo(this.cx, this.hubY);
      this.railGraphics.lineTo(g.x, g.y - g.height * 0.25);
      this.railGraphics.strokePath();

      this.railGraphics.lineStyle(2.5, def.colorInt, 0.85);
      this.railGraphics.beginPath();
      this.railGraphics.moveTo(this.cx, this.hubY);
      this.railGraphics.lineTo(g.x, g.y - g.height * 0.25);
      this.railGraphics.strokePath();
    }

    // Reposition active belt tokens
    const tokenScale = this.getTokenScale();
    for (const tok of this.tokens) {
      tok.bgSprite.setScale(tokenScale);
      if (tok.state === 'belt') {
        this.positionTokenOnBelt(tok);
      }
    }

    this.selectGate(this.selectedGateIndex);
    this.drawOutageOverlay();
  }

  private layoutSingleGate(g: GateView, x: number, y: number, gateW: number, gateH: number): void {
    g.x = x;
    g.y = y;
    g.width = gateW;
    g.height = gateH;
    g.container.setPosition(x, y);

    // sorting_gate.png is 512x256 with body 320x235; scale uniformly to fit cleanly
    const scaleX = gateW / 320;
    const scaleY = gateH / 235;
    const uniform = Math.min(scaleX, scaleY) * 1.05;
    g.sprite.setScale(uniform);

    const compact = gateW < 128;
    g.emblemText.setPosition(0, -gateH * 0.16).setFontSize(compact ? '21px' : '26px');
    g.nameText.setPosition(0, gateH * 0.11).setFontSize(compact ? '13px' : '15px');
    g.subText.setPosition(0, gateH * 0.27).setVisible(!compact);
    g.keyBadge.setPosition(0, -gateH * 0.45);
  }

  private drawOutageOverlay(): void {
    this.outageOverlay.clear();
    if (!this.powerOutage) return;
    const w = this.scale.width;
    const h = this.scale.height;
    this.outageOverlay.fillStyle(0x0c0a14, 0.52);
    this.outageOverlay.fillRect(0, 0, w, h);
  }

  // --- Particle Juice ---

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        color: i % 3 === 0 ? 0xe7c678 : color,
        size: 3 + Math.random() * 4
      });
    }
  }

  private updateParticles(dt: number): void {
    this.particleGraphics.clear();
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      const alpha = 1 - p.life / p.maxLife;
      this.particleGraphics.fillStyle(p.color, alpha);
      this.particleGraphics.fillCircle(p.x, p.y, p.size * alpha);
    }
  }

  // --- State Snapshot for HUD & window.game ---

  private getAccuracy(): number {
    if (this.totalAttempts === 0) return 100;
    return Math.round((this.correctCount / this.totalAttempts) * 100);
  }

  public getSnapshot(): GameStateSnapshot {
    const front = this.getFrontBeltToken();
    const activeToken: ActiveTokenSnapshot | null = front
      ? {
          id: front.id,
          wordId: front.word.id,
          family: front.word.family,
          scriptText: front.word.scriptText,
          hazard: front.word.hazard,
          progress: Number(front.progress.toFixed(3)),
          obscured: front.obscured
        }
      : null;

    const selectedGate = this.gates[this.selectedGateIndex]?.family ?? 'logogram';

    return {
      screen: this.screen,
      shift: this.currentShiftNum,
      score: this.score,
      highScore: this.bridge?.saveData.highScore ?? 0,
      lives: this.lives,
      streak: this.streak,
      bestStreak: this.bestStreak,
      correctCount: this.correctCount,
      totalAttempts: this.totalAttempts,
      accuracy: this.getAccuracy(),
      shiftProgress: this.shiftProgress,
      shiftTarget: this.activeShift.targetSorts,
      selectedGateIndex: this.selectedGateIndex,
      activeGates: this.gates.map((g) => g.family),
      powerOutage: this.powerOutage,
      modalOpen: this.bridge?.overlay.isModalOpen() ?? false,
      tutorialStep: this.tutorialStep,
      activeToken,
      player: {
        selectedGate,
        score: this.score,
        streak: this.streak
      }
    };
  }
}
