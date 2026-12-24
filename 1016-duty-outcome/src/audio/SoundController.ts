import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'card' | 'lens' | 'seal' | 'chime' | 'agree' | 'clash' | 'unlock';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private unlocked = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'duty_outcome_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/bgm_treaty.mp3',
        card: 'assets/audio/sfx_card.wav',
        lens: 'assets/audio/sfx_lens.wav',
        seal: 'assets/audio/sfx_seal.wav',
        chime: 'assets/audio/sfx_chime.wav',
        agree: 'assets/audio/sfx_agree.wav',
        clash: 'assets/audio/sfx_clash.wav',
        unlock: 'assets/audio/sfx_unlock.wav',
      });
    } catch {
      // Ignore audio load errors in headless or restricted environments
    }
  }

  public unlockAndStartBgm(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      void this.audio.unlock();
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }

  public play(key: SfxKey, rate = 1): void {
    if (!this.unlocked) return;
    this.audio.playSfx(key, { rate, jitter: 0.03 });
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.unlockAndStartBgm();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
