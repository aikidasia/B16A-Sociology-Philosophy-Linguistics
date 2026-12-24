import { loadState, saveState } from '@pillowfort/web-kit/platform';
import {
  initAudio,
  isMuted,
  playDayComplete,
  playGlitchAlarm,
  playPostChime,
  playShutdown,
  playSliderTick,
  playSpotlightChime,
  playToolActivate,
  toggleMute,
  unlockAndStartBgm,
} from './audio';
import { CONCEPTS, DAY_SCENARIOS, TUTORIAL_STEPS } from './data';
import {
  activateTool,
  advanceToNextDay,
  createInitialState,
  getCurrentScenario,
  queueConceptIfUnseen,
  resolveSpotlight,
  startNewRun,
  stepSimulation,
} from './simulation';
import { FeedPost, SimState } from './types';
import { CivicVisuals } from './visuals';

const BEST_SCORE_KEY = 'fbb_best_score_v1';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node as T;
}

const state: SimState = createInitialState(0);

// DOM references
const bgCanvas = el<HTMLCanvasElement>('bg-canvas');
const fulcrumCanvas = el<HTMLCanvasElement>('fulcrum-canvas');
const titleOverlay = el<HTMLDivElement>('title-overlay');
const titleBestScore = el<HTMLDivElement>('title-best-score');
const gameUi = el<HTMLDivElement>('game-ui');

const btnStart = el<HTMLButtonElement>('btn-start');
const btnStartSkip = el<HTMLButtonElement>('btn-start-skip');
const btnGlossary = el<HTMLButtonElement>('btn-glossary');
const btnMute = el<HTMLButtonElement>('btn-mute');
const btnPause = el<HTMLButtonElement>('btn-pause');

const hudDayNum = el<HTMLSpanElement>('hud-day-num');
const hudDayTopic = el<HTMLSpanElement>('hud-day-topic');
const hudDayProgress = el<HTMLDivElement>('hud-day-progress');
const hudScore = el<HTMLSpanElement>('hud-score');

const cardPolarization = el<HTMLDivElement>('gauge-card-polarization');
const cardTrust = el<HTMLDivElement>('gauge-card-trust');
const cardGrowth = el<HTMLDivElement>('gauge-card-growth');
const cardUnrest = el<HTMLDivElement>('gauge-card-unrest');

const valPolarization = el<HTMLSpanElement>('val-polarization');
const valTrust = el<HTMLSpanElement>('val-trust');
const valGrowth = el<HTMLSpanElement>('val-growth');
const valUnrest = el<HTMLSpanElement>('val-unrest');

const barPolarization = el<HTMLDivElement>('bar-polarization');
const barTrust = el<HTMLDivElement>('bar-trust');
const barGrowth = el<HTMLDivElement>('bar-growth');
const barUnrest = el<HTMLDivElement>('bar-unrest');

const subPolarization = el<HTMLDivElement>('sub-polarization');
const subTrust = el<HTMLDivElement>('sub-trust');
const subGrowth = el<HTMLDivElement>('sub-growth');
const subUnrest = el<HTMLDivElement>('sub-unrest');

const fulcrumStatus = el<HTMLSpanElement>('fulcrum-status');
const sliderWatch = el<HTMLInputElement>('slider-watch');
const sliderCred = el<HTMLInputElement>('slider-cred');
const sliderDiv = el<HTMLInputElement>('slider-div');
const valWatch = el<HTMLSpanElement>('val-watch');
const valCred = el<HTMLSpanElement>('val-cred');
const valDiv = el<HTMLSpanElement>('val-div');

const toolAudit = el<HTMLButtonElement>('tool-audit');
const toolBridge = el<HTMLButtonElement>('tool-bridge');
const toolReport = el<HTMLButtonElement>('tool-report');
const toolAuditSub = el<HTMLSpanElement>('tool-audit-sub');
const toolBridgeSub = el<HTMLSpanElement>('tool-bridge-sub');
const toolReportSub = el<HTMLSpanElement>('tool-report-sub');

const alertBanner = el<HTMLDivElement>('alert-banner');
const alertText = el<HTMLSpanElement>('alert-text');

const panelEcho = el<HTMLElement>('panel-echo');
const panelControls = el<HTMLElement>('panel-controls');
const panelCommons = el<HTMLElement>('panel-commons');
const feedEchoList = el<HTMLDivElement>('feed-echo-list');
const feedCommonsList = el<HTMLDivElement>('feed-commons-list');
const badgeEchoStatus = el<HTMLSpanElement>('badge-echo-status');
const badgeCommonsStatus = el<HTMLSpanElement>('badge-commons-status');
const dotEcho = el<HTMLSpanElement>('dot-echo');
const dotCommons = el<HTMLSpanElement>('dot-commons');

// Modals & Docked Tutorial Bar
const tutorialBar = el<HTMLElement>('tutorial-bar');
const tutStepTag = el<HTMLSpanElement>('tut-step-tag');
const tutTitle = el<HTMLElement>('tut-title');
const tutBody = el<HTMLParagraphElement>('tut-body');
const btnTutSkip = el<HTMLButtonElement>('btn-tut-skip');
const btnTutNext = el<HTMLButtonElement>('btn-tut-next');

const eduModal = el<HTMLDivElement>('edu-modal');
const eduTag = el<HTMLDivElement>('edu-tag');
const eduTitle = el<HTMLHeadingElement>('edu-title');
const eduSubtitle = el<HTMLDivElement>('edu-subtitle');
const eduBody = el<HTMLParagraphElement>('edu-body');
const eduTip = el<HTMLDivElement>('edu-tip');
const btnEduSkip = el<HTMLButtonElement>('btn-edu-skip');
const btnEduNext = el<HTMLButtonElement>('btn-edu-next');

const spotlightModal = el<HTMLDivElement>('spotlight-modal');
const spotAuthor = el<HTMLSpanElement>('spot-author');
const spotClaim = el<HTMLParagraphElement>('spot-claim');
const spotReason = el<HTMLParagraphElement>('spot-reason');
const spotFact = el<HTMLParagraphElement>('spot-fact');
const btnSpotAction = el<HTMLButtonElement>('btn-spot-action');

const dayModal = el<HTMLDivElement>('day-modal');
const dayModalTitle = el<HTMLHeadingElement>('day-modal-title');
const dayModalSummary = el<HTMLParagraphElement>('day-modal-summary');
const sumTrust = el<HTMLSpanElement>('sum-trust');
const sumPol = el<HTMLSpanElement>('sum-pol');
const sumReach = el<HTMLSpanElement>('sum-reach');
const dayUnlockBanner = el<HTMLDivElement>('day-unlock-banner');
const btnNextDay = el<HTMLButtonElement>('btn-next-day');

const gameoverModal = el<HTMLDivElement>('gameover-modal');
const goTag = el<HTMLDivElement>('go-tag');
const goTitle = el<HTMLHeadingElement>('go-title');
const goBody = el<HTMLParagraphElement>('go-body');
const goScore = el<HTMLSpanElement>('go-score');
const goBest = el<HTMLSpanElement>('go-best');
const goRank = el<HTMLSpanElement>('go-rank');
const goTakeaway = el<HTMLDivElement>('go-takeaway');
const btnRestart = el<HTMLButtonElement>('btn-restart');

const glossaryModal = el<HTMLDivElement>('glossary-modal');
const glossaryList = el<HTMLDivElement>('glossary-list');
const btnGlossaryClose = el<HTMLButtonElement>('btn-glossary-close');

const visuals = new CivicVisuals(bgCanvas, fulcrumCanvas);
let glossaryOpen = false;
let lastRenderedEchoIds = '';
let lastRenderedCommonsIds = '';

function clearHighlights(): void {
  document.querySelectorAll('.tutorial-highlight').forEach((n) => n.classList.remove('tutorial-highlight'));
}

function renderPostCard(post: FeedPost): HTMLElement {
  const card = document.createElement('article');
  card.className = `post-card tone-${post.tone === 'factcheck' ? 'constructive' : post.tone}`;

  const tagClass =
    post.tone === 'factcheck'
      ? 'tag-factcheck'
      : post.tone === 'outrage'
      ? 'tag-outrage'
      : post.tone === 'constructive'
      ? 'tag-verified'
      : 'tag-mixed';

  const head = document.createElement('div');
  head.className = 'post-head';

  const avatar = document.createElement('img');
  avatar.className = 'post-avatar';
  avatar.src = `assets/sprites/avatar_${post.avatarIndex % 4}.png`;
  avatar.alt = post.author;

  const authorWrap = document.createElement('div');
  authorWrap.className = 'post-author-wrap';

  const authorEl = document.createElement('div');
  authorEl.className = 'post-author';
  authorEl.textContent = post.author;

  const tagEl = document.createElement('span');
  tagEl.className = `post-tag ${tagClass}`;
  tagEl.textContent = post.tagLabel;

  authorWrap.appendChild(authorEl);
  authorWrap.appendChild(tagEl);
  head.appendChild(avatar);
  head.appendChild(authorWrap);

  const body = document.createElement('p');
  body.className = 'post-body';
  body.textContent = post.text;

  card.appendChild(head);
  card.appendChild(body);
  return card;
}

function syncFeeds(): void {
  const echoIds = state.echoPosts.map((p) => p.id).join(',');
  if (echoIds !== lastRenderedEchoIds) {
    lastRenderedEchoIds = echoIds;
    feedEchoList.innerHTML = '';
    for (const p of state.echoPosts) {
      feedEchoList.appendChild(renderPostCard(p));
    }
  }

  const commonsIds = state.commonsPosts.map((p) => p.id).join(',');
  if (commonsIds !== lastRenderedCommonsIds) {
    lastRenderedCommonsIds = commonsIds;
    feedCommonsList.innerHTML = '';
    for (const p of state.commonsPosts) {
      feedCommonsList.appendChild(renderPostCard(p));
    }
  }
}

function syncSliders(): void {
  sliderWatch.value = String(Math.round(state.weights.watchTime));
  sliderCred.value = String(Math.round(state.weights.credibility));
  sliderDiv.value = String(Math.round(state.weights.diversity));
  valWatch.textContent = `${Math.round(state.weights.watchTime)}%`;
  valCred.textContent = `${Math.round(state.weights.credibility)}%`;
  valDiv.textContent = `${Math.round(state.weights.diversity)}%`;
}

function syncModals(): void {
  clearHighlights();

  // Docked non-overlapping Interactive Tutorial Coach Bar
  if (state.screen === 'playing' && state.tutorialActive && !state.pendingConcept && !state.spotlightActive && !state.daySummaryPending) {
    const step = TUTORIAL_STEPS[state.tutorialStep];
    tutorialBar.hidden = false;
    tutStepTag.textContent = `TUTORIAL ${state.tutorialStep + 1}/${TUTORIAL_STEPS.length}`;
    tutTitle.textContent = step.title;
    tutBody.textContent = `${step.body} ${step.tip}`;
    btnTutNext.textContent = state.tutorialStep >= TUTORIAL_STEPS.length - 1 ? 'FINISH' : 'NEXT';
    if (step.highlightId) {
      document.getElementById(step.highlightId)?.classList.add('tutorial-highlight');
    }
  } else {
    tutorialBar.hidden = true;
  }

  // Concept Explanation Pop-up Modal (triggers whenever a new media-literacy rule/tool appears)
  if (state.screen === 'playing' && state.pendingConcept) {
    const c = state.pendingConcept;
    eduModal.hidden = false;
    eduTag.textContent = 'MEDIA LITERACY CONCEPT';
    eduTitle.textContent = c.title;
    eduSubtitle.textContent = c.subtitle;
    eduBody.textContent = c.body;
    eduTip.textContent = c.tip;
    eduTip.hidden = false;
    btnEduSkip.hidden = true;
    btnEduNext.textContent = 'GOT IT';
  } else {
    eduModal.hidden = true;
  }

  // Fact-Check Spotlight Modal
  if (state.screen === 'playing' && state.spotlightActive && state.spotlightCase) {
    spotlightModal.hidden = false;
    spotAuthor.textContent = state.spotlightCase.author;
    spotClaim.textContent = state.spotlightCase.claim;
    spotReason.textContent = state.spotlightCase.reason;
    spotFact.textContent = state.spotlightCase.verifiedFact;
  } else {
    spotlightModal.hidden = true;
  }

  // Day Complete Summary Modal
  if (state.screen === 'playing' && state.daySummaryPending) {
    const current = getCurrentScenario(state);
    const next = DAY_SCENARIOS[state.day];
    dayModal.hidden = false;
    dayModalTitle.textContent = `Day ${state.day} Complete: ${current.topic}`;
    dayModalSummary.textContent =
      state.polarization < 55 && state.trust >= 50
        ? 'Great civic tuning! Willowbrook neighbors stayed informed and had constructive conversations across both feeds.'
        : 'Willowbrook made it through the day, though rumors heated up. Keep Credibility & Viewpoint Diversity strong tomorrow!';
    sumTrust.textContent = `${Math.round(state.trust)}%`;
    sumPol.textContent = `${Math.round(state.polarization)}%`;
    sumReach.textContent = `${Math.round(state.feedGrowth)}%`;
    if (next) {
      let unlockText = `Up Next — Day ${next.day}: ${next.topic}.`;
      if (next.unlockTool === 'audit') unlockText += ' Unlocks Source Credibility Audit tool!';
      if (next.unlockTool === 'bridge') unlockText += ' Unlocks Civic Town Hall Bridge tool!';
      if (next.unlockTool === 'report') unlockText += ' Unlocks Algorithmic Transparency Report!';
      dayUnlockBanner.textContent = unlockText;
      dayUnlockBanner.hidden = false;
      btnNextDay.textContent = `START DAY ${next.day}`;
    }
  } else {
    dayModal.hidden = true;
  }

  // Game Over / Victory Modal
  if (state.screen === 'gameover') {
    gameoverModal.hidden = false;
    if (state.won) {
      goTag.textContent = 'CIVIC MISSION COMPLETE';
      goTag.className = 'modal-top-tag tag-emerald';
      goTitle.textContent = 'Filter Bubbles Broken!';
      goBody.textContent =
        'You guided Willowbrook through all 5 civic days! By balancing Watch-Time with Credibility and Viewpoint Diversity, you turned polarized feeds into constructive community dialogue.';
      const rank = state.score >= 2200 ? 'S' : state.score >= 1650 ? 'A' : state.score >= 1200 ? 'B' : 'C';
      goRank.textContent = rank;
      goTakeaway.textContent =
        'Real-World Takeaway: You can break filter bubbles in daily life too—follow diverse, credible local journalists, pause before sharing outrage, and check original sources!';
    } else {
      goTag.textContent = 'FEED SHUTDOWN';
      goTag.className = 'modal-top-tag tag-crimson';
      goTitle.textContent = 'Civic Dialogue Collapsed';
      goBody.textContent = state.failReason || 'The town feed was shut down due to rising civic unrest.';
      goRank.textContent = 'RETRY';
      goTakeaway.textContent =
        'Tip: Lower Watch-Time below 60% when Polarization climbs, raise Credibility & Viewpoint Diversity, and use your unlocked Civic Tools to cool tensions!';
    }
    goScore.textContent = String(Math.floor(state.score));
    goBest.textContent = String(Math.floor(state.bestScore));
  } else {
    gameoverModal.hidden = true;
  }

  glossaryModal.hidden = !glossaryOpen;
}

function syncHud(): void {
  const isPlaying = state.screen === 'playing';
  titleOverlay.hidden = state.screen !== 'title';
  gameUi.hidden = state.screen === 'title';

  if (state.bestScore > 0) {
    titleBestScore.textContent = `HIGHEST CIVIC SCORE: ${Math.floor(state.bestScore)}`;
    titleBestScore.hidden = false;
  }

  if (!isPlaying && state.screen !== 'gameover') {
    syncModals();
    return;
  }

  const scenario = getCurrentScenario(state);
  hudDayNum.textContent = `DAY ${state.day}/${DAY_SCENARIOS.length}`;
  hudDayTopic.textContent = scenario.topic;
  hudDayProgress.style.width = `${Math.min(100, (state.dayElapsed / state.dayDuration) * 100)}%`;
  hudScore.textContent = String(Math.floor(state.score));

  const pol = Math.round(state.polarization);
  const tru = Math.round(state.trust);
  const gro = Math.round(state.feedGrowth);
  const unr = Math.round(state.unrest);

  valPolarization.textContent = `${pol}%`;
  valTrust.textContent = `${tru}%`;
  valGrowth.textContent = `${gro}%`;
  valUnrest.textContent = `${unr}%`;

  barPolarization.style.width = `${pol}%`;
  barPolarization.className = `gauge-fill ${pol >= 65 ? 'fill-crimson' : pol >= 45 ? 'fill-amber' : 'fill-cyan'}`;
  cardPolarization.className = `gauge-card ${pol >= 65 ? 'danger' : pol < 40 ? 'healthy' : ''}`;
  subPolarization.textContent = pol >= 65 ? 'WARNING: Echo Chamber!' : 'Keep below 65%';

  barTrust.style.width = `${tru}%`;
  barTrust.className = `gauge-fill ${tru < 30 ? 'fill-crimson' : tru < 50 ? 'fill-amber' : 'fill-cyan'}`;
  cardTrust.className = `gauge-card ${tru < 30 ? 'danger' : tru >= 65 ? 'healthy' : ''}`;
  subTrust.textContent = tru < 30 ? 'CRITICAL: Trust Failing!' : 'Keep above 40%';

  barGrowth.style.width = `${gro}%`;
  barGrowth.className = `gauge-fill ${state.growthBlocked ? 'fill-crimson' : 'fill-emerald'}`;
  cardGrowth.className = `gauge-card ${state.growthBlocked ? 'danger' : ''}`;
  subGrowth.textContent = state.growthBlocked ? 'BLOCKED BY CIVIC UNREST!' : 'Daily Civic Reach';
  subGrowth.className = `gauge-sub ${state.growthBlocked ? 'blocked-text' : ''}`;

  barUnrest.style.width = `${unr}%`;
  barUnrest.className = `gauge-fill ${unr >= 60 ? 'fill-crimson' : unr >= 35 ? 'fill-amber' : 'fill-cyan'}`;
  cardUnrest.className = `gauge-card ${unr >= 60 ? 'danger' : ''}`;
  subUnrest.textContent = state.transparencyShield > 0 ? `SHIELDED (${Math.ceil(state.transparencyShield)}s)` : unr >= 60 ? 'PROTESTS BLOCKING FEED!' : 'Shutdown at 100%';

  // Fulcrum status label
  if (pol >= 65) {
    fulcrumStatus.textContent = 'OUTRAGE OVERLOAD!';
    fulcrumStatus.style.color = '#fb7185';
  } else if (Math.abs(state.fulcrumTilt) <= 0.28) {
    fulcrumStatus.textContent = 'CIVIC BALANCE ZONE';
    fulcrumStatus.style.color = '#34d399';
  } else if (state.fulcrumTilt < -0.28) {
    fulcrumStatus.textContent = 'WATCH-TIME HEAVY';
    fulcrumStatus.style.color = '#fbbf24';
  } else {
    fulcrumStatus.textContent = 'QUALITY FOCUSED';
    fulcrumStatus.style.color = '#22d3ee';
  }

  // Feed panel states
  const echoDanger = pol >= 65;
  const bridged = pol < 40 && state.weights.diversity >= 55;
  panelEcho.classList.toggle('echo-danger', echoDanger);
  panelEcho.classList.toggle('bridged', bridged);
  panelCommons.classList.toggle('bridged', bridged);

  badgeEchoStatus.textContent = echoDanger ? 'ECHO CHAMBER' : bridged ? 'BRIDGED FEED' : 'VIRAL WATCH';
  badgeEchoStatus.className = `feed-badge ${echoDanger ? 'badge-crimson' : bridged ? 'badge-emerald' : 'badge-amber'}`;
  dotEcho.className = `feed-dot ${echoDanger ? 'dot-crimson' : bridged ? 'dot-emerald' : 'dot-amber'}`;

  badgeCommonsStatus.textContent = bridged ? 'CONSTRUCTIVE' : tru < 35 ? 'LOW TRUST' : 'CIVIC DIALOGUE';
  badgeCommonsStatus.className = `feed-badge ${bridged ? 'badge-emerald' : tru < 35 ? 'badge-crimson' : 'badge-cyan'}`;
  dotCommons.className = `feed-dot ${bridged ? 'dot-emerald' : tru < 35 ? 'dot-crimson' : 'dot-cyan'}`;

  // Civic Tools buttons
  updateToolButton(toolAudit, toolAuditSub, state.tools.audit, 'Unlocks Day 3', 'Trust +14, Pol -10');
  updateToolButton(toolBridge, toolBridgeSub, state.tools.bridge, 'Unlocks Day 4', 'Pol -16, Growth +10');
  updateToolButton(toolReport, toolReportSub, state.tools.report, 'Unlocks Day 5', 'Unrest -18 + Shield');

  // Alert banner
  if (state.growthBlocked) {
    alertBanner.hidden = false;
    alertText.textContent = 'CIVIC PROTESTS BLOCKING FEED GROWTH — RAISE CREDIBILITY & DIVERSITY!';
  } else if (pol >= 65) {
    alertBanner.hidden = false;
    alertText.textContent = 'GLITCH WARNING: HIGH POLARIZATION — ECHO CHAMBER FORMING!';
  } else if (state.transparencyShield > 0) {
    alertBanner.hidden = false;
    alertText.textContent = `TRANSPARENCY SHIELD ACTIVE (${Math.ceil(state.transparencyShield)}s)`;
  } else {
    alertBanner.hidden = true;
  }

  btnMute.textContent = isMuted() ? 'SFX OFF' : 'SFX ON';
  btnPause.textContent = state.paused ? 'RESUME' : 'PAUSE';

  syncSliders();
  syncFeeds();
  syncModals();
}

function updateToolButton(
  btn: HTMLButtonElement,
  sub: HTMLSpanElement,
  t: { unlocked: boolean; cooldown: number },
  lockedText: string,
  readyText: string
): void {
  if (!t.unlocked) {
    btn.disabled = true;
    btn.className = 'tool-btn locked';
    sub.textContent = lockedText;
  } else if (t.cooldown > 0) {
    btn.disabled = true;
    btn.className = 'tool-btn cooldown';
    sub.textContent = `Ready in ${Math.ceil(t.cooldown)}s`;
  } else {
    btn.disabled = false;
    btn.className = 'tool-btn';
    sub.textContent = readyText;
  }
}

function populateGlossary(): void {
  glossaryList.innerHTML = '';
  for (const key of Object.keys(CONCEPTS)) {
    const c = CONCEPTS[key];
    const item = document.createElement('div');
    item.className = 'glossary-item';
    const term = document.createElement('div');
    term.className = 'glossary-term';
    term.textContent = `${c.title} — ${c.subtitle}`;
    const def = document.createElement('div');
    def.className = 'glossary-def';
    def.textContent = c.body;
    item.appendChild(term);
    item.appendChild(def);
    glossaryList.appendChild(item);
  }
}

function handleRunStart(skipTutorial: boolean): void {
  unlockAndStartBgm();
  startNewRun(state, skipTutorial);
  if (skipTutorial) {
    // Still show Day 1 concept quietly inside glossary, let player jump straight in
    if (!state.seenConcepts.includes('engagement')) state.seenConcepts.push('engagement');
  }
  visuals.resize();
  syncHud();
}

function handleGameOverSave(): void {
  const finalScore = Math.floor(state.score);
  if (finalScore > state.bestScore) {
    state.bestScore = finalScore;
    saveState(BEST_SCORE_KEY, state.bestScore).catch(() => {});
  }
}

// Button Event Listeners
btnStart.addEventListener('click', () => handleRunStart(false));
btnStartSkip.addEventListener('click', () => handleRunStart(true));

function advanceTutorialStep(): void {
  unlockAndStartBgm();
  playSliderTick(75);
  if (state.tutorialStep < TUTORIAL_STEPS.length - 1) {
    state.tutorialStep += 1;
  } else {
    state.tutorialActive = false;
    queueConceptIfUnseen(state, 'engagement');
  }
  syncHud();
}

function skipTutorialNow(): void {
  unlockAndStartBgm();
  state.tutorialActive = false;
  if (!state.seenConcepts.includes('engagement')) state.seenConcepts.push('engagement');
  syncHud();
}

btnTutNext.addEventListener('click', advanceTutorialStep);
btnTutSkip.addEventListener('click', skipTutorialNow);

btnEduNext.addEventListener('click', () => {
  unlockAndStartBgm();
  playSliderTick(75);
  if (state.pendingConcept) {
    state.pendingConcept = null;
  }
  syncHud();
});

btnEduSkip.addEventListener('click', skipTutorialNow);

btnSpotAction.addEventListener('click', () => {
  unlockAndStartBgm();
  playToolActivate();
  resolveSpotlight(state);
  syncHud();
});

btnNextDay.addEventListener('click', () => {
  unlockAndStartBgm();
  playToolActivate();
  advanceToNextDay(state);
  syncHud();
});

btnRestart.addEventListener('click', () => {
  handleRunStart(true);
});

btnMute.addEventListener('click', () => {
  toggleMute();
  syncHud();
});

btnPause.addEventListener('click', () => {
  unlockAndStartBgm();
  state.paused = !state.paused;
  syncHud();
});

btnGlossary.addEventListener('click', () => {
  unlockAndStartBgm();
  glossaryOpen = true;
  populateGlossary();
  syncHud();
});

btnGlossaryClose.addEventListener('click', () => {
  glossaryOpen = false;
  syncHud();
});

// Algorithm Sliders
sliderWatch.addEventListener('input', () => {
  unlockAndStartBgm();
  state.weights.watchTime = Number(sliderWatch.value);
  playSliderTick(state.weights.watchTime);
  syncSliders();
});

sliderCred.addEventListener('input', () => {
  unlockAndStartBgm();
  state.weights.credibility = Number(sliderCred.value);
  playSliderTick(state.weights.credibility);
  syncSliders();
});

sliderDiv.addEventListener('input', () => {
  unlockAndStartBgm();
  state.weights.diversity = Number(sliderDiv.value);
  playSliderTick(state.weights.diversity);
  syncSliders();
});

// Civic Tools
toolAudit.addEventListener('click', () => {
  unlockAndStartBgm();
  if (activateTool(state, 'audit')) {
    playToolActivate();
    syncHud();
  }
});

toolBridge.addEventListener('click', () => {
  unlockAndStartBgm();
  if (activateTool(state, 'bridge')) {
    playToolActivate();
    syncHud();
  }
});

toolReport.addEventListener('click', () => {
  unlockAndStartBgm();
  if (activateTool(state, 'report')) {
    playToolActivate();
    syncHud();
  }
});

// Mobile View Tabs
document.querySelectorAll<HTMLButtonElement>('.mobile-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.mobile-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    panelControls.classList.toggle('active-mobile', target === 'controls');
    panelEcho.classList.toggle('active-mobile', target === 'echo');
    panelCommons.classList.toggle('active-mobile', target === 'commons');
    if (target === 'controls') {
      requestAnimationFrame(() => visuals.resize());
    }
  });
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    handleRunStart(false);
    return;
  }
  if (state.screen !== 'playing') return;

  if (e.key === 'm' || e.key === 'M') {
    toggleMute();
    syncHud();
  } else if (e.key === 'p' || e.key === 'P') {
    state.paused = !state.paused;
    syncHud();
  } else if (e.key === '1') {
    if (activateTool(state, 'audit')) {
      playToolActivate();
      syncHud();
    }
  } else if (e.key === '2') {
    if (activateTool(state, 'bridge')) {
      playToolActivate();
      syncHud();
    }
  } else if (e.key === '3') {
    if (activateTool(state, 'report')) {
      playToolActivate();
      syncHud();
    }
  } else if (e.key === 'q' || e.key === 'Q' || e.key === 'ArrowRight') {
    state.weights.watchTime = Math.min(100, state.weights.watchTime + 5);
    playSliderTick(state.weights.watchTime);
    syncSliders();
  } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
    state.weights.watchTime = Math.max(0, state.weights.watchTime - 5);
    playSliderTick(state.weights.watchTime);
    syncSliders();
  } else if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
    state.weights.credibility = Math.min(100, state.weights.credibility + 5);
    playSliderTick(state.weights.credibility);
    syncSliders();
  } else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') {
    state.weights.credibility = Math.max(0, state.weights.credibility - 5);
    playSliderTick(state.weights.credibility);
    syncSliders();
  } else if (e.key === 'e' || e.key === 'E' || e.key === ' ') {
    state.weights.diversity = Math.min(100, state.weights.diversity + 5);
    playSliderTick(state.weights.diversity);
    syncSliders();
  } else if (e.key === 'd' || e.key === 'D') {
    state.weights.diversity = Math.max(0, state.weights.diversity - 5);
    playSliderTick(state.weights.diversity);
    syncSliders();
  }
});

window.addEventListener('resize', () => visuals.resize());

// Step helper shared by rAF and deterministic window.game.sim()
function advanceFrame(dt: number, emitAudio: boolean): void {
  const effectivePaused = state.paused || glossaryOpen;
  if (!effectivePaused) {
    const events = stepSimulation(state, dt);
    if (emitAudio) {
      for (const post of events.newPosts) {
        playPostChime(post.tone);
      }
      if (events.spotlightTriggered) {
        playSpotlightChime();
      }
      if (events.dayCompleted) {
        playDayComplete();
      }
      if (events.gameOver) {
        handleGameOverSave();
        if (state.won) playDayComplete();
        else playShutdown();
      }
      if (events.glitchPulse) {
        playGlitchAlarm(state.glitchIntensity);
      }
    } else if (events.gameOver) {
      handleGameOverSave();
    }
  }
  visuals.render(state, dt);
}

// Main 60Hz loop
let lastFrameTime = performance.now();
let hudAccum = 0;

function tick(now: number): void {
  const dt = Math.min(0.1, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  advanceFrame(dt, true);

  hudAccum += dt;
  if (hudAccum >= 0.08) {
    hudAccum = 0;
    syncHud();
  }

  requestAnimationFrame(tick);
}

// Expose deterministic window.game handle
window.game = {
  get state() {
    return {
      screen: state.screen,
      score: Math.floor(state.score),
      lives: state.screen === 'gameover' && !state.won ? 0 : Math.max(1, Math.round((100 - state.unrest) / 25)),
      day: state.day,
      polarization: Math.round(state.polarization),
      trust: Math.round(state.trust),
      feedGrowth: Math.round(state.feedGrowth),
      unrest: Math.round(state.unrest),
      growthBlocked: state.growthBlocked,
      weights: { ...state.weights },
      player: {
        role: 'Civic-Media Technologist',
        factChecksResolved: state.factChecksResolved,
      },
    };
  },
  sim(seconds: number) {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0) {
      const dt = Math.min(step, remaining);
      advanceFrame(dt, false);
      remaining -= dt;
    }
    syncHud();
  },
  pause() {
    state.paused = true;
    syncHud();
  },
  resume() {
    state.paused = false;
    syncHud();
  },
  setWeights(watchTime: number, credibility: number, diversity: number) {
    state.weights.watchTime = Math.max(0, Math.min(100, watchTime));
    state.weights.credibility = Math.max(0, Math.min(100, credibility));
    state.weights.diversity = Math.max(0, Math.min(100, diversity));
    syncHud();
  },
  startGame(skipTutorial = true) {
    handleRunStart(skipTutorial);
  },
};

// Bootstrap
async function boot(): Promise<void> {
  await Promise.all([
    document.fonts?.ready.catch(() => {}),
    initAudio(),
    loadState<number>(BEST_SCORE_KEY, 0).then((saved) => {
      if (typeof saved === 'number' && saved > 0) {
        state.bestScore = saved;
      }
    }),
  ]);
  visuals.resize();
  syncHud();
  requestAnimationFrame(tick);
}

boot();
