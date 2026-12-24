import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ForensicsAudio } from './audio';
import { CASES, CONCEPT_POPUPS, TUTORIAL_STEPS } from './cases';
import { drawTitleBackdrop, EvidenceRenderer } from './sceneRenderer';
import type {
  CaseData,
  CaseOutcome,
  ForensicTab,
  GameStateSnapshot,
  PinnedClue,
  SavedProgress,
  ScreenMode,
  VerdictType,
} from './types';

const STORAGE_KEY = 'truth_lens_progress_v1';
const QUOTA_TARGET = 4;

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  bestScore: 0,
  shiftsCompleted: 0,
  bestTrust: 100,
  muted: false,
};

function verdictLabel(v: VerdictType): string {
  switch (v) {
    case 'authentic':
      return 'Verified Authentic';
    case 'misleading':
      return 'Misleading / Out of Context';
    case 'fabricated':
      return 'Fabricated / Synthetic';
  }
}

class TruthLensGame {
  private audio: ForensicsAudio;
  private renderer: EvidenceRenderer;

  // Persistent save
  private saved: SavedProgress = { ...DEFAULT_SAVE };

  // Core simulation state
  private screen: ScreenMode = 'title';
  private paused = false;
  private time = 0;
  private lastRafMs = 0;
  private score = 0;
  private trust = 100;
  private quota = 0;
  private caseIndex = 0;
  private outcomes: CaseOutcome[] = [];

  // Per-case investigation state
  private activeTab: ForensicTab = 'date';
  private dateScanned = false;
  private datePinned = false;
  private uncropped = false;
  private uncropPinned = false;
  private metaPinned = false;
  private cropProgress = 0;
  private scanProgress = -1;
  private loupeActive = false;
  private pointerNormX = 0.5;
  private pointerNormY = 0.5;
  private pointerInside = false;
  private hoveredClueId: string | null = null;
  private pinnedVisualClues = new Set<string>();
  private pinnedClues: PinnedClue[] = [];
  private checkedOutlets = new Set<string>();
  private selectedVerdict: VerdictType | null = null;

  // Onboarding & just-in-time popups
  private tutorialActive = true;
  private tutorialStep = 0;
  private seenConcepts = new Set<string>();

  // DOM references
  private bgCanvas: HTMLCanvasElement;
  private evCanvas: HTMLCanvasElement;
  private canvasStage: HTMLElement;
  private titleScreen: HTMLElement;
  private gameShell: HTMLElement;
  private gameoverScreen: HTMLElement;

  // HUD
  private hudShiftLabel: HTMLElement;
  private hudTrustValue: HTMLElement;
  private hudTrustBar: HTMLElement;
  private hudQuotaValue: HTMLElement;
  private btnMute: HTMLButtonElement;

  // Tutorial
  private tutorialBanner: HTMLElement;
  private tutorialTitle: HTMLElement;
  private tutorialText: HTMLElement;

  // Evidence header/footer
  private evMediaType: HTMLElement;
  private evSource: HTMLElement;
  private evTimestamp: HTMLElement;
  private evHeadline: HTMLElement;
  private evCaption: HTMLElement;
  private btnToggleLoupe: HTMLButtonElement;
  private btnQuickUncrop: HTMLButtonElement;

  // Tool panels
  private dateResultCard: HTMLElement;
  private dateStatusBadge: HTMLElement;
  private dateFirstSeen: HTMLElement;
  private dateOrigSource: HTMLElement;
  private dateOrigContext: HTMLElement;
  private btnPinDate: HTMLButtonElement;

  private uncropResultCard: HTMLElement;
  private uncropStatusBadge: HTMLElement;
  private uncropSummaryText: HTMLElement;
  private btnPinUncrop: HTMLButtonElement;

  private btnPanelLoupe: HTMLButtonElement;
  private inspectClueProgress: HTMLElement;
  private metaDate: HTMLElement;
  private metaCamera: HTMLElement;
  private metaGps: HTMLElement;
  private metaCrop: HTMLElement;
  private metaSoftware: HTMLElement;
  private metaAudio: HTMLElement;
  private metaNote: HTMLElement;
  private btnPinMeta: HTMLButtonElement;

  private outletCounter: HTMLElement;
  private outletList: HTMLElement;

  private chkClues: HTMLElement;
  private chkOutlets: HTMLElement;
  private btnPublish: HTMLButtonElement;

  private pinboardCount: HTMLElement;
  private pinboardChips: HTMLElement;

  // Modals
  private conceptModal: HTMLElement;
  private conceptBadge: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptWhat: HTMLElement;
  private conceptTip: HTMLElement;

  private outcomeModal: HTMLElement;
  private outcomeStamp: HTMLElement;
  private outcomeTitle: HTMLElement;
  private outcomeYourVerdict: HTMLElement;
  private outcomeActualVerdict: HTMLElement;
  private outcomeTrustDelta: HTMLElement;
  private outcomeExplanation: HTMLElement;
  private outcomeTakeaway: HTMLElement;
  private btnNextCase: HTMLButtonElement;

  private glossaryModal: HTMLElement;
  private glossaryList: HTMLElement;

  // Summary
  private summaryBadge: HTMLElement;
  private summaryTitle: HTMLElement;
  private summarySubtitle: HTMLElement;
  private sumTrust: HTMLElement;
  private sumQuota: HTMLElement;
  private sumScore: HTMLElement;
  private sumBest: HTMLElement;
  private summaryLog: HTMLElement;

  constructor() {
    this.audio = new ForensicsAudio(false);
    this.renderer = new EvidenceRenderer();

    this.bgCanvas = this.el<HTMLCanvasElement>('bg-canvas');
    this.evCanvas = this.el<HTMLCanvasElement>('evidence-canvas');
    this.canvasStage = this.el('canvas-stage');
    this.titleScreen = this.el('title-screen');
    this.gameShell = this.el('game-shell');
    this.gameoverScreen = this.el('gameover-screen');

    this.hudShiftLabel = this.el('hud-shift-label');
    this.hudTrustValue = this.el('hud-trust-value');
    this.hudTrustBar = this.el('hud-trust-bar');
    this.hudQuotaValue = this.el('hud-quota-value');
    this.btnMute = this.el<HTMLButtonElement>('btn-mute');

    this.tutorialBanner = this.el('tutorial-banner');
    this.tutorialTitle = this.el('tutorial-title');
    this.tutorialText = this.el('tutorial-text');

    this.evMediaType = this.el('ev-media-type');
    this.evSource = this.el('ev-source');
    this.evTimestamp = this.el('ev-timestamp');
    this.evHeadline = this.el('ev-headline');
    this.evCaption = this.el('ev-caption');
    this.btnToggleLoupe = this.el<HTMLButtonElement>('btn-toggle-loupe');
    this.btnQuickUncrop = this.el<HTMLButtonElement>('btn-quick-uncrop');

    this.dateResultCard = this.el('date-result-card');
    this.dateStatusBadge = this.el('date-status-badge');
    this.dateFirstSeen = this.el('date-first-seen');
    this.dateOrigSource = this.el('date-orig-source');
    this.dateOrigContext = this.el('date-orig-context');
    this.btnPinDate = this.el<HTMLButtonElement>('btn-pin-date');

    this.uncropResultCard = this.el('uncrop-result-card');
    this.uncropStatusBadge = this.el('uncrop-status-badge');
    this.uncropSummaryText = this.el('uncrop-summary-text');
    this.btnPinUncrop = this.el<HTMLButtonElement>('btn-pin-uncrop');

    this.btnPanelLoupe = this.el<HTMLButtonElement>('btn-panel-loupe');
    this.inspectClueProgress = this.el('inspect-clue-progress');
    this.metaDate = this.el('meta-date');
    this.metaCamera = this.el('meta-camera');
    this.metaGps = this.el('meta-gps');
    this.metaCrop = this.el('meta-crop');
    this.metaSoftware = this.el('meta-software');
    this.metaAudio = this.el('meta-audio');
    this.metaNote = this.el('meta-note');
    this.btnPinMeta = this.el<HTMLButtonElement>('btn-pin-meta');

    this.outletCounter = this.el('outlet-counter');
    this.outletList = this.el('outlet-list');

    this.chkClues = this.el('chk-clues');
    this.chkOutlets = this.el('chk-outlets');
    this.btnPublish = this.el<HTMLButtonElement>('btn-publish');

    this.pinboardCount = this.el('pinboard-count');
    this.pinboardChips = this.el('pinboard-chips');

    this.conceptModal = this.el('concept-modal');
    this.conceptBadge = this.el('concept-badge');
    this.conceptTitle = this.el('concept-title');
    this.conceptWhat = this.el('concept-what');
    this.conceptTip = this.el('concept-tip');

    this.outcomeModal = this.el('outcome-modal');
    this.outcomeStamp = this.el('outcome-stamp');
    this.outcomeTitle = this.el('outcome-title');
    this.outcomeYourVerdict = this.el('outcome-your-verdict');
    this.outcomeActualVerdict = this.el('outcome-actual-verdict');
    this.outcomeTrustDelta = this.el('outcome-trust-delta');
    this.outcomeExplanation = this.el('outcome-explanation');
    this.outcomeTakeaway = this.el('outcome-takeaway');
    this.btnNextCase = this.el<HTMLButtonElement>('btn-next-case');

    this.glossaryModal = this.el('glossary-modal');
    this.glossaryList = this.el('glossary-list');

    this.summaryBadge = this.el('summary-badge');
    this.summaryTitle = this.el('summary-title');
    this.summarySubtitle = this.el('summary-subtitle');
    this.sumTrust = this.el('sum-trust');
    this.sumQuota = this.el('sum-quota');
    this.sumScore = this.el('sum-score');
    this.sumBest = this.el('sum-best');
    this.summaryLog = this.el('summary-log');

    this.bindEvents();
    this.buildGlossary();
    this.resizeCanvases();
    this.registerWindowHandle();
    void this.hydrateSave();

    this.lastRafMs = performance.now();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  private el<T extends HTMLElement = HTMLElement>(id: string): T {
    const node = document.getElementById(id);
    if (!node) {
      throw new Error(`Missing required DOM element #${id}`);
    }
    return node as T;
  }

  private get currentCase(): CaseData {
    return CASES[Math.min(this.caseIndex, CASES.length - 1)];
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<Partial<SavedProgress>>(STORAGE_KEY, DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.saved = {
          schemaVersion: 1,
          bestScore: Number.isFinite(loaded.bestScore) ? Number(loaded.bestScore) : 0,
          shiftsCompleted: Number.isFinite(loaded.shiftsCompleted) ? Number(loaded.shiftsCompleted) : 0,
          bestTrust: Number.isFinite(loaded.bestTrust) ? Number(loaded.bestTrust) : 100,
          muted: Boolean(loaded.muted),
        };
      }
      this.audio.setMuted(this.saved.muted);
      this.updateMuteButton();
      this.updateTitleStats();

      registerAutoSave(
        () => ({
          [STORAGE_KEY]: {
            ...this.saved,
            bestScore: Math.max(this.saved.bestScore, this.score),
            muted: this.audio.isMuted(),
          },
        }),
        { intervalMs: 15000 },
      );
    } catch {
      // Safe fallback to defaults
    }
  }

  private updateTitleStats(): void {
    const wrap = document.getElementById('title-best-stats');
    const bestEl = document.getElementById('title-best-score');
    const shiftsEl = document.getElementById('title-shifts-done');
    if (wrap && bestEl && shiftsEl && (this.saved.bestScore > 0 || this.saved.shiftsCompleted > 0)) {
      wrap.hidden = false;
      bestEl.textContent = `Best Score: ${this.saved.bestScore}`;
      shiftsEl.textContent = `Shifts Cleared: ${this.saved.shiftsCompleted}`;
    }
  }

  private buildGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const concept of Object.values(CONCEPT_POPUPS)) {
      const item = document.createElement('div');
      item.className = 'glossary-item';
      item.innerHTML = `<strong>${concept.title}</strong><p>${concept.whatItIs} ${concept.realLifeTip}</p>`;
      this.glossaryList.appendChild(item);
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.resizeCanvases());
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => this.resizeCanvases());
      ro.observe(this.canvasStage);
    }

    // Start & Replay buttons
    this.el('btn-start-shift').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('click');
      this.startShift();
    });
    this.el('btn-play-again').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('click');
      this.startShift();
    });

    // HUD buttons
    this.btnMute.addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.saved.muted = muted;
      this.updateMuteButton();
      void saveState(STORAGE_KEY, this.saved);
    });

    this.el('btn-glossary').addEventListener('click', () => {
      this.audio.playSfx('popup');
      this.glossaryModal.hidden = false;
    });
    this.el('btn-glossary-close').addEventListener('click', () => {
      this.audio.playSfx('click');
      this.glossaryModal.hidden = true;
    });

    this.el('btn-skip-tutorial').addEventListener('click', () => {
      this.audio.playSfx('click');
      this.tutorialActive = false;
      this.updateTutorialUi();
    });

    // Tool tabs
    document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tab = btn.dataset.tab as ForensicTab;
        if (tab) {
          this.audio.playSfx('click');
          this.selectTab(tab);
        }
      });
    });

    // Quick canvas controls
    this.btnToggleLoupe.addEventListener('click', () => this.toggleLoupe());
    this.btnPanelLoupe.addEventListener('click', () => this.toggleLoupe());
    this.btnQuickUncrop.addEventListener('click', () => {
      this.selectTab('uncrop');
      this.runUncrop();
    });

    // Forensic actions
    this.el('btn-run-date').addEventListener('click', () => this.runDateScan());
    this.btnPinDate.addEventListener('click', () => this.pinDateFinding());

    this.el('btn-run-uncrop').addEventListener('click', () => this.runUncrop());
    this.btnPinUncrop.addEventListener('click', () => this.pinUncropFinding());

    this.btnPinMeta.addEventListener('click', () => this.pinMetadataFinding());

    // Verdict selection
    document.querySelectorAll<HTMLButtonElement>('.verdict-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.verdict as VerdictType;
        if (v) {
          this.audio.playSfx('click');
          this.selectVerdict(v);
        }
      });
    });

    this.btnPublish.addEventListener('click', () => this.publishReport());

    // Modals
    this.el('btn-concept-close').addEventListener('click', () => {
      this.audio.playSfx('click');
      this.conceptModal.hidden = true;
    });
    this.btnNextCase.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.outcomeModal.hidden = true;
      this.advanceAfterOutcome();
    });

    // Interactive Evidence Canvas pointer & touch events (Loupe + Clue Tagging)
    const updatePointer = (ev: PointerEvent) => {
      const rect = this.evCanvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      this.pointerNormX = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
      this.pointerNormY = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
      this.pointerInside = true;
      const hit = this.renderer.hitTestClue(
        this.pointerNormX,
        this.pointerNormY,
        this.currentCase,
        this.cropProgress,
      );
      this.hoveredClueId = hit ? hit.id : null;
    };

    this.evCanvas.addEventListener('pointermove', (ev) => {
      if (this.screen !== 'playing') return;
      updatePointer(ev);
    });
    this.evCanvas.addEventListener('pointerleave', () => {
      this.pointerInside = false;
      this.hoveredClueId = null;
    });
    this.evCanvas.addEventListener('pointerdown', (ev) => {
      if (this.screen !== 'playing') return;
      this.audio.unlock();
      updatePointer(ev);
      const hit = this.renderer.hitTestClue(
        this.pointerNormX,
        this.pointerNormY,
        this.currentCase,
        this.cropProgress,
      );
      if (hit) {
        this.pinVisualClue(hit.id);
      } else if (!this.loupeActive && ev.pointerType === 'touch') {
        // On touch devices, tapping open canvas activates loupe smoothly
        this.toggleLoupe(true);
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (!this.conceptModal.hidden) this.conceptModal.hidden = true;
        if (!this.glossaryModal.hidden) this.glossaryModal.hidden = true;
        return;
      }
      if (this.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
        ev.preventDefault();
        this.audio.unlock();
        this.startShift();
        return;
      }
      if (this.screen !== 'playing') return;
      if (!this.conceptModal.hidden && ev.key === 'Enter') {
        this.conceptModal.hidden = true;
        return;
      }
      if (ev.key === '1') this.selectTab('date');
      if (ev.key === '2') this.selectTab('uncrop');
      if (ev.key === '3') this.selectTab('inspect');
      if (ev.key === '4') this.selectTab('outlets');
      if (ev.key === '5') this.selectTab('report');
      if (ev.key.toLowerCase() === 'l') this.toggleLoupe();
      if (ev.key.toLowerCase() === 'm') this.btnMute.click();
    });
  }

  public startShift(): void {
    this.screen = 'playing';
    this.score = 0;
    this.trust = 100;
    this.quota = 0;
    this.caseIndex = 0;
    this.outcomes = [];
    this.tutorialActive = true;
    this.tutorialStep = 0;
    this.seenConcepts.clear();

    this.titleScreen.hidden = true;
    this.titleScreen.classList.remove('active');
    this.gameoverScreen.hidden = true;
    this.gameShell.hidden = false;

    this.loadCase(0);
    this.resizeCanvases();
  }

  private loadCase(index: number): void {
    this.caseIndex = index;
    const c = this.currentCase;

    this.activeTab = 'date';
    this.dateScanned = false;
    this.datePinned = false;
    this.uncropped = false;
    this.uncropPinned = false;
    this.metaPinned = false;
    this.cropProgress = 0;
    this.scanProgress = -1;
    this.loupeActive = false;
    this.hoveredClueId = null;
    this.pinnedVisualClues.clear();
    this.pinnedClues = [];
    this.checkedOutlets.clear();
    this.selectedVerdict = null;

    // Populate Evidence Viewer header/footer
    this.evMediaType.textContent = c.mediaType;
    this.evSource.textContent = c.claimedSource;
    this.evTimestamp.textContent = c.claimedTimestamp;
    this.evHeadline.textContent = c.claimedHeadline;
    this.evCaption.textContent = c.claimedCaption;

    // Reset Date tab
    this.dateResultCard.hidden = true;
    this.btnPinDate.disabled = false;
    this.btnPinDate.textContent = '📌 Pin Date Finding to Evidence Board';

    // Reset Uncrop tab
    this.uncropResultCard.hidden = true;
    this.btnPinUncrop.disabled = false;
    this.btnPinUncrop.textContent = '📌 Pin Frame Context to Evidence Board';

    // Populate Metadata & Sync tab
    this.metaDate.textContent = c.metadata.captureDate;
    this.metaCamera.textContent = c.metadata.cameraDevice;
    this.metaGps.textContent = c.metadata.gpsLocation;
    this.metaCrop.textContent = c.metadata.cropStatus;
    this.metaSoftware.textContent = c.metadata.softwareTag;
    this.metaAudio.textContent = c.metadata.audioSyncStatus;
    this.metaNote.textContent = c.metadata.suspiciousReason;
    this.metaNote.className = c.metadata.isSuspicious ? 'meta-note alert' : 'meta-note';
    this.btnPinMeta.disabled = false;
    this.btnPinMeta.textContent = '📌 Pin Metadata Finding';

    // Populate Outlets tab
    this.renderOutletCards();

    // Reset Verdict cards
    document.querySelectorAll<HTMLButtonElement>('.verdict-card').forEach((btn) => {
      btn.classList.remove('selected');
    });
    this.btnPublish.disabled = true;

    this.selectTab('date', true);
    this.updateLoupeButtons();
    this.updateHud();
    this.updatePinboard();
    this.updateReportChecklist();
    this.updateInspectProgress();
    this.updateTutorialUi();

    // Show case-specific just-in-time concept intro if applicable
    if (c.introConceptId) {
      this.maybeShowConcept(c.introConceptId);
    }
  }

  private selectTab(tab: ForensicTab, silent = false): void {
    this.activeTab = tab;
    document.querySelectorAll<HTMLButtonElement>('.tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    document.querySelectorAll<HTMLElement>('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${tab}`);
    });

    if (!silent) {
      if (tab === 'date') this.maybeShowConcept('date_check');
      if (tab === 'uncrop') this.maybeShowConcept('uncrop');
      if (tab === 'inspect') {
        this.maybeShowConcept(this.currentCase.mediaType === 'VIDEO CLIP' ? 'metadata' : 'loupe');
      }
      if (tab === 'outlets') this.maybeShowConcept('outlets');
    }

    // Advance tutorial if player opened inspect on step 2
    if (this.tutorialActive && this.caseIndex === 0) {
      if (this.tutorialStep === 2 && tab === 'inspect') {
        this.toggleLoupe(true);
      }
      this.updateTutorialUi();
    }
  }

  private maybeShowConcept(conceptId: string): void {
    if (this.seenConcepts.has(conceptId)) return;
    const concept = CONCEPT_POPUPS[conceptId];
    if (!concept) return;
    this.seenConcepts.add(conceptId);

    this.conceptBadge.textContent = concept.badge;
    this.conceptTitle.textContent = concept.title;
    this.conceptWhat.textContent = concept.whatItIs;
    this.conceptTip.textContent = concept.realLifeTip;
    this.conceptModal.hidden = false;
    this.audio.playSfx('popup');
  }

  private runDateScan(): void {
    this.audio.playSfx('scan');
    this.dateScanned = true;
    this.scanProgress = 0;

    const ri = this.currentCase.reverseImage;
    this.dateResultCard.hidden = false;
    this.dateFirstSeen.textContent = ri.firstSeenDate;
    this.dateOrigSource.textContent = ri.originalSource;
    this.dateOrigContext.textContent = ri.originalContext;

    if (ri.foundEarlier) {
      this.dateStatusBadge.textContent = `EARLIER MATCH (${ri.similarityPct}% SIMILAR)`;
      this.dateStatusBadge.className = 'result-status danger';
    } else {
      this.dateStatusBadge.textContent = 'NO EARLIER ARCHIVE MATCH';
      this.dateStatusBadge.className = 'result-status good';
    }

    if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 0) {
      this.tutorialStep = 1;
      this.updateTutorialUi();
    }
  }

  private pinDateFinding(): void {
    if (this.datePinned) return;
    this.datePinned = true;
    this.btnPinDate.disabled = true;
    this.btnPinDate.textContent = '✓ Pinned to Evidence Board';
    this.addPinnedClue({
      id: `date_${this.currentCase.id}`,
      source: 'date',
      label: this.currentCase.reverseImage.pinLabel,
      detail: this.currentCase.reverseImage.originalContext,
    });

    if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 1) {
      this.tutorialStep = 2;
      this.updateTutorialUi();
    }
  }

  private runUncrop(): void {
    this.audio.playSfx('uncrop');
    this.uncropped = true;
    const c = this.currentCase;

    this.uncropResultCard.hidden = false;
    this.uncropSummaryText.textContent = c.uncropSummary;
    if (c.hasDeceptiveCrop) {
      this.uncropStatusBadge.textContent = 'DECEPTIVE CROP EXPOSED';
      this.uncropStatusBadge.className = 'result-status warn';
    } else {
      this.uncropStatusBadge.textContent = 'FULL FRAME CHECKED';
      this.uncropStatusBadge.className = 'result-status';
    }
    this.btnQuickUncrop.textContent = '⤢ Frame Widened';
    this.btnQuickUncrop.classList.add('active');
    this.updateInspectProgress();
  }

  private pinUncropFinding(): void {
    if (this.uncropPinned) return;
    this.uncropPinned = true;
    this.btnPinUncrop.disabled = true;
    this.btnPinUncrop.textContent = '✓ Pinned to Evidence Board';
    this.addPinnedClue({
      id: `uncrop_${this.currentCase.id}`,
      source: 'uncrop',
      label: this.currentCase.uncropPinLabel,
      detail: this.currentCase.uncropSummary,
    });
  }

  private toggleLoupe(forceState?: boolean): void {
    const next = forceState !== undefined ? forceState : !this.loupeActive;
    if (next !== this.loupeActive) {
      this.loupeActive = next;
      this.audio.playSfx('loupe');
      this.updateLoupeButtons();
    }
  }

  private updateLoupeButtons(): void {
    this.btnToggleLoupe.textContent = this.loupeActive ? '🔍 Loupe: ON' : '🔍 Loupe: OFF';
    this.btnToggleLoupe.classList.toggle('active', this.loupeActive);
    this.btnPanelLoupe.textContent = this.loupeActive
      ? 'DEACTIVATE ZOOM LOUPE'
      : 'ACTIVATE 2.4× ZOOM LOUPE';
    this.btnQuickUncrop.textContent = this.uncropped ? '⤢ Frame Widened' : '⤢ Widen Frame';
    this.btnQuickUncrop.classList.toggle('active', this.uncropped);
  }

  private pinVisualClue(clueId: string): void {
    if (this.pinnedVisualClues.has(clueId)) return;
    const clue = this.currentCase.visualClues.find((cl) => cl.id === clueId);
    if (!clue) return;

    this.pinnedVisualClues.add(clueId);
    this.addPinnedClue({
      id: clue.id,
      source: 'loupe',
      label: clue.label,
      detail: clue.description,
    });
    this.updateInspectProgress();

    if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 2) {
      this.tutorialStep = 3;
      this.updateTutorialUi();
    }
  }

  private pinMetadataFinding(): void {
    if (this.metaPinned) return;
    this.metaPinned = true;
    this.btnPinMeta.disabled = true;
    this.btnPinMeta.textContent = '✓ Metadata Pinned';
    this.addPinnedClue({
      id: `meta_${this.currentCase.id}`,
      source: 'metadata',
      label: this.currentCase.metadata.isSuspicious
        ? 'Suspicious EXIF / Sync Metadata'
        : 'Consistent EXIF Metadata',
      detail: this.currentCase.metadata.suspiciousReason,
    });

    if (this.tutorialActive && this.caseIndex === 0 && this.tutorialStep === 2) {
      this.tutorialStep = 3;
      this.updateTutorialUi();
    }
  }

  private renderOutletCards(): void {
    this.outletList.innerHTML = '';
    const c = this.currentCase;

    for (const outlet of c.outlets) {
      const checked = this.checkedOutlets.has(outlet.id);
      const card = document.createElement('div');
      card.className = 'outlet-card';

      const top = document.createElement('div');
      top.className = 'outlet-top';
      top.innerHTML = `
        <div>
          <div class="outlet-name">${outlet.outletName}</div>
          <div class="outlet-tag">${outlet.tagline}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-check-outlet';
      btn.textContent = checked ? '✓ CHECKED' : 'CHECK WIRE';
      btn.disabled = checked;
      btn.addEventListener('click', () => this.checkOutlet(outlet.id));
      top.appendChild(btn);
      card.appendChild(top);

      if (checked) {
        const body = document.createElement('div');
        body.className = 'outlet-report-body';
        const stanceText =
          outlet.stance === 'corroborates' ? 'CORROBORATES CLAIM' : 'CONTRADICTS CLAIM';
        body.innerHTML = `
          <span class="stance-pill ${outlet.stance}">${stanceText}</span>
          <div><strong>${outlet.headline}</strong></div>
          <div>${outlet.summary}</div>
        `;
        card.appendChild(body);
      }

      this.outletList.appendChild(card);
    }

    const count = this.checkedOutlets.size;
    this.outletCounter.textContent =
      count >= 2
        ? `✓ Outlets Verified: ${count} / 2 (Ready to Publish!)`
        : `Outlets Verified: ${count} / 2 Required`;
    this.outletCounter.classList.toggle('ready', count >= 2);
  }

  private checkOutlet(outletId: string): void {
    if (this.checkedOutlets.has(outletId)) return;
    this.checkedOutlets.add(outletId);
    this.audio.playSfx('outlet');
    this.renderOutletCards();
    this.updateReportChecklist();

    if (
      this.tutorialActive &&
      this.caseIndex === 0 &&
      this.tutorialStep === 3 &&
      this.checkedOutlets.size >= 2
    ) {
      this.tutorialStep = 4;
      this.updateTutorialUi();
    }
  }

  private addPinnedClue(clue: PinnedClue): void {
    if (this.pinnedClues.some((c) => c.id === clue.id)) return;
    this.pinnedClues.push(clue);
    this.audio.playSfx('pin');
    this.updatePinboard();
    this.updateReportChecklist();
  }

  private updatePinboard(): void {
    this.pinboardCount.textContent = `${this.pinnedClues.length} ${
      this.pinnedClues.length === 1 ? 'Clue' : 'Clues'
    }`;
    this.pinboardChips.innerHTML = '';
    if (this.pinnedClues.length === 0) {
      this.pinboardChips.innerHTML =
        '<span class="pinboard-empty">No clues pinned yet—run a forensic tool!</span>';
      return;
    }
    for (const clue of this.pinnedClues) {
      const chip = document.createElement('span');
      chip.className = 'pinned-chip';
      chip.title = clue.detail;
      chip.textContent = `✓ ${clue.label}`;
      this.pinboardChips.appendChild(chip);
    }
  }

  private updateInspectProgress(): void {
    const visibleClues = this.currentCase.visualClues.filter(
      (cl) => !cl.requiresUncrop || this.uncropped,
    );
    const total = this.currentCase.visualClues.length;
    const found = this.pinnedVisualClues.size;
    if (visibleClues.length < total) {
      this.inspectClueProgress.textContent = `Visual Clues Tagged: ${found} / ${total} (Widen Frame to reveal more!)`;
    } else {
      this.inspectClueProgress.textContent = `Visual Clues Tagged: ${found} / ${total}`;
    }
  }

  private updateReportChecklist(): void {
    const cluesOk = this.pinnedClues.length >= 1;
    const outletsOk = this.checkedOutlets.size >= 2;
    this.chkClues.textContent = `Clues Pinned: ${this.pinnedClues.length}`;
    this.chkClues.classList.toggle('ok', cluesOk);
    this.chkOutlets.textContent = `Outlets: ${this.checkedOutlets.size}/2`;
    this.chkOutlets.classList.toggle('ok', outletsOk);
  }

  private selectVerdict(verdict: VerdictType): void {
    this.selectedVerdict = verdict;
    document.querySelectorAll<HTMLButtonElement>('.verdict-card').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.verdict === verdict);
    });
    this.btnPublish.disabled = false;
  }

  private publishReport(): void {
    if (!this.selectedVerdict) return;
    const c = this.currentCase;
    const isCorrect = this.selectedVerdict === c.correctVerdict;
    const wasFullyVerified = this.checkedOutlets.size >= 2 && this.pinnedClues.length >= 1;

    this.audio.playSfx('stamp');

    let trustDelta = 0;
    let stampText = 'FACT-CHECK PUBLISHED';
    let stampClass = 'stamp-banner';
    let titleText = 'Verified Report Published!';
    let explanation = c.verdictExplanation;

    if (isCorrect && wasFullyVerified) {
      trustDelta = this.trust < 100 ? 5 : 0;
      this.trust = Math.min(100, this.trust + trustDelta);
      this.quota += 1;
      this.score += 250 + this.pinnedClues.length * 50;
      this.audio.playSfx('success');
    } else if (isCorrect && !wasFullyVerified) {
      trustDelta = -15;
      this.trust = Math.max(0, this.trust + trustDelta);
      this.score += 75;
      stampText = 'UNVERIFIED PUBLISH';
      stampClass = 'stamp-banner warn';
      titleText = 'Right Guess — Missing Verification!';
      explanation =
        'Your verdict matched, but you published without checking 2 independent outlets and pinning evidence. Newsrooms lose Reader Trust when they publish unverified guesses! ' +
        c.verdictExplanation;
      this.audio.playSfx('alert');
    } else {
      trustDelta = -25;
      this.trust = Math.max(0, this.trust + trustDelta);
      stampText = 'CORRECTION ISSUED';
      stampClass = 'stamp-banner error';
      titleText = 'Reader Trust Dropped!';
      explanation =
        'Readers spotted the mistake and your newsroom had to issue a retraction. ' +
        c.verdictExplanation;
      this.audio.playSfx('alert');
    }

    this.outcomes.push({
      caseId: c.id,
      caseNumber: c.caseNumber,
      headline: c.claimedHeadline,
      chosenVerdict: this.selectedVerdict,
      correctVerdict: c.correctVerdict,
      isCorrect,
      wasFullyVerified,
      trustDelta,
      cluesPinned: this.pinnedClues.length,
      outletsChecked: this.checkedOutlets.size,
    });

    if (this.caseIndex === 0) {
      this.tutorialActive = false;
      this.updateTutorialUi();
    }

    this.updateHud();

    // Populate published report breakdown modal
    this.outcomeStamp.textContent = stampText;
    this.outcomeStamp.className = stampClass;
    this.outcomeTitle.textContent = titleText;
    this.outcomeYourVerdict.textContent = verdictLabel(this.selectedVerdict);
    this.outcomeActualVerdict.textContent = verdictLabel(c.correctVerdict);
    this.outcomeTrustDelta.textContent =
      trustDelta > 0 ? `+${trustDelta}%` : `${trustDelta}%`;
    this.outcomeExplanation.textContent = explanation;
    this.outcomeTakeaway.textContent = c.keyTakeaway;

    const isLast = this.trust <= 0 || this.caseIndex >= CASES.length - 1;
    this.btnNextCase.textContent = isLast ? 'VIEW SHIFT SUMMARY →' : 'NEXT BREAKING CASE →';
    this.outcomeModal.hidden = false;
  }

  private advanceAfterOutcome(): void {
    if (this.trust <= 0 || this.caseIndex >= CASES.length - 1) {
      this.finishShift();
    } else {
      this.loadCase(this.caseIndex + 1);
    }
  }

  private finishShift(): void {
    this.screen = 'gameover';
    this.gameShell.hidden = true;
    this.gameoverScreen.hidden = false;

    const passed = this.trust > 0 && this.quota >= QUOTA_TARGET;
    if (passed) {
      this.saved.shiftsCompleted += 1;
      this.audio.playSfx('success');
    }
    this.saved.bestScore = Math.max(this.saved.bestScore, this.score);
    this.saved.bestTrust = Math.max(this.saved.bestTrust, this.trust);
    void saveState(STORAGE_KEY, this.saved);

    this.summaryBadge.textContent = passed ? 'SHIFT 01 • QUOTA MET' : 'SHIFT 01 • REVIEW';
    this.summaryTitle.textContent =
      this.trust <= 0
        ? 'READER TRUST DEPLETED'
        : passed
          ? 'NEWSROOM TRUST PROTECTED!'
          : 'SHIFT COMPLETE — KEEP PRACTICING!';
    this.summarySubtitle.textContent = passed
      ? 'Outstanding forensic work! You checked dates, widened tricky crops, spotted synthetic artifacts, and verified with independent outlets.'
      : 'Good effort! Remember: always run forensic checks, pin your clues, and verify with at least two independent outlets before publishing.';

    this.sumTrust.textContent = `${this.trust}%`;
    this.sumQuota.textContent = `${this.quota} / ${QUOTA_TARGET}`;
    this.sumScore.textContent = String(this.score);
    this.sumBest.textContent = String(this.saved.bestScore);

    this.summaryLog.innerHTML = '';
    for (const o of this.outcomes) {
      const row = document.createElement('div');
      row.className = 'summary-row';
      const ok = o.isCorrect && o.wasFullyVerified;
      row.innerHTML = `
        <span>Case ${o.caseNumber}: ${o.headline}</span>
        <span class="${ok ? 'tag-ok' : 'tag-miss'}">${ok ? '✓ VERIFIED' : o.isCorrect ? '⚠ UNVERIFIED' : '✕ MISSED'}</span>
      `;
      this.summaryLog.appendChild(row);
    }
  }

  private updateHud(): void {
    this.hudShiftLabel.textContent = `SHIFT 01 • CASE ${this.caseIndex + 1}/${CASES.length}`;
    this.hudTrustValue.textContent = `${this.trust}%`;
    this.hudTrustBar.style.width = `${this.trust}%`;
    this.hudTrustBar.classList.toggle('warn', this.trust <= 60 && this.trust > 30);
    this.hudTrustBar.classList.toggle('danger', this.trust <= 30);
    this.hudQuotaValue.textContent = `${this.quota} / ${QUOTA_TARGET}`;
  }

  private updateMuteButton(): void {
    this.btnMute.textContent = this.audio.isMuted() ? '🔇 MUTED' : '🔊 ON';
  }

  private updateTutorialUi(): void {
    document.querySelectorAll('.tutorial-pulse').forEach((n) => n.classList.remove('tutorial-pulse'));

    if (!this.tutorialActive || this.caseIndex !== 0 || this.screen !== 'playing') {
      this.tutorialBanner.hidden = true;
      return;
    }

    const step = TUTORIAL_STEPS[Math.min(this.tutorialStep, TUTORIAL_STEPS.length - 1)];
    this.tutorialBanner.hidden = false;
    this.tutorialTitle.textContent = step.title;
    this.tutorialText.textContent = step.instruction;

    if (step.highlightTarget) {
      const target = document.getElementById(step.highlightTarget);
      if (target) target.classList.add('tutorial-pulse');
    }
  }

  private resizeCanvases(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Background canvas
    const bw = Math.max(1, Math.floor(window.innerWidth * dpr));
    const bh = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (this.bgCanvas.width !== bw || this.bgCanvas.height !== bh) {
      this.bgCanvas.width = bw;
      this.bgCanvas.height = bh;
    }

    // Evidence canvas
    const rect = this.canvasStage.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const ew = Math.max(1, Math.floor(rect.width * dpr));
      const eh = Math.max(1, Math.floor(rect.height * dpr));
      if (this.evCanvas.width !== ew || this.evCanvas.height !== eh) {
        this.evCanvas.width = ew;
        this.evCanvas.height = eh;
      }
    }
  }

  public step(dt: number): void {
    if (this.paused) return;
    const clamped = Math.min(0.1, Math.max(0, dt));
    this.time += clamped;

    // Animate Widen Frame (Uncrop) smoothly
    const targetCrop = this.uncropped ? 1 : 0;
    if (this.cropProgress < targetCrop) {
      this.cropProgress = Math.min(1, this.cropProgress + clamped * 1.45);
    }

    // Animate Reverse-Image scan sweep
    if (this.scanProgress >= 0) {
      this.scanProgress += clamped * 1.35;
      if (this.scanProgress > 1.05) {
        this.scanProgress = -1;
      }
    }
  }

  private renderFrame(): void {
    if (this.screen === 'title' || this.screen === 'gameover') {
      drawTitleBackdrop(this.bgCanvas, this.time);
    } else if (this.screen === 'playing') {
      this.renderer.render(this.evCanvas, {
        caseData: this.currentCase,
        time: this.time,
        cropProgress: this.cropProgress,
        scanProgress: this.scanProgress,
        loupeActive: this.loupeActive,
        pointerNormX: this.pointerNormX,
        pointerNormY: this.pointerNormY,
        pointerInside: this.pointerInside,
        pinnedClueIds: this.pinnedVisualClues,
        hoveredClueId: this.hoveredClueId,
      });
    }
  }

  private loop(nowMs: number): void {
    const dt = (nowMs - this.lastRafMs) / 1000;
    this.lastRafMs = nowMs;
    this.step(dt);
    this.renderFrame();
    requestAnimationFrame((ts) => this.loop(ts));
  }

  private getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.trust / 25)),
      player: {
        trust: this.trust,
        quota: this.quota,
        quotaTarget: QUOTA_TARGET,
        caseIndex: this.caseIndex,
        totalCases: CASES.length,
      },
      activeTab: this.activeTab,
      loupeActive: this.loupeActive,
      uncropped: this.uncropped,
      pinnedCount: this.pinnedClues.length,
      outletsChecked: this.checkedOutlets.size,
      tutorialStep: this.tutorialStep,
      paused: this.paused,
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderFrame();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startShift() {
        self.startShift();
      },
    };
  }
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => window.setTimeout(resolve, 1200)),
    ]);
  }
  new TruthLensGame();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    void boot();
  });
} else {
  void boot();
}
