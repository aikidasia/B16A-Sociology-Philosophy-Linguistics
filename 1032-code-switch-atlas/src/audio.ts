import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName = 'pop' | 'comfort' | 'hint' | 'notebook' | 'transition' | 'fanfare';

const AUDIO_TRACKS: Record<string, string> = {
  bgm_atlas: 'assets/audio/bgm_atlas.mp3',
  pop: 'assets/audio/sfx_pop.wav',
  comfort: 'assets/audio/sfx_comfort.wav',
  hint: 'assets/audio/sfx_hint.wav',
  notebook: 'assets/audio/sfx_notebook.wav',
  transition: 'assets/audio/sfx_transition.wav',
  fanfare: 'assets/audio/sfx_fanfare.wav'
};

export class AtlasAudio {
  private audio: AudioManager;
  private loadingPromise: Promise<void> | null = null;
  private tracksReady = false;
  private unlocked = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'code_switch_atlas_muted',
      defaultSfxMinGapMs: 55
    });
  }

  async initOnGesture(): Promise<void> {
    if (!this.unlocked) {
      this.unlocked = true;
      try {
        await this.audio.unlock();
      } catch {
        // Ignore browser autoplay restrictions during headless runs
      }
    }
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(AUDIO_TRACKS)
        .then(() => {
          this.tracksReady = true;
        })
        .catch(() => {
          // Continue gracefully if an audio file fails to decode
        });
    }
    await this.loadingPromise;
    if (this.tracksReady && !this.bgmStarted) {
      this.bgmStarted = true;
      try {
        this.audio.playBgm('bgm_atlas', { loop: true, volume: 0.34, fadeMs: 600 });
      } catch {
        // Safe fallback
      }
    }
  }

  playSfx(name: SfxName): void {
    if (!this.unlocked || !this.tracksReady) {
      void this.initOnGesture();
      return;
    }
    try {
      this.audio.playSfx(name, { volume: 0.75, jitter: 0.04 });
    } catch {
      // Safe fallback
    }
  }

  toggleMute(): boolean {
    const nextMuted = !this.audio.isMuted();
    this.audio.setMuted(nextMuted);
    return nextMuted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
