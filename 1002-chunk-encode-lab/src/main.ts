import Phaser from 'phaser';
import { LabAudio } from './audio/sfx';
import { LabScene } from './scenes/LabScene';
import { attachLabAutoSave, loadLabSave, persistLabSave } from './storage/save';
import { SaveData } from './types';
import { LabOverlays } from './ui/overlays';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (name: string) => unknown } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions?: { wrapFrame: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: {
          source?: { glTexture?: { wrapS: number; wrapT: number } };
          u0: number;
          v0: number;
          u1: number;
          v1: number;
        };
        uvMatrix?: { quad: number[] };
      }
    | undefined;

  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx, go, el) {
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
    if (submitter._renderOptions) {
      submitter._renderOptions.wrapFrame = !hwRepeat;
    }
    if (hwRepeat && this.uvMatrix) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const audio = new LabAudio();
  const save: SaveData = await loadLabSave();

  let sceneRef: LabScene | null = null;
  let saveQueued = false;

  const scheduleSave = (): void => {
    if (saveQueued) return;
    saveQueued = true;
    setTimeout(() => {
      saveQueued = false;
      void persistLabSave(save);
    }, 400);
  };

  attachLabAutoSave(() => save);

  const overlays = new LabOverlays({
    onStart: (withTutorial) => {
      sceneRef?.startNewGame(withTutorial);
    },
    onConceptDismiss: () => {
      sceneRef?.dismissModal();
    },
    onBoostSelect: (boost) => {
      sceneRef?.applyBrainBoost(boost);
    },
    onRestart: () => {
      sceneRef?.startNewGame(false);
    },
    onReturnTitle: () => {
      sceneRef?.returnToTitle();
    },
    onSkipTutorial: () => {
      sceneRef?.skipTutorial();
    },
    onToggleMute: () => {
      void audio.initAndUnlock();
      return audio.toggleMute();
    },
    onUiClick: () => {
      void audio.initAndUnlock();
      audio.play('ui_click');
    },
  });

  overlays.setMuteLabel(audio.isMuted());

  const labScene = new LabScene({
    audio,
    overlays,
    save,
    onSaveDirty: scheduleSave,
  });
  sceneRef = labScene;

  new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070b18',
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
      postBoot: (g) => {
        enableTileSpriteHardwareRepeat(g);
        const canvas = g.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
    scene: [labScene],
  });

  window.game = {
    get state() {
      return (
        sceneRef?.getStateSnapshot() ?? {
          screen: 'title',
          score: 0,
          lives: 3,
          stage: 1,
          chunksEncoded: 0,
          reviewsCompleted: 0,
          bufferCount: 0,
          bufferCapacity: 7,
          activeTokens: 0,
          ltmCount: 0,
          staticThreat: 'none',
          tutorialStep: 0,
          player: { x: 0, y: 0 },
        }
      );
    },
    sim(seconds: number) {
      if (!sceneRef) return;
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sceneRef.stepSimulation(dt);
      }
    },
    pause() {
      sceneRef?.pauseGame();
    },
    resume() {
      sceneRef?.resumeGame();
    },
    startGame(withTutorial = false) {
      sceneRef?.startNewGame(withTutorial);
    },
    triggerStaticForTest() {
      sceneRef?.triggerStaticForTest();
    },
  };
}

void boot();
