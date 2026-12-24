import EventEmitter from 'eventemitter3';
import type { DeskId, GameStateSnapshot, PolicyBrief, ScreenMode } from '../types';
import { ROUNDS, TUTORIAL_STEPS } from '../data/content';

export interface GameEvents {
  change: (state: GameStateSnapshot) => void;
  deskOpened: (desk: DeskId | null) => void;
  taskCompleted: (payload: { desk: DeskId; trustDelta: number; polarDelta: number; brief: PolicyBrief }) => void;
  roundAdvanced: (roundIndex: number) => void;
  gameOver: (state: GameStateSnapshot) => void;
}

export class GameStore extends EventEmitter<GameEvents> {
  public screen: ScreenMode = 'title';
  public roundIndex = 0;
  public publicTrust = 45;
  public polarization = 55;
  public voterReadiness = 10;
  public completedTaskIds = new Set<string>();
  public unlockedBriefs: PolicyBrief[] = [];
  public seenConcepts = new Set<string>();
  public activeDesk: DeskId | null = null;
  public tutorialStep = 0; // 0..TUTORIAL_STEPS.length-1, -1 when finished
  public pendingRoundBanner: number | null = null;
  public elapsedSeconds = 0;

  public getSnapshot(): GameStateSnapshot {
    const score = Math.max(
      0,
      Math.round(this.publicTrust * 10 + (100 - this.polarization) * 8 + this.unlockedBriefs.length * 40),
    );
    return {
      screen: this.screen,
      score,
      lives: 3,
      roundIndex: this.roundIndex,
      publicTrust: this.publicTrust,
      polarization: this.polarization,
      voterReadiness: this.voterReadiness,
      completedTaskIds: Array.from(this.completedTaskIds),
      unlockedBriefIds: this.unlockedBriefs.map((b) => b.id),
      activeDesk: this.activeDesk,
      tutorialStep: this.tutorialStep,
      player: {
        role: 'Civic Humanities Director',
        activeDesk: this.activeDesk,
        completedCount: this.completedTaskIds.size,
      },
    };
  }

  public startGame(): void {
    this.screen = 'playing';
    this.roundIndex = 0;
    this.publicTrust = 45;
    this.polarization = 55;
    this.voterReadiness = 10;
    this.completedTaskIds.clear();
    this.unlockedBriefs = [];
    this.seenConcepts.clear();
    this.activeDesk = null;
    this.tutorialStep = 0;
    this.pendingRoundBanner = null;
    this.emit('change', this.getSnapshot());
  }

  public resetToPlaying(): void {
    this.startGame();
    this.tutorialStep = -1; // On replay, skip intro tour automatically
    this.emit('change', this.getSnapshot());
  }

  public openDesk(desk: DeskId | null): void {
    if (this.screen !== 'playing') return;
    this.activeDesk = desk;
    if (desk === 'psych' && this.tutorialStep === TUTORIAL_STEPS.length - 1) {
      this.tutorialStep = -1;
    }
    this.emit('deskOpened', desk);
    this.emit('change', this.getSnapshot());
  }

  public advanceTutorial(): void {
    if (this.tutorialStep < 0) return;
    if (this.tutorialStep < TUTORIAL_STEPS.length - 1) {
      this.tutorialStep += 1;
    } else {
      this.tutorialStep = -1;
    }
    this.emit('change', this.getSnapshot());
  }

  public skipTutorial(): void {
    this.tutorialStep = -1;
    this.emit('change', this.getSnapshot());
  }

  public markConceptSeen(conceptId: string): void {
    this.seenConcepts.add(conceptId);
  }

  public isTaskCompleted(taskId: string): boolean {
    return this.completedTaskIds.has(taskId);
  }

  public getCurrentRound() {
    return ROUNDS[Math.min(this.roundIndex, ROUNDS.length - 1)];
  }

  public getTaskIdForDesk(desk: DeskId, roundIdx = this.roundIndex): string {
    const r = ROUNDS[Math.min(roundIdx, ROUNDS.length - 1)];
    return r[desk].id;
  }

  public completeTask(
    desk: DeskId,
    taskId: string,
    trustDelta: number,
    polarDelta: number,
    brief: PolicyBrief,
  ): boolean {
    if (this.completedTaskIds.has(taskId)) return false;

    this.completedTaskIds.add(taskId);
    this.publicTrust = Math.max(0, Math.min(100, this.publicTrust + trustDelta));
    this.polarization = Math.max(0, Math.min(100, this.polarization + polarDelta));

    const totalTasks = ROUNDS.length * 4;
    this.voterReadiness = Math.min(
      100,
      Math.round(10 + (this.completedTaskIds.size / totalTasks) * 90),
    );

    if (!this.unlockedBriefs.some((b) => b.id === brief.id)) {
      this.unlockedBriefs.push(brief);
    }

    this.emit('taskCompleted', { desk, trustDelta, polarDelta, brief });

    // Check if all 4 desks in the current round are completed
    const r = this.getCurrentRound();
    const roundDone =
      this.completedTaskIds.has(r.psych.id) &&
      this.completedTaskIds.has(r.media.id) &&
      this.completedTaskIds.has(r.ethics.id) &&
      this.completedTaskIds.has(r.ling.id);

    if (roundDone) {
      if (this.roundIndex < ROUNDS.length - 1) {
        this.roundIndex += 1;
        this.pendingRoundBanner = this.roundIndex;
        this.emit('roundAdvanced', this.roundIndex);
      } else {
        this.activeDesk = null;
        this.screen = 'gameover';
        this.emit('gameOver', this.getSnapshot());
      }
    }

    this.emit('change', this.getSnapshot());
    return true;
  }

  public dismissRoundBanner(): void {
    this.pendingRoundBanner = null;
    this.emit('change', this.getSnapshot());
  }

  public stepSim(seconds: number): void {
    this.elapsedSeconds += seconds;
  }
}
