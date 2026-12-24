import EventEmitter from 'eventemitter3';
import { loadState, saveState, deleteState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CONCEPT_WIZARDS, COURT_ROUNDS } from '../data/philosophy';
import type {
  ActiveWizard,
  CriterionKey,
  CriterionVerdict,
  ExhibitId,
  LabGameState,
  LogbookEntry,
  TeleporterMode,
} from '../types';
import { shipyardAudio } from '../audio/sfx';

const SAVE_KEY = 'paradox_shipyard_save_v1';

export function createInitialState(): LabGameState {
  return {
    screen: 'title',
    score: 0,
    activeModal: null,
    activeWizard: null,
    tutorial: {
      active: true,
      step: 0,
      seenConcepts: [],
    },
    drydock: {
      planksReplaced: Array(10).fill(false),
      shipBPlanks: 0,
      year: 0,
      mapping: { material: null, pattern: null, memory: null },
      logged: false,
    },
    biolab: {
      year: 0,
      mapping: { material: null, pattern: null, memory: null },
      logged: false,
    },
    teleporter: {
      mode: 'destructive',
      hasRunDestructive: false,
      hasRunCopy: false,
      lastRunMode: null,
      mapping: { material: null, pattern: null, memory: null },
      logged: false,
    },
    courtroom: {
      roundIndex: 0,
      selectedEvidenceId: null,
      selectedStance: null,
      roundSubmitted: false,
      roundFeedback: null,
      pointsEarned: 0,
      completed: false,
      chosenStances: [],
    },
    outage: {
      active: false,
      timeRemaining: 0,
      maxTime: 24,
      switchesFixed: [true, true, true],
      outagesTriggered: 0,
      outagesResolved: 0,
      notesSecured: false,
    },
    logbook: [],
    playerPos: { x: 640, y: 400 },
    muted: shipyardAudio.isMuted(),
    toast: null,
  };
}

class GameStore extends EventEmitter {
  public state: LabGameState = createInitialState();
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private unsubAutoSave: (() => void) | null = null;
  private outageCooldown = 38;

  public async hydrate(): Promise<void> {
    const saved = await loadState<Partial<LabGameState> | null>(SAVE_KEY, null);
    if (saved && typeof saved === 'object' && Array.isArray(saved.logbook)) {
      const base = createInitialState();
      this.state = {
        ...base,
        ...saved,
        screen: 'title', // Always start cleanly on title screen
        activeModal: null,
        activeWizard: null,
        toast: null,
        outage: { ...base.outage, outagesTriggered: saved.outage?.outagesTriggered ?? 0, outagesResolved: saved.outage?.outagesResolved ?? 0 },
        drydock: {
          ...base.drydock,
          ...(saved.drydock ?? {}),
          planksReplaced:
            Array.isArray(saved.drydock?.planksReplaced) && saved.drydock.planksReplaced.length === 10
              ? saved.drydock.planksReplaced
              : base.drydock.planksReplaced,
        },
        biolab: { ...base.biolab, ...(saved.biolab ?? {}) },
        teleporter: { ...base.teleporter, ...(saved.teleporter ?? {}) },
        courtroom: { ...base.courtroom, ...(saved.courtroom ?? {}) },
        tutorial: {
          ...base.tutorial,
          ...(saved.tutorial ?? {}),
          seenConcepts: Array.isArray(saved.tutorial?.seenConcepts) ? saved.tutorial.seenConcepts : [],
        },
        muted: shipyardAudio.isMuted(),
      };
    }
    this.emit('change', this.state);
  }

  public startAutoSave(): void {
    if (this.unsubAutoSave) return;
    this.unsubAutoSave = registerAutoSave(
      () => ({
        [SAVE_KEY]: {
          score: this.state.score,
          tutorial: this.state.tutorial,
          drydock: this.state.drydock,
          biolab: this.state.biolab,
          teleporter: this.state.teleporter,
          courtroom: this.state.courtroom,
          logbook: this.state.logbook,
          playerPos: this.state.playerPos,
          outage: {
            outagesTriggered: this.state.outage.outagesTriggered,
            outagesResolved: this.state.outage.outagesResolved,
          },
        },
      }),
      { intervalMs: 12000 },
    );
  }

  public checkpoint(): void {
    void saveState(SAVE_KEY, {
      score: this.state.score,
      tutorial: this.state.tutorial,
      drydock: this.state.drydock,
      biolab: this.state.biolab,
      teleporter: this.state.teleporter,
      courtroom: this.state.courtroom,
      logbook: this.state.logbook,
      playerPos: this.state.playerPos,
      outage: {
        outagesTriggered: this.state.outage.outagesTriggered,
        outagesResolved: this.state.outage.outagesResolved,
      },
    });
  }

  public startExpedition(resetProgress = false): void {
    void shipyardAudio.unlockAndStart();
    if (resetProgress) {
      void deleteState(SAVE_KEY);
      this.state = createInitialState();
    }
    this.state.screen = 'playing';
    this.state.activeModal = null;
    this.state.activeWizard = null;
    this.state.muted = shipyardAudio.isMuted();
    this.startAutoSave();
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  public showToast(msg: string): void {
    this.state.toast = msg;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.state.toast = null;
      this.emit('change', this.state);
    }, 3400);
    this.emit('change', this.state);
  }

  public triggerConceptWizard(key: string): void {
    const wiz = CONCEPT_WIZARDS[key];
    if (!wiz) return;
    if (this.state.tutorial.seenConcepts.includes(key)) return;
    this.state.tutorial.seenConcepts.push(key);
    this.state.activeWizard = wiz;
    this.emit('change', this.state);
  }

  public openCustomWizard(wizard: ActiveWizard): void {
    this.state.activeWizard = wizard;
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  public dismissWizard(): void {
    this.state.activeWizard = null;
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  public openModal(modal: LabGameState['activeModal']): void {
    if (this.state.screen !== 'playing') return;
    this.state.activeModal = modal;
    shipyardAudio.play('pop');

    if (modal === 'drydock') {
      if (this.state.tutorial.step === 0) this.state.tutorial.step = 1;
      this.triggerConceptWizard('drydock_intro');
    } else if (modal === 'biolab') {
      this.triggerConceptWizard('biolab_intro');
    } else if (modal === 'teleporter') {
      this.triggerConceptWizard('teleporter_intro');
    } else if (modal === 'courtroom') {
      this.triggerConceptWizard('courtroom_intro');
    } else if (modal === 'logbook' && this.state.tutorial.step === 1) {
      this.state.tutorial.step = 2;
    }

    this.emit('change', this.state);
  }

  public closeModal(): void {
    this.state.activeModal = null;
    shipyardAudio.play('pop');
    // Trigger an engaging power outage right after the player finishes their first or second exhibit!
    if (
      this.state.logbook.length >= 1 &&
      this.state.outage.outagesTriggered === 0 &&
      !this.state.outage.active &&
      !this.state.courtroom.completed
    ) {
      this.triggerPowerOutage();
    }
    this.emit('change', this.state);
  }

  // ==================== EXHIBIT 1: DRY DOCK ====================
  public togglePlank(index: number): void {
    if (index < 0 || index >= 10) return;
    const dd = this.state.drydock;
    dd.planksReplaced[index] = !dd.planksReplaced[index];
    const replacedCount = dd.planksReplaced.filter(Boolean).length;
    dd.year = replacedCount;
    if (dd.shipBPlanks > replacedCount) {
      dd.shipBPlanks = replacedCount;
    }
    if (this.state.tutorial.step < 3 && replacedCount >= 1) {
      this.state.tutorial.step = 3;
      this.state.tutorial.active = false;
    }
    shipyardAudio.play('plank');
    this.emit('change', this.state);
  }

  public setDryDockYear(year: number): void {
    const clamped = Math.max(0, Math.min(10, Math.round(year)));
    const dd = this.state.drydock;
    dd.year = clamped;
    dd.planksReplaced = dd.planksReplaced.map((_, idx) => idx < clamped);
    if (dd.shipBPlanks > clamped) dd.shipBPlanks = clamped;
    if (this.state.tutorial.step < 3 && clamped >= 1) {
      this.state.tutorial.step = 3;
      this.state.tutorial.active = false;
    }
    shipyardAudio.play('plank');
    this.emit('change', this.state);
  }

  public assembleShipB(all = false): void {
    const dd = this.state.drydock;
    const discardCount = dd.planksReplaced.filter(Boolean).length;
    if (discardCount === 0) return;
    dd.shipBPlanks = all ? discardCount : Math.min(discardCount, dd.shipBPlanks + 1);
    shipyardAudio.play('plank');
    if (dd.shipBPlanks >= 5) {
      this.triggerConceptWizard('discard_assembly');
    }
    this.emit('change', this.state);
  }

  // ==================== EXHIBIT 2: CELL LAB ====================
  public setBioLabYear(year: number): void {
    this.state.biolab.year = Math.max(0, Math.min(10, Math.round(year)));
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  // ==================== EXHIBIT 3: TELEPORTER ====================
  public setTeleporterMode(mode: TeleporterMode): void {
    this.state.teleporter.mode = mode;
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  public runTeleporterTest(): void {
    const tp = this.state.teleporter;
    tp.lastRunMode = tp.mode;
    if (tp.mode === 'destructive') tp.hasRunDestructive = true;
    else tp.hasRunCopy = true;
    shipyardAudio.play('switch');
    this.emit('change', this.state);
  }

  // ==================== CRITERIA MAPPING & LOGBOOK ====================
  public setCriterion(exhibit: 'drydock' | 'biolab' | 'teleporter', key: CriterionKey, verdict: CriterionVerdict): void {
    this.state[exhibit].mapping[key] = verdict;
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  public saveExhibitLog(exhibit: 'drydock' | 'biolab' | 'teleporter'): boolean {
    const target = this.state[exhibit];
    if (!target.mapping.material || !target.mapping.pattern || !target.mapping.memory) {
      this.showToast('Map all 3 identity criteria (Holds / Breaks) before logging!');
      return false;
    }

    const nowLabel = `Entry #${this.state.logbook.length + 1}`;
    let entry: LogbookEntry;

    if (exhibit === 'drydock') {
      const replaced = this.state.drydock.planksReplaced.filter(Boolean).length;
      const shipB = this.state.drydock.shipBPlanks;
      entry = {
        id: 'log_drydock',
        exhibitId: 'drydock',
        timestamp: nowLabel,
        title: 'Dry Dock: Ship of Theseus',
        summary: `Replaced ${replaced}/10 Oak planks with Pine over ${replaced} yrs; assembled ${shipB}/10 planks into Ship B. Physical stuff split from Functional Pattern!`,
        criteria: { ...target.mapping },
        realWorldLink: 'Historic wooden ships & museum restorations replace worn timbers while preserving identity.',
      };
    } else if (exhibit === 'biolab') {
      entry = {
        id: 'log_biolab',
        exhibitId: 'biolab',
        timestamp: nowLabel,
        title: 'Cell Lab: 10-Year Human Renewal',
        summary: `Observed Year ${this.state.biolab.year} cellular turnover: skin, blood, and bone cells renew while Functional Pattern & Neural Memories persist.`,
        criteria: { ...target.mapping },
        realWorldLink: 'Every human grows up replacing billions of cells while remaining the same person.',
      };
    } else {
      entry = {
        id: 'log_teleporter',
        exhibitId: 'teleporter',
        timestamp: nowLabel,
        title: 'Teleporter: Destructive vs. Copy Branch',
        summary: `Tested ${this.state.teleporter.hasRunCopy ? 'Copy Branching' : 'Destructive Scan'}: two identical minds can share Qualitative Identity & Memories, yet Numerical Identity splits!`,
        criteria: { ...target.mapping },
        realWorldLink: 'Cloud backups and digital cloning duplicate information without keeping one single physical instance.',
      };
    }

    const existingIdx = this.state.logbook.findIndex((e) => e.exhibitId === exhibit);
    const firstTime = !target.logged;
    target.logged = true;
    if (existingIdx >= 0) {
      this.state.logbook[existingIdx] = { ...entry, timestamp: this.state.logbook[existingIdx].timestamp };
    } else {
      this.state.logbook.push(entry);
    }

    if (firstTime) {
      this.state.score += 150;
      shipyardAudio.play('celebrate');
      this.showToast(`Logged ${entry.title}! (+150 Insight Points)`);
    } else {
      shipyardAudio.play('log');
      this.showToast(`Updated ${entry.title} in Logbook!`);
    }

    this.checkpoint();
    this.emit('change', this.state);
    return true;
  }

  // ==================== POWER OUTAGES ====================
  public triggerPowerOutage(): void {
    if (this.state.outage.active || this.state.screen !== 'playing') return;
    this.state.outage.active = true;
    this.state.outage.timeRemaining = this.state.outage.maxTime;
    this.state.outage.switchesFixed = [false, false, false];
    this.state.outage.notesSecured = false;
    this.state.outage.outagesTriggered += 1;
    shipyardAudio.play('outage');
    this.triggerConceptWizard('outage_intro');
    this.emit('change', this.state);
  }

  public fixPowerSwitch(index: number): void {
    if (!this.state.outage.active) return;
    if (index < 0 || index > 2 || this.state.outage.switchesFixed[index]) return;
    this.state.outage.switchesFixed[index] = true;
    shipyardAudio.play('switch');

    if (this.state.outage.switchesFixed.every(Boolean)) {
      this.resolvePowerOutage(true);
    } else {
      const remaining = this.state.outage.switchesFixed.filter((v) => !v).length;
      this.showToast(`Breaker #${index + 1} restored! ${remaining} switch${remaining > 1 ? 'es' : ''} left.`);
      this.emit('change', this.state);
    }
  }

  public quickLockLogbookDuringOutage(): void {
    if (!this.state.outage.active || this.state.outage.notesSecured) return;
    this.state.outage.notesSecured = true;
    this.state.outage.timeRemaining = Math.min(this.state.outage.maxTime, this.state.outage.timeRemaining + 6);
    shipyardAudio.play('log');
    this.showToast('Logbook notes backed up to brass vault! (+6s buffer — flip switches to restore power)');
    this.emit('change', this.state);
  }

  private resolvePowerOutage(byPlayer: boolean): void {
    this.state.outage.active = false;
    this.state.outage.switchesFixed = [true, true, true];
    this.outageCooldown = 65;
    if (byPlayer) {
      this.state.outage.outagesResolved += 1;
      this.state.score += 100;
      shipyardAudio.play('celebrate');
      this.showToast('Museum power restored! All notes safe (+100 Insight Points)');
    } else {
      // Unsaved draft mappings in unlogged exhibits flicker out unless Quick-Locked
      if (!this.state.outage.notesSecured) {
        if (!this.state.drydock.logged) this.state.drydock.mapping = { material: null, pattern: null, memory: null };
        if (!this.state.biolab.logged) this.state.biolab.mapping = { material: null, pattern: null, memory: null };
        if (!this.state.teleporter.logged) this.state.teleporter.mapping = { material: null, pattern: null, memory: null };
        this.showToast('Backup generator kicked in! Unsaved draft notes flickered—archived Logbook entries stayed safe.');
      } else {
        this.showToast('Backup generator kicked in! Your Quick-Locked notes survived intact.');
      }
      shipyardAudio.play('switch');
    }
    this.checkpoint();
    this.emit('change', this.state);
  }

  public tick(dtSeconds: number): void {
    if (this.state.screen !== 'playing') return;
    if (this.state.activeWizard) return; // Pause timers while reading educational wizard

    if (this.state.outage.active) {
      this.state.outage.timeRemaining = Math.max(0, this.state.outage.timeRemaining - dtSeconds);
      if (this.state.outage.timeRemaining <= 0) {
        this.resolvePowerOutage(false);
      } else {
        this.emit('tick', this.state);
      }
    } else if (
      this.state.logbook.length >= 2 &&
      this.state.outage.outagesTriggered < 2 &&
      !this.state.activeModal &&
      !this.state.courtroom.completed
    ) {
      this.outageCooldown -= dtSeconds;
      if (this.outageCooldown <= 0) {
        this.triggerPowerOutage();
      }
    }
  }

  // ==================== COURTROOM DEBATE ====================
  public selectCourtEvidence(entryId: string): void {
    this.state.courtroom.selectedEvidenceId = entryId;
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  public selectCourtStance(stanceId: string): void {
    this.state.courtroom.selectedStance = stanceId;
    shipyardAudio.play('pop');
    this.emit('change', this.state);
  }

  public submitCourtRound(): void {
    const cr = this.state.courtroom;
    const round = COURT_ROUNDS[cr.roundIndex];
    if (!round || !cr.selectedEvidenceId || !cr.selectedStance) {
      this.showToast('Select both a Logbook Note and a Philosophical Defense first!');
      return;
    }
    const evidence = this.state.logbook.find((e) => e.id === cr.selectedEvidenceId);
    const stance = round.stances.find((s) => s.id === cr.selectedStance);
    if (!stance) return;

    const strongEvidence = evidence?.exhibitId === round.bestExhibitId;
    const pts = strongEvidence ? 150 : 90;
    cr.pointsEarned += pts;
    this.state.score += pts;
    cr.roundSubmitted = true;
    cr.roundFeedback = strongEvidence ? stance.feedbackStrong : stance.feedbackPartial;
    cr.chosenStances.push(stance.label);
    shipyardAudio.play('gavel');
    this.checkpoint();
    this.emit('change', this.state);
  }

  public nextCourtRound(): void {
    const cr = this.state.courtroom;
    if (cr.roundIndex + 1 < COURT_ROUNDS.length) {
      cr.roundIndex += 1;
      cr.selectedEvidenceId = null;
      cr.selectedStance = null;
      cr.roundSubmitted = false;
      cr.roundFeedback = null;
      shipyardAudio.play('pop');
    } else {
      cr.completed = true;
      shipyardAudio.play('celebrate');
      this.checkpoint();
    }
    this.emit('change', this.state);
  }

  public toggleMute(): void {
    this.state.muted = shipyardAudio.toggleMute();
    this.emit('change', this.state);
  }

  public setPlayerPos(x: number, y: number): void {
    this.state.playerPos.x = Math.round(x);
    this.state.playerPos.y = Math.round(y);
  }
}

export const gameStore = new GameStore();
