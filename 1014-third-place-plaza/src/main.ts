import Phaser from 'phaser';
import { registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { PlazaAudio } from './audio';
import { NeighborhoodSimulation } from './simulation';
import { PlazaScene } from './scenes/PlazaScene';
import { PlazaUI } from './ui';
import { ThirdPlaceType } from './types';

async function boot(): Promise<void> {
  // Ensure offline OFL fonts are loaded before rendering Canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly if font API rejects
    }
  }

  const audio = new PlazaAudio();
  void audio.preload();

  const sim = new NeighborhoodSimulation();
  const ui = new PlazaUI(sim, audio);
  const scene = new PlazaScene();

  scene.configure(sim, audio, () => {
    ui.setSceneReady();
    sim.emitState();
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'phaser-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#e9e0d0',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Persist high score & auto-save neighborhood snapshot
  sim.on('charter_won', () => {
    void saveState('high_score', sim.state.score);
  });

  registerAutoSave(
    () => ({
      high_score: sim.state.score,
      save_slot_1: sim.toSaveSnapshot(),
    }),
    { intervalMs: 15000 }
  );

  // Deterministic window.game handle for automated playtesting & inspection
  const handle = {
    get state() {
      return {
        screen: sim.state.screen,
        score: sim.state.score,
        budget: Math.round(sim.state.budget),
        civicTrust: Math.round(sim.state.civicTrust),
        footTrafficSafety: Math.round(sim.state.footTrafficSafety),
        happiness: Math.round(sim.state.happiness),
        tutorialStep: sim.state.tutorialStep,
        protestActive: sim.state.protest.active,
        thirdPlaceCount: sim.state.thirdPlaceCount,
        charterWon: sim.state.charterWon,
      };
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.ceil(seconds / 0.1));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
    },
    pause(): void {
      sim.setPaused(true);
    },
    resume(): void {
      sim.setPaused(false);
    },
    placeBuilding(gx: number, gy: number, type: ThirdPlaceType): boolean {
      return sim.placeBuilding(gx, gy, type);
    },
    triggerProtest(): void {
      sim.triggerProtest();
    },
    dismissModal(): void {
      ui.dismissModal();
    },
  };

  window.game = handle;
}

void boot();
