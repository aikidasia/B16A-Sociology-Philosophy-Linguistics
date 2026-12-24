import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CASES, CONCEPTS } from './data/cases';
import {
  CaseData,
  CaseResult,
  ConceptId,
  RuntimeGameState,
  SaveData,
  VanceMood,
} from './types';
import { SoundController } from './audio';

const SAVE_KEY = 'press_room_despinner_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedCaseIndex: 0,
  highScore: 0,
  completedCases: {},
  seenConcepts: [],
};

export interface VanceMessage {
  mood: VanceMood;
  text: string;
  badge?: string;
}

export class GameEngine extends EventEmitter {
  public state: RuntimeGameState;
  public save: SaveData = structuredClone(DEFAULT_SAVE);
  public decodedSpinIds = new Set<string>();
  public sortedClaims = new Map<string, 'fact' | 'spin'>();
  public mistakes = 0;
  public totalAttempts = 0;
  public lastFeedback: { type: 'good' | 'bad' | 'info'; text: string } | null = null;
  public lastCaseResult: CaseResult | null = null;
  public vance: VanceMessage = {
    mood: 'welcome',
    text: 'Ready to cut through corporate spin and print the plain truth?',
    badge: 'EDITOR VANCE',
  };

  private sound: SoundController;
  private lastWholeSecond = 0;
  private stampTimeout = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor(sound: SoundController) {
    super();
    this.sound = sound;
    const firstCase = CASES[0];
    this.state = {
      screen: 'title',
      score: 0,
      lives: 3,
      player: {
        caseIndex: 0,
        decodedCount: 0,
        totalSpinCount: firstCase.spinPhrases.length,
        sortedCount: 0,
        totalClaimCount: firstCase.claims.length,
        sourceChecked: !firstCase.sourceDoc,
        accuracy: 100,
        timeRemaining: firstCase.deadlineSeconds,
        stamped: false,
      },
      paused: false,
      activeSpinId: null,
      activeConceptId: null,
      sourceDrawerOpen: false,
      glossaryOpen: false,
      caseSelectOpen: false,
      tutorialStep: 0,
    };
  }

  async initStorage(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.save = {
          schemaVersion: 1,
          unlockedCaseIndex: Number.isFinite(raw.unlockedCaseIndex)
            ? Math.max(0, Math.min(CASES.length - 1, Number(raw.unlockedCaseIndex)))
            : 0,
          highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
          completedCases:
            raw.completedCases && typeof raw.completedCases === 'object'
              ? { ...raw.completedCases }
              : {},
          seenConcepts: Array.isArray(raw.seenConcepts)
            ? raw.seenConcepts.filter((c): c is ConceptId => c in CONCEPTS)
            : [],
        };
      }
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        [SAVE_KEY]: this.save,
      }),
      { intervalMs: 12000 }
    );
    this.emit('change');
  }

  get currentCase(): CaseData {
    return CASES[this.state.player.caseIndex] ?? CASES[0];
  }

  isReadyToApprove(): boolean {
    const c = this.currentCase;
    return (
      this.decodedSpinIds.size >= c.spinPhrases.length &&
      this.sortedClaims.size >= c.claims.length &&
      !this.state.player.stamped
    );
  }

  startShift(caseIndex?: number): void {
    this.sound.unlockAndPlayBgm();
    this.sound.play('paper', { volume: 0.7 });

    const idx =
      caseIndex !== undefined
        ? Math.max(0, Math.min(CASES.length - 1, caseIndex))
        : 0;
    const c = CASES[idx];

    this.decodedSpinIds.clear();
    this.sortedClaims.clear();
    this.mistakes = 0;
    this.totalAttempts = 0;
    this.lastFeedback = null;
    this.lastCaseResult = null;
    this.stampTimeout = 0;

    this.state.screen = 'playing';
    this.state.paused = false;
    this.state.activeSpinId = null;
    this.state.activeConceptId = null;
    this.state.sourceDrawerOpen = false;
    this.state.glossaryOpen = false;
    this.state.caseSelectOpen = false;
    this.state.tutorialStep = c.isTutorial ? 1 : 0;

    this.state.player = {
      caseIndex: idx,
      decodedCount: 0,
      totalSpinCount: c.spinPhrases.length,
      sortedCount: 0,
      totalClaimCount: c.claims.length,
      sourceChecked: !c.sourceDoc,
      accuracy: 100,
      timeRemaining: c.deadlineSeconds,
      stamped: false,
    };
    this.lastWholeSecond = Math.ceil(c.deadlineSeconds);

    this.vance = {
      mood: c.isTutorial ? 'explain' : 'welcome',
      text: c.vanceIntro,
      badge: c.isTutorial ? 'TUTORIAL • STEP 1' : `CASE ${c.caseNumber} BRIEF`,
    };

    // Trigger intro concept popup for non-tutorial cases if unseen
    if (!c.isTutorial) {
      const unseen = c.introConcepts.find((id) => !this.save.seenConcepts.includes(id));
      if (unseen) {
        this.openConceptPopup(unseen);
      }
    }

    this.emit('change');
  }

  openConceptPopup(id: ConceptId, markSeen = true): void {
    this.state.activeConceptId = id;
    if (markSeen && !this.save.seenConcepts.includes(id)) {
      this.save.seenConcepts.push(id);
      void saveState(SAVE_KEY, this.save);
    }
    this.emit('change');
  }

  closeConceptPopup(): void {
    this.state.activeConceptId = null;
    this.sound.play('highlight', { volume: 0.45 });
    this.emit('change');
  }

  openSpin(spinId: string): void {
    if (this.state.screen !== 'playing' || this.state.player.stamped) return;
    if (this.decodedSpinIds.has(spinId)) return;

    const c = this.currentCase;
    const phrase = c.spinPhrases.find((p) => p.id === spinId);
    if (!phrase) return;

    this.sound.play('lensOpen', { volume: 0.72 });
    this.state.activeSpinId = spinId;
    this.lastFeedback = null;

    // Trigger tutorial Euphemism concept popup on first click in Case 1
    if (phrase.conceptId && !this.save.seenConcepts.includes(phrase.conceptId)) {
      this.openConceptPopup(phrase.conceptId, true);
    }

    if (phrase.requiresSourceCheck && !this.state.player.sourceChecked && c.sourceDoc) {
      this.vance = {
        mood: 'skeptical',
        text: `Tip: Tap "CHECK SOURCE" on the Clipboard to inspect the ${c.sourceDoc.title} before choosing!`,
        badge: 'FACT-CHECK TIP',
      };
    }

    this.emit('lens', { active: true });
    this.emit('change');
  }

  closeSpin(): void {
    this.state.activeSpinId = null;
    this.emit('lens', { active: false });
    this.emit('change');
  }

  selectSpinChoice(spinId: string, choiceId: string, clientX?: number, clientY?: number): void {
    if (this.state.screen !== 'playing' || this.state.player.stamped) return;
    const c = this.currentCase;
    const phrase = c.spinPhrases.find((p) => p.id === spinId);
    if (!phrase || this.decodedSpinIds.has(spinId)) return;
    const choice = phrase.choices.find((ch) => ch.id === choiceId);
    if (!choice) return;

    this.totalAttempts += 1;

    if (choice.isCorrect) {
      this.decodedSpinIds.add(spinId);
      this.state.player.decodedCount = this.decodedSpinIds.size;
      this.state.score += 150;
      this.state.activeSpinId = null;
      this.updateAccuracy();
      this.sound.play('correct', { volume: 0.8 });
      this.lastFeedback = { type: 'good', text: choice.feedback };

      this.emit('lens', { active: false });
      this.emit('spark', { clientX, clientY });

      if (c.isTutorial && this.decodedSpinIds.size === 1) {
        this.state.tutorialStep = 2;
        this.vance = {
          mood: 'celebrate',
          text: 'Nailed it! "Strategic workforce rightsizing" means layoffs. Now decode the other glowing phrases, then sort the claims on your Clipboard!',
          badge: 'TUTORIAL • STEP 2',
        };
      } else if (this.isReadyToApprove()) {
        this.state.tutorialStep = c.isTutorial ? 4 : 0;
        this.vance = {
          mood: 'celebrate',
          text: c.vanceReady,
          badge: 'READY FOR PRINT',
        };
      } else if (this.decodedSpinIds.size === c.spinPhrases.length) {
        this.state.tutorialStep = c.isTutorial ? 3 : 0;
        if (!this.save.seenConcepts.includes('hard_metric')) {
          this.openConceptPopup('hard_metric', true);
        }
        this.vance = {
          mood: 'explain',
          text: 'All spin phrases decoded! Now sort each claim on the Clipboard into FACT (Hard Metric) or SPIN (Vague Buzzwords).',
          badge: c.isTutorial ? 'TUTORIAL • STEP 3' : 'SORT CLAIMS',
        };
      } else {
        this.vance = {
          mood: 'celebrate',
          text: choice.feedback,
          badge: 'CLEAN TRANSLATION',
        };
      }
    } else {
      this.mistakes += 1;
      this.state.score = Math.max(0, this.state.score - 25);
      this.state.player.timeRemaining = Math.max(5, this.state.player.timeRemaining - 5);
      this.updateAccuracy();
      this.sound.play('wrong', { volume: 0.75 });
      this.lastFeedback = { type: 'bad', text: choice.feedback };
      this.vance = {
        mood: 'skeptical',
        text: choice.feedback,
        badge: choice.trapType === 'exaggerated' ? 'AVOID EXAGGERATION' : 'STILL SPIN!',
      };
      this.emit('wrong');
    }

    this.emit('change');
  }

  sortClaim(claimId: string, category: 'fact' | 'spin', clientX?: number, clientY?: number): void {
    if (this.state.screen !== 'playing' || this.state.player.stamped) return;
    const c = this.currentCase;
    const claim = c.claims.find((cl) => cl.id === claimId);
    if (!claim || this.sortedClaims.has(claimId)) return;

    if (!this.save.seenConcepts.includes('hard_metric')) {
      this.openConceptPopup('hard_metric', true);
    }

    this.totalAttempts += 1;

    if (claim.category === category) {
      this.sortedClaims.set(claimId, category);
      this.state.player.sortedCount = this.sortedClaims.size;
      this.state.score += 100;
      this.updateAccuracy();
      this.sound.play('correct', { volume: 0.72 });
      this.lastFeedback = { type: 'good', text: claim.explanation };
      this.emit('spark', { clientX, clientY });

      if (this.isReadyToApprove()) {
        this.state.tutorialStep = c.isTutorial ? 4 : 0;
        this.vance = {
          mood: 'celebrate',
          text: c.vanceReady,
          badge: 'READY FOR PRINT',
        };
      } else {
        this.vance = {
          mood: 'celebrate',
          text: claim.explanation,
          badge: category === 'fact' ? 'HARD METRIC VERIFIED' : 'VAGUE SPIN FLAGGED',
        };
      }
    } else {
      this.mistakes += 1;
      this.state.score = Math.max(0, this.state.score - 20);
      this.state.player.timeRemaining = Math.max(5, this.state.player.timeRemaining - 4);
      this.updateAccuracy();
      this.sound.play('wrong', { volume: 0.72 });
      const hint =
        claim.category === 'fact'
          ? 'Look closely—that claim has a specific number, date, or checkable record. That makes it a HARD METRIC!'
          : 'No measurable proof or numbers there—just upbeat buzzwords. That belongs in VAGUE SPIN!';
      this.lastFeedback = { type: 'bad', text: hint };
      this.vance = {
        mood: 'skeptical',
        text: hint,
        badge: 'CHECK AGAIN',
      };
      this.emit('wrong');
    }

    this.emit('change');
  }

  toggleSourceDrawer(open?: boolean): void {
    const c = this.currentCase;
    if (!c.sourceDoc) return;
    const next = open ?? !this.state.sourceDrawerOpen;
    this.state.sourceDrawerOpen = next;
    if (next) {
      this.sound.play('paper', { volume: 0.75 });
      if (!this.state.player.sourceChecked) {
        this.state.player.sourceChecked = true;
        this.state.score += 75;
        this.vance = {
          mood: 'explain',
          text: `Smart move! Comparing the press release to "${c.sourceDoc.title}" exposes the real numbers.`,
          badge: 'SOURCE VERIFIED',
        };
      }
    }
    this.emit('change');
  }

  toggleGlossary(open?: boolean): void {
    this.state.glossaryOpen = open ?? !this.state.glossaryOpen;
    if (this.state.glossaryOpen) {
      this.state.caseSelectOpen = false;
      this.sound.play('paper', { volume: 0.55 });
    }
    this.emit('change');
  }

  toggleCaseSelect(open?: boolean): void {
    this.state.caseSelectOpen = open ?? !this.state.caseSelectOpen;
    if (this.state.caseSelectOpen) {
      this.state.glossaryOpen = false;
      this.sound.play('paper', { volume: 0.55 });
    }
    this.emit('change');
  }

  approveCopy(clientX?: number, clientY?: number): void {
    if (!this.isReadyToApprove()) return;

    this.state.player.stamped = true;
    this.state.activeSpinId = null;
    this.state.sourceDrawerOpen = false;
    this.sound.play('stamp', { volume: 0.95 });
    this.emit('stamp', { clientX, clientY });

    // Calculate bonus & grade
    const timeBonus = Math.round(this.state.player.timeRemaining * 2);
    this.state.score += timeBonus;
    const acc = this.state.player.accuracy;
    const grade: 'S' | 'A' | 'B' | 'C' =
      acc >= 95 && this.mistakes === 0
        ? 'S'
        : acc >= 85
          ? 'A'
          : acc >= 70
            ? 'B'
            : 'C';

    const c = this.currentCase;
    const result: CaseResult = {
      caseId: c.id,
      score: this.state.score,
      accuracy: acc,
      timeRemaining: Math.round(this.state.player.timeRemaining),
      grade,
      mistakes: this.mistakes,
    };
    this.lastCaseResult = result;

    // Persist progress
    this.save.highScore = Math.max(this.save.highScore, this.state.score);
    this.save.unlockedCaseIndex = Math.max(
      this.save.unlockedCaseIndex,
      Math.min(CASES.length - 1, this.state.player.caseIndex + 1)
    );
    const prev = this.save.completedCases[c.id];
    if (!prev || result.score > prev.score) {
      this.save.completedCases[c.id] = result;
    }
    void saveState(SAVE_KEY, this.save);

    this.stampTimeout = 1.15;
    this.emit('change');
  }

  nextCase(): void {
    const nextIdx = this.state.player.caseIndex + 1;
    if (nextIdx < CASES.length) {
      this.startShift(nextIdx);
    } else {
      // Replay from case 1 keeping cumulative high score
      this.state.score = 0;
      this.startShift(0);
    }
  }

  replayCase(): void {
    this.startShift(this.state.player.caseIndex);
  }

  goToTitle(): void {
    this.state.screen = 'title';
    this.state.activeSpinId = null;
    this.state.activeConceptId = null;
    this.state.sourceDrawerOpen = false;
    this.state.glossaryOpen = false;
    this.state.caseSelectOpen = false;
    this.emit('lens', { active: false });
    this.emit('change');
  }

  pause(): void {
    this.state.paused = true;
    this.emit('change');
  }

  resume(): void {
    this.state.paused = false;
    this.emit('change');
  }

  update(dt: number): void {
    if (this.state.screen !== 'playing' || this.state.paused) return;

    // Handle post-stamp beat before showing summary modal
    if (this.state.player.stamped) {
      if (this.stampTimeout > 0) {
        this.stampTimeout -= dt;
        if (this.stampTimeout <= 0) {
          this.state.screen = 'summary';
          this.sound.play('fanfare', { volume: 0.75 });
          this.emit('change');
        }
      }
      return;
    }

    // Pause deadline clock while reading an educational concept popup or glossary
    if (this.state.activeConceptId || this.state.glossaryOpen || this.state.caseSelectOpen) {
      return;
    }

    this.state.player.timeRemaining = Math.max(0, this.state.player.timeRemaining - dt);
    const whole = Math.ceil(this.state.player.timeRemaining);
    if (whole !== this.lastWholeSecond) {
      this.lastWholeSecond = whole;
      if (whole <= 20 && whole > 0) {
        this.sound.play('tick', { volume: 0.45, rate: whole <= 10 ? 1.15 : 1.0 });
      }
      this.emit('tick');
    }

    if (this.state.player.timeRemaining <= 0) {
      this.state.screen = 'gameover';
      this.sound.play('wrong', { volume: 0.85, rate: 0.8 });
      this.emit('change');
    }
  }

  private updateAccuracy(): void {
    if (this.totalAttempts <= 0) {
      this.state.player.accuracy = 100;
      return;
    }
    const correct = Math.max(0, this.totalAttempts - this.mistakes);
    this.state.player.accuracy = Math.round((correct / this.totalAttempts) * 100);
  }

  dispose(): void {
    this.unsubscribeAutoSave?.();
  }
}
