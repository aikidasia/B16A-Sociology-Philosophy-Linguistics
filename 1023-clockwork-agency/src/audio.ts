import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class ClockworkAudio {
  private audio: AudioManager;
  private droneStarted = false;
  private harmonicGain: GainNode | null = null;
  private shimmerGain: GainNode | null = null;
  private pulseFilter: BiquadFilterNode | null = null;
  private masterDroneGain: GainNode | null = null;
  private currentHarmony = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.65,
      muteStorageKey: 'clockwork_agency_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public unlockAndStartDrone(): void {
    void this.audio.unlock().then(() => {
      this.startAdaptiveDrone();
    });
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    if (!muted) {
      this.unlockAndStartDrone();
    }
    return muted;
  }

  private startAdaptiveDrone(): void {
    if (this.droneStarted) return;
    const ctx = this.audio.context;
    const bgmGain = this.audio.bgmGain;
    if (!ctx || !bgmGain) return;

    this.droneStarted = true;
    const now = ctx.currentTime;

    // Master drone gain with gentle fade-in
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.exponentialRampToValueAtTime(0.32, now + 1.4);
    master.connect(bgmGain);
    this.masterDroneGain = master;

    // 1. Low energetic clockwork pulse (A1 = 55Hz + A2 = 110Hz through pulsing lowpass)
    const pulseFilter = ctx.createBiquadFilter();
    pulseFilter.type = 'lowpass';
    pulseFilter.frequency.setValueAtTime(190, now);
    pulseFilter.Q.setValueAtTime(3.2, now);
    pulseFilter.connect(master);
    this.pulseFilter = pulseFilter;

    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(55, now);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.45, now);
    subOsc.connect(subGain);
    subGain.connect(pulseFilter);
    subOsc.start(now);

    const lowOsc = ctx.createOscillator();
    lowOsc.type = 'sawtooth';
    lowOsc.frequency.setValueAtTime(110, now);
    const lowGain = ctx.createGain();
    lowGain.gain.setValueAtTime(0.16, now);
    lowOsc.connect(lowGain);
    lowGain.connect(pulseFilter);
    lowOsc.start(now);

    // Subtle 2.2 Hz rhythmic pulse LFO modulating filter cutoff
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(2.2, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(65, now);
    lfo.connect(lfoGain);
    lfoGain.connect(pulseFilter.frequency);
    lfo.start(now);

    // 2. Mid harmonic bed (E3 = 164.81Hz, A3 = 220Hz) that rises as circuits connect
    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.02, now);
    harmonicGain.connect(master);
    this.harmonicGain = harmonicGain;

    const fifthOsc = ctx.createOscillator();
    fifthOsc.type = 'sine';
    fifthOsc.frequency.setValueAtTime(164.81, now);
    fifthOsc.connect(harmonicGain);
    fifthOsc.start(now);

    const octOsc = ctx.createOscillator();
    octOsc.type = 'triangle';
    octOsc.frequency.setValueAtTime(220, now);
    const octScale = ctx.createGain();
    octScale.gain.setValueAtTime(0.55, now);
    octOsc.connect(octScale);
    octScale.connect(harmonicGain);
    octOsc.start(now);

    // 3. Upper harmonious chord shimmer (C#4 = 277.18Hz, E4 = 329.63Hz, B4 = 493.88Hz)
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.001, now);
    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = 'lowpass';
    shimmerFilter.frequency.setValueAtTime(1200, now);
    shimmerGain.connect(shimmerFilter);
    shimmerFilter.connect(master);
    this.shimmerGain = shimmerGain;

    for (const freq of [277.18, 329.63, 493.88]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.28, now);
      osc.connect(g);
      g.connect(shimmerGain);
      osc.start(now);
    }

    this.setHarmony(this.currentHarmony);
  }

  public setHarmony(ratio: number): void {
    this.currentHarmony = Math.max(0, Math.min(1, ratio));
    const ctx = this.audio.context;
    if (!ctx || !this.droneStarted) return;

    const now = ctx.currentTime;
    const h = this.currentHarmony;
    if (this.pulseFilter) {
      this.pulseFilter.frequency.setTargetAtTime(175 + h * 340, now, 0.25);
    }
    if (this.harmonicGain) {
      this.harmonicGain.gain.setTargetAtTime(0.02 + h * 0.24, now, 0.3);
    }
    if (this.shimmerGain) {
      const shimmerLevel = h > 0.35 ? (h - 0.35) * 0.28 : 0.001;
      this.shimmerGain.gain.setTargetAtTime(shimmerLevel, now, 0.35);
    }
  }

  public playGearClick(): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    // Crisp metallic brass tick
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(1400, now);
    hp.Q.setValueAtTime(2.5, now);

    osc.connect(hp);
    hp.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.06);

    // Subtle mechanical clack overtone
    const click2 = ctx.createOscillator();
    click2.type = 'square';
    click2.frequency.setValueAtTime(1650, now + 0.012);
    click2.frequency.exponentialRampToValueAtTime(620, now + 0.04);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.08, now + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    click2.connect(g2);
    g2.connect(sfxGain);
    click2.start(now + 0.012);
    click2.stop(now + 0.05);
  }

  public playGateToggle(): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const freqs = [440, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.16);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.18);
    });
  }

  public playConnectChime(step = 0): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.audio.isMuted()) return;

    const scale = [440, 493.88, 554.37, 659.25, 739.99, 880, 987.77];
    const baseFreq = scale[Math.abs(step) % scale.length];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(baseFreq * 2, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.2, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    const og = ctx.createGain();
    og.gain.setValueAtTime(0.06, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(g);
    overtone.connect(og);
    og.connect(g);
    g.connect(sfxGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.36);
    overtone.stop(now + 0.22);
  }

  public playCoercionAlert(): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    // Two tense metallic tritone alarm pulses
    for (let i = 0; i < 2; i++) {
      const t0 = now + i * 0.22;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'square';
      oscA.frequency.setValueAtTime(311.13, t0); // D#4
      oscA.frequency.exponentialRampToValueAtTime(220, t0 + 0.18);
      oscB.frequency.setValueAtTime(440, t0); // A4 (tritone tension!)
      oscB.frequency.exponentialRampToValueAtTime(311.13, t0 + 0.18);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t0);
      filter.frequency.exponentialRampToValueAtTime(480, t0 + 0.19);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.22, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(g);
      g.connect(sfxGain);

      oscA.start(t0);
      oscB.start(t0);
      oscA.stop(t0 + 0.21);
      oscB.stop(t0 + 0.21);
    }
  }

  public playLevelComplete(): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((freq, idx) => {
      const t0 = now + idx * 0.08;
      const osc = ctx.createOscillator();
      osc.type = idx < 3 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.2, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.72);

      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.75);
    });
  }

  public playUiClick(): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
