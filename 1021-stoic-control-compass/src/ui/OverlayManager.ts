import type { ConceptGuide, HudSnapshot, PracticeTier, SessionSummaryData } from '../types';

export interface OverlayCallbacks {
  onStartGame: (tier: PracticeTier) => void;
  onToggleMute: () => boolean;
  onOpenHelp: () => void;
  onConceptPrimary: () => void;
  onConceptSecondary: () => void;
  onSkipLiveTutorial: () => void;
  onSummaryNext: () => void;
  onSummaryHome: () => void;
  onClickSfx: () => void;
}

export class OverlayManager {
  private callbacks: OverlayCallbacks;
  private selectedTier: PracticeTier = 'foundations';
  private hintTimer: number | null = null;

  private hudTopWrap = document.getElementById('hud-top-wrap') as HTMLDivElement;
  private hudTier = document.getElementById('hud-tier') as HTMLDivElement;
  private valProgress = document.getElementById('val-progress') as HTMLElement;
  private valStreak = document.getElementById('val-streak') as HTMLElement;
  private hudEnergy = document.getElementById('hud-energy') as HTMLDivElement;
  private valEnergyFill = document.getElementById('val-energy-fill') as HTMLDivElement;
  private valTokens = document.getElementById('val-tokens') as HTMLElement;
  private statusBannerSlot = document.getElementById('status-banner-slot') as HTMLDivElement;

  private btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private titleModal = document.getElementById('title-modal') as HTMLDivElement;
  private tierFoundationsBtn = document.getElementById('tier-foundations') as HTMLButtonElement;
  private tierAdvancedBtn = document.getElementById('tier-advanced') as HTMLButtonElement;
  private tierAdvSub = document.getElementById('tier-adv-sub') as HTMLSpanElement;
  private btnStartGame = document.getElementById('btn-start-game') as HTMLButtonElement;
  private titleControlHint = document.getElementById('title-control-hint') as HTMLDivElement;

  private conceptModal = document.getElementById('concept-modal') as HTMLDivElement;
  private conceptEyebrow = document.getElementById('concept-eyebrow') as HTMLDivElement;
  private conceptTitle = document.getElementById('concept-title') as HTMLHeadingElement;
  private conceptBody = document.getElementById('concept-body') as HTMLParagraphElement;
  private conceptExtra = document.getElementById('concept-extra') as HTMLDivElement;
  private btnConceptPrimary = document.getElementById('btn-concept-primary') as HTMLButtonElement;
  private btnConceptSecondary = document.getElementById('btn-concept-secondary') as HTMLButtonElement;

  private tutorialLiveBar = document.getElementById('tutorial-live-bar') as HTMLDivElement;
  private tutLiveText = document.getElementById('tut-live-text') as HTMLDivElement;
  private btnSkipTutLive = document.getElementById('btn-skip-tut-live') as HTMLButtonElement;

  private hintToast = document.getElementById('hint-toast') as HTMLDivElement;
  private hintTitle = document.getElementById('hint-title') as HTMLDivElement;
  private hintBody = document.getElementById('hint-body') as HTMLDivElement;

  private summaryModal = document.getElementById('summary-modal') as HTMLDivElement;
  private summaryPerfectBadge = document.getElementById('summary-perfect-badge') as HTMLDivElement;
  private summaryTitle = document.getElementById('summary-title') as HTMLHeadingElement;
  private summarySubtitle = document.getElementById('summary-subtitle') as HTMLParagraphElement;
  private sumTokens = document.getElementById('sum-tokens') as HTMLDivElement;
  private sumAccuracy = document.getElementById('sum-accuracy') as HTMLDivElement;
  private sumStreak = document.getElementById('sum-streak') as HTMLDivElement;
  private summaryActionList = document.getElementById('summary-action-list') as HTMLUListElement;
  private btnSummaryHome = document.getElementById('btn-summary-home') as HTMLButtonElement;
  private btnSummaryNext = document.getElementById('btn-summary-next') as HTMLButtonElement;

  private lastBannerKey = '';

  constructor(callbacks: OverlayCallbacks) {
    this.callbacks = callbacks;
    this.bindEvents();
    this.updatePointerCopy();
  }

  private updatePointerCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.titleControlHint.textContent = 'Drag each note with your finger into the matching ring';
    } else {
      this.titleControlHint.textContent = 'Drag notes into the matching ring (or press ← / → keys)';
    }
  }

  private bindEvents(): void {
    this.tierFoundationsBtn.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.selectTier('foundations');
    });

    this.tierAdvancedBtn.addEventListener('click', () => {
      if (this.tierAdvancedBtn.disabled) return;
      this.callbacks.onClickSfx();
      this.selectTier('advanced');
    });

    this.btnStartGame.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onStartGame(this.selectedTier);
    });

    this.btnHelp.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onOpenHelp();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMutedVisual(muted);
    });

    this.btnConceptPrimary.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onConceptPrimary();
    });

    this.btnConceptSecondary.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onConceptSecondary();
    });

    this.btnSkipTutLive.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onSkipLiveTutorial();
    });

    this.btnSummaryNext.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onSummaryNext();
    });

    this.btnSummaryHome.addEventListener('click', () => {
      this.callbacks.onClickSfx();
      this.callbacks.onSummaryHome();
    });
  }

  selectTier(tier: PracticeTier): void {
    this.selectedTier = tier;
    this.tierFoundationsBtn.classList.toggle('active', tier === 'foundations');
    this.tierAdvancedBtn.classList.toggle('active', tier === 'advanced');
  }

  setAdvancedUnlocked(unlocked: boolean): void {
    this.tierAdvancedBtn.disabled = !unlocked;
    this.tierAdvSub.textContent = unlocked
      ? 'Nuanced Life & Action Plan'
      : 'Perfect Session to Unlock';
  }

  setMutedVisual(muted: boolean): void {
    this.btnMute.textContent = muted ? '✕' : '♪';
    this.btnMute.setAttribute('aria-label', muted ? 'Unmute Sound' : 'Mute Sound');
  }

  showTitle(advancedUnlocked: boolean): void {
    this.setAdvancedUnlocked(advancedUnlocked);
    this.titleModal.classList.remove('hidden');
    this.hudTopWrap.classList.add('hidden');
    this.conceptModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.hideTutorialLiveBar();
    this.hideHint();
  }

  showGameplayHud(): void {
    this.titleModal.classList.add('hidden');
    this.summaryModal.classList.add('hidden');
    this.hudTopWrap.classList.remove('hidden');
  }

  updateHud(snap: HudSnapshot): void {
    this.hudTier.textContent = snap.tier === 'advanced' ? 'Advanced Practice' : 'Foundations';
    this.valProgress.textContent = `${snap.sortedCount} / ${snap.sessionTotal}`;
    this.valStreak.textContent = `${snap.streak}`;
    this.valTokens.textContent = `${snap.calmTokens}`;
    this.valEnergyFill.style.width = `${Math.max(0, Math.min(100, Math.round(snap.calmEnergy)))}%`;
    this.hudEnergy.classList.toggle('spark-active', snap.focusSparkActive);

    let bannerKey = '';
    let bannerHtml = '';
    if (snap.focusSparkActive) {
      bannerKey = 'spark';
      bannerHtml = `<div class="status-banner">✦ Focus Spark Active — Rapid Sorting &amp; 2× Calm Tokens!</div>`;
    } else if (snap.calmBreezeActive) {
      bannerKey = 'breeze';
      bannerHtml = `<div class="status-banner breeze">≈ Calm Breeze — Matching Notes Grouping Together</div>`;
    }

    if (bannerKey !== this.lastBannerKey) {
      this.lastBannerKey = bannerKey;
      this.statusBannerSlot.innerHTML = bannerHtml;
    }
  }

  showConceptModal(guide: ConceptGuide): void {
    this.conceptEyebrow.textContent = guide.eyebrow;
    this.conceptTitle.textContent = guide.title;
    this.conceptBody.textContent = guide.body;

    if (guide.bullets && guide.bullets.length > 0) {
      const items = guide.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('');
      this.conceptExtra.innerHTML = `<div class="action-plan-box"><ul>${items}</ul></div>`;
    } else {
      this.conceptExtra.innerHTML = '';
    }

    this.btnConceptPrimary.textContent = guide.primaryLabel;
    if (guide.secondaryLabel) {
      this.btnConceptSecondary.textContent = guide.secondaryLabel;
      this.btnConceptSecondary.classList.remove('hidden');
    } else {
      this.btnConceptSecondary.classList.add('hidden');
    }

    this.conceptModal.classList.remove('hidden');
  }

  hideConceptModal(): void {
    this.conceptModal.classList.add('hidden');
  }

  showTutorialLiveBar(htmlMessage: string): void {
    this.tutLiveText.innerHTML = htmlMessage;
    this.tutorialLiveBar.classList.remove('hidden');
  }

  hideTutorialLiveBar(): void {
    this.tutorialLiveBar.classList.add('hidden');
  }

  showHint(title: string, message: string, durationMs = 5200): void {
    this.hintTitle.textContent = title;
    this.hintBody.textContent = message;
    this.hintToast.classList.remove('hidden');

    if (this.hintTimer !== null) {
      window.clearTimeout(this.hintTimer);
    }
    this.hintTimer = window.setTimeout(() => {
      this.hideHint();
    }, durationMs);
  }

  hideHint(): void {
    this.hintToast.classList.add('hidden');
    if (this.hintTimer !== null) {
      window.clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
  }

  showSummary(data: SessionSummaryData): void {
    this.hideHint();
    this.hideTutorialLiveBar();
    this.conceptModal.classList.add('hidden');

    this.summaryPerfectBadge.classList.toggle('hidden', !data.isPerfect);
    if (data.isPerfect) {
      this.summaryTitle.textContent = 'Serene Mastery!';
      this.summarySubtitle.textContent = data.newlyUnlockedAdvanced
        ? 'Not a single mistake! A serene echo chime unlocked the Advanced Practice Tier.'
        : 'Zero mistakes! Your Circle of Control focus was crystal clear.';
    } else {
      this.summaryTitle.textContent = 'Session Complete';
      this.summarySubtitle.textContent =
        'Great mindfulness practice. Every hint strengthens how quickly you spot what is up to you.';
    }

    this.sumTokens.textContent = `${data.tokensEarned}`;
    this.sumAccuracy.textContent = `${data.accuracy}%`;
    this.sumStreak.textContent = `${data.bestStreak}`;

    this.summaryActionList.innerHTML = data.actionTips
      .map((tip) => `<li>${escapeHtml(tip)}</li>`)
      .join('');

    if (data.newlyUnlockedAdvanced && data.tier === 'foundations') {
      this.btnSummaryNext.textContent = 'Try Advanced Tier';
    } else {
      this.btnSummaryNext.textContent = 'Practice Again';
    }

    this.summaryModal.classList.remove('hidden');
  }

  hideSummary(): void {
    this.summaryModal.classList.add('hidden');
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
