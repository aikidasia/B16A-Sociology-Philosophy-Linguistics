import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pickup'
  | 'lock'
  | 'discard'
  | 'shatter'
  | 'wave'
  | 'tier_clear'
  | 'lens';

class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'pyramid_of_proof_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_pyramid.mp3',
      pickup: 'assets/audio/pickup.wav',
      lock: 'assets/audio/lock.wav',
      discard: 'assets/audio/discard.wav',
      shatter: 'assets/audio/shatter.wav',
      wave: 'assets/audio/wave.wav',
      tier_clear: 'assets/audio/tier_clear.wav',
      lens: 'assets/audio/lens.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, opts?: { rate?: number; jitter?: number; volume?: number }): void {
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}

export const sound = new SoundController();
