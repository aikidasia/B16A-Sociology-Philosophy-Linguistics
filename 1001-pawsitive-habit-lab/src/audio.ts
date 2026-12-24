import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'pawsitive_habit_lab_mute',
      defaultSfxMinGapMs: 45
    });
  }

  async initAndPreload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_lab.mp3',
      bell: 'assets/audio/sfx_bell.wav',
      treat: 'assets/audio/sfx_treat.wav',
      sparkle: 'assets/audio/sfx_sparkle.wav',
      redirect: 'assets/audio/sfx_redirect.wav',
      click: 'assets/audio/sfx_click.wav',
      stage_clear: 'assets/audio/sfx_stage_clear.wav'
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: 'bell' | 'treat' | 'sparkle' | 'redirect' | 'click' | 'stage_clear', jitter = 0.04): void {
    this.manager.unlock();
    this.manager.playSfx(key, { jitter });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
