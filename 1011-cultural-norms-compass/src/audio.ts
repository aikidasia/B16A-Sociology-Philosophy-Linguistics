import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { gameEvents } from './events';

export type SfxKey =
  | 'pickup'
  | 'tick'
  | 'correct'
  | 'badge_spin'
  | 'stamp'
  | 'rewind'
  | 'dialogue'
  | 'victory';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_atlas.mp3',
  pickup: 'assets/audio/sfx_pickup.wav',
  tick: 'assets/audio/sfx_tick.wav',
  correct: 'assets/audio/sfx_correct.wav',
  badge_spin: 'assets/audio/sfx_badge_spin.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  rewind: 'assets/audio/sfx_rewind.wav',
  dialogue: 'assets/audio/sfx_dialogue.wav',
  victory: 'assets/audio/sfx_victory.wav',
};

class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'cultural_norms_compass_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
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

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.preload().then(() => {
        if (!this.manager.isMuted()) {
          this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && this.bgmStarted) {
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    gameEvents.emit('audio:mute-changed', muted);
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const audio = new GameAudio();
