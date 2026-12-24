import { createAudio } from '@pillowfort/web-kit/audio';

const audio = createAudio({
  bgmVolume: 0.34,
  sfxVolume: 0.55,
  muteStorageKey: 'fbb_muted',
  defaultSfxMinGapMs: 45,
});

let bgmLoaded = false;
let bgmStarted = false;
let lastAlarmMs = 0;
let lastTickMs = 0;

export async function initAudio(): Promise<void> {
  try {
    const res = await audio.load({
      bgm: 'assets/audio/civic_bgm.mp3',
    });
    bgmLoaded = res.loaded.includes('bgm');
  } catch {
    bgmLoaded = false;
  }
}

export function unlockAndStartBgm(): void {
  audio.unlock();
  if (bgmLoaded && !bgmStarted) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
  }
}

export function toggleMute(): boolean {
  audio.unlock();
  audio.toggleMute();
  return audio.isMuted();
}

export function isMuted(): boolean {
  return audio.isMuted();
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  endFreq?: number
): void {
  const ctx = audio.context;
  const dest = audio.sfxGain;
  if (!ctx || !dest || audio.isMuted() || ctx.state !== 'running') return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSliderTick(value: number): void {
  const now = performance.now();
  if (now - lastTickMs < 40) return;
  lastTickMs = now;
  const freq = 260 + value * 3.8;
  playTone(freq, 0.045, 'triangle', 0.14);
}

export function playPostChime(tone: 'outrage' | 'mixed' | 'constructive' | 'factcheck'): void {
  if (tone === 'constructive' || tone === 'factcheck') {
    playTone(587.33, 0.12, 'sine', 0.12, 880);
  } else if (tone === 'outrage') {
    playTone(190, 0.14, 'sawtooth', 0.07, 130);
  } else {
    playTone(420, 0.07, 'sine', 0.06);
  }
}

export function playSpotlightChime(): void {
  playTone(523.25, 0.16, 'triangle', 0.22);
  setTimeout(() => playTone(659.25, 0.18, 'triangle', 0.2), 90);
  setTimeout(() => playTone(783.99, 0.28, 'sine', 0.22), 180);
}

export function playToolActivate(): void {
  playTone(392, 0.12, 'sine', 0.2, 784);
  setTimeout(() => playTone(784, 0.2, 'triangle', 0.18, 1046.5), 100);
}

export function playDayComplete(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, i) => {
    setTimeout(() => playTone(n, 0.22, 'triangle', 0.2), i * 95);
  });
}

export function playShutdown(): void {
  playTone(320, 0.35, 'sawtooth', 0.16, 85);
}

export function playGlitchAlarm(intensity: number): void {
  const now = performance.now();
  const interval = Math.max(750, 1800 - intensity * 900);
  if (now - lastAlarmMs < interval) return;
  lastAlarmMs = now;
  playTone(460, 0.11, 'square', 0.055 * Math.min(1, intensity + 0.3), 310);
}
