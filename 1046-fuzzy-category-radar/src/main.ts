import { FuzzyRadarGame } from './game';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading fails
    }
  }

  const canvas = document.getElementById('radar-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) {
    throw new Error('Missing #radar-canvas or #ui-root elements');
  }

  const game = new FuzzyRadarGame(canvas, uiRoot);
  window.game = game.createHandle();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void bootstrap();
  });
} else {
  void bootstrap();
}
