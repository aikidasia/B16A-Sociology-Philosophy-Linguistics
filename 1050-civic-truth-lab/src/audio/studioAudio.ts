import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/studio_bgm.mp3',
  click: 'assets/audio/click.wav',
  deskOpen: 'assets/audio/desk_open.wav',
  sliderTick: 'assets/audio/slider_tick.wav',
  success: 'assets/audio/success.wav',
  unlock: 'assets/audio/unlock.wav',
  alert: 'assets/audio/alert.wav',
  roundUp: 'assets/audio/round_up.wav',
};

export class StudioAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'civic_truth_lab_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async unlockAndStart(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load(TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.04 });
  }

  public playDeskOpen(): void {
    this.audio.playSfx('deskOpen', { volume: 0.62 });
  }

  public playSliderTick(): void {
    this.audio.playSfx('sliderTick', { volume: 0.3, minGapMs: 70 });
  }

  public playSuccess(): void {
    this.audio.playSfx('success', { volume: 0.72 });
  }

  public playUnlock(): void {
    this.audio.playSfx('unlock', { volume: 0.72 });
  }

  public playAlert(): void {
    this.audio.playSfx('alert', { volume: 0.65 });
  }

  public playRoundUp(): void {
    this.audio.playSfx('roundUp', { volume: 0.75 });
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
