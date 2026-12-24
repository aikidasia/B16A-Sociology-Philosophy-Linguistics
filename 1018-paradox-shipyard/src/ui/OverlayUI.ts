import { COURT_ROUNDS, CRITERION_META, GLOSSARY, ORGANS } from '../data/philosophy';
import { gameStore } from '../state/gameState';
import type { CriterionKey, CriteriaMapping, LabGameState } from '../types';

export class OverlayUI {
  private root: HTMLElement;
  private isCoarsePointer: boolean;

  constructor(root: HTMLElement) {
    this.root = root;
    this.isCoarsePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

    gameStore.on('change', () => this.render());
    gameStore.on('tick', () => this.updateTimerOnly());
    this.root.addEventListener('click', (e) => this.handleClick(e));
    this.root.addEventListener('input', (e) => this.handleInput(e));

    this.render();
  }

  private updateTimerOnly(): void {
    const el = this.root.querySelector<HTMLElement>('[data-outage-timer]');
    if (el) {
      el.textContent = `${Math.ceil(gameStore.state.outage.timeRemaining)}s`;
    }
  }

  private handleInput(e: Event): void {
    const target = e.target as HTMLInputElement | null;
    if (!target) return;
    if (target.dataset.slider === 'drydock-year') {
      gameStore.setDryDockYear(Number(target.value));
    } else if (target.dataset.slider === 'biolab-year') {
      gameStore.setBioLabYear(Number(target.value));
    }
  }

  private handleClick(e: Event): void {
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
    if (!target) return;
    const action = target.dataset.action!;

    switch (action) {
      case 'start-game':
        gameStore.startExpedition(false);
        break;
      case 'new-game':
        gameStore.startExpedition(true);
        break;
      case 'dismiss-wizard':
        gameStore.dismissWizard();
        break;
      case 'close-modal':
        gameStore.closeModal();
        break;
      case 'open-modal':
        gameStore.openModal(target.dataset.modal as LabGameState['activeModal']);
        break;
      case 'toggle-mute':
        gameStore.toggleMute();
        break;
      case 'show-term': {
        const term = GLOSSARY[target.dataset.term || ''];
        if (term) {
          gameStore.openCustomWizard({
            id: `term_${term.key}`,
            eyebrow: 'Plain-English Philosophy Glossary',
            title: term.label,
            body: term.plainExplanation,
            example: `Real-World Example: ${term.realWorldExample}`,
          });
        }
        break;
      }
      case 'toggle-plank':
        gameStore.togglePlank(Number(target.dataset.index));
        break;
      case 'next-plank': {
        const idx = gameStore.state.drydock.planksReplaced.findIndex((v) => !v);
        if (idx >= 0) gameStore.togglePlank(idx);
        break;
      }
      case 'assemble-one':
        gameStore.assembleShipB(false);
        break;
      case 'assemble-all':
        gameStore.assembleShipB(true);
        break;
      case 'set-criterion': {
        const ex = target.dataset.exhibit as 'drydock' | 'biolab' | 'teleporter';
        const key = target.dataset.key as CriterionKey;
        const val = target.dataset.val as 'holds' | 'breaks';
        gameStore.setCriterion(ex, key, val);
        break;
      }
      case 'save-log': {
        const ex = target.dataset.exhibit as 'drydock' | 'biolab' | 'teleporter';
        gameStore.saveExhibitLog(ex);
        break;
      }
      case 'set-tp-mode':
        gameStore.setTeleporterMode(target.dataset.mode as 'destructive' | 'copy');
        break;
      case 'run-tp':
        gameStore.runTeleporterTest();
        break;
      case 'quick-lock':
        gameStore.quickLockLogbookDuringOutage();
        break;
      case 'test-outage':
        gameStore.closeModal();
        gameStore.triggerPowerOutage();
        break;
      case 'replay-tutorial':
        gameStore.closeModal();
        gameStore.openCustomWizard({
          id: 'replay_welcome',
          eyebrow: 'Museum Guide',
          title: 'How to Explore Paradox Shipyard',
          body: 'Visit Exhibits 1, 2, and 3 on the blueprint floor to test thought experiments and log your findings in the Identity Logbook. Then head to Exhibit 4 (Philosopher Courtroom) to debate using your notes!',
          example: this.isCoarsePointer
            ? 'Touch Controls: Tap anywhere on the blueprint floor to walk, or tap an exhibit table directly to inspect it.'
            : 'Controls: Use WASD / Arrow keys (or click anywhere on the floor) to move, and press E or click an exhibit to inspect it.',
        });
        break;
      case 'court-evidence':
        gameStore.selectCourtEvidence(target.dataset.id || '');
        break;
      case 'court-stance':
        gameStore.selectCourtStance(target.dataset.id || '');
        break;
      case 'court-submit':
        gameStore.submitCourtRound();
        break;
      case 'court-next':
        gameStore.nextCourtRound();
        break;
    }
  }

  private renderTerm(key: string, text?: string): string {
    const t = GLOSSARY[key];
    return `<button type="button" class="term-link" data-action="show-term" data-term="${key}">${text ?? t?.label ?? key}</button>`;
  }

  private renderCriteriaBlock(exhibit: 'drydock' | 'biolab' | 'teleporter', mapping: CriteriaMapping, logged: boolean): string {
    const keys: CriterionKey[] = ['material', 'pattern', 'memory'];
    const cards = keys
      .map((k) => {
        const meta = CRITERION_META[k];
        const v = mapping[k];
        return `
          <div class="criterion-card ${v ?? ''}">
            <div class="criterion-title">
              ${this.renderTerm(meta.glossaryKey, meta.label)}
            </div>
            <div style="font-size:12px;color:var(--ink-muted)">${meta.hint}</div>
            <div class="criterion-toggle-row">
              <button type="button" class="toggle-chip ${v === 'holds' ? 'selected-holds' : ''}"
                data-action="set-criterion" data-exhibit="${exhibit}" data-key="${k}" data-val="holds">✓ Holds</button>
              <button type="button" class="toggle-chip ${v === 'breaks' ? 'selected-breaks' : ''}"
                data-action="set-criterion" data-exhibit="${exhibit}" data-key="${k}" data-val="breaks">✕ Breaks</button>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div>
        <div style="font-weight:700;margin-bottom:8px;font-size:15px;">
          Map Identity Criteria (Tap any underlined term for a plain-English definition):
        </div>
        <div class="criteria-grid">${cards}</div>
        <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
          <span style="font-size:13px;color:var(--ink-muted);">
            ${logged ? '✓ Logged in your Identity Logbook! You can update or close anytime.' : 'Choose Holds or Breaks for all 3 criteria to record evidence.'}
          </span>
          <button type="button" class="btn-primary" data-action="save-log" data-exhibit="${exhibit}">
            ${logged ? 'Update Logbook Note' : 'Record in Identity Logbook'}
          </button>
        </div>
      </div>
    `;
  }

  private renderDryDockModal(st: LabGameState): string {
    const dd = st.drydock;
    const replacedCount = dd.planksReplaced.filter(Boolean).length;
    const oakLeft = 10 - replacedCount;
    const discardAvailable = replacedCount - dd.shipBPlanks;

    const shipAPlanks = dd.planksReplaced
      .map(
        (isPine, i) => `
          <button type="button" class="plank-tile ${isPine ? 'pine' : 'oak'}" data-action="toggle-plank" data-index="${i}">
            <span>#${i + 1}</span>
            <span style="font-size:10px;">${isPine ? 'PINE' : 'OAK'}</span>
          </button>
        `,
      )
      .join('');

    const shipBPlanks = Array.from({ length: 10 }, (_, i) => {
      const filled = i < dd.shipBPlanks;
      return `<div class="plank-tile ${filled ? 'oak' : 'empty'}">${filled ? `#${i + 1}<br><span style="font-size:10px;">OAK</span>` : '—'}</div>`;
    }).join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Exhibit 1: Dry Dock">
          <div class="modal-header">
            <h2>Exhibit 1: Dry Dock — ${this.renderTerm('ship_of_theseus', 'Ship of Theseus')}</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">
            <div class="blueprint-stage">
              <div class="slider-row" style="margin-bottom:10px;">
                <span style="font-family:var(--font-mono);color:var(--blueprint-line);font-size:14px;">YEAR ${dd.year} / 10</span>
                <input type="range" min="0" max="10" value="${dd.year}" data-slider="drydock-year" aria-label="Years of plank replacement" />
                <button type="button" class="btn-amber" data-action="next-plank" ${replacedCount >= 10 ? 'disabled' : ''}>
                  Replace Next Plank (+1 Yr)
                </button>
              </div>
              <div class="ships-grid">
                <div class="ship-bay">
                  <h3>Ship A (Continuous Sailing Ship)</h3>
                  <div style="font-size:12px;color:#cfe7f7;">
                    Original Oak: <b>${oakLeft * 10}%</b> • New Pine: <b style="color:var(--pine);">${replacedCount * 10}%</b>
                  </div>
                  <div class="plank-grid">${shipAPlanks}</div>
                  <div style="font-size:12px;color:#9ad8f8;">Tap any plank to swap Oak ↔ Pine!</div>
                </div>
                <div class="ship-bay">
                  <h3>Ship B (Reassembled from Discard Pile)</h3>
                  <div style="font-size:12px;color:#cfe7f7;">
                    Discard Pile Waiting: <b>${discardAvailable}</b> Oak planks • Assembled: <b style="color:var(--teal);">${dd.shipBPlanks}/10</b>
                  </div>
                  <div class="plank-grid">${shipBPlanks}</div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn-secondary" data-action="assemble-one" ${discardAvailable <= 0 ? 'disabled' : ''}>
                      + Add Discarded Oak
                    </button>
                    <button type="button" class="btn-amber" data-action="assemble-all" ${discardAvailable <= 0 ? 'disabled' : ''}>
                      Assemble All (${discardAvailable})
                    </button>
                  </div>
                </div>
              </div>
              <div style="margin-top:10px;font-size:13px;color:#d6edf9;">
                Continuity Cue: When Year = 10 & Ship B = 10/10, Ship A has <b>0% original wood</b> (new Pine) while Ship B has <b>100% original Oak</b>!
                Does ${this.renderTerm('numerical', 'Numerical Identity')} split?
              </div>
            </div>
            ${this.renderCriteriaBlock('drydock', dd.mapping, dd.logged)}
          </div>
        </div>
      </div>
    `;
  }

  private renderBioLabModal(st: LabGameState): string {
    const bio = st.biolab;
    const organCards = ORGANS.map((o) => {
      const pct = o.id === 'brain' ? Math.min(12, Math.round(bio.year * 1.2)) : Math.min(100, Math.round((bio.year / o.yearsToReplace) * 100));
      return `
        <div class="organ-card">
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;">
            <span>${o.name}</span>
            <span style="font-family:var(--font-mono);color:var(--teal);">${pct}% new</span>
          </div>
          <div style="font-size:11px;color:#b8d8ee;margin-top:2px;">Turnover: ${o.turnoverText}</div>
          <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div>
          <div style="font-size:11px;color:#d6edf9;margin-top:5px;">${o.note}</div>
        </div>
      `;
    }).join('');

    const overallReplaced = Math.min(96, Math.round((bio.year / 10) * 94));

    return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Exhibit 2: Cell Regeneration Lab">
          <div class="modal-header">
            <h2>Exhibit 2: Cell Regeneration Lab</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">
            <div class="blueprint-stage">
              <div class="slider-row">
                <span style="font-family:var(--font-mono);color:var(--blueprint-line);font-size:14px;">SAILOR AGE +${bio.year} YRS</span>
                <input type="range" min="0" max="10" value="${bio.year}" data-slider="biolab-year" aria-label="Years of cellular regeneration" />
                <span style="font-family:var(--font-mono);color:var(--teal);font-size:13px;">~${overallReplaced}% Body Cells New</span>
              </div>
              <div style="display:flex;gap:14px;align-items:center;margin-top:10px;flex-wrap:wrap;">
                <svg width="78" height="118" viewBox="0 0 80 120" aria-hidden="true" style="flex-shrink:0;">
                  <circle cx="40" cy="20" r="14" fill="rgba(46,196,182,0.28)" stroke="#2ec4b6" stroke-width="2.5"/>
                  <rect x="24" y="38" width="32" height="44" rx="12" fill="rgba(230,162,60,${0.2 + overallReplaced * 0.006})" stroke="#4cc9f0" stroke-width="2"/>
                  <line x1="24" y1="46" x2="10" y2="74" stroke="#4cc9f0" stroke-width="5" stroke-linecap="round"/>
                  <line x1="56" y1="46" x2="70" y2="74" stroke="#4cc9f0" stroke-width="5" stroke-linecap="round"/>
                  <line x1="33" y1="82" x2="29" y2="112" stroke="#4cc9f0" stroke-width="6" stroke-linecap="round"/>
                  <line x1="47" y1="82" x2="51" y2="112" stroke="#4cc9f0" stroke-width="6" stroke-linecap="round"/>
                  <circle cx="40" cy="20" r="5" fill="#2ec4b6"/>
                </svg>
                <div style="flex:1;min-width:200px;font-size:13px;line-height:1.45;color:#d6edf9;">
                  <b>Glowing Teal Thread:</b> Even as billions of physical body cells swap out over 7–10 years, your
                  ${this.renderTerm('pattern', 'Functional Pattern')} and ${this.renderTerm('memory', 'Psychological Continuity')} stay unbroken!
                </div>
              </div>
              <div class="organs-grid">${organCards}</div>
            </div>
            ${this.renderCriteriaBlock('biolab', bio.mapping, bio.logged)}
          </div>
        </div>
      </div>
    `;
  }

  private renderTeleporterModal(st: LabGameState): string {
    const tp = st.teleporter;
    const ran = tp.lastRunMode !== null;
    const isCopy = tp.mode === 'copy';

    return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Exhibit 3: Teleporter and Mind Upload Chamber">
          <div class="modal-header">
            <h2>Exhibit 3: Teleporter & Mind Upload Chamber</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">
            <div class="blueprint-stage">
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="${!isCopy ? 'btn-amber' : 'btn-secondary'}" data-action="set-tp-mode" data-mode="destructive">
                    Mode A: Destructive Teleporter
                  </button>
                  <button type="button" class="${isCopy ? 'btn-amber' : 'btn-secondary'}" data-action="set-tp-mode" data-mode="copy">
                    Mode B: Non-Destructive Copy
                  </button>
                </div>
                <button type="button" class="btn-primary" data-action="run-tp">⚡ Run Chamber Test</button>
              </div>

              <div class="teleporter-pods">
                <div class="pod-box ${ran && !isCopy ? 'dissolved' : 'active-pod'}">
                  <div style="font-family:var(--font-mono);font-size:12px;color:var(--blueprint-line);">POD 1 • EARTH LAB</div>
                  <div style="font-size:18px;font-weight:700;margin:6px 0;">
                    ${ran && !isCopy ? 'Disassembled (0 Atoms)' : 'Original Explorer'}
                  </div>
                  <div style="font-size:12px;color:#cfe7f7;">
                    ${ran && !isCopy ? 'Physical body scanned & dismantled.' : 'Original body + memories intact.'}
                  </div>
                </div>

                <div style="text-align:center;font-family:var(--font-mono);font-size:12px;color:var(--teal);">
                  ${ran ? (isCopy ? '══ COPY BRANCH ══▶' : '── BLUEPRINT BEAM ──▶') : 'READY TO SCAN'}
                </div>

                <div class="pod-box ${ran ? 'active-pod' : ''}">
                  <div style="font-family:var(--font-mono);font-size:12px;color:var(--blueprint-line);">POD 2 • MARS / CLOUD</div>
                  <div style="font-size:18px;font-weight:700;margin:6px 0;">
                    ${ran ? (isCopy ? 'Explorer Copy #2' : 'Reconstructed Explorer') : 'Empty Receiver Pod'}
                  </div>
                  <div style="font-size:12px;color:#cfe7f7;">
                    ${ran ? 'Brand-new atoms / digital silicon, 100% matching memories!' : 'Press Run Chamber Test to transmit.'}
                  </div>
                </div>
              </div>

              <div style="font-size:13px;line-height:1.45;color:#d6edf9;">
                ${
                  ran && isCopy
                    ? `<b>Branching Paradox!</b> Now TWO explorers walk out of the pods with identical childhood memories. They share ${this.renderTerm('numerical', 'Qualitative Identity')}, but ONE person cannot numerically be TWO people!`
                    : `<b>Test Both Modes:</b> Notice how Physical Stuff is never moved—only the information pattern and memory blueprint are transmitted!`
                }
              </div>
            </div>
            ${this.renderCriteriaBlock('teleporter', tp.mapping, tp.logged)}
          </div>
        </div>
      </div>
    `;
  }

  private renderCourtroomModal(st: LabGameState): string {
    const cr = st.courtroom;

    if (st.logbook.length === 0) {
      return `
        <div class="modal-backdrop">
          <div class="modal-panel" role="dialog" aria-label="Philosopher Courtroom">
            <div class="modal-header">
              <h2>Exhibit 4: Philosopher Courtroom</h2>
              <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="text-align:center;padding:28px 20px;">
              <h3 style="font-family:var(--font-display);margin:0 0 8px;">Gather Logbook Evidence First!</h3>
              <p style="max-width:460px;margin:0 auto 18px;line-height:1.5;">
                Before debating the three philosophers, visit at least one exhibit (ideally all 3: Dry Dock, Cell Lab, and Teleporter) and record your findings in your <b>Identity Logbook</b>!
              </p>
              <button type="button" class="btn-primary" data-action="close-modal">Return to Museum Floor</button>
            </div>
          </div>
        </div>
      `;
    }

    if (cr.completed) {
      return `
        <div class="modal-backdrop">
          <div class="modal-panel" role="dialog" aria-label="Master Metaphysician Certificate">
            <div class="modal-header">
              <h2>🎓 Master Metaphysician Certificate</h2>
              <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
            </div>
            <div class="modal-body" style="text-align:center;">
              <div style="background:#fffaf0;border:3px double var(--brass);border-radius:14px;padding:20px;">
                <div style="font-family:var(--font-mono);font-size:12px;color:var(--teal-dark);letter-spacing:0.08em;">PARADOX SHIPYARD • HONOR ROLL</div>
                <h3 style="font-family:var(--font-display);font-size:28px;margin:6px 0 8px;">Case Closed, Metaphysics Explorer!</h3>
                <p style="font-size:15px;line-height:1.5;max-width:540px;margin:0 auto 14px;">
                  You investigated the Ship of Theseus, 10-year Cellular Regeneration, and Mind-Upload Branching, survived museum power outages, and defended your conclusions in the Philosopher Courtroom!
                </p>
                <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin-bottom:14px;">
                  <div class="hud-pill" style="background:var(--navy-mid);">Insight Score: <span class="hud-mono">${st.score}</span></div>
                  <div class="hud-pill" style="background:var(--navy-mid);">Evidence Logged: <span class="hud-mono">${st.logbook.length}/3</span></div>
                  <div class="hud-pill" style="background:var(--navy-mid);">Breakers Restored: <span class="hud-mono">${st.outage.outagesResolved}</span></div>
                </div>
                <div style="text-align:left;background:rgba(19,44,74,0.06);border-radius:10px;padding:12px;font-size:13px;">
                  <b>Your Courtroom Philosophy Stances:</b>
                  <ul style="margin:6px 0 0;padding-left:20px;">
                    ${cr.chosenStances.map((s) => `<li>${s}</li>`).join('')}
                  </ul>
                </div>
              </div>
              <div class="btn-row">
                <button type="button" class="btn-primary" data-action="close-modal">Keep Exploring Museum</button>
                <button type="button" class="btn-secondary" data-action="new-game">Start New Expedition</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    const round = COURT_ROUNDS[cr.roundIndex];
    const evidenceCards = st.logbook
      .map(
        (entry) => `
          <button type="button" class="evidence-card ${cr.selectedEvidenceId === entry.id ? 'selected' : ''}"
            data-action="court-evidence" data-id="${entry.id}" ${cr.roundSubmitted ? 'disabled' : ''}>
            <div class="log-meta">${entry.timestamp}</div>
            <div style="font-weight:700;font-size:14px;margin-bottom:4px;">${entry.title}</div>
            <div style="font-size:12px;color:var(--ink-muted);line-height:1.35;">${entry.summary}</div>
          </button>
        `,
      )
      .join('');

    const stanceButtons = round.stances
      .map(
        (s) => `
          <button type="button" class="evidence-card ${cr.selectedStance === s.id ? 'selected' : ''}"
            data-action="court-stance" data-id="${s.id}" ${cr.roundSubmitted ? 'disabled' : ''}>
            <div style="font-weight:700;font-size:14px;margin-bottom:3px;">⚖️ ${s.label}</div>
            <div style="font-size:12px;color:var(--ink-muted);line-height:1.35;">${s.detail}</div>
          </button>
        `,
      )
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Philosopher Courtroom Debate">
          <div class="modal-header">
            <h2>Philosopher Courtroom • Round ${cr.roundIndex + 1} of ${COURT_ROUNDS.length}</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">
            <div class="court-header-card">
              <img class="court-portrait" src="${round.portraitPath}" alt="${round.philosopherName}" />
              <div>
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--amber);text-transform:uppercase;">
                  ${round.philosopherName} • ${round.philosopherRole}
                </div>
                <div style="font-size:15px;line-height:1.45;margin-top:4px;">${round.claim}</div>
              </div>
            </div>

            <div>
              <div style="font-weight:700;font-size:14px;margin-bottom:6px;">Step 1: Cite a Chronological Logbook Note as Evidence:</div>
              <div class="evidence-list">${evidenceCards}</div>
            </div>

            <div>
              <div style="font-weight:700;font-size:14px;margin-bottom:6px;">Step 2: Choose Your Philosophical Defense:</div>
              <div class="evidence-list">${stanceButtons}</div>
            </div>

            ${
              cr.roundSubmitted
                ? `
                  <div class="feedback-box">
                    <b>⚖️ Courtroom Ruling:</b> ${cr.roundFeedback}
                  </div>
                  <div class="btn-row">
                    <button type="button" class="btn-primary" data-action="court-next">
                      ${cr.roundIndex + 1 < COURT_ROUNDS.length ? 'Next Debate Round →' : 'Receive Metaphysician Certificate 🎓'}
                    </button>
                  </div>
                `
                : `
                  <div class="btn-row">
                    <button type="button" class="btn-primary" data-action="court-submit">Present Evidence & Defend ⚖️</button>
                  </div>
                `
            }
          </div>
        </div>
      </div>
    `;
  }

  private renderLogbookModal(st: LabGameState): string {
    const entriesHtml =
      st.logbook.length === 0
        ? `<div style="text-align:center;padding:24px;color:var(--ink-muted);">
            Your Identity Logbook is empty! Visit Exhibit 1 (Dry Dock), Exhibit 2 (Cell Lab), or Exhibit 3 (Teleporter) to record your first observation.
          </div>`
        : st.logbook
            .map(
              (e) => `
                <div class="log-entry">
                  <div class="log-meta">${e.timestamp} • ARCHIVED EVIDENCE</div>
                  <div style="font-weight:700;font-size:16px;margin-bottom:4px;">${e.title}</div>
                  <div style="font-size:14px;line-height:1.45;margin-bottom:6px;">${e.summary}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:12px;margin-bottom:6px;">
                    <span class="title-pill">Physical Stuff: <b>${e.criteria.material?.toUpperCase()}</b></span>
                    <span class="title-pill">Functional Pattern: <b>${e.criteria.pattern?.toUpperCase()}</b></span>
                    <span class="title-pill">Memory: <b>${e.criteria.memory?.toUpperCase()}</b></span>
                  </div>
                  <div style="font-size:12px;color:var(--teal-dark);"><b>Real-World Link:</b> ${e.realWorldLink}</div>
                </div>
              `,
            )
            .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Identity Logbook">
          <div class="modal-header">
            <h2>📓 Chronological Identity Logbook (${st.logbook.length}/3)</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">
            <div style="font-size:14px;color:var(--ink-muted);">
              Notes logged here are safely archived for the Philosopher Courtroom Debate.
            </div>
            ${entriesHtml}
          </div>
        </div>
      </div>
    `;
  }

  private renderGlossaryModal(): string {
    const items = Object.values(GLOSSARY)
      .map(
        (g) => `
          <div class="log-entry" style="border-left-color:var(--brass);">
            <div style="font-weight:700;font-size:16px;margin-bottom:4px;">${g.label}</div>
            <div style="font-size:14px;line-height:1.45;margin-bottom:6px;">${g.plainExplanation}</div>
            <div style="font-size:13px;color:var(--ink-muted);"><b>Everyday Example:</b> ${g.realWorldExample}</div>
          </div>
        `,
      )
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-panel" role="dialog" aria-label="Philosophy Guide and Glossary">
          <div class="modal-header">
            <h2>🧭 Field Guide & Plain-English Glossary</h2>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close">✕</button>
          </div>
          <div class="modal-body">
            <div class="btn-row" style="justify-content:flex-start;">
              <button type="button" class="btn-secondary" data-action="replay-tutorial">Replay Welcome Guide</button>
              <button type="button" class="btn-amber" data-action="test-outage">⚡ Run Practice Power Outage Drill</button>
            </div>
            ${items}
          </div>
        </div>
      </div>
    `;
  }

  private getObjectiveText(st: LabGameState): string {
    if (st.outage.active) {
      const left = st.outage.switchesFixed.filter((v) => !v).length;
      return `EMERGENCY OUTAGE! Flip ${left} flashing red breaker${left > 1 ? 's' : ''} around the hall!`;
    }
    if (!st.drydock.logged) {
      return this.isCoarsePointer
        ? 'Tap Exhibit 1 (Dry Dock) to test the Ship of Theseus & log your first note.'
        : 'Walk (WASD / Click) to Exhibit 1 (Dry Dock) to test the Ship of Theseus.';
    }
    if (!st.biolab.logged) {
      return 'Visit Exhibit 2 (Cell Lab) to test 10-year human cell regeneration.';
    }
    if (!st.teleporter.logged) {
      return 'Visit Exhibit 3 (Teleporter) to compare destructive upload vs. copy branching.';
    }
    if (!st.courtroom.completed) {
      return 'All 3 exhibits logged! Head to Exhibit 4 (Philosopher Courtroom) to debate!';
    }
    return 'Master Metaphysician! Revisit any exhibit or test a practice breaker drill.';
  }

  public render(): void {
    const st = gameStore.state;

    if (st.screen === 'title') {
      const hasProgress = st.logbook.length > 0 || st.score > 0;
      this.root.innerHTML = `
        <div class="title-overlay">
          <div class="title-card">
            <div class="title-badge">K–12 Philosophy & Science Puzzle Lab</div>
            <h1>Paradox Shipyard</h1>
            <p class="title-subtitle">
              Replace every wooden plank of a ship one by one—is it still the same ship?
              Explore identity across wooden ships, regenerating human cells, and digital mind uploads!
            </p>
            <div class="title-pills">
              <span class="title-pill">⚓ Ship of Theseus Dry Dock</span>
              <span class="title-pill">🧬 10-Year Cell Lab</span>
              <span class="title-pill">⚡ Teleporter Copy Paradox</span>
              <span class="title-pill">⚖️ Philosopher Courtroom</span>
            </div>
            <div class="btn-row">
              <button type="button" class="btn-primary" data-action="start-game">
                ${hasProgress ? 'Continue Expedition' : 'Start Expedition'}
              </button>
              ${hasProgress ? '<button type="button" class="btn-secondary" data-action="new-game">New Expedition</button>' : ''}
            </div>
          </div>
        </div>
      `;
      return;
    }

    let modalHtml = '';
    if (st.activeModal === 'drydock') modalHtml = this.renderDryDockModal(st);
    else if (st.activeModal === 'biolab') modalHtml = this.renderBioLabModal(st);
    else if (st.activeModal === 'teleporter') modalHtml = this.renderTeleporterModal(st);
    else if (st.activeModal === 'courtroom') modalHtml = this.renderCourtroomModal(st);
    else if (st.activeModal === 'logbook') modalHtml = this.renderLogbookModal(st);
    else if (st.activeModal === 'glossary') modalHtml = this.renderGlossaryModal();

    const wizardHtml = st.activeWizard
      ? `
        <div class="wizard-backdrop">
          <div class="wizard-card" role="dialog" aria-label="${st.activeWizard.title}">
            <div class="wizard-eyebrow">${st.activeWizard.eyebrow}</div>
            <h3>${st.activeWizard.title}</h3>
            <p>${st.activeWizard.body}</p>
            <div class="wizard-example">${st.activeWizard.example}</div>
            <div class="btn-row" style="justify-content:flex-end;">
              <button type="button" class="btn-primary" data-action="dismiss-wizard">Got It!</button>
            </div>
          </div>
        </div>
      `
      : '';

    const outageHtml = st.outage.active
      ? `
        <div class="outage-banner">
          <span>⚠️ <b>POWER OUTAGE!</b> Breakers left: <b>${st.outage.switchesFixed.filter((v) => !v).length}</b> • Timer: <b data-outage-timer>${Math.ceil(st.outage.timeRemaining)}s</b></span>
          ${
            st.outage.notesSecured
              ? '<span style="font-size:13px;background:rgba(0,0,0,0.28);padding:4px 10px;border-radius:8px;">✓ Notes Vault-Locked</span>'
              : '<button type="button" class="btn-amber" data-action="quick-lock">🔒 Quick-Lock Logbook (+6s)</button>'
          }
        </div>
      `
      : '';

    const toastHtml = st.toast
      ? `<div class="objective-strip" style="border-color:var(--teal);background:rgba(13,48,54,0.96);">${st.toast}</div>`
      : '';

    const overlayOpen = Boolean(st.activeModal || st.activeWizard);

    this.root.innerHTML = `
      ${
        overlayOpen
          ? ''
          : `
      <div class="hud-bar">
        <div class="hud-cluster">
          <div class="hud-pill">Insight <span class="hud-mono">${st.score}</span></div>
          <div class="hud-pill">Exhibits <span class="hud-mono">${st.logbook.length}/3</span></div>
        </div>
        <div class="hud-cluster">
          <button type="button" class="hud-btn ${st.logbook.length > 0 ? 'active-badge' : ''}" data-action="open-modal" data-modal="logbook">
            📓 Logbook <span class="badge-count">${st.logbook.length}</span>
          </button>
          <button type="button" class="hud-btn" data-action="open-modal" data-modal="glossary">🧭 Guide</button>
          <button type="button" class="hud-btn" data-action="toggle-mute" aria-label="Toggle Sound">
            ${st.muted ? '🔇' : '🔊'}
          </button>
        </div>
      </div>

      <div class="bottom-dock">
        ${toastHtml}
        ${outageHtml}
        <div class="objective-strip">
          <span class="objective-tag">${st.tutorial.active && st.tutorial.step === 0 ? 'STEP 1/3' : 'GOAL'}</span>
          <span>${this.getObjectiveText(st)}</span>
        </div>
      </div>
          `
      }

      ${modalHtml}
      ${wizardHtml}
    `;
  }
}
