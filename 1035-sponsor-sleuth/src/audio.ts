import { createAudio } from '@pillowfort/web-kit/audio';

const audio = createAudio({
  bgmVolume: 0.32,
  sfxVolume: 0.72,
  muteStorageKey: 'sponsor_sleuth_muted',
  defaultSfxMinGapMs: 45,
});

let loaded = false;
let unlocked = false;

export async function initAudio(): Promise<void> {
  if (loaded) return;
  loaded = true;
  await audio.load({
    bgm: 'assets/audio/bgm_sleuth.mp3',
    click: 'assets/audio/click.wav',
    scan: 'assets/audio/scan_beep.wav',
    clue: 'assets/audio/clue_found.wav',
    stamp_ad: 'assets/audio/stamp_ad.wav',
    stamp_ok: 'assets/audio/stamp_ok.wav',
    error: 'assets/audio/error_buzz.wav',
    shift_clear: 'assets/audio/shift_clear.wav',
  });
}

export function unlockAndStartBgm(): void {
  if (!unlocked) {
    unlocked = true;
    audio.unlock();
  }
  audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 400 });
}

export function playSfx(
  key: 'click' | 'scan' | 'clue' | 'stamp_ad' | 'stamp_ok' | 'error' | 'shift_clear',
  volume = 1.0
): void {
  if (!unlocked) {
    unlocked = true;
    audio.unlock();
  }
  audio.playSfx(key, { volume, jitter: 0.04 });
}

export function toggleMute(): boolean {
  return audio.toggleMute();
}

export function isMuted(): boolean {
  return audio.isMuted();
}
