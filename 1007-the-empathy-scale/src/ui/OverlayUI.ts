import EventEmitter from 'eventemitter3';
import { SCENARIOS } from '../data/scenarios';
import type { DialogueOption, MediationLogEntry, ScenarioData } from '../types';

export interface UIEvents {
  start: [];
  cardHint: [clueIndex: number];
  openRewriter: [];
  selectDialogue: [optionIndex: number];
  nextScenario: [];
  toggleMute: [];
  playAgain: [];
  uiClick: [];
}

export class OverlayUI extends EventEmitter<UIEvents> {
  private uiOverlay = document.getElementById('ui-overlay')!;
  private titleScreen = document.getElementById('title-screen')!;
  private topHud = document.getElementById('top-hud')!;
  private bottomTray = document.getElementById('bottom-tray')!;
  private cardsGrid = document.getElementById('cards-grid')!;
  private snapBanner = document.getElementById('snap-quote-banner')!;
  private quoteBadge = document.getElementById('quote-badge')!;
  private quoteText = document.getElementById('quote-text')!;
  private tutorialHint = document.getElementById('tutorial-hint-pill')!;

  private hudScenarioLabel = document.getElementById('hud-scenario-label')!;
  private hudBiasName = document.getElementById('hud-bias-name')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudToolkitCount = document.getElementById('hud-toolkit-count')!;
  private muteLabel = document.getElementById('mute-label')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRewrite = document.getElementById('btn-rewrite') as HTMLButtonElement;
  private btnConceptHelp = document.getElementById('btn-concept-help') as HTMLButtonElement;
  private btnToolkit = document.getElementById('btn-toolkit') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  // Concept Wizard Modal
  private conceptModal = document.getElementById('concept-modal')!;
  private conceptKicker = document.getElementById('concept-kicker')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptDesc = document.getElementById('concept-desc')!;
  private conceptPlainBox = document.getElementById('concept-plain-box')!;
  private tutorialStepsBox = document.getElementById('tutorial-steps-box')!;
  private btnConceptClose = document.getElementById('btn-concept-close') as HTMLButtonElement;

  // Dialogue Rewriter Modal
  private rewriteModal = document.getElementById('rewrite-modal')!;
  private rewriteHarshQuote = document.getElementById('rewrite-harsh-quote')!;
  private rewriteContextChips = document.getElementById('rewrite-context-chips')!;
  private dialogueOptionsEl = document.getElementById('dialogue-options')!;
  private gradeResultBox = document.getElementById('grade-result-box')!;
  private gradeStamp = document.getElementById('grade-stamp')!;
  private gradeHeadline = document.getElementById('grade-headline')!;
  private gradeFeedback = document.getElementById('grade-feedback')!;
  private btnRewriteBack = document.getElementById('btn-rewrite-back') as HTMLButtonElement;
  private btnRewriteNext = document.getElementById('btn-rewrite-next') as HTMLButtonElement;

  // Toolkit & Log Modal
  private toolkitModal = document.getElementById('toolkit-modal')!;
  private toolkitList = document.getElementById('toolkit-list')!;
  private mediationLogList = document.getElementById('mediation-log-list')!;
  private btnToolkitClose = document.getElementById('btn-toolkit-close') as HTMLButtonElement;

  // Summary Modal
  private summaryModal = document.getElementById('summary-modal')!;
  private summaryDesc = document.getElementById('summary-desc')!;
  private summaryGrades = document.getElementById('summary-grades')!;
  private btnSummaryToolkit = document.getElementById('btn-summary-toolkit') as HTMLButtonElement;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  private currentScenario: ScenarioData = SCENARIOS[0];
  private cardElements: HTMLElement[] = [];

  constructor() {
    super();
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.emit('start');
    });

    this.btnRewrite.addEventListener('click', () => {
      this.emit('uiClick');
      this.emit('openRewriter');
    });

    this.btnConceptHelp.addEventListener('click', () => {
      this.emit('uiClick');
      this.showConceptWizard(this.currentScenario, false);
    });

    this.btnConceptClose.addEventListener('click', () => {
      this.emit('uiClick');
      this.conceptModal.classList.add('hidden');
      this.syncModalState();
    });

    this.btnRewriteBack.addEventListener('click', () => {
      this.emit('uiClick');
      this.rewriteModal.classList.add('hidden');
      this.syncModalState();
    });

    this.btnRewriteNext.addEventListener('click', () => {
      this.emit('uiClick');
      this.rewriteModal.classList.add('hidden');
      this.syncModalState();
      this.emit('nextScenario');
    });

    this.btnToolkit.addEventListener('click', () => {
      this.emit('uiClick');
      this.toolkitModal.classList.remove('hidden');
      this.syncModalState();
    });

    this.btnToolkitClose.addEventListener('click', () => {
      this.emit('uiClick');
      this.toolkitModal.classList.add('hidden');
      this.syncModalState();
    });

    this.btnMute.addEventListener('click', () => {
      this.emit('toggleMute');
    });

    this.btnSummaryToolkit.addEventListener('click', () => {
      this.emit('uiClick');
      this.toolkitModal.classList.remove('hidden');
      this.syncModalState();
    });

    this.btnPlayAgain.addEventListener('click', () => {
      this.emit('uiClick');
      this.summaryModal.classList.add('hidden');
      this.syncModalState();
      this.emit('playAgain');
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.conceptModal.classList.add('hidden');
        this.toolkitModal.classList.add('hidden');
        if (!this.rewriteModal.classList.contains('hidden')) {
          this.rewriteModal.classList.add('hidden');
        }
        this.syncModalState();
      }
    });
  }

  private syncModalState(): void {
    const anyModalOpen =
      !this.conceptModal.classList.contains('hidden') ||
      !this.rewriteModal.classList.contains('hidden') ||
      !this.toolkitModal.classList.contains('hidden') ||
      !this.summaryModal.classList.contains('hidden');
    this.uiOverlay.classList.toggle('modal-open', anyModalOpen);
  }

  public setStartReady(ready: boolean): void {
    this.btnStart.disabled = !ready;
  }

  public showPlayingUI(): void {
    this.titleScreen.classList.add('hidden');
    this.topHud.classList.remove('hidden');
    this.bottomTray.classList.remove('hidden');
    this.snapBanner.style.display = 'block';
  }

  public showTitleUI(): void {
    this.titleScreen.classList.remove('hidden');
    this.topHud.classList.add('hidden');
    this.bottomTray.classList.add('hidden');
    this.snapBanner.style.display = 'none';
    this.tutorialHint.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.rewriteModal.classList.add('hidden');
    this.toolkitModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.syncModalState();
  }

  public updateMuteButton(muted: boolean): void {
    this.muteLabel.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
  }

  public updateScore(score: number, unlockedCount: number): void {
    this.hudScore.textContent = String(score);
    this.hudToolkitCount.textContent = `${unlockedCount}/${SCENARIOS.length}`;
  }

  public renderScenario(scenario: ScenarioData): void {
    this.currentScenario = scenario;
    this.hudScenarioLabel.textContent = `Case ${scenario.caseNumber}/${SCENARIOS.length}: ${scenario.title}`;
    this.hudBiasName.textContent = scenario.concept.biasName;

    this.snapBanner.classList.remove('balanced');
    this.quoteBadge.textContent = 'Snap Judgment';
    this.quoteText.textContent = `${scenario.harshSpeaker}: ${scenario.harshQuote}`;

    this.btnRewrite.style.display = 'none';
    this.cardsGrid.innerHTML = '';
    this.cardElements = [];

    scenario.clues.forEach((clue, idx) => {
      const card = document.createElement('div');
      card.className = 'flip-card';
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.innerHTML = `
        <div class="flip-card-inner">
          <div class="flip-face flip-front">
            <div class="card-tag">Character Judgment #${idx + 1}</div>
            <div class="card-title">"${clue.harshTrait}"</div>
            <div class="card-sub">${clue.harshBlurb} (Tap glowing clue)</div>
          </div>
          <div class="flip-face flip-back">
            <div class="card-tag">Situational Context!</div>
            <div class="card-title">${clue.contextTitle}</div>
            <div class="card-sub">${clue.contextDetail}</div>
          </div>
        </div>
      `;

      const onTrigger = () => {
        if (!card.classList.contains('flipped')) {
          this.emit('uiClick');
          this.emit('cardHint', idx);
        }
      };
      card.addEventListener('click', onTrigger);
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onTrigger();
        }
      });

      this.cardsGrid.appendChild(card);
      this.cardElements.push(card);
    });
  }

  public setTutorialHint(message: string | null): void {
    if (!message) {
      this.tutorialHint.classList.add('hidden');
      this.tutorialHint.textContent = '';
    } else {
      this.tutorialHint.classList.remove('hidden');
      this.tutorialHint.textContent = message;
    }
  }

  public flipClueCard(clueIndex: number, totalFound: number, totalClues: number): void {
    const card = this.cardElements[clueIndex];
    if (card) {
      card.classList.add('flipped');
    }
    if (totalFound >= totalClues) {
      this.btnRewrite.style.display = 'inline-flex';
    }
  }

  public showConceptWizard(scenario: ScenarioData, includeTutorialSteps: boolean): void {
    this.conceptKicker.textContent = includeTutorialSteps
      ? 'Interactive Tutorial & Concept Guide'
      : scenario.concept.kicker;
    this.conceptTitle.textContent = scenario.concept.biasName;
    this.conceptDesc.textContent = scenario.concept.plainDefinition;
    this.conceptPlainBox.innerHTML = `
      <div style="margin-bottom:6px;"><strong>Everyday Example:</strong> ${scenario.concept.realLifeExample}</div>
      <div><strong>Mediator Tip:</strong> ${scenario.concept.howToSpot}</div>
    `;
    this.tutorialStepsBox.style.display = includeTutorialSteps ? 'grid' : 'none';
    this.btnConceptClose.textContent = includeTutorialSteps ? 'Start Investigating!' : 'Got It!';
    this.conceptModal.classList.remove('hidden');
    this.syncModalState();
  }

  public openDialogueRewriter(scenario: ScenarioData): void {
    this.rewriteHarshQuote.textContent = scenario.harshQuote;
    this.rewriteContextChips.innerHTML = scenario.clues
      .map((c) => `<span class="context-chip">&#10024; ${c.chipLabel}</span>`)
      .join('');

    this.gradeResultBox.classList.add('hidden');
    this.btnRewriteNext.style.display = 'none';
    this.dialogueOptionsEl.innerHTML = '';

    scenario.dialogueOptions.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'dialogue-option-btn';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        this.dialogueOptionsEl
          .querySelectorAll('.dialogue-option-btn')
          .forEach((el) => el.classList.remove('selected'));
        btn.classList.add('selected');
        this.emit('selectDialogue', idx);
      });
      this.dialogueOptionsEl.appendChild(btn);
    });

    this.rewriteModal.classList.remove('hidden');
    this.syncModalState();
  }

  public showDialogueGrade(option: DialogueOption, isLastScenario: boolean, toolkitTitle: string): void {
    this.gradeResultBox.classList.remove('hidden');
    this.gradeStamp.textContent = option.grade;
    this.gradeStamp.className = 'grade-stamp';
    if (option.grade.startsWith('A')) {
      this.gradeStamp.classList.add('grade-a');
    } else if (option.grade === 'B') {
      this.gradeStamp.classList.add('grade-b');
    } else {
      this.gradeStamp.classList.add('grade-c');
    }

    this.gradeHeadline.textContent = `${option.headline} (+${option.points} pts)`;
    this.gradeFeedback.textContent = `${option.feedback} Unlocked Real-World Tool: "${toolkitTitle}".`;

    this.btnRewriteNext.style.display = 'inline-flex';
    this.btnRewriteNext.textContent = isLastScenario
      ? 'Finish Mediation →'
      : 'Next Case →';

    // Also update top quote banner to reflect constructive rewrite
    this.snapBanner.classList.add('balanced');
    this.quoteBadge.textContent = `Rewritten (${option.grade})`;
    this.quoteText.textContent = option.text;

    this.btnRewriteNext.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  public renderToolkitAndLog(unlockedIds: string[], log: MediationLogEntry[]): void {
    this.toolkitList.innerHTML = SCENARIOS.map((s) => {
      const unlocked = unlockedIds.includes(s.toolkit.id);
      if (!unlocked) {
        return `
          <div class="toolkit-card locked">
            <h3>&#128274; ${s.toolkit.title} (${s.toolkit.setting})</h3>
            <div style="font-size:13px;">Complete Case ${s.caseNumber} (${s.concept.biasName}) to unlock this real-world communication script.</div>
          </div>
        `;
      }
      return `
        <div class="toolkit-card">
          <h3>&#10024; ${s.toolkit.title} — ${s.toolkit.setting}</h3>
          <div style="font-size:13px;"><strong>Counters:</strong> ${s.toolkit.biasName} &bull; ${s.toolkit.summary}</div>
          <div class="toolkit-script"><strong>Try This Today:</strong> ${s.toolkit.tryThisScript}</div>
        </div>
      `;
    }).join('');

    if (log.length === 0) {
      this.mediationLogList.innerHTML =
        '<div class="log-entry">No rewritten conversations logged yet. Uncover clues and rewrite dialogue to build your Empathy Log!</div>';
    } else {
      this.mediationLogList.innerHTML = log
        .map(
          (entry) => `
          <div class="log-entry">
            <strong>Case: ${entry.scenarioTitle} (${entry.biasName}) — Grade ${entry.grade}</strong><br/>
            <span>${entry.chosenQuote}</span>
          </div>
        `
        )
        .join('');
    }
  }

  public showSummary(totalScore: number, log: MediationLogEntry[]): void {
    const avg = log.length > 0 ? Math.round(totalScore / log.length) : 0;
    const overallGrade = avg >= 92 ? 'A+' : avg >= 80 ? 'A' : avg >= 65 ? 'B' : 'C+';

    this.summaryDesc.textContent = `You rebalanced all ${SCENARIOS.length} misunderstandings with an Empathy Score of ${totalScore} (Overall Grade: ${overallGrade}) and unlocked all 3 Real-World Empathy Tools!`;

    this.summaryGrades.innerHTML = log
      .map(
        (entry) =>
          `<div style="margin-bottom:6px;"><strong>${entry.scenarioTitle}</strong> (${entry.biasName}) — <strong>Grade ${entry.grade}</strong></div>`
      )
      .join('');

    this.summaryModal.classList.remove('hidden');
    this.syncModalState();
  }
}
