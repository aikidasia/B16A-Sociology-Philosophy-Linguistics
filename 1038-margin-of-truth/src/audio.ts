import { createAudio } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'toggle'
  | 'highlight'
  | 'warning'
  | 'wizard'
  | 'success'
  | 'error'
  | 'broadcast';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_newsroom.mp3',
  click: 'assets/audio/sfx_click.wav',
  toggle: 'assets/audio/sfx_toggle.wav',
  highlight: 'assets/audio/sfx_highlight.wav',
  warning: 'assets/audio/sfx_warning.wav',
  wizard: 'assets/audio/sfx_wizard.wav',
  success: 'assets/audio/sfx_success.wav',
  error: 'assets/audio/sfx_error.wav',
  broadcast: 'assets/audio/sfx_broadcast.wav',
};

const audio = createAudio({
  bgmVolume: 0.24,
  sfxVolume: 0.65,
  muteStorageKey: 'margin_of_truth_muted',
  defaultSfxMinGapMs: 40,
});

let loadPromise: Promise<void> | null = null;
let bgmStarted = false;

export function preloadAudio(): Promise<void> {
  if (!loadPromise) {
    loadPromise = audio
      .load(TRACKS)
      .then(() => undefined)
      .catch(() => undefined);
  }
  return loadPromise;
}

export async function unlockAndStartBgm(): Promise<void> {
  try {
    await audio.unlock();
    await preloadAudio();
    if (!bgmStarted) {
      bgmStarted = true;
      audio.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
    }
  } catch {
    // Graceful fallback if audio context is unavailable
  }
}

export function playSfx(key: SfxKey, volume = 0.7): void {
  try {
    audio.playSfx(key, { volume });
  } catch {
    // Ignore audio errors
  }
}

export function toggleMute(): boolean {
  return audio.toggleMute();
}

export function isMuted(): boolean {
  return audio.isMuted();
}
