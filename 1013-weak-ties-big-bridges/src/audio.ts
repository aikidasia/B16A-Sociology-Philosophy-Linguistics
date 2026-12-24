import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastHoverAt = 0;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'weak_ties_muted_v1',
      defaultSfxMinGapMs: 40,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.manager.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      try {
        await this.manager.load({
          bgm: 'assets/audio/bgm_network.mp3',
        });
      } catch {
        // Ignore load failure in offline/restricted environments
      }
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.7, fadeMs: 900 });
    }
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  private getSfxBus(): { ctx: AudioContext; out: GainNode } | null {
    if (this.manager.isMuted()) return null;
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out || ctx.state !== 'running') return null;
    return { ctx, out };
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.14,
    delaySec = 0,
    endFreq?: number,
  ): void {
    const bus = this.getSfxBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playHover(): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 95) return;
    this.lastHoverAt = now;
    this.playTone(680, 0.06, 'sine', 0.045, 0, 760);
  }

  playSelect(): void {
    this.playTone(523.25, 0.11, 'triangle', 0.12, 0);
    this.playTone(783.99, 0.14, 'sine', 0.1, 0.045);
  }

  playUiClick(): void {
    this.playTone(620, 0.07, 'triangle', 0.09, 0, 520);
  }

  playBridgeWire(isWarmIntro: boolean): void {
    if (isWarmIntro) {
      // Warm golden shimmering chord
      this.playTone(440, 0.25, 'triangle', 0.14, 0);
      this.playTone(554.37, 0.28, 'sine', 0.13, 0.04);
      this.playTone(659.25, 0.32, 'sine', 0.13, 0.08);
      this.playTone(880, 0.38, 'sine', 0.11, 0.13);
    } else {
      // Luminous crisp weak-tie bridge wire
      this.playTone(392, 0.2, 'triangle', 0.13, 0, 523.25);
      this.playTone(587.33, 0.24, 'sine', 0.11, 0.05);
      this.playTone(783.99, 0.28, 'sine', 0.09, 0.1);
    }
  }

  playBridgeUnwire(): void {
    this.playTone(480, 0.14, 'triangle', 0.11, 0, 290);
    this.playTone(320, 0.12, 'sine', 0.07, 0.05, 220);
  }

  playCascadeChime(steps = 4): void {
    // Ascending C-major pentatonic cascade shimmer
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const count = Math.min(scale.length, Math.max(3, steps));
    for (let i = 0; i < count; i++) {
      this.playTone(scale[i], 0.34, 'sine', 0.095, 0.14 + i * 0.085);
      this.playTone(scale[i] * 2, 0.18, 'sine', 0.03, 0.15 + i * 0.085);
    }
  }

  playResistanceBuzz(): void {
    // Damped double-pulse rejection buzz
    this.playTone(155, 0.14, 'sawtooth', 0.11, 0, 118);
    this.playTone(132, 0.18, 'sawtooth', 0.11, 0.13, 96);
  }

  playToolActivate(): void {
    this.playTone(493.88, 0.18, 'triangle', 0.12, 0);
    this.playTone(739.99, 0.22, 'sine', 0.11, 0.06);
    this.playTone(987.77, 0.28, 'sine', 0.1, 0.12);
  }

  playLevelComplete(): void {
    // Uplifting civic fanfare arpeggio
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.45, idx < 3 ? 'triangle' : 'sine', 0.12, idx * 0.09);
    });
  }

  dispose(): void {
    this.manager.dispose();
  }
}
