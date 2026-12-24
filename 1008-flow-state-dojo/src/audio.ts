import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/dojo_flow_bgm.mp3',
  click: 'assets/audio/sfx_click.wav',
  flowEntry: 'assets/audio/sfx_flow_entry.wav',
  growthSpark: 'assets/audio/sfx_growth_spark.wav',
  setback: 'assets/audio/sfx_setback.wav',
  puzzleOk: 'assets/audio/sfx_puzzle_ok.wav',
  tool: 'assets/audio/sfx_tool.wav',
  stageClear: 'assets/audio/sfx_stage_clear.wav',
};

class DojoAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'flow_dojo_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load(SFX_TRACKS);
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 650 });
    }
  }

  public play(
    key: 'click' | 'flowEntry' | 'growthSpark' | 'setback' | 'puzzleOk' | 'tool' | 'stageClear',
    rate = 1.0,
  ): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, { rate, jitter: 0.03 });
  }

  public toggleMute(): boolean {
    this.mgr.unlock();
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const dojoAudio = new DojoAudio();
