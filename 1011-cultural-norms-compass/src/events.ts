import EventEmitter from 'eventemitter3';
import type {
  ConceptPopupData,
  HudSnapshot,
  NormCategory,
  RewindNoticeData,
  TravelerScenarioData,
} from './types';

export interface GameEvents {
  'hud:update': (snapshot: HudSnapshot) => void;
  'modal:concept': (concept: ConceptPopupData) => void;
  'modal:rewind': (notice: RewindNoticeData) => void;
  'modal:scenario': (scenario: TravelerScenarioData) => void;
  'modal:victory': (snapshot: HudSnapshot) => void;
  'ui:start': () => void;
  'ui:restart': () => void;
  'ui:dismiss-concept': () => void;
  'ui:dismiss-rewind': () => void;
  'ui:scenario-complete': (scenarioId: string, stampTitle: string) => void;
  'ui:toggle-journal': (open: boolean) => void;
  'ui:toggle-mute': () => void;
  'ui:sort-shortcut': (category: NormCategory) => void;
  'audio:mute-changed': (muted: boolean) => void;
}

export const gameEvents = new EventEmitter<GameEvents>();
