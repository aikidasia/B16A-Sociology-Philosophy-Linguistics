import Phaser from 'phaser';
import { LabAudio } from './audio';
import { LabScene } from './scenes/LabScene';
import { OverlayUI } from './ui/OverlayUI';
import type { LabStage, ScheduleType } from './types';

async function boot(): Promise<void> {
  // Wait for curated offline OFL fonts before rendering canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback font if font API fails
    }
  }

  const audio = new LabAudio();
  void audio.initAndPreload();

  const ui = new OverlayUI();
  ui.setMutedState(audio.isMuted());

  const labScene = new LabScene(audio, ui);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#F7EFE0',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: [labScene]
  });

  game.events.once('ready', () => {
    game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  });

  // Wire UI Overlay events -> LabScene + Audio
  ui.on('start-game', () => {
    labScene.startNewGame();
  });

  ui.on('play-again', () => {
    labScene.startNewGame();
  });

  ui.on('toggle-mute', () => {
    const muted = audio.toggleMute();
    ui.setMutedState(muted);
  });

  ui.on('ui-click', () => {
    audio.play('click');
  });

  ui.on('schedule-select', (type: ScheduleType) => {
    labScene.handleScheduleSelect(type);
  });

  ui.on('schedule-trial', () => {
    labScene.handleScheduleTrial();
  });

  ui.on('schedule-pause-test', () => {
    labScene.handleSchedulePauseTest();
  });

  ui.on('enter-classroom-board', () => {
    labScene.enterClassroomBoard();
  });

  ui.on('classroom-choice', (optionId: string) => {
    labScene.handleClassroomChoice(optionId);
  });

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return {
        screen: labScene.screen,
        stage: labScene.stage,
        score: labScene.score,
        lives: 3,
        habitStrength: Math.round(labScene.habitStrength),
        distractionWeight: Math.round(labScene.distractionWeight),
        tutorialStep: labScene.tutorialStep,
        classicalPairings: labScene.classicalPairings,
        operantIndex: labScene.operantIndex,
        schedulePhase: labScene.schedulePhase,
        player: {
          x: Math.round(labScene.scale?.width ? labScene.scale.width / 2 : 640),
          y: Math.round(labScene.scale?.height ? labScene.scale.height / 2 : 360)
        }
      };
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        labScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('LabScene');
    },
    resume() {
      game.scene.resume('LabScene');
    },
    startGame() {
      labScene.startNewGame();
    },
    skipToStage(stage: LabStage) {
      labScene.skipToStage(stage);
    }
  };
}

void boot();
