import { CASES, CONCEPTS } from './data/cases';
import { GameEngine } from './game';
import { SoundController } from './audio';
import { ConceptId, VanceMood } from './types';

const MOOD_INDEX: Record<VanceMood, number> = {
  welcome: 0,
  explain: 1,
  celebrate: 2,
  skeptical: 3,
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export class PressRoomUI {
  private root: HTMLElement;
  private engine: GameEngine;
  private sound: SoundController;
  private timerEl: HTMLElement | null = null;
  private isCoarse = false;

  constructor(root: HTMLElement, engine: GameEngine, sound: SoundController) {
    this.root = root;
    this.engine = engine;
    this.sound = sound;
    this.isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.engine.on('change', () => this.render());
    this.engine.on('tick', () => this.updateTimerOnly());

    this.root.addEventListener('click', (ev) => this.handleClick(ev));
    this.render();
  }

  private updateTimerOnly(): void {
    if (!this.timerEl) return;
    const t = this.engine.state.player.timeRemaining;
    this.timerEl.textContent = formatTime(t);
    this.timerEl.classList.toggle('urgent', t <= 20);
  }

  private handleClick(ev: MouseEvent): void {
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    const btn = target.closest<HTMLElement>('[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const cx = ev.clientX || window.innerWidth * 0.5;
    const cy = ev.clientY || window.innerHeight * 0.5;

    switch (action) {
      case 'start-shift': {
        const idxStr = btn.dataset.caseIndex;
        const idx = idxStr !== undefined ? Number(idxStr) : 0;
        this.engine.startShift(Number.isFinite(idx) ? idx : 0);
        break;
      }
      case 'open-spin': {
        const spinId = btn.dataset.spinId;
        if (spinId) this.engine.openSpin(spinId);
        break;
      }
      case 'close-spin': {
        this.engine.closeSpin();
        break;
      }
      case 'choose-spin': {
        const spinId = btn.dataset.spinId;
        const choiceId = btn.dataset.choiceId;
        if (spinId && choiceId) {
          this.engine.selectSpinChoice(spinId, choiceId, cx, cy);
        }
        break;
      }
      case 'sort-claim': {
        const claimId = btn.dataset.claimId;
        const cat = btn.dataset.category as 'fact' | 'spin' | undefined;
        if (claimId && (cat === 'fact' || cat === 'spin')) {
          this.engine.sortClaim(claimId, cat, cx, cy);
        }
        break;
      }
      case 'toggle-source': {
        this.engine.toggleSourceDrawer();
        break;
      }
      case 'approve-copy': {
        this.engine.approveCopy(cx, cy);
        break;
      }
      case 'close-concept': {
        this.engine.closeConceptPopup();
        break;
      }
      case 'open-concept': {
        const cid = btn.dataset.conceptId as ConceptId | undefined;
        if (cid && cid in CONCEPTS) {
          this.engine.openConceptPopup(cid, false);
        }
        break;
      }
      case 'toggle-glossary': {
        this.engine.toggleGlossary();
        break;
      }
      case 'toggle-cases': {
        this.engine.toggleCaseSelect();
        break;
      }
      case 'toggle-mute': {
        this.sound.toggleMute();
        this.render();
        break;
      }
      case 'next-case': {
        this.engine.nextCase();
        break;
      }
      case 'replay-case': {
        this.engine.replayCase();
        break;
      }
      case 'go-title': {
        this.engine.goToTitle();
        break;
      }
      default:
        break;
    }
  }

  private renderVancePortrait(mood: VanceMood, sizeClass = 'vance-avatar'): string {
    const idx = MOOD_INDEX[mood] ?? 0;
    // 4x1 spritesheet: background-size 400% 100%, offset 0%, 33.333%, 66.666%, 100%
    const posX = (idx / 3) * 100;
    return `<div class="${sizeClass}" style="background-position: ${posX}% 0%;" role="img" aria-label="Editor Vance (${mood})"></div>`;
  }

  render(): void {
    const st = this.engine.state;
    const c = this.engine.currentCase;

    if (st.screen === 'title') {
      this.timerEl = null;
      this.root.innerHTML = this.renderTitleScreen();
      return;
    }

    const muted = this.sound.isMuted();
    const urgent = st.player.timeRemaining <= 20;
    const ready = this.engine.isReadyToApprove();

    let modalHtml = '';
    if (st.screen === 'gameover') {
      modalHtml = this.renderGameOverModal();
    } else if (st.screen === 'summary') {
      modalHtml = this.renderSummaryModal();
    } else if (st.activeConceptId) {
      modalHtml = this.renderConceptModal(st.activeConceptId);
    } else if (st.sourceDrawerOpen && c.sourceDoc) {
      modalHtml = this.renderSourceModal();
    } else if (st.activeSpinId) {
      modalHtml = this.renderDecoderModal(st.activeSpinId);
    } else if (st.glossaryOpen) {
      modalHtml = this.renderGlossaryModal();
    } else if (st.caseSelectOpen) {
      modalHtml = this.renderCaseSelectModal();
    }
    const hasModal = modalHtml.length > 0;

    const html = `
      <div class="game-shell ${hasModal ? 'has-modal' : ''}">
        <header class="hud-bar">
          <div class="hud-group hud-left">
            <div class="hud-pill case-pill">
              <span class="pill-label">CASE ${c.caseNumber}/${CASES.length}</span>
              <span class="pill-value">${escapeHtml(c.beat)}</span>
            </div>
            <div class="hud-pill clock-pill">
              <span class="pill-label">DEADLINE</span>
              <span class="pill-value clock-digits ${urgent ? 'urgent' : ''}" id="hud-clock">${formatTime(st.player.timeRemaining)}</span>
            </div>
          </div>

          <div class="hud-group hud-center">
            <div class="hud-pill score-pill">
              <span class="pill-label">SCORE</span>
              <span class="pill-value">${st.score}</span>
            </div>
            <div class="hud-pill acc-pill">
              <span class="pill-label">ACCURACY</span>
              <span class="pill-value">${st.player.accuracy}%</span>
            </div>
          </div>

          <div class="hud-group hud-right">
            <button class="hud-btn" data-action="toggle-glossary" title="Media Literacy Glossary">GLOSSARY</button>
            <button class="hud-btn" data-action="toggle-cases" title="Switch Case">CASES</button>
            <button class="hud-btn icon-btn" data-action="toggle-mute" aria-label="Toggle Mute">${muted ? '🔇' : '🔊'}</button>
          </div>
        </header>

        <main class="desk-workspace">
          <section class="paper-column" aria-label="Press Release Copy">
            <article class="press-sheet ${st.player.stamped ? 'is-stamped' : ''}">
              <div class="sheet-letterhead">
                <div class="letterhead-left">
                  <div class="company-name">${escapeHtml(c.company)}</div>
                  <div class="company-sub">${escapeHtml(c.companyTagline)}</div>
                </div>
                <div class="release-tag">${escapeHtml(c.releaseDate)}</div>
              </div>

              <div class="sheet-headline-block">
                <div class="pr-headline-label">ORIGINAL PR HEADLINE</div>
                <h1 class="pr-headline">${escapeHtml(c.prHeadline)}</h1>
              </div>

              <div class="sheet-instruction">
                <img src="assets/sprites/decoder_lens.png" class="inline-lens-icon" alt="" />
                <span>${this.isCoarse ? 'Tap' : 'Click'} glowing PR spin phrases to decode them into plain facts (${st.player.decodedCount}/${st.player.totalSpinCount})</span>
              </div>

              <div class="sheet-body">
                ${c.paragraphs
                  .map(
                    (para) =>
                      `<p class="pr-paragraph">${para
                        .map((seg) => {
                          if (seg.type === 'text') {
                            return escapeHtml(seg.text ?? '');
                          }
                          const spinId = seg.spinId ?? '';
                          const phrase = c.spinPhrases.find((p) => p.id === spinId);
                          if (!phrase) return '';
                          const isDecoded = this.engine.decodedSpinIds.has(spinId);
                          const isActive = st.activeSpinId === spinId;
                          const isFirstHint =
                            c.isTutorial &&
                            st.tutorialStep === 1 &&
                            spinId === c.spinPhrases[0].id &&
                            !isDecoded;

                          if (isDecoded) {
                            return `<span class="spin-decoded" title="Original spin: ${escapeHtml(phrase.original)}"><del class="spin-old">${escapeHtml(phrase.original)}</del> <strong class="spin-truth">${escapeHtml(phrase.plainTruth)}</strong></span>`;
                          }
                          return `<button type="button" class="spin-token ${isActive ? 'active' : ''} ${isFirstHint ? 'pulse-hint' : ''}" data-action="open-spin" data-spin-id="${spinId}">
                            <span class="spin-token-text">${escapeHtml(phrase.original)}</span>
                            <span class="spin-badge">DECODE</span>
                          </button>`;
                        })
                        .join('')}</p>`
                  )
                  .join('')}
              </div>

              ${
                st.player.stamped
                  ? `<div class="approved-stamp-overlay">
                      <img src="assets/sprites/stamp_approved.png" alt="APPROVED" class="approved-stamp-img" />
                    </div>`
                  : ''
              }
            </article>

            ${this.renderVanceDock()}
          </section>

          <aside class="clipboard-column" aria-label="Copy Editor Clipboard">
            <div class="clipboard-card">
              <div class="clipboard-clip"></div>
              <div class="clipboard-header">
                <span class="clipboard-title">COPY DESK CLIPBOARD</span>
                <span class="clipboard-progress">${st.player.sortedCount}/${st.player.totalClaimCount} SORTED</span>
              </div>

              ${
                c.sourceDoc
                  ? `<div class="source-bar">
                      <button type="button" class="source-btn ${!st.player.sourceChecked ? 'pulse-amber' : 'checked'}" data-action="toggle-source">
                        <span>📁 ${st.player.sourceChecked ? 'SOURCE VERIFIED — VIEW' : 'CHECK PRIMARY SOURCE'}</span>
                      </button>
                    </div>`
                  : ''
              }

              <div class="claims-section">
                <div class="section-kicker">SORT CLAIMS: HARD METRIC VS. VAGUE SPIN</div>
                <div class="claims-list">
                  ${c.claims
                    .map((cl) => {
                      const sorted = this.engine.sortedClaims.get(cl.id);
                      if (sorted) {
                        return `<div class="claim-card sorted sorted-${sorted}">
                          <div class="claim-text">${escapeHtml(cl.text)}</div>
                          <span class="sorted-pill pill-${sorted}">${sorted === 'fact' ? '✓ HARD METRIC' : '✕ VAGUE SPIN'}</span>
                        </div>`;
                      }
                      return `<div class="claim-card">
                        <div class="claim-text">${escapeHtml(cl.text)}</div>
                        <div class="claim-actions">
                          <button type="button" class="sort-btn btn-fact" data-action="sort-claim" data-claim-id="${cl.id}" data-category="fact">HARD METRIC</button>
                          <button type="button" class="sort-btn btn-spin" data-action="sort-claim" data-claim-id="${cl.id}" data-category="spin">VAGUE SPIN</button>
                        </div>
                      </div>`;
                    })
                    .join('')}
                </div>
              </div>

              <div class="headline-preview ${ready ? 'ready' : ''}">
                <div class="section-kicker">PLAIN-ENGLISH HEADLINE</div>
                <div class="plain-headline-text">
                  ${
                    ready || st.player.stamped
                      ? escapeHtml(c.plainHeadline)
                      : 'Decode all spin phrases & sort all claims to unlock the fair headline...'
                  }
                </div>
              </div>

              <button type="button" class="approve-btn ${ready ? 'ready' : ''}" data-action="approve-copy" ${ready ? '' : 'disabled'}>
                ${
                  st.player.stamped
                    ? '✓ SENT TO PRESS!'
                    : ready
                      ? '🔴 SLAM APPROVED STAMP'
                      : `DECODE ${st.player.decodedCount}/${st.player.totalSpinCount} • SORT ${st.player.sortedCount}/${st.player.totalClaimCount}`
                }
              </button>
            </div>
          </aside>
        </main>

        ${modalHtml}
      </div>
    `;

    this.root.innerHTML = html;
    this.timerEl = this.root.querySelector('#hud-clock');
  }

  private renderTitleScreen(): string {
    const completedCount = Object.keys(this.engine.save.completedCases).length;
    const nextIdx = Math.min(CASES.length - 1, this.engine.save.unlockedCaseIndex);
    const hasProgress = completedCount > 0;

    return `
      <div class="title-overlay">
        <div class="masthead-card">
          <div class="masthead-edition">THE DAILY CLARITY • INVESTIGATIVE COPY DESK</div>
          <div class="masthead-rule"></div>
          <div class="masthead-hero">
            <div class="masthead-portrait">
              ${this.renderVancePortrait('welcome', 'vance-title-avatar')}
            </div>
            <div class="masthead-copy">
              <h1 class="game-title">PRESS-ROOM <span style="white-space: nowrap;">DE-SPINNER</span></h1>
              <p class="game-subtitle">
                Translate glossy corporate &amp; political PR spin into plain, verifiable facts before the press deadline hits!
              </p>
              <div class="title-badges">
                <span class="t-badge">🔍 Plain-English Decoder Lens</span>
                <span class="t-badge">📊 Hard Metrics vs. Spin</span>
                <span class="t-badge">🔴 5 Newsroom Cases</span>
              </div>
            </div>
          </div>

          <div class="title-actions">
            <button type="button" class="primary-cta" data-action="start-shift" data-case-index="0">
              ${hasProgress ? 'REPLAY FROM CASE 1' : 'START SHIFT'}
            </button>
            ${
              hasProgress
                ? `<button type="button" class="secondary-cta" data-action="start-shift" data-case-index="${nextIdx}">
                    CONTINUE CASE ${nextIdx + 1}
                  </button>`
                : ''
            }
          </div>

          ${
            this.engine.save.highScore > 0
              ? `<div class="title-stats">HIGH SCORE: <strong>${this.engine.save.highScore}</strong> • CASES CLEARED: <strong>${completedCount}/${CASES.length}</strong></div>`
              : `<div class="title-stats">Guided tutorial with Editor Vance • Built for sharp readers</div>`
          }
        </div>
      </div>
    `;
  }

  private renderVanceDock(): string {
    const v = this.engine.vance;
    return `
      <div class="vance-dock">
        ${this.renderVancePortrait(v.mood, 'vance-avatar')}
        <div class="vance-bubble">
          <div class="vance-badge">${escapeHtml(v.badge ?? 'EDITOR VANCE')}</div>
          <p class="vance-text">${escapeHtml(v.text)}</p>
        </div>
      </div>
    `;
  }

  private renderDecoderModal(spinId: string): string {
    const c = this.engine.currentCase;
    const phrase = c.spinPhrases.find((p) => p.id === spinId);
    if (!phrase) return '';

    return `
      <div class="modal-backdrop">
        <div class="decoder-modal" role="dialog" aria-label="Plain-English De-Spinner Lens">
          <div class="decoder-header">
            <img src="assets/sprites/decoder_lens.png" class="decoder-icon" alt="" />
            <div class="decoder-title-wrap">
              <div class="decoder-kicker">PLAIN-ENGLISH DE-SPINNER LENS</div>
              <div class="decoder-original">“${escapeHtml(phrase.original)}”</div>
            </div>
            <button type="button" class="modal-close" data-action="close-spin" aria-label="Close">✕</button>
          </div>

          ${
            phrase.requiresSourceCheck && !this.engine.state.player.sourceChecked && c.sourceDoc
              ? `<div class="decoder-source-hint">
                  <span>💡 Want the exact numbers? Inspect the Primary Source first!</span>
                  <button type="button" class="mini-source-btn" data-action="toggle-source">OPEN SOURCE</button>
                </div>`
              : ''
          }

          <div class="decoder-prompt">Choose the accurate, fair plain-English translation:</div>
          <div class="decoder-choices">
            ${phrase.choices
              .map(
                (ch) => `
                <button type="button" class="choice-btn" data-action="choose-spin" data-spin-id="${spinId}" data-choice-id="${ch.id}">
                  <span class="choice-letter">${ch.id.toUpperCase()}</span>
                  <span class="choice-text">${escapeHtml(ch.text)}</span>
                </button>`
              )
              .join('')}
          </div>

          ${
            this.engine.lastFeedback && this.engine.lastFeedback.type === 'bad'
              ? `<div class="decoder-feedback bad">${escapeHtml(this.engine.lastFeedback.text)}</div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  private renderSourceModal(): string {
    const doc = this.engine.currentCase.sourceDoc;
    if (!doc) return '';
    return `
      <div class="modal-backdrop">
        <div class="source-modal" role="dialog" aria-label="Primary Source Document">
          <div class="modal-top">
            <div>
              <div class="modal-kicker">${escapeHtml(doc.sourceLabel)}</div>
              <h2 class="modal-title">${escapeHtml(doc.title)}</h2>
            </div>
            <button type="button" class="modal-close" data-action="toggle-source" aria-label="Close">✕</button>
          </div>
          <div class="source-date">${escapeHtml(doc.date)}</div>
          <ul class="source-list">
            ${doc.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
          <div class="source-summary">${escapeHtml(doc.summaryNote)}</div>
          <button type="button" class="primary-cta small-cta" data-action="toggle-source">BACK TO COPY DESK</button>
        </div>
      </div>
    `;
  }

  private renderConceptModal(conceptId: ConceptId): string {
    const def = CONCEPTS[conceptId];
    return `
      <div class="modal-backdrop">
        <div class="concept-modal" role="dialog" aria-label="Media Literacy Concept">
          <div class="concept-header">
            ${this.renderVancePortrait('explain', 'vance-concept-avatar')}
            <div>
              <div class="modal-kicker">${escapeHtml(def.tag)}</div>
              <h2 class="modal-title">${escapeHtml(def.title)}</h2>
            </div>
          </div>
          <p class="concept-def">${escapeHtml(def.plainDefinition)}</p>
          <div class="concept-compare">
            <div class="compare-box spin-box">
              <div class="compare-label">PR SPIN</div>
              <div class="compare-val">${escapeHtml(def.exampleSpin)}</div>
            </div>
            <div class="compare-arrow">→</div>
            <div class="compare-box fact-box">
              <div class="compare-label">PLAIN REALITY</div>
              <div class="compare-val">${escapeHtml(def.exampleFact)}</div>
            </div>
          </div>
          <div class="concept-why"><strong>Why it matters:</strong> ${escapeHtml(def.whyItMatters)}</div>
          <button type="button" class="primary-cta small-cta" data-action="close-concept">GOT IT — BACK TO DESK</button>
        </div>
      </div>
    `;
  }

  private renderGlossaryModal(): string {
    const all = Object.values(CONCEPTS);
    return `
      <div class="modal-backdrop">
        <div class="glossary-modal" role="dialog" aria-label="Media Literacy Glossary">
          <div class="modal-top">
            <div>
              <div class="modal-kicker">COPY-EDITOR FIELD GUIDE</div>
              <h2 class="modal-title">Media Literacy Glossary</h2>
            </div>
            <button type="button" class="modal-close" data-action="toggle-glossary" aria-label="Close">✕</button>
          </div>
          <div class="glossary-grid">
            ${all
              .map(
                (item) => `
                <div class="glossary-item">
                  <div class="glossary-tag">${escapeHtml(item.tag)}</div>
                  <div class="glossary-name">${escapeHtml(item.title)}</div>
                  <p class="glossary-desc">${escapeHtml(item.plainDefinition)}</p>
                </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderCaseSelectModal(): string {
    return `
      <div class="modal-backdrop">
        <div class="cases-modal" role="dialog" aria-label="Select Press Release Case">
          <div class="modal-top">
            <div>
              <div class="modal-kicker">NEWSROOM ASSIGNMENTS</div>
              <h2 class="modal-title">Choose a Case</h2>
            </div>
            <button type="button" class="modal-close" data-action="toggle-cases" aria-label="Close">✕</button>
          </div>
          <div class="case-list">
            ${CASES.map((cs, idx) => {
              const res = this.engine.save.completedCases[cs.id];
              const isCurrent = idx === this.engine.state.player.caseIndex;
              return `
                <button type="button" class="case-row ${isCurrent ? 'current' : ''}" data-action="start-shift" data-case-index="${idx}">
                  <div class="case-row-left">
                    <span class="case-num">CASE ${cs.caseNumber}</span>
                    <span class="case-name">${escapeHtml(cs.company)} — ${escapeHtml(cs.beat)}</span>
                  </div>
                  <span class="case-status">${res ? `GRADE ${res.grade} • ${res.accuracy}%` : isCurrent ? 'ACTIVE' : 'PLAY'}</span>
                </button>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  private renderSummaryModal(): string {
    const c = this.engine.currentCase;
    const res = this.engine.lastCaseResult;
    const isFinalCase = this.engine.state.player.caseIndex >= CASES.length - 1;

    return `
      <div class="modal-backdrop">
        <div class="summary-modal" role="dialog" aria-label="Shift Summary">
          <div class="summary-top">
            <div>
              <div class="modal-kicker">EDITION APPROVED • CASE ${c.caseNumber} CLEARED</div>
              <h2 class="modal-title">${escapeHtml(c.plainHeadline)}</h2>
            </div>
            <div class="grade-badge grade-${res?.grade ?? 'A'}">${res?.grade ?? 'A'}</div>
          </div>

          <div class="summary-stats">
            <div class="stat-box">
              <div class="stat-label">SHIFT SCORE</div>
              <div class="stat-val">${res?.score ?? this.engine.state.score}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">ACCURACY</div>
              <div class="stat-val">${res?.accuracy ?? 100}%</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">TIME LEFT</div>
              <div class="stat-val">${formatTime(res?.timeRemaining ?? 0)}</div>
            </div>
          </div>

          <div class="recap-list">
            <div class="section-kicker">EUPHEMISMS TRANSLATED</div>
            ${c.spinPhrases
              .map(
                (sp) => `
                <div class="recap-row">
                  <span class="recap-spin">“${escapeHtml(sp.original)}”</span>
                  <span class="recap-arrow">→</span>
                  <span class="recap-fact">${escapeHtml(sp.plainTruth)}</span>
                </div>`
              )
              .join('')}
          </div>

          <div class="takeaway-box">
            <strong>Press-Room Takeaway:</strong> ${escapeHtml(c.takeaway)}
          </div>

          <div class="summary-actions">
            <button type="button" class="secondary-cta" data-action="replay-case">REPLAY CASE</button>
            <button type="button" class="primary-cta" data-action="next-case">
              ${isFinalCase ? 'PLAY SHIFT AGAIN' : `NEXT: CASE ${c.caseNumber + 1}`}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGameOverModal(): string {
    const c = this.engine.currentCase;
    return `
      <div class="modal-backdrop">
        <div class="summary-modal gameover-modal" role="dialog" aria-label="Press Deadline Missed">
          <div class="concept-header">
            ${this.renderVancePortrait('skeptical', 'vance-concept-avatar')}
            <div>
              <div class="modal-kicker">DEADLINE MISSED</div>
              <h2 class="modal-title">The Presses Rolled Without Us!</h2>
            </div>
          </div>
          <p class="concept-def">
            Time ran out on <strong>${escapeHtml(c.company)}</strong>, so the unedited PR spin almost slipped into print. Ready to take another crack at it?
          </p>
          <div class="summary-actions">
            <button type="button" class="secondary-cta" data-action="go-title">TITLE DESK</button>
            <button type="button" class="primary-cta" data-action="replay-case">RETRY CASE ${c.caseNumber}</button>
          </div>
        </div>
      </div>
    `;
  }
}
