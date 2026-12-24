import { CivicGameEngine } from './engine';
import { TimelineCanvasRenderer } from './canvasRenderer';
import { CivicUIController } from './ui';
import { civicAudio } from './audio';

async function boot(): Promise<void> {
  // Wait for local OFL fonts so Canvas editorial typography renders crisply
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback serif
    }
  }

  const canvas = document.getElementById('timeline-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) {
    throw new Error('Missing #timeline-canvas or #ui-root in index.html');
  }

  const engine = new CivicGameEngine();
  const renderer = new TimelineCanvasRenderer(canvas, engine);
  const ui = new CivicUIController(uiRoot, engine);

  // Resize handling
  const onResize = (): void => {
    renderer.resize();
  };
  window.addEventListener('resize', onResize);

  // Keyboard shortcuts (1/2/3 play cards, Arrows inspect timeline, Space/Enter act, G glossary, M mute)
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const key = e.key.toLowerCase();
    const st = engine.state;

    if (key === 'm') {
      civicAudio.toggleMute();
      engine.emit('stateChanged', engine.state);
      return;
    }
    if (key === 'g') {
      ui.toggleGlossary();
      return;
    }

    if (st.screen === 'title' && (key === 'enter' || key === ' ')) {
      e.preventDefault();
      engine.startNewCampaign();
      return;
    }

    if (st.screen === 'playing') {
      if (st.pendingExplainer && (key === 'enter' || key === ' ' || key === 'escape')) {
        e.preventDefault();
        engine.dismissExplainer();
        return;
      }

      if (st.activeRoadblock) {
        if (key === '1' || key === 'enter' || key === ' ') {
          e.preventDefault();
          const firstAffordable =
            st.activeRoadblock.choices.find((c) => st.tp >= c.cost) ??
            st.activeRoadblock.choices[st.activeRoadblock.choices.length - 1];
          if (firstAffordable) engine.resolveRoadblock(firstAffordable.id);
        } else if (key === '2' && st.activeRoadblock.choices[1]) {
          engine.resolveRoadblock(st.activeRoadblock.choices[1].id);
        }
        return;
      }

      if (!st.hearing.active) {
        if (key === '1' || key === '2' || key === '3') {
          const card = st.hand[Number(key) - 1];
          if (card) engine.playCard(card.instanceId);
        } else if (key === 'arrowright' || key === 'd') {
          const cur = st.selectedQuarterInspect ?? st.quarterIndex;
          engine.inspectQuarter(Math.min(19, cur + 1));
        } else if (key === 'arrowleft' || key === 'a') {
          const cur = st.selectedQuarterInspect ?? st.quarterIndex;
          engine.inspectQuarter(Math.max(0, cur - 1));
        } else if (key === 'enter' || key === ' ') {
          e.preventDefault();
          const affordable = st.hand.find((c) => !c.playedThisTurn && st.tp >= c.cost);
          if (affordable) {
            engine.playCard(affordable.instanceId);
          } else {
            engine.advanceQuarter();
          }
        }
      }
    }
  });

  // Expose typed window.game handle for deterministic playtest & inspection
  const syncWindowState = (): void => {
    const s = engine.state;
    if (!window.game) return;
    window.game.state.screen = s.screen;
    window.game.state.score = s.score;
    window.game.state.lives = s.momentum;
    window.game.state.player = {
      year: s.year,
      quarter: s.quarter,
      tp: s.tp,
      momentum: s.momentum,
      signatures: s.signatures,
      bridges: s.bridgesCount,
    };
  };

  let paused = false;
  window.game = {
    state: {
      screen: engine.state.screen,
      score: engine.state.score,
      lives: engine.state.momentum,
      player: {
        year: engine.state.year,
        quarter: engine.state.quarter,
        tp: engine.state.tp,
        momentum: engine.state.momentum,
        signatures: engine.state.signatures,
        bridges: engine.state.bridgesCount,
      },
    },
    sim(seconds: number): void {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        engine.step(dt);
        renderer.update(dt);
      }
      renderer.render();
      syncWindowState();
    },
    pause(): void {
      paused = true;
      engine.setPaused(true);
    },
    resume(): void {
      paused = false;
      engine.setPaused(false);
    },
    engine,
  };

  engine.on('stateChanged', syncWindowState);
  syncWindowState();

  // Main 60 FPS loop
  let lastTime = performance.now();
  const loop = (now: number): void => {
    const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    if (!paused) {
      engine.step(dt);
      renderer.update(dt);
    }
    renderer.render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
