import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { CityMapScene } from './scenes/CityMapScene';
import { UIManager } from './ui/UIManager';
import { gameEvents } from './events';
import type { GameSaveData, GameScreen } from './types';

const SAVE_KEY = 'clocktower_pact_save_v1';

const DEFAULT_SAVE: GameSaveData = {
  schemaVersion: 1,
  highestLevel: 1,
  completedLevels: [],
  bestScore: 0,
  unlockedConcepts: ['schelling_focal_point'],
};

async function hydrateSave(): Promise<GameSaveData> {
  try {
    const raw = await loadState<Partial<GameSaveData> | null>(SAVE_KEY, null);
    if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
    return {
      schemaVersion: 1,
      highestLevel: Number.isFinite(raw.highestLevel) ? Math.max(1, Number(raw.highestLevel)) : 1,
      completedLevels: Array.isArray(raw.completedLevels)
        ? raw.completedLevels.filter((n): n is number => Number.isFinite(n))
        : [],
      bestScore: Number.isFinite(raw.bestScore) ? Math.max(0, Number(raw.bestScore)) : 0,
      unlockedConcepts: Array.isArray(raw.unlockedConcepts)
        ? raw.unlockedConcepts.filter((s): s is string => typeof s === 'string')
        : ['schelling_focal_point'],
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

function bootstrap(): void {
  let saveData: GameSaveData = structuredClone(DEFAULT_SAVE);
  let currentScreen: GameScreen = 'title';

  const cityScene = new CityMapScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#1a212e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [cityScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  const ui = new UIManager(
    cityScene,
    saveData,
    (updated) => {
      saveData = updated;
      void saveState(SAVE_KEY, saveData);
    },
    (screen) => {
      currentScreen = screen;
    },
  );

  gameEvents.on('scene:ready', () => {
    ui.onSceneReady();
  });

  // Hydrate persistent save asynchronously so Phaser boots immediately on frame 1
  void hydrateSave().then((loaded) => {
    Object.assign(saveData, loaded);
    ui.onSceneReady();
  });

  registerAutoSave(() => ({ [SAVE_KEY]: saveData }), { intervalMs: 15000 });

  // Expose typed window.game handle for deterministic testing and inspection
  window.game = {
    get state() {
      return {
        screen: currentScreen,
        score: cityScene.getTotalScore(),
        lives: 3,
        level: cityScene.getCurrentScenario().id,
        phase: cityScene.getPhase(),
        energy: cityScene.getEnergy(),
        selectedLandmark: cityScene.getSelectedLandmark(),
        player: { x: 0, y: 0 },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        cityScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('CityMapScene');
    },
    resume() {
      game.scene.resume('CityMapScene');
    },
    startLevel(levelId: number) {
      ui.startLevel(levelId);
    },
  };
}

bootstrap();
