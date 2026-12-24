import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { DEFAULT_SAVE, SCENARIOS, TOOL_META } from './data';
import { createModalController } from './modals';
import { StudioRenderer } from './renderer';
import type {
  AppraisalMode,
  CelebrationParticle,
  ConceptId,
  CopingToolId,
  DistractionBubble,
  GameStateSnapshot,
  PlacedWeight,
  ReframeCard,
  SaveProgress,
  ScenarioDef,
  ScreenState,
  ThoughtLayer,
} from './types';

const SAVE_KEY = 'pulse_perspective_progress_v1';

class PulsePerspectiveGame {
  private canvas: HTMLCanvasElement;
  private portraitCanvas: HTMLCanvasElement;
  private ecgCanvas: HTMLCanvasElement;
  private renderer = new StudioRenderer();
  private audio = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.62,
    muteStorageKey: 'pulse_perspective_muted',
  });
  private modals: ReturnType<typeof createModalController>;

  // DOM references
  private uiLayer: HTMLElement;
  private titleScreen: HTMLElement;
  private titleScenariosEl: HTMLElement;
  private cardTrayEl: HTMLElement;
  private toolkitRowEl: HTMLElement;
  private dragGhostEl: HTMLElement;
  private feedbackToastEl: HTMLElement;
  private hudScenarioName: HTMLElement;
  private hudLayerProgress: HTMLElement;
  private hudBpm: HTMLElement;
  private hudAppraisal: HTMLElement;
  private hudTimer: HTMLElement;
  private hudScore: HTMLElement;
  private triThoughtEl: HTMLElement;
  private triFeelingEl: HTMLElement;
  private triActionEl: HTMLElement;
  private triNodes: HTMLElement[];
  private muteBtn: HTMLButtonElement;
  private dockPromptEl: HTMLElement;

  // Game state
  private save: SaveProgress = structuredClone(DEFAULT_SAVE);
  private screen: ScreenState = 'title';
  private selectedScenarioIdx = 0;
  private scenario: ScenarioDef = SCENARIOS[0];
  private layerIdx = 0;
  private score = 0;
  private lives = 3;
  private timeRemaining = 90;
  private paused = false;
  private time = 0;

  // Physics & physiology
  private scaleAngle = -0.24; // radians
  private scaleVelocity = 0;
  private fearWeight = 5;
  private reframeWeight = 0;
  private bpm = 122;
  private targetBpm = 122;
  private appraisal: AppraisalMode = 'threat';
  private expression = 0; // 0 nervous, 1 curious, 2 calm, 3 confident
  private placedWeights: PlacedWeight[] = [];
  private usedCardIds = new Set<string>();
  private hintedCardId: string | null = null;
  private layerAdvancing = false;
  private layerAdvanceTimer = 0;

  // Distractions & particles
  private distractions: DistractionBubble[] = [];
  private nextDistractionId = 1;
  private distractionCooldown = 4.5;
  private heartbeatTimer = 0;
  private clockTickTimer = 0;
  private particles: CelebrationParticle[] = [];
  private toastTimer = 0;

  // Dragging state
  private draggingCard: ReframeCard | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private dragOverRightPan = false;
  private activePointerId: number | null = null;

  // Audio readiness
  private audioUnlocked = false;
  private rafId: number | null = null;
  private lastFrameMs = 0;

  constructor() {
    this.canvas = document.getElementById('studio-canvas') as HTMLCanvasElement;
    this.portraitCanvas = document.getElementById('portrait-canvas') as HTMLCanvasElement;
    this.ecgCanvas = document.getElementById('ecg-canvas') as HTMLCanvasElement;
    this.uiLayer = document.getElementById('ui-layer')!;
    this.titleScreen = document.getElementById('title-screen')!;
    this.titleScenariosEl = document.getElementById('title-scenarios')!;
    this.cardTrayEl = document.getElementById('card-tray')!;
    this.toolkitRowEl = document.getElementById('toolkit-row')!;
    this.dragGhostEl = document.getElementById('drag-ghost')!;
    this.feedbackToastEl = document.getElementById('feedback-toast')!;
    this.hudScenarioName = document.getElementById('hud-scenario-name')!;
    this.hudLayerProgress = document.getElementById('hud-layer-progress')!;
    this.hudBpm = document.getElementById('hud-bpm')!;
    this.hudAppraisal = document.getElementById('hud-appraisal')!;
    this.hudTimer = document.getElementById('hud-timer')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.triThoughtEl = document.getElementById('tri-thought-text')!;
    this.triFeelingEl = document.getElementById('tri-feeling-text')!;
    this.triActionEl = document.getElementById('tri-action-text')!;
    this.triNodes = [
      document.getElementById('tri-thought')!,
      document.getElementById('tri-feeling')!,
      document.getElementById('tri-action')!,
    ];
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.dockPromptEl = document.getElementById('dock-prompt')!;

    this.modals = createModalController(
      document.getElementById('modal-backdrop')!,
      document.getElementById('modal-card')!,
      (isOpen) => {
        if (this.screen === 'playing') {
          this.uiLayer.classList.toggle('hidden', isOpen);
        }
      }
    );

    this.bindEvents();
    this.exposeWindowHandle();
  }

  public async init(): Promise<void> {
    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    // Load save state & assets in parallel
    const [loadedSave] = await Promise.all([
      loadState<Partial<SaveProgress>>(SAVE_KEY, DEFAULT_SAVE),
      this.renderer.loadAssets(),
      this.audio.load({
        bgm: 'assets/audio/studio_bgm.mp3',
        pick: 'assets/audio/sfx_card_pick.wav',
        good: 'assets/audio/sfx_reframe_good.wav',
        weak: 'assets/audio/sfx_reframe_weak.wav',
        tip: 'assets/audio/sfx_scale_tip.wav',
        heartbeat: 'assets/audio/sfx_heartbeat.wav',
        tick: 'assets/audio/sfx_clock_tick.wav',
        breath: 'assets/audio/sfx_breath_chime.wav',
        complete: 'assets/audio/sfx_level_complete.wav',
      }),
      document.fonts ? document.fonts.ready : Promise.resolve(),
    ]);

    this.hydrateSave(loadedSave);
    this.renderTitleScenarios();
    this.updateMuteButton();
    this.updateDockPromptForPointer();

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 12000 });

    // Start live animation loop
    this.lastFrameMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
      this.lastFrameMs = now;
      this.step(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private hydrateSave(raw: Partial<SaveProgress> | null): void {
    if (!raw || typeof raw !== 'object') {
      this.save = structuredClone(DEFAULT_SAVE);
      return;
    }
    this.save = {
      schemaVersion: 1,
      completedScenarios: Array.isArray(raw.completedScenarios) ? [...raw.completedScenarios] : [],
      unlockedTools: Array.isArray(raw.unlockedTools) ? [...raw.unlockedTools] : [],
      seenConcepts: Array.isArray(raw.seenConcepts) ? [...raw.seenConcepts] : [],
      tutorialCompleted: Boolean(raw.tutorialCompleted),
      highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
    };
  }

  private persistSave(): void {
    this.save.highScore = Math.max(this.save.highScore, this.score);
    void saveState(SAVE_KEY, this.save);
  }

  private unlockAudioOnGesture(): void {
    if (this.audioUnlocked) return;
    this.audioUnlocked = true;
    this.audio.unlock();
    this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
  }

  private updateMuteButton(): void {
    this.muteBtn.textContent = this.audio.isMuted() ? 'Muted' : 'Sound On';
  }

  private updateDockPromptForPointer(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.dockPromptEl.textContent = isCoarse
      ? 'Tap or drag a Reframe Card onto the right pan to tip the scale!'
      : 'Click or drag an evidence-based Reframe Card onto the right pan!';
  }

  private bindEvents(): void {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.unlockAudioOnGesture();
      this.audio.playSfx('pick');
      this.startScenario(this.selectedScenarioIdx);
    });

    document.getElementById('btn-title-guide')?.addEventListener('click', () => {
      this.unlockAudioOnGesture();
      this.audio.playSfx('pick');
      this.modals.showGlossary(this.save.seenConcepts, () => {});
    });

    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.unlockAudioOnGesture();
      this.audio.playSfx('pick');
      this.paused = true;
      this.modals.showGlossary(this.save.seenConcepts, () => {
        this.paused = false;
      });
    });

    this.muteBtn.addEventListener('click', () => {
      this.unlockAudioOnGesture();
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    document.getElementById('btn-menu')?.addEventListener('click', () => {
      this.unlockAudioOnGesture();
      this.audio.playSfx('pick');
      this.returnToTitle();
    });

    // Canvas click/tap for dismissing distraction bubbles
    this.canvas.addEventListener('pointerdown', (e) => {
      this.unlockAudioOnGesture();
      if (this.screen !== 'playing' || this.paused) return;
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      this.tryDismissDistraction(x, y, rect.width, rect.height);
    });

    // Global pointer move/up for card dragging
    window.addEventListener('pointermove', (e) => {
      if (!this.draggingCard || e.pointerId !== this.activePointerId) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (!this.dragMoved && Math.hypot(dx, dy) > 10) {
        this.dragMoved = true;
        this.dragGhostEl.textContent = this.draggingCard.text;
        this.dragGhostEl.classList.remove('hidden');
      }
      if (this.dragMoved) {
        this.dragGhostEl.style.left = `${e.clientX}px`;
        this.dragGhostEl.style.top = `${e.clientY}px`;
        this.dragOverRightPan = this.isPointOverRightPan(e.clientX, e.clientY);
      }
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.draggingCard || e.pointerId !== this.activePointerId) return;
      const card = this.draggingCard;
      const wasDrag = this.dragMoved;
      const overRight = this.isPointOverRightPan(e.clientX, e.clientY);

      this.draggingCard = null;
      this.activePointerId = null;
      this.dragMoved = false;
      this.dragOverRightPan = false;
      this.dragGhostEl.classList.add('hidden');

      if (!wasDrag || overRight) {
        this.applyReframeCard(card);
      }
    });

    window.addEventListener('pointercancel', () => {
      this.draggingCard = null;
      this.activePointerId = null;
      this.dragMoved = false;
      this.dragOverRightPan = false;
      this.dragGhostEl.classList.add('hidden');
    });

    // Keyboard shortcuts (1-4 to pick cards, M to mute, Esc to close guide)
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.unlockAudioOnGesture();
        this.startScenario(this.selectedScenarioIdx);
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteButton();
        return;
      }
      if (this.screen === 'playing' && !this.paused && !this.modals.isOpen()) {
        const layer = this.getCurrentLayer();
        if (!layer) return;
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < layer.cards.length) {
          const card = layer.cards[idx];
          if (!this.usedCardIds.has(card.id)) {
            this.unlockAudioOnGesture();
            this.applyReframeCard(card);
          }
          return;
        }
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          const nextCard = layer.cards.find((c) => !this.usedCardIds.has(c.id));
          if (nextCard) {
            e.preventDefault();
            this.unlockAudioOnGesture();
            this.applyReframeCard(nextCard);
          }
        }
      }
    });
  }

  private resizeCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
  }

  private renderTitleScenarios(): void {
    this.titleScenariosEl.innerHTML = SCENARIOS.map((sc, i) => {
      const selected = i === this.selectedScenarioIdx ? 'selected' : '';
      const completed = this.save.completedScenarios.includes(sc.id) ? 'completed' : '';
      return `
        <button class="scenario-chip ${selected} ${completed}" data-idx="${i}" type="button">
          <strong>${sc.shortTitle}</strong>
          <span style="font-size:11px;color:#6E5952;">${sc.layers.length} Thoughts</span>
        </button>
      `;
    }).join('');

    this.titleScenariosEl.querySelectorAll<HTMLButtonElement>('.scenario-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.unlockAudioOnGesture();
        this.audio.playSfx('pick');
        this.selectedScenarioIdx = Number(btn.dataset.idx) || 0;
        this.renderTitleScenarios();
      });
    });
  }

  private returnToTitle(): void {
    this.modals.close();
    this.screen = 'title';
    this.paused = false;
    this.distractions = [];
    this.uiLayer.classList.add('hidden');
    this.titleScreen.classList.remove('hidden');
    this.renderTitleScenarios();
  }

  public startScenario(index: number): void {
    this.selectedScenarioIdx = Math.max(0, Math.min(SCENARIOS.length - 1, index));
    this.scenario = SCENARIOS[this.selectedScenarioIdx];
    this.screen = 'playing';
    this.layerIdx = 0;
    this.score = 0;
    this.lives = 3;
    this.timeRemaining = this.scenario.durationSec;
    this.bpm = this.scenario.startBpm;
    this.targetBpm = this.scenario.startBpm;
    this.distractions = [];
    this.particles = [];
    this.layerAdvancing = false;
    this.paused = false;

    this.titleScreen.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');
    this.hudScenarioName.textContent = this.scenario.title;

    this.loadLayer(0);
    this.renderToolkit();

    // First-time interactive tutorial before Scenario 1
    if (!this.save.tutorialCompleted && this.selectedScenarioIdx === 0) {
      this.paused = true;
      this.modals.showTutorial(() => {
        this.save.tutorialCompleted = true;
        this.markConceptSeen('arousal_appraisal');
        this.markConceptSeen('thought_triangle');
        this.persistSave();
        this.paused = false;
        this.maybeShowLayerConcept();
      });
    } else {
      this.maybeShowLayerConcept();
    }
  }

  private getCurrentLayer(): ThoughtLayer | null {
    return this.scenario.layers[this.layerIdx] ?? null;
  }

  private loadLayer(idx: number): void {
    this.layerIdx = idx;
    const layer = this.getCurrentLayer();
    if (!layer) return;

    this.fearWeight = layer.fearWeight;
    this.reframeWeight = 0;
    this.placedWeights = [];
    this.usedCardIds.clear();
    this.hintedCardId = null;
    this.layerAdvancing = false;
    this.layerAdvanceTimer = 0;

    // Tip scale toward fear pan to dramatize the incoming anxious thought
    this.scaleAngle = -0.25;
    this.scaleVelocity = -0.35;
    this.updateAppraisalState();
    this.renderCardTray();
    this.updateHud();
  }

  private markConceptSeen(id: ConceptId): void {
    if (!this.save.seenConcepts.includes(id)) {
      this.save.seenConcepts.push(id);
    }
  }

  private maybeShowLayerConcept(): void {
    const layer = this.getCurrentLayer();
    if (!layer?.conceptId) return;
    if (this.save.seenConcepts.includes(layer.conceptId)) return;

    this.paused = true;
    const cid = layer.conceptId;
    this.markConceptSeen(cid);
    this.persistSave();
    this.modals.showConcept(cid, () => {
      this.paused = false;
    });
  }

  private renderCardTray(): void {
    const layer = this.getCurrentLayer();
    if (!layer) return;

    this.cardTrayEl.innerHTML = layer.cards
      .map((card) => {
        const used = this.usedCardIds.has(card.id);
        const isHinted = this.hintedCardId === card.id && !used;
        const tagClass = used
          ? card.kind === 'trap'
            ? 'trap-revealed'
            : 'good-revealed'
          : '';
        const tagText = used
          ? card.kind === 'trap'
            ? `${card.tag} (${card.weight})`
            : `${card.tag} (+${card.weight})`
          : card.kind === 'trap'
            ? 'Inner Reflex'
            : card.tag;

        return `
          <button
            class="reframe-card ${used ? 'used' : ''} ${isHinted ? 'hint-glow' : ''}"
            data-card-id="${card.id}"
            type="button"
            ${used ? 'disabled' : ''}
          >
            <div class="card-top-row">
              <span class="card-tag ${tagClass}">${tagText}</span>
              ${isHinted ? '<span class="card-tag good-revealed">★ Best Cue</span>' : ''}
            </div>
            <div class="card-text">${card.text}</div>
          </button>
        `;
      })
      .join('');

    this.cardTrayEl.querySelectorAll<HTMLButtonElement>('.reframe-card').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        this.unlockAudioOnGesture();
        const cid = btn.dataset.cardId;
        const card = layer.cards.find((c) => c.id === cid);
        if (!card || this.usedCardIds.has(card.id) || this.paused || this.layerAdvancing) return;

        this.audio.playSfx('pick', { volume: 0.45 });
        this.draggingCard = card;
        this.activePointerId = e.pointerId;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.dragMoved = false;
        this.dragOverRightPan = false;
      });
    });
  }

  private renderToolkit(): void {
    const allTools: CopingToolId[] = ['box_breathing', 'grounding_54321', 'cue_cards'];
    this.toolkitRowEl.innerHTML = allTools
      .map((tid) => {
        const unlocked = this.save.unlockedTools.includes(tid);
        const meta = TOOL_META[tid];
        return `
          <button
            class="btn btn-soft ${unlocked ? 'active-tool' : ''}"
            data-tool="${tid}"
            type="button"
            title="${unlocked ? meta.desc : 'Complete scenarios to unlock!'}"
            ${unlocked ? '' : 'disabled style="opacity:0.55;cursor:not-allowed;"'}
          >
            ${unlocked ? meta.short : `🔒 ${meta.short}`}
          </button>
        `;
      })
      .join('');

    this.toolkitRowEl.querySelectorAll<HTMLButtonElement>('button[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.tool as CopingToolId;
        if (!this.save.unlockedTools.includes(tid) || this.paused || this.layerAdvancing) return;
        this.unlockAudioOnGesture();
        this.activateCopingTool(tid);
      });
    });
  }

  private activateCopingTool(tid: CopingToolId): void {
    if (tid === 'box_breathing') {
      this.paused = true;
      this.modals.showBoxBreathing(
        () => this.audio.playSfx('breath', { volume: 0.45 }),
        () => {
          this.paused = false;
          this.timeRemaining = Math.min(this.scenario.durationSec, this.timeRemaining + 14);
          this.reframeWeight += 2;
          this.placedWeights.push({
            id: `tool_breath_${Date.now()}`,
            label: 'Box Breath',
            weight: 2,
            kind: 'tool',
            dropProgress: 0,
          });
          this.scaleVelocity += 0.9;
          this.score += 35;
          this.audio.playSfx('good');
          this.showToast('Box Breathing steadied your pulse (+14s buffer & +2 counterweight)!', 'good');
          this.checkLayerTipped();
        },
        () => {
          this.paused = false;
        }
      );
    } else if (tid === 'grounding_54321') {
      this.paused = true;
      this.modals.showGrounding(
        () => this.audio.playSfx('pick', { volume: 0.5 }),
        () => {
          this.paused = false;
          this.distractions = [];
          this.reframeWeight += 2;
          this.placedWeights.push({
            id: `tool_ground_${Date.now()}`,
            label: 'Grounded',
            weight: 2,
            kind: 'tool',
            dropProgress: 0,
          });
          this.scaleVelocity += 0.9;
          this.score += 35;
          this.audio.playSfx('good');
          this.showToast('5-4-3-2-1 Grounding cleared distractions & added +2 focus!', 'good');
          this.checkLayerTipped();
        },
        () => {
          this.paused = false;
        }
      );
    } else if (tid === 'cue_cards') {
      const layer = this.getCurrentLayer();
      if (!layer) return;
      const best = layer.cards.find((c) => c.kind === 'strong' && !this.usedCardIds.has(c.id));
      if (best) {
        this.hintedCardId = best.id;
        this.audio.playSfx('breath', { volume: 0.45 });
        this.renderCardTray();
        this.showToast('Cue Card highlighted the strongest evidence-based reframe!', 'good');
      } else {
        this.showToast('You already found the strongest reframe on this thought!', 'good');
      }
    }
  }

  private isPointOverRightPan(clientX: number, clientY: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const g = this.renderer.lastScaleGeo;
    const dist = Math.hypot(x - g.rightPanX, y - (g.rightPanY - 24));
    return dist <= g.panRadius + 65;
  }

  private applyReframeCard(card: ReframeCard): void {
    if (this.usedCardIds.has(card.id) || this.layerAdvancing) return;
    this.usedCardIds.add(card.id);

    if (card.kind === 'trap' || card.weight <= 0) {
      this.fearWeight += 1;
      this.lives = Math.max(1, this.lives - 1);
      this.scaleVelocity -= 1.1;
      this.bpm = Math.min(144, this.bpm + 6);
      this.audio.playSfx('weak');
      this.showToast(card.feedback, 'warn');
      navigator.vibrate?.(25);
    } else {
      this.reframeWeight += card.weight;
      this.score += card.kind === 'strong' ? 120 : 70;
      this.placedWeights.push({
        id: card.id,
        label: card.tag,
        weight: card.weight,
        kind: card.kind,
        dropProgress: 0,
      });
      this.scaleVelocity += 0.8 + card.weight * 0.22;
      this.audio.playSfx('good');
      this.showToast(card.feedback, 'good');
      navigator.vibrate?.(12);
      this.spawnParticles(
        this.renderer.lastScaleGeo.rightPanX,
        this.renderer.lastScaleGeo.rightPanY - 20,
        card.kind === 'strong' ? 18 : 10
      );
    }

    this.updateAppraisalState();
    this.renderCardTray();
    this.updateHud();
    this.checkLayerTipped();
  }

  private checkLayerTipped(): void {
    this.updateAppraisalState();
    this.updateHud();

    if (this.reframeWeight >= this.fearWeight && !this.layerAdvancing) {
      this.layerAdvancing = true;
      this.layerAdvanceTimer = 1.45;
      this.score += 100;
      this.audio.playSfx('tip');
      this.distractions.forEach((d) => {
        d.dismissing = true;
      });
      this.spawnParticles(
        this.renderer.lastScaleGeo.cx,
        this.renderer.lastScaleGeo.fulcrumY - 20,
        28
      );
      this.showToast('Scale tipped! Arousal shifted into focused excitement!', 'good');
    }
  }

  private completeScenario(won: boolean): void {
    this.screen = won ? 'victory' : 'gameover';
    this.paused = true;

    let newlyUnlockedTool: string | null = null;
    if (won) {
      this.score += Math.round(this.timeRemaining * 4);
      this.audio.playSfx('complete');
      if (!this.save.completedScenarios.includes(this.scenario.id)) {
        this.save.completedScenarios.push(this.scenario.id);
      }
      if (!this.save.unlockedTools.includes(this.scenario.unlockTool)) {
        this.save.unlockedTools.push(this.scenario.unlockTool);
        newlyUnlockedTool = this.scenario.unlockToolName;
        // Also mark its concept seen when unlocked
        if (this.scenario.unlockTool === 'box_breathing') {
          this.markConceptSeen('box_breathing');
        } else if (this.scenario.unlockTool === 'grounding_54321') {
          this.markConceptSeen('grounding_54321');
        }
      }
      this.persistSave();
    } else {
      this.audio.playSfx('weak');
    }

    const hasNextScenario = this.selectedScenarioIdx < SCENARIOS.length - 1;
    this.modals.showScenarioResult({
      won,
      scenario: this.scenario,
      score: this.score,
      finalBpm: this.bpm,
      hasNextScenario,
      newlyUnlockedTool,
      onNext: () => this.startScenario(this.selectedScenarioIdx + 1),
      onReplay: () => this.startScenario(this.selectedScenarioIdx),
      onMenu: () => this.returnToTitle(),
    });
  }

  private updateAppraisalState(): void {
    const ratio = this.fearWeight > 0 ? this.reframeWeight / this.fearWeight : 1;
    if (ratio >= 1) {
      this.appraisal = 'challenge';
      this.expression = 3; // confident & energized
      this.targetBpm = this.scenario.targetBpm;
    } else if (ratio >= 0.45) {
      this.appraisal = 'balancing';
      this.expression = ratio >= 0.72 ? 2 : 1; // calm or curious
      this.targetBpm =
        this.scenario.startBpm - (this.scenario.startBpm - this.scenario.targetBpm) * ratio * 0.8;
    } else {
      this.appraisal = 'threat';
      this.expression = 0; // nervous
      this.targetBpm = this.scenario.startBpm + Math.max(0, this.distractions.length * 2);
    }
  }

  private updateHud(): void {
    const layer = this.getCurrentLayer();
    this.hudLayerProgress.textContent = `Thought ${this.layerIdx + 1} of ${this.scenario.layers.length}`;
    this.hudBpm.textContent = `${Math.round(this.bpm)} BPM`;
    this.hudTimer.textContent = `${Math.max(0, Math.ceil(this.timeRemaining))}s`;
    this.hudTimer.classList.toggle('urgent', this.timeRemaining <= 15);
    this.hudScore.textContent = `${this.score}`;

    this.hudAppraisal.className = 'appraisal-tag';
    if (this.appraisal === 'challenge') {
      this.hudAppraisal.classList.add('appraisal-challenge');
      this.hudAppraisal.textContent = 'Excited Focus';
    } else if (this.appraisal === 'balancing') {
      this.hudAppraisal.classList.add('appraisal-balancing');
      this.hudAppraisal.textContent = 'Balancing...';
    } else {
      this.hudAppraisal.classList.add('appraisal-threat');
      this.hudAppraisal.textContent = 'Threat Mode';
    }

    if (layer) {
      const tri = this.appraisal === 'challenge' ? layer.challengeTriangle : layer.threatTriangle;
      this.triThoughtEl.textContent = tri.thought;
      this.triFeelingEl.textContent = tri.feeling;
      this.triActionEl.textContent = tri.action;
      this.triNodes.forEach((n) => n.classList.toggle('reframed', this.appraisal === 'challenge'));
    }

    this.renderer.drawPortrait(this.portraitCanvas, this.expression);
  }

  private showToast(msg: string, tone: 'good' | 'warn'): void {
    this.feedbackToastEl.textContent = msg;
    this.feedbackToastEl.className = tone;
    this.toastTimer = 4.2;
  }

  private spawnParticles(x: number, y: number, count: number): void {
    const colors = ['#4FB286', '#F4A261', '#FFD8BE', '#E76F51', '#84C7AE'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        size: 3.5 + Math.random() * 4,
        color: colors[i % colors.length],
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.2,
      });
    }
  }

  private tryDismissDistraction(x: number, y: number, w: number, h: number): void {
    for (const d of this.distractions) {
      if (d.dismissing) continue;
      const px = d.x * w;
      const py = d.y * h;
      if (Math.abs(x - px) < 76 && Math.abs(y - py) < 28) {
        d.dismissing = true;
        this.score += 15;
        this.audio.playSfx('pick', { volume: 0.4, rate: 1.2 });
        this.spawnParticles(px, py, 8);
        this.updateAppraisalState();
        this.updateHud();
        return;
      }
    }
  }

  private spawnDistraction(): void {
    if (this.scenario.distractionTheme === 'none' && this.layerIdx === 0) return;
    if (this.distractions.length >= 3 || this.appraisal === 'challenge') return;
    const phrases = this.scenario.distractionPhrases;
    if (!phrases.length) return;
    const text = phrases[Math.floor(Math.random() * phrases.length)];
    const fromLeft = Math.random() < 0.5;
    this.distractions.push({
      id: this.nextDistractionId++,
      text,
      x: fromLeft ? 0.14 + Math.random() * 0.12 : 0.74 + Math.random() * 0.12,
      y: 0.25 + Math.random() * 0.2,
      vx: (fromLeft ? 1 : -1) * 0.008,
      vy: 0.004,
      radius: 46,
      alpha: 0.05,
      dismissing: false,
    });
    this.updateAppraisalState();
  }

  public step(dt: number): void {
    this.time += dt;

    // Gentle idle scale sway on title screen
    if (this.screen === 'title') {
      this.scaleAngle = Math.sin(this.time * 1.1) * 0.12;
      this.bpm = 96 + Math.sin(this.time * 0.8) * 6;
      this.renderer.stepEcg(dt, this.bpm);
      return;
    }

    // Update ECG even while modal is open so the studio feels alive
    this.bpm += (this.targetBpm - this.bpm) * Math.min(1, dt * 2.5);
    this.renderer.stepEcg(dt, this.bpm);

    // Animate placed weight blocks dropping into pan
    for (const pw of this.placedWeights) {
      if (pw.dropProgress < 1) {
        pw.dropProgress = Math.min(1, pw.dropProgress + dt * 4.2);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 190 * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Balance scale damped spring physics
    const diff = this.reframeWeight - this.fearWeight;
    const targetAngle = Math.max(-0.34, Math.min(0.28, (diff / Math.max(1, this.fearWeight)) * 0.28));
    const stiffness = 26;
    const damping = 5.4;
    const accel = (targetAngle - this.scaleAngle) * stiffness - this.scaleVelocity * damping;
    this.scaleVelocity += accel * dt;
    this.scaleAngle += this.scaleVelocity * dt;

    if (this.paused || this.screen !== 'playing') return;

    // Toast fade timer
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.feedbackToastEl.classList.add('hidden');
      }
    }

    // Advance layer after tipping celebration
    if (this.layerAdvancing) {
      this.layerAdvanceTimer -= dt;
      if (this.layerAdvanceTimer <= 0) {
        if (this.layerIdx + 1 < this.scenario.layers.length) {
          this.loadLayer(this.layerIdx + 1);
          this.maybeShowLayerConcept();
        } else {
          this.completeScenario(true);
        }
      }
      return;
    }

    // Countdown timer
    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.updateHud();
      this.completeScenario(false);
      return;
    }

    // Subtle heartbeat & clock tick SFX
    const beatInterval = 60 / Math.max(60, this.bpm);
    this.heartbeatTimer += dt;
    if (this.heartbeatTimer >= beatInterval) {
      this.heartbeatTimer = 0;
      if (this.appraisal === 'threat') {
        this.audio.playSfx('heartbeat', { volume: 0.22, minGapMs: 350 });
      }
    }

    if (this.scenario.distractionTheme === 'clock' && this.appraisal !== 'challenge') {
      this.clockTickTimer += dt;
      if (this.clockTickTimer >= 1.5) {
        this.clockTickTimer = 0;
        this.audio.playSfx('tick', { volume: 0.16, minGapMs: 900 });
      }
    }

    // Distraction bubbles
    this.distractionCooldown -= dt;
    if (this.distractionCooldown <= 0) {
      this.distractionCooldown = this.scenario.distractionTheme === 'none' ? 7.5 : 5.2;
      this.spawnDistraction();
    }

    for (let i = this.distractions.length - 1; i >= 0; i--) {
      const d = this.distractions[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.dismissing) {
        d.alpha -= dt * 2.8;
        if (d.alpha <= 0) this.distractions.splice(i, 1);
      } else {
        d.alpha = Math.min(0.95, d.alpha + dt * 1.4);
        if (d.y > 0.56) d.dismissing = true;
      }
    }

    this.updateHud();
  }

  private render(): void {
    this.renderer.drawStudio(this.canvas, {
      time: this.time,
      angle: this.scaleAngle,
      appraisal: this.appraisal,
      fearWeight: this.fearWeight,
      reframeWeight: this.reframeWeight,
      layer: this.getCurrentLayer(),
      placedWeights: this.placedWeights,
      distractions: this.distractions,
      particles: this.particles,
      isDraggingCard: this.dragMoved,
      dragOverRightPan: this.dragOverRightPan,
      bpm: this.bpm,
      screen: this.screen,
    });

    if (this.screen === 'playing') {
      this.renderer.drawEcg(this.ecgCanvas, this.appraisal);
    }
  }

  private getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      scenarioId: this.scenario.id,
      layerIndex: this.layerIdx,
      bpm: Math.round(this.bpm),
      appraisal: this.appraisal,
      fearWeight: this.fearWeight,
      reframeWeight: this.reframeWeight,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      paused: this.paused,
      player: {
        expression: this.expression,
        unlockedTools: [...this.save.unlockedTools],
      },
    };
  }

  private exposeWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.render();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      selectScenario(id: string): void {
        const idx = SCENARIOS.findIndex((s) => s.id === id);
        if (idx >= 0) {
          self.startScenario(idx);
        }
      },
    };
  }
}

const game = new PulsePerspectiveGame();
void game.init();
