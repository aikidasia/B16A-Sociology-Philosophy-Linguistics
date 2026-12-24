import type { DeskId, ImpactLevel, PolicyBrief } from '../types';
import type { GameStore } from '../state/gameState';
import type { StudioAudio } from '../audio/studioAudio';

export interface DeskPanelCallbacks {
  onComplete: (desk: DeskId, taskId: string, trustDelta: number, polarDelta: number, brief: PolicyBrief) => void;
  onClose: () => void;
}

export class DeskPanels {
  private psychValues: Record<string, { s1: number; s2: number; feedback?: string; ok?: boolean }> = {};
  private mediaValues: Record<string, { tactics: Set<string>; action: string | null; feedback?: string; ok?: boolean }> = {};
  private ethicsValues: Record<string, { veilOn: boolean; clauses: Set<string>; feedback?: string; ok?: boolean }> = {};
  private lingValues: Record<
    string,
    {
      activeJargon: string | null;
      picks: Record<string, string>;
      channels: Set<string>;
      feedback?: string;
      ok?: boolean;
    }
  > = {};

  constructor(
    private store: GameStore,
    private audio: StudioAudio,
    private callbacks: DeskPanelCallbacks,
  ) {}

  public reset(): void {
    this.psychValues = {};
    this.mediaValues = {};
    this.ethicsValues = {};
    this.lingValues = {};
  }

  public renderDesk(
    desk: DeskId,
    bodyEl: HTMLElement,
    footerEl: HTMLElement,
  ): void {
    bodyEl.innerHTML = '';
    footerEl.innerHTML = '';

    const round = this.store.getCurrentRound();
    if (desk === 'psych') {
      this.renderPsych(round.psych, bodyEl, footerEl);
    } else if (desk === 'media') {
      this.renderMedia(round.media, bodyEl, footerEl);
    } else if (desk === 'ethics') {
      this.renderEthics(round.ethics, bodyEl, footerEl);
    } else {
      this.renderLing(round.ling, bodyEl, footerEl);
    }
  }

  // ==================== 1. PSYCHOLOGY DESK ====================
  private renderPsych(
    task: ReturnType<GameStore['getCurrentRound']>['psych'],
    bodyEl: HTMLElement,
    footerEl: HTMLElement,
  ): void {
    const done = this.store.isTaskCompleted(task.id);
    if (!this.psychValues[task.id]) {
      this.psychValues[task.id] = { s1: 22, s2: 18 };
    }
    const state = this.psychValues[task.id];

    const avg = (state.s1 + state.s2) / 2;
    const inTarget =
      state.s1 >= task.target1[0] &&
      state.s1 <= task.target1[1] &&
      state.s2 >= task.target2[0] &&
      state.s2 <= task.target2[1];

    const previewText =
      inTarget || avg >= 70
        ? task.previews.balanced
        : avg >= 42
          ? task.previews.mid
          : task.previews.low;

    const moodLabel = inTarget
      ? '✓ Calm, Evidence-Based & Inclusive'
      : avg >= 45
        ? '◐ Getting Closer — Keep Balancing Both Sliders'
        : '⚠ High Emotional Polarization';

    bodyEl.innerHTML = `
      <div class="card-box">
        <div class="card-label">Incoming Statement · ${task.sourceLabel}</div>
        <p class="quote-text">${task.originalQuote}</p>
      </div>

      <div class="card-box" style="display:flex;flex-direction:column;gap:14px;">
        <div class="card-label">Tone Reframing Sliders (Tune Both to Balanced Evidence)</div>
        <div class="slider-group">
          <div class="slider-poles">
            <span>${task.slider1Label[0]}</span>
            <strong id="psych-v1" style="color:#fff">${state.s1}%</strong>
            <span>${task.slider1Label[1]}</span>
          </div>
          <input id="psych-s1" class="studio-slider" type="range" min="0" max="100" value="${state.s1}" ${done ? 'disabled' : ''} />
        </div>
        <div class="slider-group">
          <div class="slider-poles">
            <span>${task.slider2Label[0]}</span>
            <strong id="psych-v2" style="color:#fff">${state.s2}%</strong>
            <span>${task.slider2Label[1]}</span>
          </div>
          <input id="psych-s2" class="studio-slider" type="range" min="0" max="100" value="${state.s2}" ${done ? 'disabled' : ''} />
        </div>
      </div>

      <div class="live-preview-box">
        <div class="balance-readout">
          <span class="card-label" style="margin:0;color:#fde68a">Live Reframed Headline Preview</span>
          <span id="psych-mood" style="color:${inTarget ? '#6ee7b7' : '#fde68a'}">${moodLabel}</span>
        </div>
        <p id="psych-preview" class="quote-text" style="margin-top:8px;">${previewText}</p>
      </div>

      ${
        done || state.feedback
          ? `<div class="feedback-box ${state.ok === false && !done ? 'warn' : ''}">
               <div class="feedback-title">${done ? 'Brief Published · Policy Brief Unlocked!' : 'Framing Check'}</div>
               <p class="feedback-text">${done ? task.successNote : state.feedback}</p>
             </div>`
          : ''
      }
    `;

    const s1El = bodyEl.querySelector<HTMLInputElement>('#psych-s1');
    const s2El = bodyEl.querySelector<HTMLInputElement>('#psych-s2');
    const v1El = bodyEl.querySelector<HTMLElement>('#psych-v1');
    const v2El = bodyEl.querySelector<HTMLElement>('#psych-v2');
    const prevEl = bodyEl.querySelector<HTMLElement>('#psych-preview');
    const moodEl = bodyEl.querySelector<HTMLElement>('#psych-mood');

    const updateLive = () => {
      if (!s1El || !s2El) return;
      state.s1 = Number(s1El.value);
      state.s2 = Number(s2El.value);
      this.audio.playSliderTick();
      if (v1El) v1El.textContent = `${state.s1}%`;
      if (v2El) v2El.textContent = `${state.s2}%`;
      const curAvg = (state.s1 + state.s2) / 2;
      const curTarget =
        state.s1 >= task.target1[0] &&
        state.s1 <= task.target1[1] &&
        state.s2 >= task.target2[0] &&
        state.s2 <= task.target2[1];
      if (prevEl) {
        prevEl.textContent =
          curTarget || curAvg >= 70
            ? task.previews.balanced
            : curAvg >= 42
              ? task.previews.mid
              : task.previews.low;
      }
      if (moodEl) {
        moodEl.textContent = curTarget
          ? '✓ Calm, Evidence-Based & Inclusive'
          : curAvg >= 45
            ? '◐ Getting Closer — Keep Balancing Both Sliders'
            : '⚠ High Emotional Polarization';
        moodEl.style.color = curTarget ? '#6ee7b7' : '#fde68a';
      }
    };

    s1El?.addEventListener('input', updateLive);
    s2El?.addEventListener('input', updateLive);

    footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">Goal: Move both sliders into the calm, community-focused zone (70%–95%).</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${
          done
            ? ''
            : `<button id="psych-submit-btn" class="btn-primary">Publish Reframed Brief</button>`
        }
      </div>
    `;

    footerEl.querySelector('#desk-close-btn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.callbacks.onClose();
    });

    footerEl.querySelector('#psych-submit-btn')?.addEventListener('click', () => {
      const ok =
        state.s1 >= task.target1[0] - 5 &&
        state.s1 <= 100 &&
        state.s2 >= task.target2[0] - 5 &&
        state.s2 <= 100;
      if (ok) {
        state.ok = true;
        state.feedback = task.successNote;
        this.callbacks.onComplete('psych', task.id, 4, -4, task.brief);
        this.renderPsych(task, bodyEl, footerEl);
      } else {
        this.audio.playAlert();
        state.ok = false;
        state.feedback =
          'This draft still triggers too much fear or "us-vs-them" tension. Slide both bars further right toward Evidence-Based and Shared Community (above 65%) and publish again!';
        this.renderPsych(task, bodyEl, footerEl);
      }
    });
  }

  // ==================== 2. MEDIA LITERACY DESK ====================
  private renderMedia(
    task: ReturnType<GameStore['getCurrentRound']>['media'],
    bodyEl: HTMLElement,
    footerEl: HTMLElement,
  ): void {
    const done = this.store.isTaskCompleted(task.id);
    if (!this.mediaValues[task.id]) {
      this.mediaValues[task.id] = { tactics: new Set(), action: null };
    }
    const state = this.mediaValues[task.id];

    bodyEl.innerHTML = `
      <div class="social-post">
        <div class="social-meta">
          <strong style="color:#fff">${task.handle}</strong>
          <span class="social-viral-tag">${task.viralStat}</span>
        </div>
        <p class="quote-text">${task.postBody}</p>
      </div>

      <div class="card-box">
        <div class="card-label">Step 1 · Select All Manipulation Tactics Present</div>
        <div class="chip-grid" id="media-tactics">
          ${task.tactics
            .map(
              (t) => `
            <button type="button" class="select-chip ${state.tactics.has(t.id) ? 'selected' : ''}" data-tid="${t.id}" ${done ? 'disabled' : ''}>
              ${state.tactics.has(t.id) ? '☑' : '☐'} ${t.label}
            </button>`,
            )
            .join('')}
        </div>
      </div>

      <div class="card-box">
        <div class="card-label">Step 2 · Choose the Best Civic Fact-Check Action</div>
        <div style="display:flex;flex-direction:column;gap:8px;" id="media-actions">
          ${task.actions
            .map(
              (a) => `
            <button type="button" class="select-chip ${state.action === a.id ? 'selected' : ''}" data-aid="${a.id}" ${done ? 'disabled' : ''}>
              ${state.action === a.id ? '●' : '○'} ${a.label}
            </button>`,
            )
            .join('')}
        </div>
      </div>

      ${
        done || state.feedback
          ? `<div class="feedback-box ${state.ok === false && !done ? 'warn' : ''}">
               <div class="feedback-title">${done ? 'Audit Complete · Policy Brief Unlocked!' : 'Audit Feedback'}</div>
               <p class="feedback-text">${done ? task.explanation : state.feedback}</p>
             </div>`
          : ''
      }
    `;

    bodyEl.querySelectorAll<HTMLButtonElement>('[data-tid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (done) return;
        this.audio.playClick();
        const tid = btn.dataset.tid!;
        if (state.tactics.has(tid)) state.tactics.delete(tid);
        else state.tactics.add(tid);
        this.renderMedia(task, bodyEl, footerEl);
      });
    });

    bodyEl.querySelectorAll<HTMLButtonElement>('[data-aid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (done) return;
        this.audio.playClick();
        state.action = btn.dataset.aid!;
        this.renderMedia(task, bodyEl, footerEl);
      });
    });

    footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">Spot the misleading tactics, then pick the most constructive fact-check.</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${done ? '' : `<button id="media-submit-btn" class="btn-primary">Publish Fact-Check</button>`}
      </div>
    `;

    footerEl.querySelector('#desk-close-btn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.callbacks.onClose();
    });

    footerEl.querySelector('#media-submit-btn')?.addEventListener('click', () => {
      const chosenAction = task.actions.find((a) => a.id === state.action);
      if (!chosenAction) {
        this.audio.playAlert();
        state.ok = false;
        state.feedback = 'Choose a civic fact-check action in Step 2 before publishing!';
        this.renderMedia(task, bodyEl, footerEl);
        return;
      }

      const trueIds = task.tactics.filter((t) => t.isPresent).map((t) => t.id);
      const falsePicked = task.tactics.some((t) => !t.isPresent && state.tactics.has(t.id));
      const matchedTrue = trueIds.filter((id) => state.tactics.has(id)).length;

      if (chosenAction.isBest && matchedTrue >= Math.max(1, trueIds.length - 1) && !falsePicked) {
        state.ok = true;
        state.feedback = `${chosenAction.feedback} ${task.explanation}`;
        this.callbacks.onComplete('media', task.id, 4, -4, task.brief);
        this.renderMedia(task, bodyEl, footerEl);
      } else {
        this.audio.playAlert();
        state.ok = false;
        state.feedback = !chosenAction.isBest
          ? chosenAction.feedback
          : 'Double-check Step 1: make sure you flagged the real manipulation tactics (and skipped tactics that are not present in this post).';
        this.renderMedia(task, bodyEl, footerEl);
      }
    });
  }

  // ==================== 3. PHILOSOPHY & ETHICS DESK ====================
  private renderEthics(
    task: ReturnType<GameStore['getCurrentRound']>['ethics'],
    bodyEl: HTMLElement,
    footerEl: HTMLElement,
  ): void {
    const done = this.store.isTaskCompleted(task.id);
    if (!this.ethicsValues[task.id]) {
      this.ethicsValues[task.id] = { veilOn: false, clauses: new Set() };
    }
    const state = this.ethicsValues[task.id];

    const getImpact = (residentId: string, base: ImpactLevel): ImpactLevel => {
      let current = base;
      for (const c of task.clauses) {
        if (state.clauses.has(c.id) && c.helps[residentId]) {
          current = c.helps[residentId]!;
        }
      }
      return current;
    };

    const allFair = task.residents.every((r) => getImpact(r.id, r.baseImpact) === 'fair');

    bodyEl.innerHTML = `
      <div class="card-box">
        <div class="card-label">Proposed Measure T-7 Rule</div>
        <p class="quote-text">${task.proposedRule}</p>
      </div>

      <div class="veil-bar">
        <div>
          <strong style="font-family:var(--font-display);color:#e9d5ff">
            ${state.veilOn ? '🟣 Veil of Ignorance ACTIVE' : '⚪ Step 1 · Activate Veil of Ignorance'}
          </strong>
          <div style="font-size:13px;color:var(--text-muted)">
            ${
              state.veilOn
                ? 'Your personal identity is hidden! You could be any resident below—make sure every group is treated fairly.'
                : 'Mask your own identity first so you judge this transit rule from every resident’s shoes.'
            }
          </div>
        </div>
        <button id="veil-toggle-btn" class="btn-secondary" style="border-color:var(--accent-ethics)" ${done ? 'disabled' : ''}>
          ${state.veilOn ? 'Veil Active ✓' : 'Activate Veil'}
        </button>
      </div>

      <div class="resident-grid">
        ${task.residents
          .map((r, idx) => {
            const impact = getImpact(r.id, r.baseImpact);
            const label = impact === 'fair' ? 'FAIR ✓' : impact === 'strained' ? 'STRAINED' : 'EXCLUDED ✕';
            return `
            <div class="resident-card">
              <div class="resident-name">${state.veilOn ? `Resident #${idx + 1} (${r.role})` : r.name}</div>
              <span class="impact-pill ${impact}">${label}</span>
              <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
                ${impact === 'fair' ? 'Protected & served fairly.' : r.baseNote}
              </div>
            </div>`;
          })
          .join('')}
      </div>

      <div class="card-box">
        <div class="card-label">Step 2 · Add Fairness Clauses (Choose up to ${task.maxClauses})</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${task.clauses
            .map(
              (c) => `
            <button type="button" class="clause-btn ${state.clauses.has(c.id) ? 'selected' : ''}" data-cid="${c.id}" ${done ? 'disabled' : ''}>
              <div>
                <div style="font-family:var(--font-display);color:#fff">${state.clauses.has(c.id) ? '☑' : '☐'} ${c.label}</div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${c.description}</div>
              </div>
            </button>`,
            )
            .join('')}
        </div>
      </div>

      ${
        done || state.feedback
          ? `<div class="feedback-box ${state.ok === false && !done ? 'warn' : ''}">
               <div class="feedback-title">${done ? 'Veil Test Passed · Policy Brief Unlocked!' : 'Fairness Check'}</div>
               <p class="feedback-text">${done ? task.successNote : state.feedback}</p>
             </div>`
          : ''
      }
    `;

    bodyEl.querySelector('#veil-toggle-btn')?.addEventListener('click', () => {
      if (done) return;
      this.audio.playDeskOpen();
      state.veilOn = true;
      this.renderEthics(task, bodyEl, footerEl);
    });

    bodyEl.querySelectorAll<HTMLButtonElement>('[data-cid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (done) return;
        this.audio.playClick();
        const cid = btn.dataset.cid!;
        if (state.clauses.has(cid)) {
          state.clauses.delete(cid);
        } else {
          if (state.clauses.size >= task.maxClauses) {
            const first = state.clauses.values().next().value;
            if (first) state.clauses.delete(first);
          }
          state.clauses.add(cid);
        }
        this.renderEthics(task, bodyEl, footerEl);
      });
    });

    footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">${allFair ? 'All resident groups are FAIR!' : 'Turn every Strained/Excluded resident group to FAIR.'}</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${done ? '' : `<button id="ethics-submit-btn" class="btn-primary">Run Veil Test</button>`}
      </div>
    `;

    footerEl.querySelector('#desk-close-btn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.callbacks.onClose();
    });

    footerEl.querySelector('#ethics-submit-btn')?.addEventListener('click', () => {
      if (!state.veilOn) {
        this.audio.playAlert();
        state.ok = false;
        state.feedback = 'First click "Activate Veil" so you test the rule without knowing which resident you will be!';
        this.renderEthics(task, bodyEl, footerEl);
        return;
      }
      if (allFair) {
        state.ok = true;
        state.feedback = task.successNote;
        this.callbacks.onComplete('ethics', task.id, 4, -3, task.brief);
        this.renderEthics(task, bodyEl, footerEl);
      } else {
        this.audio.playAlert();
        state.ok = false;
        state.feedback =
          'Some residents are still Strained or Excluded! Under the Veil of Ignorance, adjust your Fairness Clauses until every resident group shows FAIR ✓.';
        this.renderEthics(task, bodyEl, footerEl);
      }
    });
  }

  // ==================== 4. LINGUISTICS & SOCIOLOGY DESK ====================
  private renderLing(
    task: ReturnType<GameStore['getCurrentRound']>['ling'],
    bodyEl: HTMLElement,
    footerEl: HTMLElement,
  ): void {
    const done = this.store.isTaskCompleted(task.id);
    if (!this.lingValues[task.id]) {
      this.lingValues[task.id] = {
        activeJargon: task.jargonItems[0]?.id ?? null,
        picks: {},
        channels: new Set(),
      };
    }
    const state = this.lingValues[task.id];

    const clauseHtml = task.clauseParts
      .map((part) => {
        if (typeof part === 'string') return part;
        const item = task.jargonItems.find((j) => j.id === part.jargonId)!;
        const pickedOpt = item.options.find((o) => o.id === state.picks[item.id]);
        const isActive = state.activeJargon === item.id;
        return `<button type="button" class="jargon-token ${isActive ? 'active' : ''} ${pickedOpt ? 'translated' : ''}" data-jid="${item.id}">
          ${pickedOpt ? `✓ ${pickedOpt.text}` : `✎ ${item.term}`}
        </button>`;
      })
      .join('');

    const activeItem = task.jargonItems.find((j) => j.id === state.activeJargon);

    bodyEl.innerHTML = `
      <div class="card-box">
        <div class="card-label">Step 1 · Click Each Highlighted Jargon Term to Translate It</div>
        <div class="jargon-clause">${clauseHtml}</div>
      </div>

      ${
        activeItem && !done
          ? `<div class="card-box" style="border-color:rgba(52,211,153,0.45)">
               <div class="card-label" style="color:#6ee7b7">Jargon Translator · "${activeItem.term}"</div>
               <div style="display:flex;flex-direction:column;gap:8px;">
                 ${activeItem.options
                   .map(
                     (o) => `
                   <button type="button" class="select-chip ${state.picks[activeItem.id] === o.id ? 'selected' : ''}" data-oid="${o.id}" style="${state.picks[activeItem.id] === o.id ? 'border-color:var(--accent-ling);background:rgba(52,211,153,0.22)' : ''}">
                     ${state.picks[activeItem.id] === o.id ? '●' : '○'} ${o.text}
                   </button>`,
                   )
                   .join('')}
               </div>
             </div>`
          : ''
      }

      <div class="card-box">
        <div class="card-label">Step 2 · Choose Inclusive Multilingual Outreach Channels</div>
        <div class="chip-grid">
          ${task.outreachChannels
            .map(
              (ch) => `
            <button type="button" class="select-chip ${state.channels.has(ch.id) ? 'selected' : ''}" data-chid="${ch.id}" ${done ? 'disabled' : ''} style="${state.channels.has(ch.id) ? 'border-color:var(--accent-ling);background:rgba(52,211,153,0.22)' : ''}">
              ${state.channels.has(ch.id) ? '☑' : '☐'} ${ch.label}
            </button>`,
            )
            .join('')}
        </div>
      </div>

      ${
        done || state.feedback
          ? `<div class="feedback-box ${state.ok === false && !done ? 'warn' : ''}">
               <div class="feedback-title">${done ? 'Outreach Published · Policy Brief Unlocked!' : 'Clarity Check'}</div>
               <p class="feedback-text">${done ? task.successNote : state.feedback}</p>
             </div>`
          : ''
      }
    `;

    bodyEl.querySelectorAll<HTMLButtonElement>('[data-jid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (done) return;
        this.audio.playClick();
        state.activeJargon = btn.dataset.jid!;
        this.renderLing(task, bodyEl, footerEl);
      });
    });

    bodyEl.querySelectorAll<HTMLButtonElement>('[data-oid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (done || !activeItem) return;
        this.audio.playClick();
        state.picks[activeItem.id] = btn.dataset.oid!;
        // Auto-advance to next untranslated jargon term
        const nextUnpicked = task.jargonItems.find((j) => !state.picks[j.id]);
        if (nextUnpicked) state.activeJargon = nextUnpicked.id;
        this.renderLing(task, bodyEl, footerEl);
      });
    });

    bodyEl.querySelectorAll<HTMLButtonElement>('[data-chid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (done) return;
        this.audio.playClick();
        const chid = btn.dataset.chid!;
        if (state.channels.has(chid)) state.channels.delete(chid);
        else state.channels.add(chid);
        this.renderLing(task, bodyEl, footerEl);
      });
    });

    footerEl.innerHTML = `
      <span style="font-size:13px;color:var(--text-muted)">Translate all jargon into accurate plain English and pick inclusive channels.</span>
      <div style="display:flex;gap:8px;">
        <button id="desk-close-btn" class="btn-secondary">Back to Studio</button>
        ${done ? '' : `<button id="ling-submit-btn" class="btn-primary">Publish Voter Guide</button>`}
      </div>
    `;

    footerEl.querySelector('#desk-close-btn')?.addEventListener('click', () => {
      this.audio.playClick();
      this.callbacks.onClose();
    });

    footerEl.querySelector('#ling-submit-btn')?.addEventListener('click', () => {
      const allTranslated = task.jargonItems.every((j) => Boolean(state.picks[j.id]));
      if (!allTranslated) {
        this.audio.playAlert();
        state.ok = false;
        state.feedback = 'Click every highlighted jargon term in Step 1 and pick a plain-English translation!';
        this.renderLing(task, bodyEl, footerEl);
        return;
      }

      const allClear = task.jargonItems.every((j) => {
        const picked = j.options.find((o) => o.id === state.picks[j.id]);
        return Boolean(picked?.isClear);
      });

      const recChannels = task.outreachChannels.filter((c) => c.recommended);
      const pickedRec = recChannels.filter((c) => state.channels.has(c.id)).length;
      const pickedBad = task.outreachChannels.some((c) => !c.recommended && state.channels.has(c.id));

      if (allClear && pickedRec >= 1 && !pickedBad) {
        state.ok = true;
        state.feedback = task.successNote;
        this.callbacks.onComplete('ling', task.id, 4, -3, task.brief);
        this.renderLing(task, bodyEl, footerEl);
      } else {
        this.audio.playAlert();
        state.ok = false;
        state.feedback = !allClear
          ? 'One of your translations is still confusing jargon or inaccurate! Click each chip to choose the clearest, most honest everyday phrasing.'
          : 'Select inclusive multilingual or accessible outreach channels (and avoid legal-only formats) so every neighborhood can read the guide!';
        this.renderLing(task, bodyEl, footerEl);
      }
    });
  }
}
