import { createAudio } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/bgm_studio.mp3',
  click: 'assets/audio/sfx_click.wav',
  flip: 'assets/audio/sfx_card_flip.wav',
  snap: 'assets/audio/sfx_slot_snap.wav',
  consult: 'assets/audio/sfx_consult.wav',
  concept: 'assets/audio/sfx_concept.wav',
  grumble: 'assets/audio/sfx_grumble.wav',
  greenlight: 'assets/audio/sfx_greenlight.wav',
  applause: 'assets/audio/sfx_applause.wav',
  tick: 'assets/audio/sfx_tick.wav',
};

export class StudioAudio {
  private audio = createAudio({
    bgmVolume: 0.36,
    sfxVolume: 0.72,
    muteStorageKey: 'beyond_the_trope_muted',
    defaultSfxMinGapMs: 40,
  });
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  public async unlockAndStart(): Promise<void> {
    this.audio.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(TRACKS)
        .then(() => {
          this.loaded = true;
        })
        .catch(() => {
          // Audio load failure should never block gameplay
        });
    }
    await this.loadingPromise;
    if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public play(
    key: Exclude<keyof typeof TRACKS, 'bgm'>,
    opts?: { volume?: number; jitter?: number },
  ): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.75,
      jitter: opts?.jitter ?? 0.03,
    });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted && this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
