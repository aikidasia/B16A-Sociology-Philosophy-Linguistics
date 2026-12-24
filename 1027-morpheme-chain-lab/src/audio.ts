import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_studio.mp3',
  pickup: 'assets/audio/sfx_pickup.wav',
  snap: 'assets/audio/sfx_snap.wav',
  sparkle: 'assets/audio/sfx_sparkle.wav',
  error: 'assets/audio/sfx_error.wav',
  complete: 'assets/audio/sfx_complete.wav',
  click: 'assets/audio/sfx_click.wav',
};

class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'morpheme_chain_lab_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async unlockAndStart(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio
          .load(TRACKS)
          .then(() => {
            this.loaded = true;
          })
          .catch(() => {
            this.loaded = true;
          });
      }
      await this.loadingPromise;
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: 'pickup' | 'snap' | 'sparkle' | 'error' | 'complete' | 'click', rate = 1): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, { rate, jitter: 0.04 });
  }

  toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const sound = new SoundController();
