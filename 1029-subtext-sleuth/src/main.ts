import Phaser from 'phaser';
import { deleteState, loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SleuthAudio } from './audio';
import { DEFAULT_SAVE } from './data/curriculum';
import { StageScene } from './scenes/StageScene';
import type { MaximId, SaveData } from './types';
import { DeskUI } from './ui/DeskUI';

const SAVE_KEY = 'subtext_sleuth_save_v1';

function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const r = raw as Partial<SaveData>;
  const validMaxims: MaximId[] = ['quantity', 'quality', 'relation', 'manner'];
  return {
    ...structuredClone(DEFAULT_SAVE),
    tutorialDone: Boolean(r.tutorialDone),
    score: Number.isFinite(r.score) ? Number(r.score) : 0,
    bestScore: Number.isFinite(r.bestScore) ? Number(r.bestScore) : 0,
    streak: Number.isFinite(r.streak) ? Number(r.streak) : 0,
    bestStreak: Number.isFinite(r.bestStreak) ? Number(r.bestStreak) : 0,
    currentCaseIndex: Number.isFinite(r.currentCaseIndex) ? Math.max(0, Number(r.currentCaseIndex)) : 0,
    solvedCaseIds: Array.isArray(r.solvedCaseIds)
      ? r.solvedCaseIds.filter((s): s is string => typeof s === 'string')
      : [],
    seenMaxims: Array.isArray(r.seenMaxims)
      ? r.seenMaxims.filter((m): m is MaximId => validMaxims.includes(m as MaximId))
      : [],
  };
}

async function bootstrap(): Promise<void> {
  // Wait briefly for offline fonts so canvas comic bursts render with Bangers
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 1200)),
    ]);
  } catch {
    // ignore
  }

  const audio = new SleuthAudio();
  void audio.init();

  const rawSave = await loadState<SaveData | null>(SAVE_KEY, null);
  let currentSave = hydrateSave(rawSave);

  const stageScene = new StageScene();
  let deskUI: DeskUI | null = null;

  stageScene.setReadyCallback(() => {
    deskUI?.markStageReady();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#233044',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [stageScene],
  });

  deskUI = new DeskUI(stageScene, audio, currentSave, {
    onSaveChanged: (updated) => {
      currentSave = updated;
      void saveState(SAVE_KEY, updated);
    },
    onResetSave: () => {
      currentSave = structuredClone(DEFAULT_SAVE);
      void deleteState(SAVE_KEY);
    },
  });

  // Auto-save on tab close / periodic checkpoints
  registerAutoSave(() => ({ [SAVE_KEY]: currentSave }), { intervalMs: 15000 });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return deskUI
        ? deskUI.getStateSnapshot()
        : {
            screen: 'title' as const,
            phase: 'title' as const,
            score: 0,
            streak: 0,
            lives: 3,
            caseIndex: 0,
            rankTitle: 'Cafeteria Listener',
            solvedCount: 0,
            totalCases: 10,
            player: { x: 0, y: 0 },
          };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stageScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('StageScene');
    },
    resume() {
      game.scene.resume('StageScene');
    },
    jumpToCase(index: number) {
      deskUI?.startCase(index);
    },
  };
}

void bootstrap();
