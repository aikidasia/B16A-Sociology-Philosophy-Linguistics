import * as THREE from 'three';
import { CHECKPOINTS, CONCEPTS, PUZZLE_STEPS } from './content';
import { GameAudio } from './audio';
import { GameUI } from './ui';
import { CaveWorld } from './world';
import type { GameStateSnapshot, ScreenMode, WorldStage } from './types';

class ShadowsGame {
  private world: CaveWorld;
  private audio: GameAudio;
  private ui: GameUI;
  private timer = new THREE.Timer();

  private screen: ScreenMode = 'title';
  private stage: WorldStage = 'cave';
  private score = 0;
  private puzzleIndex = 0;
  private alignment = 0;
  private holdAlignedTime = 0;
  private puzzleSolved = false;
  private solveAdvanceTimer = 0;

  // Blinding glare transition timeline (seconds)
  private transitionTimer = 0;
  private transitionSwitched = false;

  // Modal & pause state
  private paused = false;
  private activeModal: 'concept' | 'checkpoint' | 'journal' | null = null;
  private activeCheckpointId: string | null = null;
  private checkpointFirstTry = true;
  private unlockedConcepts = new Set<string>();
  private shownConcepts = new Set<string>();

  // Input state
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private keys = new Set<string>();
  private tickCooldown = 0;
  private rafId = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.world = new CaveWorld(canvas);
    this.audio = new GameAudio();
    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onHint: () => this.triggerHint(),
      onToggleMute: () => this.toggleMute(),
      onOpenJournal: () => this.openJournal(),
      onCloseJournal: () => this.closeJournal(),
      onCloseConcept: () => this.closeConceptModal(),
      onSelectCheckpointChoice: (idx) => this.handleCheckpointChoice(idx),
      onContinueCheckpoint: () => this.continueAfterCheckpoint(),
      onPlayAgain: () => this.restartGame(),
    });

    this.bindInputs();
    this.registerWindowHandle();
  }

  public async init(): Promise<void> {
    await document.fonts.ready;
    const modelPaths = PUZZLE_STEPS.map((s) => s.modelPath);
    await Promise.all([
      this.world.loadAssets(modelPaths),
      this.audio.preload(),
    ]);

    // Load first sculpture behind title screen so the live cave fire scene shines immediately
    this.world.loadPuzzle(PUZZLE_STEPS[0]);
    this.ui.updateMuteIcon(this.audio.isMuted());
    this.ui.setStartReady();

    this.rafId = requestAnimationFrame(this.loop);
  }

  private bindInputs(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.canRotate()) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || !this.canRotate()) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;

      this.world.applyRotationDelta(dx * 0.0085, dy * 0.0085);
      if (Math.hypot(dx, dy) > 8 && this.tickCooldown <= 0) {
        this.audio.playRotateTick();
        this.tickCooldown = 0.14;
      }
    });

    const endDrag = () => {
      this.isDragging = false;
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE'].includes(e.code)) {
        this.keys.add(e.code);
      }
      if (e.code === 'Escape' && this.activeModal === 'journal') {
        this.closeJournal();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('resize', () => this.world.handleResize());

    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    this.canvas.addEventListener('webglcontextrestored', () => {
      this.paused = false;
    });
  }

  private canRotate(): boolean {
    return (
      this.screen === 'playing' &&
      !this.paused &&
      this.stage !== 'transition' &&
      this.activeModal === null &&
      !this.puzzleSolved
    );
  }

  private startGame(): void {
    this.audio.playUiClick();
    void this.audio.unlockAndStart('cave');

    this.screen = 'playing';
    this.stage = 'cave';
    this.score = 0;
    this.puzzleIndex = 0;
    this.unlockedConcepts.clear();
    this.shownConcepts.clear();
    this.activeModal = null;
    this.activeCheckpointId = null;

    this.ui.setThemeMode(false);
    this.ui.updateScore(0);
    this.ui.showGameplay();
    this.world.setStageEnvironment('cave', true);
    this.beginPuzzle(0);
  }

  private restartGame(): void {
    this.audio.playUiClick();
    this.audio.transitionToCave();
    this.startGame();
  }

  private beginPuzzle(index: number): void {
    this.puzzleIndex = index;
    const step = PUZZLE_STEPS[index];
    this.puzzleSolved = false;
    this.holdAlignedTime = 0;
    this.solveAdvanceTimer = 0;
    this.alignment = 0;

    this.world.loadPuzzle(step);
    this.ui.updatePuzzleHud(step);
    this.ui.updateAlignment(0, step.matchThreshold);

    if (step.introConceptId && !this.shownConcepts.has(step.introConceptId)) {
      this.openConceptModal(step.introConceptId);
    }
  }

  private openConceptModal(conceptId: string): void {
    const concept = CONCEPTS[conceptId];
    if (!concept) return;
    this.ui.hideClarityToast();
    this.unlockedConcepts.add(conceptId);
    this.shownConcepts.add(conceptId);
    this.activeModal = 'concept';
    this.ui.showConcept(concept);
  }

  private closeConceptModal(): void {
    this.audio.playUiClick();
    this.ui.hideConcept();
    this.activeModal = null;
  }

  private openJournal(): void {
    if (this.screen !== 'playing' || this.activeModal === 'checkpoint' || this.activeModal === 'concept') return;
    this.audio.playUiClick();
    this.activeModal = 'journal';
    this.ui.showJournal(Array.from(this.unlockedConcepts));
  }

  private closeJournal(): void {
    this.audio.playUiClick();
    this.ui.hideJournal();
    this.activeModal = null;
  }

  private triggerHint(): void {
    if (!this.canRotate()) return;
    this.audio.playUiClick();
    this.world.triggerHintNudge();
  }

  private toggleMute(): void {
    const muted = this.audio.toggleMute();
    this.ui.updateMuteIcon(muted);
  }

  private onPuzzleSolved(): void {
    if (this.puzzleSolved) return;
    this.puzzleSolved = true;
    const step = PUZZLE_STEPS[this.puzzleIndex];

    this.world.snapToPerfectTarget();
    this.audio.playClarityBell();
    navigator.vibrate?.(18);

    this.score += 100;
    this.ui.updateScore(this.score);
    this.ui.updateAlignment(1, 1);
    this.ui.showClarityToast(step.solveMessage);
    this.solveAdvanceTimer = 1.65;
  }

  private advanceAfterPuzzle(): void {
    const step = PUZZLE_STEPS[this.puzzleIndex];

    if (step.triggersSunlightTransition) {
      this.startSunlightTransition();
      return;
    }

    if (step.afterCheckpointId) {
      this.openCheckpoint(step.afterCheckpointId);
      return;
    }

    if (this.puzzleIndex + 1 < PUZZLE_STEPS.length) {
      this.beginPuzzle(this.puzzleIndex + 1);
    } else {
      this.finishGame();
    }
  }

  private startSunlightTransition(): void {
    this.ui.hideClarityToast();
    this.stage = 'transition';
    this.transitionTimer = 0;
    this.transitionSwitched = false;
    this.audio.transitionToSunlight();
  }

  private updateTransition(dt: number): void {
    this.transitionTimer += dt;
    const t = this.transitionTimer;

    // 0.0 -> 1.3s: blinding glare swells to pure whiteout
    // 1.3 -> 2.1s: hold whiteout, swap cave -> sunlit observatory, show caption
    // 2.1 -> 3.6s: eyes gradually adjust as glare fades to reveal vibrant sunlight!
    let opacity = 0;
    let showCaption = false;
    if (t < 1.3) {
      opacity = Math.pow(t / 1.3, 1.5);
    } else if (t < 2.1) {
      opacity = 1;
      showCaption = true;
      if (!this.transitionSwitched) {
        this.transitionSwitched = true;
        this.world.setStageEnvironment('sunlight', true);
        this.ui.setThemeMode(true);
        // Load Stage 3's first sculpture behind the glare
        this.world.loadPuzzle(PUZZLE_STEPS[this.puzzleIndex + 1]);
      }
    } else if (t < 3.6) {
      opacity = 1 - (t - 2.1) / 1.5;
      showCaption = t < 2.8;
    } else {
      opacity = 0;
      this.ui.setGlareState(0, false);
      this.stage = 'sunlight';
      this.unlockedConcepts.add('sunlight_glare');
      this.shownConcepts.add('sunlight_glare');
      this.openCheckpoint('cp_1_perspective');
      return;
    }
    this.ui.setGlareState(opacity, showCaption);
  }

  private openCheckpoint(cpId: string): void {
    const cp = CHECKPOINTS[cpId];
    if (!cp) return;
    this.ui.hideClarityToast();
    if (cp.conceptId) {
      this.unlockedConcepts.add(cp.conceptId);
      this.shownConcepts.add(cp.conceptId);
    }
    this.activeCheckpointId = cpId;
    this.activeModal = 'checkpoint';
    this.checkpointFirstTry = true;
    this.ui.showCheckpoint(cp);
  }

  private handleCheckpointChoice(index: number): void {
    if (!this.activeCheckpointId) return;
    const cp = CHECKPOINTS[this.activeCheckpointId];
    const choice = cp?.choices[index];
    if (!choice) return;

    if (choice.isCorrect) {
      this.audio.playCheckpointCorrect();
      this.score += this.checkpointFirstTry ? 150 : 75;
      this.ui.updateScore(this.score);
    } else {
      this.audio.playCheckpointHint();
      this.checkpointFirstTry = false;
    }
    this.ui.showCheckpointFeedback(index, choice.isCorrect, choice.feedback);
  }

  private continueAfterCheckpoint(): void {
    this.audio.playUiClick();
    this.ui.hideCheckpoint();
    const finishedCp = this.activeCheckpointId;
    this.activeCheckpointId = null;
    this.activeModal = null;

    if (finishedCp === 'cp_3_humility') {
      this.finishGame();
      return;
    }

    if (this.puzzleIndex + 1 < PUZZLE_STEPS.length) {
      this.beginPuzzle(this.puzzleIndex + 1);
    } else {
      this.finishGame();
    }
  }

  private finishGame(): void {
    this.screen = 'gameover';
    this.audio.playClarityBell();
    this.ui.showVictory(
      this.score,
      this.unlockedConcepts.size,
      Object.keys(CONCEPTS).length
    );
  }

  private stepSimulation(dt: number): void {
    if (this.tickCooldown > 0) this.tickCooldown = Math.max(0, this.tickCooldown - dt);

    if (this.stage === 'transition') {
      this.updateTransition(dt);
      this.world.update(dt, this.alignment, false);
      return;
    }

    // Keyboard & hardware gamepad rotation
    if (this.canRotate()) {
      const speed = 1.65 * dt;
      let yaw = 0;
      let pitch = 0;
      let roll = 0;

      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) yaw -= speed;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) yaw += speed;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) pitch -= speed;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) pitch += speed;
      if (this.keys.has('KeyQ')) roll += speed;
      if (this.keys.has('KeyE')) roll -= speed;

      // Hardware gamepad support
      const pads = navigator.getGamepads?.() ?? [];
      for (const pad of pads) {
        if (!pad) continue;
        if (Math.abs(pad.axes[0] ?? 0) > 0.18) yaw += (pad.axes[0] ?? 0) * speed * 1.2;
        if (Math.abs(pad.axes[1] ?? 0) > 0.18) pitch += (pad.axes[1] ?? 0) * speed * 1.2;
      }

      if (yaw !== 0 || pitch !== 0 || roll !== 0) {
        this.world.applyRotationDelta(yaw, pitch, roll);
      }
    }

    this.world.update(dt, this.alignment, this.screen === 'title');

    if (this.screen === 'playing' && !this.puzzleSolved && this.activeModal === null) {
      const step = PUZZLE_STEPS[this.puzzleIndex];
      this.alignment = this.world.computeCurrentAlignment();
      this.ui.updateAlignment(this.alignment, step.matchThreshold);

      if (this.alignment >= step.matchThreshold) {
        this.holdAlignedTime += dt;
        if (this.holdAlignedTime >= 0.28 || this.alignment >= step.matchThreshold + 0.04) {
          this.onPuzzleSolved();
        }
      } else {
        this.holdAlignedTime = Math.max(0, this.holdAlignedTime - dt * 2);
      }
    } else if (this.puzzleSolved && this.solveAdvanceTimer > 0) {
      this.solveAdvanceTimer -= dt;
      if (this.solveAdvanceTimer <= 0) {
        this.advanceAfterPuzzle();
      }
    }
  }

  private loop = (time: number): void => {
    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);

    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.world.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private getStateSnapshot(): GameStateSnapshot {
    const euler = this.world.getEuler();
    return {
      screen: this.screen,
      stage: this.stage,
      score: this.score,
      lives: 3,
      puzzleIndex: this.puzzleIndex,
      puzzleId: PUZZLE_STEPS[this.puzzleIndex]?.id ?? 'done',
      alignment: Number(this.alignment.toFixed(3)),
      unlockedConcepts: Array.from(this.unlockedConcepts),
      activeModal: this.activeModal,
      player: {
        rotX: Number(euler.x.toFixed(3)),
        rotY: Number(euler.y.toFixed(3)),
        rotZ: Number(euler.z.toFixed(3)),
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const fixedDt = 1 / 60;
        const steps = Math.max(1, Math.round(seconds / fixedDt));
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(fixedDt);
        }
        self.world.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      snapToTarget() {
        if (self.screen !== 'playing' || self.stage === 'transition') return;
        if (self.activeModal === 'concept') self.closeConceptModal();
        self.world.snapToPerfectTarget();
        self.stepSimulation(0.05);
      },
      dismissModal() {
        if (self.activeModal === 'concept') self.closeConceptModal();
        else if (self.activeModal === 'journal') self.closeJournal();
      },
      selectCheckpointChoice(index: number) {
        self.handleCheckpointChoice(index);
      },
    };
  }
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const game = new ShadowsGame(canvas);
void game.init();
