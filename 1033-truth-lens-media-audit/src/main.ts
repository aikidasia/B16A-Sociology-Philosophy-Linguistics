import Phaser from 'phaser';
import { AudioController } from './audio';
import { GameController } from './gameController';
import { DeskScene } from './scenes/DeskScene';
import { DeskUI } from './ui/DeskUI';
import type { ClueId, VerdictId } from './types';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check rejects in headless environments
    }
  }

  const audio = new AudioController();
  const controller = new GameController(audio);

  const container = document.getElementById('game-container');
  const uiRoot = document.getElementById('ui-root');
  if (!container || !uiRoot) {
    throw new Error('Missing #game-container or #ui-root');
  }

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1a1410',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [DeskScene],
  });

  // Guard WebGL context loss cleanly
  phaserGame.events.once('ready', () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  new DeskUI(uiRoot, controller, audio);

  // Real-time 1-second simulation tick driven by rAF
  let lastTime = performance.now();
  const tickLoop = (now: number) => {
    const dt = Math.min(0.25, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;
    controller.sim(dt);
    requestAnimationFrame(tickLoop);
  };
  requestAnimationFrame(tickLoop);

  // Keyboard shortcuts for desktop accessibility
  window.addEventListener('keydown', (e) => {
    const snap = controller.getSnapshot();
    if (snap.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      controller.startAudit();
      return;
    }
    if (snap.screen !== 'playing') return;

    if (snap.activeConcept && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
      e.preventDefault();
      controller.dismissConcept();
      return;
    }

    if (e.key === 'h' || e.key === 'H') {
      controller.triggerHint();
    } else if (e.key === 'p' || e.key === 'P') {
      controller.togglePause();
    } else if (e.key === 'm' || e.key === 'M') {
      audio.toggleMute();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      controller.setActiveTab(snap.activeTab === 'article' ? 'disclosure' : 'article');
    }
  });

  // Expose deterministic window.game debug & playtest handle
  window.game = {
    get state() {
      return controller.getSnapshot();
    },
    sim(seconds: number) {
      controller.sim(seconds);
    },
    pause() {
      controller.pause();
    },
    resume() {
      controller.resume();
    },
    startAudit() {
      controller.startAudit();
    },
    inspectClue(clueId: ClueId) {
      controller.inspectClue(clueId);
    },
    selectDisclosure(entryId: string) {
      controller.selectDisclosure(entryId);
    },
    submitVerdict(verdictId: VerdictId) {
      controller.submitVerdict(verdictId);
    },
    resetCase() {
      controller.resetCase();
    },
  };
}

void bootstrap();
