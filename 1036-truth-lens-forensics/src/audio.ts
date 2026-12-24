import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'loupe'
  | 'scan'
  | 'uncrop'
  | 'pin'
  | 'outlet'
  | 'stamp'
  | 'success'
  | 'alert'
  | 'popup';

export class ForensicsAudio {
  private manager: AudioManager;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmRunning = false;

  constructor(initialMuted = false) {
    this.manager = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.55,
      muted: initialMuted,
      muteStorageKey: 'truth_lens_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public unlock(): void {
    this.manager.unlock();
    if (!this.bgmRunning) {
      this.startBgm();
    }
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public setMuted(muted: boolean): void {
    this.manager.setMuted(muted);
  }

  public toggleMute(): boolean {
    const next = this.manager.toggleMute();
    if (!next && !this.bgmRunning) {
      this.startBgm();
    }
    return next;
  }

  public startBgm(): void {
    if (this.bgmRunning) return;
    this.bgmRunning = true;
    const stepMs = 260; // ~115 BPM investigative 8th-note pulse
    this.bgmTimer = window.setInterval(() => {
      this.playBgmStep();
    }, stepMs);
  }

  public stopBgm(): void {
    this.bgmRunning = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playBgmStep(): void {
    const ctx = this.manager.context;
    const bus = this.manager.bgmGain;
    if (!ctx || !bus || ctx.state !== 'running' || this.manager.isMuted()) {
      return;
    }

    const now = ctx.currentTime;
    const step = this.bgmStep % 16;
    this.bgmStep += 1;

    // Subtle D-minor investigative synth bass pulse
    const bassNotes = [73.42, 0, 73.42, 0, 87.31, 0, 82.41, 0, 65.41, 0, 65.41, 0, 73.42, 0, 98.0, 0];
    const bassFreq = bassNotes[step];
    if (bassFreq > 0) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(bassFreq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // Airy newsroom arpeggio blip on sparse steps
    const arpNotes = [293.66, 0, 0, 349.23, 0, 0, 440.0, 0, 392.0, 0, 0, 329.63, 0, 0, 293.66, 0];
    const arpFreq = arpNotes[step];
    if (arpFreq > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(arpFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.075, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    // Soft rhythmic newsroom tick on even steps
    if (step % 2 === 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(step % 4 === 0 ? 1850 : 1400, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(step % 4 === 0 ? 0.022 : 0.012, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.03);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.035);
    }
  }

  public playSfx(name: SfxName): void {
    this.manager.unlock();
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || this.manager.isMuted()) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const now = ctx.currentTime;

    switch (name) {
      case 'click':
        this.tone(ctx, bus, 'triangle', 680, 520, 0.05, 0.18, now);
        break;
      case 'loupe':
        this.tone(ctx, bus, 'sine', 520, 880, 0.07, 0.2, now);
        this.tone(ctx, bus, 'triangle', 1200, 960, 0.04, 0.12, now + 0.03);
        break;
      case 'scan':
        this.tone(ctx, bus, 'sine', 420, 960, 0.28, 0.18, now);
        this.tone(ctx, bus, 'sine', 640, 1280, 0.24, 0.12, now + 0.1);
        break;
      case 'uncrop':
        this.tone(ctx, bus, 'triangle', 260, 520, 0.22, 0.22, now);
        this.tone(ctx, bus, 'sine', 520, 780, 0.18, 0.14, now + 0.08);
        break;
      case 'pin':
        this.tone(ctx, bus, 'sine', 740, 1110, 0.08, 0.24, now);
        this.tone(ctx, bus, 'sine', 1110, 1480, 0.1, 0.18, now + 0.06);
        break;
      case 'outlet':
        this.tone(ctx, bus, 'triangle', 587.33, 587.33, 0.07, 0.18, now);
        this.tone(ctx, bus, 'triangle', 880, 880, 0.12, 0.2, now + 0.07);
        break;
      case 'popup':
        this.tone(ctx, bus, 'sine', 480, 720, 0.1, 0.16, now);
        break;
      case 'stamp': {
        // Tactile stamp thud (low punch + short click)
        this.tone(ctx, bus, 'sine', 165, 52, 0.16, 0.42, now);
        this.tone(ctx, bus, 'square', 240, 80, 0.05, 0.16, now);
        break;
      }
      case 'success':
        this.tone(ctx, bus, 'triangle', 523.25, 523.25, 0.12, 0.22, now);
        this.tone(ctx, bus, 'triangle', 659.25, 659.25, 0.14, 0.22, now + 0.09);
        this.tone(ctx, bus, 'triangle', 783.99, 1046.5, 0.24, 0.25, now + 0.18);
        break;
      case 'alert':
        this.tone(ctx, bus, 'sawtooth', 260, 195, 0.18, 0.2, now);
        this.tone(ctx, bus, 'sawtooth', 195, 145, 0.22, 0.2, now + 0.16);
        break;
    }
  }

  private tone(
    ctx: AudioContext,
    bus: GainNode,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    peakGain: number,
    startTime: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
    }
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.015, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public dispose(): void {
    this.stopBgm();
    this.manager.dispose();
  }
}
