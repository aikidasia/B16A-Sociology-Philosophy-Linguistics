import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { AmbientCanvas } from './canvasBg';
import { SoundController } from './audio';
import { CONCEPT_WIZARDS, FORUM_THREADS, GLOSSARY_ENTRIES } from './data/threads';
import {
  CommentData,
  CommentRuntimeState,
  ConceptWizardData,
  ContextPinData,
  ForumThread,
  GameScreen,
  GameStateSnapshot,
  SavedProgress,
  WorkbenchState,
} from './types';

const STORAGE_KEY = 'steelman_steward_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  completedThreadIds: [],
  earnedBadges: [],
  highScore: 0,
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

class SteelmanStewardGame {
  private appEl: HTMLElement;
  private ambient: AmbientCanvas;
  private sound: SoundController;

  private screen: GameScreen = 'title';
  private levelIndex = 0;
  private score = 0;
  private trust = 60;
  private calmTone = 55;
  private paused = false;

  private commentStates: Map<string, CommentRuntimeState> = new Map();
  private deployedPinIds: Set<string> = new Set();
  private currentWave = 0;
  private maxWaveInThread = 0;
  private waveTimer = 0;
  private mistakesInThread = 0;

  private workbench: WorkbenchState = {
    commentId: null,
    step: 1,
    feedbackText: null,
    feedbackTone: 'info',
    wrongTokenId: null,
    wrongOptionId: null,
    selectedSteelmanText: null,
  };

  private activeWizard: ConceptWizardData | null = null;
  private seenWizards: Set<string> = new Set();
  private glossaryOpen = false;
  private toasts: { id: number; text: string; kind: 'normal' | 'wave' }[] = [];
  private nextToastId = 1;

  private progress: SavedProgress = { ...DEFAULT_PROGRESS };
  private rafId = 0;
  private lastTimestamp = 0;
  private uiTickAccumulator = 0;
  private coarsePointer = false;

  constructor() {
    const app = document.getElementById('app');
    const canvas = document.getElementById('bg-canvas') as HTMLCanvasElement | null;
    if (!app || !canvas) {
      throw new Error('Missing #app or #bg-canvas root elements');
    }

    this.appEl = app;
    this.ambient = new AmbientCanvas(canvas);
    this.sound = new SoundController();
    this.coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.registerWindowHandle();
    this.bindGlobalInputs();
    void this.hydrateProgress();
    this.render();
    this.startLoop();
  }

  private async hydrateProgress(): Promise<void> {
    try {
      const saved = await loadState<SavedProgress>(STORAGE_KEY, DEFAULT_PROGRESS);
      if (saved && Array.isArray(saved.earnedBadges)) {
        this.progress = {
          completedThreadIds: saved.completedThreadIds ?? [],
          earnedBadges: saved.earnedBadges ?? [],
          highScore: typeof saved.highScore === 'number' ? saved.highScore : 0,
        };
        if (this.screen === 'title') {
          this.render();
        }
      }
    } catch {
      // Fall back to default progress silently
    }
  }

  private persistProgress(): void {
    void saveState(STORAGE_KEY, this.progress).catch(() => {});
  }

  private get currentThread(): ForumThread {
    return FORUM_THREADS[this.levelIndex] ?? FORUM_THREADS[0];
  }

  private isModalBlockingSim(): boolean {
    return this.paused || this.glossaryOpen || this.activeWizard !== null || this.screen !== 'playing';
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        const heatedComments = self.currentThread.comments.filter((c) => !c.isOpeningPost);
        const resolvedCount = heatedComments.filter(
          (c) => self.commentStates.get(c.id)?.status === 'steelmanned'
        ).length;
        return {
          screen: self.screen,
          score: self.score,
          lives: Math.max(0, Math.ceil(self.trust / 34)),
          trust: Math.round(self.trust),
          calmTone: Math.round(self.calmTone),
          levelIndex: self.levelIndex,
          resolvedCount,
          totalHeated: heatedComments.length,
          badges: [...self.progress.earnedBadges],
          paused: self.isModalBlockingSim(),
          player: {
            selectedCommentId: self.workbench.commentId,
            workbenchStep: self.workbench.step,
            pinsDeployed: self.deployedPinIds.size,
          },
        };
      },
      sim(seconds: number): void {
        const step = 1 / 60;
        let remaining = Math.max(0, seconds);
        while (remaining > 0.0001) {
          const dt = Math.min(step, remaining);
          self.stepSimulation(dt);
          remaining -= dt;
        }
        self.updateLiveHudDom();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      startLevel(index: number): void {
        const clamped = Math.max(0, Math.min(FORUM_THREADS.length - 1, index));
        self.startLevel(clamped, false);
      },
    };
  }

  private bindGlobalInputs(): void {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.glossaryOpen) {
          this.glossaryOpen = false;
          this.sound.playUiClick();
          this.render();
          return;
        }
        if (this.activeWizard) {
          this.dismissWizard();
          return;
        }
        if (this.workbench.commentId) {
          this.workbench.commentId = null;
          this.sound.playUiClick();
          this.render();
        }
      }

      if (this.screen === 'playing' && !this.isModalBlockingSim()) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === 's' || e.key === 'd') {
          e.preventDefault();
          this.cycleHeatedComment(1);
          return;
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft' || e.key === 'w' || e.key === 'a') {
          e.preventDefault();
          this.cycleHeatedComment(-1);
          return;
        }
        if ((e.key === 'Enter' || e.key === ' ') && !this.workbench.commentId) {
          e.preventDefault();
          this.cycleHeatedComment(1);
          return;
        }

        if (this.workbench.commentId) {
          const idx = ['1', '2', '3'].indexOf(e.key);
          if (idx >= 0) {
            const comment = this.findComment(this.workbench.commentId);
            if (!comment) return;
            if (this.workbench.step === 2 && comment.steelmanOptions?.[idx]) {
              this.handleSteelmanChoice(comment, comment.steelmanOptions[idx].id);
            } else if (this.workbench.step === 3 && comment.responseOptions?.[idx]) {
              this.handleResponseChoice(comment, comment.responseOptions[idx].id);
            }
          }
        }
      }
    });
  }

  private cycleHeatedComment(dir: 1 | -1): void {
    const heated = this.currentThread.comments.filter((c) => {
      const rt = this.commentStates.get(c.id);
      return rt && rt.visible && rt.status === 'heated';
    });
    if (heated.length === 0) return;
    if (!this.workbench.commentId) {
      this.selectComment(heated[0].id);
      return;
    }
    const curIdx = heated.findIndex((c) => c.id === this.workbench.commentId);
    const nextIdx = (curIdx + dir + heated.length) % heated.length;
    this.selectComment(heated[nextIdx].id);
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.1, Math.max(0, rawDt));

      this.stepSimulation(dt);
      this.ambient.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stepSimulation(dt: number): void {
    this.ambient.setCalmTone(this.calmTone);
    this.ambient.update(dt);

    if (this.isModalBlockingSim()) return;

    const thread = this.currentThread;

    // Cooling multiplier from deployed Context Pins
    let coolFactor = 1.0;
    for (const pin of thread.pins) {
      if (this.deployedPinIds.has(pin.id)) {
        coolFactor = Math.max(0.25, coolFactor - pin.coolBonus);
      }
    }

    // Active unresolved heated comments drain Community Trust gently on levels 2+
    let activeHeatedCount = 0;
    let totalDrain = 0;
    for (const c of thread.comments) {
      const rt = this.commentStates.get(c.id);
      if (rt && rt.visible && rt.status === 'heated') {
        activeHeatedCount++;
        totalDrain += (c.heatDrainPerSec ?? 0) * coolFactor;
      }
    }

    if (totalDrain > 0) {
      this.trust = Math.max(0, this.trust - totalDrain * dt);
      if (this.trust <= 0) {
        this.trust = 0;
        this.calmTone = 10;
        this.screen = 'gameover';
        this.sound.playEscalationAlert();
        this.render();
        return;
      }
    }

    // Escalation Wave countdown (slower when cooled by pins)
    if (thread.waveIntervalSec > 0 && this.currentWave < this.maxWaveInThread) {
      const waveRate = Math.max(0.55, coolFactor);
      this.waveTimer -= dt * waveRate;
      if (this.waveTimer <= 0) {
        this.triggerNextWave();
      }
    }

    // Smoothly approach target calmTone based on resolved ratio + trust
    const targetCalm = this.computeTargetCalmTone(activeHeatedCount);
    this.calmTone += (targetCalm - this.calmTone) * Math.min(1, dt * 2.5);

    this.uiTickAccumulator += dt;
    if (this.uiTickAccumulator >= 0.2) {
      this.uiTickAccumulator = 0;
      this.updateLiveHudDom();
    }
  }

  private computeTargetCalmTone(activeHeatedCount: number): number {
    const heatedTotal = this.currentThread.comments.filter((c) => !c.isOpeningPost).length;
    const resolved = this.currentThread.comments.filter(
      (c) => !c.isOpeningPost && this.commentStates.get(c.id)?.status === 'steelmanned'
    ).length;
    const ratio = heatedTotal > 0 ? resolved / heatedTotal : 1;
    const pinBonus = this.deployedPinIds.size * 7;
    const heatPenalty = activeHeatedCount * 4;
    return Math.max(12, Math.min(100, 32 + ratio * 56 + pinBonus - heatPenalty));
  }

  private updateLiveHudDom(): void {
    if (this.screen !== 'playing') return;
    const trustValEl = document.getElementById('hud-trust-val');
    const trustFillEl = document.getElementById('hud-trust-fill');
    const thermoNeedleEl = document.getElementById('hud-thermo-needle');
    const thermoLabelEl = document.getElementById('hud-thermo-label');
    const waveChipEl = document.getElementById('hud-wave-chip');

    const roundedTrust = Math.round(this.trust);
    if (trustValEl) trustValEl.textContent = `${roundedTrust}%`;
    if (trustFillEl) {
      trustFillEl.style.width = `${roundedTrust}%`;
      trustFillEl.classList.toggle('warn', roundedTrust < 38);
    }

    const tone = Math.round(this.calmTone);
    if (thermoNeedleEl) {
      thermoNeedleEl.style.left = `${tone}%`;
    }
    if (thermoLabelEl) {
      thermoLabelEl.textContent = this.getCalmLabel(tone);
      thermoLabelEl.style.color = tone >= 72 ? '#2f6a3c' : tone >= 45 ? '#9e5d10' : '#b73b1d';
    }

    if (waveChipEl && this.currentThread.waveIntervalSec > 0 && this.currentWave < this.maxWaveInThread) {
      waveChipEl.textContent = `Wave in ${Math.max(1, Math.ceil(this.waveTimer))}s`;
    }
  }

  private getCalmLabel(tone: number): string {
    if (tone >= 78) return 'Constructive';
    if (tone >= 56) return 'Calm';
    if (tone >= 36) return 'Warm';
    return 'Heated';
  }

  private findComment(id: string | null): CommentData | undefined {
    if (!id) return undefined;
    return this.currentThread.comments.find((c) => c.id === id);
  }

  public startLevel(index: number, showWizard = true): void {
    this.levelIndex = Math.max(0, Math.min(FORUM_THREADS.length - 1, index));
    const thread = this.currentThread;

    this.screen = 'playing';
    this.trust = thread.startingTrust;
    this.calmTone = 34;
    this.currentWave = 0;
    this.maxWaveInThread = thread.comments.reduce((acc, c) => Math.max(acc, c.waveIndex ?? 0), 0);
    this.waveTimer = thread.waveIntervalSec;
    this.deployedPinIds.clear();
    this.mistakesInThread = 0;
    this.workbench = {
      commentId: null,
      step: 1,
      feedbackText: null,
      feedbackTone: 'info',
      wrongTokenId: null,
      wrongOptionId: null,
      selectedSteelmanText: null,
    };

    this.commentStates.clear();
    for (const c of thread.comments) {
      const waveIdx = c.waveIndex ?? 0;
      this.commentStates.set(c.id, {
        id: c.id,
        visible: c.isOpeningPost || waveIdx === 0,
        status: c.isOpeningPost ? 'neutral' : 'heated',
        justTransformed: false,
      });
    }

    if (
      showWizard &&
      !thread.isTutorial &&
      thread.introWizardId &&
      !this.seenWizards.has(thread.introWizardId)
    ) {
      this.activeWizard = CONCEPT_WIZARDS[thread.introWizardId] ?? null;
    } else {
      this.activeWizard = null;
    }

    this.render();
  }

  private dismissWizard(): void {
    if (this.activeWizard) {
      this.seenWizards.add(this.activeWizard.id);
      this.activeWizard = null;
      this.sound.playUiClick();
      this.render();
    }
  }

  private triggerNextWave(): void {
    this.currentWave++;
    const thread = this.currentThread;
    let newlyAdded = 0;
    for (const c of thread.comments) {
      if ((c.waveIndex ?? 0) === this.currentWave) {
        const rt = this.commentStates.get(c.id);
        if (rt && !rt.visible) {
          rt.visible = true;
          newlyAdded++;
        }
      }
    }
    this.waveTimer = thread.waveIntervalSec;
    if (newlyAdded > 0) {
      this.sound.playEscalationAlert();
      this.ambient.triggerWavePulse();
      this.pushToast(
        `Escalation Wave! ${newlyAdded} new heated ${newlyAdded === 1 ? 'reply' : 'replies'} joined the thread.`,
        'wave'
      );
      this.render();
    }
  }

  private selectComment(commentId: string): void {
    const rt = this.commentStates.get(commentId);
    if (!rt || rt.status !== 'heated') return;

    this.sound.playUiClick();
    this.workbench = {
      commentId,
      step: 1,
      feedbackText: this.currentThread.isTutorial && commentId === 't1-c1'
        ? 'Tap the highlighted Strawman phrase that twists the other side’s motive!'
        : 'Tap the phrase in this comment that exaggerates or attacks a Strawman.',
      feedbackTone: 'info',
      wrongTokenId: null,
      wrongOptionId: null,
      selectedSteelmanText: null,
    };
    this.render();
  }

  private handleTokenClick(comment: CommentData, tokenId: string): void {
    const token = comment.tokens?.find((t) => t.id === tokenId);
    if (!token || !token.clickable) return;

    if (token.isStrawman) {
      this.sound.playHighlightChime();
      this.score += 35;
      this.workbench.step = 2;
      this.workbench.wrongTokenId = null;
      this.workbench.feedbackText =
        comment.strawmanExplanation ?? 'Great catch! You spotted the Strawman phrase.';
      this.workbench.feedbackTone = 'good';
      navigator.vibrate?.(12);
    } else {
      this.sound.playWrongNudge();
      this.mistakesInThread++;
      this.workbench.wrongTokenId = tokenId;
      this.workbench.feedbackText =
        token.feedback ?? 'That part is actually neutral or a real concern. Look for the unfair exaggeration!';
      this.workbench.feedbackTone = 'nudge';
    }
    this.render();
  }

  private handleSteelmanChoice(comment: CommentData, optionId: string): void {
    const opt = comment.steelmanOptions?.find((o) => o.id === optionId);
    if (!opt) return;

    if (opt.isCorrect) {
      this.sound.playHighlightChime();
      this.score += 55;
      this.workbench.step = 3;
      this.workbench.wrongOptionId = null;
      this.workbench.selectedSteelmanText = opt.text;
      this.workbench.feedbackText = opt.feedback;
      this.workbench.feedbackTone = 'good';
      navigator.vibrate?.(12);
    } else {
      this.sound.playWrongNudge();
      this.mistakesInThread++;
      this.workbench.wrongOptionId = optionId;
      this.workbench.feedbackText = opt.feedback;
      this.workbench.feedbackTone = 'nudge';
      if (!this.currentThread.isTutorial) {
        this.trust = Math.max(5, this.trust - 3);
      }
    }
    this.render();
  }

  private handleResponseChoice(comment: CommentData, optionId: string): void {
    const opt = comment.responseOptions?.find((o) => o.id === optionId);
    if (!opt) return;

    if (opt.isCorrect) {
      this.completeCommentTransformation(comment);
    } else {
      this.sound.playWrongNudge();
      this.mistakesInThread++;
      this.workbench.wrongOptionId = optionId;
      this.workbench.feedbackText = opt.feedback;
      this.workbench.feedbackTone = 'nudge';
      if (!this.currentThread.isTutorial) {
        this.trust = Math.max(5, this.trust - 3);
      }
      this.render();
    }
  }

  private completeCommentTransformation(comment: CommentData): void {
    const rt = this.commentStates.get(comment.id);
    if (!rt) return;

    rt.status = 'steelmanned';
    rt.justTransformed = true;

    this.sound.playSteelmanChord();
    this.ambient.burstGold(0.38, 0.52);
    navigator.vibrate?.(18);

    this.score += 120;
    this.trust = Math.min(100, this.trust + 14);
    this.calmTone = Math.min(100, this.calmTone + 18);

    this.workbench = {
      commentId: null,
      step: 1,
      feedbackText: null,
      feedbackTone: 'info',
      wrongTokenId: null,
      wrongOptionId: null,
      selectedSteelmanText: null,
    };

    this.pushToast(`Steelmanned ${comment.author}’s reply! +14% Community Trust`, 'normal');

    // If all currently visible heated comments are resolved, fast-forward any pending wave so player isn't waiting idly!
    const anyVisibleHeated = this.currentThread.comments.some((c) => {
      const st = this.commentStates.get(c.id);
      return st && st.visible && st.status === 'heated';
    });

    if (!anyVisibleHeated && this.currentWave < this.maxWaveInThread) {
      this.waveTimer = Math.min(this.waveTimer, 1.8);
    }

    this.checkThreadCompletion();
    this.render();

    window.setTimeout(() => {
      rt.justTransformed = false;
    }, 1150);
  }

  private deployPin(pinId: string): void {
    if (this.deployedPinIds.has(pinId)) return;
    const pin = this.currentThread.pins.find((p) => p.id === pinId);
    if (!pin) return;

    this.deployedPinIds.add(pinId);
    this.sound.playPinClick();
    this.ambient.burstPin(0.35, 0.25);
    navigator.vibrate?.(12);

    this.score += 75;
    this.trust = Math.min(100, this.trust + pin.trustBoost);
    this.calmTone = Math.min(100, this.calmTone + 10);

    this.pushToast(`Pinned "${pin.source}"! +${pin.trustBoost}% Trust & cooled thread heat.`, 'normal');
    this.checkThreadCompletion();
    this.render();
  }

  private checkThreadCompletion(): void {
    const thread = this.currentThread;
    const allHeatedResolved = thread.comments
      .filter((c) => !c.isOpeningPost)
      .every((c) => this.commentStates.get(c.id)?.status === 'steelmanned');

    if (!allHeatedResolved) return;

    // Ensure trust is at least targetTrust if player resolved everything cleanly
    if (this.trust < thread.targetTrust && this.deployedPinIds.size < thread.pins.length) {
      this.pushToast(
        `All comments steelmanned! Pin a Context Pin to lift Community Trust to ${thread.targetTrust}%!`,
        'normal'
      );
      return;
    }

    // Award completion & badge
    this.trust = Math.max(this.trust, thread.targetTrust);
    this.calmTone = 96;
    this.score += 200;

    if (!this.progress.completedThreadIds.includes(thread.id)) {
      this.progress.completedThreadIds.push(thread.id);
    }
    if (!this.progress.earnedBadges.includes(thread.badgeName)) {
      this.progress.earnedBadges.push(thread.badgeName);
    }
    if (this.score > this.progress.highScore) {
      this.progress.highScore = this.score;
    }
    this.persistProgress();

    this.sound.playBadgeUnlock();
    this.ambient.burstGold(0.5, 0.42);
    this.screen = this.levelIndex === FORUM_THREADS.length - 1 ? 'victory' : 'levelComplete';
  }

  private pushToast(text: string, kind: 'normal' | 'wave'): void {
    const id = this.nextToastId++;
    this.toasts.push({ id, text, kind });
    if (this.toasts.length > 2) {
      this.toasts.shift();
    }
    this.renderToasts();
    window.setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.renderToasts();
    }, 3400);
  }

  private renderToasts(): void {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    container.innerHTML = this.toasts
      .map((t) => `<div class="toast ${t.kind === 'wave' ? 'wave' : ''}">${escapeHtml(t.text)}</div>`)
      .join('');
  }

  // ==================== RENDERING ====================
  private render(): void {
    if (this.screen === 'title') {
      this.appEl.innerHTML = this.glossaryOpen
        ? this.renderGlossaryModal()
        : this.renderTitleScreen();
      this.bindTitleEvents();
      return;
    }

    if (this.activeWizard) {
      this.appEl.innerHTML = this.renderWizardModal(this.activeWizard);
      this.bindGameplayEvents();
      return;
    }
    if (this.glossaryOpen) {
      this.appEl.innerHTML = this.renderGlossaryModal();
      this.bindGameplayEvents();
      return;
    }
    if (this.screen === 'levelComplete') {
      this.appEl.innerHTML = this.renderLevelCompleteModal();
      this.bindGameplayEvents();
      return;
    }
    if (this.screen === 'victory') {
      this.appEl.innerHTML = this.renderVictoryModal();
      this.bindGameplayEvents();
      return;
    }
    if (this.screen === 'gameover') {
      this.appEl.innerHTML = this.renderGameOverModal();
      this.bindGameplayEvents();
      return;
    }

    this.appEl.innerHTML = `
      ${this.renderHudBar()}
      <main class="workspace">
        ${this.renderForumColumn()}
        ${this.renderWorkbenchColumn()}
      </main>
    `;

    this.bindGameplayEvents();
    this.updateLiveHudDom();
  }

  private renderTitleScreen(): string {
    const badgeCount = this.progress.earnedBadges.length;
    const totalBadges = FORUM_THREADS.length;
    const actionVerb = this.coarsePointer ? 'Tap' : 'Click';

    return `
      <section class="title-overlay">
        <div class="title-card">
          <div class="title-hero">
            <div class="title-avatar-wrap">
              <img src="assets/sprites/steward_avatar.png" alt="Community Steward" />
            </div>
            <div class="title-text-col">
              <div class="title-kicker">Digital Citizenship &amp; Constructive Debate</div>
              <h1 class="title-heading">Steelman Steward</h1>
              <p class="title-subtitle">
                Turn heated online flame wars into calm, curiosity-driven dialogue. Practice spotting
                <strong>Strawmen</strong>, building fair <strong>Steelmen</strong>, and anchoring threads with verified
                <strong>Context Pins</strong>.
              </p>
            </div>
          </div>

          <div class="title-pillars">
            <div class="pillar-chip">
              <strong>1. Spot the Strawman</strong>
              <span>${actionVerb} exaggerated phrases that twist someone’s real concern.</span>
            </div>
            <div class="pillar-chip">
              <strong>2. Steelman It</strong>
              <span>State the other side’s strongest, fairest point before replying.</span>
            </div>
            <div class="pillar-chip">
              <strong>3. Raise Trust</strong>
              <span>Pair calm evidence with Context Pins to earn Steelman Badges.</span>
            </div>
          </div>

          <div class="title-actions">
            <div class="title-progress-note">
              <img src="assets/sprites/badge_steelman.png" alt="" />
              <span>
                ${
                  badgeCount > 0
                    ? `<strong>${badgeCount}/${totalBadges}</strong> Steelman Badges earned`
                    : 'Includes a friendly guided tutorial for K–12 &amp; parents'
                }
              </span>
            </div>
            <div class="title-btn-group">
              <button class="btn btn-secondary" id="btn-title-glossary" type="button">Field Guide</button>
              <button class="btn btn-primary" id="btn-start-game" type="button">
                ${badgeCount > 0 && badgeCount < totalBadges ? 'Continue Moderating' : 'Start Moderating'}
              </button>
            </div>
          </div>
        </div>
      </section>
      ${this.glossaryOpen ? this.renderGlossaryModal() : ''}
    `;
  }

  private renderHudBar(): string {
    const thread = this.currentThread;
    const muted = this.sound.isMuted();
    const roundedTrust = Math.round(this.trust);
    const tone = Math.round(this.calmTone);

    return `
      <header class="hud-bar">
        <div class="hud-brand">
          <span class="hud-level-badge">Thread ${thread.levelNumber}/${FORUM_THREADS.length}</span>
          <span class="hud-thread-name">${escapeHtml(thread.title)}</span>
        </div>

        <div class="hud-meters">
          <div class="meter-box" title="Keep Community Trust above ${thread.targetTrust}%">
            <div class="meter-header">
              <span>Community Trust</span>
              <span class="meter-val" id="hud-trust-val">${roundedTrust}%</span>
            </div>
            <div class="meter-track">
              <div class="meter-fill trust ${roundedTrust < 38 ? 'warn' : ''}" id="hud-trust-fill" style="width:${roundedTrust}%"></div>
              <div class="meter-target-marker" style="left:${thread.targetTrust}%" title="Goal: ${thread.targetTrust}%"></div>
            </div>
          </div>

          <div class="thermo-box" title="Calm-Tone Thermometer">
            <div class="thermo-bulb-wrap">
              <div class="thermo-tube">
                <div class="thermo-needle" id="hud-thermo-needle" style="left:${tone}%"></div>
              </div>
            </div>
            <span class="thermo-label" id="hud-thermo-label">${this.getCalmLabel(tone)}</span>
          </div>
        </div>

        <div class="hud-actions">
          <span class="badge-pill" title="Steelman Badges Earned">
            <img src="assets/sprites/badge_steelman.png" alt="" />
            <span>${this.progress.earnedBadges.length}/${FORUM_THREADS.length}</span>
          </span>
          <button class="btn btn-icon" id="btn-glossary" type="button" title="Open Field Guide Glossary">Guide</button>
          <button class="btn btn-icon" id="btn-mute" type="button" aria-label="${muted ? 'Unmute audio' : 'Mute audio'}">
            ${muted ? 'Muted' : 'Sound'}
          </button>
        </div>
      </header>
    `;
  }

  private renderForumColumn(): string {
    const thread = this.currentThread;
    const heatedTotal = thread.comments.filter((c) => !c.isOpeningPost).length;
    const resolved = thread.comments.filter(
      (c) => !c.isOpeningPost && this.commentStates.get(c.id)?.status === 'steelmanned'
    ).length;

    const deployedPins = thread.pins.filter((p) => this.deployedPinIds.has(p.id));
    const hasWaves = thread.waveIntervalSec > 0 && this.currentWave < this.maxWaveInThread;
    const verb = this.coarsePointer ? 'Tap' : 'Click';

    return `
      <section class="forum-col" aria-label="Community Forum Thread">
        <div class="thread-header-card" id="pin-dropzone">
          <div class="thread-topic-row">
            <h1 class="thread-topic-title">${escapeHtml(thread.title)}</h1>
            <div class="thread-status-pills">
              <span class="status-chip progress">${resolved}/${heatedTotal} Steelmanned</span>
              ${
                hasWaves
                  ? `<span class="status-chip wave" id="hud-wave-chip">Wave in ${Math.max(1, Math.ceil(this.waveTimer))}s</span>`
                  : ''
              }
              ${
                deployedPins.length > 0
                  ? `<span class="status-chip cooled">Cooled ×${deployedPins.length}</span>`
                  : ''
              }
            </div>
          </div>
          <p class="thread-prompt-desc">${escapeHtml(thread.subtitle)}</p>
          ${
            deployedPins.length > 0
              ? `<div class="pinned-sources-row">
                  ${deployedPins
                    .map(
                      (p) => `
                        <div class="pinned-source-tag">
                          <img src="assets/sprites/context_pin.png" alt="" />
                          <span><strong>${escapeHtml(p.source)}:</strong> ${escapeHtml(p.summary)}</span>
                        </div>
                      `
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        ${
          thread.pins.length > 0
            ? `<div class="pin-tray">
                <div class="pin-tray-label">
                  <img src="assets/sprites/context_pin.png" alt="" />
                  <span>Context Pins (${verb} or drag to thread):</span>
                </div>
                <div class="pin-cards-row">
                  ${thread.pins.map((p) => this.renderPinButton(p)).join('')}
                </div>
              </div>`
            : ''
        }

        <div class="comments-feed" id="comments-feed">
          ${thread.comments
            .filter((c) => this.commentStates.get(c.id)?.visible)
            .map((c) => this.renderCommentCard(c))
            .join('')}
        </div>
      </section>
    `;
  }

  private renderPinButton(pin: ContextPinData): string {
    const used = this.deployedPinIds.has(pin.id);
    return `
      <button
        class="pin-btn ${used ? 'used' : ''}"
        type="button"
        data-pin-id="${pin.id}"
        draggable="${used ? 'false' : 'true'}"
        ${used ? 'disabled' : ''}
        title="${escapeHtml(pin.summary)}"
      >
        <span>${used ? 'Pinned:' : '+'} ${escapeHtml(pin.title.replace(/^Pin:\s*/, ''))}</span>
      </button>
    `;
  }

  private renderCommentCard(comment: CommentData): string {
    const rt = this.commentStates.get(comment.id);
    const status = rt?.status ?? 'neutral';
    const isSelected = this.workbench.commentId === comment.id;
    const isTutorialFirst =
      this.currentThread.isTutorial &&
      comment.id === 't1-c1' &&
      status === 'heated' &&
      !isSelected;
    const verb = this.coarsePointer ? 'Tap' : 'Click';

    const cardClasses = [
      'comment-card',
      status === 'neutral' ? 'neutral-op' : status,
      isSelected ? 'selected' : '',
      rt?.justTransformed ? 'just-transformed' : '',
      isTutorialFirst ? 'tutorial-pulse' : '',
    ]
      .filter(Boolean)
      .join(' ');

    const badgeHtml =
      status === 'heated'
        ? `<span class="temp-badge heated">Heated Reply</span>`
        : status === 'steelmanned'
        ? `<span class="temp-badge steelmanned">Steelmanned</span>`
        : `<span class="temp-badge neutral">Thread Host</span>`;

    return `
      <article
        class="${cardClasses}"
        data-comment-id="${comment.id}"
        ${status === 'heated' ? 'tabindex="0" role="button"' : ''}
      >
        <div class="comment-top">
          <div class="comment-author-wrap">
            <div class="comment-avatar">
              <img src="assets/sprites/avatar_${comment.avatarIndex}.png" alt="${escapeHtml(comment.author)}" />
            </div>
            <div class="comment-author-meta">
              <span class="comment-author-name">${escapeHtml(comment.author)}</span>
              <span class="comment-author-role">${escapeHtml(comment.role)}</span>
            </div>
          </div>
          ${badgeHtml}
        </div>

        <p class="comment-body">${escapeHtml(comment.rawText)}</p>

        ${
          status === 'heated'
            ? `<div class="comment-action-hint">
                <span>${isSelected ? 'Editing in Steward Workbench...' : `${verb} to Steelman this reply →`}</span>
              </div>`
            : ''
        }

        ${
          status === 'steelmanned'
            ? `<div class="steelmanned-exchange">
                <div class="steelmanned-row">
                  <span class="steelmanned-tag summary">Steelman</span>
                  ${escapeHtml(comment.steelmannedSummary ?? '')}
                </div>
                <div class="steelmanned-row">
                  <span class="steelmanned-tag reply">Calm Reply</span>
                  ${escapeHtml(comment.calmResponse ?? '')}
                </div>
              </div>`
            : ''
        }
      </article>
    `;
  }

  private renderWorkbenchColumn(): string {
    const comment = this.findComment(this.workbench.commentId);
    const mobileOpen = comment ? 'mobile-open' : '';

    if (!comment) {
      const nextHeated = this.currentThread.comments.find((c) => {
        const rt = this.commentStates.get(c.id);
        return rt && rt.visible && rt.status === 'heated';
      });
      const verb = this.coarsePointer ? 'Tap' : 'Click';

      const isTutorialIdle = this.currentThread.isTutorial;

      return `
        <aside class="workbench-col" aria-label="Steward Workbench">
          <div class="workbench-header">
            <div class="workbench-title-group">
              <h2>${isTutorialIdle ? 'Guided Tutorial · Workbench' : 'Steward Workbench'}</h2>
            </div>
          </div>
          <div class="workbench-body">
            <div class="workbench-idle">
              <img src="assets/sprites/steward_avatar.png" alt="Community Steward" />
              <h3>${
                isTutorialIdle && nextHeated
                  ? 'Welcome, Community Steward!'
                  : nextHeated
                  ? 'Pick a Heated Reply'
                  : 'Great Moderation!'
              }</h3>
              <p>
                ${
                  isTutorialIdle && nextHeated
                    ? `A <strong>Strawman</strong> twists someone’s point into an unfair cartoon. <strong>Steelmanning</strong> states their strongest, fairest concern before replying calmly.`
                    : nextHeated
                    ? `${verb} <strong>${escapeHtml(nextHeated.author)}’s</strong> orange-red comment on the left to spot the Strawman and build a calm Steelman response.`
                    : 'All visible replies are calm! Watch for any incoming wave or deploy a Context Pin.'
                }
              </p>
              ${
                nextHeated
                  ? `<button class="btn btn-gold" id="btn-quick-select" data-target-id="${nextHeated.id}" type="button">
                      ${isTutorialIdle ? 'Start: ' : 'Open '}${escapeHtml(nextHeated.author)}’s Reply
                    </button>`
                  : ''
              }
            </div>
          </div>
        </aside>
      `;
    }

    const step = this.workbench.step;

    return `
      <aside class="workbench-col ${mobileOpen}" aria-label="Steward Workbench">
        <div class="workbench-header">
          <div class="workbench-title-group">
            <h2>Steward Workbench</h2>
          </div>
          <button class="btn btn-icon btn-small workbench-close-btn" id="btn-close-workbench" type="button">Close</button>
        </div>

        <div class="step-indicator">
          <div class="step-pill ${step === 1 ? 'active' : 'done'}">1. Spot Strawman</div>
          <div class="step-pill ${step === 2 ? 'active' : step > 2 ? 'done' : ''}">2. Steelman It</div>
          <div class="step-pill ${step === 3 ? 'active' : ''}">3. Calm Reply</div>
        </div>

        <div class="workbench-body">
          ${this.renderWorkbenchStepContent(comment, step)}
        </div>
      </aside>
    `;
  }

  private renderWorkbenchStepContent(comment: CommentData, step: 1 | 2 | 3): string {
    const isGuidedFirst = this.currentThread.isTutorial && comment.id === 't1-c1';
    const verb = this.coarsePointer ? 'Tap' : 'Click';

    const feedbackHtml = this.workbench.feedbackText
      ? `<div class="feedback-banner ${this.workbench.feedbackTone}">${escapeHtml(this.workbench.feedbackText)}</div>`
      : '';

    if (step === 1) {
      return `
        <div class="coach-tip">
          <img src="assets/sprites/steward_avatar.png" alt="" />
          <div>
            <strong>Step 1 — Spot the Strawman:</strong> ${verb} the exaggerated phrase in
            <em>${escapeHtml(comment.author)}’s</em> comment that attacks an unfair cartoon instead of the real issue.
          </div>
        </div>

        <div class="phrase-box">
          ${(comment.tokens ?? [])
            .map((t) => {
              const classes = [
                'phrase-token',
                isGuidedFirst && t.isStrawman ? 'hint-glow' : '',
                this.workbench.wrongTokenId === t.id ? 'wrong-shake' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return `<span class="${classes}" data-token-id="${t.id}" role="button" tabindex="0">${escapeHtml(t.text)}</span> `;
            })
            .join('')}
        </div>

        ${feedbackHtml}
      `;
    }

    if (step === 2) {
      return `
        <div class="coach-tip">
          <img src="assets/sprites/steward_avatar.png" alt="" />
          <div>
            <strong>Step 2 — Steelman It:</strong> Choose the summary that states
            <em>${escapeHtml(comment.author)}’s</em> <u>strongest, fairest</u> real concern.
          </div>
        </div>

        ${feedbackHtml}

        <div class="option-list">
          ${(comment.steelmanOptions ?? [])
            .map(
              (opt, idx) => `
                <button
                  class="option-card ${this.workbench.wrongOptionId === opt.id ? 'wrong' : ''}"
                  type="button"
                  data-steelman-id="${opt.id}"
                >
                  <strong>${idx + 1}.</strong> ${escapeHtml(opt.text)}
                </button>
              `
            )
            .join('')}
        </div>
      `;
    }

    return `
      <div class="coach-tip">
        <img src="assets/sprites/steward_avatar.png" alt="" />
        <div>
          <strong>Step 3 — Calm Evidence-Based Reply:</strong> Now pair your Steelman with a curious, constructive response!
        </div>
      </div>

      ${feedbackHtml}

      <div class="option-list">
        ${(comment.responseOptions ?? [])
          .map(
            (opt, idx) => `
              <button
                class="option-card ${this.workbench.wrongOptionId === opt.id ? 'wrong' : ''}"
                type="button"
                data-response-id="${opt.id}"
              >
                <strong>${idx + 1}.</strong> ${escapeHtml(opt.text)}
              </button>
            `
          )
          .join('')}
      </div>
    `;
  }

  private renderWizardModal(wizard: ConceptWizardData): string {
    const iconSrc =
      wizard.icon === 'pin'
        ? 'assets/sprites/context_pin.png'
        : wizard.icon === 'badge'
        ? 'assets/sprites/badge_steelman.png'
        : 'assets/sprites/steward_avatar.png';

    return `
      <div class="modal-backdrop" id="wizard-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="${iconSrc}" alt="" />
              <h2 id="wizard-title">${escapeHtml(wizard.title)}</h2>
            </div>
          </div>
          <div class="modal-body">
            <p style="margin:0;font-weight:700;color:var(--calm-sage);font-size:15.5px;">${escapeHtml(wizard.subtitle)}</p>
            ${wizard.paragraphs.map((p) => `<p style="margin:0;">${escapeHtml(p)}</p>`).join('')}
            <div style="background:#faf4e6;border:1px solid var(--border-warm);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px;">
              ${wizard.bulletTips.map((b) => `<div style="font-size:14px;">• ${escapeHtml(b)}</div>`).join('')}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" id="btn-dismiss-wizard" type="button">${escapeHtml(wizard.buttonLabel)}</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGlossaryModal(): string {
    return `
      <div class="modal-backdrop" id="glossary-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="glossary-title">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/steward_avatar.png" alt="" />
              <h2 id="glossary-title">Steward Field Guide</h2>
            </div>
            <button class="btn btn-icon btn-small" id="btn-close-glossary" type="button">Close</button>
          </div>
          <div class="modal-body">
            <p style="margin:0;color:var(--ink-secondary);font-size:14px;">
              Plain-language definitions for students, parents, and everyday online conversations:
            </p>
            ${GLOSSARY_ENTRIES.map(
              (entry) => `
                <div class="glossary-item">
                  <h4>${escapeHtml(entry.term)}</h4>
                  <p>${escapeHtml(entry.plainDef)}</p>
                  <div class="glossary-example">${escapeHtml(entry.example)}</div>
                </div>
              `
            ).join('')}
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" id="btn-close-glossary-bottom" type="button">Back to Forum</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderLevelCompleteModal(): string {
    const thread = this.currentThread;
    return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/badge_steelman.png" alt="" />
              <h2>Thread Calmed!</h2>
            </div>
          </div>
          <div class="modal-body">
            <div class="badge-showcase">
              <img src="assets/sprites/badge_steelman.png" alt="Steelman Badge" />
              <h3 style="margin:0;font-family:var(--font-display);font-size:24px;">Badge Unlocked: ${escapeHtml(thread.badgeName)}</h3>
              <p style="margin:0;color:var(--ink-secondary);">${escapeHtml(thread.badgeDesc)}</p>
            </div>

            <div class="summary-stats">
              <div class="stat-tile">
                <span class="stat-num">${Math.round(this.trust)}%</span>
                <span class="stat-lbl">Community Trust</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.score}</span>
                <span class="stat-lbl">Steward Score</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.progress.earnedBadges.length}/${FORUM_THREADS.length}</span>
                <span class="stat-lbl">Badges Earned</span>
              </div>
            </div>

            <div class="feedback-banner good">
              <strong>Real-World Takeaway:</strong> ${escapeHtml(thread.skillTakeaway)}
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="btn-replay-level" type="button">Replay Thread</button>
            <button class="btn btn-primary" id="btn-next-level" type="button">Next Forum Thread →</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderVictoryModal(): string {
    const thread = this.currentThread;
    return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/badge_steelman.png" alt="" />
              <h2>Community Steward Champion!</h2>
            </div>
          </div>
          <div class="modal-body">
            <div class="badge-showcase">
              <img src="assets/sprites/badge_steelman.png" alt="Master Steelman Badge" />
              <h3 style="margin:0;font-family:var(--font-display);font-size:24px;">All ${FORUM_THREADS.length} Forum Threads Mastered!</h3>
              <p style="margin:0;color:var(--ink-secondary);">
                You earned the <strong>${escapeHtml(thread.badgeName)}</strong> badge and turned four heated neighborhood debates into respectful, solution-focused dialogue.
              </p>
            </div>

            <div class="summary-stats">
              <div class="stat-tile">
                <span class="stat-num">${Math.round(this.trust)}%</span>
                <span class="stat-lbl">Final Trust</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.score}</span>
                <span class="stat-lbl">Total Score</span>
              </div>
              <div class="stat-tile">
                <span class="stat-num">${this.progress.earnedBadges.length}/${FORUM_THREADS.length}</span>
                <span class="stat-lbl">Badges</span>
              </div>
            </div>

            <div class="feedback-banner good">
              <strong>Take It Offline:</strong> Next time you see a heated comment thread—at school, at home, or online—try asking: <em>“What is the strongest, fairest worry behind what they’re saying?”</em>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="btn-back-title" type="button">Title Screen</button>
            <button class="btn btn-primary" id="btn-play-again" type="button">Play Again</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGameOverModal(): string {
    return `
      <div class="modal-backdrop">
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div class="modal-header-title">
              <img src="assets/sprites/steward_avatar.png" alt="" />
              <h2>Thread Locked — Let’s Try Again</h2>
            </div>
          </div>
          <div class="modal-body">
            <p style="margin:0;">
              Community Trust dropped to 0% because heated comments piled up faster than they were calmed. That happens in real online forums too!
            </p>
            <div class="feedback-banner info">
              <strong>Steward Tip:</strong> Deploy your teal <strong>Context Pins</strong> right away at the start of the thread—they boost Trust immediately and slow down Escalation Waves!
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" id="btn-back-title" type="button">Title Screen</button>
            <button class="btn btn-primary" id="btn-retry-level" type="button">Try Thread Again</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==================== EVENT BINDING ====================
  private bindTitleEvents(): void {
    document.getElementById('btn-start-game')?.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      this.sound.playUiClick();
      const nextUnfinished = FORUM_THREADS.findIndex(
        (t) => !this.progress.completedThreadIds.includes(t.id)
      );
      this.startLevel(nextUnfinished >= 0 ? nextUnfinished : 0, true);
    });

    document.getElementById('btn-title-glossary')?.addEventListener('click', () => {
      void this.sound.unlockAndStartBgm();
      this.sound.playUiClick();
      this.glossaryOpen = true;
      this.render();
    });

    this.bindModalCloseEvents();
  }

  private bindGameplayEvents(): void {
    document.getElementById('btn-glossary')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.glossaryOpen = true;
      this.render();
    });

    document.getElementById('btn-mute')?.addEventListener('click', () => {
      this.sound.toggleMute();
      this.render();
    });

    document.getElementById('btn-quick-select')?.addEventListener('click', (e) => {
      const targetId = (e.currentTarget as HTMLElement).dataset.targetId;
      if (targetId) this.selectComment(targetId);
    });

    document.getElementById('btn-close-workbench')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.workbench.commentId = null;
      this.render();
    });

    // Clickable heated comment cards
    this.appEl.querySelectorAll<HTMLElement>('.comment-card.heated').forEach((el) => {
      const id = el.dataset.commentId;
      if (!id) return;
      el.addEventListener('click', () => this.selectComment(id));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.selectComment(id);
        }
      });
    });

    // Context Pin buttons (click + drag-and-drop)
    this.appEl.querySelectorAll<HTMLButtonElement>('.pin-btn:not(.used)').forEach((btn) => {
      const pinId = btn.dataset.pinId;
      if (!pinId) return;
      btn.addEventListener('click', () => this.deployPin(pinId));
      btn.addEventListener('dragstart', (e) => {
        e.dataTransfer?.setData('text/plain', pinId);
      });
    });

    const dropzone = document.getElementById('pin-dropzone');
    if (dropzone) {
      dropzone.addEventListener('dragover', (e) => {
        e.preventDefault();
      });
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        const pinId = e.dataTransfer?.getData('text/plain');
        if (pinId) this.deployPin(pinId);
      });
    }

    // Workbench Step 1 tokens
    const activeComment = this.findComment(this.workbench.commentId);
    if (activeComment) {
      this.appEl.querySelectorAll<HTMLElement>('[data-token-id]').forEach((el) => {
        const tokenId = el.dataset.tokenId;
        if (!tokenId) return;
        el.addEventListener('click', () => this.handleTokenClick(activeComment, tokenId));
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.handleTokenClick(activeComment, tokenId);
          }
        });
      });

      this.appEl.querySelectorAll<HTMLButtonElement>('[data-steelman-id]').forEach((btn) => {
        const optId = btn.dataset.steelmanId;
        if (!optId) return;
        btn.addEventListener('click', () => this.handleSteelmanChoice(activeComment, optId));
      });

      this.appEl.querySelectorAll<HTMLButtonElement>('[data-response-id]').forEach((btn) => {
        const optId = btn.dataset.responseId;
        if (!optId) return;
        btn.addEventListener('click', () => this.handleResponseChoice(activeComment, optId));
      });
    }

    // End-screen / Wizard / Glossary modal buttons
    document.getElementById('btn-dismiss-wizard')?.addEventListener('click', () => {
      this.dismissWizard();
    });

    document.getElementById('btn-next-level')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.startLevel(this.levelIndex + 1, true);
    });

    document.getElementById('btn-replay-level')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.startLevel(this.levelIndex, false);
    });

    document.getElementById('btn-retry-level')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.startLevel(this.levelIndex, false);
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.score = 0;
      this.startLevel(0, false);
    });

    document.getElementById('btn-back-title')?.addEventListener('click', () => {
      this.sound.playUiClick();
      this.screen = 'title';
      this.render();
    });

    this.bindModalCloseEvents();
  }

  private bindModalCloseEvents(): void {
    const closeGlossary = () => {
      this.glossaryOpen = false;
      this.sound.playUiClick();
      this.render();
    };
    document.getElementById('btn-close-glossary')?.addEventListener('click', closeGlossary);
    document.getElementById('btn-close-glossary-bottom')?.addEventListener('click', closeGlossary);
    document.getElementById('glossary-backdrop')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) closeGlossary();
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new SteelmanStewardGame();
});
