import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SaveData } from '../types';

const SAVE_KEY = 'writing_systems_atlas_v1';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  highestShift: 1,
  tutorialCompleted: false,
  unlockedWords: [],
  seenGuides: []
};

export async function loadAtlasSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, unlockedWords: [], seenGuides: [] };
  }
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    highestShift: Number.isFinite(raw.highestShift) ? Math.max(1, Math.min(5, Number(raw.highestShift))) : 1,
    tutorialCompleted: Boolean(raw.tutorialCompleted),
    unlockedWords: Array.isArray(raw.unlockedWords) ? raw.unlockedWords.filter((x): x is string => typeof x === 'string') : [],
    seenGuides: Array.isArray(raw.seenGuides) ? raw.seenGuides.filter((x): x is string => typeof x === 'string') : []
  };
}

export async function saveAtlasSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function bindAtlasAutoSave(getter: () => SaveData): () => void {
  return registerAutoSave(() => getter(), {
    intervalMs: 12000,
    key: SAVE_KEY
  });
}
