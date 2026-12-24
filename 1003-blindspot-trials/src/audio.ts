import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/bgm_lab_pulse.mp3',
  hit: 'assets/audio/sfx_pass_hit.wav',
  miss: 'assets/audio/sfx_pass_miss.wav',
  ping: 'assets/audio/sfx_ping.wav',
  dismiss: 'assets/audio/sfx_dismiss.wav',
  anomaly: 'assets/audio/sfx_anomaly.wav',
  complete: 'assets/audio/sfx_trial_complete.wav',
  click: 'assets/audio/sfx_ui_click.wav',
} as const;

export class LabAudio {
  private mgr: AudioManager;
  private loadingPromise: Promise<void> | null = null;
  private tracksLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'blindspot_trials_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStart(): Promise<void> {
    try {
      await this.mgr.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.mgr
          .load(TRACKS)
          .then(() => {
            this.tracksLoaded = true;
          })
          .catch(() => {
            this.loadingPromise = null;
          });
      }
      await this.loadingPromise;
      if (this.tracksLoaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay/audio decode edge cases in headless browsers
    }
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  toggleMute(): boolean {
    const next = this.mgr.toggleMute();
    if (!next) {
      void this.unlockAndStart();
    }
    return next;
  }

  playHit(): void {
    if (!this.tracksLoaded) return;
    this.mgr.playSfx('hit', { volume: 0.72, jitter: 0.04 });
  }

  playMiss(): void {
    if (!this.tracksLoaded) return;
    this.mgr.playSfx('miss', { volume: 0.65 });
  }

  playPing(): void {
    if (!this.tracksLoaded) return;
    this.mgr.playSfx('ping', { volume: 0.75 });
  }

  playDismiss(): void {
    if (!this.tracksLoaded) return;
    this.mgr.playSfx('dismiss', { volume: 0.65 });
  }

  playAnomaly(): void {
    if (!this.tracksLoaded) return;
    this.mgr.playSfx('anomaly', { volume: 0.8 });
  }

  playComplete(): void {
    if (!this.tracksLoaded) return;
    this.mgr.playSfx('complete', { volume: 0.75 });
  }

  playClick(): void {
    if (!this.tracksLoaded) return;
    this.mgr.playSfx('click', { volume: 0.5 });
  }
}
