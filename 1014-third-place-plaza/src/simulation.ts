import EventEmitter from 'eventemitter3';
import {
  BUILDING_DEFS,
  CONCEPT_CARDS,
  GRID_SIZE,
  STARTER_GRID_MAP,
  THIRD_PLACE_ORDER,
} from './data';
import {
  BuildingType,
  ConceptCard,
  NeighborhoodState,
  ProximityResult,
  ThirdPlaceType,
  TileData,
  ToolMode,
  TutorialStep,
} from './types';

const INCOME_INTERVAL_SEC = 8;

export interface PlacementEvent {
  gx: number;
  gy: number;
  type: ThirdPlaceType;
  cost: number;
  proximity: ProximityResult;
}

export interface DemolishEvent {
  gx: number;
  gy: number;
  refund: number;
}

export class NeighborhoodSimulation extends EventEmitter {
  public grid: TileData[][] = [];
  public state: NeighborhoodState;
  private incomeTimer = 0;
  private timeSinceLastBuild = 0;
  private paused = false;

  constructor() {
    super();
    this.state = this.createInitialState();
    this.buildStarterGrid();
  }

  private createInitialState(): NeighborhoodState {
    return {
      screen: 'title',
      budget: 550,
      civicTrust: 32,
      footTrafficSafety: 30,
      happiness: 42,
      score: 0,
      incomeRate: 45,
      incomeProgress: 0,
      tutorialStep: 'intro',
      selectedTool: 'library',
      protest: {
        active: false,
        gx: 3,
        gy: 3,
        elapsed: 0,
        cooldown: 0,
        count: 0,
      },
      charterWon: false,
      thirdPlaceCount: 0,
      seenConcepts: [],
      elapsedSeconds: 0,
    };
  }

  public reset(startPlaying = false): void {
    this.state = this.createInitialState();
    this.incomeTimer = 0;
    this.timeSinceLastBuild = 0;
    this.paused = false;
    this.buildStarterGrid();
    this.recomputeIncomeRate();
    if (startPlaying) {
      this.startGame();
    } else {
      this.emit('reset');
      this.emitState();
    }
  }

  private buildStarterGrid(): void {
    this.grid = [];
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      const row: TileData[] = [];
      const rowStr = STARTER_GRID_MAP[gy] ?? '........';
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const ch = rowStr[gx] ?? '.';
        if (ch === 'R') {
          row.push({ gx, gy, kind: 'road', building: null, starter: true, placedAt: 0 });
        } else if (ch === 'H') {
          row.push({ gx, gy, kind: 'building', building: 'home', starter: true, placedAt: 0 });
        } else if (ch === 'O') {
          row.push({ gx, gy, kind: 'building', building: 'office', starter: true, placedAt: 0 });
        } else {
          row.push({ gx, gy, kind: 'empty', building: null, starter: false, placedAt: 0 });
        }
      }
      this.grid.push(row);
    }
    this.recomputeIncomeRate();
  }

  public startGame(): void {
    if (this.state.screen === 'playing') return;
    this.state.screen = 'playing';
    this.state.tutorialStep = 'place_library';
    this.state.selectedTool = 'library';
    this.emit('reset');
    this.emitState();
  }

  public onModalDismissed(conceptId: string): void {
    if (conceptId === 'intro_places' && this.state.tutorialStep === 'intro') {
      this.state.tutorialStep = 'place_library';
      this.state.selectedTool = 'library';
      this.emitState();
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public isToolUnlocked(tool: ToolMode): boolean {
    const step = this.state.tutorialStep;
    if (step === 'done') return true;
    if (step === 'intro' || step === 'place_library') {
      return tool === 'library';
    }
    if (step === 'place_park') {
      return tool === 'park';
    }
    return true;
  }

  public selectTool(tool: ToolMode): boolean {
    if (!this.isToolUnlocked(tool)) return false;
    this.state.selectedTool = tool;
    this.emitState();

    // First-time explanation pop-up for newly unlocked Third Places
    if (
      this.state.tutorialStep === 'done' &&
      (tool === 'transit_stop' || tool === 'community_center' || tool === 'night_market')
    ) {
      this.showConceptOnce(tool);
    }
    return true;
  }

  public getTile(gx: number, gy: number): TileData | null {
    if (gx < 0 || gy < 0 || gx >= GRID_SIZE || gy >= GRID_SIZE) return null;
    return this.grid[gy][gx];
  }

  public getNeighbors(gx: number, gy: number): TileData[] {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    const out: TileData[] = [];
    for (const [dx, dy] of dirs) {
      const t = this.getTile(gx + dx, gy + dy);
      if (t) out.push(t);
    }
    return out;
  }

  public evaluatePlacement(gx: number, gy: number, type: ThirdPlaceType): ProximityResult {
    const def = BUILDING_DEFS[type];
    let trustDelta = def.baseTrust;
    let safetyDelta = def.baseSafety;
    let happinessDelta = def.baseHappiness;
    const synergyTiles: Array<{ gx: number; gy: number; reason: string }> = [];

    const neighbors = this.getNeighbors(gx, gy);
    for (const n of neighbors) {
      if (type === 'library') {
        if (n.building === 'home' || n.building === 'office') {
          trustDelta += 6;
          safetyDelta += 4;
          synergyTiles.push({ gx: n.gx, gy: n.gy, reason: 'Walkable Access' });
        }
      } else if (type === 'park') {
        if (n.building === 'home' || n.building === 'office') {
          happinessDelta += 5;
          safetyDelta += 4;
          synergyTiles.push({ gx: n.gx, gy: n.gy, reason: 'Shaded Relief' });
        } else if (n.kind === 'road') {
          safetyDelta += 3;
          happinessDelta += 2;
          synergyTiles.push({ gx: n.gx, gy: n.gy, reason: 'Green Street' });
        }
      } else if (type === 'transit_stop') {
        if (n.kind === 'road') {
          safetyDelta += 6;
          trustDelta += 3;
          synergyTiles.push({ gx: n.gx, gy: n.gy, reason: 'Direct Route' });
        } else if (n.building === 'home' || n.building === 'office') {
          safetyDelta += 5;
          trustDelta += 4;
          synergyTiles.push({ gx: n.gx, gy: n.gy, reason: 'Commuter Link' });
        }
      } else if (type === 'community_center') {
        if (n.building === 'home' || this.isThirdPlace(n.building)) {
          trustDelta += 7;
          happinessDelta += 6;
          synergyTiles.push({ gx: n.gx, gy: n.gy, reason: 'Civic Hub' });
        }
      } else if (type === 'night_market') {
        if (n.building === 'office' || this.isThirdPlace(n.building)) {
          safetyDelta += 6;
          trustDelta += 5;
          synergyTiles.push({ gx: n.gx, gy: n.gy, reason: 'Evening Plaza' });
        }
      }
    }

    return { trustDelta, safetyDelta, happinessDelta, synergyTiles };
  }

  public isThirdPlace(b: BuildingType | null): b is ThirdPlaceType {
    return b !== null && (THIRD_PLACE_ORDER as string[]).includes(b);
  }

  public getRecommendedTutorialTiles(type: ThirdPlaceType): Array<{ gx: number; gy: number }> {
    const spots: Array<{ gx: number; gy: number; score: number }> = [];
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const t = this.grid[gy][gx];
        if (t.kind !== 'empty') continue;
        const evalRes = this.evaluatePlacement(gx, gy, type);
        if (evalRes.synergyTiles.length > 0) {
          spots.push({ gx, gy, score: evalRes.synergyTiles.length });
        }
      }
    }
    spots.sort((a, b) => b.score - a.score);
    return spots.slice(0, 4).map((s) => ({ gx: s.gx, gy: s.gy }));
  }

  public canPlace(gx: number, gy: number, type: ThirdPlaceType): { ok: boolean; reason?: string } {
    if (!this.isToolUnlocked(type)) {
      return { ok: false, reason: 'Complete the tutorial step first.' };
    }
    const tile = this.getTile(gx, gy);
    if (!tile) return { ok: false, reason: 'Out of bounds.' };
    if (tile.kind !== 'empty') {
      return { ok: false, reason: tile.kind === 'road' ? 'Cannot build on roads.' : 'Lot is already occupied.' };
    }
    const def = BUILDING_DEFS[type];
    if (this.state.budget < def.cost) {
      return { ok: false, reason: `Need $${def.cost} (wait for block income).` };
    }
    return { ok: true };
  }

  public placeBuilding(gx: number, gy: number, type: ThirdPlaceType): boolean {
    const check = this.canPlace(gx, gy, type);
    if (!check.ok) return false;

    const tile = this.grid[gy][gx];
    const def = BUILDING_DEFS[type];
    const proximity = this.evaluatePlacement(gx, gy, type);

    tile.kind = 'building';
    tile.building = type;
    tile.starter = false;
    tile.placedAt = this.state.elapsedSeconds;

    this.state.budget -= def.cost;
    this.state.civicTrust = this.clamp(this.state.civicTrust + proximity.trustDelta, 0, 100);
    this.state.footTrafficSafety = this.clamp(
      this.state.footTrafficSafety + proximity.safetyDelta,
      0,
      100
    );
    this.state.happiness = this.clamp(this.state.happiness + proximity.happinessDelta, 0, 100);
    this.state.thirdPlaceCount += 1;
    this.timeSinceLastBuild = 0;

    this.recomputeIncomeRate();
    this.recomputeScore();

    const eventPayload: PlacementEvent = { gx, gy, type, cost: def.cost, proximity };
    this.emit('placed', eventPayload);

    // Tutorial progression
    if (this.state.tutorialStep === 'place_library' && type === 'library') {
      this.state.tutorialStep = 'place_park';
      this.state.selectedTool = 'park';
    } else if (this.state.tutorialStep === 'place_park' && type === 'park') {
      this.state.tutorialStep = 'done';
      this.emit('tutorial_done');
      this.showConceptOnce('tutorial_complete');
    } else if (this.state.tutorialStep === 'done' && proximity.synergyTiles.length > 0) {
      this.showConceptOnce('proximity_bonus');
    }

    // Check if active protest is resolved
    if (this.state.protest.active && this.state.happiness >= 45) {
      this.resolveProtest();
    }

    // Check Charter Victory Milestone
    this.checkCharterMilestone();

    this.emitState();
    return true;
  }

  public demolishTile(gx: number, gy: number): boolean {
    if (this.state.tutorialStep !== 'done') return false;
    const tile = this.getTile(gx, gy);
    if (!tile || tile.kind !== 'building' || tile.starter || !tile.building) return false;

    const def = BUILDING_DEFS[tile.building];
    const refund = Math.round(def.cost * 0.5);
    tile.kind = 'empty';
    tile.building = null;
    this.state.budget += refund;
    this.state.thirdPlaceCount = Math.max(0, this.state.thirdPlaceCount - 1);
    this.state.civicTrust = this.clamp(this.state.civicTrust - Math.round(def.baseTrust * 0.7), 5, 100);
    this.state.footTrafficSafety = this.clamp(
      this.state.footTrafficSafety - Math.round(def.baseSafety * 0.7),
      5,
      100
    );
    this.state.happiness = this.clamp(
      this.state.happiness - Math.round(def.baseHappiness * 0.9),
      10,
      100
    );

    this.recomputeIncomeRate();
    this.recomputeScore();

    const payload: DemolishEvent = { gx, gy, refund };
    this.emit('demolished', payload);

    if (this.state.happiness < 35 && !this.state.protest.active) {
      this.triggerProtest();
    }

    this.emitState();
    return true;
  }

  public step(dt: number): void {
    if (this.state.screen !== 'playing' || this.paused) return;
    const clampedDt = Math.min(Math.max(dt, 0), 0.25);
    this.state.elapsedSeconds += clampedDt;

    // During tutorial, keep meters calm so onboarding is welcoming
    if (this.state.tutorialStep !== 'done') {
      return;
    }

    this.timeSinceLastBuild += clampedDt;
    this.incomeTimer += clampedDt;
    this.state.incomeProgress = Math.min(1, this.incomeTimer / INCOME_INTERVAL_SEC);

    if (this.state.protest.cooldown > 0) {
      this.state.protest.cooldown = Math.max(0, this.state.protest.cooldown - clampedDt);
    }

    if (this.state.protest.active) {
      this.state.protest.elapsed += clampedDt;
    }

    // Gentle urban stagnation pressure if block has few Third Places and player waits
    if (this.state.thirdPlaceCount < 4 && this.timeSinceLastBuild > 10 && !this.state.protest.active) {
      const driftRate = 1.45; // drops happiness gently so residents voice concern if neglected
      this.state.happiness = this.clamp(this.state.happiness - driftRate * clampedDt, 20, 100);
      this.state.civicTrust = this.clamp(this.state.civicTrust - 0.35 * clampedDt, 12, 100);
      if (this.state.happiness < 35 && this.state.protest.cooldown <= 0) {
        this.triggerProtest();
      }
    }

    if (this.incomeTimer >= INCOME_INTERVAL_SEC) {
      this.incomeTimer -= INCOME_INTERVAL_SEC;
      this.state.incomeProgress = 0;
      const earned = this.state.incomeRate;
      this.state.budget += earned;
      this.emit('income', { amount: earned });
      this.recomputeScore();
    }

    this.emitState();
  }

  public triggerProtest(): void {
    if (this.state.protest.active) return;
    // Pick a prominent central road tile
    const roadCandidates: Array<{ gx: number; gy: number }> = [
      { gx: 4, gy: 3 },
      { gx: 3, gy: 3 },
      { gx: 2, gy: 3 },
      { gx: 4, gy: 2 },
    ];
    let chosen = roadCandidates[0];
    for (const c of roadCandidates) {
      const t = this.getTile(c.gx, c.gy);
      if (t && t.kind === 'road') {
        chosen = c;
        break;
      }
    }

    this.state.protest.active = true;
    this.state.protest.gx = chosen.gx;
    this.state.protest.gy = chosen.gy;
    this.state.protest.elapsed = 0;
    this.state.protest.count += 1;
    if (this.state.happiness >= 35) {
      this.state.happiness = 31;
    }

    this.recomputeIncomeRate();
    this.emit('protest_start', { gx: chosen.gx, gy: chosen.gy });
    this.emit('concept', CONCEPT_CARDS.protest_triggered);
    if (!this.state.seenConcepts.includes('protest_triggered')) {
      this.state.seenConcepts.push('protest_triggered');
    }
    this.emitState();
  }

  private resolveProtest(): void {
    if (!this.state.protest.active) return;
    const { gx, gy } = this.state.protest;
    this.state.protest.active = false;
    this.state.protest.cooldown = 35;
    this.state.civicTrust = this.clamp(this.state.civicTrust + 5, 0, 100);
    this.recomputeIncomeRate();
    this.recomputeScore();
    this.emit('protest_end', { gx, gy });
    this.emit('concept', CONCEPT_CARDS.protest_resolved);
  }

  private checkCharterMilestone(): void {
    if (
      !this.state.charterWon &&
      this.state.civicTrust >= 80 &&
      this.state.footTrafficSafety >= 80
    ) {
      this.state.charterWon = true;
      this.recomputeScore();
      this.emit('charter_won');
      this.showConceptOnce('charter_won');
    }
  }

  private showConceptOnce(id: string): void {
    if (this.state.seenConcepts.includes(id)) return;
    const card = CONCEPT_CARDS[id];
    if (!card) return;
    this.state.seenConcepts.push(id);
    this.emit('concept', card);
  }

  public getConcept(id: string): ConceptCard | null {
    return CONCEPT_CARDS[id] ?? null;
  }

  private recomputeIncomeRate(): void {
    let rate = 35;
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const b = this.grid[gy][gx].building;
        if (b) {
          rate += BUILDING_DEFS[b].incomeBonus;
        }
      }
    }
    if (this.state.protest.active) {
      rate = Math.max(20, rate - 18);
    }
    this.state.incomeRate = rate;
  }

  private recomputeScore(): void {
    const raw =
      this.state.civicTrust * 12 +
      this.state.footTrafficSafety * 12 +
      this.state.happiness * 8 +
      this.state.thirdPlaceCount * 150 +
      (this.state.charterWon ? 1000 : 0);
    this.state.score = Math.round(raw);
  }

  private clamp(v: number, lo: number, hi: number): number {
    return Math.max(lo, Math.min(hi, v));
  }

  public emitState(): void {
    this.emit('state', this.state);
  }

  public toSaveSnapshot(): Record<string, unknown> {
    const placed: Array<{ gx: number; gy: number; b: BuildingType }> = [];
    for (let gy = 0; gy < GRID_SIZE; gy++) {
      for (let gx = 0; gx < GRID_SIZE; gx++) {
        const t = this.grid[gy][gx];
        if (!t.starter && t.building) {
          placed.push({ gx, gy, b: t.building });
        }
      }
    }
    return {
      schemaVersion: 1,
      budget: this.state.budget,
      civicTrust: Math.round(this.state.civicTrust),
      footTrafficSafety: Math.round(this.state.footTrafficSafety),
      happiness: Math.round(this.state.happiness),
      tutorialStep: this.state.tutorialStep,
      charterWon: this.state.charterWon,
      seenConcepts: this.state.seenConcepts,
      placed,
    };
  }
}
