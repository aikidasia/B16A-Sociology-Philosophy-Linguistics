import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { GameAudio } from './audio';
import { CONCEPT_ORDER, CONCEPTS, TUTORIAL_STEPS } from './concepts';
import {
  buildCascadePackets,
  computeGraphMetrics,
  validateBridge,
} from './graphEngine';
import { LEVELS } from './levels';
import { GraphRenderer } from './renderer';
import type {
  BridgeEdge,
  CascadePacket,
  ConceptId,
  EchoRing,
  GameStateSnapshot,
  GraphMetrics,
  LevelDef,
  NodeDef,
  ResistanceFlash,
  SaveData,
  ScreenState,
  ToolId,
} from './types';

const SAVE_KEY = 'weak_ties_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedLevels: [],
  bestDistances: {},
  unlockedConcepts: ['bonding_tie'],
  tutorialCompleted: false,
  currentLevelIndex: 0,
};

const LEVEL_TAKEAWAYS: Record<number, string> = {
  1: 'Just a couple of Weak-Tie Bridges unlocked trapped job leads in both neighborhoods and cut Information Distance in half!',
  2: 'Only 3 cross-cluster bridges turned three isolated Echo Isles into a connected small-world town where every career lead reaches everyone.',
  3: 'Warm Introductions via shared hobbies broke through Echo Chamber Resistance—showing how common ground builds bridging trust.',
  4: 'You united all five districts of Metro Grid! Combining Weak Ties, Warm Introductions, Community Bulletins, and Informational Interviews creates real bridging social capital.',
};

class WeakTiesGame {
  private canvas: HTMLCanvasElement;
  private renderer: GraphRenderer;
  private audio: GameAudio;

  // Persistent state
  private save: SaveData = structuredClone(DEFAULT_SAVE);

  // Runtime state
  private screen: ScreenState = 'title';
  private levelIndex = 0;
  private bridges: BridgeEdge[] = [];
  private initialDistance = 4.5;
  private metrics: GraphMetrics;
  private activeTool: ToolId = 'wire';
  private clearedClusters = new Set<string>();
  private bulletinNodeIds = new Set<string>();
  private interviewedNodes = new Set<string>();
  private bulletinChargesLeft = 0;
  private interviewChargesLeft = 0;

  // Tutorial & modals
  private tutorialStep = 0; // 0..2 active on Level 1, -1 inactive
  private activeModal: 'none' | 'concept' | 'glossary' | 'complete' = 'none';
  private pendingConceptQueue: ConceptId[] = [];
  private levelCompletePendingTimer = -1;

  // Pointer & interaction
  private selectedNodeId: string | null = null;
  private hoveredNodeId: string | null = null;
  private hoveredBridgeId: string | null = null;
  private draggingFromNodeId: string | null = null;
  private dragMoved = false;
  private pointerDownPos = { x: 0, y: 0 };
  private pointerPos = { x: 0, y: 0 };
  private isTouchDevice = false;

  // Animations & timers
  private time = 0;
  private paused = false;
  private rafId = 0;
  private lastFrameMs = 0;
  private echoSpawnTimer = 0;
  private cascadePackets: CascadePacket[] = [];
  private echoRings: EchoRing[] = [];
  private resistanceFlashes: ResistanceFlash[] = [];
  private toastTimer = 0;
  private bridgeIdSeq = 1;
  private unsubscribeAutoSave: (() => void) | null = null;

  // Cached DOM refs
  private elHudLayer!: HTMLElement;
  private elTopHud!: HTMLElement;
  private elBottomHud!: HTMLElement;
  private elTitleOverlay!: HTMLElement;
  private elDistrictTag!: HTMLElement;
  private elDistrictName!: HTMLElement;
  private elValBridges!: HTMLElement;
  private elValDistance!: HTMLElement;
  private elValDistanceGoal!: HTMLElement;
  private elValReach!: HTMLElement;
  private elValReachBar!: HTMLElement;
  private elMetricDistance!: HTMLElement;
  private elMetricReach!: HTMLElement;
  private elGlossaryBadge!: HTMLElement;
  private elBtnMute!: HTMLButtonElement;
  private elTooltip!: HTMLElement;
  private elTtName!: HTMLElement;
  private elTtHobby!: HTMLElement;
  private elTtRole!: HTMLElement;
  private elTtStatus!: HTMLElement;
  private elToast!: HTMLElement;
  private elTutorialBar!: HTMLElement;
  private elTutorialTitle!: HTMLElement;
  private elTutorialText!: HTMLElement;
  private elOppLegend!: HTMLElement;
  private elChargesBulletin!: HTMLElement;
  private elChargesInterview!: HTMLElement;
  private elConceptModal!: HTMLElement;
  private elConceptBadge!: HTMLElement;
  private elConceptTitle!: HTMLElement;
  private elConceptSummary!: HTMLElement;
  private elConceptTip!: HTMLElement;
  private elGlossaryModal!: HTMLElement;
  private elGlossaryList!: HTMLElement;
  private elCompleteModal!: HTMLElement;
  private elCompleteBadge!: HTMLElement;
  private elCompleteTitle!: HTMLElement;
  private elStatDistDrop!: HTMLElement;
  private elStatReachFinal!: HTMLElement;
  private elStatBridgesFinal!: HTMLElement;
  private elCompleteTakeaway!: HTMLElement;
  private elBtnNextLevel!: HTMLButtonElement;

  constructor() {
    this.canvas = document.getElementById('graph-canvas') as HTMLCanvasElement;
    this.renderer = new GraphRenderer(this.canvas);
    this.audio = new GameAudio();
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;

    this.metrics = computeGraphMetrics(LEVELS[0], [], new Set());
    this.initialDistance = this.metrics.avgDistance;

    this.bindDom();
    this.bindEvents();
    this.registerWindowHandle();
  }

  async init(): Promise<void> {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        // Proceed with fallback fonts if font loading rejects
      }
    }

    await this.hydrateSave();
    this.loadLevel(0, true);
    this.handleResize();
    this.updateMuteIcon();

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({ [SAVE_KEY]: this.save }),
      { intervalMs: 12000 },
    );

    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          completedLevels: Array.isArray(raw.completedLevels)
            ? raw.completedLevels.filter((n) => Number.isFinite(n))
            : [],
          bestDistances:
            raw.bestDistances && typeof raw.bestDistances === 'object'
              ? raw.bestDistances
              : {},
          unlockedConcepts: Array.isArray(raw.unlockedConcepts)
            ? (raw.unlockedConcepts.filter((c) => c in CONCEPTS) as ConceptId[])
            : ['bonding_tie'],
          tutorialCompleted: Boolean(raw.tutorialCompleted),
          currentLevelIndex:
            Number.isFinite(raw.currentLevelIndex) &&
            raw.currentLevelIndex! >= 0 &&
            raw.currentLevelIndex! < LEVELS.length
              ? raw.currentLevelIndex!
              : 0,
        };
        if (!this.save.unlockedConcepts.includes('bonding_tie')) {
          this.save.unlockedConcepts.push('bonding_tie');
        }
      }
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }
  }

  private persistSave(): void {
    void saveState(SAVE_KEY, this.save);
  }

  private get level(): LevelDef {
    return LEVELS[this.levelIndex];
  }

  private bindDom(): void {
    const q = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
    this.elHudLayer = q('hud-layer');
    this.elTopHud = q('top-hud');
    this.elBottomHud = q('bottom-hud');
    this.elTitleOverlay = q('title-overlay');
    this.elDistrictTag = q('hud-district-tag');
    this.elDistrictName = q('hud-district-name');
    this.elValBridges = q('val-bridges');
    this.elValDistance = q('val-distance');
    this.elValDistanceGoal = q('val-distance-goal');
    this.elValReach = q('val-reach');
    this.elValReachBar = q('val-reach-bar');
    this.elMetricDistance = q('metric-distance');
    this.elMetricReach = q('metric-reach');
    this.elGlossaryBadge = q('glossary-badge');
    this.elBtnMute = q<HTMLButtonElement>('btn-mute');
    this.elTooltip = q('node-tooltip');
    this.elTtName = q('tt-name');
    this.elTtHobby = q('tt-hobby');
    this.elTtRole = q('tt-role');
    this.elTtStatus = q('tt-status');
    this.elToast = q('toast-banner');
    this.elTutorialBar = q('tutorial-bar');
    this.elTutorialTitle = q('tutorial-title');
    this.elTutorialText = q('tutorial-text');
    this.elOppLegend = q('opportunities-legend');
    this.elChargesBulletin = q('charges-bulletin');
    this.elChargesInterview = q('charges-interview');
    this.elConceptModal = q('concept-modal');
    this.elConceptBadge = q('concept-badge');
    this.elConceptTitle = q('concept-title');
    this.elConceptSummary = q('concept-summary');
    this.elConceptTip = q('concept-tip');
    this.elGlossaryModal = q('glossary-modal');
    this.elGlossaryList = q('glossary-list');
    this.elCompleteModal = q('complete-modal');
    this.elCompleteBadge = q('complete-badge');
    this.elCompleteTitle = q('complete-title');
    this.elStatDistDrop = q('stat-distance-drop');
    this.elStatReachFinal = q('stat-reach-final');
    this.elStatBridgesFinal = q('stat-bridges-final');
    this.elCompleteTakeaway = q('complete-takeaway');
    this.elBtnNextLevel = q<HTMLButtonElement>('btn-next-level');
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);

    // Start CTA (also allow tapping title overlay CTA cleanly)
    const startBtn = document.getElementById('btn-start');
    startBtn?.addEventListener('click', () => this.startGame());

    // District selector tabs
    document.querySelectorAll<HTMLButtonElement>('.district-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.level ?? 0);
        this.audio.playUiClick();
        this.loadLevel(idx, false);
      });
    });

    // Tools buttons
    document.querySelectorAll<HTMLButtonElement>('.tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as ToolId;
        if (!tool || btn.disabled) return;
        this.setActiveTool(tool);
      });
    });

    // HUD buttons
    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.openGlossary();
    });
    document.getElementById('btn-glossary-close')?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
    });
    document.getElementById('btn-reset')?.addEventListener('click', () => {
      this.audio.playBridgeUnwire();
      this.loadLevel(this.levelIndex, false);
      this.showToast('District reset. Try a new bridge layout!', 'info');
    });
    this.elBtnMute.addEventListener('click', () => {
      void this.audio.initAndUnlock();
      this.audio.toggleMute();
      this.updateMuteIcon();
    });
    document.getElementById('btn-skip-tutorial')?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.tutorialStep = -1;
      this.save.tutorialCompleted = true;
      this.persistSave();
      this.updateTutorialUi();
    });

    // Concept modal confirm
    document.getElementById('btn-concept-ok')?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.dismissConceptModal();
    });

    // Level complete actions
    document.getElementById('btn-replay-level')?.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
      this.loadLevel(this.levelIndex, false);
    });
    this.elBtnNextLevel.addEventListener('click', () => {
      this.audio.playUiClick();
      this.closeModals();
      if (this.levelIndex + 1 < LEVELS.length) {
        this.loadLevel(this.levelIndex + 1, false);
      } else {
        this.loadLevel(0, false);
      }
    });

    // Canvas pointer events (unified mouse + touch)
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.draggingFromNodeId) {
        this.hoveredNodeId = null;
        this.hoveredBridgeId = null;
        this.hideTooltip();
      }
    });
  }

  private handleResize = (): void => {
    const topH =
      this.screen === 'title' ? 76 : Math.max(70, this.elTopHud.getBoundingClientRect().height + 16);
    const botH =
      this.screen === 'title'
        ? 76
        : Math.max(74, this.elBottomHud.getBoundingClientRect().height + 18);
    this.renderer.resize(window.innerWidth, window.innerHeight, topH, botH);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.startGame();
      return;
    }
    if (this.activeModal === 'concept' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
      e.preventDefault();
      this.dismissConceptModal();
      return;
    }
    if (this.activeModal === 'glossary' && e.key === 'Escape') {
      e.preventDefault();
      this.closeModals();
      return;
    }
    if (this.activeModal === 'complete' && e.key === 'Enter') {
      e.preventDefault();
      this.elBtnNextLevel.click();
      return;
    }
    if (e.key === 'Escape') {
      this.selectedNodeId = null;
      this.draggingFromNodeId = null;
    } else if (e.key === 'r' || e.key === 'R') {
      if (this.screen === 'playing' && this.activeModal === 'none') {
        this.loadLevel(this.levelIndex, false);
      }
    } else if (e.key === 'm' || e.key === 'M') {
      this.audio.toggleMute();
      this.updateMuteIcon();
    }
  };

  public startGame(): void {
    if (this.screen !== 'title') return;
    void this.audio.initAndUnlock();
    this.audio.playSelect();
    this.screen = 'playing';
    this.elTitleOverlay.classList.add('hidden');
    this.elHudLayer.classList.remove('hidden');
    this.loadLevel(0, false);
    requestAnimationFrame(() => this.handleResize());
  }

  public loadLevel(index: number, silent = false): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    this.bridges = [];
    this.clearedClusters.clear();
    this.bulletinNodeIds.clear();
    this.interviewedNodes.clear();
    this.bulletinChargesLeft = this.level.bulletinCharges;
    this.interviewChargesLeft = this.level.interviewCharges;
    this.selectedNodeId = null;
    this.draggingFromNodeId = null;
    this.hoveredNodeId = null;
    this.hoveredBridgeId = null;
    this.cascadePackets = [];
    this.echoRings = [];
    this.resistanceFlashes = [];
    this.levelCompletePendingTimer = -1;
    this.toastTimer = 0;
    this.elToast.classList.add('hidden');
    this.activeTool = 'wire';

    const baseMetrics = computeGraphMetrics(this.level, [], this.bulletinNodeIds);
    this.initialDistance = baseMetrics.avgDistance;
    this.metrics = baseMetrics;

    if (this.screen !== 'title') {
      this.screen = 'playing';
    }
    this.closeModals();
    this.hideTooltip();

    // Activate interactive tutorial on Level 1 if not yet completed
    if (this.levelIndex === 0 && !this.save.tutorialCompleted && !silent) {
      this.tutorialStep = 0;
    } else {
      this.tutorialStep = -1;
    }

    this.updateHud();
    this.updateToolsUi();
    this.updateTutorialUi();
    this.renderOpportunityLegend();

    if (!silent && this.screen === 'playing') {
      // Trigger level intro concept if new (except Level 1 where tutorial guides first!)
      if (this.levelIndex > 0 && this.level.introConcept) {
        this.unlockConcept(this.level.introConcept, true);
      }
      requestAnimationFrame(() => this.handleResize());
    }
  }

  private setActiveTool(tool: ToolId): void {
    this.activeTool = tool;
    this.selectedNodeId = null;
    this.draggingFromNodeId = null;
    this.audio.playUiClick();
    this.updateToolsUi();

    if (tool === 'warm_intro') {
      this.unlockConcept('warm_intro', true);
      this.showToast('Warm Intro active: connect two people who share a hobby!', 'gold');
    } else if (tool === 'bulletin') {
      this.showToast('Click any person to place a Community Bulletin Hub!', 'info');
    } else if (tool === 'interview') {
      this.showToast('Click a person in a resistant clique for an Informational Interview!', 'emerald');
    }
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.screen !== 'playing' || this.activeModal !== 'none') return;
    if (e.pointerType === 'touch') {
      this.isTouchDevice = true;
    }
    void this.audio.initAndUnlock();

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    this.pointerPos = { x: px, y: py };
    this.pointerDownPos = { x: px, y: py };
    this.dragMoved = false;

    const hitNode = this.renderer.hitTestNode(px, py, this.level, this.isTouchDevice);
    if (hitNode) {
      // Special one-click tools: Bulletin Hub & Informational Interview
      if (this.activeTool === 'bulletin') {
        this.applyBulletinTool(hitNode);
        return;
      }
      if (this.activeTool === 'interview') {
        this.applyInterviewTool(hitNode);
        return;
      }

      // Start potential drag from this node
      this.draggingFromNodeId = hitNode.id;
      this.audio.playSelect();
      return;
    }

    // Check if clicking an existing bridge to unwire it
    const hitBridge = this.renderer.hitTestBridge(px, py, this.bridges, this.isTouchDevice);
    if (hitBridge) {
      this.unwireBridge(hitBridge.id);
      return;
    }

    // Clicking empty space clears selection
    this.selectedNodeId = null;
    this.hideTooltip();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.screen !== 'playing' || this.activeModal !== 'none') return;
    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    this.pointerPos = { x: px, y: py };

    if (this.draggingFromNodeId) {
      const dist = Math.hypot(px - this.pointerDownPos.x, py - this.pointerDownPos.y);
      if (dist > 10) {
        this.dragMoved = true;
      }
    }

    const hitNode = this.renderer.hitTestNode(px, py, this.level, this.isTouchDevice);
    if (hitNode) {
      if (this.hoveredNodeId !== hitNode.id) {
        this.hoveredNodeId = hitNode.id;
        this.hoveredBridgeId = null;
        this.audio.playHover();
      }
      this.showTooltip(hitNode, e.clientX, e.clientY);
      this.canvas.style.cursor = 'pointer';
      return;
    }

    this.hoveredNodeId = null;
    this.hideTooltip();

    if (!this.draggingFromNodeId) {
      const hitBridge = this.renderer.hitTestBridge(px, py, this.bridges, this.isTouchDevice);
      this.hoveredBridgeId = hitBridge ? hitBridge.id : null;
      this.canvas.style.cursor = hitBridge ? 'pointer' : 'crosshair';
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.draggingFromNodeId) return;
    const fromId = this.draggingFromNodeId;
    this.draggingFromNodeId = null;

    const rect = this.canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const targetNode = this.renderer.hitTestNode(px, py, this.level, this.isTouchDevice);

    if (this.dragMoved) {
      // Completed a drag gesture
      if (targetNode && targetNode.id !== fromId) {
        this.tryWireBridge(fromId, targetNode.id);
        this.selectedNodeId = null;
      }
    } else {
      // Simple tap / click on a node
      if (this.selectedNodeId && this.selectedNodeId !== fromId) {
        const wired = this.tryWireBridge(this.selectedNodeId, fromId);
        if (wired) {
          this.selectedNodeId = null;
        } else {
          // If wiring failed because same cluster, switch selection to tapped node
          const prevNode = this.level.nodes.find((n) => n.id === this.selectedNodeId);
          const curNode = this.level.nodes.find((n) => n.id === fromId);
          if (prevNode && curNode && prevNode.clusterId === curNode.clusterId) {
            this.selectedNodeId = fromId;
          }
        }
      } else if (this.selectedNodeId === fromId) {
        this.selectedNodeId = null;
      } else {
        this.selectedNodeId = fromId;
        if (this.tutorialStep === 0 && fromId === 'r1') {
          this.tutorialStep = 1;
          this.updateTutorialUi();
        }
      }
    }
  };

  private applyBulletinTool(node: NodeDef): void {
    if (this.bulletinChargesLeft <= 0) {
      this.showToast('No Community Bulletin charges left.', 'warn');
      return;
    }
    this.bulletinChargesLeft--;
    this.bulletinNodeIds.add(node.id);
    this.clearedClusters.add(node.clusterId);
    this.activeTool = 'wire';
    this.audio.playToolActivate();

    const pos = this.renderer.getNodePosition(node);
    this.echoRings.push({
      x: pos.x,
      y: pos.y,
      radius: 14,
      maxRadius: 110,
      color: '#a78bfa',
      alpha: 0.9,
    });

    this.recomputeMetricsAndCheckWin();
    this.updateToolsUi();
    const cluster = this.level.clusters.find((c) => c.id === node.clusterId);
    this.showToast(
      `Community Bulletin posted with ${node.name}! ${cluster?.name ?? 'Neighborhood'} opened up!`,
      'emerald',
    );
  }

  private applyInterviewTool(node: NodeDef): void {
    if (this.interviewChargesLeft <= 0) {
      this.showToast('No Informational Interview charges left.', 'warn');
      return;
    }
    this.interviewChargesLeft--;
    this.interviewedNodes.add(node.id);
    this.activeTool = 'wire';
    this.audio.playToolActivate();

    const pos = this.renderer.getNodePosition(node);
    this.echoRings.push({
      x: pos.x,
      y: pos.y,
      radius: 12,
      maxRadius: 85,
      color: '#34d399',
      alpha: 0.9,
    });

    this.updateToolsUi();
    this.showToast(
      `Informational Interview with ${node.name}! You can now wire a direct bridge to them.`,
      'emerald',
    );
  }

  public tryWireBridge(fromId: string, toId: string): boolean {
    const fromNode = this.level.nodes.find((n) => n.id === fromId);
    const toNode = this.level.nodes.find((n) => n.id === toId);
    if (!fromNode || !toNode) return false;

    const validation = validateBridge(
      this.level,
      fromNode,
      toNode,
      this.bridges,
      this.clearedClusters,
      this.interviewedNodes,
      this.activeTool === 'warm_intro',
    );

    if (!validation.valid) {
      if (validation.reason === 'same_cluster') {
        this.showToast(
          'Already tightly bonded! Connect two DIFFERENT neighborhoods for a Weak-Tie Bridge.',
          'warn',
        );
      } else if (validation.reason === 'budget') {
        this.showToast(
          'Bridge budget full! Click an existing bridge to unwire and relocate it.',
          'warn',
        );
      } else if (validation.reason === 'duplicate') {
        this.showToast('A Weak-Tie Bridge already links these two neighbors.', 'info');
      } else if (validation.reason === 'echo_chamber') {
        this.audio.playResistanceBuzz();
        if (validation.blockedCluster && validation.blockedNode) {
          this.resistanceFlashes.push({
            clusterId: validation.blockedCluster.id,
            nodeId: validation.blockedNode.id,
            timer: 0.65,
            maxTimer: 0.65,
          });
        }
        this.showToast(
          'Echo Chamber Resistance! Match a shared hobby (Warm Intro) or use a Civic Tool.',
          'warn',
        );
        this.unlockConcept('echo_chamber', true);
      }
      return false;
    }

    const prevMetrics = this.metrics;
    const newBridge: BridgeEdge = {
      id: `b_${this.bridgeIdSeq++}`,
      from: fromId,
      to: toId,
      isWarmIntro: validation.isWarmIntro,
      viaInterview: validation.viaInterview,
      createdAt: this.time,
    };

    this.bridges.push(newBridge);
    this.audio.playBridgeWire(newBridge.isWarmIntro);

    const nextMetrics = computeGraphMetrics(
      this.level,
      this.bridges,
      this.bulletinNodeIds,
      this.initialDistance,
    );
    this.metrics = nextMetrics;

    // Launch animated Opportunity Cascade!
    const newPackets = buildCascadePackets(
      this.level,
      newBridge,
      this.bridges,
      this.bulletinNodeIds,
      prevMetrics,
      nextMetrics,
    );

    if (newPackets.length > 0) {
      this.cascadePackets.push(...newPackets);
      const reachGain = nextMetrics.opportunityReachPct - prevMetrics.opportunityReachPct;
      this.audio.playCascadeChime(Math.min(7, Math.ceil(newPackets.length / 2)));
      if (reachGain > 0) {
        this.showToast(
          newBridge.isWarmIntro
            ? `★ Warm Intro Cascade! +${reachGain}% Opportunity Reach!`
            : `🌊 Opportunity Cascade! +${reachGain}% Opportunity Reach!`,
          newBridge.isWarmIntro ? 'gold' : 'emerald',
        );
      }
    } else if (newBridge.isWarmIntro) {
      this.showToast(
        `★ Warm Introduction wired via shared ${fromNode.hobby}! Distance slashed!`,
        'gold',
      );
    } else {
      const drop = (prevMetrics.avgDistance - nextMetrics.avgDistance).toFixed(2);
      this.showToast(`Weak-Tie Bridge wired! Avg. Distance −${drop} hops.`, 'info');
    }

    // Spawn luminous arrival rings at endpoints
    for (const id of [fromId, toId]) {
      const nd = this.level.nodes.find((n) => n.id === id)!;
      const pos = this.renderer.getNodePosition(nd);
      this.echoRings.push({
        x: pos.x,
        y: pos.y,
        radius: 12,
        maxRadius: 68,
        color: newBridge.isWarmIntro ? '#fbbf24' : '#38bdf8',
        alpha: 0.85,
      });
    }

    // Advance tutorial on Level 1
    if (this.tutorialStep === 0 || this.tutorialStep === 1) {
      this.tutorialStep = 2;
      this.updateTutorialUi();
      this.unlockConcept('weak_tie', true);
      if (newPackets.length > 0) {
        this.unlockConcept('opportunity_cascade', false);
      }
    } else if (newPackets.length > 0) {
      this.unlockConcept('opportunity_cascade', true);
    }

    if (newBridge.isWarmIntro) {
      this.unlockConcept('warm_intro', false);
    }

    this.updateHud();
    this.checkWinCondition();
    return true;
  }

  private unwireBridge(bridgeId: string): void {
    const idx = this.bridges.findIndex((b) => b.id === bridgeId);
    if (idx === -1) return;
    this.bridges.splice(idx, 1);
    this.hoveredBridgeId = null;
    this.audio.playBridgeUnwire();
    this.recomputeMetricsAndCheckWin();
    this.showToast('Weak-Tie Bridge unwired.', 'info');
  }

  private recomputeMetricsAndCheckWin(): void {
    this.metrics = computeGraphMetrics(
      this.level,
      this.bridges,
      this.bulletinNodeIds,
      this.initialDistance,
    );
    this.updateHud();
    this.checkWinCondition();
  }

  private checkWinCondition(): void {
    const distMet = this.metrics.avgDistance <= this.level.targetDistance + 0.005;
    const reachMet = this.metrics.opportunityReachPct >= this.level.targetReach;
    if (distMet && reachMet && this.levelCompletePendingTimer < 0 && this.screen === 'playing') {
      // Wait briefly so the player can savor the Opportunity Cascade animation
      this.levelCompletePendingTimer = 1.15;
    }
  }

  private completeLevel(): void {
    this.screen = this.levelIndex === LEVELS.length - 1 ? 'victory' : 'level_complete';
    this.audio.playLevelComplete();

    if (this.levelIndex === 0) {
      this.tutorialStep = -1;
      this.save.tutorialCompleted = true;
      this.updateTutorialUi();
    }

    if (!this.save.completedLevels.includes(this.level.id)) {
      this.save.completedLevels.push(this.level.id);
    }
    const prevBest = this.save.bestDistances[this.level.id];
    const roundedDist = Math.round(this.metrics.avgDistance * 100) / 100;
    if (prevBest === undefined || roundedDist < prevBest) {
      this.save.bestDistances[this.level.id] = roundedDist;
    }
    this.persistSave();
    this.updateHud();

    this.elCompleteBadge.textContent =
      this.levelIndex === LEVELS.length - 1
        ? 'All Districts Connected!'
        : `District ${this.level.id} Complete!`;
    this.elCompleteTitle.textContent = this.level.name;
    this.elStatDistDrop.textContent = `${this.initialDistance.toFixed(1)} → ${this.metrics.avgDistance.toFixed(1)} hops`;
    this.elStatReachFinal.textContent = `${this.metrics.opportunityReachPct}%`;
    this.elStatBridgesFinal.textContent = `${this.bridges.length} / ${this.level.bridgeBudget}`;
    this.elCompleteTakeaway.textContent = LEVEL_TAKEAWAYS[this.level.id] ?? '';
    this.elBtnNextLevel.textContent =
      this.levelIndex + 1 < LEVELS.length ? 'Next District →' : 'Play Again ↺';

    this.activeModal = 'complete';
    this.elCompleteModal.classList.remove('hidden');
  }

  // =========================================================================
  // EDUCATIONAL CONCEPTS & GLOSSARY
  // =========================================================================
  private unlockConcept(id: ConceptId, showPopup: boolean): void {
    const isNew = !this.save.unlockedConcepts.includes(id);
    if (isNew) {
      this.save.unlockedConcepts.push(id);
      this.persistSave();
      this.updateGlossaryBadge();
      if (showPopup) {
        if (this.activeModal === 'none') {
          this.showConceptModal(id);
        } else {
          this.pendingConceptQueue.push(id);
        }
      }
    }
  }

  private showConceptModal(id: ConceptId): void {
    const entry = CONCEPTS[id];
    if (!entry) return;
    this.activeModal = 'concept';
    this.elConceptBadge.textContent = entry.badge;
    this.elConceptBadge.style.color = entry.accent;
    this.elConceptTitle.textContent = entry.title;
    this.elConceptSummary.textContent = entry.summary;
    this.elConceptTip.textContent = entry.realWorldTip;
    this.elConceptModal.classList.remove('hidden');
  }

  private dismissConceptModal(): void {
    this.elConceptModal.classList.add('hidden');
    if (this.pendingConceptQueue.length > 0) {
      const next = this.pendingConceptQueue.shift()!;
      this.showConceptModal(next);
    } else {
      this.activeModal = 'none';
    }
  }

  private openGlossary(): void {
    this.elGlossaryList.innerHTML = '';
    for (const id of CONCEPT_ORDER) {
      const entry = CONCEPTS[id];
      const unlocked = this.save.unlockedConcepts.includes(id);
      const item = document.createElement('div');
      item.className = `glossary-item${unlocked ? '' : ' locked'}`;
      item.innerHTML = unlocked
        ? `
          <div class="glossary-item-head">
            <span class="glossary-item-title">${entry.title}</span>
            <span class="glossary-item-badge" style="color:${entry.accent}">${entry.badge}</span>
          </div>
          <p class="glossary-item-body">${entry.summary}</p>
          <p class="glossary-item-tip">${entry.realWorldTip}</p>
        `
        : `
          <div class="glossary-item-head">
            <span class="glossary-item-title">🔒 ${entry.title}</span>
            <span class="glossary-item-badge">Discover in later districts</span>
          </div>
        `;
      this.elGlossaryList.appendChild(item);
    }
    this.activeModal = 'glossary';
    this.elGlossaryModal.classList.remove('hidden');
  }

  private closeModals(): void {
    this.activeModal = 'none';
    this.elConceptModal.classList.add('hidden');
    this.elGlossaryModal.classList.add('hidden');
    this.elCompleteModal.classList.add('hidden');
  }

  // =========================================================================
  // HUD & TOOLTIP UPDATES
  // =========================================================================
  private updateHud(): void {
    this.elDistrictTag.textContent = this.level.districtTag;
    this.elDistrictName.textContent = this.level.name;
    this.elValBridges.textContent = `${this.bridges.length} / ${this.level.bridgeBudget}`;

    const distStr = this.metrics.avgDistance.toFixed(1);
    this.elValDistance.textContent =
      this.bridges.length > 0
        ? `${this.initialDistance.toFixed(1)} → ${distStr}`
        : `${distStr} hops`;
    this.elValDistanceGoal.textContent = `Goal ≤ ${this.level.targetDistance.toFixed(1)}`;

    const distMet = this.metrics.avgDistance <= this.level.targetDistance + 0.005;
    this.elMetricDistance.classList.toggle('goal-met', distMet);

    this.elValReach.textContent = `${this.metrics.opportunityReachPct}%`;
    this.elValReachBar.style.width = `${this.metrics.opportunityReachPct}%`;
    const reachMet = this.metrics.opportunityReachPct >= this.level.targetReach;
    this.elMetricReach.classList.toggle('goal-met', reachMet);

    document.querySelectorAll<HTMLButtonElement>('.district-tab').forEach((tab) => {
      const idx = Number(tab.dataset.level ?? 0);
      tab.classList.toggle('active', idx === this.levelIndex);
      tab.classList.toggle('completed', this.save.completedLevels.includes(LEVELS[idx].id));
    });

    this.updateGlossaryBadge();
  }

  private updateGlossaryBadge(): void {
    this.elGlossaryBadge.textContent = `${this.save.unlockedConcepts.length}/${CONCEPT_ORDER.length}`;
  }

  private updateToolsUi(): void {
    document.querySelectorAll<HTMLButtonElement>('.tool-btn').forEach((btn) => {
      const tool = btn.dataset.tool as ToolId;
      const unlocked = this.level.unlockedTools.includes(tool);
      btn.classList.toggle('hidden', !unlocked);
      btn.classList.toggle('active', this.activeTool === tool);

      if (tool === 'bulletin') {
        btn.disabled = this.bulletinChargesLeft <= 0;
        this.elChargesBulletin.textContent = String(this.bulletinChargesLeft);
      } else if (tool === 'interview') {
        btn.disabled = this.interviewChargesLeft <= 0;
        this.elChargesInterview.textContent = String(this.interviewChargesLeft);
      } else {
        btn.disabled = false;
      }
    });
  }

  private updateTutorialUi(): void {
    if (this.tutorialStep < 0 || this.tutorialStep >= TUTORIAL_STEPS.length || this.levelIndex !== 0) {
      this.elTutorialBar.classList.add('hidden');
      requestAnimationFrame(() => this.handleResize());
      return;
    }
    const step = TUTORIAL_STEPS[this.tutorialStep];
    this.elTutorialBar.classList.remove('hidden');
    this.elTutorialTitle.textContent = step.title;
    this.elTutorialText.textContent = this.isTouchDevice
      ? step.instructionTouch
      : step.instructionDesktop;
    requestAnimationFrame(() => this.handleResize());
  }

  private renderOpportunityLegend(): void {
    this.elOppLegend.innerHTML = '';
    for (const opp of this.level.opportunities) {
      const chip = document.createElement('span');
      chip.className = 'opp-chip';
      chip.innerHTML = `<span class="opp-dot" style="background:${opp.color};box-shadow:0 0 8px ${opp.color}"></span>${opp.shortLabel}`;
      this.elOppLegend.appendChild(chip);
    }
  }

  private showTooltip(node: NodeDef, clientX: number, clientY: number): void {
    const cluster = this.level.clusters.find((c) => c.id === node.clusterId)!;
    this.elTtName.textContent = node.name;
    this.elTtHobby.textContent = `${node.hobbyIcon} ${node.hobby}`;
    this.elTtRole.textContent = `${node.role} · ${cluster.name}`;

    const oppIds = this.metrics.nodeOpportunities.get(node.id);
    const leads = oppIds
      ? Array.from(oppIds)
          .map((id) => this.level.opportunities.find((o) => o.id === id)?.shortLabel)
          .filter(Boolean)
      : [];

    const isResistant =
      Boolean(cluster.resistant) &&
      !this.clearedClusters.has(cluster.id) &&
      !this.interviewedNodes.has(node.id);

    const statusParts: string[] = [];
    if (leads.length > 0) {
      statusParts.push(`Leads: ${leads.join(', ')}`);
    } else {
      statusParts.push('No leads received yet');
    }
    if (isResistant) {
      statusParts.push('🛡 Echo Chamber (needs Warm Intro or Civic Tool)');
    }
    this.elTtStatus.textContent = statusParts.join(' · ');

    this.elTooltip.classList.remove('hidden');
    const tipW = this.elTooltip.offsetWidth || 220;
    const tipH = this.elTooltip.offsetHeight || 76;
    const left = Math.min(window.innerWidth - tipW - 14, Math.max(14, clientX + 16));
    const top = Math.min(window.innerHeight - tipH - 14, Math.max(14, clientY - tipH - 12));
    this.elTooltip.style.left = `${left}px`;
    this.elTooltip.style.top = `${top}px`;
  }

  private hideTooltip(): void {
    this.elTooltip.classList.add('hidden');
  }

  private showToast(
    message: string,
    variant: 'info' | 'warn' | 'gold' | 'emerald' = 'info',
  ): void {
    this.elToast.textContent = message;
    this.elToast.className = 'toast-banner';
    if (variant === 'warn') this.elToast.classList.add('toast-warn');
    if (variant === 'gold') this.elToast.classList.add('toast-gold');
    if (variant === 'emerald') this.elToast.classList.add('toast-emerald');
    this.toastTimer = 3.8;
  }

  private updateMuteIcon(): void {
    this.elBtnMute.textContent = this.audio.isMuted() ? '🔇' : '🔊';
  }

  // =========================================================================
  // SIMULATION LOOP & DETERMINISTIC STEP
  // =========================================================================
  private loop = (nowMs: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (!this.paused) {
      this.step(dt);
    }
    this.draw();
    this.rafId = requestAnimationFrame(this.loop);
  };

  public step(dt: number): void {
    this.time += dt;

    // Periodic Signal Echo Pings from opportunity source nodes
    this.echoSpawnTimer -= dt;
    if (this.echoSpawnTimer <= 0) {
      this.echoSpawnTimer = 1.65;
      for (const opp of this.level.opportunities) {
        const src = this.level.nodes.find((n) => n.id === opp.sourceNodeId);
        if (!src) continue;
        const pos = this.renderer.getNodePosition(src);
        this.echoRings.push({
          x: pos.x,
          y: pos.y,
          radius: this.renderer.getNodeRadius(),
          maxRadius: this.renderer.getNodeRadius() + 58,
          color: opp.color,
          alpha: 0.72,
        });
      }
    }

    // Advance echo rings
    for (let i = this.echoRings.length - 1; i >= 0; i--) {
      const ring = this.echoRings[i];
      ring.radius += dt * 44;
      ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius) * 0.72;
      if (ring.radius >= ring.maxRadius) {
        this.echoRings.splice(i, 1);
      }
    }

    // Advance cascade packets
    for (let i = this.cascadePackets.length - 1; i >= 0; i--) {
      const pkt = this.cascadePackets[i];
      if (pkt.delay > 0) {
        pkt.delay -= dt;
        continue;
      }
      pkt.progress += dt * pkt.speed;
      if (pkt.progress >= 1) {
        // Arrival burst ring
        const dest = this.level.nodes.find((n) => n.id === pkt.toNodeId);
        if (dest) {
          const pos = this.renderer.getNodePosition(dest);
          this.echoRings.push({
            x: pos.x,
            y: pos.y,
            radius: this.renderer.getNodeRadius() * 0.8,
            maxRadius: this.renderer.getNodeRadius() + 34,
            color: pkt.color,
            alpha: 0.85,
          });
        }
        this.cascadePackets.splice(i, 1);
      }
    }

    // Advance resistance flashes
    for (let i = this.resistanceFlashes.length - 1; i >= 0; i--) {
      this.resistanceFlashes[i].timer -= dt;
      if (this.resistanceFlashes[i].timer <= 0) {
        this.resistanceFlashes.splice(i, 1);
      }
    }

    // Toast fade
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.elToast.classList.add('hidden');
      }
    }

    // Level complete delayed trigger (after cascade finishes!)
    if (this.levelCompletePendingTimer >= 0 && this.activeModal === 'none') {
      this.levelCompletePendingTimer -= dt;
      if (this.levelCompletePendingTimer <= 0) {
        this.levelCompletePendingTimer = -1;
        this.completeLevel();
      }
    }
  }

  private draw(): void {
    const tutorialHighlightIds =
      this.tutorialStep >= 0 && this.tutorialStep < TUTORIAL_STEPS.length
        ? TUTORIAL_STEPS[this.tutorialStep].highlightNodeIds ?? []
        : [];

    this.renderer.render({
      level: this.level,
      bridges: this.bridges,
      metrics: this.metrics,
      time: this.time,
      selectedNodeId: this.selectedNodeId,
      hoveredNodeId: this.hoveredNodeId,
      hoveredBridgeId: this.hoveredBridgeId,
      draggingFromNodeId: this.draggingFromNodeId,
      pointerX: this.pointerPos.x,
      pointerY: this.pointerPos.y,
      activeTool: this.activeTool,
      clearedClusters: this.clearedClusters,
      bulletinNodeIds: this.bulletinNodeIds,
      interviewedNodes: this.interviewedNodes,
      cascadePackets: this.cascadePackets,
      echoRings: this.echoRings,
      resistanceFlashes: this.resistanceFlashes,
      tutorialHighlightIds,
      isTouchDevice: this.isTouchDevice,
      isTitleScreen: this.screen === 'title',
    });
  }

  private getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      levelIndex: this.levelIndex,
      levelName: this.level.name,
      score: Math.round(this.metrics.opportunityReachPct * 10 + Math.max(0, this.initialDistance - this.metrics.avgDistance) * 100),
      bridgesUsed: this.bridges.length,
      bridgeBudget: this.level.bridgeBudget,
      avgDistance: Math.round(this.metrics.avgDistance * 100) / 100,
      targetDistance: this.level.targetDistance,
      reachPct: this.metrics.opportunityReachPct,
      targetReach: this.level.targetReach,
      activeTool: this.activeTool,
      tutorialStep: this.tutorialStep,
      unlockedConceptsCount: this.save.unlockedConcepts.length,
      muted: this.audio.isMuted(),
    };
  }

  private registerWindowHandle(): void {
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
        self.draw();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      loadLevel(index: number): void {
        if (self.screen === 'title') {
          self.startGame();
        }
        self.loadLevel(index, false);
        self.draw();
      },
      wireBridge(fromId: string, toId: string): boolean {
        return self.tryWireBridge(fromId, toId);
      },
      startGame(): void {
        self.startGame();
      },
      dismissModal(): void {
        if (self.activeModal === 'concept') {
          self.dismissConceptModal();
        } else {
          self.closeModals();
        }
      },
    };
  }
}

const game = new WeakTiesGame();
void game.init();
