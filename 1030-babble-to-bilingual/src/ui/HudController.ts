import EventEmitter from 'eventemitter3';
import {
  ALL_MILESTONES,
  EXPOSURE_ACTIVITIES,
  isBalanceInSweetSpot,
  MILESTONE_BY_ID,
  PHASES,
} from '../data/curriculum';
import {
  ExposureActivity,
  FieldLogEntry,
  GameSaveData,
  PhaseDefinition,
  PhaseId,
  SpeechMilestone,
} from '../types';
import { GameAudio } from '../audio';

const TUTORIAL_STEPS = [
  {
    tag: 'Welcome, Psycholinguist! (1/3)',
    title: 'Follow Maya from 6 Months to 6 Years',
    body: 'Scroll or drag across this cozy bilingual home to watch Maya grow through 4 real-world language stages—from infant babbling to fluent bilingual executive control!',
    tip: 'Use the timeline buttons, drag the room, or press Left/Right arrow keys to pan.',
  },
  {
    tag: 'Pop & Analyze Speech Bubbles (2/3)',
    title: 'Spot Emergent Grammar Rules',
    body: 'Tap any floating sound-wave speech bubble to inspect what Maya said—like "I goed to the park!" Match each utterance to its linguistic rule to earn Insight Points and unlock Home Tips.',
    tip: 'Don’t worry about mistakes: you’ll get a friendly hint so you can learn every concept!',
  },
  {
    tag: 'Balance Two Languages (3/3)',
    title: 'Unlock Bilingual Executive Control',
    body: 'Watch the Dual-Language Exposure bar at the top. Use Storytime (EN), Cuento (ES), Bilingual Song, and Family Dinner at the bottom to keep EN & ES in the green Sweet Spot (40%–60%) for a +50% Insight Bonus!',
    tip: 'Ready? Let’s meet 9-month-old Maya in Phase 1!',
  },
];

export class HudController {
  private readonly bus: EventEmitter;
  private readonly audio: GameAudio;

  private titleOverlay: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnContinue: HTMLButtonElement;
  private titleBestScore: HTMLElement;
  private uiRoot: HTMLElement;
  private phasePillsEl: HTMLElement;
  private enPctEl: HTMLElement;
  private esPctEl: HTMLElement;
  private exposureStatusEl: HTMLElement;
  private exposureMarkerEl: HTMLElement;
  private hudScoreEl: HTMLElement;
  private hudMilestonesEl: HTMLElement;
  private logBadgeEl: HTMLElement;
  private btnFieldLog: HTMLButtonElement;
  private btnHelp: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private toastEl: HTMLElement;
  private modalBackdrop: HTMLElement;
  private modalCard: HTMLElement;

  private toastTimer?: number;
  private activeModalType: 'none' | 'tutorial' | 'wizard' | 'milestone' | 'log' | 'summary' = 'none';
  private tutorialIndex = 0;
  private gameplayVisible = false;

  constructor(bus: EventEmitter, audio: GameAudio) {
    this.bus = bus;
    this.audio = audio;

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
    this.titleBestScore = document.getElementById('title-best-score')!;
    this.uiRoot = document.getElementById('ui-root')!;
    this.phasePillsEl = document.getElementById('phase-pills')!;
    this.enPctEl = document.getElementById('en-pct')!;
    this.esPctEl = document.getElementById('es-pct')!;
    this.exposureStatusEl = document.getElementById('exposure-status')!;
    this.exposureMarkerEl = document.getElementById('exposure-marker')!;
    this.hudScoreEl = document.getElementById('hud-score')!;
    this.hudMilestonesEl = document.getElementById('hud-milestones')!;
    this.logBadgeEl = document.getElementById('log-badge')!;
    this.btnFieldLog = document.getElementById('btn-field-log') as HTMLButtonElement;
    this.btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.toastEl = document.getElementById('toast-banner')!;
    this.modalBackdrop = document.getElementById('modal-backdrop')!;
    this.modalCard = document.getElementById('modal-card')!;

    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playFlip();
      this.bus.emit('ui:start-new');
    });

    this.btnContinue.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playFlip();
      this.bus.emit('ui:continue');
    });

    this.btnFieldLog.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playFlip();
      this.bus.emit('ui:open-log');
    });

    this.btnHelp.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playFlip();
      this.showTutorial(0);
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    document.querySelectorAll<HTMLButtonElement>('[data-activity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        const id = btn.dataset.activity as ExposureActivity['id'];
        this.bus.emit('ui:activity', id);
      });
    });

    document.getElementById('btn-pan-left')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.bus.emit('ui:pan', -340);
    });

    document.getElementById('btn-pan-right')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.bus.emit('ui:pan', 340);
    });

    // Keyboard support for modals & shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.activeModalType !== 'none') {
        if (e.key === 'Escape' && (this.activeModalType === 'log' || this.activeModalType === 'milestone')) {
          this.closeModal();
        } else if ((e.key === 'Enter' || e.key === ' ') && this.activeModalType === 'tutorial') {
          e.preventDefault();
          const nextBtn = this.modalCard.querySelector<HTMLButtonElement>('[data-primary-action]');
          nextBtn?.click();
        } else if ((e.key === 'Enter' || e.key === ' ') && this.activeModalType === 'wizard') {
          e.preventDefault();
          this.closeModal();
        }
      }
    });
  }

  public updateTitleScreen(hasSave: boolean, highScore: number): void {
    this.btnContinue.classList.toggle('hidden', !hasSave);
    if (highScore > 0) {
      this.titleBestScore.textContent = `Best Psycholinguist Insight: ${highScore}`;
      this.titleBestScore.classList.remove('hidden');
    } else {
      this.titleBestScore.classList.add('hidden');
    }
  }

  public showTitle(): void {
    this.gameplayVisible = false;
    this.closeModal(true);
    this.titleOverlay.classList.remove('hidden');
    this.uiRoot.classList.add('hidden');
  }

  public showGameplay(): void {
    this.gameplayVisible = true;
    this.titleOverlay.classList.add('hidden');
    if (this.activeModalType === 'none') {
      this.uiRoot.classList.remove('hidden');
    }
    this.btnMute.textContent = this.audio.isMuted() ? '🔇' : '🔊';
  }

  private openModalBackdrop(): void {
    this.uiRoot.classList.add('hidden');
    this.modalBackdrop.classList.remove('hidden');
    this.bus.emit('ui:modal-opened');
  }

  public renderHud(save: GameSaveData, viewedPhase: PhaseId): void {
    // Phase pills
    this.phasePillsEl.innerHTML = '';
    for (const p of PHASES) {
      const btn = document.createElement('button');
      const phaseDone = p.milestones.every((m) => save.completedMilestones.includes(m.id));
      const locked = p.id > save.unlockedPhase;
      btn.className = 'phase-pill';
      if (phaseDone) btn.classList.add('done');
      else if (p.id === viewedPhase) btn.classList.add('active');
      if (locked) btn.classList.add('locked');
      btn.textContent = phaseDone ? `✓ ${p.shortAge}` : p.shortAge;
      btn.title = `${p.title} (${p.shortAge})`;
      btn.disabled = locked;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playFlip();
        this.bus.emit('ui:focus-phase', p.id);
      });
      this.phasePillsEl.appendChild(btn);
    }

    // Dual-Language Exposure meter
    const esPct = Math.round(save.exposureBalance);
    const enPct = 100 - esPct;
    const balanced = isBalanceInSweetSpot(save.exposureBalance);

    this.enPctEl.textContent = `${enPct}%`;
    this.esPctEl.textContent = `${esPct}%`;
    this.exposureMarkerEl.style.left = `${esPct}%`;

    if (balanced) {
      this.exposureStatusEl.textContent = 'Sweet Spot +50%';
      this.exposureStatusEl.className = 'exposure-status balanced';
    } else if (enPct > 60) {
      this.exposureStatusEl.textContent = 'Add Español!';
      this.exposureStatusEl.className = 'exposure-status drifting';
    } else {
      this.exposureStatusEl.textContent = 'Add English!';
      this.exposureStatusEl.className = 'exposure-status drifting';
    }

    this.hudScoreEl.textContent = String(save.score);
    this.hudMilestonesEl.textContent = `${save.completedMilestones.length}/${ALL_MILESTONES.length}`;
    this.logBadgeEl.textContent = String(save.completedMilestones.length);
  }

  public showToast(message: string, durationMs = 2800): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, durationMs);
  }

  public isModalOpen(): boolean {
    return this.activeModalType !== 'none';
  }

  public closeModal(silent = false): void {
    this.activeModalType = 'none';
    this.modalBackdrop.classList.add('hidden');
    this.modalCard.innerHTML = '';
    if (this.gameplayVisible) {
      this.uiRoot.classList.remove('hidden');
    }
    if (!silent) {
      this.bus.emit('ui:modal-closed');
    }
  }

  public showTutorial(stepIndex = 0): void {
    this.activeModalType = 'tutorial';
    this.tutorialIndex = stepIndex;
    const step = TUTORIAL_STEPS[stepIndex];
    const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

    this.modalCard.innerHTML = `
      <div class="modal-tag">${step.tag}</div>
      <h2>${step.title}</h2>
      <p class="modal-body">${step.body}</p>
      <div class="home-tip-box"><strong>Quick Tip:</strong> ${step.tip}</div>
      <div class="modal-footer">
        ${stepIndex > 0 ? '<button id="tut-prev" class="btn btn-cream btn-sm">Back</button>' : '<button id="tut-skip" class="btn btn-cream btn-sm">Skip</button>'}
        <button id="tut-next" class="btn" data-primary-action="true">${isLast ? "Let's Explore!" : 'Next →'}</button>
      </div>
    `;
    this.openModalBackdrop();

    document.getElementById('tut-skip')?.addEventListener('click', () => {
      this.audio.playFlip();
      this.closeModal();
      this.bus.emit('ui:tutorial-finished');
    });

    document.getElementById('tut-prev')?.addEventListener('click', () => {
      this.audio.playFlip();
      this.showTutorial(stepIndex - 1);
    });

    document.getElementById('tut-next')?.addEventListener('click', () => {
      this.audio.playFlip();
      if (isLast) {
        this.closeModal();
        this.bus.emit('ui:tutorial-finished');
      } else {
        this.showTutorial(stepIndex + 1);
      }
    });
  }

  public showPhaseWizard(phase: PhaseDefinition): void {
    this.activeModalType = 'wizard';
    const glossaryHtml = phase.glossary
      .map(
        (g) => `
        <div class="glossary-item">
          <strong>${g.term}:</strong> ${g.definition}
        </div>
      `,
      )
      .join('');

    this.modalCard.innerHTML = `
      <div class="modal-tag">New Stage Unlocked • Phase ${phase.id} (${phase.shortAge})</div>
      <h2>${phase.title}</h2>
      <p class="modal-body">${phase.wizardIntro}</p>
      <div class="glossary-grid">${glossaryHtml}</div>
      <div class="modal-footer">
        <button id="wizard-go" class="btn btn-sage" data-primary-action="true">Explore ${phase.shortAge} Milestones</button>
      </div>
    `;
    this.openModalBackdrop();

    document.getElementById('wizard-go')?.addEventListener('click', () => {
      this.audio.playFlip();
      this.closeModal();
    });
  }

  public showMilestoneAnalyzer(
    milestone: SpeechMilestone,
    alreadyCompleted: boolean,
    inSweetSpot: boolean,
  ): void {
    this.activeModalType = 'milestone';
    const choicesHtml = milestone.choices
      .map(
        (c) => `
        <button class="choice-btn ${alreadyCompleted && c.isCorrect ? 'correct' : ''}" data-choice-id="${c.id}" ${alreadyCompleted ? 'disabled' : ''}>
          ${c.label}
        </button>
      `,
      )
      .join('');

    const bonusPill = inSweetSpot
      ? ' • <span style="color:#416d4f">Executive Control Bonus (+50%) Ready!</span>'
      : ' • <span style="color:#b4512d">Balance EN/ES for +50% Bonus</span>';

    this.modalCard.innerHTML = `
      <div class="modal-tag">Speech Sample • ${milestone.ageLabel} (${milestone.languageTag})</div>
      <h2>What is Maya’s brain doing here?</h2>
      <div class="utterance-box">
        <div class="utterance-quote">${milestone.utterance}</div>
        <p class="utterance-context">${milestone.context}</p>
      </div>
      <div style="font-size:12.5px; color:#6a5040; margin-bottom:8px;">
        Choose the matching linguistic rule${bonusPill}
      </div>
      <div id="choice-list" class="choice-list">${choicesHtml}</div>
      <div id="analyzer-feedback"></div>
      <div class="modal-footer">
        <button id="analyzer-close" class="btn btn-cream btn-sm">${alreadyCompleted ? 'Back to Timeline' : 'Close'}</button>
      </div>
    `;

    const feedbackEl = document.getElementById('analyzer-feedback')!;
    const closeBtn = document.getElementById('analyzer-close') as HTMLButtonElement;

    const renderSuccess = (pointsEarned?: number, gotBonus?: boolean) => {
      feedbackEl.innerHTML = `
        <div class="feedback-box success">
          <strong>✓ Spot on! ${milestone.ruleName}</strong>
          ${pointsEarned ? `<span style="float:right; font-weight:700; color:#416d4f;">+${pointsEarned} Insight${gotBonus ? ' (Bilingual Bonus!)' : ''}</span>` : ''}
          <p style="margin:6px 0 0 0;">${milestone.takeaway}</p>
        </div>
        <div class="home-tip-box">
          <strong>🏡 Real-World Home Tip:</strong> ${milestone.homeTip}
        </div>
      `;
      closeBtn.textContent = 'Continue Journey';
      closeBtn.className = 'btn btn-sage';
    };

    if (alreadyCompleted) {
      renderSuccess();
    }

    this.modalCard.querySelectorAll<HTMLButtonElement>('.choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const choiceId = btn.dataset.choiceId;
        const choice = milestone.choices.find((c) => c.id === choiceId);
        if (!choice) return;

        if (choice.isCorrect) {
          btn.classList.add('correct');
          this.modalCard.querySelectorAll<HTMLButtonElement>('.choice-btn').forEach((b) => {
            b.disabled = true;
          });
          this.audio.playChime();
          const basePts = 100;
          const earned = inSweetSpot ? 150 : basePts;
          renderSuccess(earned, inSweetSpot);
          this.bus.emit('milestone:solved', { milestone, earned, gotBonus: inSweetSpot });
        } else {
          btn.classList.add('wrong');
          btn.disabled = true;
          this.audio.playAlert();
          feedbackEl.innerHTML = `
            <div class="feedback-box hint">
              <strong>Almost! Let’s look closer:</strong> ${milestone.hint}
            </div>
          `;
        }
      });
    });

    closeBtn.addEventListener('click', () => {
      this.audio.playFlip();
      this.closeModal();
    });

    this.openModalBackdrop();
  }

  public showFieldLog(completedIds: string[]): void {
    this.activeModalType = 'log';
    const entries: FieldLogEntry[] = completedIds
      .map((id) => MILESTONE_BY_ID[id])
      .filter((m): m is SpeechMilestone => Boolean(m))
      .map((m) => ({
        milestoneId: m.id,
        phaseId: m.phaseId,
        ageLabel: m.ageLabel,
        utterance: m.utterance,
        ruleName: m.ruleName,
        takeaway: m.takeaway,
        homeTip: m.homeTip,
      }));

    const listHtml =
      entries.length === 0
        ? `<p class="modal-body" style="color:#6a5040;">Your Field Log is ready! Tap any floating speech bubble on the timeline to analyze Maya’s speech and unlock real-world Home Tips.</p>`
        : entries
            .map(
              (e) => `
            <div class="log-entry">
              <div class="log-entry-head">
                <span class="log-quote">${e.utterance} <small style="font-family:VarelaRound; color:#6a5040;">(${e.ageLabel})</small></span>
                <span class="log-rule">${e.ruleName}</span>
              </div>
              <p class="log-text">${e.takeaway}</p>
              <p class="log-tip">🏡 Home Tip: ${e.homeTip}</p>
            </div>
          `,
            )
            .join('');

    this.modalCard.innerHTML = `
      <div class="modal-tag">Psycholinguist Field Log • ${entries.length}/${ALL_MILESTONES.length} Logged</div>
      <h2>Maya’s Language Journal &amp; Home Tips</h2>
      <div>${listHtml}</div>
      <div class="modal-footer">
        <button id="log-close" class="btn btn-sage">Back to Timeline</button>
      </div>
    `;

    document.getElementById('log-close')?.addEventListener('click', () => {
      this.audio.playFlip();
      this.closeModal();
    });

    this.openModalBackdrop();
  }

  public showCompletionSummary(save: GameSaveData, highScore: number): void {
    this.activeModalType = 'summary';
    const rating =
      save.focusBonusCount >= 9
        ? 'Harmonic Bilingual Maestro'
        : save.focusBonusCount >= 5
          ? 'Balanced Dual-Language Guide'
          : 'Curious Psycholinguist';

    this.modalCard.innerHTML = `
      <div class="modal-tag">Age 6 Milestone Complete! 🎉</div>
      <h2>Maya’s Bilingual Linguistic Profile</h2>
      <p class="modal-body">
        From 7-month babbling to 6-year cognitive task-switching, you tracked how Maya’s brain tuned native phonemes, extracted systematic grammar rules (<em>-ed</em> and <em>-s</em>), and built lifelong Bilingual Executive Control!
      </p>
      <div class="summary-stats">
        <div class="summary-stat">
          <div class="summary-stat-val">${save.score}</div>
          <div class="summary-stat-lbl">Insight Score (Best: ${Math.max(highScore, save.score)})</div>
        </div>
        <div class="summary-stat">
          <div class="summary-stat-val">${save.focusBonusCount}/12</div>
          <div class="summary-stat-lbl">Executive Control Bonuses</div>
        </div>
      </div>
      <div class="home-tip-box" style="text-align:center;">
        <strong>Profile Rating:</strong> ${rating}<br/>
        <span style="font-size:12.5px; color:#5a3e2b;">Rules Mastered: Phoneme Tuning • Holophrases • Overgeneralization • Code-Switching</span>
      </div>
      <div class="modal-footer">
        <button id="sum-log" class="btn btn-sky btn-sm">Review Field Log</button>
        <button id="sum-replay" class="btn">Play Again</button>
      </div>
    `;

    document.getElementById('sum-log')?.addEventListener('click', () => {
      this.audio.playFlip();
      this.showFieldLog(save.completedMilestones);
    });

    document.getElementById('sum-replay')?.addEventListener('click', () => {
      this.audio.playFlip();
      this.bus.emit('ui:start-new');
    });

    this.openModalBackdrop();
  }

  public getActivityInfo(id: ExposureActivity['id']): ExposureActivity {
    return EXPOSURE_ACTIVITIES[id];
  }
}
