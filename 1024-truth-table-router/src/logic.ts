import {
  GateRuleId,
  LevelDef,
  NodeDef,
  NodeEvalState,
  TruthTableData,
  TruthTableRow,
  Wire,
} from './types';

/** Normalize spacing in symbolic expressions like "P -> Q" or "~Q" */
export function normalizeFormula(raw: string): string {
  return raw
    .trim()
    .replace(/\s*->\s*/g, ' -> ')
    .replace(/~\s+/g, '~')
    .replace(/\s+/g, ' ');
}

/** Parse a simple implication "A -> B" into [antecedent, consequent], or null */
export function parseImplication(formula: string): [string, string] | null {
  const norm = normalizeFormula(formula);
  const parts = norm.split(' -> ');
  if (parts.length !== 2) return null;
  return [parts[0].trim(), parts[1].trim()];
}

/** Negate a literal ("P" -> "~P", "~P" -> "P") */
export function negateLiteral(lit: string): string {
  const trimmed = normalizeFormula(lit);
  if (trimmed.startsWith('~')) {
    return trimmed.slice(1);
  }
  return `~${trimmed}`;
}

/** Evaluate a proposition ("P", "~Q", "P -> Q", "~Q -> ~P") under a truth assignment */
export function evaluateFormula(
  formula: string,
  assignment: Record<string, boolean>,
): boolean {
  const norm = normalizeFormula(formula);
  const impl = parseImplication(norm);
  if (impl) {
    const lhs = evaluateFormula(impl[0], assignment);
    const rhs = evaluateFormula(impl[1], assignment);
    return !lhs || rhs;
  }
  if (norm.startsWith('~')) {
    return !evaluateFormula(norm.slice(1), assignment);
  }
  return Boolean(assignment[norm]);
}

/** Evaluate a single inference gate given its connected input formulas */
export function evaluateGateRule(
  ruleId: GateRuleId,
  inputs: (string | null)[],
): { output: string | null; isFallacy: boolean } {
  const present = inputs.filter((x): x is string => Boolean(x)).map(normalizeFormula);

  if (ruleId === 'contrapositive') {
    if (present.length < 1) return { output: null, isFallacy: false };
    const impl = parseImplication(present[0]);
    if (!impl) return { output: null, isFallacy: false };
    const [a, b] = impl;
    return {
      output: `${negateLiteral(b)} -> ${negateLiteral(a)}`,
      isFallacy: false,
    };
  }

  // Binary rules require 1 implication and 1 literal (in either port order!)
  if (present.length < 2) return { output: null, isFallacy: false };

  let implPair: [string, string] | null = null;
  let literal: string | null = null;
  for (const f of present) {
    const parsed = parseImplication(f);
    if (parsed && !implPair) {
      implPair = parsed;
    } else if (!parsed && !literal) {
      literal = f;
    }
  }
  if (!implPair || !literal) return { output: null, isFallacy: false };

  const [ant, cons] = implPair;

  switch (ruleId) {
    case 'modus_ponens':
      // P -> Q and P  |=  Q
      if (literal === ant) {
        return { output: cons, isFallacy: false };
      }
      return { output: null, isFallacy: false };

    case 'modus_tollens':
      // P -> Q and ~Q  |=  ~P
      if (literal === negateLiteral(cons)) {
        return { output: negateLiteral(ant), isFallacy: false };
      }
      return { output: null, isFallacy: false };

    case 'affirming_consequent':
      // FALLACY: P -> Q and Q  |/=  P
      if (literal === cons) {
        return { output: ant, isFallacy: true };
      }
      return { output: null, isFallacy: false };

    case 'denying_antecedent':
      // FALLACY: P -> Q and ~P  |/=  ~Q
      if (literal === negateLiteral(ant)) {
        return { output: negateLiteral(cons), isFallacy: true };
      }
      return { output: null, isFallacy: false };
  }
}

export interface CircuitEvaluationResult {
  nodeStates: Record<string, NodeEvalState>;
  truthTable: TruthTableData;
  levelSolved: boolean;
  triggeredFallacy: {
    ruleId: GateRuleId;
    gateNodeId: string;
    conclusionFormula: string;
  } | null;
  trappedGateIds: string[];
  validValidatorIds: string[];
}

/**
 * Evaluate the entire circuit DAG (premises -> gates -> validators / traps)
 * and compute the live Truth-Table Validator state.
 */
export function evaluateCircuit(
  level: LevelDef,
  wires: Wire[],
): CircuitEvaluationResult {
  const nodeMap = new Map<string, NodeDef>();
  const nodeStates: Record<string, NodeEvalState> = {};

  for (const node of level.nodes) {
    nodeMap.set(node.id, node);
    nodeStates[node.id] = {
      outputFormula: node.kind === 'premise' ? normalizeFormula(node.formula) : null,
      status: node.kind === 'premise' ? 'active' : 'idle',
      inputFormulas: node.inputs.map(() => null),
    };
  }

  // Propagate up to 6 passes (supports multi-step chains like Level 4 and Level 6)
  for (let pass = 0; pass < 6; pass++) {
    for (const node of level.nodes) {
      if (node.kind === 'premise') continue;

      const state = nodeStates[node.id];
      const inputs: (string | null)[] = node.inputs.map(() => null);
      let incomingFallacyRule: GateRuleId | undefined;
      let incomingFromGateId: string | undefined;

      for (const w of wires) {
        if (w.toNodeId === node.id && w.toPortIdx >= 0 && w.toPortIdx < inputs.length) {
          const srcState = nodeStates[w.fromNodeId];
          if (srcState && srcState.outputFormula) {
            inputs[w.toPortIdx] = srcState.outputFormula;
            if (srcState.status === 'fallacy' && srcState.fallacyRule) {
              incomingFallacyRule = srcState.fallacyRule;
              incomingFromGateId = w.fromNodeId;
            }
          }
        }
      }

      state.inputFormulas = inputs;

      if (node.kind === 'gate' && node.ruleId) {
        const res = evaluateGateRule(node.ruleId, inputs);
        state.outputFormula = res.output;
        if (res.output) {
          if (res.isFallacy || incomingFallacyRule) {
            state.status = 'fallacy';
            state.fallacyRule = res.isFallacy ? node.ruleId : incomingFallacyRule;
          } else {
            state.status = 'valid';
            state.fallacyRule = undefined;
          }
        } else {
          state.status = 'idle';
          state.fallacyRule = undefined;
        }
      } else if (node.kind === 'validator') {
        const received = inputs[0];
        if (!received) {
          state.status = 'idle';
          state.outputFormula = null;
          state.fallacyRule = undefined;
        } else if (incomingFallacyRule) {
          state.status = 'fallacy';
          state.outputFormula = received;
          state.fallacyRule = incomingFallacyRule;
        } else if (
          node.expectedFormula &&
          normalizeFormula(received) === normalizeFormula(node.expectedFormula)
        ) {
          state.status = 'valid';
          state.outputFormula = received;
          state.fallacyRule = undefined;
        } else {
          state.status = 'active';
          state.outputFormula = received;
          state.fallacyRule = undefined;
        }
      } else if (node.kind === 'trap') {
        const received = inputs[0];
        if (received && incomingFallacyRule && incomingFromGateId) {
          state.status = 'trapped';
          state.outputFormula = received;
          state.fallacyRule = incomingFallacyRule;
        } else if (received) {
          state.status = 'active';
          state.outputFormula = received;
          state.fallacyRule = undefined;
        } else {
          state.status = 'idle';
          state.outputFormula = null;
          state.fallacyRule = undefined;
        }
      }
    }
  }

  // Gather trapped gates, valid validators, and any fallacy wired into a validator
  const trappedGateIds: string[] = [];
  const validValidatorIds: string[] = [];
  let triggeredFallacy: CircuitEvaluationResult['triggeredFallacy'] = null;
  const extraCols: string[] = [];

  // Show contrapositive output as an extra column in Level 4 when active
  for (const node of level.nodes) {
    const st = nodeStates[node.id];
    if (
      node.kind === 'gate' &&
      node.ruleId === 'contrapositive' &&
      st.outputFormula &&
      !extraCols.includes(st.outputFormula)
    ) {
      extraCols.push(st.outputFormula);
    }
  }

  for (const node of level.nodes) {
    const st = nodeStates[node.id];
    if (node.kind === 'validator') {
      if (st.status === 'valid') {
        validValidatorIds.push(node.id);
      } else if (st.status === 'fallacy' && st.fallacyRule && st.outputFormula) {
        // Find source gate
        const incomingWire = wires.find((w) => w.toNodeId === node.id);
        triggeredFallacy = {
          ruleId: st.fallacyRule,
          gateNodeId: incomingWire ? incomingWire.fromNodeId : node.id,
          conclusionFormula: st.outputFormula,
        };
      }
    } else if (node.kind === 'trap' && st.status === 'trapped') {
      for (const w of wires) {
        if (w.toNodeId === node.id) {
          const src = nodeStates[w.fromNodeId];
          if (src && src.status === 'fallacy' && !trappedGateIds.includes(w.fromNodeId)) {
            trappedGateIds.push(w.fromNodeId);
          }
        }
      }
    }
  }

  // Check if all required goals are satisfied
  const allValidatorsValid = level.goal.requiredValidators.every((id) =>
    validValidatorIds.includes(id),
  );
  const allFallaciesTrapped = level.goal.requiredTrappedGates.every((id) =>
    trappedGateIds.includes(id),
  );
  const levelSolved = allValidatorsValid && allFallaciesTrapped && !triggeredFallacy;

  // Build Truth Table
  const truthTable = buildTruthTable(
    level,
    extraCols,
    triggeredFallacy,
    allValidatorsValid && level.goal.requiredValidators.length > 0,
    levelSolved,
  );

  return {
    nodeStates,
    truthTable,
    levelSolved,
    triggeredFallacy,
    trappedGateIds,
    validValidatorIds,
  };
}

function buildTruthTable(
  level: LevelDef,
  extraCols: string[],
  triggeredFallacy: CircuitEvaluationResult['triggeredFallacy'],
  hasValidDeduction: boolean,
  levelSolved: boolean,
): TruthTableData {
  const vars = level.tableVars;
  const rowCount = 1 << vars.length;
  const rows: TruthTableRow[] = [];

  const activeConclusion = triggeredFallacy
    ? triggeredFallacy.conclusionFormula
    : level.tableConclusion;

  const premises = level.tablePremises.map(normalizeFormula);

  for (let i = 0; i < rowCount; i++) {
    const assignment: Record<string, boolean> = {};
    for (let v = 0; v < vars.length; v++) {
      // Standard truth table order: T, T ... down to F, F
      const bit = (i >> (vars.length - 1 - v)) & 1;
      assignment[vars[v]] = bit === 0;
    }

    const premiseValues = premises.map((p) => evaluateFormula(p, assignment));
    const extraValues = extraCols.map((c) => evaluateFormula(c, assignment));
    const conclusionValue = activeConclusion
      ? evaluateFormula(activeConclusion, assignment)
      : null;

    const allPremisesTrue = premiseValues.every(Boolean);
    const isCounterexample =
      Boolean(triggeredFallacy) && allPremisesTrue && conclusionValue === false;
    const isValidMatch =
      !triggeredFallacy &&
      (hasValidDeduction || levelSolved) &&
      allPremisesTrue &&
      conclusionValue === true;

    rows.push({
      assignment,
      premiseValues,
      extraValues,
      conclusionValue,
      allPremisesTrue,
      isValidMatch,
      isCounterexample,
    });
  }

  let status: TruthTableData['status'] = 'awaiting';
  if (triggeredFallacy) {
    status = 'invalid';
  } else if (levelSolved || hasValidDeduction) {
    status = 'valid';
  }

  return {
    vars,
    premises,
    extraCols,
    conclusionLabel: activeConclusion ? `∴ ${activeConclusion}` : '∴ ?',
    rows,
    status,
  };
}
