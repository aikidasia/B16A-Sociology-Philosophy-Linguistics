import Phaser from 'phaser';
import { MuseumScene } from './scenes/MuseumScene';
import { gameStore } from './state/gameState';
import { OverlayUI } from './ui/OverlayUI';
import type { ExhibitId } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as any)?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness rejection in headless environments
    }
  }

  await gameStore.hydrate();

  const uiRoot = document.getElementById('ui-root');
  if (uiRoot) {
    new OverlayUI(uiRoot);
  }

  const museumScene = new MuseumScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1c30',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [museumScene],
  });

  // WebGL context loss safeguard
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
      });
    }
  });

  // Deterministic debug & playtest handle
  window.game = {
    get state() {
      const s = gameStore.state;
      return {
        screen: s.screen,
        score: s.score,
        lives: 3,
        player: { x: s.playerPos.x, y: s.playerPos.y },
        exhibitsLogged: s.logbook.length,
        activeModal: s.activeModal,
        outageActive: s.outage.active,
        courtroomCompleted: s.courtroom.completed,
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        museumScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('MuseumScene');
    },
    resume() {
      game.scene.resume('MuseumScene');
    },
    openExhibit(id: ExhibitId) {
      if (gameStore.state.screen === 'title') gameStore.startExpedition(false);
      gameStore.dismissWizard();
      gameStore.openModal(id);
    },
    triggerOutage() {
      if (gameStore.state.screen === 'title') gameStore.startExpedition(false);
      gameStore.dismissWizard();
      gameStore.closeModal();
      gameStore.triggerPowerOutage();
    },
    getFullState() {
      return gameStore.state;
    },
  };
}

void boot();
