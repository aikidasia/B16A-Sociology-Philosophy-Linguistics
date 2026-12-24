import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'place'
  | 'tooltip'
  | 'dialogue'
  | 'reputation'
  | 'spark'
  | 'room_complete';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/gallery_bgm.mp3',
  place: 'assets/audio/sfx_place.wav',
  tooltip: 'assets/audio/sfx_tooltip.wav',
  dialogue: 'assets/audio/sfx_dialogue.wav',
  reputation: 'assets/audio/sfx_reputation.wav',
  spark: 'assets/audio/sfx_spark.wav',
  room_complete: 'assets/audio/sfx_room_complete.wav',
};

export class GalleryAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'museum_of_meaning_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(AUDIO_TRACKS);
    } catch {
      // Non-fatal if browser defers decode before gesture
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, rate = 1.0): void {
    this.manager.unlock();
    this.manager.playSfx(key, { rate, jitter: 0.03 });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
