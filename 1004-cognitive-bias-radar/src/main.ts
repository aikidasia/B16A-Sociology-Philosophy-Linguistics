import { GameAudio } from './audio';
import { DeskCanvas } from './canvas/deskCanvas';
import { CASES } from './data/cases';
import { BIAS_LIST } from './data/glossary';
import { GameState } from './state';
import { DeskUI } from './ui/DeskUI';

async function bootstrap(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Continue even if FontFaceSet check fails
  }

  const canvasEl = document.getElementById('desk-canvas') as HTMLCanvasElement | null;
  const appEl = document.getElementById('app') as HTMLElement | null;
  if (!canvasEl || !appEl) {
    throw new Error('Missing #desk-canvas or #app mount elements');
  }

  const audio = new GameAudio();
  const deskCanvas = new DeskCanvas(canvasEl);
  const state = new GameState();
  const ui = new DeskUI(appEl, state, audio, deskCanvas);

  void state.hydrate();

  // Keyboard shortcuts for desktop analysts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'm' || e.key === 'M') {
      audio.toggleMute();
      ui.render();
      return;
    }

    if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      void audio.unlockAndStartBgm();
      audio.playSfx('paper_rustle');
      state.startShift();
      return;
    }

    if (state.screen === 'playing') {
      if (state.activeConceptModal && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        audio.playSfx('check_tick');
        state.dismissConceptModal();
        return;
      }

      if (!state.activeConceptModal && !state.caseStamped) {
        const num = Number(e.key);
        if (num >= 1 && num <= BIAS_LIST.length) {
          void audio.unlockAndStartBgm();
          audio.playSfx('radar_ping');
          deskCanvas.triggerRadarPing(0.72, 0.36, '#F26A4F');
          state.selectBias(BIAS_LIST[num - 1].id);
        }
      }
    }
  });

  // Main animation & clock loop
  let lastTs = performance.now();
  let rafId = 0;

  const stepFrame = (dt: number): void => {
    deskCanvas.step(dt);
    const lowTick = state.tick(dt);
    if (lowTick) {
      audio.playSfx('clock_tick', { volume: 0.45 });
    }
  };

  const loop = (now: number): void => {
    const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
    lastTs = now;
    if (!state.paused) {
      stepFrame(dt);
    }
    rafId = window.requestAnimationFrame(loop);
  };
  rafId = window.requestAnimationFrame(loop);

  window.addEventListener('beforeunload', () => {
    window.cancelAnimationFrame(rafId);
    deskCanvas.dispose();
    state.dispose();
    audio.dispose();
  });

  // Expose typed window.game handle for deterministic playtest inspection
  window.game = {
    get state() {
      return {
        screen: state.screen,
        score: state.save.score,
        lives: 3,
        player: {
          rank: state.rank.title,
          caseIndex: state.currentCaseIndex,
          caseId: state.currentCase.id,
          calibrationPct: state.calibrationPct,
          completedCount: state.save.completedCases.length,
          totalCases: CASES.length,
          tutorialStep: state.tutorialStep,
          selectedBias: state.selectedBias,
          checkedCount: state.checkedItems.size,
          clockEnabled: state.save.clockEnabled,
          timeLeft: Math.round(state.timeLeft),
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        stepFrame(dt);
      }
    },
    pause() {
      state.paused = true;
    },
    resume() {
      state.paused = false;
      lastTs = performance.now();
    },
    openCase(index: number) {
      state.startCase(index);
    },
  };
}

void bootstrap();
