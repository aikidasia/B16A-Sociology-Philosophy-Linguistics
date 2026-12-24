import { CONCEPTS } from '../data/concepts';
import type {
  ConceptCard,
  ConceptId,
  GameStateSnapshot,
  PlazaRoleDef,
  RhythmState,
  ScenarioConfig,
} from '../types';

export interface HudCallbacks {
  onStartGame: () => void;
  onDismissConcept: () => void;
  onSelectRole: (roleId: string) => void;
  onRhythmTap: () => void;
  onNextLevel: () => void;
  onRetryLevel: () => void;
  onReplayAll: () => void;
  onToggleMute: () => boolean;
}

export class HudOverlay {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private hudTopEl!: HTMLElement;
  private kickerEl!: HTMLElement;
  private stageNameEl!: HTMLElement;
  private scoreValEl!: HTMLElement;
  private muteBtnEl!: HTMLButtonElement;
  private glossaryBtnEl!: HTMLButtonElement;

  private objectiveEl!: HTMLElement;
  private hudBottomEl!: HTMLElement;

  // Boardroom meter
  private boardroomMeterEl!: HTMLElement;
  private tokensLabelEl!: HTMLElement;
  private pressurePctEl!: HTMLElement;
  private pressureFillEl!: HTMLElement;

  // Plaza role bar
  private roleBarEl!: HTMLElement;

  // Rhythm panel
  private rhythmPanelEl!: HTMLElement;
  private rhythmStatusEl!: HTMLElement;
  private rhythmComboEl!: HTMLElement;
  private rhythmNotesEl!: HTMLElement;
  private rhythmProgressTextEl!: HTMLElement;
  private rhythmProgressFillEl!: HTMLElement;
  private rhythmTapBtnEl!: HTMLButtonElement;

  // Modals
  private titleModalEl!: HTMLElement;
  private conceptModalEl!: HTMLElement;
  private glossaryModalEl!: HTMLElement;
  private resultModalEl!: HTMLElement;

  private isCoarsePointer = false;

  constructor(root: HTMLElement, callbacks: HudCallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches === true;

    this.buildDom();
  }

  private buildDom(): void {
    this.root.innerHTML = `
      <div class="hud-top-stack">
        <div class="hud-top hidden" id="hud-top">
          <div class="hud-pill">
            <div class="hud-title-group">
              <span class="hud-kicker" id="hud-kicker">LAB 1 OF 4</span>
              <span class="hud-stage-name" id="hud-stage-name">The Line-Length Vote</span>
            </div>
          </div>
          <div class="hud-stats">
            <div class="stat-badge">
              <span class="stat-label">Score</span>
              <span class="stat-val" id="hud-score">0</span>
            </div>
            <button class="icon-btn" id="btn-glossary" type="button" aria-label="Lab Glossary">Glossary</button>
            <button class="icon-btn" id="btn-mute" type="button" aria-label="Toggle Audio">SFX: ON</button>
          </div>
        </div>

        <div class="objective-banner hidden" id="objective-banner"></div>
      </div>

      <div class="hud-bottom" id="hud-bottom">
        <div class="meter-card hidden" id="boardroom-meter">
          <div class="meter-header">
            <span id="tokens-label">Dissenters Ready: 1</span>
            <span id="pressure-pct">Peer Pressure: 0%</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill" id="pressure-fill" style="width: 0%; background: #e5534b;"></div>
          </div>
        </div>

        <div class="role-bar hidden" id="role-bar"></div>

        <div class="rhythm-panel hidden" id="rhythm-panel">
          <div class="rhythm-top">
            <span class="rhythm-status-pill synced" id="rhythm-status">CROWD SYNCED</span>
            <span id="rhythm-combo">Combo: 0</span>
          </div>
          <div class="rhythm-lane">
            <div class="rhythm-zone"></div>
            <div class="rhythm-notes-layer" id="rhythm-notes"></div>
          </div>
          <div class="rhythm-actions">
            <button class="rhythm-tap-btn" id="btn-rhythm-tap" type="button">
              ${this.isCoarsePointer ? 'TAP BEAT!' : 'SYNC BEAT (SPACE)'}
            </button>
            <div class="rhythm-progress-wrap">
              <div class="meter-header" style="color: #fcf8ef; margin-bottom: 2px;">
                <span>Rescue Sync</span>
                <span id="rhythm-progress-text">0 / 8</span>
              </div>
              <div class="meter-track" style="background: rgba(255,255,255,0.18); border-color: #fff;">
                <div class="meter-fill" id="rhythm-progress-fill" style="width: 0%; background: #1c9c8c;"></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Title Overlay over live world -->
      <div class="modal-backdrop" id="modal-title">
        <div class="modal-card title-card">
          <span class="tag-pill">Social Psychology Lab</span>
          <h1 class="modal-title">FLIP THE CROWD</h1>
          <p class="modal-subtitle">
            Step in as a social-psychology facilitator! Break boardroom <strong>Groupthink</strong> with one brave dissenter, and defeat the <strong>Bystander Effect</strong> in a crowded civic plaza.
          </p>
          <div class="concept-box" style="text-align: left;">
            <strong>How to Play:</strong><br/>
            • <strong>Boardrooms:</strong> Click open seats to place an Independent Dissenter and flip peer pressure.<br/>
            • <strong>Civic Plazas:</strong> Assign specific emergency roles, then hit the rhythm beat to coordinate the rescue!
          </div>
          <div class="btn-row">
            <button class="primary-btn" id="btn-start-game" type="button">Start Interactive Lab</button>
          </div>
        </div>
      </div>

      <!-- Concept Pop-up Modal -->
      <div class="modal-backdrop hidden" id="modal-concept">
        <div class="modal-card" id="concept-card-inner"></div>
      </div>

      <!-- Glossary Modal -->
      <div class="modal-backdrop hidden" id="modal-glossary">
        <div class="modal-card">
          <span class="tag-pill">Field Notebook</span>
          <h2 class="modal-title" style="font-size: 26px;">Social Psychology Glossary</h2>
          <div class="glossary-list" id="glossary-list"></div>
          <div class="btn-row">
            <button class="primary-btn" id="btn-close-glossary" type="button">Back to Lab</button>
          </div>
        </div>
      </div>

      <!-- Scenario Complete / Retry / Victory Modal -->
      <div class="modal-backdrop hidden" id="modal-result">
        <div class="modal-card" id="result-card-inner"></div>
      </div>
    `;

    this.hudTopEl = this.q('#hud-top');
    this.kickerEl = this.q('#hud-kicker');
    this.stageNameEl = this.q('#hud-stage-name');
    this.scoreValEl = this.q('#hud-score');
    this.muteBtnEl = this.q('#btn-mute') as HTMLButtonElement;
    this.glossaryBtnEl = this.q('#btn-glossary') as HTMLButtonElement;

    this.objectiveEl = this.q('#objective-banner');
    this.hudBottomEl = this.q('#hud-bottom');

    this.boardroomMeterEl = this.q('#boardroom-meter');
    this.tokensLabelEl = this.q('#tokens-label');
    this.pressurePctEl = this.q('#pressure-pct');
    this.pressureFillEl = this.q('#pressure-fill');

    this.roleBarEl = this.q('#role-bar');

    this.rhythmPanelEl = this.q('#rhythm-panel');
    this.rhythmStatusEl = this.q('#rhythm-status');
    this.rhythmComboEl = this.q('#rhythm-combo');
    this.rhythmNotesEl = this.q('#rhythm-notes');
    this.rhythmProgressTextEl = this.q('#rhythm-progress-text');
    this.rhythmProgressFillEl = this.q('#rhythm-progress-fill');
    this.rhythmTapBtnEl = this.q('#btn-rhythm-tap') as HTMLButtonElement;

    this.titleModalEl = this.q('#modal-title');
    this.conceptModalEl = this.q('#modal-concept');
    this.glossaryModalEl = this.q('#modal-glossary');
    this.resultModalEl = this.q('#modal-result');

    // Bindings
    this.q('#btn-start-game').addEventListener('click', () => {
      this.cb.onStartGame();
    });

    this.muteBtnEl.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.muteBtnEl.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
    });

    this.glossaryBtnEl.addEventListener('click', () => {
      this.glossaryModalEl.classList.remove('hidden');
    });

    this.q('#btn-close-glossary').addEventListener('click', () => {
      this.glossaryModalEl.classList.add('hidden');
    });

    this.rhythmTapBtnEl.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      this.cb.onRhythmTap();
    });
  }

  private q(sel: string): HTMLElement {
    const el = this.root.querySelector(sel);
    if (!el) throw new Error(`Missing HUD element: ${sel}`);
    return el as HTMLElement;
  }

  public setMutedLabel(muted: boolean): void {
    this.muteBtnEl.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
  }

  public showTitle(): void {
    this.titleModalEl.classList.remove('hidden');
    this.hudTopEl.classList.add('hidden');
    this.objectiveEl.classList.add('hidden');
    this.boardroomMeterEl.classList.add('hidden');
    this.roleBarEl.classList.add('hidden');
    this.rhythmPanelEl.classList.add('hidden');
    this.conceptModalEl.classList.add('hidden');
    this.resultModalEl.classList.add('hidden');
  }

  public hideTitle(): void {
    this.titleModalEl.classList.add('hidden');
    this.hudTopEl.classList.remove('hidden');
    this.objectiveEl.classList.remove('hidden');
  }

  public showConceptModal(card: ConceptCard): void {
    const inner = this.q('#concept-card-inner');
    inner.innerHTML = `
      <span class="tag-pill">${card.badge}</span>
      <h2 class="modal-title" style="font-size: 28px;">${card.title}</h2>
      <div class="concept-box">${card.plainDefinition}</div>
      <div class="skill-box">
        <strong>Real-World Life Skill</strong>
        ${card.realWorldSkill}
      </div>
      <div class="btn-row">
        <button class="primary-btn" id="btn-concept-ok" type="button">Got It — Let’s Try!</button>
      </div>
    `;
    this.conceptModalEl.classList.remove('hidden');
    inner.querySelector('#btn-concept-ok')?.addEventListener('click', () => {
      this.cb.onDismissConcept();
    });
  }

  public hideConceptModal(): void {
    this.conceptModalEl.classList.add('hidden');
  }

  public updateGlossary(unlocked: ConceptId[]): void {
    const list = this.q('#glossary-list');
    if (unlocked.length === 0) {
      list.innerHTML = `<p class="modal-subtitle">Play through scenarios to unlock psychology terms!</p>`;
      return;
    }
    list.innerHTML = unlocked
      .map((id) => {
        const c = CONCEPTS[id];
        return `
          <div class="glossary-item">
            <h4>${c.title}</h4>
            <p>${c.plainDefinition}</p>
          </div>
        `;
      })
      .join('');
  }

  public updateHud(
    scenario: ScenarioConfig,
    state: GameStateSnapshot,
    objectiveOverride?: string
  ): void {
    this.kickerEl.textContent = scenario.kicker;
    this.stageNameEl.textContent = scenario.title;
    this.scoreValEl.textContent = String(state.score);
    this.objectiveEl.innerHTML = objectiveOverride ?? scenario.objectiveText;

    // Boardroom meter visibility
    const showBoardroomMeter =
      scenario.kind === 'boardroom' &&
      (state.phase === 'boardroom_place' ||
        state.phase === 'boardroom_panic' ||
        state.phase === 'boardroom_flipped');

    if (showBoardroomMeter) {
      this.boardroomMeterEl.classList.remove('hidden');
      this.tokensLabelEl.textContent = `Dissenters Ready: ${state.dissenterTokensLeft}`;
      const pct = Math.round(state.pressurePercent);
      this.pressurePctEl.textContent =
        scenario.pressureRatePerSec === 0
          ? 'Tutorial Mode (No Timer)'
          : `Peer Pressure: ${pct}%`;
      this.pressureFillEl.style.width = `${Math.min(100, pct)}%`;
      this.pressureFillEl.style.background =
        state.phase === 'boardroom_flipped'
          ? '#1c9c8c'
          : pct > 70
            ? '#c23932'
            : '#e5534b';
    } else {
      this.boardroomMeterEl.classList.add('hidden');
    }

    // Plaza role bar visibility
    if (scenario.kind === 'plaza' && state.phase === 'plaza_assign') {
      this.roleBarEl.classList.remove('hidden');
    } else {
      this.roleBarEl.classList.add('hidden');
    }

    // Plaza rhythm panel visibility
    if (scenario.kind === 'plaza' && state.phase === 'plaza_rhythm') {
      this.rhythmPanelEl.classList.remove('hidden');
    } else {
      this.rhythmPanelEl.classList.add('hidden');
    }
  }

  public renderRoleBar(
    roles: PlazaRoleDef[],
    assignedRoleIds: Set<string>,
    activeRoleId: string | null
  ): void {
    this.roleBarEl.innerHTML = roles
      .map((r) => {
        const isAssigned = assignedRoleIds.has(r.id);
        const isActive = r.id === activeRoleId && !isAssigned;
        const cls = isAssigned ? 'role-chip assigned' : isActive ? 'role-chip active' : 'role-chip';
        const suffix = isAssigned ? ' ✓' : '';
        return `
          <button class="${cls}" data-role="${r.id}" type="button" ${isAssigned ? 'disabled' : ''}>
            <span class="role-dot" style="background:${r.colorHex};"></span>
            <span>${r.label}${suffix}</span>
          </button>
        `;
      })
      .join('');

    this.roleBarEl.querySelectorAll<HTMLButtonElement>('button[data-role]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const roleId = btn.dataset.role;
        if (roleId) this.cb.onSelectRole(roleId);
      });
    });
  }

  public updateRhythmPanel(rhythm: RhythmState): void {
    if (!rhythm.active) return;

    this.rhythmStatusEl.textContent = rhythm.crowdSynced
      ? 'CROWD MOVING IN SYNC'
      : 'STALLED — PASSIVE WAITING';
    this.rhythmStatusEl.className = rhythm.crowdSynced
      ? 'rhythm-status-pill synced'
      : 'rhythm-status-pill stalled';

    this.rhythmComboEl.textContent = `Combo: ${rhythm.combo}×`;
    this.rhythmProgressTextEl.textContent = `${rhythm.hits} / ${rhythm.targetHits}`;
    const pct = Math.min(100, Math.round((rhythm.hits / Math.max(1, rhythm.targetHits)) * 100));
    this.rhythmProgressFillEl.style.width = `${pct}%`;

    // Render beat notes moving from right (+1) toward center (0) and exiting left (-1)
    this.rhythmNotesEl.innerHTML = rhythm.beatOffsets
      .map((offset) => {
        // Map offset [-0.65 .. 1.0] into percentage [10% .. 95%] with 0 at 50%
        const leftPct = 50 + offset * 48;
        if (leftPct < 4 || leftPct > 96) return '';
        const near = Math.abs(offset) < 0.16;
        const bg = near ? '#4be0cc' : '#e9a825';
        const scale = near ? 1.2 : 1.0;
        return `<div class="rhythm-note" style="left:${leftPct.toFixed(1)}%; background:${bg}; transform:translate(-50%,-50%) scale(${scale});"></div>`;
      })
      .join('');
  }

  public showScenarioResult(opts: {
    won: boolean;
    isFinalLevel: boolean;
    title: string;
    takeaway: string;
    score: number;
  }): void {
    const inner = this.q('#result-card-inner');
    const badge = opts.won
      ? opts.isFinalLevel
        ? 'All Labs Complete!'
        : 'Scenario Complete!'
      : 'Peer Pressure Won';

    const actionHtml = opts.won
      ? opts.isFinalLevel
        ? `<button class="primary-btn" id="btn-replay-all" type="button">Play Lab Again</button>`
        : `<button class="primary-btn" id="btn-next-level" type="button">Next Scenario →</button>`
      : `<button class="primary-btn" id="btn-retry-level" type="button">Try Again</button>`;

    inner.innerHTML = `
      <span class="tag-pill" style="background:${opts.won ? '#1c9c8c' : '#e5534b'};">${badge}</span>
      <h2 class="modal-title" style="font-size: 28px;">${opts.title}</h2>
      <div class="concept-box">${opts.takeaway}</div>
      <div class="skill-box" style="display:flex; justify-content:space-between; align-items:center;">
        <span><strong>Lab Facilitator Score</strong>Keep breaking groupthink & bystander freezes!</span>
        <span style="font-family:var(--font-display); font-size:26px; color:#13786b;">${opts.score}</span>
      </div>
      <div class="btn-row">
        ${actionHtml}
      </div>
    `;

    this.resultModalEl.classList.remove('hidden');
    inner.querySelector('#btn-next-level')?.addEventListener('click', () => {
      this.resultModalEl.classList.add('hidden');
      this.cb.onNextLevel();
    });
    inner.querySelector('#btn-retry-level')?.addEventListener('click', () => {
      this.resultModalEl.classList.add('hidden');
      this.cb.onRetryLevel();
    });
    inner.querySelector('#btn-replay-all')?.addEventListener('click', () => {
      this.resultModalEl.classList.add('hidden');
      this.cb.onReplayAll();
    });
  }

  public hideResultModal(): void {
    this.resultModalEl.classList.add('hidden');
  }
}
