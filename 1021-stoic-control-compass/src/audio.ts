import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pickup'
  | 'click'
  | 'correct'
  | 'hint'
  | 'focus_spark'
  | 'calm_breeze'
  | 'perfect_echo';

class SoundController {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'stoic_compass_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/bgm_serene.mp3',
        pickup: 'assets/audio/sfx_pickup.wav',
        click: 'assets/audio/sfx_click.wav',
        correct: 'assets/audio/sfx_correct.wav',
        hint: 'assets/audio/sfx_hint.wav',
        focus_spark: 'assets/audio/sfx_focus_spark.wav',
        calm_breeze: 'assets/audio/sfx_calm_breeze.wav',
        perfect_echo: 'assets/audio/sfx_perfect_echo.wav',
      });
    } catch {
      // Audio loading failures should never block gameplay
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  playSfx(key: SfxKey, rate = 1.0): void {
    this.manager.unlock();
    this.manager.playSfx(key, {
      rate,
      jitter: key === 'correct' ? 0.04 : 0,
    });
  }

  toggleMute(): boolean {
    this.manager.unlock();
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

export const sound = new SoundController();
