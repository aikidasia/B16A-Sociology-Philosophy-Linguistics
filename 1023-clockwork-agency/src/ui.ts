import { CONCEPTS, getConcept } from './concepts';
import { LEVELS } from './levels';
import type { ConceptDef, LevelDef, SaveData } from './types';

export interface UICallbacks {
  onStart: (levelIndex: number) => void;
  onUndo: () => void;
  onReset: () => void;
  onToggleMute: () => void;
  onSelectLevel: (index: number) => void;
  onNextLevel: () => void;
  onModalDismissed: () => void;
  onUiClick: () => void;
}

export class ClockworkUI {
  private titleOverlay: HTMLElement;
  private hudLayer: HTMLElement;
  private modalBackdrop: HTMLElement;
  private modalCard: HTMLElement;
  private btnStart: HTMLButtonElement;
  private btnContinue: HTMLButtonElement;
  private hudLevelNum: HTMLElement;
  private hudLevelTitle: HTMLElement;
  private btnConcept: HTMLButtonElement;
  private btnConceptLabel: HTMLElement;
  private conceptDot: HTMLElement;
  private btnUndo: HTMLButtonElement;
  private btnReset: HTMLButtonElement;
  private btnLevels: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private objectiveText: HTMLElement;
  private controlsHint: HTMLElement;
  private feedbackToast: HTMLElement;

  private callbacks: UICallbacks;
  private modalOpen = false;
  private currentLevel: LevelDef = LEVELS[0];
  private toastTimeout: number | null = null;

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudLayer = document.getElementById('hud-layer')!;
    this.modalBackdrop = document.getElementById('modal-backdrop')!;
    this.modalCard = document.getElementById('modal-card')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnContinue = document.getElementById('btn-continue') as HTMLButtonElement;
    this.hudLevelNum = document.getElementById('hud-level-num')!;
    this.hudLevelTitle = document.getElementById('hud-level-title')!;
    this.btnConcept = document.getElementById('btn-concept') as HTMLButtonElement;
    this.btnConceptLabel = document.getElementById('btn-concept-label')!;
    this.conceptDot = document.getElementById('concept-dot')!;
    this.btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
    this.btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
    this.btnLevels = document.getElementById('btn-levels') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.objectiveText = document.getElementById('objective-text')!;
    this.controlsHint = document.getElementById('controls-hint')!;
    this.feedbackToast = document.getElementById('feedback-toast')!;

    this.bindEvents();
    this.updatePointerHint();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onStart(0);
    });

    this.btnUndo.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onUndo();
    });

    this.btnReset.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.callbacks.onReset();
    });

    this.btnConcept.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.showConceptGlossary(this.currentLevel.conceptId);
    });

    this.btnMute.addEventListener('click', () => {
      this.callbacks.onToggleMute();
    });

    this.modalBackdrop.addEventListener('click', (ev) => {
      if (ev.target === this.modalBackdrop) {
        this.closeModal();
      }
    });
  }

  public bindLevelDrawer(getSave: () => SaveData): void {
    this.btnLevels.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.showLevelSelector(getSave());
    });
  }

  public updateContinueButton(save: SaveData): void {
    if (save.highestUnlocked > 0 && save.highestUnlocked < LEVELS.length) {
      this.btnContinue.style.display = 'inline-flex';
      this.btnContinue.textContent = `Continue Dilemma ${save.highestUnlocked + 1}`;
      this.btnContinue.onclick = () => {
        this.callbacks.onUiClick();
        this.callbacks.onStart(save.highestUnlocked);
      };
    } else {
      this.btnContinue.style.display = 'none';
    }
  }

  private updatePointerHint(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.controlsHint.textContent = 'Tap brass pipes to rotate • Tap Deliberation Gates to switch values';
    } else {
      this.controlsHint.textContent =
        'Click pipes to rotate • Right-click CCW • Click Deliberation Gates to switch • Arrows + Space';
    }
  }

  public setScreen(mode: 'title' | 'playing'): void {
    if (mode === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.hudLayer.classList.add('hidden');
    } else {
      this.titleOverlay.classList.add('hidden');
      this.hudLayer.classList.remove('hidden');
    }
  }

  public updateHud(level: LevelDef, canUndo: boolean, muted: boolean, customObjective?: string): void {
    this.currentLevel = level;
    const concept = getConcept(level.conceptId);
    this.hudLevelNum.textContent = `Dilemma ${level.index + 1} / ${LEVELS.length}`;
    this.hudLevelTitle.textContent = level.title;
    this.btnConceptLabel.textContent = concept.shortBadge;
    this.conceptDot.style.background = concept.accentColor;
    this.conceptDot.style.boxShadow = `0 0 8px ${concept.accentColor}`;
    this.btnUndo.disabled = !canUndo;
    this.btnMute.textContent = muted ? 'Muted' : 'Sound On';
    this.objectiveText.textContent = customObjective ?? level.objectiveText;
  }

  public showToast(message: string): void {
    this.feedbackToast.textContent = message;
    this.feedbackToast.classList.remove('hidden');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.feedbackToast.classList.add('hidden');
      this.toastTimeout = null;
    }, 4200);
  }

  public hideToast(): void {
    this.feedbackToast.classList.add('hidden');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
      this.toastTimeout = null;
    }
  }

  public isModalOpen(): boolean {
    return this.modalOpen;
  }

  public closeModal(): void {
    if (!this.modalOpen) return;
    this.modalOpen = false;
    this.modalBackdrop.classList.add('hidden');
    this.modalCard.classList.remove('alert-theme');
    this.callbacks.onModalDismissed();
  }

  private openModal(html: string, alertTheme = false): void {
    this.modalCard.innerHTML = html;
    this.modalCard.classList.toggle('alert-theme', alertTheme);
    this.modalBackdrop.classList.remove('hidden');
    this.modalOpen = true;
  }

  public showIntroDialogue(level: LevelDef): void {
    const concept = getConcept(level.conceptId);
    const secondary = level.secondaryConceptId ? getConcept(level.secondaryConceptId) : null;

    this.openModal(`
      <div class="modal-tag" style="color:${concept.accentColor}; border-color:${concept.accentColor}66">
        <span class="legend-dot" style="background:${concept.accentColor}"></span>
        Dilemma ${level.index + 1} • ${concept.term}
      </div>
      <h2 class="modal-title">${this.escape(level.introTitle)}</h2>
      <p class="modal-body">${this.escape(level.introBody)}</p>
      <div class="concept-box" style="border-left-color:${concept.accentColor}">
        <div class="concept-box-title" style="color:${concept.accentColor}">Plain-Language Definition: ${this.escape(concept.term)}</div>
        <p>${this.escape(concept.summary)}</p>
        <p><strong>Real-life example:</strong> ${this.escape(concept.everydayExample)}</p>
      </div>
      ${
        secondary
          ? `<div class="concept-box" style="border-left-color:${secondary.accentColor}">
               <div class="concept-box-title" style="color:${secondary.accentColor}">Also Exploring: ${this.escape(secondary.term)}</div>
               <p>${this.escape(secondary.summary)}</p>
             </div>`
          : ''
      }
      <div class="modal-actions">
        <button id="modal-ok-btn" class="primary-cta" type="button">Start Routing</button>
      </div>
    `);

    const okBtn = document.getElementById('modal-ok-btn');
    okBtn?.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.closeModal();
    });
  }

  public showCoercionAlert(title: string, body: string, conceptId: string): void {
    const concept = getConcept(conceptId);
    this.openModal(
      `
      <div class="modal-tag" style="color:#ff4d5a; border-color:#ff4d5a88">
        <span class="legend-dot" style="background:#ff4d5a"></span>
        Dynamic Event • External Coercion
      </div>
      <h2 class="modal-title" style="color:#ff8089">${this.escape(title)}</h2>
      <p class="modal-body">${this.escape(body)}</p>
      <div class="concept-box" style="border-left-color:#ff4d5a">
        <div class="concept-box-title" style="color:#ff8089">What is ${this.escape(concept.term)}?</div>
        <p>${this.escape(concept.summary)}</p>
        <p><strong>Everyday example:</strong> ${this.escape(concept.everydayExample)}</p>
      </div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="primary-cta" type="button">Adapt &amp; Reroute</button>
      </div>
    `,
      true,
    );

    document.getElementById('modal-ok-btn')?.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.closeModal();
    });
  }

  public showConceptGlossary(activeConceptId: string): void {
    const active: ConceptDef = getConcept(activeConceptId);
    const otherConcepts = Object.values(CONCEPTS).filter((c) => c.id !== active.id);

    const othersHtml = otherConcepts
      .map(
        (c) => `
      <div class="concept-box" style="border-left-color:${c.accentColor}">
        <div class="concept-box-title" style="color:${c.accentColor}">${this.escape(c.term)}</div>
        <p>${this.escape(c.summary)}</p>
      </div>`,
      )
      .join('');

    this.openModal(`
      <div class="modal-tag" style="color:${active.accentColor}; border-color:${active.accentColor}66">
        <span class="legend-dot" style="background:${active.accentColor}"></span>
        Concept Guide (K–12 &amp; Family Glossary)
      </div>
      <h2 class="modal-title">${this.escape(active.term)}</h2>
      <div class="concept-box" style="border-left-color:${active.accentColor}">
        <div class="concept-box-title" style="color:${active.accentColor}">Current Focus</div>
        <p>${this.escape(active.summary)}</p>
        <p><strong>Everyday example:</strong> ${this.escape(active.everydayExample)}</p>
        <p><strong>Big question:</strong> ${this.escape(active.keyQuestion)}</p>
      </div>
      <div style="font-size:12px; text-transform:uppercase; letter-spacing:0.08em; color:var(--text-muted); margin:12px 0 8px;">
        All Philosophy Terms in Clockwork Agency
      </div>
      ${othersHtml}
      <div class="modal-actions">
        <button id="modal-ok-btn" class="primary-cta" type="button">Back to Board</button>
      </div>
    `);

    document.getElementById('modal-ok-btn')?.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.closeModal();
    });
  }

  public showLevelSummary(level: LevelDef, moves: number, isFinalLevel: boolean): void {
    const chainHtml = level.summary.chainBadges
      .map(
        (b, idx) =>
          `<span class="chain-chip" style="border-color:${b.color}; color:${b.color}">${this.escape(b.label)}</span>` +
          (idx < level.summary.chainBadges.length - 1 ? `<span class="chain-arrow">→</span>` : ''),
      )
      .join('');

    this.openModal(`
      <div class="modal-tag" style="color:#4ade80; border-color:#4ade8066">
        <span class="legend-dot" style="background:#4ade80"></span>
        Circuit Harmonized • ${moves} Moves
      </div>
      <h2 class="modal-title">${this.escape(level.summary.takeawayTitle)}</h2>
      <div class="chain-row">${chainHtml}</div>
      <p class="modal-body">${this.escape(level.summary.takeawayBody)}</p>
      <div class="reflection-box">
        <strong>Reflection Prompt:</strong> ${this.escape(level.summary.reflectionPrompt)}
      </div>
      ${
        isFinalLevel
          ? `<p class="modal-body" style="color:#ffe680; font-weight:700;">
               You completed all 5 dilemmas in Clockwork Agency! Every reasoned choice strengthens your habits and character.
             </p>`
          : ''
      }
      <div class="modal-actions">
        <button id="modal-replay-btn" class="secondary-cta" type="button">Replay</button>
        <button id="modal-next-btn" class="primary-cta" type="button">
          ${isFinalLevel ? 'Play Again from Start' : 'Next Dilemma'}
        </button>
      </div>
    `);

    document.getElementById('modal-replay-btn')?.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.closeModal();
      this.callbacks.onReset();
    });
    document.getElementById('modal-next-btn')?.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.closeModal();
      this.callbacks.onNextLevel();
    });
  }

  public showLevelSelector(save: SaveData): void {
    const itemsHtml = LEVELS.map((lvl) => {
      const completed = save.completedLevels.includes(lvl.index);
      const unlocked = lvl.index <= save.highestUnlocked || completed;
      const isCurrent = lvl.index === this.currentLevel.index;
      const statusText = completed ? 'Solved' : unlocked ? 'Open' : 'Locked';
      return `
        <button class="level-item ${isCurrent ? 'active' : ''}" data-lvl="${lvl.index}" ${unlocked ? '' : 'disabled'} type="button">
          <div>
            <div class="level-item-title">${lvl.index + 1}. ${this.escape(lvl.title)}</div>
            <div class="level-item-sub">${this.escape(lvl.subtitle)}</div>
          </div>
          <span class="level-status ${completed ? 'done' : ''}">${statusText}</span>
        </button>
      `;
    }).join('');

    this.openModal(`
      <div class="modal-tag" style="color:#d4ae64; border-color:#d4ae6466">
        <span class="legend-dot" style="background:#d4ae64"></span>
        Select a Dilemma
      </div>
      <h2 class="modal-title">Clockwork Progression</h2>
      <div class="level-list">${itemsHtml}</div>
      <div class="modal-actions">
        <button id="modal-ok-btn" class="secondary-cta" type="button">Close</button>
      </div>
    `);

    this.modalCard.querySelectorAll<HTMLButtonElement>('.level-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.lvl);
        if (Number.isFinite(idx)) {
          this.callbacks.onUiClick();
          this.closeModal();
          this.callbacks.onSelectLevel(idx);
        }
      });
    });

    document.getElementById('modal-ok-btn')?.addEventListener('click', () => {
      this.callbacks.onUiClick();
      this.closeModal();
    });
  }

  private escape(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
