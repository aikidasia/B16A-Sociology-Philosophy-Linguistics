import Phaser from 'phaser';
import { labAudio } from './audio';
import { LabArenaScene } from './scenes/LabArenaScene';
import { getSave, hydrateSave, setupAutoSave } from './storage';
import type { LevelId, PadSlot } from './types';
import { OverlayManager } from './ui/OverlayManager';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  await hydrateSave();
  setupAutoSave();
  labAudio.init();

  const arenaScene = new LabArenaScene();

  const overlay = new OverlayManager({
    onStartClicked: () => {
      labAudio.unlockAndStartBgm();
      labAudio.playClick();
      if (!getSave().completedTutorial) {
        arenaScene.startInteractiveTutorial();
      } else {
        arenaScene.startLevel(1);
      }
    },
    onSelectLevel: (levelId: LevelId) => {
      labAudio.unlockAndStartBgm();
      labAudio.playClick();
      arenaScene.startLevel(levelId);
    },
    onToggleMute: () => {
      const muted = labAudio.toggleMute();
      return muted;
    },
    onBriefingDismissed: () => {
      labAudio.unlockAndStartBgm();
      arenaScene.onBriefingDismissed();
    },
    onTutorialSkip: () => {
      labAudio.unlockAndStartBgm();
      arenaScene.skipTutorial();
    },
    onTutorialNext: () => {
      labAudio.unlockAndStartBgm();
      arenaScene.advanceTutorialNext();
    },
    onMythAnswered: (choice) => {
      arenaScene.onMythAnswered(choice);
    },
    onMythContinue: () => {
      arenaScene.onMythContinue();
    },
    onModalPause: (paused) => {
      arenaScene.setModalPaused(paused);
    },
    onReplayTutorial: () => {
      labAudio.unlockAndStartBgm();
      labAudio.playClick();
      arenaScene.startInteractiveTutorial();
    },
    onBackToTitle: () => {
      labAudio.playClick();
      arenaScene.enterTitle();
    },
  });

  overlay.syncMuteButtons(labAudio.isMuted());
  arenaScene.setOverlay(overlay);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1324',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      pixelArt: false,
      roundPixels: false,
    },
    scene: [arenaScene],
    callbacks: {
      postBoot: (bootedGame) => {
        const canvas = bootedGame.canvas;
        if (canvas) {
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }
      },
    },
  });

  window.game = {
    get state() {
      return arenaScene.getStateSnapshot();
    },
    sim(seconds: number) {
      const totalMs = Math.max(0, seconds * 1000);
      const step = 16;
      let rem = totalMs;
      while (rem > 0) {
        const dt = Math.min(step, rem);
        arenaScene.simStep(dt);
        rem -= dt;
      }
    },
    pause() {
      arenaScene.setModalPaused(true);
    },
    resume() {
      arenaScene.setModalPaused(false);
    },
    startLevel(levelId: LevelId) {
      arenaScene.startLevel(levelId);
    },
    answerSlot(slot: PadSlot) {
      arenaScene.handleSlotInput(slot);
    },
  };

  void game;
}

bootstrap();
