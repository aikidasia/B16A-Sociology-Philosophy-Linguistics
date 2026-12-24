import { CONCEPTS } from './content';
import type { ConceptEntry, PuzzleStep, TruthCheckpoint } from './types';

export interface UIHandlers {
  onStart: () => void;
  onHint: () => void;
  onToggleMute: () => void;
  onOpenJournal: () => void;
  onCloseJournal: () => void;
  onCloseConcept: () => void;
  onSelectCheckpointChoice: (index: number) => void;
  onContinueCheckpoint: () => void;
  onPlayAgain: () => void;
}

export class GameUI {
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private uiRoot = document.getElementById('ui-root')!;

  private hudEyebrow = document.getElementById('hud-eyebrow')!;
  private hudTitle = document.getElementById('hud-title')!;
  private hudSubtitle = document.getElementById('hud-subtitle')!;
  private hudScore = document.getElementById('hud-score')!;
  private muteIcon = document.getElementById('mute-icon')!;

  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutStep = document.getElementById('tut-step')!;
  private tutText = document.getElementById('tut-text')!;

  private alignPct = document.getElementById('align-pct')!;
  private alignFill = document.getElementById('align-fill')!;
  private controlsHint = document.getElementById('controls-hint')!;

  private conceptModal = document.getElementById('concept-modal')!;
  private conceptTag = document.getElementById('concept-tag')!;
  private conceptTitle = document.getElementById('concept-title')!;
  private conceptBody = document.getElementById('concept-body')!;
  private conceptExample = document.getElementById('concept-example')!;

  private checkpointModal = document.getElementById('checkpoint-modal')!;
  private checkpointTag = document.getElementById('checkpoint-tag')!;
  private checkpointTitle = document.getElementById('checkpoint-title')!;
  private checkpointBody = document.getElementById('checkpoint-body')!;
  private checkpointChoices = document.getElementById('checkpoint-choices')!;
  private checkpointFeedback = document.getElementById('checkpoint-feedback')!;
  private btnCheckpointContinue = document.getElementById('btn-checkpoint-continue') as HTMLButtonElement;

  private journalModal = document.getElementById('journal-modal')!;
  private journalList = document.getElementById('journal-list')!;

  private victoryModal = document.getElementById('victory-modal')!;
  private victoryScore = document.getElementById('victory-score')!;
  private victoryConcepts = document.getElementById('victory-concepts')!;

  private glareOverlay = document.getElementById('glare-overlay')!;
  private glareCaption = document.getElementById('glare-caption')!;
  private clarityToast = document.getElementById('clarity-toast')!;

  private toastTimeout: number | null = null;
  private choiceButtons: HTMLButtonElement[] = [];

  constructor(private handlers: UIHandlers) {
    this.btnStart.addEventListener('click', () => this.handlers.onStart());
    document.getElementById('btn-hint')!.addEventListener('click', () => this.handlers.onHint());
    document.getElementById('btn-mute')!.addEventListener('click', () => this.handlers.onToggleMute());
    document.getElementById('btn-journal')!.addEventListener('click', () => this.handlers.onOpenJournal());
    document.getElementById('btn-journal-close')!.addEventListener('click', () => this.handlers.onCloseJournal());
    document.getElementById('btn-concept-close')!.addEventListener('click', () => this.handlers.onCloseConcept());
    this.btnCheckpointContinue.addEventListener('click', () => this.handlers.onContinueCheckpoint());
    document.getElementById('btn-play-again')!.addEventListener('click', () => this.handlers.onPlayAgain());

    // Device-aware control hint
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    this.controlsHint.textContent = isCoarse
      ? 'Drag with one finger to rotate the 3D object'
      : 'Drag with mouse or press Arrow Keys / WASD to rotate';
  }

  public setStartReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.dataset.gate = 'ready';
    this.btnStart.textContent = 'Enter the Cave';
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.uiRoot.classList.add('hidden');
    this.victoryModal.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.checkpointModal.classList.add('hidden');
    this.journalModal.classList.add('hidden');
  }

  public showGameplay(): void {
    this.titleOverlay.classList.add('hidden');
    this.victoryModal.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
  }

  public setThemeMode(isSunlight: boolean): void {
    document.body.classList.toggle('sunlight-mode', isSunlight);
  }

  public updatePuzzleHud(step: PuzzleStep): void {
    this.hudEyebrow.textContent = step.stageLabel;
    this.hudTitle.textContent = step.title;
    this.hudSubtitle.textContent = step.objective;

    if (step.tutorialText) {
      this.tutStep.textContent = step.id.startsWith('cave_1') ? 'Interactive Tutorial' : 'Perspective Clue';
      this.tutText.textContent = step.tutorialText;
      this.tutorialBanner.classList.remove('hidden');
    } else {
      this.tutorialBanner.classList.add('hidden');
    }
  }

  public updateScore(score: number): void {
    this.hudScore.textContent = String(score);
  }

  public updateMuteIcon(muted: boolean): void {
    this.muteIcon.textContent = muted ? '🔇' : '🔊';
  }

  public updateAlignment(alignment: number, threshold: number): void {
    // Normalize display percentage cleanly so hitting threshold reads ~96-100%
    const pct = Math.min(100, Math.round((alignment / Math.max(0.01, threshold)) * 100));
    this.alignPct.textContent = `${pct}%`;
    this.alignFill.style.width = `${pct}%`;
  }

  public showConcept(concept: ConceptEntry): void {
    this.hideClarityToast();
    this.uiRoot.classList.add('hidden');
    this.conceptTag.textContent = concept.tag;
    this.conceptTitle.textContent = concept.term;
    this.conceptBody.textContent = concept.explanation;
    this.conceptExample.textContent = concept.realWorldExample;
    this.conceptModal.classList.remove('hidden');
  }

  public hideConcept(): void {
    this.conceptModal.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
  }

  public showCheckpoint(cp: TruthCheckpoint): void {
    this.hideClarityToast();
    this.uiRoot.classList.add('hidden');
    this.checkpointTag.textContent = `Truth Checkpoint ${cp.number} of ${cp.total}`;
    this.checkpointTitle.textContent = cp.title;
    this.checkpointBody.textContent = cp.scenario;
    this.checkpointFeedback.classList.add('hidden');
    this.btnCheckpointContinue.classList.add('hidden');

    this.checkpointChoices.innerHTML = '';
    this.choiceButtons = [];
    cp.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = choice.label;
      btn.addEventListener('click', () => this.handlers.onSelectCheckpointChoice(idx));
      this.checkpointChoices.appendChild(btn);
      this.choiceButtons.push(btn);
    });

    this.checkpointModal.classList.remove('hidden');
  }

  public showCheckpointFeedback(index: number, isCorrect: boolean, feedback: string): void {
    const btn = this.choiceButtons[index];
    if (btn) {
      btn.classList.add(isCorrect ? 'correct' : 'hinted');
    }
    this.checkpointFeedback.textContent = feedback;
    this.checkpointFeedback.classList.remove('hidden');

    if (isCorrect) {
      this.choiceButtons.forEach((b) => {
        b.disabled = true;
      });
      this.btnCheckpointContinue.classList.remove('hidden');
    }
  }

  public hideCheckpoint(): void {
    this.checkpointModal.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
  }

  public showJournal(unlockedIds: string[]): void {
    this.hideClarityToast();
    this.uiRoot.classList.add('hidden');
    this.journalList.innerHTML = '';
    if (unlockedIds.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'modal-body';
      empty.textContent = 'Begin your journey to discover philosophical concepts!';
      this.journalList.appendChild(empty);
    } else {
      for (const id of unlockedIds) {
        const c = CONCEPTS[id];
        if (!c) continue;
        const item = document.createElement('div');
        item.className = 'journal-item';
        const h4 = document.createElement('h4');
        h4.textContent = c.term;
        const p = document.createElement('p');
        p.textContent = `${c.explanation} ${c.realWorldExample}`;
        item.appendChild(h4);
        item.appendChild(p);
        this.journalList.appendChild(item);
      }
    }
    this.journalModal.classList.remove('hidden');
  }

  public hideJournal(): void {
    this.journalModal.classList.add('hidden');
    this.uiRoot.classList.remove('hidden');
  }

  public showClarityToast(message: string): void {
    this.clarityToast.textContent = message;
    this.clarityToast.classList.add('visible');
    if (this.toastTimeout !== null) window.clearTimeout(this.toastTimeout);
    this.toastTimeout = window.setTimeout(() => {
      this.clarityToast.classList.remove('visible');
    }, 1800);
  }

  public hideClarityToast(): void {
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
    this.clarityToast.classList.remove('visible');
  }

  public setGlareState(opacity: number, showCaption: boolean): void {
    this.glareOverlay.style.opacity = String(Math.max(0, Math.min(1, opacity)));
    this.glareCaption.style.opacity = showCaption ? '1' : '0';
  }

  public showVictory(score: number, unlockedCount: number, totalConcepts: number): void {
    this.hideClarityToast();
    this.uiRoot.classList.add('hidden');
    this.victoryScore.textContent = String(score);
    this.victoryConcepts.textContent = `${unlockedCount} / ${totalConcepts}`;
    this.victoryModal.classList.remove('hidden');
  }
}
