import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { DEFAULT_FALLACY_INFO, GLOSSARY_ENTRIES, LEVELS } from './levels';
import { CircuitEvaluationResult, evaluateCircuit } from './logic';
import {
  CircuitRenderer,
  DragWireState,
  NodeBox,
  Point,
  SelectedPortState,
} from './renderer';
import {
  GameHandle,
  GameStateSnapshot,
  GateRuleId,
  LevelDef,
  SaveProgress,
  TutorialStep,
  Wire,
} from './types';

const SAVE_KEY = 'truth_table_router_v1';

class TruthTableRouterApp {
  private canvas: HTMLCanvasElement;
  private boardContainer: HTMLElement;
  private renderer: CircuitRenderer;

  private audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.72,
    muteStorageKey: 'ttr_muted',
  });
  private audioLoaded = false;
  private bgmStarted = false;

  // DOM references
  private titleOverlay: HTMLElement;
  private modalBackdrop: HTMLElement;
  private modalBox: HTMLElement;
  private hudLevelPill: HTMLElement;
  private hudLevelTitle: HTMLElement;
  private hudScore: HTMLElement;
  private argQuote: HTMLElement;
  private argVars: HTMLElement;
  private goalChip: HTMLElement;
  private truthTableWrap: HTMLElement;
  private tableLegend: HTMLElement;
  private validatorStatus: HTMLElement;
  private tutorialBanner: HTMLElement;
  private tutStepBadge: HTMLElement;
  private tutText: HTMLElement;
  private btnMute: HTMLButtonElement;
  private controlsHint: HTMLElement;

  // Game state
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private levelIndex = 0;
  private wires: Wire[] = [];
  private boxes: NodeBox[] = [];
  private evalResult: CircuitEvaluationResult | null = null;
  private score = 0;
  private completedLevels: Set<string> = new Set();
  private levelSolvedAnnounced = false;
  private lastFallacySignature = '';

  // Pointer / Wire drag state
  private dragWire: DragWireState | null = null;
  private selectedPort: SelectedPortState | null = null;
  private hoverWireId: string | null = null;
  private pointerPos: Point = { x: 0, y: 0 };

  // Loop
  private paused = false;
  private lastTs = 0;
  private rafId = 0;

  constructor() {
    this.canvas = document.getElementById('circuit-canvas') as HTMLCanvasElement;
    this.boardContainer = document.getElementById('board-container') as HTMLElement;
    this.titleOverlay = document.getElementById('title-overlay') as HTMLElement;
    this.modalBackdrop = document.getElementById('modal-backdrop') as HTMLElement;
    this.modalBox = document.getElementById('modal-box') as HTMLElement;
    this.hudLevelPill = document.getElementById('hud-level-pill') as HTMLElement;
    this.hudLevelTitle = document.getElementById('hud-level-title') as HTMLElement;
    this.hudScore = document.getElementById('hud-score') as HTMLElement;
    this.argQuote = document.getElementById('arg-quote') as HTMLElement;
    this.argVars = document.getElementById('arg-vars') as HTMLElement;
    this.goalChip = document.getElementById('goal-chip') as HTMLElement;
    this.truthTableWrap = document.getElementById('truth-table-wrap') as HTMLElement;
    this.tableLegend = document.getElementById('table-legend') as HTMLElement;
    this.validatorStatus = document.getElementById('validator-status') as HTMLElement;
    this.tutorialBanner = document.getElementById('tutorial-banner') as HTMLElement;
    this.tutStepBadge = document.getElementById('tut-step-badge') as HTMLElement;
    this.tutText = document.getElementById('tut-text') as HTMLElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.controlsHint = document.getElementById('controls-hint') as HTMLElement;

    this.renderer = new CircuitRenderer(this.canvas);

    this.initTouchCopy();
    this.bindUIEvents();
    this.bindCanvasEvents();
    this.registerWindowHandle();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());

    // Load saved progress and audio assets asynchronously
    void this.hydrateSave();
    void this.preloadAudio();

    // Initialize board preview behind title overlay
    this.loadLevel(0, false);

    // Wait for fonts so canvas labels render crisply
    void document.fonts?.ready.then(() => {
      this.handleResize();
    });

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  private initTouchCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.controlsHint.textContent =
        'Drag from an output dot to an input dot, or tap two dots to connect. Tap a wire to remove it.';
    }
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<SaveProgress>(SAVE_KEY, {
        completedLevels: [],
        bestScore: 0,
      });
      if (Array.isArray(saved.completedLevels)) {
        saved.completedLevels.forEach((id) => this.completedLevels.add(id));
      }
      if (typeof saved.bestScore === 'number' && saved.bestScore > this.score) {
        this.score = saved.bestScore;
        this.updateScoreDisplay();
      }
    } catch {
      // Fallback safely if storage unavailable
    }
  }

  private persistSave(): void {
    const payload: SaveProgress = {
      completedLevels: Array.from(this.completedLevels),
      bestScore: this.score,
    };
    void saveState(SAVE_KEY, payload);
  }

  private async preloadAudio(): Promise<void> {
    try {
      await this.audio.load({
        bgm: 'assets/audio/bgm_focus.mp3',
        connect: 'assets/audio/sfx_connect.wav',
        disconnect: 'assets/audio/sfx_disconnect.wav',
        valid: 'assets/audio/sfx_valid.wav',
        fallacy: 'assets/audio/sfx_fallacy.wav',
        complete: 'assets/audio/sfx_level_complete.wav',
        click: 'assets/audio/sfx_click.wav',
      });
      this.audioLoaded = true;
      this.updateMuteButton();
    } catch {
      // Audio failure must never break gameplay
    }
  }

  private unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.audioLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  private playSfx(key: string): void {
    if (!this.audioLoaded) return;
    this.audio.unlock();
    this.audio.playSfx(key);
  }

  private updateMuteButton(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'Sound: Off' : 'Sound: On';
  }

  private bindUIEvents(): void {
    const startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    const coffeeBtn = document.getElementById('btn-coffee') as HTMLButtonElement;
    const clearBtn = document.getElementById('btn-clear') as HTMLButtonElement;
    const glossaryBtn = document.getElementById('btn-glossary') as HTMLButtonElement;
    const levelsBtn = document.getElementById('btn-levels') as HTMLButtonElement;

    startBtn.addEventListener('click', () => {
      this.unlockAndStartBgm();
      this.playSfx('click');
      this.startGame(0);
    });

    coffeeBtn.addEventListener('click', () => {
      this.unlockAndStartBgm();
      this.playSfx('click');
      this.startGame(LEVELS.length - 1);
    });

    clearBtn.addEventListener('click', () => {
      this.unlockAndStartBgm();
      this.playSfx('disconnect');
      this.clearWires();
    });

    glossaryBtn.addEventListener('click', () => {
      this.unlockAndStartBgm();
      this.playSfx('click');
      this.openGlossaryModal();
    });

    levelsBtn.addEventListener('click', () => {
      this.unlockAndStartBgm();
      this.playSfx('click');
      this.openLevelSelectModal();
    });

    this.btnMute.addEventListener('click', () => {
      this.unlockAndStartBgm();
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        this.closeModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeModal();
        this.selectedPort = null;
        this.dragWire = null;
      } else if ((e.key === 'Enter' || e.key === ' ') && this.screen === 'title') {
        e.preventDefault();
        this.unlockAndStartBgm();
        this.startGame(0);
      }
    });
  }

  private bindCanvasEvents(): void {
    const toLocal = (e: PointerEvent): Point => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const pt = toLocal(e as unknown as PointerEvent);
      const wire = this.renderer.hitTestWire(this.boxes, this.wires, pt, 16);
      if (wire) {
        this.removeWire(wire, pt);
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.screen !== 'playing') return;
      this.unlockAndStartBgm();
      const pt = toLocal(e);
      this.pointerPos = pt;

      if (e.button === 2) {
        const wire = this.renderer.hitTestWire(this.boxes, this.wires, pt, 16);
        if (wire) this.removeWire(wire, pt);
        return;
      }

      const hitPort = this.renderer.hitTestPort(this.boxes, pt, 24);
      if (hitPort) {
        this.canvas.setPointerCapture?.(e.pointerId);

        // If user already tapped a compatible port, connect immediately (tap-to-wire!)
        if (
          this.selectedPort &&
          this.selectedPort.side !== hitPort.side &&
          this.selectedPort.nodeId !== hitPort.nodeId
        ) {
          const from =
            this.selectedPort.side === 'out' ? this.selectedPort : hitPort;
          const to =
            this.selectedPort.side === 'in' ? this.selectedPort : hitPort;
          this.connectPorts(from.nodeId, from.portIdx, to.nodeId, to.portIdx, hitPort.pos);
          this.selectedPort = null;
          this.dragWire = null;
          return;
        }

        if (hitPort.side === 'out') {
          this.selectedPort = {
            nodeId: hitPort.nodeId,
            side: 'out',
            portIdx: hitPort.portIdx,
          };
          this.dragWire = {
            fromNodeId: hitPort.nodeId,
            fromPortIdx: hitPort.portIdx,
            startPos: hitPort.pos,
            currPos: pt,
          };
          this.playSfx('click');
        } else {
          // Clicking an input port: select it for tap-to-wire, or if already connected, remove existing wire
          const existing = this.wires.find(
            (w) => w.toNodeId === hitPort.nodeId && w.toPortIdx === hitPort.portIdx,
          );
          if (existing) {
            this.removeWire(existing, hitPort.pos);
          } else {
            this.selectedPort = {
              nodeId: hitPort.nodeId,
              side: 'in',
              portIdx: hitPort.portIdx,
            };
            this.playSfx('click');
          }
        }
        return;
      }

      // Clicking directly on a wire removes it
      const hitWire = this.renderer.hitTestWire(this.boxes, this.wires, pt, 14);
      if (hitWire) {
        this.removeWire(hitWire, pt);
        this.selectedPort = null;
        return;
      }

      // Clicking empty canvas clears selected port
      this.selectedPort = null;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = toLocal(e);
      this.pointerPos = pt;
      if (this.dragWire) {
        this.dragWire.currPos = pt;
        this.hoverWireId = null;
      } else {
        const hw = this.renderer.hitTestWire(this.boxes, this.wires, pt, 12);
        this.hoverWireId = hw ? hw.id : null;
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.dragWire) return;
      const pt = toLocal(e);
      const hitPort = this.renderer.hitTestPort(this.boxes, pt, 26);
      if (
        hitPort &&
        hitPort.side === 'in' &&
        hitPort.nodeId !== this.dragWire.fromNodeId
      ) {
        this.connectPorts(
          this.dragWire.fromNodeId,
          this.dragWire.fromPortIdx,
          hitPort.nodeId,
          hitPort.portIdx,
          hitPort.pos,
        );
        this.selectedPort = null;
      }
      this.dragWire = null;
    });
  }

  private connectPorts(
    fromNodeId: string,
    fromPortIdx: number,
    toNodeId: string,
    toPortIdx: number,
    sparkPos: Point,
  ): void {
    // Replace any existing wire already plugged into this specific input port
    this.wires = this.wires.filter(
      (w) => !(w.toNodeId === toNodeId && w.toPortIdx === toPortIdx),
    );

    // Avoid duplicate exact wire
    const dup = this.wires.some(
      (w) =>
        w.fromNodeId === fromNodeId &&
        w.fromPortIdx === fromPortIdx &&
        w.toNodeId === toNodeId &&
        w.toPortIdx === toPortIdx,
    );
    if (!dup) {
      this.wires.push({
        id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fromNodeId,
        fromPortIdx,
        toNodeId,
        toPortIdx,
      });
    }

    this.playSfx('connect');
    this.renderer.spawnBurst(sparkPos.x, sparkPos.y, '#38e8ff', 14);
    this.recomputeCircuit(true);
  }

  private removeWire(wire: Wire, pos: Point): void {
    this.wires = this.wires.filter((w) => w.id !== wire.id);
    this.playSfx('disconnect');
    this.renderer.spawnBurst(pos.x, pos.y, '#9eb7c7', 10);
    this.lastFallacySignature = '';
    this.recomputeCircuit(false);
  }

  public clearWires(): void {
    this.wires = [];
    this.dragWire = null;
    this.selectedPort = null;
    this.lastFallacySignature = '';
    this.recomputeCircuit(false);
  }

  public startGame(levelIdx = 0): void {
    this.screen = 'playing';
    document.body.classList.remove('on-title');
    this.titleOverlay.classList.add('hidden');
    this.loadLevel(levelIdx, true);
    requestAnimationFrame(() => this.handleResize());
  }

  public loadLevel(idx: number, showIntro = true): void {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const level = this.currentLevel();

    this.wires = [];
    this.dragWire = null;
    this.selectedPort = null;
    this.levelSolvedAnnounced = false;
    this.lastFallacySignature = '';

    // Update Top HUD & Verbal Argument bar
    this.hudLevelPill.textContent = level.badge;
    this.hudLevelTitle.textContent = level.name;
    this.updateScoreDisplay();

    this.argQuote.innerHTML = `<strong>ARGUMENT:</strong> ${escapeHtml(level.verbalArgument)}`;
    this.argVars.innerHTML = Object.entries(level.variables)
      .map(
        ([sym, desc]) =>
          `<span class="var-chip"><span>${escapeHtml(sym)}</span>${escapeHtml(desc)}</span>`,
      )
      .join('');
    this.goalChip.textContent = level.goalText;

    this.handleResize();
    this.recomputeCircuit(false);

    if (showIntro && level.intro) {
      this.openConceptIntroModal(level);
    }
  }

  private currentLevel(): LevelDef {
    return LEVELS[this.levelIndex];
  }

  private updateScoreDisplay(): void {
    this.hudScore.textContent = `SCORE ${this.score}`;
  }

  private handleResize(): void {
    const rect = this.boardContainer.getBoundingClientRect();
    this.renderer.resize(rect.width, rect.height);
    this.boxes = this.renderer.computeLayout(this.currentLevel());
  }

  private recomputeCircuit(triggerFeedback: boolean): void {
    const level = this.currentLevel();
    const res = evaluateCircuit(level, this.wires);
    this.evalResult = res;

    this.renderTruthTable(res);
    this.updateTutorialBanner();

    if (!triggerFeedback) return;

    // Check if player triggered a formal fallacy into a Validator
    if (res.triggeredFallacy) {
      const sig = `${level.id}:${res.triggeredFallacy.ruleId}:${res.triggeredFallacy.conclusionFormula}`;
      if (sig !== this.lastFallacySignature) {
        this.lastFallacySignature = sig;
        this.playSfx('fallacy');
        this.renderer.triggerShake(8, 0.38);
        const vBox = this.boxes.find((b) => b.node.kind === 'validator');
        if (vBox) {
          this.renderer.spawnBurst(vBox.x + vBox.w / 2, vBox.y + vBox.h / 2, '#ff4d6d', 24);
        }
        this.openFallacyAlertModal(level, res.triggeredFallacy.ruleId);
      }
      return;
    }

    // Check if level is completely solved!
    if (res.levelSolved && !this.levelSolvedAnnounced) {
      this.levelSolvedAnnounced = true;
      const firstClear = !this.completedLevels.has(level.id);
      this.completedLevels.add(level.id);
      this.score += firstClear ? (level.isCoffeeBreak ? 300 : 150) : 50;
      this.updateScoreDisplay();
      this.persistSave();

      this.playSfx('valid');
      setTimeout(() => this.playSfx('complete'), 240);

      for (const box of this.boxes) {
        if (box.node.kind === 'validator' || box.node.kind === 'trap') {
          this.renderer.spawnBurst(box.x + box.w / 2, box.y + box.h / 2, '#39ff88', 28);
        }
      }

      setTimeout(() => {
        if (this.levelSolvedAnnounced && this.screen === 'playing') {
          this.openLevelCompleteModal(level);
        }
      }, 650);
    }
  }

  private getActiveTutorialStep(): TutorialStep | null {
    const level = this.currentLevel();
    if (!level.tutorialSteps || level.tutorialSteps.length === 0) return null;
    if (this.evalResult?.levelSolved) return null;

    // Level 1 progressive tutorial step detection
    const p1ToG1 = this.wires.some((w) => w.fromNodeId === 'p1' && w.toNodeId === 'g1');
    const p2ToG1 = this.wires.some((w) => w.fromNodeId === 'p2' && w.toNodeId === 'g1');

    if (!p1ToG1) return level.tutorialSteps[0];
    if (!p2ToG1) return level.tutorialSteps[1];
    return level.tutorialSteps[2];
  }

  private updateTutorialBanner(): void {
    const step = this.getActiveTutorialStep();
    if (step && this.screen === 'playing') {
      this.tutStepBadge.textContent = step.badge;
      this.tutText.textContent = step.text;
      this.tutorialBanner.classList.add('visible');
    } else {
      this.tutorialBanner.classList.remove('visible');
    }
  }

  private renderTruthTable(res: CircuitEvaluationResult): void {
    const tt = res.truthTable;
    const level = this.currentLevel();

    // Update status badge
    this.validatorStatus.className = 'status-pill';
    if (tt.status === 'invalid') {
      this.validatorStatus.classList.add('invalid');
      this.validatorStatus.textContent = 'FALLACY!';
    } else if (res.levelSolved && level.goal.requiredValidators.length === 0) {
      this.validatorStatus.classList.add('valid');
      this.validatorStatus.textContent = 'TRAPPED ✓';
    } else if (tt.status === 'valid') {
      this.validatorStatus.classList.add('valid');
      this.validatorStatus.textContent = 'VALID ✓';
    } else {
      this.validatorStatus.textContent = 'AWAITING';
    }

    const headers = [
      ...tt.vars,
      ...tt.premises,
      ...tt.extraCols,
      tt.conclusionLabel,
    ];

    const thead = `<thead><tr>${headers
      .map((h, idx) => {
        const isConcl = idx === headers.length - 1;
        return `<th class="${isConcl ? 'col-conclusion' : ''}">${escapeHtml(h)}</th>`;
      })
      .join('')}</tr></thead>`;

    const tbody = `<tbody>${tt.rows
      .map((row) => {
        const rowClass = row.isCounterexample
          ? 'row-counterexample'
          : row.isValidMatch
            ? 'row-valid'
            : '';
        const cells: boolean[] = [
          ...tt.vars.map((v) => Boolean(row.assignment[v])),
          ...row.premiseValues,
          ...row.extraValues,
          Boolean(row.conclusionValue),
        ];
        return `<tr class="${rowClass}">${cells
          .map((val) => `<td class="${val ? 'val-t' : 'val-f'}">${val ? 'T' : 'F'}</td>`)
          .join('')}</tr>`;
      })
      .join('')}</tbody>`;

    this.truthTableWrap.innerHTML = `<table class="truth-table">${thead}${tbody}</table>`;

    if (tt.status === 'invalid') {
      this.tableLegend.innerHTML =
        '<strong class="red">COUNTEREXAMPLE FOUND!</strong> In the red row, all premises are True (T), yet the conclusion is False (F). That proves the deduction is invalid!';
    } else if (res.levelSolved && level.goal.requiredValidators.length === 0) {
      this.tableLegend.innerHTML =
        '<strong class="green">FALLACY QUARANTINED!</strong> You trapped the invalid inference before it could corrupt the proof.';
    } else if (tt.status === 'valid') {
      this.tableLegend.innerHTML =
        '<strong class="green">AIRTIGHT PROOF!</strong> Every highlighted neon-green row where all premises are True also makes the conclusion True.';
    } else {
      this.tableLegend.innerHTML =
        'Wire premises through gates to test validity. <strong class="green">Green</strong> = valid entailment; <strong class="red">Red</strong> = counterexample fallacy.';
    }
  }

  private openModal(html: string, theme: 'cyan' | 'green' | 'amber' | 'red' = 'cyan'): void {
    this.modalBox.className = `modal-box theme-${theme}`;
    this.modalBox.innerHTML = html;
    this.modalBackdrop.classList.add('open');
  }

  private closeModal(): void {
    this.modalBackdrop.classList.remove('open');
  }

  private openConceptIntroModal(level: LevelDef): void {
    const intro = level.intro;
    if (!intro) return;
    this.openModal(
      `
      <div class="modal-kicker">${escapeHtml(intro.kicker)}</div>
      <h2 class="modal-title">${escapeHtml(intro.title)}</h2>
      <div class="modal-formula">${escapeHtml(intro.formula)}</div>
      <div class="modal-body">${escapeHtml(intro.body)}</div>
      <div class="modal-example">${escapeHtml(intro.example)}</div>
      <div class="modal-footer">
        <button id="modal-ok-btn" class="primary-btn" type="button">GOT IT — LET'S WIRE!</button>
      </div>
      `,
      intro.theme,
    );
    document.getElementById('modal-ok-btn')?.addEventListener('click', () => {
      this.playSfx('click');
      this.closeModal();
    });
  }

  private openFallacyAlertModal(level: LevelDef, ruleId: GateRuleId): void {
    const custom = level.fallacyExplanations?.[ruleId];
    const fallback =
      ruleId === 'denying_antecedent'
        ? DEFAULT_FALLACY_INFO.denying_antecedent
        : DEFAULT_FALLACY_INFO.affirming_consequent;
    const info = custom ?? fallback;

    this.openModal(
      `
      <div class="modal-kicker">FORMAL FALLACY DETECTED</div>
      <h2 class="modal-title">${escapeHtml(info.title)}</h2>
      <div class="modal-formula">${escapeHtml(info.formula)}</div>
      <div class="modal-body">${escapeHtml(info.body)}</div>
      <div class="modal-example">${escapeHtml(info.counterexample)}</div>
      <div class="modal-footer">
        <button id="modal-fix-btn" class="secondary-btn" type="button">REMOVE RED WIRE</button>
        <button id="modal-close-btn" class="primary-btn" type="button">INSPECT TABLE</button>
      </div>
      `,
      'red',
    );

    document.getElementById('modal-fix-btn')?.addEventListener('click', () => {
      this.playSfx('disconnect');
      // Remove wires plugged into validator nodes that are in fallacy state
      const badValidatorIds = new Set(
        level.nodes
          .filter((n) => n.kind === 'validator' && this.evalResult?.nodeStates[n.id]?.status === 'fallacy')
          .map((n) => n.id),
      );
      this.wires = this.wires.filter((w) => !badValidatorIds.has(w.toNodeId));
      this.lastFallacySignature = '';
      this.recomputeCircuit(false);
      this.closeModal();
    });

    document.getElementById('modal-close-btn')?.addEventListener('click', () => {
      this.playSfx('click');
      this.closeModal();
    });
  }

  private openLevelCompleteModal(level: LevelDef): void {
    const isLast = this.levelIndex >= LEVELS.length - 1;
    this.openModal(
      `
      <div class="modal-kicker">${level.isCoffeeBreak ? 'CHALLENGE COMPLETE!' : 'PROOF VERIFIED!'}</div>
      <h2 class="modal-title">${escapeHtml(level.name)}</h2>
      <div class="modal-formula">SCORE: ${this.score}  |  PROOFS SOLVED: ${this.completedLevels.size}/${LEVELS.length}</div>
      <div class="modal-body">${escapeHtml(level.completionSummary)}</div>
      <div class="modal-footer">
        <button id="modal-stay-btn" class="secondary-btn" type="button">STAY ON BOARD</button>
        <button id="modal-next-btn" class="primary-btn" type="button">${isLast ? 'PLAY AGAIN (LVL 1)' : 'NEXT PROOF →'}</button>
      </div>
      `,
      'green',
    );

    document.getElementById('modal-stay-btn')?.addEventListener('click', () => {
      this.playSfx('click');
      this.closeModal();
    });

    document.getElementById('modal-next-btn')?.addEventListener('click', () => {
      this.playSfx('click');
      this.closeModal();
      this.loadLevel(isLast ? 0 : this.levelIndex + 1, true);
    });
  }

  private openGlossaryModal(): void {
    const itemsHtml = GLOSSARY_ENTRIES.map(
      (g) => `
      <div class="glossary-item">
        <div class="glossary-head">
          <span class="glossary-name">${escapeHtml(g.term)}</span>
          <span class="glossary-tag ${g.tagKind}">${escapeHtml(g.tag)}</span>
        </div>
        <div class="modal-formula" style="margin:6px 0;padding:6px 8px;font-size:13px;">${escapeHtml(g.formula)}</div>
        <div style="font-size:13.5px;color:#d8e8f2;line-height:1.4;">${escapeHtml(g.plainMeaning)}</div>
        <div style="font-size:12.5px;color:#9eb7c7;margin-top:4px;line-height:1.35;"><em>Example:</em> ${escapeHtml(g.example)}</div>
      </div>`,
    ).join('');

    this.openModal(
      `
      <div class="modal-kicker">K-12 SYMBOLIC LOGIC HANDBOOK</div>
      <h2 class="modal-title">Logic Glossary &amp; Rules</h2>
      ${itemsHtml}
      <div class="modal-footer">
        <button id="modal-close-btn" class="primary-btn" type="button">CLOSE GLOSSARY</button>
      </div>
      `,
      'amber',
    );

    document.getElementById('modal-close-btn')?.addEventListener('click', () => {
      this.playSfx('click');
      this.closeModal();
    });
  }

  private openLevelSelectModal(): void {
    const cards = LEVELS.map((lvl) => {
      const done = this.completedLevels.has(lvl.id);
      return `
        <button class="level-card-btn ${done ? 'done' : ''}" data-lvl="${lvl.index}" type="button">
          <div class="level-card-num">${escapeHtml(lvl.badge)} ${done ? '✓ SOLVED' : ''}</div>
          <div class="level-card-name">${escapeHtml(lvl.name)}</div>
          <div class="level-card-sub">${escapeHtml(lvl.tableVars.join(', '))} Truth Table</div>
        </button>`;
    }).join('');

    this.openModal(
      `
      <div class="modal-kicker">PROOF CIRCUIT CAMPAIGN</div>
      <h2 class="modal-title">Select a Level</h2>
      <div class="level-grid">${cards}</div>
      <div class="modal-footer">
        <button id="modal-close-btn" class="secondary-btn" type="button">CLOSE</button>
      </div>
      `,
      'cyan',
    );

    this.modalBox.querySelectorAll<HTMLButtonElement>('[data-lvl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.lvl || '0');
        this.playSfx('click');
        this.closeModal();
        this.screen = 'playing';
        this.titleOverlay.classList.add('hidden');
        this.loadLevel(idx, true);
      });
    });

    document.getElementById('modal-close-btn')?.addEventListener('click', () => {
      this.playSfx('click');
      this.closeModal();
    });
  }

  private step(dt: number): void {
    this.renderer.update(dt);
    const level = this.currentLevel();
    const nodeStates = this.evalResult?.nodeStates ?? {};
    const activeTut = this.screen === 'playing' ? this.getActiveTutorialStep() : null;

    this.renderer.render(
      level,
      this.boxes,
      this.wires,
      nodeStates,
      this.dragWire,
      this.selectedPort,
      this.hoverWireId,
      activeTut,
    );
  }

  private loop(ts: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    if (!this.paused) {
      this.step(dt);
    }
    this.rafId = requestAnimationFrame((next) => this.loop(next));
  }

  private getSnapshot(): GameStateSnapshot {
    const level = this.currentLevel();
    return {
      screen: this.screen,
      levelIndex: this.levelIndex,
      levelId: level.id,
      score: this.score,
      lives: 3,
      wireCount: this.wires.length,
      completedLevels: Array.from(this.completedLevels),
      validatorStatus: this.evalResult?.truthTable.status ?? 'awaiting',
      trappedCount: this.evalResult?.trappedGateIds.length ?? 0,
      player: { x: Math.round(this.pointerPos.x), y: Math.round(this.pointerPos.y) },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      startGame(levelIndex = 0) {
        self.startGame(levelIndex);
      },
      loadLevel(levelIndex: number) {
        self.loadLevel(levelIndex, false);
      },
      clearWires() {
        self.clearWires();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
    };
    window.game = handle;
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Boot once DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new TruthTableRouterApp());
} else {
  new TruthTableRouterApp();
}
