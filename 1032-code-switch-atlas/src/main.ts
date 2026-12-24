import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { AtlasAudio } from './audio';
import { DIALECT_RULES, GLOSSARY_TERMS, SCENARIOS, SCENARIO_ORDER } from './data/linguistics';
import { AtlasScene, SceneBusEvents } from './scenes/AtlasScene';
import { OverlayController, OverlayRenderState } from './ui/OverlayController';
import { DialogueChoice, SavedProgress, ScenarioId, ScreenMode } from './types';

const SAVE_KEY = 'code_switch_atlas_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  schemaVersion: 1,
  discoveredRules: [],
  seenConcepts: [],
  completedScenarios: [],
  tutorialCompleted: false,
  comfortByScenario: {
    kitchen: 45,
    court: 45,
    townhall: 45
  },
  totalScore: 0
};

function sanitizeProgress(raw: unknown): SavedProgress {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_PROGRESS);
  const r = raw as Partial<SavedProgress>;
  const validRuleIds = new Set(Object.keys(DIALECT_RULES));
  const validConceptIds = new Set(Object.keys(GLOSSARY_TERMS));
  const validScenarios = new Set<ScenarioId>(SCENARIO_ORDER);

  const comfort = r.comfortByScenario && typeof r.comfortByScenario === 'object'
    ? r.comfortByScenario
    : DEFAULT_PROGRESS.comfortByScenario;

  return {
    schemaVersion: 1,
    discoveredRules: Array.isArray(r.discoveredRules)
      ? r.discoveredRules.filter((id): id is string => typeof id === 'string' && validRuleIds.has(id))
      : [],
    seenConcepts: Array.isArray(r.seenConcepts)
      ? r.seenConcepts.filter((id): id is string => typeof id === 'string' && validConceptIds.has(id))
      : [],
    completedScenarios: Array.isArray(r.completedScenarios)
      ? r.completedScenarios.filter((id): id is ScenarioId => validScenarios.has(id as ScenarioId))
      : [],
    tutorialCompleted: Boolean(r.tutorialCompleted),
    comfortByScenario: {
      kitchen: Number.isFinite(comfort.kitchen) ? Math.max(0, Math.min(100, comfort.kitchen)) : 45,
      court: Number.isFinite(comfort.court) ? Math.max(0, Math.min(100, comfort.court)) : 45,
      townhall: Number.isFinite(comfort.townhall) ? Math.max(0, Math.min(100, comfort.townhall)) : 45
    },
    totalScore: Number.isFinite(r.totalScore) ? Math.max(0, Math.round(r.totalScore as number)) : 0
  };
}

class CodeSwitchAtlasApp {
  private bus = new EventEmitter<SceneBusEvents>();
  private audio = new AtlasAudio();
  private atlasScene: AtlasScene;
  private game: Phaser.Game;
  private overlay: OverlayController;
  private state: OverlayRenderState;
  private unsubscribeAutoSave?: () => void;

  constructor(progress: SavedProgress) {
    this.state = {
      mode: 'title',
      activeScenario: null,
      turnIndex: 0,
      comfort: 45,
      progress,
      tutorialStep: 0,
      activeFeedback: null,
      activeConceptPopup: null,
      activeRulePopup: null,
      notebookOpen: false,
      glossaryOpen: false,
      muted: this.audio.isMuted(),
      sceneReady: false
    };

    this.atlasScene = new AtlasScene(this.bus);

    const container = document.getElementById('game-container');
    if (!container) throw new Error('Missing #game-container');

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#1E2D40',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
      },
      scene: [this.atlasScene]
    });

    // Guard against WebGL context loss
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    const uiRoot = document.getElementById('ui-overlay');
    if (!uiRoot) throw new Error('Missing #ui-overlay');

    this.overlay = new OverlayController(uiRoot, {
      onStartFieldwork: () => this.handleStartFieldwork(),
      onExploreMap: () => this.handleOpenMap(),
      onSelectScenario: (id) => this.startScenario(id),
      onOpenMap: () => this.handleOpenMap(),
      onToggleMute: () => this.handleToggleMute(),
      onChooseResponse: (choice) => this.handleChooseResponse(choice),
      onAdvanceTurn: () => this.handleAdvanceTurn(),
      onCollectRule: (ruleId) => this.handleCollectRule(ruleId),
      onFinishTutorial: () => this.handleFinishTutorial(),
      onDismissConcept: (conceptId) => this.handleDismissConcept(conceptId),
      onPlayAgain: () => this.handlePlayAgain(),
      onSfx: (name) => this.audio.playSfx(name)
    });

    this.bus.on('scene:ready', () => {
      this.state.sceneReady = true;
      this.syncAndRender();
    });

    this.bus.on('map:select', (scenarioId) => {
      void this.audio.initOnGesture();
      this.startScenario(scenarioId);
    });

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({ [SAVE_KEY]: this.state.progress }),
      { intervalMs: 12000 }
    );

    window.addEventListener('beforeunload', () => {
      this.unsubscribeAutoSave?.();
    });

    this.registerWindowHandle();
    this.syncAndRender();
  }

  private persist(): void {
    void saveState(SAVE_KEY, this.state.progress);
  }

  private handleStartFieldwork(): void {
    void this.audio.initOnGesture();
    this.audio.playSfx('transition');
    // Onboarding starts right at Family Dinner!
    this.startScenario('kitchen');
  }

  private handleOpenMap(): void {
    void this.audio.initOnGesture();
    this.audio.playSfx('transition');
    this.state = {
      ...this.state,
      mode: 'map',
      activeScenario: null,
      activeFeedback: null,
      activeConceptPopup: null,
      activeRulePopup: null,
      notebookOpen: false,
      glossaryOpen: false,
      tutorialStep: 0
    };
    this.syncAndRender();
  }

  public startScenario(id: ScenarioId): void {
    void this.audio.initOnGesture();
    this.audio.playSfx('transition');

    const isKitchenTutorial = id === 'kitchen' && !this.state.progress.tutorialCompleted;
    const scenario = SCENARIOS[id];
    const firstTurn = scenario.turns[0];
    const conceptToIntro =
      !isKitchenTutorial &&
      firstTurn?.introduceConceptId &&
      !this.state.progress.seenConcepts.includes(firstTurn.introduceConceptId)
        ? GLOSSARY_TERMS[firstTurn.introduceConceptId] ?? null
        : null;

    this.state = {
      ...this.state,
      mode: 'scenario',
      activeScenario: id,
      turnIndex: 0,
      comfort: Math.max(45, this.state.progress.comfortByScenario[id] || 45),
      tutorialStep: isKitchenTutorial ? 1 : 0,
      activeFeedback: null,
      activeConceptPopup: conceptToIntro,
      activeRulePopup: null,
      notebookOpen: false,
      glossaryOpen: false
    };

    this.syncAndRender();
  }

  private handleFinishTutorial(): void {
    this.state.progress.tutorialCompleted = true;
    this.state.tutorialStep = 0;

    // Show first concept pop-up if not seen yet
    const scenario = this.state.activeScenario ? SCENARIOS[this.state.activeScenario] : null;
    const turn = scenario?.turns[this.state.turnIndex];
    if (
      turn?.introduceConceptId &&
      !this.state.progress.seenConcepts.includes(turn.introduceConceptId)
    ) {
      this.state.activeConceptPopup = GLOSSARY_TERMS[turn.introduceConceptId] ?? null;
    }

    this.persist();
    this.syncAndRender();
  }

  private handleDismissConcept(conceptId: string): void {
    this.audio.playSfx('pop');
    if (!this.state.progress.seenConcepts.includes(conceptId)) {
      this.state.progress.seenConcepts.push(conceptId);
      this.persist();
    }
    this.state.activeConceptPopup = null;
    this.syncAndRender();
  }

  private handleCollectRule(ruleId: string): void {
    const rule = DIALECT_RULES[ruleId];
    if (!rule) return;
    void this.audio.initOnGesture();

    const isNew = !this.state.progress.discoveredRules.includes(ruleId);
    if (isNew) {
      this.state.progress.discoveredRules.push(ruleId);
      this.state.progress.totalScore += 100;
      this.audio.playSfx('notebook');
      this.atlasScene.triggerBurst('gold');
      this.persist();
    } else {
      this.audio.playSfx('pop');
    }

    this.state.activeRulePopup = rule;
    this.syncAndRender();
  }

  private handleChooseResponse(choice: DialogueChoice): void {
    void this.audio.initOnGesture();
    if (!this.state.activeScenario) return;

    const nextComfort = Math.max(20, Math.min(100, this.state.comfort + choice.comfortDelta));
    this.state.comfort = nextComfort;
    this.state.progress.comfortByScenario[this.state.activeScenario] = nextComfort;

    if (choice.isMatch) {
      this.state.progress.totalScore += 150;
      this.audio.playSfx('comfort');
      this.atlasScene.triggerBurst(choice.burstColor ?? 'warm');
      this.state.activeFeedback = { choice, canAdvance: true };
      this.persist();
    } else {
      this.audio.playSfx('hint');
      this.state.activeFeedback = { choice, canAdvance: false };
    }

    this.syncAndRender();
  }

  private handleAdvanceTurn(): void {
    if (!this.state.activeScenario) return;
    const scenario = SCENARIOS[this.state.activeScenario];
    const nextIdx = this.state.turnIndex + 1;

    if (nextIdx < scenario.turns.length) {
      this.audio.playSfx('pop');
      const nextTurn = scenario.turns[nextIdx];
      const conceptToIntro =
        nextTurn.introduceConceptId &&
        !this.state.progress.seenConcepts.includes(nextTurn.introduceConceptId)
          ? GLOSSARY_TERMS[nextTurn.introduceConceptId] ?? null
          : null;

      this.state = {
        ...this.state,
        turnIndex: nextIdx,
        activeFeedback: null,
        activeConceptPopup: conceptToIntro
      };
      this.syncAndRender();
      return;
    }

    // Scenario completed!
    if (!this.state.progress.completedScenarios.includes(scenario.id)) {
      this.state.progress.completedScenarios.push(scenario.id);
      this.state.progress.totalScore += 200;
    }
    this.persist();

    const allDone = SCENARIO_ORDER.every((id) =>
      this.state.progress.completedScenarios.includes(id)
    );

    if (allDone) {
      this.audio.playSfx('fanfare');
      this.atlasScene.triggerBurst('gold');
      this.state = {
        ...this.state,
        mode: 'complete',
        activeScenario: null,
        activeFeedback: null
      };
    } else {
      this.audio.playSfx('fanfare');
      this.atlasScene.triggerBurst('sage');
      this.state = {
        ...this.state,
        mode: 'map',
        activeScenario: null,
        activeFeedback: null
      };
    }

    this.syncAndRender();
  }

  private handleToggleMute(): boolean {
    void this.audio.initOnGesture();
    const muted = this.audio.toggleMute();
    this.state.muted = muted;
    this.syncAndRender();
    return muted;
  }

  private handlePlayAgain(): void {
    this.audio.playSfx('transition');
    this.state.progress = structuredClone(DEFAULT_PROGRESS);
    this.persist();
    this.startScenario('kitchen');
  }

  private syncAndRender(): void {
    this.atlasScene.setMode(
      this.state.mode,
      this.state.activeScenario,
      this.state.progress.completedScenarios
    );
    this.overlay.render(this.state);
    this.updateWindowState();
  }

  private updateWindowState(): void {
    const screenMap: Record<ScreenMode, 'title' | 'playing' | 'gameover'> = {
      title: 'title',
      map: 'playing',
      scenario: 'playing',
      complete: 'gameover'
    };

    const active = this.state.activeScenario ? SCENARIOS[this.state.activeScenario] : null;

    if (window.game) {
      window.game.state = {
        screen: screenMap[this.state.mode],
        view: this.state.mode,
        activeScenario: this.state.activeScenario,
        turnIndex: this.state.turnIndex,
        score: this.state.progress.totalScore,
        comfort: this.state.comfort,
        lives: 3,
        discoveredRulesCount: this.state.progress.discoveredRules.length,
        totalRulesCount: Object.keys(DIALECT_RULES).length,
        completedScenariosCount: this.state.progress.completedScenarios.length,
        tutorialStep: this.state.tutorialStep,
        player: {
          x: active ? Math.round(active.mapX * 1000) : 500,
          y: active ? Math.round(active.mapY * 1000) : 500,
          location: active ? active.id : 'community_map'
        }
      };
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        view: 'title',
        activeScenario: null,
        turnIndex: 0,
        score: 0,
        comfort: 45,
        lives: 3,
        discoveredRulesCount: 0,
        totalRulesCount: Object.keys(DIALECT_RULES).length,
        completedScenariosCount: 0,
        tutorialStep: 0,
        player: { x: 500, y: 500, location: 'community_map' }
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.atlasScene.update(i * 16.67, 16.67);
        }
      },
      pause: () => {
        this.game.loop.sleep();
      },
      resume: () => {
        this.game.loop.wake();
      },
      openMap: () => this.handleOpenMap(),
      startScenario: (id: ScenarioId) => this.startScenario(id)
    };
  }
}

async function bootstrap(): Promise<void> {
  try {
    if (document.fonts && document.fonts.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1500))
      ]);
    }
  } catch {
    // Proceed cleanly if fonts API is unavailable
  }

  const savedRaw = await loadState<SavedProgress | null>(SAVE_KEY, null);
  const progress = sanitizeProgress(savedRaw);
  new CodeSwitchAtlasApp(progress);
}

void bootstrap();
