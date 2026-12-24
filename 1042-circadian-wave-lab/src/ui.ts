import {
  CASES,
  GLOSSARY_ENTRIES,
  INTERVENTIONS,
  TUTORIAL_STEPS,
} from './data/sleepData';
import { getStageDisplayName } from './renderer';
import { formatNightClock, getCycleNumber } from './simulation';
import {
  CaseDefinition,
  ConceptExplanation,
  InterventionId,
  InterventionState,
  NightSimulationResult,
  SleepStage,
} from './types';

export interface UICallbacks {
  onStartLab: () => void;
  onSelectCase: (caseId: number) => void;
  onChangeIntervention: (id: InterventionId, value: number) => void;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onVerifyNight: () => void;
  onToggleMute: () => void;
  onTutorialNext: () => void;
  onTutorialSkip: () => void;
  onOpenBrief: () => void;
}

export class LabUI {
  private cb: UICallbacks;

  private titleOverlay = document.getElementById('title-overlay')!;
  private hudRoot = document.getElementById('hud-root')!;
  private hudTopbar = document.querySelector('.hud-topbar') as HTMLElement;
  private hudBottomDock = document.querySelector('.hud-bottom-dock') as HTMLElement;

  private hudCaseTag = document.getElementById('hud-case-tag')!;
  private hudCaseName = document.getElementById('hud-case-name')!;

  private valRest = document.getElementById('val-restorativity')!;
  private barRest = document.getElementById('bar-restorativity') as HTMLElement;
  private tgtRest = document.getElementById('tgt-restorativity') as HTMLElement;
  private meterRest = document.getElementById('meter-restorativity')!;

  private valMem = document.getElementById('val-memory')!;
  private barMem = document.getElementById('bar-memory') as HTMLElement;
  private tgtMem = document.getElementById('tgt-memory') as HTMLElement;
  private meterMem = document.getElementById('meter-memory')!;

  private valEmo = document.getElementById('val-emotion')!;
  private barEmo = document.getElementById('bar-emotion') as HTMLElement;
  private tgtEmo = document.getElementById('tgt-emotion') as HTMLElement;
  private meterEmo = document.getElementById('meter-emotion')!;

  private btnPlayPause = document.getElementById('btn-play-pause')!;
  private btnSpeed = document.getElementById('btn-speed')!;
  private btnMute = document.getElementById('btn-mute')!;
  private hudClock = document.getElementById('hud-night-clock')!;
  private hudStageBadge = document.getElementById('hud-stage-badge')!;
  private hudDiagSummary = document.getElementById('hud-diag-summary')!;
  private interventionsDeck = document.getElementById('interventions-deck')!;

  private tutBanner = document.getElementById('tutorial-banner')!;
  private tutStepBadge = document.getElementById('tut-step-badge')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutBody = document.getElementById('tut-body')!;
  private tutDots = document.getElementById('tut-dots')!;
  private btnTutNext = document.getElementById('btn-tut-next')!;

  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalTag = document.getElementById('modal-tag')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalBody = document.getElementById('modal-body')!;
  private modalActions = document.getElementById('modal-actions')!;

  private glossaryBackdrop = document.getElementById('glossary-backdrop')!;
  private glossaryList = document.getElementById('glossary-list')!;

  constructor(callbacks: UICallbacks) {
    this.cb = callbacks;
    this.populateGlossary();
    this.bindEvents();
  }

  private bindEvents(): void {
    document.getElementById('btn-start-lab')!.addEventListener('click', () => {
      this.cb.onStartLab();
    });
    document.getElementById('btn-title-glossary')!.addEventListener('click', () => {
      this.openGlossary();
    });
    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.openGlossary();
    });
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.closeGlossary();
    });
    document.getElementById('btn-glossary-done')!.addEventListener('click', () => {
      this.closeGlossary();
    });
    document.getElementById('btn-modal-close')!.addEventListener('click', () => {
      this.closeModal();
    });
    document.getElementById('btn-case-brief')!.addEventListener('click', () => {
      this.cb.onOpenBrief();
    });
    this.btnPlayPause.addEventListener('click', () => this.cb.onTogglePlay());
    this.btnSpeed.addEventListener('click', () => this.cb.onCycleSpeed());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    document.getElementById('btn-verify-night')!.addEventListener('click', () => {
      this.cb.onVerifyNight();
    });
    this.btnTutNext.addEventListener('click', () => this.cb.onTutorialNext());
    document.getElementById('btn-tut-skip')!.addEventListener('click', () => {
      this.cb.onTutorialSkip();
    });
  }

  public bindCasePicker(onOpenPicker: () => void): void {
    document.getElementById('btn-case-picker')!.addEventListener('click', onOpenPicker);
  }

  public showTitle(show: boolean): void {
    this.titleOverlay.classList.toggle('hidden', !show);
    this.hudRoot.classList.toggle('hidden', show);
  }

  public getHudInsets(): { top: number; bottom: number } {
    const topRect = this.hudTopbar.getBoundingClientRect();
    const botRect = this.hudBottomDock.getBoundingClientRect();
    return {
      top: topRect.height > 0 ? topRect.bottom : 74,
      bottom: botRect.height > 0 ? window.innerHeight - botRect.top : 165,
    };
  }

  public updateMuteIcon(muted: boolean): void {
    this.btnMute.innerHTML = muted
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  }

  public updatePlaybackControls(playing: boolean, speed: number): void {
    this.btnPlayPause.textContent = playing ? 'Pause' : 'Play';
    this.btnSpeed.textContent = `${speed}x`;
  }

  public updateLiveTime(minute: number, stage: SleepStage): void {
    this.hudClock.textContent = `${formatNightClock(minute)} · Cycle ${getCycleNumber(minute)}`;
    this.hudStageBadge.textContent = getStageDisplayName(stage);
    this.hudStageBadge.className = `live-stage-badge stage-${stage}`;
  }

  public updateCaseHeader(activeCase: CaseDefinition): void {
    this.hudCaseTag.textContent = activeCase.code;
    this.hudCaseName.textContent = activeCase.roleLabel;
    this.tgtRest.style.left = `${activeCase.targets.restorativity}%`;
    this.tgtMem.style.left = `${activeCase.targets.memory}%`;
    this.tgtEmo.style.left = `${activeCase.targets.emotion}%`;
  }

  public updateMetrics(sim: NightSimulationResult, activeCase: CaseDefinition): void {
    this.valRest.textContent = `${sim.restorativity}%`;
    this.barRest.style.width = `${sim.restorativity}%`;
    this.meterRest.classList.toggle('met', sim.restorativity >= activeCase.targets.restorativity);

    this.valMem.textContent = `${sim.memory}%`;
    this.barMem.style.width = `${sim.memory}%`;
    this.meterMem.classList.toggle('met', sim.memory >= activeCase.targets.memory);

    this.valEmo.textContent = `${sim.emotion}%`;
    this.barEmo.style.width = `${sim.emotion}%`;
    this.meterEmo.classList.toggle('met', sim.emotion >= activeCase.targets.emotion);

    const allMet =
      sim.restorativity >= activeCase.targets.restorativity &&
      sim.memory >= activeCase.targets.memory &&
      sim.emotion >= activeCase.targets.emotion;

    this.hudDiagSummary.textContent = allMet
      ? 'Targets met! Click Verify Night'
      : sim.primaryIssue;
    this.hudDiagSummary.classList.toggle('ready', allMet);
  }

  public renderInterventions(
    activeCase: CaseDefinition,
    values: InterventionState,
    highlightTool?: InterventionId
  ): void {
    this.interventionsDeck.innerHTML = '';

    for (const toolId of activeCase.unlockedTools) {
      const cfg = INTERVENTIONS[toolId];
      const currentVal = values[toolId];
      const currentStep = cfg.steps[currentVal];

      const card = document.createElement('div');
      card.className = `intervention-card${highlightTool === toolId ? ' highlighted' : ''}`;

      const head = document.createElement('div');
      head.className = 'intervention-head';

      const name = document.createElement('span');
      name.className = 'intervention-name';
      name.textContent = cfg.name;

      const status = document.createElement('span');
      status.className = `intervention-status${currentVal <= 1 ? ' warn' : ''}`;
      status.textContent = currentVal >= 2 ? 'Healthy' : 'Disrupting';

      head.append(name, status);

      const btnRow = document.createElement('div');
      btnRow.className = 'step-buttons';

      for (const step of cfg.steps) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `step-btn${step.value === currentVal ? ' active' : ''}`;
        btn.textContent = step.shortLabel;
        btn.title = step.detail;
        btn.addEventListener('click', () => {
          this.cb.onChangeIntervention(toolId, step.value);
        });
        btnRow.appendChild(btn);
      }

      card.append(head, btnRow);
      this.interventionsDeck.appendChild(card);
    }
  }

  public updateTutorial(active: boolean, stepIndex: number): void {
    if (!active || stepIndex < 0 || stepIndex >= TUTORIAL_STEPS.length) {
      this.tutBanner.classList.add('hidden');
      return;
    }

    const step = TUTORIAL_STEPS[stepIndex];
    this.tutBanner.classList.remove('hidden');
    this.tutStepBadge.textContent = `GUIDED LAB TOUR ${stepIndex + 1}/${TUTORIAL_STEPS.length}`;
    this.tutTitle.textContent = step.title;
    this.tutBody.textContent = step.body;
    this.btnTutNext.textContent =
      stepIndex === TUTORIAL_STEPS.length - 1 ? 'Got It' : 'Next';

    this.tutDots.innerHTML = '';
    TUTORIAL_STEPS.forEach((_, idx) => {
      const dot = document.createElement('span');
      dot.className = `tut-dot${idx === stepIndex ? ' active' : ''}`;
      this.tutDots.appendChild(dot);
    });
  }

  public openConceptModal(concept: ConceptExplanation, onDone?: () => void): void {
    this.modalTag.textContent = concept.tag;
    this.modalTitle.textContent = concept.title;
    this.modalBody.innerHTML = '';

    const p = document.createElement('p');
    p.textContent = concept.summary;
    this.modalBody.appendChild(p);

    const ul = document.createElement('ul');
    ul.style.paddingLeft = '20px';
    ul.style.display = 'flex';
    ul.style.flexDirection = 'column';
    ul.style.gap = '6px';
    for (const b of concept.bullets) {
      const li = document.createElement('li');
      li.textContent = b;
      ul.appendChild(li);
    }
    this.modalBody.appendChild(ul);

    const callout = document.createElement('div');
    callout.className = `info-callout ${concept.calloutTone}`;
    callout.textContent = concept.callout;
    this.modalBody.appendChild(callout);

    this.modalActions.innerHTML = '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.textContent = 'Continue to Lab';
    btn.addEventListener('click', () => {
      this.closeModal();
      onDone?.();
    });
    this.modalActions.appendChild(btn);

    this.modalBackdrop.classList.remove('hidden');
  }

  public openPatientBrief(activeCase: CaseDefinition): void {
    this.modalTag.textContent = `${activeCase.code} · PATIENT CHART`;
    this.modalTitle.textContent = activeCase.patientName;
    this.modalBody.innerHTML = '';

    const storyP = document.createElement('p');
    storyP.textContent = activeCase.story;
    this.modalBody.appendChild(storyP);

    const sym = document.createElement('div');
    sym.className = 'info-callout amber';
    sym.textContent = activeCase.symptomNote;
    this.modalBody.appendChild(sym);

    const goal = document.createElement('div');
    goal.className = 'info-callout cyan';
    goal.textContent = `Target Goals: Restorativity ≥ ${activeCase.targets.restorativity}%, Memory ≥ ${activeCase.targets.memory}%, Emotional Reset ≥ ${activeCase.targets.emotion}%.`;
    this.modalBody.appendChild(goal);

    this.modalActions.innerHTML = '';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-primary';
    btn.textContent = 'Resume Analysis';
    btn.addEventListener('click', () => this.closeModal());
    this.modalActions.appendChild(btn);

    this.modalBackdrop.classList.remove('hidden');
  }

  public openCasePickerModal(
    currentCaseId: number,
    highestUnlocked: number,
    completedCases: number[],
    onPick: (caseId: number) => void
  ): void {
    this.modalTag.textContent = 'SLEEP RESEARCH CASES';
    this.modalTitle.textContent = 'Select Patient Case';
    this.modalBody.innerHTML = '';

    const list = document.createElement('div');
    list.className = 'case-list';

    for (const c of CASES) {
      const unlocked = c.id <= highestUnlocked;
      const done = completedCases.includes(c.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `case-option${c.id === currentCaseId ? ' current' : ''}`;
      btn.disabled = !unlocked;

      const left = document.createElement('div');
      const t = document.createElement('div');
      t.className = 'case-opt-title';
      t.textContent = `${c.code}: ${c.shortTitle}`;
      const sub = document.createElement('div');
      sub.className = 'case-opt-sub';
      sub.textContent = c.patientName;
      left.append(t, sub);

      const badge = document.createElement('span');
      badge.className = `case-opt-badge ${done ? 'badge-done' : unlocked ? 'badge-open' : 'badge-locked'}`;
      badge.textContent = done ? 'Restored' : unlocked ? 'Active' : 'Locked';

      btn.append(left, badge);
      btn.addEventListener('click', () => {
        this.closeModal();
        onPick(c.id);
      });
      list.appendChild(btn);
    }

    this.modalBody.appendChild(list);
    this.modalActions.innerHTML = '';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-secondary';
    closeBtn.textContent = 'Close';
    closeBtn.addEventListener('click', () => this.closeModal());
    this.modalActions.appendChild(closeBtn);

    this.modalBackdrop.classList.remove('hidden');
  }

  public openVerificationModal(
    passed: boolean,
    activeCase: CaseDefinition,
    sim: NightSimulationResult,
    hasNextCase: boolean,
    onNextCase: () => void
  ): void {
    this.modalTag.textContent = passed ? 'SLEEP ARCHITECTURE RESTORED' : 'DIAGNOSIS IN PROGRESS';
    this.modalTitle.textContent = passed
      ? `${activeCase.patientName} — Restored!`
      : 'Almost There — Keep Tuning';
    this.modalBody.innerHTML = '';

    const grid = document.createElement('div');
    grid.className = 'summary-grid';
    const stats = [
      { lbl: 'Restorativity', val: `${sim.restorativity}%`, ok: sim.restorativity >= activeCase.targets.restorativity },
      { lbl: 'Memory', val: `${sim.memory}%`, ok: sim.memory >= activeCase.targets.memory },
      { lbl: 'Emotion Reset', val: `${sim.emotion}%`, ok: sim.emotion >= activeCase.targets.emotion },
    ];
    for (const s of stats) {
      const box = document.createElement('div');
      box.className = 'summary-stat';
      const v = document.createElement('div');
      v.className = 'summary-stat-val';
      v.style.color = s.ok ? '#5EEAD4' : '#F5A962';
      v.textContent = s.val;
      const l = document.createElement('div');
      l.className = 'summary-stat-lbl';
      l.textContent = s.lbl;
      box.append(v, l);
      grid.appendChild(box);
    }
    this.modalBody.appendChild(grid);

    const note = document.createElement('div');
    note.className = `info-callout ${passed ? 'cyan' : 'amber'}`;
    note.textContent = passed
      ? activeCase.successTakeaway
      : `Current bottleneck: ${sim.primaryIssue}. Adjust the highlighted sleep hygiene habits below until all three meters cross their white target lines!`;
    this.modalBody.appendChild(note);

    this.modalActions.innerHTML = '';
    if (passed && hasNextCase) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-primary';
      nextBtn.textContent = 'Next Patient Case';
      nextBtn.addEventListener('click', () => {
        this.closeModal();
        onNextCase();
      });
      this.modalActions.appendChild(nextBtn);
    } else if (passed && !hasNextCase) {
      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'btn-primary';
      replayBtn.textContent = 'Explore Lab Freely';
      replayBtn.addEventListener('click', () => this.closeModal());
      this.modalActions.appendChild(replayBtn);
    } else {
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'btn-primary';
      backBtn.textContent = 'Keep Tuning';
      backBtn.addEventListener('click', () => this.closeModal());
      this.modalActions.appendChild(backBtn);
    }

    this.modalBackdrop.classList.remove('hidden');
  }

  public closeModal(): void {
    this.modalBackdrop.classList.add('hidden');
  }

  public openGlossary(): void {
    this.glossaryBackdrop.classList.remove('hidden');
  }

  public closeGlossary(): void {
    this.glossaryBackdrop.classList.add('hidden');
  }

  private populateGlossary(): void {
    this.glossaryList.innerHTML = '';
    for (const item of GLOSSARY_ENTRIES) {
      const card = document.createElement('div');
      card.className = 'glossary-item';

      const term = document.createElement('div');
      term.className = 'glossary-term';
      term.textContent = item.term;

      const tag = document.createElement('span');
      tag.className = 'glossary-tag';
      tag.textContent = item.tag;
      term.appendChild(tag);

      const def = document.createElement('p');
      def.className = 'glossary-def';
      def.textContent = item.definition;

      card.append(term, def);
      this.glossaryList.appendChild(card);
    }
  }
}
