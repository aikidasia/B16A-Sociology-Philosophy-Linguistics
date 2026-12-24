import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'paper_rustle'
  | 'radar_ping'
  | 'check_tick'
  | 'stamp_thud'
  | 'unlock_chime'
  | 'error_buzz'
  | 'clock_tick';

const TRACK_URLS: Record<SfxKey | 'bgm_desk', string> = {
  bgm_desk: 'assets/audio/bgm_desk.mp3',
  paper_rustle: 'assets/audio/paper_rustle.wav',
  radar_ping: 'assets/audio/radar_ping.wav',
  check_tick: 'assets/audio/check_tick.wav',
  stamp_thud: 'assets/audio/stamp_thud.wav',
  unlock_chime: 'assets/audio/unlock_chime.wav',
  error_buzz: 'assets/audio/error_buzz.wav',
  clock_tick: 'assets/audio/clock_tick.wav',
};

export class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'cbr_audio_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
        .load(TRACK_URLS)
        .then(() => {
          this.loaded = true;
        })
        .catch(() => {
          this.loaded = true;
        });
    }
    return this.loadingPromise;
  }

  async unlockAndStartBgm(): Promise<void> {
    try {
      await this.manager.unlock();
      await this.ensureLoaded();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm_desk', { loop: true, volume: 0.28, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay errors before user gesture
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    try {
      this.manager.playSfx(this.loaded ? key : TRACK_URLS[key], opts);
    } catch {
      // Ignore audio errors if not unlocked yet
    }
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
