import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private audio: AudioManager;
  private loaded = false;
  private fireSource: AudioBufferSourceNode | null = null;
  private fireGain: GainNode | null = null;
  private fireBuffer: AudioBuffer | null = null;
  private currentStage: 'cave' | 'sunlight' = 'cave';

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: 'shadows_beyond_cave_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    await this.audio.load({
      cave_bgm: 'assets/audio/cave_bgm.mp3',
      sunlight_bgm: 'assets/audio/sunlight_bgm.mp3',
      bell_clarity: 'assets/audio/sfx_bell_clarity.wav',
      glare_swell: 'assets/audio/sfx_glare_swell.wav',
      rotate_tick: 'assets/audio/sfx_rotate_tick.wav',
      ui_click: 'assets/audio/sfx_ui_click.wav',
      checkpoint_correct: 'assets/audio/sfx_checkpoint_correct.wav',
      checkpoint_hint: 'assets/audio/sfx_checkpoint_hint.wav',
    });
    this.loaded = true;
  }

  public async unlockAndStart(stage: 'cave' | 'sunlight'): Promise<void> {
    this.currentStage = stage;
    await this.audio.unlock();
    if (!this.loaded) await this.preload();

    this.audio.playBgm(stage === 'cave' ? 'cave_bgm' : 'sunlight_bgm', {
      loop: true,
      volume: stage === 'cave' ? 0.52 : 0.48,
      fadeMs: 900,
    });

    if (stage === 'cave') {
      await this.startFireAmbience();
    } else {
      this.stopFireAmbience();
    }
  }

  private async startFireAmbience(): Promise<void> {
    const ctx = this.audio.context;
    const bgmGain = this.audio.bgmGain;
    if (!ctx || !bgmGain) return;
    if (this.fireSource) return;

    try {
      if (!this.fireBuffer) {
        const res = await fetch('assets/audio/sfx_fire_crackle.wav');
        if (!res.ok) return;
        const arr = await res.arrayBuffer();
        this.fireBuffer = await ctx.decodeAudioData(arr);
      }
      const src = ctx.createBufferSource();
      src.buffer = this.fireBuffer;
      src.loop = true;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.45, ctx.currentTime + 1.0);

      src.connect(gain);
      gain.connect(bgmGain);
      src.start();
      this.fireSource = src;
      this.fireGain = gain;
    } catch {
      // Non-fatal in headless environments without full audio decode
    }
  }

  public stopFireAmbience(): void {
    if (this.fireGain && this.audio.context) {
      const now = this.audio.context.currentTime;
      this.fireGain.gain.cancelScheduledValues(now);
      this.fireGain.gain.setValueAtTime(this.fireGain.gain.value, now);
      this.fireGain.gain.linearRampToValueAtTime(0.0001, now + 0.8);
    }
    const src = this.fireSource;
    this.fireSource = null;
    this.fireGain = null;
    if (src) {
      setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }, 850);
    }
  }

  public transitionToSunlight(): void {
    this.currentStage = 'sunlight';
    this.stopFireAmbience();
    this.audio.playSfx('glare_swell', { volume: 0.85, minGapMs: 500 });
    this.audio.playBgm('sunlight_bgm', {
      loop: true,
      volume: 0.5,
      fadeMs: 2200,
    });
  }

  public transitionToCave(): void {
    this.currentStage = 'cave';
    this.audio.playBgm('cave_bgm', {
      loop: true,
      volume: 0.52,
      fadeMs: 1200,
    });
    void this.startFireAmbience();
  }

  public playClarityBell(): void {
    this.audio.playSfx('bell_clarity', { volume: 0.9, minGapMs: 250 });
  }

  public playRotateTick(): void {
    this.audio.playSfx('rotate_tick', { volume: 0.25, jitter: 0.08, minGapMs: 90 });
  }

  public playUiClick(): void {
    this.audio.playSfx('ui_click', { volume: 0.5, minGapMs: 50 });
  }

  public playCheckpointCorrect(): void {
    this.audio.playSfx('checkpoint_correct', { volume: 0.78, minGapMs: 150 });
  }

  public playCheckpointHint(): void {
    this.audio.playSfx('checkpoint_hint', { volume: 0.55, minGapMs: 150 });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public getStage(): 'cave' | 'sunlight' {
    return this.currentStage;
  }

  public dispose(): void {
    this.stopFireAmbience();
    this.audio.dispose();
  }
}
