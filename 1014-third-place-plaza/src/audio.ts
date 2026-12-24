import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'hover'
  | 'click'
  | 'place'
  | 'milestone'
  | 'tutorial_done'
  | 'protest'
  | 'income';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_plaza.mp3',
  hover: 'assets/audio/hover.wav',
  click: 'assets/audio/click.wav',
  place: 'assets/audio/place.wav',
  milestone: 'assets/audio/milestone.wav',
  tutorial_done: 'assets/audio/tutorial_done.wav',
  protest: 'assets/audio/protest.wav',
  income: 'assets/audio/income.wav',
};

export class PlazaAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'third_place_plaza_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.manager.load(TRACKS);
      this.loaded = true;
    } catch {
      // Audio decode can wait until first gesture in strict browsers
    }
  }

  unlockAndStartBgm(): void {
    void this.manager.unlock().then(async () => {
      if (!this.loaded) {
        await this.preload();
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
      }
    });
  }

  playSfx(key: SfxKey, rate = 1.0): void {
    const jitter = key === 'hover' ? 0.06 : key === 'place' ? 0.04 : 0;
    const minGapMs = key === 'hover' ? 75 : 40;
    this.manager.playSfx(key, { rate, jitter, minGapMs });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
