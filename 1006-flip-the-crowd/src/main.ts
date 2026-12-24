import Phaser from 'phaser';
import { LabAudio } from './audio';
import { HudOverlay } from './ui/HudOverlay';
import { BootScene } from './scenes/BootScene';
import { LabScene } from './scenes/LabScene';
import type { GameStateSnapshot } from './types';

function bootstrap(): void {
  const uiRoot = document.getElementById('ui-root');
  if (!uiRoot) throw new Error('Missing #ui-root');

  const audio = new LabAudio();
  void audio.preload();

  let phaserGame: Phaser.Game | null = null;
  const getLabScene = (): LabScene | null => {
    if (!phaserGame) return null;
    const s = phaserGame.scene.getScene('LabScene');
    return s && s.scene.isActive() ? (s as LabScene) : null;
  };

  const hud = new HudOverlay(uiRoot, {
    onStartGame: () => getLabScene()?.startGame(),
    onDismissConcept: () => getLabScene()?.dismissConcept(),
    onSelectRole: (roleId) => getLabScene()?.selectRole(roleId),
    onRhythmTap: () => getLabScene()?.triggerRhythmInput(),
    onNextLevel: () => getLabScene()?.nextLevel(),
    onRetryLevel: () => getLabScene()?.retryLevel(),
    onReplayAll: () => getLabScene()?.replayAll(),
    onToggleMute: () => audio.toggleMute(),
  });
  hud.setMutedLabel(audio.isMuted());

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#1c2c40',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [BootScene, LabScene],
    callbacks: {
      preBoot: (game) => {
        game.registry.set('labAudio', audio);
        game.registry.set('hudOverlay', hud);
      },
    },
  };

  phaserGame = new Phaser.Game(config);

  const fallbackState: GameStateSnapshot = {
    screen: 'title',
    score: 0,
    lives: 3,
    level: 1,
    totalLevels: 4,
    scenarioId: 'lab_1_asch_tutorial',
    scenarioKind: 'boardroom',
    phase: 'title',
    conceptModalOpen: false,
    dissenterTokensLeft: 1,
    pressurePercent: 0,
    assignedRoles: 0,
    requiredRoles: 0,
    rhythmProgress: 0,
    rhythmCombo: 0,
    crowdSynced: true,
    unlockedConcepts: [],
    player: { x: 640, y: 360 },
  };

  window.game = {
    get state(): GameStateSnapshot {
      return getLabScene()?.getSnapshot() ?? fallbackState;
    },
    sim(seconds: number): void {
      const scene = getLabScene();
      if (!scene) return;
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    startGame(): void {
      getLabScene()?.startGame();
    },
    dismissConcept(): void {
      getLabScene()?.dismissConcept();
    },
    loadLevel(index: number): void {
      getLabScene()?.loadLevel(index);
    },
    triggerRhythmInput(): void {
      getLabScene()?.triggerRhythmInput();
    },
    pause(): void {
      getLabScene()?.setPaused(true);
    },
    resume(): void {
      getLabScene()?.setPaused(false);
    },
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
