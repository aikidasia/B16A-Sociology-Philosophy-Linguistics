import Phaser from 'phaser';
import { AtlasAudio } from './audio/atlasAudio';
import { AtlasScene } from './scenes/AtlasScene';
import { bindAtlasAutoSave, loadAtlasSave, saveAtlasSave } from './state/storage';
import { OverlayController } from './ui/overlay';

/**
 * Phaser 4 TileSprite hardware-repeat patch to eliminate 1-2px mipmap UV seams
 * when LINEAR_MIPMAP_LINEAR is active on WebGL 1.
 */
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
  // Wait for bundled Spectral offline fonts before drawing Phaser canvas text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with fallback
    }
  }

  const audio = new AtlasAudio();
  const overlay = new OverlayController();
  const saveData = await loadAtlasSave();

  overlay.applySaveData(saveData);
  overlay.setMuted(audio.isMuted());

  // Preload audio assets asynchronously
  audio.preload().catch(() => {});

  const atlasScene = new AtlasScene();
  atlasScene.setBridge({
    audio,
    overlay,
    saveData,
    onSaveChanged: () => {
      saveAtlasSave(saveData).catch(() => {});
    }
  });

  bindAtlasAutoSave(() => saveData);

  // Wire overlay events to scene
  overlay.on('start', (skipTutorial) => atlasScene.startGame(skipTutorial));
  overlay.on('guideDismissed', () => atlasScene.onGuideDismissed());
  overlay.on('tutorialNext', () => atlasScene.advanceTutorialBanner());
  overlay.on('tutorialSkip', () => atlasScene.skipTutorial());
  overlay.on('replayCue', () => atlasScene.replayCurrentTokenCue());
  overlay.on('toggleMute', () => {
    const muted = audio.toggleMute();
    overlay.setMuted(muted);
  });
  overlay.on('lexiconToggled', (open) => atlasScene.setModalPaused(open));
  overlay.on('nextShift', () => atlasScene.startNextShift());
  overlay.on('retryShift', () => atlasScene.retryCurrentShift());

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#2b1f16',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat
    },
    scene: [atlasScene]
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose typed window.game debug & playtest handle
  window.game = {
    get state() {
      return atlasScene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        atlasScene.stepSimulation(dt);
      }
    },
    pause() {
      atlasScene.setModalPaused(true);
    },
    resume() {
      atlasScene.setModalPaused(false);
    },
    routeToGate(gateIndex: number) {
      return atlasScene.routeActiveTokenToGate(gateIndex);
    },
    startGame(skipTutorial = false) {
      atlasScene.startGame(skipTutorial);
    },
    dismissModal() {
      overlay.closeGuide();
      overlay.closeLexicon();
    }
  };
}

boot().catch((err) => {
  console.error('Failed to boot Writing Systems Atlas:', err);
});
