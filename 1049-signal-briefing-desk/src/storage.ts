import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { BadgeId, PlayerSaveData } from './types';

const SAVE_KEY = 'signal_briefing_profile_v1';
const VALID_BADGES: ReadonlySet<BadgeId> = new Set(['clarity', 'balance', 'factchecker']);

export const DEFAULT_SAVE: PlayerSaveData = {
  schemaVersion: 1,
  highestWeekUnlocked: 1,
  totalScore: 0,
  badges: [],
  bestWeekScores: {},
  seenExplanations: [],
  tutorialCompleted: false,
};

export async function loadProfile(): Promise<PlayerSaveData> {
  const raw = await loadState<Partial<PlayerSaveData> | null>(SAVE_KEY, null);
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE);
  }
  const highestWeek =
    Number.isFinite(raw.highestWeekUnlocked) && (raw.highestWeekUnlocked as number) >= 1
      ? Math.min(3, Math.floor(raw.highestWeekUnlocked as number))
      : 1;
  const totalScore = Number.isFinite(raw.totalScore) ? Math.max(0, Math.floor(raw.totalScore as number)) : 0;
  const badges = Array.isArray(raw.badges)
    ? raw.badges.filter((b): b is BadgeId => VALID_BADGES.has(b as BadgeId))
    : [];
  const bestWeekScores: Record<number, number> = {};
  if (raw.bestWeekScores && typeof raw.bestWeekScores === 'object') {
    for (const [k, v] of Object.entries(raw.bestWeekScores)) {
      const wk = Number(k);
      if (Number.isFinite(wk) && Number.isFinite(v)) {
        bestWeekScores[wk] = Math.max(0, Math.floor(v as number));
      }
    }
  }
  const seenExplanations = Array.isArray(raw.seenExplanations)
    ? raw.seenExplanations.filter((id): id is string => typeof id === 'string')
    : [];

  return {
    schemaVersion: 1,
    highestWeekUnlocked: highestWeek,
    totalScore,
    badges: Array.from(new Set(badges)),
    bestWeekScores,
    seenExplanations: Array.from(new Set(seenExplanations)),
    tutorialCompleted: Boolean(raw.tutorialCompleted),
  };
}

export async function saveProfile(profile: PlayerSaveData): Promise<void> {
  await saveState(SAVE_KEY, profile);
}

export function bindAutoSave(getProfile: () => PlayerSaveData): () => void {
  return registerAutoSave(() => ({ [SAVE_KEY]: getProfile() }), {
    intervalMs: 12000,
  });
}
