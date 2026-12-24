import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { LabScene } from './LabScene';
import type { ConceptId, SavedStats, TrialId, TrialMetrics } from './types';
import { LabUI } from './ui';

const SAVE_KEY = 'blindspot_trials_stats_v1';

const DEFAULT_STATS: SavedStats = {
  schemaVersion: 1,
  bestScore: 0,
  fastestBaselineMs: null,
  lowestSwitchCostPct: null,
  tutorialCompleted: false,
  runsCompleted: 0,
};

/**
 * Phaser 4 TileSprite hardware-repeat UV patch to prevent WebGL 1 mipmap border seams.
 */
function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as unknown as { renderNodes?: { getNode?: (n: string) => unknown } })?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite') as { _renderOptions?: { wrapFrame?: boolean } } | undefined;
  const texturer = nodes?.getNode?.('TexturerTileSprite') as {
    _hwRepeatPatched?: boolean;
    run?: (ctx: unknown, go: unknown, el: unknown) => void;
    frame?: {
      source?: { glTexture?: { wrapS?: number; wrapT?: number } };
      u0?: number;
      v0?: number;
      u1?: number;
      v1?: number;
    };
    uvMatrix?: { quad: number[] };
  } | undefined;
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
  // Wait for local OFL @font-face fonts so canvas text renders with Chakra Petch & Space Mono
  try {
    await document.fonts.ready;
  } catch {
    // Proceed cleanly if document.fonts is unavailable
  }

  const audio = new LabAudio();
  const rawSaved = await loadState<Partial<SavedStats>>(SAVE_KEY, DEFAULT_STATS);
  const saved: SavedStats = {
    ...DEFAULT_STATS,
    ...(rawSaved && typeof rawSaved === 'object' ? rawSaved : {}),
    bestScore: Number.isFinite(rawSaved?.bestScore) ? (rawSaved.bestScore as number) : 0,
    runsCompleted: Number.isFinite(rawSaved?.runsCompleted) ? (rawSaved.runsCompleted as number) : 0,
  };

  let pendingTrialAfterConcept: TrialId = 1;
  let lastCompletedTrial: TrialId = 1;
  let baselineMetrics: TrialMetrics | null = null;

  const scene = new LabScene();

  const beginTrial = (trialId: TrialId, skipConcept = false): void => {
    void audio.unlockAndStart();
    if (trialId === 0) {
      scene.totalScore = 0;
      baselineMetrics = null;
      ui.showGameplayHUD(0);
      scene.startMode('tutorial', 0);
      return;
    }

    const conceptMap: Record<1 | 2 | 3, ConceptId> = {
      1: 'selective_attention',
      2: 'switch_cost',
      3: 'inattentional_blindness',
    };

    if (!skipConcept) {
      pendingTrialAfterConcept = trialId;
      scene.setScreen('concept');
      ui.showConcept(conceptMap[trialId]);
    } else {
      ui.hideConcept();
      ui.showGameplayHUD(trialId);
      scene.startMode('playing', trialId);
    }
  };

  const ui = new LabUI({
    onStartLab: (skipTutorial) => {
      audio.playClick();
      void audio.unlockAndStart();
      scene.totalScore = 0;
      baselineMetrics = null;
      if (skipTutorial) {
        beginTrial(1, false);
      } else {
        beginTrial(0, true);
      }
    },
    onSkipTutorialInline: () => {
      audio.playClick();
      beginTrial(1, false);
    },
    onConceptConfirm: () => {
      audio.playClick();
      void audio.unlockAndStart();
      ui.hideConcept();
      ui.showGameplayHUD(pendingTrialAfterConcept);
      scene.startMode('playing', pendingTrialAfterConcept);
    },
    onCountPass: () => {
      void audio.unlockAndStart();
      scene.handleCountPass();
    },
    onSpotAnomaly: () => {
      void audio.unlockAndStart();
      scene.handleSpotAnomalyButton();
    },
    onDismissPing: () => {
      void audio.unlockAndStart();
      scene.dismissActivePing();
    },
    onToggleMute: () => {
      const muted = audio.toggleMute();
      ui.setMutedLabel(muted);
    },
    onOpenMenu: () => {
      audio.playClick();
      scene.setScreen('title');
      ui.showTitle(saved);
    },
    onAuditNext: () => {
      audio.playClick();
      ui.hideAudit();
      if (lastCompletedTrial === 1) {
        beginTrial(2, false);
      } else if (lastCompletedTrial === 2) {
        beginTrial(3, false);
      } else {
        // Play again from Trial 1
        scene.totalScore = 0;
        baselineMetrics = null;
        beginTrial(1, false);
      }
    },
    onAuditReplay: () => {
      audio.playClick();
      ui.hideAudit();
      beginTrial(lastCompletedTrial, true);
    },
  });

  ui.setMutedLabel(audio.isMuted());

  scene.setCallbacks({
    onHudUpdate: (data) => ui.updateHUD(data),
    onTutorialStepChange: (step) => ui.updateTutorialStep(step),
    onTutorialFinished: () => {
      saved.tutorialCompleted = true;
      void saveState(SAVE_KEY, saved);
      beginTrial(1, false);
    },
    onPingSpawn: (ping) => ui.showPing(ping),
    onPingTick: (elapsed) => ui.updatePingTimer(elapsed),
    onPingDismissed: () => ui.clearPing(),
    onTrialComplete: (metrics) => {
      lastCompletedTrial = metrics.trialId;
      if (metrics.trialId === 1) {
        baselineMetrics = metrics;
        scene.setBaselineRt(metrics.avgReactionMs);
        if (
          metrics.avgReactionMs > 0 &&
          (saved.fastestBaselineMs === null || metrics.avgReactionMs < saved.fastestBaselineMs)
        ) {
          saved.fastestBaselineMs = Math.round(metrics.avgReactionMs);
        }
      }
      if (metrics.trialId === 2 && metrics.switchCostPct > 0) {
        if (saved.lowestSwitchCostPct === null || metrics.switchCostPct < saved.lowestSwitchCostPct) {
          saved.lowestSwitchCostPct = metrics.switchCostPct;
        }
      }
      if (scene.totalScore > saved.bestScore) {
        saved.bestScore = scene.totalScore;
      }
      const isFinal = metrics.trialId === 3;
      if (isFinal) {
        saved.runsCompleted += 1;
      }
      void saveState(SAVE_KEY, saved);
      ui.showAudit(metrics, baselineMetrics, scene.totalScore, isFinal);
    },
    onPlaySfx: (sfx) => {
      if (sfx === 'hit') audio.playHit();
      else if (sfx === 'miss') audio.playMiss();
      else if (sfx === 'ping') audio.playPing();
      else if (sfx === 'dismiss') audio.playDismiss();
      else if (sfx === 'anomaly') audio.playAnomaly();
      else if (sfx === 'complete') audio.playComplete();
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#0f141e',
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
      postBoot: (g: Phaser.Game) => {
        enableTileSpriteHardwareRepeat(g);
        const canvas = g.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (ev) => {
            ev.preventDefault();
          });
        }
      },
    },
    scene: [scene],
  });

  // Expose deterministic debug/state handle for automated playtests
  window.game = {
    get state() {
      return scene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = (seconds * 1000) / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSim(dt);
      }
    },
    pause() {
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startTrial(trialId: TrialId, skipConcept = true) {
      beginTrial(trialId, skipConcept);
    },
    triggerCountPass() {
      scene.handleCountPass();
    },
    triggerSpotAnomaly() {
      scene.handleSpotAnomalyButton();
    },
    dismissActivePing() {
      scene.dismissActivePing();
    },
  };

  ui.showTitle(saved);
  void game;
}

void boot();
