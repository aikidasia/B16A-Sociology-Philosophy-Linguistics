import Phaser from 'phaser';
import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { CouncilAudio } from './audio';
import { CouncilScene } from './scenes/CouncilScene';
import type { LifetimeRecords, SavedRunState } from './types';
import { CouncilUI } from './ui/CouncilUI';

const SAVE_KEY = 'guardrails_run_v1';
const LIFETIME_KEY = 'guardrails_lifetime_v1';

const DEFAULT_LIFETIME: LifetimeRecords = {
  bestScore: 0,
  bestRating: 'None Yet',
  completedTerms: 0,
};

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are ready before Phaser renders text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully if font API is unavailable
    }
  }

  const uiRoot = document.getElementById('ui-root');
  const gameRoot = document.getElementById('game-root');
  if (!uiRoot || !gameRoot) return;

  const audio = new CouncilAudio();
  const councilScene = new CouncilScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1322',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [councilScene],
  });

  // Handle WebGL context loss safely
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
      });
    }
  });

  const ui = new CouncilUI(uiRoot);

  // Wire UI <-> Phaser Scene <-> Audio <-> Storage
  ui.on('metersChanged', (m) => {
    if (councilScene.scene?.isActive()) {
      councilScene.setMeters(m);
    }
  });
  ui.on('advisorSelected', (adv) => {
    if (councilScene.scene?.isActive()) {
      councilScene.setActiveAdvisor(adv);
    }
  });
  ui.on('alertModeChanged', (alert) => {
    if (councilScene.scene?.isActive()) {
      councilScene.setAlertMode(alert);
    }
  });
  ui.on('gavelPulse', (color) => {
    if (councilScene.scene?.isActive()) {
      councilScene.triggerGavelPulse(color);
    }
  });
  ui.on('unlockAudio', (mode) => {
    void audio.unlockAndStart(mode);
  });
  ui.on('bgmMode', (mode) => {
    audio.setBgmMode(mode);
  });
  ui.on('sfx', (name) => {
    audio.playSfx(name);
  });
  ui.on('toggleMute', () => {
    const muted = audio.toggleMute();
    ui.setMutedState(muted);
  });
  ui.on('saveCheckpoint', (snapshot) => {
    void saveState(SAVE_KEY, snapshot);
  });
  ui.on('clearSave', () => {
    void deleteState(SAVE_KEY);
  });
  ui.on('recordLifetime', (records) => {
    void saveState(LIFETIME_KEY, records);
  });

  // Hydrate persistent state from @pillowfort/web-kit/platform
  const [savedRun, lifetime] = await Promise.all([
    loadState<SavedRunState | null>(SAVE_KEY, null),
    loadState<LifetimeRecords>(LIFETIME_KEY, DEFAULT_LIFETIME),
  ]);
  ui.hydratePersistence(savedRun, { ...DEFAULT_LIFETIME, ...lifetime }, audio.isMuted());

  registerAutoSave(
    () => {
      const screen = ui.getScreen();
      if (screen === 'playing' || screen === 'debate') {
        return { [SAVE_KEY]: ui.getSnapshotForSave() };
      }
      return undefined;
    },
    { intervalMs: 12000 },
  );

  // Real-time ticker for debate response wheel
  let lastTime = performance.now();
  function frameLoop(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    ui.tick(dt);
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  // Expose deterministic window.game handle for automated playtests
  window.game = {
    get state() {
      return ui.getPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        ui.tick(dt);
      }
    },
    pause() {
      ui.setPaused(true);
      if (councilScene.scene?.isActive()) {
        councilScene.scene.pause();
      }
    },
    resume() {
      ui.setPaused(false);
      if (councilScene.scene?.isPaused()) {
        councilScene.scene.resume();
      }
    },
    startNewGame(skipTutorial = false) {
      ui.startNewGame(skipTutorial);
    },
    triggerEmergencyDemo() {
      ui.triggerEmergencyDebate('rights');
    },
  };
}

void bootstrap();
