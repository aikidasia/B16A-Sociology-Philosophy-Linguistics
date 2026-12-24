import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

class LabAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'linguistic_lens_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/lab_bgm.mp3',
      click: 'assets/audio/click.wav',
      correct: 'assets/audio/correct.wav',
      streak: 'assets/audio/streak.wav',
      wrong: 'assets/audio/wrong.wav',
      tick: 'assets/audio/tick.wav',
      unlock: 'assets/audio/unlock.wav',
      whoosh: 'assets/audio/whoosh.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playClick(): void {
    this.mgr.unlock();
    this.mgr.playSfx('click', { volume: 0.55, jitter: 0.04 });
  }

  playCorrect(streak: number): void {
    this.mgr.unlock();
    if (streak >= 3) {
      this.mgr.playSfx('streak', { volume: 0.68, rate: Math.min(1.22, 1 + (streak - 3) * 0.04) });
    } else {
      this.mgr.playSfx('correct', { volume: 0.62, rate: 1 + streak * 0.03 });
    }
  }

  playWrong(): void {
    this.mgr.unlock();
    this.mgr.playSfx('wrong', { volume: 0.6 });
  }

  playTick(): void {
    this.mgr.playSfx('tick', { volume: 0.32, minGapMs: 850 });
  }

  playUnlock(): void {
    this.mgr.unlock();
    this.mgr.playSfx('unlock', { volume: 0.72 });
  }

  playWhoosh(): void {
    this.mgr.playSfx('whoosh', { volume: 0.45, jitter: 0.06 });
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const labAudio = new LabAudio();
