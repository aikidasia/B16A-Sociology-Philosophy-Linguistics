import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

class ShipyardAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'paradox_shipyard_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async unlockAndStart(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_shipyard.mp3',
        plank: 'assets/audio/plank_click.wav',
        log: 'assets/audio/log_jot.wav',
        switch: 'assets/audio/switch_flip.wav',
        outage: 'assets/audio/outage_hum.wav',
        gavel: 'assets/audio/gavel_chime.wav',
        pop: 'assets/audio/ui_pop.wav',
        celebrate: 'assets/audio/celebrate.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  public play(key: 'plank' | 'log' | 'switch' | 'outage' | 'gavel' | 'pop' | 'celebrate'): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, { jitter: 0.04 });
  }

  public toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const shipyardAudio = new ShipyardAudio();
