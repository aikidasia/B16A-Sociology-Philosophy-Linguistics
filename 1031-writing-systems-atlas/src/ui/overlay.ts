import EventEmitter from 'eventemitter3';
import { FAMILY_ORDER, SCRIPT_FAMILIES, WORD_ENTRIES } from '../data/scripts';
import { GameStateSnapshot, GuideModalPayload, SaveData } from '../types';

export interface OverlayEvents {
  start: (skipTutorial: boolean) => void;
  guideDismissed: () => void;
  tutorialNext: () => void;
  tutorialSkip: () => void;
  replayCue: () => void;
  toggleMute: () => void;
  lexiconToggled: (open: boolean) => void;
  nextShift: () => void;
  retryShift: () => void;
}

export class OverlayController extends EventEmitter<OverlayEvents> {
  private titleOverlay: HTMLElement;
  private hudBar: HTMLElement;
  private hudShift: HTMLElement;
  private hudScore: HTMLElement;
  private hudAcc: HTMLElement;
  private hudStreak: HTMLElement;
  private hudLives: HTMLElement;
  private btnMute: HTMLButtonElement;
  private btnStart: HTMLButtonElement;
  private btnStartSkipTut: HTMLButtonElement;

  private outageBanner: HTMLElement;
  private tutorialStrip: HTMLElement;
  private tutorialText: HTMLElement;
  private btnTutNext: HTMLButtonElement;
  private feedbackToast: HTMLElement;

  private guideModal: HTMLElement;
  private guideBadge: HTMLElement;
  private guideTitle: HTMLElement;
  private guideBody: HTMLElement;
  private guideExampleGlyph: HTMLElement;
  private guideExampleNote: HTMLElement;
  private guideTip: HTMLElement;

  private lexiconModal: HTMLElement;
  private lexiconContent: HTMLElement;
  private lexCount: HTMLElement;
  private tabFamilies: HTMLButtonElement;
  private tabArchive: HTMLButtonElement;

  private summaryModal: HTMLElement;
  private summaryKicker: HTMLElement;
  private summaryTitle: HTMLElement;
  private summaryDesc: HTMLElement;
  private sumScore: HTMLElement;
  private sumAcc: HTMLElement;
  private sumStreak: HTMLElement;
  private btnSummaryNext: HTMLButtonElement;

  private feedbackTimer: number | null = null;
  private lexiconTab: 'families' | 'archive' = 'families';
  private unlockedWords = new Set<string>();
  private lexiconOpen = false;
  private guideOpen = false;

  constructor() {
    super();

    const byId = <T extends HTMLElement>(id: string): T => {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing UI element #${id}`);
      return el as T;
    };

    this.titleOverlay = byId('title-overlay');
    this.hudBar = byId('hud-bar');
    this.hudShift = byId('hud-shift');
    this.hudScore = byId('hud-score');
    this.hudAcc = byId('hud-acc');
    this.hudStreak = byId('hud-streak');
    this.hudLives = byId('hud-lives');
    this.btnMute = byId('btn-mute');
    this.btnStart = byId('btn-start');
    this.btnStartSkipTut = byId('btn-start-skip-tut');

    this.outageBanner = byId('outage-banner');
    this.tutorialStrip = byId('tutorial-strip');
    this.tutorialText = byId('tutorial-text');
    this.btnTutNext = byId('btn-tut-next');
    this.feedbackToast = byId('feedback-toast');

    this.guideModal = byId('guide-modal');
    this.guideBadge = byId('guide-badge');
    this.guideTitle = byId('guide-title');
    this.guideBody = byId('guide-body');
    this.guideExampleGlyph = byId('guide-example-glyph');
    this.guideExampleNote = byId('guide-example-note');
    this.guideTip = byId('guide-tip');

    this.lexiconModal = byId('lexicon-modal');
    this.lexiconContent = byId('lexicon-content');
    this.lexCount = byId('lex-count');
    this.tabFamilies = byId('tab-families');
    this.tabArchive = byId('tab-archive');

    this.summaryModal = byId('summary-modal');
    this.summaryKicker = byId('summary-kicker');
    this.summaryTitle = byId('summary-title');
    this.summaryDesc = byId('summary-desc');
    this.sumScore = byId('sum-score');
    this.sumAcc = byId('sum-acc');
    this.sumStreak = byId('sum-streak');
    this.btnSummaryNext = byId('btn-summary-next');

    // Update control hint for touch vs desktop
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hintEl = document.getElementById('title-controls-hint');
    if (hintEl) {
      hintEl.textContent = isCoarse
        ? 'Tap any sorting gate to route incoming speech scrolls.'
        : 'Click any sorting gate — or press keys 1–5 / Left-Right + Space to route scrolls.';
    }

    this.bindEvents(byId);
  }

  private bindEvents(byId: <T extends HTMLElement>(id: string) => T): void {
    this.btnStart.addEventListener('click', () => this.emit('start', false));
    this.btnStartSkipTut.addEventListener('click', () => this.emit('start', true));

    byId('btn-title-lexicon').addEventListener('click', () => this.openLexicon());
    byId('btn-lexicon').addEventListener('click', () => this.toggleLexicon());
    byId('btn-summary-lexicon').addEventListener('click', () => this.openLexicon());
    byId('btn-lexicon-close').addEventListener('click', () => this.closeLexicon());

    this.tabFamilies.addEventListener('click', () => {
      this.lexiconTab = 'families';
      this.renderLexicon();
    });
    this.tabArchive.addEventListener('click', () => {
      this.lexiconTab = 'archive';
      this.renderLexicon();
    });

    byId('btn-guide-ok').addEventListener('click', () => this.closeGuide());
    byId('btn-tut-next').addEventListener('click', () => this.emit('tutorialNext'));
    byId('btn-tut-skip').addEventListener('click', () => this.emit('tutorialSkip'));
    byId('btn-listen').addEventListener('click', () => this.emit('replayCue'));
    byId('btn-outage-cue').addEventListener('click', () => this.emit('replayCue'));
    this.btnMute.addEventListener('click', () => this.emit('toggleMute'));

    this.btnSummaryNext.addEventListener('click', () => {
      this.summaryModal.classList.add('hidden');
      this.emit('nextShift');
    });
    byId('btn-summary-retry').addEventListener('click', () => {
      this.summaryModal.classList.add('hidden');
      this.emit('retryShift');
    });
  }

  applySaveData(save: SaveData): void {
    this.unlockedWords = new Set(save.unlockedWords);
    this.lexCount.textContent = String(this.unlockedWords.size);
    if (save.tutorialCompleted && save.highestShift > 1) {
      this.btnStartSkipTut.textContent = `Continue (Shift ${save.highestShift})`;
      this.btnStartSkipTut.classList.remove('hidden');
    } else {
      this.btnStartSkipTut.classList.add('hidden');
    }
  }

  unlockWord(wordId: string): void {
    this.unlockedWords.add(wordId);
    this.lexCount.textContent = String(this.unlockedWords.size);
  }

  setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Audio: Off' : 'Audio: On';
  }

  isModalOpen(): boolean {
    return this.guideOpen || this.lexiconOpen;
  }

  showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.hudBar.classList.add('hidden');
    this.outageBanner.classList.add('hidden');
    this.tutorialStrip.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
  }

  hideTitle(): void {
    this.titleOverlay.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
  }

  updateHud(state: GameStateSnapshot): void {
    this.hudShift.textContent =
      state.screen === 'tutorial'
        ? 'Tutorial'
        : `${state.shift}/5 (${state.shiftProgress}/${state.shiftTarget})`;
    this.hudScore.textContent = String(state.score);
    this.hudAcc.textContent = `${state.accuracy}%`;
    this.hudStreak.textContent = String(state.streak);
    this.hudLives.textContent = String(state.lives);

    if (state.powerOutage && state.screen === 'playing') {
      this.outageBanner.classList.remove('hidden');
    } else {
      this.outageBanner.classList.add('hidden');
    }
  }

  showTutorialBanner(badge: string, htmlText: string, showNextBtn: boolean, nextLabel = 'Got It'): void {
    this.tutorialText.innerHTML = `<span class="tut-badge">${badge}</span>${htmlText}`;
    const skipBtn = document.getElementById('btn-tut-skip');
    if (showNextBtn) {
      this.btnTutNext.textContent = nextLabel;
      this.btnTutNext.classList.remove('hidden');
      skipBtn?.classList.add('hidden');
    } else {
      this.btnTutNext.classList.add('hidden');
      skipBtn?.classList.remove('hidden');
    }
    this.tutorialStrip.classList.remove('hidden');
  }

  hideTutorialBanner(): void {
    this.tutorialStrip.classList.add('hidden');
  }

  showFeedback(message: string, kind: 'correct' | 'wrong' | 'info'): void {
    this.feedbackToast.textContent = message;
    this.feedbackToast.className = `feedback-toast ${kind}`;
    this.feedbackToast.classList.remove('hidden');
    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
    }
    this.feedbackTimer = window.setTimeout(() => {
      this.feedbackToast.classList.add('hidden');
      this.feedbackTimer = null;
    }, kind === 'wrong' ? 3600 : 2200);
  }

  showGuide(guide: GuideModalPayload): void {
    this.guideOpen = true;
    this.guideBadge.textContent = guide.badge;
    this.guideBadge.style.background = guide.badgeColor;
    this.guideTitle.textContent = guide.title;
    this.guideBody.textContent = guide.body;
    this.guideExampleGlyph.textContent = guide.exampleGlyph;
    this.guideExampleNote.textContent = guide.exampleNote;
    this.guideTip.textContent = guide.tip;
    this.guideModal.classList.remove('hidden');
  }

  closeGuide(): void {
    if (!this.guideOpen) return;
    this.guideOpen = false;
    this.guideModal.classList.add('hidden');
    this.emit('guideDismissed');
  }

  openLexicon(): void {
    this.lexiconOpen = true;
    this.renderLexicon();
    this.lexiconModal.classList.remove('hidden');
    this.emit('lexiconToggled', true);
  }

  closeLexicon(): void {
    if (!this.lexiconOpen) return;
    this.lexiconOpen = false;
    this.lexiconModal.classList.add('hidden');
    this.emit('lexiconToggled', false);
  }

  toggleLexicon(): void {
    if (this.lexiconOpen) {
      this.closeLexicon();
    } else {
      this.openLexicon();
    }
  }

  private renderLexicon(): void {
    this.tabFamilies.classList.toggle('active', this.lexiconTab === 'families');
    this.tabArchive.classList.toggle('active', this.lexiconTab === 'archive');
    this.lexiconContent.innerHTML = '';

    if (this.lexiconTab === 'families') {
      for (const id of FAMILY_ORDER) {
        const fam = SCRIPT_FAMILIES[id];
        const card = document.createElement('div');
        card.className = 'lex-card';
        card.innerHTML = `
          <div class="lex-card-top">
            <span class="lex-glyph">${fam.emblem} ${fam.name}</span>
            <span class="lex-tag" style="background:${fam.colorHex};">Key ${fam.keyNumber}</span>
          </div>
          <div class="lex-meta"><strong>${fam.tagline}</strong></div>
          <div class="lex-meta">${fam.plainDefinition}</div>
          <div class="lex-meta" style="margin-top:4px;color:#1e2330;"><strong>Example:</strong> ${fam.anatomyExample}</div>
          <div class="lex-meta" style="font-style:italic;">Outage Cue: ${fam.acousticDescription}</div>
        `;
        this.lexiconContent.appendChild(card);
      }
    } else {
      for (const word of WORD_ENTRIES) {
        const unlocked = this.unlockedWords.has(word.id);
        const fam = SCRIPT_FAMILIES[word.family];
        const card = document.createElement('div');
        card.className = unlocked ? 'lex-card' : 'lex-card locked';
        if (unlocked) {
          card.innerHTML = `
            <div class="lex-card-top">
              <span class="lex-glyph">${word.scriptText}</span>
              <span class="lex-tag" style="background:${fam.colorHex};">${fam.shortName}</span>
            </div>
            <div class="lex-meta"><strong>${word.pronunciation}</strong> — ${word.meaning}</div>
            <div class="lex-meta">${word.language} · ${word.structureHint}</div>
          `;
        } else {
          card.innerHTML = `
            <div class="lex-card-top">
              <span class="lex-glyph">???</span>
              <span class="lex-tag" style="background:#7a6f5d;">Locked</span>
            </div>
            <div class="lex-meta">Decode this ${word.category} in Shift ${word.minShift}+ to add it to your archive.</div>
          `;
        }
        this.lexiconContent.appendChild(card);
      }
    }
  }

  showSummary(opts: {
    won: boolean;
    shift: number;
    hasNextShift: boolean;
    score: number;
    accuracy: number;
    bestStreak: number;
    shiftTitle: string;
  }): void {
    this.summaryKicker.textContent = opts.won ? `Shift ${opts.shift} Complete` : 'Archive Jammed';
    this.summaryTitle.textContent = opts.won
      ? opts.hasNextShift
        ? opts.shiftTitle
        : 'Grand Atlas Mastered!'
      : 'Out of Archival Seals';
    this.summaryDesc.textContent = opts.won
      ? opts.hasNextShift
        ? 'Splendid curatorial sorting! Ready to unlock the next writing system?'
        : 'You have mastered all 5 global writing systems—Logograms, Syllabaries, Abjads, Abugidas, and Alphabets!'
      : 'Too many scrolls slipped past or misrouted. Review the Lexicon and try this shift again!';

    this.sumScore.textContent = String(opts.score);
    this.sumAcc.textContent = `${opts.accuracy}%`;
    this.sumStreak.textContent = String(opts.bestStreak);

    if (opts.won && opts.hasNextShift) {
      this.btnSummaryNext.textContent = `Start Shift ${opts.shift + 1}`;
      this.btnSummaryNext.classList.remove('hidden');
    } else if (opts.won && !opts.hasNextShift) {
      this.btnSummaryNext.textContent = 'Play Again (Shift 1)';
      this.btnSummaryNext.classList.remove('hidden');
    } else {
      this.btnSummaryNext.classList.add('hidden');
    }

    this.summaryModal.classList.remove('hidden');
  }
}
