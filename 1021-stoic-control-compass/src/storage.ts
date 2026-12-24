import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { ConceptId, SaveData } from './types';

const SAVE_KEY = 'stoic_compass_profile_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  advancedUnlocked: false,
  tutorialCompleted: false,
  seenConcepts: [],
  totalCalmTokens: 0,
  bestStreak: 0,
  perfectSessions: 0,
  sessionsCompleted: 0,
};

const VALID_CONCEPTS = new Set<ConceptId>([
  'focus_spark',
  'calm_breeze',
  'advanced_tier',
  'tutorial_intro',
  'tutorial_flow',
]);

export function hydrateSave(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SAVE, seenConcepts: [] };
  }
  const obj = raw as Partial<SaveData>;
  const seen = Array.isArray(obj.seenConcepts)
    ? obj.seenConcepts.filter((c): c is ConceptId => typeof c === 'string' && VALID_CONCEPTS.has(c as ConceptId))
    : [];
  return {
    schemaVersion: 1,
    advancedUnlocked: Boolean(obj.advancedUnlocked),
    tutorialCompleted: Boolean(obj.tutorialCompleted),
    seenConcepts: Array.from(new Set(seen)),
    totalCalmTokens: Number.isFinite(obj.totalCalmTokens) ? Math.max(0, Math.floor(obj.totalCalmTokens!)) : 0,
    bestStreak: Number.isFinite(obj.bestStreak) ? Math.max(0, Math.floor(obj.bestStreak!)) : 0,
    perfectSessions: Number.isFinite(obj.perfectSessions) ? Math.max(0, Math.floor(obj.perfectSessions!)) : 0,
    sessionsCompleted: Number.isFinite(obj.sessionsCompleted) ? Math.max(0, Math.floor(obj.sessionsCompleted!)) : 0,
  };
}

export async function loadProfile(): Promise<SaveData> {
  const raw = await loadState<SaveData | null>(SAVE_KEY, null);
  return hydrateSave(raw);
}

export async function saveProfile(data: SaveData): Promise<void> {
  await saveState(SAVE_KEY, data);
}

export function attachAutoSave(getSnapshot: () => SaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12000 });
}
