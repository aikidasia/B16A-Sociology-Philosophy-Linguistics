import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'sfx_click'
  | 'sfx_popup'
  | 'sfx_place'
  | 'sfx_panic'
  | 'sfx_flip'
  | 'sfx_assign'
  | 'sfx_beat_hit'
  | 'sfx_beat_miss'
  | 'sfx_win';

export type BgmKey = 'bgm_lab' | 'bgm_rhythm';

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private currentBgm: BgmKey | null = null;
  private desiredBgm: BgmKey = 'bgm_lab';

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'flip_the_crowd_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm_lab: 'assets/audio/bgm_lab.mp3',
        bgm_rhythm: 'assets/audio/bgm_rhythm.mp3',
        sfx_click: 'assets/audio/sfx_click.wav',
        sfx_popup: 'assets/audio/sfx_popup.wav',
        sfx_place: 'assets/audio/sfx_place.wav',
        sfx_panic: 'assets/audio/sfx_panic.wav',
        sfx_flip: 'assets/audio/sfx_flip.wav',
        sfx_assign: 'assets/audio/sfx_assign.wav',
        sfx_beat_hit: 'assets/audio/sfx_beat_hit.wav',
        sfx_beat_miss: 'assets/audio/sfx_beat_miss.wav',
        sfx_win: 'assets/audio/sfx_win.wav',
      });
    } catch {
      // Non-fatal in headless or restricted audio environments
    }
  }

  public unlockAndStart(): void {
    try {
      this.manager.unlock();
      this.playBgm(this.desiredBgm);
    } catch {
      // Ignore autoplay errors
    }
  }

  public playBgm(key: BgmKey): void {
    this.desiredBgm = key;
    if (!this.manager.context) return;
    if (this.currentBgm === key) return;
    this.currentBgm = key;
    try {
      this.manager.playBgm(key, { loop: true, fadeMs: 350 });
    } catch {
      // Ignore
    }
  }

  public playSfx(key: SfxKey, rate = 1.0): void {
    if (!this.manager.context) return;
    try {
      this.manager.playSfx(key, { rate, jitter: 0.03 });
    } catch {
      // Ignore
    }
  }

  public toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
