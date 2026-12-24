import {
  AUDIT_BADGES,
  CASE_1_CLUES,
  CASE_1_DURATION_SECONDS,
  DISCLOSURE_ENTRIES,
  TUTORIAL_STEPS,
  VERDICT_OPTIONS,
} from './data/case1';
import { bus } from './events';
import type { AudioController } from './audio';
import type {
  AuditBadgeDef,
  ClueId,
  ConceptCardDef,
  DossierTab,
  GameScreen,
  GameStateSnapshot,
  VerdictId,
} from './types';

export class GameController {
  private screen: GameScreen = 'title';
  private score = 0;
  private lives = 3;
  private timeRemaining = CASE_1_DURATION_SECONDS;
  private paused = false;
  private activeTab: DossierTab = 'article';
  private foundClues = new Set<ClueId>();
  private sponsorStarted = false;
  private sponsorLinked = false;
  private bonusBylineMatched = false;

  private tutorialActive = true;
  private tutorialStepIndex = 0;
  private activeConcept: ConceptCardDef | null = null;
  private seenConcepts = new Set<string>();

  private verdictModalOpen = false;
  private selectedVerdict: VerdictId | null = null;
  private verdictSubmitted = false;
  private verdictCorrect = false;
  private earnedBadges: AuditBadgeDef[] = [];

  private hintedClue: ClueId | null = null;
  private hintedDisclosureId: string | null = null;
  private lastTickWholeSecond = CASE_1_DURATION_SECONDS;
  private pointerX = 640;
  private pointerY = 360;

  constructor(private audio: AudioController) {}

  getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      timeRemaining: Math.max(0, Math.ceil(this.timeRemaining)),
      paused: this.paused,
      activeTab: this.activeTab,
      foundClues: Array.from(this.foundClues),
      sponsorStarted: this.sponsorStarted,
      sponsorLinked: this.sponsorLinked,
      tutorialStepIndex: this.tutorialStepIndex,
      tutorialActive: this.tutorialActive,
      activeConcept: this.activeConcept,
      verdictModalOpen: this.verdictModalOpen,
      selectedVerdict: this.selectedVerdict,
      verdictSubmitted: this.verdictSubmitted,
      verdictCorrect: this.verdictCorrect,
      earnedBadges: [...this.earnedBadges],
      player: {
        x: Math.round(this.pointerX),
        y: Math.round(this.pointerY),
        cluesFound: this.foundClues.size,
        totalClues: Object.keys(CASE_1_CLUES).length,
      },
    };
  }

  getHintState(): { clue: ClueId | null; disclosureId: string | null } {
    return {
      clue: this.hintedClue,
      disclosureId: this.hintedDisclosureId,
    };
  }

  setPointer(x: number, y: number): void {
    this.pointerX = x;
    this.pointerY = y;
    bus.emit('pointer:lens', { x, y });
  }

  startAudit(): void {
    void this.audio.unlockAndStartBgm();
    this.audio.playSfx('paper', 0.8);
    this.screen = 'playing';
    this.score = 0;
    this.lives = 3;
    this.timeRemaining = CASE_1_DURATION_SECONDS;
    this.lastTickWholeSecond = CASE_1_DURATION_SECONDS;
    this.paused = false;
    this.activeTab = 'article';
    this.foundClues.clear();
    this.sponsorStarted = false;
    this.sponsorLinked = false;
    this.bonusBylineMatched = false;
    this.tutorialActive = true;
    this.tutorialStepIndex = 0;
    this.activeConcept = null;
    this.seenConcepts.clear();
    this.verdictModalOpen = false;
    this.selectedVerdict = null;
    this.verdictSubmitted = false;
    this.verdictCorrect = false;
    this.earnedBadges = [];
    this.hintedClue = null;
    this.hintedDisclosureId = null;
    bus.emit('fx:flash', { color: 0xfde047, alpha: 0.14 });
    this.emitState();
  }

  resetCase(): void {
    this.startAudit();
  }

  sim(seconds: number): void {
    if (seconds <= 0) return;
    if (this.screen !== 'playing') return;
    if (this.paused || this.activeConcept || this.verdictModalOpen || this.verdictSubmitted) {
      return;
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - seconds);
    const wholeSec = Math.ceil(this.timeRemaining);
    if (wholeSec !== this.lastTickWholeSecond) {
      this.lastTickWholeSecond = wholeSec;
      if (wholeSec <= 30 && wholeSec > 0) {
        this.audio.playSfx('tick', 0.45);
      }
      if (wholeSec === 0) {
        this.audio.playSfx('popup', 0.7);
        this.verdictModalOpen = true;
        bus.emit(
          'ui:toast',
          'Town Meeting Broadcast is starting! Submit your Audit Verdict now.'
        );
      }
      this.emitState();
    }
  }

  togglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    this.audio.playSfx('click', 0.65);
    this.emitState();
  }

  pause(): void {
    this.paused = true;
    this.emitState();
  }

  resume(): void {
    this.paused = false;
    this.emitState();
  }

  skipTutorial(): void {
    this.tutorialActive = false;
    this.audio.playSfx('click', 0.6);
    this.emitState();
  }

  setActiveTab(tab: DossierTab): void {
    if (this.activeTab === tab) return;
    this.activeTab = tab;
    this.audio.playSfx('paper', 0.75);
    this.emitState();
  }

  dismissConcept(): void {
    if (!this.activeConcept) return;
    this.activeConcept = null;
    this.audio.playSfx('click', 0.65);
    this.emitState();
  }

  inspectClue(clueId: ClueId, clientX?: number, clientY?: number): void {
    if (this.screen !== 'playing') return;
    const clue = CASE_1_CLUES[clueId];
    if (!clue) return;

    this.hintedClue = null;
    const fxX = clientX ?? this.pointerX;
    const fxY = clientY ?? this.pointerY;

    // Special 2-step flow for Undisclosed Sponsor cross-reference
    if (clueId === 'sponsor' && !this.sponsorLinked) {
      this.sponsorStarted = true;
      this.audio.playSfx('discover', 0.8);
      bus.emit('fx:pulse', { x: fxX, y: fxY, color: 0xeab308 });
      bus.emit('fx:flash', { color: 0xeab308, alpha: 0.14 });
      if (this.tutorialActive && this.tutorialStepIndex === 1) {
        this.tutorialStepIndex = 2;
      }
      bus.emit(
        'ui:toast',
        'Suspicious sponsor tag! Open "Financial Disclosure" tab to trace who paid for it.'
      );
      this.emitState();
      return;
    }

    if (this.foundClues.has(clueId)) {
      // Allow re-reading the plain-language concept card anytime
      this.audio.playSfx('popup', 0.65);
      this.activeConcept = clue.concept;
      this.emitState();
      return;
    }

    this.foundClues.add(clueId);
    this.score += clue.points;
    this.audio.playSfx('discover', 0.85);
    bus.emit('fx:pulse', { x: fxX, y: fxY, color: 0x2dd4bf });
    bus.emit('fx:flash', { color: 0x2dd4bf, alpha: 0.16 });

    if (this.tutorialActive && this.tutorialStepIndex === 0 && clueId === 'byline') {
      this.tutorialStepIndex = 1;
    }

    if (!this.seenConcepts.has(clue.concept.id)) {
      this.seenConcepts.add(clue.concept.id);
      this.activeConcept = clue.concept;
      this.audio.playSfx('popup', 0.6);
    }

    this.checkAllCluesFoundToast();
    this.emitState();
  }

  selectDisclosure(entryId: string, clientX?: number, clientY?: number): boolean {
    if (this.screen !== 'playing') return false;
    const entry = DISCLOSURE_ENTRIES.find((e) => e.id === entryId);
    if (!entry) return false;

    this.hintedDisclosureId = null;
    const fxX = clientX ?? this.pointerX;
    const fxY = clientY ?? this.pointerY;

    if (entry.isSponsorMatch) {
      if (this.sponsorLinked) {
        bus.emit('ui:toast', 'Funding Trail already verified! Return to the News Article tab.');
        return true;
      }
      this.sponsorStarted = true;
      this.sponsorLinked = true;
      this.foundClues.add('sponsor');
      this.score += CASE_1_CLUES.sponsor.points;
      this.audio.playSfx('link', 0.9);
      bus.emit('fx:pulse', { x: fxX, y: fxY, color: 0x2dd4bf });
      bus.emit('fx:flash', { color: 0x2dd4bf, alpha: 0.2 });

      if (this.tutorialActive && this.tutorialStepIndex <= 2) {
        this.tutorialStepIndex = 3;
      }

      if (!this.seenConcepts.has(CASE_1_CLUES.sponsor.concept.id)) {
        this.seenConcepts.add(CASE_1_CLUES.sponsor.concept.id);
        this.activeConcept = CASE_1_CLUES.sponsor.concept;
      }

      this.checkAllCluesFoundToast();
      this.emitState();
      return true;
    }

    if (entry.isBylineBonus && !this.bonusBylineMatched) {
      this.bonusBylineMatched = true;
      this.score += 75;
      this.audio.playSfx('discover', 0.7);
      bus.emit('fx:pulse', { x: fxX, y: fxY, color: 0xeab308 });
      bus.emit('ui:toast', entry.matchFeedback);
      this.emitState();
      return true;
    }

    this.audio.playSfx('nudge', 0.7);
    bus.emit('ui:toast', entry.matchFeedback);
    return false;
  }

  triggerHint(): void {
    if (this.screen !== 'playing') return;
    this.audio.playSfx('popup', 0.7);

    if (this.sponsorStarted && !this.sponsorLinked) {
      this.activeTab = 'disclosure';
      this.hintedDisclosureId = 'disc_sponsorship';
      bus.emit(
        'ui:toast',
        'Hint: Look for the $18,500 payment to The Oakridge Daily on this sheet!'
      );
      this.emitState();
      return;
    }

    const order: ClueId[] = ['byline', 'sponsor', 'headline', 'photo', 'counterdata'];
    const nextMissing = order.find((id) => !this.foundClues.has(id));
    if (nextMissing) {
      this.activeTab = 'article';
      this.hintedClue = nextMissing;
      bus.emit(
        'ui:toast',
        `Hint: Inspect the highlighted "${CASE_1_CLUES[nextMissing].label}" section!`
      );
    } else {
      bus.emit(
        'ui:toast',
        'All 5 clues uncovered! Click "Submit Audit Verdict" to finish Case 1.'
      );
    }
    this.emitState();
  }

  openVerdictModal(): void {
    if (this.screen !== 'playing') return;
    if (this.foundClues.size < 3 && this.timeRemaining > 0) {
      this.audio.playSfx('nudge', 0.7);
      bus.emit(
        'ui:toast',
        `Find at least 3 clues before submitting your verdict (${this.foundClues.size}/5 found).`
      );
      return;
    }
    this.audio.playSfx('popup', 0.75);
    this.verdictModalOpen = true;
    this.emitState();
  }

  closeVerdictModal(): void {
    if (this.verdictSubmitted) return;
    this.verdictModalOpen = false;
    this.audio.playSfx('click', 0.6);
    this.emitState();
  }

  selectVerdictOption(verdictId: VerdictId): void {
    this.selectedVerdict = verdictId;
    this.audio.playSfx('click', 0.65);
    this.emitState();
  }

  submitVerdict(verdictId?: VerdictId): void {
    const choiceId = verdictId ?? this.selectedVerdict;
    if (!choiceId) {
      this.audio.playSfx('nudge', 0.7);
      bus.emit('ui:toast', 'Choose a transparency rating before stamping your verdict!');
      return;
    }

    const option = VERDICT_OPTIONS.find((v) => v.id === choiceId);
    if (!option) return;

    this.selectedVerdict = choiceId;
    this.verdictSubmitted = true;
    this.verdictCorrect = option.isCorrect;
    this.verdictModalOpen = true;
    this.screen = 'gameover';

    if (option.isCorrect) {
      const timeBonus = Math.round(this.timeRemaining * 2);
      this.score += 350 + timeBonus;
    } else {
      this.lives = Math.max(1, this.lives - 1);
    }

    // Compute earned glowing Audit Badges
    const badges: AuditBadgeDef[] = [];
    if (this.sponsorLinked) badges.push(AUDIT_BADGES.funding);
    if (this.foundClues.has('photo')) badges.push(AUDIT_BADGES.framer);
    if (this.foundClues.has('counterdata')) badges.push(AUDIT_BADGES.missing_data);
    if (this.foundClues.size === 5 && option.isCorrect) {
      badges.push(AUDIT_BADGES.five_questions);
    }
    this.earnedBadges = badges;

    this.audio.playSfx('stamp', 0.9);
    if (option.isCorrect) {
      this.audio.playSfx('fanfare', 0.8);
      bus.emit('fx:celebrate');
    } else {
      bus.emit('fx:flash', { color: 0xf59e0b, alpha: 0.18 });
    }

    this.emitState();
  }

  reviewDossier(): void {
    this.verdictModalOpen = false;
    this.screen = 'playing';
    this.paused = true;
    this.audio.playSfx('paper', 0.7);
    this.emitState();
  }

  private checkAllCluesFoundToast(): void {
    if (this.foundClues.size === 5) {
      bus.emit(
        'ui:toast',
        'All 5 Core Questions answered! Click "Submit Audit Verdict" to stamp your report.'
      );
    }
  }

  getActiveTutorialStep() {
    if (!this.tutorialActive) return null;
    return TUTORIAL_STEPS[this.tutorialStepIndex] ?? null;
  }

  private emitState(): void {
    bus.emit('state:changed', this.getSnapshot());
  }
}
