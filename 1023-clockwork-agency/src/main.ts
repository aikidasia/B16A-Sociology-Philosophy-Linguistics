import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ClockworkAudio } from './audio';
import { SIGNAL_COLORS } from './concepts';
import { LEVELS } from './levels';
import { BrassClockworkRenderer } from './renderer';
import { createGridFromLevel, evaluateCircuit } from './simulation';
import type {
  GameHandle,
  GameStateSnapshot,
  LevelDef,
  SaveData,
  ScreenMode,
  SimulationResult,
  TileState,
} from './types';
import { ClockworkUI } from './ui';

interface UndoEntry {
  col: number;
  row: number;
  kind: 'pipe' | 'deliberation';
  prevRotation?: number;
  prevOption?: 0 | 1;
}

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestUnlocked: 0,
  completedLevels: [],
  bestMoves: {},
  seenConcepts: [],
};

const SAVE_KEY = 'clockwork_agency_save_v1';

class ClockworkAgencyGame {
  private canvas: HTMLCanvasElement;
  private renderer: BrassClockworkRenderer;
  private audio: ClockworkAudio;
  private ui: ClockworkUI;

  private screen: ScreenMode = 'title';
  private levelIndex = 0;
  private level: LevelDef = LEVELS[0];
  private grid: TileState[][] = [];
  private simResult: SimulationResult;

  private moves = 0;
  private score = 0;
  private solved = false;
  private coercionTriggered = false;
  private paused = false;

  private undoStack: UndoEntry[] = [];
  private hoverTile: { col: number; row: number } | null = null;
  private selectedTile: { col: number; row: number } | null = null;
  private lastDragTileKey: string | null = null;
  private pointerDown = false;

  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private lastRafTime = 0;
  private solveDelayTimer = 0;
  private pendingSummary = false;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new BrassClockworkRenderer(this.canvas);
    this.audio = new ClockworkAudio();

    this.ui = new ClockworkUI({
      onStart: (idx) => this.startGame(idx),
      onUndo: () => this.undoMove(),
      onReset: () => this.loadLevel(this.levelIndex, false),
      onToggleMute: () => this.toggleMute(),
      onSelectLevel: (idx) => this.loadLevel(idx, true),
      onNextLevel: () => this.advanceLevel(),
      onModalDismissed: () => this.onModalClosed(),
      onUiClick: () => {
        this.audio.unlockAndStartDrone();
        this.audio.playUiClick();
      },
    });
    this.ui.bindLevelDrawer(() => this.save);

    // Prepare initial background puzzle for live animated title backdrop
    this.grid = createGridFromLevel(this.level);
    this.simResult = evaluateCircuit(this.grid);

    this.bindInput();
    this.registerWindowHandle();
    void this.hydrateSave();

    // Wait for offline fonts before starting RAF so canvas labels use Chakra Petch immediately
    const startLoop = () => {
      this.renderer.resize();
      this.lastRafTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    };
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(startLoop);
    } else {
      startLoop();
    }
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        const highest = Number.isFinite(raw.highestUnlocked)
          ? Math.max(0, Math.min(LEVELS.length - 1, Number(raw.highestUnlocked)))
          : 0;
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          highestUnlocked: highest,
          completedLevels: Array.isArray(raw.completedLevels)
            ? raw.completedLevels.filter((n) => Number.isFinite(n) && n >= 0 && n < LEVELS.length)
            : [],
          bestMoves: raw.bestMoves && typeof raw.bestMoves === 'object' ? { ...raw.bestMoves } : {},
          seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
        };
      }
      this.ui.updateContinueButton(this.save);
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12000, key: SAVE_KEY });
  }

  private persistSave(): void {
    void saveState(SAVE_KEY, this.save);
  }

  private bindInput(): void {
    window.addEventListener('resize', () => this.renderer.resize());

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing' || this.ui.isModalOpen() || this.solved) return;
      this.audio.unlockAndStartDrone();
      this.pointerDown = true;
      const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.level.cols, this.level.rows);
      if (!cell) return;
      this.selectedTile = cell;
      this.lastDragTileKey = `${cell.col},${cell.row}`;
      const delta: 1 | -1 = e.button === 2 || e.shiftKey ? -1 : 1;
      this.interactWithTile(cell.col, cell.row, delta);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const cell = this.renderer.screenToGrid(e.clientX, e.clientY, this.level.cols, this.level.rows);
      this.hoverTile = cell;
      if (!this.pointerDown || this.screen !== 'playing' || this.ui.isModalOpen() || this.solved) return;
      if (!cell) return;
      const key = `${cell.col},${cell.row}`;
      if (key !== this.lastDragTileKey) {
        this.lastDragTileKey = key;
        const tile = this.grid[cell.row][cell.col];
        if (tile.kind === 'pipe' && !tile.locked && !tile.coercionClamped) {
          this.interactWithTile(cell.col, cell.row, 1);
        }
      }
    });

    window.addEventListener('pointerup', () => {
      this.pointerDown = false;
      this.lastDragTileKey = null;
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startGame(0);
        }
        return;
      }

      if (this.ui.isModalOpen()) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.ui.closeModal();
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
        return;
      }
      if (e.key === 'z' || e.key === 'Z') {
        this.undoMove();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        this.loadLevel(this.levelIndex, false);
        return;
      }

      if (this.solved) return;

      // Keyboard grid navigation
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        if (!this.selectedTile) {
          this.selectedTile = { col: 1, row: 1 };
        } else {
          if (e.key === 'ArrowUp') this.selectedTile.row = Math.max(0, this.selectedTile.row - 1);
          if (e.key === 'ArrowDown') this.selectedTile.row = Math.min(this.level.rows - 1, this.selectedTile.row + 1);
          if (e.key === 'ArrowLeft') this.selectedTile.col = Math.max(0, this.selectedTile.col - 1);
          if (e.key === 'ArrowRight') this.selectedTile.col = Math.min(this.level.cols - 1, this.selectedTile.col + 1);
        }
        return;
      }

      if ((e.key === ' ' || e.key === 'Enter') && this.selectedTile) {
        e.preventDefault();
        this.audio.unlockAndStartDrone();
        this.interactWithTile(this.selectedTile.col, this.selectedTile.row, e.shiftKey ? -1 : 1);
      }
    });
  }

  public startGame(levelIdx = 0): void {
    this.audio.unlockAndStartDrone();
    this.screen = 'playing';
    this.ui.setScreen('playing');
    this.loadLevel(levelIdx, true);
  }

  public loadLevel(index: number, showIntro: boolean): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    this.level = LEVELS[clamped];
    this.grid = createGridFromLevel(this.level);
    this.moves = 0;
    this.solved = false;
    this.pendingSummary = false;
    this.solveDelayTimer = 0;
    this.coercionTriggered = false;
    this.undoStack = [];
    this.selectedTile = null;
    this.ui.hideToast();

    this.renderer.setExpansionLevel(this.levelIndex);
    this.simResult = evaluateCircuit(this.grid);
    this.audio.setHarmony(this.simResult.completionRatio);
    this.refreshHud();

    if (showIntro) {
      this.ui.showIntroDialogue(this.level);
      if (!this.save.seenConcepts.includes(this.level.conceptId)) {
        this.save.seenConcepts.push(this.level.conceptId);
        this.persistSave();
      }
    }
  }

  private advanceLevel(): void {
    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1, true);
    } else {
      this.loadLevel(0, true);
    }
  }

  private interactWithTile(col: number, row: number, delta: 1 | -1): boolean {
    const tile = this.grid[row]?.[col];
    if (!tile) return false;

    if (tile.kind === 'pipe') {
      if (tile.coercionClamped) {
        this.audio.playCoercionAlert();
        this.ui.showToast('Clamped by External Coercion! Reroute around the red circuit instead.');
        return false;
      }
      if (tile.locked) {
        this.audio.playUiClick();
        this.ui.showToast('Bolted brass conduit — fixed physical law. Route around or through it!');
        return false;
      }
      this.undoStack.push({ col, row, kind: 'pipe', prevRotation: tile.rotation });
      tile.rotation = (tile.rotation + delta + 4) % 4;
      this.moves++;
      this.audio.playGearClick();
      this.renderer.spawnSparks(col, row, '#f2d492', 8, 70);
      if (navigator.vibrate) navigator.vibrate(10);
      this.afterPlayerAction();
      return true;
    }

    if (tile.kind === 'deliberation' && tile.deliberation) {
      this.undoStack.push({ col, row, kind: 'deliberation', prevOption: tile.selectedOption });
      tile.selectedOption = tile.selectedOption === 0 ? 1 : 0;
      this.moves++;
      this.audio.playGateToggle();
      this.renderer.spawnSparks(col, row, '#67e8f9', 14, 95);
      if (navigator.vibrate) navigator.vibrate(14);
      this.afterPlayerAction();
      return true;
    }

    return false;
  }

  private undoMove(): void {
    if (this.solved || this.undoStack.length === 0) return;
    const last = this.undoStack.pop()!;
    const tile = this.grid[last.row]?.[last.col];
    if (!tile) return;

    if (last.kind === 'pipe' && last.prevRotation !== undefined && !tile.coercionClamped) {
      tile.rotation = last.prevRotation;
    } else if (last.kind === 'deliberation' && last.prevOption !== undefined) {
      tile.selectedOption = last.prevOption;
    }
    this.simResult = evaluateCircuit(this.grid);
    this.audio.setHarmony(this.simResult.completionRatio);
    this.refreshHud();
  }

  private afterPlayerAction(): void {
    const prevPowered = this.simResult.poweredCount;
    this.simResult = evaluateCircuit(this.grid);

    // Check dynamic External Coercion event (Level 4)
    if (this.level.coercionEvent && !this.coercionTriggered) {
      const ev = this.level.coercionEvent;
      const tileTriggerPowered =
        ev.triggerOnTilePowered &&
        this.grid[ev.triggerOnTilePowered.row]?.[ev.triggerOnTilePowered.col]?.powered;

      if (this.moves >= ev.triggerAfterMoves || tileTriggerPowered) {
        this.triggerCoercionEvent();
      }
    }

    if (this.simResult.poweredCount > prevPowered) {
      this.audio.playConnectChime(this.simResult.poweredCount);
    }
    this.audio.setHarmony(this.simResult.completionRatio);

    if (this.simResult.coercionContaminatedGoal) {
      this.ui.showToast('Red Coercion is leaking into your circuit! Disconnect the coerced link to keep your choice free.');
    } else if (this.simResult.nonGoalTriggered?.outcome?.feedbackText) {
      this.ui.showToast(this.simResult.nonGoalTriggered.outcome.feedbackText);
    } else {
      this.ui.hideToast();
    }

    if (this.simResult.goalSatisfied && !this.solved) {
      this.solved = true;
      this.pendingSummary = true;
      this.solveDelayTimer = 0.65;
      this.score += Math.max(100, 300 - this.moves * 10);
      this.audio.playLevelComplete();
      this.audio.setHarmony(1.0);
      this.renderer.triggerSolveFlash();

      // Celebrate on goal tile
      for (const row of this.grid) {
        for (const t of row) {
          if (t.kind === 'outcome' && t.outcome?.isGoal) {
            this.renderer.spawnSparks(t.col, t.row, '#4ade80', 28, 155);
            this.renderer.spawnSparks(t.col, t.row, '#ffe680', 22, 120);
          }
        }
      }

      // Update progression save
      if (!this.save.completedLevels.includes(this.levelIndex)) {
        this.save.completedLevels.push(this.levelIndex);
      }
      if (this.levelIndex + 1 > this.save.highestUnlocked && this.levelIndex + 1 < LEVELS.length) {
        this.save.highestUnlocked = this.levelIndex + 1;
      }
      const prevBest = this.save.bestMoves[this.level.id];
      if (!prevBest || this.moves < prevBest) {
        this.save.bestMoves[this.level.id] = this.moves;
      }
      this.persistSave();
    }

    this.refreshHud();
  }

  private triggerCoercionEvent(): void {
    const ev = this.level.coercionEvent;
    if (!ev) return;
    this.coercionTriggered = true;

    const node = this.grid[ev.activateNode.row]?.[ev.activateNode.col];
    if (node) {
      node.coercionActive = true;
      this.renderer.spawnSparks(node.col, node.row, SIGNAL_COLORS.coercion.hex, 24, 140);
    }

    for (const clamp of ev.clampTiles) {
      const t = this.grid[clamp.row]?.[clamp.col];
      if (t) {
        t.coercionClamped = true;
        t.locked = true;
        if (clamp.forceRot !== undefined) t.rotation = clamp.forceRot;
        this.renderer.spawnSparks(t.col, t.row, SIGNAL_COLORS.coercion.hex, 16, 110);
      }
    }

    this.simResult = evaluateCircuit(this.grid);
    this.renderer.triggerCoercionFlash();
    this.audio.playCoercionAlert();
    this.ui.showCoercionAlert(ev.alertTitle, ev.alertBody, ev.conceptId);
  }

  private getActiveTutorialStep(): number | null {
    if (!this.level.isTutorial || this.solved) return null;
    // Highlight the first unpowered or misaligned tutorial pipe in sequence
    const targets = [
      { col: 1, row: 0, wantRot: 2, step: 1 },
      { col: 1, row: 2, wantRot: 3, step: 2 },
      { col: 1, row: 1, wantRot: 1, step: 3 },
      { col: 2, row: 1, wantRot: 0, step: 4 },
    ];
    for (const item of targets) {
      const tile = this.grid[item.row]?.[item.col];
      if (!tile) continue;
      const isAligned =
        tile.shape === 'straight'
          ? tile.rotation % 2 === item.wantRot % 2
          : tile.rotation === item.wantRot;
      if (!isAligned) return item.step;
    }
    return null;
  }

  private refreshHud(): void {
    let customObjective: string | undefined;
    if (this.level.isTutorial && !this.solved) {
      const step = this.getActiveTutorialStep();
      if (step === 1) {
        customObjective = 'Step 1: Tap the glowing elbow pipe next to Genetics until amber energy flows downward.';
      } else if (step === 2) {
        customObjective = 'Step 2: Now tap the glowing elbow pipe next to Environment to route cyan energy upward.';
      } else if (step === 3) {
        customObjective = 'Step 3: Rotate the center T-junction so both amber & cyan streams merge and flow right.';
      } else if (step === 4) {
        customObjective = 'Step 4: Rotate the straight pipe to complete the domino chain into Predictable Result!';
      }
    }
    this.ui.updateHud(this.level, this.undoStack.length > 0 && !this.solved, this.audio.isMuted(), customObjective);
  }

  private toggleMute(): void {
    this.audio.toggleMute();
    this.refreshHud();
  }

  private onModalClosed(): void {
    this.refreshHud();
  }

  private stepSimulation(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.renderer.step(safeDt, this.grid);

    if (this.pendingSummary) {
      this.solveDelayTimer -= safeDt;
      if (this.solveDelayTimer <= 0) {
        this.pendingSummary = false;
        this.ui.showLevelSummary(this.level, this.moves, this.levelIndex === LEVELS.length - 1);
      }
    }
  }

  private loop(now: number): void {
    const dt = (now - this.lastRafTime) / 1000;
    this.lastRafTime = now;

    if (!this.paused) {
      this.stepSimulation(dt);
    }

    this.renderer.render(
      this.level,
      this.grid,
      this.simResult,
      this.hoverTile,
      this.selectedTile,
      this.getActiveTutorialStep(),
      this.screen === 'title',
    );

    requestAnimationFrame((t) => this.loop(t));
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state(): GameStateSnapshot {
        return {
          screen: self.screen,
          score: self.score,
          lives: 1,
          player: self.selectedTile ?? { col: 0, row: 0 },
          levelIndex: self.levelIndex,
          levelId: self.level.id,
          moves: self.moves,
          solved: self.solved,
          coercionTriggered: self.coercionTriggered,
          modalOpen: self.ui.isModalOpen(),
          completionRatio: Number(self.simResult.completionRatio.toFixed(3)),
          muted: self.audio.isMuted(),
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds / (1 / 60)));
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(1 / 60);
        }
        self.renderer.render(
          self.level,
          self.grid,
          self.simResult,
          self.hoverTile,
          self.selectedTile,
          self.getActiveTutorialStep(),
          self.screen === 'title',
        );
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      start() {
        self.startGame(0);
      },
      loadLevel(idx: number) {
        if (self.screen === 'title') {
          self.screen = 'playing';
          self.ui.setScreen('playing');
        }
        self.loadLevel(idx, false);
      },
      dismissModal() {
        self.ui.closeModal();
      },
      rotateTile(col: number, row: number, delta: 1 | -1 = 1) {
        return self.interactWithTile(col, row, delta);
      },
      toggleGate(col: number, row: number) {
        return self.interactWithTile(col, row, 1);
      },
      resetLevel() {
        self.loadLevel(self.levelIndex, false);
      },
    };
    window.game = handle;
  }
}

new ClockworkAgencyGame();
