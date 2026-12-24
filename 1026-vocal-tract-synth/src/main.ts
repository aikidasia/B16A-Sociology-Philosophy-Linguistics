import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import {
  CONCEPTS,
  describeArticulationZone,
  evaluateMatch,
  PHONEMES,
} from './phonemes';
import { LabRenderer } from './renderer';
import { VocalSynthAudio } from './synth';
import type {
  ConceptId,
  GamePublicState,
  GameSaveData,
  ScreenMode,
  TractState,
} from './types';

const DEFAULT_SAVE: GameSaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 1,
  completedIds: [],
  seenConcepts: [],
};

const HOLD_LOCK_SECONDS = 0.85;
const ADVANCE_DELAY_SECONDS = 0.95;

class VocalTractGame {
  private renderer: LabRenderer;
  private synth: VocalSynthAudio;

  // Game state
  private screen: ScreenMode = 'title';
  private paused = false;
  private time = 0;
  private stageIndex = 0;
  private score = 0;
  private streak = 0;
  private bestStreak = 1;
  private precisionSum = 0;
  private matchedCount = 0;
  private holdProgress = 0;
  private advanceTimer = 0;
  private stageElapsed = 0;
  private showGuide = false;
  private tutorialEnabled = true;
  private conceptModalOpen = false;
  private seenConcepts = new Set<ConceptId>();
  private completedIds = new Set<string>();
  private highScore = 0;

  private tract: TractState = {
    tongueX: 0.48,
    tongueY: 0.45,
    voiced: false,
    nasal: false,
    rounded: false,
  };

  // Input state
  private isDraggingTongue = false;
  private activePointerId: number | null = null;
  private holdSoundPressed = false;
  private keysDown = new Set<string>();
  private prevGamepadButtons: boolean[] = [];

  // DOM Elements
  private tractCanvas: HTMLCanvasElement;
  private scopeCanvas: HTMLCanvasElement;
  private elStagePill: HTMLElement;
  private elScore: HTMLElement;
  private elStreak: HTMLElement;
  private elMatch: HTMLElement;
  private elZoneReadout: HTMLElement;
  private elTargetIpa: HTMLElement;
  private elTargetLang: HTMLElement;
  private elTargetWord: HTMLElement;
  private elTargetName: HTMLElement;
  private elTargetHint: HTMLElement;
  private elAssistantBanner: HTMLElement;
  private elAssistantText: HTMLElement;
  private elBtnVoicing: HTMLButtonElement;
  private elStateVoicing: HTMLElement;
  private elBtnNasal: HTMLButtonElement;
  private elStateNasal: HTMLElement;
  private elBtnRounded: HTMLButtonElement;
  private elStateRounded: HTMLElement;
  private elBtnSound: HTMLButtonElement;
  private elBtnHint: HTMLButtonElement;
  private elBtnMute: HTMLButtonElement;
  private elMatchToast: HTMLElement;
  private elTitleModal: HTMLElement;
  private elTitleHighScore: HTMLElement;
  private elConceptModal: HTMLElement;
  private elConceptEyebrow: HTMLElement;
  private elConceptTitle: HTMLElement;
  private elConceptBody: HTMLElement;
  private elConceptTryIt: HTMLElement;
  private elCompleteModal: HTMLElement;
  private elSumScore: HTMLElement;
  private elSumStreak: HTMLElement;
  private elSumPrecision: HTMLElement;

  private toastTimer = 0;
  private lastRafTime = 0;
  private rafId = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor() {
    this.tractCanvas = this.mustGet<HTMLCanvasElement>('tract-canvas');
    this.scopeCanvas = this.mustGet<HTMLCanvasElement>('scope-canvas');
    this.elStagePill = this.mustGet('stage-pill');
    this.elScore = this.mustGet('hud-score');
    this.elStreak = this.mustGet('hud-streak');
    this.elMatch = this.mustGet('hud-match');
    this.elZoneReadout = this.mustGet('zone-readout');
    this.elTargetIpa = this.mustGet('target-ipa');
    this.elTargetLang = this.mustGet('target-lang');
    this.elTargetWord = this.mustGet('target-word');
    this.elTargetName = this.mustGet('target-name');
    this.elTargetHint = this.mustGet('target-hint');
    this.elAssistantBanner = this.mustGet('assistant-banner');
    this.elAssistantText = this.mustGet('assistant-text');
    this.elBtnVoicing = this.mustGet<HTMLButtonElement>('btn-voicing');
    this.elStateVoicing = this.mustGet('state-voicing');
    this.elBtnNasal = this.mustGet<HTMLButtonElement>('btn-nasal');
    this.elStateNasal = this.mustGet('state-nasal');
    this.elBtnRounded = this.mustGet<HTMLButtonElement>('btn-rounded');
    this.elStateRounded = this.mustGet('state-rounded');
    this.elBtnSound = this.mustGet<HTMLButtonElement>('btn-sound');
    this.elBtnHint = this.mustGet<HTMLButtonElement>('btn-hint');
    this.elBtnMute = this.mustGet<HTMLButtonElement>('btn-mute');
    this.elMatchToast = this.mustGet('match-toast');
    this.elTitleModal = this.mustGet('title-modal');
    this.elTitleHighScore = this.mustGet('title-highscore-line');
    this.elConceptModal = this.mustGet('concept-modal');
    this.elConceptEyebrow = this.mustGet('concept-eyebrow');
    this.elConceptTitle = this.mustGet('concept-title');
    this.elConceptBody = this.mustGet('concept-body');
    this.elConceptTryIt = this.mustGet('concept-tryit');
    this.elCompleteModal = this.mustGet('complete-modal');
    this.elSumScore = this.mustGet('sum-score');
    this.elSumStreak = this.mustGet('sum-streak');
    this.elSumPrecision = this.mustGet('sum-precision');

    this.renderer = new LabRenderer(this.tractCanvas, this.scopeCanvas);
    this.synth = new VocalSynthAudio();

    this.applyDeviceAwareCopy();
    this.bindEvents();
    this.registerWindowHandle();
    this.hydrateSave();

    this.renderer.resize();
    this.syncUI();

    window.addEventListener('resize', () => this.renderer.resize());

    // Wait briefly for offline fonts before first paint, then start loop
    Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise((r) => setTimeout(r, 300)),
    ]).finally(() => {
      this.renderer.resize();
      this.lastRafTime = performance.now();
      this.rafId = requestAnimationFrame((now) => this.loop(now));
    });
  }

  private mustGet<T extends HTMLElement = HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required DOM element #${id}`);
    return el as T;
  }

  private applyDeviceAwareCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.elBtnSound.textContent = 'Hold to Voice Tract';
    }
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<GameSaveData>('vocal_tract_save', DEFAULT_SAVE);
      if (saved && typeof saved === 'object') {
        this.highScore = Number.isFinite(saved.highScore) ? saved.highScore : 0;
        this.bestStreak = Number.isFinite(saved.bestStreak) && saved.bestStreak >= 1 ? saved.bestStreak : 1;
        if (Array.isArray(saved.completedIds)) {
          saved.completedIds.forEach((id) => this.completedIds.add(id));
        }
        if (Array.isArray(saved.seenConcepts)) {
          saved.seenConcepts.forEach((c) => this.seenConcepts.add(c));
        }
      }
      if (this.highScore > 0) {
        this.elTitleHighScore.style.display = 'block';
        this.elTitleHighScore.textContent = `Best Lab Score: ${this.highScore} · Phonemes Mastered: ${this.completedIds.size} / ${PHONEMES.length}`;
      }
    } catch {
      // Ignore storage errors in restricted previews
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => this.buildSaveSnapshot(),
      { intervalMs: 12000, key: 'vocal_tract_save' }
    );
  }

  private buildSaveSnapshot(): GameSaveData {
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      bestStreak: this.bestStreak,
      completedIds: Array.from(this.completedIds),
      seenConcepts: Array.from(this.seenConcepts),
    };
  }

  private persistProgress(): void {
    this.highScore = Math.max(this.highScore, this.score);
    void saveState('vocal_tract_save', this.buildSaveSnapshot());
  }

  private bindEvents(): void {
    // Title screen start buttons
    this.mustGet('btn-start').addEventListener('click', () => {
      void this.startGame(false);
    });
    this.mustGet('btn-free-mode').addEventListener('click', () => {
      void this.startGame(true);
    });

    // Concept modal dismiss
    this.mustGet('btn-concept-ok').addEventListener('click', () => {
      this.closeConceptModal();
    });

    // Replay button
    this.mustGet('btn-replay').addEventListener('click', () => {
      void this.startGame(false);
    });

    // Lab Guide button
    this.mustGet('btn-guide').addEventListener('click', () => {
      void this.synth.unlockAndStartBgm();
      this.synth.playUiClick(700);
      const current = PHONEMES[this.stageIndex];
      const conceptId: ConceptId = current.introConcept ?? 'place';
      this.openConceptModal(conceptId);
    });

    // Mute toggle
    this.elBtnMute.addEventListener('click', () => {
      void this.synth.unlockAndStartBgm();
      const muted = this.synth.toggleMute();
      this.elBtnMute.textContent = muted ? 'Muted' : 'SFX On';
    });

    // Play Target Phoneme button
    this.mustGet('btn-play-target').addEventListener('click', async () => {
      await this.synth.unlockAndStartBgm();
      this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
    });

    // Toggle Switches
    this.elBtnVoicing.addEventListener('click', async () => {
      await this.synth.unlockAndStartBgm();
      this.tract.voiced = !this.tract.voiced;
      this.synth.playUiClick(this.tract.voiced ? 580 : 420);
      this.synth.triggerShortBurst(0.45);
      this.syncUI();
    });

    this.elBtnNasal.addEventListener('click', async () => {
      await this.synth.unlockAndStartBgm();
      this.tract.nasal = !this.tract.nasal;
      this.synth.playUiClick(this.tract.nasal ? 520 : 460);
      this.synth.triggerShortBurst(0.45);
      this.syncUI();
    });

    this.elBtnRounded.addEventListener('click', async () => {
      await this.synth.unlockAndStartBgm();
      this.tract.rounded = !this.tract.rounded;
      this.synth.playUiClick(this.tract.rounded ? 620 : 480);
      this.synth.triggerShortBurst(0.45);
      this.syncUI();
    });

    // Hold to Voice button
    const startHoldSound = async () => {
      await this.synth.unlockAndStartBgm();
      this.holdSoundPressed = true;
      this.elBtnSound.classList.add('sounding');
      this.synth.setLiveActive(true);
    };
    const endHoldSound = () => {
      this.holdSoundPressed = false;
      this.elBtnSound.classList.remove('sounding');
      if (!this.isDraggingTongue) {
        this.synth.setLiveActive(false);
      }
    };
    this.elBtnSound.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      void startHoldSound();
    });
    window.addEventListener('pointerup', endHoldSound);
    window.addEventListener('pointercancel', endHoldSound);

    // Show Guide toggle
    this.elBtnHint.addEventListener('click', () => {
      this.showGuide = !this.showGuide;
      this.synth.playUiClick(740);
      this.elBtnHint.textContent = this.showGuide ? 'Hide Guide' : 'Show Guide';
    });

    // Direct Pointer/Touch Dragging on Cutaway Canvas
    this.tractCanvas.addEventListener('pointerdown', async (e) => {
      if (this.screen !== 'playing' || this.conceptModalOpen) return;
      e.preventDefault();
      await this.synth.unlockAndStartBgm();
      this.isDraggingTongue = true;
      this.activePointerId = e.pointerId;
      this.tractCanvas.setPointerCapture?.(e.pointerId);
      const pos = this.renderer.canvasPointToNormalized(e.clientX, e.clientY);
      this.tract.tongueX = pos.tongueX;
      this.tract.tongueY = pos.tongueY;
      this.synth.setLiveActive(true);
      this.syncUI();
    });

    this.tractCanvas.addEventListener('pointermove', (e) => {
      if (!this.isDraggingTongue || e.pointerId !== this.activePointerId) return;
      e.preventDefault();
      const pos = this.renderer.canvasPointToNormalized(e.clientX, e.clientY);
      this.tract.tongueX = pos.tongueX;
      this.tract.tongueY = pos.tongueY;
      this.syncUI();
    });

    const releaseDrag = (e: PointerEvent) => {
      if (e.pointerId !== this.activePointerId) return;
      this.isDraggingTongue = false;
      this.activePointerId = null;
      if (!this.holdSoundPressed) {
        this.synth.setLiveActive(false);
      }
    };
    this.tractCanvas.addEventListener('pointerup', releaseDrag);
    this.tractCanvas.addEventListener('pointercancel', releaseDrag);

    // Keyboard Controls
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (this.conceptModalOpen && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape')) {
        e.preventDefault();
        this.closeConceptModal();
        return;
      }
      if (this.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        void this.startGame(false);
        return;
      }
      if (this.screen !== 'playing') return;

      this.keysDown.add(e.code);
      if (e.code === 'KeyV') {
        void this.synth.unlockAndStartBgm();
        this.tract.voiced = !this.tract.voiced;
        this.synth.playUiClick(580);
        this.synth.triggerShortBurst(0.45);
        this.syncUI();
      } else if (e.code === 'KeyN') {
        void this.synth.unlockAndStartBgm();
        this.tract.nasal = !this.tract.nasal;
        this.synth.playUiClick(520);
        this.synth.triggerShortBurst(0.45);
        this.syncUI();
      } else if (e.code === 'KeyR') {
        void this.synth.unlockAndStartBgm();
        this.tract.rounded = !this.tract.rounded;
        this.synth.playUiClick(620);
        this.synth.triggerShortBurst(0.45);
        this.syncUI();
      } else if (e.code === 'KeyT') {
        void this.synth.unlockAndStartBgm();
        this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
      } else if (e.code === 'Space') {
        e.preventDefault();
        void this.synth.unlockAndStartBgm();
        this.holdSoundPressed = true;
        this.elBtnSound.classList.add('sounding');
        this.synth.setLiveActive(true);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
      if (e.code === 'Space') {
        this.holdSoundPressed = false;
        this.elBtnSound.classList.remove('sounding');
        if (!this.isDraggingTongue) {
          this.synth.setLiveActive(false);
        }
      }
    });

    window.addEventListener('beforeunload', () => {
      this.unsubscribeAutoSave?.();
    });
  }

  public async startGame(skipTutorial = false): Promise<void> {
    await this.synth.unlockAndStartBgm();
    this.synth.playUiClick(720);

    this.tutorialEnabled = !skipTutorial;
    this.screen = 'playing';
    this.stageIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.precisionSum = 0;
    this.matchedCount = 0;
    this.holdProgress = 0;
    this.advanceTimer = 0;
    this.stageElapsed = 0;
    this.showGuide = this.tutorialEnabled;
    this.elBtnHint.textContent = this.showGuide ? 'Hide Guide' : 'Show Guide';

    // Starting resting vocal tract pose (neutral open-mid, voiceless)
    this.tract = {
      tongueX: 0.52,
      tongueY: 0.44,
      voiced: false,
      nasal: false,
      rounded: false,
    };

    document.getElementById('app')?.classList.remove('title-mode');
    this.elTitleModal.classList.add('hidden');
    this.elCompleteModal.classList.add('hidden');
    this.elBtnMute.textContent = this.synth.isMuted() ? 'Muted' : 'SFX On';

    this.renderer.resize();
    this.onEnterStage();
    this.syncUI();
  }

  private onEnterStage(): void {
    this.holdProgress = 0;
    this.stageElapsed = 0;
    const current = PHONEMES[this.stageIndex];
    this.elTargetIpa.classList.remove('matched');

    // Keep guide visible during the first 2 tutorial stages if tutorial is enabled
    if (this.tutorialEnabled && this.stageIndex <= 1) {
      this.showGuide = true;
      this.elBtnHint.textContent = 'Hide Guide';
    } else if (this.stageIndex === 2 && this.tutorialEnabled) {
      this.showGuide = false;
      this.elBtnHint.textContent = 'Show Guide';
    }

    // Trigger concept explanation wizard when encountering a new concept
    if (this.tutorialEnabled && current.introConcept && !this.seenConcepts.has(current.introConcept)) {
      this.seenConcepts.add(current.introConcept);
      this.openConceptModal(current.introConcept);
    }
  }

  private openConceptModal(id: ConceptId): void {
    const info = CONCEPTS[id];
    this.elConceptEyebrow.textContent = info.eyebrow;
    this.elConceptTitle.textContent = info.title;
    this.elConceptBody.textContent = info.body;
    this.elConceptTryIt.textContent = info.tryIt;
    this.conceptModalOpen = true;
    this.elConceptModal.classList.remove('hidden');
  }

  private closeConceptModal(): void {
    this.conceptModalOpen = false;
    this.elConceptModal.classList.add('hidden');
    this.synth.playUiClick(680);
    // Play target phoneme audio so the player immediately hears their goal
    this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
  }

  private getMultiplier(): number {
    return 1 + Math.min(Math.max(0, this.streak), 6) * 0.25;
  }

  private showToast(msg: string): void {
    this.elMatchToast.textContent = msg;
    this.elMatchToast.classList.add('show');
    this.toastTimer = 1.65;
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const ax = Math.abs(pad.axes[0] ?? 0) > 0.18 ? pad.axes[0] : 0;
    const ay = Math.abs(pad.axes[1] ?? 0) > 0.18 ? pad.axes[1] : 0;
    if (ax !== 0 || ay !== 0) {
      this.tract.tongueX = Math.max(0, Math.min(1, this.tract.tongueX + ax * dt * 0.75));
      this.tract.tongueY = Math.max(0, Math.min(1, this.tract.tongueY - ay * dt * 0.75));
      this.synth.triggerShortBurst(0.2);
      this.syncUI();
    }

    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
    const justPressed = (idx: number) => pressed(idx) && !this.prevGamepadButtons[idx];

    if (justPressed(0)) {
      this.tract.voiced = !this.tract.voiced;
      this.synth.triggerShortBurst(0.4);
      this.syncUI();
    }
    if (justPressed(1)) {
      this.tract.nasal = !this.tract.nasal;
      this.synth.triggerShortBurst(0.4);
      this.syncUI();
    }
    if (justPressed(2)) {
      this.tract.rounded = !this.tract.rounded;
      this.synth.triggerShortBurst(0.4);
      this.syncUI();
    }
    if (justPressed(3)) {
      this.synth.playTargetPreview(PHONEMES[this.stageIndex].target);
    }

    this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.05, Math.max(0, dt));
    this.time += clampedDt;

    if (this.toastTimer > 0) {
      this.toastTimer -= clampedDt;
      if (this.toastTimer <= 0) {
        this.elMatchToast.classList.remove('show');
      }
    }

    // Gentle breathing animation on title screen
    if (this.screen === 'title') {
      this.tract.tongueX = 0.44 + Math.sin(this.time * 0.9) * 0.16;
      this.tract.tongueY = 0.52 + Math.cos(this.time * 1.1) * 0.18;
      this.tract.voiced = Math.sin(this.time * 0.65) > 0;
      this.renderer.update(clampedDt, this.tract);
      const target = PHONEMES[0];
      this.renderer.renderTract(this.time, this.tract, target, 0, false, 0.35, false);
      this.renderer.renderScope(this.time, this.tract, target.target, 0.45, false);
      return;
    }

    if (this.screen === 'playing' && !this.conceptModalOpen) {
      // Keyboard tongue nudging
      let moved = false;
      const moveSpeed = 0.65 * clampedDt;
      if (this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA')) {
        this.tract.tongueX = Math.max(0, this.tract.tongueX - moveSpeed);
        moved = true;
      }
      if (this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD')) {
        this.tract.tongueX = Math.min(1, this.tract.tongueX + moveSpeed);
        moved = true;
      }
      if (this.keysDown.has('ArrowUp') || this.keysDown.has('KeyW')) {
        this.tract.tongueY = Math.min(1, this.tract.tongueY + moveSpeed);
        moved = true;
      }
      if (this.keysDown.has('ArrowDown') || this.keysDown.has('KeyS')) {
        this.tract.tongueY = Math.max(0, this.tract.tongueY - moveSpeed);
        moved = true;
      }
      if (moved) {
        this.synth.triggerShortBurst(0.22);
        this.syncUI();
      }

      this.pollGamepad(clampedDt);

      const currentTarget = PHONEMES[this.stageIndex];
      const evalRes = evaluateMatch(this.tract, currentTarget);

      if (this.advanceTimer > 0) {
        this.advanceTimer -= clampedDt;
        if (this.advanceTimer <= 0) {
          if (this.stageIndex + 1 >= PHONEMES.length) {
            this.finishSession();
          } else {
            this.stageIndex += 1;
            this.onEnterStage();
            this.syncUI();
          }
        }
      } else {
        this.stageElapsed += clampedDt;

        if (evalRes.isMatched) {
          this.holdProgress = Math.min(1, this.holdProgress + clampedDt / HOLD_LOCK_SECONDS);
          if (this.holdProgress >= 1) {
            this.lockMatch(evalRes.percent);
          }
        } else {
          this.holdProgress = Math.max(0, this.holdProgress - clampedDt * 1.4);
        }
      }

      this.elMatch.textContent = `${evalRes.percent}%`;

      // Highlight wrong switch gently during tutorial or after 4.5s
      const showSwitchCue =
        (this.tutorialEnabled && this.stageIndex <= 1) ||
        (evalRes.tongueDist <= currentTarget.tongueTolerance * 1.35 && evalRes.wrongSwitches.length > 0) ||
        this.stageElapsed > 6.5;

      this.elBtnVoicing.classList.toggle('pulse-cue', showSwitchCue && evalRes.wrongSwitches.includes('voiced'));
      this.elBtnNasal.classList.toggle('pulse-cue', showSwitchCue && evalRes.wrongSwitches.includes('nasal'));
      this.elBtnRounded.classList.toggle('pulse-cue', showSwitchCue && evalRes.wrongSwitches.includes('rounded'));

      // Soft amber wave cue when close or after 4.5s
      const amberCueAlpha =
        evalRes.isMatched
          ? 0
          : evalRes.percent >= 62 || this.stageElapsed > 4.5
            ? 1.0
            : 0.0;

      this.synth.updateLiveTract(this.tract);
      this.renderer.update(clampedDt, this.tract);
      this.renderer.renderTract(
        this.time,
        this.tract,
        currentTarget,
        this.holdProgress,
        this.showGuide,
        amberCueAlpha,
        this.isDraggingTongue
      );
      this.renderer.renderScope(
        this.time,
        this.tract,
        currentTarget.target,
        amberCueAlpha,
        evalRes.isMatched
      );
      return;
    }

    // Concept modal open or gameover: still render calm animated background
    const target = PHONEMES[this.stageIndex] ?? PHONEMES[0];
    this.renderer.update(clampedDt, this.tract);
    this.renderer.renderTract(this.time, this.tract, target, this.holdProgress, this.showGuide, 0.25, false);
    this.renderer.renderScope(this.time, this.tract, target.target, 0.25, false);
  }

  private lockMatch(precisionPct: number): void {
    const current = PHONEMES[this.stageIndex];
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const mult = this.getMultiplier();
    const earned = Math.round(precisionPct * mult);
    this.score += earned;
    this.precisionSum += precisionPct;
    this.matchedCount += 1;
    this.completedIds.add(current.id);

    this.elTargetIpa.classList.add('matched');
    this.renderer.triggerLockFlash();
    this.synth.playMatchChime(this.streak);
    this.synth.playTargetPreview(current.target);
    navigator.vibrate?.(18);

    this.showToast(`${current.ipa} MATCHED! ${precisionPct}% Precision · +${earned} (x${mult.toFixed(2)})`);
    this.advanceTimer = ADVANCE_DELAY_SECONDS;
    this.persistProgress();
    this.syncUI();
  }

  private finishSession(): void {
    this.screen = 'gameover';
    this.synth.setLiveActive(false);
    const avgPrecision = this.matchedCount > 0 ? Math.round(this.precisionSum / this.matchedCount) : 100;
    this.elSumScore.textContent = String(this.score);
    this.elSumStreak.textContent = `x${(1 + Math.min(Math.max(0, this.bestStreak), 6) * 0.25).toFixed(2)}`;
    this.elSumPrecision.textContent = `${avgPrecision}%`;
    this.elCompleteModal.classList.remove('hidden');
    this.persistProgress();
  }

  private syncUI(): void {
    const current = PHONEMES[this.stageIndex] ?? PHONEMES[0];
    this.elStagePill.textContent = `${this.stageIndex + 1} / ${PHONEMES.length}`;
    this.elScore.textContent = String(this.score);
    this.elStreak.textContent = `x${this.getMultiplier().toFixed(2)}`;
    this.elZoneReadout.textContent = describeArticulationZone(this.tract);

    this.elTargetIpa.textContent = current.ipa;
    this.elTargetLang.textContent = current.language;
    this.elTargetWord.textContent = current.exampleWord;
    this.elTargetName.textContent = current.name;
    this.elTargetHint.textContent = current.hint;

    // Switches
    this.elStateVoicing.textContent = this.tract.voiced ? 'Voiced (ON)' : 'Voiceless';
    this.elBtnVoicing.classList.toggle('active-rose', this.tract.voiced);

    this.elStateNasal.textContent = this.tract.nasal ? 'Nasal (Open)' : 'Oral (Closed)';
    this.elBtnNasal.classList.toggle('active-emerald', this.tract.nasal);

    this.elStateRounded.textContent = this.tract.rounded ? 'Rounded' : 'Spread';
    this.elBtnRounded.classList.toggle('active', this.tract.rounded);

    // Guided Vocal Lab Assistant banner
    if (this.screen === 'playing' && this.tutorialEnabled && current.tutorialPrompt) {
      this.elAssistantBanner.classList.remove('hidden');
      this.elAssistantText.innerHTML = `<span class="assistant-tag">Lab Assistant</span>${current.tutorialPrompt}`;
    } else {
      this.elAssistantBanner.classList.add('hidden');
    }
  }

  private loop(now: number): void {
    const dt = (now - this.lastRafTime) / 1000;
    this.lastRafTime = now;
    this.step(dt);
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  public getPublicState(): GamePublicState {
    const current = PHONEMES[this.stageIndex] ?? PHONEMES[0];
    const evalRes = evaluateMatch(this.tract, current);
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      stageIndex: this.stageIndex,
      totalStages: PHONEMES.length,
      streak: this.streak,
      multiplier: this.getMultiplier(),
      matchPercent: evalRes.percent,
      holdProgress: this.holdProgress,
      targetIpa: current.ipa,
      player: { ...this.tract },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GamePublicState {
        return self.getPublicState();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      setTract(partial: Partial<TractState>): void {
        Object.assign(self.tract, partial);
        self.syncUI();
      },
      startGame(skipTutorial = true): void {
        void self.startGame(skipTutorial);
      },
    };
  }
}

new VocalTractGame();
