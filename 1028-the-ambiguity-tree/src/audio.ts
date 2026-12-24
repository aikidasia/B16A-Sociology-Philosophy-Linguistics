import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'ambiguity_tree_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/bgm_puzzle.mp3',
        click: 'assets/audio/sfx_click.wav',
        pickup: 'assets/audio/sfx_pickup.wav',
        attach: 'assets/audio/sfx_attach.wav',
        flip: 'assets/audio/sfx_flip.wav',
        correct: 'assets/audio/sfx_correct.wav',
        sticker: 'assets/audio/sfx_sticker.wav',
        hint: 'assets/audio/sfx_hint.wav',
        popup: 'assets/audio/sfx_popup.wav',
      });
    } catch {
      // Non-fatal in headless/offline environments
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.preload().then(() => {
        this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
      });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.06 });
  }

  playPickup(): void {
    this.audio.playSfx('pickup', { volume: 0.65, jitter: 0.05 });
  }

  playAttach(): void {
    this.audio.playSfx('attach', { volume: 0.72, jitter: 0.04 });
  }

  playFlip(): void {
    this.audio.playSfx('flip', { volume: 0.6, jitter: 0.04 });
  }

  playCorrect(): void {
    this.audio.playSfx('correct', { volume: 0.78 });
  }

  playSticker(): void {
    this.audio.playSfx('sticker', { volume: 0.82 });
  }

  playHint(): void {
    this.audio.playSfx('hint', { volume: 0.65 });
  }

  playPopup(): void {
    this.audio.playSfx('popup', { volume: 0.5 });
  }
}
