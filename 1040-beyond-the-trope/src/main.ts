import { StudioAudio } from './audioManager';
import { StudioCanvasBackdrop } from './canvasBackdrop';
import { GameEngine } from './gameEngine';
import { StoryboardUI } from './ui';
import type { GameHandle } from './types';

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('studio-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) {
    throw new Error('Missing #studio-canvas or #ui-root in index.html');
  }

  // Wait for bundled offline fonts so headings and HUD render cleanly
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const backdrop = new StudioCanvasBackdrop(canvas);
  const audio = new StudioAudio();
  const engine = new GameEngine();

  engine.onAudioEvent = (kind) => audio.play(kind);
  engine.onGreenlightConfetti = () => backdrop.triggerConfetti();

  await engine.init();
  new StoryboardUI(uiRoot, engine, audio);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (engine.activeConceptId) {
        engine.dismissConcept();
      } else if (engine.showGlossaryModal) {
        engine.toggleGlossary(false);
      } else if (engine.activeCharacterId) {
        engine.closeCharacter();
      } else if (engine.showWritersRoom) {
        engine.closeWritersRoom();
      } else if (engine.showPitchModal) {
        engine.closePitch();
      }
    } else if (e.key === 'm' || e.key === 'M') {
      audio.toggleMute();
      engine.notify();
    }
  });

  // Expose deterministic window.game handle for automated verification
  const gameHandle: GameHandle = {
    get state() {
      return {
        screen: engine.screen,
        mode: engine.mode,
        score: engine.score,
        lives: engine.lives,
        projectIndex: engine.projectIndex,
        projectTitle: engine.currentProject.title,
        budget: engine.budget,
        lineupAuthenticity: engine.getLineupAuthenticity(),
        tutorialStep: engine.tutorialStep,
        timerSeconds: Math.round(engine.timerSeconds * 10) / 10,
        player: {
          role: 'Producer',
          greenlitCount: engine.greenlitThisRun.length,
          consultantsHired: engine.hiredConsultants.size,
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        engine.step(dt);
        backdrop.step(dt);
      }
      backdrop.render();
    },
    pause() {
      engine.paused = true;
    },
    resume() {
      engine.paused = false;
    },
    startStory() {
      engine.startStory();
    },
    startSpeedrun() {
      engine.startSpeedrun();
    },
    openCharacter(charId: string) {
      engine.openCharacter(charId);
    },
    openPitch() {
      engine.openPitch();
    },
  };
  window.game = gameHandle;

  // Main 60 FPS animation loop
  let lastTime = performance.now();
  const loop = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    engine.step(dt);
    backdrop.step(dt);
    backdrop.render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

bootstrap().catch((err) => {
  console.error('Failed to boot Beyond the Trope:', err);
});
