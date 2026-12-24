import EventEmitter from 'eventemitter3';
import type { LandmarkId, RoundPhase, ScenarioConfig, SignalType } from './types';

export interface GameEvents {
  'scene:ready': () => void;
  'landmark:selected': (landmarkId: LandmarkId) => void;
  'landmark:hovered': (landmarkId: LandmarkId | null) => void;
  'signal:sent': (payload: { landmarkId: LandmarkId; type: SignalType; energyLeft: number }) => void;
  'round:resolved': (payload: {
    matched: boolean;
    playerLandmark: LandmarkId;
    partnerLandmark: LandmarkId;
    partnerThought: string;
    pointsEarned: number;
    totalScore: number;
    scenario: ScenarioConfig;
  }) => void;
  'phase:changed': (phase: RoundPhase) => void;
}

export const gameEvents = new EventEmitter<GameEvents>();
