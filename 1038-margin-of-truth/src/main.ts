import { loadState, saveState, deleteState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { POLL_CASES } from './data/cases';
import { CONCEPT_WIZARDS } from './data/concepts';
import { BroadcastBackdropCanvas, TruthBarCanvas } from './charts/TruthBarCanvas';
import { preloadAudio, unlockAndStartBgm, playSfx, toggleMute, isMuted } from './audio';
import type {
  ConceptId,
  GameHandle,
  LifetimeRecord,
  PollCase,
  SaveData,
  ScreenState,
} from './types';

const SAVE_KEY = 'margin_of_truth_run_v1';
const RECORD_KEY = 'margin_of_truth_record_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  caseIndex: 0,
  score: 0,
  credibility: 100,
  seenConcepts: [],
  completedCases: [],
};

const DEFAULT_RECORD: LifetimeRecord = {
  highScore: 0,
  bestCredibility: 0,
  casesMastered: 0,
};

function getRank(score: number): string {
  if (score >= 1400) return 'Chief Data Editor';
  if (score >= 1000) return 'Senior Poll Analyst';
  if (score >= 600) return 'Data Desk Reporter';
  if (score >= 250) return 'Junior Fact-Checker';
  return 'Newsroom Intern';
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

class MarginOfTruthGame {
  private screen: ScreenState = 'title';
  private caseIndex = 0;
  private score = 0;
  private credibility = 100;
  private seenConcepts = new Set<ConceptId>();
  private completedCases = new Set<string>();
  private record: LifetimeRecord = { ...DEFAULT_RECORD };
  private hasSavedRun = false;

  // Per-case working state
  private moeVisible = false;
  private hasInspectedMoe = false;
  private smallSampleFlagged = false;
  private foundBiasIds = new Set<string>();
  private selectedHeadlineId: string | null = null;
  private tutorialStep = 0; // 0 = inactive, 1 = toggle MOE, 2 = pick headline & publish
  private wizardQueue: ConceptId[] = [];
  private modalOpen = false;
  private paused = false;

  // Canvases & rAF
  private backdropCanvas: BroadcastBackdropCanvas;
  private truthBarCanvas: TruthBarCanvas;
  private lastTime = 0;
  private rafId = 0;

  // DOM elements
  private elTitleScreen = document.getElementById('title-screen') as HTMLElement;
  private elDeskScreen = document.getElementById('desk-screen') as HTMLElement;
  private elEndScreen = document.getElementById('end-screen') as HTMLElement;
  private elBtnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private elBtnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
  private elBtnTitleMute = document.getElementById('btn-title-mute') as HTMLButtonElement;
  private elTitleRecord = document.getElementById('title-record') as HTMLElement;

  private elHudCase = document.getElementById('hud-case') as HTMLElement;
  private elHudRank = document.getElementById('hud-rank') as HTMLElement;
  private elHudCredFill = document.getElementById('hud-cred-fill') as HTMLElement;
  private elHudCredVal = document.getElementById('hud-cred-val') as HTMLElement;
  private elHudScore = document.getElementById('hud-score') as HTMLElement;
  private elBtnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private elWireCategory = document.getElementById('wire-category') as HTMLElement;
  private elWireOutlet = document.getElementById('wire-outlet') as HTMLElement;
  private elWireHeadline = document.getElementById('wire-headline') as HTMLElement;
  private elPollTitle = document.getElementById('poll-title') as HTMLElement;
  private elBtnToggleMoe = document.getElementById('btn-toggle-moe') as HTMLButtonElement;
  private elMoeToggleText = document.getElementById('moe-toggle-text') as HTMLElement;
  private elSamplePillWrap = document.getElementById('sample-pill-wrap') as HTMLElement;
  private elMoePill = document.getElementById('moe-pill') as HTMLElement;
  private elPopPill = document.getElementById('pop-pill') as HTMLElement;
  private elInspectReadout = document.getElementById('inspect-readout') as HTMLElement;

  private elSurveyPanel = document.getElementById('survey-panel') as HTMLElement;
  private elBiasCounter = document.getElementById('bias-counter') as HTMLElement;
  private elSurveyContainer = document.getElementById('survey-questions-container') as HTMLElement;
  private elBiasFeedback = document.getElementById('bias-feedback') as HTMLElement;

  private elBriefSpeaker = document.getElementById('brief-speaker') as HTMLElement;
  private elBriefText = document.getElementById('brief-text') as HTMLElement;
  private elChecklistRow = document.getElementById('checklist-row') as HTMLElement;
  private elHeadlineList = document.getElementById('headline-list') as HTMLElement;
  private elPublishBtn = document.getElementById('publish-btn') as HTMLButtonElement;

  private elModalBackdrop = document.getElementById('modal-backdrop') as HTMLElement;
  private elModalCard = document.getElementById('modal-card') as HTMLElement;
  private elModalContent = document.getElementById('modal-content') as HTMLElement;

  private elEndBadge = document.getElementById('end-badge') as HTMLElement;
  private elEndTitle = document.getElementById('end-title') as HTMLElement;
  private elEndSubtitle = document.getElementById('end-subtitle') as HTMLElement;
  private elEndScore = document.getElementById('end-score') as HTMLElement;
  private elEndCred = document.getElementById('end-cred') as HTMLElement;
  private elEndRank = document.getElementById('end-rank') as HTMLElement;
  private elBtnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;
  private elBtnEndTitle = document.getElementById('btn-end-title') as HTMLButtonElement;

  constructor() {
    this.backdropCanvas = new BroadcastBackdropCanvas(
      document.getElementById('backdrop-canvas') as HTMLCanvasElement
    );
    this.truthBarCanvas = new TruthBarCanvas(
      document.getElementById('truth-bar-canvas') as HTMLCanvasElement,
      (info) => {
        if (!info) {
          this.elInspectReadout.textContent = 'Tap or hover a bar to inspect range';
          return;
        }
        const c = this.currentCase();
        if (this.moeVisible) {
          this.elInspectReadout.textContent = `${info.option.label}: ${info.low.toFixed(1)}%–${info.high.toFixed(1)}% (point ${info.option.percent}% ±${c.moe}%)`;
        } else {
          this.elInspectReadout.textContent = `${info.option.label}: ${info.option.percent}% (Turn on Truth Bars for ±${c.moe}% range)`;
        }
      }
    );

    this.bindUIEvents();
    this.registerWindowHandle();
    this.hydrateStorage();
    preloadAudio();

    window.addEventListener('resize', () => {
      this.backdropCanvas.resize();
      if (this.screen === 'playing') {
        this.truthBarCanvas.resize();
      }
    });

    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private async hydrateStorage(): Promise<void> {
    try {
      const [rawSave, rawRecord] = await Promise.all([
        loadState<SaveData | null>(SAVE_KEY, null),
        loadState<LifetimeRecord>(RECORD_KEY, DEFAULT_RECORD),
      ]);

      this.record = {
        highScore: Number.isFinite(rawRecord?.highScore) ? rawRecord.highScore : 0,
        bestCredibility: Number.isFinite(rawRecord?.bestCredibility) ? rawRecord.bestCredibility : 0,
        casesMastered: Number.isFinite(rawRecord?.casesMastered) ? rawRecord.casesMastered : 0,
      };

      if (
        rawSave &&
        typeof rawSave === 'object' &&
        Number.isFinite(rawSave.caseIndex) &&
        rawSave.caseIndex > 0 &&
        rawSave.caseIndex < POLL_CASES.length &&
        Number.isFinite(rawSave.credibility) &&
        rawSave.credibility > 0
      ) {
        this.hasSavedRun = true;
        this.caseIndex = Math.max(0, Math.min(POLL_CASES.length - 1, rawSave.caseIndex));
        this.score = Number.isFinite(rawSave.score) ? rawSave.score : 0;
        this.credibility = Math.max(10, Math.min(100, rawSave.credibility));
        this.seenConcepts = new Set(Array.isArray(rawSave.seenConcepts) ? rawSave.seenConcepts : []);
        this.completedCases = new Set(Array.isArray(rawSave.completedCases) ? rawSave.completedCases : []);
        this.elBtnContinue.classList.remove('hidden');
      }

      this.renderTitleMeta();

      registerAutoSave(
        () => {
          if (this.screen !== 'playing') return undefined;
          return {
            [SAVE_KEY]: this.buildSaveSnapshot(),
            [RECORD_KEY]: this.record,
          };
        },
        { intervalMs: 12000 }
      );
    } catch {
      // Non-fatal storage fallback
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      caseIndex: this.caseIndex,
      score: this.score,
      credibility: this.credibility,
      seenConcepts: Array.from(this.seenConcepts),
      completedCases: Array.from(this.completedCases),
    };
  }

  private async persistProgress(): Promise<void> {
    this.record.highScore = Math.max(this.record.highScore, this.score);
    this.record.bestCredibility = Math.max(this.record.bestCredibility, this.credibility);
    this.record.casesMastered = Math.max(this.record.casesMastered, this.completedCases.size);
    try {
      await saveState(RECORD_KEY, this.record);
      if (this.screen === 'playing') {
        await saveState(SAVE_KEY, this.buildSaveSnapshot());
      }
    } catch {
      // Non-fatal
    }
  }

  private renderTitleMeta(): void {
    if (this.record.highScore > 0) {
      this.elTitleRecord.textContent = `BEST SCORE: ${this.record.highScore} • CASES: ${this.record.casesMastered}/${POLL_CASES.length}`;
    } else {
      this.elTitleRecord.textContent = `${POLL_CASES.length} LIVE POLL CASES • K–12 & FAMILY FRIENDLY`;
    }
    this.syncMuteLabels();
  }

  private syncMuteLabels(): void {
    const muted = isMuted();
    this.elBtnTitleMute.textContent = muted ? '🔇 MUTED' : '🔊 AUDIO';
    this.elBtnMute.textContent = muted ? '🔇' : '🔊';
  }

  private bindUIEvents(): void {
    this.elBtnStart.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('broadcast');
      this.startNewRun();
    });

    this.elBtnContinue.addEventListener('click', () => {
      unlockAndStartBgm();
      playSfx('broadcast');
      this.resumeSavedRun();
    });

    this.elBtnTitleMute.addEventListener('click', () => {
      unlockAndStartBgm();
      toggleMute();
      this.syncMuteLabels();
    });

    this.elBtnMute.addEventListener('click', () => {
      unlockAndStartBgm();
      toggleMute();
      this.syncMuteLabels();
    });

    this.elBtnGlossary.addEventListener('click', () => {
      playSfx('click');
      this.openGlossaryModal();
    });

    this.elBtnToggleMoe.addEventListener('click', () => {
      this.toggleMoeTruthBars();
    });

    this.elPublishBtn.addEventListener('click', () => {
      this.handlePublish();
    });

    this.elBtnPlayAgain.addEventListener('click', () => {
      playSfx('broadcast');
      this.startNewRun();
    });

    this.elBtnEndTitle.addEventListener('click', () => {
      playSfx('click');
      this.showScreen('title');
      this.renderTitleMeta();
    });

    // Keyboard shortcuts: M or Space toggles Truth Bars, ArrowUp/ArrowDown cycles headlines, Enter publishes or closes modal
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'playing' && !this.modalOpen) {
        if (e.key === 'm' || e.key === 'M' || e.key === ' ') {
          e.preventDefault();
          this.toggleMoeTruthBars();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          this.cycleHeadlineSelection(1);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          this.cycleHeadlineSelection(-1);
        } else if (e.key === 'Enter' && this.selectedHeadlineId) {
          e.preventDefault();
          this.handlePublish();
        }
      } else if (this.modalOpen && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
        const actionBtn = this.elModalContent.querySelector<HTMLButtonElement>('button');
        if (actionBtn) {
          e.preventDefault();
          actionBtn.click();
        }
      }
    });
  }

  private cycleHeadlineSelection(dir: number): void {
    const c = this.currentCase();
    if (!c.headlines.length) return;
    const curIdx = c.headlines.findIndex((h) => h.id === this.selectedHeadlineId);
    const nextIdx =
      curIdx < 0
        ? 0
        : (curIdx + dir + c.headlines.length) % c.headlines.length;
    const target = c.headlines[nextIdx];
    playSfx('click');
    this.selectedHeadlineId = target.id;
    this.elHeadlineList.querySelectorAll('.headline-opt').forEach((node) => {
      const isSel = (node as HTMLElement).dataset.headlineId === target.id;
      node.classList.toggle('selected', isSel);
      node.setAttribute('aria-checked', isSel ? 'true' : 'false');
    });
    this.updateChecklistAndPublish();
    this.syncWindowHandle();
  }

  private currentCase(): PollCase {
    return POLL_CASES[Math.max(0, Math.min(POLL_CASES.length - 1, this.caseIndex))];
  }

  private showScreen(next: ScreenState): void {
    this.screen = next;
    this.elTitleScreen.classList.toggle('hidden', next !== 'title');
    this.elDeskScreen.classList.toggle('hidden', next !== 'playing');
    this.elEndScreen.classList.toggle('hidden', next !== 'gameover' && next !== 'victory');
    this.syncWindowHandle();
  }

  private startNewRun(): void {
    deleteState(SAVE_KEY).catch(() => undefined);
    this.hasSavedRun = false;
    this.elBtnContinue.classList.add('hidden');
    this.caseIndex = 0;
    this.score = 0;
    this.credibility = 100;
    this.seenConcepts.clear();
    this.completedCases.clear();
    this.showScreen('playing');
    this.loadCase(0, true);
  }

  private resumeSavedRun(): void {
    this.showScreen('playing');
    this.loadCase(this.caseIndex, false);
  }

  private loadCase(index: number, showTutorialIntro: boolean): void {
    this.caseIndex = index;
    const c = this.currentCase();

    this.moeVisible = false;
    this.hasInspectedMoe = false;
    this.smallSampleFlagged = false;
    this.foundBiasIds.clear();
    this.selectedHeadlineId = null;
    this.tutorialStep = c.tutorialMode ? 1 : 0;

    // Update HUD
    this.updateHud();

    // Update Wire Alert
    this.elWireCategory.textContent = `INCOMING HYPED WIRE • ${c.category}`;
    this.elWireOutlet.textContent = c.outlet;
    this.elWireHeadline.textContent = `"${c.hypedHeadline}"`;
    this.elPollTitle.textContent = c.title;

    // Update MOE toggle & chart
    this.updateMoeButton();
    this.truthBarCanvas.setCase(c, false);

    // Methodology pills
    this.elMoePill.innerHTML = `MOE: <span class="mono">±${c.moe.toFixed(1)}%</span>`;
    this.elPopPill.className = c.populationWarning ? 'meta-chip pop-warn-chip' : 'meta-chip';
    this.elPopPill.innerHTML = c.populationWarning
      ? `⚠ GROUP: <span class="mono">${escapeHtml(c.populationLabel)}</span>`
      : `GROUP: <span class="mono">${escapeHtml(c.populationLabel)}</span>`;
    this.elInspectReadout.textContent = 'Tap or hover a bar to inspect range';

    this.renderSamplePill(c);
    this.renderSurveyPanel(c);
    this.renderBrief(c);
    this.renderHeadlines(c);
    this.updateChecklistAndPublish();
    this.syncWindowHandle();

    // Queue concept wizards for newly introduced concepts
    this.wizardQueue = c.introConcepts.filter((cid) => !this.seenConcepts.has(cid));

    if (c.tutorialMode && showTutorialIntro) {
      // Begin interactive tutorial directly on the live desk (Step 1: toggle Truth Bars)
      playSfx('wizard', 0.55);
    } else if (this.wizardQueue.length > 0) {
      this.openNextConceptWizard();
    } else if (c.requiresSmallSampleFlag) {
      playSfx('warning', 0.65);
    }
  }

  private updateHud(): void {
    const rank = getRank(this.score);
    this.elHudCase.textContent = `${this.caseIndex + 1}/${POLL_CASES.length}`;
    this.elHudRank.textContent = rank;
    this.elHudScore.textContent = `${this.score}`;
    this.elHudCredVal.textContent = `${this.credibility}%`;
    this.elHudCredFill.style.width = `${this.credibility}%`;
    if (this.credibility >= 70) {
      this.elHudCredFill.style.backgroundColor = 'var(--emerald)';
    } else if (this.credibility >= 40) {
      this.elHudCredFill.style.backgroundColor = 'var(--amber)';
    } else {
      this.elHudCredFill.style.backgroundColor = 'var(--coral)';
    }
  }

  private updateMoeButton(): void {
    this.elBtnToggleMoe.classList.toggle('active', this.moeVisible);
    this.elBtnToggleMoe.classList.toggle('tutorial-pulse', this.tutorialStep === 1 && !this.moeVisible);
    this.elMoeToggleText.textContent = this.moeVisible
      ? 'TRUTH BARS (±MOE): ON'
      : 'SHOW TRUTH BARS (±MOE)';
  }

  private toggleMoeTruthBars(): void {
    const c = this.currentCase();
    this.moeVisible = !this.moeVisible;
    if (this.moeVisible) {
      this.hasInspectedMoe = true;
    }
    playSfx('toggle');
    this.truthBarCanvas.setShowMoe(this.moeVisible);
    this.updateMoeButton();
    this.updateChecklistAndPublish();

    if (this.tutorialStep === 1 && this.moeVisible) {
      this.tutorialStep = 2;
      this.renderBrief(c);
      this.updateChecklistAndPublish();
      // Auto-trigger Margin of Error & Overlap wizard on first inspection
      if (this.wizardQueue.length > 0) {
        this.openNextConceptWizard();
      }
    }
    this.syncWindowHandle();
  }

  private renderSamplePill(c: PollCase): void {
    this.elSamplePillWrap.innerHTML = '';
    if (c.sampleSize < 400) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = this.smallSampleFlagged ? 'sample-warn-btn flagged' : 'sample-warn-btn';
      btn.innerHTML = this.smallSampleFlagged
        ? `✓ SMALL SAMPLE FLAGGED (n = ${c.sampleSize})`
        : `⚠ SMALL SAMPLE: n = ${c.sampleSize} — INSPECT`;
      btn.addEventListener('click', () => {
        playSfx('warning');
        this.openSampleBreakdownModal(c);
      });
      this.elSamplePillWrap.appendChild(btn);
    } else {
      const chip = document.createElement('div');
      chip.className = 'meta-chip';
      chip.innerHTML = `SAMPLE: <span class="mono">n = ${c.sampleSize.toLocaleString()}</span>`;
      this.elSamplePillWrap.appendChild(chip);
    }
  }

  private renderSurveyPanel(c: PollCase): void {
    if (!c.surveyQuestions || c.surveyQuestions.length === 0) {
      this.elSurveyPanel.classList.add('hidden');
      return;
    }
    this.elSurveyPanel.classList.remove('hidden');
    this.elSurveyContainer.innerHTML = '';

    c.surveyQuestions.forEach((q) => {
      const block = document.createElement('div');
      block.className = 'survey-q-block';

      const lbl = document.createElement('div');
      lbl.className = 'survey-q-label';
      lbl.textContent = q.label;
      block.appendChild(lbl);

      const textWrap = document.createElement('div');
      textWrap.className = 'survey-text';

      q.spans.forEach((span) => {
        const el = document.createElement('span');
        el.className = 'survey-span';
        if (this.foundBiasIds.has(span.id)) {
          el.classList.add('found');
        }
        el.textContent = span.text;
        el.addEventListener('click', () => {
          if (span.isBias) {
            if (!this.foundBiasIds.has(span.id)) {
              this.foundBiasIds.add(span.id);
              el.classList.add('found');
              playSfx('highlight');
              this.updateBiasCounter(c);
              this.updateChecklistAndPublish();
            }
            this.elBiasFeedback.textContent = `BIAS FOUND ("${span.text}"): ${span.biasReason ?? 'Leading or emotional wording!'}`;
          } else {
            playSfx('click', 0.45);
            el.classList.add('neutral-miss');
            setTimeout(() => el.classList.remove('neutral-miss'), 450);
            this.elBiasFeedback.textContent =
              'That phrase looks neutral — look for flattering buzzwords, scary labels, or emotional triggers!';
          }
        });
        textWrap.appendChild(el);
      });

      block.appendChild(textWrap);
      this.elSurveyContainer.appendChild(block);
    });

    this.updateBiasCounter(c);
    this.elBiasFeedback.textContent =
      'Click or tap the leading wording or emotional trigger phrases in the survey text above.';
  }

  private updateBiasCounter(c: PollCase): void {
    const found = this.foundBiasIds.size;
    const req = c.requiredBiasCount;
    const done = found >= req;
    this.elBiasCounter.textContent = done
      ? `✓ Bias Exposed (${found}/${req})`
      : `Biased Phrases: ${found} / ${req}`;
    this.elBiasCounter.className = done ? 'check-chip done' : 'check-chip todo';
  }

  private renderBrief(c: PollCase): void {
    if (this.tutorialStep === 1) {
      this.elBriefSpeaker.textContent = 'TUTORIAL STEP 1 OF 2 • INSPECT TRUTH BARS';
      this.elBriefText.textContent =
        'Click "SHOW TRUTH BARS (±MOE)" above the chart to reveal each candidate’s real confidence interval and see if they overlap!';
    } else if (this.tutorialStep === 2) {
      this.elBriefSpeaker.textContent = 'TUTORIAL STEP 2 OF 2 • REWRITE THE HEADLINE';
      this.elBriefText.textContent =
        'Look at the glowing red OVERLAP zone! Both bars cross from 45.5% to 50.5%. Select the accurate probability-range headline below and click PUBLISH TO AIR.';
    } else {
      this.elBriefSpeaker.textContent = 'CHIEF EDITOR NORA VANCE • DESK BRIEF';
      this.elBriefText.textContent = c.analystBrief;
    }
  }

  private renderHeadlines(c: PollCase): void {
    this.elHeadlineList.innerHTML = '';
    c.headlines.forEach((h) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'headline-opt';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', 'false');
      btn.dataset.headlineId = h.id;
      btn.innerHTML = `<span class="opt-radio"></span><span>${escapeHtml(h.text)}</span>`;
      btn.addEventListener('click', () => {
        playSfx('click');
        this.selectedHeadlineId = h.id;
        this.elHeadlineList.querySelectorAll('.headline-opt').forEach((node) => {
          const isSel = (node as HTMLElement).dataset.headlineId === h.id;
          node.classList.toggle('selected', isSel);
          node.setAttribute('aria-checked', isSel ? 'true' : 'false');
        });
        this.updateChecklistAndPublish();
      });
      this.elHeadlineList.appendChild(btn);
    });
  }

  private updateChecklistAndPublish(): void {
    const c = this.currentCase();
    const chips: string[] = [];

    chips.push(
      this.hasInspectedMoe
        ? '<span class="check-chip done">✓ Truth Bars Checked</span>'
        : '<span class="check-chip todo">○ Inspect Truth Bars (±MOE)</span>'
    );

    if (c.requiresSmallSampleFlag) {
      chips.push(
        this.smallSampleFlagged
          ? '<span class="check-chip done">✓ Small Sample Flagged</span>'
          : '<span class="check-chip todo">⚠ Click Small Sample Warning</span>'
      );
    }

    if (c.requiresBiasHighlight) {
      const done = this.foundBiasIds.size >= c.requiredBiasCount;
      chips.push(
        done
          ? `<span class="check-chip done">✓ Bias Highlighted (${this.foundBiasIds.size}/${c.requiredBiasCount})</span>`
          : `<span class="check-chip todo">⚠ Highlight Bias (${this.foundBiasIds.size}/${c.requiredBiasCount})</span>`
      );
    }

    this.elChecklistRow.innerHTML = chips.join('');
    this.elPublishBtn.disabled = !this.selectedHeadlineId;
  }

  private handlePublish(): void {
    const c = this.currentCase();
    if (!this.selectedHeadlineId) return;

    const chosen = c.headlines.find((h) => h.id === this.selectedHeadlineId);
    if (!chosen) return;

    // Check if player skipped required sample flag or bias highlight
    if (chosen.isCorrect && c.requiresSmallSampleFlag && !this.smallSampleFlagged) {
      this.applyCredibilityPenalty(
        'Flag the Small Sample First!',
        `Your headline is on the right track, but you didn’t open and flag the flashing Small Sample Warning (n = ${c.sampleSize})! Click the flashing warning pill to log the methodology issue before publishing.`,
        c
      );
      return;
    }

    if (chosen.isCorrect && c.requiresBiasHighlight && this.foundBiasIds.size < c.requiredBiasCount) {
      this.applyCredibilityPenalty(
        'Expose All Biased Phrases First!',
        `You found ${this.foundBiasIds.size} of ${c.requiredBiasCount} biased phrases in the survey questionnaire. Highlight all ${c.requiredBiasCount} leading/emotional phrases so viewers see the proof!`,
        c
      );
      return;
    }

    if (!chosen.isCorrect) {
      this.applyCredibilityPenalty(chosen.feedbackTitle, chosen.feedbackBody, c);
      return;
    }

    // SUCCESS!
    playSfx('success');
    this.tutorialStep = 0;
    const basePoints = 200;
    const inspectBonus = this.hasInspectedMoe ? 50 : 0;
    const earned = basePoints + inspectBonus;
    this.score += earned;
    this.completedCases.add(c.id);
    this.updateHud();
    this.persistProgress();
    this.openSuccessModal(c, chosen.text, earned);
  }

  private applyCredibilityPenalty(title: string, body: string, c: PollCase): void {
    playSfx('error');
    this.credibility = Math.max(0, this.credibility - 20);
    // Automatically reveal Truth Bars on mistake so player sees the overlap clearly
    if (!this.moeVisible) {
      this.moeVisible = true;
      this.hasInspectedMoe = true;
      this.truthBarCanvas.setShowMoe(true);
      this.updateMoeButton();
      this.updateChecklistAndPublish();
    }
    this.updateHud();
    this.persistProgress();
    this.syncWindowHandle();

    if (this.credibility <= 0) {
      this.openPenaltyModal(title, body, c, true);
    } else {
      this.openPenaltyModal(title, body, c, false);
    }
  }

  /* ================= MODALS ================= */
  private showModal(html: string, accent: 'default' | 'warn' | 'success' = 'default'): void {
    this.modalOpen = true;
    this.elDeskScreen.classList.add('modal-underlay-hidden');
    this.elModalCard.className =
      accent === 'warn'
        ? 'modal-card warn-accent'
        : accent === 'success'
          ? 'modal-card success-accent'
          : 'modal-card';
    this.elModalContent.innerHTML = html;
    this.elModalBackdrop.classList.remove('hidden');
  }

  private closeModal(): void {
    this.modalOpen = false;
    this.elModalBackdrop.classList.add('hidden');
    this.elModalContent.innerHTML = '';
    this.elDeskScreen.classList.remove('modal-underlay-hidden');
  }

  private openTutorialWelcomeModal(): void {
    playSfx('wizard');
    this.showModal(`
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge">INTERACTIVE TUTORIAL • WELCOME</span>
          <h3 class="modal-title">Welcome to the CivicPulse Data Desk!</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>Hi! I’m <strong>Nora Vance</strong>, Chief Data Editor. Breaking poll wires are arriving with hyped "horserace" headlines — your job is to check the real math before they go on air!</p>
        <div class="callout-box">
          <strong>Your 2-Step First Mission:</strong><br>
          1. Click <strong>SHOW TRUTH BARS (±MOE)</strong> to see each candidate’s real probability range.<br>
          2. Pick the accurate headline and hit <strong>PUBLISH TO AIR</strong>!
        </div>
      </div>
      <div class="modal-footer">
        <button id="modal-start-tut" class="btn btn-primary" type="button">LET'S INSPECT CASE 1 →</button>
      </div>
    `);
    document.getElementById('modal-start-tut')?.addEventListener('click', () => {
      playSfx('click');
      this.closeModal();
    });
  }

  private openNextConceptWizard(): void {
    const nextId = this.wizardQueue.shift();
    if (!nextId) return;
    this.seenConcepts.add(nextId);
    const wiz = CONCEPT_WIZARDS[nextId];
    playSfx('wizard');

    const moreCount = this.wizardQueue.length;
    this.showModal(`
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge">${escapeHtml(wiz.badge)}</span>
          <h3 class="modal-title">${escapeHtml(wiz.title)}</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>${escapeHtml(wiz.plainSummary)}</p>
        <div class="callout-box">
          <strong>Everyday Analogy:</strong> ${escapeHtml(wiz.realWorldAnalogy)}
        </div>
        <div class="callout-box formula">${escapeHtml(wiz.exampleFormula)}</div>
        <p><strong>Pro Tip:</strong> ${escapeHtml(wiz.takeaway)}</p>
      </div>
      <div class="modal-footer">
        <button id="modal-wiz-next" class="btn btn-primary" type="button">
          ${moreCount > 0 ? 'NEXT CONCEPT →' : 'GOT IT!'}
        </button>
      </div>
    `);

    document.getElementById('modal-wiz-next')?.addEventListener('click', () => {
      playSfx('click');
      this.closeModal();
      if (this.wizardQueue.length > 0) {
        this.openNextConceptWizard();
      }
    });
  }

  private openSampleBreakdownModal(c: PollCase): void {
    const ratioPct = Math.min(100, Math.round((c.sampleSize / 1000) * 100));
    this.showModal(
      `
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge danger">⚠ SAMPLE SIZE BREAKDOWN</span>
          <h3 class="modal-title">Dangerously Small Sample: n = ${c.sampleSize}</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>Reliable regional or national polls typically survey at least <strong>400–1,000+ people</strong>. With only <strong>${c.sampleSize}</strong> respondents, the Margin of Error balloons to <strong>±${c.moe.toFixed(1)}%</strong>!</p>
        <div class="sample-compare">
          <div class="compare-row">
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
              <span style="color:#fda4af;">This Poll (n = ${c.sampleSize})</span>
              <span style="font-family:var(--font-mono);color:#fda4af;">±${c.moe.toFixed(1)}% MOE (Shaky!)</span>
            </div>
            <div class="compare-bar-track">
              <div class="compare-bar-fill" style="width:${Math.max(12, ratioPct)}%;background:var(--coral);"></div>
            </div>
          </div>
          <div class="compare-row">
            <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
              <span style="color:#86efac;">Standard Reliable Poll (n = 1,000)</span>
              <span style="font-family:var(--font-mono);color:#86efac;">±3.1% MOE (Solid)</span>
            </div>
            <div class="compare-bar-track">
              <div class="compare-bar-fill" style="width:100%;background:var(--emerald);"></div>
            </div>
          </div>
        </div>
        <div class="callout-box">
          <strong>Why it matters:</strong> Huge ±${c.moe.toFixed(1)}% error bars mean a big-looking lead can actually be a total toss-up.
        </div>
      </div>
      <div class="modal-footer">
        <button id="modal-flag-sample" class="btn btn-amber" type="button">
          ${this.smallSampleFlagged ? '✓ ALREADY FLAGGED — CLOSE' : '⚠ FLAG SMALL SAMPLE & CONTINUE'}
        </button>
      </div>
    `,
      'warn'
    );

    document.getElementById('modal-flag-sample')?.addEventListener('click', () => {
      playSfx('highlight');
      this.smallSampleFlagged = true;
      this.renderSamplePill(c);
      this.updateChecklistAndPublish();
      this.closeModal();
    });
  }

  private openPenaltyModal(title: string, body: string, c: PollCase, isGameOver: boolean): void {
    const rangesHtml = c.options
      .map((o) => {
        const lo = Math.max(0, o.percent - c.moe).toFixed(1);
        const hi = Math.min(100, o.percent + c.moe).toFixed(1);
        return `<div><strong style="color:${o.color};">${escapeHtml(o.label)}</strong>: ${o.percent}% ± ${c.moe.toFixed(1)}% → <span style="font-family:var(--font-mono);">${lo}%–${hi}%</span></div>`;
      })
      .join('');

    this.showModal(
      `
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge danger">CREDIBILITY PENALTY • -20%</span>
          <h3 class="modal-title">${escapeHtml(title)}</h3>
        </div>
      </div>
      <div class="modal-body">
        <p>${escapeHtml(body)}</p>
        <div class="callout-box">
          <strong>Truth Bar &amp; Methodology Breakdown:</strong><br>
          ${rangesHtml}
          <div style="margin-top:6px;color:#fde68a;">${escapeHtml(c.breakdownSummary)}</div>
        </div>
      </div>
      <div class="modal-footer">
        <button id="modal-penalty-ok" class="btn btn-primary" type="button">
          ${isGameOver ? 'VIEW BROADCAST REPORT' : 'REVISE HEADLINE'}
        </button>
      </div>
    `,
      'warn'
    );

    document.getElementById('modal-penalty-ok')?.addEventListener('click', () => {
      playSfx('click');
      this.closeModal();
      if (isGameOver) {
        this.finishRun(false);
      }
    });
  }

  private openSuccessModal(c: PollCase, publishedHeadline: string, earned: number): void {
    const isLast = this.caseIndex >= POLL_CASES.length - 1;
    this.showModal(
      `
      <div class="modal-header">
        <img class="modal-avatar" src="assets/editor_avatar.png" alt="Chief Editor Nora Vance">
        <div>
          <span class="modal-badge success">ON AIR • +${earned} PTS</span>
          <h3 class="modal-title">Accurate Broadcast Published!</h3>
        </div>
      </div>
      <div class="modal-body">
        <div class="on-air-preview">
          <div class="on-air-tag">● CIVICPULSE VERIFIED HEADLINE</div>
          <div class="on-air-headline">${escapeHtml(publishedHeadline)}</div>
        </div>
        <p>${escapeHtml(c.successNote)}</p>
      </div>
      <div class="modal-footer">
        <button id="modal-next-case" class="btn btn-primary" type="button">
          ${isLast ? 'VIEW FINAL BROADCAST REPORT →' : `NEXT POLL CASE (${this.caseIndex + 2}/${POLL_CASES.length}) →`}
        </button>
      </div>
    `,
      'success'
    );

    document.getElementById('modal-next-case')?.addEventListener('click', () => {
      playSfx('broadcast');
      this.closeModal();
      if (isLast) {
        this.finishRun(true);
      } else {
        this.loadCase(this.caseIndex + 1, false);
        this.persistProgress();
      }
    });
  }

  private openGlossaryModal(): void {
    const items = Object.values(CONCEPT_WIZARDS)
      .map(
        (w) => `
        <div class="callout-box" style="margin-bottom:10px;">
          <strong style="color:var(--cyan);">${escapeHtml(w.title)}</strong><br>
          <span>${escapeHtml(w.plainSummary)}</span><br>
          <span style="font-family:var(--font-mono);font-size:12px;color:#fde68a;">${escapeHtml(w.exampleFormula)}</span>
        </div>`
      )
      .join('');

    this.showModal(`
      <div class="modal-header">
        <div>
          <span class="modal-badge">PLAIN-LANGUAGE FIELD GUIDE</span>
          <h3 class="modal-title">Poll &amp; Chart Literacy Glossary</h3>
        </div>
      </div>
      <div class="modal-body">${items}</div>
      <div class="modal-footer">
        <button id="modal-guide-close" data-esc-close="true" class="btn btn-primary" type="button">BACK TO DESK</button>
      </div>
    `);

    document.getElementById('modal-guide-close')?.addEventListener('click', () => {
      playSfx('click');
      this.closeModal();
    });
  }

  private finishRun(won: boolean): void {
    deleteState(SAVE_KEY).catch(() => undefined);
    this.hasSavedRun = false;
    this.elBtnContinue.classList.add('hidden');
    this.persistProgress();

    const rank = getRank(this.score);
    this.elEndBadge.textContent = won
      ? 'BROADCAST COMPLETE • ALL 8 CASES VERIFIED'
      : 'BROADCAST SUSPENDED • CREDIBILITY DEPLETED';
    this.elEndTitle.innerHTML = won
      ? 'NEWSROOM <span>MASTERED!</span>'
      : 'CREDIBILITY <span>LOST</span>';
    this.elEndSubtitle.textContent = won
      ? 'Outstanding data journalism! You busted horserace hype, read margin-of-error truth bars, caught tiny samples, and exposed survey bias like a pro.'
      : 'Your newsroom credibility hit 0% after publishing misleading headlines. Review the Truth Bars (±MOE) and methodology clues, then jump back on the desk!';
    this.elEndScore.textContent = `${this.score}`;
    this.elEndCred.textContent = `${this.credibility}%`;
    this.elEndRank.textContent = rank;

    this.showScreen(won ? 'victory' : 'gameover');
  }

  /* ================= LOOP & WINDOW.GAME HANDLE ================= */
  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    if (!this.paused) {
      this.step(dt);
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  private step(dt: number): void {
    this.backdropCanvas.tick(dt);
    if (this.screen === 'playing') {
      this.truthBarCanvas.tick(dt);
    }
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.buildHandleState(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds / 0.016));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.step(dt);
        }
        this.syncWindowHandle();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastTime = performance.now();
      },
    };
    window.game = handle;
  }

  private buildHandleState() {
    const rank = getRank(this.score);
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.ceil(this.credibility / 20),
      credibility: this.credibility,
      caseIndex: this.caseIndex,
      totalCases: POLL_CASES.length,
      rank,
      tutorialStep: this.tutorialStep,
      moeVisible: this.moeVisible,
      player: {
        rank,
        credibility: this.credibility,
        score: this.score,
      },
    };
  }

  private syncWindowHandle(): void {
    if (window.game) {
      window.game.state = this.buildHandleState();
    }
  }
}

async function bootstrap(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if fonts API unavailable
  }
  new MarginOfTruthGame();
}

bootstrap();
