import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/bgm_city_ambient.mp3',
  select: 'assets/audio/sfx_select.wav',
  cheap_talk: 'assets/audio/sfx_cheap_talk.wav',
  costly_signal: 'assets/audio/sfx_costly_signal.wav',
  sync_success: 'assets/audio/sfx_sync_success.wav',
  sync_miss: 'assets/audio/sfx_sync_miss.wav',
  popup: 'assets/audio/sfx_popup.wav',
} as const;

export type SfxKey = Exclude<keyof typeof TRACKS, 'bgm'>;

class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'clocktower_pact_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStart(): Promise<void> {
    try {
      await this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
      }
    } catch {
      // Ignore autoplay errors before gesture
    }
  }

  playSfx(key: SfxKey, rate = 1): void {
    if (!this.loaded) return;
    try {
      this.audio.playSfx(key, { rate, jitter: 0.03 });
    } catch {
      // Ignore if context not ready
    }
  }

  toggleMute(): boolean {
    const next = this.audio.toggleMute();
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const sound = new SoundController();
