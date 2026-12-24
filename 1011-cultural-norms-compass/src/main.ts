import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { audio } from './audio';
import { MainScene } from './scenes/MainScene';
import type { HudSnapshot, NormCategory, SaveData } from './types';
import { OverlayUI } from './ui/overlay';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestBadges: 0,
  completedExpeditions: 0,
  unlockedStamps: [],
};

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => Record<string, unknown> } })
    ?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as
    | { _renderOptions?: { wrapFrame?: boolean } }
    | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as
    | {
        _hwRepeatPatched?: boolean;
        run?: (ctx: unknown, go: { isCropped?: boolean }, el: unknown) => void;
        frame?: {
          u0: number;
          v0: number;
          u1: number;
          v1: number;
          source?: { glTexture?: { wrapS: number; wrapT: number } };
        };
        uvMatrix?: { quad: number[] };
      }
    | undefined;
  if (!submitter || !texturer || texturer._hwRepeatPatched || !texturer.run) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (ctx: unknown, go: { isCropped?: boolean }, el: unknown) {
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
    if (hwRepeat && this.uvMatrix?.quad) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>('cultural_norms_compass_save', DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE };
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
    bestBadges: Number.isFinite(raw.bestBadges) ? Number(raw.bestBadges) : 0,
    completedExpeditions: Number.isFinite(raw.completedExpeditions) ? Number(raw.completedExpeditions) : 0,
    unlockedStamps: Array.isArray(raw.unlockedStamps) ? raw.unlockedStamps.map(String) : [],
  };
}

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const saved = await hydrateSave();
  void audio.preload();

  const uiRoot = document.getElementById('ui-root');
  if (uiRoot) {
    new OverlayUI(uiRoot, saved);
  }

  const mainScene = new MainScene();
  mainScene.initialSave = saved;

  const persistProgress = (snap: HudSnapshot) => {
    const mergedStamps = Array.from(new Set([...saved.unlockedStamps, ...snap.stamps]));
    saved.highScore = Math.max(saved.highScore, snap.score);
    saved.bestBadges = Math.max(saved.bestBadges, snap.badges);
    saved.unlockedStamps = mergedStamps;
    if (snap.screen === 'gameover') {
      saved.completedExpeditions += 1;
    }
    void saveState('cultural_norms_compass_save', saved);
  };

  mainScene.onMilestoneSave = persistProgress;
  registerAutoSave(() => saved, { intervalMs: 15000, key: 'cultural_norms_compass_save' });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#2b1d15',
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
    scene: [mainScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle for playtesting & debugging
  window.game = {
    get state() {
      const snap = mainScene.getSnapshot();
      return {
        ...snap,
        lives: 3,
        player: {
          activeCardId: mainScene.getActiveCardId(),
          selectedCardId: mainScene.getSelectedCardId(),
        },
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        mainScene.stepSimulation(dt);
      }
    },
    pause() {
      mainScene.setPaused(true);
    },
    resume() {
      mainScene.setPaused(false);
    },
    startExpedition() {
      mainScene.startExpedition();
    },
    sortActiveCard(category: NormCategory) {
      return mainScene.sortActiveCard(category);
    },
    advanceModal() {
      mainScene.advanceActiveModal();
    },
  };
}

void bootstrap();
