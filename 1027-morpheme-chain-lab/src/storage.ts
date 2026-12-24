import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { SaveData } from './types';

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  linguisticPoints: 20,
  completedMissionIds: [],
  unlockedNoteIds: ['note_free_bound'],
  seenWizardIds: [],
  currentMissionIndex: 0,
  totalSolved: 0,
  highScore: 0,
};

const SAVE_KEY = 'morpheme_chain_lab_save_v1';
const HIGH_SCORE_KEY = 'morpheme_chain_lab_high_score';

export async function hydrateSave(maxMissionIndex: number): Promise<SaveData> {
  const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
  const highScore = await loadState<number>(HIGH_SCORE_KEY, 0);
  if (!raw || typeof raw !== 'object') {
    return { ...structuredClone(DEFAULT_SAVE), highScore: Number.isFinite(highScore) ? highScore : 0 };
  }
  const idx = Number.isFinite(raw.currentMissionIndex)
    ? Math.max(0, Math.min(maxMissionIndex, Math.floor(raw.currentMissionIndex as number)))
    : 0;
  return {
    ...structuredClone(DEFAULT_SAVE),
    ...raw,
    linguisticPoints: Number.isFinite(raw.linguisticPoints)
      ? Math.max(0, Math.floor(raw.linguisticPoints as number))
      : DEFAULT_SAVE.linguisticPoints,
    completedMissionIds: Array.isArray(raw.completedMissionIds) ? [...raw.completedMissionIds] : [],
    unlockedNoteIds: Array.isArray(raw.unlockedNoteIds)
      ? Array.from(new Set(['note_free_bound', ...raw.unlockedNoteIds]))
      : [...DEFAULT_SAVE.unlockedNoteIds],
    seenWizardIds: Array.isArray(raw.seenWizardIds) ? [...raw.seenWizardIds] : [],
    currentMissionIndex: idx,
    totalSolved: Number.isFinite(raw.totalSolved) ? Math.max(0, Math.floor(raw.totalSolved as number)) : 0,
    highScore: Math.max(
      Number.isFinite(highScore) ? highScore : 0,
      Number.isFinite(raw.highScore) ? (raw.highScore as number) : 0,
    ),
  };
}

export async function persistSave(data: SaveData): Promise<void> {
  await Promise.all([
    saveState(SAVE_KEY, data),
    saveState(HIGH_SCORE_KEY, data.highScore),
  ]);
}

export function setupAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(
    () => {
      const snap = getSnapshot();
      return {
        [SAVE_KEY]: snap,
        [HIGH_SCORE_KEY]: snap.highScore,
      };
    },
    { intervalMs: 12000 },
  );
}
