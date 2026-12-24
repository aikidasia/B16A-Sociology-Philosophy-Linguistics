import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GLOSSARY, SCENARIOS } from './scenarios';
import { ScaleCanvas } from './scaleCanvas';
import {
  ConceptId,
  GameStateSnapshot,
  SaveData,
  ScaleToken,
  ScenarioData,
  ScenarioPhase,
  ScreenMode
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  completedIds: [],
  unlockedConcepts: []
};

class ScoutsFulcrumGame {
  private scale: ScaleCanvas;
  private uiRoot: HTMLElement;
  private audio = createAudio({
    bgmVolume: 0.28,
    sfxVolume: 0.7,
    muteStorageKey: 'scouts_fulcrum_muted'
  });
  private audioLoaded = false;
  private bgmStarted = false;

  private screen: ScreenMode = 'title';
  private paused = false;
  private rafId: number | null = null;
  private lastTs = 0;

  // Player & progression state
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private scenarioIndex = 0;
  private phase: ScenarioPhase = 'rationalizations';
  private score = 0;
  private lives = 3;
  private soldierMeter = 75;
  private scoutMeter = 15;
  private totalRationalizationsCleared = 0;
  private totalScoutUpdates = 0;
  private scenarioClearedCount = 0;
  private scenarioMistakes = 0;
  private isBalanced = false;

  // Per-scenario interactive state
  private clearedThoughtIds = new Set<string>();
  private keptFactIds = new Set<string>();
  private splitterSorted = new Map<string, 'identity' | 'hypothesis'>();
  private evidenceLogged = new Map<string, 'supports' | 'challenges'>();
  private mirrorFlipped = new Set<string>();
  private matrixSunkFiltered = false;
  private matrixVerifiedRows = new Set<string>();

  // Feedback & modals
  private feedbackText = '';
  private feedbackTone: 'scout' | 'soldier' | 'info' = 'info';
  private conceptQueue: ConceptId[] = [];
  private activeConcept: ConceptId | null = null;
  private fieldGuideOpen = false;
  private seenConceptsThisSession = new Set<ConceptId>();

  private unsubscribeAutoSave: (() => void) | null = null;

  constructor() {
    const canvas = document.getElementById('fulcrum-canvas') as HTMLCanvasElement | null;
    const uiRoot = document.getElementById('ui-root');
    if (!canvas || !uiRoot) {
      throw new Error('Missing #fulcrum-canvas or #ui-root');
    }
    this.uiRoot = uiRoot;
    this.scale = new ScaleCanvas(canvas);

    this.initAudio();
    this.initStorage();
    this.bindKeyboard();
    this.registerWindowHandle();
    this.syncScaleVisuals();
    this.renderUI();
    this.startLoop();
  }

  private async initAudio(): Promise<void> {
    try {
      await this.audio.load({
        bgm: 'assets/audio/bgm_scout_mirror.mp3',
        click: 'assets/audio/sfx_click.wav',
        clear: 'assets/audio/sfx_clear.wav',
        scale: 'assets/audio/sfx_scale.wav',
        soldier: 'assets/audio/sfx_soldier.wav',
        win: 'assets/audio/sfx_scout_win.wav',
        popup: 'assets/audio/sfx_popup.wav'
      });
      this.audioLoaded = true;
    } catch {
      this.audioLoaded = false;
    }
  }

  private unlockAndPlayBgm(): void {
    this.audio.unlock();
    if (this.audioLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  private playSfx(key: string): void {
    if (!this.audioLoaded) return;
    this.audio.playSfx(key, { volume: 0.72, minGapMs: 45 });
  }

  private async initStorage(): Promise<void> {
    try {
      const loaded = await loadState<SaveData>('save_slot_1', DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.saveData = {
          schemaVersion: 1,
          bestScore: Number.isFinite(loaded.bestScore) ? loaded.bestScore : 0,
          completedIds: Array.isArray(loaded.completedIds) ? [...loaded.completedIds] : [],
          unlockedConcepts: Array.isArray(loaded.unlockedConcepts)
            ? [...loaded.unlockedConcepts]
            : []
        };
      }
      this.unsubscribeAutoSave = registerAutoSave(() => ({
        save_slot_1: this.buildSaveSnapshot(),
        high_score: Math.max(this.saveData.bestScore, this.score)
      }), { intervalMs: 12000 });
      this.renderUI();
    } catch {
      // Safe fallback to default save
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      bestScore: Math.max(this.saveData.bestScore, this.score),
      completedIds: [...this.saveData.completedIds],
      unlockedConcepts: [...this.saveData.unlockedConcepts]
    };
  }

  private persistProgress(): void {
    this.saveData = this.buildSaveSnapshot();
    saveState('save_slot_1', this.saveData).catch(() => {});
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.renderUI();
        return;
      }
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startNewSession(0);
        return;
      }
      if (this.activeConcept && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        this.dismissActiveConcept();
        return;
      }
      if (this.fieldGuideOpen && e.key === 'Escape') {
        this.fieldGuideOpen = false;
        this.renderUI();
      }
    });
  }

  private getCurrentScenario(): ScenarioData {
    return SCENARIOS[Math.max(0, Math.min(this.scenarioIndex, SCENARIOS.length - 1))];
  }

  private queueConcepts(ids: ConceptId[]): void {
    let added = false;
    for (const id of ids) {
      if (!this.saveData.unlockedConcepts.includes(id)) {
        this.saveData.unlockedConcepts.push(id);
      }
      if (!this.seenConceptsThisSession.has(id)) {
        this.seenConceptsThisSession.add(id);
        this.conceptQueue.push(id);
        added = true;
      }
    }
    if (added && !this.activeConcept) {
      this.popNextConcept();
    }
  }

  private popNextConcept(): void {
    const next = this.conceptQueue.shift() ?? null;
    this.activeConcept = next;
    if (next) {
      this.playSfx('popup');
    }
  }

  private dismissActiveConcept(): void {
    this.playSfx('click');
    this.popNextConcept();
    this.renderUI();
  }

  private startNewSession(startIndex = 0): void {
    this.unlockAndPlayBgm();
    this.playSfx('click');
    this.screen = 'playing';
    this.score = 0;
    this.lives = 3;
    this.totalRationalizationsCleared = 0;
    this.totalScoutUpdates = 0;
    this.loadScenario(startIndex);
  }

  private loadScenario(index: number): void {
    this.scenarioIndex = Math.max(0, Math.min(index, SCENARIOS.length - 1));
    const sc = this.getCurrentScenario();

    this.phase = 'rationalizations';
    this.soldierMeter = sc.isTutorial ? 68 : 78;
    this.scoutMeter = sc.isTutorial ? 22 : 16;
    this.scenarioClearedCount = 0;
    this.scenarioMistakes = 0;
    this.isBalanced = false;

    this.clearedThoughtIds.clear();
    this.keptFactIds.clear();
    this.splitterSorted.clear();
    this.evidenceLogged.clear();
    this.mirrorFlipped.clear();
    this.matrixSunkFiltered = false;
    this.matrixVerifiedRows.clear();

    this.feedbackText = sc.isTutorial
      ? 'Step 1: Look at the scale tilting left! Tap or drag the rationalization excuses below to clear them off the Belief pan.'
      : 'Spot the rationalization excuses weighing down the left pan. Tap (or swipe) excuses to clear them—leave real facts alone!';
    this.feedbackTone = 'info';

    this.queueConcepts(sc.introConceptIds);
    this.syncScaleVisuals();
    this.renderUI();
  }

  private handleThoughtClick(thoughtId: string): void {
    this.unlockAndPlayBgm();
    const sc = this.getCurrentScenario();
    const item = sc.thoughts.find((t) => t.id === thoughtId);
    if (!item || this.clearedThoughtIds.has(thoughtId)) return;

    if (item.isRationalization) {
      this.clearedThoughtIds.add(thoughtId);
      this.scenarioClearedCount++;
      this.totalRationalizationsCleared++;
      this.score += 100;
      this.soldierMeter = Math.max(12, this.soldierMeter - 20);
      this.scoutMeter = Math.min(92, this.scoutMeter + 18);
      this.feedbackText = item.feedback;
      this.feedbackTone = 'scout';

      this.playSfx('clear');
      this.playSfx('scale');
      this.scale.triggerClearBurst('left', '#38d9c0');
      navigator.vibrate?.(12);

      // Check if all rationalizations are cleared
      const remaining = sc.thoughts.filter(
        (t) => t.isRationalization && !this.clearedThoughtIds.has(t.id)
      );
      if (remaining.length === 0) {
        if (sc.tool.type !== 'none') {
          this.phase = 'tool';
          this.queueConcepts([sc.tool.conceptId]);
          this.feedbackText = `All excuses cleared! Now use the ${sc.tool.title.replace('Tool: ', '')} to examine the facts clearly.`;
          this.feedbackTone = 'scout';
        } else {
          this.phase = 'conclusion';
          this.feedbackText =
            'All excuses cleared! Now choose the honest Scout conclusion to balance the Fulcrum.';
          this.feedbackTone = 'scout';
        }
      }
    } else {
      this.keptFactIds.add(thoughtId);
      this.scenarioMistakes++;
      this.soldierMeter = Math.min(95, this.soldierMeter + 6);
      this.feedbackText = item.feedback;
      this.feedbackTone = 'soldier';
      this.playSfx('soldier');
      this.scale.triggerSoldierShake();
    }

    this.syncScaleVisuals();
    this.renderUI();
  }

  private handleSplitterChoice(cardId: string, bucket: 'identity' | 'hypothesis'): void {
    this.unlockAndPlayBgm();
    const sc = this.getCurrentScenario();
    if (sc.tool.type !== 'identity_splitter') return;
    const card = sc.tool.cards.find((c) => c.id === cardId);
    if (!card || this.splitterSorted.has(cardId)) return;

    if (card.correctBucket === bucket) {
      this.splitterSorted.set(cardId, bucket);
      this.score += 80;
      this.soldierMeter = Math.max(8, this.soldierMeter - 10);
      this.scoutMeter = Math.min(94, this.scoutMeter + 10);
      this.feedbackText = card.feedback;
      this.feedbackTone = 'scout';
      this.playSfx('clear');
      this.scale.triggerClearBurst('right', '#38d9c0');

      if (this.splitterSorted.size === sc.tool.cards.length) {
        this.phase = 'conclusion';
        this.feedbackText =
          'Identity separated from Hypothesis! Now pick the future-focused Scout conclusion.';
      }
    } else {
      this.scenarioMistakes++;
      this.soldierMeter = Math.min(95, this.soldierMeter + 5);
      this.feedbackText =
        bucket === 'identity'
          ? 'Look closely: can we test and change that specific plan? That makes it a Hypothesis!'
          : 'Wait—that statement is about your core character as a person, which is your Identity!';
      this.feedbackTone = 'soldier';
      this.playSfx('soldier');
      this.scale.triggerSoldierShake();
    }

    this.syncScaleVisuals();
    this.renderUI();
  }

  private handleEvidenceVerdict(trialId: string, verdict: 'supports' | 'challenges'): void {
    this.unlockAndPlayBgm();
    const sc = this.getCurrentScenario();
    if (sc.tool.type !== 'evidence_log') return;
    const trial = sc.tool.trials.find((t) => t.id === trialId);
    if (!trial || this.evidenceLogged.has(trialId)) return;

    if (trial.correctVerdict === verdict) {
      this.evidenceLogged.set(trialId, verdict);
      this.score += 75;
      this.soldierMeter = Math.max(8, this.soldierMeter - 8);
      this.scoutMeter = Math.min(94, this.scoutMeter + 9);
      this.feedbackText = trial.feedback;
      this.feedbackTone = 'scout';
      this.playSfx('clear');
      this.scale.triggerClearBurst('right', '#38d9c0');

      if (this.evidenceLogged.size === sc.tool.trials.length) {
        this.phase = 'conclusion';
      }
    } else {
      this.scenarioMistakes++;
      this.feedbackText =
        'Check the cm numbers again! Compare Music height vs. Silent height objectively.';
      this.feedbackTone = 'soldier';
      this.playSfx('soldier');
      this.scale.triggerSoldierShake();
    }

    this.syncScaleVisuals();
    this.renderUI();
  }

  private handleMirrorFlip(pairId: string): void {
    this.unlockAndPlayBgm();
    const sc = this.getCurrentScenario();
    if (sc.tool.type !== 'perspective_mirror') return;
    if (this.mirrorFlipped.has(pairId)) return;

    this.mirrorFlipped.add(pairId);
    this.score += 80;
    this.soldierMeter = Math.max(8, this.soldierMeter - 10);
    this.scoutMeter = Math.min(94, this.scoutMeter + 10);
    this.feedbackText = 'Perspective shifted! Seeing feedback as teamwork lowers ego defense.';
    this.feedbackTone = 'scout';
    this.playSfx('clear');
    this.scale.triggerClearBurst('right', '#38d9c0');

    if (this.mirrorFlipped.size === sc.tool.pairs.length) {
      this.phase = 'conclusion';
      this.feedbackText =
        'Your Perspective Mirror is crystal clear! Now choose how to respond to Maya.';
    }

    this.syncScaleVisuals();
    this.renderUI();
  }

  private handleMatrixFilterSunk(): void {
    this.unlockAndPlayBgm();
    if (this.matrixSunkFiltered) return;
    this.matrixSunkFiltered = true;
    this.score += 100;
    this.soldierMeter = Math.max(10, this.soldierMeter - 12);
    this.scoutMeter = Math.min(90, this.scoutMeter + 10);
    this.feedbackText =
      'Sunk Costs filtered out! Now verify each forward-looking row below to calculate true Future Value.';
    this.feedbackTone = 'scout';
    this.playSfx('clear');
    this.scale.triggerClearBurst('left', '#f5d78e');
    this.syncScaleVisuals();
    this.renderUI();
  }

  private handleMatrixVerifyRow(rowId: string): void {
    this.unlockAndPlayBgm();
    const sc = this.getCurrentScenario();
    if (sc.tool.type !== 'future_matrix') return;

    if (!this.matrixSunkFiltered) {
      this.feedbackText = 'First click the Sunk Cost banner above to filter out past spending!';
      this.feedbackTone = 'info';
      this.playSfx('click');
      this.renderUI();
      return;
    }

    if (this.matrixVerifiedRows.has(rowId)) return;
    this.matrixVerifiedRows.add(rowId);
    this.score += 65;
    this.scoutMeter = Math.min(95, this.scoutMeter + 8);
    this.soldierMeter = Math.max(6, this.soldierMeter - 6);
    this.feedbackText = 'Future-value row verified and added to the right pan!';
    this.feedbackTone = 'scout';
    this.playSfx('clear');
    this.scale.triggerClearBurst('right', '#38d9c0');

    if (this.matrixVerifiedRows.size === sc.tool.rows.length) {
      this.phase = 'conclusion';
      this.feedbackText =
        'Future-Value Matrix complete (Track + Art: 19 vs. Year 4 Soccer: 7). Make your honest Scout choice!';
    }

    this.syncScaleVisuals();
    this.renderUI();
  }

  private handleConclusionChoice(choiceId: string): void {
    this.unlockAndPlayBgm();
    const sc = this.getCurrentScenario();
    const opt = sc.conclusions.find((c) => c.id === choiceId);
    if (!opt) return;

    if (opt.isScoutChoice) {
      this.isBalanced = true;
      this.totalScoutUpdates++;
      const cleanBonus = this.scenarioMistakes === 0 ? 150 : 75;
      this.score += 200 + cleanBonus;
      this.soldierMeter = 4;
      this.scoutMeter = 100;
      this.feedbackText = opt.feedback;
      this.feedbackTone = 'scout';

      if (!this.saveData.completedIds.includes(sc.id)) {
        this.saveData.completedIds.push(sc.id);
      }
      this.persistProgress();

      this.playSfx('win');
      this.scale.triggerBalanceCelebration();
      navigator.vibrate?.([15, 40, 20]);

      this.phase = 'summary';
    } else {
      this.scenarioMistakes++;
      this.soldierMeter = Math.min(95, this.soldierMeter + 12);
      this.feedbackText = opt.feedback;
      this.feedbackTone = 'soldier';
      this.playSfx('soldier');
      this.scale.triggerSoldierShake();
    }

    this.syncScaleVisuals();
    this.renderUI();
  }

  private advanceToNextScenario(): void {
    this.playSfx('click');
    if (this.scenarioIndex + 1 < SCENARIOS.length) {
      this.loadScenario(this.scenarioIndex + 1);
    } else {
      this.screen = 'gameover';
      this.persistProgress();
      this.syncScaleVisuals();
      this.renderUI();
    }
  }

  private syncScaleVisuals(): void {
    const sc = this.getCurrentScenario();
    const tokens: ScaleToken[] = [];

    if (this.screen === 'title') {
      tokens.push(
        { id: 't1', side: 'left', kind: 'rationalization', weight: 1.5, label: 'Excuse' },
        { id: 't2', side: 'left', kind: 'sunk', weight: 1.4, label: 'Sunk' },
        { id: 't3', side: 'right', kind: 'evidence', weight: 1.5, label: 'Data' },
        { id: 't4', side: 'right', kind: 'scout', weight: 1.4, label: 'Clarity' }
      );
    } else {
      // Left pan: remaining rationalizations + real facts
      for (const th of sc.thoughts) {
        if (th.isRationalization && !this.clearedThoughtIds.has(th.id)) {
          tokens.push({
            id: th.id,
            side: 'left',
            kind: th.label.toLowerCase().includes('sunk') ? 'sunk' : 'rationalization',
            weight: th.weight,
            label: th.label
          });
        } else if (!th.isRationalization) {
          tokens.push({
            id: th.id,
            side: 'left',
            kind: 'fact',
            weight: th.weight,
            label: th.label
          });
        }
      }

      // Right pan: base evidence + tool progress + scout update
      tokens.push({
        id: 'base_ev',
        side: 'right',
        kind: 'evidence',
        weight: 1.6,
        label: 'Evidence'
      });

      const toolCount =
        this.splitterSorted.size +
        this.evidenceLogged.size +
        this.mirrorFlipped.size +
        (this.matrixSunkFiltered ? 1 : 0) +
        this.matrixVerifiedRows.size;

      for (let i = 0; i < Math.min(toolCount, 4); i++) {
        tokens.push({
          id: `tool_${i}`,
          side: 'right',
          kind: 'scout',
          weight: 0.75,
          label: 'Clarity'
        });
      }

      if (this.isBalanced) {
        tokens.push({
          id: 'scout_balance',
          side: 'right',
          kind: 'scout',
          weight: 1.2,
          label: 'Honest Update'
        });
      }
    }

    this.scale.setState({
      mode: this.screen,
      leftLabel: sc.leftPanLabel,
      rightLabel: sc.rightPanLabel,
      leftSubtext: sc.beliefSummary,
      rightSubtext: sc.evidenceSummary,
      tokens,
      soldierMeter: this.soldierMeter,
      scoutMeter: this.scoutMeter,
      isBalanced: this.isBalanced
    });
  }

  private getRankName(): string {
    if (this.score >= 1800) return 'Master Scout';
    if (this.score >= 1100) return 'Compass Navigator';
    if (this.score >= 500) return 'Truth Seeker';
    return 'Fulcrum Apprentice';
  }

  private getStateSnapshot(): GameStateSnapshot {
    const sc = this.getCurrentScenario();
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      soldierMeter: Math.round(this.soldierMeter),
      scoutMeter: Math.round(this.scoutMeter),
      scenarioIndex: this.scenarioIndex,
      scenarioId: sc.id,
      phase: this.phase,
      completedCount: this.saveData.completedIds.length,
      totalScenarios: SCENARIOS.length,
      scaleAngle: Number(this.scale.getAngle().toFixed(3)),
      isBalanced: this.isBalanced,
      modalOpen: Boolean(this.activeConcept || this.fieldGuideOpen || this.phase === 'summary'),
      player: {
        rank: this.getRankName(),
        scoutUpdates: this.totalScoutUpdates,
        rationalizationsCleared: this.totalRationalizationsCleared
      }
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.016));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.scale.step(dt);
        }
        self.scale.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      selectScenario(idx: number) {
        self.screen = 'playing';
        self.activeConcept = null;
        self.conceptQueue = [];
        self.loadScenario(idx);
      },
      dismissModal() {
        self.activeConcept = null;
        self.conceptQueue = [];
        self.fieldGuideOpen = false;
        self.renderUI();
      }
    };
  }

  private startLoop(): void {
    this.lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      if (!this.paused) {
        this.scale.step(dt);
      }
      this.scale.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  // ==================== UI RENDERING ====================
  private renderUI(): void {
    this.uiRoot.innerHTML = '';

    if (this.screen === 'title') {
      if (this.fieldGuideOpen) {
        this.renderFieldGuideModal();
      } else {
        this.renderTitleScreen();
      }
      return;
    }

    if (this.screen === 'gameover') {
      this.renderFinaleScreen();
      return;
    }

    if (this.phase === 'summary') {
      this.renderSummaryModal();
      return;
    }
    if (this.activeConcept) {
      this.renderConceptModal(this.activeConcept);
      return;
    }
    if (this.fieldGuideOpen) {
      this.renderFieldGuideModal();
      return;
    }

    // Playing screen: Top Stack (HUD + Scenario Brief) + Bottom Interactive Deck
    const topStack = document.createElement('div');
    topStack.className = 'top-stack';
    this.uiRoot.appendChild(topStack);
    this.renderTopHud(topStack);
    this.renderScenarioStrip(topStack);
    this.renderWorkDeck();
  }

  private renderTitleScreen(): void {
    const overlay = document.createElement('div');
    overlay.className = 'title-screen';

    const hasCompleted = this.saveData.completedIds.length > 0;
    overlay.innerHTML = `
      <div class="title-emblem">
        <div class="title-kicker">Mirror &amp; Compass Logic Lab</div>
        <h1 class="title-heading">The Scout's Fulcrum</h1>
        <p class="title-subtitle">
          Untangle <strong>Cognitive Dissonance</strong>, clear sneaky excuses from the scale,
          and reward <strong>intellectual honesty</strong> over stubborn defense.
        </p>
        <div class="title-badges">
          <span class="badge-pill soldier">Soldier Mindset: Defends old beliefs</span>
          <span class="badge-pill scout">Scout Mindset: Updates with evidence</span>
        </div>
        <div class="title-actions">
          <button class="btn btn-primary" id="btn-start-game">
            ${hasCompleted ? 'Play Tutorial & Cases' : 'Start Interactive Tutorial'}
          </button>
          <button class="btn btn-ghost" id="btn-skip-case1">
            Jump to Case 1: Sunk Cost
          </button>
          <button class="btn btn-ghost" id="btn-title-guide">
            Scout Field Guide
          </button>
        </div>
      </div>
    `;

    this.uiRoot.appendChild(overlay);

    overlay.querySelector('#btn-start-game')?.addEventListener('click', () => {
      this.startNewSession(0);
    });
    overlay.querySelector('#btn-skip-case1')?.addEventListener('click', () => {
      this.startNewSession(1);
    });
    overlay.querySelector('#btn-title-guide')?.addEventListener('click', () => {
      this.unlockAndPlayBgm();
      this.playSfx('click');
      this.fieldGuideOpen = true;
      this.renderUI();
    });
  }

  private renderTopHud(parent: HTMLElement): void {
    const sc = this.getCurrentScenario();
    const phaseLabel =
      this.phase === 'rationalizations'
        ? '1. Clear Excuses'
        : this.phase === 'tool'
          ? '2. Scout Tool'
          : this.phase === 'conclusion'
            ? '3. Update Mind'
            : 'Balanced!';

    const hud = document.createElement('header');
    hud.className = 'hud-bar interactive';
    hud.innerHTML = `
      <div class="hud-left">
        <span class="case-tag">${sc.shortTitle}</span>
        <span class="phase-pill">${phaseLabel}</span>
      </div>
      <div class="gauges-wrap" aria-label="Soldier versus Scout Mindset gauges">
        <div class="gauge-box">
          <div class="gauge-header soldier">
            <span>SOLDIER</span>
            <span>${Math.round(this.soldierMeter)}%</span>
          </div>
          <div class="gauge-track">
            <div class="gauge-fill soldier" style="width:${Math.round(this.soldierMeter)}%"></div>
          </div>
        </div>
        <div class="gauge-box">
          <div class="gauge-header scout">
            <span>SCOUT</span>
            <span>${Math.round(this.scoutMeter)}%</span>
          </div>
          <div class="gauge-track">
            <div class="gauge-fill scout" style="width:${Math.round(this.scoutMeter)}%"></div>
          </div>
        </div>
      </div>
      <div class="hud-right">
        <span class="score-pill">Score: <strong>${this.score}</strong></span>
        <button class="icon-btn" id="btn-hud-guide" title="Open Scout Field Guide">Guide</button>
        <button class="icon-btn" id="btn-hud-mute" title="Toggle Audio">
          ${this.audio.isMuted() ? 'Muted' : 'Sound'}
        </button>
      </div>
    `;

    parent.appendChild(hud);

    hud.querySelector('#btn-hud-guide')?.addEventListener('click', () => {
      this.playSfx('click');
      this.fieldGuideOpen = true;
      this.renderUI();
    });
    hud.querySelector('#btn-hud-mute')?.addEventListener('click', () => {
      this.unlockAndPlayBgm();
      this.audio.toggleMute();
      this.renderUI();
    });
  }

  private renderScenarioStrip(parent: HTMLElement): void {
    const sc = this.getCurrentScenario();
    const strip = document.createElement('div');
    strip.className = 'scenario-strip interactive';
    strip.innerHTML = `
      <div class="scenario-strip-text">
        <strong>${sc.title}:</strong> ${sc.dilemma}
      </div>
      <span class="step-badge">${sc.isTutorial ? 'Guided Tutorial' : `Case ${this.scenarioIndex} of ${SCENARIOS.length - 1}`}</span>
    `;
    parent.appendChild(strip);
  }

  private renderWorkDeck(): void {
    const sc = this.getCurrentScenario();
    const deck = document.createElement('section');
    deck.className = 'work-deck interactive';

    const fbHtml = this.feedbackText
      ? `<div class="feedback-banner ${this.feedbackTone}">${this.feedbackText}</div>`
      : '';

    if (this.phase === 'rationalizations') {
      const remainingCount = sc.thoughts.filter(
        (t) => t.isRationalization && !this.clearedThoughtIds.has(t.id)
      ).length;

      deck.innerHTML = `
        <div class="deck-header">
          <h2 class="deck-title">Spot the Rationalizations (${remainingCount} left)</h2>
          <p class="deck-instruction">Tap or swipe excuses off the Belief pan. Keep real facts!</p>
        </div>
        ${fbHtml}
        <div class="card-grid" id="thought-grid"></div>
      `;

      const grid = deck.querySelector('#thought-grid')!;
      for (const th of sc.thoughts) {
        const cleared = this.clearedThoughtIds.has(th.id);
        const kept = this.keptFactIds.has(th.id);
        const btn = document.createElement('button');
        btn.className = `thought-card${cleared ? ' cleared' : ''}${kept ? ' kept-fact' : ''}`;
        btn.disabled = cleared;
        btn.innerHTML = `
          <div>${th.text}</div>
          <span class="card-tag${cleared ? ' cleared-tag' : kept ? ' fact-tag' : ''}">
            ${cleared ? `Cleared: ${th.label}` : kept ? `Real Fact — Keep on Scale` : 'Tap or Swipe to Clear Excuse'}
          </span>
        `;

        // Click / Tap
        btn.addEventListener('click', () => this.handleThoughtClick(th.id));

        // Pointer drag/swipe off support
        let startX = 0;
        let startY = 0;
        let dragging = false;
        btn.addEventListener('pointerdown', (ev) => {
          if (cleared) return;
          startX = ev.clientX;
          startY = ev.clientY;
          dragging = true;
        });
        btn.addEventListener('pointerup', (ev) => {
          if (!dragging || cleared) return;
          dragging = false;
          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (dist > 45) {
            this.handleThoughtClick(th.id);
          }
        });

        grid.appendChild(btn);
      }
    } else if (this.phase === 'tool') {
      this.renderToolPhase(deck, sc, fbHtml);
    } else if (this.phase === 'conclusion' || this.phase === 'summary') {
      deck.innerHTML = `
        <div class="deck-header">
          <h2 class="deck-title">Update Your Mind with Evidence</h2>
          <p class="deck-instruction">${sc.conclusionPrompt}</p>
        </div>
        ${fbHtml}
        <div class="choice-list" id="choice-list"></div>
      `;
      const list = deck.querySelector('#choice-list')!;
      for (const opt of sc.conclusions) {
        const btn = document.createElement('button');
        btn.className = 'choice-card';
        btn.textContent = opt.text;
        btn.addEventListener('click', () => this.handleConclusionChoice(opt.id));
        list.appendChild(btn);
      }
    }

    this.uiRoot.appendChild(deck);
  }

  private renderToolPhase(deck: HTMLElement, sc: ScenarioData, fbHtml: string): void {
    const tool = sc.tool;
    if (tool.type === 'none') return;

    deck.innerHTML = `
      <div class="deck-header">
        <h2 class="deck-title">${tool.title}</h2>
        <p class="deck-instruction">${tool.instruction}</p>
      </div>
      ${fbHtml}
      <div class="tool-panel" id="tool-mount"></div>
    `;
    const mount = deck.querySelector('#tool-mount')!;

    if (tool.type === 'identity_splitter') {
      const grid = document.createElement('div');
      grid.className = 'splitter-grid';
      for (const card of tool.cards) {
        const sorted = this.splitterSorted.get(card.id);
        const item = document.createElement('div');
        item.className = `splitter-item${sorted ? ' sorted' : ''}`;
        item.innerHTML = `
          <div class="splitter-quote">${card.statement}</div>
          <div class="splitter-btns">
            ${
              sorted
                ? `<span class="card-tag cleared-tag">Sorted: ${sorted === 'identity' ? 'Personal Identity' : 'Testable Hypothesis'}</span>`
                : `
                  <button class="btn btn-sm btn-ghost" data-bucket="identity">Personal Identity</button>
                  <button class="btn btn-sm btn-primary" data-bucket="hypothesis">Testable Hypothesis</button>
                `
            }
          </div>
        `;
        item.querySelector('[data-bucket="identity"]')?.addEventListener('click', () => {
          this.handleSplitterChoice(card.id, 'identity');
        });
        item.querySelector('[data-bucket="hypothesis"]')?.addEventListener('click', () => {
          this.handleSplitterChoice(card.id, 'hypothesis');
        });
        grid.appendChild(item);
      }
      mount.appendChild(grid);
    } else if (tool.type === 'evidence_log') {
      const grid = document.createElement('div');
      grid.className = 'evidence-table';
      for (const trial of tool.trials) {
        const logged = this.evidenceLogged.get(trial.id);
        const card = document.createElement('div');
        card.className = `trial-card${logged ? ' logged' : ''}`;
        card.innerHTML = `
          <div class="trial-meta">${trial.trialName}</div>
          <div class="trial-data">${trial.result}</div>
          <div class="splitter-btns">
            ${
              logged
                ? `<span class="card-tag cleared-tag">Logged: ${logged === 'supports' ? 'Supports Guess' : 'Challenges Guess'}</span>`
                : `
                  <button class="btn btn-sm btn-ghost" data-v="supports">Supports</button>
                  <button class="btn btn-sm btn-primary" data-v="challenges">Challenges</button>
                `
            }
          </div>
        `;
        card.querySelector('[data-v="supports"]')?.addEventListener('click', () => {
          this.handleEvidenceVerdict(trial.id, 'supports');
        });
        card.querySelector('[data-v="challenges"]')?.addEventListener('click', () => {
          this.handleEvidenceVerdict(trial.id, 'challenges');
        });
        grid.appendChild(card);
      }
      mount.appendChild(grid);
    } else if (tool.type === 'perspective_mirror') {
      for (const pair of tool.pairs) {
        const flipped = this.mirrorFlipped.has(pair.id);
        const row = document.createElement('div');
        row.className = `mirror-row${flipped ? ' flipped' : ''}`;
        row.innerHTML = `
          <div class="mirror-soldier">Soldier: ${pair.soldierThought}</div>
          <div>
            ${
              flipped
                ? `<span class="card-tag cleared-tag">Reframed</span>`
                : `<button class="btn btn-sm btn-primary">Flip in Mirror</button>`
            }
          </div>
          <div class="mirror-scout">${flipped ? `Scout: ${pair.scoutReframe}` : 'Tap "Flip in Mirror" to separate ego from the idea'}</div>
        `;
        row.querySelector('button')?.addEventListener('click', () => {
          this.handleMirrorFlip(pair.id);
        });
        mount.appendChild(row);
      }
    } else if (tool.type === 'future_matrix') {
      const sunkBanner = document.createElement('div');
      sunkBanner.className = `matrix-sunk-banner${this.matrixSunkFiltered ? ' filtered' : ''}`;
      sunkBanner.innerHTML = `
        <span>${tool.sunkCostNote}</span>
        ${
          this.matrixSunkFiltered
            ? `<span>Excluded from Future Math</span>`
            : `<button class="btn btn-sm btn-primary" id="btn-filter-sunk">Filter Out Sunk Cost</button>`
        }
      `;
      sunkBanner.querySelector('#btn-filter-sunk')?.addEventListener('click', () => {
        this.handleMatrixFilterSunk();
      });
      mount.appendChild(sunkBanner);

      const grid = document.createElement('div');
      grid.className = 'matrix-grid';
      grid.innerHTML = `
        <div class="matrix-header">Forward-Looking Criterion</div>
        <div class="matrix-header">${tool.optionAName}</div>
        <div class="matrix-header">${tool.optionBName}</div>
        <div class="matrix-header">Verify</div>
      `;
      for (const row of tool.rows) {
        const verified = this.matrixVerifiedRows.has(row.id);
        const c1 = document.createElement('div');
        c1.className = 'matrix-row-item';
        c1.textContent = row.criterion;

        const c2 = document.createElement('div');
        c2.className = 'matrix-row-item';
        c2.textContent = `${row.optionAScore} / 5`;

        const c3 = document.createElement('div');
        c3.className = 'matrix-row-item';
        c3.style.color = '#8fffe9';
        c3.textContent = `${row.optionBScore} / 5`;

        const c4 = document.createElement('div');
        c4.className = 'matrix-row-item';
        if (verified) {
          c4.innerHTML = `<span class="card-tag cleared-tag">Counted</span>`;
        } else {
          const b = document.createElement('button');
          b.className = 'btn btn-sm btn-primary';
          b.textContent = 'Count';
          b.addEventListener('click', () => this.handleMatrixVerifyRow(row.id));
          c4.appendChild(b);
        }

        grid.append(c1, c2, c3, c4);
      }
      mount.appendChild(grid);
    }
  }

  private renderConceptModal(id: ConceptId): void {
    const c = GLOSSARY[id];
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="concept-title">
        <div class="modal-kicker">New Scout Concept Unlocked</div>
        <h2 class="modal-title" id="concept-title">${c.term}</h2>
        <p class="modal-body">${c.plainDefinition}</p>
        <div class="modal-example">${c.realLifeExample}</div>
        <div class="modal-actions">
          <button class="btn btn-primary" id="btn-concept-ok">Got It!</button>
        </div>
      </div>
    `;
    this.uiRoot.appendChild(backdrop);
    backdrop.querySelector('#btn-concept-ok')?.addEventListener('click', () => {
      this.dismissActiveConcept();
    });
  }

  private renderSummaryModal(): void {
    const sc = this.getCurrentScenario();
    const isLast = this.scenarioIndex + 1 >= SCENARIOS.length;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-kicker">Fulcrum Balanced — Scout Bonus Earned!</div>
        <h2 class="modal-title">${sc.badgeName}</h2>
        <p class="modal-body">${sc.scoutTakeaway}</p>
        <div class="summary-stats">
          <div class="stat-tile">
            <div class="stat-val">${this.scenarioClearedCount}</div>
            <div class="stat-lbl">Excuses Cleared</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">100%</div>
            <div class="stat-lbl">Scout Clarity</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${this.score}</div>
            <div class="stat-lbl">Total Score</div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="btn-replay-case">Replay Case</button>
          <button class="btn btn-primary" id="btn-next-case">
            ${isLast ? 'View Scout Certificate' : 'Next Scenario'}
          </button>
        </div>
      </div>
    `;
    this.uiRoot.appendChild(backdrop);

    backdrop.querySelector('#btn-replay-case')?.addEventListener('click', () => {
      this.playSfx('click');
      this.loadScenario(this.scenarioIndex);
    });
    backdrop.querySelector('#btn-next-case')?.addEventListener('click', () => {
      this.advanceToNextScenario();
    });
  }

  private renderFieldGuideModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const itemsHtml = Object.values(GLOSSARY)
      .map(
        (g) => `
        <div class="glossary-item">
          <div class="glossary-term">${g.term}</div>
          <div class="glossary-def">${g.plainDefinition}</div>
        </div>
      `
      )
      .join('');

    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-kicker">Plain-Language Reference</div>
        <h2 class="modal-title">Scout Mindset Field Guide</h2>
        <div class="glossary-list">${itemsHtml}</div>
        <div class="modal-actions">
          <button class="btn btn-primary" id="btn-close-guide">Close Guide</button>
        </div>
      </div>
    `;
    this.uiRoot.appendChild(backdrop);
    backdrop.querySelector('#btn-close-guide')?.addEventListener('click', () => {
      this.playSfx('click');
      this.fieldGuideOpen = false;
      this.renderUI();
    });
  }

  private renderFinaleScreen(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true">
        <div class="modal-kicker">All Cases Complete</div>
        <h2 class="modal-title">Master Scout Mindset Achieved!</h2>
        <p class="modal-body">
          You resolved every cognitive dissonance dilemma—spotting rationalizations,
          filtering out sunk costs, separating your identity from testable hypotheses,
          and updating your mind cleanly with evidence.
        </p>
        <div class="summary-stats">
          <div class="stat-tile">
            <div class="stat-val">${this.score}</div>
            <div class="stat-lbl">Scout Score</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${this.totalRationalizationsCleared}</div>
            <div class="stat-lbl">Excuses Cleared</div>
          </div>
          <div class="stat-tile">
            <div class="stat-val">${this.getRankName()}</div>
            <div class="stat-lbl">Final Rank</div>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost" id="btn-finale-guide">Review Field Guide</button>
          <button class="btn btn-primary" id="btn-finale-replay">Play Again</button>
        </div>
      </div>
    `;
    this.uiRoot.appendChild(backdrop);
    backdrop.querySelector('#btn-finale-guide')?.addEventListener('click', () => {
      this.playSfx('click');
      this.screen = 'title';
      this.fieldGuideOpen = true;
      this.renderUI();
    });
    backdrop.querySelector('#btn-finale-replay')?.addEventListener('click', () => {
      this.startNewSession(0);
    });
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if needed
    }
  }
  new ScoutsFulcrumGame();
}

boot();
