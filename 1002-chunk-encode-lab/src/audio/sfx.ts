import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/lab_bgm.mp3',
  grab: 'assets/audio/grab.wav',
  snap: 'assets/audio/snap.wav',
  encode: 'assets/audio/encode.wav',
  review: 'assets/audio/review.wav',
  static_warn: 'assets/audio/static_warn.wav',
  static_hit: 'assets/audio/static_hit.wav',
  shield_clear: 'assets/audio/shield_clear.wav',
  overflow: 'assets/audio/overflow.wav',
  boost: 'assets/audio/boost.wav',
  ui_click: 'assets/audio/ui_click.wav',
};

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'chunk_encode_lab_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(SFX_TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: keyof typeof SFX_TRACKS, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (key === 'bgm') return;
    if (!this.loaded) return;
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
