import gsap from 'gsap';
import { DeskAudio } from './audio';
import { DeskCanvas } from './canvas';
import { GLOSSARY_TERMS, getGlossaryById } from './data/glossary';
import { WEEKS } from './data/weeks';
import { evaluateBriefing } from './scoring';
import { bindAutoSave, DEFAULT_SAVE, loadProfile, saveProfile } from './storage';
import type {
  BadgeId,
  CardRuntimeState,
  DocumentCard,
  GameHandle,
  GameScreen,
  GameStateSnapshot,
  PlayerSaveData,
  ToolId,
  WeekConfig,
  WeekResult,
} from './types';

interface ActiveModal {
  kind: 'explanation' | 'glossary' | 'term' | 'discard_review';
  title: string;
  badge?: string;
  body?: string;
  tip?: string;
  toolIcon?: string;
  termId?: string;
}

const BADGE_META: Record<BadgeId, { name: string; desc: string; icon: string }> = {
  clarity: {
    name: 'Clarity',
    desc: 'Built a verified factual backbone with zero clickbait.',
    icon: 'assets/sprites/badge_clarity.png',
  },
  balance: {
    name: 'Intellectual Balance',
    desc: 'Paired both opposing op-eds alongside verified facts.',
    icon: 'assets/sprites/badge_balance.png',
  },
  factchecker: {
    name: 'Fact-Checker',
    desc: 'Red-flagged and filtered misleading clickbait & rumors.',
    icon: 'assets/sprites/badge_factchecker.png',
  },
};

class SignalBriefingGame {
  private appEl: HTMLElement;
  private deskCanvas: DeskCanvas;
  private audio: DeskAudio;
  private profile: PlayerSaveData = structuredClone(DEFAULT_SAVE);

  private screen: GameScreen = 'title';
  private selectedWeekNum = 1;
  private currentWeek: WeekConfig = WEEKS[0];
  private cardStates = new Map<string, CardRuntimeState>();
  private timeRemaining = 95;
  private lastTickSecond = -1;
  private paused = false;
  private activeTool: ToolId | null = null;
  private lensEnabled = false;
  private highlighterEnabled = false;
  private tutorialStep = 0; // 0 = inactive, 1 = file primary, 2 = flag & discard clickbait, 3 = pair op-eds
  private activeModal: ActiveModal | null = null;
  private lastResult: WeekResult | null = null;
  private sessionScore = 0;
  private toastText = '';
  private toastTimeout: number | null = null;

  // Pointer drag state
  private dragCardId: string | null = null;
  private dragGhostEl: HTMLElement | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragging = false;

  private rafId = 0;
  private lastFrameMs = 0;
  private unsubAutoSave: (() => void) | null = null;

  constructor(canvasEl: HTMLCanvasElement, appEl: HTMLElement) {
    this.appEl = appEl;
    this.deskCanvas = new DeskCanvas(canvasEl);
    this.audio = new DeskAudio();
    this.bindGlobalInputs();
    this.registerWindowHandle();
  }

  public async init(): Promise<void> {
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1200)),
        ]);
      }
    } catch {
      // Continue with fallback font metrics if needed
    }

    this.profile = await loadProfile();
    this.selectedWeekNum = Math.min(this.profile.highestWeekUnlocked, WEEKS.length);
    this.unsubAutoSave = bindAutoSave(() => this.profile);

    this.render();
    this.lastFrameMs = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private loop(nowMs: number): void {
    const dt = Math.min(0.1, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    this.stepSimulation(dt);
    this.deskCanvas.render();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private stepSimulation(dt: number): void {
    this.deskCanvas.step(dt);

    if (
      this.screen === 'playing' &&
      !this.paused &&
      !this.activeModal &&
      this.tutorialStep === 0
    ) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      const sec = Math.ceil(this.timeRemaining);
      this.updateTimerDom(sec);

      if (sec <= 15 && sec > 0 && sec !== this.lastTickSecond) {
        this.lastTickSecond = sec;
        this.audio.play('tick', { volume: 0.45, jitter: 0.01 });
      }
      if (this.timeRemaining <= 0) {
        this.submitBriefing();
      }
    }
  }

  private updateTimerDom(sec: number): void {
    const el = this.appEl.querySelector<HTMLElement>('[data-hud-timer]');
    if (!el) return;
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const formatted = `${mins}:${rem.toString().padStart(2, '0')}`;
    if (el.textContent !== formatted) {
      el.textContent = formatted;
    }
    el.classList.toggle('urgent', sec <= 15);
  }

  public startWeek(weekNum?: number): void {
    this.audio.unlockAndStartBgm();
    const targetNum = weekNum ?? this.selectedWeekNum;
    const found = WEEKS.find((w) => w.weekNumber === targetNum) ?? WEEKS[0];
    this.currentWeek = found;
    this.selectedWeekNum = found.weekNumber;

    this.cardStates.clear();
    for (const doc of found.documents) {
      this.cardStates.set(doc.id, {
        id: doc.id,
        location: 'desk',
        slotIndex: null,
        redFlagged: false,
      });
    }

    this.timeRemaining = found.timeLimitSeconds;
    this.lastTickSecond = -1;
    this.activeTool = null;
    this.lensEnabled = false;
    this.highlighterEnabled = false;
    this.paused = false;
    this.lastResult = null;
    this.activeModal = null;
    this.screen = 'playing';

    if (found.weekNumber === 1 && !this.profile.tutorialCompleted) {
      this.tutorialStep = 1;
    } else {
      this.tutorialStep = 0;
      if (
        found.introExplanation &&
        !this.profile.seenExplanations.includes(found.introExplanation.id)
      ) {
        this.profile.seenExplanations.push(found.introExplanation.id);
        this.activeModal = {
          kind: 'explanation',
          title: found.introExplanation.title,
          badge: found.introExplanation.badge,
          body: found.introExplanation.body,
          tip: found.introExplanation.tip,
          toolIcon: found.introExplanation.toolIcon,
        };
        void saveProfile(this.profile);
      }
    }

    this.audio.play('pickup');
    this.render();
  }

  private getFolderCards(): DocumentCard[] {
    const filled: { slot: number; doc: DocumentCard }[] = [];
    for (const doc of this.currentWeek.documents) {
      const st = this.cardStates.get(doc.id);
      if (st?.location === 'folder' && st.slotIndex !== null) {
        filled.push({ slot: st.slotIndex, doc });
      }
    }
    filled.sort((a, b) => a.slot - b.slot);
    return filled.map((item) => item.doc);
  }

  private getNextOpenSlot(): number | null {
    const used = new Set<number>();
    for (const st of this.cardStates.values()) {
      if (st.location === 'folder' && st.slotIndex !== null) {
        used.add(st.slotIndex);
      }
    }
    for (let i = 0; i < 5; i++) {
      if (!used.has(i)) return i;
    }
    return null;
  }

  private fileCard(cardId: string, clientX?: number, clientY?: number): void {
    const doc = this.currentWeek.documents.find((d) => d.id === cardId);
    const st = this.cardStates.get(cardId);
    if (!doc || !st) return;

    if (st.location === 'folder') return;
    const slot = this.getNextOpenSlot();
    if (slot === null) {
      this.audio.play('error');
      this.showToast('Briefing Folder is full (5/5). Remove a card to swap.');
      return;
    }

    st.location = 'folder';
    st.slotIndex = slot;
    this.audio.play('folder');
    if (clientX !== undefined && clientY !== undefined) {
      this.deskCanvas.spawnBurst(clientX, clientY, 'folder');
    }

    if (doc.isClickbait) {
      this.showToast('Careful! Double-check that headline—is it verified or clickbait?');
    } else if (doc.category === 'oped_a' || doc.category === 'oped_b') {
      const folderDocs = this.getFolderCards();
      const hasA = folderDocs.some((d) => d.category === 'oped_a');
      const hasB = folderDocs.some((d) => d.category === 'oped_b');
      if (hasA && hasB) {
        this.audio.play('badge', { volume: 0.55 });
        this.showToast('Intellectual Balance! Both opposing Op-Eds paired.');
      }
    }

    this.advanceTutorialIfMatched('file', doc);
    this.render();
  }

  private returnCardToDesk(cardId: string): void {
    const st = this.cardStates.get(cardId);
    if (!st) return;
    st.location = 'desk';
    st.slotIndex = null;
    this.audio.play('pickup');
    this.render();
  }

  private discardCard(cardId: string, clientX?: number, clientY?: number): void {
    const doc = this.currentWeek.documents.find((d) => d.id === cardId);
    const st = this.cardStates.get(cardId);
    if (!doc || !st) return;

    st.location = 'discard';
    st.slotIndex = null;
    this.audio.play('discard');
    if (clientX !== undefined && clientY !== undefined) {
      this.deskCanvas.spawnBurst(clientX, clientY, 'discard');
    }

    if (doc.isClickbait) {
      this.showToast(
        st.redFlagged
          ? 'Clickbait Red-Flagged & filtered! (+75 bonus)'
          : 'Clickbait discarded! Tip: Red-Flag it first for bonus accuracy.'
      );
    } else {
      this.showToast('Reliable source discarded—click Discard Tray to recover if needed.');
    }

    this.advanceTutorialIfMatched('discard', doc);
    this.render();
  }

  private toggleRedFlag(cardId: string, clientX?: number, clientY?: number): void {
    const doc = this.currentWeek.documents.find((d) => d.id === cardId);
    const st = this.cardStates.get(cardId);
    if (!doc || !st) return;

    st.redFlagged = !st.redFlagged;
    this.audio.play('stamp');
    if (clientX !== undefined && clientY !== undefined) {
      this.deskCanvas.spawnBurst(clientX, clientY, 'stamp');
    }

    if (st.redFlagged) {
      this.showToast(
        doc.isClickbait
          ? 'RED FLAG stamped! Now discard this clickbait into the Discard Tray.'
          : 'RED FLAG stamped! Wait—check if this source is actually reliable.'
      );
    }

    this.advanceTutorialIfMatched('flag', doc);
    this.render();

    const stampedEl = this.appEl.querySelector<HTMLElement>(`[data-card-id="${cardId}"] .red-flag-stamp-mark`);
    if (stampedEl) {
      gsap.fromTo(
        stampedEl,
        { scale: 1.9, opacity: 0, rotation: -22 },
        { scale: 1, opacity: 1, rotation: -10, duration: 0.24, ease: 'back.out(2)' }
      );
    }
  }

  private toggleTool(tool: ToolId): void {
    if (!this.currentWeek.unlockedTools.includes(tool)) {
      this.showToast(
        tool === 'lens'
          ? 'Unlocks in Week 2: Credibility Lens!'
          : 'Unlocks in Week 3: Consensus Highlighter!'
      );
      return;
    }

    this.audio.play('tool');
    if (tool === 'stamp') {
      this.activeTool = this.activeTool === 'stamp' ? null : 'stamp';
      this.showToast(
        this.activeTool === 'stamp'
          ? 'Red Flag Stamp active—click any document to stamp it!'
          : 'Red Flag Stamp put back on desk.'
      );
    } else if (tool === 'lens') {
      this.lensEnabled = !this.lensEnabled;
      this.showToast(
        this.lensEnabled
          ? 'Credibility Lens ON: inspecting funding & source verification clues.'
          : 'Credibility Lens OFF.'
      );
    } else if (tool === 'highlighter') {
      this.highlighterEnabled = !this.highlighterEnabled;
      this.showToast(
        this.highlighterEnabled
          ? 'Consensus Highlighter ON: gold = shared facts, blue = diverging views.'
          : 'Consensus Highlighter OFF.'
      );
    }
    this.render();
  }

  private advanceTutorialIfMatched(action: 'file' | 'flag' | 'discard', doc: DocumentCard): void {
    if (this.tutorialStep === 1 && action === 'file' && doc.category === 'primary') {
      this.tutorialStep = 2;
    } else if (this.tutorialStep === 2 && doc.isClickbait) {
      const st = this.cardStates.get(doc.id);
      if (st?.redFlagged && st.location === 'discard') {
        this.tutorialStep = 3;
      }
    } else if (this.tutorialStep === 3 && action === 'file') {
      const folderDocs = this.getFolderCards();
      const hasA = folderDocs.some((d) => d.category === 'oped_a');
      const hasB = folderDocs.some((d) => d.category === 'oped_b');
      if (hasA && hasB) {
        this.tutorialStep = 0;
        this.profile.tutorialCompleted = true;
        void saveProfile(this.profile);
        this.activeModal = {
          kind: 'explanation',
          title: 'Triangulation Unlocked!',
          badge: 'TUTORIAL COMPLETE',
          body: 'Great work! You filed a Primary Source, Red-Flagged & discarded Clickbait, and balanced both Opposing Op-Eds. Now add the Wire Report and Domain Expert to complete your 5-source Briefing Folder before the timer runs out!',
          tip: 'Click "Submit Briefing" once all 5 slots are filled to earn Clarity, Intellectual Balance, and Fact-Checker badges.',
        };
      }
    }
  }

  public submitBriefing(): void {
    if (this.screen !== 'playing') return;
    const result = evaluateBriefing(this.currentWeek, this.cardStates, this.timeRemaining);
    this.lastResult = result;
    this.sessionScore += result.totalScore;
    this.screen = 'review';
    this.activeModal = null;
    this.tutorialStep = 0;

    // Persist progression & badges
    this.profile.tutorialCompleted = true;
    this.profile.totalScore = Math.max(this.profile.totalScore, this.sessionScore);
    const prevBest = this.profile.bestWeekScores[this.currentWeek.weekNumber] ?? 0;
    this.profile.bestWeekScores[this.currentWeek.weekNumber] = Math.max(prevBest, result.totalScore);
    for (const b of result.badgesEarned) {
      if (!this.profile.badges.includes(b)) {
        this.profile.badges.push(b);
      }
    }
    if (result.clarityScore >= 50 && this.currentWeek.weekNumber < WEEKS.length) {
      this.profile.highestWeekUnlocked = Math.max(
        this.profile.highestWeekUnlocked,
        this.currentWeek.weekNumber + 1
      );
    }
    void saveProfile(this.profile);

    this.audio.play(result.badgesEarned.length > 0 ? 'complete' : 'folder');
    if (result.badgesEarned.length > 0) {
      this.deskCanvas.spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.35, 'confetti');
    }

    this.render();
  }

  private showToast(msg: string): void {
    this.toastText = msg;
    const existing = document.querySelector('.toast-msg');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'toast-msg';
    toast.textContent = msg;
    document.body.appendChild(toast);
    gsap.fromTo(toast, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.18 });
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      gsap.to(toast, {
        opacity: 0,
        y: 8,
        duration: 0.2,
        onComplete: () => toast.remove(),
      });
    }, 2600);
  }

  private bindGlobalInputs(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startWeek();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.key === 'Escape' && this.activeModal) {
        this.activeModal = null;
        this.render();
      } else if (e.key === '1') {
        this.toggleTool('stamp');
      } else if (e.key === '2') {
        this.toggleTool('lens');
      } else if (e.key === '3') {
        this.toggleTool('highlighter');
      } else if (e.key.toLowerCase() === 'g') {
        this.openGlossary();
      } else if (e.key.toLowerCase() === 'm') {
        this.audio.toggleMute();
        this.render();
      } else if (e.key === 'Enter' && !this.activeModal && this.getFolderCards().length === 5) {
        this.submitBriefing();
      }
    });

    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this.onPointerUp(e));
  }

  private startCardDrag(e: PointerEvent, cardId: string, cardEl: HTMLElement): void {
    if (this.activeTool === 'stamp') return;
    if ((e.target as HTMLElement).closest('button')) return;
    this.dragCardId = cardId;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragging = false;
    this.audio.unlockAndStartBgm();

    const ghost = cardEl.cloneNode(true) as HTMLElement;
    ghost.classList.add('drag-ghost');
    ghost.style.left = `${e.clientX - 120}px`;
    ghost.style.top = `${e.clientY - 40}px`;
    ghost.style.display = 'none';
    document.body.appendChild(ghost);
    this.dragGhostEl = ghost;
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.dragCardId || !this.dragGhostEl) return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (!this.dragging && Math.hypot(dx, dy) > 8) {
      this.dragging = true;
      this.dragGhostEl.style.display = 'block';
      this.audio.play('pickup', { volume: 0.5 });
    }
    if (!this.dragging) return;

    this.dragGhostEl.style.left = `${e.clientX - 120}px`;
    this.dragGhostEl.style.top = `${e.clientY - 40}px`;

    const folderEl = this.appEl.querySelector<HTMLElement>('[data-drop-folder]');
    const discardEl = this.appEl.querySelector<HTMLElement>('[data-drop-discard]');
    if (folderEl) {
      const r = folderEl.getBoundingClientRect();
      folderEl.classList.toggle(
        'drop-active',
        e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      );
    }
    if (discardEl) {
      const r = discardEl.getBoundingClientRect();
      discardEl.classList.toggle(
        'drop-active',
        e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      );
    }
  }

  private onPointerUp(e: PointerEvent): void {
    if (!this.dragCardId) return;
    const cardId = this.dragCardId;
    const wasDragging = this.dragging;

    this.dragCardId = null;
    this.dragging = false;
    if (this.dragGhostEl) {
      this.dragGhostEl.remove();
      this.dragGhostEl = null;
    }

    const folderEl = this.appEl.querySelector<HTMLElement>('[data-drop-folder]');
    const discardEl = this.appEl.querySelector<HTMLElement>('[data-drop-discard]');
    folderEl?.classList.remove('drop-active');
    discardEl?.classList.remove('drop-active');

    if (!wasDragging) return;

    if (folderEl) {
      const r = folderEl.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        this.fileCard(cardId, e.clientX, e.clientY);
        return;
      }
    }
    if (discardEl) {
      const r = discardEl.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
        this.discardCard(cardId, e.clientX, e.clientY);
        return;
      }
    }
  }

  private openGlossary(): void {
    this.audio.play('pickup', { volume: 0.5 });
    this.activeModal = {
      kind: 'glossary',
      title: 'Editorial Glossary',
      badge: 'PLAIN-LANGUAGE GUIDE',
    };
    this.render();
  }

  private openTermPopup(category: DocumentCard['category']): void {
    const key = category === 'oped_a' || category === 'oped_b' ? 'oped' : category;
    const term = getGlossaryById(key);
    if (!term) return;
    this.audio.play('pickup', { volume: 0.45 });
    this.activeModal = {
      kind: 'term',
      title: term.term,
      badge: 'SOURCE DEFINITION',
      body: term.plainExplanation,
      tip: `In real life: ${term.realLifeTip}`,
      termId: term.id,
    };
    this.render();
  }

  private openDiscardRecovery(): void {
    this.audio.play('pickup', { volume: 0.45 });
    this.activeModal = {
      kind: 'discard_review',
      title: 'Discard Tray',
      badge: 'FILTERED ITEMS',
    };
    this.render();
  }

  private render(): void {
    if (this.screen === 'title') {
      this.appEl.innerHTML = this.renderTitleHtml();
      this.wireTitleEvents();
      return;
    }

    if (this.screen === 'review' && this.lastResult) {
      this.appEl.innerHTML = this.renderDeskHtml() + this.renderReviewModalHtml(this.lastResult);
      this.wireReviewEvents();
      return;
    }

    this.appEl.innerHTML =
      this.renderDeskHtml() + (this.activeModal ? this.renderModalHtml(this.activeModal) : '');
    this.wireDeskEvents();
  }

  private renderTitleHtml(): string {
    const allBadges: BadgeId[] = ['clarity', 'balance', 'factchecker'];
    const badgeIcons = allBadges
      .map((id) => {
        const earned = this.profile.badges.includes(id);
        return `<img class="title-badge-mini ${earned ? '' : 'locked'}" src="${BADGE_META[id].icon}" alt="${BADGE_META[id].name}" title="${BADGE_META[id].name}${earned ? ' (Earned)' : ' (Locked)'}" />`;
      })
      .join('');

    const weekButtons = WEEKS.map((wk) => {
      const unlocked = wk.weekNumber <= this.profile.highestWeekUnlocked;
      const selected = wk.weekNumber === this.selectedWeekNum;
      const best = this.profile.bestWeekScores[wk.weekNumber];
      return `
        <button class="week-pill ${selected ? 'selected' : ''}" data-select-week="${wk.weekNumber}" ${unlocked ? '' : 'disabled'}>
          <strong>WEEK ${wk.weekNumber}${best ? ` · ${best} pts` : ''}</strong>
          ${wk.title}
        </button>
      `;
    }).join('');

    return `
      <div class="title-screen">
        <div class="title-folder-card">
          <div class="title-kicker">WEEKLY NEWSROOM SIMULATION</div>
          <h1 class="title-masthead">Signal Briefing Desk</h1>
          <p class="title-subtitle">
            Curate a balanced <strong>5-source briefing folder</strong> before deadline. Combine
            <strong>Primary Data</strong>, <strong>Wire News</strong>, <strong>Domain Experts</strong>,
            and <strong>Opposing Op-Eds</strong>—while Red-Flagging sensational clickbait.
          </p>

          <div class="title-pillars">
            <div class="pillar-chip">
              <strong>1. TRIANGULATE</strong>
              Verify facts across primary records, wire news &amp; experts.
            </div>
            <div class="pillar-chip">
              <strong>2. BALANCE VIEWS</strong>
              Pair Op-Ed View A &amp; View B to spot value trade-offs.
            </div>
            <div class="pillar-chip">
              <strong>3. FILTER NOISE</strong>
              Stamp clickbait with Red Flags &amp; toss it in the Discard Tray.
            </div>
          </div>

          <div class="title-badges-row">
            ${badgeIcons}
            <div style="font-size: 12.5px; color: #3a3122;">
              <strong>Curator Profile:</strong> ${this.profile.badges.length}/3 Badges Earned
              ${this.profile.totalScore > 0 ? ` · Best Score: ${this.profile.totalScore}` : ''}
            </div>
          </div>

          <div class="week-selector">${weekButtons}</div>

          <div class="title-actions">
            <button class="btn-primary" data-start-btn>Start Briefing →</button>
            <button class="btn-secondary" data-open-glossary-title>? Glossary</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderDeskHtml(): string {
    const folderDocs = this.getFolderCards();
    const deskDocs = this.currentWeek.documents.filter(
      (d) => this.cardStates.get(d.id)?.location === 'desk'
    );
    const discardCount = this.currentWeek.documents.filter(
      (d) => this.cardStates.get(d.id)?.location === 'discard'
    ).length;

    const hasPrimary = folderDocs.some((d) => d.category === 'primary');
    const hasWire = folderDocs.some((d) => d.category === 'wire');
    const hasExpert = folderDocs.some((d) => d.category === 'expert');
    const hasOpEdA = folderDocs.some((d) => d.category === 'oped_a');
    const hasOpEdB = folderDocs.some((d) => d.category === 'oped_b');
    const balanced = hasOpEdA && hasOpEdB;

    const sec = Math.ceil(this.timeRemaining);
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const timerStr = `${mins}:${rem.toString().padStart(2, '0')}`;

    const tutorialBanner = this.renderTutorialBannerHtml();

    const cardsHtml = deskDocs
      .map((doc) => {
        const st = this.cardStates.get(doc.id)!;
        const focusClass =
          (this.tutorialStep === 1 && doc.category === 'primary') ||
          (this.tutorialStep === 2 && doc.id === 'w1-click-1') ||
          (this.tutorialStep === 3 && (doc.category === 'oped_a' || doc.category === 'oped_b'))
            ? 'tutorial-focus'
            : '';

        const lensBlock = this.lensEnabled
          ? `<div class="lens-clue ${doc.credibilityLevel}"><strong>Lens:</strong> ${doc.credibilityClue}</div>`
          : '';

        const highlightBlock = this.highlighterEnabled
          ? doc.consensusNote
            ? `<div class="highlight-pill consensus">${doc.consensusNote}</div>`
            : doc.divergenceNote
              ? `<div class="highlight-pill divergence">${doc.divergenceNote}</div>`
              : `<div class="highlight-pill" style="background:#fee2e2;color:#7f1d1d;">NO VERIFIED CONSENSUS</div>`
          : '';

        return `
          <article class="doc-card ${this.activeTool === 'stamp' ? 'stamp-mode' : ''} ${focusClass}" data-card-id="${doc.id}">
            <div class="doc-card-top">
              <button class="source-badge cat-${doc.category}" data-term-cat="${doc.category}" title="Click to define ${doc.categoryLabel}">
                ${doc.categoryLabel} ?
              </button>
              <span class="doc-date">${doc.date}</span>
            </div>
            <h3 class="doc-headline">${doc.headline}</h3>
            <div class="doc-outlet">${doc.outlet}</div>
            <p class="doc-excerpt">${doc.excerpt}</p>
            ${lensBlock}
            ${highlightBlock}
            ${st.redFlagged ? `<div class="red-flag-stamp-mark">RED FLAG</div>` : ''}
            <div class="doc-actions">
              <button class="card-btn btn-file" data-act-file="${doc.id}">+ File</button>
              <button class="card-btn btn-flag ${st.redFlagged ? 'flagged' : ''}" data-act-flag="${doc.id}">
                ${st.redFlagged ? 'Flagged' : 'Red Flag'}
              </button>
              <button class="card-btn btn-trash" data-act-discard="${doc.id}">Discard</button>
            </div>
          </article>
        `;
      })
      .join('');

    const slotsHtml = Array.from({ length: 5 }, (_, idx) => {
      const doc = this.currentWeek.documents.find((d) => {
        const st = this.cardStates.get(d.id);
        return st?.location === 'folder' && st.slotIndex === idx;
      });
      if (!doc) {
        return `
          <div class="folder-slot">
            <span class="slot-empty-label">SLOT ${idx + 1} · Drop or click + File</span>
          </div>
        `;
      }
      return `
        <div class="folder-slot filled">
          <div class="slot-card-info">
            <span class="source-badge cat-${doc.category}" data-term-cat="${doc.category}">${doc.categoryLabel}</span>
            <div class="slot-card-headline">${doc.headline}</div>
          </div>
          <button class="slot-remove-btn" data-act-return="${doc.id}" title="Return to desk">✕</button>
        </div>
      `;
    }).join('');

    const hasLens = this.currentWeek.unlockedTools.includes('lens');
    const hasHigh = this.currentWeek.unlockedTools.includes('highlighter');

    return `
      <header class="hud-bar">
        <div class="hud-left">
          <span class="hud-week-badge">${this.currentWeek.topicTag}</span>
          <h2 class="hud-title">${this.currentWeek.title}</h2>
        </div>

        <div class="hud-center">
          <div class="hud-timer ${sec <= 15 ? 'urgent' : ''}" data-hud-timer>${timerStr}</div>
          <div class="hud-triangulation-mini" title="Triangulation Checklist">
            <span class="tri-pip ${hasPrimary ? 'filled' : ''}">PRIM</span>
            <span class="tri-pip ${hasWire ? 'filled' : ''}">WIRE</span>
            <span class="tri-pip ${hasExpert ? 'filled' : ''}">EXPT</span>
            <span class="tri-pip ${balanced ? 'balanced' : hasOpEdA ? 'filled' : ''}">OP-A</span>
            <span class="tri-pip ${balanced ? 'balanced' : hasOpEdB ? 'filled' : ''}">OP-B</span>
          </div>
        </div>

        <div class="hud-right">
          <button class="hud-icon-btn" data-open-glossary title="Glossary (G)">? Terms</button>
          <button class="hud-icon-btn" data-toggle-mute title="Mute/Unmute (M)">${this.audio.isMuted() ? 'MUTED' : 'SOUND'}</button>
          <button class="btn-submit" data-submit-briefing ${folderDocs.length === 0 ? 'disabled' : ''}>
            Submit (${folderDocs.length}/5)
          </button>
        </div>
      </header>

      ${tutorialBanner}

      <main class="desk-workspace">
        <section class="desk-inbox-panel">
          <div class="panel-header">
            <span class="panel-title">Incoming Wire Stack (${deskDocs.length})</span>
            <span class="panel-hint">Drag cards or use buttons · Click badges for definitions</span>
          </div>
          <div class="cards-grid">
            ${
              cardsHtml ||
              `<div style="color:#e5dfd1;padding:24px;text-align:center;grid-column:1/-1;">All documents sorted! Review your Briefing Folder and click <strong>Submit</strong>.</div>`
            }
          </div>
        </section>

        <aside class="desk-right-col">
          <section class="briefing-folder ${this.tutorialStep === 1 ? 'tutorial-focus' : ''}" data-drop-folder>
            <div class="folder-header">
              <h3 class="folder-title">Weekly Briefing Folder</h3>
              <span class="folder-count">${folderDocs.length} / 5</span>
            </div>
            <div class="folder-slots">${slotsHtml}</div>
          </section>

          <div class="tools-discard-row">
            <div class="editorial-tools-tray">
              <button class="tool-btn ${this.activeTool === 'stamp' ? 'active' : ''}" data-tool="stamp" title="Stamp suspicious clickbait (1)">
                <img src="assets/sprites/red_flag_stamp.png" alt="Red Flag Stamp" />
                <span>Stamp</span>
              </button>
              <button class="tool-btn ${this.lensEnabled ? 'active' : ''} ${hasLens ? '' : 'locked'}" data-tool="lens" title="Credibility Lens (2)">
                <img src="assets/sprites/tool_lens.png" alt="Credibility Lens" />
                <span>${hasLens ? 'Lens' : 'Wk 2'}</span>
              </button>
              <button class="tool-btn ${this.highlighterEnabled ? 'active' : ''} ${hasHigh ? '' : 'locked'}" data-tool="highlighter" title="Consensus Highlighter (3)">
                <img src="assets/sprites/tool_highlighter.png" alt="Consensus Highlighter" />
                <span>${hasHigh ? 'Consensus' : 'Wk 3'}</span>
              </button>
            </div>

            <button class="discard-tray" data-drop-discard data-open-discard title="Drop clickbait here or click to inspect discarded items">
              <span>DISCARD TRAY</span>
              <strong style="font-size:14px;margin-top:2px;">${discardCount} Filtered</strong>
            </button>
          </div>
        </aside>
      </main>
    `;
  }

  private renderTutorialBannerHtml(): string {
    if (this.tutorialStep === 0) return '';
    const steps: Record<number, { tag: string; text: string }> = {
      1: {
        tag: 'STEP 1 OF 3 · PRIMARY SOURCE',
        text: 'Start with raw facts! Click "+ File" (or drag) the highlighted Primary Source ("Metro Transit Authority FY26 Capital Budget") into your Briefing Folder.',
      },
      2: {
        tag: 'STEP 2 OF 3 · RED FLAG CLICKBAIT',
        text: 'Spot the panic headline ("SHOCKING LEAK..."). Click "Red Flag" to warn readers, then click "Discard" (or drag it to the Discard Tray) to keep it out of your folder.',
      },
      3: {
        tag: 'STEP 3 OF 3 · INTELLECTUAL BALANCE',
        text: 'Fair briefings show how reasonable people weigh trade-offs. File BOTH highlighted Op-Ed cards (View A & View B) to earn Intellectual Balance!',
      },
    };
    const info = steps[this.tutorialStep];
    if (!info) return '';
    return `
      <div class="tutorial-banner">
        <div class="tutorial-text">
          <span class="tutorial-step-tag">${info.tag}</span>
          ${info.text}
        </div>
        <button class="tutorial-skip-btn" data-skip-tutorial>Skip Guide</button>
      </div>
    `;
  }

  private renderModalHtml(modal: ActiveModal): string {
    if (modal.kind === 'glossary') {
      const items = GLOSSARY_TERMS.map(
        (t) => `
          <div class="glossary-item">
            <div class="glossary-term-head">
              <span class="glossary-dot" style="background:${t.color};"></span>
              <span>${t.term}</span>
            </div>
            <div style="font-size:12.5px;line-height:1.4;color:#2f3846;">${t.plainExplanation}</div>
            <div class="glossary-tip">Real-life tip: ${t.realLifeTip}</div>
          </div>
        `
      ).join('');
      return `
        <div class="modal-backdrop" data-modal-backdrop>
          <div class="modal-card">
            <div class="modal-header">
              <div>
                <div class="modal-badge">${modal.badge ?? 'GLOSSARY'}</div>
                <h2 class="modal-title">${modal.title}</h2>
              </div>
              <button class="btn-secondary" data-close-modal>Close</button>
            </div>
            <div class="glossary-grid">${items}</div>
            <div style="text-align:right;">
              <button class="btn-primary" data-close-modal>Back to Desk</button>
            </div>
          </div>
        </div>
      `;
    }

    if (modal.kind === 'discard_review') {
      const discarded = this.currentWeek.documents.filter(
        (d) => this.cardStates.get(d.id)?.location === 'discard'
      );
      const rows =
        discarded.length === 0
          ? `<p class="modal-body">No documents discarded yet. Drag or click Discard on sensational clickbait to filter it out.</p>`
          : discarded
              .map(
                (d) => `
              <div class="review-row ${d.isClickbait ? 'good' : 'warn'}" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <div>
                  <strong>${d.headline}</strong>
                  <div style="font-size:11.5px;color:#4b5563;">${d.outlet} · ${d.categoryLabel}</div>
                </div>
                <button class="btn-secondary" style="min-height:36px;padding:4px 10px;" data-restore-card="${d.id}">Restore</button>
              </div>
            `
              )
              .join('');
      return `
        <div class="modal-backdrop" data-modal-backdrop>
          <div class="modal-card">
            <div class="modal-header">
              <div>
                <div class="modal-badge">${modal.badge ?? 'DISCARD TRAY'}</div>
                <h2 class="modal-title">${modal.title}</h2>
              </div>
              <button class="btn-secondary" data-close-modal>Close</button>
            </div>
            <div class="review-list">${rows}</div>
          </div>
        </div>
      `;
    }

    return `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal-card">
          <div class="modal-header">
            <div>
              ${modal.badge ? `<div class="modal-badge">${modal.badge}</div>` : ''}
              <h2 class="modal-title">${modal.title}</h2>
            </div>
            ${modal.toolIcon ? `<img class="modal-tool-preview" src="${modal.toolIcon}" alt="" />` : ''}
          </div>
          ${modal.body ? `<p class="modal-body">${modal.body}</p>` : ''}
          ${modal.tip ? `<div class="modal-tip-box">${modal.tip}</div>` : ''}
          <div style="text-align:right;">
            <button class="btn-primary" data-close-modal>Got It →</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderReviewModalHtml(res: WeekResult): string {
    const allBadges: BadgeId[] = ['clarity', 'balance', 'factchecker'];
    const badgesHtml = allBadges
      .map((id) => {
        const earned = res.badgesEarned.includes(id);
        return `
          <div class="earned-badge-card ${earned ? '' : 'unearned'}">
            <img src="${BADGE_META[id].icon}" alt="${BADGE_META[id].name}" />
            <div>
              <strong style="display:block;font-size:13px;">${BADGE_META[id].name}</strong>
              <span style="font-size:11px;color:#4b5563;">${earned ? 'Earned!' : 'Try next run'}</span>
            </div>
          </div>
        `;
      })
      .join('');

    const feedbackRows = res.feedbackItems
      .slice(0, 6)
      .map(
        (f) => `
          <div class="review-row ${f.outcome}">
            <strong>[${f.categoryLabel}]</strong> ${f.headline}
            <div style="font-size:11.5px;color:#374151;margin-top:2px;">${f.detail}</div>
          </div>
        `
      )
      .join('');

    const hasNext = this.currentWeek.weekNumber < WEEKS.length;

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-header">
            <div>
              <div class="modal-badge">${res.triangulated ? 'TRIANGULATED BRIEFING!' : `WEEK ${res.weekNumber} REVIEW`}</div>
              <h2 class="modal-title">${this.currentWeek.title} — Edition Published</h2>
            </div>
            <div style="text-align:right;">
              <div style="font-family:EditorialMono,monospace;font-size:11px;color:#5b6472;">SCORE</div>
              <div style="font-family:EditorialMono,monospace;font-size:22px;color:#1b3049;">${res.totalScore}</div>
            </div>
          </div>

          <div class="review-scores-grid">
            <div class="score-tile">
              <div class="score-tile-label">Clarity</div>
              <div class="score-tile-val">${res.clarityScore}%</div>
            </div>
            <div class="score-tile">
              <div class="score-tile-label">Intel. Balance</div>
              <div class="score-tile-val">${res.balanceScore}%</div>
            </div>
            <div class="score-tile">
              <div class="score-tile-label">Clickbait Filtered</div>
              <div class="score-tile-val">${res.clickbaitFiltered}/${res.totalClickbait}</div>
            </div>
          </div>

          <div class="badges-earned-row">${badgesHtml}</div>

          <div class="synthesis-box">
            <div class="synthesis-col consensus">
              <strong>CONSENSUS · SHARED FACTS</strong>
              ${this.currentWeek.consensusSummary}
            </div>
            <div class="synthesis-col divergence">
              <strong>DIVERGENCE · PERSPECTIVES</strong>
              ${this.currentWeek.divergenceSummary}
            </div>
          </div>

          <div class="review-list">${feedbackRows}</div>

          <div class="title-actions">
            <button class="btn-secondary" data-retry-week>Retry Week</button>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn-secondary" data-back-title>Main Desk</button>
              ${
                hasNext
                  ? `<button class="btn-primary" data-next-week>Next: Week ${this.currentWeek.weekNumber + 1} →</button>`
                  : `<button class="btn-primary" data-back-title>Finish Season ✓</button>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private wireTitleEvents(): void {
    this.appEl.querySelector<HTMLElement>('[data-start-btn]')?.addEventListener('click', () => {
      this.startWeek(this.selectedWeekNum);
    });
    this.appEl.querySelectorAll<HTMLElement>('[data-select-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wk = Number(btn.dataset.selectWeek);
        if (wk <= this.profile.highestWeekUnlocked) {
          this.selectedWeekNum = wk;
          this.audio.unlockAndStartBgm();
          this.audio.play('pickup', { volume: 0.45 });
          this.render();
        }
      });
    });
    this.appEl
      .querySelector<HTMLElement>('[data-open-glossary-title]')
      ?.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.screen = 'playing';
        this.startWeek(this.selectedWeekNum);
        this.openGlossary();
      });
  }

  private wireDeskEvents(): void {
    // Card buttons & drag-and-drop
    this.appEl.querySelectorAll<HTMLElement>('[data-card-id]').forEach((cardEl) => {
      const id = cardEl.dataset.cardId!;
      cardEl.addEventListener('pointerdown', (e) => {
        if (this.activeTool === 'stamp') {
          e.preventDefault();
          this.toggleRedFlag(id, e.clientX, e.clientY);
          return;
        }
        this.startCardDrag(e, id, cardEl);
      });
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-act-file]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.fileCard(btn.dataset.actFile!, e.clientX, e.clientY);
      });
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-act-flag]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleRedFlag(btn.dataset.actFlag!, e.clientX, e.clientY);
      });
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-act-discard]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.discardCard(btn.dataset.actDiscard!, e.clientX, e.clientY);
      });
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-act-return]').forEach((btn) => {
      btn.addEventListener('click', () => this.returnCardToDesk(btn.dataset.actReturn!));
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-term-cat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.openTermPopup(btn.dataset.termCat as DocumentCard['category']);
      });
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => this.toggleTool(btn.dataset.tool as ToolId));
    });

    this.appEl.querySelector<HTMLElement>('[data-open-glossary]')?.addEventListener('click', () => {
      this.openGlossary();
    });

    this.appEl.querySelector<HTMLElement>('[data-toggle-mute]')?.addEventListener('click', () => {
      this.audio.toggleMute();
      this.render();
    });

    this.appEl.querySelector<HTMLElement>('[data-submit-briefing]')?.addEventListener('click', () => {
      this.submitBriefing();
    });

    this.appEl.querySelector<HTMLElement>('[data-open-discard]')?.addEventListener('click', () => {
      this.openDiscardRecovery();
    });

    this.appEl.querySelector<HTMLElement>('[data-skip-tutorial]')?.addEventListener('click', () => {
      this.tutorialStep = 0;
      this.profile.tutorialCompleted = true;
      void saveProfile(this.profile);
      this.render();
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeModal = null;
        this.render();
      });
    });

    this.appEl.querySelectorAll<HTMLElement>('[data-restore-card]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.returnCardToDesk(btn.dataset.restoreCard!);
        this.activeModal = null;
        this.render();
      });
    });
  }

  private wireReviewEvents(): void {
    this.appEl.querySelector<HTMLElement>('[data-retry-week]')?.addEventListener('click', () => {
      this.startWeek(this.currentWeek.weekNumber);
    });
    this.appEl.querySelector<HTMLElement>('[data-next-week]')?.addEventListener('click', () => {
      this.startWeek(this.currentWeek.weekNumber + 1);
    });
    this.appEl.querySelectorAll<HTMLElement>('[data-back-title]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.screen = 'title';
        this.render();
      });
    });
  }

  private getSnapshot(): GameStateSnapshot {
    let folderCount = 0;
    let discardCount = 0;
    let redFlaggedCount = 0;
    for (const st of this.cardStates.values()) {
      if (st.location === 'folder') folderCount++;
      if (st.location === 'discard') discardCount++;
      if (st.redFlagged) redFlaggedCount++;
    }
    return {
      screen: this.screen,
      weekNumber: this.currentWeek.weekNumber,
      score: this.sessionScore,
      lives: 3,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      folderCount,
      discardCount,
      redFlaggedCount,
      activeTool: this.activeTool,
      tutorialStep: this.tutorialStep,
      paused: this.paused,
      badges: [...this.profile.badges],
      player: { x: 0, y: 0, role: 'News Curator' },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.deskCanvas.render();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startWeek(weekNum?: number) {
        self.startWeek(weekNum);
      },
      submitBriefing() {
        self.submitBriefing();
      },
    };
    window.game = handle;
  }

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.unsubAutoSave?.();
    this.deskCanvas.dispose();
    this.audio.dispose();
  }
}

const canvasEl = document.getElementById('desk-canvas') as HTMLCanvasElement | null;
const appEl = document.getElementById('app');
if (canvasEl && appEl) {
  const game = new SignalBriefingGame(canvasEl, appEl);
  void game.init();
}
