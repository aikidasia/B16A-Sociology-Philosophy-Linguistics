import EventEmitter from 'eventemitter3';
import type { GameStateSnapshot } from './types';

export interface PulseFxPayload {
  x?: number;
  y?: number;
  color?: number;
}

export interface FlashFxPayload {
  color?: number;
  alpha?: number;
}

export interface GameEvents {
  'state:changed': (state: GameStateSnapshot) => void;
  'fx:pulse': (payload: PulseFxPayload) => void;
  'fx:flash': (payload: FlashFxPayload) => void;
  'fx:celebrate': () => void;
  'ui:toast': (message: string) => void;
  'pointer:lens': (pos: { x: number; y: number }) => void;
}

export const bus = new EventEmitter<GameEvents>();
