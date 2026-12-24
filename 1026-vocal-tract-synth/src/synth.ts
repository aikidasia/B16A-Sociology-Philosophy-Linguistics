import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { computeAcoustics } from './phonemes';
import type { TractState } from './types';

export class VocalSynthAudio {
  private audio: AudioManager;
  private initialized = false;
  private bgmStarted = false;

  // Live continuous vocal tract voice nodes
  private masterGain: GainNode | null = null;
  private glottalOsc: OscillatorNode | null = null;
  private glottalSubOsc: OscillatorNode | null = null;
  private glottalGain: GainNode | null = null;
  private f1Filter: BiquadFilterNode | null = null;
  private f2Filter: BiquadFilterNode | null = null;
  private f3Filter: BiquadFilterNode | null = null;
  private nasalFilter: BiquadFilterNode | null = null;
  private nasalGainNode: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private fricFilter: BiquadFilterNode | null = null;
  private fricGainNode: GainNode | null = null;

  private isLiveSounding = false;
  private burstUntil = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.8,
      muteStorageKey: 'vocal_tract_synth_muted',
    });
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public async unlockAndStartBgm(): Promise<void> {
    await this.audio.unlock();
    const ctx = this.audio.context;
    if (!ctx || !this.audio.sfxGain) return;

    if (!this.initialized) {
      this.setupLiveVoice(ctx, this.audio.sfxGain);
      this.initialized = true;
    }

    if (!this.bgmStarted) {
      this.bgmStarted = true;
      try {
        await this.audio.load({ lab_ambient: 'assets/audio/lab_ambient.mp3' });
        this.audio.playBgm('lab_ambient', { loop: true, volume: 0.22, fadeMs: 800 });
      } catch {
        // Ignore BGM load error in offline/headless contexts
      }
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private setupLiveVoice(ctx: AudioContext, destination: AudioNode): void {
    this.noiseBuffer = this.createNoiseBuffer(ctx);

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(destination);

    // Glottal source (voiced vocal cords)
    this.glottalOsc = ctx.createOscillator();
    this.glottalOsc.type = 'sawtooth';
    this.glottalOsc.frequency.value = 136;

    this.glottalSubOsc = ctx.createOscillator();
    this.glottalSubOsc.type = 'triangle';
    this.glottalSubOsc.frequency.value = 136;

    // Subtle organic vibrato
    const vibrato = ctx.createOscillator();
    const vibratoGain = ctx.createGain();
    vibrato.frequency.value = 4.6;
    vibratoGain.gain.value = 1.6;
    vibrato.connect(vibratoGain);
    vibratoGain.connect(this.glottalOsc.frequency);
    vibratoGain.connect(this.glottalSubOsc.frequency);
    vibrato.start();

    this.glottalGain = ctx.createGain();
    this.glottalGain.gain.value = 0.0;

    // Gentle lowpass to soften harsh sawtooth upper harmonics (spectral tilt of real glottis)
    const glottalTilt = ctx.createBiquadFilter();
    glottalTilt.type = 'lowpass';
    glottalTilt.frequency.value = 3400;

    this.glottalOsc.connect(glottalTilt);
    this.glottalSubOsc.connect(glottalTilt);
    glottalTilt.connect(this.glottalGain);

    // Parallel formant filters
    this.f1Filter = ctx.createBiquadFilter();
    this.f1Filter.type = 'bandpass';
    this.f1Filter.frequency.value = 500;
    this.f1Filter.Q.value = 5.0;

    this.f2Filter = ctx.createBiquadFilter();
    this.f2Filter.type = 'bandpass';
    this.f2Filter.frequency.value = 1500;
    this.f2Filter.Q.value = 6.5;

    this.f3Filter = ctx.createBiquadFilter();
    this.f3Filter.type = 'bandpass';
    this.f3Filter.frequency.value = 2600;
    this.f3Filter.Q.value = 8.0;

    const f1Gain = ctx.createGain();
    f1Gain.gain.value = 0.9;
    const f2Gain = ctx.createGain();
    f2Gain.gain.value = 0.65;
    const f3Gain = ctx.createGain();
    f3Gain.gain.value = 0.35;

    this.glottalGain.connect(this.f1Filter);
    this.glottalGain.connect(this.f2Filter);
    this.glottalGain.connect(this.f3Filter);

    this.f1Filter.connect(f1Gain).connect(this.masterGain);
    this.f2Filter.connect(f2Gain).connect(this.masterGain);
    this.f3Filter.connect(f3Gain).connect(this.masterGain);

    // Nasal resonance chamber
    this.nasalFilter = ctx.createBiquadFilter();
    this.nasalFilter.type = 'bandpass';
    this.nasalFilter.frequency.value = 260;
    this.nasalFilter.Q.value = 3.2;

    this.nasalGainNode = ctx.createGain();
    this.nasalGainNode.gain.value = 0.0;

    this.glottalGain.connect(this.nasalFilter);
    this.nasalFilter.connect(this.nasalGainNode).connect(this.masterGain);

    // Fricative turbulence branch
    this.noiseSource = ctx.createBufferSource();
    this.noiseSource.buffer = this.noiseBuffer;
    this.noiseSource.loop = true;

    this.fricFilter = ctx.createBiquadFilter();
    this.fricFilter.type = 'bandpass';
    this.fricFilter.frequency.value = 5500;
    this.fricFilter.Q.value = 3.2;

    this.fricGainNode = ctx.createGain();
    this.fricGainNode.gain.value = 0.0;

    this.noiseSource.connect(this.fricFilter);
    this.fricFilter.connect(this.fricGainNode).connect(this.masterGain);

    this.glottalOsc.start();
    this.glottalSubOsc.start();
    this.noiseSource.start();
  }

  public setLiveActive(active: boolean): void {
    this.isLiveSounding = active;
  }

  public triggerShortBurst(durationSec = 0.42): void {
    const ctx = this.audio.context;
    if (!ctx) return;
    this.burstUntil = Math.max(this.burstUntil, ctx.currentTime + durationSec);
  }

  public updateLiveTract(tract: TractState): void {
    const ctx = this.audio.context;
    if (!ctx || !this.initialized || !this.masterGain || !this.f1Filter || !this.f2Filter || !this.f3Filter || !this.glottalGain || !this.nasalGainNode || !this.fricFilter || !this.fricGainNode) {
      return;
    }

    const now = ctx.currentTime;
    const ac = computeAcoustics(tract);

    this.f1Filter.frequency.setTargetAtTime(ac.f1, now, 0.025);
    this.f2Filter.frequency.setTargetAtTime(ac.f2, now, 0.025);
    this.f3Filter.frequency.setTargetAtTime(ac.f3, now, 0.025);
    this.glottalGain.gain.setTargetAtTime(ac.voicingGain * 0.48, now, 0.02);
    this.nasalGainNode.gain.setTargetAtTime(ac.nasalGain * 0.55, now, 0.025);
    this.fricFilter.frequency.setTargetAtTime(ac.fricativeFreq, now, 0.025);
    this.fricGainNode.gain.setTargetAtTime(ac.fricativeGain * 0.34, now, 0.02);

    const shouldPlay = this.isLiveSounding || now < this.burstUntil;
    this.masterGain.gain.setTargetAtTime(shouldPlay ? 0.58 : 0.0001, now, shouldPlay ? 0.025 : 0.06);
  }

  public playTargetPreview(tract: TractState): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest) return;
    if (!this.noiseBuffer) this.noiseBuffer = this.createNoiseBuffer(ctx);

    const now = ctx.currentTime;
    const dur = 0.72;
    const ac = computeAcoustics(tract);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.55, now + 0.06);
    env.gain.setValueAtTime(0.55, now + dur - 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    env.connect(dest);

    if (ac.voicingGain > 0.01) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(142, now);
      osc.frequency.linearRampToValueAtTime(132, now + dur);

      const tilt = ctx.createBiquadFilter();
      tilt.type = 'lowpass';
      tilt.frequency.value = 3400;

      const vGain = ctx.createGain();
      vGain.gain.value = ac.voicingGain * 0.52;
      osc.connect(tilt).connect(vGain);

      const formants: Array<[number, number, number]> = [
        [ac.f1, 5.0, 0.9],
        [ac.f2, 6.5, 0.65],
        [ac.f3, 8.0, 0.35],
      ];
      for (const [freq, q, g] of formants) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = freq;
        bp.Q.value = q;
        const fg = ctx.createGain();
        fg.gain.value = g;
        vGain.connect(bp).connect(fg).connect(env);
      }

      if (ac.nasalGain > 0.01) {
        const nbp = ctx.createBiquadFilter();
        nbp.type = 'bandpass';
        nbp.frequency.value = 260;
        nbp.Q.value = 3.2;
        const ng = ctx.createGain();
        ng.gain.value = ac.nasalGain * 0.55;
        vGain.connect(nbp).connect(ng).connect(env);
      }

      osc.start(now);
      osc.stop(now + dur + 0.04);
    }

    if (ac.fricativeGain > 0.01) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = ac.fricativeFreq;
      bp.Q.value = 3.2;
      const ng = ctx.createGain();
      ng.gain.value = ac.fricativeGain * 0.36;
      noise.connect(bp).connect(ng).connect(env);
      noise.start(now);
      noise.stop(now + dur + 0.04);
    }
  }

  public playUiClick(pitch = 640): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 1.35, now + 0.045);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain).connect(dest);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playMatchChime(streak: number): void {
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const baseNotes = streak >= 3 ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    baseNotes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(gain).connect(dest);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
