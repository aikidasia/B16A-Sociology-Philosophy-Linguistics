import Phaser from 'phaser';
import type { DeskId } from './types';
import { StudioAudio } from './audio/studioAudio';
import { GameStore } from './state/gameState';
import { StudioScene } from './scenes/StudioScene';
import { StudioUI } from './ui/StudioUI';

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font readiness rejects
  }

  const store = new GameStore();
  const audio = new StudioAudio();
  const uiRoot = document.getElementById('ui-root')!;
  const ui = new StudioUI(uiRoot, store, audio);

  const studioScene = new StudioScene();
  studioScene.bindDependencies(store, (desk: DeskId) => {
    ui.requestOpenDesk(desk);
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1220',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [studioScene],
  });

  // Expose deterministic window.game handle for playtesting and inspection
  const syncWindowHandle = () => {
    if (window.game) {
      window.game.state = store.getSnapshot();
    }
  };

  window.game = {
    state: store.getSnapshot(),
    sim(seconds: number) {
      store.stepSim(seconds);
      syncWindowHandle();
    },
    pause() {
      game.scene.pause('StudioScene');
    },
    resume() {
      game.scene.resume('StudioScene');
    },
    openDesk(desk: DeskId) {
      ui.requestOpenDesk(desk);
      syncWindowHandle();
    },
    completeCurrentDeskForTest() {
      const desk = store.activeDesk ?? 'psych';
      const round = store.getCurrentRound();
      const task = round[desk];
      store.completeTask(desk, task.id, 4, -4, task.brief);
      syncWindowHandle();
    },
  };

  store.on('change', syncWindowHandle);

  // Guard WebGL context loss cleanly
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });
}

void boot();
