import { GLOSSARY_ENTRIES } from '../data/glossary';
import { LANDMARK_CATALOG, SCENARIOS } from '../data/scenarios';
import { gameEvents } from '../events';
import { sound } from '../audio';
import type { CityMapScene } from '../scenes/CityMapScene';
import type { GameSaveData, LandmarkId, ScenarioConfig } from '../types';

export class UIManager {
  private scene: CityMapScene;
  private saveData: GameSaveData;
  private onSaveChange: (data: GameSaveData) => void;
  private onScreenChange: (screen: 'title' | 'playing' | 'gameover') => void;

  private currentLevelIdx = 0;
  private tutorialStepIdx = 0;
  private shownPopups = new Set<number>();

  // DOM elements
  private uiLayer = document.getElementById('ui-layer')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;

  private hudTop = document.getElementById('hud-top')!;
  private hudLevelPill = document.getElementById('hud-level-pill')!;
  private hudLevelNum = document.getElementById('hud-level-num')!;
  private hudLevelName = document.getElementById('hud-level-name')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudEnergyPill = document.getElementById('hud-energy-pill')!;
  private hudEnergy = document.getElementById('hud-energy')!;

  private btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private objectiveBar = document.getElementById('objective-bar')!;
  private objectiveBadge = document.getElementById('objective-badge')!;
  private objectiveText = document.getElementById('objective-text')!;

  private landmarkPanel = document.getElementById('landmark-panel')!;
  private panelLandmarkName = document.getElementById('panel-landmark-name')!;
  private panelLandmarkTags = document.getElementById('panel-landmark-tags')!;
  private panelLandmarkDesc = document.getElementById('panel-landmark-desc')!;
  private panelActions = document.getElementById('panel-actions')!;

  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalContent = document.getElementById('modal-content')!;

  constructor(
    scene: CityMapScene,
    saveData: GameSaveData,
    onSaveChange: (data: GameSaveData) => void,
    onScreenChange: (screen: 'title' | 'playing' | 'gameover') => void,
  ) {
    this.scene = scene;
    this.saveData = saveData;
    this.onSaveChange = onSaveChange;
    this.onScreenChange = onScreenChange;

    this.bindDOM();
    this.bindEvents();
    this.updateMuteLabel();
  }

  public onSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Experiment';
    if (this.saveData.completedLevels.length > 0 && this.saveData.highestLevel > 1) {
      this.btnContinue.classList.remove('hidden');
      this.btnContinue.textContent = `Continue (Level ${Math.min(this.saveData.highestLevel, SCENARIOS.length)})`;
    }
  }

  public startLevel(levelId: number): void {
    const idx = Math.max(0, Math.min(SCENARIOS.length - 1, levelId - 1));
    this.currentLevelIdx = idx;
    const scenario = SCENARIOS[idx];

    this.titleOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');
    this.hudTop.classList.remove('hidden');
    this.objectiveBar.classList.remove('hidden');
    this.landmarkPanel.classList.remove('hidden');
    this.closeModal();

    this.onScreenChange('playing');

    this.tutorialStepIdx = scenario.id === 1 ? 1 : 0;
    this.scene.loadScenario(scenario, false);

    // Unlock concept in glossary
    if (!this.saveData.unlockedConcepts.includes(scenario.conceptPopup.conceptId)) {
      this.saveData.unlockedConcepts.push(scenario.conceptPopup.conceptId);
      this.onSaveChange(this.saveData);
    }

    this.refreshHUD();
    this.refreshObjectiveBar();
    this.renderEmptyLandmarkPanel();

    // Auto-show concept explanation dialogue when entering Levels 2+ (new concepts)
    // Level 1 starts directly on the live guided city map and opens its Focal Point popup on first landmark inspect
    if (scenario.id > 1 && !this.shownPopups.has(scenario.id)) {
      this.shownPopups.add(scenario.id);
      this.showConceptPopup(scenario);
    }
  }

  private bindDOM(): void {
    this.btnStart.addEventListener('click', () => {
      void sound.unlockAndStart();
      sound.playSfx('select');
      this.startLevel(1);
    });

    this.btnContinue.addEventListener('click', () => {
      void sound.unlockAndStart();
      sound.playSfx('select');
      this.startLevel(Math.min(this.saveData.highestLevel, SCENARIOS.length));
    });

    this.hudLevelPill.addEventListener('click', () => {
      sound.playSfx('popup');
      this.showLevelSelectModal();
    });

    this.btnHint.addEventListener('click', () => {
      this.scene.revealHint();
      const scenario = SCENARIOS[this.currentLevelIdx];
      this.showHintModal(scenario);
    });

    this.btnGlossary.addEventListener('click', () => {
      sound.playSfx('popup');
      this.showGlossaryModal();
    });

    this.btnMute.addEventListener('click', () => {
      void sound.unlockAndStart();
      sound.toggleMute();
      this.updateMuteLabel();
    });

    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) {
        // Allow closing non-blocking modals on backdrop click
        const dismissible = this.modalBackdrop.dataset.dismissible === 'true';
        if (dismissible) this.closeModal();
      }
    });

    // Keyboard navigation for accessibility & desktop play
    window.addEventListener('keydown', (e) => {
      if (!this.titleOverlay.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ') {
          if (!this.btnStart.disabled) {
            e.preventDefault();
            this.btnStart.click();
          }
        }
        return;
      }

      if (!this.modalBackdrop.classList.contains('hidden')) {
        if (e.key === 'Escape' && this.modalBackdrop.dataset.dismissible === 'true') {
          this.closeModal();
        }
        return;
      }

      const scenario = SCENARIOS[this.currentLevelIdx];
      const openLandmarks = scenario.landmarks.filter((l) => !l.closed);
      if (openLandmarks.length === 0) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const cur = this.scene.getSelectedLandmark();
        const curIdx = openLandmarks.findIndex((l) => l.id === cur);
        const next = openLandmarks[(curIdx + 1) % openLandmarks.length];
        this.scene.selectLandmarkById(next.id);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        const cur = this.scene.getSelectedLandmark();
        const curIdx = openLandmarks.findIndex((l) => l.id === cur);
        const prev = openLandmarks[(curIdx - 1 + openLandmarks.length) % openLandmarks.length];
        this.scene.selectLandmarkById(prev.id);
      } else if (e.key === 'Enter' || e.key === ' ') {
        const cur = this.scene.getSelectedLandmark();
        if (cur) {
          e.preventDefault();
          this.scene.confirmMeetingChoice();
        } else {
          e.preventDefault();
          this.scene.selectLandmarkById(openLandmarks[0].id);
        }
      }
    });
  }

  private bindEvents(): void {
    gameEvents.on('landmark:selected', (landmarkId) => {
      const scenario = SCENARIOS[this.currentLevelIdx];
      // Advance Level 1 tutorial from Step 2 -> Step 3 upon selecting a landmark
      if (scenario.tutorialSteps && this.tutorialStepIdx < 2) {
        this.tutorialStepIdx = 2;
        this.refreshObjectiveBar();
        if (scenario.id === 1 && !this.shownPopups.has(1)) {
          this.shownPopups.add(1);
          this.showConceptPopup(scenario);
        }
      }
      this.renderSelectedLandmarkPanel(landmarkId);
    });

    gameEvents.on('signal:sent', () => {
      this.refreshHUD();
      const sel = this.scene.getSelectedLandmark();
      if (sel) {
        this.renderSelectedLandmarkPanel(sel);
      }
    });

    gameEvents.on('round:resolved', (payload) => {
      this.refreshHUD();
      if (payload.matched) {
        if (!this.saveData.completedLevels.includes(payload.scenario.id)) {
          this.saveData.completedLevels.push(payload.scenario.id);
        }
        this.saveData.highestLevel = Math.max(
          this.saveData.highestLevel,
          Math.min(SCENARIOS.length, payload.scenario.id + 1),
        );
        this.saveData.bestScore = Math.max(this.saveData.bestScore, payload.totalScore);
        this.onSaveChange(this.saveData);
      }
      this.showDebriefModal(payload);
    });
  }

  private updateMuteLabel(): void {
    const muted = sound.isMuted();
    this.btnMute.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  private refreshHUD(): void {
    const scenario = SCENARIOS[this.currentLevelIdx];
    this.hudLevelNum.textContent = `LVL ${scenario.id}/${SCENARIOS.length}`;
    this.hudLevelName.textContent = scenario.title;
    this.hudScore.textContent = String(this.scene.getTotalScore());

    if (scenario.playerCanSignal) {
      this.hudEnergyPill.classList.remove('hidden');
      this.hudEnergy.textContent = `⚡ ${this.scene.getEnergy()}`;
    } else {
      this.hudEnergyPill.classList.add('hidden');
    }
  }

  private refreshObjectiveBar(): void {
    const scenario = SCENARIOS[this.currentLevelIdx];
    if (scenario.tutorialSteps && scenario.tutorialSteps[this.tutorialStepIdx]) {
      const step = scenario.tutorialSteps[this.tutorialStepIdx];
      this.objectiveBadge.textContent = step.badge;
      this.objectiveBadge.className = 'objective-badge tutorial';
      this.objectiveText.textContent = step.text;
      this.scene.setTutorialHighlight(step.highlightLandmark ?? null);
    } else {
      this.objectiveBadge.textContent = scenario.playerCanSignal ? 'Signal & Meet' : 'Silent Meet';
      this.objectiveBadge.className = 'objective-badge';
      this.objectiveText.textContent = scenario.objectiveText;
    }
  }

  private renderEmptyLandmarkPanel(): void {
    const scenario = SCENARIOS[this.currentLevelIdx];
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    this.panelLandmarkName.textContent = isTouch ? 'Tap a Landmark on the Map' : 'Click a Landmark on the Map';
    this.panelLandmarkTags.innerHTML = '';
    this.panelLandmarkDesc.textContent = scenario.playerCanSignal
      ? 'Inspect landmarks, optionally send a Costly Beacon (2 ⚡), then confirm where to meet.'
      : 'Inspect each landmark’s clues and decide where a stranger would naturally meet you.';
    this.panelActions.innerHTML = '';
  }

  private renderSelectedLandmarkPanel(landmarkId: LandmarkId): void {
    const scenario = SCENARIOS[this.currentLevelIdx];
    const lmState = scenario.landmarks.find((l) => l.id === landmarkId);
    if (!lmState) return;

    const meta = LANDMARK_CATALOG[landmarkId];
    this.panelLandmarkName.textContent = lmState.displayName ?? meta.name;

    this.panelLandmarkTags.innerHTML = lmState.tags
      .map((t) => `<span class="tag tag-${t.kind}">${t.label}</span>`)
      .join(' ');

    this.panelLandmarkDesc.textContent = lmState.description;
    this.panelActions.innerHTML = '';

    if (lmState.closed) {
      const closedBtn = document.createElement('button');
      closedBtn.className = 'btn btn-secondary';
      closedBtn.disabled = true;
      closedBtn.textContent = `🚧 ${lmState.closedReason ?? 'Closed'}`;
      this.panelActions.appendChild(closedBtn);
      return;
    }

    const activeSignal = this.scene.getPlayerSignal();
    const canSignalNow = scenario.playerCanSignal && activeSignal.type === 'none';

    if (canSignalNow) {
      // Cheap Talk button (0 Energy)
      const cheapBtn = document.createElement('button');
      cheapBtn.className = 'btn btn-secondary';
      cheapBtn.type = 'button';
      cheapBtn.textContent = '💬 Cheap Talk (0 ⚡)';
      cheapBtn.addEventListener('click', () => {
        this.scene.sendPlayerSignal('cheap_talk');
      });
      this.panelActions.appendChild(cheapBtn);

      // Costly Signal button (2 Energy)
      const costlyBtn = document.createElement('button');
      costlyBtn.className = 'btn btn-teal';
      costlyBtn.type = 'button';
      const cost = scenario.costlySignalCost;
      costlyBtn.disabled = this.scene.getEnergy() < cost;
      costlyBtn.textContent = `🔥 Light Costly Beacon (${cost} ⚡)`;
      costlyBtn.addEventListener('click', () => {
        this.scene.sendPlayerSignal('costly_signal');
      });
      this.panelActions.appendChild(costlyBtn);
    }

    // Primary Confirm Meeting CTA
    const meetBtn = document.createElement('button');
    meetBtn.className = 'btn btn-primary';
    meetBtn.type = 'button';
    meetBtn.textContent = 'Meet Here!';
    meetBtn.addEventListener('click', () => {
      this.scene.confirmMeetingChoice();
    });
    this.panelActions.appendChild(meetBtn);
  }

  private openModal(html: string, dismissible = true): void {
    this.uiLayer.classList.add('hidden');
    this.modalContent.innerHTML = html;
    this.modalBackdrop.dataset.dismissible = dismissible ? 'true' : 'false';
    this.modalBackdrop.classList.remove('hidden');
  }

  public closeModal(): void {
    this.modalBackdrop.classList.add('hidden');
    this.modalContent.innerHTML = '';
    if (this.titleOverlay.classList.contains('hidden')) {
      this.uiLayer.classList.remove('hidden');
    }
  }

  private showConceptPopup(scenario: ScenarioConfig): void {
    sound.playSfx('popup');
    const pop = scenario.conceptPopup;
    const isTutorial = scenario.id === 1;

    this.openModal(
      `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">${pop.eyebrow} • Level ${scenario.id}</div>
          <h2 class="modal-title">${pop.title}</h2>
        </div>
      </div>
      <p class="modal-body">${pop.plainExplanation}</p>
      <div class="callout-box">
        <span class="callout-label">Real-World Connection</span>
        ${pop.realWorldExample}
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" id="modal-got-it" type="button">
          ${isTutorial ? 'Start Guided Walkthrough →' : 'Got It — Let’s Coordinate!'}
        </button>
      </div>
    `,
      true,
    );

    document.getElementById('modal-got-it')?.addEventListener('click', () => {
      sound.playSfx('select');
      this.closeModal();
      if (isTutorial && this.tutorialStepIdx === 0) {
        this.tutorialStepIdx = 1;
        this.refreshObjectiveBar();
      }
    });
  }

  private showHintModal(scenario: ScenarioConfig): void {
    this.openModal(
      `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">Strategist Hint</div>
          <h2 class="modal-title">${scenario.title}</h2>
        </div>
      </div>
      <p class="modal-body">${scenario.hintText}</p>
      <div class="callout-box gold">
        <span class="callout-label">Map Clue Active</span>
        Subtle golden rings are now pulsing softly around key focal landmarks on the city map.
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary" id="modal-close-hint" type="button">Back to Map</button>
      </div>
    `,
      true,
    );

    document.getElementById('modal-close-hint')?.addEventListener('click', () => {
      sound.playSfx('select');
      this.closeModal();
    });
  }

  private showDebriefModal(payload: {
    matched: boolean;
    playerLandmark: LandmarkId;
    partnerLandmark: LandmarkId;
    partnerThought: string;
    pointsEarned: number;
    totalScore: number;
    scenario: ScenarioConfig;
  }): void {
    const { matched, playerLandmark, partnerLandmark, partnerThought, pointsEarned, scenario } = payload;
    const playerName =
      scenario.landmarks.find((l) => l.id === playerLandmark)?.displayName ??
      LANDMARK_CATALOG[playerLandmark].name;
    const partnerName =
      scenario.landmarks.find((l) => l.id === partnerLandmark)?.displayName ??
      LANDMARK_CATALOG[partnerLandmark].name;

    const isLastLevel = scenario.id === SCENARIOS.length;

    if (matched) {
      this.openModal(
        `
        <div class="result-banner success">
          <span class="result-icon">✨</span>
          <div>
            <div class="modal-eyebrow" style="margin-bottom:2px;">Synchronized • +${pointsEarned} Sync</div>
            <h2 class="modal-title" style="font-size:22px;">${scenario.debriefSuccess.headline}</h2>
          </div>
        </div>
        <p class="modal-body">
          <strong>You &amp; Stranger both chose:</strong> ${playerName}.<br/>
          <em>“${partnerThought}”</em>
        </p>
        <p class="modal-body">${scenario.debriefSuccess.whyItWorked}</p>
        <div class="callout-box">
          <span class="callout-label">Real-World Principle</span>
          ${scenario.debriefSuccess.realWorldTakeaway}
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="btn-replay-level" type="button">Replay</button>
          <button class="btn btn-primary" id="btn-next-level" type="button">
            ${isLastLevel ? 'View Final Summary 🏆' : `Next: Level ${scenario.id + 1} →`}
          </button>
        </div>
      `,
        false,
      );

      document.getElementById('btn-replay-level')?.addEventListener('click', () => {
        sound.playSfx('select');
        this.startLevel(scenario.id);
      });
      document.getElementById('btn-next-level')?.addEventListener('click', () => {
        sound.playSfx('select');
        if (isLastLevel) {
          this.showCampaignCompleteModal();
        } else {
          this.startLevel(scenario.id + 1);
        }
      });
    } else {
      this.openModal(
        `
        <div class="result-banner miss">
          <span class="result-icon">🧭</span>
          <div>
            <div class="modal-eyebrow" style="color:#962f26;margin-bottom:2px;">Missed Connection</div>
            <h2 class="modal-title" style="font-size:22px;">${scenario.debriefMiss.headline}</h2>
          </div>
        </div>
        <p class="modal-body">
          <strong>You went to:</strong> ${playerName}<br/>
          <strong>Stranger went to:</strong> ${partnerName}<br/>
          <em>“${partnerThought}”</em>
        </p>
        <p class="modal-body">${scenario.debriefMiss.whyItMissed}</p>
        <div class="callout-box gold">
          <span class="callout-label">Strategist Tip</span>
          ${scenario.debriefMiss.tip}
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-try-again" type="button">Try Again ↻</button>
        </div>
      `,
        false,
      );

      document.getElementById('btn-try-again')?.addEventListener('click', () => {
        sound.playSfx('select');
        this.startLevel(scenario.id);
      });
    }
  }

  private showGlossaryModal(): void {
    const itemsHtml = GLOSSARY_ENTRIES.map((entry) => {
      const unlocked = this.saveData.unlockedConcepts.includes(entry.id);
      return `
        <div class="glossary-item ${unlocked ? 'unlocked' : ''}">
          <div class="glossary-term">
            <span>${entry.term}</span>
            <span class="tag ${unlocked ? 'tag-shared' : 'tag-cheap'}">${unlocked ? '✓ Discovered' : 'Preview'}</span>
          </div>
          <p class="modal-body" style="margin:0 0 6px;font-size:14px;">${entry.plainDefinition}</p>
          <div style="font-size:13px;color:#145e61;"><strong>Example:</strong> ${entry.realWorldExample}</div>
        </div>
      `;
    }).join('');

    this.openModal(
      `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">K–12 &amp; Family Field Guide</div>
          <h2 class="modal-title">Concept Glossary</h2>
        </div>
        <button class="btn btn-secondary" id="modal-close-glossary" type="button" style="padding:6px 12px;min-height:38px;">✕</button>
      </div>
      <div class="glossary-list">${itemsHtml}</div>
      <div class="modal-footer">
        <button class="btn btn-primary" id="modal-done-glossary" type="button">Back to City Map</button>
      </div>
    `,
      true,
    );

    const close = () => {
      sound.playSfx('select');
      this.closeModal();
    };
    document.getElementById('modal-close-glossary')?.addEventListener('click', close);
    document.getElementById('modal-done-glossary')?.addEventListener('click', close);
  }

  private showLevelSelectModal(): void {
    const listHtml = SCENARIOS.map((sc) => {
      const done = this.saveData.completedLevels.includes(sc.id);
      const isCurrent = sc.id === SCENARIOS[this.currentLevelIdx].id;
      return `
        <button class="btn level-btn ${isCurrent ? 'current' : ''}" data-level="${sc.id}" type="button">
          <div>
            <strong>Level ${sc.id}: ${sc.title}</strong>
            <div style="font-size:12px;color:#525d73;margin-top:2px;">${sc.subtitle}</div>
          </div>
          <span class="tag ${done ? 'tag-shared' : 'tag-cheap'}">${done ? '✓ Synced' : 'Play'}</span>
        </button>
      `;
    }).join('');

    this.openModal(
      `
      <div class="modal-header">
        <div>
          <div class="modal-eyebrow">Scenario Lab</div>
          <h2 class="modal-title">Choose a Scenario</h2>
        </div>
        <button class="btn btn-secondary" id="modal-close-levels" type="button" style="padding:6px 12px;min-height:38px;">✕</button>
      </div>
      <div class="level-list">${listHtml}</div>
    `,
      true,
    );

    document.getElementById('modal-close-levels')?.addEventListener('click', () => {
      sound.playSfx('select');
      this.closeModal();
    });

    this.modalContent.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.level);
        sound.playSfx('select');
        this.startLevel(id);
      });
    });
  }

  private showCampaignCompleteModal(): void {
    this.onScreenChange('gameover');
    const score = this.scene.getTotalScore();
    this.openModal(
      `
      <div class="result-banner success">
        <span class="result-icon">🏆</span>
        <div>
          <div class="modal-eyebrow" style="margin-bottom:2px;">Lab Complete</div>
          <h2 class="modal-title">Master of the Clocktower Pact!</h2>
        </div>
      </div>
      <p class="modal-body">
        You completed all ${SCENARIOS.length} coordination scenarios with a Sync Score of <strong>${score}</strong>!
        You discovered how unspoken <strong>Schelling Focal Points</strong>, shared <strong>Cultural Conventions</strong>,
        and honest <strong>Costly Signals</strong> help strangers trust each other every day.
      </p>
      <div class="callout-box">
        <span class="callout-label">Family Discussion Starter</span>
        Next time you visit a busy park, mall, or stadium together, pick your family’s “Clocktower” backup meeting spot before splitting up!
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="btn-final-glossary" type="button">📖 Open Glossary</button>
        <button class="btn btn-primary" id="btn-play-again" type="button">Play Again from Level 1</button>
      </div>
    `,
      false,
    );

    document.getElementById('btn-final-glossary')?.addEventListener('click', () => {
      sound.playSfx('popup');
      this.showGlossaryModal();
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      sound.playSfx('select');
      this.scene.setTotalScore(0);
      this.shownPopups.clear();
      this.startLevel(1);
    });
  }
}
