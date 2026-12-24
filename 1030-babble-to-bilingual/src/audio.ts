import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'babble_to_bilingual_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_nursery.mp3',
      pop: 'assets/audio/sfx_pop.wav',
      chime: 'assets/audio/sfx_chime.wav',
      flip: 'assets/audio/sfx_flip.wav',
      alert: 'assets/audio/sfx_alert.wav',
      boost: 'assets/audio/sfx_boost.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playPop(): void {
    this.manager.playSfx('pop', { volume: 0.78, jitter: 0.08 });
  }

  playChime(): void {
    this.manager.playSfx('chime', { volume: 0.75 });
  }

  playFlip(): void {
    this.manager.playSfx('flip', { volume: 0.65, jitter: 0.05 });
  }

  playAlert(): void {
    this.manager.playSfx('alert', { volume: 0.65 });
  }

  playBoost(): void {
    this.manager.playSfx('boost', { volume: 0.72 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
