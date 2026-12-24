import Phaser from 'phaser';
import { CompassScene } from './scenes/CompassScene';
import { OverlayManager } from './ui/OverlayManager';
import { sound } from './audio';
import type { PracticeTier } from './types';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (k: string) => unknown } })?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as { _renderOptions?: { wrapFrame: boolean } } | undefined;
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
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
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
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if font loading promise rejects
    }
  }

  void sound.init();

  const compassScene = new CompassScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#f6f3eb',
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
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
    scene: [compassScene],
  });

  let lastSummaryNextTier: PracticeTier = 'foundations';

  const overlay = new OverlayManager({
    onStartGame: (tier) => {
      overlay.showGameplayHud();
      compassScene.startSession(tier);
    },
    onToggleMute: () => sound.toggleMute(),
    onOpenHelp: () => {
      compassScene.openHelpModal();
    },
    onConceptPrimary: () => {
      compassScene.handleConceptPrimary();
    },
    onConceptSecondary: () => {
      compassScene.skipTutorial();
    },
    onSkipLiveTutorial: () => {
      compassScene.skipTutorial();
    },
    onSummaryNext: () => {
      overlay.hideSummary();
      overlay.showGameplayHud();
      compassScene.startSession(lastSummaryNextTier, true);
    },
    onSummaryHome: () => {
      overlay.hideSummary();
      compassScene.showTitleScreen();
    },
    onClickSfx: () => {
      sound.unlockAndStartBgm();
      sound.playSfx('click');
    },
  });

  overlay.setMutedVisual(sound.isMuted());

  compassScene.bus.on('ready', (profile) => {
    overlay.setAdvancedUnlocked(profile.advancedUnlocked);
  });

  compassScene.bus.on('title', (advancedUnlocked) => {
    overlay.showTitle(advancedUnlocked);
  });

  compassScene.bus.on('hud', (snap) => {
    overlay.updateHud(snap);
  });

  compassScene.bus.on('concept', (guide) => {
    overlay.showConceptModal(guide);
  });

  compassScene.bus.on('conceptClose', () => {
    overlay.hideConceptModal();
  });

  compassScene.bus.on('tutorialLive', (msg) => {
    if (msg) {
      overlay.showTutorialLiveBar(msg);
    } else {
      overlay.hideTutorialLiveBar();
    }
  });

  compassScene.bus.on('hint', (title, msg) => {
    overlay.showHint(title, msg);
  });

  compassScene.bus.on('summary', (summary) => {
    lastSummaryNextTier = summary.newlyUnlockedAdvanced ? 'advanced' : summary.tier;
    overlay.showSummary(summary);
  });

  // Expose deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      return compassScene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        compassScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('CompassScene');
    },
    resume() {
      game.scene.resume('CompassScene');
    },
    startSession(tier?: PracticeTier) {
      overlay.showGameplayHud();
      compassScene.startSession(tier ?? 'foundations', true);
    },
    skipTutorial() {
      compassScene.skipTutorial();
    },
    sortFrontCard(side) {
      return compassScene.sortFrontCard(side);
    },
    triggerConcept(id) {
      compassScene.openConceptModal(id);
    },
  };
}

void boot();
