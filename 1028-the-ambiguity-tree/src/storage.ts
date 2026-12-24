import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { SavedProgress } from './types';

const STORAGE_KEY = 'ambiguity_tree_progress_v1';

export const DEFAULT_PROGRESS: SavedProgress = {
  schemaVersion: 1,
  unlockedLevelIndex: 0,
  completedLevels: [],
  earnedStickers: [],
  seenConcepts: [],
  bonusHints: 2,
  bestScore: 0,
  tutorialCompleted: false,
};

export async function hydrateProgress(maxLevelIndex: number): Promise<SavedProgress> {
  const raw = await loadState<Partial<SavedProgress> | null>(STORAGE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_PROGRESS);
  }
  const unlocked = Number.isFinite(raw.unlockedLevelIndex)
    ? Math.max(0, Math.min(maxLevelIndex, Math.floor(raw.unlockedLevelIndex as number)))
    : 0;
  const bonusHints = Number.isFinite(raw.bonusHints)
    ? Math.max(0, Math.floor(raw.bonusHints as number))
    : DEFAULT_PROGRESS.bonusHints;
  const bestScore = Number.isFinite(raw.bestScore)
    ? Math.max(0, Math.floor(raw.bestScore as number))
    : 0;

  return {
    schemaVersion: 1,
    unlockedLevelIndex: unlocked,
    completedLevels: Array.isArray(raw.completedLevels)
      ? raw.completedLevels.filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
      : [],
    earnedStickers: Array.isArray(raw.earnedStickers)
      ? raw.earnedStickers.filter((s): s is string => typeof s === 'string')
      : [],
    seenConcepts: Array.isArray(raw.seenConcepts)
      ? raw.seenConcepts.filter((s): s is string => typeof s === 'string')
      : [],
    bonusHints,
    bestScore,
    tutorialCompleted: Boolean(raw.tutorialCompleted),
  };
}

export async function persistProgress(progress: SavedProgress): Promise<void> {
  await saveState(STORAGE_KEY, progress);
}

export function bindAutoSave(getSnapshot: () => SavedProgress): () => void {
  return registerAutoSave(() => getSnapshot(), {
    key: STORAGE_KEY,
    intervalMs: 12000,
  });
}
