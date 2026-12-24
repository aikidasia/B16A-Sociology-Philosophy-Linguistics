import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'pickup'
  | 'drop'
  | 'remove'
  | 'synergy'
  | 'milestone'
  | 'friction'
  | 'mediateGood'
  | 'mediateMid'
  | 'mediatePoor'
  | 'victory'
  | 'checkin';

export class SoundController {
  private audio: AudioManager;
  private bgmLoaded = false;
  private unlocked = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.55,
      muteStorageKey: 'ocean_squad_muted_v1',
    });
  }

  async unlockAndStart(): Promise<void> {
    if (!this.unlocked) {
      this.unlocked = true;
      await this.audio.unlock();
    }
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      const res = await this.audio.load({
        bgm: 'assets/audio/bgm_studio.mp3',
      });
      if (res.loaded.includes('bgm')) {
        this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  play(name: SfxName, intensity = 1): void {
    if (this.audio.isMuted()) return;
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || ctx.state !== 'running') return;

    const now = ctx.currentTime;

    const tone = (
      freq: number,
      duration: number,
      type: OscillatorType,
      gainPeak: number,
      delay = 0,
      endFreq?: number,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(40, endFreq),
          now + delay + duration,
        );
      }
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    switch (name) {
      case 'click':
        tone(640, 0.055, 'triangle', 0.16, 0, 520);
        break;
      case 'pickup':
        tone(420, 0.07, 'sine', 0.18, 0, 580);
        break;
      case 'drop':
        tone(340, 0.09, 'triangle', 0.24, 0, 480);
        tone(680, 0.12, 'sine', 0.14, 0.03, 720);
        break;
      case 'remove':
        tone(460, 0.09, 'sine', 0.16, 0, 310);
        break;
      case 'synergy': {
        const base = 440 + Math.min(5, Math.max(0, intensity)) * 45;
        tone(base, 0.18, 'sine', 0.18, 0);
        tone(base * 1.25, 0.22, 'triangle', 0.16, 0.06);
        tone(base * 1.5, 0.28, 'sine', 0.16, 0.12);
        break;
      }
      case 'milestone':
        tone(523.25, 0.16, 'triangle', 0.2, 0);
        tone(659.25, 0.18, 'sine', 0.18, 0.08);
        tone(783.99, 0.26, 'sine', 0.2, 0.16);
        break;
      case 'friction':
        tone(392, 0.14, 'triangle', 0.22, 0, 360);
        tone(311.13, 0.24, 'triangle', 0.22, 0.14, 290);
        break;
      case 'mediateGood':
        tone(523.25, 0.14, 'sine', 0.2, 0);
        tone(659.25, 0.16, 'sine', 0.18, 0.07);
        tone(783.99, 0.18, 'sine', 0.18, 0.14);
        tone(1046.5, 0.34, 'triangle', 0.22, 0.21);
        break;
      case 'mediateMid':
        tone(440, 0.15, 'sine', 0.18, 0);
        tone(554.37, 0.22, 'triangle', 0.16, 0.09);
        break;
      case 'mediatePoor':
        tone(310, 0.18, 'sawtooth', 0.1, 0, 250);
        tone(240, 0.24, 'triangle', 0.14, 0.12, 200);
        break;
      case 'checkin':
        tone(587.33, 0.12, 'sine', 0.18, 0);
        tone(880, 0.24, 'triangle', 0.18, 0.08);
        break;
      case 'victory':
        tone(523.25, 0.18, 'triangle', 0.22, 0);
        tone(659.25, 0.18, 'triangle', 0.22, 0.1);
        tone(783.99, 0.2, 'triangle', 0.22, 0.2);
        tone(1046.5, 0.42, 'sine', 0.26, 0.3);
        break;
    }
  }
}
