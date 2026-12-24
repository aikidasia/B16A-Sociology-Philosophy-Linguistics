import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CONSULTANTS, GLOSSARY } from './data/glossary';
import { PROJECTS } from './data/projects';
import type {
  CharacterDef,
  CharacterProgress,
  ConsultantId,
  FocusGroupResult,
  GameMode,
  ProjectDef,
  SaveData,
  ScreenName,
  SlotCategory,
  TraitOption,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestScore: 0,
  bestSpeedrunScore: 0,
  greenlitProjects: [],
  unlockedGlossary: [],
};

const SAVE_KEY = 'beyond_the_trope_save_v1';
const SPEEDRUN_SECONDS = 120;

export type GameListener = () => void;

export class GameEngine {
  public screen: ScreenName = 'title';
  public mode: GameMode = 'story';
  public projectIndex = 0;
  public currentProject: ProjectDef = PROJECTS[0];
  public budget = PROJECTS[0].budget;
  public hiredConsultants = new Set<ConsultantId>();
  public progress: Record<string, CharacterProgress> = {};
  public score = 0;
  public lives = 3;
  public timerSeconds = 0;
  public lastTickSecond = -1;
  public paused = false;

  // Interactive tutorial steps (Project 1 in Story Mode):
  // 0 = disabled / done
  // 1 = click Capt. Rayna & flag flat trope
  // 2 = hire a writers'-room consultant
  // 3 = slot 3 authentic arc tiles on Capt. Rayna
  // 4 = audit & upgrade Toby & Dr. Amara, then open Pitch Room
  // 5 = run Focus Group & Greenlight the film!
  public tutorialStep = 0;

  // Active modals / UI state
  public activeCharacterId: string | null = null;
  public showWritersRoom = false;
  public showPitchModal = false;
  public showGlossaryModal = false;
  public activeConceptId: string | null = null;
  public conceptQueue: string[] = [];
  public lastFocusResult: FocusGroupResult | null = null;
  public projectGreenlit = false;
  public auditFeedback: { text: string; ok: boolean } | null = null;
  public toastMessage: string | null = null;
  public toastTimer = 0;
  public greenlitThisRun: string[] = [];

  public saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private listeners = new Set<GameListener>();
  private unsubscribeAutoSave: (() => void) | null = null;
  public onAudioEvent?: (
    kind:
      | 'click'
      | 'flip'
      | 'snap'
      | 'consult'
      | 'concept'
      | 'grumble'
      | 'greenlight'
      | 'applause'
      | 'tick',
  ) => void;
  public onGreenlightConfetti?: () => void;

  public async init(): Promise<void> {
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      this.saveData = {
        ...structuredClone(DEFAULT_SAVE),
        ...raw,
        bestScore: Number.isFinite(raw.bestScore) ? Number(raw.bestScore) : 0,
        bestSpeedrunScore: Number.isFinite(raw.bestSpeedrunScore)
          ? Number(raw.bestSpeedrunScore)
          : 0,
        greenlitProjects: Array.isArray(raw.greenlitProjects)
          ? raw.greenlitProjects.filter((x): x is string => typeof x === 'string')
          : [],
        unlockedGlossary: Array.isArray(raw.unlockedGlossary)
          ? raw.unlockedGlossary.filter((x): x is string => typeof x === 'string')
          : [],
      };
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => this.saveData,
      { intervalMs: 12000, key: SAVE_KEY },
    );
    this.notify();
  }

  public subscribe(fn: GameListener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  public notify(): void {
    for (const fn of this.listeners) fn();
  }

  private persistSave(): void {
    saveState(SAVE_KEY, this.saveData).catch(() => {});
  }

  public unlockConcept(id: string, showPopup = true): void {
    if (!GLOSSARY[id]) return;
    const alreadyUnlocked = this.saveData.unlockedGlossary.includes(id);
    if (!alreadyUnlocked) {
      this.saveData.unlockedGlossary.push(id);
      this.persistSave();
      if (showPopup && this.mode === 'story') {
        if (!this.activeConceptId) {
          this.activeConceptId = id;
          this.onAudioEvent?.('concept');
        } else if (this.activeConceptId !== id && !this.conceptQueue.includes(id)) {
          this.conceptQueue.push(id);
        }
      }
    }
  }

  public dismissConcept(): void {
    this.onAudioEvent?.('click');
    if (this.conceptQueue.length > 0) {
      this.activeConceptId = this.conceptQueue.shift() ?? null;
      this.onAudioEvent?.('concept');
    } else {
      this.activeConceptId = null;
    }
    this.notify();
  }

  public showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.2;
    this.notify();
  }

  public startStory(): void {
    this.mode = 'story';
    this.screen = 'playing';
    this.score = 0;
    this.lives = 3;
    this.greenlitThisRun = [];
    this.loadProject(0);
    this.tutorialStep = 1;
    this.onAudioEvent?.('flip');
    this.notify();
  }

  public startSpeedrun(): void {
    this.mode = 'speedrun';
    this.screen = 'playing';
    this.score = 0;
    this.lives = 3;
    this.greenlitThisRun = [];
    this.tutorialStep = 0;
    this.timerSeconds = SPEEDRUN_SECONDS;
    this.lastTickSecond = Math.ceil(SPEEDRUN_SECONDS);

    // Build a fast-paced shuffled 3-character cast across all 3 projects
    const allChars = PROJECTS.flatMap((p) => p.characters);
    const shuffled = [...allChars].sort(() => Math.random() - 0.5).slice(0, 3);
    const speedProject: ProjectDef = {
      id: 'speedrun-rush',
      episodeLabel: 'Speed-Run Casting Challenge',
      title: 'Studio Rush: Festival Cut',
      genre: 'Mixed Genre Showcase',
      studio: 'Sunbeam Pictures',
      logline:
        'The film festival deadline is in 2 minutes! Audit all 3 shuffled characters, diversify the writers\' room, and win over Rex before time expires!',
      budget: 6,
      passThreshold: 78,
      execObjection:
        'Clock is ticking, producer! Just stamp the safe clichés and ship it before the festival deadline!',
      execWinLine:
        'In under two minutes?! That focus-group score is electric—GREENLIT for the festival!',
      execRejectLine:
        'Still too cliché for the festival jury! Quick—swap in authentic traits before the clock hits zero!',
      characters: shuffled,
    };

    this.projectIndex = 0;
    this.currentProject = speedProject;
    this.resetProjectState(speedProject);
    this.onAudioEvent?.('flip');
    this.notify();
  }

  public loadProject(index: number): void {
    this.projectIndex = index;
    const project = PROJECTS[index] ?? PROJECTS[0];
    this.currentProject = project;
    this.tutorialStep = this.mode === 'story' && index === 0 ? 1 : 0;
    this.resetProjectState(project);
  }

  private resetProjectState(project: ProjectDef): void {
    this.budget = project.budget;
    this.hiredConsultants = new Set<ConsultantId>();
    this.progress = {};
    for (const ch of project.characters) {
      this.progress[ch.id] = {
        audited: false,
        selectedTraits: {},
      };
    }
    this.activeCharacterId = null;
    this.showWritersRoom = false;
    this.showPitchModal = false;
    this.showGlossaryModal = false;
    this.lastFocusResult = null;
    this.projectGreenlit = false;
    this.auditFeedback = null;
  }

  public returnToTitle(): void {
    this.screen = 'title';
    this.activeCharacterId = null;
    this.showWritersRoom = false;
    this.showPitchModal = false;
    this.showGlossaryModal = false;
    this.activeConceptId = null;
    this.conceptQueue = [];
    this.onAudioEvent?.('click');
    this.notify();
  }

  public openCharacter(charId: string): void {
    const ch = this.currentProject.characters.find((c) => c.id === charId);
    if (!ch) return;
    this.activeCharacterId = charId;
    this.showWritersRoom = false;
    this.showPitchModal = false;
    this.auditFeedback = null;
    this.onAudioEvent?.('flip');

    if (ch.glossaryOnOpen) {
      this.unlockConcept(ch.glossaryOnOpen, true);
    }
    this.notify();
  }

  public closeCharacter(): void {
    this.activeCharacterId = null;
    this.auditFeedback = null;
    this.onAudioEvent?.('click');
    this.notify();
  }

  public submitTropeAudit(charId: string, choiceId: string): void {
    const ch = this.currentProject.characters.find((c) => c.id === charId);
    const prog = this.progress[charId];
    if (!ch || !prog) return;
    const choice = ch.auditChoices.find((c) => c.id === choiceId);
    if (!choice) return;

    if (choice.isCorrect) {
      if (!prog.audited) {
        prog.audited = true;
        this.score += 100;
      }
      this.auditFeedback = { text: choice.feedback, ok: true };
      this.onAudioEvent?.('snap');
      this.unlockConcept('trope', true);

      if (this.tutorialStep === 1) {
        this.tutorialStep = 2;
      }
    } else {
      this.auditFeedback = { text: choice.feedback, ok: false };
      this.onAudioEvent?.('grumble');
    }
    this.notify();
  }

  public hireConsultant(id: ConsultantId): boolean {
    const c = CONSULTANTS.find((item) => item.id === id);
    if (!c) return false;
    if (this.hiredConsultants.has(id)) return true;
    if (this.budget < c.cost) {
      this.onAudioEvent?.('grumble');
      this.showToast('Not enough Studio Budget tokens left for this project!');
      return false;
    }

    this.budget -= c.cost;
    this.hiredConsultants.add(id);
    this.score += 120;
    this.onAudioEvent?.('consult');
    this.showToast(`Hired ${c.name} (${c.role})! New authentic traits unlocked.`);

    if (c.glossaryId) {
      this.unlockConcept(c.glossaryId, true);
    }
    if (this.tutorialStep === 2) {
      this.tutorialStep = 3;
    }
    this.notify();
    return true;
  }

  public selectTrait(charId: string, slot: SlotCategory, traitId: string): void {
    const ch = this.currentProject.characters.find((c) => c.id === charId);
    const prog = this.progress[charId];
    if (!ch || !prog) return;
    const option = ch.traits[slot].find((t) => t.id === traitId);
    if (!option) return;

    if (option.requiresConsultant && !this.hiredConsultants.has(option.requiresConsultant)) {
      this.onAudioEvent?.('grumble');
      this.showToast('Hire the matching Writers\' Room perspective to unlock this trait!');
      return;
    }

    const prev = prog.selectedTraits[slot];
    prog.selectedTraits[slot] = traitId;
    if (!prev) {
      this.score += option.isCliche ? 20 : 80;
    }
    this.onAudioEvent?.(option.isCliche ? 'click' : 'snap');

    if (!option.isCliche) {
      this.unlockConcept('agency', true);
    }

    // Advance tutorial when Rayna has all 3 slots filled
    if (this.tutorialStep === 3 && charId === 'rayna') {
      const filledCount = Object.keys(prog.selectedTraits).length;
      if (filledCount >= 3) {
        this.tutorialStep = 4;
      }
    } else if (this.tutorialStep === 4 && this.areAllCharactersReady()) {
      this.tutorialStep = 5;
    }

    this.notify();
  }

  public getCharacterDepth(charId: string): number {
    const ch = this.currentProject.characters.find((c) => c.id === charId);
    const prog = this.progress[charId];
    if (!ch || !prog) return 0;
    let total = 0;
    const slots: SlotCategory[] = ['motivation', 'flawGrowth', 'authenticDetail'];
    for (const slot of slots) {
      const tid = prog.selectedTraits[slot];
      if (!tid) continue;
      const opt = ch.traits[slot].find((t) => t.id === tid);
      if (opt) total += opt.depthPoints;
    }
    return Math.min(100, total);
  }

  public getCharacterStars(charId: string): number {
    const d = this.getCharacterDepth(charId);
    if (d >= 90) return 3;
    if (d >= 60) return 2;
    if (d >= 30) return 1;
    return 0;
  }

  public getSelectedTrait(charId: string, slot: SlotCategory): TraitOption | null {
    const ch = this.currentProject.characters.find((c) => c.id === charId);
    const prog = this.progress[charId];
    if (!ch || !prog) return null;
    const tid = prog.selectedTraits[slot];
    if (!tid) return null;
    return ch.traits[slot].find((t) => t.id === tid) ?? null;
  }

  public getLineupAuthenticity(): number {
    const chars = this.currentProject.characters;
    if (chars.length === 0) return 0;
    let sum = 0;
    for (const ch of chars) {
      sum += this.getCharacterDepth(ch.id);
    }
    return Math.round(sum / chars.length);
  }

  public areAllCharactersReady(): boolean {
    return this.currentProject.characters.every((ch) => {
      const p = this.progress[ch.id];
      return (
        p &&
        p.audited &&
        Boolean(p.selectedTraits.motivation) &&
        Boolean(p.selectedTraits.flawGrowth) &&
        Boolean(p.selectedTraits.authenticDetail)
      );
    });
  }

  public openWritersRoom(): void {
    this.showWritersRoom = true;
    this.activeCharacterId = null;
    this.showPitchModal = false;
    this.onAudioEvent?.('flip');
    this.unlockConcept('gatekeeping', true);
    this.notify();
  }

  public closeWritersRoom(): void {
    this.showWritersRoom = false;
    this.onAudioEvent?.('click');
    this.notify();
  }

  public openPitch(): void {
    this.showPitchModal = true;
    this.activeCharacterId = null;
    this.showWritersRoom = false;
    this.lastFocusResult = null;
    this.onAudioEvent?.('flip');
    this.unlockConcept('focusGroup', true);
    this.notify();
  }

  public closePitch(): void {
    this.showPitchModal = false;
    this.onAudioEvent?.('click');
    this.notify();
  }

  public toggleGlossary(open?: boolean): void {
    this.showGlossaryModal = open ?? !this.showGlossaryModal;
    this.onAudioEvent?.('click');
    this.notify();
  }

  public runFocusGroup(): FocusGroupResult {
    const chars = this.currentProject.characters;
    let critTotal = 0;
    let audTotal = 0;
    let authCount = 0;
    let clicheCount = 0;
    const quotes: Array<{ segment: string; quote: string; positive: boolean }> = [];
    const segments = ['Film Critics', 'Youth & Families', 'Global Audience'];

    chars.forEach((ch, idx) => {
      const prog = this.progress[ch.id];
      const slots: SlotCategory[] = ['motivation', 'flawGrowth', 'authenticDetail'];
      let pickedQuote: { text: string; positive: boolean } | null = null;

      for (const slot of slots) {
        const tid = prog?.selectedTraits[slot];
        const opt = ch.traits[slot].find((t) => t.id === tid);
        if (opt) {
          critTotal += opt.criticalBonus;
          audTotal += opt.audienceBonus;
          if (opt.isCliche) {
            clicheCount++;
            if (!pickedQuote) pickedQuote = { text: opt.focusQuote, positive: false };
          } else {
            authCount++;
            pickedQuote = { text: opt.focusQuote, positive: true };
          }
        }
      }

      if (pickedQuote) {
        quotes.push({
          segment: segments[idx % segments.length],
          quote: pickedQuote.text,
          positive: pickedQuote.positive,
        });
      } else {
        quotes.push({
          segment: segments[idx % segments.length],
          quote: `${ch.name} still feels unfinished in the script draft.`,
          positive: false,
        });
      }
    });

    // Consultant diversity bonus
    let consultBonus = 0;
    for (const cid of this.hiredConsultants) {
      const c = CONSULTANTS.find((item) => item.id === cid);
      if (c) consultBonus += c.resonanceBonus;
    }

    // Normalize scores to 0..100
    const maxCrit = chars.length * 44;
    const maxAud = chars.length * 44;
    const criticsScore = Math.min(
      100,
      Math.max(18, Math.round((critTotal / maxCrit) * 86 + consultBonus * 1.1)),
    );
    const globalScore = Math.min(
      100,
      Math.max(20, Math.round((audTotal / maxAud) * 85 + consultBonus * 1.25)),
    );
    const youthScore = Math.min(
      100,
      Math.max(22, Math.round(((audTotal + critTotal) / (maxAud + maxCrit)) * 84 + consultBonus * 1.15)),
    );
    const buzzScore = Math.min(
      100,
      Math.max(15, Math.round((authCount / Math.max(1, chars.length * 3)) * 88 + consultBonus - clicheCount * 4)),
    );

    const overallScore = Math.round((criticsScore + globalScore + youthScore + buzzScore) / 4);
    const passed = overallScore >= this.currentProject.passThreshold && this.areAllCharactersReady();

    const result: FocusGroupResult = {
      globalScore,
      youthScore,
      criticsScore,
      buzzScore,
      overallScore,
      passed,
      quotes,
    };

    this.lastFocusResult = result;
    this.onAudioEvent?.(passed ? 'applause' : 'grumble');
    this.notify();
    return result;
  }

  public greenlightProject(): void {
    if (!this.lastFocusResult?.passed || this.projectGreenlit) return;
    this.projectGreenlit = true;
    const bonus = this.lastFocusResult.overallScore * 5 + (this.mode === 'speedrun' ? Math.round(this.timerSeconds * 8) : 0);
    this.score += bonus;

    if (!this.greenlitThisRun.includes(this.currentProject.id)) {
      this.greenlitThisRun.push(this.currentProject.id);
    }
    if (!this.saveData.greenlitProjects.includes(this.currentProject.id)) {
      this.saveData.greenlitProjects.push(this.currentProject.id);
    }

    if (this.mode === 'speedrun') {
      this.saveData.bestSpeedrunScore = Math.max(this.saveData.bestSpeedrunScore, this.score);
    } else {
      this.saveData.bestScore = Math.max(this.saveData.bestScore, this.score);
    }
    this.persistSave();

    this.tutorialStep = 0;
    this.onAudioEvent?.('greenlight');
    this.onGreenlightConfetti?.();
    this.notify();
  }

  public advanceAfterGreenlight(): void {
    this.onAudioEvent?.('flip');
    if (this.mode === 'speedrun' || this.projectIndex >= PROJECTS.length - 1) {
      this.showPitchModal = false;
      this.screen = 'gameover';
      this.notify();
      return;
    }

    this.loadProject(this.projectIndex + 1);
    this.notify();
  }

  public step(dt: number): void {
    if (this.paused) return;

    if (this.toastTimer > 0) {
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      if (this.toastTimer === 0) {
        this.toastMessage = null;
        this.notify();
      }
    }

    if (this.screen === 'playing' && this.mode === 'speedrun' && !this.projectGreenlit) {
      this.timerSeconds = Math.max(0, this.timerSeconds - dt);
      const ceilSec = Math.ceil(this.timerSeconds);
      if (ceilSec !== this.lastTickSecond) {
        this.lastTickSecond = ceilSec;
        if (ceilSec <= 15 && ceilSec > 0) {
          this.onAudioEvent?.('tick');
        }
        this.notify();
      }
      if (this.timerSeconds <= 0) {
        this.lives = 0;
        this.screen = 'gameover';
        this.showPitchModal = false;
        this.activeCharacterId = null;
        this.showWritersRoom = false;
        this.onAudioEvent?.('grumble');
        this.notify();
      }
    }
  }

  public dispose(): void {
    this.unsubscribeAutoSave?.();
  }
}
