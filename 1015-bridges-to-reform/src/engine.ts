import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  CAMPAIGNS,
  CONCEPT_EXPLAINERS,
  ROADBLOCK_EVENTS,
  SIGNATURE_GOAL,
  STRATEGY_DECK,
  TESTIMONY_OPTIONS,
  TOTAL_QUARTERS,
} from './data';
import { civicAudio } from './audio';
import type {
  CampaignId,
  CivicGameState,
  FloatingCallout,
  QuarterRecord,
  SavedProfile,
  StrategyCardInstance,
} from './types';

const DEFAULT_PROFILE: SavedProfile = {
  bestScore: 0,
  victories: 0,
  completedCampaigns: [],
  tutorialCompleted: false,
};

const STORAGE_KEY = 'bridges_to_reform_profile_v1';

// Deterministic quarters when roadblocks strike (Y1 Q3, Y2 Q2, Y3 Q1, Y3 Q4, Y4 Q3)
const ROADBLOCK_QUARTERS = [2, 5, 8, 11, 14];

export interface EngineEvents {
  stateChanged: (state: CivicGameState) => void;
  cardPlayedFX: (payload: { quarterIndex: number; color: string; bridgeBuilt: boolean }) => void;
  roadblockFX: (payload: { quarterIndex: number }) => void;
  victoryFX: () => void;
}

export class CivicGameEngine extends EventEmitter<EngineEvents> {
  public state: CivicGameState;
  public profile: SavedProfile = { ...DEFAULT_PROFILE };
  public callouts: FloatingCallout[] = [];
  private nextInstanceId = 1;
  private nextCalloutId = 1;
  private deckCursor = 0;
  private roadblockCursor = 0;
  private paused = false;

  constructor() {
    super();
    this.state = this.createInitialState('clean_air', 'title');
    void this.hydrateProfile();
  }

  private async hydrateProfile(): Promise<void> {
    try {
      const loaded = await loadState<SavedProfile>(STORAGE_KEY, DEFAULT_PROFILE);
      if (loaded && typeof loaded === 'object') {
        this.profile = {
          ...DEFAULT_PROFILE,
          ...loaded,
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          victories: Number.isFinite(loaded.victories) ? loaded.victories : 0,
          completedCampaigns: Array.isArray(loaded.completedCampaigns)
            ? loaded.completedCampaigns
            : [],
          tutorialCompleted: Boolean(loaded.tutorialCompleted),
        };
        this.emit('stateChanged', this.state);
      }
    } catch {
      // Fallback to default profile
    }
  }

  private async persistProfile(): Promise<void> {
    try {
      await saveState(STORAGE_KEY, this.profile);
    } catch {
      // Ignore transient storage failures
    }
  }

  private createInitialState(campaignId: CampaignId, screen: 'title' | 'playing'): CivicGameState {
    const campaign = CAMPAIGNS[campaignId];
    const history: QuarterRecord[] = Array.from({ length: TOTAL_QUARTERS }, (_, idx) => ({
      index: idx,
      year: Math.floor(idx / 4) + 1,
      quarter: (idx % 4) + 1,
      cardsPlayed: [],
      bannerColor: '#1b3049',
    }));

    return {
      screen,
      campaignId,
      quarterIndex: 0,
      year: 1,
      quarter: 1,
      tp: 3,
      maxTp: 5,
      momentum: 55,
      signatures: 0,
      signatureGoal: SIGNATURE_GOAL,
      groups: campaign.groups.map((g) => ({ ...g, connected: false })),
      bridgesCount: 0,
      hand: [],
      history,
      activeRoadblock: null,
      pendingExplainer: null,
      seenExplainers: [],
      tutorialStep: 0,
      hearing: {
        active: false,
        phase: 'testimony',
        seats: [],
        ayes: 0,
      },
      lastLog: `Year 1 · Q1: Begin organizing for the ${campaign.billName}.`,
      score: 0,
      victory: false,
      endReason: '',
      roadblocksOvercome: 0,
      cardsPlayedTotal: 0,
      selectedQuarterInspect: null,
    };
  }

  public selectCampaign(campaignId: CampaignId): void {
    this.state.campaignId = campaignId;
    const campaign = CAMPAIGNS[campaignId];
    this.state.groups = campaign.groups.map((g) => ({ ...g, connected: false }));
    civicAudio.playClick();
    this.emit('stateChanged', this.state);
  }

  public startNewCampaign(campaignId?: CampaignId, forceTutorial = false): void {
    const chosen = campaignId ?? this.state.campaignId;
    this.deckCursor = 0;
    this.roadblockCursor = 0;
    this.callouts = [];
    this.state = this.createInitialState(chosen, 'playing');

    // First turn hand always gives a great mix: 1-cost Grassroots, 2-cost Coalition Bridge, 2-cost Legal Petition
    this.state.hand = [
      this.makeCardInstance(STRATEGY_DECK[0]), // Volunteer Drive (1 TP)
      this.makeCardInstance(STRATEGY_DECK[2]), // Build Coalition Bridge (2 TP)
      this.makeCardInstance(STRATEGY_DECK[1]), // Verified Ballot Petition (2 TP)
    ];
    this.deckCursor = 3;

    if (forceTutorial || !this.profile.tutorialCompleted) {
      this.state.tutorialStep = 1;
    }

    void civicAudio.unlockAndStartBgm();
    civicAudio.playAdvanceQuarter();
    this.emit('stateChanged', this.state);
  }

  public returnToTitle(): void {
    this.state = this.createInitialState(this.state.campaignId, 'title');
    civicAudio.playClick();
    this.emit('stateChanged', this.state);
  }

  public restartTutorial(): void {
    this.state.tutorialStep = 1;
    civicAudio.playClick();
    this.emit('stateChanged', this.state);
  }

  public advanceTutorial(): void {
    if (this.state.tutorialStep <= 0) return;
    civicAudio.playClick();
    if (this.state.tutorialStep >= 4) {
      this.completeTutorial();
    } else {
      this.state.tutorialStep += 1;
      this.emit('stateChanged', this.state);
    }
  }

  public skipTutorial(): void {
    civicAudio.playClick();
    this.completeTutorial();
  }

  private completeTutorial(): void {
    this.state.tutorialStep = 0;
    if (!this.profile.tutorialCompleted) {
      this.profile.tutorialCompleted = true;
      void this.persistProfile();
    }
    this.emit('stateChanged', this.state);
  }

  private makeCardInstance(def: (typeof STRATEGY_DECK)[number]): StrategyCardInstance {
    return {
      ...def,
      instanceId: `card_${this.nextInstanceId++}`,
      playedThisTurn: false,
    };
  }

  private drawHand(): StrategyCardInstance[] {
    const hand: StrategyCardInstance[] = [];
    const available = STRATEGY_DECK.filter(
      (c) => !c.buildsBridge || this.state.bridgesCount < this.state.groups.length
    );
    for (let i = 0; i < 3; i++) {
      const def = available[(this.deckCursor + i) % available.length];
      hand.push(this.makeCardInstance(def));
    }
    this.deckCursor = (this.deckCursor + 3) % available.length;
    return hand;
  }

  public getSignatureMultiplier(): number {
    // +25% per Coalition Bridge, +15% bonus if Momentum >= 70%
    const bridgeMult = 1 + this.state.bridgesCount * 0.25;
    const momentumBonus = this.state.momentum >= 70 ? 0.15 : 0;
    return bridgeMult + momentumBonus;
  }

  public playCard(instanceId: string): boolean {
    if (this.state.screen !== 'playing' || this.state.activeRoadblock || this.state.hearing.active) {
      return false;
    }
    const card = this.state.hand.find((c) => c.instanceId === instanceId);
    if (!card || card.playedThisTurn || this.state.tp < card.cost) {
      return false;
    }

    void civicAudio.unlockAndStartBgm();

    this.state.tp -= card.cost;
    card.playedThisTurn = true;
    this.state.cardsPlayedTotal += 1;

    const sigGain = Math.round(card.signatures * this.getSignatureMultiplier());
    this.state.signatures += sigGain;
    this.state.momentum = Math.max(0, Math.min(100, this.state.momentum + card.momentum));

    let bridgeBuilt = false;
    let connectedGroupName = '';
    if (card.buildsBridge) {
      const nextGroup = this.state.groups.find((g) => !g.connected);
      if (nextGroup) {
        nextGroup.connected = true;
        this.state.bridgesCount = this.state.groups.filter((g) => g.connected).length;
        bridgeBuilt = true;
        connectedGroupName = nextGroup.name;
      }
    }

    const qRec = this.state.history[this.state.quarterIndex];
    qRec.cardsPlayed.push(card.title);
    const colorMap: Record<string, string> = {
      grassroots: '#c44933',
      petition: '#1b3049',
      coalition: '#2d6a4f',
      education: '#d9a234',
    };
    const bannerColor = colorMap[card.category] ?? '#1b3049';
    qRec.bannerColor = bannerColor;

    this.addCallout(`+${sigGain} Signatures`, '#2d6a4f', this.state.quarterIndex);
    if (card.momentum > 0) {
      this.addCallout(`+${card.momentum}% Momentum`, '#b87d14', this.state.quarterIndex);
    }
    if (bridgeBuilt) {
      this.addCallout(`Bridge: ${connectedGroupName}!`, '#1b3049', this.state.quarterIndex);
      civicAudio.playBridgeBuilt();
    } else {
      civicAudio.playCard();
    }

    this.state.lastLog = bridgeBuilt
      ? `Played ${card.title}: +${sigGain} signatures & forged a Coalition Bridge with ${connectedGroupName}!`
      : `Played ${card.title}: +${sigGain} signatures, +${card.momentum}% Momentum.`;

    // Advance tutorial automatically if player was on Step 3 (Play your first card)
    if (this.state.tutorialStep === 3) {
      this.state.tutorialStep = 4;
    }

    // Contextual explainers
    if (bridgeBuilt && !this.state.seenExplainers.includes('coalition_bridge')) {
      this.triggerExplainer('coalition_bridge');
    } else if (
      this.state.signatures >= this.state.signatureGoal &&
      !this.state.seenExplainers.includes('vote_ready')
    ) {
      this.triggerExplainer('vote_ready');
    }

    this.updateScore();
    this.emit('cardPlayedFX', {
      quarterIndex: this.state.quarterIndex,
      color: bannerColor,
      bridgeBuilt,
    });
    this.emit('stateChanged', this.state);
    return true;
  }

  public advanceQuarter(): void {
    if (this.state.screen !== 'playing' || this.state.activeRoadblock || this.state.hearing.active) {
      return;
    }

    void civicAudio.unlockAndStartBgm();

    if (this.state.tutorialStep === 4) {
      this.completeTutorial();
    }

    // Check if Year 5 Q4 just ended
    if (this.state.quarterIndex >= TOTAL_QUARTERS - 1) {
      if (this.state.signatures >= this.state.signatureGoal) {
        // Automatically enter final Legislative Hearing on the final quarter deadline!
        this.openLegislativeHearing();
      } else {
        this.finishGame(
          false,
          'Year 5 ended before the movement reached 1,000 verified Ballot Signatures.'
        );
      }
      return;
    }

    this.state.quarterIndex += 1;
    this.state.year = Math.floor(this.state.quarterIndex / 4) + 1;
    this.state.quarter = (this.state.quarterIndex % 4) + 1;

    // Gentle natural momentum decay each quarter (-4%, reduced to -2% with 3+ bridges)
    const decay = this.state.bridgesCount >= 3 ? 2 : 4;
    this.state.momentum = Math.max(0, this.state.momentum - decay);

    if (this.state.momentum <= 0) {
      this.finishGame(false, 'Movement Momentum dropped to 0% and grassroots outreach stalled.');
      return;
    }

    // Refresh Tactical Points (carry up to 1 unspent TP, +3 base, +1 bonus at 3+ bridges)
    const tpGain = 3 + (this.state.bridgesCount >= 3 ? 1 : 0);
    this.state.tp = Math.min(this.state.maxTp, Math.min(this.state.tp, 1) + tpGain);
    this.state.hand = this.drawHand();

    // Check if a Legal Roadblock / City Ordinance strikes this quarter
    if (ROADBLOCK_QUARTERS.includes(this.state.quarterIndex)) {
      const event = ROADBLOCK_EVENTS[this.roadblockCursor % ROADBLOCK_EVENTS.length];
      this.roadblockCursor += 1;
      this.state.activeRoadblock = event;
      this.state.history[this.state.quarterIndex].roadblockTitle = event.title;
      this.state.lastLog = `Year ${this.state.year} · Q${this.state.quarter}: Alert — ${event.title}!`;
      civicAudio.playRoadblockAlert();

      if (!this.state.seenExplainers.includes('roadblock_intro')) {
        this.triggerExplainer('roadblock_intro');
      }

      this.emit('roadblockFX', { quarterIndex: this.state.quarterIndex });
    } else {
      this.state.lastLog = `Year ${this.state.year} · Q${this.state.quarter}: Refreshed to ${this.state.tp} Tactical Points.`;
      civicAudio.playAdvanceQuarter();
    }

    this.updateScore();
    this.emit('stateChanged', this.state);
  }

  public resolveRoadblock(choiceId: string): boolean {
    const rb = this.state.activeRoadblock;
    if (!rb) return false;
    const choice = rb.choices.find((c) => c.id === choiceId);
    if (!choice || this.state.tp < choice.cost) return false;

    this.state.tp -= choice.cost;
    this.state.momentum = Math.max(0, Math.min(100, this.state.momentum + choice.momentumDelta));
    this.state.signatures = Math.max(0, this.state.signatures + choice.signaturesDelta);

    const qRec = this.state.history[this.state.quarterIndex];
    qRec.roadblockResolved = choice.cost > 0;
    if (choice.cost > 0) {
      this.state.roadblocksOvercome += 1;
      qRec.bannerColor = '#2d6a4f';
      civicAudio.playPivotSuccess();
      this.addCallout('Pivot Succeeded!', '#2d6a4f', this.state.quarterIndex);
    } else {
      qRec.bannerColor = '#c44933';
      civicAudio.playDefeatCadence();
      this.addCallout(`${choice.momentumDelta}% Momentum`, '#c44933', this.state.quarterIndex);
    }

    this.state.lastLog = choice.outcomeText;
    this.state.activeRoadblock = null;

    if (this.state.momentum <= 0) {
      this.finishGame(false, 'The setback drained your remaining Momentum to 0%.');
      return true;
    }

    if (
      this.state.signatures >= this.state.signatureGoal &&
      !this.state.seenExplainers.includes('vote_ready')
    ) {
      this.triggerExplainer('vote_ready');
    }

    this.updateScore();
    this.emit('stateChanged', this.state);
    return true;
  }

  public openLegislativeHearing(): void {
    if (this.state.screen !== 'playing' || this.state.signatures < this.state.signatureGoal) {
      return;
    }
    const campaign = CAMPAIGNS[this.state.campaignId];
    this.state.hearing = {
      active: true,
      phase: 'testimony',
      seats: campaign.councilMembers.map((m) => ({
        name: m.name,
        district: m.district,
        vote: 'pending',
        reason: `Focus: ${m.focus}`,
      })),
      ayes: 0,
    };
    civicAudio.playAdvanceQuarter();
    this.emit('stateChanged', this.state);
  }

  public submitTestimony(testimonyId: string): void {
    if (!this.state.hearing.active || this.state.hearing.phase !== 'testimony') return;
    const option = TESTIMONY_OPTIONS.find((t) => t.id === testimonyId);
    if (!option) return;
    if (option.requiresBridges && this.state.bridgesCount < option.requiresBridges) return;

    // Calculate Council votes (5 seats; need 3+ Ayes to pass!)
    // Base ayes: 1 from reaching 1000 signatures + 1 per 2 bridges (up to 2) + 1 if momentum >= 65% + testimony bonus
    let totalAyes = 1; // Ballot threshold earned 1 initial sponsor
    if (this.state.bridgesCount >= 1) totalAyes += 1;
    if (this.state.bridgesCount >= 3) totalAyes += 1;
    if (this.state.momentum >= 65) totalAyes += 1;
    totalAyes += option.bonusAyes - 1; // testimony adds +0/+1 extra over base
    if (option.id === 'coalition_statement') totalAyes += 1;
    totalAyes = Math.max(1, Math.min(5, totalAyes));

    const seats = this.state.hearing.seats.map((seat, idx) => {
      const aye = idx < totalAyes;
      return {
        ...seat,
        vote: (aye ? 'aye' : 'nay') as 'aye' | 'nay',
        reason: aye
          ? idx < this.state.bridgesCount
            ? 'Persuaded by your Coalition Bridge!'
            : 'Moved by public testimony & ballot support.'
          : 'Wanted broader coalition or higher momentum.',
      };
    });

    const passed = totalAyes >= 3;
    this.state.hearing = {
      active: true,
      phase: 'result',
      seats,
      chosenTestimony: option.title,
      passed,
      ayes: totalAyes,
    };

    if (passed) {
      civicAudio.playVictoryFanfare();
      this.emit('victoryFX');
    } else {
      civicAudio.playDefeatCadence();
    }
    this.emit('stateChanged', this.state);
  }

  public finalizeHearing(): void {
    if (!this.state.hearing.active || this.state.hearing.phase !== 'result') return;
    const passed = Boolean(this.state.hearing.passed);
    const ayes = this.state.hearing.ayes;
    this.state.hearing.active = false;

    if (passed) {
      const campaign = CAMPAIGNS[this.state.campaignId];
      this.finishGame(
        true,
        `The City Council passed the ${campaign.billName} by a ${ayes}–${5 - ayes} vote in Year ${this.state.year}, Quarter ${this.state.quarter}!`
      );
    } else {
      // If time remains before Year 5 Q4, let the player keep organizing! Otherwise end.
      if (this.state.quarterIndex < TOTAL_QUARTERS - 1) {
        this.state.momentum = Math.max(15, this.state.momentum - 12);
        this.state.lastLog = `The vote fell short (${ayes}–${5 - ayes}). Build more Coalition Bridges and try again before Year 5 ends!`;
        this.emit('stateChanged', this.state);
      } else {
        this.finishGame(
          false,
          `The final Year 5 vote fell short (${ayes}–${5 - ayes}). Building more Coalition Bridges strengthens Council support.`
        );
      }
    }
  }

  private finishGame(victory: boolean, reason: string): void {
    this.state.screen = 'gameover';
    this.state.victory = victory;
    this.state.endReason = reason;
    this.updateScore();

    if (victory) {
      this.profile.victories += 1;
      if (!this.profile.completedCampaigns.includes(this.state.campaignId)) {
        this.profile.completedCampaigns.push(this.state.campaignId);
      }
      civicAudio.playVictoryFanfare();
    } else {
      civicAudio.playDefeatCadence();
    }

    if (this.state.score > this.profile.bestScore) {
      this.profile.bestScore = this.state.score;
    }
    void this.persistProfile();
    this.emit('stateChanged', this.state);
  }

  private updateScore(): void {
    const quartersSaved = Math.max(0, TOTAL_QUARTERS - 1 - this.state.quarterIndex);
    const victoryBonus = this.state.victory ? 1000 + quartersSaved * 60 : 0;
    this.state.score =
      this.state.signatures +
      this.state.bridgesCount * 250 +
      this.state.roadblocksOvercome * 150 +
      this.state.momentum * 5 +
      victoryBonus;
  }

  private triggerExplainer(id: string): void {
    const exp = CONCEPT_EXPLAINERS[id];
    if (!exp) return;
    this.state.seenExplainers.push(id);
    this.state.pendingExplainer = exp;
  }

  public dismissExplainer(): void {
    this.state.pendingExplainer = null;
    civicAudio.playClick();
    this.emit('stateChanged', this.state);
  }

  public inspectQuarter(index: number | null): void {
    this.state.selectedQuarterInspect = index;
    if (index !== null) {
      const rec = this.state.history[index];
      if (rec) {
        const actions =
          rec.cardsPlayed.length > 0 ? rec.cardsPlayed.join(', ') : 'No cards logged yet';
        const rb = rec.roadblockTitle ? ` · Roadblock: ${rec.roadblockTitle}` : '';
        this.state.lastLog = `Year ${rec.year} · Q${rec.quarter} — ${actions}${rb}`;
      }
    }
    this.emit('stateChanged', this.state);
  }

  private addCallout(text: string, color: string, quarterIndex: number): void {
    this.callouts.push({
      id: this.nextCalloutId++,
      text,
      color,
      quarterIndex,
      age: 0,
      maxAge: 2.2,
    });
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clamped = Math.min(dt, 0.1);
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].age += clamped;
      if (this.callouts[i].age >= this.callouts[i].maxAge) {
        this.callouts.splice(i, 1);
      }
    }
  }
}
