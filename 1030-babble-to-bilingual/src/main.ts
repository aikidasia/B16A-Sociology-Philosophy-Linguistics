import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import {
  ALL_MILESTONES,
  EXPOSURE_ACTIVITIES,
  isBalanceInSweetSpot,
  MILESTONE_BY_ID,
  PHASES,
} from './data/curriculum';
import { GameAudio } from './audio';
import { TimelineScene } from './scenes/TimelineScene';
import { HudController } from './ui/HudController';
import {
  ExposureActivity,
  GameSaveData,
  GameStateSnapshot,
  PhaseId,
  SpeechMilestone,
} from './types';

const SAVE_KEY = 'babble_save_v1';
const HIGH_SCORE_KEY = 'babble_high_score';

const DEFAULT_SAVE: GameSaveData = {
  schemaVersion: 1,
  currentPhase: 1,
  unlockedPhase: 1,
  score: 0,
  focusBonusCount: 0,
  exposureBalance: 50,
  completedMilestones: [],
  seenPhaseWizards: [],
  tutorialSeen: false,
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
          source?: { glTexture?: { wrapS?: number; wrapT?: number } };
          u0?: number;
          v0?: number;
          u1?: number;
          v1?: number;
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
      f?.u0 === 0 &&
      f?.v0 === 1 &&
      f?.u1 === 1 &&
      f?.v1 === 0;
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

function hydrateSave(raw: unknown): GameSaveData {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_SAVE);
  const r = raw as Partial<GameSaveData>;
  const clampPhase = (n: unknown): PhaseId => {
    const v = Number(n);
    if (v === 1 || v === 2 || v === 3 || v === 4) return v;
    return 1;
  };
  const validMilestoneSet = new Set(ALL_MILESTONES.map((m) => m.id));
  const completed = Array.isArray(r.completedMilestones)
    ? r.completedMilestones.filter((id): id is string => typeof id === 'string' && validMilestoneSet.has(id))
    : [];
  const seenWizards = Array.isArray(r.seenPhaseWizards)
    ? r.seenPhaseWizards.map(clampPhase)
    : [];

  return {
    schemaVersion: 1,
    currentPhase: clampPhase(r.currentPhase),
    unlockedPhase: clampPhase(r.unlockedPhase),
    score: Number.isFinite(r.score) ? Math.max(0, Number(r.score)) : 0,
    focusBonusCount: Number.isFinite(r.focusBonusCount) ? Math.max(0, Number(r.focusBonusCount)) : 0,
    exposureBalance: Number.isFinite(r.exposureBalance)
      ? Phaser.Math.Clamp(Number(r.exposureBalance), 5, 95)
      : 50,
    completedMilestones: completed,
    seenPhaseWizards: Array.from(new Set(seenWizards)),
    tutorialSeen: Boolean(r.tutorialSeen),
  };
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Continue even if fonts.ready rejects in restricted environments
  }

  const bus = new EventEmitter();
  const audio = new GameAudio();
  void audio.preload();

  const hud = new HudController(bus, audio);

  const loadedRaw = await loadState<GameSaveData | null>(SAVE_KEY, null);
  const loadedHigh = await loadState<number>(HIGH_SCORE_KEY, 0);
  let highScore = Number.isFinite(loadedHigh) ? loadedHigh : 0;
  let save: GameSaveData = loadedRaw ? hydrateSave(loadedRaw) : structuredClone(DEFAULT_SAVE);
  let hasExistingRun = Boolean(loadedRaw && save.completedMilestones.length > 0 && save.completedMilestones.length < ALL_MILESTONES.length);

  let screen: GameStateSnapshot['screen'] = 'title';
  let viewedPhase: PhaseId = save.currentPhase;
  let timelineScene: TimelineScene | null = null;
  let pendingPhaseWizard: PhaseId | null = null;
  let pendingSummary = false;

  hud.updateTitleScreen(hasExistingRun, highScore);

  const buildStateSnapshot = (): GameStateSnapshot => ({
    screen,
    score: save.score,
    highScore: Math.max(highScore, save.score),
    currentPhase: viewedPhase,
    unlockedPhase: save.unlockedPhase,
    exposureBalance: Math.round(save.exposureBalance),
    inSweetSpot: isBalanceInSweetSpot(save.exposureBalance),
    milestonesCompleted: save.completedMilestones.length,
    totalMilestones: ALL_MILESTONES.length,
    focusBonusCount: save.focusBonusCount,
    modalOpen: hud.isModalOpen(),
    player: {
      cameraX: timelineScene?.getCameraX() ?? 0,
      phase: viewedPhase,
    },
  });

  const syncAll = () => {
    const balanced = isBalanceInSweetSpot(save.exposureBalance);
    timelineScene?.syncProgress(save.completedMilestones, save.unlockedPhase, balanced);
    hud.renderHud(save, viewedPhase);
    if (window.game) {
      window.game.state = buildStateSnapshot();
    }
  };

  const persistCheckpoint = () => {
    highScore = Math.max(highScore, save.score);
    void saveState(HIGH_SCORE_KEY, highScore);
    void saveState(SAVE_KEY, save);
  };

  const maybeOpenPhaseWizard = (phaseId: PhaseId) => {
    if (save.seenPhaseWizards.includes(phaseId)) return;
    const phaseDef = PHASES.find((p) => p.id === phaseId);
    if (!phaseDef) return;
    save.seenPhaseWizards.push(phaseId);
    persistCheckpoint();
    hud.showPhaseWizard(phaseDef);
  };

  const beginGameplay = (isNew: boolean) => {
    if (isNew) {
      save = structuredClone(DEFAULT_SAVE);
      void deleteState(SAVE_KEY);
      viewedPhase = 1;
      pendingPhaseWizard = null;
      pendingSummary = false;
    } else {
      viewedPhase = save.unlockedPhase;
    }

    screen = 'playing';
    hud.showGameplay();
    timelineScene?.setPlaying(true);
    timelineScene?.focusPhase(viewedPhase, false);
    syncAll();

    if (isNew && !save.tutorialSeen) {
      pendingPhaseWizard = 1;
      hud.showTutorial(0);
    } else {
      maybeOpenPhaseWizard(viewedPhase);
    }
  };

  const triggerActivity = (activityId: ExposureActivity['id']) => {
    if (screen !== 'playing') return;
    const act = EXPOSURE_ACTIVITIES[activityId];
    if (!act) return;

    const wasBalanced = isBalanceInSweetSpot(save.exposureBalance);
    let nextBal = save.exposureBalance + act.balanceShift;
    if (act.centerPull > 0) {
      const diff = 50 - nextBal;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), act.centerPull);
      nextBal += step;
    }
    save.exposureBalance = Phaser.Math.Clamp(Math.round(nextBal), 5, 95);

    const nowBalanced = isBalanceInSweetSpot(save.exposureBalance);
    if (nowBalanced) {
      audio.playBoost();
      save.score += act.focusBonus;
      timelineScene?.celebrateActivity(0x5b8c6a);
      hud.showToast(
        wasBalanced
          ? `${act.toastMessage} (+${act.focusBonus} Focus)`
          : `${act.toastMessage} Sweet Spot Active (+50% Insight)!`,
      );
    } else {
      audio.playPop();
      timelineScene?.celebrateActivity(act.id === 'story_en' ? 0xd96b43 : 0x4a90b8);
      hud.showToast(act.toastMessage);
    }

    syncAll();
    persistCheckpoint();
  };

  // Bus event handlers
  bus.on('scene:ready', (scene: TimelineScene) => {
    timelineScene = scene;
    syncAll();
  });

  bus.on('ui:start-new', () => {
    beginGameplay(true);
  });

  bus.on('ui:continue', () => {
    beginGameplay(false);
  });

  bus.on('ui:tutorial-finished', () => {
    save.tutorialSeen = true;
    persistCheckpoint();
    if (pendingPhaseWizard) {
      const p = pendingPhaseWizard;
      pendingPhaseWizard = null;
      maybeOpenPhaseWizard(p);
    }
  });

  bus.on('ui:modal-opened', () => {
    timelineScene?.setModalOpen(true);
    if (window.game) window.game.state = buildStateSnapshot();
  });

  bus.on('ui:modal-closed', () => {
    timelineScene?.setModalOpen(false);
    if (pendingSummary) {
      pendingSummary = false;
      screen = 'gameover';
      timelineScene?.setPlaying(false);
      hud.showCompletionSummary(save, highScore);
      if (window.game) window.game.state = buildStateSnapshot();
      return;
    }
    if (pendingPhaseWizard) {
      const p = pendingPhaseWizard;
      pendingPhaseWizard = null;
      timelineScene?.focusPhase(p, true);
      viewedPhase = p;
      syncAll();
      maybeOpenPhaseWizard(p);
      return;
    }
    if (window.game) window.game.state = buildStateSnapshot();
  });

  bus.on('ui:open-log', () => {
    hud.showFieldLog(save.completedMilestones);
  });

  bus.on('ui:focus-phase', (phaseId: PhaseId) => {
    if (phaseId > save.unlockedPhase) return;
    viewedPhase = phaseId;
    save.currentPhase = phaseId;
    timelineScene?.focusPhase(phaseId, true);
    syncAll();
    maybeOpenPhaseWizard(phaseId);
  });

  bus.on('phase:viewed', (phaseId: PhaseId) => {
    viewedPhase = phaseId;
    hud.renderHud(save, viewedPhase);
    if (window.game) window.game.state = buildStateSnapshot();
  });

  bus.on('ui:pan', (dx: number) => {
    timelineScene?.panBy(dx);
  });

  bus.on('ui:activity', (activityId: ExposureActivity['id']) => {
    triggerActivity(activityId);
  });

  bus.on('child:tapped', (phaseId: PhaseId) => {
    audio.playPop();
    const phase = PHASES.find((p) => p.id === phaseId);
    if (phase) {
      hud.showToast(`Maya (${phase.shortAge}) in the ${phase.zoneName}! Tap a speech bubble above.`);
    }
  });

  bus.on('bubble:locked', (milestone: SpeechMilestone) => {
    audio.playAlert();
    hud.showToast(`Complete Phase ${milestone.phaseId - 1} milestones first to unlock ${milestone.ageLabel}!`);
  });

  bus.on('bubble:selected', (milestone: SpeechMilestone) => {
    audio.playPop();
    const alreadyDone = save.completedMilestones.includes(milestone.id);
    const inSweetSpot = isBalanceInSweetSpot(save.exposureBalance);
    hud.showMilestoneAnalyzer(milestone, alreadyDone, inSweetSpot);
  });

  bus.on(
    'milestone:solved',
    ({ milestone, earned, gotBonus }: { milestone: SpeechMilestone; earned: number; gotBonus: boolean }) => {
      if (!save.completedMilestones.includes(milestone.id)) {
        save.completedMilestones.push(milestone.id);
        save.score += earned;
        if (gotBonus) {
          save.focusBonusCount += 1;
        }
        // Apply realistic household language drift after analyzing a speech sample
        save.exposureBalance = Phaser.Math.Clamp(
          save.exposureBalance + milestone.driftDelta,
          10,
          90,
        );

        const nowBalanced = isBalanceInSweetSpot(save.exposureBalance);
        if (!nowBalanced) {
          hud.showToast(
            save.exposureBalance < 40
              ? 'Exposure drifted toward English — try Cuento (ES) or Bilingual Song!'
              : 'Exposure drifted toward Español — try Storytime (EN) or Bilingual Song!',
            3600,
          );
        }

        // Check if current phase is now complete -> unlock next phase or trigger Age 6 summary!
        const phaseDef = PHASES.find((p) => p.id === milestone.phaseId);
        const phaseComplete = phaseDef?.milestones.every((m) =>
          save.completedMilestones.includes(m.id),
        );

        if (phaseComplete) {
          if (milestone.phaseId < 4) {
            const nextPhase = (milestone.phaseId + 1) as PhaseId;
            if (nextPhase > save.unlockedPhase) {
              save.unlockedPhase = nextPhase;
              save.currentPhase = nextPhase;
              pendingPhaseWizard = nextPhase;
            }
          } else if (save.completedMilestones.length >= ALL_MILESTONES.length) {
            pendingSummary = true;
          }
        }

        highScore = Math.max(highScore, save.score);
        syncAll();
        persistCheckpoint();
      }
    },
  );

  // Auto-save registration
  registerAutoSave(
    () => ({
      [HIGH_SCORE_KEY]: Math.max(highScore, save.score),
      [SAVE_KEY]: save,
    }),
    { intervalMs: 10000 },
  );

  // Create Phaser 4 Game
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#f5e6cf',
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    callbacks: {
      postBoot: enableTileSpriteHardwareRepeat,
    },
    scene: [],
  });

  game.scene.add('TimelineScene', TimelineScene, true, { bus });

  // WebGL context loss safety
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic window.game handle
  window.game = {
    state: buildStateSnapshot(),
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        timelineScene?.stepSimulation(dt);
      }
      if (window.game) {
        window.game.state = buildStateSnapshot();
      }
    },
    pause() {
      game.scene.pause('TimelineScene');
    },
    resume() {
      game.scene.resume('TimelineScene');
    },
    startNewGame() {
      beginGameplay(true);
    },
    openMilestone(milestoneId: string) {
      const m = MILESTONE_BY_ID[milestoneId];
      if (!m) return;
      hud.showMilestoneAnalyzer(
        m,
        save.completedMilestones.includes(m.id),
        isBalanceInSweetSpot(save.exposureBalance),
      );
    },
    triggerActivity(activityId: ExposureActivity['id']) {
      triggerActivity(activityId);
    },
    focusPhase(phaseId: PhaseId) {
      viewedPhase = phaseId;
      timelineScene?.focusPhase(phaseId, false);
      syncAll();
    },
  };
}

void boot();
