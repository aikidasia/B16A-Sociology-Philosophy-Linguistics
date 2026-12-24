import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LEVELS, PALETTE, SANDBOX_PRESETS } from './levels';
import {
  computeLayout,
  gridToPixel,
  pixelToGrid,
  renderStudio,
  type StudioLayout,
} from './renderer';
import type {
  GameHandle,
  GameScreen,
  GestaltLawId,
  RuntimePiece,
  SandboxItem,
  SaveData,
  ShapeKind,
  StudioMode,
  TargetSlot,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedLevels: [],
  seenBriefs: [],
  currentLevelIndex: 0,
  inspectorEnabled: false,
  muted: false,
};

const SANDBOX_PALETTE_KINDS: { kind: ShapeKind; label: string }[] = [
  { kind: 'pacman', label: 'NOTCH' },
  { kind: 'circle', label: 'DOT' },
  { kind: 'square', label: 'BLOCK' },
  { kind: 'triangle', label: 'TRI' },
  { kind: 'arc', label: 'ARC' },
  { kind: 'bar', label: 'BAR' },
  { kind: 'chevron', label: 'FLOW' },
];

const SANDBOX_COLORS = [
  PALETTE.ink,
  PALETTE.red,
  PALETTE.cobalt,
  PALETTE.ochre,
  PALETTE.sage,
];

export class GestaltStudio {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: AudioManager;
  private audioUnlocked = false;
  private audioLoaded = false;

  private layout: StudioLayout;
  private screen: GameScreen = 'title';
  private mode: StudioMode = 'campaign';
  private levelIndex = 0;
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);

  private pieces: RuntimePiece[] = [];
  private solved = false;
  private solveAnim = 0;
  private solveModalScheduled = false;
  private solveModalTimer = 0;

  // Interaction state
  private draggingPieceId: string | null = null;
  private selectedPieceId: string | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private pointerX = 0;
  private pointerY = 0;
  private hoverGrid: { col: number; row: number } | null = null;

  // Hint & stall detection
  private inspectorEnabled = false;
  private stallTimer = 0;
  private hintTargetId: string | null = null;
  private hintPulse = 0;

  // Sandbox state
  private sandboxItems: SandboxItem[] = [];
  private sandboxPalette: { kind: ShapeKind; x: number; y: number; label: string }[] = [];
  private sandboxColor: string = PALETTE.ink;
  private selectedSandboxId: string | null = null;
  private draggingSandboxId: string | null = null;
  private sandboxPresetIdx = 0;
  private sandboxNextId = 1;

  // Simulation loop
  private rafId = 0;
  private lastTs = 0;
  private time = 0;
  private paused = false;
  private unsubscribeAutoSave: (() => void) | null = null;

  // DOM elements
  private elHudNum = document.getElementById('hud-level-num')!;
  private elHudLaw = document.getElementById('hud-level-law')!;
  private elHudBrief = document.getElementById('hud-level-brief')!;
  private elHudProgress = document.getElementById('hud-progress')!;
  private elTutorialBanner = document.getElementById('tutorial-banner')!;
  private elTutorialStep = document.getElementById('tutorial-step-tag')!;
  private elTutorialCopy = document.getElementById('tutorial-copy')!;
  private elSandboxBar = document.getElementById('sandbox-bar')!;
  private elSandboxSwatches = document.getElementById('sandbox-swatches')!;
  private elSandboxInspector = document.getElementById('sandbox-inspector-readout')!;

  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elBriefOverlay = document.getElementById('brief-overlay')!;
  private elSolveOverlay = document.getElementById('solve-overlay')!;
  private elLevelsOverlay = document.getElementById('levels-overlay')!;

  private btnInspector = document.getElementById('btn-inspector') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private btnBrief = document.getElementById('btn-brief') as HTMLButtonElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;

    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.55,
      muteStorageKey: 'gestalt_studio_muted',
      defaultSfxMinGapMs: 40,
    });

    this.layout = computeLayout(window.innerWidth, window.innerHeight - 54, 8, 6, false);

    this.bindUI();
    this.bindCanvasEvents();
    this.bindKeyboard();
    this.initSandboxSwatches();
    this.handleResize();
    this.loadLevel(0, false);

    window.addEventListener('resize', this.handleResize);

    // Hydrate saved progress asynchronously
    void this.hydrateSave();

    // Start loop
    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>('gestalt_save_v1', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        const validIds = new Set(LEVELS.map((l) => l.id));
        const completed = Array.isArray(raw.completedLevels)
          ? raw.completedLevels.filter((id): id is GestaltLawId => validIds.has(id))
          : [];
        const seen = Array.isArray(raw.seenBriefs)
          ? raw.seenBriefs.filter((id): id is GestaltLawId => validIds.has(id))
          : [];
        const lvlIdx =
          typeof raw.currentLevelIndex === 'number' &&
          Number.isFinite(raw.currentLevelIndex) &&
          raw.currentLevelIndex >= 0 &&
          raw.currentLevelIndex < LEVELS.length
            ? raw.currentLevelIndex
            : 0;

        this.saveData = {
          schemaVersion: 1,
          completedLevels: completed,
          seenBriefs: seen,
          currentLevelIndex: lvlIdx,
          inspectorEnabled: Boolean(raw.inspectorEnabled),
          muted: Boolean(raw.muted),
        };
        this.inspectorEnabled = this.saveData.inspectorEnabled;
        this.btnInspector.classList.toggle('active', this.inspectorEnabled);
        if (this.saveData.muted) {
          this.audio.setMuted(true);
        }
        this.updateMuteButton();
        this.updateHud();
      }
    } catch {
      // Fall back to default save cleanly
    }

    this.unsubscribeAutoSave = registerAutoSave(() => ({ gestalt_save_v1: this.buildSaveSnapshot() }), {
      intervalMs: 12000,
    });
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      completedLevels: [...this.saveData.completedLevels],
      seenBriefs: [...this.saveData.seenBriefs],
      currentLevelIndex: this.levelIndex,
      inspectorEnabled: this.inspectorEnabled,
      muted: this.audio.isMuted(),
    };
  }

  private persistSave(): void {
    this.saveData = this.buildSaveSnapshot();
    void saveState('gestalt_save_v1', this.saveData);
  }

  private audioLoading = false;

  private async ensureAudioUnlocked(): Promise<void> {
    if (!this.audioUnlocked) {
      this.audioUnlocked = true;
      await this.audio.unlock();
    }
    if (!this.audioLoaded && !this.audioLoading) {
      this.audioLoading = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_studio.mp3',
        pickup: 'assets/audio/sfx_pickup.wav',
        snap: 'assets/audio/sfx_snap.wav',
        error: 'assets/audio/sfx_error.wav',
        solve: 'assets/audio/sfx_solve.wav',
        hint: 'assets/audio/sfx_hint.wav',
        click: 'assets/audio/sfx_click.wav',
      });
      this.audioLoaded = true;
      this.audioLoading = false;
      if (!this.audio.isMuted()) {
        this.audio.playBgm('bgm', { loop: true, volume: 0.22, fadeMs: 700 });
      }
    }
  }

  private playSfx(key: 'pickup' | 'snap' | 'error' | 'solve' | 'hint' | 'click'): void {
    if (!this.audioUnlocked || !this.audioLoaded || this.audio.isMuted()) return;
    this.audio.playSfx(key);
  }

  private bindUI(): void {
    // Device-aware control hint on Title screen
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const controlsCopy = document.getElementById('title-controls-copy');
    if (controlsCopy && isCoarse) {
      controlsCopy.textContent =
        'Drag shapes from the tray onto the alignment grid, or tap a shape and tap a grid crosshair. Snap every piece into place to unlock clarity.';
    }

    document.getElementById('btn-start')?.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.startCampaign(0);
    });

    document.getElementById('btn-title-sandbox')?.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.openSandbox();
    });

    this.btnBrief.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      if (this.mode === 'campaign') {
        this.showBriefModal(LEVELS[this.levelIndex]);
      }
    });

    this.btnHint.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.triggerHint();
    });

    this.btnInspector.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.inspectorEnabled = !this.inspectorEnabled;
      this.btnInspector.classList.toggle('active', this.inspectorEnabled);
      this.persistSave();
    });

    document.getElementById('btn-levels')?.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.openLevelsModal();
    });

    this.btnMute.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.audio.toggleMute();
      this.updateMuteButton();
      if (!this.audio.isMuted()) {
        this.audio.playBgm('bgm', { loop: true, volume: 0.22, fadeMs: 400 });
        this.playSfx('click');
      }
      this.persistSave();
    });

    document.getElementById('btn-brief-go')?.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.elBriefOverlay.classList.remove('visible');
    });

    document.getElementById('btn-solve-next')?.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.elSolveOverlay.classList.remove('visible');
      if (this.levelIndex + 1 < LEVELS.length) {
        this.startCampaign(this.levelIndex + 1);
      } else {
        this.openSandbox();
      }
    });

    document.getElementById('btn-solve-replay')?.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.elSolveOverlay.classList.remove('visible');
      this.loadLevel(this.levelIndex, false);
    });

    document.getElementById('btn-levels-close')?.addEventListener('click', () => {
      this.playSfx('click');
      this.elLevelsOverlay.classList.remove('visible');
    });

    document.getElementById('btn-open-sandbox')?.addEventListener('click', () => {
      void this.ensureAudioUnlocked();
      this.playSfx('click');
      this.elLevelsOverlay.classList.remove('visible');
      this.openSandbox();
    });

    // Sandbox toolbar actions
    document.getElementById('btn-sb-rotate')?.addEventListener('click', () => {
      this.playSfx('click');
      this.rotateSelectedSandbox();
    });

    document.getElementById('btn-sb-preset')?.addEventListener('click', () => {
      this.playSfx('snap');
      this.loadNextSandboxPreset();
    });

    document.getElementById('btn-sb-clear')?.addEventListener('click', () => {
      this.playSfx('error');
      this.sandboxItems = [];
      this.selectedSandboxId = null;
      this.updateSandboxInspector();
    });
  }

  private initSandboxSwatches(): void {
    this.elSandboxSwatches.innerHTML = '';
    for (const color of SANDBOX_COLORS) {
      const btn = document.createElement('button');
      btn.className = 'swatch' + (color === this.sandboxColor ? ' selected' : '');
      btn.style.backgroundColor = color;
      btn.title = `Select ink ${color}`;
      btn.addEventListener('click', () => {
        this.playSfx('click');
        this.sandboxColor = color;
        for (const child of Array.from(this.elSandboxSwatches.children)) {
          child.classList.remove('selected');
        }
        btn.classList.add('selected');
        if (this.selectedSandboxId) {
          const item = this.sandboxItems.find((i) => i.id === this.selectedSandboxId);
          if (item) {
            item.color = color;
            this.updateSandboxInspector();
          }
        }
      });
      this.elSandboxSwatches.appendChild(btn);
    }
  }

  private updateMuteButton(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? 'OFF' : 'SFX';
    this.btnMute.classList.toggle('active', !muted);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      const key = e.key.toLowerCase();
      if (key === 'h' && this.mode === 'campaign') {
        this.triggerHint();
      } else if (key === 'g') {
        this.inspectorEnabled = !this.inspectorEnabled;
        this.btnInspector.classList.toggle('active', this.inspectorEnabled);
        this.playSfx('click');
        this.persistSave();
      } else if (key === 'r' && this.mode === 'sandbox') {
        this.rotateSelectedSandbox();
      } else if (key === 'm') {
        this.audio.toggleMute();
        this.updateMuteButton();
        this.persistSave();
      } else if (key === 'escape') {
        if (this.elLevelsOverlay.classList.contains('visible')) {
          this.elLevelsOverlay.classList.remove('visible');
        } else if (this.elBriefOverlay.classList.contains('visible')) {
          this.elBriefOverlay.classList.remove('visible');
        } else {
          this.openLevelsModal();
        }
      }
    });
  }

  public startCampaign(levelIdx = 0): void {
    this.screen = 'playing';
    this.mode = 'campaign';
    this.elTitleOverlay.classList.remove('visible');
    this.elLevelsOverlay.classList.remove('visible');
    this.elSolveOverlay.classList.remove('visible');
    this.elSandboxBar.classList.remove('visible');
    this.btnHint.style.display = '';
    this.btnBrief.style.display = '';

    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    const showIntroCard = safeIdx > 0 && !this.saveData.seenBriefs.includes(LEVELS[safeIdx].id);
    this.loadLevel(safeIdx, showIntroCard);
  }

  public openSandbox(): void {
    this.screen = 'playing';
    this.mode = 'sandbox';
    this.elTitleOverlay.classList.remove('visible');
    this.elBriefOverlay.classList.remove('visible');
    this.elSolveOverlay.classList.remove('visible');
    this.elLevelsOverlay.classList.remove('visible');
    this.elTutorialBanner.classList.remove('visible');
    this.elSandboxBar.classList.add('visible');
    this.btnHint.style.display = 'none';
    this.btnBrief.style.display = 'none';

    this.handleResize();
    if (this.sandboxItems.length === 0) {
      this.loadSandboxPreset(0);
    } else {
      this.repositionSandboxItems();
    }
    this.updateHud();
    this.updateSandboxInspector();
  }

  private loadLevel(index: number, showBriefModal: boolean): void {
    this.levelIndex = index;
    const level = LEVELS[index];
    this.solved = false;
    this.solveAnim = 0;
    this.solveModalScheduled = false;
    this.solveModalTimer = 0;
    this.draggingPieceId = null;
    this.selectedPieceId = null;
    this.stallTimer = 0;
    this.hintTargetId = null;
    this.hintPulse = 0;

    this.handleResize();

    this.pieces = level.pieces.map((def) => ({
      def,
      x: 0,
      y: 0,
      trayX: 0,
      trayY: 0,
      placedSlotId: null,
      gridCol: null,
      gridRow: null,
      rotation: def.rotation,
      animating: false,
      animStartX: 0,
      animStartY: 0,
      animTargetX: 0,
      animTargetY: 0,
      animProgress: 1,
      animDuration: 0.25,
      errorGlow: 0,
      snapPulse: 0,
    }));

    this.layoutTrayPieces(true);
    this.updateHud();
    this.updateTutorialBanner();

    if (showBriefModal) {
      this.showBriefModal(level);
    }
    if (!this.saveData.seenBriefs.includes(level.id)) {
      this.saveData.seenBriefs.push(level.id);
      this.persistSave();
    }
  }

  private showBriefModal(level: (typeof LEVELS)[number]): void {
    document.getElementById('brief-kicker')!.textContent = `Law 0${level.index + 1} · ${level.lawName}`;
    document.getElementById('brief-heading')!.textContent = level.lawName;
    document.getElementById('brief-plain-def')!.textContent = level.plainDefinition;
    document.getElementById('brief-client-label')!.textContent = `Design Brief · ${level.briefTitle}`;
    document.getElementById('brief-task-copy')!.textContent = level.briefTask;
    this.elBriefOverlay.classList.add('visible');
  }

  private showSolveModal(): void {
    const level = LEVELS[this.levelIndex];
    document.getElementById('solve-heading')!.textContent = `${level.lawName} Mastered!`;
    document.getElementById('solve-why')!.textContent = level.solveWhy;
    document.getElementById('solve-realworld')!.textContent = level.solveRealWorld;
    const nextBtn = document.getElementById('btn-solve-next') as HTMLButtonElement;
    nextBtn.textContent = this.levelIndex + 1 < LEVELS.length ? 'Next Brief →' : 'Open Sandbox →';
    this.elSolveOverlay.classList.add('visible');
  }

  private openLevelsModal(): void {
    const grid = document.getElementById('level-grid')!;
    grid.innerHTML = '';
    for (const lvl of LEVELS) {
      const done = this.saveData.completedLevels.includes(lvl.id);
      const isCurrent = this.mode === 'campaign' && this.levelIndex === lvl.index;
      const card = document.createElement('button');
      card.className = 'level-card' + (done ? ' done' : '') + (isCurrent ? ' current' : '');
      card.innerHTML = `
        <div class="level-card-top">
          <span>0${lvl.index + 1} · ${lvl.clientSubtitle}</span>
          <span class="level-card-status">${done ? '✓ DONE' : 'OPEN'}</span>
        </div>
        <div class="level-card-name">${lvl.lawName}</div>
        <div class="level-card-brief">${lvl.briefTitle}</div>
      `;
      card.addEventListener('click', () => {
        void this.ensureAudioUnlocked();
        this.playSfx('click');
        this.startCampaign(lvl.index);
      });
      grid.appendChild(card);
    }
    this.elLevelsOverlay.classList.add('visible');
  }

  private updateHud(): void {
    if (this.mode === 'sandbox') {
      this.elHudNum.textContent = 'FREE';
      this.elHudLaw.textContent = 'Sandbox';
      this.elHudBrief.textContent = 'Drag shapes · Tap to select · R to rotate';
    } else {
      const level = LEVELS[this.levelIndex];
      this.elHudNum.textContent = `0${level.index + 1}/0${LEVELS.length}`;
      this.elHudLaw.textContent = level.lawName;
      this.elHudBrief.textContent = level.briefTitle;
    }

    this.elHudProgress.innerHTML = '';
    for (const lvl of LEVELS) {
      const pip = document.createElement('span');
      const done = this.saveData.completedLevels.includes(lvl.id);
      const active = this.mode === 'campaign' && this.levelIndex === lvl.index;
      pip.className = 'prog-pip' + (active ? ' active' : done ? ' done' : '');
      pip.title = `${lvl.lawName}${done ? ' (Mastered)' : ''}`;
      this.elHudProgress.appendChild(pip);
    }
  }

  private updateTutorialBanner(): void {
    const wasVisible = this.elTutorialBanner.classList.contains('visible');
    if (this.screen !== 'playing' || this.mode !== 'campaign' || this.solved) {
      this.elTutorialBanner.classList.remove('visible');
      if (wasVisible) this.handleResize();
      return;
    }

    const level = LEVELS[this.levelIndex];
    const placedCount = this.pieces.filter((p) => p.placedSlotId !== null).length;

    if (level.tutorialSteps && placedCount < level.tutorialSteps.length) {
      this.elTutorialStep.textContent = `STEP ${placedCount + 1}/${level.tutorialSteps.length}`;
      this.elTutorialCopy.innerHTML = level.tutorialSteps[placedCount];
      this.elTutorialBanner.classList.add('visible');
    } else if (placedCount === 0) {
      this.elTutorialStep.textContent = `BRIEF 0${level.index + 1}`;
      this.elTutorialCopy.innerHTML = `<strong>${level.lawName}:</strong> ${level.briefTask}`;
      this.elTutorialBanner.classList.add('visible');
    } else {
      this.elTutorialBanner.classList.remove('visible');
    }

    const isVisible = this.elTutorialBanner.classList.contains('visible');
    if (wasVisible !== isVisible) {
      this.handleResize();
    }
  }

  private triggerHint(): void {
    if (this.mode !== 'campaign' || this.solved) return;
    const level = LEVELS[this.levelIndex];
    const openTarget = level.targets.find(
      (t) => !this.pieces.some((p) => p.placedSlotId === t.id),
    );
    if (!openTarget) return;
    this.hintTargetId = openTarget.id;
    this.hintPulse = 5.5;
    this.stallTimer = 0;

    // Also highlight a matching unplaced piece in the tray
    const matchingPiece = this.pieces.find(
      (p) => p.placedSlotId === null && p.def.tag === openTarget.acceptTag,
    );
    if (matchingPiece) {
      this.selectedPieceId = matchingPiece.def.id;
    }
    this.playSfx('hint');
  }

  private handleResize = (): void => {
    const wrap = this.canvas.parentElement;
    const w = wrap ? wrap.clientWidth : window.innerWidth;
    const h = wrap ? wrap.clientHeight : window.innerHeight - 54;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const level = LEVELS[this.levelIndex];
    this.layout = computeLayout(w, h, level.cols, level.rows, this.mode === 'sandbox');
    this.layoutTrayPieces(false);
    this.layoutSandboxPalette();
    this.repositionSandboxItems();
  };

  private layoutTrayPieces(snapImmediate: boolean): void {
    const { trayX, trayY, trayW, trayH, isPortrait } = this.layout;
    const headerH = 24;
    const innerY = trayY + headerH;
    const innerH = Math.max(40, trayH - headerH);
    const count = this.pieces.length;

    for (let i = 0; i < count; i++) {
      const p = this.pieces[i];
      if (isPortrait) {
        const stepX = trayW / Math.max(1, count);
        p.trayX = trayX + stepX * (i + 0.5);
        p.trayY = innerY + innerH * 0.52;
      } else {
        const cols = count > 4 ? 2 : 1;
        const rows = Math.ceil(count / cols);
        const c = i % cols;
        const r = Math.floor(i / cols);
        p.trayX = trayX + (trayW / cols) * (c + 0.5);
        p.trayY = innerY + (innerH / rows) * (r + 0.5);
      }

      if (p.placedSlotId) {
        const target = LEVELS[this.levelIndex].targets.find((t) => t.id === p.placedSlotId);
        if (target) {
          const pt = gridToPixel(this.layout, target.col, target.row);
          p.x = pt.x;
          p.y = pt.y;
        }
      } else if (snapImmediate || (!p.animating && p.def.id !== this.draggingPieceId)) {
        p.x = p.trayX;
        p.y = p.trayY;
      }
    }
  }

  private layoutSandboxPalette(): void {
    const { trayX, trayY, trayW, trayH, isPortrait } = this.layout;
    const headerH = 24;
    const innerY = trayY + headerH;
    const innerH = Math.max(40, trayH - headerH);
    const count = SANDBOX_PALETTE_KINDS.length;

    this.sandboxPalette = SANDBOX_PALETTE_KINDS.map((entry, i) => {
      if (isPortrait) {
        const stepX = trayW / count;
        return {
          ...entry,
          x: trayX + stepX * (i + 0.5),
          y: innerY + innerH * 0.45,
        };
      } else {
        const cols = 2;
        const rows = Math.ceil(count / cols);
        const c = i % cols;
        const r = Math.floor(i / cols);
        return {
          ...entry,
          x: trayX + (trayW / cols) * (c + 0.5),
          y: innerY + (innerH / rows) * (r + 0.46),
        };
      }
    });
  }

  private repositionSandboxItems(): void {
    for (const item of this.sandboxItems) {
      if (item.id === this.draggingSandboxId) continue;
      const pt = gridToPixel(this.layout, item.col, item.row);
      item.x = pt.x;
      item.y = pt.y;
    }
  }

  private loadSandboxPreset(idx: number): void {
    const preset = SANDBOX_PRESETS[idx % SANDBOX_PRESETS.length];
    this.sandboxItems = preset.items.map((item) => {
      const pt = gridToPixel(this.layout, item.col, item.row);
      return {
        ...item,
        id: `sb_${this.sandboxNextId++}`,
        x: pt.x,
        y: pt.y,
        snapPulse: 0.7,
      };
    });
    this.selectedSandboxId = null;
    this.updateSandboxInspector();
  }

  private loadNextSandboxPreset(): void {
    this.sandboxPresetIdx = (this.sandboxPresetIdx + 1) % SANDBOX_PRESETS.length;
    this.loadSandboxPreset(this.sandboxPresetIdx);
  }

  private rotateSelectedSandbox(): void {
    if (!this.selectedSandboxId) return;
    const item = this.sandboxItems.find((i) => i.id === this.selectedSandboxId);
    if (!item) return;
    item.rotation = (item.rotation + 45) % 360;
    item.snapPulse = 0.6;
    this.updateSandboxInspector();
  }

  private updateSandboxInspector(): void {
    const items = this.sandboxItems;
    if (items.length === 0) {
      this.elSandboxInspector.textContent = 'Tap or drag a shape onto the grid';
      return;
    }
    const laws: string[] = [];

    // Closure check: 3+ notched circles
    const pacs = items.filter((i) => i.kind === 'pacman');
    if (pacs.length >= 3) laws.push('Closure');

    // Proximity check: close neighbor pairs
    let closePairs = 0;
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        if (Math.hypot(items[i].col - items[j].col, items[i].row - items[j].row) <= 1.5) {
          closePairs++;
        }
      }
    }
    if (closePairs >= 2) laws.push('Proximity');

    // Similarity check: 3+ identical kind+color
    const counts = new Map<string, number>();
    for (const i of items) {
      const k = `${i.kind}:${i.color}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    if ([...counts.values()].some((c) => c >= 3)) laws.push('Similarity');

    // Common Fate check: 3+ chevrons with same rotation
    const chevs = items.filter((i) => i.kind === 'chevron');
    if (chevs.length >= 3) laws.push('Common Fate');

    // Continuity check: bars/arcs
    if (items.filter((i) => i.kind === 'bar' || i.kind === 'arc').length >= 3) {
      laws.push('Continuity');
    }

    this.elSandboxInspector.textContent =
      laws.length > 0 ? `Active: ${laws.join(' · ')}` : `${items.length} shape${items.length > 1 ? 's' : ''} on grid`;
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private bindCanvasEvents(): void {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      void this.ensureAudioUnlocked();

      const pt = this.getCanvasPoint(e);
      this.pointerX = pt.x;
      this.pointerY = pt.y;
      this.stallTimer = 0;

      if (this.mode === 'sandbox') {
        this.onSandboxPointerDown(e, pt);
        return;
      }

      if (this.solved) return;

      // 1. Check if clicking an unplaced piece (prefer unplaced tray pieces)
      const hitRadius = Math.max(28, this.layout.cellSize * 0.48);
      let hitPiece: RuntimePiece | null = null;
      for (let i = this.pieces.length - 1; i >= 0; i--) {
        const p = this.pieces[i];
        if (p.placedSlotId !== null) continue; // Locked once validly placed
        if (Math.hypot(pt.x - p.x, pt.y - p.y) <= hitRadius) {
          hitPiece = p;
          break;
        }
      }

      if (hitPiece) {
        this.draggingPieceId = hitPiece.def.id;
        this.selectedPieceId = hitPiece.def.id;
        hitPiece.animating = false;
        hitPiece.errorGlow = 0;
        this.dragOffsetX = hitPiece.x - pt.x;
        this.dragOffsetY = hitPiece.y - pt.y;
        this.canvas.setPointerCapture(e.pointerId);
        this.playSfx('pickup');
        return;
      }

      // 2. Tap-to-place fallback: if a piece is already selected and player taps inside the grid
      if (this.selectedPieceId && this.isInsideGrid(pt.x, pt.y)) {
        const sel = this.pieces.find((p) => p.def.id === this.selectedPieceId && p.placedSlotId === null);
        if (sel) {
          this.attemptDropPiece(sel, pt.x, pt.y);
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.screen !== 'playing') return;
      const pt = this.getCanvasPoint(e);
      this.pointerX = pt.x;
      this.pointerY = pt.y;

      if (this.isInsideGrid(pt.x, pt.y)) {
        const g = pixelToGrid(this.layout, pt.x, pt.y);
        if (g.col >= 1 && g.col < this.layout.cols && g.row >= 1 && g.row < this.layout.rows) {
          this.hoverGrid = g;
        } else {
          this.hoverGrid = null;
        }
      } else {
        this.hoverGrid = null;
      }

      if (this.mode === 'sandbox') {
        if (this.draggingSandboxId) {
          const item = this.sandboxItems.find((i) => i.id === this.draggingSandboxId);
          if (item) {
            item.x = pt.x;
            item.y = pt.y;
          }
        }
        return;
      }

      if (this.draggingPieceId) {
        const dp = this.pieces.find((p) => p.def.id === this.draggingPieceId);
        if (dp) {
          dp.x = pt.x + this.dragOffsetX;
          dp.y = pt.y + this.dragOffsetY;
        }
      }
    });

    const endDrag = (e: PointerEvent) => {
      if (this.mode === 'sandbox') {
        this.onSandboxPointerUp(e);
        return;
      }

      if (!this.draggingPieceId) return;
      const dp = this.pieces.find((p) => p.def.id === this.draggingPieceId);
      this.draggingPieceId = null;
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      if (!dp) return;

      const distFromTray = Math.hypot(dp.x - dp.trayX, dp.y - dp.trayY);
      if (distFromTray < 18 && !this.isInsideGrid(dp.x, dp.y)) {
        // Treated as a tap-to-select! Snap cleanly back to tray without error glow
        this.animatePieceTo(dp, dp.trayX, dp.trayY, 0.16);
        return;
      }

      this.attemptDropPiece(dp, dp.x, dp.y);
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  private onSandboxPointerDown(e: PointerEvent, pt: { x: number; y: number }): void {
    // 1. Check palette spawn
    for (const entry of this.sandboxPalette) {
      if (Math.hypot(pt.x - entry.x, pt.y - entry.y) <= 30) {
        const newItem: SandboxItem = {
          id: `sb_${this.sandboxNextId++}`,
          kind: entry.kind,
          color: this.sandboxColor,
          col: Math.floor(this.layout.cols / 2),
          row: Math.floor(this.layout.rows / 2),
          rotation: 0,
          x: pt.x,
          y: pt.y,
          snapPulse: 0,
        };
        this.sandboxItems.push(newItem);
        this.selectedSandboxId = newItem.id;
        this.draggingSandboxId = newItem.id;
        this.canvas.setPointerCapture(e.pointerId);
        this.playSfx('pickup');
        return;
      }
    }

    // 2. Check existing placed item
    for (let i = this.sandboxItems.length - 1; i >= 0; i--) {
      const item = this.sandboxItems[i];
      if (Math.hypot(pt.x - item.x, pt.y - item.y) <= this.layout.cellSize * 0.48) {
        this.selectedSandboxId = item.id;
        this.draggingSandboxId = item.id;
        this.canvas.setPointerCapture(e.pointerId);
        this.playSfx('pickup');
        return;
      }
    }

    this.selectedSandboxId = null;
  }

  private onSandboxPointerUp(e: PointerEvent): void {
    if (!this.draggingSandboxId) return;
    const item = this.sandboxItems.find((i) => i.id === this.draggingSandboxId);
    this.draggingSandboxId = null;
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    if (!item) return;

    if (this.isInsideGrid(item.x, item.y)) {
      const g = pixelToGrid(this.layout, item.x, item.y);
      item.col = Math.max(1, Math.min(this.layout.cols - 1, g.col));
      item.row = Math.max(1, Math.min(this.layout.rows - 1, g.row));
      const pt = gridToPixel(this.layout, item.col, item.row);
      item.x = pt.x;
      item.y = pt.y;
      item.snapPulse = 0.85;
      this.playSfx('snap');
    } else {
      // Dropped outside grid -> remove item
      this.sandboxItems = this.sandboxItems.filter((i) => i.id !== item.id);
      if (this.selectedSandboxId === item.id) this.selectedSandboxId = null;
      this.playSfx('error');
    }
    this.updateSandboxInspector();
  }

  private isInsideGrid(x: number, y: number): boolean {
    const pad = this.layout.cellSize * 0.45;
    return (
      x >= this.layout.gridX - pad &&
      x <= this.layout.gridX + this.layout.gridW + pad &&
      y >= this.layout.gridY - pad &&
      y <= this.layout.gridY + this.layout.gridH + pad
    );
  }

  private attemptDropPiece(piece: RuntimePiece, dropX: number, dropY: number): void {
    const level = LEVELS[this.levelIndex];
    const snapRadius = this.layout.cellSize * 0.68;

    // Find closest unoccupied matching target slot within snapRadius
    let bestTarget: TargetSlot | null = null;
    let bestDist = Infinity;
    for (const target of level.targets) {
      const occupied = this.pieces.some((p) => p.placedSlotId === target.id);
      if (occupied) continue;
      const tPt = gridToPixel(this.layout, target.col, target.row);
      const dist = Math.hypot(dropX - tPt.x, dropY - tPt.y);
      if (dist <= snapRadius && dist < bestDist) {
        bestDist = dist;
        bestTarget = target;
      }
    }

    if (bestTarget && bestTarget.acceptTag === piece.def.tag) {
      // Valid placement! Snap & lock
      const tPt = gridToPixel(this.layout, bestTarget.col, bestTarget.row);
      piece.placedSlotId = bestTarget.id;
      piece.gridCol = bestTarget.col;
      piece.gridRow = bestTarget.row;
      piece.snapPulse = 1.0;
      piece.errorGlow = 0;
      this.selectedPieceId = null;
      if (this.hintTargetId === bestTarget.id) {
        this.hintTargetId = null;
        this.hintPulse = 0;
      }
      this.animatePieceTo(piece, tPt.x, tPt.y, 0.14);
      this.playSfx('snap');
      navigator.vibrate?.(12);
      this.stallTimer = 0;
      this.updateTutorialBanner();
      this.checkLevelSolved();
    } else {
      // Mismatched placement -> softly glow red and drift smoothly back to tray
      piece.errorGlow = 0.72;
      piece.placedSlotId = null;
      this.animatePieceTo(piece, piece.trayX, piece.trayY, 0.34);
      this.playSfx('error');
      navigator.vibrate?.([10, 20, 10]);
    }
  }

  private animatePieceTo(
    piece: RuntimePiece,
    targetX: number,
    targetY: number,
    duration: number,
  ): void {
    piece.animating = true;
    piece.animStartX = piece.x;
    piece.animStartY = piece.y;
    piece.animTargetX = targetX;
    piece.animTargetY = targetY;
    piece.animProgress = 0;
    piece.animDuration = duration;
  }

  private checkLevelSolved(): void {
    const level = LEVELS[this.levelIndex];
    const allPlaced = level.targets.every((t) =>
      this.pieces.some((p) => p.placedSlotId === t.id),
    );
    if (!allPlaced) return;

    this.solved = true;
    this.solveAnim = 0;
    this.solveModalScheduled = true;
    this.solveModalTimer = 1.05;
    this.hintTargetId = null;
    this.hintPulse = 0;
    this.elTutorialBanner.classList.remove('visible');

    if (!this.saveData.completedLevels.includes(level.id)) {
      this.saveData.completedLevels.push(level.id);
      this.persistSave();
    }
    this.updateHud();
    this.playSfx('solve');
    navigator.vibrate?.([15, 30, 25]);
  }

  public solveCurrentLevel(): void {
    if (this.mode !== 'campaign' || this.solved) return;
    const level = LEVELS[this.levelIndex];
    for (const target of level.targets) {
      if (this.pieces.some((p) => p.placedSlotId === target.id)) continue;
      const match = this.pieces.find(
        (p) => p.placedSlotId === null && p.def.tag === target.acceptTag,
      );
      if (match) {
        const pt = gridToPixel(this.layout, target.col, target.row);
        match.placedSlotId = target.id;
        match.gridCol = target.col;
        match.gridRow = target.row;
        match.x = pt.x;
        match.y = pt.y;
        match.snapPulse = 1.0;
      }
    }
    this.checkLevelSolved();
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    // Update piece animations
    for (const p of this.pieces) {
      if (p.animating) {
        p.animProgress += clampedDt / Math.max(0.01, p.animDuration);
        if (p.animProgress >= 1) {
          p.animProgress = 1;
          p.animating = false;
          p.x = p.animTargetX;
          p.y = p.animTargetY;
        } else {
          // Smooth cubic ease-out
          const ease = 1 - Math.pow(1 - p.animProgress, 3);
          p.x = p.animStartX + (p.animTargetX - p.animStartX) * ease;
          p.y = p.animStartY + (p.animTargetY - p.animStartY) * ease;
        }
      }
      if (p.errorGlow > 0) {
        p.errorGlow = Math.max(0, p.errorGlow - clampedDt);
      }
      if (p.snapPulse > 0) {
        p.snapPulse = Math.max(0, p.snapPulse - clampedDt * 2.2);
      }
    }

    for (const item of this.sandboxItems) {
      if (item.snapPulse > 0) {
        item.snapPulse = Math.max(0, item.snapPulse - clampedDt * 2.2);
      }
    }

    // Auto gentle hint if player stalls for 18 seconds in campaign mode
    if (
      this.screen === 'playing' &&
      this.mode === 'campaign' &&
      !this.solved &&
      !this.elBriefOverlay.classList.contains('visible') &&
      !this.elLevelsOverlay.classList.contains('visible')
    ) {
      this.stallTimer += clampedDt;
      if (this.stallTimer >= 18 && this.hintPulse <= 0) {
        this.triggerHint();
      }
    }

    if (this.hintPulse > 0) {
      this.hintPulse = Math.max(0, this.hintPulse - clampedDt);
      if (this.hintPulse === 0) this.hintTargetId = null;
    }

    if (this.solved) {
      this.solveAnim = Math.min(1, this.solveAnim + clampedDt * 1.4);
      if (this.solveModalScheduled) {
        this.solveModalTimer -= clampedDt;
        if (this.solveModalTimer <= 0) {
          this.solveModalScheduled = false;
          this.showSolveModal();
        }
      }
    }
  }

  public render(): void {
    renderStudio(this.ctx, {
      layout: this.layout,
      time: this.time,
      screen: this.screen,
      mode: this.mode,
      level: LEVELS[this.levelIndex],
      pieces: this.pieces,
      sandboxItems: this.sandboxItems,
      sandboxPalette: this.sandboxPalette,
      sandboxColor: this.sandboxColor,
      selectedPieceId: this.selectedPieceId,
      selectedSandboxId: this.selectedSandboxId,
      draggingPieceId: this.draggingPieceId,
      inspectorEnabled: this.inspectorEnabled,
      hintTargetId: this.hintTargetId,
      hintPulse: this.hintPulse,
      solved: this.solved,
      solveAnim: this.solveAnim,
      hoverGrid: this.hoverGrid,
    });
  }

  private loop = (ts: number): void => {
    const dt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    if (!this.paused) {
      this.step(dt);
    }
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  public createGameHandle(): GameHandle {
    const handleTarget = this;
    return {
      get state() {
        return handleTarget.getStateSnapshot();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(stepDt);
        }
        this.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastTs = performance.now();
      },
      startCampaign: (idx?: number) => this.startCampaign(idx ?? 0),
      openSandbox: () => this.openSandbox(),
      solveCurrentLevel: () => this.solveCurrentLevel(),
    };
  }

  public getStateSnapshot(): GameHandle['state'] {
    const level = LEVELS[this.levelIndex];
    const placedCount = this.pieces.filter((p) => p.placedSlotId !== null).length;
    return {
      screen: this.screen,
      mode: this.mode,
      score: this.saveData.completedLevels.length * 100 + placedCount * 10,
      lives: 3,
      levelIndex: this.levelIndex,
      levelId: level.id,
      placedCount,
      totalTargets: level.targets.length,
      completedCount: this.saveData.completedLevels.length,
      solved: this.solved,
      player: { x: Math.round(this.pointerX), y: Math.round(this.pointerY) },
    };
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.unsubscribeAutoSave?.();
    this.audio.dispose();
  }
}
