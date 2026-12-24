import { createAudio } from '@pillowfort/web-kit/audio';
import {
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { CASES, TUTORIAL_STEPS } from './data/sleepData';
import { OscilloscopeRenderer } from './renderer';
import { NIGHT_MINUTES, simulateNight } from './simulation';
import {
  CaseDefinition,
  InterventionId,
  InterventionState,
  NightSimulationResult,
  SaveData,
  SleepStage,
} from './types';
import { LabUI } from './ui';

const SAVE_KEY = 'circadian_wave_lab_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestUnlockedCase: 1,
  completedCases: [],
  bestScores: {},
  tutorialCompleted: false,
  seenConcepts: [],
};

const audio = createAudio({
  bgmVolume: 0.34,
  sfxVolume: 0.48,
  muteStorageKey: 'circadian_wave_lab_muted',
  defaultSfxMinGapMs: 60,
});

let audioUnlocked = false;
let audioLoadingStarted = false;
let audioReady = false;

async function initAudioOnGesture(): Promise<void> {
  if (!audioUnlocked) {
    audioUnlocked = true;
    await audio.unlock();
  }
  if (!audioLoadingStarted) {
    audioLoadingStarted = true;
    await audio.load({
      bgm: 'assets/audio/ambient_sleep_lab.mp3',
      click: 'assets/audio/sfx_click.wav',
      slider: 'assets/audio/sfx_slider.wav',
      stageN3: 'assets/audio/sfx_stage_n3.wav',
      stageRem: 'assets/audio/sfx_stage_rem.wav',
      popup: 'assets/audio/sfx_popup.wav',
      success: 'assets/audio/sfx_success.wav',
    });
    audioReady = true;
    audio.playBgm('bgm', { loop: true, fadeMs: 900 });
  }
}

function safePlaySfx(
  key: 'click' | 'slider' | 'stageN3' | 'stageRem' | 'popup' | 'success',
  opts?: { volume?: number; rate?: number; minGapMs?: number }
): void {
  if (!audioReady) return;
  audio.playSfx(key, opts);
}

class CircadianWaveLab {
  private renderer: OscilloscopeRenderer;
  private ui: LabUI;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private currentCase: CaseDefinition = CASES[0];
  private interventions: InterventionState = { ...CASES[0].initialInterventions };
  private simResult: NightSimulationResult;
  private titleSimResult: NightSimulationResult;

  private nightMinute = 60;
  private elapsedSec = 0;
  private playing = true;
  private speed = 1; // 1x or 2x
  private lastStage: SleepStage = 'n1n2';

  private tutorialActive = false;
  private tutorialStep = 0;
  private isScrubbing = false;

  private rafId = 0;
  private lastFrameTs = 0;

  constructor() {
    const canvas = document.getElementById('eeg-canvas') as HTMLCanvasElement;
    this.renderer = new OscilloscopeRenderer(canvas);
    this.simResult = simulateNight(this.interventions);
    this.titleSimResult = simulateNight({
      caffeine: 3,
      screens: 3,
      bedtime: 3,
      winddown: 3,
      climate: 3,
    });

    this.ui = new LabUI({
      onStartLab: () => this.startLab(),
      onSelectCase: (id) => this.selectCase(id),
      onChangeIntervention: (id, val) => this.setIntervention(id, val),
      onTogglePlay: () => this.togglePlay(),
      onCycleSpeed: () => this.cycleSpeed(),
      onVerifyNight: () => this.verifyNight(),
      onToggleMute: () => this.toggleMute(),
      onTutorialNext: () => this.advanceTutorial(),
      onTutorialSkip: () => this.finishTutorial(),
      onOpenBrief: () => {
        safePlaySfx('click');
        this.ui.openPatientBrief(this.currentCase);
      },
    });

    this.ui.bindCasePicker(() => {
      safePlaySfx('click');
      this.ui.openCasePickerModal(
        this.currentCase.id,
        this.saveData.highestUnlockedCase,
        this.saveData.completedCases,
        (id) => this.selectCase(id)
      );
    });

    this.bindCanvasScrubbing(canvas);
    this.bindGlobalInputs();
    this.registerWindowHandle();
    this.hydrateSave();

    // Wait for custom fonts if available, then start animation loop
    document.fonts?.ready?.catch(() => undefined);
    this.lastFrameTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.saveData = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          highestUnlockedCase: Number.isFinite(raw.highestUnlockedCase)
            ? Math.max(1, Math.min(CASES.length, raw.highestUnlockedCase!))
            : 1,
          completedCases: Array.isArray(raw.completedCases)
            ? raw.completedCases.filter((n) => Number.isFinite(n))
            : [],
          bestScores:
            raw.bestScores && typeof raw.bestScores === 'object'
              ? { ...raw.bestScores }
              : {},
          seenConcepts: Array.isArray(raw.seenConcepts)
            ? raw.seenConcepts.filter((n) => Number.isFinite(n))
            : [],
        };
      }
      this.ui.updateMuteIcon(audio.isMuted());
      registerAutoSave(() => ({ [SAVE_KEY]: this.saveData }), {
        intervalMs: 12000,
      });
    } catch {
      // Fall back safely to default state
    }
  }

  private persistSave(): void {
    saveState(SAVE_KEY, this.saveData).catch(() => undefined);
  }

  private bindCanvasScrubbing(canvas: HTMLCanvasElement): void {
    const scrubAt = (e: PointerEvent) => {
      if (this.screen !== 'playing') return;
      const m = this.renderer.clientXToNightMinute(e.clientX, e.clientY);
      if (m !== null) {
        this.nightMinute = m;
        this.syncStageUI(false);
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      initAudioOnGesture();
      if (this.screen !== 'playing') return;
      const m = this.renderer.clientXToNightMinute(e.clientX, e.clientY);
      if (m !== null) {
        this.isScrubbing = true;
        this.nightMinute = m;
        this.syncStageUI(false);
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.isScrubbing) scrubAt(e);
    });

    window.addEventListener('pointerup', () => {
      this.isScrubbing = false;
    });
  }

  private bindGlobalInputs(): void {
    window.addEventListener('resize', () => {
      this.renderer.resize();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && this.screen === 'playing') {
        e.preventDefault();
        this.togglePlay();
      } else if (e.key.toLowerCase() === 'g' && this.screen === 'playing') {
        this.ui.openGlossary();
      } else if (e.key.toLowerCase() === 'm') {
        this.toggleMute();
      } else if (e.key === 'Escape') {
        this.ui.closeModal();
        this.ui.closeGlossary();
      }
    });
  }

  private startLab(): void {
    initAudioOnGesture();
    safePlaySfx('click');
    this.screen = 'playing';
    this.ui.showTitle(false);
    this.selectCase(1, true);
  }

  public selectCase(caseId: number, fromStart = false): void {
    const found = CASES.find((c) => c.id === caseId) ?? CASES[0];
    this.currentCase = found;
    this.interventions = { ...found.initialInterventions };
    this.simResult = simulateNight(this.interventions);
    this.nightMinute = 40;
    this.playing = true;

    this.ui.updateCaseHeader(this.currentCase);
    this.ui.updateMetrics(this.simResult, this.currentCase);
    this.ui.updatePlaybackControls(this.playing, this.speed);
    this.syncStageUI(false);

    if (fromStart && !this.saveData.tutorialCompleted) {
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.ui.updateTutorial(true, 0);
      this.renderInterventionCards();
    } else {
      this.tutorialActive = false;
      this.ui.updateTutorial(false, 0);
      this.renderInterventionCards();
      if (!this.saveData.seenConcepts.includes(found.id)) {
        this.saveData.seenConcepts.push(found.id);
        this.persistSave();
        safePlaySfx('popup');
        this.ui.openConceptModal(found.introConcept);
      }
    }

    this.syncWindowState();
  }

  private renderInterventionCards(): void {
    const highlight =
      this.tutorialActive && TUTORIAL_STEPS[this.tutorialStep]
        ? TUTORIAL_STEPS[this.tutorialStep].highlightTool
        : undefined;
    this.ui.renderInterventions(this.currentCase, this.interventions, highlight);
  }

  public setIntervention(id: InterventionId, value: number): void {
    initAudioOnGesture();
    const clamped = Math.max(0, Math.min(3, Math.round(value)));
    if (this.interventions[id] === clamped) return;

    this.interventions[id] = clamped;
    this.simResult = simulateNight(this.interventions);
    safePlaySfx('slider', { rate: 0.92 + clamped * 0.08 });

    this.ui.updateMetrics(this.simResult, this.currentCase);

    // If the player completed the interactive tutorial action (moving Caffeine to 2 PM or Noon)
    if (
      this.tutorialActive &&
      TUTORIAL_STEPS[this.tutorialStep]?.requireAction === 'caffeine_fix' &&
      id === 'caffeine' &&
      clamped >= 2
    ) {
      this.finishTutorial();
    } else {
      this.renderInterventionCards();
    }

    this.syncWindowState();
  }

  private advanceTutorial(): void {
    safePlaySfx('click');
    if (this.tutorialStep + 1 >= TUTORIAL_STEPS.length) {
      this.finishTutorial();
      return;
    }
    this.tutorialStep += 1;
    this.ui.updateTutorial(true, this.tutorialStep);
    this.renderInterventionCards();
    this.syncWindowState();
  }

  private finishTutorial(): void {
    this.tutorialActive = false;
    this.saveData.tutorialCompleted = true;
    this.persistSave();
    this.ui.updateTutorial(false, 0);
    this.renderInterventionCards();
    this.syncWindowState();
  }

  private togglePlay(): void {
    initAudioOnGesture();
    safePlaySfx('click');
    this.playing = !this.playing;
    this.ui.updatePlaybackControls(this.playing, this.speed);
  }

  private cycleSpeed(): void {
    initAudioOnGesture();
    safePlaySfx('click');
    this.speed = this.speed === 1 ? 2 : 1;
    this.ui.updatePlaybackControls(this.playing, this.speed);
  }

  private toggleMute(): void {
    initAudioOnGesture();
    const muted = audio.toggleMute();
    this.ui.updateMuteIcon(muted);
  }

  public verifyNight(): boolean {
    initAudioOnGesture();
    const t = this.currentCase.targets;
    const passed =
      this.simResult.restorativity >= t.restorativity &&
      this.simResult.memory >= t.memory &&
      this.simResult.emotion >= t.emotion;

    if (passed) {
      safePlaySfx('success');
      if (!this.saveData.completedCases.includes(this.currentCase.id)) {
        this.saveData.completedCases.push(this.currentCase.id);
      }
      const prevBest = this.saveData.bestScores[this.currentCase.id] ?? 0;
      this.saveData.bestScores[this.currentCase.id] = Math.max(
        prevBest,
        this.simResult.restorativity
      );
      if (this.currentCase.id < CASES.length) {
        this.saveData.highestUnlockedCase = Math.max(
          this.saveData.highestUnlockedCase,
          this.currentCase.id + 1
        );
      }
      this.persistSave();
    } else {
      safePlaySfx('popup');
    }

    const hasNext = this.currentCase.id < CASES.length;
    this.ui.openVerificationModal(
      passed,
      this.currentCase,
      this.simResult,
      hasNext,
      () => this.selectCase(this.currentCase.id + 1)
    );
    this.syncWindowState();
    return passed;
  }

  private getCurrentStage(): SleepStage {
    const idx = Math.min(
      this.simResult.samples.length - 1,
      Math.max(
        0,
        Math.round((this.nightMinute / NIGHT_MINUTES) * (this.simResult.samples.length - 1))
      )
    );
    return this.simResult.samples[idx].stage;
  }

  private syncStageUI(triggerAudio: boolean): void {
    const stage = this.getCurrentStage();
    this.ui.updateLiveTime(this.nightMinute, stage);
    if (triggerAudio && stage !== this.lastStage && this.screen === 'playing') {
      if (stage === 'n3') {
        safePlaySfx('stageN3', { volume: 0.3, minGapMs: 1800 });
      } else if (stage === 'rem') {
        safePlaySfx('stageRem', { volume: 0.3, minGapMs: 1800 });
      }
    }
    this.lastStage = stage;
  }

  private stepSimulation(dtSec: number): void {
    this.elapsedSec += dtSec;
    if (this.playing && !this.isScrubbing) {
      // Sweep across the 8-hour night at a serene pace (~24s per full night at 1x)
      const rateMinPerSec = this.screen === 'title' ? 14 : 20 * this.speed;
      this.nightMinute = (this.nightMinute + dtSec * rateMinPerSec) % NIGHT_MINUTES;
      if (this.screen === 'playing') {
        this.syncStageUI(true);
      }
    }
    this.syncWindowState();
  }

  private renderFrame(): void {
    const insets = this.screen === 'title' ? { top: 48, bottom: 48 } : this.ui.getHudInsets();
    const activeSim = this.screen === 'title' ? this.titleSimResult : this.simResult;
    this.renderer.render(
      activeSim,
      this.nightMinute,
      this.elapsedSec,
      this.screen === 'title',
      insets.top,
      insets.bottom
    );
  }

  private loop(ts: number): void {
    const dt = Math.min(0.1, Math.max(0, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;
    this.stepSimulation(dt);
    this.renderFrame();
    this.rafId = requestAnimationFrame((nextTs) => this.loop(nextTs));
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: this.screen,
        score: this.simResult.restorativity,
        lives: 3,
        player: {
          caseId: this.currentCase.id,
          nightMinute: Math.round(this.nightMinute),
          currentStage: this.getCurrentStage(),
          restorativity: this.simResult.restorativity,
          memory: this.simResult.memory,
          emotion: this.simResult.emotion,
        },
        tutorialActive: this.tutorialActive,
        tutorialStep: this.tutorialStep,
        completedCases: [...this.saveData.completedCases],
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.renderFrame();
      },
      pause: () => {
        this.playing = false;
        this.ui.updatePlaybackControls(false, this.speed);
      },
      resume: () => {
        this.playing = true;
        this.ui.updatePlaybackControls(true, this.speed);
      },
      selectCase: (caseId: number) => this.selectCase(caseId),
      setIntervention: (id: InterventionId, value: number) => this.setIntervention(id, value),
      verifyNight: () => this.verifyNight(),
    };
  }

  private syncWindowState(): void {
    if (!window.game) return;
    window.game.state.screen = this.screen;
    window.game.state.score = this.simResult.restorativity;
    window.game.state.player = {
      caseId: this.currentCase.id,
      nightMinute: Math.round(this.nightMinute),
      currentStage: this.getCurrentStage(),
      restorativity: this.simResult.restorativity,
      memory: this.simResult.memory,
      emotion: this.simResult.emotion,
    };
    window.game.state.tutorialActive = this.tutorialActive;
    window.game.state.tutorialStep = this.tutorialStep;
    window.game.state.completedCases = [...this.saveData.completedCases];
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new CircadianWaveLab();
});
