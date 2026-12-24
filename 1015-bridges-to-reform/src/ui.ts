import { CAMPAIGNS, GLOSSARY_ENTRIES, TESTIMONY_OPTIONS, TUTORIAL_STEPS } from './data';
import { civicAudio } from './audio';
import type { CivicGameEngine } from './engine';
import type { CampaignId, CivicGameState } from './types';

export class CivicUIController {
  private root: HTMLElement;
  private engine: CivicGameEngine;
  private glossaryOpen = false;

  constructor(root: HTMLElement, engine: CivicGameEngine) {
    this.root = root;
    this.engine = engine;
    this.engine.on('stateChanged', (state) => this.render(state));
    this.render(this.engine.state);
  }

  public toggleGlossary(): void {
    this.glossaryOpen = !this.glossaryOpen;
    civicAudio.playClick();
    this.render(this.engine.state);
  }

  private render(state: CivicGameState): void {
    if (state.screen === 'title') {
      this.root.innerHTML = this.buildTitleHTML(state) + (this.glossaryOpen ? this.buildGlossaryModalHTML() : '');
      this.bindTitleEvents();
      this.bindGlossaryEvents();
      return;
    }

    const hasModal = Boolean(
      this.glossaryOpen ||
      state.pendingExplainer ||
      state.activeRoadblock ||
      state.hearing.active ||
      state.screen === 'gameover'
    );

    const parts: string[] = [];
    if (!hasModal) {
      parts.push(this.buildTopHudHTML(state));
      parts.push(this.buildBottomDockHTML(state));
    }

    if (this.glossaryOpen) {
      parts.push(this.buildGlossaryModalHTML());
    } else if (state.pendingExplainer) {
      parts.push(this.buildExplainerModalHTML(state));
    } else if (state.activeRoadblock) {
      parts.push(this.buildRoadblockModalHTML(state));
    } else if (state.hearing.active) {
      parts.push(this.buildHearingModalHTML(state));
    } else if (state.screen === 'gameover') {
      parts.push(this.buildGameOverModalHTML(state));
    }

    this.root.innerHTML = parts.join('');
    this.bindGameplayEvents(state);
    this.bindGlossaryEvents();
  }

  private buildTitleHTML(state: CivicGameState): string {
    const cleanAir = CAMPAIGNS.clean_air;
    const library = CAMPAIGNS.library;
    const prof = this.engine.profile;

    return `
      <div class="title-overlay" role="dialog" aria-label="Bridges to Reform Title Screen">
        <div class="title-poster">
          <span class="title-kicker">5-Year Civic-History Strategy · Crisis Timeline Map</span>
          <div class="title-header-row">
            <img class="title-emblem" src="assets/sprites/civic_emblem.png" alt="Bridges to Reform Crest">
            <div class="title-heading-group">
              <h1 class="title-main">Bridges to Reform</h1>
              <p class="title-sub">
                Turn neighborhood grievances into lasting city law through grassroots organizing,
                coalition bridges, and disciplined nonviolent strategy.
              </p>
            </div>
          </div>

          <div class="campaign-grid">
            <button type="button" class="campaign-option ${state.campaignId === 'clean_air' ? 'selected' : ''}" data-campaign="clean_air">
              <span class="campaign-badge">${cleanAir.badge}</span>
              <h2 class="campaign-title">${cleanAir.title}</h2>
              <p class="campaign-desc">${cleanAir.summary}</p>
            </button>
            <button type="button" class="campaign-option ${state.campaignId === 'library' ? 'selected' : ''}" data-campaign="library">
              <span class="campaign-badge">${library.badge}</span>
              <h2 class="campaign-title">${library.title}</h2>
              <p class="campaign-desc">${library.summary}</p>
            </button>
          </div>

          <div class="title-actions">
            <button type="button" id="btn-start-game" class="btn btn-primary title-start-btn">
              Start Campaign
            </button>
            <button type="button" id="btn-title-glossary" class="btn">
              Civic Glossary
            </button>
            <button type="button" id="btn-title-mute" class="btn">
              ${civicAudio.isMuted() ? 'Audio: Off' : 'Audio: On'}
            </button>
          </div>

          <div class="title-record">
            <span>Reforms Passed: <strong>${prof.victories}</strong></span>
            <span>Best Score: <strong>${prof.bestScore}</strong></span>
            <span>Interactive K–12 Tutorial Included</span>
          </div>
        </div>
      </div>
    `;
  }

  private buildTopHudHTML(state: CivicGameState): string {
    const sigPct = Math.min(100, Math.round((state.signatures / state.signatureGoal) * 100));
    const tpPips = Array.from({ length: state.maxTp }, (_, i) =>
      `<span class="tp-pip ${i < state.tp ? 'filled' : ''}" aria-hidden="true"></span>`
    ).join('');
    const bridgeDots = state.groups
      .map((g) => `<span class="bridge-dot ${g.connected ? 'active' : ''}" title="${g.name}"></span>`)
      .join('');

    return `
      <header class="hud-top">
        <div class="hud-masthead interactive">
          <div class="hud-date-pill">YEAR ${state.year} · Q${state.quarter}</div>

          <div class="hud-stats-group">
            <div class="hud-stat">
              <div class="hud-stat-label"><span>Tactical Pts</span><span class="hud-stat-value">${state.tp}/${state.maxTp}</span></div>
              <div class="hud-tp-pips">${tpPips}</div>
            </div>

            <div class="hud-stat">
              <div class="hud-stat-label"><span>Momentum</span><span class="hud-stat-value">${state.momentum}%</span></div>
              <div class="hud-bar-track"><div class="hud-bar-fill hud-bar-momentum" style="width:${state.momentum}%"></div></div>
            </div>

            <div class="hud-stat">
              <div class="hud-stat-label"><span>Signatures</span><span class="hud-stat-value">${state.signatures}/${state.signatureGoal}</span></div>
              <div class="hud-bar-track"><div class="hud-bar-fill hud-bar-signatures" style="width:${sigPct}%"></div></div>
            </div>

            <div class="hud-stat">
              <div class="hud-stat-label"><span>Bridges</span><span class="hud-stat-value">${state.bridgesCount}/${state.groups.length}</span></div>
              <div class="hud-bridges-dots">${bridgeDots}</div>
            </div>
          </div>
        </div>

        <div class="hud-controls interactive">
          <button type="button" id="btn-glossary" class="btn btn-sm" title="Open Civic Glossary (G)">Glossary</button>
          <button type="button" id="btn-tutorial" class="btn btn-sm" title="Replay Interactive Guide">Guide</button>
          <button type="button" id="btn-mute" class="btn btn-sm" title="Toggle Audio (M)">${civicAudio.isMuted() ? 'Unmute' : 'Audio'}</button>
        </div>
      </header>
    `;
  }

  private buildTutorialDockHTML(state: CivicGameState): string {
    const info = TUTORIAL_STEPS.find((t) => t.step === state.tutorialStep);
    if (!info) return '';
    const isInteractiveStep = state.tutorialStep === 3;

    return `
      <aside class="tutorial-dock interactive" aria-live="polite">
        <div class="tutorial-copy">
          <span class="tutorial-step-tag">${info.label}</span>
          <p class="tutorial-text">${info.text}</p>
        </div>
        <div class="tutorial-actions">
          ${
            !isInteractiveStep
              ? `<button type="button" id="btn-tut-next" class="btn btn-gold btn-sm">${state.tutorialStep === 4 ? 'Got It!' : 'Next'}</button>`
              : ''
          }
          <button type="button" id="btn-tut-skip" class="btn btn-sm">Skip</button>
        </div>
      </aside>
    `;
  }

  private buildBottomDockHTML(state: CivicGameState): string {
    const mult = this.engine.getSignatureMultiplier();
    const canVote = state.signatures >= state.signatureGoal;
    const isFinalQuarter = state.quarterIndex >= 19;

    const cardsHTML = state.hand
      .map((card) => {
        const disabled =
          card.playedThisTurn ||
          state.tp < card.cost ||
          Boolean(state.activeRoadblock) ||
          state.hearing.active;
        const projSig = Math.round(card.signatures * mult);
        const highlight = state.tutorialStep === 3 && !disabled ? 'tutorial-highlight' : '';

        return `
          <button type="button" class="strategy-card ${highlight}" data-category="${card.category}" data-card-id="${card.instanceId}" ${disabled ? 'disabled' : ''}>
            <div class="card-top-bar">
              <img class="card-icon" src="${card.icon}" alt="">
              <div class="card-title-wrap">
                <div class="card-category">${card.category}</div>
                <h3 class="card-title">${card.title}</h3>
              </div>
              <span class="card-cost">${card.playedThisTurn ? 'DONE' : `${card.cost} TP`}</span>
            </div>
            <div class="card-effects">
              <span class="effect-pill sig">+${projSig} Signatures</span>
              <span class="effect-pill mom">+${card.momentum}% Momentum</span>
              ${card.buildsBridge ? `<span class="effect-pill bridge">+1 Bridge</span>` : ''}
            </div>
            <div class="card-realworld"><strong>Real-World Tool:</strong> ${card.realWorldTool}</div>
          </button>
        `;
      })
      .join('');

    return `
      <section class="hud-bottom">
        <div class="quarter-log-strip interactive">${state.lastLog}</div>
        <div class="dock-row">
          <div class="cards-hand interactive">
            ${cardsHTML}
          </div>
          <div class="turn-actions-col interactive">
            <button type="button" id="btn-call-vote" class="btn ${canVote ? 'btn-forest btn-pulse' : ''}" ${!canVote || state.activeRoadblock ? 'disabled' : ''}>
              ${canVote ? 'Call Council Vote' : `Vote (${state.signatures}/${state.signatureGoal})`}
            </button>
            <button type="button" id="btn-advance-quarter" class="btn btn-primary" ${state.activeRoadblock || state.hearing.active ? 'disabled' : ''}>
              ${isFinalQuarter ? 'Final Deadline →' : 'Advance Quarter →'}
            </button>
          </div>
        </div>
      </section>
    `;
  }

  private buildExplainerModalHTML(state: CivicGameState): string {
    const exp = state.pendingExplainer;
    if (!exp) return '';
    return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="${exp.icon}" alt="">
            <div>
              <div class="modal-kicker forest">${exp.kicker}</div>
              <h2 class="modal-title">${exp.title}</h2>
            </div>
          </div>
          <p class="modal-body">${exp.body}</p>
          <div class="realworld-box">
            <strong>Real-World Civic Connection</strong>
            ${exp.realWorldConnection}
          </div>
          <div class="modal-footer">
            <button type="button" id="btn-dismiss-explainer" class="btn btn-primary">Continue Strategy</button>
          </div>
        </div>
      </div>
    `;
  }

  private buildRoadblockModalHTML(state: CivicGameState): string {
    const rb = state.activeRoadblock;
    if (!rb) return '';
    const choicesHTML = rb.choices
      .map((ch) => {
        const cantAfford = state.tp < ch.cost;
        return `
          <button type="button" class="choice-btn" data-roadblock-choice="${ch.id}" ${cantAfford ? 'disabled' : ''}>
            <div class="choice-header">
              <span class="choice-title">${ch.title}</span>
              <span class="card-cost">${ch.cost === 0 ? '0 TP' : `${ch.cost} TP`}</span>
            </div>
            <div class="choice-desc">${ch.description}</div>
          </button>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel roadblock">
          <div class="modal-header">
            <img class="modal-icon" src="assets/sprites/icon_roadblock.png" alt="">
            <div>
              <div class="modal-kicker">${rb.type} · Year ${state.year} Q${state.quarter}</div>
              <h2 class="modal-title">${rb.title}</h2>
            </div>
          </div>
          <p class="modal-body">${rb.description}</p>
          <div class="realworld-box">
            <strong>How This Works in Real Cities</strong>
            ${rb.realWorldExplanation}
          </div>
          <div class="choices-list">
            ${choicesHTML}
          </div>
        </div>
      </div>
    `;
  }

  private buildHearingModalHTML(state: CivicGameState): string {
    const h = state.hearing;
    const campaign = CAMPAIGNS[state.campaignId];
    const seatsHTML = h.seats
      .map(
        (s) => `
          <div class="council-seat ${s.vote}">
            <div class="council-name">${s.name}</div>
            <div class="council-vote">${s.vote === 'pending' ? 'WAIT' : s.vote.toUpperCase()}</div>
          </div>
        `
      )
      .join('');

    const bodyContent =
      h.phase === 'testimony'
        ? `
          <p class="modal-body">
            Your verified petition put the <strong>${campaign.billName}</strong> on the City Council docket!
            You need at least <strong>3 of 5 Aye votes</strong> to pass. Choose your final public testimony:
          </p>
          <div class="choices-list">
            ${TESTIMONY_OPTIONS.map((t) => {
              const locked = Boolean(t.requiresBridges && state.bridgesCount < t.requiresBridges);
              return `
                <button type="button" class="choice-btn" data-testimony="${t.id}" ${locked ? 'disabled' : ''}>
                  <div class="choice-header">
                    <span class="choice-title">${t.title}</span>
                    <span class="card-cost">${locked ? `Needs ${t.requiresBridges} Bridges` : 'Deliver Testimony'}</span>
                  </div>
                  <div class="choice-desc">${t.description}</div>
                </button>
              `;
            }).join('')}
          </div>
        `
        : `
          <p class="modal-body">
            <strong>Final Tally: ${h.ayes} Aye – ${5 - h.ayes} Nay.</strong>
            ${
              h.passed
                ? 'A majority of the City Council voted YES! Your 5-year civic movement is now lasting local law.'
                : 'The vote fell short of a majority. Broadening your Coalition Bridges and Momentum will sway undecided Council members.'
            }
          </p>
          <div class="modal-footer">
            <button type="button" id="btn-finish-hearing" class="btn ${h.passed ? 'btn-forest' : 'btn-primary'}">
              ${h.passed ? 'View Historic Victory Edition' : 'Return to Campaign'}
            </button>
          </div>
        `;

    return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="assets/sprites/civic_emblem.png" alt="">
            <div>
              <div class="modal-kicker navy">City Hall · Legislative Hearing</div>
              <h2 class="modal-title">${campaign.billName}</h2>
            </div>
          </div>
          <div class="council-grid">${seatsHTML}</div>
          ${bodyContent}
        </div>
      </div>
    `;
  }

  private buildGameOverModalHTML(state: CivicGameState): string {
    const campaign = CAMPAIGNS[state.campaignId];
    return `
      <div class="modal-backdrop" role="dialog" aria-modal="true">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="${state.victory ? 'assets/sprites/civic_emblem.png' : 'assets/sprites/icon_roadblock.png'}" alt="">
            <div>
              <div class="modal-kicker ${state.victory ? 'forest' : ''}">
                ${state.victory ? 'SPECIAL EDITION · REFORM ENACTED' : 'CAMPAIGN ARCHIVE · MOVEMENT PAUSED'}
              </div>
              <h2 class="modal-title">${state.victory ? 'Reform Passed Into Law!' : 'Movement Fell Short'}</h2>
            </div>
          </div>
          <p class="modal-body">${state.endReason}</p>
          <div class="summary-stats">
            <div class="summary-box">
              <div class="summary-val">${state.signatures}</div>
              <div class="summary-lbl">Signatures</div>
            </div>
            <div class="summary-box">
              <div class="summary-val">${state.bridgesCount}/${state.groups.length}</div>
              <div class="summary-lbl">Coalition Bridges</div>
            </div>
            <div class="summary-box">
              <div class="summary-val">${state.score}</div>
              <div class="summary-lbl">Civic Score</div>
            </div>
          </div>
          <div class="realworld-box">
            <strong>Real-World Civic Takeaway</strong>
            ${campaign.realWorldContext}
          </div>
          <div class="modal-footer">
            <button type="button" id="btn-end-title" class="btn">Switch Campaign</button>
            <button type="button" id="btn-end-replay" class="btn btn-primary">Play Again</button>
          </div>
        </div>
      </div>
    `;
  }

  private buildGlossaryModalHTML(): string {
    const items = GLOSSARY_ENTRIES.map(
      (entry) => `
        <div class="glossary-item">
          <h3 class="glossary-term">${entry.term} <span class="effect-pill">${entry.category}</span></h3>
          <p class="glossary-def">${entry.definition}</p>
          <p class="glossary-example">${entry.example}</p>
        </div>
      `
    ).join('');

    return `
      <div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Civic Glossary">
        <div class="modal-panel">
          <div class="modal-header">
            <img class="modal-icon" src="assets/sprites/icon_petition.png" alt="">
            <div>
              <div class="modal-kicker navy">K–12 Plain-Language Reference</div>
              <h2 class="modal-title">Civic Strategy Glossary</h2>
            </div>
          </div>
          <div class="glossary-list">${items}</div>
          <div class="modal-footer">
            <button type="button" id="btn-close-glossary" class="btn btn-primary">Close Glossary</button>
          </div>
        </div>
      </div>
    `;
  }

  private bindTitleEvents(): void {
    this.root.querySelectorAll<HTMLButtonElement>('.campaign-option').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.campaign as CampaignId;
        if (id) this.engine.selectCampaign(id);
      });
    });

    this.root.querySelector('#btn-start-game')?.addEventListener('click', () => {
      this.engine.startNewCampaign();
    });

    this.root.querySelector('#btn-title-glossary')?.addEventListener('click', () => {
      this.toggleGlossary();
    });

    this.root.querySelector('#btn-title-mute')?.addEventListener('click', () => {
      civicAudio.toggleMute();
      this.render(this.engine.state);
    });
  }

  private bindGameplayEvents(state: CivicGameState): void {
    this.root.querySelector('#btn-glossary')?.addEventListener('click', () => {
      this.toggleGlossary();
    });

    this.root.querySelector('#btn-tutorial')?.addEventListener('click', () => {
      this.engine.restartTutorial();
    });

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      civicAudio.toggleMute();
      this.render(this.engine.state);
    });

    this.root.querySelector('#btn-tut-next')?.addEventListener('click', () => {
      this.engine.advanceTutorial();
    });

    this.root.querySelector('#btn-tut-skip')?.addEventListener('click', () => {
      this.engine.skipTutorial();
    });

    this.root.querySelectorAll<HTMLButtonElement>('.strategy-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cardId;
        if (id) this.engine.playCard(id);
      });
    });

    this.root.querySelector('#btn-advance-quarter')?.addEventListener('click', () => {
      this.engine.advanceQuarter();
    });

    this.root.querySelector('#btn-call-vote')?.addEventListener('click', () => {
      this.engine.openLegislativeHearing();
    });

    this.root.querySelector('#btn-dismiss-explainer')?.addEventListener('click', () => {
      this.engine.dismissExplainer();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-roadblock-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.roadblockChoice;
        if (id) this.engine.resolveRoadblock(id);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-testimony]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.testimony;
        if (id) this.engine.submitTestimony(id);
      });
    });

    this.root.querySelector('#btn-finish-hearing')?.addEventListener('click', () => {
      this.engine.finalizeHearing();
    });

    this.root.querySelector('#btn-end-replay')?.addEventListener('click', () => {
      this.engine.startNewCampaign(state.campaignId, false);
    });

    this.root.querySelector('#btn-end-title')?.addEventListener('click', () => {
      this.engine.returnToTitle();
    });
  }

  private bindGlossaryEvents(): void {
    this.root.querySelector('#btn-close-glossary')?.addEventListener('click', () => {
      this.glossaryOpen = false;
      civicAudio.playClick();
      this.render(this.engine.state);
    });
  }
}
