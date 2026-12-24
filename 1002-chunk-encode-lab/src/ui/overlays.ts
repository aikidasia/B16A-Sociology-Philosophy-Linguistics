import { BrainBoost, ConceptEntry, SaveData } from '../types';

export interface OverlayCallbacks {
  onStart: (withTutorial: boolean) => void;
  onConceptDismiss: () => void;
  onBoostSelect: (boost: BrainBoost) => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onSkipTutorial: () => void;
  onToggleMute: () => boolean;
  onUiClick: () => void;
}

export class LabOverlays {
  private titleEl: HTMLElement;
  private conceptEl: HTMLElement;
  private boostEl: HTMLElement;
  private gameoverEl: HTMLElement;
  private tutorialBannerEl: HTMLElement;
  private audioBtn: HTMLButtonElement;
  private startBtn: HTMLButtonElement;
  private tutReplayBtn: HTMLButtonElement;
  private conceptOkBtn: HTMLButtonElement;
  private restartBtn: HTMLButtonElement;
  private menuBtn: HTMLButtonElement;
  private tutSkipBtn: HTMLButtonElement;

  private callbacks: OverlayCallbacks;

  constructor(callbacks: OverlayCallbacks) {
    this.callbacks = callbacks;

    this.titleEl = document.getElementById('title-overlay')!;
    this.conceptEl = document.getElementById('concept-overlay')!;
    this.boostEl = document.getElementById('boost-overlay')!;
    this.gameoverEl = document.getElementById('gameover-overlay')!;
    this.tutorialBannerEl = document.getElementById('tutorial-banner')!;

    this.audioBtn = document.getElementById('audio-btn') as HTMLButtonElement;
    this.startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    this.tutReplayBtn = document.getElementById('btn-tutorial-replay') as HTMLButtonElement;
    this.conceptOkBtn = document.getElementById('btn-concept-ok') as HTMLButtonElement;
    this.restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;
    this.menuBtn = document.getElementById('btn-menu') as HTMLButtonElement;
    this.tutSkipBtn = document.getElementById('btn-tut-skip') as HTMLButtonElement;

    this.bindEvents();
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onStart(false);
    });

    this.tutReplayBtn.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onStart(true);
    });

    this.conceptOkBtn.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.hideConcept();
      this.callbacks.onConceptDismiss();
    });

    this.restartBtn.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onRestart();
    });

    this.menuBtn.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onReturnTitle();
    });

    this.tutSkipBtn.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onSkipTutorial();
    });

    this.audioBtn.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuteLabel(muted);
    });
  }

  setReady(ready: boolean): void {
    this.startBtn.disabled = !ready;
    this.startBtn.textContent = ready ? 'START LAB' : 'LOADING LAB...';
  }

  setMuteLabel(muted: boolean): void {
    this.audioBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  }

  updateTitleStats(save: SaveData): void {
    const bestEl = document.getElementById('title-best-score');
    const chunksEl = document.getElementById('title-total-chunks');
    if (bestEl) bestEl.textContent = String(save.highScore);
    if (chunksEl) chunksEl.textContent = String(save.totalChunksEncoded);
  }

  showTitle(save: SaveData): void {
    this.updateTitleStats(save);
    this.titleEl.classList.remove('hidden');
    this.conceptEl.classList.add('hidden');
    this.boostEl.classList.add('hidden');
    this.gameoverEl.classList.add('hidden');
    this.tutorialBannerEl.classList.add('hidden');
  }

  hideAllModals(): void {
    this.titleEl.classList.add('hidden');
    this.conceptEl.classList.add('hidden');
    this.boostEl.classList.add('hidden');
    this.gameoverEl.classList.add('hidden');
  }

  showConcept(concept: ConceptEntry): void {
    const badgeEl = document.getElementById('concept-badge')!;
    const titleEl = document.getElementById('concept-title')!;
    const bodyEl = document.getElementById('concept-body')!;
    const tipEl = document.getElementById('concept-tip')!;

    badgeEl.textContent = concept.badge;
    badgeEl.className = 'lab-badge';
    if (concept.badgeStyle === 'amber') badgeEl.classList.add('amber');
    if (concept.badgeStyle === 'magenta') badgeEl.classList.add('magenta');

    titleEl.textContent = concept.title;
    bodyEl.textContent = concept.body;
    tipEl.textContent = concept.realLifeTip;

    this.conceptEl.classList.remove('hidden');
  }

  hideConcept(): void {
    this.conceptEl.classList.add('hidden');
  }

  showBrainBoosts(stageNum: number, stageTitle: string, choices: BrainBoost[]): void {
    const badgeEl = document.getElementById('boost-badge')!;
    const titleEl = document.getElementById('boost-title')!;
    const gridEl = document.getElementById('boost-grid')!;

    badgeEl.textContent = `Stage ${stageNum} Clear • Brain Boost`;
    titleEl.textContent = `${stageTitle} Mastered!`;
    gridEl.innerHTML = '';

    for (const boost of choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'boost-card';
      btn.innerHTML = `
        <span class="boost-tag">${boost.tag}</span>
        <span class="boost-name">${boost.name}</span>
        <span class="boost-desc">${boost.description}</span>
      `;
      btn.addEventListener('click', () => {
        this.callbacks.onUiClick();
        this.boostEl.classList.add('hidden');
        this.callbacks.onBoostSelect(boost);
      });
      gridEl.appendChild(btn);
    }

    this.boostEl.classList.remove('hidden');
  }

  showTutorialBanner(stepNum: number, totalSteps: number, text: string): void {
    const lbl = document.getElementById('tut-step-label')!;
    const txt = document.getElementById('tut-step-text')!;
    lbl.textContent = `TUTORIAL ${stepNum}/${totalSteps}`;
    txt.textContent = text;
    this.tutorialBannerEl.classList.remove('hidden');
  }

  hideTutorialBanner(): void {
    this.tutorialBannerEl.classList.add('hidden');
  }

  showGameOver(params: {
    victory: boolean;
    score: number;
    chunks: number;
    reviews: number;
    stage: number;
    isNewBest: boolean;
  }): void {
    const badgeEl = document.getElementById('gameover-badge')!;
    const titleEl = document.getElementById('gameover-title')!;
    const subEl = document.getElementById('gameover-subtitle')!;
    const scoreEl = document.getElementById('go-score')!;
    const chunksEl = document.getElementById('go-chunks')!;
    const reviewsEl = document.getElementById('go-reviews')!;
    const takeawayEl = document.getElementById('go-takeaway')!;

    badgeEl.className = 'lab-badge';
    if (params.victory) {
      badgeEl.textContent = 'Memory Mastery';
      titleEl.textContent = 'PIPELINE OPTIMIZED!';
    } else {
      badgeEl.classList.add('magenta');
      badgeEl.textContent = 'Short-Term Buffer Overload';
      titleEl.textContent = 'BUFFER OVERFLOW';
    }

    subEl.textContent = params.isNewBest
      ? `New High Score on Stage ${params.stage}! Your encoding pipeline is getting sharper.`
      : `Reached Stage ${params.stage}. Keep chunking early and reviewing Long-Term Vault cards!`;

    scoreEl.textContent = String(params.score);
    chunksEl.textContent = String(params.chunks);
    reviewsEl.textContent = String(params.reviews);

    takeawayEl.textContent =
      params.reviews > 0
        ? `You completed ${params.reviews} spaced review${params.reviews === 1 ? '' : 's'}! Each review flattens the Ebbinghaus forgetting curve so memories stick longer.`
        : 'Try tapping Long-Term Vault cards when their curves dip below 65%—spaced retrieval locks memories in!';

    this.tutorialBannerEl.classList.add('hidden');
    this.gameoverEl.classList.remove('hidden');
  }
}
