import Phaser from 'phaser';
import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { DeskAudio } from './audioManager';
import { GLOSSARY_TERMS, SCENARIOS, TUTORIAL_STEPS } from './data';
import { HarmonyDeskScene } from './HarmonyDeskScene';
import {
  GameRuntimeState,
  GlossaryTerm,
  JournalEntry,
  SaveData,
  ScreenState,
  TraditionId,
} from './types';
import { HarmonyUI } from './ui';

const SAVE_KEY = 'harmony_desk_save_v1';
const HIGH_SCORE_KEY = 'harmony_desk_high_score';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  tutorialCompleted: false,
  currentScenarioIndex: 0,
  harmonyScore: 0,
  unlockedTerms: [],
  journal: [],
};

class HarmonyDeskController {
  private audio = new DeskAudio();
  private scene = new HarmonyDeskScene();
  private ui!: HarmonyUI;
  private phaserGame!: Phaser.Game;

  private screen: ScreenState = 'title';
  private scenarioIndex = 0;
  private score = 0;
  private highScore = 0;
  private stress = SCENARIOS[0].initialStress;
  private scaleValue = 50;
  private selectedTradition: TraditionId | null = null;
  private tutorialActive = false;
  private tutorialStep = 0;
  private tutorialCompleted = false;
  private resolvedCurrent = false;
  private lotusBlooming = false;
  private feedbackBanner: { kind: 'hint' | 'success'; text: string } | null = null;

  private unlockedTerms = new Set<string>();
  private pendingTermQueue: string[] = [];
  private activeTermPopup: GlossaryTerm | null = null;
  private journal: JournalEntry[] = [];
  private openModal: 'none' | 'glossary' | 'journal' = 'none';
  private hasSavedProgress = false;
  private sceneReady = false;
  private paused = false;
  private gamepadCooldown = 0;

  public async init(): Promise<void> {
    // Wait briefly for offline OFL fonts so Phaser canvas text renders crisply
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // ignore
    }

    const uiRoot = document.getElementById('ui-root');
    if (!uiRoot) throw new Error('Missing #ui-root');

    this.ui = new HarmonyUI(uiRoot, {
      onStart: (resume) => this.startGame(resume),
      onSelectTradition: (t) => this.selectTradition(t),
      onScaleChange: (v) => this.setScale(v, true),
      onApplyWisdom: () => this.applyWisdom(),
      onNextScenario: () => this.nextScenario(),
      onRestart: () => this.restartJourney(),
      onToggleMute: () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.renderUI();
      },
      onTutorialNext: () => this.advanceTutorial(),
      onTutorialSkip: () => this.skipTutorial(),
      onDismissTermPopup: () => this.dismissTermPopup(),
      onOpenTerm: (termId) => this.openTermDirectly(termId),
      onOpenGlossary: () => {
        this.audio.playClick();
        this.openModal = 'glossary';
        this.renderUI();
      },
      onOpenJournal: () => {
        this.audio.playClick();
        this.openModal = 'journal';
        this.renderUI();
      },
      onCloseModal: () => {
        this.audio.playClick();
        this.openModal = 'none';
        this.renderUI();
      },
    });

    this.scene.setCallbacks({
      onScaleDrag: (val) => this.setScale(val, true),
      onHeartbeatPulse: (s) => this.audio.playHeartbeat(s),
      onSceneReady: () => {
        this.sceneReady = true;
        this.syncScene();
      },
    });

    // Hydrate saved state safely
    await this.hydrateSave();

    // Start preloading audio in background
    void this.audio.preload();

    // Boot Phaser 4 full-viewport responsive scene
    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#F5EFE6',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    // Handle WebGL context loss gracefully
    const canvas = this.phaserGame.canvas;
    if (canvas) {
      canvas.style.touchAction = 'none';
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }

    this.bindKeyboardAndGamepad();
    this.registerPlatformAutoSave();
    this.exposeWindowHandle();
    this.renderUI();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
      const hi = await loadState<number>(HIGH_SCORE_KEY, 0);
      this.highScore = Number.isFinite(hi) ? hi : 0;
      if (saved && typeof saved === 'object') {
        this.tutorialCompleted = Boolean(saved.tutorialCompleted);
        const idx = Number.isFinite(saved.currentScenarioIndex)
          ? Math.max(0, Math.min(saved.currentScenarioIndex, SCENARIOS.length - 1))
          : 0;
        const sc = Number.isFinite(saved.harmonyScore) ? saved.harmonyScore : 0;
        const terms = Array.isArray(saved.unlockedTerms) ? saved.unlockedTerms : [];
        const jrn = Array.isArray(saved.journal) ? saved.journal : [];

        if (jrn.length > 0 && idx < SCENARIOS.length) {
          this.hasSavedProgress = true;
          this.scenarioIndex = idx;
          this.score = sc;
          this.unlockedTerms = new Set(terms);
          this.journal = jrn;
        }
      }
    } catch {
      // Fallback to defaults silently
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      tutorialCompleted: this.tutorialCompleted,
      currentScenarioIndex: this.scenarioIndex,
      harmonyScore: this.score,
      unlockedTerms: Array.from(this.unlockedTerms),
      journal: this.journal,
    };
  }

  private persistCheckpoint(): void {
    this.highScore = Math.max(this.highScore, this.score);
    void saveState(SAVE_KEY, this.buildSaveSnapshot());
    void saveState(HIGH_SCORE_KEY, this.highScore);
  }

  private registerPlatformAutoSave(): void {
    registerAutoSave(() => this.buildSaveSnapshot(), {
      intervalMs: 12000,
      key: SAVE_KEY,
    });
  }

  private bindKeyboardAndGamepad(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing' || this.tutorialActive || this.activeTermPopup) return;
      if (this.openModal !== 'none') {
        if (e.key === 'Escape') {
          this.openModal = 'none';
          this.renderUI();
        }
        return;
      }
      if (this.resolvedCurrent) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.nextScenario();
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.setScale(this.scaleValue - 5, true);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.setScale(this.scaleValue + 5, true);
      } else if (e.key === '1') {
        this.selectTradition('confucianism');
      } else if (e.key === '2') {
        this.selectTradition('daoism');
      } else if (e.key === '3') {
        this.selectTradition('buddhism');
      } else if (e.key === 'Enter') {
        if (this.selectedTradition) this.applyWisdom();
      }
    });

    // Optional hardware gamepad polling via rAF
    const pollGamepad = () => {
      if (!this.paused && this.screen === 'playing' && !this.resolvedCurrent && !this.tutorialActive) {
        const pads = navigator.getGamepads?.();
        const pad = pads?.[0];
        if (pad) {
          const axisX = pad.axes[0] ?? 0;
          if (Math.abs(axisX) > 0.25 && this.gamepadCooldown <= 0) {
            this.setScale(this.scaleValue + Math.sign(axisX) * 4, true);
            this.gamepadCooldown = 6;
          }
          if (pad.buttons[0]?.pressed && this.gamepadCooldown <= 0 && this.selectedTradition) {
            this.applyWisdom();
            this.gamepadCooldown = 18;
          }
        }
        if (this.gamepadCooldown > 0) this.gamepadCooldown--;
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
  }

  public startGame(resume = false): void {
    this.audio.unlockAndStartBgm();
    this.audio.playClick();

    if (!resume) {
      this.scenarioIndex = 0;
      this.score = 0;
      this.journal = [];
      this.hasSavedProgress = false;
      void deleteState(SAVE_KEY);
    }

    this.screen = 'playing';
    this.openModal = 'none';
    this.loadScenario(this.scenarioIndex, true);

    if (!this.tutorialCompleted && !resume) {
      this.tutorialActive = true;
      this.tutorialStep = 0;
    } else {
      this.tutorialActive = false;
      this.flushNextTermPopup();
    }

    this.syncScene();
    this.renderUI();
  }

  private loadScenario(index: number, queueTerms: boolean): void {
    const scenario = SCENARIOS[Math.max(0, Math.min(index, SCENARIOS.length - 1))];
    this.scenarioIndex = scenario.index;
    this.stress = scenario.initialStress;
    this.scaleValue = 50;
    this.selectedTradition = null;
    this.resolvedCurrent = false;
    this.lotusBlooming = false;
    this.feedbackBanner = null;

    if (queueTerms) {
      for (const tid of scenario.introTerms) {
        if (!this.unlockedTerms.has(tid) && GLOSSARY_TERMS[tid]) {
          this.unlockedTerms.add(tid);
          if (!this.pendingTermQueue.includes(tid)) {
            this.pendingTermQueue.push(tid);
          }
        }
      }
    }
  }

  private flushNextTermPopup(): void {
    if (this.tutorialActive) return;
    if (this.pendingTermQueue.length > 0) {
      const nextId = this.pendingTermQueue.shift()!;
      this.activeTermPopup = GLOSSARY_TERMS[nextId] ?? null;
      if (this.activeTermPopup) {
        this.audio.playPopup();
      }
    } else {
      this.activeTermPopup = null;
    }
  }

  public advanceTutorial(): void {
    this.audio.playClick();
    if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
      this.tutorialStep++;
    } else {
      this.tutorialActive = false;
      this.tutorialCompleted = true;
      this.persistCheckpoint();
      this.flushNextTermPopup();
    }
    this.renderUI();
  }

  public skipTutorial(): void {
    this.audio.playClick();
    this.tutorialActive = false;
    this.tutorialCompleted = true;
    this.persistCheckpoint();
    this.flushNextTermPopup();
    this.renderUI();
  }

  private dismissTermPopup(): void {
    this.audio.playClick();
    this.activeTermPopup = null;
    this.flushNextTermPopup();
    this.renderUI();
  }

  private openTermDirectly(termId: string): void {
    const t = GLOSSARY_TERMS[termId];
    if (!t) return;
    this.audio.playPopup();
    this.unlockedTerms.add(termId);
    this.activeTermPopup = t;
    this.renderUI();
  }

  public setScale(value: number, playSound = false): void {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    if (clamped === this.scaleValue) return;
    this.scaleValue = clamped;
    if (playSound) {
      this.audio.playScaleTick(clamped);
    }
    this.syncScene();
    this.renderUI();
  }

  public selectTradition(tradition: TraditionId): void {
    if (this.resolvedCurrent) return;
    this.audio.unlockAndStartBgm();
    this.audio.playClick();
    this.selectedTradition = tradition;
    this.syncScene();
    this.renderUI();
  }

  public applyWisdom(): void {
    if (this.screen !== 'playing' || this.resolvedCurrent || !this.selectedTradition) return;
    this.audio.unlockAndStartBgm();

    const scenario = SCENARIOS[this.scenarioIndex];
    const [minScale, maxScale] = scenario.idealScaleRange;
    const isRightTradition = this.selectedTradition === scenario.idealTradition;
    const isInScaleZone = this.scaleValue >= minScale && this.scaleValue <= maxScale;

    if (isRightTradition && isInScaleZone) {
      // Harmonious resolution!
      const center = (minScale + maxScale) * 0.5;
      const dist = Math.abs(this.scaleValue - center);
      const precisionBonus = Math.round(Math.max(0, 40 - dist * 2));
      const calmBonus = Math.round(Math.max(20, 100 - this.stress));
      const gained = 100 + precisionBonus + calmBonus;

      this.score += gained;
      this.stress = Math.max(12, Math.round(14 + dist * 0.6));
      this.resolvedCurrent = true;
      this.lotusBlooming = true;
      this.feedbackBanner = {
        kind: 'success',
        text: `${scenario.approaches[this.selectedTradition].feedbackIfChosen} (+${gained} Harmony)`,
      };

      // Record in Harmony Journal
      const existingIdx = this.journal.findIndex((j) => j.scenarioId === scenario.id);
      const entry: JournalEntry = {
        scenarioId: scenario.id,
        scenarioTitle: scenario.title,
        studentName: scenario.studentName,
        tradition: this.selectedTradition,
        scaleValue: this.scaleValue,
        finalStress: this.stress,
        realWorldToolName: scenario.realWorldToolName,
        realWorldToolSteps: scenario.realWorldToolSteps,
        reflection: scenario.resolutionReflection,
      };
      if (existingIdx >= 0) this.journal[existingIdx] = entry;
      else this.journal.push(entry);

      this.audio.playLotusBloom();
      if (navigator.vibrate) navigator.vibrate(15);
      this.persistCheckpoint();
    } else if (isRightTradition && !isInScaleZone) {
      // Right philosophy, needs balance scale adjustment
      this.stress = Math.min(96, this.stress + 8);
      this.feedbackBanner = {
        kind: 'hint',
        text:
          this.scaleValue < minScale ? scenario.balanceHintLow : scenario.balanceHintHigh,
      };
      this.audio.playTension();
      this.scene.triggerStressPulse();
    } else {
      // Mismatched philosophy
      this.stress = Math.min(98, this.stress + 12);
      this.feedbackBanner = {
        kind: 'hint',
        text: scenario.approaches[this.selectedTradition].feedbackIfChosen,
      };
      this.audio.playTension();
      this.scene.triggerStressPulse();
    }

    this.syncScene();
    this.renderUI();
  }

  public nextScenario(): void {
    if (!this.resolvedCurrent) return;
    this.audio.playClick();

    if (this.scenarioIndex >= SCENARIOS.length - 1) {
      this.screen = 'gameover';
      this.hasSavedProgress = false;
      void deleteState(SAVE_KEY);
      this.highScore = Math.max(this.highScore, this.score);
      void saveState(HIGH_SCORE_KEY, this.highScore);
      this.syncScene();
      this.renderUI();
      return;
    }

    this.loadScenario(this.scenarioIndex + 1, true);
    this.persistCheckpoint();
    this.flushNextTermPopup();
    this.syncScene();
    this.renderUI();
  }

  public restartJourney(): void {
    this.startGame(false);
  }

  private syncScene(): void {
    if (!this.sceneReady) return;
    this.scene.syncState({
      screen: this.screen,
      scenarioIndex: this.scenarioIndex,
      stress: this.stress,
      scaleValue: this.scaleValue,
      selectedTradition: this.selectedTradition,
      lotusBlooming: this.lotusBlooming,
    });
  }

  private renderUI(): void {
    this.ui.render({
      screen: this.screen,
      hasSavedProgress: this.hasSavedProgress,
      scenarioIndex: this.scenarioIndex,
      score: this.score,
      stress: this.stress,
      scaleValue: this.scaleValue,
      selectedTradition: this.selectedTradition,
      muted: this.audio.isMuted(),
      tutorialActive: this.tutorialActive,
      tutorialStep: this.tutorialStep,
      activeTermPopup: this.activeTermPopup,
      feedbackBanner: this.feedbackBanner,
      resolvedCurrent: this.resolvedCurrent,
      unlockedTerms: Array.from(this.unlockedTerms),
      journal: this.journal,
      openModal: this.openModal,
    });
  }

  private buildRuntimeState(): GameRuntimeState {
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.round(100 - this.stress)),
      scenarioIndex: this.scenarioIndex,
      totalScenarios: SCENARIOS.length,
      stress: this.stress,
      scaleValue: this.scaleValue,
      selectedTradition: this.selectedTradition,
      tutorialActive: this.tutorialActive,
      tutorialStep: this.tutorialStep,
      resolvedCurrent: this.resolvedCurrent,
      lotusBlooming: this.lotusBlooming,
      player: {
        x: this.scaleValue,
        y: this.stress,
        scaleValue: this.scaleValue,
        selectedTradition: this.selectedTradition,
      },
    };
  }

  private exposeWindowHandle(): void {
    const controller = this;
    window.game = {
      get state() {
        return controller.buildRuntimeState();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (controller.sceneReady) {
            controller.scene.stepSimulation(dt);
          }
        }
      },
      pause() {
        controller.paused = true;
        controller.phaserGame.scene.pause('HarmonyDeskScene');
      },
      resume() {
        controller.paused = false;
        controller.phaserGame.scene.resume('HarmonyDeskScene');
      },
      startGame() {
        controller.startGame(false);
      },
      setScale(val: number) {
        controller.setScale(val, false);
      },
      selectTradition(t: TraditionId) {
        controller.selectTradition(t);
      },
      applyWisdom() {
        controller.applyWisdom();
      },
      nextScenario() {
        controller.nextScenario();
      },
      skipTutorial() {
        controller.skipTutorial();
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new HarmonyDeskController();
  void app.init();
});
