import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { LevelId, SaveData } from './types';

const SAVE_KEY = 'linguistic_lens_lab_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  unlockedLevel: 1,
  completedTutorial: false,
  bestLevelScores: {},
  bestAvgMs: null,
};

let currentSave: SaveData = { ...DEFAULT_SAVE, bestLevelScores: {} };

export async function hydrateSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    currentSave = { ...DEFAULT_SAVE, bestLevelScores: {} };
    return currentSave;
  }

  const unlocked = raw.unlockedLevel === 3 ? 3 : raw.unlockedLevel === 2 ? 2 : 1;
  currentSave = {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    unlockedLevel: unlocked,
    completedTutorial: Boolean(raw.completedTutorial),
    bestLevelScores:
      raw.bestLevelScores && typeof raw.bestLevelScores === 'object'
        ? { ...raw.bestLevelScores }
        : {},
    bestAvgMs:
      raw.bestAvgMs !== null && Number.isFinite(raw.bestAvgMs) && Number(raw.bestAvgMs) > 0
        ? Number(raw.bestAvgMs)
        : null,
  };
  return currentSave;
}

export function getSave(): SaveData {
  return currentSave;
}

export async function markTutorialComplete(): Promise<void> {
  if (currentSave.completedTutorial) return;
  currentSave.completedTutorial = true;
  await saveState(SAVE_KEY, currentSave);
}

export async function recordLevelProgress(
  levelId: LevelId,
  score: number,
  avgMs: number,
  passed: boolean
): Promise<void> {
  const key = String(levelId);
  const prevBest = currentSave.bestLevelScores[key] ?? 0;
  if (score > prevBest) {
    currentSave.bestLevelScores[key] = score;
  }
  const totalBest =
    (currentSave.bestLevelScores['1'] ?? 0) +
    (currentSave.bestLevelScores['2'] ?? 0) +
    (currentSave.bestLevelScores['3'] ?? 0);
  currentSave.highScore = Math.max(currentSave.highScore, score, totalBest);

  if (avgMs > 0 && (currentSave.bestAvgMs === null || avgMs < currentSave.bestAvgMs)) {
    currentSave.bestAvgMs = Math.round(avgMs);
  }
  if (passed && levelId === 1 && currentSave.unlockedLevel < 2) {
    currentSave.unlockedLevel = 2;
  } else if (passed && levelId === 2 && currentSave.unlockedLevel < 3) {
    currentSave.unlockedLevel = 3;
  }
  await saveState(SAVE_KEY, currentSave);
}

export function setupAutoSave(): () => void {
  return registerAutoSave(() => currentSave, {
    intervalMs: 15000,
    key: SAVE_KEY,
  });
}
