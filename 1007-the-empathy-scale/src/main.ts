import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SCENARIOS } from './data/scenarios';
import { gameAudio } from './audio';
import { EmpathyScene } from './scenes/EmpathyScene';
import { OverlayUI } from './ui/OverlayUI';
import type { GameScreen, MediationLogEntry, SavedProgress } from './types';

const STORAGE_KEY = 'empathy_scale_v1';

class EmpathyGameApp {
  private game!: Phaser.Game;
  private scene!: EmpathyScene;
  private ui: OverlayUI;

  private screen: GameScreen = 'title';
  private scenarioIndex = 0;
  private discoveredClues = new Set<number>();
  private score = 0;
  private tutorialStep = 0;
  private currentDialogueChosen = false;
  private currentScenarioPoints = 0;

  private unlockedToolkits: string[] = [];
  private mediationLog: MediationLogEntry[] = [];
  private bestScore = 0;

  constructor() {
    this.ui = new OverlayUI();
    this.ui.setStartReady(false);
    this.wireUIEvents();
    this.boot();
  }

  private async boot(): Promise<void> {
    // Load saved progress safely
    try {
      const saved = await loadState<SavedProgress>(STORAGE_KEY, {
        bestScore: 0,
        unlockedToolkits: [],
        mediationLog: [],
      });
      this.bestScore = saved.bestScore || 0;
      this.unlockedToolkits = Array.isArray(saved.unlockedToolkits) ? saved.unlockedToolkits : [];
      this.mediationLog = Array.isArray(saved.mediationLog) ? saved.mediationLog : [];
    } catch {
      // Fallback to fresh session
    }

    // Wait for local OFL comic fonts so Phaser text renders crisply
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => undefined);
    }

    // Start preloading audio in background
    void gameAudio.init();
    this.ui.updateMuteButton(gameAudio.isMuted());

    this.scene = new EmpathyScene({
      onClueClicked: (clueIdx) => this.handleClueDiscovery(clueIdx),
      onSceneReady: () => {
        this.ui.setStartReady(true);
        this.ui.renderToolkitAndLog(this.unlockedToolkits, this.mediationLog);
        this.ui.updateScore(this.score, this.unlockedToolkits.length);
        this.registerWindowHandle();
      },
    });

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      backgroundColor: '#2b211b',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    // Handle WebGL context loss gracefully
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  private wireUIEvents(): void {
    this.ui.on('start', () => {
      this.startNewRun();
    });

    this.ui.on('uiClick', () => {
      gameAudio.playSfx('click');
    });

    this.ui.on('toggleMute', () => {
      const muted = gameAudio.toggleMute();
      this.ui.updateMuteButton(muted);
    });

    this.ui.on('cardHint', (clueIndex) => {
      this.scene.pulseClueHint(clueIndex);
    });

    this.ui.on('openRewriter', () => {
      const scenario = SCENARIOS[this.scenarioIndex];
      this.ui.openDialogueRewriter(scenario);
    });

    this.ui.on('selectDialogue', (optionIndex) => {
      this.handleDialogueSelection(optionIndex);
    });

    this.ui.on('nextScenario', () => {
      this.advanceScenario();
    });

    this.ui.on('playAgain', () => {
      this.startNewRun();
    });
  }

  public startNewRun(): void {
    gameAudio.unlockAndStartBgm();
    gameAudio.playSfx('click');

    this.screen = 'playing';
    this.scenarioIndex = 0;
    this.score = 0;
    this.tutorialStep = 1;
    this.mediationLog = [];

    this.ui.showPlayingUI();
    this.loadCurrentScenario(true);
  }

  private loadCurrentScenario(isFirstTutorial: boolean): void {
    const scenario = SCENARIOS[this.scenarioIndex];
    this.discoveredClues.clear();
    this.currentDialogueChosen = false;
    this.currentScenarioPoints = 0;

    this.scene.loadScenario(this.scenarioIndex, true);
    this.scene.setActivePlay(true);
    this.ui.renderScenario(scenario);
    this.ui.updateScore(this.score, this.unlockedToolkits.length);
    this.ui.renderToolkitAndLog(this.unlockedToolkits, this.mediationLog);

    if (isFirstTutorial) {
      this.ui.setTutorialHint(
        'Step 1: Tap the glowing clues in the classroom to flip the harsh judgment cards!'
      );
      this.ui.showConceptWizard(scenario, true);
    } else {
      this.ui.setTutorialHint(
        `Investigate all ${scenario.clues.length} glowing clues in the scene to uncover hidden context.`
      );
      this.ui.showConceptWizard(scenario, false);
    }
  }

  public handleClueDiscovery(clueIndex: number): void {
    if (this.screen !== 'playing') return;
    const scenario = SCENARIOS[this.scenarioIndex];
    if (clueIndex < 0 || clueIndex >= scenario.clues.length) return;
    if (this.discoveredClues.has(clueIndex)) return;

    this.discoveredClues.add(clueIndex);
    this.score += 25;

    gameAudio.playSfx('clue');
    setTimeout(() => gameAudio.playSfx('flip'), 110);
    setTimeout(() => gameAudio.playSfx('scale'), 240);

    this.scene.markClueDiscovered(clueIndex);
    this.ui.flipClueCard(clueIndex, this.discoveredClues.size, scenario.clues.length);
    this.ui.updateScore(this.score, this.unlockedToolkits.length);

    if (this.discoveredClues.size === 1 && this.scenarioIndex === 0) {
      this.tutorialStep = 2;
      this.ui.setTutorialHint(
        'Awesome flip! Notice the Balance Scale tipping? Find the remaining 2 glowing clues!'
      );
    } else if (this.discoveredClues.size < scenario.clues.length) {
      const rem = scenario.clues.length - this.discoveredClues.size;
      this.ui.setTutorialHint(
        `Great eye! ${rem} more hidden situational ${rem === 1 ? 'clue' : 'clues'} left in this scene.`
      );
    } else {
      this.tutorialStep = 3;
      this.ui.setTutorialHint(
        'All situational context uncovered! Tap "Rewrite Dialogue →" to rebalance the conversation.'
      );
    }
  }

  public handleDialogueSelection(optionIndex: number): void {
    const scenario = SCENARIOS[this.scenarioIndex];
    const option = scenario.dialogueOptions[optionIndex];
    if (!option) return;

    // Allow trying again for a higher grade on the same scenario without double-counting points
    if (this.currentDialogueChosen) {
      this.score -= this.currentScenarioPoints;
    }
    this.currentDialogueChosen = true;
    this.currentScenarioPoints = option.points;
    this.score += option.points;

    if (option.grade.startsWith('A')) {
      gameAudio.playSfx('grade_a');
    } else {
      gameAudio.playSfx('grade_b');
    }

    // Unlock this scenario's real-world toolkit item
    if (!this.unlockedToolkits.includes(scenario.toolkit.id)) {
      this.unlockedToolkits.push(scenario.toolkit.id);
      setTimeout(() => gameAudio.playSfx('unlock'), 320);
    }

    // Upsert mediation log entry for this scenario
    const entry: MediationLogEntry = {
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      biasName: scenario.concept.biasName,
      chosenQuote: option.text,
      grade: option.grade,
      points: option.points,
    };
    const existingIdx = this.mediationLog.findIndex((e) => e.scenarioId === scenario.id);
    if (existingIdx >= 0) {
      this.mediationLog[existingIdx] = entry;
    } else {
      this.mediationLog.push(entry);
    }

    this.scene.markDialogueBalanced(option.grade);
    this.ui.updateScore(this.score, this.unlockedToolkits.length);
    this.ui.renderToolkitAndLog(this.unlockedToolkits, this.mediationLog);
    this.ui.showDialogueGrade(
      option,
      this.scenarioIndex === SCENARIOS.length - 1,
      scenario.toolkit.title
    );
    this.ui.setTutorialHint(null);

    void this.persistProgress();
  }

  private advanceScenario(): void {
    if (this.scenarioIndex < SCENARIOS.length - 1) {
      this.scenarioIndex++;
      this.loadCurrentScenario(false);
    } else {
      this.screen = 'gameover';
      this.scene.setActivePlay(false);
      this.ui.showSummary(this.score, this.mediationLog);
      void this.persistProgress();
    }
  }

  private async persistProgress(): Promise<void> {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
    }
    try {
      await saveState<SavedProgress>(STORAGE_KEY, {
        bestScore: this.bestScore,
        unlockedToolkits: this.unlockedToolkits,
        mediationLog: this.mediationLog,
      });
    } catch {
      // Non-fatal
    }
  }

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state() {
        const scenario = SCENARIOS[app.scenarioIndex];
        return {
          screen: app.screen,
          score: app.score,
          lives: 3,
          scenarioIndex: app.scenarioIndex,
          scenarioId: scenario.id,
          cluesFound: app.discoveredClues.size,
          totalClues: scenario.clues.length,
          scaleBalance: app.scene ? app.scene.getScaleBalance() : -1,
          unlockedToolkits: app.unlockedToolkits.length,
          tutorialStep: app.tutorialStep,
          player: {
            name: 'Peer Mediator',
            role: 'Interpersonal Psychology Mediator',
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.scene?.stepSimulation(dt);
        }
      },
      pause() {
        app.game?.loop.sleep();
      },
      resume() {
        app.game?.loop.wake();
      },
      startGame() {
        app.startNewRun();
      },
      discoverClue(index: number) {
        app.handleClueDiscovery(index);
      },
      openRewriter() {
        const scenario = SCENARIOS[app.scenarioIndex];
        app.ui.openDialogueRewriter(scenario);
      },
      selectDialogue(index: number) {
        app.handleDialogueSelection(index);
      },
    };
  }
}

new EmpathyGameApp();
