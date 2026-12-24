import { buildRealWorldTakeaway, CONCEPTS, TRIAL_META, TUTORIAL_STEPS } from './content';
import type { ActivePing, ConceptId, SavedStats, TrialId, TrialMetrics } from './types';

export interface UiCallbacks {
  onStartLab: (skipTutorial: boolean) => void;
  onSkipTutorialInline: () => void;
  onConceptConfirm: () => void;
  onCountPass: () => void;
  onSpotAnomaly: () => void;
  onDismissPing: () => void;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onAuditNext: () => void;
  onAuditReplay: () => void;
}

export class LabUI {
  private cb: UiCallbacks;
  private isCoarse: boolean;

  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private tutorialBanner: HTMLElement;
  private pingLayer: HTMLElement;

  private modalTitle: HTMLElement;
  private modalConcept: HTMLElement;
  private modalAudit: HTMLElement;

  private elTrialLabel: HTMLElement;
  private elTrialName: HTMLElement;
  private elPasses: HTMLElement;
  private elProgressFill: HTMLElement;
  private elSwPill: HTMLElement;
  private elSwLabel: HTMLElement;
  private elSwValue: HTMLElement;
  private elScore: HTMLElement;
  private elMuteBtn: HTMLButtonElement;
  private elSpotBtn: HTMLButtonElement;
  private elHint: HTMLElement;
  private elTutTag: HTMLElement;
  private elTutText: HTMLElement;
  private elTitleBest: HTMLElement;

  private activePingTimerEl: HTMLElement | null = null;

  constructor(callbacks: UiCallbacks) {
    this.cb = callbacks;
    this.isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.hudTop = document.getElementById('hud-top')!;
    this.hudBottom = document.getElementById('hud-bottom')!;
    this.tutorialBanner = document.getElementById('tutorial-banner')!;
    this.pingLayer = document.getElementById('ping-layer')!;

    this.modalTitle = document.getElementById('modal-title')!;
    this.modalConcept = document.getElementById('modal-concept')!;
    this.modalAudit = document.getElementById('modal-audit')!;

    this.elTrialLabel = document.getElementById('hud-trial-label')!;
    this.elTrialName = document.getElementById('hud-trial-name')!;
    this.elPasses = document.getElementById('hud-passes')!;
    this.elProgressFill = document.getElementById('hud-progress-fill')!;
    this.elSwPill = document.getElementById('stopwatch-pill')!;
    this.elSwLabel = document.getElementById('hud-sw-label')!;
    this.elSwValue = document.getElementById('hud-sw-value')!;
    this.elScore = document.getElementById('hud-score')!;
    this.elMuteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.elSpotBtn = document.getElementById('btn-spot-anomaly') as HTMLButtonElement;
    this.elHint = document.getElementById('hud-hint')!;
    this.elTutTag = document.getElementById('tut-step-tag')!;
    this.elTutText = document.getElementById('tut-step-text')!;
    this.elTitleBest = document.getElementById('title-best-record')!;

    if (this.isCoarse) {
      document.getElementById('key-badge-pass')?.classList.add('hidden');
      document.getElementById('key-badge-anom')?.classList.add('hidden');
    }

    this.bindEvents();
  }

  private bindEvents(): void {
    document.getElementById('btn-start-lab')!.addEventListener('click', () => {
      this.cb.onStartLab(false);
    });
    document.getElementById('btn-skip-tutorial')!.addEventListener('click', () => {
      this.cb.onStartLab(true);
    });
    document.getElementById('btn-skip-tut-inline')!.addEventListener('click', () => {
      this.cb.onSkipTutorialInline();
    });
    document.getElementById('btn-concept-ok')!.addEventListener('click', () => {
      this.cb.onConceptConfirm();
    });
    document.getElementById('btn-count-pass')!.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.cb.onCountPass();
    });
    this.elSpotBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.cb.onSpotAnomaly();
    });
    this.elMuteBtn.addEventListener('click', () => {
      this.cb.onToggleMute();
    });
    document.getElementById('btn-menu')!.addEventListener('click', () => {
      this.cb.onOpenMenu();
    });
    document.getElementById('btn-audit-next')!.addEventListener('click', () => {
      this.cb.onAuditNext();
    });
    document.getElementById('btn-audit-replay')!.addEventListener('click', () => {
      this.cb.onAuditReplay();
    });
  }

  setMutedLabel(muted: boolean): void {
    this.elMuteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  showTitle(saved: SavedStats): void {
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
    this.tutorialBanner.classList.add('hidden');
    this.modalConcept.classList.add('hidden');
    this.modalAudit.classList.add('hidden');
    this.clearPing();

    if (saved.bestScore > 0) {
      const fastStr = saved.fastestBaselineMs ? ` · Fastest Avg RT: ${saved.fastestBaselineMs} ms` : '';
      this.elTitleBest.textContent = `Lab Record — Best Focus Score: ${saved.bestScore}${fastStr}`;
      this.elTitleBest.classList.remove('hidden');
    } else {
      this.elTitleBest.classList.add('hidden');
    }

    this.modalTitle.classList.remove('hidden');
  }

  showGameplayHUD(trialId: TrialId): void {
    this.modalTitle.classList.add('hidden');
    this.modalConcept.classList.add('hidden');
    this.modalAudit.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.hudBottom.classList.remove('hidden');

    const meta = TRIAL_META[trialId];
    this.elTrialLabel.textContent = meta.badge;
    this.elTrialName.textContent = meta.name;

    if (trialId === 0) {
      this.tutorialBanner.classList.remove('hidden');
      this.elSpotBtn.classList.add('hidden');
      this.elHint.textContent = this.isCoarse
        ? 'Tap glowing Cyan passes when they arrive. Ignore Amber tokens.'
        : 'Click glowing Cyan passes or press SPACE when they arrive. Ignore Amber tokens.';
    } else {
      this.tutorialBanner.classList.add('hidden');
      if (trialId === 3) {
        this.elSpotBtn.classList.remove('hidden');
        this.elHint.textContent = this.isCoarse
          ? 'Count Cyan passes, dismiss pings, & tap anything unusual on the lab floor!'
          : 'SPACE: Count Cyan pass · E: Dismiss ping · F or click: Spot unusual visitors!';
      } else if (trialId === 2) {
        this.elSpotBtn.classList.add('hidden');
        this.elHint.textContent = this.isCoarse
          ? 'Count Cyan passes & tap DISMISS fast on flashing chat pings!'
          : 'SPACE: Count Cyan pass · E or click: Dismiss flashing chat pings!';
      } else {
        this.elSpotBtn.classList.add('hidden');
        this.elHint.textContent = this.isCoarse
          ? 'Tap glowing Cyan orbs when they arrive at a researcher. Ignore Amber.'
          : 'Click Cyan orbs or press SPACE when they arrive at a researcher. Ignore Amber.';
      }
    }
  }

  updateTutorialStep(stepIndex: number): void {
    const step = TUTORIAL_STEPS[Math.min(stepIndex, TUTORIAL_STEPS.length - 1)];
    this.elTutTag.textContent = step.tag;
    this.elTutText.textContent = this.isCoarse ? step.touchText : step.text;
  }

  updateHUD(opts: {
    passesCompleted: number;
    passesTarget: number;
    score: number;
    avgReactionMs: number;
    switchCostActive: boolean;
    switchCostMs: number;
    trialId: TrialId;
  }): void {
    this.elPasses.textContent = `${opts.passesCompleted} / ${opts.passesTarget}`;
    const pct = Math.min(100, Math.round((opts.passesCompleted / Math.max(1, opts.passesTarget)) * 100));
    this.elProgressFill.style.width = `${pct}%`;
    this.elScore.textContent = String(opts.score);

    if (opts.trialId >= 2 && (opts.switchCostActive || opts.switchCostMs > 0)) {
      this.elSwLabel.textContent = opts.switchCostActive ? 'SWITCH-COST LIVE' : 'SWITCH PENALTY';
      this.elSwValue.textContent = `+${Math.round(opts.switchCostMs)} ms`;
      this.elSwPill.classList.toggle('active-penalty', opts.switchCostActive);
    } else {
      this.elSwLabel.textContent = 'AVG REACTION';
      this.elSwValue.textContent = opts.avgReactionMs > 0 ? `${Math.round(opts.avgReactionMs)} ms` : '-- ms';
      this.elSwPill.classList.remove('active-penalty');
    }
  }

  showConcept(conceptId: ConceptId): void {
    const data = CONCEPTS[conceptId];
    this.clearPing();
    this.modalTitle.classList.add('hidden');
    this.modalAudit.classList.add('hidden');
    this.tutorialBanner.classList.add('hidden');

    document.getElementById('concept-eyebrow')!.textContent = data.eyebrow;
    document.getElementById('concept-title')!.textContent = data.title;
    document.getElementById('concept-body')!.textContent = data.body;
    document.getElementById('concept-example')!.innerHTML = data.example;
    document.getElementById('btn-concept-ok')!.textContent = data.buttonLabel;

    this.modalConcept.classList.remove('hidden');
  }

  hideConcept(): void {
    this.modalConcept.classList.add('hidden');
  }

  showPing(ping: ActivePing): void {
    this.clearPing();
    const box = document.createElement('div');
    box.className = 'ping-window';
    box.style.left = `clamp(14px, ${ping.xPercent}%, calc(100vw - 334px))`;
    box.style.top = `clamp(80px, ${ping.yPercent}%, calc(100dvh - 230px))`;

    const keyHint = this.isCoarse ? '' : ' [E]';
    box.innerHTML = `
      <div class="ping-header">
        <span class="ping-app"><span class="ping-dot"></span>${ping.app}</span>
        <span class="ping-timer" id="active-ping-timer">+0 ms</span>
      </div>
      <h3 class="ping-title">${ping.title}</h3>
      <p class="ping-body">${ping.body}</p>
      <button type="button" class="ping-dismiss-btn">DISMISS ALERT${keyHint}</button>
    `;

    const btn = box.querySelector('.ping-dismiss-btn') as HTMLButtonElement;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.cb.onDismissPing();
    });

    this.pingLayer.appendChild(box);
    this.activePingTimerEl = box.querySelector('#active-ping-timer');
  }

  updatePingTimer(elapsedMs: number): void {
    if (this.activePingTimerEl) {
      this.activePingTimerEl.textContent = `+${Math.round(elapsedMs)} ms`;
    }
  }

  clearPing(): void {
    this.pingLayer.innerHTML = '';
    this.activePingTimerEl = null;
  }

  showAudit(
    metrics: TrialMetrics,
    baselineMetrics: TrialMetrics | null,
    totalScore: number,
    isFinalAudit: boolean
  ): void {
    this.clearPing();
    this.tutorialBanner.classList.add('hidden');
    this.hudBottom.classList.add('hidden');

    const accuracyPct = Math.round(
      (metrics.targetHits / Math.max(1, metrics.targetHits + metrics.targetMisses + metrics.falseAlarms)) * 100
    );

    const eyebrow = document.getElementById('audit-eyebrow')!;
    const title = document.getElementById('audit-title')!;
    const summary = document.getElementById('audit-summary')!;
    const metricsEl = document.getElementById('audit-metrics')!;
    const rtCompareEl = document.getElementById('audit-rt-compare')!;
    const anomalyBox = document.getElementById('audit-anomaly-box')!;
    const takeawayEl = document.getElementById('audit-takeaway')!;
    const nextBtn = document.getElementById('btn-audit-next') as HTMLButtonElement;
    const replayBtn = document.getElementById('btn-audit-replay') as HTMLButtonElement;

    eyebrow.textContent = isFinalAudit
      ? 'FINAL LAB AUDIT // ALL 3 TRIALS COMPLETE'
      : `TRIAL ${metrics.trialId} OF 3 // LAB AUDIT`;

    title.textContent = isFinalAudit
      ? 'Attention Bottleneck Report'
      : `${TRIAL_META[metrics.trialId].name} Review`;

    summary.textContent = isFinalAudit
      ? `Total Lab Focus Score: ${totalScore}. Here is how selective attention, multitasking pings, and inattentional blindness affected your real reaction data.`
      : `You caught ${metrics.targetHits} of ${metrics.targetPassesTotal} Cyan Focus passes (${accuracyPct}% accuracy) with ${metrics.falseAlarms} false alarm${metrics.falseAlarms === 1 ? '' : 's'}.`;

    const avgRtText = metrics.avgReactionMs > 0 ? `${Math.round(metrics.avgReactionMs)} ms` : '-- ms';
    const extraBox =
      metrics.trialId >= 2
        ? `<div class="metric-box highlight-amber">
             <div class="metric-k">Switch-Cost Loss</div>
             <div class="metric-v" style="color:#f59e0b;">+${metrics.switchCostPct}%</div>
             <div class="metric-sub">+${Math.round(metrics.switchCostMs)} ms slower</div>
           </div>`
        : `<div class="metric-box">
             <div class="metric-k">False Alarms</div>
             <div class="metric-v">${metrics.falseAlarms}</div>
             <div class="metric-sub">Amber distractors</div>
           </div>`;

    metricsEl.innerHTML = `
      <div class="metric-box highlight-cyan">
        <div class="metric-k">Accuracy</div>
        <div class="metric-v" style="color:#22d3ee;">${accuracyPct}%</div>
        <div class="metric-sub">${metrics.targetHits}/${metrics.targetPassesTotal} passes</div>
      </div>
      <div class="metric-box">
        <div class="metric-k">Avg Reaction</div>
        <div class="metric-v">${avgRtText}</div>
        <div class="metric-sub">Per Cyan pass</div>
      </div>
      ${extraBox}
    `;

    // RT comparison chart for Trial 2 & 3 when baseline exists
    if (metrics.trialId >= 2 && baselineMetrics && baselineMetrics.avgReactionMs > 0) {
      const baseRt = Math.round(baselineMetrics.avgReactionMs);
      const multiRt = Math.round(metrics.avgReactionMs || baseRt + metrics.switchCostMs);
      const maxVal = Math.max(baseRt, multiRt, 700);
      const basePct = Math.min(100, Math.round((baseRt / maxVal) * 100));
      const multiPct = Math.min(100, Math.round((multiRt / maxVal) * 100));
      rtCompareEl.innerHTML = `
        <div class="metric-k" style="margin-bottom:6px;">REACTION-TIME COMPARISON (LOWER IS FASTER)</div>
        <div class="rt-row">
          <span class="rt-label">Single-Task</span>
          <div class="rt-bar-track"><div class="rt-bar-fill cyan" style="width:${basePct}%"></div></div>
          <span class="rt-val">${baseRt} ms</span>
        </div>
        <div class="rt-row">
          <span class="rt-label">With Pings</span>
          <div class="rt-bar-track"><div class="rt-bar-fill amber" style="width:${multiPct}%"></div></div>
          <span class="rt-val">${multiRt} ms</span>
        </div>
      `;
      rtCompareEl.classList.remove('hidden');
    } else {
      rtCompareEl.classList.add('hidden');
    }

    // Anomaly reveal for Trial 3
    if (metrics.trialId === 3) {
      anomalyBox.classList.remove('hidden');
      anomalyBox.classList.toggle('spotted', metrics.gorillaSpotted);
      const consoleNote = metrics.consoleShifted
        ? metrics.consoleSpotted
          ? ' Bonus: you also noticed the lab console turn magenta!'
          : ' Bonus anomaly: the right lab console also shifted from cyan to magenta!'
        : '';
      anomalyBox.innerHTML = `
        <img src="assets/sprites/gorilla_cameo.png" alt="Lab Gorilla Visitor" />
        <div>
          <div style="font-weight:700;font-size:15px;color:${metrics.gorillaSpotted ? '#34d399' : '#fb7185'};margin-bottom:3px;">
            ${metrics.gorillaSpotted ? 'ANOMALY SPOTTED: GORILLA CAMEO!' : 'MISSED ANOMALY: DID YOU SEE THE GORILLA?'}
          </div>
          <div style="font-size:13.5px;color:#cbd5e1;line-height:1.4;">
            ${
              metrics.gorillaSpotted
                ? `Nice catch! You spotted the lab-badged gorilla strolling across the studio floor mid-trial.${consoleNote}`
                : `While you were counting Cyan passes and clearing pings, a gorilla wearing a lab badge walked right across the studio floor!${consoleNote}`
            }
          </div>
        </div>
      `;
    } else {
      anomalyBox.classList.add('hidden');
    }

    takeawayEl.innerHTML = buildRealWorldTakeaway(
      metrics.trialId,
      metrics.switchCostPct,
      metrics.gorillaSpotted,
      accuracyPct
    );

    if (isFinalAudit) {
      nextBtn.textContent = 'PLAY AGAIN (NEW RUN)';
      replayBtn.textContent = 'REPLAY TRIAL 3';
    } else {
      nextBtn.textContent = `NEXT: TRIAL ${metrics.trialId + 1}`;
      replayBtn.textContent = `REPLAY TRIAL ${metrics.trialId}`;
    }

    this.modalAudit.classList.remove('hidden');
  }

  hideAudit(): void {
    this.modalAudit.classList.add('hidden');
  }
}
