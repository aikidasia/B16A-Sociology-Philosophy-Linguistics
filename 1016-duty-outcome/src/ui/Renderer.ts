import { MAIN_DILEMMAS, TUTORIAL_DILEMMAS } from '../data/dilemmas';
import { GLOSSARY_TERMS, POLICY_TOOLS, VIRTUE_TRAITS } from '../data/glossary';
import type {
  Dilemma,
  DilemmaOption,
  FrameworkId,
  GameState,
  ToolId,
  VirtueTraitId,
} from '../types';

export interface RendererActions {
  onStartTutorial: () => void;
  onStartMainCases: () => void;
  onToggleLens: (lens: FrameworkId) => void;
  onToggleCompare: () => void;
  onToggleTool: (tool: ToolId) => void;
  onToggleVirtueTrait: (trait: VirtueTraitId) => void;
  onSelectOption: (optionId: string) => void;
  onRatify: () => void;
  onNextDilemma: () => void;
  onOpenGlossary: (termId?: string) => void;
  onOpenLedger: () => void;
  onDismissPopup: () => void;
  onToggleMute: () => void;
  onRestartAll: () => void;
}

const CATEGORY_EMBLEMS: Record<string, string> = {
  tech: 'assets/sprites/emblem_tech.png',
  medical: 'assets/sprites/emblem_medical.png',
  civic: 'assets/sprites/emblem_civic.png',
  tutorial: 'assets/sprites/emblem_civic.png',
};

const LENS_SPRITES: Record<FrameworkId, string> = {
  utilitarian: 'assets/sprites/lens_utilitarian.png',
  kantian: 'assets/sprites/lens_kantian.png',
  virtue: 'assets/sprites/lens_virtue.png',
};

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getCurrentDilemma(state: GameState): Dilemma {
  if (state.screen === 'tutorial') {
    const idx = Math.max(0, Math.min(TUTORIAL_DILEMMAS.length - 1, state.tutorialStep - 1));
    return TUTORIAL_DILEMMAS[idx];
  }
  const idx = Math.max(0, Math.min(MAIN_DILEMMAS.length - 1, state.currentDilemmaIndex));
  return MAIN_DILEMMAS[idx];
}

function getPhilosopherArchetype(state: GameState): { title: string; desc: string } {
  const { utilitarian, kantian, virtue } = state.player.alignment;
  const maxVal = Math.max(utilitarian, kantian, virtue);
  const minVal = Math.min(utilitarian, kantian, virtue);
  if (maxVal - minVal <= 1 && maxVal > 0) {
    return {
      title: 'Principled Harmonizer',
      desc: 'You carefully balance outcomes, universal duties, and character virtues—seeking ethical solutions that respect people while helping the community.',
    };
  }
  if (utilitarian >= kantian && utilitarian >= virtue) {
    return {
      title: 'Outcome Architect',
      desc: 'Like Bentham and Mill, you focus on measurable real-world well-being and protecting the greatest number of people from harm.',
    };
  }
  if (kantian >= utilitarian && kantian >= virtue) {
    return {
      title: 'Guardian of Duty',
      desc: 'Like Immanuel Kant, you defend universal fairness, honest consent, and promises—refusing to treat any person merely as a tool.',
    };
  }
  return {
    title: 'Steward of Virtue',
    desc: 'Like Aristotle, you ask what habits our choices build—guiding communities toward the balanced Golden Mean of courage, honesty, and justice.',
  };
}

export class UIRenderer {
  private root: HTMLElement;
  private actions: RendererActions;

  constructor(root: HTMLElement, actions: RendererActions) {
    this.root = root;
    this.actions = actions;
    this.bindDelegatedEvents();
  }

  private bindDelegatedEvents(): void {
    this.root.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      const value = target.dataset.value || '';

      switch (action) {
        case 'start-tutorial':
          this.actions.onStartTutorial();
          break;
        case 'start-main':
          this.actions.onStartMainCases();
          break;
        case 'toggle-lens':
          this.actions.onToggleLens(value as FrameworkId);
          break;
        case 'toggle-compare':
          this.actions.onToggleCompare();
          break;
        case 'toggle-tool':
          this.actions.onToggleTool(value as ToolId);
          break;
        case 'toggle-trait':
          this.actions.onToggleVirtueTrait(value as VirtueTraitId);
          break;
        case 'select-option':
          this.actions.onSelectOption(value);
          break;
        case 'ratify':
          this.actions.onRatify();
          break;
        case 'next-dilemma':
          this.actions.onNextDilemma();
          break;
        case 'open-glossary':
          this.actions.onOpenGlossary(value || undefined);
          break;
        case 'open-ledger':
          this.actions.onOpenLedger();
          break;
        case 'dismiss-popup':
          this.actions.onDismissPopup();
          break;
        case 'toggle-mute':
          this.actions.onToggleMute();
          break;
        case 'restart-all':
          this.actions.onRestartAll();
          break;
      }
    });
  }

  public render(state: GameState): void {
    if (state.screen === 'title') {
      this.root.innerHTML = this.renderTitle(state);
      return;
    }

    if (state.screen === 'gameover') {
      this.root.innerHTML = `
        ${this.renderHud(state)}
        ${this.renderFinalCharter(state)}
        ${this.renderPopup(state)}
      `;
      return;
    }

    const dilemma = getCurrentDilemma(state);
    this.root.innerHTML = `
      ${this.renderHud(state)}
      <div class="table-workspace">
        ${this.renderBriefing(dilemma)}
        ${this.renderControlsStrip(state, dilemma)}
        ${dilemma.tutorialStep === 3 ? this.renderVirtueHabitBuilder(state) : ''}
        ${state.compareMode ? this.renderCompareMatrix(dilemma) : ''}
        ${this.renderOptions(state, dilemma)}
      </div>
      ${this.renderActionBar(state, dilemma)}
      ${state.debriefRecord ? this.renderDebriefModal(state, dilemma) : ''}
      ${this.renderPopup(state)}
    `;
  }

  private renderTitle(state: GameState): string {
    const hasProgress = state.tutorialCompleted || state.history.length > 0;
    return `
      <div class="title-screen">
        <div class="title-plaque">
          <div class="title-kicker">Applied-Ethics Diplomacy Table</div>
          <h1>Duty &amp; Outcome</h1>
          <p class="title-sub">
            Should you break a small promise for a bigger collective benefit, or are some duties inviolable?
            Weigh real-world Tech, Medical, and Civic dilemmas across three classic moral lenses.
          </p>
          <div class="title-medallions">
            <div class="medallion-preview">
              <img src="${LENS_SPRITES.utilitarian}" alt="Utilitarian Balance Scales" />
              <span>Utilitarian</span>
              <small>Total Well-Being &amp; Outcomes</small>
            </div>
            <div class="medallion-preview">
              <img src="${LENS_SPRITES.kantian}" alt="Kantian Column and Law Tablet" />
              <span>Kantian Duty</span>
              <small>Universal Rules &amp; Respect</small>
            </div>
            <div class="medallion-preview">
              <img src="${LENS_SPRITES.virtue}" alt="Aristotelian Laurel and Compass" />
              <span>Virtue Ethics</span>
              <small>Character Habits &amp; Golden Mean</small>
            </div>
          </div>
          <div class="title-actions">
            <button class="btn btn-primary" data-action="start-tutorial" id="start-btn">
              ${hasProgress ? 'Replay Guided Tutorial' : 'Start Guided Table'}
            </button>
            <button class="btn btn-secondary" data-action="start-main">
              ${hasProgress ? 'Continue Main Cases' : 'Jump to 6 Main Cases'}
            </button>
            <button class="btn btn-pill" data-action="toggle-mute" aria-label="Toggle Sound">
              ${state.muted ? 'Sound: Off' : 'Sound: On'}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private renderHud(state: GameState): string {
    const stageLabel =
      state.screen === 'tutorial'
        ? `Guided Tutorial ${state.tutorialStep}/3`
        : state.screen === 'gameover'
          ? 'Charter Complete'
          : `Case ${state.currentDilemmaIndex + 1} of ${MAIN_DILEMMAS.length}`;

    return `
      <header class="hud-bar">
        <div class="hud-left">
          <span class="hud-brand">Duty &amp; Outcome</span>
          <span class="hud-progress">${esc(stageLabel)}</span>
          <div class="hud-trust" title="Public Trust reflects community confidence in your ethical leadership">
            <span>Public Trust: ${state.player.publicTrust}%</span>
            <div class="trust-track">
              <div class="trust-fill" style="width:${Math.max(0, Math.min(100, state.player.publicTrust))}%"></div>
            </div>
          </div>
        </div>
        <div class="hud-actions">
          <button class="btn-pill" data-action="open-ledger">Ledger</button>
          <button class="btn-pill" data-action="open-glossary">Glossary</button>
          <button class="btn-pill" data-action="toggle-mute">${state.muted ? 'Muted' : 'Audio On'}</button>
        </div>
      </header>
    `;
  }

  private renderBriefing(dilemma: Dilemma): string {
    const agreementText =
      dilemma.frameworkAgreement === 'agree'
        ? 'Frameworks Agree'
        : dilemma.frameworkAgreement === 'clash'
          ? 'Sharp Framework Clash'
          : 'Partial Tension';

    const conceptPills = dilemma.newConcepts
      .map((cid) => GLOSSARY_TERMS[cid])
      .filter(Boolean)
      .map(
        (term) =>
          `<button class="glossary-inline" data-action="open-glossary" data-value="${esc(term.id)}">? ${esc(term.term)}</button>`
      )
      .join(' ');

    return `
      <section class="briefing-card">
        <img class="briefing-emblem" src="${CATEGORY_EMBLEMS[dilemma.category]}" alt="${esc(dilemma.categoryLabel)}" />
        <div>
          <div class="briefing-meta">
            <span class="category-tag">${esc(dilemma.categoryLabel)}</span>
            <span class="agreement-chip ${dilemma.frameworkAgreement}">${agreementText}</span>
          </div>
          <h2>${esc(dilemma.title)}</h2>
          <p class="briefing-text">${esc(dilemma.briefing)}</p>
          <div class="stakeholder-row">
            <strong>Stakeholders:</strong>
            ${dilemma.stakeholders.map((s) => `<span class="stakeholder-pill">${esc(s)}</span>`).join('')}
            ${conceptPills ? `<span style="margin-left:6px"><strong>Key Terms:</strong> ${conceptPills}</span>` : ''}
          </div>
        </div>
      </section>
    `;
  }

  private renderControlsStrip(state: GameState, dilemma: Dilemma): string {
    const lenses: { id: FrameworkId; name: string }[] = [
      { id: 'utilitarian', name: 'Utilitarian' },
      { id: 'kantian', name: 'Kantian' },
      { id: 'virtue', name: 'Virtue' },
    ];

    const lensButtons = lenses
      .map((l) => {
        const isActive = state.activeLenses[l.id];
        const isFocus = dilemma.tutorialLensFocus === l.id;
        return `
          <button
            class="lens-btn ${isActive ? `active-${l.id}` : ''}"
            data-action="toggle-lens"
            data-value="${l.id}"
            aria-pressed="${isActive}"
          >
            <img src="${LENS_SPRITES[l.id]}" alt="${l.name} lens" />
            <span>${l.name}${isFocus ? ' ★' : ''}</span>
          </button>
        `;
      })
      .join('');

    const toolButtons = POLICY_TOOLS.map((tool) => {
      const unlocked = state.player.unlockedTools.includes(tool.id);
      const active = state.activeTools[tool.id];
      if (!unlocked) {
        return `
          <button class="tool-btn locked" disabled title="Unlocks after Case ${tool.unlockAfterCompleted}">
            🔒 ${esc(tool.shortLabel)}
          </button>
        `;
      }
      return `
        <button
          class="tool-btn ${active ? 'active' : ''}"
          data-action="toggle-tool"
          data-value="${tool.id}"
        >
          ${active ? '✓ ' : ''}${esc(tool.shortLabel)}
        </button>
      `;
    }).join('');

    return `
      <div class="controls-strip">
        <div class="lens-group">
          ${lensButtons}
          <button
            class="lens-btn ${state.compareMode ? 'compare-active' : ''}"
            data-action="toggle-compare"
            aria-pressed="${state.compareMode}"
          >
            <span>${state.compareMode ? 'Hide Matrix' : 'Compare All 3'}</span>
          </button>
        </div>
        <div class="tools-group">
          ${toolButtons}
        </div>
      </div>
    `;
  }

  private renderVirtueHabitBuilder(state: GameState): string {
    const chosen = state.player.chosenVirtues;
    return `
      <section class="habit-builder">
        <div class="habit-builder-head">
          <div>
            <strong class="serif" style="font-size:18px;color:var(--virtue)">Aristotelian Character Habit Builder</strong>
            <span style="font-size:13px;color:var(--slate-muted);margin-left:8px">
              Pick 2 Virtuous Traits (${chosen.length}/2 selected) to guide your Virtue Lens across all cases:
            </span>
          </div>
          <button class="glossary-inline" data-action="open-glossary" data-value="golden_mean">? What is the Golden Mean?</button>
        </div>
        <div class="habit-grid">
          ${VIRTUE_TRAITS.map((t) => {
            const isSelected = chosen.includes(t.id);
            return `
              <button class="trait-card ${isSelected ? 'selected' : ''}" data-action="toggle-trait" data-value="${t.id}">
                <strong>${isSelected ? '✓ ' : ''}${esc(t.name)}</strong>
                <small>${esc(t.plainMeaning)}</small>
                <small style="color:var(--virtue)">Mean between ${esc(t.deficiency)} &amp; ${esc(t.excess)}</small>
              </button>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  private renderCompareMatrix(dilemma: Dilemma): string {
    return `
      <section class="compare-panel">
        <div class="compare-head">
          <strong class="serif" style="font-size:18px">Framework Comparison Matrix</strong>
          <span class="agreement-chip ${dilemma.frameworkAgreement}">${esc(dilemma.agreementSummary)}</span>
        </div>
        <div style="overflow-x:auto">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Choice</th>
                <th style="color:var(--util)">Utilitarian (Outcomes)</th>
                <th style="color:var(--kant)">Kantian (Duty)</th>
                <th style="color:var(--virtue)">Virtue (Character)</th>
              </tr>
            </thead>
            <tbody>
              ${dilemma.options
                .map(
                  (opt) => `
                  <tr>
                    <td><strong>${esc(opt.label)}:</strong> ${esc(opt.shortTitle)}</td>
                    <td><span class="verdict-pill verdict-${opt.utilitarian.verdict}">${opt.utilitarian.verdict}</span><br/>${esc(opt.utilitarian.scoreLabel)}</td>
                    <td><span class="verdict-pill verdict-${opt.kantian.verdict}">${opt.kantian.verdict}</span><br/>${esc(opt.kantian.scoreLabel)}</td>
                    <td><span class="verdict-pill verdict-${opt.virtue.verdict}">${opt.virtue.verdict}</span><br/>${esc(opt.virtue.scoreLabel)}</td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  private renderOptions(state: GameState, dilemma: Dilemma): string {
    return `
      <section class="options-grid">
        ${dilemma.options.map((opt) => this.renderOptionCard(state, opt)).join('')}
      </section>
    `;
  }

  private renderOptionCard(state: GameState, opt: DilemmaOption): string {
    const selected = state.selectedOptionId === opt.id;
    const matchedVirtues = opt.virtue.traits.filter((t) => state.player.chosenVirtues.includes(t));

    const lensHtml: string[] = [];
    if (state.activeLenses.utilitarian) {
      lensHtml.push(`
        <div class="readout-box readout-util">
          <div class="readout-top">
            <span>Utilitarian: ${esc(opt.utilitarian.scoreLabel)}</span>
            <span class="verdict-pill verdict-${opt.utilitarian.verdict}">${opt.utilitarian.verdict}</span>
          </div>
          <div>${esc(opt.utilitarian.summary)}</div>
        </div>
      `);
    }
    if (state.activeLenses.kantian) {
      lensHtml.push(`
        <div class="readout-box readout-kant">
          <div class="readout-top">
            <span>Kantian: ${esc(opt.kantian.scoreLabel)}</span>
            <span class="verdict-pill verdict-${opt.kantian.verdict}">${opt.kantian.verdict}</span>
          </div>
          <div>${esc(opt.kantian.summary)}</div>
        </div>
      `);
    }
    if (state.activeLenses.virtue) {
      const habitTag =
        matchedVirtues.length > 0
          ? ` · Matches your ${matchedVirtues.map((v) => v[0].toUpperCase() + v.slice(1)).join(' & ')}`
          : '';
      lensHtml.push(`
        <div class="readout-box readout-virtue">
          <div class="readout-top">
            <span>Virtue: ${esc(opt.virtue.scoreLabel)}${esc(habitTag)}</span>
            <span class="verdict-pill verdict-${opt.virtue.verdict}">${opt.virtue.verdict}</span>
          </div>
          <div>${esc(opt.virtue.summary)}</div>
        </div>
      `);
    }

    const toolHtml: string[] = [];
    if (state.activeTools.impact_audit) {
      toolHtml.push(`
        <div class="tool-readout">
          <strong>Impact Audit</strong>
          <div><b>Helped:</b> ${esc(opt.toolData.impactAudit.helped)}</div>
          <div><b>Harmed:</b> ${esc(opt.toolData.impactAudit.harmed)}</div>
          <div><b>Long-Term:</b> ${esc(opt.toolData.impactAudit.longTerm)}</div>
        </div>
      `);
    }
    if (state.activeTools.duty_checklist) {
      const dc = opt.toolData.dutyChecklist;
      toolHtml.push(`
        <div class="tool-readout">
          <strong>Duty Checklist</strong>
          <div>Universal Law: ${dc.universalLaw ? '✓ Pass' : '✗ Fail'} · Respects Persons: ${dc.respectsPersons ? '✓ Pass' : '✗ Fail'} · Promise: ${dc.promiseKept ? '✓ Kept' : '✗ Broken'}</div>
          <div>${esc(dc.note)}</div>
        </div>
      `);
    }
    if (state.activeTools.character_reflection) {
      const cr = opt.toolData.characterReflection;
      toolHtml.push(`
        <div class="tool-readout">
          <strong>Character Reflection</strong>
          <div><b>Habit:</b> ${esc(cr.habitBuilt)} (${esc(cr.goldenMeanStatus)})</div>
          <div><b>Culture:</b> ${esc(cr.institutionalCulture)}</div>
        </div>
      `);
    }

    return `
      <div
        class="option-card ${selected ? 'selected' : ''}"
        role="button"
        tabindex="0"
        data-action="select-option"
        data-value="${esc(opt.id)}"
      >
        <div class="option-header">
          <span class="option-badge">${esc(opt.label)}</span>
          ${selected ? '<img class="seal-indicator" src="assets/sprites/wax_seal.png" alt="Selected" />' : ''}
        </div>
        <h3>${esc(opt.shortTitle)}</h3>
        <p class="option-desc">${esc(opt.description)}</p>
        ${lensHtml.length > 0 ? `<div class="lens-readouts">${lensHtml.join('')}</div>` : '<div style="font-size:12.5px;color:var(--brass)">Toggle an Ethical Lens above to inspect this choice.</div>'}
        ${toolHtml.join('')}
      </div>
    `;
  }

  private renderActionBar(state: GameState, dilemma: Dilemma): string {
    const selectedOpt = dilemma.options.find((o) => o.id === state.selectedOptionId);
    const needsTraits = dilemma.tutorialStep === 3 && state.player.chosenVirtues.length < 2;
    const canRatify = Boolean(selectedOpt) && !needsTraits;

    let hint = 'Toggle lenses to compare frameworks, then select an option card.';
    if (needsTraits) {
      hint = 'First select 2 Virtuous Traits in the Habit Builder above, then pick your option.';
    } else if (selectedOpt) {
      hint = `Ready to stamp: ${selectedOpt.label} — "${selectedOpt.shortTitle}"`;
    }

    return `
      <footer class="action-bar">
        <div class="action-hint">${esc(hint)}</div>
        <button class="btn btn-seal" data-action="ratify" ${canRatify ? '' : 'disabled'}>
          <img src="assets/sprites/wax_seal.png" alt="" style="width:22px;height:22px;object-fit:contain" />
          <span>Ratify with Seal</span>
        </button>
      </footer>
    `;
  }

  private renderDebriefModal(state: GameState, dilemma: Dilemma): string {
    const rec = state.debriefRecord;
    if (!rec) return '';
    const opt = dilemma.options.find((o) => o.id === rec.optionId);
    if (!opt) return '';

    const trustStr = rec.trustDelta >= 0 ? `+${rec.trustDelta}%` : `${rec.trustDelta}%`;
    const nextLabel =
      state.screen === 'tutorial'
        ? state.tutorialStep < 3
          ? `Next Tutorial Step (${state.tutorialStep + 1}/3)`
          : 'Enter Main Ethics Table'
        : state.currentDilemmaIndex + 1 < MAIN_DILEMMAS.length
          ? `Next Case (${state.currentDilemmaIndex + 2}/${MAIN_DILEMMAS.length})`
          : 'View Final Charter';

    return `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="modal-kicker">Treaty Decision Ratified</div>
          <h2>${esc(opt.shortTitle)}</h2>
          <p>${esc(opt.outcomeNarrative)}</p>
          <div class="debrief-grid">
            <div class="stat-tile">
              <div class="val" style="color:${rec.trustDelta >= 0 ? 'var(--util)' : 'var(--crimson)'}">${trustStr}</div>
              <div class="lbl">Public Trust Shift</div>
            </div>
            <div class="stat-tile">
              <div class="val">${rec.alignedFrameworks.length}/3</div>
              <div class="lbl">Frameworks Aligned</div>
            </div>
            <div class="stat-tile">
              <div class="val">${state.player.publicTrust}%</div>
              <div class="lbl">Total Public Trust</div>
            </div>
          </div>
          <div class="concept-box">
            <strong>Where the Frameworks Stood:</strong>
            <div style="margin-top:4px;font-size:13.5px">${esc(dilemma.agreementSummary)}</div>
            <div class="concept-example"><b>Real-World Connection:</b> ${esc(opt.realWorldConnection)}</div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-primary" data-action="next-dilemma">${esc(nextLabel)}</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderFinalCharter(state: GameState): string {
    const arch = getPhilosopherArchetype(state);
    const clashes = state.history.filter((h) => h.agreementType === 'clash').length;
    const agrees = state.history.filter((h) => h.agreementType === 'agree').length;
    return `
      <div class="table-workspace" style="justify-content:center">
        <div class="title-plaque" style="margin:0 auto;max-width:740px;text-align:left">
          <div class="title-kicker">Session Complete · Philosopher's Charter</div>
          <h2 style="font-size:32px;margin-bottom:6px">${esc(arch.title)}</h2>
          <p style="margin-top:0;color:var(--slate-muted)">${esc(arch.desc)}</p>
          <div class="debrief-grid">
            <div class="stat-tile">
              <div class="val">${state.player.publicTrust}%</div>
              <div class="lbl">Final Public Trust</div>
            </div>
            <div class="stat-tile">
              <div class="val" style="color:var(--util)">${state.player.alignment.utilitarian}</div>
              <div class="lbl">Utilitarian Matches</div>
            </div>
            <div class="stat-tile">
              <div class="val" style="color:var(--kant)">${state.player.alignment.kantian}</div>
              <div class="lbl">Kantian Matches</div>
            </div>
            <div class="stat-tile">
              <div class="val" style="color:var(--virtue)">${state.player.alignment.virtue}</div>
              <div class="lbl">Virtue Matches</div>
            </div>
          </div>
          <div class="concept-box">
            <strong>Frameworks in Action (${state.history.length} Decisions Recorded):</strong>
            <div style="margin-top:4px;font-size:14px">
              You navigated <b>${clashes} sharp framework clashes</b> and <b>${agrees} consensus cases</b>,
              guiding decisions with your chosen virtues:
              <b>${state.player.chosenVirtues.map((v) => v[0].toUpperCase() + v.slice(1)).join(' & ') || 'Balanced Inquiry'}</b>.
            </div>
          </div>
          <div class="modal-footer" style="justify-content:flex-start">
            <button class="btn btn-primary" data-action="restart-all">Play New Session</button>
            <button class="btn btn-secondary" data-action="open-ledger">Inspect Full Ledger</button>
            <button class="btn btn-secondary" data-action="open-glossary">Review Glossary</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderPopup(state: GameState): string {
    const popup = state.popup;
    if (!popup) return '';

    if (popup.kind === 'concept' && popup.conceptIds && popup.conceptIds.length > 0) {
      const items = popup.conceptIds
        .map((id) => GLOSSARY_TERMS[id])
        .filter(Boolean)
        .map(
          (t) => `
          <div class="concept-box">
            <strong>${esc(t.term)}</strong> <span style="color:var(--brass);font-size:12.5px">(${esc(t.shortTag)})</span>
            <div style="margin-top:4px">${esc(t.plainDefinition)}</div>
            <div class="concept-example"><b>Everyday Example:</b> ${esc(t.everydayExample)}</div>
          </div>
        `
        )
        .join('');

      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">Plain-Language Concept Guide</div>
            <h2>New Idea on the Table</h2>
            ${items}
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Got It — Continue</button>
            </div>
          </div>
        </div>
      `;
    }

    if (popup.kind === 'tool_unlock' && popup.toolId) {
      const tool = POLICY_TOOLS.find((t) => t.id === popup.toolId);
      if (!tool) return '';
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">Real-World Policy Tool Unlocked</div>
            <h2>${esc(tool.name)}</h2>
            <div class="concept-box">
              <strong>How It Works:</strong>
              <div style="margin-top:4px">${esc(tool.plainDescription)}</div>
              <div class="concept-example"><b>In Real Life:</b> ${esc(tool.realWorldWorkflow)}</div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Activate Tool on Table</button>
            </div>
          </div>
        </div>
      `;
    }

    if (popup.kind === 'glossary') {
      const terms = Object.values(GLOSSARY_TERMS);
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">K–12 &amp; Family Plain-Language Reference</div>
            <h2>Applied-Ethics Glossary</h2>
            <div class="glossary-list">
              ${terms
                .map(
                  (t) => `
                  <div class="concept-box" style="${popup.highlightTermId === t.id ? 'border-left-color:var(--crimson);background:#fff8ec' : ''}">
                    <strong>${esc(t.term)}</strong> <span style="color:var(--brass);font-size:12px">· ${esc(t.shortTag)}</span>
                    <div style="margin-top:4px;font-size:14px">${esc(t.plainDefinition)}</div>
                    <div class="concept-example"><b>Example:</b> ${esc(t.everydayExample)}</div>
                  </div>
                `
                )
                .join('')}
            </div>
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Close Glossary</button>
            </div>
          </div>
        </div>
      `;
    }

    if (popup.kind === 'ledger') {
      const arch = getPhilosopherArchetype(state);
      return `
        <div class="modal-backdrop">
          <div class="modal-card">
            <div class="modal-kicker">Philosopher's Ledger</div>
            <h2>${esc(arch.title)}</h2>
            <div class="debrief-grid">
              <div class="stat-tile"><div class="val">${state.player.publicTrust}%</div><div class="lbl">Public Trust</div></div>
              <div class="stat-tile"><div class="val" style="color:var(--util)">${state.player.alignment.utilitarian}</div><div class="lbl">Utilitarian</div></div>
              <div class="stat-tile"><div class="val" style="color:var(--kant)">${state.player.alignment.kantian}</div><div class="lbl">Kantian</div></div>
              <div class="stat-tile"><div class="val" style="color:var(--virtue)">${state.player.alignment.virtue}</div><div class="lbl">Virtue</div></div>
            </div>
            <div style="font-size:13.5px;margin-bottom:8px">
              <b>Chosen Virtuous Habits:</b>
              ${state.player.chosenVirtues.length > 0 ? state.player.chosenVirtues.map((v) => v[0].toUpperCase() + v.slice(1)).join(', ') : 'Not yet chosen (Tutorial Step 3)'}
            </div>
            ${
              state.history.length === 0
                ? '<p style="color:var(--slate-muted)">No treaty decisions ratified yet.</p>'
                : state.history
                    .map(
                      (h) => `
                      <div class="concept-box" style="margin:6px 0;padding:8px 12px">
                        <strong>${esc(h.dilemmaTitle)}</strong> → ${esc(h.optionTitle)}
                        <div style="font-size:12.5px;color:var(--slate-muted)">Trust ${h.trustDelta >= 0 ? '+' : ''}${h.trustDelta}% · Aligned: ${h.alignedFrameworks.join(', ') || 'None'}</div>
                      </div>
                    `
                    )
                    .join('')
            }
            <div class="modal-footer">
              <button class="btn btn-primary" data-action="dismiss-popup">Close Ledger</button>
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }
}
