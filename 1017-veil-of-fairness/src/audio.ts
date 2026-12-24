import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_veil.mp3',
  click: 'assets/audio/sfx_click.wav',
  select: 'assets/audio/sfx_select.wav',
  scale: 'assets/audio/sfx_scale.wav',
  veil: 'assets/audio/sfx_veil.wav',
  tick: 'assets/audio/sfx_tick.wav',
  land: 'assets/audio/sfx_land.wav',
  mentor: 'assets/audio/sfx_mentor.wav',
  shock: 'assets/audio/sfx_shock.wav',
  victory: 'assets/audio/sfx_victory.wav',
};

export class GameAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'veil_of_fairness_mute',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.audio.load(TRACKS);
      this.loaded = true;
    } catch {
      // Fail gracefully in headless or restricted environments
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    } else if (!this.bgmStarted) {
      this.preload().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
        }
      });
    }
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.5, jitter: 0.04 });
  }

  playSelect(): void {
    this.audio.playSfx('select', { volume: 0.6, jitter: 0.03 });
  }

  playScale(): void {
    this.audio.playSfx('scale', { volume: 0.45, minGapMs: 140 });
  }

  playVeil(): void {
    this.audio.playSfx('veil', { volume: 0.7 });
  }

  playTick(): void {
    this.audio.playSfx('tick', { volume: 0.45, jitter: 0.05, minGapMs: 28 });
  }

  playLand(): void {
    this.audio.playSfx('land', { volume: 0.65 });
  }

  playMentor(): void {
    this.audio.playSfx('mentor', { volume: 0.6 });
  }

  playShock(): void {
    this.audio.playSfx('shock', { volume: 0.65 });
  }

  playVictory(): void {
    this.audio.playSfx('victory', { volume: 0.7 });
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
