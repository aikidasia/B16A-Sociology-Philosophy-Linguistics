import { BUILDING_DEFS, GLOSSARY_ENTRIES, THIRD_PLACE_ORDER } from './data';
import { NeighborhoodSimulation } from './simulation';
import { BuildingDef, ConceptCard, NeighborhoodState, TileData, ToolMode } from './types';
import { PlazaAudio } from './audio';

export class PlazaUI {
  private sim: NeighborhoodSimulation;
  private audio: PlazaAudio;

  // HUD elements
  private uiLayer: HTMLElement;
  private topHud: HTMLElement;
  private bottomDock: HTMLElement;
  private titleOverlay: HTMLElement;
  private btnStart: HTMLButtonElement;
  private buildBar: HTMLElement;
  private selectionHint: HTMLElement;

  // Stat readouts
  private valBudget: HTMLElement;
  private valIncome: HTMLElement;
  private barIncome: HTMLElement;
  private valTrust: HTMLElement;
  private barTrust: HTMLElement;
  private valSafety: HTMLElement;
  private barSafety: HTMLElement;
  private valHappy: HTMLElement;
  private barHappy: HTMLElement;
  private pillHappy: HTMLElement;

  // Contextual banners
  private tutorialBanner: HTMLElement;
  private tutorialStepBadge: HTMLElement;
  private tutorialText: HTMLElement;
  private protestPill: HTMLElement;
  private goalPill: HTMLElement;

  // Concept modal
  private conceptOverlay: HTMLElement;
  private conceptTag: HTMLElement;
  private conceptTitle: HTMLElement;
  private conceptBody: HTMLElement;
  private conceptTip: HTMLElement;
  private conceptExtra: HTMLElement;
  private conceptActions: HTMLElement;
  private activeConceptId: string | null = null;

  // Buttons
  private btnMute: HTMLButtonElement;
  private btnGuide: HTMLButtonElement;
  private btnReset: HTMLButtonElement;

  private buildCardButtons: Map<ToolMode, HTMLButtonElement> = new Map();

  constructor(sim: NeighborhoodSimulation, audio: PlazaAudio) {
    this.sim = sim;
    this.audio = audio;

    this.uiLayer = this.el('ui-layer');
    this.topHud = this.el('top-hud');
    this.bottomDock = this.el('bottom-dock');
    this.titleOverlay = this.el('title-overlay');
    this.btnStart = this.el('btn-start') as HTMLButtonElement;
    this.buildBar = this.el('build-bar');
    this.selectionHint = this.el('selection-hint');

    this.valBudget = this.el('val-budget');
    this.valIncome = this.el('val-income');
    this.barIncome = this.el('bar-income');
    this.valTrust = this.el('val-trust');
    this.barTrust = this.el('bar-trust');
    this.valSafety = this.el('val-safety');
    this.barSafety = this.el('bar-safety');
    this.valHappy = this.el('val-happy');
    this.barHappy = this.el('bar-happy');
    this.pillHappy = this.el('pill-happy');

    this.tutorialBanner = this.el('tutorial-banner');
    this.tutorialStepBadge = this.el('tutorial-step-badge');
    this.tutorialText = this.el('tutorial-text');
    this.protestPill = this.el('protest-pill');
    this.goalPill = this.el('goal-pill');

    this.conceptOverlay = this.el('concept-overlay');
    this.conceptTag = this.el('concept-tag');
    this.conceptTitle = this.el('concept-title');
    this.conceptBody = this.el('concept-body');
    this.conceptTip = this.el('concept-tip');
    this.conceptExtra = this.el('concept-extra');
    this.conceptActions = this.el('concept-actions');

    this.btnMute = this.el('btn-mute') as HTMLButtonElement;
    this.btnGuide = this.el('btn-guide') as HTMLButtonElement;
    this.btnReset = this.el('btn-reset') as HTMLButtonElement;

    this.buildDockButtons();
    this.bindEvents();
    this.syncMuteIcon();
  }

  private el(id: string): HTMLElement {
    const found = document.getElementById(id);
    if (!found) throw new Error(`Missing UI element #${id}`);
    return found;
  }

  public setSceneReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Revitalizing';
  }

  private buildDockButtons(): void {
    this.buildBar.innerHTML = '';
    this.buildCardButtons.clear();

    for (const type of THIRD_PLACE_ORDER) {
      const def = BUILDING_DEFS[type];
      const btn = document.createElement('button');
      btn.className = 'build-card';
      btn.dataset.tool = type;
      btn.innerHTML = `
        <img class="build-thumb" src="${def.spritePath}" alt="${def.name}" />
        <span class="build-name">${def.shortName}</span>
        <span class="build-cost">$${def.cost}</span>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        if (this.sim.selectTool(type)) {
          this.audio.playSfx('click');
        }
      });
      this.buildBar.appendChild(btn);
      this.buildCardButtons.set(type, btn);
    }

    // Inspect button
    const inspectBtn = document.createElement('button');
    inspectBtn.className = 'build-card';
    inspectBtn.dataset.tool = 'inspect';
    inspectBtn.innerHTML = `
      <span class="build-icon-text">🔍</span>
      <span class="build-name">Inspect</span>
      <span class="build-cost">Info</span>
    `;
    inspectBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (this.sim.selectTool('inspect')) {
        this.audio.playSfx('click');
      }
    });
    this.buildBar.appendChild(inspectBtn);
    this.buildCardButtons.set('inspect', inspectBtn);

    // Clear / Refund button
    const clearBtn = document.createElement('button');
    clearBtn.className = 'build-card';
    clearBtn.dataset.tool = 'demolish';
    clearBtn.innerHTML = `
      <span class="build-icon-text">🧹</span>
      <span class="build-name">Clear</span>
      <span class="build-cost">50% Back</span>
    `;
    clearBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (this.sim.selectTool('demolish')) {
        this.audio.playSfx('click');
      }
    });
    this.buildBar.appendChild(clearBtn);
    this.buildCardButtons.set('demolish', clearBtn);
  }

  private bindEvents(): void {
    const startHandler = () => {
      if (this.btnStart.disabled) return;
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click');
      this.titleOverlay.classList.add('hidden');
      this.sim.startGame();
    };

    this.btnStart.addEventListener('click', startHandler);
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) startHandler();
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.syncMuteIcon();
    });

    this.btnGuide.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click');
      this.openGlossaryModal();
    });

    this.btnReset.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('click');
      this.hideModal();
      this.sim.reset(true);
    });

    this.protestPill.addEventListener('click', () => {
      this.audio.playSfx('click');
      const card = this.sim.getConcept('protest_triggered');
      if (card) this.showConceptModal(card);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.sim.state.screen !== 'playing') return;
      if (e.key === 'Escape') {
        if (this.activeConceptId) {
          this.dismissModal();
        } else {
          this.sim.selectTool('inspect');
        }
      } else if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.syncMuteIcon();
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        const tool = THIRD_PLACE_ORDER[idx];
        if (tool && this.sim.selectTool(tool)) {
          this.audio.playSfx('click');
        }
      }
    });

    // Simulation listeners
    this.sim.on('state', (state: NeighborhoodState) => this.renderState(state));
    this.sim.on('concept', (card: ConceptCard) => this.showConceptModal(card));
    this.sim.on('inspect_tile', ({ def }: { tile: TileData; def: BuildingDef }) => {
      this.showConceptModal({
        id: `inspect_${def.id}`,
        tag: `${def.placeCategory} • Building Info`,
        title: def.name,
        body: `${def.summary} ${def.proximityRule}`,
        tip: `Real-World Link: ${def.realWorldNote}`,
        buttonLabel: 'Close',
      });
    });
  }

  private syncMuteIcon(): void {
    const muted = this.audio.isMuted();
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  public renderState(state: NeighborhoodState): void {
    const playing = state.screen === 'playing';
    this.topHud.classList.toggle('visible', playing);
    this.bottomDock.classList.toggle('visible', playing);
    this.titleOverlay.classList.toggle('hidden', playing);

    this.valBudget.textContent = `$${Math.round(state.budget)}`;
    this.valIncome.textContent = `+$${state.incomeRate}`;
    this.barIncome.style.width = `${Math.round(state.incomeProgress * 100)}%`;

    const trust = Math.round(state.civicTrust);
    const safety = Math.round(state.footTrafficSafety);
    const happy = Math.round(state.happiness);

    this.valTrust.textContent = `${trust}%`;
    this.barTrust.style.width = `${trust}%`;

    this.valSafety.textContent = `${safety}%`;
    this.barSafety.style.width = `${safety}%`;

    this.valHappy.textContent = `${happy}%`;
    this.barHappy.style.width = `${happy}%`;
    this.pillHappy.classList.toggle('warning', happy < 38);

    // Tutorial banner
    if (playing && state.tutorialStep === 'place_library') {
      this.tutorialBanner.classList.add('visible');
      this.tutorialStepBadge.textContent = 'Step 1/2';
      this.tutorialText.textContent =
        'Homes (1st) & Offices (2nd) need Third Places! Place 1 Public Library on a glowing lot.';
    } else if (playing && state.tutorialStep === 'place_park') {
      this.tutorialBanner.classList.add('visible');
      this.tutorialStepBadge.textContent = 'Step 2/2';
      this.tutorialText.textContent =
        'Awesome! Now place 1 Shaded Park on a glowing lot to unlock all Third Places.';
    } else {
      this.tutorialBanner.classList.remove('visible');
    }

    // Protest alert pill
    this.protestPill.classList.toggle('visible', playing && state.protest.active);

    // Charter goal pill
    this.goalPill.classList.toggle(
      'visible',
      playing && state.tutorialStep === 'done' && !state.protest.active
    );
    if (state.charterWon) {
      this.goalPill.innerHTML = '<span>🏆 Thriving Community Charter Earned! (Sandbox Mode)</span>';
    } else {
      this.goalPill.innerHTML = `<span>🏛️ Charter Goal: Trust ${trust}/80% · Safety ${safety}/80%</span>`;
    }

    // Build bar cards
    for (const [tool, btn] of this.buildCardButtons.entries()) {
      const unlocked = this.sim.isToolUnlocked(tool);
      const selected = state.selectedTool === tool;
      btn.disabled = !unlocked;
      btn.classList.toggle('selected', selected);

      const isTutorialTarget =
        (state.tutorialStep === 'place_library' && tool === 'library') ||
        (state.tutorialStep === 'place_park' && tool === 'park');
      btn.classList.toggle('tutorial-target', isTutorialTarget);

      const costEl = btn.querySelector('.build-cost');
      if (costEl) {
        if (!unlocked) {
          costEl.textContent = 'Locked';
          costEl.classList.remove('cant-afford');
        } else if (tool === 'inspect') {
          costEl.textContent = 'Info';
          costEl.classList.remove('cant-afford');
        } else if (tool === 'demolish') {
          costEl.textContent = '50% Back';
          costEl.classList.remove('cant-afford');
        } else {
          const def = BUILDING_DEFS[tool];
          costEl.textContent = `$${def.cost}`;
          costEl.classList.toggle('cant-afford', state.budget < def.cost);
        }
      }
    }

    // Selection hint
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const verb = isTouch ? 'Tap' : 'Click';
    if (state.selectedTool === 'inspect') {
      this.selectionHint.textContent = `${verb} any building to learn its urban sociology role.`;
    } else if (state.selectedTool === 'demolish') {
      this.selectionHint.textContent = `${verb} a Third Place you built to clear it for a 50% refund.`;
    } else {
      const def = BUILDING_DEFS[state.selectedTool];
      this.selectionHint.textContent = `${def.name} ($${def.cost}): ${def.proximityRule}`;
    }
  }

  public showConceptModal(card: ConceptCard): void {
    this.activeConceptId = card.id;
    this.sim.setPaused(true);
    this.uiLayer.classList.add('modal-open');

    this.conceptTag.textContent = card.tag;
    this.conceptTag.classList.toggle('alert', Boolean(card.isAlert));
    this.conceptTitle.textContent = card.title;
    this.conceptBody.textContent = card.body;
    this.conceptTip.innerHTML = `<strong>Tip:</strong> ${card.tip}`;
    this.conceptExtra.innerHTML = '';

    this.conceptActions.innerHTML = '';
    const okBtn = document.createElement('button');
    okBtn.className = 'primary-btn';
    okBtn.id = 'btn-concept-ok';
    okBtn.textContent = card.buttonLabel ?? 'Got It!';
    okBtn.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.dismissModal();
    });
    this.conceptActions.appendChild(okBtn);

    if (card.id === 'charter_won') {
      const replayBtn = document.createElement('button');
      replayBtn.className = 'secondary-btn';
      replayBtn.textContent = 'New Block';
      replayBtn.addEventListener('click', () => {
        this.audio.playSfx('click');
        this.hideModal();
        this.sim.reset(true);
      });
      this.conceptActions.prepend(replayBtn);
    }

    this.conceptOverlay.classList.remove('hidden');
  }

  private openGlossaryModal(): void {
    this.activeConceptId = 'glossary';
    this.sim.setPaused(true);
    this.uiLayer.classList.add('modal-open');

    this.conceptTag.textContent = 'Urban Sociology Field Guide';
    this.conceptTag.classList.remove('alert');
    this.conceptTitle.textContent = 'Key Neighborhood Concepts';
    this.conceptBody.textContent =
      'Real urban sociologists study how everyday shared spaces build safer, friendlier cities.';
    this.conceptTip.innerHTML =
      '<strong>Controls:</strong> Select a Third Place below and click/tap empty lots. Drag to pan the neighborhood.';

    const listHtml = GLOSSARY_ENTRIES.map(
      (g) => `<div class="glossary-item"><strong>${g.term}</strong>${g.definition}</div>`
    ).join('');
    this.conceptExtra.innerHTML = `<div class="glossary-list">${listHtml}</div>`;

    this.conceptActions.innerHTML = '';
    const closeBtn = document.createElement('button');
    closeBtn.className = 'primary-btn';
    closeBtn.id = 'btn-concept-ok';
    closeBtn.textContent = 'Back to Plaza';
    closeBtn.addEventListener('click', () => {
      this.audio.playSfx('click');
      this.dismissModal();
    });
    this.conceptActions.appendChild(closeBtn);

    this.conceptOverlay.classList.remove('hidden');
  }

  public dismissModal(): void {
    const id = this.activeConceptId;
    this.hideModal();
    if (id) {
      this.sim.onModalDismissed(id);
    }
  }

  private hideModal(): void {
    this.activeConceptId = null;
    this.conceptOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('modal-open');
    this.sim.setPaused(false);
  }
}
