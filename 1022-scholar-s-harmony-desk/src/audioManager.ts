import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class DeskAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private listeners = new Set<(muted: boolean) => void>();

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'scholars_harmony_desk_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/harmony_bgm.mp3',
        click: 'assets/audio/sfx_click.wav',
        scale: 'assets/audio/sfx_scale.wav',
        heartbeat: 'assets/audio/sfx_heartbeat.wav',
        lotus: 'assets/audio/sfx_lotus.wav',
        tension: 'assets/audio/sfx_tension.wav',
        popup: 'assets/audio/sfx_popup.wav',
      });
    } catch {
      // Audio decode can safely fail in headless environments without breaking gameplay
    }
  }

  public unlockAndStartBgm(): void {
    void this.manager.unlock().then(() => {
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
      }
    });
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    const next = this.manager.toggleMute();
    this.listeners.forEach((cb) => cb(next));
    return next;
  }

  public onMuteChange(cb: (muted: boolean) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  public playClick(): void {
    this.manager.playSfx('click', { volume: 0.5, jitter: 0.04, minGapMs: 50 });
  }

  public playScaleTick(scaleValue: number): void {
    // Pitch subtly rises from Patience (0) to Action (100)
    const rate = 0.85 + (scaleValue / 100) * 0.35;
    this.manager.playSfx('scale', { volume: 0.42, rate, minGapMs: 75 });
  }

  public playHeartbeat(stress: number): void {
    const vol = Math.min(0.65, 0.25 + ((stress - 55) / 45) * 0.4);
    const rate = 0.95 + ((stress - 55) / 45) * 0.25;
    this.manager.playSfx('heartbeat', { volume: Math.max(0.2, vol), rate, minGapMs: 420 });
  }

  public playLotusBloom(): void {
    this.manager.playSfx('lotus', { volume: 0.8, minGapMs: 200 });
  }

  public playTension(): void {
    this.manager.playSfx('tension', { volume: 0.55, minGapMs: 180 });
  }

  public playPopup(): void {
    this.manager.playSfx('popup', { volume: 0.48, minGapMs: 120 });
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
