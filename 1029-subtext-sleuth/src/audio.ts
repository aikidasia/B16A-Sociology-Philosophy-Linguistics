import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_sleuth.mp3',
  pop: 'assets/audio/sfx_pop.wav',
  aha: 'assets/audio/sfx_aha.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  wrong: 'assets/audio/sfx_wrong.wav',
  rankup: 'assets/audio/sfx_rankup.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class SleuthAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.78,
      muteStorageKey: 'subtext_sleuth_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Audio decode failures are non-fatal in headless environments
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  playPop(): void {
    this.mgr.playSfx('pop', { volume: 0.72, jitter: 0.08 });
  }

  playAha(): void {
    this.mgr.playSfx('aha', { volume: 0.88 });
  }

  playStamp(): void {
    this.mgr.playSfx('stamp', { volume: 0.8 });
  }

  playWrong(): void {
    this.mgr.playSfx('wrong', { volume: 0.7 });
  }

  playRankUp(): void {
    this.mgr.playSfx('rankup', { volume: 0.9 });
  }

  playClick(): void {
    this.mgr.playSfx('click', { volume: 0.55, jitter: 0.06 });
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
