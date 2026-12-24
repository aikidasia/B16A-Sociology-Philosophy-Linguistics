import {
  deleteState,
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { CASES } from './data/cases';
import { getRankForScore } from './data/glossary';
import {
  BiasId,
  CaseFile,
  ConceptId,
  FolderTab,
  SaveData,
  ToolId,
} from './types';

const SAVE_KEY = 'cbr_save_v1';
const HIGH_SCORE_KEY = 'cbr_high_score_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  score: 0,
  completedCases: [],
  results: {},
  seenConcepts: [],
  unlockedTools: [],
  clockEnabled: true,
  currentCaseIndex: 0,
};

export interface AuditFeedback {
  ok: boolean;
  headline: string;
  body: string;
  coachHints: string[];
  scoreEarned: number;
  rankUpTitle?: string;
  nextCaseUnlocked?: boolean;
  allComplete?: boolean;
}

export class GameState {
  screen: 'title' | 'playing' | 'gameover' = 'title';
  save: SaveData = structuredClone(DEFAULT_SAVE);
  highScore = 0;

  // Per-case active workspace state
  currentCaseIndex = 0;
  activeTab: FolderTab = 'brief';
  inspectedClues = new Set<string>();
  toolActivated = false;
  selectedBias: BiasId | null = null;
  checkedItems = new Set<string>();
  caseAttempts = 0;
  caseStamped = false;
  lastFeedback: AuditFeedback | null = null;

  // Explanation popup queue
  conceptQueue: ConceptId[] = [];
  activeConceptModal: ConceptId | null = null;

  // Deadline clock runtime
  timeLeft = 0;
  clockRunning = false;
  clockExpired = false;
  paused = false;

  // Listeners
  private listeners = new Set<() => void>();
  private unsubscribeAutoSave: (() => void) | null = null;

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify(): void {
    for (const fn of this.listeners) fn();
  }

  async hydrate(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData> | null>(SAVE_KEY, null);
      const hs = await loadState<number>(HIGH_SCORE_KEY, 0);
      this.highScore = Number.isFinite(hs) ? hs : 0;

      if (raw && typeof raw === 'object') {
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          score: Number.isFinite(raw.score) ? Number(raw.score) : 0,
          completedCases: Array.isArray(raw.completedCases)
            ? raw.completedCases.filter((id) => CASES.some((c) => c.id === id))
            : [],
          results:
            raw.results && typeof raw.results === 'object' ? raw.results : {},
          seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
          unlockedTools: Array.isArray(raw.unlockedTools)
            ? raw.unlockedTools
            : [],
          clockEnabled:
            typeof raw.clockEnabled === 'boolean' ? raw.clockEnabled : true,
          currentCaseIndex: Number.isFinite(raw.currentCaseIndex)
            ? Math.max(0, Math.min(CASES.length - 1, Number(raw.currentCaseIndex)))
            : 0,
        };
      }
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }

    this.currentCaseIndex = this.save.currentCaseIndex;
    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        [SAVE_KEY]: this.save,
        [HIGH_SCORE_KEY]: Math.max(this.highScore, this.save.score),
      }),
      { intervalMs: 12000 }
    );
    this.notify();
  }

  persist(): void {
    this.save.currentCaseIndex = this.currentCaseIndex;
    this.highScore = Math.max(this.highScore, this.save.score);
    void saveState(SAVE_KEY, this.save);
    void saveState(HIGH_SCORE_KEY, this.highScore);
  }

  async resetProgress(): Promise<void> {
    this.save = structuredClone(DEFAULT_SAVE);
    this.currentCaseIndex = 0;
    await deleteState(SAVE_KEY);
    this.startCase(0);
  }

  get currentCase(): CaseFile {
    return CASES[this.currentCaseIndex] ?? CASES[0];
  }

  get maxUnlockedIndex(): number {
    return Math.min(CASES.length - 1, this.save.completedCases.length);
  }

  get rank() {
    return getRankForScore(this.save.score);
  }

  get calibrationPct(): number {
    const completed = Object.values(this.save.results).filter((r) => r.completed);
    if (completed.length === 0) return 100;
    const totalAttempts = completed.reduce((sum, r) => sum + Math.max(1, r.attempts), 0);
    return Math.max(40, Math.min(100, Math.round((completed.length / totalAttempts) * 100)));
  }

  /** Returns 1..4 on Case 0 tutorial to guide the player step by step, or 0 outside tutorial */
  get tutorialStep(): number {
    const c = this.currentCase;
    if (!c.isTutorial || this.caseStamped) return 0;
    if (this.inspectedClues.size === 0) return 1;
    if (this.selectedBias !== c.correctBias) return 2;
    const correctIds = c.checklist.filter((i) => i.isCorrect).map((i) => i.id);
    const wrongChecked = c.checklist.some((i) => !i.isCorrect && this.checkedItems.has(i.id));
    const allCorrectChecked = correctIds.every((id) => this.checkedItems.has(id));
    if (!allCorrectChecked || wrongChecked) return 3;
    return 4;
  }

  startShift(): void {
    this.screen = 'playing';
    const nextIncomplete = CASES.findIndex(
      (c) => !this.save.completedCases.includes(c.id)
    );
    const startIdx = nextIncomplete >= 0 ? nextIncomplete : 0;
    this.startCase(startIdx);
  }

  startCase(index: number): void {
    const clamped = Math.max(0, Math.min(CASES.length - 1, index));
    this.currentCaseIndex = clamped;
    this.save.currentCaseIndex = clamped;
    this.screen = 'playing';

    const c = this.currentCase;
    this.activeTab = 'brief';
    this.inspectedClues.clear();
    this.toolActivated = false;
    this.selectedBias = null;
    this.checkedItems.clear();
    this.caseAttempts = 0;
    this.caseStamped = false;
    this.lastFeedback = null;

    if (c.unlockedTool && !this.save.unlockedTools.includes(c.unlockedTool)) {
      this.save.unlockedTools.push(c.unlockedTool);
    }

    // Setup Deadline Clock for this case
    if (c.deadlineSeconds > 0) {
      this.timeLeft = c.deadlineSeconds;
      this.clockExpired = false;
      this.clockRunning = this.save.clockEnabled;
    } else {
      this.timeLeft = 0;
      this.clockExpired = false;
      this.clockRunning = false;
    }

    // Queue unseen K-12 explanation cards for this case
    this.conceptQueue = c.introConcepts.filter(
      (cid) => !this.save.seenConcepts.includes(cid)
    );
    this.openNextConceptInQueue();

    this.persist();
    this.notify();
  }

  openNextConceptInQueue(): void {
    if (this.conceptQueue.length > 0) {
      const next = this.conceptQueue.shift()!;
      this.activeConceptModal = next;
      if (!this.save.seenConcepts.includes(next)) {
        this.save.seenConcepts.push(next);
        this.persist();
      }
    } else {
      this.activeConceptModal = null;
    }
    this.notify();
  }

  openConceptHelp(id: ConceptId): void {
    this.activeConceptModal = id;
    this.notify();
  }

  dismissConceptModal(): void {
    if (this.conceptQueue.length > 0) {
      this.openNextConceptInQueue();
    } else {
      this.activeConceptModal = null;
      this.notify();
    }
  }

  setTab(tab: FolderTab): void {
    this.activeTab = tab;
    this.notify();
  }

  inspectClue(clueId: string): boolean {
    const isNew = !this.inspectedClues.has(clueId);
    this.inspectedClues.add(clueId);
    this.notify();
    return isNew;
  }

  toggleToolActivated(): void {
    this.toolActivated = !this.toolActivated;
    this.notify();
  }

  selectBias(bias: BiasId): void {
    if (this.caseStamped) return;
    this.selectedBias = bias;
    this.lastFeedback = null;
    this.notify();
  }

  toggleChecklistItem(itemId: string): void {
    if (this.caseStamped) return;
    if (this.checkedItems.has(itemId)) {
      this.checkedItems.delete(itemId);
    } else {
      this.checkedItems.add(itemId);
    }
    this.lastFeedback = null;
    this.notify();
  }

  toggleDeadlineClock(): boolean {
    this.save.clockEnabled = !this.save.clockEnabled;
    const c = this.currentCase;
    if (c.deadlineSeconds > 0 && !this.caseStamped) {
      this.clockRunning = this.save.clockEnabled && !this.clockExpired;
      if (this.save.clockEnabled && this.timeLeft <= 0) {
        this.timeLeft = c.deadlineSeconds;
        this.clockExpired = false;
        this.clockRunning = true;
      }
    }
    this.persist();
    this.notify();
    return this.save.clockEnabled;
  }

  /** Step clock deterministically. Returns true if a low-time warning tick occurred. */
  tick(dt: number): boolean {
    if (
      this.screen !== 'playing' ||
      this.paused ||
      this.caseStamped ||
      this.activeConceptModal !== null ||
      !this.clockRunning ||
      !this.save.clockEnabled ||
      this.currentCase.deadlineSeconds <= 0
    ) {
      return false;
    }

    const prevSec = Math.ceil(this.timeLeft);
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    const nextSec = Math.ceil(this.timeLeft);

    if (this.timeLeft <= 0 && !this.clockExpired) {
      this.clockExpired = true;
      this.clockRunning = false;
      this.notify();
      return true;
    }

    if (nextSec !== prevSec) {
      this.notify();
      return nextSec <= 15 && nextSec > 0;
    }
    return false;
  }

  submitAudit(): AuditFeedback {
    const c = this.currentCase;
    this.caseAttempts += 1;

    const coachHints: string[] = [];
    const biasCorrect = this.selectedBias === c.correctBias;
    if (!this.selectedBias) {
      coachHints.push('First, tap a heuristic on the Bias Radar to spot which System 1 shortcut is active.');
    } else if (!biasCorrect) {
      coachHints.push(
        'Not quite that shortcut—re-read the System 1 quote and clues! Tap the "?" icons on the radar if you want a quick hint.'
      );
    }

    const requiredIds = c.checklist.filter((i) => i.isCorrect).map((i) => i.id);
    const wrongCheckedItems = c.checklist.filter(
      (i) => !i.isCorrect && this.checkedItems.has(i.id)
    );
    const missingRequired = requiredIds.filter((id) => !this.checkedItems.has(id));

    if (wrongCheckedItems.length > 0) {
      coachHints.push(wrongCheckedItems[0].coachTip);
    } else if (missingRequired.length > 0) {
      coachHints.push(
        `Check off all ${requiredIds.length} System 2 debiasing steps before stamping!`
      );
    }

    if (!biasCorrect || wrongCheckedItems.length > 0 || missingRequired.length > 0) {
      const feedback: AuditFeedback = {
        ok: false,
        headline: 'System 1 Still Sneaking In!',
        body: 'Good analysts double-check their work. Review the coaching tip below and adjust your audit:',
        coachHints,
        scoreEarned: 0,
      };
      this.lastFeedback = feedback;
      this.notify();
      return feedback;
    }

    // SUCCESS!
    this.caseStamped = true;
    this.clockRunning = false;

    const prevRank = this.rank;
    const alreadyCompleted = this.save.completedCases.includes(c.id);
    const basePoints = c.isTutorial ? 100 : 120;
    const firstTryBonus = this.caseAttempts === 1 ? 30 : 10;
    const speedBonus =
      c.deadlineSeconds > 0 && this.save.clockEnabled && !this.clockExpired
        ? Math.round((this.timeLeft / c.deadlineSeconds) * 25)
        : 0;
    const scoreEarned = alreadyCompleted ? 0 : basePoints + firstTryBonus + speedBonus;

    if (!alreadyCompleted) {
      this.save.score += scoreEarned;
      this.save.completedCases.push(c.id);
    }
    this.save.results[c.id] = {
      caseId: c.id,
      completed: true,
      firstTryPerfect: this.caseAttempts === 1,
      attempts: this.caseAttempts,
      scoreEarned: alreadyCompleted
        ? this.save.results[c.id]?.scoreEarned ?? 0
        : scoreEarned,
      timeRemaining: Math.round(this.timeLeft),
    };

    const newRank = this.rank;
    const rankUpTitle =
      newRank.id !== prevRank.id ? newRank.title : undefined;
    const nextCaseUnlocked =
      !alreadyCompleted && this.currentCaseIndex + 1 < CASES.length;
    const allComplete = this.save.completedCases.length >= CASES.length;

    const feedback: AuditFeedback = {
      ok: true,
      headline: 'DEBIASED • AUDIT APPROVED!',
      body: c.successSummary,
      coachHints: [c.realWorldTakeaway],
      scoreEarned,
      rankUpTitle,
      nextCaseUnlocked,
      allComplete,
    };

    this.lastFeedback = feedback;
    this.persist();
    this.notify();
    return feedback;
  }

  finishShift(): void {
    this.screen = 'gameover';
    this.persist();
    this.notify();
  }

  hasToolUnlocked(toolId: ToolId): boolean {
    return (
      this.save.unlockedTools.includes(toolId) ||
      this.currentCase.unlockedTool === toolId ||
      this.currentCase.toolData?.toolId === toolId
    );
  }

  dispose(): void {
    if (this.unsubscribeAutoSave) {
      this.unsubscribeAutoSave();
    }
  }
}
