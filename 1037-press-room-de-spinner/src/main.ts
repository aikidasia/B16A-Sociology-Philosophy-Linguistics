import { SoundController } from './audio';
import { DeskScene } from './scene';
import { GameEngine } from './game';
import { PressRoomUI } from './ui';

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback safely if font loading rejects
    }
  }

  const canvas = document.getElementById('desk-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root') as HTMLElement | null;
  if (!canvas || !uiRoot) {
    throw new Error('Missing #desk-canvas or #ui-root elements');
  }

  const sound = new SoundController();
  const scene = new DeskScene(canvas);
  const engine = new GameEngine(sound);
  new PressRoomUI(uiRoot, engine, sound);

  engine.on('lens', (payload: { active: boolean }) => {
    scene.setLensActive(payload.active);
  });
  engine.on('spark', (payload: { clientX?: number; clientY?: number }) => {
    scene.triggerDecodeSpark(payload?.clientX, payload?.clientY);
  });
  engine.on('stamp', (payload: { clientX?: number; clientY?: number }) => {
    scene.triggerStampSlam(payload?.clientX, payload?.clientY);
  });
  engine.on('wrong', () => {
    scene.triggerWrongShake();
  });

  await engine.initStorage();

  // Keyboard shortcuts for desktop accessibility (Escape closes popups, M mutes)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (engine.state.activeConceptId) engine.closeConceptPopup();
      else if (engine.state.activeSpinId) engine.closeSpin();
      else if (engine.state.sourceDrawerOpen) engine.toggleSourceDrawer(false);
      else if (engine.state.glossaryOpen) engine.toggleGlossary(false);
      else if (engine.state.caseSelectOpen) engine.toggleCaseSelect(false);
    } else if (e.key.toLowerCase() === 'm' && engine.state.screen === 'playing') {
      sound.toggleMute();
      engine.emit('change');
    }
  });

  // Expose deterministic window.game handle
  window.game = {
    get state() {
      return engine.state;
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const stepDt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        engine.update(stepDt);
        scene.setUrgent(
          engine.state.screen === 'playing' &&
            !engine.state.player.stamped &&
            engine.state.player.timeRemaining <= 20
        );
        scene.update(stepDt);
      }
      scene.render();
    },
    pause() {
      engine.pause();
    },
    resume() {
      engine.resume();
    },
    startShift(caseIndex?: number) {
      engine.startShift(caseIndex);
    },
    openSpin(spinId: string) {
      engine.openSpin(spinId);
    },
    selectSpinChoice(spinId: string, choiceId: string) {
      engine.selectSpinChoice(spinId, choiceId);
    },
    sortClaim(claimId: string, category: 'fact' | 'spin') {
      engine.sortClaim(claimId, category);
    },
    approveCopy() {
      engine.approveCopy();
    },
  };

  let lastTs = performance.now();
  const loop = (ts: number) => {
    const dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    engine.update(dt);
    scene.setUrgent(
      engine.state.screen === 'playing' &&
        !engine.state.player.stamped &&
        engine.state.player.timeRemaining <= 20
    );
    scene.update(dt);
    scene.render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void boot();
