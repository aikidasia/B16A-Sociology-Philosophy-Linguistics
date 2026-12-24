import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CouncilAudio {
  private manager: AudioManager;
  private loaded = false;
  private currentBgm: 'council' | 'debate' | null = null;
  private unlocked = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'guardrails_of_tomorrow_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async unlockAndStart(mode: 'council' | 'debate' = 'council'): Promise<void> {
    this.manager.unlock();
    this.unlocked = true;
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm_council: 'assets/audio/bgm_council.mp3',
        bgm_debate: 'assets/audio/bgm_debate.mp3',
        click: 'assets/audio/sfx_click.wav',
        meter_up: 'assets/audio/sfx_meter_up.wav',
        meter_down: 'assets/audio/sfx_meter_down.wav',
        gavel: 'assets/audio/sfx_gavel.wav',
        alert: 'assets/audio/sfx_alert.wav',
        chime: 'assets/audio/sfx_chime.wav',
        tick: 'assets/audio/sfx_tick.wav',
        ratify: 'assets/audio/sfx_ratify.wav',
      });
    }
    this.setBgmMode(mode);
  }

  public setBgmMode(mode: 'council' | 'debate'): void {
    if (!this.unlocked) return;
    if (this.currentBgm === mode) return;
    this.currentBgm = mode;
    const key = mode === 'debate' ? 'bgm_debate' : 'bgm_council';
    this.manager.playBgm(key, { loop: true, fadeMs: 650 });
  }

  public playSfx(
    name: 'click' | 'meter_up' | 'meter_down' | 'gavel' | 'alert' | 'chime' | 'tick' | 'ratify',
    volume = 1,
  ): void {
    if (!this.unlocked) return;
    this.manager.playSfx(name, { volume });
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    this.unlocked = true;
    const next = !this.manager.isMuted();
    this.manager.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
