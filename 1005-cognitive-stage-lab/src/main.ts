import Phaser from 'phaser';
import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { CASES, UPGRADES, ageToStage, getStageInfo } from './data/curriculum';
import { LabScene } from './scenes/LabScene';
import type {
  CalibrationResult,
  ConceptId,
  GameHandle,
  GameSaveData,
  ScaffoldingLevel,
  UpgradeId,
  ZpdState,
} from './types';
import { WorkshopUI } from './ui/WorkshopUI';

const SAVE_KEY = 'cognitive_stage_lab_save_v1';

const DEFAULT_SAVE: GameSaveData = {
  schemaVersion: 1,
  researchPoints: 0,
  totalMastered: 0,
  currentCaseIndex: 0,
  completedCaseIds: [],
  unlockedUpgrades: [],
  seenConcepts: [],
  tutorialDone: false,
};

function sanitizeSave(raw: unknown): GameSaveData {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  const obj = raw as Partial<GameSaveData>;
  const caseIdx = Number.isFinite(obj.currentCaseIndex)
    ? Math.max(0, Math.min(CASES.length - 1, Math.floor(obj.currentCaseIndex!)))
    : 0;
  return {
    schemaVersion: 1,
    researchPoints: Number.isFinite(obj.researchPoints) ? Math.max(0, obj.researchPoints!) : 0,
    totalMastered: Number.isFinite(obj.totalMastered) ? Math.max(0, obj.totalMastered!) : 0,
    currentCaseIndex: caseIdx,
    completedCaseIds: Array.isArray(obj.completedCaseIds) ? obj.completedCaseIds : [],
    unlockedUpgrades: Array.isArray(obj.unlockedUpgrades) ? obj.unlockedUpgrades : [],
    seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts : [],
    tutorialDone: Boolean(obj.tutorialDone),
  };
}

class CognitiveStageLabApp {
  private readonly audio = new LabAudio();
  private readonly labScene = new LabScene();
  private game!: Phaser.Game;
  private ui!: WorkshopUI;

  private save: GameSaveData = structuredClone(DEFAULT_SAVE);
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private sliderAge = 6;
  private scaffolding: ScaffoldingLevel = 2;
  private caseMastered = false;
  private demoPlayed = false;
  private feedbackText = '';
  private feedbackKind: 'none' | 'success' | 'nudge' = 'none';
  private tutorialStep = -1;
  private activeConceptModal: ConceptId | null = null;
  private upgradesOpen = false;
  private glossaryOpen = false;
  private sceneReady = false;
  private paused = false;

  async boot(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => undefined);
    }

    const loaded = await loadState<GameSaveData | null>(SAVE_KEY, null);
    this.save = sanitizeSave(loaded);

    const uiRoot = document.getElementById('ui-root');
    if (!uiRoot) throw new Error('Missing #ui-root');

    this.ui = new WorkshopUI(uiRoot, {
      onStartWorkshop: (continueSaved) => this.startWorkshop(continueSaved),
      onRunDemo: () => this.runDemo(),
      onSliderChange: (age) => this.setSliderAge(age),
      onScaffoldChange: (lvl) => this.setScaffolding(lvl),
      onApplyCalibration: () => this.applyCalibration(),
      onNextCase: () => this.nextCase(),
      onBuyUpgrade: (id) => this.buyUpgrade(id),
      onToggleMute: () => this.toggleMute(),
      onTutorialComplete: () => this.completeTutorial(),
      onConceptDismiss: () => this.dismissConceptModal(),
      onRestartWorkshop: () => this.restartWorkshop(),
      onSetUpgradesOpen: (open) => {
        this.audio.playSfx('ui_click');
        this.upgradesOpen = open;
        if (open) this.glossaryOpen = false;
        this.renderUI();
      },
      onSetGlossaryOpen: (open) => {
        this.audio.playSfx('ui_click');
        this.glossaryOpen = open;
        if (open) this.upgradesOpen = false;
        this.renderUI();
      },
    });

    this.labScene.setCallbacks({
      onTableDemoClick: () => {
        if (this.screen === 'playing' && this.tutorialStep < 0 && !this.activeConceptModal) {
          this.runDemo();
        }
      },
      onReady: () => {
        this.sceneReady = true;
        this.syncSceneToCurrentCase();
        this.renderUI();
      },
    });

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#f3dfbd',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.labScene],
    });

    // Guard against WebGL context loss
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12000 });
    this.registerKeyboardShortcuts();
    this.exposeWindowHandle();
    this.renderUI();
  }

  private getCurrentCase() {
    return CASES[this.save.currentCaseIndex] ?? CASES[0];
  }

  private computeZpdState(): ZpdState {
    if (this.caseMastered) return 'mastered';
    const c = this.getCurrentCase();
    if (this.scaffolding < c.zpdMin) return 'frustrated';
    if (this.scaffolding > c.zpdMax) return 'bored';
    return 'zpd';
  }

  private startWorkshop(continueSaved = true): void {
    void this.audio.initAndUnlock();
    this.audio.playSfx('ui_click');

    if (!continueSaved) {
      this.save = structuredClone(DEFAULT_SAVE);
      void deleteState(SAVE_KEY);
    }

    this.screen = 'playing';
    this.caseMastered = false;
    this.demoPlayed = false;
    this.feedbackText = '';
    this.feedbackKind = 'none';
    this.upgradesOpen = false;
    this.glossaryOpen = false;

    this.resetControlsForCase();
    this.syncSceneToCurrentCase();

    if (!this.save.tutorialDone) {
      this.tutorialStep = 0;
    } else {
      this.maybeTriggerConceptPopup();
    }

    this.renderUI();
  }

  private restartWorkshop(): void {
    void this.audio.initAndUnlock();
    this.audio.playSfx('ui_click');
    this.save = {
      ...structuredClone(DEFAULT_SAVE),
      tutorialDone: true,
    };
    void saveState(SAVE_KEY, this.save);
    this.screen = 'playing';
    this.caseMastered = false;
    this.demoPlayed = false;
    this.feedbackText = '';
    this.feedbackKind = 'none';
    this.resetControlsForCase();
    this.syncSceneToCurrentCase();
    this.renderUI();
  }

  private resetControlsForCase(): void {
    // Start slider at a neutral age so the player actively calibrates
    const c = this.getCurrentCase();
    this.sliderAge = c.targetStage === 'preoperational' ? 9 : 4;
    this.scaffolding = c.zpdMin >= 3 ? 1 : 4;
  }

  private syncSceneToCurrentCase(): void {
    if (!this.sceneReady) return;
    this.labScene.setTitleMode(this.screen === 'title');
    this.labScene.loadCase(
      this.getCurrentCase(),
      ageToStage(this.sliderAge),
      this.scaffolding,
      this.save.unlockedUpgrades,
    );
  }

  private completeTutorial(): void {
    this.audio.playSfx('ui_click');
    this.tutorialStep = -1;
    this.save.tutorialDone = true;
    void saveState(SAVE_KEY, this.save);
    this.maybeTriggerConceptPopup();
    this.renderUI();
  }

  private maybeTriggerConceptPopup(): void {
    const c = this.getCurrentCase();
    if (!this.save.seenConcepts.includes(c.introConcept)) {
      this.activeConceptModal = c.introConcept;
      this.save.seenConcepts.push(c.introConcept);
      void saveState(SAVE_KEY, this.save);
    }
  }

  private dismissConceptModal(): void {
    this.audio.playSfx('ui_click');
    this.activeConceptModal = null;
    this.renderUI();
  }

  private runDemo(): void {
    void this.audio.initAndUnlock();
    const c = this.getCurrentCase();
    this.demoPlayed = true;
    if (this.tutorialStep === 0) {
      this.tutorialStep = 1;
    }
    if (this.sceneReady) {
      this.labScene.triggerDemo();
    }

    if (c.demoType === 'conservation') {
      this.audio.playSfx('pour_water');
    } else if (c.demoType === 'object_permanence') {
      this.audio.playSfx('cloth_whoosh');
    } else if (c.demoType === 'balance_scale') {
      this.audio.playSfx('scale_clink');
    } else {
      this.audio.playSfx('ui_click');
    }

    this.feedbackKind = 'none';
    this.feedbackText = '';
    this.renderUI();
  }

  private setSliderAge(ageYears: number): void {
    const clamped = Math.max(0, Math.min(15, ageYears));
    if (clamped !== this.sliderAge) {
      this.sliderAge = clamped;
      if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
      }
      this.audio.playSfx('ui_slider', { volume: 0.4 });
      if (this.sceneReady) {
        this.labScene.updateLivePreview(
          ageToStage(this.sliderAge),
          this.scaffolding,
          this.caseMastered,
        );
      }
      this.renderUI();
    }
  }

  private setScaffolding(level: ScaffoldingLevel): void {
    this.scaffolding = level;
    if (this.tutorialStep === 2) {
      this.completeTutorial();
      return;
    }
    this.audio.playSfx('ui_click', { volume: 0.55 });
    if (this.sceneReady) {
      this.labScene.updateLivePreview(
        ageToStage(this.sliderAge),
        this.scaffolding,
        this.caseMastered,
      );
    }
    this.renderUI();
  }

  private applyCalibration(): CalibrationResult {
    void this.audio.initAndUnlock();
    const c = this.getCurrentCase();
    const chosenStage = ageToStage(this.sliderAge);
    const stageCorrect = chosenStage === c.targetStage;
    const zpdState = this.computeZpdState();

    if (stageCorrect && zpdState === 'zpd') {
      this.caseMastered = true;
      let bonus = 0;
      if (c.demoType === 'conservation' && this.save.unlockedUpgrades.includes('beaker_markings')) {
        bonus += 15;
      }
      if (c.demoType === 'object_permanence' && this.save.unlockedUpgrades.includes('xray_cloth')) {
        bonus += 15;
      }
      if (
        (c.demoType === 'theory_of_mind' || c.demoType === 'balance_scale') &&
        this.save.unlockedUpgrades.includes('thought_lens')
      ) {
        bonus += 20;
      }

      const pointsAwarded = c.basePoints + bonus;
      this.save.researchPoints += pointsAwarded;
      if (!this.save.completedCaseIds.includes(c.id)) {
        this.save.completedCaseIds.push(c.id);
        this.save.totalMastered = this.save.completedCaseIds.length;
      }
      void saveState(SAVE_KEY, this.save);

      this.audio.playSfx('chime_mastery');
      if (this.sceneReady) {
        this.labScene.triggerMasteryWave(pointsAwarded);
      }

      this.feedbackKind = 'success';
      this.feedbackText = `${c.masteryInsight} (+${pointsAwarded} Research Points!)`;
      this.renderUI();

      return {
        success: true,
        stageCorrect: true,
        zpdState: 'mastered',
        pointsAwarded,
        message: this.feedbackText,
      };
    }

    // Constructive, warm educational nudge
    this.audio.playSfx('gentle_nudge');
    const targetInfo = getStageInfo(c.targetStage);
    const hints: string[] = [];
    if (!stageCorrect) {
      hints.push(
        `Check the Number Line: ${c.studentName} is ${c.ageLabel}, which falls in ${targetInfo.name} (${targetInfo.ageLabel}).`,
      );
    }
    if (zpdState === 'frustrated') {
      hints.push(
        `${c.studentName} looks frustrated—this needs a little MORE Scaffolding support to reach their ZPD.`,
      );
    } else if (zpdState === 'bored') {
      hints.push(
        `${c.studentName} looks bored—too much help! Try LOWERING Scaffolding to keep them in their ZPD.`,
      );
    }

    this.feedbackKind = 'nudge';
    this.feedbackText = hints.join(' ');
    this.renderUI();

    return {
      success: false,
      stageCorrect,
      zpdState,
      pointsAwarded: 0,
      message: this.feedbackText,
    };
  }

  private nextCase(): void {
    this.audio.playSfx('ui_click');
    if (this.save.currentCaseIndex + 1 >= CASES.length) {
      this.screen = 'gameover';
      this.audio.playSfx('upgrade_unlock');
      void saveState(SAVE_KEY, this.save);
      this.renderUI();
      return;
    }

    this.save.currentCaseIndex += 1;
    this.caseMastered = false;
    this.demoPlayed = false;
    this.feedbackText = '';
    this.feedbackKind = 'none';
    this.resetControlsForCase();
    this.syncSceneToCurrentCase();
    this.maybeTriggerConceptPopup();
    void saveState(SAVE_KEY, this.save);
    this.renderUI();
  }

  private buyUpgrade(id: UpgradeId): boolean {
    const item = UPGRADES.find((u) => u.id === id);
    if (!item) return false;
    if (this.save.unlockedUpgrades.includes(id)) return false;
    if (this.save.researchPoints < item.cost) return false;

    this.save.researchPoints -= item.cost;
    this.save.unlockedUpgrades.push(id);
    void saveState(SAVE_KEY, this.save);

    this.audio.playSfx('upgrade_unlock');
    if (this.sceneReady) {
      this.labScene.setUpgrades(this.save.unlockedUpgrades);
    }
    this.renderUI();
    return true;
  }

  private toggleMute(): void {
    void this.audio.initAndUnlock();
    this.audio.toggleMute();
    this.renderUI();
  }

  private registerKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startWorkshop(this.save.completedCaseIds.length > 0);
        return;
      }
      if (this.screen !== 'playing') return;
      if (this.activeConceptModal || this.upgradesOpen || this.glossaryOpen) {
        if (e.key === 'Escape') {
          this.activeConceptModal = null;
          this.upgradesOpen = false;
          this.glossaryOpen = false;
          this.renderUI();
        }
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.setSliderAge(this.sliderAge - 1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.setSliderAge(this.sliderAge + 1);
      } else if (e.key >= '1' && e.key <= '4') {
        this.setScaffolding(parseInt(e.key, 10) as ScaffoldingLevel);
      } else if (e.key === ' ') {
        e.preventDefault();
        this.runDemo();
      } else if (e.key === 'Enter') {
        if (this.caseMastered) this.nextCase();
        else this.applyCalibration();
      }
    });
  }

  private renderUI(): void {
    this.ui.render({
      screen: this.screen,
      hasSavedProgress: this.save.completedCaseIds.length > 0 || this.save.currentCaseIndex > 0,
      researchPoints: this.save.researchPoints,
      caseIndex: this.save.currentCaseIndex,
      totalCases: CASES.length,
      masteredCount: this.save.totalMastered,
      currentCase: this.getCurrentCase(),
      sliderAge: this.sliderAge,
      scaffolding: this.scaffolding,
      caseMastered: this.caseMastered,
      demoPlayed: this.demoPlayed,
      unlockedUpgrades: this.save.unlockedUpgrades,
      seenConcepts: this.save.seenConcepts,
      muted: this.audio.isMuted(),
      feedbackText: this.feedbackText,
      feedbackKind: this.feedbackKind,
      tutorialStep: this.tutorialStep,
      activeConceptModal: this.activeConceptModal,
      upgradesOpen: this.upgradesOpen,
      glossaryOpen: this.glossaryOpen,
    });
  }

  private exposeWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        const c = self.getCurrentCase();
        return {
          screen: self.screen,
          score: self.save.researchPoints,
          lives: 3,
          caseIndex: self.save.currentCaseIndex,
          totalCases: CASES.length,
          masteredCount: self.save.totalMastered,
          sliderAge: self.sliderAge,
          selectedStage: ageToStage(self.sliderAge),
          scaffolding: self.scaffolding,
          zpdState: self.computeZpdState(),
          demoPlayed: self.demoPlayed,
          upgrades: [...self.save.unlockedUpgrades],
          player: {
            name: c.studentName,
            stage: c.targetStage,
            expressionFrame: self.labScene.getExpressionFrame(),
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (self.sceneReady) {
            self.labScene.stepSimulation(dt);
          }
        }
      },
      pause() {
        self.paused = true;
        self.game?.scene?.pause('LabScene');
      },
      resume() {
        self.paused = false;
        self.game?.scene?.resume('LabScene');
      },
      startWorkshop() {
        self.startWorkshop(false);
      },
      runDemo() {
        self.runDemo();
      },
      setCalibration(ageYears: number, scaffolding: ScaffoldingLevel) {
        self.setSliderAge(ageYears);
        self.setScaffolding(scaffolding);
      },
      applyCalibration() {
        return self.applyCalibration();
      },
      nextCase() {
        self.nextCase();
      },
      buyUpgrade(id: UpgradeId) {
        return self.buyUpgrade(id);
      },
      dismissModal() {
        self.tutorialStep = -1;
        self.activeConceptModal = null;
        self.upgradesOpen = false;
        self.glossaryOpen = false;
        self.renderUI();
      },
    };
    window.game = handle;
  }
}

const app = new CognitiveStageLabApp();
void app.boot();
