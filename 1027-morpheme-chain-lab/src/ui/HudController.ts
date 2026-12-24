import {
  FIELD_NOTES,
  MISSIONS,
  REGIONS,
  WIZARDS,
  isRegionUnlocked,
} from '../data/curriculum';
import { gameBus } from '../events';
import { sound } from '../audio';
import { MissionDef, MorphemeTileDef, SaveData, WizardDef } from '../types';

export class HudController {
  private titleOverlay = document.getElementById('title-overlay')!;
  private hudTop = document.getElementById('hud-top')!;
  private missionHeaderWrap = document.getElementById('mission-header-wrap')!;
  private tutorialBar = document.getElementById('tutorial-bar')!;
  private feedbackToast = document.getElementById('feedback-toast')!;

  private hudRegionLabel = document.getElementById('hud-region-label')!;
  private hudMoves = document.getElementById('hud-moves')!;
  private hudLp = document.getElementById('hud-lp')!;
  private btnMute = document.getElementById('btn-mute')!;

  private badgeTypology = document.getElementById('badge-typology')!;
  private badgeLanguage = document.getElementById('badge-language')!;
  private targetSentence = document.getElementById('target-sentence')!;
  private glossStrip = document.getElementById('gloss-strip')!;

  private wizardOverlay = document.getElementById('wizard-overlay')!;
  private wizardTitle = document.getElementById('wizard-title')!;
  private wizardBadge = document.getElementById('wizard-badge')!;
  private wizardDesc = document.getElementById('wizard-desc')!;
  private wizardExample = document.getElementById('wizard-example')!;

  private notesOverlay = document.getElementById('notes-overlay')!;
  private notesLpCount = document.getElementById('notes-lp-count')!;
  private notesList = document.getElementById('notes-list')!;

  private mapOverlay = document.getElementById('map-overlay')!;
  private mapRegionsList = document.getElementById('map-regions-list')!;

  private resultOverlay = document.getElementById('result-overlay')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultWordDisplay = document.getElementById('result-word-display')!;
  private resultTakeaway = document.getElementById('result-takeaway')!;
  private resultReward = document.getElementById('result-reward')!;
  private btnResultPrimary = document.getElementById('btn-result-primary') as HTMLButtonElement;
  private btnResultSecondary = document.getElementById('btn-result-secondary') as HTMLButtonElement;

  private toastTimer: number | null = null;
  private saveRef: () => SaveData;
  private onUnlockNote: (noteId: string, cost: number) => boolean;
  private onModalToggle: (open: boolean) => void;
  private resultMode: 'complete' | 'outOfMoves' = 'complete';

  constructor(
    getSave: () => SaveData,
    onUnlockNote: (noteId: string, cost: number) => boolean,
    onModalToggle: (open: boolean) => void,
  ) {
    this.saveRef = getSave;
    this.onUnlockNote = onUnlockNote;
    this.onModalToggle = onModalToggle;
    this.bindDomEvents();
    this.bindBusEvents();
  }

  private bindDomEvents(): void {
    const startBtn = document.getElementById('btn-start')!;
    const triggerStart = () => {
      if (this.titleOverlay.classList.contains('hidden')) return;
      sound.unlockAndStart();
      sound.play('click');
      this.titleOverlay.classList.add('hidden');
      this.hudTop.classList.remove('hidden');
      this.missionHeaderWrap.classList.remove('hidden');
      gameBus.emit('ui:startGame');
    };
    startBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerStart();
    });
    // Allow tapping anywhere on title card backdrop to start on phones
    this.titleOverlay.addEventListener('click', () => triggerStart());

    document.getElementById('btn-wizard-ok')!.addEventListener('click', () => {
      sound.play('click');
      this.wizardOverlay.classList.add('hidden');
      this.setModalOpen(false);
      gameBus.emit('ui:wizardClosed');
    });

    document.getElementById('btn-notes')!.addEventListener('click', () => {
      sound.play('click');
      this.renderNotesModal();
      this.notesOverlay.classList.remove('hidden');
      this.setModalOpen(true);
    });

    document.getElementById('btn-notes-close')!.addEventListener('click', () => {
      sound.play('click');
      this.notesOverlay.classList.add('hidden');
      this.setModalOpen(false);
    });

    document.getElementById('btn-map')!.addEventListener('click', () => {
      sound.play('click');
      this.renderMapModal();
      this.mapOverlay.classList.remove('hidden');
      this.setModalOpen(true);
    });

    document.getElementById('btn-map-close')!.addEventListener('click', () => {
      sound.play('click');
      this.mapOverlay.classList.add('hidden');
      this.setModalOpen(false);
    });

    document.getElementById('btn-hint')!.addEventListener('click', () => {
      sound.play('click');
      gameBus.emit('ui:requestHint');
    });

    this.btnMute.addEventListener('click', () => {
      const muted = sound.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
      gameBus.emit('ui:toggleMute');
    });

    this.btnResultPrimary.addEventListener('click', () => {
      sound.play('click');
      this.resultOverlay.classList.add('hidden');
      this.setModalOpen(false);
      if (this.resultMode === 'outOfMoves') {
        gameBus.emit('ui:retryMission');
      } else {
        gameBus.emit('ui:nextMission');
      }
    });

    this.btnResultSecondary.addEventListener('click', () => {
      sound.play('click');
      this.resultOverlay.classList.add('hidden');
      this.setModalOpen(false);
      if (this.resultMode === 'outOfMoves') {
        this.renderNotesModal();
        this.notesOverlay.classList.remove('hidden');
        this.setModalOpen(true);
      } else {
        gameBus.emit('ui:retryMission');
      }
    });

    // Keyboard accessibility: Enter / Space dismisses active wizard or advances result
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        if (!this.wizardOverlay.classList.contains('hidden')) {
          e.preventDefault();
          document.getElementById('btn-wizard-ok')?.click();
        } else if (!this.resultOverlay.classList.contains('hidden')) {
          e.preventDefault();
          this.btnResultPrimary.click();
        }
      } else if (e.code === 'Escape') {
        if (!this.notesOverlay.classList.contains('hidden')) {
          document.getElementById('btn-notes-close')?.click();
        } else if (!this.mapOverlay.classList.contains('hidden')) {
          document.getElementById('btn-map-close')?.click();
        }
      }
    });
  }

  private setModalOpen(open: boolean): void {
    const titleHidden = this.titleOverlay.classList.contains('hidden');
    if (titleHidden) {
      this.hudTop.classList.toggle('hidden', open);
      this.missionHeaderWrap.classList.toggle('hidden', open);
    }
    this.onModalToggle(open);
  }

  private bindBusEvents(): void {
    gameBus.on('scene:missionLoaded', ({ mission, movesLeft, placed, tutorialPrompt }) => {
      this.updateMissionHeader(mission, movesLeft, placed, tutorialPrompt);
      this.refreshCounters();
    });

    gameBus.on('scene:chainUpdated', ({ mission, movesLeft, placed, tutorialPrompt }) => {
      this.updateMissionHeader(mission, movesLeft, placed, tutorialPrompt);
      this.refreshCounters();
    });

    gameBus.on('scene:feedback', ({ message, kind }) => {
      this.showToast(message, kind);
    });

    gameBus.on(
      'scene:missionComplete',
      ({ mission, combinedSurface, glossString, rewardLP, bonusLP, isFirstClear, hasNext }) => {
        this.refreshCounters();
        this.resultMode = 'complete';
        this.resultTitle.textContent = hasNext ? '✨ Chain Decoded!' : '🏆 Fieldwork Complete!';
        this.resultWordDisplay.innerHTML = `
          <div style="font-size:24px;color:#fde68a;font-family:'LilitaOne',sans-serif;">${combinedSurface}</div>
          <div style="font-size:15px;color:#93c5fd;">${glossString}</div>
          <div class="example-note">${mission.targetEnglish}</div>
        `;
        this.resultTakeaway.textContent = mission.realWorldNote;
        this.resultReward.textContent = isFirstClear
          ? `+${rewardLP} LP Earned  (+${bonusLP} Efficiency Bonus)`
          : `Replay Complete! (+${bonusLP} Practice LP)`;
        this.btnResultPrimary.textContent = hasNext ? 'Next Mission →' : 'Open Map 🗺️';
        this.btnResultSecondary.textContent = 'Replay';
        this.resultOverlay.classList.remove('hidden');
        this.setModalOpen(true);
      },
    );

    gameBus.on('scene:outOfMoves', ({ mission }) => {
      this.resultMode = 'outOfMoves';
      this.resultTitle.textContent = 'Out of Moves!';
      this.resultWordDisplay.innerHTML = `
        <div style="font-size:18px;color:#fca5a5;">${mission.targetEnglish}</div>
        <div class="example-note">Tip: Check the color roles and hyphens, or open Field Notes for a quick refresher!</div>
      `;
      this.resultTakeaway.textContent =
        'Real field linguists test lots of hypotheses! Reset the board and try a fresh chain—your Linguistic Points stay safe.';
      this.resultReward.textContent = '';
      this.btnResultPrimary.textContent = 'Try Again ↻';
      this.btnResultSecondary.textContent = '📓 Field Notes';
      this.resultOverlay.classList.remove('hidden');
      this.setModalOpen(true);
    });
  }

  public showWizard(wizard: WizardDef): void {
    this.wizardTitle.textContent = wizard.title;
    this.wizardBadge.textContent = wizard.badge;
    this.wizardBadge.className = `typology-badge ${wizard.typology}`;
    this.wizardDesc.textContent = wizard.body;
    this.wizardExample.innerHTML = `
      <div style="color:#fde68a;font-size:15px;">${wizard.exampleLine}</div>
      <div class="example-note">${wizard.exampleNote}</div>
    `;
    this.wizardOverlay.classList.remove('hidden');
    this.setModalOpen(true);
  }

  public isWizardOpen(): boolean {
    return !this.wizardOverlay.classList.contains('hidden');
  }

  public refreshCounters(): void {
    const save = this.saveRef();
    this.hudLp.textContent = String(save.linguisticPoints);
    this.notesLpCount.textContent = `${save.linguisticPoints} LP`;
    this.btnMute.textContent = sound.isMuted() ? '🔇' : '🔊';
  }

  private updateMissionHeader(
    mission: MissionDef,
    movesLeft: number,
    placed: (MorphemeTileDef | null)[],
    tutorialPrompt: string | null,
  ): void {
    this.hudRegionLabel.textContent = `Mission ${mission.index + 1}/${MISSIONS.length}`;
    this.hudMoves.textContent = String(movesLeft);

    const typologyLabel =
      mission.typology === 'isolating'
        ? 'ISOLATING • SEPARATE WORDS'
        : mission.typology === 'agglutinative'
          ? 'AGGLUTINATIVE • WORD CHAIN'
          : 'WORKBENCH • MORPHEMES';
    this.badgeTypology.textContent = typologyLabel;
    this.badgeTypology.className = `typology-badge ${mission.typology}`;
    this.badgeLanguage.textContent = mission.languageTag;
    this.targetSentence.textContent = mission.targetEnglish;

    // Render Live Leipzig Gloss Strip
    this.glossStrip.innerHTML = '';
    if (mission.joiner === '-') {
      const open = document.createElement('span');
      open.textContent = '[';
      this.glossStrip.appendChild(open);
    }
    mission.slots.forEach((slotDef, idx) => {
      const p = placed[idx];
      if (mission.joiner === ' ') {
        const tok = document.createElement('span');
        tok.className = `gloss-token role-${slotDef.role} ${p ? 'filled' : 'empty'}`;
        tok.textContent = `[${p ? p.gloss : slotDef.gloss}]`;
        this.glossStrip.appendChild(tok);
      } else {
        const tok = document.createElement('span');
        tok.className = `gloss-token role-${slotDef.role} ${p ? 'filled' : 'empty'}`;
        tok.textContent = p ? p.gloss : slotDef.gloss;
        this.glossStrip.appendChild(tok);
        if (idx < mission.slots.length - 1) {
          const dash = document.createElement('span');
          dash.textContent = '-';
          dash.style.color = '#fbbf24';
          this.glossStrip.appendChild(dash);
        }
      }
    });
    if (mission.joiner === '-') {
      const close = document.createElement('span');
      close.textContent = ']';
      this.glossStrip.appendChild(close);
    }

    if (tutorialPrompt) {
      this.tutorialBar.textContent = tutorialPrompt;
      this.tutorialBar.classList.remove('hidden');
    } else {
      this.tutorialBar.classList.add('hidden');
    }
  }

  private renderNotesModal(): void {
    const save = this.saveRef();
    this.notesLpCount.textContent = `${save.linguisticPoints} LP`;
    this.notesList.innerHTML = '';

    for (const note of FIELD_NOTES) {
      const unlocked = note.costLP === 0 || save.unlockedNoteIds.includes(note.id);
      const card = document.createElement('div');
      card.className = `note-card ${unlocked ? '' : 'locked'}`;

      if (unlocked) {
        card.innerHTML = `
          <div class="note-top">
            <strong style="font-size:16px;color:#0f4c5c;">${note.title}</strong>
            <span class="typology-badge intro">${note.roleOrTag}</span>
          </div>
          <div style="font-size:14px;color:#334155;line-height:1.45;">${note.summary}</div>
          <div style="font-family:'SpaceMono',monospace;font-size:12px;background:#0f172a;color:#fde68a;padding:6px 10px;border-radius:8px;">${note.glossExample}</div>
        `;
      } else {
        const top = document.createElement('div');
        top.className = 'note-top';
        top.innerHTML = `
          <div>
            <strong style="font-size:15px;color:#334155;">🔒 ${note.title}</strong>
            <div style="font-size:12px;color:#64748b;">${note.roleOrTag}</div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'hud-btn amber';
        btn.style.minHeight = '38px';
        btn.style.padding = '6px 12px';
        btn.textContent = `Unlock (${note.costLP} LP)`;
        btn.disabled = save.linguisticPoints < note.costLP;
        btn.style.opacity = btn.disabled ? '0.5' : '1';
        btn.addEventListener('click', () => {
          if (this.onUnlockNote(note.id, note.costLP)) {
            sound.play('sparkle');
            this.renderNotesModal();
            this.refreshCounters();
          }
        });
        top.appendChild(btn);
        card.appendChild(top);
      }

      this.notesList.appendChild(card);
    }
  }

  private renderMapModal(): void {
    const save = this.saveRef();
    const completedCount = save.completedMissionIds.length;
    this.mapRegionsList.innerHTML = '';

    for (const region of REGIONS) {
      const unlocked = isRegionUnlocked(region, completedCount);
      const card = document.createElement('div');
      card.className = 'region-card';

      const header = document.createElement('div');
      header.className = 'note-top';
      header.innerHTML = `
        <div>
          <strong style="font-size:17px;color:#0f4c5c;">${unlocked ? '' : '🔒 '}${region.name}</strong>
          <div style="font-size:13px;color:#475569;">${region.subtitle}</div>
        </div>
        <span class="typology-badge ${region.typology}">${region.typology.toUpperCase()}</span>
      `;
      card.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'mission-grid';

      const regionMissions = MISSIONS.filter((m) => m.regionId === region.id);
      for (const m of regionMissions) {
        const isDone = save.completedMissionIds.includes(m.id);
        const isCurrent = save.currentMissionIndex === m.index;
        const canPlay = unlocked && (m.index === 0 || isDone || m.index <= completedCount);

        const btn = document.createElement('button');
        btn.className = `mission-chip-btn ${isDone ? 'done' : isCurrent ? 'current' : ''}`;
        btn.disabled = !canPlay;
        btn.innerHTML = `
          <span>${isDone ? '✅' : canPlay ? '🧩' : '🔒'} ${m.index + 1}. ${m.title}</span>
          <span style="font-size:11px;color:#64748b;font-weight:400;">${m.languageTag}</span>
        `;
        btn.addEventListener('click', () => {
          sound.play('click');
          this.mapOverlay.classList.add('hidden');
          this.setModalOpen(false);
          gameBus.emit('ui:selectMission', m.index);
        });
        grid.appendChild(btn);
      }

      card.appendChild(grid);
      this.mapRegionsList.appendChild(card);
    }
  }

  public openMap(): void {
    this.renderMapModal();
    this.mapOverlay.classList.remove('hidden');
    this.setModalOpen(true);
  }

  private showToast(message: string, kind: 'info' | 'good' | 'warn'): void {
    this.feedbackToast.textContent = message;
    this.feedbackToast.style.borderColor =
      kind === 'warn' ? '#fb7185' : kind === 'good' ? '#34d399' : '#fbbf24';
    this.feedbackToast.classList.remove('hidden');

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.feedbackToast.classList.add('hidden');
    }, 3400);
  }
}
