import type {
  Direction,
  LevelDef,
  PipeShape,
  PoweredEdge,
  SignalType,
  SimulationResult,
  TileState,
} from './types';

export const DIR_DX: Record<Direction, number> = { 0: 0, 1: 1, 2: 0, 3: -1 };
export const DIR_DY: Record<Direction, number> = { 0: -1, 1: 0, 2: 1, 3: 0 };

export function oppositeDir(d: Direction): Direction {
  return ((d + 2) % 4) as Direction;
}

const BASE_PIPE_PORTS: Record<PipeShape, Direction[]> = {
  straight: [1, 3],
  elbow: [0, 1],
  tee: [0, 1, 3],
  cross: [0, 1, 2, 3],
};

export function getTileOutputPorts(tile: TileState): Direction[] {
  if (tile.kind === 'origin' && tile.origin) {
    return tile.origin.outDirs;
  }
  if (tile.kind === 'coercion' && tile.coercion) {
    return tile.coercionActive ? tile.coercion.outDirs : [];
  }
  if (tile.kind === 'pipe' && tile.shape) {
    const base = BASE_PIPE_PORTS[tile.shape];
    return base.map((d) => ((d + tile.rotation) % 4) as Direction);
  }
  if (tile.kind === 'deliberation' && tile.deliberation) {
    const opt = tile.deliberation.options[tile.selectedOption];
    return [opt.outDir];
  }
  return [];
}

export function getTileInputPorts(tile: TileState): Direction[] {
  if (tile.kind === 'pipe' && tile.shape) {
    const base = BASE_PIPE_PORTS[tile.shape];
    return base.map((d) => ((d + tile.rotation) % 4) as Direction);
  }
  if (tile.kind === 'deliberation' && tile.deliberation) {
    return tile.deliberation.inputDirs;
  }
  if (tile.kind === 'outcome' && tile.outcome) {
    return tile.outcome.inputDirs;
  }
  return [];
}

export function getTileAllPorts(tile: TileState): Direction[] {
  const set = new Set<Direction>();
  for (const d of getTileInputPorts(tile)) set.add(d);
  for (const d of getTileOutputPorts(tile)) set.add(d);
  if (tile.kind === 'deliberation' && tile.deliberation) {
    for (const opt of tile.deliberation.options) set.add(opt.outDir);
  }
  return Array.from(set);
}

export function createGridFromLevel(level: LevelDef): TileState[][] {
  const grid: TileState[][] = [];
  for (let r = 0; r < level.rows; r++) {
    const row: TileState[] = [];
    for (let c = 0; c < level.cols; c++) {
      row.push({
        col: c,
        row: r,
        kind: 'empty',
        rotation: 0,
        visualAngle: 0,
        locked: false,
        coercionClamped: false,
        selectedOption: 0,
        coercionActive: false,
        signals: new Set<SignalType>(),
        powered: false,
        satisfied: false,
        pulsePhase: (c * 0.37 + r * 0.61) % 1,
      });
    }
    grid.push(row);
  }

  for (const def of level.tiles) {
    if (def.row < 0 || def.row >= level.rows || def.col < 0 || def.col >= level.cols) continue;
    const rot = ((def.initialRot ?? 0) % 4 + 4) % 4;
    const tile = grid[def.row][def.col];
    tile.kind = def.kind;
    tile.shape = def.shape;
    tile.rotation = rot;
    tile.visualAngle = (rot * Math.PI) / 2;
    tile.locked = Boolean(def.locked);
    tile.origin = def.origin;
    tile.deliberation = def.deliberation;
    tile.selectedOption = def.deliberation?.initialOption ?? 0;
    tile.outcome = def.outcome;
    tile.coercion = def.coercion;
    tile.coercionActive = Boolean(def.coercion?.initiallyActive);
    tile.tutorialStep = def.tutorialStep;
  }

  return grid;
}

export function evaluateCircuit(grid: TileState[][]): SimulationResult {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  // Reset computed state
  let totalActiveTiles = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = grid[r][c];
      t.signals.clear();
      t.powered = false;
      t.satisfied = false;
      if (t.kind !== 'empty') totalActiveTiles++;
    }
  }

  // BFS queue of (col, row, signal)
  const queue: Array<{ col: number; row: number; signal: SignalType }> = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = grid[r][c];
      if (t.kind === 'origin' && t.origin) {
        t.signals.add(t.origin.signal);
        t.powered = true;
        queue.push({ col: c, row: r, signal: t.origin.signal });
      } else if (t.kind === 'coercion' && t.coercion && t.coercionActive) {
        t.signals.add('coercion');
        t.powered = true;
        queue.push({ col: c, row: r, signal: 'coercion' });
      }
    }
  }

  const edgeMap = new Map<string, PoweredEdge>();

  while (queue.length > 0) {
    const item = queue.shift()!;
    const src = grid[item.row][item.col];
    const outPorts = getTileOutputPorts(src);

    for (const dir of outPorts) {
      const nc = item.col + DIR_DX[dir];
      const nr = item.row + DIR_DY[dir];
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;

      const dst = grid[nr][nc];
      if (dst.kind === 'empty') continue;

      const dstInputs = getTileInputPorts(dst);
      if (!dstInputs.includes(oppositeDir(dir))) continue;

      // Record directed energized edge for particle flow
      const edgeKey = `${item.col},${item.row}->${nc},${nr}`;
      let edge = edgeMap.get(edgeKey);
      if (!edge) {
        edge = { fromCol: item.col, fromRow: item.row, toCol: nc, toRow: nr, signals: [] };
        edgeMap.set(edgeKey, edge);
      }
      if (!edge.signals.includes(item.signal)) {
        edge.signals.push(item.signal);
      }

      if (!dst.signals.has(item.signal)) {
        dst.signals.add(item.signal);
        dst.powered = true;
        // Outcome tiles are sinks; pipes and deliberation gates propagate further
        if (dst.kind === 'pipe' || dst.kind === 'deliberation') {
          queue.push({ col: nc, row: nr, signal: item.signal });
        }
      }
    }
  }

  let poweredCount = 0;
  let goalTotal = 0;
  let goalMet = 0;
  let nonGoalTriggered: TileState | null = null;
  let coercionContaminatedGoal = false;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const t = grid[r][c];
      if (t.powered) poweredCount++;
      if (t.kind === 'outcome' && t.outcome) {
        const hasAllRequired = t.outcome.requiredSignals.every((sig) => t.signals.has(sig));
        const hasCoercion = t.signals.has('coercion');
        const blockedByCoercion = Boolean(t.outcome.forbidCoercion) && hasCoercion;
        if (t.outcome.isGoal) {
          goalTotal++;
          if (hasAllRequired && !blockedByCoercion) {
            t.satisfied = true;
            goalMet++;
          } else if (hasAllRequired && blockedByCoercion) {
            coercionContaminatedGoal = true;
          }
        } else {
          if (hasAllRequired) {
            t.satisfied = true;
            // Only flag as distractor feedback if it received non-coercion player signals
            // or if coercion is specifically mixed with player signals
            const hasPlayerSignal =
              t.signals.has('genetics') ||
              t.signals.has('environment') ||
              t.signals.has('habit') ||
              t.signals.has('reflection');
            if (hasPlayerSignal) {
              nonGoalTriggered = t;
            }
          }
        }
      }
    }
  }

  const completionRatio =
    totalActiveTiles > 0 ? Math.min(1, poweredCount / Math.max(1, totalActiveTiles - 1)) : 0;

  return {
    poweredCount,
    totalActiveTiles,
    completionRatio,
    goalSatisfied: goalTotal > 0 && goalMet === goalTotal,
    nonGoalTriggered,
    coercionContaminatedGoal,
    edges: Array.from(edgeMap.values()),
  };
}
