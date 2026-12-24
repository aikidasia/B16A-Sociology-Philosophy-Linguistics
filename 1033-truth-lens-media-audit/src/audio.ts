import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'paper'
  | 'discover'
  | 'link'
  | 'stamp'
  | 'tick'
  | 'popup'
  | 'click'
  | 'nudge'
  | 'fanfare';

const AUDIO_MANIFEST: Record<string, string> = {
  bgm: 'assets/audio/bgm_newsroom.mp3',
  paper: 'assets/audio/sfx_paper.wav',
  discover: 'assets/audio/sfx_discover.wav',
  link: 'assets/audio/sfx_link.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  tick: 'assets/audio/sfx_tick.wav',
  popup: 'assets/audio/sfx_popup.wav',
  click: 'assets/audio/sfx_click.wav',
  nudge: 'assets/audio/sfx_nudge.wav',
  fanfare: 'assets/audio/sfx_fanfare.wav',
};

export class AudioController {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'truth_lens_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStartBgm(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(AUDIO_MANIFEST);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, volume = 0.75): void {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      void this.manager.load(AUDIO_MANIFEST).then(() => {
        this.manager.playSfx(key, { volume });
      });
      return;
    }
    this.manager.playSfx(key, { volume });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
