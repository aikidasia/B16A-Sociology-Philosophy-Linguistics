import Phaser from 'phaser';
import { MISSIONS, WIZARDS } from './data/curriculum';
import { gameBus } from './events';
import { sound } from './audio';
import { DEFAULT_SAVE, hydrateSave, persistSave, setupAutoSave } from './storage';
import { WorkbenchScene } from './scenes/WorkbenchScene';
import { HudController } from './ui/HudController';
import { GameRuntimeState, MissionDef, SaveData } from './types';

let saveData: SaveData = structuredClone(DEFAULT_SAVE);
let currentScreen: 'title' | 'playing' | 'gameover' = 'title';
let workbenchScene: WorkbenchScene | null = null;
let hud: HudController | null = null;
let phaserGame: Phaser.Game | null = null;

function buildRuntimeState(): GameRuntimeState {
  const snap = workbenchScene?.getRuntimeSnapshot() ?? {
    missionIndex: saveData.currentMissionIndex,
    missionId: MISSIONS[saveData.currentMissionIndex]?.id ?? MISSIONS[0].id,
    regionId: MISSIONS[saveData.currentMissionIndex]?.regionId ?? 'studio',
    movesLeft: 5,
    placedCount: 0,
    totalSlots: 2,
    mascotX: 0,
    mascotY: 0,
  };
  return {
    screen: currentScreen,
    score: saveData.highScore,
    lives: snap.movesLeft,
    linguisticPoints: saveData.linguisticPoints,
    missionIndex: snap.missionIndex,
    missionId: snap.missionId,
    regionId: snap.regionId,
    movesLeft: snap.movesLeft,
    placedCount: snap.placedCount,
    totalSlots: snap.totalSlots,
    wizardOpen: hud?.isWizardOpen() ?? false,
    player: {
      x: snap.mascotX,
      y: snap.mascotY,
      completedMissions: saveData.completedMissionIds.length,
    },
  };
}

function syncWindowGame(): void {
  if (window.game) {
    window.game.state = buildRuntimeState();
  }
}

function handleMissionWon(
  mission: MissionDef,
  movesLeft: number,
): { rewardLP: number; bonusLP: number; isFirstClear: boolean } {
  const isFirstClear = !saveData.completedMissionIds.includes(mission.id);
  const bonusLP = Math.max(5, movesLeft * 5);
  const rewardLP = isFirstClear ? mission.rewardLP : 0;

  if (isFirstClear) {
    saveData.completedMissionIds.push(mission.id);
  }
  saveData.linguisticPoints += rewardLP + bonusLP;
  saveData.totalSolved += 1;
  saveData.highScore = Math.max(
    saveData.highScore,
    saveData.completedMissionIds.length * 100 + saveData.linguisticPoints,
  );
  saveData.currentMissionIndex = Math.min(MISSIONS.length - 1, mission.index + 1);

  void persistSave(saveData);
  syncWindowGame();
  return { rewardLP, bonusLP, isFirstClear };
}

function startMissionWithWizard(index: number): void {
  const safeIdx = Math.max(0, Math.min(MISSIONS.length - 1, index));
  saveData.currentMissionIndex = safeIdx;
  currentScreen = 'playing';
  workbenchScene?.loadMission(safeIdx);
  workbenchScene?.setInputLocked(false);

  const mission = MISSIONS[safeIdx];
  if (mission.wizardId && !saveData.seenWizardIds.includes(mission.wizardId)) {
    const wiz = WIZARDS[mission.wizardId];
    if (wiz && hud) {
      saveData.seenWizardIds.push(mission.wizardId);
      void persistSave(saveData);
      hud.showWizard(wiz);
    }
  }
  syncWindowGame();
}

async function boot(): Promise<void> {
  // Wait briefly for offline @font-face typography so canvas text renders with custom fonts
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => window.setTimeout(resolve, 1200)),
    ]);
  }

  saveData = await hydrateSave(MISSIONS.length - 1);
  setupAutoSave(() => saveData);

  workbenchScene = new WorkbenchScene();
  workbenchScene.bindProgression(handleMissionWon);

  hud = new HudController(
    () => saveData,
    (noteId, cost) => {
      if (saveData.linguisticPoints < cost) return false;
      if (!saveData.unlockedNoteIds.includes(noteId)) {
        saveData.linguisticPoints -= cost;
        saveData.unlockedNoteIds.push(noteId);
        void persistSave(saveData);
        syncWindowGame();
      }
      return true;
    },
    (open) => {
      workbenchScene?.setInputLocked(open);
      syncWindowGame();
    },
  );

  // Wire UI -> Scene events
  gameBus.on('ui:startGame', () => {
    const startIdx =
      saveData.completedMissionIds.length === 0 ? 0 : saveData.currentMissionIndex;
    startMissionWithWizard(startIdx);
  });

  gameBus.on('ui:selectMission', (idx) => {
    startMissionWithWizard(idx);
  });

  gameBus.on('ui:retryMission', () => {
    currentScreen = 'playing';
    const cur = workbenchScene?.getRuntimeSnapshot().missionIndex ?? 0;
    workbenchScene?.loadMission(cur);
    workbenchScene?.setInputLocked(false);
    syncWindowGame();
  });

  gameBus.on('ui:nextMission', () => {
    const cur = workbenchScene?.getRuntimeSnapshot().missionIndex ?? 0;
    if (cur < MISSIONS.length - 1) {
      startMissionWithWizard(cur + 1);
    } else {
      hud?.openMap();
    }
  });

  gameBus.on('ui:requestHint', () => {
    const cost = 10;
    if (saveData.linguisticPoints < cost) {
      sound.play('error');
      gameBus.emit('scene:feedback', {
        message: 'Need 10 LP for a smart hint—check your free Starter Guide in Field Notes!',
        kind: 'warn',
      });
      return;
    }
    if (workbenchScene?.giveSmartHint()) {
      saveData.linguisticPoints -= cost;
      void persistSave(saveData);
      hud?.refreshCounters();
      syncWindowGame();
    }
  });

  gameBus.on('scene:outOfMoves', () => {
    currentScreen = 'gameover';
    syncWindowGame();
  });

  gameBus.on('state:changed', () => {
    syncWindowGame();
  });

  // Register deterministic window.game handle
  window.game = {
    state: buildRuntimeState(),
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      for (let i = 0; i < steps; i++) {
        workbenchScene?.update(performance.now(), 16.6667);
      }
      syncWindowGame();
    },
    pause() {
      if (phaserGame?.scene.isActive('WorkbenchScene')) {
        phaserGame.scene.pause('WorkbenchScene');
      }
    },
    resume() {
      if (phaserGame?.scene.isPaused('WorkbenchScene')) {
        phaserGame.scene.resume('WorkbenchScene');
      }
    },
    startMission(index: number) {
      document.getElementById('title-overlay')?.classList.add('hidden');
      document.getElementById('hud-top')?.classList.remove('hidden');
      document.getElementById('mission-header-wrap')?.classList.remove('hidden');
      startMissionWithWizard(index);
    },
    solveCurrentForTest() {
      workbenchScene?.solveCurrentForTest();
    },
  };

  // Boot Phaser 4 with responsive full-viewport RESIZE
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1d3540',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      antialias: true,
    },
    scene: [workbenchScene],
  };

  phaserGame = new Phaser.Game(config);
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });
}

void boot();
