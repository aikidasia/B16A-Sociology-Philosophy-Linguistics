import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  // Resonant low-hum optical zoom synth nodes (created on audio.context after unlock)
  private humOsc1: OscillatorNode | null = null;
  private humOsc2: OscillatorNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;
  private humFadeTimer: number | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'social_lens_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    await this.audio.load({
      bgm: 'assets/audio/bgm_alderbrook.mp3',
      click: 'assets/audio/sfx_click.wav',
      clue: 'assets/audio/sfx_clue.wav',
      link: 'assets/audio/sfx_link.wav',
      popup: 'assets/audio/sfx_popup.wav',
      policy: 'assets/audio/sfx_policy.wav',
      nudge: 'assets/audio/sfx_nudge.wav',
      zoom_hum: 'assets/audio/sfx_zoom_hum.wav',
    });
    this.loaded = true;
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 900 });
    }
    this.ensureHumSynth();
  }

  private ensureHumSynth(): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || this.humOsc1) return;

    try {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.value = 88;
      osc2.frequency.value = 132;

      filter.type = 'lowpass';
      filter.frequency.value = 240;
      filter.Q.value = 2.4;

      gain.gain.value = 0.0001;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);

      osc1.start();
      osc2.start();

      this.humOsc1 = osc1;
      this.humOsc2 = osc2;
      this.humFilter = filter;
      this.humGain = gain;
    } catch {
      // Fallback safely to pre-rendered wav cue if WebAudio node creation fails
    }
  }

  /** Triggered whenever the player slides the zoom lens (zoom in [0, 1]) */
  pulseZoomHum(zoom: number): void {
    if (this.audio.isMuted()) return;
    this.ensureHumSynth();

    const ctx = this.audio.context;
    if (ctx && this.humOsc1 && this.humOsc2 && this.humFilter && this.humGain) {
      const now = ctx.currentTime;
      // Warm low resonant frequency glides from 82 Hz (Micro) to 138 Hz (Macro)
      const baseFreq = 82 + zoom * 56;
      // Peak harmonic warmth in the 0.40..0.60 Sociological Imagination bridge zone
      const bridgeProximity = Math.max(0, 1 - Math.abs(zoom - 0.5) * 3.5);
      const targetGain = 0.095 + bridgeProximity * 0.055;
      const cutoff = 210 + zoom * 190 + bridgeProximity * 140;

      this.humOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
      this.humOsc2.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.04);
      this.humFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
      this.humGain.gain.cancelScheduledValues(now);
      this.humGain.gain.setTargetAtTime(targetGain, now, 0.035);

      if (this.humFadeTimer !== null) {
        window.clearTimeout(this.humFadeTimer);
      }
      this.humFadeTimer = window.setTimeout(() => {
        if (!this.audio.context || !this.humGain) return;
        const t = this.audio.context.currentTime;
        this.humGain.gain.setTargetAtTime(0.0001, t, 0.14);
      }, 150);
    } else {
      this.audio.playSfx('zoom_hum', { volume: 0.35, rate: 0.85 + zoom * 0.3, minGapMs: 240 });
    }
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.48, jitter: 0.04 });
  }

  playClue(): void {
    this.audio.playSfx('clue', { volume: 0.62 });
  }

  playLink(): void {
    this.audio.playSfx('link', { volume: 0.72 });
  }

  playPopup(): void {
    this.audio.playSfx('popup', { volume: 0.5 });
  }

  playPolicy(): void {
    this.audio.playSfx('policy', { volume: 0.75 });
  }

  playNudge(): void {
    this.audio.playSfx('nudge', { volume: 0.52 });
  }

  toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    if (this.humFadeTimer !== null) {
      window.clearTimeout(this.humFadeTimer);
      this.humFadeTimer = null;
    }
    try {
      this.humOsc1?.stop();
      this.humOsc2?.stop();
    } catch {
      // ignore
    }
    this.humOsc1 = null;
    this.humOsc2 = null;
    this.humFilter = null;
    this.humGain = null;
    this.audio.dispose();
  }
}
