import {
  DIALECT_RULES,
  GLOSSARY_TERMS,
  SCENARIOS,
  SCENARIO_ORDER,
  TUTORIAL_STEPS
} from '../data/linguistics';
import {
  DialogueChoice,
  DialectRule,
  GlossaryTerm,
  SavedProgress,
  ScenarioId,
  ScreenMode
} from '../types';

export interface OverlayCallbacks {
  onStartFieldwork: () => void;
  onExploreMap: () => void;
  onSelectScenario: (id: ScenarioId) => void;
  onOpenMap: () => void;
  onToggleMute: () => boolean;
  onChooseResponse: (choice: DialogueChoice) => void;
  onAdvanceTurn: () => void;
  onCollectRule: (ruleId: string) => void;
  onFinishTutorial: () => void;
  onDismissConcept: (conceptId: string) => void;
  onPlayAgain: () => void;
  onSfx: (name: 'pop' | 'comfort' | 'hint' | 'notebook' | 'transition' | 'fanfare') => void;
}

export interface OverlayRenderState {
  mode: ScreenMode;
  activeScenario: ScenarioId | null;
  turnIndex: number;
  comfort: number;
  progress: SavedProgress;
  tutorialStep: number; // 0 = hidden, 1..3 = active step
  activeFeedback: {
    choice: DialogueChoice;
    canAdvance: boolean;
  } | null;
  activeConceptPopup: GlossaryTerm | null;
  activeRulePopup: DialectRule | null;
  notebookOpen: boolean;
  glossaryOpen: boolean;
  muted: boolean;
  sceneReady: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class OverlayController {
  private root: HTMLElement;
  private cb: OverlayCallbacks;
  private lastState!: OverlayRenderState;

  constructor(root: HTMLElement, callbacks: OverlayCallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.bindDelegatedEvents();
  }

  private bindDelegatedEvents(): void {
    this.root.addEventListener('click', (ev) => {
      const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      if (!action) return;

      switch (action) {
        case 'start-fieldwork':
          this.cb.onStartFieldwork();
          break;
        case 'explore-map':
          this.cb.onExploreMap();
          break;
        case 'open-map':
          this.cb.onOpenMap();
          break;
        case 'select-scenario': {
          const id = target.dataset.scenario as ScenarioId | undefined;
          if (id) this.cb.onSelectScenario(id);
          break;
        }
        case 'toggle-mute':
          this.cb.onToggleMute();
          break;
        case 'toggle-notebook':
          this.cb.onSfx('pop');
          this.setModalState('notebook', !this.lastState.notebookOpen);
          break;
        case 'toggle-glossary':
          this.cb.onSfx('pop');
          this.setModalState('glossary', !this.lastState.glossaryOpen);
          break;
        case 'close-modals':
          this.cb.onSfx('pop');
          this.closeAllModals();
          break;
        case 'collect-rule': {
          const ruleId = target.dataset.ruleId;
          if (ruleId) this.cb.onCollectRule(ruleId);
          break;
        }
        case 'choose-response': {
          const choiceId = target.dataset.choiceId;
          if (!choiceId || !this.lastState.activeScenario) return;
          const turn = SCENARIOS[this.lastState.activeScenario].turns[this.lastState.turnIndex];
          const found = turn?.choices.find((c) => c.id === choiceId);
          if (found) this.cb.onChooseResponse(found);
          break;
        }
        case 'advance-turn':
          this.cb.onAdvanceTurn();
          break;
        case 'tutorial-next':
          this.cb.onSfx('pop');
          if (this.lastState.tutorialStep < TUTORIAL_STEPS.length) {
            this.render({
              ...this.lastState,
              tutorialStep: this.lastState.tutorialStep + 1
            });
          } else {
            this.cb.onFinishTutorial();
          }
          break;
        case 'tutorial-skip':
          this.cb.onSfx('pop');
          this.cb.onFinishTutorial();
          break;
        case 'dismiss-concept': {
          const conceptId = target.dataset.conceptId;
          if (conceptId) this.cb.onDismissConcept(conceptId);
          break;
        }
        case 'dismiss-rule-popup':
          this.cb.onSfx('pop');
          this.render({ ...this.lastState, activeRulePopup: null });
          break;
        case 'play-again':
          this.cb.onPlayAgain();
          break;
      }
    });
  }

  private setModalState(kind: 'notebook' | 'glossary', open: boolean): void {
    if (!this.lastState) return;
    this.render({
      ...this.lastState,
      notebookOpen: kind === 'notebook' ? open : false,
      glossaryOpen: kind === 'glossary' ? open : false
    });
  }

  private closeAllModals(): void {
    if (!this.lastState) return;
    this.render({
      ...this.lastState,
      notebookOpen: false,
      glossaryOpen: false,
      activeRulePopup: null
    });
  }

  public render(state: OverlayRenderState): void {
    this.lastState = state;
    const totalRules = Object.keys(DIALECT_RULES).length;
    const foundRules = state.progress.discoveredRules.length;

    let html = '';

    // 1. Title Screen Overlay (over live animated community map)
    if (state.mode === 'title') {
      html += `
        <div class="title-screen" role="dialog" aria-label="Code-Switch Atlas Title">
          <div class="title-card">
            <div class="title-eyebrow">Sociolinguistics &amp; Register Studio</div>
            <h1 class="title-heading">Code-Switch Atlas</h1>
            <p class="title-tagline">
              Every dialect follows smart, consistent grammar rules—and <strong>prestige is social, not linguistic</strong>.
              Map regional English across your neighborhood and code-switch smoothly without losing your authentic voice!
            </p>
            <div class="title-pill-row">
              <span class="pill pill-warm">Family Warmth</span>
              <span class="pill pill-sage">Peer Banter</span>
              <span class="pill pill-navy">Formal Presentation</span>
            </div>
            <div class="title-actions">
              <button
                class="btn btn-primary btn-lg"
                data-action="start-fieldwork"
                ${state.sceneReady ? '' : 'disabled'}
              >
                Start Fieldwork
              </button>
              <button
                class="btn btn-secondary"
                data-action="explore-map"
                ${state.sceneReady ? '' : 'disabled'}
              >
                Explore Community Map
              </button>
            </div>
            <div class="title-footnote">
              Interactive Family Dinner Tutorial &bull; Field Notebook &bull; K&ndash;12 &amp; Parent Friendly
            </div>
          </div>
        </div>
      `;
      this.root.innerHTML = html;
      return;
    }

    // 2. Persistent Top HUD (Map, Scenario, Complete)
    const activeData = state.activeScenario ? SCENARIOS[state.activeScenario] : null;
    const comfortPct = Math.max(0, Math.min(100, Math.round(state.comfort)));
    const moodText =
      comfortPct >= 80 ? 'Thriving!' : comfortPct >= 55 ? 'Warm & Connected' : 'Finding Rhythm';

    html += `
      <header class="hud-bar">
        <div class="hud-left">
          <div class="hud-location-pill">
            <span class="hud-dot" style="background:${activeData ? activeData.accentColor : '#C85A32'}"></span>
            <span class="hud-loc-text">${activeData ? escapeHtml(activeData.title) : 'Community Map'}</span>
          </div>
          ${
            state.mode === 'scenario'
              ? `
            <div class="comfort-meter-box" aria-label="Comfort Meter ${comfortPct} percent">
              <div class="comfort-label-row">
                <span class="comfort-title">Comfort Meter</span>
                <span class="comfort-value">${comfortPct}% &middot; ${moodText}</span>
              </div>
              <div class="comfort-track">
                <div class="comfort-fill" style="width:${comfortPct}%"></div>
              </div>
            </div>
          `
              : `
            <div class="hud-progress-pill">
              Scenarios: <strong>${state.progress.completedScenarios.length}/3</strong>
            </div>
          `
          }
        </div>
        <div class="hud-right">
          ${
            state.mode !== 'map'
              ? `<button class="hud-btn" data-action="open-map" title="Community Map">Map</button>`
              : ''
          }
          <button class="hud-btn hud-btn-gold" data-action="toggle-notebook" title="Dialect Rule Field Notebook">
            Notebook <span class="badge-count">${foundRules}/${totalRules}</span>
          </button>
          <button class="hud-btn" data-action="toggle-glossary" title="Plain-Language Glossary &amp; Help">
            Glossary
          </button>
          <button class="hud-btn hud-btn-icon" data-action="toggle-mute" aria-label="Toggle Audio">
            ${state.muted ? 'Muted' : 'Sound'}
          </button>
        </div>
      </header>
    `;

    // Determine if a focused modal/wizard is currently open so we never overlap or occlude underlying cards or the top HUD
    const hasModal =
      state.mode === 'complete' ||
      state.notebookOpen ||
      state.glossaryOpen ||
      Boolean(state.activeRulePopup) ||
      (state.tutorialStep > 0 && state.tutorialStep <= TUTORIAL_STEPS.length) ||
      Boolean(state.activeConceptPopup && state.tutorialStep === 0);

    // 3. Community Map Bottom Dock (clickable quick-cards + instruction)
    if (!hasModal && state.mode === 'map') {
      html += `
        <div class="map-dock">
          <div class="map-dock-header">
            <span class="map-dock-title">Tap a glowing pin on the map—or pick a destination below:</span>
          </div>
          <div class="map-quick-grid">
            ${SCENARIO_ORDER.map((id) => {
              const s = SCENARIOS[id];
              const done = state.progress.completedScenarios.includes(id);
              return `
                <button class="map-quick-card ${done ? 'is-done' : ''}" data-action="select-scenario" data-scenario="${id}">
                  <img class="map-quick-avatar" src="${s.portraitPath}" alt="${escapeHtml(s.shortName)}" />
                  <div class="map-quick-info">
                    <div class="map-quick-name">${escapeHtml(s.shortName)} ${done ? '<span class="done-tag">✓ Done</span>' : ''}</div>
                    <div class="map-quick-reg" style="color:${s.accentColor}">${escapeHtml(s.registerLabel)}</div>
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    // 4. Scenario Dialogue & Diplomacy/Register Table
    if (!hasModal && state.mode === 'scenario' && activeData) {
      const turn = activeData.turns[state.turnIndex];
      if (turn) {
        const rule = turn.discoverableRuleId ? DIALECT_RULES[turn.discoverableRuleId] : null;
        const ruleCollected = rule ? state.progress.discoveredRules.includes(rule.id) : false;
        const promptHtml = this.formatPromptWithRule(turn.prompt, rule, ruleCollected);

        html += `
          <main class="table-stage">
            <section class="dialogue-table" aria-label="Register Dialogue Table">
              <div class="table-top-row">
                <div class="speaker-card">
                  <div class="portrait-frame" style="border-color:${activeData.accentColor}">
                    <img src="${turn.portraitPath}" alt="${escapeHtml(turn.speakerName)}" />
                  </div>
                  <div class="speaker-meta">
                    <div class="speaker-name">${escapeHtml(turn.speakerName)}</div>
                    <div class="speaker-role">${escapeHtml(turn.speakerRole)}</div>
                  </div>
                </div>
                <div class="register-compass">
                  <span class="register-badge" style="background:${activeData.accentColor}">
                    ${escapeHtml(activeData.registerLabel)}
                  </span>
                  <span class="turn-counter">Exchange ${state.turnIndex + 1} of ${activeData.turns.length}</span>
                </div>
              </div>

              <div class="speech-bubble">
                <p class="speech-text">${promptHtml}</p>
                ${
                  rule
                    ? `
                  <div class="rule-strip">
                    <button
                      class="rule-collect-btn ${ruleCollected ? 'is-collected' : ''}"
                      data-action="collect-rule"
                      data-rule-id="${rule.id}"
                    >
                      ${
                        ruleCollected
                          ? `✓ Rule Logged: ${escapeHtml(rule.title)}`
                          : `Tap highlighted "${escapeHtml(rule.highlightPhrase)}" or click here to log Dialect Rule!`
                      }
                    </button>
                  </div>
                `
                    : ''
                }
              </div>

              <div class="audience-cue">${escapeHtml(turn.audienceCue)}</div>

              ${
                state.activeFeedback
                  ? this.renderFeedbackBanner(state.activeFeedback.choice, state.activeFeedback.canAdvance, rule, ruleCollected)
                  : ''
              }

              <div class="choices-grid ${state.activeFeedback?.canAdvance ? 'is-locked' : ''}">
                ${turn.choices
                  .map((choice) => {
                    const isSelected = state.activeFeedback?.choice.id === choice.id;
                    const cls = isSelected
                      ? choice.isMatch
                        ? 'choice-card is-match'
                        : 'choice-card is-hint'
                      : 'choice-card';
                    return `
                      <button
                        class="${cls}"
                        data-action="choose-response"
                        data-choice-id="${choice.id}"
                        ${state.activeFeedback?.canAdvance ? 'disabled' : ''}
                      >
                        <div class="choice-header">
                          <span class="choice-tone-chip">${escapeHtml(choice.toneLabel)}</span>
                        </div>
                        <div class="choice-body">${escapeHtml(choice.text)}</div>
                      </button>
                    `;
                  })
                  .join('')}
              </div>
            </section>
          </main>
        `;
      }
    }

    // 5. Focused Modal Stage (keeps Top HUD unobstructed & bright, zero overlapping text!)
    if (hasModal) {
      let modalContent = '';
      if (state.notebookOpen) {
        modalContent = this.renderNotebookCard(state.progress.discoveredRules);
      } else if (state.glossaryOpen) {
        modalContent = this.renderGlossaryCard();
      } else if (state.activeRulePopup) {
        const r = state.activeRulePopup;
        modalContent = `
          <div class="modal-card rule-card" role="dialog" aria-label="Dialect Rule Discovered">
            <div class="modal-eyebrow">Field Notebook Entry Logged! &bull; ${escapeHtml(r.variety)}</div>
            <h2 class="modal-title">${escapeHtml(r.title)}</h2>
            <div class="quote-box">${escapeHtml(r.exampleQuote)}</div>
            <p class="modal-body"><strong>Consistent Grammar Rule:</strong> ${escapeHtml(r.plainRule)}</p>
            <div class="example-callout">
              <strong>Linguist Insight:</strong> ${escapeHtml(r.whyItMatters)}
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="dismiss-rule-popup">Awesome! Back to Conversation</button>
            </div>
          </div>
        `;
      } else if (state.tutorialStep > 0 && state.tutorialStep <= TUTORIAL_STEPS.length) {
        const t = TUTORIAL_STEPS[state.tutorialStep - 1];
        const isLast = state.tutorialStep === TUTORIAL_STEPS.length;
        modalContent = `
          <div class="modal-card wizard-card" role="dialog" aria-label="Interactive Tutorial">
            <div class="wizard-top">
              <img class="wizard-avatar" src="assets/sprites/char_grandma.png" alt="Grandma Mae" />
              <div>
                <div class="wizard-badge">${escapeHtml(t.badge)}</div>
                <h2 class="modal-title">${escapeHtml(t.title)}</h2>
              </div>
            </div>
            <p class="modal-body">${escapeHtml(t.body)}</p>
            <div class="wizard-dots">
              ${TUTORIAL_STEPS.map(
                (s) => `<span class="w-dot ${s.step === t.step ? 'active' : ''}"></span>`
              ).join('')}
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="tutorial-next">
                ${isLast ? 'Start Family Dinner!' : 'Next Tip →'}
              </button>
              <button class="btn btn-ghost" data-action="tutorial-skip">Skip Tutorial</button>
            </div>
          </div>
        `;
      } else if (state.activeConceptPopup) {
        const c = state.activeConceptPopup;
        modalContent = `
          <div class="modal-card concept-card" role="dialog" aria-label="New Concept: ${escapeHtml(c.term)}">
            <div class="modal-eyebrow">New Concept Discovered &bull; ${escapeHtml(c.shortTag)}</div>
            <h2 class="modal-title">${escapeHtml(c.term)}</h2>
            <p class="modal-body">${escapeHtml(c.plainDefinition)}</p>
            <div class="example-callout">
              <strong>Everyday Example:</strong> ${escapeHtml(c.everydayExample)}
            </div>
            <p class="tip-line"><strong>Why it matters:</strong> ${escapeHtml(c.realWorldTip)}</p>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="dismiss-concept" data-concept-id="${c.id}">
                Got It! (Saved to Glossary)
              </button>
            </div>
          </div>
        `;
      } else if (state.mode === 'complete') {
        modalContent = `
          <div class="modal-card celebration-card" role="dialog" aria-label="Atlas Complete">
            <div class="modal-eyebrow">Community Fieldwork Complete!</div>
            <h2 class="modal-title">Master Code-Switch Sociolinguist</h2>
            <p class="modal-body">
              You navigated <strong>Family Warmth</strong>, <strong>Peer Banter</strong>, and <strong>Formal Presentation</strong>
              without ever losing your authentic voice—and proved that every regional dialect follows real, rule-governed grammar!
            </p>
            <div class="stats-summary-grid">
              <div class="stat-box">
                <div class="stat-num">${foundRules}/${totalRules}</div>
                <div class="stat-lbl">Dialect Rules Mapped</div>
              </div>
              <div class="stat-box">
                <div class="stat-num">${state.progress.completedScenarios.length}/3</div>
                <div class="stat-lbl">Registers Mastered</div>
              </div>
              <div class="stat-box">
                <div class="stat-num">${state.progress.totalScore}</div>
                <div class="stat-lbl">Atlas Score</div>
              </div>
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="open-map">Keep Exploring Map</button>
              <button class="btn btn-secondary" data-action="toggle-notebook">Review Field Notebook</button>
              <button class="btn btn-ghost" data-action="play-again">Start Fresh Run</button>
            </div>
          </div>
        `;
      }

      html += `<main class="stage-modal-wrap">${modalContent}</main>`;
    }

    this.root.innerHTML = html;
  }

  private formatPromptWithRule(
    prompt: string,
    rule: DialectRule | null,
    collected: boolean
  ): string {
    const safePrompt = escapeHtml(prompt);
    if (!rule) return safePrompt;

    const escapedPhrase = escapeHtml(rule.highlightPhrase);
    const idx = safePrompt.toLowerCase().indexOf(escapedPhrase.toLowerCase());
    if (idx === -1) return safePrompt;

    const before = safePrompt.slice(0, idx);
    const matched = safePrompt.slice(idx, idx + escapedPhrase.length);
    const after = safePrompt.slice(idx + escapedPhrase.length);

    return `${before}<button class="dialect-highlight ${collected ? 'is-collected' : ''}" data-action="collect-rule" data-rule-id="${rule.id}" title="Tap to inspect &amp; log this dialect grammar rule">${matched}</button>${after}`;
  }

  private renderFeedbackBanner(
    choice: DialogueChoice,
    canAdvance: boolean,
    rule: DialectRule | null,
    ruleCollected: boolean
  ): string {
    if (choice.isMatch) {
      return `
        <div class="feedback-banner is-success">
          <div class="feedback-content">
            <div class="feedback-title">✨ ${escapeHtml(choice.reactionTitle)} (+${choice.comfortDelta}% Comfort)</div>
            <div class="feedback-text">${escapeHtml(choice.reactionText)}</div>
            ${
              choice.linguisticNote
                ? `<div class="feedback-note">${escapeHtml(choice.linguisticNote)}</div>`
                : ''
            }
          </div>
          <div class="feedback-actions">
            ${
              rule && !ruleCollected
                ? `<button class="btn btn-gold-sm" data-action="collect-rule" data-rule-id="${rule.id}">Log "${escapeHtml(rule.highlightPhrase)}"</button>`
                : ''
            }
            ${
              canAdvance
                ? `<button class="btn btn-primary" data-action="advance-turn">Continue →</button>`
                : ''
            }
          </div>
        </div>
      `;
    }

    return `
      <div class="feedback-banner is-hint">
        <div class="feedback-content">
          <div class="feedback-title">💬 ${escapeHtml(choice.reactionTitle)}</div>
          <div class="feedback-text">${escapeHtml(choice.reactionText)}</div>
        </div>
      </div>
    `;
  }

  private renderNotebookCard(discoveredIds: string[]): string {
    const allRules = Object.values(DIALECT_RULES);
    return `
      <div class="modal-card modal-wide" role="dialog" aria-label="Sociolinguist Field Notebook">
        <div class="modal-header-row">
          <div>
            <div class="modal-eyebrow">Real-World Sociolinguist Tool</div>
            <h2 class="modal-title">Dialect Rule Field Notebook (${discoveredIds.length}/${allRules.length})</h2>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="close-modals">Close ✕</button>
        </div>
        <p class="modal-sub">
          Every regional English variety has consistent, predictable grammar rules. Tap highlighted phrases during conversations to log all ${allRules.length} rules!
        </p>
        <div class="notebook-grid">
          ${allRules
            .map((rule) => {
              const found = discoveredIds.includes(rule.id);
              const locName = SCENARIOS[rule.scenarioId].shortName;
              if (!found) {
                return `
                  <div class="nb-entry is-locked">
                    <div class="nb-variety">${escapeHtml(locName)} &bull; Undiscovered Rule</div>
                    <div class="nb-title">??? (${escapeHtml(rule.variety)})</div>
                    <p class="nb-text">Visit <strong>${escapeHtml(locName)}</strong> and tap the glowing phrase in dialogue to uncover this grammatical rule.</p>
                  </div>
                `;
              }
              return `
                <div class="nb-entry is-found">
                  <div class="nb-variety">✓ ${escapeHtml(rule.variety)}</div>
                  <div class="nb-title">${escapeHtml(rule.title)}</div>
                  <div class="nb-quote">${escapeHtml(rule.exampleQuote)}</div>
                  <p class="nb-text"><strong>Rule:</strong> ${escapeHtml(rule.plainRule)}</p>
                  <p class="nb-why">${escapeHtml(rule.whyItMatters)}</p>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  private renderGlossaryCard(): string {
    const terms = Object.values(GLOSSARY_TERMS);
    return `
      <div class="modal-card modal-wide" role="dialog" aria-label="Plain-Language Glossary">
        <div class="modal-header-row">
          <div>
            <div class="modal-eyebrow">K&ndash;12 &amp; Parent Friendly Guide</div>
            <h2 class="modal-title">Sociolinguistics Glossary</h2>
          </div>
          <button class="btn btn-ghost btn-sm" data-action="close-modals">Close ✕</button>
        </div>
        <div class="glossary-grid">
          ${terms
            .map(
              (t) => `
              <div class="glossary-entry">
                <div class="gl-head">
                  <span class="gl-term">${escapeHtml(t.term)}</span>
                  <span class="gl-tag">${escapeHtml(t.shortTag)}</span>
                </div>
                <p class="gl-def">${escapeHtml(t.plainDefinition)}</p>
                <p class="gl-ex"><strong>Example:</strong> ${escapeHtml(t.everydayExample)}</p>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    `;
  }
}
