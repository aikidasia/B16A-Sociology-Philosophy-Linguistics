import type { BadgeId, CardRuntimeState, DocumentCard, WeekConfig, WeekResult } from './types';

export function evaluateBriefing(
  week: WeekConfig,
  states: Map<string, CardRuntimeState>,
  timeRemaining: number
): WeekResult {
  const byId = new Map<string, DocumentCard>(week.documents.map((d) => [d.id, d]));
  const folderCards: DocumentCard[] = [];
  const discardCards: DocumentCard[] = [];

  let redFlagsCorrect = 0;
  let redFlagsWrong = 0;

  for (const doc of week.documents) {
    const st = states.get(doc.id);
    if (!st) continue;
    if (st.location === 'folder') folderCards.push(doc);
    if (st.location === 'discard') discardCards.push(doc);
    if (st.redFlagged) {
      if (doc.isClickbait) redFlagsCorrect += 1;
      else redFlagsWrong += 1;
    }
  }

  const totalClickbait = week.documents.filter((d) => d.isClickbait).length;
  const clickbaitInFolder = folderCards.filter((d) => d.isClickbait).length;
  const clickbaitDiscarded = discardCards.filter((d) => d.isClickbait).length;
  const clickbaitFiltered = totalClickbait - clickbaitInFolder;

  const hasPrimary = folderCards.some((d) => d.category === 'primary');
  const hasWire = folderCards.some((d) => d.category === 'wire');
  const hasExpert = folderCards.some((d) => d.category === 'expert');
  const hasOpEdA = folderCards.some((d) => d.category === 'oped_a');
  const hasOpEdB = folderCards.some((d) => d.category === 'oped_b');

  // Clarity Score (0-100): factual backbone (Primary + Wire + Expert) minus clickbait penalties
  let clarity = 0;
  if (hasPrimary) clarity += 38;
  if (hasWire) clarity += 32;
  if (hasExpert) clarity += 30;
  clarity -= clickbaitInFolder * 28;
  clarity -= redFlagsWrong * 8;
  const clarityScore = Math.max(0, Math.min(100, clarity));

  // Intellectual Balance Score (0-100): pairing BOTH opposing op-eds alongside factual sources
  let balance = 0;
  if (hasOpEdA && hasOpEdB) {
    balance = 90;
    if (hasPrimary || hasWire) balance = 100;
  } else if (hasOpEdA || hasOpEdB) {
    balance = 45;
  } else if (folderCards.length > 0 && clickbaitInFolder === 0) {
    balance = 25;
  }
  balance -= clickbaitInFolder * 20;
  const balanceScore = Math.max(0, Math.min(100, balance));

  const triangulated =
    hasPrimary && hasWire && hasExpert && hasOpEdA && hasOpEdB && clickbaitInFolder === 0;

  const badgesEarned: BadgeId[] = [];
  if (clarityScore >= 85 && clickbaitInFolder === 0) {
    badgesEarned.push('clarity');
  }
  if (balanceScore >= 90 && hasOpEdA && hasOpEdB && clickbaitInFolder === 0) {
    badgesEarned.push('balance');
  }
  if (clickbaitInFolder === 0 && (redFlagsCorrect >= 2 || clickbaitDiscarded >= 2)) {
    badgesEarned.push('factchecker');
  }

  const timeBonus = folderCards.length >= 5 && clickbaitInFolder === 0 ? Math.round(timeRemaining * 2) : 0;
  const totalScore = Math.max(
    0,
    Math.round(
      clarityScore * 5 +
        balanceScore * 4 +
        redFlagsCorrect * 75 +
        clickbaitDiscarded * 40 +
        (triangulated ? 250 : 0) +
        timeBonus -
        redFlagsWrong * 40
    )
  );

  const feedbackItems: WeekResult['feedbackItems'] = [];
  for (const doc of folderCards) {
    feedbackItems.push({
      headline: doc.headline,
      categoryLabel: doc.categoryLabel,
      outcome: doc.isClickbait ? 'bad' : 'good',
      detail: doc.isClickbait
        ? `Clickbait slipped into the folder! ${doc.reviewNote}`
        : `Filed in briefing: ${doc.reviewNote}`,
    });
  }

  // Note any missing verified sources so players learn what would complete triangulation
  for (const doc of week.documents) {
    if (!doc.isClickbait && !folderCards.some((f) => f.id === doc.id)) {
      feedbackItems.push({
        headline: doc.headline,
        categoryLabel: doc.categoryLabel,
        outcome: 'warn',
        detail: `Left out of folder — adding this ${doc.categoryLabel} boosts triangulation.`,
      });
    }
  }

  // Keep reference to byId clean
  void byId;

  return {
    weekNumber: week.weekNumber,
    clarityScore,
    balanceScore,
    clickbaitFiltered,
    totalClickbait,
    redFlagsCorrect,
    redFlagsWrong,
    triangulated,
    totalScore,
    badgesEarned,
    feedbackItems,
  };
}
