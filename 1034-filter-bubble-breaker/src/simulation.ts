import { CONCEPTS, DAY_SCENARIOS } from './data';
import { DayScenario, FeedChannel, FeedPost, PostTone, SimState } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialState(bestScore = 0): SimState {
  const day1 = DAY_SCENARIOS[0];
  return {
    screen: 'title',
    paused: false,
    day: 1,
    dayElapsed: 0,
    dayDuration: day1.durationSeconds,
    score: 0,
    bestScore,
    won: false,
    failReason: '',

    // Start slightly Watch-Time heavy so player immediately sees why tuning matters
    weights: {
      watchTime: 68,
      credibility: 38,
      diversity: 32,
    },

    polarization: 42,
    trust: 58,
    feedGrowth: 0,
    unrest: 10,
    growthBlocked: false,

    fulcrumTilt: -0.35,
    glitchIntensity: 0,

    echoPosts: [],
    commonsPosts: [],
    nextPostId: 1,
    postSpawnTimer: 0.6,

    spotlightActive: false,
    spotlightCase: null,
    spotlightCooldown: 8,
    daySpotlightShown: false,
    surgeTriggered: false,
    factChecksResolved: 0,

    tools: {
      audit: { unlocked: false, cooldown: 0, maxCooldown: 14 },
      bridge: { unlocked: false, cooldown: 0, maxCooldown: 16 },
      report: { unlocked: false, cooldown: 0, maxCooldown: 18 },
    },
    transparencyShield: 0,

    tutorialActive: false,
    tutorialStep: 0,
    seenConcepts: [],
    pendingConcept: null,
    daySummaryPending: false,
  };
}

export function getCurrentScenario(state: SimState): DayScenario {
  return DAY_SCENARIOS[clamp(state.day - 1, 0, DAY_SCENARIOS.length - 1)];
}

export function startNewRun(state: SimState, skipTutorial: boolean): void {
  const best = state.bestScore;
  const fresh = createInitialState(best);
  Object.assign(state, fresh);
  state.screen = 'playing';
  state.tutorialActive = !skipTutorial;
  state.tutorialStep = 0;

  // Seed 2 initial posts in each feed so the console feels alive immediately
  spawnPost(state, 'echo', 'outrage');
  spawnPost(state, 'commons', 'mixed');
}

export function queueConceptIfUnseen(state: SimState, conceptId: string): boolean {
  if (state.seenConcepts.includes(conceptId)) return false;
  const entry = CONCEPTS[conceptId];
  if (!entry) return false;
  state.seenConcepts.push(conceptId);
  state.pendingConcept = entry;
  return true;
}

export function spawnPost(
  state: SimState,
  channel: FeedChannel,
  forcedTone?: PostTone,
  customText?: string,
  customAuthor?: string
): FeedPost {
  const scenario = getCurrentScenario(state);
  let tone: PostTone = forcedTone ?? 'mixed';

  if (!forcedTone) {
    // Determine tone based on live polarization, credibility, diversity, and channel
    const outrageChance =
      channel === 'echo'
        ? clamp((state.polarization - 18) / 80 + (state.weights.watchTime - state.weights.diversity) / 140, 0.08, 0.88)
        : clamp((state.polarization - 42) / 90, 0.03, 0.55);

    const constructiveChance =
      channel === 'commons'
        ? clamp((state.weights.credibility + state.weights.diversity) / 170, 0.2, 0.85)
        : clamp((state.weights.diversity - 35) / 95, 0.05, 0.65);

    const r = ((state.nextPostId * 37 + Math.floor(state.dayElapsed * 13)) % 100) / 100;
    if (r < outrageChance) {
      tone = 'outrage';
    } else if (r < outrageChance + constructiveChance) {
      tone = 'constructive';
    } else {
      tone = 'mixed';
    }
  }

  const pool =
    tone === 'outrage'
      ? scenario.outragePosts
      : tone === 'constructive' || tone === 'factcheck'
      ? scenario.constructivePosts
      : scenario.mixedPosts;

  const picked = pool[state.nextPostId % pool.length];
  const tagLabel =
    tone === 'factcheck'
      ? 'FACT-CHECKED'
      : tone === 'outrage'
      ? 'UNVERIFIED VIRAL'
      : tone === 'constructive'
      ? 'VERIFIED LOCAL'
      : 'COMMUNITY POST';

  const post: FeedPost = {
    id: state.nextPostId++,
    channel,
    author: customAuthor ?? picked.author,
    avatarIndex: picked.avatarIndex,
    text: customText ?? picked.text,
    tone,
    tagLabel,
    timestamp: state.dayElapsed,
  };

  if (channel === 'echo') {
    state.echoPosts.unshift(post);
    if (state.echoPosts.length > 7) state.echoPosts.pop();
  } else {
    state.commonsPosts.unshift(post);
    if (state.commonsPosts.length > 7) state.commonsPosts.pop();
  }

  return post;
}

export interface StepEvents {
  newPosts: FeedPost[];
  spotlightTriggered: boolean;
  dayCompleted: boolean;
  gameOver: boolean;
  conceptTriggered: boolean;
  glitchPulse: boolean;
}

export function stepSimulation(state: SimState, dt: number): StepEvents {
  const events: StepEvents = {
    newPosts: [],
    spotlightTriggered: false,
    dayCompleted: false,
    gameOver: false,
    conceptTriggered: false,
    glitchPulse: false,
  };

  if (
    state.screen !== 'playing' ||
    state.paused ||
    state.spotlightActive ||
    state.pendingConcept !== null ||
    state.daySummaryPending
  ) {
    return events;
  }

  const clampedDt = clamp(dt, 0, 0.25);
  const scenario = getCurrentScenario(state);
  const { watchTime, credibility, diversity } = state.weights;

  // Update tool cooldowns & shield
  if (state.tools.audit.cooldown > 0) state.tools.audit.cooldown = Math.max(0, state.tools.audit.cooldown - clampedDt);
  if (state.tools.bridge.cooldown > 0) state.tools.bridge.cooldown = Math.max(0, state.tools.bridge.cooldown - clampedDt);
  if (state.tools.report.cooldown > 0) state.tools.report.cooldown = Math.max(0, state.tools.report.cooldown - clampedDt);
  if (state.transparencyShield > 0) state.transparencyShield = Math.max(0, state.transparencyShield - clampedDt);
  if (state.spotlightCooldown > 0) state.spotlightCooldown = Math.max(0, state.spotlightCooldown - clampedDt);

  // Day progression timer
  state.dayElapsed += clampedDt;

  // Mid-day viral outrage surge on Days 2-5
  if (scenario.surgeTime && !state.surgeTriggered && state.dayElapsed >= scenario.surgeTime) {
    state.surgeTriggered = true;
    const shieldFactor = state.transparencyShield > 0 ? 0.35 : 1;
    state.polarization = clamp(state.polarization + 13 * shieldFactor, 0, 100);
    state.trust = clamp(state.trust - 5 * shieldFactor, 0, 100);
    events.newPosts.push(spawnPost(state, 'echo', 'outrage'));
  }

  // Core civic-media math:
  // Outrage pressure increases when Watch-Time exceeds Credibility + Diversity balance
  const civicQuality = (credibility * 0.52 + diversity * 0.48);
  const difficultyPressure = (state.day - 1) * 1.15;
  const shieldDamp = state.transparencyShield > 0 ? 0.45 : 1;

  // Polarization rate
  const polDelta =
    ((watchTime - 45) * 0.085 - (diversity - 40) * 0.095 - (credibility - 40) * 0.045 + difficultyPressure * 0.55) *
    shieldDamp;
  state.polarization = clamp(state.polarization + polDelta * clampedDt, 0, 100);

  // Community Trust rate
  const trustDelta =
    ((credibility - 42) * 0.09 + (diversity - 38) * 0.04 - Math.max(0, state.polarization - 55) * 0.11 - Math.max(0, watchTime - 75) * 0.06) *
    (state.transparencyShield > 0 ? 1.2 : 1);
  state.trust = clamp(state.trust + trustDelta * clampedDt, 0, 100);

  // Civic Unrest rises when Polarization >= 65 or Trust < 30; cools down when healthy
  let unrestDelta = -2.2;
  if (state.polarization >= 65) {
    unrestDelta = 2.4 + (state.polarization - 65) * 0.16;
  }
  if (state.trust < 30) {
    unrestDelta += 2.2 + (30 - state.trust) * 0.14;
  }
  if (state.transparencyShield > 0 && unrestDelta > 0) {
    unrestDelta *= 0.25;
  }
  state.unrest = clamp(state.unrest + unrestDelta * clampedDt, 0, 100);

  // Civic unrest blocks feed growth!
  state.growthBlocked = state.unrest >= 60 || state.trust < 25;

  // Feed Growth rate
  if (!state.growthBlocked) {
    const rawGrowth = 0.9 + watchTime * 0.036 + diversity * 0.018 + credibility * 0.012;
    state.feedGrowth = clamp(state.feedGrowth + rawGrowth * clampedDt, 0, 100);
  }

  // Civic Health score accrues smoothly when town is healthy
  const healthBonus = Math.max(0, state.trust - state.polarization * 0.65) * 0.45;
  const growthBonus = state.growthBlocked ? 0 : 8.5;
  state.score += (healthBonus + growthBonus) * clampedDt;

  // Balance Scale Fulcrum visual tilt (-1 = outrage heavy, 0 = balanced, +1 = civic quality heavy)
  const targetTilt = clamp((civicQuality - watchTime) / 55, -1, 1);
  state.fulcrumTilt += (targetTilt - state.fulcrumTilt) * Math.min(1, clampedDt * 5.5);

  // Glitch intensity ramps up above 60% polarization
  const targetGlitch = state.polarization >= 60 ? clamp((state.polarization - 60) / 35, 0, 1) : 0;
  state.glitchIntensity += (targetGlitch - state.glitchIntensity) * Math.min(1, clampedDt * 6);
  if (state.polarization >= 65) {
    events.glitchPulse = true;
  }

  // Spawn live simulated posts into both feeds
  state.postSpawnTimer -= clampedDt;
  if (state.postSpawnTimer <= 0) {
    state.postSpawnTimer = clamp(2.8 - watchTime * 0.012, 1.35, 2.75);
    const channel: FeedChannel = state.nextPostId % 2 === 0 ? 'echo' : 'commons';
    events.newPosts.push(spawnPost(state, channel));
  }

  // Concept trigger: Civic Unrest explanation if unrest crosses 35% for the first time
  if (state.unrest >= 35 && !state.seenConcepts.includes('civic_unrest')) {
    if (queueConceptIfUnseen(state, 'civic_unrest')) {
      events.conceptTriggered = true;
      return events;
    }
  }

  // Automatic Fact-Check Spotlight when Polarization crosses 65% (or guaranteed Day 2 teaching moment at 14s)
  const shouldTriggerSpotlight =
    !state.daySpotlightShown &&
    state.spotlightCooldown <= 0 &&
    (state.polarization >= 65 || (state.day === 2 && state.dayElapsed >= 14));

  if (shouldTriggerSpotlight) {
    state.daySpotlightShown = true;
    state.spotlightActive = true;
    state.spotlightCase = scenario.factCheck;
    state.spotlightCooldown = 18;
    if (!state.seenConcepts.includes('fact_check')) {
      state.seenConcepts.push('fact_check');
    }
    events.spotlightTriggered = true;
    return events;
  }

  // Loss conditions
  if (state.unrest >= 100) {
    state.screen = 'gameover';
    state.won = false;
    state.failReason = 'Civic Unrest reached 100%! Town protests forced an emergency shutdown of Willowbrook\'s social feed.';
    events.gameOver = true;
    return events;
  }
  if (state.trust <= 0) {
    state.screen = 'gameover';
    state.won = false;
    state.failReason = 'Community Trust collapsed to 0%! Residents abandoned the platform after too many unverified rumors.';
    events.gameOver = true;
    return events;
  }

  // Day completion
  if (state.dayElapsed >= state.dayDuration) {
    if (state.day >= DAY_SCENARIOS.length) {
      state.screen = 'gameover';
      state.won = state.trust >= 35 && state.unrest < 90;
      if (state.won) {
        state.score += Math.round(state.trust * 8 + (100 - state.polarization) * 6);
      } else {
        state.failReason = 'Day 5 ended with Community Trust too fragile to sustain Willowbrook\'s civic dialogue.';
      }
      events.gameOver = true;
    } else {
      state.daySummaryPending = true;
      events.dayCompleted = true;
    }
  }

  return events;
}

export function resolveSpotlight(state: SimState): FeedPost | null {
  if (!state.spotlightActive || !state.spotlightCase) return null;
  const fc = state.spotlightCase;
  state.spotlightActive = false;
  state.spotlightCase = null;
  state.factChecksResolved += 1;

  // Reward & rebalance
  state.polarization = clamp(state.polarization - 18, 0, 100);
  state.trust = clamp(state.trust + 12, 0, 100);
  state.unrest = clamp(state.unrest - 12, 0, 100);
  state.score += 180;

  // Gently nudge sliders toward a healthier teaching example if Watch-Time was pegged extreme
  if (state.weights.watchTime > 78) {
    state.weights.watchTime = 64;
  }

  return spawnPost(
    state,
    'commons',
    'factcheck',
    `FACT-CHECK: ${fc.verifiedFact}`,
    '@WillowbrookFactLab'
  );
}

export function activateTool(state: SimState, tool: 'audit' | 'bridge' | 'report'): FeedPost | null {
  const t = state.tools[tool];
  if (!t.unlocked || t.cooldown > 0 || state.screen !== 'playing') return null;

  t.cooldown = t.maxCooldown;
  state.score += 120;

  if (tool === 'audit') {
    state.trust = clamp(state.trust + 14, 0, 100);
    state.polarization = clamp(state.polarization - 10, 0, 100);
    state.unrest = clamp(state.unrest - 6, 0, 100);
    return spawnPost(
      state,
      'echo',
      'factcheck',
      'SOURCE AUDIT COMPLETE: Unverified viral claims labeled with origin & funding context.',
      '@CivicAuditBot'
    );
  }

  if (tool === 'bridge') {
    state.polarization = clamp(state.polarization - 16, 0, 100);
    state.feedGrowth = clamp(state.feedGrowth + 10, 0, 100);
    state.unrest = clamp(state.unrest - 8, 0, 100);
    spawnPost(
      state,
      'echo',
      'constructive',
      'TOWN HALL BRIDGE: Neighbors from both feeds shared common goals in today\'s forum!',
      '@WillowbrookBridge'
    );
    return spawnPost(
      state,
      'commons',
      'constructive',
      'TOWN HALL BRIDGE: Cross-community dialogue boosted constructive replies by 40%!',
      '@WillowbrookBridge'
    );
  }

  // Transparency Report
  state.unrest = clamp(state.unrest - 18, 0, 100);
  state.trust = clamp(state.trust + 10, 0, 100);
  state.transparencyShield = 12;
  return spawnPost(
    state,
    'commons',
    'factcheck',
    'TRANSPARENCY REPORT PUBLISHED: Algorithm weights shared openly with Willowbrook families.',
    '@CivicMediaLab'
  );
}

export function advanceToNextDay(state: SimState): void {
  state.daySummaryPending = false;
  state.day = clamp(state.day + 1, 1, DAY_SCENARIOS.length);
  const scenario = getCurrentScenario(state);
  state.dayElapsed = 0;
  state.dayDuration = scenario.durationSeconds;
  state.feedGrowth = 0;
  state.daySpotlightShown = false;
  state.surgeTriggered = false;

  // Unlock progressive real-world tools
  if (scenario.unlockTool === 'audit') state.tools.audit.unlocked = true;
  if (scenario.unlockTool === 'bridge') state.tools.bridge.unlocked = true;
  if (scenario.unlockTool === 'report') state.tools.report.unlocked = true;

  // Queue the day's new educational concept
  if (scenario.unlockConceptId) {
    queueConceptIfUnseen(state, scenario.unlockConceptId);
  }

  // Fresh posts for the new civic topic
  spawnPost(state, 'echo', 'mixed');
  spawnPost(state, 'commons', 'constructive');
}
