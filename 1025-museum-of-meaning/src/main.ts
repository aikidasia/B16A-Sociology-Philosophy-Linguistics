import Phaser from 'phaser';
import { GalleryAudio } from './audio';
import { GalleryScene } from './scenes/GalleryScene';
import { GalleryGameState } from './state';
import { OverlayUI } from './ui/OverlayUI';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (name: string) => any } })
    ?.renderNodes;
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
  try {
    await document.fonts.ready;
  } catch {
    // fallback if fonts API unavailable
  }

  const audio = new GalleryAudio();
  void audio.preload();

  const gameState = new GalleryGameState();
  void gameState.hydrateProfile();

  const ui = new OverlayUI(gameState, audio);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#2c251e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [GalleryScene],
  });

  // Start GalleryScene passing gameState
  game.scene.start('GalleryScene', { gameState });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return gameState.getSnapshot();
    },
    sim(seconds: number) {
      const scene = game.scene.getScene('GalleryScene') as GalleryScene | undefined;
      if (!scene || !scene.scene.isActive()) return;
      const steps = Math.max(1, Math.ceil(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('GalleryScene');
    },
    resume() {
      game.scene.resume('GalleryScene');
    },
    startGame() {
      audio.unlockAndStartBgm();
      gameState.startNewRun();
    },
    openSlot(slotIndex: number) {
      const slot = gameState.slots[slotIndex];
      if (slot) ui.openCurationModal(slot.slotId);
    },
    openCritique(slotIndex: number) {
      const slot = gameState.slots[slotIndex];
      if (slot) ui.openCritiqueModal(slot.slotId);
    },
  };
}

void boot();
