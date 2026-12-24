import {
  DOWNTURN_EVENT_GEN3,
  GENERATION_STORIES,
  GLOSSARY_TERMS,
  POLICY_PILLARS,
  TUTORIAL_STEPS,
} from './data';
import { CivicSimulation, getTaxConfig } from './simulation';
import { PillarId, TaxBracketId } from './types';

export interface SoundHooks {
  onGestureUnlock: () => void;
  playClick: () => void;
  playInvest: () => void;
  playAdvance: () => void;
  playDownturn: () => void;
  playMilestone: () => void;
  toggleMute: () => boolean;
  isMuted: () => boolean;
}

export class CivicUIController {
  private sim: CivicSimulation;
  private sfx: SoundHooks;
  private onGenerationAnimated: (celebrate: boolean) => void;

  private titleOverlay = document.getElementById('title-overlay')!;
  private hudRoot = document.getElementById('hud-root')!;
  private summaryOverlay = document.getElementById('summary-overlay')!;

  private modalBackdrop = document.getElementById('modal-backdrop')!;
  private modalBadge = document.getElementById('modal-badge')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalBody = document.getElementById('modal-body')!;
  private modalActions = document.getElementById('modal-actions')!;

  private glossaryBackdrop = document.getElementById('glossary-backdrop')!;
  private glossaryList = document.getElementById('glossary-list')!;
  private termPopover = document.getElementById('term-popover')!;
  private popoverTitle = document.getElementById('popover-title')!;
  private popoverDesc = document.getElementById('popover-desc')!;
  private popoverExample = document.getElementById('popover-example')!;

  private pillarListEl = document.getElementById('pillar-list')!;
  private btnAdvance = document.getElementById('btn-advance') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private tutorialBanner = document.getElementById('tutorial-banner')!;
  private tutBadge = document.getElementById('tut-badge')!;
  private tutTitle = document.getElementById('tut-title')!;
  private tutText = document.getElementById('tut-text')!;
  private tutNext = document.getElementById('tut-next') as HTMLButtonElement;
  private tutSkip = document.getElementById('tut-skip') as HTMLButtonElement;

  private tutorialIndex = 0;

  constructor(
    sim: CivicSimulation,
    sfx: SoundHooks,
    onGenerationAnimated: (celebrate: boolean) => void
  ) {
    this.sim = sim;
    this.sfx = sfx;
    this.onGenerationAnimated = onGenerationAnimated;
    this.buildGlossaryDrawer();
    this.bindEvents();
    this.syncAll();
  }

  private bindEvents(): void {
    // Start button
    const btnStart = document.getElementById('btn-start')!;
    btnStart.addEventListener('click', () => {
      this.sfx.onGestureUnlock();
      this.sfx.playAdvance();
      this.startFromTitle(true);
    });

    // Docked interactive tutorial controls
    this.tutSkip.addEventListener('click', () => {
      this.sfx.onGestureUnlock();
      this.sfx.playClick();
      this.tutorialBanner.classList.add('hidden');
    });

    this.tutNext.addEventListener('click', () => {
      this.sfx.onGestureUnlock();
      this.sfx.playClick();
      if (this.tutorialIndex >= TUTORIAL_STEPS.length - 1) {
        this.tutorialBanner.classList.add('hidden');
      } else {
        this.tutorialIndex += 1;
        this.renderTutorialStep();
      }
    });

    // Play again
    const btnPlayAgain = document.getElementById('btn-play-again')!;
    btnPlayAgain.addEventListener('click', () => {
      this.sfx.onGestureUnlock();
      this.sfx.playClick();
      this.sim.reset(true);
      this.summaryOverlay.classList.add('hidden');
      this.hudRoot.classList.remove('hidden');
      this.onGenerationAnimated(false);
      this.syncAll();
    });

    // Advance generation
    this.btnAdvance.addEventListener('click', () => {
      this.sfx.onGestureUnlock();
      this.handleAdvanceGeneration();
    });

    // Tax bracket buttons
    document.querySelectorAll<HTMLButtonElement>('.tax-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sfx.onGestureUnlock();
        const taxId = btn.dataset.tax as TaxBracketId;
        if (this.sim.setTaxBracket(taxId)) {
          this.sfx.playClick();
          this.syncAll();
          if (!this.sim.state.seenExplanations['tax-shift']) {
            this.sim.state.seenExplanations['tax-shift'] = true;
            this.showExplanationModal(
              'New System · Local Taxation',
              'badge-teal',
              'How Tax Shifts Fund Public Ladders',
              `<p>You adjusted the local tax bracket to <strong>${getTaxConfig(taxId).label}</strong>.</p>` +
                `<p>Cities rely on their <strong>Local Tax Base</strong> to pay for schools, libraries, buses, and broadband. Raising taxes gives you more revenue to invest in Cedar Creek right away, while lower taxes leave more money in private businesses—creating a real civic trade-off!</p>`,
              'Watch the dashed projection line on the chart to see how your extra budget affects next generation’s mobility.'
            );
          }
        }
      });
    });

    // Mute toggle
    this.btnMute.addEventListener('click', () => {
      this.sfx.onGestureUnlock();
      const muted = this.sfx.toggleMute();
      this.btnMute.textContent = muted ? 'Muted' : 'Sound On';
    });

    // Glossary drawer open/close
    document.getElementById('btn-glossary')!.addEventListener('click', () => {
      this.sfx.onGestureUnlock();
      this.sfx.playClick();
      this.glossaryBackdrop.classList.remove('hidden');
    });
    document.getElementById('btn-close-glossary')!.addEventListener('click', () => {
      this.sfx.playClick();
      this.glossaryBackdrop.classList.add('hidden');
    });
    this.glossaryBackdrop.addEventListener('click', (e) => {
      if (e.target === this.glossaryBackdrop) {
        this.glossaryBackdrop.classList.add('hidden');
      }
    });

    // Inline glossary term links (delegated)
    document.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const termBtn = target.closest<HTMLElement>('.term-link');
      if (termBtn && termBtn.dataset.term) {
        this.sfx.onGestureUnlock();
        this.sfx.playClick();
        this.openTermPopover(termBtn.dataset.term, termBtn);
        return;
      }
      if (!target.closest('#term-popover')) {
        this.termPopover.classList.add('hidden');
      }
    });

    document.getElementById('popover-close')!.addEventListener('click', () => {
      this.termPopover.classList.add('hidden');
    });

    // Keyboard shortcuts for accessibility & quick planning
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.termPopover.classList.add('hidden');
        this.glossaryBackdrop.classList.add('hidden');
        return;
      }
      if (this.sim.state.screen !== 'playing') return;
      if (!this.modalBackdrop.classList.contains('hidden')) return;

      const keyMap: Record<string, PillarId> = {
        '1': 'literacy',
        '2': 'transit',
        '3': 'broadband',
        '4': 'apprenticeship',
        ArrowRight: 'literacy',
        ArrowUp: 'transit',
        d: 'literacy',
        w: 'transit',
      };
      const pillar = keyMap[e.key];
      if (pillar) {
        this.sfx.onGestureUnlock();
        if (this.sim.adjustPillar(pillar, 1)) {
          this.sfx.playInvest();
          this.syncAll();
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        this.sfx.onGestureUnlock();
        if (this.sim.adjustPillar('literacy', -1)) {
          this.sfx.playClick();
          this.syncAll();
        }
      } else if (e.key === ' ' && document.activeElement === document.body) {
        e.preventDefault();
        this.sfx.onGestureUnlock();
        if (this.sim.adjustPillar('broadband', 1)) {
          this.sfx.playInvest();
          this.syncAll();
        }
      }
    });
  }

  public startFromTitle(showTutorial: boolean): void {
    this.sim.start();
    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
    this.onGenerationAnimated(false);
    this.syncAll();

    if (showTutorial && !this.sim.state.seenExplanations['tutorial']) {
      this.sim.state.seenExplanations['tutorial'] = true;
      this.tutorialIndex = 0;
      this.renderTutorialStep();
    }
  }

  private renderTutorialStep(): void {
    const step = TUTORIAL_STEPS[this.tutorialIndex];
    if (!step) {
      this.tutorialBanner.classList.add('hidden');
      return;
    }

    const shortSteps = [
      'Maya & Leo both start with 92 Talent, yet begin 46 pts apart due to neighborhood funding. Invest your $12M budget on the right!',
      'Tap + / − on Literacy, Transit, or Broadband and watch the dashed projection line rise on the Mobility Curve chart.',
      'Adjust the Local Tax Bracket to raise extra revenue, watch for Gen 3 downturns, and tap Simulate Generation when ready!',
    ];

    this.tutBadge.textContent = `Guide ${this.tutorialIndex + 1} / ${TUTORIAL_STEPS.length}`;
    this.tutTitle.textContent = step.title;
    this.tutText.textContent = shortSteps[this.tutorialIndex] ?? step.callout;
    this.tutNext.textContent =
      this.tutorialIndex === TUTORIAL_STEPS.length - 1 ? 'Done ✓' : 'Next →';
    this.tutorialBanner.classList.remove('hidden');
  }

  public handleAdvanceGeneration(): void {
    const result = this.sim.advanceGeneration();
    this.syncAll();

    if (result.completed) {
      this.sfx.playMilestone();
      this.onGenerationAnimated(true);
      this.showSummaryScreen();
      return;
    }

    if (result.triggeredDownturn) {
      this.sfx.playDownturn();
      this.onGenerationAnimated(false);
      this.showDownturnModal();
      return;
    }

    const bigProgress = result.gapClosedDelta >= 6;
    if (bigProgress) {
      this.sfx.playMilestone();
    } else {
      this.sfx.playAdvance();
    }
    this.onGenerationAnimated(bigProgress);

    // Automated Gen 2 explanation for Apprenticeship Bridges & Social Capital
    if (
      this.sim.state.generation === 2 &&
      !this.sim.state.seenExplanations['apprenticeships']
    ) {
      this.sim.state.seenExplanations['apprenticeships'] = true;
      this.showExplanationModal(
        'Unlocked · Generation 2',
        'badge-teal',
        'Apprenticeship Bridges & Social Capital',
        '<p><strong>Apprenticeship Bridges</strong> are now unlocked in your Policy Panel!</p>' +
          '<p>Sociologists call helpful networks of mentors, teachers, and career contacts <strong>Social Capital</strong>. Even the brightest student benefits from someone who can review a résumé or open a door to an internship.</p>',
        'Try investing in Apprenticeship Bridges alongside Literacy or Transit to rapidly boost Cedar Creek’s mentorship score!'
      );
    }
  }

  private showDownturnModal(): void {
    const ev = DOWNTURN_EVENT_GEN3;
    this.modalBadge.className = 'modal-badge badge-downturn';
    this.modalBadge.textContent = ev.badge;
    this.modalTitle.textContent = ev.title;
    this.modalBody.innerHTML =
      `<p>${ev.description}</p>` +
      `<div class="modal-callout"><strong>Real-World Civic Context:</strong> During recessions, cities lose property and sales tax revenue right when families need public schools and transit most. Choose your policy response carefully:</div>`;

    this.modalActions.innerHTML = '';
    for (const choice of ev.choices) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-title">${choice.title}</span><span class="choice-effect">${choice.effectSummary}</span>`;
      btn.addEventListener('click', () => {
        this.sfx.playClick();
        this.sim.applyDownturnChoice(choice);
        this.modalBackdrop.classList.add('hidden');
        this.syncAll();
        this.showExplanationModal(
          'Policy Impact · Generation 3',
          'badge-teal',
          'Civic Trade-Off Recorded',
          `<p>${choice.civicLesson}</p>`,
          'Now allocate your remaining Generation 3 budget to keep Cedar Creek moving forward.'
        );
      });
      this.modalActions.appendChild(btn);
    }

    this.modalBackdrop.classList.remove('hidden');
  }

  private showExplanationModal(
    badge: string,
    badgeClass: string,
    title: string,
    bodyHtml: string,
    callout: string
  ): void {
    this.modalBadge.className = `modal-badge ${badgeClass}`;
    this.modalBadge.textContent = badge;
    this.modalTitle.textContent = title;
    this.modalBody.innerHTML = `${bodyHtml}<div class="modal-callout">${callout}</div>`;
    this.modalActions.innerHTML = '';

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'btn-primary';
    okBtn.textContent = 'Got It';
    okBtn.addEventListener('click', () => {
      this.sfx.playClick();
      this.modalBackdrop.classList.add('hidden');
    });
    this.modalActions.appendChild(okBtn);
    this.modalBackdrop.classList.remove('hidden');
  }

  private showSummaryScreen(): void {
    const s = this.sim.state;
    const startGap = s.history[0]?.gap ?? 46;
    const endGap = this.sim.getGap();
    const closedBy = startGap - endGap;

    let grade = 'B';
    let headline = 'Meaningful Progress Across Generations';
    if (endGap <= 10) {
      grade = 'A+';
      headline = 'Equitable Opportunity Ladder Achieved!';
    } else if (endGap <= 18) {
      grade = 'A';
      headline = 'Major Opportunity Gap Narrowed!';
    } else if (endGap <= 28) {
      grade = 'B+';
      headline = 'Steady Gains, Structural Gaps Remain';
    } else {
      grade = 'C+';
      headline = 'Persistent Neighborhood Stratification';
    }

    document.getElementById('summary-badge')!.textContent = `5-Generation Civic Report · Grade ${grade}`;
    document.getElementById('summary-heading')!.textContent = headline;

    const topPillar = POLICY_PILLARS.slice().sort(
      (a, b) => s.cumulativeInvested[b.id] - s.cumulativeInvested[a.id]
    )[0];

    document.getElementById('summary-content')!.innerHTML = `
      <div class="summary-grid">
        <div class="summary-stat">
          <div class="summary-stat-val mono">${startGap} → ${endGap}</div>
          <div class="summary-stat-lbl">Opportunity Gap (${closedBy >= 0 ? `−${closedBy}` : `+${Math.abs(closedBy)}`} pts)</div>
        </div>
        <div class="summary-stat">
          <div class="summary-stat-val mono">${s.neighborhoodB.mobilityIndex} / 98</div>
          <div class="summary-stat-lbl">Cedar Creek Gen 5 Mobility</div>
        </div>
        <div class="summary-stat">
          <div class="summary-stat-val mono">${s.score}</div>
          <div class="summary-stat-lbl">Civic Equity Score</div>
        </div>
      </div>
      <div class="summary-takeaways">
        <strong>Real-World Civic Takeaways:</strong>
        <ul>
          <li><strong>Equal Talent, Different Ladders:</strong> Both Maya’s and Leo’s families started at 92 Talent. Public investments in schools, transit, broadband, and mentors determined how far that talent could climb.</li>
          <li><strong>Your Strongest Investment:</strong> ${topPillar.icon} <strong>${topPillar.name}</strong> (${s.cumulativeInvested[topPillar.id]} units funded) — ${topPillar.realWorldNote}</li>
          <li><strong>Navigating Downturns:</strong> ${s.lastDecisionNote || 'Balanced public revenue helped keep classrooms open across economic cycles.'}</li>
        </ul>
      </div>
    `;

    this.summaryOverlay.classList.remove('hidden');
  }

  private buildGlossaryDrawer(): void {
    this.glossaryList.innerHTML = Object.values(GLOSSARY_TERMS)
      .map(
        (t) => `
        <div class="glossary-item">
          <div class="glossary-term">${t.term}</div>
          <div class="glossary-def">${t.definition}</div>
          <div class="glossary-ex">${t.example}</div>
        </div>`
      )
      .join('');
  }

  private openTermPopover(termId: string, anchor: HTMLElement): void {
    const term = GLOSSARY_TERMS[termId];
    if (!term) return;

    this.popoverTitle.textContent = term.term;
    this.popoverDesc.textContent = term.definition;
    this.popoverExample.textContent = term.example;

    this.termPopover.classList.remove('hidden');
    const rect = anchor.getBoundingClientRect();
    const popRect = this.termPopover.getBoundingClientRect();
    const left = Math.max(
      12,
      Math.min(window.innerWidth - popRect.width - 12, rect.left)
    );
    const top =
      rect.bottom + popRect.height + 12 < window.innerHeight
        ? rect.bottom + 8
        : Math.max(12, rect.top - popRect.height - 8);

    this.termPopover.style.left = `${left}px`;
    this.termPopover.style.top = `${top}px`;
  }

  public syncAll(): void {
    const s = this.sim.state;
    const gap = this.sim.getGap();
    const tax = getTaxConfig(s.taxBracket);

    // Top HUD
    document.getElementById('hud-gen-pill')!.textContent = `Gen ${s.generation} / ${s.maxGenerations}`;
    const econPill = document.getElementById('hud-economy-pill')!;
    if (s.inDownturn) {
      econPill.textContent = 'Economic Downturn';
      econPill.className = 'pill pill-warn';
    } else {
      econPill.textContent = 'Steady Economy';
      econPill.className = 'pill pill-good';
    }

    document.getElementById('hud-budget')!.textContent = `$${s.budgetRemaining}M`;
    document.getElementById('panel-budget-pill')!.textContent = `$${s.budgetRemaining}M left`;

    const gapEl = document.getElementById('hud-gap')!;
    gapEl.textContent = `${gap} pts`;
    gapEl.className = `metric-value mono ${
      gap <= 18 ? 'gap-good' : gap <= 32 ? 'gap-mid' : 'gap-warn'
    }`;

    document.getElementById('hud-tax')!.textContent = `${tax.ratePercent}%`;
    document.getElementById('tax-revenue-note')!.textContent = `${tax.label.split(' ')[0]} · ${
      tax.revenueDelta >= 0 ? `+$${tax.revenueDelta}M` : `-$${Math.abs(tax.revenueDelta)}M`
    }`;
    document.getElementById('tax-tradeoff-copy')!.textContent = tax.tradeoffText;

    document.querySelectorAll<HTMLButtonElement>('.tax-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tax === s.taxBracket);
    });

    // Neighborhood cards
    this.syncNeighborhoodCard('a', s.neighborhoodA.mobilityIndex, s.neighborhoodA.schoolFunding, s.neighborhoodA.transitAccess, s.neighborhoodA.mentorship);
    this.syncNeighborhoodCard('b', s.neighborhoodB.mobilityIndex, s.neighborhoodB.schoolFunding, s.neighborhoodB.transitAccess, s.neighborhoodB.mentorship);

    const stories = GENERATION_STORIES[s.generation] ?? GENERATION_STORIES[1];
    document.getElementById('story-a')!.textContent = stories.a;
    document.getElementById('story-b')!.textContent =
      s.neighborhoodB.mobilityIndex >= 50 || s.budgetRemaining < s.budgetTotal
        ? stories.bHigh
        : stories.bLow;

    // Policy Pillars
    this.renderPillars();

    // Advance CTA
    if (s.generation >= s.maxGenerations) {
      this.btnAdvance.textContent = 'View Final Report';
      this.btnAdvance.disabled = true;
    } else if (s.generation === s.maxGenerations - 1) {
      this.btnAdvance.textContent = 'Simulate Final Generation →';
      this.btnAdvance.disabled = false;
    } else {
      this.btnAdvance.textContent = `Simulate Generation ${s.generation + 1} →`;
      this.btnAdvance.disabled = false;
    }
  }

  private syncNeighborhoodCard(
    key: 'a' | 'b',
    score: number,
    school: number,
    transit: number,
    mentor: number
  ): void {
    document.getElementById(`score-${key}`)!.textContent = `${score}`;
    (document.getElementById(`bar-${key}-school`) as HTMLElement).style.width = `${school}%`;
    document.getElementById(`val-${key}-school`)!.textContent = `${school}`;
    (document.getElementById(`bar-${key}-transit`) as HTMLElement).style.width = `${transit}%`;
    document.getElementById(`val-${key}-transit`)!.textContent = `${transit}`;
    (document.getElementById(`bar-${key}-mentor`) as HTMLElement).style.width = `${mentor}%`;
    document.getElementById(`val-${key}-mentor`)!.textContent = `${mentor}`;
  }

  private renderPillars(): void {
    const s = this.sim.state;
    this.pillarListEl.innerHTML = '';

    for (const p of POLICY_PILLARS) {
      const locked = s.generation < p.unlockGen;
      const lvl = s.allocations[p.id];
      const card = document.createElement('div');
      card.className = `pillar-card${locked ? ' locked' : ''}${lvl > 0 ? ' invested' : ''}`;

      const pipsHtml = Array.from({ length: p.maxLevelPerGen }, (_, i) =>
        `<span class="pip${i < lvl ? ' filled' : ''}"></span>`
      ).join('');

      card.innerHTML = `
        <div class="pillar-top">
          <div class="pillar-name-wrap">
            <span class="pillar-icon" aria-hidden="true">${p.icon}</span>
            <span class="pillar-name">${p.name}</span>
          </div>
          <span class="pillar-cost mono">${locked ? `Gen ${p.unlockGen}` : `$${p.costPerLevel}M / step`}</span>
        </div>
        <p class="pillar-desc">${p.shortDesc}</p>
        <div class="pillar-controls">
          <div class="pillar-pips" aria-hidden="true">${pipsHtml}</div>
          <div class="pillar-btns">
            <button class="step-btn" data-pillar="${p.id}" data-delta="-1" type="button" aria-label="Decrease ${p.name}" ${!this.sim.canAdjustPillar(p.id, -1) ? 'disabled' : ''}>−</button>
            <span class="step-val mono">$${lvl * p.costPerLevel}M</span>
            <button class="step-btn" data-pillar="${p.id}" data-delta="1" type="button" aria-label="Increase ${p.name}" ${!this.sim.canAdjustPillar(p.id, 1) ? 'disabled' : ''}>+</button>
          </div>
        </div>
      `;

      card.querySelectorAll<HTMLButtonElement>('.step-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sfx.onGestureUnlock();
          const pid = btn.dataset.pillar as PillarId;
          const delta = Number(btn.dataset.delta);
          if (this.sim.adjustPillar(pid, delta)) {
            if (delta > 0) this.sfx.playInvest();
            else this.sfx.playClick();
            this.syncAll();
          }
        });
      });

      this.pillarListEl.appendChild(card);
    }
  }
}
