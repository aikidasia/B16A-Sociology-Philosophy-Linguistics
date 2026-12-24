import {
  CASES,
  CHARACTER_META,
  DEFAULT_SAVE,
  getRankForSolvedCount,
  MAXIM_ORDER,
  MAXIMS,
  RANKS,
  TUTORIAL_CASE,
} from '../data/curriculum';
import type { SleuthAudio } from '../audio';
import type { StageScene } from '../scenes/StageScene';
import type { CaseData, GamePhase, GameScreen, MaximId, SaveData } from '../types';

export interface DeskCallbacks {
  onSaveChanged: (save: SaveData) => void;
  onResetSave: () => void;
}

export class DeskUI {
  private stage: StageScene;
  private audio: SleuthAudio;
  private save: SaveData;
  private callbacks: DeskCallbacks;

  public screen: GameScreen = 'title';
  public phase: GamePhase = 'title';
  private activeCaseIndex = 0;
  private usedHintThisCase = false;
  private wrongAttemptsThisCase = 0;
  private pendingMaximPopup: MaximId | null = null;
  private pendingRankUpIndex: number | null = null;
  private stageReady = false;

  // DOM references
  private hudBar = document.getElementById('hud-bar')!;
  private hudCaseLabel = document.getElementById('hud-case-label')!;
  private hudRankLabel = document.getElementById('hud-rank-label')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private muteIcon = document.getElementById('mute-icon')!;

  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
  private btnTitleGuide = document.getElementById('btn-title-guide') as HTMLButtonElement;
  private btnTitleMute = document.getElementById('btn-title-mute') as HTMLButtonElement;

  private playLayer = document.getElementById('play-layer')!;
  private bubbleSetup = document.getElementById('bubble-setup')!;
  private bubbleSetupName = document.getElementById('bubble-setup-name')!;
  private bubbleSetupText = document.getElementById('bubble-setup-text')!;
  private bubbleTarget = document.getElementById('bubble-target')!;
  private bubbleTargetName = document.getElementById('bubble-target-name')!;
  private bubbleTargetText = document.getElementById('bubble-target-text')!;

  private deskStepBadge = document.getElementById('desk-step-badge')!;
  private deskPrompt = document.getElementById('desk-prompt')!;
  private deskStampedMaxim = document.getElementById('desk-stamped-maxim')!;
  private btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private deskHintBox = document.getElementById('desk-hint-box')!;
  private deskFeedback = document.getElementById('desk-feedback')!;
  private maximGrid = document.getElementById('maxim-grid')!;
  private subtextGrid = document.getElementById('subtext-grid')!;
  private replayPanel = document.getElementById('replay-panel')!;
  private replayLiteral = document.getElementById('replay-literal')!;
  private replayIntended = document.getElementById('replay-intended')!;
  private replayTipText = document.getElementById('replay-tip-text')!;
  private btnNextCase = document.getElementById('btn-next-case') as HTMLButtonElement;

  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalEyebrow = document.getElementById('modal-eyebrow')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalBody = document.getElementById('modal-body')!;
  private modalActions = document.getElementById('modal-actions')!;

  private guideBackdrop = document.getElementById('guide-backdrop')!;
  private guideList = document.getElementById('guide-list')!;
  private casesBackdrop = document.getElementById('cases-backdrop')!;
  private casesList = document.getElementById('cases-list')!;

  constructor(stage: StageScene, audio: SleuthAudio, initialSave: SaveData, callbacks: DeskCallbacks) {
    this.stage = stage;
    this.audio = audio;
    this.save = initialSave;
    this.callbacks = callbacks;
    this.activeCaseIndex = Math.min(Math.max(0, initialSave.currentCaseIndex), CASES.length - 1);

    this.buildMaximGuide();
    this.bindEvents();
    this.updateMuteLabels();
    this.refreshTitleButtons();
  }

  markStageReady(): void {
    this.stageReady = true;
    this.btnStart.disabled = false;
    this.refreshTitleButtons();
  }

  private refreshTitleButtons(): void {
    if (!this.stageReady) {
      this.btnStart.textContent = 'Loading Stage...';
      return;
    }
    const hasProgress = this.save.tutorialDone || this.save.solvedCaseIds.length > 0;
    if (hasProgress) {
      this.btnStart.textContent = '▶ Continue Investigation';
      this.btnContinue.textContent = '↺ Replay Tutorial';
      this.btnContinue.classList.remove('hidden');
    } else {
      this.btnStart.textContent = '🔎 Start Investigation!';
      this.btnContinue.classList.add('hidden');
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      if (!this.stageReady) return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      if (!this.save.tutorialDone) {
        this.startTutorial();
      } else {
        this.startCase(this.activeCaseIndex);
      }
    });

    this.btnContinue.addEventListener('click', () => {
      if (!this.stageReady) return;
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.startTutorial();
    });

    this.btnTitleGuide.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playClick();
      this.openGuide();
    });

    this.btnTitleMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabels();
    });

    document.getElementById('btn-mute')!.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabels();
    });

    document.getElementById('btn-guide')!.addEventListener('click', () => {
      this.audio.playClick();
      this.openGuide();
    });

    document.getElementById('btn-close-guide')!.addEventListener('click', () => {
      this.audio.playClick();
      this.guideBackdrop.classList.add('hidden');
    });

    document.getElementById('btn-cases')!.addEventListener('click', () => {
      this.audio.playClick();
      this.openCasesModal();
    });

    document.getElementById('btn-close-cases')!.addEventListener('click', () => {
      this.audio.playClick();
      this.casesBackdrop.classList.add('hidden');
    });

    document.getElementById('btn-replay-tutorial')!.addEventListener('click', () => {
      this.audio.playClick();
      this.casesBackdrop.classList.add('hidden');
      this.startTutorial();
    });

    document.getElementById('btn-reset-progress')!.addEventListener('click', () => {
      this.audio.playClick();
      this.save = structuredClone(DEFAULT_SAVE);
      this.activeCaseIndex = 0;
      this.callbacks.onResetSave();
      this.casesBackdrop.classList.add('hidden');
      this.startTutorial();
    });

    this.btnHint.addEventListener('click', () => {
      this.audio.playPop();
      this.showHint();
    });

    this.btnNextCase.addEventListener('click', () => {
      this.audio.playClick();
      this.advanceAfterReplay();
    });

    // Keyboard shortcuts (1-4 for choices, Enter/Space to advance, H for Guide, M for Mute)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteLabels();
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        if (this.guideBackdrop.classList.contains('hidden')) {
          this.openGuide();
        } else {
          this.guideBackdrop.classList.add('hidden');
        }
        return;
      }
      if (e.key === 'Escape') {
        this.guideBackdrop.classList.add('hidden');
        this.casesBackdrop.classList.add('hidden');
        return;
      }

      if (!this.guideBackdrop.classList.contains('hidden') || !this.casesBackdrop.classList.contains('hidden')) {
        return;
      }

      if (!this.modalBackdrop.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ') {
          const primary = this.modalActions.querySelector('button.primary-btn') as HTMLButtonElement | null;
          primary?.click();
        }
        return;
      }

      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        this.btnStart.click();
        return;
      }

      if (this.phase === 'spot_maxim') {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < 4) {
          const btns = this.maximGrid.querySelectorAll('button');
          (btns[idx] as HTMLButtonElement | undefined)?.click();
        }
      } else if (this.phase === 'decode_subtext' || this.phase === 'tutorial_puzzle') {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < 3) {
          const btns = this.subtextGrid.querySelectorAll('button');
          (btns[idx] as HTMLButtonElement | undefined)?.click();
        }
      } else if (this.phase === 'comic_replay' || this.phase === 'tutorial_replay') {
        if (e.key === 'Enter' || e.key === ' ') {
          this.btnNextCase.click();
        }
      }
    });
  }

  private updateMuteLabels(): void {
    const muted = this.audio.isMuted();
    this.muteIcon.textContent = muted ? '🔇' : '🔊';
    this.btnTitleMute.textContent = muted ? '🔇 Sound Off' : '🔊 Sound On';
  }

  private updateHud(): void {
    const rank = getRankForSolvedCount(this.save.solvedCaseIds.length);
    this.hudRankLabel.textContent = `${rank.badge} ${rank.title}`;
    this.hudScore.textContent = `${this.save.score} pts`;
    if (this.save.streak >= 2) {
      this.hudStreak.textContent = `🔥 ${this.save.streak}`;
      this.hudStreak.classList.remove('hidden');
    } else {
      this.hudStreak.classList.add('hidden');
    }

    if (
      this.phase === 'tutorial_intro' ||
      this.phase === 'tutorial_puzzle' ||
      this.phase === 'tutorial_replay'
    ) {
      this.hudCaseLabel.textContent = 'Tutorial';
    } else {
      this.hudCaseLabel.textContent = `Case ${this.activeCaseIndex + 1}/${CASES.length}`;
    }
  }

  // ===== INTERACTIVE TUTORIAL ("Can You Pass the Salt?") =====

  startTutorial(): void {
    this.screen = 'playing';
    this.phase = 'tutorial_intro';
    this.titleOverlay.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.playLayer.classList.remove('hidden');
    this.updateHud();

    this.stage.applyCast({
      backdrop: TUTORIAL_CASE.backdrop,
      leftChar: TUTORIAL_CASE.leftChar,
      rightChar: TUTORIAL_CASE.rightChar,
      leftExpr: 0,
      rightExpr: 0,
      activeSide: 'both',
    });

    this.bubbleSetup.classList.add('hidden');
    this.bubbleTarget.classList.add('hidden');
    this.maximGrid.classList.add('hidden');
    this.subtextGrid.classList.add('hidden');
    this.replayPanel.classList.add('hidden');
    this.deskHintBox.classList.add('hidden');
    this.deskFeedback.classList.add('hidden');

    this.showModal(
      'WELCOME, DETECTIVE!',
      'What is Pragmatics?',
      `<p>Sometimes words mean <strong>more</strong> than their dictionary definition!</p>
       <div class="concept-box">
         <strong>Pragmatics</strong> is the everyday superpower of using <em>context</em> to figure out what someone <strong>really means</strong>.
       </div>
       <p style="margin-top:10px;">Let's try a classic lunch-table puzzle with Chef Tessa and Leo!</p>`,
      [
        {
          label: 'Try the Salt Puzzle ➜',
          primary: true,
          onClick: () => {
            this.hideModal();
            this.beginTutorialPuzzle();
          },
        },
      ]
    );
  }

  private beginTutorialPuzzle(): void {
    this.phase = 'tutorial_puzzle';
    this.audio.playPop();
    this.stage.applyCast({
      backdrop: TUTORIAL_CASE.backdrop,
      leftChar: TUTORIAL_CASE.leftChar,
      rightChar: TUTORIAL_CASE.rightChar,
      leftExpr: 2,
      rightExpr: 0,
      activeSide: 'both',
    });
    this.stage.spawnComicBurst('?', 'left');

    this.renderSpeechBubbles(
      CHARACTER_META[TUTORIAL_CASE.leftChar].name,
      TUTORIAL_CASE.setupText,
      CHARACTER_META[TUTORIAL_CASE.rightChar].name,
      TUTORIAL_CASE.targetText,
      'left',
      'right'
    );

    this.deskStepBadge.textContent = 'TUTORIAL';
    this.deskPrompt.textContent =
      'Leo obeyed the literal words ("Yes!") without moving! What did Chef Tessa REALLY mean?';
    this.deskStampedMaxim.classList.add('hidden');
    this.btnHint.classList.add('hidden');
    this.deskHintBox.classList.add('hidden');
    this.deskFeedback.classList.add('hidden');
    this.maximGrid.classList.add('hidden');
    this.replayPanel.classList.add('hidden');
    this.subtextGrid.classList.remove('hidden');

    this.subtextGrid.innerHTML = '';
    TUTORIAL_CASE.choices.forEach((choice, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'subtext-choice-btn';
      btn.innerHTML = `<span class="choice-num">${i + 1}</span><span>${choice.text}</span>`;
      btn.addEventListener('click', () => {
        if (choice.isCorrect) {
          this.audio.playAha();
          this.stage.setExpressions(3, 3, 'both');
          this.stage.spawnComicBurst('!', 'both');
          this.stage.spawnComicBurst('star', 'both');
          this.showTutorialReplay();
        } else {
          this.audio.playWrong();
          this.stage.spawnComicBurst('?', 'right');
          this.showFeedback(choice.wrongFeedback ?? 'Look past the literal words!', false);
        }
      });
      this.subtextGrid.appendChild(btn);
    });
  }

  private showTutorialReplay(): void {
    this.phase = 'tutorial_replay';
    this.save.tutorialDone = true;
    this.callbacks.onSaveChanged(this.save);

    this.deskStepBadge.textContent = 'AHA! DECODED';
    this.deskPrompt.textContent = 'Comic Replay: Literal Words vs. Intended Meaning!';
    this.deskFeedback.classList.add('hidden');
    this.subtextGrid.classList.add('hidden');
    this.replayPanel.classList.remove('hidden');

    this.replayLiteral.textContent = TUTORIAL_CASE.literalSummary;
    this.replayIntended.textContent = TUTORIAL_CASE.intendedSummary;
    this.replayTipText.textContent = TUTORIAL_CASE.realLifeTip;
    this.btnNextCase.textContent = 'Start Case 1 ➜';
  }

  // ===== STANDARD CASE GAMEPLAY =====

  startCase(index: number): void {
    const safeIdx = Math.min(Math.max(0, index), CASES.length - 1);
    this.activeCaseIndex = safeIdx;
    this.save.currentCaseIndex = safeIdx;
    this.usedHintThisCase = false;
    this.wrongAttemptsThisCase = 0;

    this.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.playLayer.classList.remove('hidden');

    const c = CASES[safeIdx];
    this.phase = !this.save.seenMaxims.includes(c.floutedMaxim) ? 'concept_popup' : 'spot_maxim';
    this.updateHud();

    // Put speakers on stage
    const leftExpr = c.setupSpeaker === 'left' ? c.setupExpr : c.listenerExpr;
    const rightExpr = c.setupSpeaker === 'right' ? c.setupExpr : c.listenerExpr;
    this.stage.applyCast({
      backdrop: c.backdrop,
      leftChar: c.leftChar,
      rightChar: c.rightChar,
      leftExpr: c.targetSpeaker === 'left' ? c.targetExpr : leftExpr,
      rightExpr: c.targetSpeaker === 'right' ? c.targetExpr : rightExpr,
      activeSide: c.targetSpeaker,
    });

    this.renderSpeechBubbles(
      CHARACTER_META[c.setupSpeaker === 'left' ? c.leftChar : c.rightChar].name,
      c.setupText,
      CHARACTER_META[c.targetSpeaker === 'left' ? c.leftChar : c.rightChar].name,
      c.targetText,
      c.setupSpeaker,
      c.targetSpeaker
    );
    this.audio.playPop();

    // Check if this case introduces a Grice's Maxim for the very first time!
    if (!this.save.seenMaxims.includes(c.floutedMaxim)) {
      this.pendingMaximPopup = c.floutedMaxim;
      this.save.seenMaxims.push(c.floutedMaxim);
      this.callbacks.onSaveChanged(this.save);
      this.showNewMaximPopup(c.floutedMaxim, () => {
        this.pendingMaximPopup = null;
        this.beginSpotMaximStep(c);
      });
    } else {
      this.beginSpotMaximStep(c);
    }
  }

  private showNewMaximPopup(maximId: MaximId, onDone: () => void): void {
    this.phase = 'concept_popup';
    const m = MAXIMS[maximId];
    this.showModal(
      `NEW GRICE'S MAXIM UNLOCKED`,
      `Maxim of ${m.name}`,
      `<p><strong>Plain Rule:</strong> ${m.plainDefinition}</p>
       <div class="concept-box" style="border-left: 8px solid ${m.color};">
         <strong>When someone bends it:</strong> ${m.floutExplanation}
       </div>
       <p style="margin-top:10px; font-size:14px; color:#45506b;"><strong>Everyday Example:</strong> ${m.everydayExample}</p>`,
      [
        {
          label: `Got It — Spot ${m.name}! ➜`,
          primary: true,
          onClick: () => {
            this.hideModal();
            onDone();
          },
        },
      ]
    );
  }

  private beginSpotMaximStep(c: CaseData): void {
    this.phase = 'spot_maxim';
    this.deskStepBadge.textContent = `CASE ${c.caseNumber} • STEP 1 OF 2`;
    this.deskPrompt.textContent = `Which of Grice's Maxims is ${CHARACTER_META[c.targetSpeaker === 'left' ? c.leftChar : c.rightChar].name} bending?`;
    this.deskStampedMaxim.classList.add('hidden');
    this.btnHint.classList.remove('hidden');
    this.deskHintBox.classList.add('hidden');
    this.deskFeedback.classList.add('hidden');
    this.subtextGrid.classList.add('hidden');
    this.replayPanel.classList.add('hidden');
    this.maximGrid.classList.remove('hidden');

    this.maximGrid.innerHTML = '';
    MAXIM_ORDER.forEach((id, idx) => {
      const m = MAXIMS[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'maxim-stamp-btn';
      btn.innerHTML = `
        <div class="maxim-stamp-top">
          <span class="maxim-dot" style="background:${m.color}"></span>
          <span class="maxim-stamp-name">${m.name}</span>
          <span class="maxim-stamp-key">${idx + 1}</span>
        </div>
        <div class="maxim-stamp-desc">${m.shortRule}</div>
      `;
      btn.addEventListener('click', () => this.handleMaximChoice(c, id));
      this.maximGrid.appendChild(btn);
    });
  }

  private handleMaximChoice(c: CaseData, picked: MaximId): void {
    if (picked === c.floutedMaxim) {
      this.audio.playStamp();
      this.stage.spawnComicBurst('!', c.targetSpeaker);
      const m = MAXIMS[picked];
      this.deskStampedMaxim.textContent = `✓ ${m.name.toUpperCase()} FLOUT`;
      this.deskStampedMaxim.style.background = m.color;
      this.deskStampedMaxim.classList.remove('hidden');
      this.showFeedback(`Spot on! That bends the Maxim of ${m.name} (${m.shortRule}). Now decode the hidden meaning!`, true);
      this.beginDecodeSubtextStep(c);
    } else {
      this.wrongAttemptsThisCase++;
      this.save.streak = 0;
      this.updateHud();
      this.audio.playWrong();
      this.stage.spawnComicBurst('?', c.targetSpeaker);
      const pickedDef = MAXIMS[picked];
      this.showFeedback(
        `Not quite ${pickedDef.name} (${pickedDef.shortRule}). Hint: ${c.maximHint}`,
        false
      );
    }
  }

  private beginDecodeSubtextStep(c: CaseData): void {
    this.phase = 'decode_subtext';
    const speakerName = CHARACTER_META[c.targetSpeaker === 'left' ? c.leftChar : c.rightChar].name;
    this.deskStepBadge.textContent = `CASE ${c.caseNumber} • STEP 2 OF 2`;
    this.deskPrompt.textContent = `What does ${speakerName} REALLY intend to say?`;
    this.deskHintBox.classList.add('hidden');
    this.maximGrid.classList.add('hidden');
    this.replayPanel.classList.add('hidden');
    this.subtextGrid.classList.remove('hidden');

    // Deterministic order per case so choices aren't always index 0
    const ordered = this.orderChoicesForCase(c);
    this.subtextGrid.innerHTML = '';
    ordered.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'subtext-choice-btn';
      btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span>${choice.text}</span>`;
      btn.addEventListener('click', () => {
        if (choice.isCorrect) {
          this.handleCaseSolved(c);
        } else {
          this.wrongAttemptsThisCase++;
          this.save.streak = 0;
          this.updateHud();
          this.audio.playWrong();
          this.stage.spawnComicBurst('?', c.targetSpeaker);
          this.showFeedback(choice.wrongFeedback ?? c.subtextHint, false);
        }
      });
      this.subtextGrid.appendChild(btn);
    });
  }

  private orderChoicesForCase(c: CaseData) {
    const arr = [...c.subtextChoices];
    const shift = c.caseNumber % arr.length;
    return arr.slice(shift).concat(arr.slice(0, shift));
  }

  private handleCaseSolved(c: CaseData): void {
    this.phase = 'comic_replay';
    const prevRank = getRankForSolvedCount(this.save.solvedCaseIds.length);
    const alreadySolved = this.save.solvedCaseIds.includes(c.id);

    if (!alreadySolved) {
      this.save.solvedCaseIds.push(c.id);
      const basePts = 100;
      const accuracyBonus = this.wrongAttemptsThisCase === 0 ? 50 : 0;
      const hintPenalty = this.usedHintThisCase ? 20 : 0;
      this.save.streak += 1;
      this.save.bestStreak = Math.max(this.save.bestStreak, this.save.streak);
      const streakBonus = Math.min(this.save.streak * 15, 75);
      this.save.score += Math.max(50, basePts + accuracyBonus + streakBonus - hintPenalty);
      this.save.bestScore = Math.max(this.save.bestScore, this.save.score);
    }

    const newRank = getRankForSolvedCount(this.save.solvedCaseIds.length);
    if (newRank.index > prevRank.index) {
      this.pendingRankUpIndex = newRank.index;
    }

    if (this.activeCaseIndex + 1 < CASES.length) {
      this.save.currentCaseIndex = Math.max(this.save.currentCaseIndex, this.activeCaseIndex + 1);
    }

    this.callbacks.onSaveChanged(this.save);
    this.updateHud();

    // Comic Replay celebration!
    this.audio.playAha();
    this.stage.setExpressions(c.replayLeftExpr, c.replayRightExpr, 'both');
    this.stage.spawnComicBurst(c.replayIcon, c.targetSpeaker);
    this.stage.spawnComicBurst('star', 'both');

    this.deskStepBadge.textContent = 'AHA! CASE SOLVED';
    this.deskPrompt.textContent = `${c.title} — Literal vs. Intended Meaning`;
    this.btnHint.classList.add('hidden');
    this.deskHintBox.classList.add('hidden');
    this.deskFeedback.classList.add('hidden');
    this.subtextGrid.classList.add('hidden');
    this.replayPanel.classList.remove('hidden');

    this.replayLiteral.textContent = c.literalSummary;
    this.replayIntended.textContent = c.intendedSummary;
    this.replayTipText.textContent = c.realLifeTip;

    this.btnNextCase.textContent =
      this.activeCaseIndex + 1 < CASES.length ? 'Next Case ➜' : 'Finish Investigation 🏆';
  }

  private advanceAfterReplay(): void {
    if (this.phase === 'tutorial_replay') {
      this.startCase(0);
      return;
    }

    if (this.pendingRankUpIndex !== null) {
      const rank = RANKS[this.pendingRankUpIndex];
      this.pendingRankUpIndex = null;
      this.showRankUpModal(rank.index);
      return;
    }

    if (this.activeCaseIndex + 1 < CASES.length) {
      this.startCase(this.activeCaseIndex + 1);
    } else {
      this.showCompletionModal();
    }
  }

  private showRankUpModal(rankIndex: number): void {
    this.phase = 'rank_up';
    const rank = RANKS[rankIndex];
    this.audio.playRankUp();
    this.stage.spawnComicBurst('star', 'both');

    const isFinal = rankIndex >= RANKS.length - 1;
    this.showModal(
      'SOCIAL RANK PROMOTION!',
      `${rank.badge} ${rank.title}`,
      `<p>${rank.description}</p>
       <div class="concept-box">
         <strong>Score:</strong> ${this.save.score} pts &nbsp;•&nbsp;
         <strong>Cases Solved:</strong> ${this.save.solvedCaseIds.length}/${CASES.length}
       </div>`,
      [
        {
          label: isFinal ? 'Celebrate Mastery! 🏆' : 'Unlock Next Cases ➜',
          primary: true,
          onClick: () => {
            this.hideModal();
            if (this.activeCaseIndex + 1 < CASES.length) {
              this.startCase(this.activeCaseIndex + 1);
            } else {
              this.showCompletionModal();
            }
          },
        },
      ]
    );
  }

  private showCompletionModal(): void {
    this.phase = 'complete';
    this.screen = 'gameover';
    this.audio.playRankUp();
    this.stage.spawnComicBurst('star', 'both');

    this.showModal(
      'ALL 10 CASES DECODED!',
      '🏆 Master Pragmatist!',
      `<p>You mastered <strong>Grice's 4 Maxims</strong> (Quantity, Quality, Relation, and Manner) and uncovered the hidden subtext in every cafeteria, hallway, and library dialogue!</p>
       <div class="concept-box">
         <strong>Final Score:</strong> ${this.save.score} pts<br/>
         <strong>Best Streak:</strong> ${this.save.bestStreak} in a row<br/>
         <strong>Real-World Superpower:</strong> Pause, check context, and listen for what people <em>intend</em> — not just their literal words!
       </div>`,
      [
        {
          label: '📋 Review Cases',
          primary: false,
          onClick: () => {
            this.hideModal();
            this.openCasesModal();
          },
        },
        {
          label: '↺ Play Again',
          primary: true,
          onClick: () => {
            this.hideModal();
            this.screen = 'playing';
            this.startCase(0);
          },
        },
      ]
    );
  }

  // ===== UI HELPERS =====

  private renderSpeechBubbles(
    setupName: string,
    setupText: string,
    targetName: string,
    targetText: string,
    setupSide: 'left' | 'right',
    targetSide: 'left' | 'right'
  ): void {
    this.bubbleSetup.classList.remove('hidden', 'bubble-left', 'bubble-right');
    this.bubbleSetup.classList.add(setupSide === 'left' ? 'bubble-left' : 'bubble-right');
    this.bubbleSetupName.textContent = setupName;
    this.bubbleSetupText.textContent = `“${setupText}”`;

    this.bubbleTarget.classList.remove('hidden', 'bubble-left', 'bubble-right');
    this.bubbleTarget.classList.add(targetSide === 'left' ? 'bubble-left' : 'bubble-right');
    this.bubbleTargetName.textContent = targetName;
    this.bubbleTargetText.textContent = `“${targetText}”`;

    // Keep left-side bubble visually first in the flex row
    const stageEl = document.getElementById('speech-stage')!;
    if (setupSide === 'left') {
      stageEl.appendChild(this.bubbleSetup);
      stageEl.appendChild(this.bubbleTarget);
    } else {
      stageEl.appendChild(this.bubbleTarget);
      stageEl.appendChild(this.bubbleSetup);
    }
  }

  private showHint(): void {
    const c = CASES[this.activeCaseIndex];
    if (!c) return;
    this.usedHintThisCase = true;
    const hintText = this.phase === 'spot_maxim' ? c.maximHint : c.subtextHint;
    this.deskHintBox.textContent = `💡 Detective Clue: ${hintText}`;
    this.deskHintBox.classList.remove('hidden');
  }

  private showFeedback(msg: string, isSuccess: boolean): void {
    this.deskFeedback.textContent = msg;
    this.deskFeedback.classList.toggle('success', isSuccess);
    this.deskFeedback.classList.remove('hidden');
  }

  private showModal(
    eyebrow: string,
    title: string,
    bodyHtml: string,
    actions: Array<{ label: string; primary: boolean; onClick: () => void }>
  ): void {
    this.modalEyebrow.textContent = eyebrow;
    this.modalTitle.textContent = title;
    this.modalBody.innerHTML = bodyHtml;
    this.modalActions.innerHTML = '';
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `comic-btn ${act.primary ? 'primary-btn' : 'ghost-btn'} compact-btn`;
      btn.textContent = act.label;
      btn.addEventListener('click', () => {
        this.audio.playClick();
        act.onClick();
      });
      this.modalActions.appendChild(btn);
    }
    this.modalBackdrop.classList.remove('hidden');
  }

  private hideModal(): void {
    this.modalBackdrop.classList.add('hidden');
  }

  private buildMaximGuide(): void {
    this.guideList.innerHTML = '';
    for (const id of MAXIM_ORDER) {
      const m = MAXIMS[id];
      const item = document.createElement('div');
      item.className = 'guide-item';
      item.style.borderTop = `6px solid ${m.color}`;
      item.innerHTML = `
        <div class="guide-item-title">
          <span class="maxim-dot" style="background:${m.color}"></span>
          <span>${m.name}</span>
        </div>
        <div class="guide-item-plain">${m.plainDefinition}</div>
        <div class="guide-item-ex"><strong>Example:</strong> ${m.everydayExample}</div>
      `;
      this.guideList.appendChild(item);
    }
  }

  private openGuide(): void {
    this.guideBackdrop.classList.remove('hidden');
  }

  private openCasesModal(): void {
    this.casesList.innerHTML = '';
    const maxUnlocked = Math.min(CASES.length - 1, this.save.solvedCaseIds.length);
    CASES.forEach((c, idx) => {
      const solved = this.save.solvedCaseIds.includes(c.id);
      const unlocked = idx <= maxUnlocked || solved;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `case-row-btn${solved ? ' solved' : ''}${idx === this.activeCaseIndex ? ' current' : ''}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span><strong>#${c.caseNumber}</strong> ${c.title}</span>
        <span>${solved ? '✅' : unlocked ? '🔎' : '🔒'}</span>
      `;
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.casesBackdrop.classList.add('hidden');
        this.startCase(idx);
      });
      this.casesList.appendChild(btn);
    });
    this.casesBackdrop.classList.remove('hidden');
  }

  getStateSnapshot() {
    const rank = getRankForSolvedCount(this.save.solvedCaseIds.length);
    return {
      screen: this.screen,
      phase: this.phase,
      score: this.save.score,
      streak: this.save.streak,
      lives: 3,
      caseIndex: this.activeCaseIndex,
      rankTitle: rank.title,
      solvedCount: this.save.solvedCaseIds.length,
      totalCases: CASES.length,
      player: { x: 0, y: 0 },
    };
  }
}
