import type {
  BridgeEdge,
  CascadePacket,
  ClusterDef,
  GraphMetrics,
  LevelDef,
  NodeDef,
} from './types';

const ISOLATED_PENALTY = 6.5;

interface WeightedNeighbor {
  to: string;
  weight: number;
  isBridge: boolean;
}

export function buildAdjacency(
  level: LevelDef,
  bridges: BridgeEdge[],
  bulletinNodeIds: Set<string>,
): Map<string, WeightedNeighbor[]> {
  const adj = new Map<string, WeightedNeighbor[]>();
  for (const node of level.nodes) {
    adj.set(node.id, []);
  }
  for (const e of level.strongEdges) {
    const w = bulletinNodeIds.has(e.from) || bulletinNodeIds.has(e.to) ? 0.8 : 1.0;
    adj.get(e.from)?.push({ to: e.to, weight: w, isBridge: false });
    adj.get(e.to)?.push({ to: e.from, weight: w, isBridge: false });
  }
  for (const b of bridges) {
    // Warm introductions & civic bulletin bridges flow faster (shorter effective hop)
    let w = b.isWarmIntro ? 0.78 : 1.0;
    if (bulletinNodeIds.has(b.from) || bulletinNodeIds.has(b.to)) {
      w = Math.min(w, 0.72);
    }
    adj.get(b.from)?.push({ to: b.to, weight: w, isBridge: true });
    adj.get(b.to)?.push({ to: b.from, weight: w, isBridge: true });
  }
  return adj;
}

/**
 * Simple Dijkstra for small graphs (<= 25 nodes) returning shortest distances from startId.
 */
function shortestPathsFrom(
  startId: string,
  adj: Map<string, WeightedNeighbor[]>,
): Map<string, number> {
  const dist = new Map<string, number>();
  const visited = new Set<string>();
  dist.set(startId, 0);

  while (true) {
    let bestId: string | null = null;
    let bestD = Infinity;
    for (const [id, d] of dist) {
      if (!visited.has(id) && d < bestD) {
        bestD = d;
        bestId = id;
      }
    }
    if (bestId === null) break;
    visited.add(bestId);
    const neighbors = adj.get(bestId) ?? [];
    for (const nb of neighbors) {
      const nd = bestD + nb.weight;
      const cur = dist.get(nb.to);
      if (cur === undefined || nd < cur) {
        dist.set(nb.to, nd);
      }
    }
  }

  return dist;
}

export function computeGraphMetrics(
  level: LevelDef,
  bridges: BridgeEdge[],
  bulletinNodeIds: Set<string>,
  initialDistanceOverride?: number,
): GraphMetrics {
  const adj = buildAdjacency(level, bridges, bulletinNodeIds);
  const nodes = level.nodes;
  const n = nodes.length;

  let sumDist = 0;
  let totalPairs = 0;
  let isolatedPairs = 0;

  const allDists = new Map<string, Map<string, number>>();
  for (const node of nodes) {
    allDists.set(node.id, shortestPathsFrom(node.id, adj));
  }

  for (let i = 0; i < n; i++) {
    const dMap = allDists.get(nodes[i].id)!;
    for (let j = i + 1; j < n; j++) {
      totalPairs++;
      const d = dMap.get(nodes[j].id);
      if (d === undefined) {
        sumDist += ISOLATED_PENALTY;
        isolatedPairs++;
      } else {
        sumDist += d;
      }
    }
  }

  const avgDistance = totalPairs > 0 ? sumDist / totalPairs : 0;

  // Compute opportunity reach
  const nodeOpportunities = new Map<string, Set<string>>();
  for (const node of nodes) {
    nodeOpportunities.set(node.id, new Set<string>());
  }

  let reachedCount = 0;
  const totalOpportunitySlots = nodes.length * level.opportunities.length;

  for (const opp of level.opportunities) {
    const dMap = allDists.get(opp.sourceNodeId);
    if (!dMap) continue;
    for (const [nodeId] of dMap) {
      nodeOpportunities.get(nodeId)?.add(opp.id);
      reachedCount++;
    }
  }

  const opportunityReachPct =
    totalOpportunitySlots > 0
      ? Math.round((reachedCount / totalOpportunitySlots) * 100)
      : 100;

  // Connected clusters count (largest connected component of clusters)
  const clusterIds = new Set(level.clusters.map((c) => c.id));
  let maxClusterReach = 1;
  for (const node of nodes) {
    const dMap = allDists.get(node.id)!;
    const seenClusters = new Set<string>();
    for (const [id] of dMap) {
      const nd = nodes.find((x) => x.id === id);
      if (nd) seenClusters.add(nd.clusterId);
    }
    if (seenClusters.size > maxClusterReach) {
      maxClusterReach = seenClusters.size;
    }
  }

  const initialDistance = initialDistanceOverride ?? avgDistance;

  return {
    avgDistance,
    initialDistance,
    distanceDelta: initialDistance - avgDistance,
    opportunityReachPct,
    reachedCount,
    totalOpportunitySlots,
    nodeOpportunities,
    isolatedPairs,
    totalPairs,
    connectedClusters: maxClusterReach,
    totalClusters: clusterIds.size,
  };
}

export interface BridgeValidationResult {
  valid: boolean;
  reason?: 'same_node' | 'same_cluster' | 'duplicate' | 'budget' | 'echo_chamber';
  isWarmIntro: boolean;
  viaInterview: boolean;
  blockedCluster?: ClusterDef;
  blockedNode?: NodeDef;
}

export function validateBridge(
  level: LevelDef,
  fromNode: NodeDef,
  toNode: NodeDef,
  bridges: BridgeEdge[],
  clearedClusters: Set<string>,
  interviewedNodes: Set<string>,
  warmIntroActive: boolean,
): BridgeValidationResult {
  if (fromNode.id === toNode.id) {
    return { valid: false, reason: 'same_node', isWarmIntro: false, viaInterview: false };
  }
  if (fromNode.clusterId === toNode.clusterId) {
    return { valid: false, reason: 'same_cluster', isWarmIntro: false, viaInterview: false };
  }
  const exists = bridges.some(
    (b) =>
      (b.from === fromNode.id && b.to === toNode.id) ||
      (b.from === toNode.id && b.to === fromNode.id),
  );
  if (exists) {
    return { valid: false, reason: 'duplicate', isWarmIntro: false, viaInterview: false };
  }
  if (bridges.length >= level.bridgeBudget) {
    return { valid: false, reason: 'budget', isWarmIntro: false, viaInterview: false };
  }

  const sharedHobby = fromNode.hobby === toNode.hobby;
  const canUseWarmIntro =
    level.unlockedTools.includes('warm_intro') && sharedHobby;
  const isWarmIntro = canUseWarmIntro && (warmIntroActive || sharedHobby);

  const fromCluster = level.clusters.find((c) => c.id === fromNode.clusterId)!;
  const toCluster = level.clusters.find((c) => c.id === toNode.clusterId)!;

  const fromResistant =
    Boolean(fromCluster.resistant) &&
    !clearedClusters.has(fromCluster.id) &&
    !interviewedNodes.has(fromNode.id);
  const toResistant =
    Boolean(toCluster.resistant) &&
    !clearedClusters.has(toCluster.id) &&
    !interviewedNodes.has(toNode.id);

  const viaInterview =
    (Boolean(fromCluster.resistant) && interviewedNodes.has(fromNode.id)) ||
    (Boolean(toCluster.resistant) && interviewedNodes.has(toNode.id));

  if ((fromResistant || toResistant) && !isWarmIntro) {
    return {
      valid: false,
      reason: 'echo_chamber',
      isWarmIntro: false,
      viaInterview: false,
      blockedCluster: toResistant ? toCluster : fromCluster,
      blockedNode: toResistant ? toNode : fromNode,
    };
  }

  return {
    valid: true,
    isWarmIntro,
    viaInterview,
  };
}

let packetIdSeq = 1;

/**
 * Generates animated Opportunity Cascade packets traveling across a newly wired bridge
 * and rippling outward through newly reached clusters.
 */
export function buildCascadePackets(
  level: LevelDef,
  newBridge: BridgeEdge,
  bridges: BridgeEdge[],
  bulletinNodeIds: Set<string>,
  prevMetrics: GraphMetrics,
  nextMetrics: GraphMetrics,
): CascadePacket[] {
  const packets: CascadePacket[] = [];
  const adj = buildAdjacency(level, bridges, bulletinNodeIds);

  for (const opp of level.opportunities) {
    // Check which endpoint already had this opportunity and which endpoint gained it
    const fromHad = prevMetrics.nodeOpportunities.get(newBridge.from)?.has(opp.id) ?? false;
    const toHad = prevMetrics.nodeOpportunities.get(newBridge.to)?.has(opp.id) ?? false;
    const fromHas = nextMetrics.nodeOpportunities.get(newBridge.from)?.has(opp.id) ?? false;
    const toHas = nextMetrics.nodeOpportunities.get(newBridge.to)?.has(opp.id) ?? false;

    let bridgeStart: string | null = null;
    let bridgeEnd: string | null = null;

    if (fromHad && !toHad && toHas) {
      bridgeStart = newBridge.from;
      bridgeEnd = newBridge.to;
    } else if (toHad && !fromHad && fromHas) {
      bridgeStart = newBridge.to;
      bridgeEnd = newBridge.from;
    }

    if (!bridgeStart || !bridgeEnd) continue;

    // Primary bridge packet (2 pulses for richness)
    packets.push({
      id: packetIdSeq++,
      fromNodeId: bridgeStart,
      toNodeId: bridgeEnd,
      color: opp.color,
      oppId: opp.id,
      progress: 0,
      speed: 1.55,
      delay: 0,
      isBridge: true,
    });
    packets.push({
      id: packetIdSeq++,
      fromNodeId: bridgeStart,
      toNodeId: bridgeEnd,
      color: opp.color,
      oppId: opp.id,
      progress: 0,
      speed: 1.55,
      delay: 0.14,
      isBridge: true,
    });

    // BFS outward from bridgeEnd to all newly reached nodes
    const visited = new Set<string>([bridgeStart, bridgeEnd]);
    const queue: Array<{ nodeId: string; depth: number }> = [{ nodeId: bridgeEnd, depth: 1 }];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const neighbors = adj.get(cur.nodeId) ?? [];
      for (const nb of neighbors) {
        if (visited.has(nb.to)) continue;
        const alreadyHad = prevMetrics.nodeOpportunities.get(nb.to)?.has(opp.id) ?? false;
        if (alreadyHad) continue;
        visited.add(nb.to);
        packets.push({
          id: packetIdSeq++,
          fromNodeId: cur.nodeId,
          toNodeId: nb.to,
          color: opp.color,
          oppId: opp.id,
          progress: 0,
          speed: 2.1,
          delay: 0.48 + (cur.depth - 1) * 0.24,
          isBridge: nb.isBridge,
        });
        queue.push({ nodeId: nb.to, depth: cur.depth + 1 });
      }
    }
  }

  return packets;
}
