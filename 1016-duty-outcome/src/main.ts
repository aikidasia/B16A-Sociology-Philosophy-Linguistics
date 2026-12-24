import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SoundController } from './audio/SoundController';
import { TableBackdrop } from './canvas/TableBackdrop';
import { MAIN_DILEMMAS, TUTORIAL_DILEMMAS } from './data/dilemmas';
import { POLICY_TOOLS } from './data/glossary';
import type {
  DecisionRecord,
  Dilemma,
  FrameworkId,
  GameHandle,
  GameState,
  SavedLedger,
  ToolId,
  VirtueTraitId,
} from './types';
import { UIRenderer } from './ui/Renderer';

const SAVE_KEY = 'duty_outcome_ledger_v1';

const DEFAULT_LEDGER: SavedLedger = {
  schemaVersion: 1,
  tutorialCompleted: false,
  chosenVirtues: ['honesty', 'courage'],
  currentDilemmaIndex: 0,
  publicTrust: 65,
  alignment: { utilitarian: 0, kantian: 0, virtue: 0 },
  unlockedTools: [],
  seenConcepts: [],
  history: [],
  sessionsCompleted: 0,
  bestPublicTrust: 65,
};

function sanitizeLedger(raw: unknown): SavedLedger {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_LEDGER);
  const obj = raw as Partial<SavedLedger>;
  const align = obj.alignment && typeof obj.alignment === 'object' ? obj.alignment : DEFAULT_LEDGER.alignment;
  return {
    schemaVersion: 1,
    tutorialCompleted: Boolean(obj.tutorialCompleted),
    chosenVirtues: Array.isArray(obj.chosenVirtues) && obj.chosenVirtues.length > 0
      ? (obj.chosenVirtues.slice(0, 2) as VirtueTraitId[])
      : [...DEFAULT_LEDGER.chosenVirtues],
    currentDilemmaIndex:
      typeof obj.currentDilemmaIndex === 'number' && Number.isFinite(obj.currentDilemmaIndex)
        ? Math.max(0, Math.min(MAIN_DILEMMAS.length - 1, Math.floor(obj.currentDilemmaIndex)))
        : 0,
    publicTrust:
      typeof obj.publicTrust === 'number' && Number.isFinite(obj.publicTrust)
        ? Math.max(0, Math.min(100, Math.round(obj.publicTrust)))
        : DEFAULT_LEDGER.publicTrust,
    alignment: {
      utilitarian: Number.isFinite(align.utilitarian) ? align.utilitarian : 0,
      kantian: Number.isFinite(align.kantian) ? align.kantian : 0,
      virtue: Number.isFinite(align.virtue) ? align.virtue : 0,
    },
    unlockedTools: Array.isArray(obj.unlockedTools) ? (obj.unlockedTools as ToolId[]) : [],
    seenConcepts: Array.isArray(obj.seenConcepts) ? obj.seenConcepts : [],
    history: Array.isArray(obj.history) ? obj.history : [],
    sessionsCompleted: Number.isFinite(obj.sessionsCompleted) ? (obj.sessionsCompleted as number) : 0,
    bestPublicTrust: Number.isFinite(obj.bestPublicTrust) ? (obj.bestPublicTrust as number) : 65,
  };
}

class DutyAndOutcomeGame {
  private backdrop: TableBackdrop;
  private sound: SoundController;
  private ui: UIRenderer;
  private state: GameState;
  private ledger: SavedLedger = structuredClone(DEFAULT_LEDGER);
  private paused = false;
  private rafId = 0;
  private lastTs = 0;

  constructor() {
    const canvas = document.getElementById('table-canvas') as HTMLCanvasElement;
    const appLayer = document.getElementById('app-layer') as HTMLElement;

    this.backdrop = new TableBackdrop(canvas);
    this.sound = new SoundController();

    this.state = {
      screen: 'title',
      score: 65,
      lives: MAIN_DILEMMAS.length,
      player: {
        publicTrust: 65,
        alignment: { utilitarian: 0, kantian: 0, virtue: 0 },
        chosenVirtues: ['honesty', 'courage'],
        unlockedTools: [],
      },
      tutorialStep: 1,
      tutorialCompleted: false,
      currentDilemmaIndex: 0,
      activeLenses: { utilitarian: true, kantian: false, virtue: false },
      compareMode: false,
      activeTools: {
        impact_audit: false,
        duty_checklist: false,
        character_reflection: false,
      },
      selectedOptionId: null,
      debriefRecord: null,
      popup: null,
      seenConcepts: [],
      history: [],
      muted: this.sound.isMuted(),
      ready: false,
    };

    this.ui = new UIRenderer(appLayer, {
      onStartTutorial: () => this.startTutorial(),
      onStartMainCases: () => this.startMainCases(),
      onToggleLens: (l) => this.toggleLens(l),
      onToggleCompare: () => this.toggleCompare(),
      onToggleTool: (t) => this.toggleTool(t),
      onToggleVirtueTrait: (tr) => this.toggleVirtueTrait(tr),
      onSelectOption: (id) => this.selectOption(id),
      onRatify: () => this.ratifySelection(),
      onNextDilemma: () => this.nextDilemma(),
      onOpenGlossary: (termId) => this.openGlossary(termId),
      onOpenLedger: () => this.openLedger(),
      onDismissPopup: () => this.dismissPopup(),
      onToggleMute: () => this.toggleMute(),
      onRestartAll: () => this.restartAll(),
    });

    this.bindGlobalInputs();
    this.registerWindowHandle();
    void this.init();
  }

  private async init(): Promise<void> {
    await Promise.allSettled([
      this.sound.preload(),
      document.fonts?.ready ?? Promise.resolve(),
      this.hydrateSave(),
    ]);

    this.state.ready = true;
    this.render();
    this.lastTs = performance.now();
    this.loop(this.lastTs);

    registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
      intervalMs: 12000,
    });
  }

  private async hydrateSave(): Promise<void> {
    const loaded = await loadState<SavedLedger>(SAVE_KEY, DEFAULT_LEDGER);
    this.ledger = sanitizeLedger(loaded);
    this.state.tutorialCompleted = this.ledger.tutorialCompleted;
    this.state.currentDilemmaIndex = this.ledger.currentDilemmaIndex;
    this.state.player.publicTrust = this.ledger.publicTrust;
    this.state.score = this.ledger.publicTrust;
    this.state.player.alignment = { ...this.ledger.alignment };
    this.state.player.chosenVirtues = [...this.ledger.chosenVirtues];
    this.state.player.unlockedTools = [...this.ledger.unlockedTools];
    this.state.seenConcepts = [...this.ledger.seenConcepts];
    this.state.history = [...this.ledger.history];
  }

  private buildSaveSnapshot(): SavedLedger {
    return {
      schemaVersion: 1,
      tutorialCompleted: this.state.tutorialCompleted,
      chosenVirtues: [...this.state.player.chosenVirtues],
      currentDilemmaIndex: this.state.currentDilemmaIndex,
      publicTrust: this.state.player.publicTrust,
      alignment: { ...this.state.player.alignment },
      unlockedTools: [...this.state.player.unlockedTools],
      seenConcepts: [...this.state.seenConcepts],
      history: [...this.state.history],
      sessionsCompleted: this.ledger.sessionsCompleted,
      bestPublicTrust: Math.max(this.ledger.bestPublicTrust, this.state.player.publicTrust),
    };
  }

  private persist(): void {
    void saveState(SAVE_KEY, this.buildSaveSnapshot());
  }

  private bindGlobalInputs(): void {
    const unlockOnce = () => {
      this.sound.unlockAndStartBgm();
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', (e) => {
      this.sound.unlockAndStartBgm();
      if (e.key === 'm' || e.key === 'M') {
        this.toggleMute();
        return;
      }
      if (e.key === 'Escape' && this.state.popup) {
        this.dismissPopup();
        return;
      }
      if (this.state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        this.startTutorial();
        return;
      }
      if (this.state.popup && e.key === 'Enter') {
        this.dismissPopup();
        return;
      }
      if (this.state.debriefRecord && e.key === 'Enter') {
        this.nextDilemma();
        return;
      }
      if (this.state.screen === 'tutorial' || this.state.screen === 'playing') {
        if (e.key === 'u' || e.key === 'U') this.toggleLens('utilitarian');
        else if (e.key === 'k' || e.key === 'K') this.toggleLens('kantian');
        else if (e.key === 'v' || e.key === 'V') this.toggleLens('virtue');
        else if (e.key === 'c' || e.key === 'C') this.toggleCompare();
        else if (e.key === '1' || e.key === '2' || e.key === '3') {
          const dilemma = this.getActiveDilemma();
          const idx = Number(e.key) - 1;
          if (dilemma.options[idx]) {
            this.selectOption(dilemma.options[idx].id);
          }
        } else if (e.key === 'Enter' && this.state.selectedOptionId) {
          this.ratifySelection();
        }
      }
    });
  }

  private getActiveDilemma(): Dilemma {
    if (this.state.screen === 'tutorial') {
      return TUTORIAL_DILEMMAS[Math.max(0, Math.min(TUTORIAL_DILEMMAS.length - 1, this.state.tutorialStep - 1))];
    }
    return MAIN_DILEMMAS[Math.max(0, Math.min(MAIN_DILEMMAS.length - 1, this.state.currentDilemmaIndex))];
  }

  private triggerNewConceptsFor(dilemma: Dilemma): void {
    const unseen = dilemma.newConcepts.filter((c) => !this.state.seenConcepts.includes(c));
    if (unseen.length > 0) {
      this.state.seenConcepts.push(...unseen);
      this.state.popup = { kind: 'concept', conceptIds: unseen };
      this.sound.play('chime');
    }
  }

  public startTutorial(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('card');
    this.state.screen = 'tutorial';
    this.state.tutorialStep = 1;
    this.state.selectedOptionId = null;
    this.state.debriefRecord = null;
    this.state.compareMode = false;
    this.state.activeLenses = { utilitarian: true, kantian: false, virtue: false };
    this.backdrop.setActiveLenses(this.state.activeLenses);
    this.backdrop.triggerLensPulse('utilitarian');
    this.triggerNewConceptsFor(TUTORIAL_DILEMMAS[0]);
    this.render();
  }

  public startMainCases(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('card');
    this.state.screen = 'playing';
    this.state.selectedOptionId = null;
    this.state.debriefRecord = null;
    this.state.activeLenses = { utilitarian: true, kantian: true, virtue: true };
    this.backdrop.setActiveLenses(this.state.activeLenses);

    // Ensure Impact Audit is unlocked when entering main cases
    if (!this.state.player.unlockedTools.includes('impact_audit')) {
      this.state.player.unlockedTools.push('impact_audit');
      this.state.activeTools.impact_audit = true;
      this.state.popup = { kind: 'tool_unlock', toolId: 'impact_audit' };
      this.sound.play('unlock');
    } else {
      this.triggerNewConceptsFor(this.getActiveDilemma());
    }
    this.render();
  }

  public toggleLens(lens: FrameworkId): void {
    this.sound.unlockAndStartBgm();
    this.state.activeLenses[lens] = !this.state.activeLenses[lens];
    this.backdrop.setActiveLenses(this.state.activeLenses);
    if (this.state.activeLenses[lens]) {
      this.backdrop.triggerLensPulse(lens);
    }
    this.sound.play('lens', lens === 'utilitarian' ? 1.0 : lens === 'kantian' ? 0.92 : 1.08);
    this.render();
  }

  public toggleCompare(): void {
    this.sound.unlockAndStartBgm();
    this.state.compareMode = !this.state.compareMode;
    if (this.state.compareMode) {
      const dilemma = this.getActiveDilemma();
      this.sound.play(dilemma.frameworkAgreement === 'clash' ? 'clash' : 'agree');
    } else {
      this.sound.play('card');
    }
    this.render();
  }

  public toggleTool(tool: ToolId): void {
    if (!this.state.player.unlockedTools.includes(tool)) return;
    this.sound.unlockAndStartBgm();
    this.state.activeTools[tool] = !this.state.activeTools[tool];
    this.sound.play('card', 1.08);
    this.render();
  }

  public toggleVirtueTrait(trait: VirtueTraitId): void {
    this.sound.unlockAndStartBgm();
    const list = this.state.player.chosenVirtues;
    const idx = list.indexOf(trait);
    if (idx >= 0) {
      list.splice(idx, 1);
    } else {
      if (list.length >= 2) {
        list.shift();
      }
      list.push(trait);
    }
    this.sound.play('lens', 1.12);
    this.persist();
    this.render();
  }

  public selectOption(optionId: string): void {
    this.sound.unlockAndStartBgm();
    this.state.selectedOptionId = optionId;
    this.sound.play('card');
    this.render();
  }

  public ratifySelection(): void {
    const dilemma = this.getActiveDilemma();
    const opt = dilemma.options.find((o) => o.id === this.state.selectedOptionId);
    if (!opt) return;
    if (dilemma.tutorialStep === 3 && this.state.player.chosenVirtues.length < 2) return;

    this.sound.unlockAndStartBgm();
    this.sound.play('seal');
    this.backdrop.triggerSealBurst();

    const aligned: FrameworkId[] = [];
    const clashed: FrameworkId[] = [];
    (['utilitarian', 'kantian', 'virtue'] as FrameworkId[]).forEach((fw) => {
      if (opt[fw].verdict === 'favored') {
        aligned.push(fw);
        this.state.player.alignment[fw] += 1;
      } else if (opt[fw].verdict === 'opposed') {
        clashed.push(fw);
      }
    });

    this.state.player.publicTrust = Math.max(
      0,
      Math.min(100, this.state.player.publicTrust + opt.trustDelta)
    );
    this.state.score = this.state.player.publicTrust;

    const record: DecisionRecord = {
      dilemmaId: dilemma.id,
      dilemmaTitle: dilemma.title,
      category: dilemma.category,
      optionId: opt.id,
      optionTitle: opt.shortTitle,
      trustDelta: opt.trustDelta,
      alignedFrameworks: aligned,
      clashedFrameworks: clashed,
      agreementType: dilemma.frameworkAgreement,
    };

    this.state.history.push(record);
    this.state.debriefRecord = record;
    this.persist();
    this.render();
  }

  public nextDilemma(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('card');
    this.state.debriefRecord = null;
    this.state.selectedOptionId = null;
    this.state.compareMode = false;

    if (this.state.screen === 'tutorial') {
      if (this.state.tutorialStep < 3) {
        this.state.tutorialStep = (this.state.tutorialStep + 1) as 1 | 2 | 3;
        if (this.state.tutorialStep === 2) {
          this.state.activeLenses = { utilitarian: true, kantian: true, virtue: false };
          this.backdrop.triggerLensPulse('kantian');
        } else if (this.state.tutorialStep === 3) {
          this.state.activeLenses = { utilitarian: false, kantian: false, virtue: true };
          this.backdrop.triggerLensPulse('virtue');
        }
        this.backdrop.setActiveLenses(this.state.activeLenses);
        this.triggerNewConceptsFor(TUTORIAL_DILEMMAS[this.state.tutorialStep - 1]);
        this.render();
        return;
      }

      // Tutorial finished -> enter main cases & unlock Impact Audit
      this.state.tutorialCompleted = true;
      this.state.currentDilemmaIndex = 0;
      this.state.lives = MAIN_DILEMMAS.length;
      this.persist();
      this.startMainCases();
      return;
    }

    // Main cases progression
    const completedMainCount = this.state.currentDilemmaIndex + 1;
    if (completedMainCount >= MAIN_DILEMMAS.length) {
      this.state.screen = 'gameover';
      this.state.lives = 0;
      this.ledger.sessionsCompleted += 1;
      this.sound.play('agree');
      this.persist();
      this.render();
      return;
    }

    this.state.currentDilemmaIndex = completedMainCount;
    this.state.lives = MAIN_DILEMMAS.length - completedMainCount;

    // Check if a new realistic Policy Tool unlocks
    const newlyUnlocked = POLICY_TOOLS.find(
      (t) =>
        t.unlockAfterCompleted === completedMainCount &&
        !this.state.player.unlockedTools.includes(t.id)
    );
    if (newlyUnlocked) {
      this.state.player.unlockedTools.push(newlyUnlocked.id);
      this.state.activeTools[newlyUnlocked.id] = true;
      this.state.popup = { kind: 'tool_unlock', toolId: newlyUnlocked.id };
      this.sound.play('unlock');
    } else {
      this.triggerNewConceptsFor(MAIN_DILEMMAS[this.state.currentDilemmaIndex]);
    }

    this.persist();
    this.render();
  }

  public openGlossary(termId?: string): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('chime');
    this.state.popup = { kind: 'glossary', highlightTermId: termId };
    this.render();
  }

  public openLedger(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('card');
    this.state.popup = { kind: 'ledger' };
    this.render();
  }

  public dismissPopup(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('card', 0.96);
    const wasToolUnlock = this.state.popup?.kind === 'tool_unlock';
    this.state.popup = null;
    if (wasToolUnlock && (this.state.screen === 'playing' || this.state.screen === 'tutorial')) {
      this.triggerNewConceptsFor(this.getActiveDilemma());
    }
    this.render();
  }

  public toggleMute(): void {
    this.state.muted = this.sound.toggleMute();
    this.render();
  }

  public restartAll(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('card');
    this.state.player.publicTrust = 65;
    this.state.score = 65;
    this.state.player.alignment = { utilitarian: 0, kantian: 0, virtue: 0 };
    this.state.currentDilemmaIndex = 0;
    this.state.lives = MAIN_DILEMMAS.length;
    this.state.history = [];
    this.state.debriefRecord = null;
    this.state.selectedOptionId = null;
    this.state.popup = null;
    this.state.screen = 'playing';
    this.persist();
    this.render();
  }

  private render(): void {
    this.ui.render(this.state);
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    if (!this.paused) {
      this.backdrop.update(dt);
      this.backdrop.render();
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.state,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.backdrop.update(dt);
        }
        this.backdrop.render();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastTs = performance.now();
      },
      startTutorial: () => this.startTutorial(),
      startMainCases: () => this.startMainCases(),
      toggleLens: (l: FrameworkId) => this.toggleLens(l),
      selectOption: (id: string) => this.selectOption(id),
      ratifySelection: () => this.ratifySelection(),
      dismissPopup: () => this.dismissPopup(),
      nextDilemma: () => this.nextDilemma(),
    };
    window.game = handle;
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.backdrop.dispose();
    this.sound.dispose();
  }
}

new DutyAndOutcomeGame();
