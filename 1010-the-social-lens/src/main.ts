import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { loadState, saveState, deleteState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { CASE_ORDER, CASE_STUDIES } from './data/cases';
import { CaseId, Clue, ConceptId, SaveStateData } from './types';
import { SoundController } from './audio/SoundController';
import { LensScene } from './scenes/LensScene';
import { HudController } from './ui/HudController';

const SAVE_KEY = 'social_lens_save_v1';

function createDefaultSave(): SaveStateData {
  return {
    schemaVersion: 1,
    activeCase: 'housing',
    zoom: 0.12,
    tutorialStep: 0,
    tutorialDone: false,
    seenConcepts: [],
    cases: {
      housing: { discoveredClues: [], linked: false, chosenPolicyId: null, solved: false },
      education: { discoveredClues: [], linked: false, chosenPolicyId: null, solved: false },
      health: { discoveredClues: [], linked: false, chosenPolicyId: null, solved: false },
    },
    summitCompleted: false,
    summitScore: 0,
    metrics: {
      housing: 34,
      education: 38,
      health: 36,
      trust: 32,
    },
  };
}

function hydrateSave(raw: unknown): SaveStateData {
  const def = createDefaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Partial<SaveStateData>;
  const activeCase: CaseId =
    r.activeCase && CASE_ORDER.includes(r.activeCase) ? r.activeCase : def.activeCase;

  const cases = { ...def.cases };
  if (r.cases && typeof r.cases === 'object') {
    for (const id of CASE_ORDER) {
      const c = r.cases[id];
      if (c && typeof c === 'object') {
        cases[id] = {
          discoveredClues: Array.isArray(c.discoveredClues) ? [...c.discoveredClues] : [],
          linked: Boolean(c.linked),
          chosenPolicyId: typeof c.chosenPolicyId === 'string' ? c.chosenPolicyId : null,
          solved: Boolean(c.solved),
        };
      }
    }
  }

  const clampM = (v: unknown, fb: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fb;

  return {
    schemaVersion: 1,
    activeCase,
    zoom: typeof r.zoom === 'number' && Number.isFinite(r.zoom) ? Math.max(0, Math.min(1, r.zoom)) : def.zoom,
    tutorialStep:
      typeof r.tutorialStep === 'number' && Number.isFinite(r.tutorialStep) ? r.tutorialStep : def.tutorialStep,
    tutorialDone: Boolean(r.tutorialDone),
    seenConcepts: Array.isArray(r.seenConcepts) ? (r.seenConcepts as ConceptId[]) : [],
    cases,
    summitCompleted: Boolean(r.summitCompleted),
    summitScore: typeof r.summitScore === 'number' && Number.isFinite(r.summitScore) ? r.summitScore : 0,
    metrics: {
      housing: clampM(r.metrics?.housing, def.metrics.housing),
      education: clampM(r.metrics?.education, def.metrics.education),
      health: clampM(r.metrics?.health, def.metrics.health),
      trust: clampM(r.metrics?.trust, def.metrics.trust),
    },
  };
}

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const bus = new EventEmitter();
  const sound = new SoundController();
  void sound.preload();

  const hud = new HudController(bus, sound);

  const savedRaw = await loadState<SaveStateData | null>(SAVE_KEY, null);
  const hasMeaningfulSave = Boolean(
    savedRaw &&
      typeof savedRaw === 'object' &&
      (savedRaw.tutorialDone ||
        CASE_ORDER.some((id) => (savedRaw.cases?.[id]?.discoveredClues?.length ?? 0) > 0)),
  );

  let state: SaveStateData = hasMeaningfulSave ? hydrateSave(savedRaw) : createDefaultSave();
  let screen: 'title' | 'playing' | 'gameover' = 'title';
  let paused = false;

  const lensScene = new LensScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1d3240',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [lensScene],
  });

  // Pass bus into scene before create finishes
  lensScene.bus = bus;

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  const computeAverageScore = (): number => {
    const m = state.metrics;
    return Math.round((m.housing + m.education + m.health + m.trust) / 4);
  };

  const countSolvedCases = (): number => CASE_ORDER.filter((id) => state.cases[id].solved).length;
  const countTotalClues = (): number =>
    CASE_ORDER.reduce((acc, id) => acc + state.cases[id].discoveredClues.length, 0);

  const persistCheckpoint = (): void => {
    void saveState(SAVE_KEY, state);
  };

  const syncWindowHandle = (): void => {
    const z = state.zoom;
    const scaleMode = z < 0.4 ? 'micro' : z > 0.6 ? 'macro' : 'bridge';
    if (window.game) {
      window.game.state = {
        screen,
        score: computeAverageScore(),
        lives: 3,
        player: {
          activeCase: state.activeCase,
          zoom: Math.round(z * 100) / 100,
          scaleMode,
          solvedCases: countSolvedCases(),
          discoveredClues: countTotalClues(),
          tutorialStep: state.tutorialStep,
          summitCompleted: state.summitCompleted,
        },
      };
    }
  };

  const applyZoom = (z: number, playHum = true): void => {
    const clamped = Math.max(0, Math.min(1, z));
    state.zoom = clamped;
    lensScene.setTargetZoom(clamped);
    hud.syncZoomDisplay(clamped);
    hud.notifyZoomMovedInTutorial(clamped);
    if (playHum && screen === 'playing') {
      sound.pulseZoomHum(clamped);
    }
    // Trigger concept pop-ups naturally when player first enters Macro or Bridge scales after tutorial
    if (screen === 'playing' && state.tutorialDone) {
      if (clamped >= 0.72) {
        hud.maybeShowConceptPopup('public_issue');
      } else if (clamped >= 0.42 && clamped <= 0.58) {
        hud.maybeShowConceptPopup('sociological_imagination');
      }
    }
    syncWindowHandle();
  };

  const selectCase = (caseId: CaseId): void => {
    state.activeCase = caseId;
    lensScene.setCase(caseId, state.cases[caseId].discoveredClues);
    hud.updateState(state);
    persistCheckpoint();
    syncWindowHandle();
  };

  const enterGameplay = (reset: boolean): void => {
    if (reset) {
      state = createDefaultSave();
      void deleteState(SAVE_KEY);
    }
    screen = 'playing';
    lensScene.setTitleMode(false);
    lensScene.setCase(state.activeCase, state.cases[state.activeCase].discoveredClues);
    lensScene.setTargetZoom(state.zoom);
    hud.showGameplay(state);
    syncWindowHandle();
  };

  // Wire scene & HUD events
  bus.on('scene:ready', () => {
    lensScene.setTitleMode(true);
    hud.updateState(state);
    hud.enableStart(hasMeaningfulSave);
    syncWindowHandle();
  });

  bus.on('ui:startNew', () => enterGameplay(true));
  bus.on('ui:continueSaved', () => enterGameplay(false));

  bus.on('ui:zoomInput', (z: number) => applyZoom(z, true));
  bus.on('scene:zoomChanged', (z: number) => applyZoom(z, true));

  bus.on('ui:selectCase', (caseId: CaseId) => selectCase(caseId));

  bus.on('scene:clueClicked', (clue: Clue) => {
    const prog = state.cases[state.activeCase];
    const isNew = !prog.discoveredClues.includes(clue.id);
    if (isNew) {
      prog.discoveredClues.push(clue.id);
      lensScene.setDiscoveredClues(prog.discoveredClues);
      sound.playClue();
      persistCheckpoint();
    } else {
      sound.playClick();
    }
    hud.updateState(state);
    hud.showClueInspector(clue);

    if (state.tutorialDone) {
      if (clue.scale === 'micro') {
        hud.maybeShowConceptPopup('personal_trouble');
      } else {
        hud.maybeShowConceptPopup('public_issue');
      }
    }
    syncWindowHandle();
  });

  bus.on('ui:tutorialFinished', () => {
    persistCheckpoint();
    hud.maybeShowConceptPopup('sociological_imagination');
    syncWindowHandle();
  });

  bus.on('ui:conceptSeen', () => {
    persistCheckpoint();
  });

  bus.on('ui:caseLinked', (caseId: CaseId) => {
    state.cases[caseId].linked = true;
    persistCheckpoint();
    syncWindowHandle();
  });

  bus.on('ui:policyChosen', ({ caseId, policyId }: { caseId: CaseId; policyId: string }) => {
    const prog = state.cases[caseId];
    const caseData = CASE_STUDIES[caseId];
    const prevPol = caseData.policies.find((p) => p.id === prog.chosenPolicyId);
    const nextPol = caseData.policies.find((p) => p.id === policyId);
    if (!nextPol) return;

    // Subtract previous choice delta if player changes their policy
    if (prevPol) {
      state.metrics.housing -= prevPol.wellBeingDelta.housing;
      state.metrics.education -= prevPol.wellBeingDelta.education;
      state.metrics.health -= prevPol.wellBeingDelta.health;
      state.metrics.trust -= prevPol.wellBeingDelta.trust;
    }

    state.metrics.housing = Math.max(0, Math.min(100, state.metrics.housing + nextPol.wellBeingDelta.housing));
    state.metrics.education = Math.max(0, Math.min(100, state.metrics.education + nextPol.wellBeingDelta.education));
    state.metrics.health = Math.max(0, Math.min(100, state.metrics.health + nextPol.wellBeingDelta.health));
    state.metrics.trust = Math.max(0, Math.min(100, state.metrics.trust + nextPol.wellBeingDelta.trust));

    prog.chosenPolicyId = policyId;
    prog.solved = true;
    hud.updateState(state);
    persistCheckpoint();
    syncWindowHandle();
  });

  bus.on('ui:summitVote', (deltas: { housing: number; education: number; health: number; trust: number }) => {
    state.metrics.housing = Math.max(0, Math.min(100, state.metrics.housing + deltas.housing));
    state.metrics.education = Math.max(0, Math.min(100, state.metrics.education + deltas.education));
    state.metrics.health = Math.max(0, Math.min(100, state.metrics.health + deltas.health));
    state.metrics.trust = Math.max(0, Math.min(100, state.metrics.trust + deltas.trust));
    hud.updateState(state);
    syncWindowHandle();
  });

  bus.on('ui:summitCompleted', (summitScore: number) => {
    state.summitCompleted = true;
    state.summitScore = Math.max(state.summitScore, summitScore);
    hud.updateState(state);
    persistCheckpoint();
    syncWindowHandle();
  });

  // Keyboard shortcuts for desktop accessibility
  window.addEventListener('keydown', (ev) => {
    if (screen !== 'playing') return;
    if (ev.key === 'ArrowRight' || ev.key === '=' || ev.key === '+') {
      applyZoom(state.zoom + 0.08, true);
    } else if (ev.key === 'ArrowLeft' || ev.key === '-') {
      applyZoom(state.zoom - 0.08, true);
    } else if (ev.key === '1') {
      selectCase('housing');
    } else if (ev.key === '2') {
      selectCase('education');
    } else if (ev.key === '3') {
      selectCase('health');
    } else if (ev.key === 'Escape') {
      hud.closeModal();
      hud.closeInspector();
    }
  });

  // Optional hardware gamepad polling for smooth zoom lens control
  const pollGamepad = (): void => {
    if (screen === 'playing' && !paused && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (pad) {
        const axis = pad.axes[0] ?? 0;
        if (Math.abs(axis) > 0.22) {
          applyZoom(state.zoom + axis * 0.015, true);
        }
      }
    }
    window.requestAnimationFrame(pollGamepad);
  };
  window.requestAnimationFrame(pollGamepad);

  // Periodic & tab-close auto-save
  registerAutoSave(() => ({ [SAVE_KEY]: state }), { intervalMs: 12000 });

  // Expose deterministic window.game handle for pf-inspect / pf-playtest
  window.game = {
    state: {
      screen: 'title',
      score: computeAverageScore(),
      lives: 3,
      player: {
        activeCase: state.activeCase,
        zoom: state.zoom,
        scaleMode: 'micro',
        solvedCases: 0,
        discoveredClues: 0,
        tutorialStep: 0,
        summitCompleted: false,
      },
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        lensScene.stepSimulation(dt);
      }
      syncWindowHandle();
    },
    pause() {
      paused = true;
      game.scene.pause('LensScene');
    },
    resume() {
      paused = false;
      game.scene.resume('LensScene');
    },
    setZoom(value: number) {
      applyZoom(value, false);
    },
    selectCase(id: CaseId) {
      selectCase(id);
    },
    openPolicyMap() {
      hud.openPolicyMapModal();
    },
    openSummit() {
      hud.openSummitModal();
    },
  };

  syncWindowHandle();
}

void bootstrap();
