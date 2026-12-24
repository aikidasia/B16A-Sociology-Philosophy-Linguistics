import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'clue'
  | 'flip'
  | 'scale'
  | 'grade_a'
  | 'grade_b'
  | 'unlock';

class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'empathy_scale_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_warm.mp3',
      click: 'assets/audio/sfx_click.wav',
      clue: 'assets/audio/sfx_clue.wav',
      flip: 'assets/audio/sfx_flip.wav',
      scale: 'assets/audio/sfx_scale.wav',
      grade_a: 'assets/audio/sfx_grade_a.wav',
      grade_b: 'assets/audio/sfx_grade_b.wav',
      unlock: 'assets/audio/sfx_unlock.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  public playSfx(name: SfxName): void {
    this.manager.unlock();
    this.manager.playSfx(name);
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 300 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const gameAudio = new GameAudio();
