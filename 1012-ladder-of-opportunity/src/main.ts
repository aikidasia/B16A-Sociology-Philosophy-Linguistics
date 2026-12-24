import { createAudio } from '@pillowfort/web-kit/audio';
import { MobilityChartRenderer } from './chartRenderer';
import { CivicSimulation } from './simulation';
import { CivicUIController } from './ui';

async function bootstrap(): Promise<void> {
  // Wait briefly for offline OFL fonts so Canvas labels render crisply
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    } catch {
      // Proceed gracefully with fallback fonts if needed
    }
  }

  const audio = createAudio({
    bgmVolume: 0.32,
    sfxVolume: 0.65,
    muteStorageKey: 'ladder_of_opportunity_muted',
  });

  let audioLoaded = false;
  let bgmStarted = false;

  const ensureAudioStarted = (): void => {
    audio.unlock();
    if (!audioLoaded) {
      audioLoaded = true;
      void audio
        .load({
          bgm: 'assets/audio/bgm_civic.mp3',
          click: 'assets/audio/sfx_click.wav',
          invest: 'assets/audio/sfx_invest.wav',
          advance: 'assets/audio/sfx_advance.wav',
          downturn: 'assets/audio/sfx_downturn.wav',
          milestone: 'assets/audio/sfx_milestone.wav',
        })
        .then(() => {
          if (!bgmStarted) {
            bgmStarted = true;
            audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
          }
        });
    } else if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 400 });
    }
  };

  const sim = new CivicSimulation();
  const canvas = document.getElementById('civic-canvas') as HTMLCanvasElement;
  const chartSlot = document.getElementById('chart-canvas-slot');
  const renderer = new MobilityChartRenderer(canvas, chartSlot, sim);

  const ui = new CivicUIController(
    sim,
    {
      onGestureUnlock: ensureAudioStarted,
      playClick: () => audio.playSfx('click', { volume: 0.55, jitter: 0.04 }),
      playInvest: () => audio.playSfx('invest', { volume: 0.65, jitter: 0.05 }),
      playAdvance: () => audio.playSfx('advance', { volume: 0.72 }),
      playDownturn: () => audio.playSfx('downturn', { volume: 0.75 }),
      playMilestone: () => audio.playSfx('milestone', { volume: 0.78 }),
      toggleMute: () => audio.toggleMute(),
      isMuted: () => audio.isMuted(),
    },
    (celebrate: boolean) => {
      renderer.triggerGenerationAnimation(celebrate);
    }
  );

  // Sync mute icon with persisted preference
  const btnMute = document.getElementById('btn-mute');
  if (btnMute && audio.isMuted()) {
    btnMute.textContent = 'Muted';
  }

  let paused = false;
  let lastTs = performance.now();

  const stepFrame = (dt: number): void => {
    if (!paused) {
      renderer.update(dt);
    }
    renderer.render();
    syncWindowHandle();
  };

  const loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    stepFrame(dt);
    requestAnimationFrame(loop);
  };

  const handleResize = (): void => {
    renderer.resize();
    renderer.render();
  };
  window.addEventListener('resize', handleResize);

  const syncWindowHandle = (): void => {
    const s = sim.state;
    if (!window.game) return;
    window.game.state = {
      screen: s.screen,
      score: s.score,
      lives: Math.max(0, s.maxGenerations - s.generation + 1),
      generation: s.generation,
      gap: sim.getGap(),
      budget: s.budgetRemaining,
      player: {
        mobilityA: s.neighborhoodA.mobilityIndex,
        mobilityB: s.neighborhoodB.mobilityIndex,
        taxBracket: s.taxBracket,
      },
    };
  };

  window.game = {
    state: {
      screen: sim.state.screen,
      score: sim.state.score,
      lives: sim.state.maxGenerations,
      generation: sim.state.generation,
      gap: sim.getGap(),
      budget: sim.state.budgetRemaining,
      player: {
        mobilityA: sim.state.neighborhoodA.mobilityIndex,
        mobilityB: sim.state.neighborhoodB.mobilityIndex,
        taxBracket: sim.state.taxBracket,
      },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      for (let i = 0; i < steps; i++) {
        stepFrame(1 / 60);
      }
    },
    pause() {
      paused = true;
    },
    resume() {
      paused = false;
      lastTs = performance.now();
    },
    start() {
      ui.startFromTitle(false);
      syncWindowHandle();
    },
    advanceGeneration() {
      ui.handleAdvanceGeneration();
      syncWindowHandle();
    },
  };

  syncWindowHandle();
  requestAnimationFrame(loop);
}

void bootstrap();
