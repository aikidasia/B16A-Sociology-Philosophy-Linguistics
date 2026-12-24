import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pickup'
  | 'folder'
  | 'discard'
  | 'stamp'
  | 'tool'
  | 'badge'
  | 'tick'
  | 'error'
  | 'complete';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/newsroom_bgm.mp3',
  pickup: 'assets/audio/sfx_paper_pickup.wav',
  folder: 'assets/audio/sfx_folder_snap.wav',
  discard: 'assets/audio/sfx_discard.wav',
  stamp: 'assets/audio/sfx_stamp.wav',
  tool: 'assets/audio/sfx_tool_toggle.wav',
  badge: 'assets/audio/sfx_badge.wav',
  tick: 'assets/audio/sfx_tick.wav',
  error: 'assets/audio/sfx_error.wav',
  complete: 'assets/audio/sfx_complete.wav',
};

export class DeskAudio {
  private audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'signal_briefing_desk_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(SFX_TRACKS)
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted && !this.audio.isMuted()) {
            this.bgmStarted = true;
            this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
          }
        })
        .catch(() => {
          // Audio load failures must never block gameplay
        });
    } else if (this.loaded && !this.bgmStarted && !this.audio.isMuted()) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    if (!this.loaded || this.audio.isMuted()) return;
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.78,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  public toggleMute(): boolean {
    const nextMuted = this.audio.toggleMute();
    if (!nextMuted && this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return nextMuted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
