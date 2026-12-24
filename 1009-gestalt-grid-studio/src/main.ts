import { GestaltStudio } from './studio';

async function bootstrap(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font promise rejects
    }
  }

  const canvas = document.getElementById('studio-canvas') as HTMLCanvasElement | null;
  if (!canvas) {
    throw new Error('Missing #studio-canvas element');
  }

  const studio = new GestaltStudio(canvas);
  window.game = studio.createGameHandle();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void bootstrap();
  });
} else {
  void bootstrap();
}
