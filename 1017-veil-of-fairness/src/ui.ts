import {
  GLOSSARY,
  PILLARS,
  POLICIES,
  ROUNDS,
  TUTORIAL_STEPS,
  getPolicyById,
} from './data';
import {
  CitizenOutcome,
  ConceptPopup,
  ConstitutionMetrics,
  EconomicShock,
  GameScreen,
  MentorVerdict,
  PillarId,
  PlayPhase,
  PolicySelection,
} from './types';

export interface UIStateSnapshot {
  screen: GameScreen;
  phase: PlayPhase;
  roundIndex: number;
  shock: EconomicShock;
  activePillar: PillarId;
  policies: PolicySelection;
  metrics: ConstitutionMetrics;
  outcomes: CitizenOutcome[];
  selectedOutcomeIndex: number;
  wheelSpinning: boolean;
  tutorialActive: boolean;
  tutorialStep: number;
  conceptPopup: ConceptPopup | null;
  glossaryOpen: boolean;
  glossaryFocusTerm: string | null;
  verdict: MentorVerdict | null;
  score: number;
  bestScore: number;
  muted: boolean;
}

export interface UIActions {
  onStart(skipTutorial: boolean): void;
  onSelectPillar(pillar: PillarId): void;
  onSelectPolicy(pillar: PillarId, policyId: string): void;
  onLockConstitution(): void;
  onSpinWheel(): void;
  onSpinAllRemaining(): void;
  onSelectOutcome(index: number): void;
  onOpenMentorReview(): void;
  onReviseConstitution(): void;
  onNextRound(): void;
  onPlayAgain(): void;
  onTutorialNext(): void;
  onTutorialSkip(): void;
  onDismissConceptPopup(): void;
  onOpenGlossary(term?: string): void;
  onCloseGlossary(): void;
  onToggleMute(): void;
  onReopenTutorial(): void;
}

export class GameUI {
  private root: HTMLElement;
  private actions: UIActions;
  private lastRenderKey = '';

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;
    this.root.addEventListener('click', this.handleClick);
  }

  public dispose(): void {
    this.root.removeEventListener('click', this.handleClick);
  }

  private handleClick = (e: MouseEvent): void => {
    const target = (e.target as HTMLElement | null)?.closest('[data-action]') as HTMLElement | null;
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      case 'start-tutorial':
        this.actions.onStart(false);
        break;
      case 'start-skip':
        this.actions.onStart(true);
        break;
      case 'select-pillar':
        if (target.dataset.pillar) {
          this.actions.onSelectPillar(target.dataset.pillar as PillarId);
        }
        break;
      case 'select-policy':
        if (target.dataset.pillar && target.dataset.policy) {
          this.actions.onSelectPolicy(target.dataset.pillar as PillarId, target.dataset.policy);
        }
        break;
      case 'lock-constitution':
        this.actions.onLockConstitution();
        break;
      case 'spin-wheel':
        this.actions.onSpinWheel();
        break;
      case 'spin-all':
        this.actions.onSpinAllRemaining();
        break;
      case 'select-outcome':
        if (target.dataset.index !== undefined) {
          this.actions.onSelectOutcome(Number(target.dataset.index));
        }
        break;
      case 'open-review':
        this.actions.onOpenMentorReview();
        break;
      case 'revise':
        this.actions.onReviseConstitution();
        break;
      case 'next-round':
        this.actions.onNextRound();
        break;
      case 'play-again':
        this.actions.onPlayAgain();
        break;
      case 'tutorial-next':
        this.actions.onTutorialNext();
        break;
      case 'tutorial-skip':
        this.actions.onTutorialSkip();
        break;
      case 'dismiss-concept':
        this.actions.onDismissConceptPopup();
        break;
      case 'open-glossary':
        this.actions.onOpenGlossary(target.dataset.term || undefined);
        break;
      case 'close-glossary':
        this.actions.onCloseGlossary();
        break;
      case 'toggle-mute':
        this.actions.onToggleMute();
        break;
      case 'reopen-tutorial':
        this.actions.onReopenTutorial();
        break;
    }
  };

  public render(s: UIStateSnapshot, force = false): void {
    const key = JSON.stringify({
      screen: s.screen,
      phase: s.phase,
      roundIndex: s.roundIndex,
      activePillar: s.activePillar,
      policies: s.policies,
      budget: s.metrics.budgetBalance,
      floor: s.metrics.projectedFloor,
      outcomesLen: s.outcomes.length,
      selectedOutcomeIndex: s.selectedOutcomeIndex,
      wheelSpinning: s.wheelSpinning,
      tutorialActive: s.tutorialActive,
      tutorialStep: s.tutorialStep,
      conceptId: s.conceptPopup?.id ?? null,
      glossaryOpen: s.glossaryOpen,
      glossaryFocusTerm: s.glossaryFocusTerm,
      verdictPassed: s.verdict?.passed ?? null,
      score: s.score,
      muted: s.muted,
    });
    if (!force && key === this.lastRenderKey) return;
    this.lastRenderKey = key;

    if (s.screen === 'title') {
      this.root.innerHTML = this.renderTitle(s);
      return;
    }

    let bodyHtml = '';
    if (s.phase === 'drafting') {
      bodyHtml = this.renderDrafting(s);
    } else if (s.phase === 'testing') {
      bodyHtml = this.renderTesting(s);
    } else if (s.phase === 'review') {
      bodyHtml = this.renderTesting(s) + this.renderMentorModal(s);
    } else if (s.phase === 'complete') {
      bodyHtml = this.renderCompleteModal(s);
    }

    const conceptHtml = s.conceptPopup ? this.renderConceptPopup(s.conceptPopup) : '';
    const glossaryHtml = s.glossaryOpen ? this.renderGlossaryModal(s.glossaryFocusTerm) : '';

    this.root.innerHTML = `
      ${this.renderHudBar(s)}
      ${bodyHtml}
      ${conceptHtml}
      ${glossaryHtml}
    `;
  }

  private renderTitle(s: UIStateSnapshot): string {
    return `
      <div class="hud-bar">
        <div class="hud-group">
          <div class="hud-pill interactive">
            <span>Fairness Forge</span>
            ${s.bestScore > 0 ? `<strong>Best: ${s.bestScore}</strong>` : ''}
          </div>
        </div>
        <div class="hud-group">
          <button class="icon-btn interactive" data-action="open-glossary" aria-label="Open Glossary">Glossary</button>
          <button class="icon-btn interactive" data-action="toggle-mute" aria-label="Toggle Sound">
            ${s.muted ? 'Sound: Off' : 'Sound: On'}
          </button>
        </div>
      </div>

      <div class="title-overlay">
        <div class="title-card interactive">
          <div class="title-eyebrow">Constitutional Thought Experiment</div>
          <h1 class="title-heading">Veil of Fairness</h1>
          <p class="title-sub">
            Draft a society's taxes, schools, healthcare, and rights behind the glowing
            <button class="term-pill" data-action="open-glossary" data-term="Veil of Ignorance">Veil of Ignorance</button>
            — before knowing who you will be born as!
          </p>
          <div class="title-actions">
            <button class="btn-primary" data-action="start-tutorial">Begin Constitution</button>
            <button class="btn-secondary" data-action="start-skip">Skip Tutorial</button>
          </div>
        </div>
      </div>
      ${s.glossaryOpen ? this.renderGlossaryModal(s.glossaryFocusTerm) : ''}
    `;
  }

  private renderHudBar(s: UIStateSnapshot): string {
    const budgetClass = s.metrics.budgetBalance < 0 ? 'bad' : s.metrics.budgetBalance <= 6 ? 'warn' : 'good';
    const lowestLive =
      s.outcomes.length > 0
        ? Math.min(...s.outcomes.map((o) => o.wellbeing))
        : s.metrics.projectedFloor;
    const floorClass = lowestLive >= 60 ? 'good' : lowestLive >= 50 ? 'warn' : 'bad';
    const floorLabel = s.outcomes.length > 0 ? 'Lowest Seat' : 'Est. Floor';

    return `
      <header class="hud-bar">
        <div class="hud-group">
          <div class="hud-pill interactive">
            <span>Round ${s.shock.roundNumber}/${ROUNDS.length}</span>
            <strong>${s.shock.shortName}</strong>
          </div>
          <div class="hud-pill ${budgetClass} interactive" data-action="open-glossary" data-term="Budget Balance" style="cursor:pointer">
            <span>Budget</span>
            <strong>${s.metrics.budgetBalance >= 0 ? `+${s.metrics.budgetBalance}` : s.metrics.budgetBalance}</strong>
          </div>
          <div class="hud-pill ${floorClass} interactive" data-action="open-glossary" data-term="Least-Advantaged" style="cursor:pointer">
            <span>${floorLabel}</span>
            <strong>${lowestLive}/100</strong>
          </div>
        </div>
        <div class="hud-group">
          <button class="icon-btn interactive" data-action="open-glossary">Glossary</button>
          <button class="icon-btn interactive" data-action="reopen-tutorial" title="Replay Guide">Guide</button>
          <button class="icon-btn interactive" data-action="toggle-mute">
            ${s.muted ? 'Sound: Off' : 'Sound: On'}
          </button>
        </div>
      </header>
    `;
  }

  private renderDrafting(s: UIStateSnapshot): string {
    const pillar = PILLARS.find((p) => p.id === s.activePillar) ?? PILLARS[0];
    const pillarPolicies = POLICIES.filter((p) => p.pillar === s.activePillar);
    const budgetOk = s.metrics.budgetBalance >= 0;

    const floorClass = s.metrics.projectedFloor >= 60 ? 'good' : s.metrics.projectedFloor >= 50 ? 'warn' : 'bad';
    const budgetClass = budgetOk ? 'good' : 'bad';

    const shockBanner =
      s.shock.roundNumber > 1
        ? `
          <div class="shock-banner interactive">
            <span class="shock-badge">Shock</span>
            <div class="shock-text">
              <strong>${s.shock.shortName}:</strong> ${s.shock.description}
            </div>
          </div>
        `
        : '';

    const leftBottomCard = s.tutorialActive
      ? this.renderTutorial(s)
      : `
          <div class="scale-readout-card interactive">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
              <span style="font-size:13px; color:var(--gold-light); font-weight:700;">Scales of Justice Readout</span>
              <span style="font-size:12px; color:var(--text-muted);">Goal: Floor 60+ &amp; Budget ≥ 0</span>
            </div>
            <div class="scale-metrics-row">
              <div class="metric-box">
                <span class="metric-label">Fairness</span>
                <span class="metric-val ${s.metrics.fairnessIndex >= 65 ? 'good' : 'warn'}">${s.metrics.fairnessIndex}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">Prosperity</span>
                <span class="metric-val">${s.metrics.prosperityIndex}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">Est. Floor</span>
                <span class="metric-val ${floorClass}">${s.metrics.projectedFloor}</span>
              </div>
            </div>
          </div>
        `;

    return `
      <main class="stage-layout">
        <div class="stage-left-spacer">
          ${shockBanner}
          ${leftBottomCard}
        </div>

        <section class="panel-card interactive" aria-label="Policy Drafting">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">${pillar.title}</h2>
              <p class="panel-subtitle">${pillar.subtitle}</p>
            </div>
          </div>

          <div class="pillar-tabs" role="tablist">
            ${PILLARS.map((p) => {
              const chosen = getPolicyById(s.policies[p.id]);
              return `
                <button
                  class="pillar-tab ${p.id === s.activePillar ? 'active' : ''}"
                  data-action="select-pillar"
                  data-pillar="${p.id}"
                  role="tab"
                  aria-selected="${p.id === s.activePillar}"
                >
                  <span>${p.shortTitle}</span>
                  <span class="pillar-tab-tag">${chosen.shortLabel}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="policy-list">
            ${pillarPolicies
              .map((opt) => {
                const isSelected = s.policies[opt.pillar] === opt.id;
                const budgetBadge =
                  opt.budgetDelta > 0
                    ? `<span class="badge badge-rev">+${opt.budgetDelta} Funds</span>`
                    : opt.budgetDelta < 0
                    ? `<span class="badge badge-cost">${opt.budgetDelta} Cost</span>`
                    : `<span class="badge badge-free">0 Cost</span>`;
                const fairBadge =
                  opt.fairnessImpact >= 15
                    ? `<span class="badge badge-fair">High Fairness</span>`
                    : opt.fairnessImpact > 0
                    ? `<span class="badge badge-fair">Fair</span>`
                    : '';
                return `
                  <button
                    class="policy-option ${isSelected ? 'selected' : ''}"
                    data-action="select-policy"
                    data-pillar="${opt.pillar}"
                    data-policy="${opt.id}"
                  >
                    <div class="policy-top">
                      <span class="policy-name">${isSelected ? '✓ ' : ''}${opt.name}</span>
                      <div class="policy-badges">${budgetBadge}${fairBadge}</div>
                    </div>
                    <div class="policy-desc">${opt.description}</div>
                    <div class="policy-realworld">Real-world note: ${opt.realWorldNote}</div>
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="panel-footer">
            <div>
              ${
                !budgetOk
                  ? `<div class="budget-warning">Budget is ${s.metrics.budgetBalance}! Raise taxes or lower a cost to reach 0+.</div>`
                  : `<span style="font-size:13px; color:var(--text-muted);">Ready to test behind the Veil? <strong class="metric-val ${budgetClass}" style="font-size:14px;">Budget +${s.metrics.budgetBalance}</strong></span>`
              }
            </div>
            <button class="btn-primary" data-action="lock-constitution">
              Lock Constitution &amp; Lift Veil
            </button>
          </div>
        </section>
      </main>
    `;
  }

  private renderTesting(s: UIStateSnapshot): string {
    const spinsDone = s.outcomes.length;
    const allDone = spinsDone >= 10;
    const current = s.outcomes[s.selectedOutcomeIndex] ?? s.outcomes[s.outcomes.length - 1] ?? null;

    let lowestIdx = -1;
    let lowestScore = 999;
    s.outcomes.forEach((o, idx) => {
      if (o.wellbeing < lowestScore) {
        lowestScore = o.wellbeing;
        lowestIdx = idx;
      }
    });

    const spotlightHtml = current
      ? `
        <div class="citizen-spotlight">
          <div class="citizen-header">
            <div>
              <div class="citizen-name">${current.archetype.name}</div>
            </div>
            <span class="citizen-score-pill ${current.status}">
              Wellbeing ${current.wellbeing} • ${current.status === 'thriving' ? 'Thriving' : current.status === 'decent' ? 'Decent' : 'Struggling'}
            </span>
          </div>
          <div class="citizen-traits">
            <span class="trait-chip">${current.archetype.wealth}</span>
            <span class="trait-chip">${current.archetype.health}</span>
            <span class="trait-chip">${current.archetype.location}</span>
          </div>
          <div class="stat-bars">
            ${this.renderStatBar('Education', current.education)}
            ${this.renderStatBar('Healthcare', current.healthcare)}
            ${this.renderStatBar('Finances', current.financial)}
          </div>
          <div class="citizen-reason">${current.reason}</div>
        </div>
      `
      : `
        <div class="citizen-spotlight" style="text-align:center; padding:18px;">
          <div class="citizen-name" style="margin-bottom:6px;">Ready to Spin the Birth Wheel!</div>
          <p class="citizen-reason">Tap the golden wheel or press <strong>Spin Wheel</strong> to step into a random citizen's shoes (10 spins total).</p>
        </div>
      `;

    return `
      <main class="testing-layout">
        <div class="wheel-column">
          <div class="wheel-controls interactive">
            ${
              !allDone
                ? `
                  <button class="btn-primary" data-action="spin-wheel" ${s.wheelSpinning ? 'disabled' : ''}>
                    ${s.wheelSpinning ? 'Spinning...' : `Spin Wheel (${spinsDone}/10)`}
                  </button>
                  <button class="btn-secondary" data-action="spin-all" ${s.wheelSpinning ? 'disabled' : ''}>
                    Fast-Forward All
                  </button>
                `
                : `
                  <button class="btn-primary" data-action="open-review">
                    Consult Sage Vera
                  </button>
                `
            }
          </div>
        </div>

        <section class="panel-card interactive" aria-label="Citizen Birth Outcomes">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Random-Birth Test (${spinsDone}/10)</h2>
              <p class="panel-subtitle">
                Every citizen needs Wellbeing 60+ — watch the
                <button class="term-pill" data-action="open-glossary" data-term="Least-Advantaged">Least-Advantaged</button>
                seat!
              </p>
            </div>
          </div>

          ${spotlightHtml}

          <div class="roster-grid">
            ${s.outcomes
              .map((o, idx) => {
                const isLowest = idx === lowestIdx;
                const lowClass = isLowest ? (o.wellbeing >= 60 ? 'lowest-pass' : 'lowest') : '';
                const scoreColor =
                  o.wellbeing >= 75 ? 'var(--emerald)' : o.wellbeing >= 60 ? 'var(--amber)' : 'var(--crimson)';
                return `
                  <button class="roster-item ${lowClass}" data-action="select-outcome" data-index="${idx}">
                    <div class="roster-meta">
                      <div class="roster-name">
                        #${idx + 1} ${o.archetype.name} ${isLowest ? '★' : ''}
                      </div>
                      <div class="roster-sub">${o.archetype.shortTag}</div>
                    </div>
                    <span class="roster-score" style="color:${scoreColor}">${o.wellbeing}</span>
                  </button>
                `;
              })
              .join('')}
            ${Array.from({ length: Math.max(0, 10 - s.outcomes.length) }, (_, k) => {
              const num = s.outcomes.length + k + 1;
              return `
                <div class="roster-item" style="opacity:0.42; cursor:default; border-style:dashed;">
                  <div class="roster-meta">
                    <div class="roster-name">Seat #${num}</div>
                    <div class="roster-sub">Spin wheel to reveal</div>
                  </div>
                  <span class="roster-score" style="color:var(--text-muted)">—</span>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </main>
    `;
  }

  private renderStatBar(label: string, val: number): string {
    const color = val >= 75 ? '#34D399' : val >= 60 ? '#FBBF24' : '#FB7185';
    return `
      <div class="stat-bar-item">
        <div class="stat-bar-head"><span>${label}</span><strong>${val}</strong></div>
        <div class="stat-track">
          <div class="stat-fill" style="width:${val}%; background:${color};"></div>
        </div>
      </div>
    `;
  }

  private renderTutorial(s: UIStateSnapshot): string {
    const step = TUTORIAL_STEPS[s.tutorialStep] ?? TUTORIAL_STEPS[0];
    const isLast = s.tutorialStep >= TUTORIAL_STEPS.length - 1;
    return `
      <aside class="tutorial-card interactive" role="dialog" aria-label="Interactive Tutorial">
        <div class="tutorial-step-label">Guided Tour • Step ${s.tutorialStep + 1} of ${TUTORIAL_STEPS.length}</div>
        <h3 class="tutorial-title">${step.title}</h3>
        <p class="tutorial-body">${step.body}</p>
        <div class="tutorial-actions">
          <button class="btn-secondary" data-action="tutorial-skip">Skip Tutorial</button>
          <button class="btn-primary" data-action="tutorial-next">
            ${isLast ? 'Start Drafting' : 'Next Step'}
          </button>
        </div>
      </aside>
    `;
  }

  private renderConceptPopup(popup: ConceptPopup): string {
    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true">
        <div class="modal-card">
          <div class="title-eyebrow">New Concept</div>
          <h2 class="panel-title" style="margin-bottom:10px;">${popup.title}</h2>
          <p style="font-size:15px; line-height:1.55; color:var(--ivory); margin-bottom:12px;">${popup.body}</p>
          <div class="mentor-quote" style="margin-bottom:16px;">${popup.tip}</div>
          <div style="display:flex; justify-content:flex-end;">
            <button class="btn-primary" data-action="dismiss-concept">Got It!</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderMentorModal(s: UIStateSnapshot): string {
    if (!s.verdict) return '';
    const v = s.verdict;
    const isFinalRound = s.roundIndex >= ROUNDS.length - 1;
    const floorClass = v.leastAdvantaged.wellbeing >= s.shock.minFloorTarget ? 'good' : 'bad';
    const budgetClass = v.budgetBalance >= 0 ? 'good' : 'bad';

    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Sage Vera Feedback">
        <div class="modal-card">
          <div class="mentor-header">
            <div class="mentor-avatar" aria-hidden="true">V</div>
            <div>
              <div class="title-eyebrow" style="margin-bottom:2px;">Wise Philosopher Mentor • Sage Vera</div>
              <h2 class="panel-title">${v.headline}</h2>
            </div>
          </div>

          <div class="verdict-grid">
            <div class="metric-box">
              <span class="metric-label">Least-Advantaged</span>
              <span class="metric-val ${floorClass}">${v.leastAdvantaged.wellbeing} / 60+</span>
              <span class="metric-label" style="margin-top:2px;">${v.leastAdvantaged.archetype.name}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Average Wellbeing</span>
              <span class="metric-val">${v.avgWellbeing}</span>
              <span class="metric-label" style="margin-top:2px;">10 Citizens</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Budget Balance</span>
              <span class="metric-val ${budgetClass}">${v.budgetBalance >= 0 ? `+${v.budgetBalance}` : v.budgetBalance}</span>
              <span class="metric-label" style="margin-top:2px;">Goal: 0+</span>
            </div>
          </div>

          <div class="mentor-quote">“${v.message}”</div>

          <div style="display:flex; justify-content:flex-end; gap:10px; flex-wrap:wrap; margin-top:14px;">
            <button class="btn-secondary" data-action="revise">Revise Constitution</button>
            ${
              v.passed
                ? `<button class="btn-primary" data-action="next-round">
                    ${isFinalRound ? 'Complete Charter' : `Next: ${ROUNDS[s.roundIndex + 1].shortName}`}
                  </button>`
                : ''
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderCompleteModal(s: UIStateSnapshot): string {
    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Charter Complete">
        <div class="modal-card" style="text-align:center;">
          <div class="title-eyebrow">Constitutional Philosopher</div>
          <h2 class="title-heading" style="font-size:34px; margin-bottom:10px;">A Fair Society Forged!</h2>
          <p class="title-sub" style="margin-bottom:14px;">
            You guided your society through normal times, an Automation Wave, and a Compound Drought &amp; Medical Crisis—protecting even the least-advantaged citizen behind the Veil of Ignorance.
          </p>
          <div class="verdict-grid" style="margin-bottom:16px;">
            <div class="metric-box">
              <span class="metric-label">Final Fairness Score</span>
              <span class="metric-val good">${s.score}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Best Score</span>
              <span class="metric-val">${Math.max(s.score, s.bestScore)}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Shocks Cleared</span>
              <span class="metric-val good">3 / 3</span>
            </div>
          </div>
          <div class="mentor-quote" style="text-align:left;">
            “Real-world takeaway: Whenever you design rules for a classroom, team, or country, ask yourself—would this rule still feel fair if I didn't know which seat I'd get?” — Sage Vera
          </div>
          <div style="display:flex; justify-content:center; gap:12px; margin-top:16px;">
            <button class="btn-primary" data-action="play-again">Forge New Constitution</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGlossaryModal(focusTerm: string | null): string {
    const entries = Object.values(GLOSSARY);
    // Put focused term first if provided
    entries.sort((a, b) => {
      if (a.term === focusTerm) return -1;
      if (b.term === focusTerm) return 1;
      return 0;
    });

    return `
      <div class="modal-backdrop interactive" role="dialog" aria-modal="true" aria-label="Plain-Language Glossary">
        <div class="modal-card">
          <div class="panel-header" style="margin-bottom:8px;">
            <div>
              <div class="title-eyebrow" style="margin-bottom:2px;">Plain-Language Guide</div>
              <h2 class="panel-title">Fairness Glossary</h2>
            </div>
            <button class="icon-btn" data-action="close-glossary">Close</button>
          </div>
          <div class="glossary-list">
            ${entries
              .map(
                (e) => `
                  <div class="glossary-entry" style="${e.term === focusTerm ? 'border-color:var(--gold); background:rgba(245,158,11,0.14);' : ''}">
                    <div class="glossary-term">${e.term}</div>
                    <div class="glossary-def">${e.plainDefinition}</div>
                    <div style="font-size:12px; color:var(--gold-light); margin-top:4px;">Example: ${e.example}</div>
                  </div>
                `,
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }
}
