import EventEmitter from 'eventemitter3';
import { CASE_ORDER, CASE_STUDIES, SUMMIT_ROUNDS } from '../data/cases';
import { CONCEPT_ORDER, CONCEPTS } from '../data/concepts';
import { CaseId, Clue, ConceptId, SaveStateData } from '../types';
import { SoundController } from '../audio/SoundController';

interface TutorialStep {
  tag: string;
  title: string;
  text: string;
  actionLabel: string;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    tag: 'Step 1 of 4 • Meet The Social Lens',
    title: 'Connect Personal Stories to Public Systems',
    text: 'You are in Alderbrook (pop. 100,000). Right now you are zoomed into Maya Lin’s apartment—her Micro-level personal biography.',
    actionLabel: 'Next: Try the Lens',
  },
  {
    tag: 'Step 2 of 4 • Slide Between Scales',
    title: 'Zoom Out to See the Whole Town',
    text: 'Drag the Dual-Scale Zoom slider at the bottom (or tap MACRO • Structure) to zoom out from Maya’s kitchen to Alderbrook’s factories and zoning map.',
    actionLabel: 'Zoom to Macro',
  },
  {
    tag: 'Step 3 of 4 • Gather Clues',
    title: 'Inspect Glowing Pins & Field Tools',
    text: 'Tap glowing amber pins (Micro) and teal pins (Macro) in the scene—or open Interview Log and Town Data—to gather clues from both scales.',
    actionLabel: 'Inspect First Clue',
  },
  {
    tag: 'Step 4 of 4 • Link & Solve',
    title: 'Unlock Systemic Policies & The Summit',
    text: 'Once you find at least 2 Micro and 2 Macro clues, click Link & Solve to connect the Personal Trouble to the Public Issue and light up the Town Policy Map!',
    actionLabel: 'Start Investigating',
  },
];

export class HudController {
  private bus: EventEmitter;
  private sound: SoundController;
  private state!: SaveStateData;

  private titleOverlay: HTMLElement;
  private uiRoot: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnContinue: HTMLButtonElement;
  private hudScore: HTMLElement;
  private btnMute: HTMLButtonElement;
  private btnPolicyMap: HTMLButtonElement;
  private btnSummit: HTMLButtonElement;
  private btnGlossary: HTMLButtonElement;

  private residentAvatar: HTMLImageElement;
  private caseTitle: HTMLElement;
  private caseSub: HTMLElement;
  private microCount: HTMLElement;
  private macroCount: HTMLElement;
  private btnInterview: HTMLButtonElement;
  private btnClueBoard: HTMLButtonElement;
  private btnSolveCase: HTMLButtonElement;

  private inspectorCard: HTMLElement;
  private inspectorTag: HTMLElement;
  private inspectorTitle: HTMLElement;
  private inspectorBody: HTMLElement;
  private btnCloseInspector: HTMLButtonElement;

  private zoomSlider: HTMLInputElement;
  private zoomReadout: HTMLElement;
  private btnZoomMicro: HTMLButtonElement;
  private btnZoomMacro: HTMLButtonElement;
  private btnZoomMinus: HTMLButtonElement;
  private btnZoomPlus: HTMLButtonElement;

  private tutorialBanner: HTMLElement;
  private tutorialStepTag: HTMLElement;
  private tutorialTitle: HTMLElement;
  private tutorialText: HTMLElement;
  private btnTutorialSkip: HTMLButtonElement;
  private btnTutorialNext: HTMLButtonElement;

  private modalBackdrop: HTMLElement;
  private modalTag: HTMLElement;
  private modalTitle: HTMLElement;
  private modalContent: HTMLElement;
  private btnCloseModal: HTMLButtonElement;

  private summitRoundIndex = 0;
  private summitPendingScore = 0;

  constructor(bus: EventEmitter, sound: SoundController) {
    this.bus = bus;
    this.sound = sound;

    this.titleOverlay = this.el('title-overlay');
    this.uiRoot = this.el('ui-root');
    this.btnStart = this.el('btn-start-game') as HTMLButtonElement;
    this.btnContinue = this.el('btn-continue-game') as HTMLButtonElement;
    this.hudScore = this.el('hud-score');
    this.btnMute = this.el('btn-mute') as HTMLButtonElement;
    this.btnPolicyMap = this.el('btn-policy-map') as HTMLButtonElement;
    this.btnSummit = this.el('btn-summit') as HTMLButtonElement;
    this.btnGlossary = this.el('btn-glossary') as HTMLButtonElement;

    this.residentAvatar = this.el('resident-avatar') as HTMLImageElement;
    this.caseTitle = this.el('case-title');
    this.caseSub = this.el('case-sub');
    this.microCount = this.el('micro-count');
    this.macroCount = this.el('macro-count');
    this.btnInterview = this.el('btn-interview') as HTMLButtonElement;
    this.btnClueBoard = this.el('btn-clue-board') as HTMLButtonElement;
    this.btnSolveCase = this.el('btn-solve-case') as HTMLButtonElement;

    this.inspectorCard = this.el('inspector-card');
    this.inspectorTag = this.el('inspector-tag');
    this.inspectorTitle = this.el('inspector-title');
    this.inspectorBody = this.el('inspector-body');
    this.btnCloseInspector = this.el('btn-close-inspector') as HTMLButtonElement;

    this.zoomSlider = this.el('zoom-slider') as HTMLInputElement;
    this.zoomReadout = this.el('zoom-readout');
    this.btnZoomMicro = this.el('btn-zoom-micro') as HTMLButtonElement;
    this.btnZoomMacro = this.el('btn-zoom-macro') as HTMLButtonElement;
    this.btnZoomMinus = this.el('btn-zoom-minus') as HTMLButtonElement;
    this.btnZoomPlus = this.el('btn-zoom-plus') as HTMLButtonElement;

    this.tutorialBanner = this.el('tutorial-banner');
    this.tutorialStepTag = this.el('tutorial-step-tag');
    this.tutorialTitle = this.el('tutorial-title');
    this.tutorialText = this.el('tutorial-text');
    this.btnTutorialSkip = this.el('btn-tutorial-skip') as HTMLButtonElement;
    this.btnTutorialNext = this.el('btn-tutorial-next') as HTMLButtonElement;

    this.modalBackdrop = this.el('modal-backdrop');
    this.modalTag = this.el('modal-tag');
    this.modalTitle = this.el('modal-title');
    this.modalContent = this.el('modal-content');
    this.btnCloseModal = this.el('btn-close-modal') as HTMLButtonElement;

    this.bindEvents();
  }

  private el(id: string): HTMLElement {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing HUD element #${id}`);
    return node;
  }

  public enableStart(hasSave: boolean): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = hasSave ? 'New Investigation' : 'Start Investigation';
    this.btnContinue.classList.toggle('hidden', !hasSave);
  }

  public showGameplay(state: SaveStateData): void {
    this.state = state;
    this.titleOverlay.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
    this.syncAll();
    if (!this.state.tutorialDone) {
      this.renderTutorial();
    } else {
      this.tutorialBanner.classList.remove('visible');
    }
  }

  public updateState(state: SaveStateData): void {
    this.state = state;
    this.syncAll();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.bus.emit('ui:startNew');
    });

    this.btnContinue.addEventListener('click', () => {
      this.sound.unlockAndStartBgm();
      this.sound.playClick();
      this.bus.emit('ui:continueSaved');
    });

    // Case study tabs
    document.querySelectorAll<HTMLButtonElement>('.case-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const id = tab.dataset.case as CaseId;
        this.sound.playClick();
        this.closeInspector();
        this.bus.emit('ui:selectCase', id);
      });
    });

    // Zoom controls
    this.zoomSlider.addEventListener('input', () => {
      const z = Number(this.zoomSlider.value) / 100;
      this.bus.emit('ui:zoomInput', z);
    });

    this.btnZoomMicro.addEventListener('click', () => {
      this.sound.playClick();
      this.bus.emit('ui:zoomInput', 0.1);
    });

    this.btnZoomMacro.addEventListener('click', () => {
      this.sound.playClick();
      this.bus.emit('ui:zoomInput', 0.9);
    });

    this.btnZoomMinus.addEventListener('click', () => {
      const next = Math.max(0, (Number(this.zoomSlider.value) - 18) / 100);
      this.bus.emit('ui:zoomInput', next);
    });

    this.btnZoomPlus.addEventListener('click', () => {
      const next = Math.min(1, (Number(this.zoomSlider.value) + 18) / 100);
      this.bus.emit('ui:zoomInput', next);
    });

    // Field tools
    this.btnInterview.addEventListener('click', () => {
      this.sound.playClick();
      this.openInterviewLog();
    });

    this.btnClueBoard.addEventListener('click', () => {
      this.sound.playClick();
      this.openClueBoard();
    });

    this.btnSolveCase.addEventListener('click', () => {
      this.sound.playClick();
      this.openLinkAndPolicyModal();
    });

    this.btnCloseInspector.addEventListener('click', () => {
      this.sound.playClick();
      this.closeInspector();
    });

    // Top-bar modals
    this.btnPolicyMap.addEventListener('click', () => {
      this.sound.playClick();
      this.openPolicyMapModal();
    });

    this.btnSummit.addEventListener('click', () => {
      this.sound.playClick();
      this.openSummitModal();
    });

    this.btnGlossary.addEventListener('click', () => {
      this.sound.playClick();
      this.openGlossaryModal();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.btnMute.textContent = muted ? 'Sound Off' : 'Sound On';
    });

    // Tutorial wizard buttons
    this.btnTutorialSkip.addEventListener('click', () => {
      this.sound.playClick();
      this.state.tutorialDone = true;
      this.tutorialBanner.classList.remove('visible');
      this.bus.emit('ui:tutorialFinished');
    });

    this.btnTutorialNext.addEventListener('click', () => {
      this.sound.playClick();
      this.advanceTutorial();
    });

    // Modal close
    this.btnCloseModal.addEventListener('click', () => {
      this.sound.playClick();
      this.closeModal();
    });

    this.modalBackdrop.addEventListener('click', (ev) => {
      if (ev.target === this.modalBackdrop) {
        this.sound.playClick();
        this.closeModal();
      }
    });
  }

  public syncAll(): void {
    if (!this.state) return;

    // Update mute label
    this.btnMute.textContent = this.sound.isMuted() ? 'Sound Off' : 'Sound On';

    // Overall Well-Being average
    const m = this.state.metrics;
    const avg = Math.round((m.housing + m.education + m.health + m.trust) / 4);
    this.hudScore.textContent = `${avg}%`;

    // Case tabs
    document.querySelectorAll<HTMLButtonElement>('.case-tab').forEach((tab) => {
      const id = tab.dataset.case as CaseId;
      tab.classList.toggle('active', id === this.state.activeCase);
      tab.classList.toggle('solved', this.state.cases[id].solved);
    });

    // Highlight Summit button once all 3 cases are solved
    const solvedCount = CASE_ORDER.filter((id) => this.state.cases[id].solved).length;
    this.btnSummit.classList.toggle('highlight', solvedCount === 3 && !this.state.summitCompleted);
    this.btnSummit.textContent = this.state.summitCompleted
      ? 'Summit ✓'
      : solvedCount === 3
        ? 'Join Summit!'
        : `Summit (${solvedCount}/3)`;

    // Active Case Banner
    const c = CASE_STUDIES[this.state.activeCase];
    const prog = this.state.cases[this.state.activeCase];
    this.residentAvatar.src = c.residentPortrait;
    this.residentAvatar.alt = c.residentName;
    this.caseTitle.textContent = c.title;
    this.caseSub.textContent = prog.solved
      ? `${c.domain} • Solved! Policy added to map`
      : `${c.domain} • Inspect Micro & Macro clues`;

    const microFound = c.clues.filter(
      (cl) => cl.scale === 'micro' && prog.discoveredClues.includes(cl.id),
    ).length;
    const macroFound = c.clues.filter(
      (cl) => cl.scale === 'macro' && prog.discoveredClues.includes(cl.id),
    ).length;

    this.microCount.textContent = `${microFound}/3`;
    this.macroCount.textContent = `${macroFound}/3`;

    const readyToSolve = microFound >= 2 && macroFound >= 2;
    this.btnSolveCase.classList.toggle('hidden', !readyToSolve && !prog.solved);
    this.btnSolveCase.textContent = prog.solved ? 'Review Policy' : 'Link & Solve';

    this.syncZoomDisplay(this.state.zoom);
  }

  public syncZoomDisplay(zoom: number): void {
    const pct = Math.round(zoom * 100);
    if (Number(this.zoomSlider.value) !== pct) {
      this.zoomSlider.value = String(pct);
    }

    this.btnZoomMicro.classList.remove('micro-active');
    this.btnZoomMacro.classList.remove('macro-active');

    if (zoom < 0.4) {
      this.btnZoomMicro.classList.add('micro-active');
      this.zoomReadout.textContent = '1 : 1 Person (Micro)';
    } else if (zoom > 0.6) {
      this.btnZoomMacro.classList.add('macro-active');
      this.zoomReadout.textContent = '1 : 100,000 Town (Macro)';
    } else {
      this.zoomReadout.textContent = 'Sociological Bridge';
    }
  }

  public showClueInspector(clue: Clue): void {
    const isMicro = clue.scale === 'micro';
    this.inspectorTag.className = `scale-tag ${isMicro ? 'micro' : 'macro'}`;
    this.inspectorTag.textContent = isMicro ? 'Micro • Personal Biography' : 'Macro • Public Structure';
    this.inspectorTitle.textContent = clue.title;

    let html = `<p><strong>${clue.summary}</strong></p><p>${clue.detail}</p>`;
    if (clue.quote) {
      html += `<div class="inspector-quote">${clue.quote}</div>`;
    }
    if (clue.dataStat) {
      html += `<div class="inspector-stat">${clue.dataStat}</div>`;
    }
    this.inspectorBody.innerHTML = html;
    this.tutorialBanner.classList.remove('visible');
    this.inspectorCard.classList.add('open');

    // Auto-advance tutorial step 3 if user clicked a clue
    if (this.state && !this.state.tutorialDone && this.state.tutorialStep === 2) {
      this.state.tutorialStep = 3;
    }
  }

  public openInterviewLog(): void {
    const c = CASE_STUDIES[this.state.activeCase];
    this.inspectorTag.className = 'scale-tag micro';
    this.inspectorTag.textContent = `Resident Interview Log • ${c.residentName}`;
    this.inspectorTitle.textContent = c.residentRole;

    let html = `<p>${c.interviewIntro}</p>`;
    for (const line of c.interviewLines) {
      html += `<div class="inspector-quote"><strong>${line.speaker}:</strong> ${line.text}</div>`;
    }
    html += `<button id="btn-jump-micro" class="btn btn-secondary btn-sm" style="margin-top:6px;">Zoom to ${c.residentName}'s Home</button>`;

    this.inspectorBody.innerHTML = html;
    this.tutorialBanner.classList.remove('visible');
    this.inspectorCard.classList.add('open');

    const jumpBtn = document.getElementById('btn-jump-micro');
    jumpBtn?.addEventListener('click', () => {
      this.sound.playClick();
      this.bus.emit('ui:zoomInput', 0.1);
    });
  }

  public openClueBoard(): void {
    const c = CASE_STUDIES[this.state.activeCase];
    const prog = this.state.cases[this.state.activeCase];
    this.inspectorTag.className = 'scale-tag macro';
    this.inspectorTag.textContent = `Town Data & Clue Board • ${c.domain}`;
    this.inspectorTitle.textContent = 'Collected Evidence';

    let html = `<p>Tap any clue below to zoom straight to its scale and inspect the evidence:</p>`;
    for (const cl of c.clues) {
      const found = prog.discoveredClues.includes(cl.id);
      html += `
        <div class="clue-list-item ${found ? 'found' : ''}" data-clue-id="${cl.id}">
          <div>
            <strong>${cl.label}</strong>
            <div style="font-size:12px;color:#4c5d6b;">${cl.scale === 'micro' ? 'Micro (Personal)' : 'Macro (Town)'}</div>
          </div>
          <span class="badge">${found ? 'Found ✓' : 'Inspect'}</span>
        </div>
      `;
    }
    this.inspectorBody.innerHTML = html;
    this.tutorialBanner.classList.remove('visible');
    this.inspectorCard.classList.add('open');

    this.inspectorBody.querySelectorAll<HTMLElement>('.clue-list-item').forEach((item) => {
      item.addEventListener('click', () => {
        const clueId = item.dataset.clueId;
        const clue = c.clues.find((x) => x.id === clueId);
        if (!clue) return;
        this.bus.emit('ui:zoomInput', clue.scale === 'micro' ? 0.1 : 0.9);
        this.bus.emit('scene:clueClicked', clue);
      });
    });
  }

  public closeInspector(): void {
    this.inspectorCard.classList.remove('open');
    if (this.state && !this.state.tutorialDone) {
      this.renderTutorial();
    }
  }

  private renderTutorial(): void {
    const step = TUTORIAL_STEPS[this.state.tutorialStep];
    if (!step) {
      this.tutorialBanner.classList.remove('visible');
      return;
    }
    this.tutorialStepTag.textContent = step.tag;
    this.tutorialTitle.textContent = step.title;
    this.tutorialText.textContent = step.text;
    this.btnTutorialNext.textContent = step.actionLabel;
    this.tutorialBanner.classList.add('visible');
  }

  public notifyZoomMovedInTutorial(zoom: number): void {
    if (!this.state || this.state.tutorialDone) return;
    if (this.state.tutorialStep === 1 && zoom >= 0.65) {
      this.state.tutorialStep = 2;
      this.renderTutorial();
    }
  }

  private advanceTutorial(): void {
    if (this.state.tutorialStep === 0) {
      this.state.tutorialStep = 1;
      this.renderTutorial();
      return;
    }
    if (this.state.tutorialStep === 1) {
      this.bus.emit('ui:zoomInput', 0.88);
      this.state.tutorialStep = 2;
      this.renderTutorial();
      return;
    }
    if (this.state.tutorialStep === 2) {
      const firstMacro = CASE_STUDIES[this.state.activeCase].clues.find((c) => c.scale === 'macro');
      if (firstMacro) {
        this.bus.emit('scene:clueClicked', firstMacro);
      }
      this.state.tutorialStep = 3;
      this.renderTutorial();
      return;
    }
    this.state.tutorialDone = true;
    this.tutorialBanner.classList.remove('visible');
    this.bus.emit('ui:tutorialFinished');
  }

  /** Auto-triggered concept popup when a new sociological term is encountered */
  public maybeShowConceptPopup(id: ConceptId): boolean {
    if (!this.state || this.state.seenConcepts.includes(id)) return false;
    this.state.seenConcepts.push(id);
    this.sound.playPopup();

    const def = CONCEPTS[id];
    this.modalTag.className = 'scale-tag macro';
    this.modalTag.textContent = `New Concept • ${def.shortTag}`;
    this.modalTitle.textContent = def.term;
    this.modalContent.innerHTML = `
      <p class="modal-lead">${def.plainDefinition}</p>
      <div class="concept-example">
        <strong>In Everyday Life:</strong><br>${def.everydayExample}
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button id="btn-concept-ok" class="btn btn-primary">Got It!</button>
      </div>
    `;
    this.openModal();

    document.getElementById('btn-concept-ok')?.addEventListener('click', () => {
      this.sound.playClick();
      this.closeModal();
    });
    this.bus.emit('ui:conceptSeen', id);
    return true;
  }

  public openLinkAndPolicyModal(): void {
    const c = CASE_STUDIES[this.state.activeCase];
    const prog = this.state.cases[this.state.activeCase];

    if (!prog.linked) {
      this.renderLinkStep(c.id);
    } else {
      this.renderPolicyStep(c.id);
    }
  }

  private renderLinkStep(caseId: CaseId): void {
    const c = CASE_STUDIES[caseId];
    this.modalTag.className = 'scale-tag micro';
    this.modalTag.textContent = `Step 1 • Connect Micro & Macro (${c.domain})`;
    this.modalTitle.textContent = 'Link Personal Trouble to Public Issue';

    let optionsHtml = '';
    for (const opt of c.linkOptions) {
      optionsHtml += `
        <button class="option-card" data-link-id="${opt.id}">
          <strong>${opt.title}</strong>
          <span>${opt.description}</span>
        </button>
      `;
    }

    this.modalContent.innerHTML = `
      <p class="modal-lead">${c.linkPrompt}</p>
      <div class="option-list">${optionsHtml}</div>
      <div id="link-feedback" class="feedback-box"></div>
    `;
    this.openModal();

    this.modalContent.querySelectorAll<HTMLButtonElement>('.option-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const opt = c.linkOptions.find((o) => o.id === btn.dataset.linkId);
        if (!opt) return;
        const fb = document.getElementById('link-feedback')!;
        if (opt.isCorrect) {
          this.sound.playLink();
          btn.classList.add('correct');
          fb.className = 'feedback-box visible success';
          fb.innerHTML = `<strong>Connection Unlocked!</strong> ${opt.feedback}
            <div style="margin-top:10px;"><button id="btn-to-policy" class="btn btn-primary btn-sm">Choose Systemic Policy →</button></div>`;
          this.bus.emit('ui:caseLinked', caseId);
          document.getElementById('btn-to-policy')?.addEventListener('click', () => {
            this.sound.playClick();
            this.renderPolicyStep(caseId);
          });
        } else {
          this.sound.playNudge();
          btn.classList.add('nudge');
          fb.className = 'feedback-box visible info';
          fb.textContent = opt.feedback;
        }
      });
    });
  }

  private renderPolicyStep(caseId: CaseId): void {
    const c = CASE_STUDIES[caseId];
    const prog = this.state.cases[caseId];
    this.modalTag.className = 'scale-tag macro';
    this.modalTag.textContent = `Step 2 • Structural Solution (${c.domain})`;
    this.modalTitle.textContent = 'Select a Public Policy for Alderbrook';

    let optionsHtml = '';
    for (const pol of c.policies) {
      const selected = prog.chosenPolicyId === pol.id ? 'selected' : '';
      optionsHtml += `
        <button class="option-card ${selected}" data-policy-id="${pol.id}">
          <strong>${pol.title}</strong>
          <span>${pol.summary}</span>
        </button>
      `;
    }

    this.modalContent.innerHTML = `
      <p class="modal-lead">${c.policyPrompt}</p>
      <div class="option-list">${optionsHtml}</div>
      <div id="policy-feedback" class="feedback-box"></div>
    `;
    this.openModal();

    this.modalContent.querySelectorAll<HTMLButtonElement>('.option-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pol = c.policies.find((p) => p.id === btn.dataset.policyId);
        if (!pol) return;

        this.modalContent.querySelectorAll('.option-card').forEach((el) => el.classList.remove('selected', 'correct', 'nudge'));
        btn.classList.add(pol.kind === 'systemic' ? 'correct' : 'nudge');

        if (pol.kind === 'systemic') {
          this.sound.playPolicy();
        } else {
          this.sound.playClick();
        }

        this.bus.emit('ui:policyChosen', { caseId, policyId: pol.id });

        const fb = document.getElementById('policy-feedback')!;
        fb.className = `feedback-box visible ${pol.kind === 'systemic' ? 'success' : 'info'}`;

        const nextUnsolved = CASE_ORDER.find((id) => id !== caseId && !this.state.cases[id].solved);
        const nextBtnHtml = nextUnsolved
          ? `<button id="btn-next-case" class="btn btn-primary btn-sm">Next Case: ${CASE_STUDIES[nextUnsolved].domain} →</button>`
          : `<button id="btn-open-map-after" class="btn btn-amber btn-sm">View Town Policy Map →</button>`;

        fb.innerHTML = `
          <strong>${pol.unlockedPolicyName}</strong><br>${pol.feedback}
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
            ${nextBtnHtml}
            <button id="btn-done-policy" class="btn btn-secondary btn-sm">Back to Lens</button>
          </div>
        `;

        document.getElementById('btn-next-case')?.addEventListener('click', () => {
          this.sound.playClick();
          this.closeModal();
          if (nextUnsolved) this.bus.emit('ui:selectCase', nextUnsolved);
        });
        document.getElementById('btn-open-map-after')?.addEventListener('click', () => {
          this.sound.playClick();
          this.openPolicyMapModal();
        });
        document.getElementById('btn-done-policy')?.addEventListener('click', () => {
          this.sound.playClick();
          this.closeModal();
        });
      });
    });
  }

  public openPolicyMapModal(): void {
    const hSolved = this.state.cases.housing.solved;
    const eSolved = this.state.cases.education.solved;
    const heSolved = this.state.cases.health.solved;
    const solvedCount = [hSolved, eSolved, heSolved].filter(Boolean).length;

    const getPolicyName = (id: CaseId): string => {
      const pid = this.state.cases[id].chosenPolicyId;
      const found = CASE_STUDIES[id].policies.find((p) => p.id === pid);
      return found ? found.unlockedPolicyName : 'Investigate Case to Unlock';
    };

    this.modalTag.className = 'scale-tag macro';
    this.modalTag.textContent = `Town Policy Map • ${solvedCount}/3 Systems Connected`;
    this.modalTitle.textContent = 'How Alderbrook’s Systems Connect';

    const m = this.state.metrics;
    this.modalContent.innerHTML = `
      <p class="modal-lead">
        No public issue stands alone. Solving each case study lights up how housing, schools, transit, jobs, and clean air reinforce one another across Alderbrook.
      </p>
      <div class="policy-map-wrap">
        <svg viewBox="0 0 600 250" role="img" aria-label="Alderbrook Town Policy Map">
          <!-- Connection lines -->
          <line x1="102" y1="88" x2="300" y2="52" stroke="${hSolved && eSolved ? '#1e7f7c' : '#c6bfb0'}" stroke-width="${hSolved && eSolved ? 5 : 2.5}" stroke-dasharray="${hSolved && eSolved ? '' : '6 6'}" />
          <line x1="300" y1="52" x2="498" y2="88" stroke="${eSolved && heSolved ? '#1e7f7c' : '#c6bfb0'}" stroke-width="${eSolved && heSolved ? 5 : 2.5}" stroke-dasharray="${eSolved && heSolved ? '' : '6 6'}" />
          <line x1="102" y1="88" x2="498" y2="88" stroke="${hSolved && heSolved ? '#d9822b' : '#c6bfb0'}" stroke-width="${hSolved && heSolved ? 4 : 2}" stroke-dasharray="${hSolved && heSolved ? '' : '6 6'}" />
          <line x1="102" y1="88" x2="300" y2="192" stroke="${hSolved ? '#2e8b57' : '#c6bfb0'}" stroke-width="${hSolved ? 4 : 2}" />
          <line x1="300" y1="52" x2="300" y2="192" stroke="${eSolved ? '#2e8b57' : '#c6bfb0'}" stroke-width="${eSolved ? 4 : 2}" />
          <line x1="498" y1="88" x2="300" y2="192" stroke="${heSolved ? '#2e8b57' : '#c6bfb0'}" stroke-width="${heSolved ? 4 : 2}" />

          <!-- Housing Node -->
          <rect x="16" y="54" width="172" height="76" rx="14" fill="${hSolved ? '#e1f6e9' : '#fffdf8'}" stroke="${hSolved ? '#2e8b57' : '#d9822b'}" stroke-width="2.5" />
          <text x="102" y="81" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="14.5" font-weight="700" fill="#22303c">Housing &amp; Jobs</text>
          <text x="102" y="103" text-anchor="middle" font-family="VarelaBody, sans-serif" font-size="11" fill="#4c5d6b">${getPolicyName('housing')}</text>

          <!-- Education Node -->
          <rect x="214" y="14" width="172" height="76" rx="14" fill="${eSolved ? '#e1f6e9' : '#fffdf8'}" stroke="${eSolved ? '#2e8b57' : '#1e7f7c'}" stroke-width="2.5" />
          <text x="300" y="41" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="14.5" font-weight="700" fill="#22303c">Education &amp; Wi-Fi</text>
          <text x="300" y="63" text-anchor="middle" font-family="VarelaBody, sans-serif" font-size="11" fill="#4c5d6b">${getPolicyName('education')}</text>

          <!-- Health Node -->
          <rect x="412" y="54" width="172" height="76" rx="14" fill="${heSolved ? '#e1f6e9' : '#fffdf8'}" stroke="${heSolved ? '#2e8b57' : '#c85a3a'}" stroke-width="2.5" />
          <text x="498" y="81" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="14.5" font-weight="700" fill="#22303c">Health &amp; Air</text>
          <text x="498" y="103" text-anchor="middle" font-family="VarelaBody, sans-serif" font-size="11" fill="#4c5d6b">${getPolicyName('health')}</text>

          <!-- Central Alderbrook Hub -->
          <rect x="195" y="158" width="210" height="68" rx="16" fill="#22303c" />
          <text x="300" y="185" text-anchor="middle" font-family="SpectralDisplay, serif" font-size="15" font-weight="700" fill="#faf6ee">Alderbrook Community</text>
          <text x="300" y="207" text-anchor="middle" font-family="SpaceData, monospace" font-size="11.5" fill="#f5d77f">${solvedCount === 3 ? 'Ready for Community Summit!' : `${3 - solvedCount} Case(s) Remaining`}</text>
        </svg>
      </div>
      <div class="meter-grid">
        ${this.renderMeter('Housing Stability', m.housing)}
        ${this.renderMeter('Education Equity', m.education)}
        ${this.renderMeter('Community Health', m.health)}
        ${this.renderMeter('Civic Trust', m.trust)}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:8px;">
        ${solvedCount === 3 ? '<button id="btn-launch-summit" class="btn btn-amber">Launch Community Summit →</button>' : ''}
        <button id="btn-close-map" class="btn btn-secondary">Close Map</button>
      </div>
    `;
    this.openModal();

    document.getElementById('btn-launch-summit')?.addEventListener('click', () => {
      this.sound.playClick();
      this.openSummitModal();
    });
    document.getElementById('btn-close-map')?.addEventListener('click', () => {
      this.sound.playClick();
      this.closeModal();
    });
  }

  public openSummitModal(): void {
    const solvedCount = CASE_ORDER.filter((id) => this.state.cases[id].solved).length;
    if (solvedCount < 3 && !this.state.summitCompleted) {
      this.modalTag.className = 'scale-tag micro';
      this.modalTag.textContent = 'Community Summit • Locked';
      this.modalTitle.textContent = 'Complete All 3 Case Studies First';
      this.modalContent.innerHTML = `
        <p class="modal-lead">
          Before advising the Alderbrook Community Summit, investigate and solve all three case studies
          (<strong>Housing</strong>, <strong>Education</strong>, and <strong>Health</strong>) so your policy recommendations are backed by real evidence.
        </p>
        <p style="font-size:14px;">Progress so far: <strong>${solvedCount} of 3 cases solved</strong>.</p>
        <div style="display:flex;justify-content:flex-end;margin-top:14px;">
          <button id="btn-summit-back" class="btn btn-primary">Return to Investigation</button>
        </div>
      `;
      this.openModal();
      document.getElementById('btn-summit-back')?.addEventListener('click', () => {
        this.sound.playClick();
        this.closeModal();
      });
      return;
    }

    this.summitRoundIndex = 0;
    this.summitPendingScore = 0;
    this.renderSummitRound();
  }

  private renderSummitRound(): void {
    const round = SUMMIT_ROUNDS[this.summitRoundIndex];
    if (!round) {
      this.renderSummitSummary();
      return;
    }

    this.modalTag.className = 'scale-tag macro';
    this.modalTag.textContent = `Community Summit • Debate ${this.summitRoundIndex + 1} of ${SUMMIT_ROUNDS.length}`;
    this.modalTitle.textContent = round.topic;

    let choicesHtml = '';
    for (const ch of round.choices) {
      choicesHtml += `
        <button class="option-card" data-summit-choice="${ch.id}">
          <strong>${ch.label}</strong>
          <span>${ch.description}</span>
        </button>
      `;
    }

    this.modalContent.innerHTML = `
      <div class="inspector-quote"><strong>${round.speaker}:</strong> ${round.dilemma}</div>
      <div class="option-list">${choicesHtml}</div>
      <div id="summit-feedback" class="feedback-box"></div>
    `;
    this.openModal();

    let voted = false;
    this.modalContent.querySelectorAll<HTMLButtonElement>('.option-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (voted) return;
        voted = true;
        const ch = round.choices.find((x) => x.id === btn.dataset.summitChoice);
        if (!ch) return;

        btn.classList.add(ch.approach === 'systemic' ? 'correct' : 'nudge');
        if (ch.approach === 'systemic') {
          this.sound.playPolicy();
          this.summitPendingScore += 35;
        } else if (ch.approach === 'compromise') {
          this.sound.playClick();
          this.summitPendingScore += 18;
        } else {
          this.sound.playNudge();
          this.summitPendingScore += 5;
        }

        this.bus.emit('ui:summitVote', ch.deltas);

        const fb = document.getElementById('summit-feedback')!;
        fb.className = `feedback-box visible ${ch.approach === 'systemic' ? 'success' : 'info'}`;
        fb.innerHTML = `
          <strong>Town Hall Outcome:</strong> ${ch.outcome}
          <div style="margin-top:10px;">
            <button id="btn-summit-next" class="btn btn-primary btn-sm">
              ${this.summitRoundIndex + 1 < SUMMIT_ROUNDS.length ? 'Next Debate Motion →' : 'See Alderbrook Future Report →'}
            </button>
          </div>
        `;

        document.getElementById('btn-summit-next')?.addEventListener('click', () => {
          this.sound.playClick();
          this.summitRoundIndex += 1;
          this.renderSummitRound();
        });
      });
    });
  }

  private renderSummitSummary(): void {
    this.sound.playPolicy();
    this.bus.emit('ui:summitCompleted', this.summitPendingScore);
    const m = this.state.metrics;
    const avg = Math.round((m.housing + m.education + m.health + m.trust) / 4);

    const verdict =
      avg >= 80
        ? 'Thriving Systemic Renewal! By pairing individual empathy with structural solutions, Alderbrook transformed into a resilient, equitable town.'
        : avg >= 60
          ? 'Steady Civic Progress! Your policies eased immediate pressures, though deeper structural reforms could help even more neighbors.'
          : 'Unfinished Work! Individual tips alone could not fix town-wide structural gaps—try replaying to test stronger systemic policies.';

    this.modalTag.className = 'scale-tag macro';
    this.modalTag.textContent = 'Alderbrook Future Report';
    this.modalTitle.textContent = `Community Well-Being: ${avg}%`;
    this.modalContent.innerHTML = `
      <p class="modal-lead">${verdict}</p>
      <div class="meter-grid">
        ${this.renderMeter('Housing Stability', m.housing)}
        ${this.renderMeter('Education Equity', m.education)}
        ${this.renderMeter('Community Health', m.health)}
        ${this.renderMeter('Civic Trust', m.trust)}
      </div>
      <div class="concept-example">
        <strong>Sociologist Takeaway:</strong> Whenever thousands of residents face the same struggle at once, zooming out with the Sociological Imagination reveals structural solutions that lift the entire community.
      </div>
      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;">
        <button id="btn-replay-all" class="btn btn-secondary">Start Fresh Run</button>
        <button id="btn-keep-exploring" class="btn btn-primary">Keep Exploring Alderbrook</button>
      </div>
    `;

    document.getElementById('btn-replay-all')?.addEventListener('click', () => {
      this.sound.playClick();
      this.closeModal();
      this.bus.emit('ui:startNew');
    });
    document.getElementById('btn-keep-exploring')?.addEventListener('click', () => {
      this.sound.playClick();
      this.closeModal();
    });
  }

  public openGlossaryModal(): void {
    this.modalTag.className = 'scale-tag macro';
    this.modalTag.textContent = 'Plain-Language Guide';
    this.modalTitle.textContent = 'Sociology Concepts Glossary';

    let cards = '';
    for (const id of CONCEPT_ORDER) {
      const def = CONCEPTS[id];
      cards += `
        <div class="option-card" style="cursor:default;">
          <strong>${def.term} <span style="font-size:12px;color:#1e7f7c;font-weight:400;">(${def.shortTag})</span></strong>
          <span>${def.plainDefinition}<br><em>Example: ${def.everydayExample}</em></span>
        </div>
      `;
    }

    this.modalContent.innerHTML = `<div class="option-list">${cards}</div>`;
    this.openModal();
  }

  private renderMeter(label: string, value: number): string {
    const v = Math.max(0, Math.min(100, Math.round(value)));
    return `
      <div class="meter-box">
        <div class="meter-box-head"><span>${label}</span><span>${v}%</span></div>
        <div class="meter-track"><div class="meter-fill" style="width:${v}%;"></div></div>
      </div>
    `;
  }

  private openModal(): void {
    this.modalBackdrop.classList.add('open');
  }

  public closeModal(): void {
    this.modalBackdrop.classList.remove('open');
  }
}
