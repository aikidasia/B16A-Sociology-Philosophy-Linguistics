import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { initAudio, isMuted, playSfx, toggleMute, unlockAndStartBgm } from './audio';
import { WorkstationCanvas } from './canvas';
import { SHIFT_CARDS, TUTORIAL_CARDS } from './data/cards';
import { CONCEPTS, SHIFTS } from './data/concepts';
import type {
  AuditToolId,
  ClueZone,
  ConceptId,
  GameHandle,
  GameStateSnapshot,
  MediaCard,
  SaveData,
  ScreenState,
  StampFeedback,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestAccuracy: 0,
  highestShiftCleared: 0,
  seenConcepts: [],
  tutorialCompleted: false,
};

const SAVE_KEY = 'sponsor_sleuth_save_v1';

class SponsorSleuthGame {
  private canvasView: WorkstationCanvas;

  // Core game state
  private screen: ScreenState = 'title';
  private score = 0;
  private highScore = 0;
  private lives = 5;
  private readonly maxLives = 5;
  private streak = 0;
  private bestStreak = 0;
  private shift = 1;
  private cardIndex = 0;
  private currentDeck: MediaCard[] = [];
  private currentCard: MediaCard | null = null;
  private beltProgress = 0; // 0..1
  private scannedClueIds = new Set<string>();
  private correctCount = 0;
  private wrongCount = 0;
  private shiftCorrect = 0;
  private shiftTotal = 0;
  private activeTool: AuditToolId = 'tag_scanner';
  private unlockedTools: AuditToolId[] = ['tag_scanner'];

  // Tutorial & educational concept modals
  private tutorialStep = 0; // 0 = intro card, 1 = practice ad, 2 = practice independent
  private seenConcepts = new Set<ConceptId>();
  private activeConceptId: ConceptId | null = null;
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);

  // Stamp toast & card transition state
  private feedbackTimer = 0;
  private resolvingCard = false;
  private isPaused = false;
  private lastRafTime = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  // DOM references
  private elTitleOverlay!: HTMLElement;
  private elHud!: HTMLElement;
  private elStage!: HTMLElement;
  private elActionBar!: HTMLElement;
  private elCardHost!: HTMLElement;
  private elBeltFill!: HTMLElement;
  private elBeltStatus!: HTMLElement;
  private elStampOverlay!: HTMLElement;
  private elModalOverlay!: HTMLElement;
  private elTutorialBanner!: HTMLElement;
  private elScore!: HTMLElement;
  private elStreak!: HTMLElement;
  private elShiftBadge!: HTMLElement;
  private elCredibility!: HTMLElement;
  private elToolStrip!: HTMLElement;
  private elMuteBtn!: HTMLButtonElement;
  private elHighScoreTag!: HTMLElement;
  private elFlagBtn!: HTMLButtonElement;
  private elApproveBtn!: HTMLButtonElement;
  private elScanAllBtn!: HTMLButtonElement;

  constructor() {
    const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement;
    this.canvasView = new WorkstationCanvas(canvas);
    this.bindDom();
    this.bindEvents();
    this.registerWindowHandle();
    void this.bootstrap();
  }

  private bindDom(): void {
    this.elTitleOverlay = document.getElementById('title-overlay')!;
    this.elHud = document.getElementById('hud-bar')!;
    this.elStage = document.getElementById('conveyor-stage')!;
    this.elActionBar = document.getElementById('action-bar')!;
    this.elCardHost = document.getElementById('card-host')!;
    this.elBeltFill = document.getElementById('belt-progress-fill')!;
    this.elBeltStatus = document.getElementById('belt-status-label')!;
    this.elStampOverlay = document.getElementById('stamp-overlay')!;
    this.elModalOverlay = document.getElementById('modal-overlay')!;
    this.elTutorialBanner = document.getElementById('tutorial-banner')!;
    this.elScore = document.getElementById('hud-score')!;
    this.elStreak = document.getElementById('hud-streak')!;
    this.elShiftBadge = document.getElementById('hud-shift')!;
    this.elCredibility = document.getElementById('hud-credibility')!;
    this.elToolStrip = document.getElementById('tool-strip')!;
    this.elMuteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.elHighScoreTag = document.getElementById('title-highscore')!;
    this.elFlagBtn = document.getElementById('btn-flag-ad') as HTMLButtonElement;
    this.elApproveBtn = document.getElementById('btn-approve') as HTMLButtonElement;
    this.elScanAllBtn = document.getElementById('btn-scan-all') as HTMLButtonElement;
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('btn-start')!;
    const skipTutBtn = document.getElementById('btn-skip-tutorial')!;

    startBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('click');
      this.startGame(false);
    });

    skipTutBtn.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('click');
      this.startGame(true);
    });

    this.elMuteBtn.addEventListener('click', () => {
      const muted = toggleMute();
      this.updateMuteButton(muted);
    });

    this.elFlagBtn.addEventListener('click', () => {
      this.decide(true);
    });

    this.elApproveBtn.addEventListener('click', () => {
      this.decide(false);
    });

    this.elScanAllBtn.addEventListener('click', () => {
      this.scanAllClues();
    });

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        unlockAndStartBgm();
        playSfx('click');
        this.startGame(false);
        return;
      }
      if (this.screen === 'concept_modal' && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) {
        e.preventDefault();
        this.dismissModal();
        return;
      }
      if (this.screen === 'playing' || this.screen === 'tutorial') {
        if (e.key === 'f' || e.key === 'F' || e.key === 'ArrowLeft') {
          e.preventDefault();
          this.decide(true);
        } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowRight') {
          e.preventDefault();
          this.decide(false);
        } else if (e.key === ' ') {
          e.preventDefault();
          this.scanAllClues();
        }
      }
    });
  }

  private async bootstrap(): Promise<void> {
    await Promise.allSettled([document.fonts.ready, initAudio(), this.hydrateSave()]);
    this.updateMuteButton(isMuted());
    this.updateTitleHighScore();

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({ [SAVE_KEY]: this.buildSaveSnapshot() }),
      { intervalMs: 12000 }
    );

    this.lastRafTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1000));
      this.lastRafTime = now;
      this.update(dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.saveData = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
          bestAccuracy: Number.isFinite(raw.bestAccuracy) ? Number(raw.bestAccuracy) : 0,
          highestShiftCleared: Number.isFinite(raw.highestShiftCleared)
            ? Number(raw.highestShiftCleared)
            : 0,
          seenConcepts: Array.isArray(raw.seenConcepts) ? raw.seenConcepts : [],
          tutorialCompleted: Boolean(raw.tutorialCompleted),
        };
        this.highScore = this.saveData.highScore;
      }
    } catch {
      this.saveData = structuredClone(DEFAULT_SAVE);
    }
  }

  private buildSaveSnapshot(): SaveData {
    const total = this.correctCount + this.wrongCount;
    const acc = total > 0 ? Math.round((this.correctCount / total) * 100) : 0;
    return {
      schemaVersion: 1,
      highScore: Math.max(this.highScore, this.score),
      bestAccuracy: Math.max(this.saveData.bestAccuracy, acc),
      highestShiftCleared: this.saveData.highestShiftCleared,
      seenConcepts: Array.from(this.seenConcepts),
      tutorialCompleted: this.saveData.tutorialCompleted,
    };
  }

  private persistProgress(): void {
    this.highScore = Math.max(this.highScore, this.score);
    this.saveData = this.buildSaveSnapshot();
    void saveState(SAVE_KEY, this.saveData).catch(() => {});
  }

  private updateMuteButton(muted: boolean): void {
    this.elMuteBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
    this.elMuteBtn.setAttribute('aria-pressed', String(muted));
  }

  private updateTitleHighScore(): void {
    if (this.highScore > 0) {
      this.elHighScoreTag.textContent = `Best Audit Score: ${this.highScore} pts`;
      this.elHighScoreTag.classList.remove('hidden');
    } else {
      this.elHighScoreTag.classList.add('hidden');
    }
  }

  public startGame(skipTutorial = false): void {
    this.score = 0;
    this.lives = this.maxLives;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.wrongCount = 0;
    this.seenConcepts.clear();
    this.resolvingCard = false;
    this.feedbackTimer = 0;
    this.elStampOverlay.classList.add('hidden');
    this.elModalOverlay.classList.add('hidden');
    this.elTitleOverlay.classList.add('hidden');
    this.elHud.classList.remove('hidden');
    this.elStage.classList.remove('hidden');
    this.elActionBar.classList.remove('hidden');

    if (!skipTutorial) {
      this.startTutorial();
    } else {
      this.startShift(1);
    }
  }

  private startTutorial(): void {
    this.screen = 'tutorial';
    this.shift = 0;
    this.tutorialStep = 0;
    this.unlockedTools = ['tag_scanner'];
    this.activeTool = 'tag_scanner';
    this.currentDeck = [...TUTORIAL_CARDS];
    this.cardIndex = 0;
    this.renderHud();
    this.renderToolStrip();
    this.loadCard(this.currentDeck[0], false);
    this.renderTutorialBanner();
  }

  private renderTutorialBanner(): void {
    if (this.screen !== 'tutorial') {
      this.elTutorialBanner.classList.add('hidden');
      return;
    }
    this.elTutorialBanner.classList.remove('hidden');
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const verb = isCoarse ? 'Tap' : 'Hover or click';

    if (this.tutorialStep === 0) {
      this.elTutorialBanner.innerHTML = `
        <div class="tut-row">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mentor" class="tut-avatar" />
          <div class="tut-copy">
            <strong>TRAINING STEP 1 OF 2 — SPOT A STEALTH AD:</strong>
            ${verb} the glowing green scanner zones on this lifestyle article (or press <em>Scan Card</em>) to uncover the hidden sponsor tag, then hit <strong>FLAG SPONSORED AD</strong>!
          </div>
          <button type="button" class="tut-skip-mini" id="btn-tut-skip-inline">Skip Training</button>
        </div>
      `;
    } else {
      this.elTutorialBanner.innerHTML = `
        <div class="tut-row">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mentor" class="tut-avatar" />
          <div class="tut-copy">
            <strong>TRAINING STEP 2 OF 2 — PROTECT REAL JOURNALISM:</strong>
            Scan this consumer backpack report to verify its independent funding, then hit <strong>APPROVE INDEPENDENT</strong> to let trustworthy reporting pass!
          </div>
          <button type="button" class="tut-skip-mini" id="btn-tut-skip-inline">Skip Training</button>
        </div>
      `;
    }

    const skipInline = document.getElementById('btn-tut-skip-inline');
    if (skipInline) {
      skipInline.addEventListener('click', () => {
        playSfx('click');
        this.saveData.tutorialCompleted = true;
        this.startShift(1);
      });
    }
  }

  private startShift(shiftNumber: number): void {
    const cfg = SHIFTS.find((s) => s.shift === shiftNumber) ?? SHIFTS[0];
    this.shift = cfg.shift;
    this.screen = 'playing';
    this.unlockedTools = [...cfg.unlockedTools];
    this.activeTool = cfg.unlockedTools[cfg.unlockedTools.length - 1];
    this.currentDeck = SHIFT_CARDS.filter((c) => c.shift === cfg.shift);
    this.cardIndex = 0;
    this.shiftCorrect = 0;
    this.shiftTotal = this.currentDeck.length;
    this.elTutorialBanner.classList.add('hidden');
    this.elModalOverlay.classList.add('hidden');
    this.renderHud();
    this.renderToolStrip();
    this.loadCard(this.currentDeck[0], true);
  }

  private loadCard(card: MediaCard, allowConceptModal: boolean): void {
    this.currentCard = card;
    this.beltProgress = 0;
    this.scannedClueIds.clear();
    this.resolvingCard = false;
    this.elStampOverlay.classList.add('hidden');
    this.renderCard(card);
    this.renderHud();
    this.updateConveyorVisuals();

    // Automatically trigger plain-language explanation modal when a new ad concept or tool appears
    if (allowConceptModal && !this.seenConcepts.has(card.conceptId)) {
      this.seenConcepts.add(card.conceptId);
      this.showConceptModal(card.conceptId);
    }
  }

  private showConceptModal(conceptId: ConceptId): void {
    const concept = CONCEPTS[conceptId];
    if (!concept) return;
    this.activeConceptId = conceptId;
    this.screen = 'concept_modal';

    const toolHtml = concept.unlocksTool
      ? `<div class="modal-tool-unlock">
           <span class="tool-unlock-pill">TOOL READY</span>
           <div><strong>${concept.unlocksTool.name}:</strong> ${concept.unlocksTool.description}</div>
         </div>`
      : '';

    this.elModalOverlay.innerHTML = `
      <div class="modal-card concept-modal">
        <div class="modal-header">
          <img src="assets/sprites/auditor_mascot.png" alt="Mentor" class="modal-mascot" />
          <div>
            <div class="modal-badge">${concept.badge}</div>
            <h2>${concept.title}</h2>
          </div>
        </div>
        <p class="modal-lead">${concept.plainDefinition}</p>
        <div class="modal-info-box">
          <div class="info-label">HOW TO SPOT IT</div>
          <p>${concept.howToSpot}</p>
        </div>
        <div class="modal-info-box tip-box">
          <div class="info-label">REAL-WORLD FAMILY TIP</div>
          <p>${concept.realWorldTip}</p>
        </div>
        ${toolHtml}
        <button type="button" class="btn-primary modal-cta" id="btn-modal-continue">Got It — Resume Audit</button>
      </div>
    `;
    this.elModalOverlay.classList.remove('hidden');

    document.getElementById('btn-modal-continue')?.addEventListener('click', () => {
      this.dismissModal();
    });
  }

  public dismissModal(): void {
    if (this.screen === 'concept_modal') {
      playSfx('click');
      this.activeConceptId = null;
      this.elModalOverlay.classList.add('hidden');
      this.screen = 'playing';
      return;
    }
  }

  private renderCard(card: MediaCard): void {
    const urlClue = card.clues.find((c) => c.slot === 'url');
    const badgeClue = card.clues.find((c) => c.slot === 'badge');
    const bodyClue = card.clues.find((c) => c.slot === 'body');
    const footClue = card.clues.find((c) => c.slot === 'footnote');

    const renderClueChip = (clue: ClueZone | undefined, extraClass = '') => {
      if (!clue) return '';
      return `
        <button type="button" class="clue-zone ${extraClass}" data-clue-id="${clue.id}" aria-label="Scan ${clue.label}">
          <span class="clue-scanner-dot"></span>
          <span class="clue-label">${clue.label}:</span>
          <span class="clue-text">${clue.surfaceText}</span>
          <span class="clue-hint">SCAN</span>
        </button>
      `;
    };

    const urlDisplay = urlClue
      ? `<button type="button" class="browser-url clue-zone clue-url" data-clue-id="${urlClue.id}">
           <span class="url-lock">🔒</span>
           <span class="clue-text">${card.domain}${card.urlPath}</span>
           <span class="clue-hint">INSPECT URL</span>
         </button>`
      : `<div class="browser-url static-url"><span class="url-lock">🔒</span> https://${card.domain}${card.urlPath}</div>`;

    this.elCardHost.innerHTML = `
      <article class="browser-card" id="active-media-card">
        <div class="browser-chrome">
          <div class="browser-dots" aria-hidden="true">
            <span class="dot red"></span><span class="dot amber"></span><span class="dot green"></span>
          </div>
          ${urlDisplay}
          <span class="format-pill">${card.formatLabel}</span>
        </div>

        <div class="browser-body">
          <div class="card-meta-row">
            <div class="pub-block">
              <span class="pub-name">${card.publication}</span>
              <span class="pub-author">${card.author}</span>
            </div>
            ${renderClueChip(badgeClue, 'clue-badge')}
          </div>

          <div class="card-content-grid">
            <div class="card-thumb-wrap">
              <img src="${card.thumbnail}" alt="${card.formatLabel}" class="card-thumb" />
            </div>
            <div class="card-text-col">
              <h3 class="card-headline">${card.headline}</h3>
              <p class="card-snippet">${card.snippet}</p>
              ${renderClueChip(bodyClue, 'clue-body')}
            </div>
          </div>

          <div class="card-footer-row">
            ${renderClueChip(footClue, 'clue-footnote')}
            <div class="scan-counter" id="card-scan-counter">
              Clues Scanned: 0 / ${card.clues.length}
            </div>
          </div>
        </div>
      </article>
    `;

    // Wire interactive scanner hover (desktop) + click/tap (all devices)
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const zones = this.elCardHost.querySelectorAll<HTMLElement>('.clue-zone');
    zones.forEach((zoneEl) => {
      const clueId = zoneEl.dataset.clueId;
      if (!clueId) return;

      const triggerScan = () => this.scanClue(clueId, zoneEl);

      zoneEl.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerScan();
      });

      if (!isCoarse) {
        zoneEl.addEventListener('pointerenter', () => {
          triggerScan();
        });
      }
    });
  }

  private scanClue(clueId: string, zoneEl?: HTMLElement): void {
    if (!this.currentCard || this.resolvingCard) return;
    if (this.screen !== 'playing' && this.screen !== 'tutorial') return;
    if (this.scannedClueIds.has(clueId)) return;

    const clue = this.currentCard.clues.find((c) => c.id === clueId);
    if (!clue) return;

    this.scannedClueIds.add(clueId);
    const targetEl =
      zoneEl ?? this.elCardHost.querySelector<HTMLElement>(`.clue-zone[data-clue-id="${clueId}"]`);

    if (targetEl) {
      targetEl.classList.add('scanned');
      targetEl.classList.add(clue.isSuspicious ? 'clue-suspicious' : 'clue-clean');
      const textSpan = targetEl.querySelector('.clue-text');
      const hintSpan = targetEl.querySelector('.clue-hint');
      if (textSpan) textSpan.textContent = clue.revealedText;
      if (hintSpan) hintSpan.textContent = clue.isSuspicious ? 'AD CLUE!' : 'CLEAN';

      const rect = targetEl.getBoundingClientRect();
      this.canvasView.triggerScanWave(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.5,
        clue.isSuspicious ? '#4ade80' : '#38bdf8'
      );
    }

    // Highlight entire card with neon green outline when any suspicious ad clue is found
    const cardEl = document.getElementById('active-media-card');
    if (cardEl && clue.isSuspicious) {
      cardEl.classList.add('ad-spotted-glow');
    }

    const counterEl = document.getElementById('card-scan-counter');
    if (counterEl) {
      counterEl.textContent = `Clues Scanned: ${this.scannedClueIds.size} / ${this.currentCard.clues.length}`;
    }

    playSfx(clue.isSuspicious ? 'clue' : 'scan', 0.9);
    navigator.vibrate?.(12);
  }

  public scanAllClues(): void {
    if (!this.currentCard || this.resolvingCard) return;
    if (this.screen !== 'playing' && this.screen !== 'tutorial') return;
    let foundAny = false;
    for (const clue of this.currentCard.clues) {
      if (!this.scannedClueIds.has(clue.id)) {
        this.scanClue(clue.id);
        foundAny = true;
      }
    }
    if (!foundAny) {
      playSfx('scan', 0.5);
    }
  }

  public decide(flagAsSponsored: boolean): void {
    if (!this.currentCard || this.resolvingCard) return;
    if (this.screen !== 'playing' && this.screen !== 'tutorial') return;

    const card = this.currentCard;
    // Reveal any unscanned clues so the player sees the evidence
    for (const clue of card.clues) {
      if (!this.scannedClueIds.has(clue.id)) {
        this.scanClue(clue.id);
      }
    }

    const isCorrect = flagAsSponsored === card.isSponsored;

    // In tutorial, gently guide if they press the wrong button without losing lives
    if (this.screen === 'tutorial' && !isCorrect) {
      playSfx('error');
      this.showStampFeedback({
        kind: 'mistake',
        stampText: 'TRY AGAIN',
        title: card.isSponsored ? 'Look closely at the green clues!' : 'No sponsor here!',
        note: card.isSponsored
          ? 'The scanner uncovered a paid sponsor tag—click FLAG SPONSORED AD to catch it!'
          : 'This report has independent funding and zero brand sponsors—click APPROVE INDEPENDENT!',
        sourceNote: card.sourceNote,
        pointsDelta: 0,
      }, false);
      return;
    }

    this.resolvingCard = true;
    const cardEl = document.getElementById('active-media-card');
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.48;

    if (isCorrect) {
      this.correctCount += 1;
      if (this.screen === 'playing') this.shiftCorrect += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const speedBonus = Math.round((1 - this.beltProgress) * 60);
      const streakBonus = Math.min(100, (this.streak - 1) * 20);
      const points = this.screen === 'tutorial' ? 50 : 100 + speedBonus + streakBonus;
      this.score += points;

      if (card.isSponsored) {
        cardEl?.classList.add('ad-spotted-glow', 'route-ad');
        playSfx('stamp_ad');
        this.canvasView.spawnBurst(cx, cy, '#4ade80', 26);
        this.showStampFeedback({
          kind: 'ad_flagged',
          stampText: 'VERIFIED FACT-CHECK: AD FLAGGED',
          title: card.factCheckTitle,
          note: card.factCheckNote,
          sourceNote: card.sourceNote,
          pointsDelta: points,
        }, true);
      } else {
        cardEl?.classList.add('route-independent');
        playSfx('stamp_ok');
        this.canvasView.spawnBurst(cx, cy, '#38bdf8', 22);
        this.showStampFeedback({
          kind: 'independent_approved',
          stampText: 'INDEPENDENT VERIFIED',
          title: card.factCheckTitle,
          note: card.factCheckNote,
          sourceNote: card.sourceNote,
          pointsDelta: points,
        }, true);
      }
      navigator.vibrate?.(18);
    } else {
      this.wrongCount += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      cardEl?.classList.add('card-shake');
      playSfx('error');
      this.canvasView.spawnBurst(cx, cy, '#ef4444', 18);
      this.showStampFeedback({
        kind: 'mistake',
        stampText: card.isSponsored ? 'STEALTH AD SLIPPED!' : 'WRONG FLAG!',
        title: card.isSponsored
          ? 'Oops—that was a disguised ad!'
          : 'Oops—that was independent journalism!',
        note: card.factCheckNote,
        sourceNote: card.sourceNote,
        pointsDelta: 0,
      }, true);
      navigator.vibrate?.([30, 40, 30]);
    }

    this.renderHud();
    this.persistProgress();
  }

  private handleGateTimeout(): void {
    if (!this.currentCard || this.resolvingCard) return;
    const card = this.currentCard;
    this.resolvingCard = true;
    this.wrongCount += 1;
    this.streak = 0;
    this.lives = Math.max(0, this.lives - 1);
    playSfx('error');
    this.canvasView.spawnBurst(window.innerWidth * 0.85, window.innerHeight * 0.5, '#f59e0b', 18);

    this.showStampFeedback({
      kind: 'missed_gate',
      stampText: 'PASSED AUDIT GATE!',
      title: card.isSponsored
        ? 'A stealth ad reached readers unaudited!'
        : 'Time ran out before approval!',
      note: card.factCheckNote,
      sourceNote: card.sourceNote,
      pointsDelta: 0,
    }, true);

    this.renderHud();
    this.persistProgress();
  }

  private showStampFeedback(fb: StampFeedback, advanceAfter: boolean): void {
    const kindClass =
      fb.kind === 'ad_flagged'
        ? 'stamp-green'
        : fb.kind === 'independent_approved'
          ? 'stamp-blue'
          : 'stamp-red';

    const pointsHtml =
      fb.pointsDelta > 0 ? `<span class="stamp-points">+${fb.pointsDelta} pts</span>` : '';

    this.elStampOverlay.innerHTML = `
      <div class="stamp-card ${kindClass}">
        <div class="stamp-header">
          <span class="stamp-seal">${fb.stampText}</span>
          ${pointsHtml}
        </div>
        <div class="stamp-title">${fb.title}</div>
        <p class="stamp-note">${fb.note}</p>
        <div class="stamp-source">${fb.sourceNote}</div>
      </div>
    `;
    this.elStage.classList.add('stage-hidden');
    this.elStampOverlay.classList.remove('hidden');

    this.feedbackTimer = advanceAfter ? 1.85 : 1.4;
    if (!advanceAfter) {
      // Tutorial gentle try-again: restore the card after showing hint
      this.resolvingCard = true;
      this.feedbackTimer = -1.4; // negative sentinel = restore card without advancing
    }
  }

  private advanceAfterFeedback(): void {
    this.elStampOverlay.classList.add('hidden');
    this.elStage.classList.remove('stage-hidden');
    this.resolvingCard = false;

    if (this.lives <= 0) {
      this.showGameOver();
      return;
    }

    if (this.screen === 'tutorial') {
      this.tutorialStep += 1;
      if (this.tutorialStep < this.currentDeck.length) {
        this.cardIndex = this.tutorialStep;
        this.loadCard(this.currentDeck[this.tutorialStep], false);
        this.renderTutorialBanner();
      } else {
        this.saveData.tutorialCompleted = true;
        this.persistProgress();
        playSfx('shift_clear');
        this.startShift(1);
      }
      return;
    }

    this.cardIndex += 1;
    if (this.cardIndex < this.currentDeck.length) {
      this.loadCard(this.currentDeck[this.cardIndex], true);
    } else {
      this.onShiftCleared();
    }
  }

  private onShiftCleared(): void {
    playSfx('shift_clear');
    this.saveData.highestShiftCleared = Math.max(this.saveData.highestShiftCleared, this.shift);
    this.persistProgress();

    const cfg = SHIFTS.find((s) => s.shift === this.shift) ?? SHIFTS[0];
    const hasNext = this.shift < SHIFTS.length;
    this.screen = hasNext ? 'shift_complete' : 'victory';

    const total = this.correctCount + this.wrongCount;
    const acc = total > 0 ? Math.round((this.correctCount / total) * 100) : 100;

    this.elModalOverlay.innerHTML = `
      <div class="modal-card summary-modal">
        <div class="modal-header">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mascot" class="modal-mascot" />
          <div>
            <div class="modal-badge">${hasNext ? `SHIFT ${this.shift} COMPLETE` : 'ALL SHIFTS CLEARED!'}</div>
            <h2>${hasNext ? 'Great Audit Work!' : 'Certified Sponsor Sleuth!'}</h2>
          </div>
        </div>
        <div class="summary-stats">
          <div class="stat-pill"><span>Score</span><strong>${this.score}</strong></div>
          <div class="stat-pill"><span>Accuracy</span><strong>${acc}%</strong></div>
          <div class="stat-pill"><span>Best Streak</span><strong>${this.bestStreak}</strong></div>
          <div class="stat-pill"><span>Credibility</span><strong>${this.lives}/${this.maxLives}</strong></div>
        </div>
        <div class="modal-info-box tip-box">
          <div class="info-label">FAMILY MEDIA LITERACY TAKEAWAY</div>
          <p>${cfg.takeawayTip}</p>
        </div>
        <div class="modal-actions">
          ${
            hasNext
              ? `<button type="button" class="btn-primary modal-cta" id="btn-next-shift">Start Shift ${this.shift + 1}</button>`
              : `<button type="button" class="btn-primary modal-cta" id="btn-play-again">Play Again</button>`
          }
        </div>
      </div>
    `;
    this.elModalOverlay.classList.remove('hidden');

    document.getElementById('btn-next-shift')?.addEventListener('click', () => {
      playSfx('click');
      this.startShift(this.shift + 1);
    });
    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      playSfx('click');
      this.startGame(true);
    });
  }

  private showGameOver(): void {
    this.screen = 'gameover';
    this.persistProgress();
    const total = this.correctCount + this.wrongCount;
    const acc = total > 0 ? Math.round((this.correctCount / total) * 100) : 0;

    this.elModalOverlay.innerHTML = `
      <div class="modal-card summary-modal gameover-modal">
        <div class="modal-header">
          <img src="assets/sprites/auditor_mascot.png" alt="Auditor Mascot" class="modal-mascot" />
          <div>
            <div class="modal-badge badge-danger">CREDIBILITY DEPLETED</div>
            <h2>Newsroom Audit Paused</h2>
          </div>
        </div>
        <p class="modal-lead">
          Too many stealth ads slipped past the gate or independent stories were flagged. Remember to scan URLs, micro-tags, and funding footnotes before deciding!
        </p>
        <div class="summary-stats">
          <div class="stat-pill"><span>Final Score</span><strong>${this.score}</strong></div>
          <div class="stat-pill"><span>High Score</span><strong>${this.highScore}</strong></div>
          <div class="stat-pill"><span>Accuracy</span><strong>${acc}%</strong></div>
          <div class="stat-pill"><span>Best Streak</span><strong>${this.bestStreak}</strong></div>
        </div>
        <button type="button" class="btn-primary modal-cta" id="btn-retry-shift">Retry Audit</button>
      </div>
    `;
    this.elModalOverlay.classList.remove('hidden');

    document.getElementById('btn-retry-shift')?.addEventListener('click', () => {
      playSfx('click');
      this.startGame(true);
    });
  }

  private renderHud(): void {
    this.elScore.textContent = `${this.score}`;
    this.elStreak.textContent = `${this.streak}x`;
    this.elShiftBadge.textContent =
      this.screen === 'tutorial'
        ? `TRAINING (${this.cardIndex + 1}/${this.currentDeck.length})`
        : `SHIFT ${this.shift} • ${Math.min(this.cardIndex + 1, this.currentDeck.length)}/${this.currentDeck.length}`;

    // Credibility shields
    let shields = '';
    for (let i = 0; i < this.maxLives; i++) {
      shields += `<span class="cred-pip ${i < this.lives ? 'active' : 'lost'}" aria-hidden="true"></span>`;
    }
    this.elCredibility.innerHTML = shields;
    this.elCredibility.setAttribute('aria-label', `Credibility ${this.lives} of ${this.maxLives}`);
  }

  private renderToolStrip(): void {
    const tools: { id: AuditToolId; label: string; icon: string }[] = [
      { id: 'tag_scanner', label: 'Tag Scanner', icon: '🔍' },
      { id: 'url_inspector', label: 'URL Inspector', icon: '🔗' },
      { id: 'sponsor_registry', label: 'Sponsor Registry', icon: '📋' },
    ];
    this.elToolStrip.innerHTML = tools
      .map((t) => {
        const unlocked = this.unlockedTools.includes(t.id);
        return `<span class="tool-chip ${unlocked ? 'unlocked' : 'locked'}">${t.icon} ${t.label}${unlocked ? '' : ' (Locked)'}</span>`;
      })
      .join('');
  }

  private updateConveyorVisuals(): void {
    const pct = Math.min(100, Math.max(0, Math.round(this.beltProgress * 100)));
    this.elBeltFill.style.width = `${pct}%`;

    if (this.beltProgress > 0.72) {
      this.elBeltFill.className = 'belt-fill danger';
      this.elBeltStatus.textContent = '⚠ APPROACHING PUBLICATION GATE!';
    } else if (this.beltProgress > 0.45) {
      this.elBeltFill.className = 'belt-fill warn';
      this.elBeltStatus.textContent = 'SCANNING ON CONVEYOR...';
    } else {
      this.elBeltFill.className = 'belt-fill safe';
      this.elBeltStatus.textContent =
        this.screen === 'tutorial'
          ? 'TRAINING BELT (NO TIME LIMIT)'
          : 'INCOMING FEED ITEM → AUDIT GATE';
    }
  }

  public update(dt: number): void {
    const beltMoving = this.screen === 'playing' && !this.resolvingCard && !this.isPaused;
    this.canvasView.setMotionState(beltMoving ? 58 : 16, this.beltProgress, this.isPaused);
    this.canvasView.step(dt);

    if (this.isPaused) return;

    if (this.resolvingCard && this.feedbackTimer !== 0) {
      if (this.feedbackTimer > 0) {
        this.feedbackTimer -= dt;
        if (this.feedbackTimer <= 0) {
          this.feedbackTimer = 0;
          this.advanceAfterFeedback();
        }
      } else {
        this.feedbackTimer += dt;
        if (this.feedbackTimer >= 0) {
          this.feedbackTimer = 0;
          this.elStampOverlay.classList.add('hidden');
          this.elStage.classList.remove('stage-hidden');
          this.resolvingCard = false;
        }
      }
      return;
    }

    if (this.screen === 'playing' && this.currentCard && !this.resolvingCard) {
      const cfg = SHIFTS.find((s) => s.shift === this.shift) ?? SHIFTS[0];
      this.beltProgress += dt / cfg.beltDurationSeconds;
      this.updateConveyorVisuals();
      if (this.beltProgress >= 1) {
        this.beltProgress = 1;
        this.handleGateTimeout();
      }
    }
  }

  private getStateSnapshot(): GameStateSnapshot {
    const mappedScreen =
      this.screen === 'victory'
        ? 'gameover'
        : this.screen === 'tutorial' || this.screen === 'concept_modal' || this.screen === 'shift_complete'
          ? 'playing'
          : this.screen;

    return {
      screen: mappedScreen,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: this.maxLives,
      streak: this.streak,
      bestStreak: this.bestStreak,
      shift: this.shift,
      cardIndex: this.cardIndex,
      totalCardsInShift: this.currentDeck.length,
      beltProgress: Math.round(this.beltProgress * 1000) / 1000,
      currentCardId: this.currentCard?.id ?? null,
      scannedClueIds: Array.from(this.scannedClueIds),
      correctCount: this.correctCount,
      wrongCount: this.wrongCount,
      tutorialStep: this.tutorialStep,
      player: {
        role: 'Consumer-Media Auditor',
        activeTool: this.activeTool,
        unlockedTools: [...this.unlockedTools],
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.update(dt);
        }
      },
      pause() {
        self.isPaused = true;
      },
      resume() {
        self.isPaused = false;
      },
      startGame(skipTutorial = false) {
        self.startGame(skipTutorial);
      },
      scanAllClues() {
        self.scanAllClues();
      },
      decide(flagAsSponsored: boolean) {
        self.decide(flagAsSponsored);
      },
      dismissModal() {
        self.dismissModal();
      },
    };
    window.game = handle;
  }
}

new SponsorSleuthGame();
