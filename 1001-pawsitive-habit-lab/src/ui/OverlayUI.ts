import EventEmitter from 'eventemitter3';
import { CONCEPTS } from '../content';
import type {
  ClassroomLoopScenario,
  ConceptId,
  HudSnapshot,
  ScheduleType
} from '../types';

export interface Stage3ScheduleViewState {
  mode: 'experiment' | 'classroom';
  scheduleType: ScheduleType;
  fixedTrials: number;
  variableTrials: number;
  fixedStickiness: number;
  variableStickiness: number;
  testingPause: boolean;
  pauseStep: number;
  canAdvanceToClassroom: boolean;
  classroomScenario?: ClassroomLoopScenario;
  classroomIndex?: number;
  classroomTotal?: number;
}

export class OverlayUI extends EventEmitter {
  private titleOverlay: HTMLElement;
  private hudTop: HTMLElement;
  private hudStage: HTMLElement;
  private hudStageName: HTMLElement;
  private hudScore: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnGuide: HTMLButtonElement;
  private btnMute: HTMLButtonElement;

  private promptBanner: HTMLElement;
  private promptTag: HTMLElement;
  private promptText: HTMLElement;

  private redirectToast: HTMLElement;
  private toastTimer: number | null = null;

  private conceptModal: HTMLElement;
  private conceptBadge: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptBody: HTMLElement;
  private conceptMyth: HTMLElement;
  private conceptTip: HTMLElement;
  private btnConceptOk: HTMLButtonElement;

  private guideModal: HTMLElement;
  private guideList: HTMLElement;
  private btnGuideClose: HTMLButtonElement;

  private completeModal: HTMLElement;
  private completeSummary: HTMLElement;
  private completeBadges: HTMLElement;
  private btnPlayAgain: HTMLButtonElement;

  private stage3Panel: HTMLElement;

  private unlockedConcepts: ConceptId[] = [];
  private conceptCloseCallback: (() => void) | null = null;
  private sceneReady = false;

  constructor() {
    super();
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudTop = document.getElementById('hud-top')!;
    this.hudStage = document.getElementById('hud-stage')!;
    this.hudStageName = document.getElementById('hud-stage-name')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnGuide = document.getElementById('btn-guide') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.promptBanner = document.getElementById('prompt-banner')!;
    this.promptTag = document.getElementById('prompt-tag')!;
    this.promptText = document.getElementById('prompt-text')!;
    this.redirectToast = document.getElementById('redirect-toast')!;

    this.conceptModal = document.getElementById('concept-modal')!;
    this.conceptBadge = document.getElementById('concept-badge')!;
    this.conceptTitle = document.getElementById('concept-title')!;
    this.conceptBody = document.getElementById('concept-body')!;
    this.conceptMyth = document.getElementById('concept-myth')!;
    this.conceptTip = document.getElementById('concept-tip')!;
    this.btnConceptOk = document.getElementById('btn-concept-ok') as HTMLButtonElement;

    this.guideModal = document.getElementById('guide-modal')!;
    this.guideList = document.getElementById('guide-list')!;
    this.btnGuideClose = document.getElementById('btn-guide-close') as HTMLButtonElement;

    this.completeModal = document.getElementById('complete-modal')!;
    this.completeSummary = document.getElementById('complete-summary')!;
    this.completeBadges = document.getElementById('complete-badges')!;
    this.btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

    this.stage3Panel = document.getElementById('stage3-panel')!;

    // Disable start button briefly until scene is ready
    this.btnStart.disabled = true;

    this.bindEvents();
  }

  setSceneReady(ready: boolean): void {
    this.sceneReady = ready;
    this.btnStart.disabled = !ready;
  }

  private bindEvents(): void {
    const triggerStart = () => {
      if (!this.sceneReady) return;
      this.titleOverlay.classList.add('hidden');
      this.hudTop.style.visibility = 'visible';
      this.emit('start-game');
    };

    this.btnStart.addEventListener('click', triggerStart);
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) triggerStart();
    });

    this.btnMute.addEventListener('click', () => {
      this.emit('toggle-mute');
    });

    this.btnGuide.addEventListener('click', () => {
      this.emit('ui-click');
      this.openGuide();
    });

    this.btnGuideClose.addEventListener('click', () => {
      this.emit('ui-click');
      this.guideModal.classList.add('hidden');
    });

    this.btnConceptOk.addEventListener('click', () => {
      this.emit('ui-click');
      this.conceptModal.classList.add('hidden');
      const cb = this.conceptCloseCallback;
      this.conceptCloseCallback = null;
      cb?.();
    });

    this.btnPlayAgain.addEventListener('click', () => {
      this.emit('ui-click');
      this.completeModal.classList.add('hidden');
      this.emit('play-again');
    });
  }

  setMutedState(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  updateHud(snapshot: HudSnapshot): void {
    this.unlockedConcepts = [...snapshot.unlockedConcepts];

    if (snapshot.screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.hudTop.style.visibility = 'hidden';
      this.promptBanner.classList.add('hidden');
      this.stage3Panel.classList.add('hidden');
      this.completeModal.classList.add('hidden');
      return;
    }

    this.titleOverlay.classList.add('hidden');
    this.hudTop.style.visibility = 'visible';

    this.hudStage.textContent =
      snapshot.stage === 'complete' ? 'Lab Complete' : `Stage ${snapshot.stageNumber}/3`;
    this.hudStageName.textContent = snapshot.stageName;
    this.hudScore.textContent = `★ ${snapshot.score}`;

    if (snapshot.promptText) {
      this.promptBanner.classList.remove('hidden');
      this.promptTag.textContent = snapshot.promptTag;
      this.promptText.textContent = snapshot.promptText;
    } else {
      this.promptBanner.classList.add('hidden');
    }
  }

  showConcept(conceptId: ConceptId, onClose?: () => void): void {
    const entry = CONCEPTS[conceptId];
    if (!entry) {
      onClose?.();
      return;
    }
    this.conceptBadge.textContent = entry.badge;
    this.conceptTitle.textContent = entry.title;
    this.conceptBody.textContent = entry.body;

    if (entry.mythBuster) {
      this.conceptMyth.classList.remove('hidden');
      this.conceptMyth.innerHTML = `<strong>Important Myth-Buster:</strong> ${entry.mythBuster}`;
    } else {
      this.conceptMyth.classList.add('hidden');
      this.conceptMyth.textContent = '';
    }

    this.conceptTip.innerHTML = `<strong>Real-World Tip:</strong> ${entry.realWorldTip}`;
    this.conceptCloseCallback = onClose ?? null;
    this.conceptModal.classList.remove('hidden');
  }

  isModalOpen(): boolean {
    return (
      !this.conceptModal.classList.contains('hidden') ||
      !this.guideModal.classList.contains('hidden') ||
      !this.completeModal.classList.contains('hidden') ||
      !this.titleOverlay.classList.contains('hidden')
    );
  }

  showToast(message: string, kind: 'redirect' | 'praise' = 'redirect', durationMs = 3400): void {
    this.redirectToast.textContent = message;
    this.redirectToast.classList.remove('praise');
    if (kind === 'praise') {
      this.redirectToast.classList.add('praise');
    }
    this.redirectToast.classList.add('visible');

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.redirectToast.classList.remove('visible');
      this.toastTimer = null;
    }, durationMs);
  }

  private openGuide(): void {
    this.guideList.innerHTML = '';
    if (this.unlockedConcepts.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'guide-item';
      empty.innerHTML =
        '<h4>Start Exploring!</h4><p>Complete lab activities to unlock plain-language conditioning cards here.</p>';
      this.guideList.appendChild(empty);
    } else {
      for (const id of this.unlockedConcepts) {
        const c = CONCEPTS[id];
        const div = document.createElement('div');
        div.className = 'guide-item';
        div.innerHTML = `<h4>${c.title}</h4><p>${c.body}</p>`;
        this.guideList.appendChild(div);
      }
    }
    this.guideModal.classList.remove('hidden');
  }

  renderStage3Panel(state: Stage3ScheduleViewState | null): void {
    if (!state) {
      this.stage3Panel.classList.add('hidden');
      this.stage3Panel.innerHTML = '';
      return;
    }

    this.stage3Panel.classList.remove('hidden');
    this.stage3Panel.innerHTML = '';

    if (state.mode === 'experiment') {
      const topRow = document.createElement('div');
      topRow.className = 'stage3-row';

      const btnFixed = document.createElement('button');
      btnFixed.type = 'button';
      btnFixed.className = `choice-btn ${state.scheduleType === 'fixed' ? 'active' : ''}`;
      btnFixed.textContent = `Fixed Ratio (Every 3) • ${state.fixedTrials}/6`;
      btnFixed.disabled = state.testingPause;
      btnFixed.addEventListener('click', () => this.emit('schedule-select', 'fixed'));

      const btnVar = document.createElement('button');
      btnVar.type = 'button';
      btnVar.className = `choice-btn ${state.scheduleType === 'variable' ? 'active' : ''}`;
      btnVar.textContent = `Variable Ratio (Surprise!) • ${state.variableTrials}/6`;
      btnVar.disabled = state.testingPause;
      btnVar.addEventListener('click', () => this.emit('schedule-select', 'variable'));

      topRow.append(btnFixed, btnVar);

      const actionRow = document.createElement('div');
      actionRow.className = 'stage3-row';

      const btnTrial = document.createElement('button');
      btnTrial.type = 'button';
      btnTrial.className = 'choice-btn primary';
      btnTrial.textContent = state.testingPause
        ? `Pause Step ${state.pauseStep}/3 (No Treat)`
        : '🐾 Practice Sit Trial';
      btnTrial.addEventListener('click', () => this.emit('schedule-trial'));
      actionRow.appendChild(btnTrial);

      const bothReady = state.fixedTrials >= 3 && state.variableTrials >= 3;
      if (bothReady && !state.testingPause && !state.canAdvanceToClassroom) {
        const btnPause = document.createElement('button');
        btnPause.type = 'button';
        btnPause.className = 'choice-btn coral';
        btnPause.textContent = '⏸ Test No-Reward Pause!';
        btnPause.addEventListener('click', () => this.emit('schedule-pause-test'));
        actionRow.appendChild(btnPause);
      }

      if (state.canAdvanceToClassroom) {
        const btnNext = document.createElement('button');
        btnNext.type = 'button';
        btnNext.className = 'choice-btn sky';
        btnNext.textContent = '🏫 Classroom Habit Board →';
        btnNext.addEventListener('click', () => this.emit('enter-classroom-board'));
        actionRow.appendChild(btnNext);
      }

      this.stage3Panel.append(topRow, actionRow);
    } else if (state.mode === 'classroom' && state.classroomScenario) {
      const scenario = state.classroomScenario;
      const row = document.createElement('div');
      row.className = 'stage3-row';

      for (const opt of scenario.options) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.innerHTML = `<div>${opt.label}</div><div style="font-size:12px;font-weight:400;opacity:0.85;">${opt.detail}</div>`;
        btn.addEventListener('click', () => this.emit('classroom-choice', opt.id));
        row.appendChild(btn);
      }
      this.stage3Panel.appendChild(row);
    }
  }

  showCompletion(score: number, unlocked: ConceptId[]): void {
    this.stage3Panel.classList.add('hidden');
    this.promptBanner.classList.add('hidden');
    this.completeSummary.textContent = `You earned ★ ${score} Habit Stars helping Barnaby and designing humane classroom habit loops!`;
    this.completeBadges.innerHTML = '';
    for (const id of unlocked) {
      const tag = document.createElement('span');
      tag.className = 'mini-tag';
      tag.textContent = `✓ ${CONCEPTS[id].title}`;
      this.completeBadges.appendChild(tag);
    }
    this.completeModal.classList.remove('hidden');
  }
}
