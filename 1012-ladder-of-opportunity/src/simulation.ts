import {
  BASE_GENERATION_BUDGET,
  DOWNTURN_EVENT_GEN3,
  MAX_GENERATIONS,
  POLICY_PILLARS,
  TAX_BRACKETS,
} from './data';
import {
  DownturnChoice,
  NeighborhoodStats,
  PillarId,
  SimulationState,
  TaxBracketId,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function computeMobility(nb: NeighborhoodStats): number {
  const raw =
    0.12 * nb.talent +
    0.34 * nb.schoolFunding +
    0.27 * nb.transitAccess +
    0.27 * nb.mentorship;
  return clamp(Math.round(raw), 10, 98);
}

export function getTaxConfig(id: TaxBracketId) {
  return TAX_BRACKETS.find((t) => t.id === id) ?? TAX_BRACKETS[1];
}

export function createInitialState(): SimulationState {
  const nbA: NeighborhoodStats = {
    name: 'Oakridge Heights',
    studentName: 'Maya',
    talent: 92,
    schoolFunding: 78,
    transitAccess: 75,
    mentorship: 74,
    mobilityIndex: 78,
  };
  nbA.mobilityIndex = computeMobility(nbA);

  const nbB: NeighborhoodStats = {
    name: 'Cedar Creek',
    studentName: 'Leo',
    talent: 92,
    schoolFunding: 26,
    transitAccess: 22,
    mentorship: 22,
    mobilityIndex: 32,
  };
  nbB.mobilityIndex = computeMobility(nbB);

  const gap = Math.max(0, nbA.mobilityIndex - nbB.mobilityIndex);

  return {
    screen: 'title',
    generation: 1,
    maxGenerations: MAX_GENERATIONS,
    score: 0,
    budgetRemaining: BASE_GENERATION_BUDGET,
    budgetTotal: BASE_GENERATION_BUDGET,
    taxBracket: 'balanced',
    inDownturn: false,
    downturnResolved: false,
    allocations: { literacy: 0, transit: 0, broadband: 0, apprenticeship: 0 },
    cumulativeInvested: { literacy: 0, transit: 0, broadband: 0, apprenticeship: 0 },
    neighborhoodA: nbA,
    neighborhoodB: nbB,
    history: [
      {
        generation: 1,
        mobilityA: nbA.mobilityIndex,
        mobilityB: nbB.mobilityIndex,
        gap,
        taxBracket: 'balanced',
        downturnOccurred: false,
      },
    ],
    seenExplanations: {},
    lastDecisionNote: '',
  };
}

export class CivicSimulation {
  public state: SimulationState;

  constructor() {
    this.state = createInitialState();
  }

  public reset(startPlaying = false): void {
    this.state = createInitialState();
    if (startPlaying) {
      this.state.screen = 'playing';
    }
  }

  public start(): void {
    if (this.state.screen === 'title') {
      this.state.screen = 'playing';
    }
  }

  public getGap(): number {
    return Math.max(
      0,
      this.state.neighborhoodA.mobilityIndex - this.state.neighborhoodB.mobilityIndex
    );
  }

  public getSpentBudget(): number {
    let spent = 0;
    for (const pillar of POLICY_PILLARS) {
      spent += this.state.allocations[pillar.id] * pillar.costPerLevel;
    }
    return spent;
  }

  public canAdjustPillar(id: PillarId, delta: number): boolean {
    if (this.state.screen !== 'playing') return false;
    const pillar = POLICY_PILLARS.find((p) => p.id === id);
    if (!pillar) return false;
    if (this.state.generation < pillar.unlockGen) return false;

    const current = this.state.allocations[id];
    const next = current + delta;
    if (next < 0 || next > pillar.maxLevelPerGen) return false;
    if (delta > 0 && this.state.budgetRemaining < pillar.costPerLevel * delta) return false;
    return true;
  }

  public adjustPillar(id: PillarId, delta: number): boolean {
    if (!this.canAdjustPillar(id, delta)) return false;
    const pillar = POLICY_PILLARS.find((p) => p.id === id)!;
    this.state.allocations[id] += delta;
    this.state.budgetRemaining = this.state.budgetTotal - this.getSpentBudget();
    return true;
  }

  public setTaxBracket(id: TaxBracketId): boolean {
    if (this.state.screen !== 'playing') return false;
    if (this.state.taxBracket === id) return false;

    const prevTax = getTaxConfig(this.state.taxBracket);
    const nextTax = getTaxConfig(id);
    const deltaRevenue = nextTax.revenueDelta - prevTax.revenueDelta;

    const newTotal = Math.max(4, this.state.budgetTotal + deltaRevenue);
    const spent = this.getSpentBudget();

    this.state.taxBracket = id;
    this.state.budgetTotal = newTotal;

    // If lowering taxes dropped total below current spend, trim allocations cleanly
    if (spent > newTotal) {
      let over = spent - newTotal;
      for (let i = POLICY_PILLARS.length - 1; i >= 0 && over > 0; i--) {
        const p = POLICY_PILLARS[i];
        while (this.state.allocations[p.id] > 0 && over > 0) {
          this.state.allocations[p.id] -= 1;
          over -= p.costPerLevel;
        }
      }
    }

    this.state.budgetRemaining = Math.max(0, this.state.budgetTotal - this.getSpentBudget());
    return true;
  }

  public applyDownturnChoice(choice: DownturnChoice): void {
    const b = this.state.neighborhoodB;
    const a = this.state.neighborhoodA;

    b.schoolFunding = clamp(Math.round(b.schoolFunding + choice.schoolDelta), 12, 98);
    b.transitAccess = clamp(Math.round(b.transitAccess + choice.transitDelta), 12, 98);
    b.mentorship = clamp(Math.round(b.mentorship + choice.mentorDelta), 12, 98);
    b.mobilityIndex = computeMobility(b);

    // Oakridge has more private cushion, so downturn impact is gentler
    a.schoolFunding = clamp(Math.round(a.schoolFunding + Math.round(choice.schoolDelta * 0.35)), 40, 98);
    a.mobilityIndex = computeMobility(a);

    if (choice.taxShift) {
      this.state.taxBracket = choice.taxShift;
    }

    this.state.budgetTotal = Math.max(
      6,
      this.state.budgetTotal + choice.budgetDelta
    );
    this.state.budgetRemaining = Math.max(0, this.state.budgetTotal - this.getSpentBudget());
    this.state.downturnResolved = true;
    this.state.lastDecisionNote = choice.civicLesson;

    // Update latest history point to reflect immediate downturn adjustment
    const last = this.state.history[this.state.history.length - 1];
    if (last && last.generation === this.state.generation) {
      last.mobilityA = a.mobilityIndex;
      last.mobilityB = b.mobilityIndex;
      last.gap = this.getGap();
    }
  }

  public getProjectedNextGen(): { mobilityA: number; mobilityB: number; gap: number } {
    const { nextA, nextB } = this.computeNextNeighborhoods();
    return {
      mobilityA: nextA.mobilityIndex,
      mobilityB: nextB.mobilityIndex,
      gap: Math.max(0, nextA.mobilityIndex - nextB.mobilityIndex),
    };
  }

  private computeNextNeighborhoods(): { nextA: NeighborhoodStats; nextB: NeighborhoodStats } {
    const s = this.state;
    const tax = getTaxConfig(s.taxBracket);
    const alloc = s.allocations;

    // Neighborhood A (Oakridge): steady compounding advantage + small tax growth effect
    const nextA: NeighborhoodStats = {
      ...s.neighborhoodA,
      schoolFunding: clamp(Math.round(s.neighborhoodA.schoolFunding + 2.2 + tax.growthModifier * 0.4), 40, 96),
      transitAccess: clamp(Math.round(s.neighborhoodA.transitAccess + 1.8 + alloc.transit * 0.6), 40, 96),
      mentorship: clamp(Math.round(s.neighborhoodA.mentorship + 2.5 + tax.growthModifier * 0.7), 40, 97),
      mobilityIndex: 0,
    };
    nextA.mobilityIndex = computeMobility(nextA);

    // Compounding bonus from earlier investments in Cedar Creek
    const literacyCompound = Math.min(6, s.cumulativeInvested.literacy * 1.1);
    const socialCapitalCompound = Math.min(6, (s.cumulativeInvested.apprenticeship + s.cumulativeInvested.broadband) * 0.85);

    const schoolGain =
      alloc.literacy * 5.4 +
      alloc.broadband * 2.4 +
      literacyCompound * 0.55 -
      (s.inDownturn ? 1.5 : 0);

    const transitGain =
      alloc.transit * 6.0 +
      alloc.broadband * 1.0 -
      (s.inDownturn ? 1.0 : 0);

    const mentorGain =
      alloc.apprenticeship * 6.6 +
      alloc.broadband * 3.2 +
      alloc.literacy * 1.2 +
      socialCapitalCompound * 0.5 +
      tax.growthModifier * 0.6;

    const nextB: NeighborhoodStats = {
      ...s.neighborhoodB,
      schoolFunding: clamp(Math.round(s.neighborhoodB.schoolFunding + schoolGain), 14, 96),
      transitAccess: clamp(Math.round(s.neighborhoodB.transitAccess + transitGain), 14, 96),
      mentorship: clamp(Math.round(s.neighborhoodB.mentorship + mentorGain), 14, 96),
      mobilityIndex: 0,
    };
    nextB.mobilityIndex = computeMobility(nextB);

    return { nextA, nextB };
  }

  public advanceGeneration(): {
    completed: boolean;
    triggeredDownturn: boolean;
    gapClosedDelta: number;
  } {
    if (this.state.screen !== 'playing') {
      return { completed: false, triggeredDownturn: false, gapClosedDelta: 0 };
    }

    const prevGap = this.getGap();
    const { nextA, nextB } = this.computeNextNeighborhoods();

    // Record cumulative investments
    for (const pillar of POLICY_PILLARS) {
      this.state.cumulativeInvested[pillar.id] += this.state.allocations[pillar.id];
    }

    this.state.neighborhoodA = nextA;
    this.state.neighborhoodB = nextB;
    this.state.generation += 1;

    const newGap = this.getGap();
    const gapClosedDelta = prevGap - newGap;

    // Score rewards closing the gap AND raising overall mobility
    const genPoints = Math.max(
      10,
      Math.round((46 - newGap) * 12 + nextB.mobilityIndex * 4 + Math.max(0, gapClosedDelta) * 15)
    );
    this.state.score += genPoints;

    const isDownturnGen = this.state.generation === DOWNTURN_EVENT_GEN3.generation;
    this.state.inDownturn = isDownturnGen;
    this.state.downturnResolved = !isDownturnGen;

    this.state.history.push({
      generation: this.state.generation,
      mobilityA: nextA.mobilityIndex,
      mobilityB: nextB.mobilityIndex,
      gap: newGap,
      taxBracket: this.state.taxBracket,
      downturnOccurred: isDownturnGen,
    });

    // Reset allocations for the new generation
    this.state.allocations = { literacy: 0, transit: 0, broadband: 0, apprenticeship: 0 };

    if (this.state.generation >= this.state.maxGenerations) {
      this.state.screen = 'gameover';
      this.state.budgetTotal = 0;
      this.state.budgetRemaining = 0;
      return { completed: true, triggeredDownturn: false, gapClosedDelta };
    }

    const tax = getTaxConfig(this.state.taxBracket);
    const downturnPenalty = isDownturnGen ? DOWNTURN_EVENT_GEN3.revenueDrop : 0;
    this.state.budgetTotal = Math.max(
      4,
      BASE_GENERATION_BUDGET + tax.revenueDelta - downturnPenalty
    );
    this.state.budgetRemaining = this.state.budgetTotal;

    return {
      completed: false,
      triggeredDownturn: isDownturnGen,
      gapClosedDelta,
    };
  }
}
