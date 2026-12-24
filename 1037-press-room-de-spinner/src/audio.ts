import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'highlight'
  | 'lensOpen'
  | 'correct'
  | 'wrong'
  | 'stamp'
  | 'paper'
  | 'tick'
  | 'fanfare';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private unlocked = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'press_room_despinner_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/newsroom_bgm.mp3',
      highlight: 'assets/audio/sfx_highlight.wav',
      lensOpen: 'assets/audio/sfx_lens_open.wav',
      correct: 'assets/audio/sfx_correct.wav',
      wrong: 'assets/audio/sfx_wrong.wav',
      stamp: 'assets/audio/sfx_stamp.wav',
      paper: 'assets/audio/sfx_paper.wav',
      tick: 'assets/audio/sfx_tick.wav',
      fanfare: 'assets/audio/sfx_fanfare.wav',
    });
  }

  unlockAndPlayBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      void this.audio.unlock();
      void this.preload().then(() => {
        this.audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 600 });
      });
    } else {
      this.audio.playBgm('bgm', { loop: true, volume: 0.26, fadeMs: 300 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.unlocked) {
      this.unlocked = true;
      void this.audio.unlock();
    }
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.75,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
