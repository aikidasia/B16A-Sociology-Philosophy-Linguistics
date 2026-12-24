import { GLOSSARY_ENTRIES, LEVEL_META } from '../data/experiments';
import { getSave } from '../storage';
import type { BriefingSpec, LevelId, LevelStats, MythTrialSpec } from '../types';

export interface OverlayCallbacks {
  onStartClicked: () => void;
  onSelectLevel: (levelId: LevelId) => void;
  onToggleMute: () => boolean;
  onBriefingDismissed: () => void;
  onTutorialSkip: () => void;
  onTutorialNext: () => void;
  onMythAnswered: (choice: 'myth' | 'nudge') => void;
  onMythContinue: () => void;
  onModalPause: (paused: boolean) => void;
  onReplayTutorial: () => void;
  onBackToTitle: () => void;
}

export class OverlayManager {
  private titleEl = document.getElementById('title-screen') as HTMLDivElement;
  private hudBarEl = document.getElementById('hud-bar') as HTMLDivElement;
  private missionStripEl = document.getElementById('mission-strip') as HTMLDivElement;
  private missionTextEl = document.getElementById('mission-text') as HTMLDivElement;
  private controlHintEl = document.getElementById('control-hint') as HTMLDivElement;

  private hudLevelLabel = document.getElementById('hud-level-label') as HTMLSpanElement;
  private hudTrialVal = document.getElementById('hud-trial-val') as HTMLSpanElement;
  private hudScoreVal = document.getElementById('hud-score-val') as HTMLSpanElement;
  private hudStreakVal = document.getElementById('hud-streak-val') as HTMLSpanElement;
  private hudTimeVal = document.getElementById('hud-time-val') as HTMLSpanElement;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnTitleLevels = document.getElementById('btn-title-levels') as HTMLButtonElement;
  private btnTitleMute = document.getElementById('btn-title-mute') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnLevels = document.getElementById('btn-levels') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private tutorialBannerEl = document.getElementById('tutorial-banner') as HTMLDivElement;
  private tutStepLabel = document.getElementById('tut-step-label') as HTMLSpanElement;
  private tutText = document.getElementById('tut-text') as HTMLParagraphElement;
  private tutActionHint = document.getElementById('tut-action-hint') as HTMLSpanElement;
  private btnTutSkip = document.getElementById('btn-tut-skip') as HTMLButtonElement;
  private btnTutNext = document.getElementById('btn-tut-next') as HTMLButtonElement;

  private modalBackdrop = document.getElementById('modal-backdrop') as HTMLDivElement;
  private modalContent = document.getElementById('modal-content') as HTMLDivElement;

  private callbacks: OverlayCallbacks;
  private isCoarsePointer = false;
  private modalMode: 'none' | 'briefing' | 'myth' | 'report' | 'glossary' | 'levels' = 'none';

  constructor(callbacks: OverlayCallbacks) {
    this.callbacks = callbacks;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);

    this.updateControlHint();

    this.btnStart.addEventListener('click', () => this.callbacks.onStartClicked());
    this.btnTitleLevels.addEventListener('click', () => this.showLevelSelect(true));
    this.btnTitleMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.syncMuteButtons(muted);
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.syncMuteButtons(muted);
    });

    this.btnGlossary.addEventListener('click', () => this.showGlossaryModal());
    this.btnLevels.addEventListener('click', () => this.showLevelSelect(false));

    this.btnTutSkip.addEventListener('click', () => this.callbacks.onTutorialSkip());
    this.btnTutNext.addEventListener('click', () => this.callbacks.onTutorialNext());

    // Keyboard shortcut to start from title or confirm briefing
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        if (!this.titleEl.classList.contains('hidden') && this.modalMode === 'none') {
          e.preventDefault();
          this.callbacks.onStartClicked();
        } else if (this.modalMode === 'briefing') {
          e.preventDefault();
          this.hideModal();
          this.callbacks.onBriefingDismissed();
        }
      }
    });
  }

  private updateControlHint(): void {
    this.controlHintEl.textContent = this.isCoarsePointer
      ? 'Tap the matching wedge on the radar!'
      : 'Click a wedge or press W / A / S / D • Arrow Keys';
  }

  syncMuteButtons(muted: boolean): void {
    this.btnTitleMute.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
    this.btnMute.textContent = muted ? 'Muted' : 'Sound';
  }

  showTitle(): void {
    this.hideModal();
    this.tutorialBannerEl.classList.add('hidden');
    this.hudBarEl.classList.add('hidden');
    this.missionStripEl.classList.add('hidden');
    this.controlHintEl.classList.add('hidden');
    this.titleEl.classList.remove('hidden');
  }

  showGameplayHud(showControlHint = true): void {
    this.titleEl.classList.add('hidden');
    this.hudBarEl.classList.remove('hidden');
    this.missionStripEl.classList.remove('hidden');
    if (showControlHint) {
      this.controlHintEl.classList.remove('hidden');
    } else {
      this.controlHintEl.classList.add('hidden');
    }
  }

  updateHud(opts: {
    levelLabel: string;
    trialIndex: number;
    totalTrials: number;
    score: number;
    streak: number;
    multiplier: number;
    timeRemainingSec: number;
    missionText: string;
  }): void {
    this.hudLevelLabel.textContent = opts.levelLabel;
    this.hudTrialVal.textContent = `${Math.min(opts.trialIndex + 1, opts.totalTrials)}/${opts.totalTrials}`;
    this.hudScoreVal.textContent = String(Math.round(opts.score));
    this.hudStreakVal.textContent = opts.streak > 0 ? `x${opts.multiplier} (${opts.streak})` : 'x1';
    const secs = Math.max(0, Math.ceil(opts.timeRemainingSec));
    this.hudTimeVal.textContent = `${secs}s`;
    this.hudTimeVal.className = secs <= 10 ? 'hud-value coral' : 'hud-value';
    this.missionTextEl.textContent = opts.missionText;
  }

  showTutorialBanner(opts: {
    stepLabel: string;
    text: string;
    actionHint: string;
    showNextBtn: boolean;
    nextLabel?: string;
  }): void {
    this.titleEl.classList.add('hidden');
    this.hudBarEl.classList.remove('hidden');
    this.missionStripEl.classList.add('hidden');
    this.controlHintEl.classList.add('hidden');
    this.tutorialBannerEl.classList.remove('hidden');
    this.tutStepLabel.textContent = opts.stepLabel;
    this.tutText.textContent = opts.text;
    this.tutActionHint.textContent = opts.actionHint;
    if (opts.showNextBtn) {
      this.btnTutNext.classList.remove('hidden');
      this.btnTutNext.textContent = opts.nextLabel ?? 'NEXT';
    } else {
      this.btnTutNext.classList.add('hidden');
    }
  }

  hideTutorialBanner(): void {
    this.tutorialBannerEl.classList.add('hidden');
  }

  showBriefing(spec: BriefingSpec): void {
    this.modalMode = 'briefing';
    this.modalContent.innerHTML = `
      <div class="modal-tag">${spec.tag}</div>
      <h2 class="modal-title">${spec.title}</h2>
      <p class="modal-body">${spec.body}</p>
      <div class="glossary-box">
        <div class="glossary-term">${spec.glossaryTerm}</div>
        <p class="glossary-def">${spec.glossaryDef}</p>
      </div>
      <div class="realworld-box">
        <strong>Real-World Science:</strong> ${spec.realWorld}
      </div>
      <div class="btn-row">
        <button class="btn-primary" id="btn-briefing-go">${spec.buttonLabel}</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    const goBtn = document.getElementById('btn-briefing-go') as HTMLButtonElement;
    goBtn.addEventListener('click', () => {
      this.hideModal();
      this.callbacks.onBriefingDismissed();
    });
  }

  showMythTrial(spec: MythTrialSpec): void {
    this.modalMode = 'myth';
    this.modalContent.innerHTML = `
      <div class="modal-tag">MYTH VS. GENTLE NUDGE • REALITY CHECK</div>
      <h2 class="modal-title">Test This Linguistic Claim!</h2>
      <p class="modal-body" style="font-size:16px;color:#ffffff;">${spec.statement}</p>
      <div class="myth-btn-grid" id="myth-choices">
        <button class="myth-choice myth" id="btn-myth-choice">MYTH<br><span style="font-size:12px;opacity:0.9;">Exaggerated "Mind Trap"</span></button>
        <button class="myth-choice nudge" id="btn-nudge-choice">REAL NUDGE<br><span style="font-size:12px;opacity:0.9;">Subtle Attention Boost</span></button>
      </div>
      <div id="myth-feedback-slot"></div>
    `;
    this.modalBackdrop.classList.remove('hidden');

    const handlePick = (choice: 'myth' | 'nudge') => {
      const choicesEl = document.getElementById('myth-choices');
      if (choicesEl) {
        choicesEl.querySelectorAll('button').forEach((b) => {
          (b as HTMLButtonElement).disabled = true;
          (b as HTMLButtonElement).style.opacity = '0.55';
        });
      }
      this.callbacks.onMythAnswered(choice);
      const isRight = choice === spec.correctAnswer;
      const slot = document.getElementById('myth-feedback-slot');
      if (slot) {
        slot.innerHTML = `
          <div class="myth-feedback ${isRight ? 'ok' : 'bad'}">
            <strong>${isRight ? 'Spot On!' : 'Good Guess — Here Is the Science:'}</strong> ${spec.explanation}
            <div style="margin-top:6px;color:#ffd166;"><strong>Takeaway:</strong> ${spec.realWorldTip}</div>
          </div>
          <div class="btn-row" style="margin-top:14px;">
            <button class="btn-primary" id="btn-myth-next">CONTINUE EXPERIMENT</button>
          </div>
        `;
        const nextBtn = document.getElementById('btn-myth-next') as HTMLButtonElement;
        nextBtn.addEventListener('click', () => {
          this.hideModal();
          this.callbacks.onMythContinue();
        });
      }
    };

    (document.getElementById('btn-myth-choice') as HTMLButtonElement).addEventListener('click', () =>
      handlePick('myth')
    );
    (document.getElementById('btn-nudge-choice') as HTMLButtonElement).addEventListener('click', () =>
      handlePick('nudge')
    );
  }

  showLabReport(stats: LevelStats, timedOut: boolean): void {
    this.modalMode = 'report';
    const accuracy = stats.totalCount > 0 ? Math.round((stats.correctCount / stats.totalCount) * 100) : 0;
    const avgMs = Math.round(stats.avgReactionMs);
    const passed = !timedOut && accuracy >= 50;
    const nextLevel: LevelId | null = stats.levelId === 1 ? 2 : stats.levelId === 2 ? 3 : null;

    let comparisonHtml = '';
    if (stats.levelId === 1) {
      const coreMs = Math.round(stats.colorCoreAvgMs || avgMs);
      const edgeMs = Math.round(stats.colorBoundaryAvgMs || avgMs);
      const maxVal = Math.max(coreMs, edgeMs, 1500);
      comparisonHtml = `
        <div class="bar-chart">
          <div>
            <div class="bar-row-label"><span>Core Color-Wheel Hues</span><span>${coreMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((coreMs / maxVal) * 100))}%;background:#2ee59d;"></div></div>
          </div>
          <div>
            <div class="bar-row-label"><span>Boundary-Edge Blues (Goluboy / Siniy)</span><span>${edgeMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((edgeMs / maxVal) * 100))}%;background:#38e2ff;"></div></div>
          </div>
        </div>
        <div class="realworld-box">
          <strong>Lab Finding:</strong> Both English and Russian speakers see light blue and dark blue clearly—no one is trapped! Having separate words like <em>goluboy</em> and <em>siniy</em> just gives a small millisecond speed nudge right at the border.
        </div>
      `;
    } else if (stats.levelId === 2) {
      const stdMs = Math.round(stats.compassStandardAvgMs || avgMs);
      const menMs = Math.round(stats.compassMentalAvgMs || avgMs);
      const maxVal = Math.max(stdMs, menMs, 1800);
      comparisonHtml = `
        <div class="bar-chart">
          <div>
            <div class="bar-row-label"><span>Full Labeled Compass (N/E/S/W)</span><span>${stdMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((stdMs / maxVal) * 100))}%;background:#ffd166;"></div></div>
          </div>
          <div>
            <div class="bar-row-label"><span>Mental Compass Mode (North Anchor Only)</span><span>${menMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((menMs / maxVal) * 100))}%;background:#ff6b7a;"></div></div>
          </div>
        </div>
        <div class="realworld-box">
          <strong>Lab Finding:</strong> When you rotated the room, tracking True North took extra focus at first—just as English speakers experience! Daily practice in languages like Guugu Yimithirr turns that mental compass into an effortless habit.
        </div>
      `;
    } else {
      const colorMs = Math.round(stats.colorBoundaryAvgMs || stats.colorCoreAvgMs || avgMs);
      const compMs = Math.round(stats.compassMentalAvgMs || stats.compassStandardAvgMs || avgMs);
      const maxVal = Math.max(colorMs, compMs, 1800);
      comparisonHtml = `
        <div class="bar-chart">
          <div>
            <div class="bar-row-label"><span>Color Boundary Reaction Speed</span><span>${colorMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((colorMs / maxVal) * 100))}%;background:#38e2ff;"></div></div>
          </div>
          <div>
            <div class="bar-row-label"><span>Cardinal Compass Reaction Speed</span><span>${compMs} ms avg</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.min(100, Math.round((compMs / maxVal) * 100))}%;background:#ffd166;"></div></div>
          </div>
        </div>
        <div class="realworld-box">
          <strong>Final Scientific Verdict (Myth vs. Nudge):</strong>
          You got <strong>${stats.mythCorrect}/${stats.mythTotal}</strong> Reality Checks right!
          Language does <strong>NOT</strong> trap your mind—but vocabulary and daily speaking habits measurably <strong>nudge</strong> your attention and reaction speed.
        </div>
      `;
    }

    const title = timedOut
      ? 'Time Up! Partial Lab Readout'
      : stats.levelId === 3
      ? 'Complete Psycholinguistics Lab Report'
      : `${LEVEL_META[stats.levelId].name} Complete!`;

    this.modalContent.innerHTML = `
      <div class="modal-tag">${timedOut ? 'EXPERIMENT PAUSED • CLOCK EXPIRED' : 'EXPERIMENT RESULTS READOUT'}</div>
      <h2 class="modal-title">${title}</h2>
      <div class="stats-grid">
        <div class="stat-tile"><div class="k">Lab Score</div><div class="v" style="color:#ffd166;">${Math.round(stats.score)}</div></div>
        <div class="stat-tile"><div class="k">Accuracy</div><div class="v" style="color:#2ee59d;">${accuracy}%</div></div>
        <div class="stat-tile"><div class="k">Avg Speed</div><div class="v">${avgMs} ms</div></div>
        <div class="stat-tile"><div class="k">Best Streak</div><div class="v" style="color:#a78bfa;">${stats.maxStreak}</div></div>
      </div>
      ${comparisonHtml}
      <div class="btn-row">
        ${
          passed && nextLevel
            ? `<button class="btn-primary" id="btn-report-next">UNLOCK LAB ${nextLevel}</button>`
            : ''
        }
        <button class="${passed && nextLevel ? 'btn-secondary' : 'btn-primary'}" id="btn-report-retry">RETRY LAB ${stats.levelId}</button>
        <button class="btn-secondary" id="btn-report-levels">ALL LABS</button>
        <button class="btn-secondary" id="btn-report-title">TITLE</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');

    const nextBtn = document.getElementById('btn-report-next');
    if (nextBtn && nextLevel) {
      nextBtn.addEventListener('click', () => {
        this.hideModal();
        this.callbacks.onSelectLevel(nextLevel);
      });
    }
    (document.getElementById('btn-report-retry') as HTMLButtonElement).addEventListener('click', () => {
      this.hideModal();
      this.callbacks.onSelectLevel(stats.levelId);
    });
    (document.getElementById('btn-report-levels') as HTMLButtonElement).addEventListener('click', () => {
      this.showLevelSelect(false);
    });
    (document.getElementById('btn-report-title') as HTMLButtonElement).addEventListener('click', () => {
      this.hideModal();
      this.callbacks.onBackToTitle();
    });
  }

  showGlossaryModal(): void {
    this.modalMode = 'glossary';
    this.callbacks.onModalPause(true);
    const items = GLOSSARY_ENTRIES.map(
      (g) => `
      <div class="glossary-box" style="margin-bottom:10px;">
        <div class="glossary-term">${g.term}</div>
        <p class="glossary-def">${g.def}</p>
      </div>
    `
    ).join('');

    this.modalContent.innerHTML = `
      <div class="modal-tag">PLAIN-LANGUAGE GLOSSARY</div>
      <h2 class="modal-title">Key Science Terms</h2>
      ${items}
      <div class="btn-row">
        <button class="btn-primary" id="btn-glossary-close">BACK TO LAB</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');
    (document.getElementById('btn-glossary-close') as HTMLButtonElement).addEventListener('click', () => {
      this.hideModal();
      this.callbacks.onModalPause(false);
    });
  }

  showLevelSelect(fromTitle: boolean): void {
    this.modalMode = 'levels';
    if (!fromTitle) {
      this.callbacks.onModalPause(true);
    }
    const save = getSave();
    const levels: LevelId[] = [1, 2, 3];
    const listHtml = levels
      .map((id) => {
        const meta = LEVEL_META[id];
        const unlocked = id <= save.unlockedLevel;
        const best = save.bestLevelScores[String(id)] ?? 0;
        return `
          <button class="level-item" data-level="${id}" ${unlocked ? '' : 'disabled'}>
            <div>
              <h4>${meta.name} ${unlocked ? '' : '(Locked)'}</h4>
              <p>${meta.subtitle}</p>
            </div>
            <div style="text-align:right;flex-shrink:0;">
              <div class="hud-label">${unlocked ? 'BEST' : 'LOCKED'}</div>
              <div class="hud-value gold" style="font-size:15px;">${unlocked ? best : '--'}</div>
            </div>
          </button>
        `;
      })
      .join('');

    this.modalContent.innerHTML = `
      <div class="modal-tag">EXPERIMENT DIRECTORY</div>
      <h2 class="modal-title">Choose Your Lab</h2>
      <p class="modal-body" style="margin-bottom:12px;">
        Complete each experiment to unlock the next, or replay the interactive tutorial anytime.
        ${save.highScore > 0 ? `<br><strong style="color:#ffd166;">Lifetime Best Score: ${save.highScore}</strong>` : ''}
      </p>
      <div class="level-list">${listHtml}</div>
      <div class="btn-row">
        <button class="btn-secondary" id="btn-lvl-tut">REPLAY TUTORIAL</button>
        <button class="btn-primary" id="btn-lvl-close">CLOSE</button>
      </div>
    `;
    this.modalBackdrop.classList.remove('hidden');

    this.modalContent.querySelectorAll<HTMLButtonElement>('.level-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.level) as LevelId;
        this.hideModal();
        this.callbacks.onSelectLevel(id);
      });
    });

    (document.getElementById('btn-lvl-tut') as HTMLButtonElement).addEventListener('click', () => {
      this.hideModal();
      this.callbacks.onReplayTutorial();
    });

    (document.getElementById('btn-lvl-close') as HTMLButtonElement).addEventListener('click', () => {
      this.hideModal();
      if (!fromTitle) {
        this.callbacks.onModalPause(false);
      }
    });
  }

  hideModal(): void {
    this.modalMode = 'none';
    this.modalBackdrop.classList.add('hidden');
  }
}
