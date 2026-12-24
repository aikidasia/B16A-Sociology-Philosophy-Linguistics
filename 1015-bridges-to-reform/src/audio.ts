import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

class CivicAudioController {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'bridges_to_reform_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async unlockAndStartBgm(): Promise<void> {
    await this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm: 'assets/audio/bgm_civic_march.mp3',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }

  public toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.22,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out || this.manager.isMuted()) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.playTone(520, 0.06, 'triangle', 0.14, 0, 640);
  }

  public playCard(): void {
    // Crisp editorial stamp + warm marimba triad
    this.playTone(330, 0.12, 'triangle', 0.2, 0);
    this.playTone(440, 0.14, 'triangle', 0.18, 0.05);
    this.playTone(554.37, 0.18, 'sine', 0.16, 0.1);
  }

  public playBridgeBuilt(): void {
    // Ascending dignified fifths arpeggio
    const notes = [293.66, 440, 587.33, 739.99];
    notes.forEach((f, i) => {
      this.playTone(f, 0.26, 'triangle', 0.22, i * 0.07);
    });
  }

  public playAdvanceQuarter(): void {
    this.playTone(261.63, 0.11, 'sine', 0.18, 0);
    this.playTone(392.0, 0.16, 'triangle', 0.2, 0.07);
  }

  public playRoadblockAlert(): void {
    // Resonant wooden gavel thud + tense two-tone brass warning
    this.playTone(130, 0.18, 'sawtooth', 0.2, 0, 72);
    this.playTone(233.08, 0.22, 'triangle', 0.2, 0.12);
    this.playTone(207.65, 0.3, 'triangle', 0.22, 0.26);
  }

  public playPivotSuccess(): void {
    this.playTone(349.23, 0.14, 'triangle', 0.2, 0);
    this.playTone(440.0, 0.16, 'triangle', 0.2, 0.06);
    this.playTone(523.25, 0.24, 'sine', 0.22, 0.12);
  }

  public playVictoryFanfare(): void {
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25];
    chord.forEach((f, i) => {
      this.playTone(f, 0.45, 'triangle', 0.2, i * 0.08);
    });
  }

  public playDefeatCadence(): void {
    this.playTone(329.63, 0.25, 'sine', 0.18, 0);
    this.playTone(293.66, 0.25, 'sine', 0.18, 0.18);
    this.playTone(246.94, 0.4, 'triangle', 0.2, 0.36);
  }
}

export const civicAudio = new CivicAudioController();
