import {
  loadState,
  registerAutoSave,
  saveState,
} from '@pillowfort/web-kit/platform';
import { SoundController } from './audio';
import {
  CANDIDATES,
  CONCEPT_EXPLAINERS,
  FRICTION_EVENTS,
  OCEAN_KEYS,
  PROJECTS,
  ROLES,
  TRAIT_INFO,
  TUTORIAL_STEPS,
} from './data';
import { RadarRenderer } from './radar';
import {
  ActiveFriction,
  Candidate,
  FrictionEvent,
  GameHandle,
  MediationChoice,
  OceanKey,
  OceanProfile,
  ProjectScenario,
  RoleId,
  SaveData,
  ScreenMode,
  SquadSlot,
  SynergyAnalysis,
} from './types';

const SAVE_KEY = 'ocean_squad_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedProjectIndex: 0,
  completedStars: {},
  bestScore: 0,
  seenExplainers: [],
  tutorialCompleted: false,
};

export class OceanSquadGame {
  private sound = new SoundController();
  private radar: RadarRenderer;
  private save: SaveData = structuredClone(DEFAULT_SAVE);

  private mode: ScreenMode = 'title';
  private paused = false;
  private score = 0;
  private projectIndex = 0;
  private slots: SquadSlot[] = [];
  private previousMetKeys = new Set<OceanKey>();

  // Tutorial state
  private tutorialActive = false;
  private tutorialStep = 0;
  private explainerQueue: string[] = [];
  private activeExplainerId: string | null = null;

  // Runner state
  private quality = 50;
  private morale = 80;
  private milestoneIndex = 0;
  private milestoneProgress = 0; // 0..1 within current milestone
  private frictionTriggers: number[] = [];
  private usedFrictionIds = new Set<string>();
  private activeFriction: ActiveFriction | null = null;
  private checkinCharges = 0;
  private checkinCooldown = 0;

  // Drag state
  private draggingCandidateId: string | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private isDragging = false;

  // Loop state
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private unsubscribeAutoSave: (() => void) | null = null;

  // DOM references
  private el = {
    topHud: document.getElementById('top-hud')!,
    projectTabs: document.getElementById('project-tabs')!,
    hudScore: document.getElementById('hud-score')!,
    btnGuide: document.getElementById('btn-guide') as HTMLButtonElement,
    btnMute: document.getElementById('btn-mute') as HTMLButtonElement,
    projectBrief: document.getElementById('project-brief')!,
    briefCategory: document.getElementById('brief-category')!,
    briefTitle: document.getElementById('brief-title')!,
    briefDesc: document.getElementById('brief-desc')!,
    synergyBadge: document.getElementById('synergy-badge')!,
    radarStage: document.getElementById('radar-stage')!,
    radarCanvas: document.getElementById('radar-canvas') as HTMLCanvasElement,
    traitTooltip: document.getElementById('trait-tooltip')!,
    tooltipLetter: document.getElementById('tooltip-letter')!,
    tooltipName: document.getElementById('tooltip-name')!,
    tooltipDef: document.getElementById('tooltip-def')!,
    tooltipHigh: document.getElementById('tooltip-high')!,
    tooltipLow: document.getElementById('tooltip-low')!,
    tooltipTip: document.getElementById('tooltip-tip')!,
    tooltipClose: document.getElementById('tooltip-close') as HTMLButtonElement,
    slotsBar: document.getElementById('slots-bar')!,
    slotsGrid: document.getElementById('slots-grid')!,
    synergyNote: document.getElementById('synergy-note')!,
    btnClearSquad: document.getElementById('btn-clear-squad') as HTMLButtonElement,
    btnLaunch: document.getElementById('btn-launch') as HTMLButtonElement,
    rosterPanel: document.getElementById('roster-panel')!,
    rosterCount: document.getElementById('roster-count')!,
    rosterHint: document.getElementById('roster-hint')!,
    candidateList: document.getElementById('candidate-list')!,
    runnerPanel: document.getElementById('runner-panel')!,
    metricQuality: document.getElementById('metric-quality')!,
    metricMorale: document.getElementById('metric-morale')!,
    barQuality: document.getElementById('bar-quality')!,
    barMorale: document.getElementById('bar-morale')!,
    milestoneTrack: document.getElementById('milestone-track')!,
    runnerLog: document.getElementById('runner-log')!,
    btnCheckin: document.getElementById('btn-checkin') as HTMLButtonElement,
    tutorialBanner: document.getElementById('tutorial-banner')!,
    tutorialTitle: document.getElementById('tutorial-title')!,
    tutorialBody: document.getElementById('tutorial-body')!,
    tutorialHint: document.getElementById('tutorial-hint')!,
    btnTutorialSkip: document.getElementById('btn-tutorial-skip') as HTMLButtonElement,
    btnTutorialNext: document.getElementById('btn-tutorial-next') as HTMLButtonElement,
    titleOverlay: document.getElementById('title-overlay')!,
    btnStart: document.getElementById('btn-start') as HTMLButtonElement,
    btnTitleMute: document.getElementById('btn-title-mute') as HTMLButtonElement,
    explainerModal: document.getElementById('explainer-modal')!,
    explainerBadge: document.getElementById('explainer-badge')!,
    explainerTitle: document.getElementById('explainer-title')!,
    explainerBody: document.getElementById('explainer-body')!,
    explainerReal: document.getElementById('explainer-real')!,
    btnExplainerOk: document.getElementById('btn-explainer-ok') as HTMLButtonElement,
    mediationModal: document.getElementById('mediation-modal')!,
    medCategory: document.getElementById('med-category')!,
    medTitle: document.getElementById('med-title')!,
    medPair: document.getElementById('med-pair')!,
    medStory: document.getElementById('med-story')!,
    medChoices: document.getElementById('med-choices')!,
    medFeedback: document.getElementById('med-feedback')!,
    medFeedbackHead: document.getElementById('med-feedback-head')!,
    medFeedbackText: document.getElementById('med-feedback-text')!,
    btnMedContinue: document.getElementById('btn-med-continue') as HTMLButtonElement,
    debriefModal: document.getElementById('debrief-modal')!,
    debriefTitle: document.getElementById('debrief-title')!,
    debriefStars: document.getElementById('debrief-stars')!,
    debriefQuality: document.getElementById('debrief-quality')!,
    debriefMorale: document.getElementById('debrief-morale')!,
    debriefPoints: document.getElementById('debrief-points')!,
    debriefUnlock: document.getElementById('debrief-unlock')!,
    debriefTakeaway: document.getElementById('debrief-takeaway')!,
    btnDebriefReplay: document.getElementById('btn-debrief-replay') as HTMLButtonElement,
    btnDebriefNext: document.getElementById('btn-debrief-next') as HTMLButtonElement,
    guideModal: document.getElementById('guide-modal')!,
    guideList: document.getElementById('guide-list')!,
    btnGuideClose: document.getElementById('btn-guide-close') as HTMLButtonElement,
    btnGuideOk: document.getElementById('btn-guide-ok') as HTMLButtonElement,
    dragGhost: document.getElementById('drag-ghost')!,
  };

  constructor() {
    this.radar = new RadarRenderer(this.el.radarCanvas, (key) => {
      this.sound.play('click');
      this.showTraitTooltip(key);
    });
    this.bindEvents();
    this.populateGuideModal();
    this.updateMuteLabels();
    this.updateControlCopy();
  }

  async init(): Promise<void> {
    this.radar.resize();
    window.addEventListener('resize', this.handleResize);

    // Hydrate saved state safely
    try {
      const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          unlockedProjectIndex: Number.isFinite(raw.unlockedProjectIndex)
            ? Math.max(0, Math.min(PROJECTS.length - 1, raw.unlockedProjectIndex!))
            : 0,
          bestScore: Number.isFinite(raw.bestScore) ? raw.bestScore! : 0,
          completedStars:
            raw.completedStars && typeof raw.completedStars === 'object'
              ? { ...raw.completedStars }
              : {},
          seenExplainers: Array.isArray(raw.seenExplainers)
            ? [...raw.seenExplainers]
            : [],
          tutorialCompleted: Boolean(raw.tutorialCompleted),
        };
      }
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }

    this.score = this.save.bestScore;
    this.el.hudScore.textContent = String(this.score);

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        [SAVE_KEY]: {
          ...this.save,
          bestScore: Math.max(this.save.bestScore, this.score),
        },
      }),
      { intervalMs: 12000 },
    );

    this.exposeWindowHandle();
    this.startLoop();
  }

  dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.radar.dispose();
    this.unsubscribeAutoSave?.();
  }

  private handleResize = (): void => {
    this.radar.resize();
  };

  private updateControlCopy(): void {
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    this.el.rosterHint.textContent = isTouch
      ? 'Tap a card or drag to a slot'
      : 'Drag onto a slot or click to assign';
  }

  private bindEvents(): void {
    this.el.btnStart.addEventListener('click', () => {
      void this.sound.unlockAndStart();
      this.sound.play('click');
      this.enterGame();
    });

    const toggleMute = () => {
      void this.sound.unlockAndStart();
      this.sound.toggleMute();
      this.updateMuteLabels();
      this.sound.play('click');
    };
    this.el.btnMute.addEventListener('click', toggleMute);
    this.el.btnTitleMute.addEventListener('click', toggleMute);

    this.el.tooltipClose.addEventListener('click', () => {
      this.sound.play('click');
      this.hideTraitTooltip();
    });

    this.el.btnClearSquad.addEventListener('click', () => {
      this.sound.play('remove');
      this.clearSquad();
    });

    this.el.btnLaunch.addEventListener('click', () => {
      this.sound.play('synergy', 5);
      this.launchProject();
    });

    this.el.btnCheckin.addEventListener('click', () => {
      this.triggerTeamCheckin();
    });

    this.el.btnTutorialSkip.addEventListener('click', () => {
      this.sound.play('click');
      this.finishTutorial();
    });

    this.el.btnTutorialNext.addEventListener('click', () => {
      this.sound.play('click');
      this.advanceTutorial();
    });

    this.el.btnExplainerOk.addEventListener('click', () => {
      this.sound.play('click');
      this.closeExplainer();
    });

    this.el.btnMedContinue.addEventListener('click', () => {
      this.sound.play('click');
      this.closeMediation();
    });

    this.el.btnDebriefReplay.addEventListener('click', () => {
      this.sound.play('click');
      this.el.debriefModal.classList.add('hidden');
      this.loadProject(this.projectIndex);
    });

    this.el.btnDebriefNext.addEventListener('click', () => {
      this.sound.play('click');
      this.el.debriefModal.classList.add('hidden');
      const nextIdx = (this.projectIndex + 1) % PROJECTS.length;
      this.loadProject(nextIdx);
    });

    this.el.btnGuide.addEventListener('click', () => {
      this.sound.play('click');
      this.el.guideModal.classList.remove('hidden');
    });

    const closeGuide = () => {
      this.sound.play('click');
      this.el.guideModal.classList.add('hidden');
    };
    this.el.btnGuideClose.addEventListener('click', closeGuide);
    this.el.btnGuideOk.addEventListener('click', closeGuide);

    // Global pointer handlers for card drag-and-drop
    window.addEventListener('pointermove', this.handleDragMove);
    window.addEventListener('pointerup', this.handleDragEnd);
    window.addEventListener('pointercancel', this.handleDragEnd);
  }

  private updateMuteLabels(): void {
    const muted = this.sound.isMuted();
    this.el.btnMute.textContent = muted ? '🔇 Muted' : '🔊 Sound';
    this.el.btnTitleMute.textContent = muted ? '🔇 Audio Off' : '🔊 Audio On';
  }

  private enterGame(): void {
    this.el.titleOverlay.classList.add('hidden');
    document.getElementById('workspace')?.classList.remove('title-mode');
    this.el.topHud.classList.remove('hidden');
    this.el.projectBrief.classList.remove('hidden');
    this.radar.setTitleDemoMode(false);
    this.loadProject(0);
    // Ensure canvas resizes after layout reveal
    requestAnimationFrame(() => this.radar.resize());
  }

  private currentProject(): ProjectScenario {
    return PROJECTS[this.projectIndex];
  }

  private isRolesUnlocked(): boolean {
    return this.projectIndex >= 1 || this.save.unlockedProjectIndex >= 1;
  }

  private isCheckinUnlocked(): boolean {
    return this.projectIndex >= 2 || this.save.unlockedProjectIndex >= 2;
  }

  private isPlaybookUnlocked(): boolean {
    return this.projectIndex >= 3 || this.save.unlockedProjectIndex >= 3;
  }

  private loadProject(index: number): void {
    this.projectIndex = Math.max(0, Math.min(PROJECTS.length - 1, index));
    const proj = this.currentProject();
    this.mode = 'build';
    this.activeFriction = null;
    this.previousMetKeys.clear();
    this.slots = Array.from({ length: proj.slotCount }, () => ({
      candidateId: null,
      role: 'none',
    }));

    this.el.slotsBar.classList.remove('hidden');
    this.el.rosterPanel.classList.remove('hidden');
    document.getElementById('workspace')?.classList.remove('title-mode');
    this.el.runnerPanel.classList.add('hidden');
    this.el.mediationModal.classList.add('hidden');
    this.el.debriefModal.classList.add('hidden');
    this.hideTraitTooltip();

    this.el.briefCategory.textContent = proj.category;
    this.el.briefTitle.textContent = proj.title;
    this.el.briefDesc.textContent = proj.description;

    this.radar.setThresholds(proj.targets);
    this.radar.setPreviewProfile(null);

    this.renderProjectTabs();
    this.renderSlots();
    this.renderCandidates();
    this.recomputeSynergy(false);

    // Start interactive tutorial on Project 1 if not yet completed
    if (this.projectIndex === 0 && !this.save.tutorialCompleted) {
      this.tutorialActive = true;
      this.tutorialStep = 0;
      this.renderTutorial();
    } else {
      this.tutorialActive = false;
      this.clearTutorialHighlight();
      this.el.tutorialBanner.classList.add('hidden');
    }

    // Auto-explain newly unlocked real-world workflow tools
    if (proj.unlocksTool) {
      this.queueExplainer(proj.unlocksTool);
    }

    requestAnimationFrame(() => this.radar.resize());
  }

  private renderProjectTabs(): void {
    this.el.projectTabs.innerHTML = '';
    PROJECTS.forEach((proj, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `project-tab${idx === this.projectIndex ? ' active' : ''}`;
      const unlocked = idx <= this.save.unlockedProjectIndex;
      btn.disabled = !unlocked || this.mode === 'running';
      const stars = this.save.completedStars[proj.id] || 0;
      const starStr = stars > 0 ? ` ${'★'.repeat(stars)}` : '';
      btn.textContent = unlocked ? `${idx + 1}. ${proj.title.split(' ')[0]}${starStr}` : `🔒 ${idx + 1}`;
      btn.title = unlocked ? proj.title : 'Complete previous project to unlock';
      btn.addEventListener('click', () => {
        if (idx !== this.projectIndex && this.mode !== 'running') {
          this.sound.play('click');
          this.loadProject(idx);
        }
      });
      this.el.projectTabs.appendChild(btn);
    });
  }

  private getCandidate(id: string | null): Candidate | undefined {
    return id ? CANDIDATES.find((c) => c.id === id) : undefined;
  }

  private isCandidateSlotted(id: string): boolean {
    return this.slots.some((s) => s.candidateId === id);
  }

  private assignCandidateToSlot(candidateId: string, preferredSlotIndex?: number): void {
    if (this.mode !== 'build') return;
    const existingIndex = this.slots.findIndex((s) => s.candidateId === candidateId);

    if (preferredSlotIndex !== undefined) {
      if (existingIndex === preferredSlotIndex) return;
      if (existingIndex >= 0) {
        // Swap slots
        const temp = this.slots[preferredSlotIndex].candidateId;
        this.slots[preferredSlotIndex].candidateId = candidateId;
        this.slots[existingIndex].candidateId = temp;
      } else {
        this.slots[preferredSlotIndex].candidateId = candidateId;
      }
    } else {
      if (existingIndex >= 0) {
        // Clicking an already assigned candidate removes them
        this.slots[existingIndex].candidateId = null;
        this.slots[existingIndex].role = 'none';
        this.sound.play('remove');
        this.radar.setPreviewProfile(null);
        this.renderSlots();
        this.renderCandidates();
        this.recomputeSynergy(true);
        return;
      }
      const emptyIdx = this.slots.findIndex((s) => s.candidateId === null);
      if (emptyIdx === -1) {
        // Replace last slot if full
        this.slots[this.slots.length - 1].candidateId = candidateId;
      } else {
        this.slots[emptyIdx].candidateId = candidateId;
      }
    }

    this.sound.play('drop');
    this.radar.setPreviewProfile(null);
    this.renderSlots();
    this.renderCandidates();
    this.recomputeSynergy(true);
    this.checkTutorialProgress();
  }

  private clearSquad(): void {
    this.slots.forEach((s) => {
      s.candidateId = null;
      s.role = 'none';
    });
    this.previousMetKeys.clear();
    this.renderSlots();
    this.renderCandidates();
    this.recomputeSynergy(false);
  }

  private computeSynergy(): SynergyAnalysis {
    const proj = this.currentProject();
    const members = this.slots
      .map((s) => ({ cand: this.getCandidate(s.candidateId), role: s.role }))
      .filter((m): m is { cand: Candidate; role: RoleId } => Boolean(m.cand));

    const combined: OceanProfile = { O: 0, C: 0, E: 0, A: 0, S: 0 };
    const notes: string[] = [];
    let blindSpotCovered = false;

    if (members.length > 0) {
      for (const key of OCEAN_KEYS) {
        const vals = members.map((m) => m.cand.traits[key]);
        const avg = vals.reduce((acc, v) => acc + v, 0) / vals.length;
        const maxVal = Math.max(...vals);
        const minVal = Math.min(...vals);

        let bonus = 0;
        // Complementarity bonus: a high peak covers a teammate's blind spot!
        if (members.length >= 2 && maxVal >= 76 && minVal <= 55) {
          bonus += 6;
          blindSpotCovered = true;
        }

        // Role Assignment bonuses
        if (this.isRolesUnlocked()) {
          for (const m of members) {
            const roleDef = ROLES.find((r) => r.id === m.role);
            if (roleDef && roleDef.boostTrait === key) {
              bonus += 5;
            }
            if (m.role === 'mediator' && key === 'S') {
              bonus += 3;
            }
          }
        }

        combined[key] = Math.min(100, Math.round(avg + bonus));
      }

      if (blindSpotCovered) {
        notes.push('Complementary Synergy! High peaks are covering blind spots (+6).');
      }
    }

    let metCount = 0;
    for (const key of OCEAN_KEYS) {
      if (combined[key] >= proj.targets[key]) metCount++;
    }

    return {
      combined,
      metCount,
      totalTargets: 5,
      allMet: metCount === 5 && members.length === proj.slotCount,
      synergyBonus: blindSpotCovered ? 10 : 0,
      complementaryNotes: notes,
      blindSpotCovered,
    };
  }

  private recomputeSynergy(playEffects: boolean): void {
    const proj = this.currentProject();
    const analysis = this.computeSynergy();
    const filledCount = this.slots.filter((s) => s.candidateId !== null).length;

    const overlays = this.slots
      .map((s) => this.getCandidate(s.candidateId))
      .filter((c): c is Candidate => Boolean(c))
      .map((c) => ({ profile: c.traits, color: c.accentColor }));

    this.radar.setSquadProfile(analysis.combined, overlays);

    // Check newly met axes for particles & chime
    let newlyMet = false;
    for (const key of OCEAN_KEYS) {
      const met = analysis.combined[key] >= proj.targets[key];
      if (met && !this.previousMetKeys.has(key)) {
        newlyMet = true;
        if (playEffects) this.radar.burstAtTrait(key);
      }
      if (met) this.previousMetKeys.add(key);
      else this.previousMetKeys.delete(key);
    }

    if (playEffects && newlyMet) {
      this.sound.play('synergy', analysis.metCount);
    }

    this.el.synergyBadge.textContent = `${analysis.metCount} / 5 Targets`;
    this.el.synergyBadge.classList.toggle('ready', analysis.allMet);

    if (filledCount < proj.slotCount) {
      const left = proj.slotCount - filledCount;
      this.el.synergyNote.textContent =
        analysis.complementaryNotes[0] ||
        `Add ${left} more teammate${left > 1 ? 's' : ''} to complete your squad.`;
    } else if (analysis.allMet) {
      this.el.synergyNote.textContent =
        'All 5 OCEAN targets balanced! Your squad is ready to launch.';
    } else {
      const missing = OCEAN_KEYS.filter(
        (k) => analysis.combined[k] < proj.targets[k],
      ).map((k) => TRAIT_INFO[k].shortName);
      this.el.synergyNote.textContent = `Boost needed: ${missing.join(', ')}${
        this.isRolesUnlocked() ? ' (try Roles or swapping!)' : ' (try swapping a teammate!)'
      }`;
    }

    this.el.btnLaunch.disabled = filledCount < proj.slotCount;
    this.el.btnLaunch.textContent = analysis.allMet
      ? 'Launch Balanced Squad →'
      : filledCount === proj.slotCount
        ? 'Launch Squad Anyway →'
        : `Fill ${proj.slotCount} Slots to Launch`;

    // Trigger blind-spot concept explainer once when player first sees complementarity
    if (
      analysis.blindSpotCovered &&
      !this.tutorialActive &&
      filledCount >= 2
    ) {
      this.queueExplainer('blindspots');
    }
  }

  private renderSlots(): void {
    const showRoles = this.isRolesUnlocked();
    this.el.slotsGrid.innerHTML = '';

    this.slots.forEach((slot, idx) => {
      const div = document.createElement('div');
      div.className = `squad-slot${slot.candidateId ? ' filled' : ''}`;
      div.dataset.slotIndex = String(idx);

      const cand = this.getCandidate(slot.candidateId);
      if (!cand) {
        const empty = document.createElement('div');
        empty.className = 'slot-empty-label';
        empty.textContent = `Slot ${idx + 1} · Drop or Tap Card`;
        div.appendChild(empty);
      } else {
        const row = document.createElement('div');
        row.className = 'slot-member-row';

        const img = document.createElement('img');
        img.className = 'slot-avatar';
        img.src = cand.portrait;
        img.alt = cand.name;
        img.style.borderColor = cand.accentColor;

        const info = document.createElement('div');
        info.className = 'slot-info';
        info.innerHTML = `<div class="slot-name">${cand.name}</div><div class="slot-arch">${cand.archetype}</div>`;

        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'slot-remove';
        rm.textContent = '✕';
        rm.title = `Remove ${cand.name}`;
        rm.addEventListener('click', (e) => {
          e.stopPropagation();
          this.sound.play('remove');
          this.slots[idx].candidateId = null;
          this.slots[idx].role = 'none';
          this.renderSlots();
          this.renderCandidates();
          this.recomputeSynergy(true);
        });

        row.append(img, info, rm);
        div.appendChild(row);

        if (showRoles) {
          const select = document.createElement('select');
          select.className = 'role-select';
          select.setAttribute('aria-label', `Role for ${cand.name}`);
          for (const role of ROLES) {
            const opt = document.createElement('option');
            opt.value = role.id;
            opt.textContent = role.shortLabel;
            if (slot.role === role.id) opt.selected = true;
            select.appendChild(opt);
          }
          select.addEventListener('change', () => {
            this.sound.play('click');
            this.slots[idx].role = select.value as RoleId;
            this.recomputeSynergy(true);
          });
          div.appendChild(select);
        }
      }

      this.el.slotsGrid.appendChild(div);
    });
  }

  private renderCandidates(): void {
    const proj = this.currentProject();
    const pool = proj.candidatePoolIds
      .map((id) => this.getCandidate(id))
      .filter((c): c is Candidate => Boolean(c));

    const availableCount = pool.filter((c) => !this.isCandidateSlotted(c.id)).length;
    this.el.rosterCount.textContent = `${availableCount} Available`;
    this.el.candidateList.innerHTML = '';

    for (const cand of pool) {
      const assigned = this.isCandidateSlotted(cand.id);
      const card = document.createElement('div');
      card.className = `candidate-card${assigned ? ' assigned' : ''}`;
      card.dataset.candidateId = cand.id;

      const barsHtml = OCEAN_KEYS.map((k) => {
        const val = cand.traits[k];
        const info = TRAIT_INFO[k];
        return `
          <div class="mini-trait">
            <div class="mini-trait-top">
              <span style="color:${info.color}">${info.letter}</span>
              <span>${val}</span>
            </div>
            <div class="mini-track">
              <div class="mini-fill" style="width:${val}%;background:${info.color}"></div>
            </div>
          </div>
        `;
      }).join('');

      card.innerHTML = `
        <div class="cand-top">
          <img class="cand-portrait" src="${cand.portrait}" alt="${cand.name}" style="border-color:${cand.accentColor}" />
          <div class="cand-meta">
            <div class="cand-name-row">
              <span class="cand-name">${cand.name}</span>
              <span class="cand-status-pill${assigned ? ' in-squad' : ''}">
                ${assigned ? '✓ In Squad' : '+ Add'}
              </span>
            </div>
            <div class="cand-arch">${cand.archetype}</div>
          </div>
        </div>
        <div class="cand-bars">${barsHtml}</div>
        <div class="cand-notes">
          <div class="note-str">✦ ${cand.strength}</div>
          <div class="note-blind">⚑ Blind Spot: ${cand.blindSpot}</div>
        </div>
      `;

      // Hover preview on desktop
      card.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse' && !assigned) {
          this.radar.setPreviewProfile(cand.traits, cand.accentColor);
        }
      });
      card.addEventListener('pointerleave', () => {
        if (!this.isDragging) {
          this.radar.setPreviewProfile(null);
        }
      });

      // Pointer drag-or-tap handling
      card.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        this.draggingCandidateId = cand.id;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        this.isDragging = false;
      });

      this.el.candidateList.appendChild(card);
    }
  }

  private handleDragMove = (e: PointerEvent): void => {
    if (!this.draggingCandidateId || this.mode !== 'build') return;
    const dx = e.clientX - this.dragStartX;
    const dy = e.clientY - this.dragStartY;
    if (!this.isDragging && Math.hypot(dx, dy) > 10) {
      this.isDragging = true;
      const cand = this.getCandidate(this.draggingCandidateId);
      if (cand) {
        this.sound.play('pickup');
        this.radar.setPreviewProfile(cand.traits, cand.accentColor);
        this.el.dragGhost.innerHTML = `<img src="${cand.portrait}" alt="" /><span>${cand.name}</span>`;
        this.el.dragGhost.classList.remove('hidden');
      }
    }

    if (this.isDragging) {
      this.el.dragGhost.style.left = `${e.clientX}px`;
      this.el.dragGhost.style.top = `${e.clientY}px`;

      const slotEls = this.el.slotsGrid.querySelectorAll('.squad-slot');
      slotEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const over =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        el.classList.toggle('drop-hover', over);
      });
    }
  };

  private handleDragEnd = (e: PointerEvent): void => {
    if (!this.draggingCandidateId) return;
    const candId = this.draggingCandidateId;
    this.draggingCandidateId = null;

    const slotEls = this.el.slotsGrid.querySelectorAll('.squad-slot');
    let droppedSlotIdx: number | undefined;
    slotEls.forEach((el) => {
      el.classList.remove('drop-hover');
      const rect = el.getBoundingClientRect();
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        droppedSlotIdx = Number((el as HTMLElement).dataset.slotIndex);
      }
    });

    this.el.dragGhost.classList.add('hidden');
    this.radar.setPreviewProfile(null);

    if (this.isDragging) {
      this.isDragging = false;
      if (droppedSlotIdx !== undefined) {
        this.assignCandidateToSlot(candId, droppedSlotIdx);
      }
    } else {
      // Quick click / tap assigns or toggles
      this.assignCandidateToSlot(candId);
    }
  };

  // --- Trait Tooltip ---
  private showTraitTooltip(key: OceanKey): void {
    const info = TRAIT_INFO[key];
    this.radar.setActiveTrait(key);
    this.el.tooltipLetter.textContent = info.letter;
    this.el.tooltipLetter.style.background = info.color;
    this.el.tooltipName.textContent = info.name;
    this.el.tooltipDef.textContent = info.plainDefinition;
    this.el.tooltipHigh.textContent = info.highExample;
    this.el.tooltipLow.textContent = info.lowExample;
    this.el.tooltipTip.textContent = `Real-Life Tip: ${info.realLifeTip}`;
    this.el.traitTooltip.classList.remove('hidden');

    if (this.tutorialActive && this.tutorialStep === 0) {
      this.el.tutorialHint.textContent = 'Great! Click Next to draft your first teammate.';
    }
  }

  private hideTraitTooltip(): void {
    this.radar.setActiveTrait(null);
    this.el.traitTooltip.classList.add('hidden');
  }

  // --- Tutorial System ---
  private renderTutorial(): void {
    if (!this.tutorialActive) return;
    const step = TUTORIAL_STEPS[this.tutorialStep];
    if (!step) {
      this.finishTutorial();
      return;
    }

    this.el.tutorialBanner.classList.remove('hidden');
    this.el.tutorialTitle.textContent = step.title;
    this.el.tutorialBody.textContent = step.body;
    this.el.tutorialHint.textContent = `Goal: ${step.actionHint}`;
    this.el.btnTutorialNext.classList.toggle(
      'hidden',
      Boolean(step.requiresAction),
    );

    this.clearTutorialHighlight();
    if (step.highlightSelector) {
      document
        .querySelector(step.highlightSelector)
        ?.classList.add('tutorial-pulse');
    }
  }

  private clearTutorialHighlight(): void {
    document
      .querySelectorAll('.tutorial-pulse')
      .forEach((n) => n.classList.remove('tutorial-pulse'));
  }

  private advanceTutorial(): void {
    this.tutorialStep++;
    this.renderTutorial();
  }

  private checkTutorialProgress(): void {
    if (!this.tutorialActive) return;
    const step = TUTORIAL_STEPS[this.tutorialStep];
    if (!step) return;

    const filled = this.slots.filter((s) => s.candidateId !== null).length;
    const analysis = this.computeSynergy();

    if (
      (step.requiresAction === 'slot_first' || this.tutorialStep === 0) &&
      filled >= 1
    ) {
      this.tutorialStep = 2;
      this.renderTutorial();
    } else if (
      step.requiresAction === 'meet_targets' &&
      filled === this.currentProject().slotCount &&
      analysis.allMet
    ) {
      this.tutorialStep = 3;
      this.renderTutorial();
    }
  }

  private finishTutorial(): void {
    this.tutorialActive = false;
    this.save.tutorialCompleted = true;
    this.clearTutorialHighlight();
    this.el.tutorialBanner.classList.add('hidden');
    requestAnimationFrame(() => this.radar.resize());
    void this.persistSave();
  }

  // --- Concept Explainer Queue ---
  private queueExplainer(id: string): void {
    if (this.save.seenExplainers.includes(id)) return;
    if (this.activeExplainerId === id || this.explainerQueue.includes(id)) return;
    this.explainerQueue.push(id);
    if (!this.activeExplainerId) {
      this.showNextExplainer();
    }
  }

  private showNextExplainer(): void {
    const nextId = this.explainerQueue.shift();
    if (!nextId) {
      this.activeExplainerId = null;
      return;
    }
    const exp = CONCEPT_EXPLAINERS[nextId];
    if (!exp) {
      this.showNextExplainer();
      return;
    }
    this.activeExplainerId = nextId;
    this.el.explainerBadge.textContent = exp.badge;
    this.el.explainerTitle.textContent = exp.title;
    this.el.explainerBody.textContent = exp.body;
    this.el.explainerReal.textContent = exp.realWorldLink;
    this.el.explainerModal.classList.remove('hidden');
  }

  private closeExplainer(): void {
    if (this.activeExplainerId) {
      if (!this.save.seenExplainers.includes(this.activeExplainerId)) {
        this.save.seenExplainers.push(this.activeExplainerId);
        void this.persistSave();
      }
      this.activeExplainerId = null;
    }
    this.el.explainerModal.classList.add('hidden');
    this.showNextExplainer();
  }

  // --- Project Execution & Milestones ---
  private launchProject(): void {
    const proj = this.currentProject();
    if (this.slots.some((s) => !s.candidateId)) return;

    if (this.tutorialActive) {
      this.finishTutorial();
    }

    const analysis = this.computeSynergy();
    this.mode = 'running';
    this.milestoneIndex = 0;
    this.milestoneProgress = 0;
    this.activeFriction = null;
    this.usedFrictionIds.clear();

    // Starting Quality & Morale reflect how well the squad balanced OCEAN targets
    this.quality = Math.min(82, 46 + analysis.metCount * 6 + (analysis.blindSpotCovered ? 6 : 0));
    this.morale = Math.min(92, 68 + Math.round(analysis.combined.A * 0.14) + Math.round(analysis.combined.S * 0.1));

    // Trigger 1 friction event on Project 1, 2 friction events on Projects 2-4
    this.frictionTriggers = this.projectIndex === 0 ? [1] : [1, 2];

    this.checkinCharges = this.isCheckinUnlocked() ? 2 : 0;
    this.checkinCooldown = 0;

    this.el.slotsBar.classList.add('hidden');
    this.el.rosterPanel.classList.add('hidden');
    document.getElementById('workspace')?.classList.add('title-mode');
    this.el.runnerPanel.classList.remove('hidden');
    this.hideTraitTooltip();
    this.renderProjectTabs();
    this.renderRunnerUI();
    this.updateCheckinButton();

    requestAnimationFrame(() => this.radar.resize());
  }

  private renderRunnerUI(): void {
    const proj = this.currentProject();
    this.el.metricQuality.textContent = `${Math.round(this.quality)}%`;
    this.el.metricMorale.textContent = `${Math.round(this.morale)}%`;
    this.el.barQuality.style.width = `${Math.max(0, Math.min(100, this.quality))}%`;
    this.el.barMorale.style.width = `${Math.max(0, Math.min(100, this.morale))}%`;

    this.el.milestoneTrack.innerHTML = '';
    proj.milestones.forEach((ms, idx) => {
      const node = document.createElement('div');
      const isDone = idx < this.milestoneIndex;
      const isActive = idx === this.milestoneIndex;
      node.className = `milestone-node${isDone ? ' done' : ''}${isActive ? ' active' : ''}`;
      const info = TRAIT_INFO[ms.focusTrait];
      const pct = isDone ? 100 : isActive ? Math.round(this.milestoneProgress * 100) : 0;

      node.innerHTML = `
        <div class="ms-title">${idx + 1}. ${ms.title}</div>
        <div class="ms-trait" style="color:${info.color}">${info.shortName}</div>
        <div class="ms-bar"><div class="ms-bar-fill" style="width:${pct}%"></div></div>
      `;
      this.el.milestoneTrack.appendChild(node);
    });

    const curMs = proj.milestones[this.milestoneIndex];
    if (curMs) {
      this.el.runnerLog.textContent = `Milestone ${this.milestoneIndex + 1}/4: ${curMs.title} — ${curMs.description}`;
    }
  }

  private updateCheckinButton(): void {
    if (!this.isCheckinUnlocked() || this.mode !== 'running') {
      this.el.btnCheckin.classList.add('hidden');
      return;
    }
    this.el.btnCheckin.classList.remove('hidden');
    this.el.btnCheckin.disabled = this.checkinCharges <= 0 || this.checkinCooldown > 0;
    this.el.btnCheckin.textContent =
      this.checkinCharges > 0
        ? `⚡ Team Check-In (${this.checkinCharges})`
        : '✓ Check-Ins Used';
  }

  private triggerTeamCheckin(): void {
    if (this.checkinCharges <= 0 || this.checkinCooldown > 0) return;
    this.checkinCharges--;
    this.checkinCooldown = 2.0;
    this.morale = Math.min(100, this.morale + 10);
    this.quality = Math.min(100, this.quality + 6);
    this.sound.play('checkin');
    this.radar.burstCelebration();
    this.el.runnerLog.textContent =
      '⚡ Quick Team Check-In! Everyone synced up (+10% Morale, +6% Quality).';
    this.updateCheckinButton();
    this.renderRunnerUI();
  }

  private pickFrictionEvent(): ActiveFriction {
    const members = this.slots
      .map((s) => this.getCandidate(s.candidateId))
      .filter((c): c is Candidate => Boolean(c));

    const available = FRICTION_EVENTS.filter((e) => !this.usedFrictionIds.has(e.id));
    const pool = available.length > 0 ? available : FRICTION_EVENTS;

    // Pick event tailored to actual squad trait spreads
    let chosen: FrictionEvent = pool[0];
    const spreadO = Math.max(...members.map((m) => m.traits.O)) - Math.min(...members.map((m) => m.traits.O));
    const spreadE = Math.max(...members.map((m) => m.traits.E)) - Math.min(...members.map((m) => m.traits.E));
    const minS = Math.min(...members.map((m) => m.traits.S));
    const minA = Math.min(...members.map((m) => m.traits.A));

    const findHint = (hint: FrictionEvent['triggerHint']) =>
      pool.find((e) => e.triggerHint === hint);

    if (spreadE >= 35 && findHint('E_imbalance')) {
      chosen = findHint('E_imbalance')!;
    } else if (spreadO >= 28 && findHint('O_vs_C')) {
      chosen = findHint('O_vs_C')!;
    } else if (minS <= 62 && findHint('low_S')) {
      chosen = findHint('low_S')!;
    } else if (minA <= 62 && findHint('low_A')) {
      chosen = findHint('low_A')!;
    }

    this.usedFrictionIds.add(chosen.id);
    const pair: [Candidate, Candidate] = [
      members[0],
      members[1] || members[0],
    ];

    return {
      event: chosen,
      pair,
      milestoneIndex: this.milestoneIndex,
      resolvedChoice: null,
    };
  }

  private openMediation(friction: ActiveFriction): void {
    this.activeFriction = friction;
    this.sound.play('friction');

    const [a, b] = friction.pair;
    this.el.medCategory.textContent = friction.event.category;
    this.el.medTitle.textContent = friction.event.title;
    this.el.medPair.innerHTML = `
      <div class="med-person"><img src="${a.portrait}" alt="${a.name}" /><span>${a.name}</span></div>
      <span class="med-vs">⇄</span>
      <div class="med-person"><img src="${b.portrait}" alt="${b.name}" /><span>${b.name}</span></div>
    `;
    this.el.medStory.textContent = friction.event.story([a.name, b.name]);
    this.el.medFeedback.classList.add('hidden');
    this.el.medChoices.classList.remove('hidden');
    this.el.medChoices.innerHTML = '';

    const showTags = this.isPlaybookUnlocked();
    for (const choice of friction.event.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'med-choice-btn';
      btn.innerHTML = `
        ${showTags ? `<span class="med-choice-tag">${choice.traitTag}</span>` : ''}
        <span>${choice.label}</span>
      `;
      btn.addEventListener('click', () => this.resolveMediation(choice));
      this.el.medChoices.appendChild(btn);
    }

    this.el.mediationModal.classList.remove('hidden');
    this.queueExplainer('friction');
  }

  private resolveMediation(choice: MediationChoice): void {
    if (!this.activeFriction || this.activeFriction.resolvedChoice) return;
    this.activeFriction.resolvedChoice = choice;

    this.morale = Math.max(15, Math.min(100, this.morale + choice.moraleDelta));
    this.quality = Math.max(20, Math.min(100, this.quality + choice.qualityDelta));

    if (choice.outcome === 'great') {
      this.sound.play('mediateGood');
      this.radar.burstCelebration();
    } else if (choice.outcome === 'okay') {
      this.sound.play('mediateMid');
    } else {
      this.sound.play('mediatePoor');
    }

    this.el.medChoices.classList.add('hidden');
    this.el.medFeedback.classList.remove('hidden');
    this.el.medFeedback.classList.toggle('poor', choice.outcome === 'poor');

    const headText =
      choice.outcome === 'great'
        ? `★ Great Mediation! (+${choice.moraleDelta}% Morale, +${choice.qualityDelta}% Quality)`
        : choice.outcome === 'okay'
          ? `✓ Workable Compromise (+${choice.moraleDelta}% Morale, ${choice.qualityDelta >= 0 ? '+' : ''}${choice.qualityDelta}% Quality)`
          : `⚑ Coaching Opportunity (${choice.moraleDelta}% Morale)`;

    this.el.medFeedbackHead.textContent = headText;
    this.el.medFeedbackText.textContent = choice.explanation;
    this.renderRunnerUI();
  }

  private closeMediation(): void {
    this.activeFriction = null;
    this.el.mediationModal.classList.add('hidden');
  }

  private finishProject(): void {
    const proj = this.currentProject();
    this.mode = 'debrief';
    this.sound.play('victory');
    this.radar.burstCelebration();

    const avg = (this.quality + this.morale) / 2;
    const stars = avg >= 84 ? 3 : avg >= 68 ? 2 : 1;
    const earned = Math.round(this.quality * 3 + this.morale * 2 + stars * 50);
    this.score += earned;
    this.el.hudScore.textContent = String(this.score);

    const prevStars = this.save.completedStars[proj.id] || 0;
    this.save.completedStars[proj.id] = Math.max(prevStars, stars);
    this.save.bestScore = Math.max(this.save.bestScore, this.score);

    let unlockedNextLabel = '';
    if (this.projectIndex + 1 < PROJECTS.length) {
      if (this.save.unlockedProjectIndex < this.projectIndex + 1) {
        this.save.unlockedProjectIndex = this.projectIndex + 1;
        const nextProj = PROJECTS[this.projectIndex + 1];
        if (nextProj.unlockLabel) {
          unlockedNextLabel = `Unlocked Next: ${nextProj.title} — ${nextProj.unlockLabel}!`;
        }
      }
    }

    void this.persistSave();
    this.renderProjectTabs();

    this.el.debriefTitle.textContent = `${proj.title} Complete!`;
    this.el.debriefStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    this.el.debriefQuality.textContent = `${Math.round(this.quality)}%`;
    this.el.debriefMorale.textContent = `${Math.round(this.morale)}%`;
    this.el.debriefPoints.textContent = `+${earned}`;
    this.el.debriefTakeaway.textContent = `Real-Life Takeaway: ${proj.realLifeTakeaway}`;

    if (unlockedNextLabel) {
      this.el.debriefUnlock.textContent = unlockedNextLabel;
      this.el.debriefUnlock.classList.remove('hidden');
    } else {
      this.el.debriefUnlock.classList.add('hidden');
    }

    const isLast = this.projectIndex === PROJECTS.length - 1;
    this.el.btnDebriefNext.textContent = isLast
      ? 'Replay From Project 1 →'
      : 'Next Project →';

    this.el.debriefModal.classList.remove('hidden');
  }

  private populateGuideModal(): void {
    this.el.guideList.innerHTML = OCEAN_KEYS.map((k) => {
      const info = TRAIT_INFO[k];
      return `
        <div class="guide-item" style="border-left-color:${info.color}">
          <strong style="color:${info.color}">${info.letter} — ${info.name}</strong>
          <div>${info.plainDefinition}</div>
        </div>
      `;
    }).join('');
  }

  private async persistSave(): Promise<void> {
    try {
      await saveState(SAVE_KEY, this.save);
    } catch {
      // Ignore transient storage errors
    }
  }

  // --- Simulation Loop & Deterministic sim(seconds) ---
  private stepSimulation(dt: number): void {
    this.radar.update(dt);

    if (
      this.mode === 'running' &&
      !this.activeFriction &&
      !this.activeExplainerId
    ) {
      if (this.checkinCooldown > 0) {
        this.checkinCooldown = Math.max(0, this.checkinCooldown - dt);
        if (this.checkinCooldown === 0) this.updateCheckinButton();
      }

      const proj = this.currentProject();
      const analysis = this.computeSynergy();
      const curMs = proj.milestones[this.milestoneIndex];

      if (curMs) {
        const traitScore = analysis.combined[curMs.focusTrait];
        const targetScore = proj.targets[curMs.focusTrait];
        const speed = 0.28 + (this.morale / 100) * 0.14;
        this.milestoneProgress += dt * speed;

        // Trigger friction halfway through scheduled milestones
        if (
          this.milestoneProgress >= 0.5 &&
          this.frictionTriggers.includes(this.milestoneIndex)
        ) {
          this.frictionTriggers = this.frictionTriggers.filter(
            (m) => m !== this.milestoneIndex,
          );
          this.openMediation(this.pickFrictionEvent());
          return;
        }

        if (this.milestoneProgress >= 1) {
          this.milestoneProgress = 0;
          const traitDelta = traitScore >= targetScore ? 6 : 2;
          this.quality = Math.min(100, this.quality + traitDelta);
          this.sound.play('milestone');
          this.radar.burstAtTrait(curMs.focusTrait);
          this.milestoneIndex++;

          if (this.milestoneIndex >= proj.milestones.length) {
            this.renderRunnerUI();
            this.finishProject();
            return;
          }
        }
        this.renderRunnerUI();
      }
    }

    this.radar.render();
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (!this.lastTimestamp) this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;

      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private exposeWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        const analysis = self.computeSynergy();
        const screen: 'title' | 'playing' | 'gameover' =
          self.mode === 'title'
            ? 'title'
            : self.mode === 'debrief'
              ? 'gameover'
              : 'playing';
        return {
          screen,
          mode: self.mode,
          score: self.score,
          lives: 3,
          projectIndex: self.projectIndex,
          slottedCount: self.slots.filter((s) => s.candidateId !== null).length,
          targetsMet: analysis.metCount,
          quality: Math.round(self.quality),
          morale: Math.round(self.morale),
          milestoneProgress: Math.round(
            ((self.milestoneIndex + self.milestoneProgress) / 4) * 100,
          ),
          tutorialStep: self.tutorialActive ? self.tutorialStep : -1,
          player: { x: 0, y: 0 },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
    };
    window.game = handle;
  }
}
