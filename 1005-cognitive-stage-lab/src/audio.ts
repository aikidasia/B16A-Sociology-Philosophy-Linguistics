import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'chime_mastery'
  | 'pour_water'
  | 'cloth_whoosh'
  | 'scale_clink'
  | 'ui_click'
  | 'ui_slider'
  | 'upgrade_unlock'
  | 'gentle_nudge';

export class LabAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'cognitive_stage_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async initAndUnlock(): Promise<void> {
    await this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm: 'assets/audio/lab_bgm.mp3',
        chime_mastery: 'assets/audio/chime_mastery.wav',
        pour_water: 'assets/audio/pour_water.wav',
        cloth_whoosh: 'assets/audio/cloth_whoosh.wav',
        scale_clink: 'assets/audio/scale_clink.wav',
        ui_click: 'assets/audio/ui_click.wav',
        ui_slider: 'assets/audio/ui_slider.wav',
        upgrade_unlock: 'assets/audio/upgrade_unlock.wav',
        gentle_nudge: 'assets/audio/gentle_nudge.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const next = this.manager.toggleMute();
    return next;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
