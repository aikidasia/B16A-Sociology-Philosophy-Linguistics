import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ConceptId, SaveData } from '../types';

const SAVE_KEY = 'chunk_encode_lab_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  highestStage: 1,
  totalChunksEncoded: 0,
  seenConcepts: [],
  tutorialCompleted: false,
};

export async function loadLabSave(): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, seenConcepts: [] };
  }
  const seen = Array.isArray(raw.seenConcepts)
    ? (raw.seenConcepts.filter((c): c is ConceptId => typeof c === 'string') as ConceptId[])
    : [];
  return {
    schemaVersion: 1,
    highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
    highestStage: Number.isFinite(raw.highestStage) ? Math.max(1, Number(raw.highestStage)) : 1,
    totalChunksEncoded: Number.isFinite(raw.totalChunksEncoded)
      ? Math.max(0, Number(raw.totalChunksEncoded))
      : 0,
    seenConcepts: seen,
    tutorialCompleted: Boolean(raw.tutorialCompleted),
  };
}

export async function persistLabSave(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function attachLabAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), {
    intervalMs: 12000,
    key: SAVE_KEY,
  });
}
