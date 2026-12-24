import { CITIZEN_ARCHETYPES, getPolicyById } from './data';
import {
  CitizenArchetype,
  CitizenOutcome,
  ConstitutionMetrics,
  EconomicShock,
  MentorVerdict,
  PillarId,
  PolicySelection,
} from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function evaluateCitizen(
  archetype: CitizenArchetype,
  policies: PolicySelection,
  shock: EconomicShock,
): CitizenOutcome {
  // 1. Education Access (0-100)
  let edu = 55;
  if (archetype.wealth === 'Wealthy') edu += 30;
  else if (archetype.wealth === 'Middle-Class') edu += 12;
  else edu -= 14;

  if (archetype.location === 'Rural') edu -= 14;
  else if (archetype.location === 'Urban') edu += 4;

  if (archetype.health === 'Mobility Disability') edu -= 10;

  if (policies.schools === 'school_local') {
    if (archetype.wealth === 'Wealthy') edu += 10;
    else if (archetype.wealth === 'Low-Income' || archetype.location === 'Rural') edu -= 12;
  } else if (policies.schools === 'school_equalized') {
    edu += archetype.wealth === 'Low-Income' || archetype.location === 'Rural' ? 20 : 8;
  } else if (policies.schools === 'school_grants') {
    edu += archetype.wealth === 'Low-Income' || archetype.location === 'Rural' ? 32 : 12;
  }

  if (policies.accessibility === 'access_ada') {
    if (archetype.location === 'Rural' || archetype.health === 'Mobility Disability') edu += 10;
  } else if (policies.accessibility === 'access_universal') {
    if (archetype.location === 'Rural' || archetype.health === 'Mobility Disability') edu += 16;
  }

  // 2. Healthcare Security (0-100)
  let health = 60;
  if (archetype.wealth === 'Wealthy') health += 24;
  else if (archetype.wealth === 'Middle-Class') health += 6;
  else health -= 16;

  if (archetype.health === 'Chronic Condition') health -= 26;
  else if (archetype.health === 'Mobility Disability') health -= 16;

  if (archetype.location === 'Rural') health -= 8;

  if (policies.healthcare === 'health_private') {
    if (archetype.wealth === 'Wealthy') health += 8;
    else if (archetype.health !== 'Healthy') health -= 14;
  } else if (policies.healthcare === 'health_floor') {
    health += archetype.wealth === 'Low-Income' ? 22 : 12;
    if (archetype.health !== 'Healthy') health += 12;
  } else if (policies.healthcare === 'health_universal') {
    health += 28;
    if (archetype.health !== 'Healthy') health += 20;
  }

  if (policies.accessibility === 'access_ada') {
    if (archetype.health === 'Mobility Disability' || archetype.location === 'Rural') health += 8;
  } else if (policies.accessibility === 'access_universal') {
    if (archetype.health === 'Mobility Disability' || archetype.location === 'Rural') health += 16;
  }

  // Apply shock penalties to health (mitigated by Universal Care / Full Inclusion)
  if (archetype.health === 'Chronic Condition' && shock.healthPenaltyChronic > 0) {
    const mitigation = policies.healthcare === 'health_universal' ? 0.75 : policies.healthcare === 'health_floor' ? 0.35 : 0;
    health -= shock.healthPenaltyChronic * (1 - mitigation);
  }
  if (archetype.health === 'Mobility Disability' && shock.accessPenaltyDisability > 0) {
    const mitigation = policies.accessibility === 'access_universal' ? 0.8 : policies.accessibility === 'access_ada' ? 0.45 : 0;
    health -= shock.accessPenaltyDisability * (1 - mitigation);
  }

  // 3. Financial Security (0-100)
  let fin = 54;
  if (archetype.wealth === 'Wealthy') fin += 36;
  else if (archetype.wealth === 'Middle-Class') fin += 12;
  else fin -= 18;

  if (archetype.location === 'Rural') fin -= 6;
  if (archetype.health === 'Mobility Disability') fin -= 10;
  if (archetype.health === 'Chronic Condition') fin -= 8;

  if (policies.taxes === 'tax_flat') {
    if (archetype.wealth === 'Wealthy') fin += 6;
    else if (archetype.wealth === 'Low-Income') fin -= 8;
  } else if (policies.taxes === 'tax_progressive') {
    if (archetype.wealth === 'Wealthy') fin -= 5;
    else if (archetype.wealth === 'Low-Income') fin += 12;
    else fin += 4;
  } else if (policies.taxes === 'tax_wealth_share') {
    if (archetype.wealth === 'Wealthy') fin -= 12;
    else if (archetype.wealth === 'Low-Income') fin += 16;
    else fin += 6;
  }

  if (policies.healthcare === 'health_floor') {
    fin += archetype.wealth === 'Low-Income' ? 14 : 6;
  } else if (policies.healthcare === 'health_universal') {
    fin += archetype.wealth === 'Low-Income' ? 24 : 12;
  }

  if (policies.schools === 'school_equalized') fin += 5;
  else if (policies.schools === 'school_grants') fin += archetype.wealth === 'Low-Income' ? 12 : 6;

  if (policies.accessibility === 'access_ada') {
    if (archetype.health === 'Mobility Disability' || archetype.location === 'Rural') fin += 10;
  } else if (policies.accessibility === 'access_universal') {
    if (archetype.health === 'Mobility Disability' || archetype.location === 'Rural') fin += 20;
  }

  // Apply economic shock penalties to finances
  if (archetype.wealth === 'Low-Income' && shock.financialPenaltyLowIncome > 0) {
    const mitigation =
      (policies.healthcare === 'health_universal' ? 0.5 : policies.healthcare === 'health_floor' ? 0.25 : 0) +
      (policies.schools === 'school_grants' ? 0.3 : policies.schools === 'school_equalized' ? 0.12 : 0);
    fin -= shock.financialPenaltyLowIncome * (1 - Math.min(0.85, mitigation));
  }
  if (archetype.location === 'Rural' && shock.financialPenaltyRural > 0) {
    const mitigation =
      (policies.accessibility === 'access_universal' ? 0.5 : policies.accessibility === 'access_ada' ? 0.28 : 0) +
      (policies.schools === 'school_grants' ? 0.25 : 0);
    fin -= shock.financialPenaltyRural * (1 - Math.min(0.85, mitigation));
  }

  const education = clamp(edu, 10, 100);
  const healthcare = clamp(health, 10, 100);
  const financial = clamp(fin, 10, 100);
  const wellbeing = clamp(education * 0.3 + healthcare * 0.35 + financial * 0.35, 10, 100);

  const status: CitizenOutcome['status'] =
    wellbeing >= 75 ? 'thriving' : wellbeing >= 60 ? 'decent' : 'struggling';

  const reason = buildCitizenReason(archetype, { education, healthcare, financial, wellbeing }, policies, shock);

  return {
    archetype,
    education,
    healthcare,
    financial,
    wellbeing,
    status,
    reason,
  };
}

function buildCitizenReason(
  archetype: CitizenArchetype,
  scores: { education: number; healthcare: number; financial: number; wellbeing: number },
  policies: PolicySelection,
  shock: EconomicShock,
): string {
  if (scores.wellbeing >= 75) {
    if (archetype.wealth === 'Low-Income' || archetype.health !== 'Healthy') {
      return `Strong shared institutions lifted ${archetype.name} into a thriving, dignified life despite tough starting odds.`;
    }
    return `${archetype.name} thrives with reliable schools, healthcare, and economic opportunity.`;
  }

  if (scores.wellbeing >= 60) {
    if (shock.roundNumber > 1) {
      return `Your safety nets helped ${archetype.name} weather ${shock.shortName} and stay above the Decent Life floor.`;
    }
    return `${archetype.name} has a decent, stable life, though extra support could open even more doors.`;
  }

  // Struggling — identify clearest bottleneck
  const minVal = Math.min(scores.education, scores.healthcare, scores.financial);
  if (minVal === scores.healthcare && policies.healthcare === 'health_private') {
    return `Private-only healthcare left ${archetype.name} facing steep medical costs they couldn't cover alone.`;
  }
  if (minVal === scores.education && policies.schools === 'school_local') {
    return `Local-only school funding left ${archetype.name}'s community short on teachers, books, and opportunity.`;
  }
  if ((archetype.health === 'Mobility Disability' || archetype.location === 'Rural') && policies.accessibility === 'access_standard') {
    return `Without accessibility ramps or rural transit, ${archetype.name} was cut off from nearby clinics and jobs.`;
  }
  if (shock.roundNumber > 1) {
    return `${shock.shortName} hit ${archetype.name}'s household hard because the safety net wasn't strong enough to cushion the shock.`;
  }
  return `High everyday costs and thin public support pushed ${archetype.name} below the Decent Life threshold of 60.`;
}

export function evaluateConstitution(
  policies: PolicySelection,
  shock: EconomicShock,
): ConstitutionMetrics {
  const taxP = getPolicyById(policies.taxes);
  const schP = getPolicyById(policies.schools);
  const hltP = getPolicyById(policies.healthcare);
  const accP = getPolicyById(policies.accessibility);

  const budgetBalance =
    taxP.budgetDelta + schP.budgetDelta + hltP.budgetDelta + accP.budgetDelta - shock.budgetPressure;

  const outcomes = CITIZEN_ARCHETYPES.map((a) => evaluateCitizen(a, policies, shock));
  const projectedFloor = Math.min(...outcomes.map((o) => o.wellbeing));
  const avgWellbeing = outcomes.reduce((sum, o) => sum + o.wellbeing, 0) / outcomes.length;

  const rawFairness = 46 + taxP.fairnessImpact + schP.fairnessImpact + hltP.fairnessImpact + accP.fairnessImpact;
  const fairnessIndex = clamp((rawFairness * 0.4 + projectedFloor * 0.6), 10, 100);

  const rawProsperity =
    45 + taxP.prosperityImpact + schP.prosperityImpact + hltP.prosperityImpact + accP.prosperityImpact - (budgetBalance < 0 ? Math.abs(budgetBalance) * 1.4 : 0);
  const prosperityIndex = clamp((rawProsperity * 0.45 + avgWellbeing * 0.55), 10, 100);

  // Scale tilt: 0 = balanced justice; negative = tilted toward inequality/privilege; positive = budget strain
  let scaleTilt = 0;
  if (budgetBalance < 0) {
    scaleTilt = Math.min(1, 0.25 + Math.abs(budgetBalance) / 45);
  } else {
    // Compare floor to target 60: if floor < 60, tilt negative (unfair)
    const floorGap = (64 - projectedFloor) / 38;
    scaleTilt = Math.max(-1, Math.min(0.35, -floorGap));
  }

  return {
    budgetBalance,
    fairnessIndex,
    prosperityIndex,
    scaleTilt,
    projectedFloor,
  };
}

export function generateMentorFeedback(
  outcomes: CitizenOutcome[],
  policies: PolicySelection,
  shock: EconomicShock,
  budgetBalance: number,
): MentorVerdict {
  const sorted = [...outcomes].sort((a, b) => a.wellbeing - b.wellbeing);
  const leastAdvantaged = sorted[0];
  const avgWellbeing = Math.round(
    outcomes.reduce((sum, o) => sum + o.wellbeing, 0) / Math.max(1, outcomes.length),
  );

  const passed =
    budgetBalance >= 0 &&
    leastAdvantaged.wellbeing >= shock.minFloorTarget &&
    avgWellbeing >= shock.minAvgTarget;

  if (passed) {
    return {
      passed: true,
      headline: `Constitution Approved — ${shock.shortName} Passed!`,
      message: `Remarkable work behind the Veil! Even the least-advantaged citizen (${leastAdvantaged.archetype.name}, ${leastAdvantaged.archetype.shortTag}) reached a Wellbeing of ${leastAdvantaged.wellbeing}, while society averaged ${avgWellbeing} with a sustainable budget of +${budgetBalance}. Anyone could safely enter this society without knowing their seat.`,
      leastAdvantaged,
      avgWellbeing,
      budgetBalance,
    };
  }

  // Diagnostic coaching for failures
  if (budgetBalance < 0) {
    return {
      passed: false,
      headline: 'Budget Deficit Detected',
      message: `Your heart is in the right place, but your society is spending ${Math.abs(budgetBalance)} more than its taxes collect! In real life, an unbalanced budget forces sudden cuts. Try switching to Progressive Tax or Fair-Share Wealth Fund, or trim one program so Budget Balance stays at 0 or higher.`,
      focusPillar: 'taxes',
      leastAdvantaged,
      avgWellbeing,
      budgetBalance,
    };
  }

  const c = leastAdvantaged.archetype;
  let focusPillar: PillarId = 'healthcare';
  let specificAdvice = '';

  if (policies.healthcare === 'health_private' || (c.health === 'Chronic Condition' && policies.healthcare !== 'health_universal')) {
    focusPillar = 'healthcare';
    specificAdvice = `Notice how ${c.name} (${c.shortTag}) scored ${leastAdvantaged.wellbeing} when medical bills or shocks hit without a strong Safety Net. Upgrading Healthcare & Safety Net protects citizens who face illness or sudden layoffs.`;
  } else if ((c.health === 'Mobility Disability' || c.location === 'Rural') && policies.accessibility === 'access_standard') {
    focusPillar = 'accessibility';
    specificAdvice = `Notice how ${c.name} (${c.shortTag}) struggled at ${leastAdvantaged.wellbeing} under Standard City Roads. Behind the Veil, you might be born in a rural town or use a wheelchair—adding Access Ramps & Rural Broadband or Full Inclusion lifts that floor!`;
  } else if (policies.schools === 'school_local') {
    focusPillar = 'schools';
    specificAdvice = `Notice how ${c.name} (${c.shortTag}) fell behind at ${leastAdvantaged.wellbeing} under Local-Only school funding. Equalizing school funds ensures a child's zip code never traps their future.`;
  } else if (policies.taxes === 'tax_flat') {
    focusPillar = 'taxes';
    specificAdvice = `A Flat Tax takes a painful bite out of low-income families like ${c.name}'s (${leastAdvantaged.wellbeing}) and limits public funds. Switching to a Progressive Tax or Fair-Share Wealth Fund lets you protect the least-advantaged.`;
  } else {
    focusPillar = 'healthcare';
    specificAdvice = `${c.name} (${c.shortTag}) landed at ${leastAdvantaged.wellbeing}, just shy of the Decent Life goal (${shock.minFloorTarget}). Try pairing Progressive or Fair-Share taxes with stronger Safety Net or Inclusion policies to raise the floor.`;
  }

  return {
    passed: false,
    headline: `Fairness Gap Found — Floor is ${leastAdvantaged.wellbeing} (Goal: ${shock.minFloorTarget}+)`,
    message: specificAdvice,
    focusPillar,
    leastAdvantaged,
    avgWellbeing,
    budgetBalance,
  };
}
