import EventEmitter from 'eventemitter3';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import {
  AESTHETIC_LENSES,
  ARTWORKS,
  ROOMS,
  getArtworkById,
  getCuratorRank,
} from './data/content';
import type {
  AestheticLensId,
  ConceptPopupId,
  DialogueChoiceDef,
  ExhibitSlotState,
  GameScreenState,
  RoomConfig,
  SavedProfile,
  TutorialStep,
} from './types';

const DEFAULT_PROFILE: SavedProfile = {
  schemaVersion: 1,
  highScore: 0,
  bestSpark: 0,
  bestRank: '',
  roomsCompleted: 0,
};

export interface CritiqueResolution {
  slotId: string;
  choice: DialogueChoiceDef;
  matchedLens: boolean;
  strongArtworkLens: boolean;
  reputationEarned: number;
  sparkEarned: number;
}

export class GalleryGameState extends EventEmitter {
  screen: 'title' | 'playing' | 'gameover' = 'title';
  roomIndex = 0;
  score = 0;
  spark = 0;
  lives = 3;
  tutorialStep: TutorialStep = 'select_slot';
  activeModal: string | null = null;
  slots: ExhibitSlotState[] = [];
  usedArtworkIdsAcrossRun = new Set<string>();
  seenConcepts = new Set<ConceptPopupId>();
  profile: SavedProfile = { ...DEFAULT_PROFILE };
  playerPos = { x: 640, y: 480 };
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor() {
    super();
    this.initRoomSlots(0);
  }

  async hydrateProfile(): Promise<void> {
    try {
      const raw = await loadState<Partial<SavedProfile>>('museum_profile', DEFAULT_PROFILE);
      if (raw && typeof raw === 'object') {
        this.profile = {
          schemaVersion: 1,
          highScore: Number.isFinite(raw.highScore) ? Number(raw.highScore) : 0,
          bestSpark: Number.isFinite(raw.bestSpark) ? Number(raw.bestSpark) : 0,
          bestRank: typeof raw.bestRank === 'string' ? raw.bestRank : '',
          roomsCompleted: Number.isFinite(raw.roomsCompleted) ? Number(raw.roomsCompleted) : 0,
        };
      }
    } catch {
      this.profile = { ...DEFAULT_PROFILE };
    }
    this.emit('stateChanged');
  }

  enableAutoSave(): void {
    if (this.unsubscribeAutoSave) return;
    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        museum_profile: this.buildUpdatedProfile(),
      }),
      { intervalMs: 15000 },
    );
  }

  private buildUpdatedProfile(): SavedProfile {
    const rank = getCuratorRank(Math.max(this.profile.highScore, this.score)).title;
    return {
      schemaVersion: 1,
      highScore: Math.max(this.profile.highScore, this.score),
      bestSpark: Math.max(this.profile.bestSpark, this.spark),
      bestRank: this.score >= this.profile.highScore && this.score > 0 ? rank : this.profile.bestRank,
      roomsCompleted: this.profile.roomsCompleted,
    };
  }

  async persistCheckpoint(): Promise<void> {
    this.profile = this.buildUpdatedProfile();
    try {
      await saveState('museum_profile', this.profile);
    } catch {
      // ignore storage errors in restricted environments
    }
  }

  get currentRoom(): RoomConfig {
    return ROOMS[Math.min(this.roomIndex, ROOMS.length - 1)];
  }

  initRoomSlots(roomIndex: number): void {
    this.roomIndex = roomIndex;
    const room = this.currentRoom;
    this.slots = room.slots.map((s) => ({
      slotId: s.id,
      artworkId: null,
      lensId: null,
      plaqueText: null,
      visitorArrived: false,
      critiqueAnswered: false,
      visitorQuoteEarned: null,
      lastReputationEarned: 0,
    }));
  }

  startNewRun(): void {
    this.screen = 'playing';
    this.score = 0;
    this.spark = 0;
    this.lives = 3;
    this.usedArtworkIdsAcrossRun.clear();
    this.seenConcepts.clear();
    this.tutorialStep = 'select_slot';
    this.activeModal = null;
    this.initRoomSlots(0);
    this.enableAutoSave();
    this.emit('roomChanged', 0);
    this.emit('stateChanged');
    this.triggerConceptOnce('intro_welcome');
  }

  advanceToNextRoom(): void {
    if (this.roomIndex + 1 < ROOMS.length) {
      this.profile.roomsCompleted = Math.max(this.profile.roomsCompleted, this.roomIndex + 1);
      this.initRoomSlots(this.roomIndex + 1);
      this.tutorialStep = 'done';
      this.activeModal = null;
      this.emit('roomChanged', this.roomIndex);
      this.emit('stateChanged');
      void this.persistCheckpoint();
      this.triggerConceptOnce('concept_plaque');
    } else {
      this.profile.roomsCompleted = Math.max(this.profile.roomsCompleted, ROOMS.length);
      this.screen = 'gameover';
      this.emit('stateChanged');
      this.emit('exhibitionFinished');
      void this.persistCheckpoint();
    }
  }

  triggerConceptOnce(id: ConceptPopupId): boolean {
    if (this.seenConcepts.has(id)) return false;
    this.seenConcepts.add(id);
    this.activeModal = `concept:${id}`;
    this.emit('showConcept', id);
    this.emit('stateChanged');
    return true;
  }

  getSlot(slotId: string): ExhibitSlotState | undefined {
    return this.slots.find((s) => s.slotId === slotId);
  }

  getSlotIndex(slotId: string): number {
    return this.slots.findIndex((s) => s.slotId === slotId);
  }

  getDistinctLensesInRoom(): AestheticLensId[] {
    const set = new Set<AestheticLensId>();
    for (const s of this.slots) {
      if (s.lensId) set.add(s.lensId);
    }
    return Array.from(set);
  }

  getCuratedCount(): number {
    return this.slots.filter((s) => s.artworkId !== null).length;
  }

  getAnsweredCount(): number {
    return this.slots.filter((s) => s.critiqueAnswered).length;
  }

  isRoomComplete(): boolean {
    return this.slots.length > 0 && this.slots.every((s) => s.artworkId !== null && s.critiqueAnswered);
  }

  curateSlot(
    slotId: string,
    artworkId: string,
    lensId: AestheticLensId,
    plaqueText: string | null,
  ): boolean {
    const slot = this.getSlot(slotId);
    const artwork = getArtworkById(artworkId);
    if (!slot || !artwork) return false;

    if (slot.artworkId && slot.artworkId !== artworkId) {
      this.usedArtworkIdsAcrossRun.delete(slot.artworkId);
    }

    slot.artworkId = artworkId;
    slot.lensId = lensId;
    slot.plaqueText = plaqueText || artwork.plaqueOptions[0];
    slot.visitorArrived = false;
    slot.critiqueAnswered = false;
    this.usedArtworkIdsAcrossRun.add(artworkId);

    // Base placement reward
    const strongFit = artwork.strongLenses.includes(lensId);
    this.score += strongFit ? 50 : 30;
    this.spark += strongFit ? 15 : 10;

    if (this.tutorialStep === 'select_slot' || this.tutorialStep === 'curate_first') {
      this.tutorialStep = 'answer_visitor';
    }

    this.emit('slotCurated', { slotId, artworkId, lensId, strongFit });
    this.emit('stateChanged');
    return true;
  }

  markVisitorArrived(slotId: string): void {
    const slot = this.getSlot(slotId);
    if (!slot || slot.visitorArrived) return;
    slot.visitorArrived = true;
    this.emit('visitorArrived', slotId);
    this.emit('stateChanged');

    if (this.roomIndex === 0 && this.getAnsweredCount() === 0) {
      this.triggerConceptOnce('concept_critique');
    }
  }

  resolveCritique(slotId: string, choiceId: string): CritiqueResolution | null {
    const slot = this.getSlot(slotId);
    if (!slot || !slot.artworkId || !slot.lensId) return null;
    const artwork = getArtworkById(slot.artworkId);
    if (!artwork) return null;
    const choice = artwork.critique.choices.find((c) => c.id === choiceId);
    if (!choice) return null;

    const matchedLens = choice.lensId === slot.lensId;
    const strongArtworkLens =
      choice.lensId !== 'weak' && artwork.strongLenses.includes(choice.lensId);

    let rep = choice.reputationBase;
    let spk = choice.sparkBase;
    if (matchedLens) {
      rep += 45;
      spk += 15;
    }
    if (strongArtworkLens) {
      rep += 20;
      spk += 5;
    }

    if (!slot.critiqueAnswered) {
      this.score += rep;
      this.spark += spk;
      slot.critiqueAnswered = true;
      slot.visitorQuoteEarned = choice.visitorReply;
      slot.lastReputationEarned = rep;
    }

    if (this.tutorialStep === 'answer_visitor') {
      this.tutorialStep = this.isRoomComplete() ? 'done' : 'finish_room';
    } else if (this.isRoomComplete()) {
      this.tutorialStep = 'done';
    }

    const result: CritiqueResolution = {
      slotId,
      choice,
      matchedLens,
      strongArtworkLens,
      reputationEarned: rep,
      sparkEarned: spk,
    };

    this.emit('critiqueResolved', result);
    this.emit('stateChanged');

    if (this.isRoomComplete()) {
      // Room balance bonus!
      const distinctCount = this.getDistinctLensesInRoom().length;
      const meetsBalance = distinctCount >= this.currentRoom.minDistinctLenses;
      if (meetsBalance) {
        this.score += 100;
        this.spark += 30;
      }
      void this.persistCheckpoint();
      this.emit('roomCompleted', {
        room: this.currentRoom,
        distinctLenses: distinctCount,
        meetsBalance,
      });
    }

    return result;
  }

  getAvailableArtworksForSlot(slotId: string): { artwork: typeof ARTWORKS[number]; usedElsewhere: boolean }[] {
    const slot = this.getSlot(slotId);
    const roomSlotCfg = this.currentRoom.slots.find((s) => s.id === slotId);
    const displayType = roomSlotCfg?.displayType;

    // Sort matching displayType first, then others so player always has choices
    const sorted = [...ARTWORKS].sort((a, b) => {
      const aMatch = a.displayType === displayType ? 0 : 1;
      const bMatch = b.displayType === displayType ? 0 : 1;
      return aMatch - bMatch;
    });

    return sorted.map((artwork) => {
      const usedElsewhere =
        this.usedArtworkIdsAcrossRun.has(artwork.id) && slot?.artworkId !== artwork.id;
      return { artwork, usedElsewhere };
    });
  }

  getGuideInstruction(): { badge: string; text: string } {
    const waitingVisitor = this.slots.find((s) => s.artworkId && s.visitorArrived && !s.critiqueAnswered);
    const approachingVisitor = this.slots.find((s) => s.artworkId && !s.visitorArrived && !s.critiqueAnswered);
    const emptySlot = this.slots.find((s) => !s.artworkId);

    if (this.roomIndex === 0) {
      if (this.tutorialStep === 'select_slot' && emptySlot) {
        return {
          badge: 'Step 1 of 3',
          text: 'Tap a glowing gallery frame or marble pedestal to place your first artwork.',
        };
      }
      if (waitingVisitor) {
        return {
          badge: 'Step 2 of 3',
          text: 'A museum visitor has a question! Tap their "?" bubble to defend your exhibit.',
        };
      }
      if (approachingVisitor) {
        return {
          badge: 'Step 2 of 3',
          text: 'A museum visitor is strolling over to inspect your new exhibit...',
        };
      }
      if (emptySlot) {
        return {
          badge: 'Step 3 of 3',
          text: `Curate the remaining exhibits (${this.getCuratedCount()}/${this.slots.length}) and answer each visitor!`,
        };
      }
    }

    if (waitingVisitor) {
      return {
        badge: 'Visitor Critique',
        text: 'Tap the visitor with the "?" bubble to discuss your aesthetic lens!',
      };
    }

    if (emptySlot) {
      const distinct = this.getDistinctLensesInRoom().length;
      const goal = this.currentRoom.minDistinctLenses;
      return {
        badge: this.currentRoom.requirePlaque ? 'Room 2 Goal' : 'Curator Goal',
        text: `Place artworks in open stations (${this.getCuratedCount()}/${this.slots.length}). Distinct lenses used: ${distinct}/${goal}.`,
      };
    }

    return {
      badge: 'Exhibition Ready',
      text: 'All exhibits curated and defended! Review your gallery results.',
    };
  }

  getSnapshot(): GameScreenState {
    return {
      screen: this.screen,
      roomIndex: this.roomIndex,
      score: this.score,
      spark: this.spark,
      lives: this.lives,
      curatedCount: this.getCuratedCount(),
      answeredCount: this.getAnsweredCount(),
      totalSlots: this.slots.length,
      tutorialStep: this.tutorialStep,
      activeModal: this.activeModal,
      player: { x: Math.round(this.playerPos.x), y: Math.round(this.playerPos.y) },
    };
  }

  getLensSummary(lensId: AestheticLensId) {
    return AESTHETIC_LENSES[lensId];
  }
}
