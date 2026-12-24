import EventEmitter from 'eventemitter3';
import { MissionDef, MorphemeTileDef } from './types';

export interface GameEvents {
  'ui:startGame': () => void;
  'ui:selectMission': (missionIndex: number) => void;
  'ui:retryMission': () => void;
  'ui:nextMission': () => void;
  'ui:requestHint': () => void;
  'ui:toggleMute': () => void;
  'ui:wizardClosed': () => void;

  'scene:ready': () => void;
  'scene:missionLoaded': (payload: {
    mission: MissionDef;
    movesLeft: number;
    placed: (MorphemeTileDef | null)[];
    tutorialPrompt: string | null;
  }) => void;
  'scene:chainUpdated': (payload: {
    mission: MissionDef;
    movesLeft: number;
    placed: (MorphemeTileDef | null)[];
    tutorialPrompt: string | null;
  }) => void;
  'scene:feedback': (payload: { message: string; kind: 'info' | 'good' | 'warn' }) => void;
  'scene:missionComplete': (payload: {
    mission: MissionDef;
    combinedSurface: string;
    glossString: string;
    rewardLP: number;
    bonusLP: number;
    isFirstClear: boolean;
    hasNext: boolean;
  }) => void;
  'scene:outOfMoves': (payload: { mission: MissionDef }) => void;
  'state:changed': () => void;
}

export const gameBus = new EventEmitter<GameEvents>();
