import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'steelman_steward_muted',
    });
  }

  public async unlockAndStartBgm(): Promise<void> {
    this.audio.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_civic_lofi.mp3',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      void this.unlockAndStartBgm();
    }
    return muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
    slideToFreq?: number
  ): void {
    const ctx = this.audio.context;
    const bus = this.audio.sfxGain;
    if (!ctx || !bus || this.audio.isMuted()) return;

    const start = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(bus);

    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  public playUiClick(): void {
    this.audio.unlock();
    this.playTone(520, 0.065, 'triangle', 0.16, 0, 620);
  }

  public playHighlightChime(): void {
    this.audio.unlock();
    this.playTone(587.33, 0.18, 'sine', 0.22, 0);
    this.playTone(880, 0.26, 'triangle', 0.18, 0.07);
  }

  public playWrongNudge(): void {
    this.audio.unlock();
    // Warm soft wooden marimba double-tap (encouraging, never harsh)
    this.playTone(290, 0.11, 'sine', 0.2, 0, 240);
    this.playTone(230, 0.14, 'sine', 0.18, 0.09, 200);
  }

  public playSteelmanChord(): void {
    this.audio.unlock();
    // Golden warm major-9th arpeggio
    const notes = [392.0, 493.88, 587.33, 739.99, 880.0];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.55, idx % 2 === 0 ? 'triangle' : 'sine', 0.16, idx * 0.055);
    });
  }

  public playPinClick(): void {
    this.audio.unlock();
    this.playTone(720, 0.06, 'triangle', 0.22, 0, 960);
    this.playTone(1046.5, 0.22, 'sine', 0.16, 0.05);
  }

  public playEscalationAlert(): void {
    this.audio.unlock();
    this.playTone(440, 0.16, 'triangle', 0.2, 0, 392);
    this.playTone(392, 0.22, 'triangle', 0.2, 0.16, 349.23);
  }

  public playBadgeUnlock(): void {
    this.audio.unlock();
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((n, idx) => {
      this.playTone(n, 0.5, 'triangle', 0.2, idx * 0.09);
    });
    this.playTone(1318.5, 0.7, 'sine', 0.18, 0.36);
  }
}
