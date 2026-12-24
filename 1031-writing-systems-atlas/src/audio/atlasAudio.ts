import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { ScriptFamilyId } from '../types';

export class AtlasAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'writing_systems_atlas_muted',
      defaultSfxMinGapMs: 45
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_atlas.mp3',
      route: 'assets/audio/sfx_route.wav',
      correct: 'assets/audio/sfx_correct.wav',
      wrong: 'assets/audio/sfx_wrong.wav',
      guide: 'assets/audio/sfx_guide.wav',
      outage: 'assets/audio/sfx_outage.wav',
      shift_clear: 'assets/audio/sfx_shift_clear.wav'
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  playRoute(): void {
    this.mgr.playSfx('route', { volume: 0.65, jitter: 0.06 });
  }

  playCorrect(streak = 1): void {
    const rate = Math.min(1.22, 0.96 + Math.min(streak, 8) * 0.03);
    this.mgr.playSfx('correct', { volume: 0.78, rate });
  }

  playWrong(): void {
    this.mgr.playSfx('wrong', { volume: 0.72 });
  }

  playGuide(): void {
    this.mgr.playSfx('guide', { volume: 0.58 });
  }

  playOutage(): void {
    this.mgr.playSfx('outage', { volume: 0.75 });
  }

  playShiftClear(): void {
    this.mgr.playSfx('shift_clear', { volume: 0.8 });
  }

  /**
   * Synthesizes a distinct, musical acoustic signature for each of the 5 writing systems
   * on the shared AudioContext -> sfxGain bus so power-outage sorting works cleanly by ear.
   */
  playScriptCue(family: ScriptFamilyId): void {
    if (this.mgr.isMuted()) return;
    const ctx = this.mgr.context;
    const dest = this.mgr.sfxGain;
    if (!ctx || !dest) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime + 0.02;

    const scheduleTone = (
      startOffset: number,
      freq: number,
      dur: number,
      type: OscillatorType,
      peakGain: number
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    switch (family) {
      case 'logogram':
        // Deep single resonant temple bell chord (meaning + sound fused in one unified strike)
        scheduleTone(0.0, 261.63, 0.58, 'sine', 0.34);
        scheduleTone(0.0, 392.0, 0.52, 'triangle', 0.22);
        scheduleTone(0.0, 523.25, 0.44, 'sine', 0.16);
        break;

      case 'syllabary':
        // Crisp, even wooden marimba syllable beats (ka - ki - ku)
        scheduleTone(0.0, 523.25, 0.12, 'triangle', 0.28);
        scheduleTone(0.14, 587.33, 0.12, 'triangle', 0.28);
        scheduleTone(0.28, 659.25, 0.12, 'triangle', 0.28);
        scheduleTone(0.42, 783.99, 0.14, 'triangle', 0.25);
        break;

      case 'abjad':
        // Dry plucked consonant root triad with airy gaps (vowels omitted)
        scheduleTone(0.0, 293.66, 0.09, 'sawtooth', 0.16);
        scheduleTone(0.19, 349.23, 0.09, 'sawtooth', 0.16);
        scheduleTone(0.38, 440.0, 0.11, 'sawtooth', 0.16);
        break;

      case 'abugida':
        // Sustained consonant drone core + bright orbiting vowel grace chimes
        scheduleTone(0.0, 220.0, 0.56, 'triangle', 0.22);
        scheduleTone(0.08, 659.25, 0.14, 'sine', 0.2);
        scheduleTone(0.22, 880.0, 0.16, 'sine', 0.22);
        scheduleTone(0.36, 783.99, 0.16, 'sine', 0.18);
        break;

      case 'alphabet':
        // Clear alternating paired consonant (low) & vowel (high) notes side by side
        scheduleTone(0.0, 329.63, 0.11, 'sine', 0.22);
        scheduleTone(0.11, 523.25, 0.11, 'sine', 0.24);
        scheduleTone(0.24, 392.0, 0.11, 'sine', 0.22);
        scheduleTone(0.35, 659.25, 0.13, 'sine', 0.24);
        break;
    }
  }
}
