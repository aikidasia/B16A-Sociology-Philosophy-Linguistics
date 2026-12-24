import { CONCEPTS, GLOSSARY_TERMS, ITEMS, LEVELS, RING_INFO, SCHEMAS } from './data';
import { getIconDataUrl } from './icons';
import {
  ConceptId,
  LevelDef,
  MappingLogEntry,
  RingIndex,
  SaveData,
  SchemaId,
  ScreenMode,
} from './types';

export interface UICallbacks {
  onStartGame: (resumeSaved: boolean) => void;
  onDismissConcept: () => void;
  onSelectTrayItem: (itemId: string) => void;
  onBeginDragFromTray: (itemId: string, clientX: number, clientY: number, pointerId: number, pointerType: string) => void;
  onToggleSchema: () => void;
  onOpenModal: (modal: 'field_guide' | 'mapping_log' | 'levels' | null) => void;
  onToggleMute: () => void;
  onNextLevel: () => void;
  onReplayLevel: () => void;
  onJumpToLevel: (index: number) => void;
  onStartEndlessClash: () => void;
}

export interface UIStateView {
  screen: ScreenMode;
  level: LevelDef;
  levelIndex: number;
  score: number;
  stars: number;
  streak: number;
  activeSchema: SchemaId;
  remainingItems: string[];
  placedCount: number;
  totalCount: number;
  selectedItemId: string | null;
  tutorialHighlightItemId: string | null;
  tutorialHintText: string | null;
  lastFeedbackBanner: { title: string; body: string; tone: 'bullseye' | 'close' | 'far' } | null;
  activeConcept: ConceptId | null;
  openModal: 'field_guide' | 'mapping_log' | 'levels' | null;
  clashActive: boolean;
  clashTimeLeft: number;
  clashDuration: number;
  muted: boolean;
  saveData: SaveData;
  mappingLog: MappingLogEntry[];
  levelStarsEarned: number;
  levelAccuracyPct: number;
  endlessMode: boolean;
}

export class GameUI {
  private root: HTMLElement;
  private cb: UICallbacks;

  // Cached containers
  private titleOverlay!: HTMLElement;
  private hudTop!: HTMLElement;
  private clashBanner!: HTMLElement;
  private toastBanner!: HTMLElement;
  private trayPanel!: HTMLElement;
  private modalHost!: HTMLElement;

  // Render keys to avoid unnecessary DOM thrashing
  private lastTraySig = '';
  private lastModalSig = '';
  private lastTitleSig = '';

  constructor(root: HTMLElement, callbacks: UICallbacks) {
    this.root = root;
    this.cb = callbacks;
    this.buildShell();
  }

  private buildShell(): void {
    this.root.innerHTML = `
      <div id="title-overlay" class="overlay-backdrop"></div>
      <div id="hud-top" class="hud-top hidden"></div>
      <div id="clash-banner" class="clash-banner hidden"></div>
      <div id="toast-banner" class="toast-banner hidden"></div>
      <aside id="tray-panel" class="tray-panel hidden"></aside>
      <div id="modal-host" class="modal-host hidden"></div>
    `;
    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.hudTop = this.root.querySelector('#hud-top')!;
    this.clashBanner = this.root.querySelector('#clash-banner')!;
    this.toastBanner = this.root.querySelector('#toast-banner')!;
    this.trayPanel = this.root.querySelector('#tray-panel')!;
    this.modalHost = this.root.querySelector('#modal-host')!;
  }

  public sync(v: UIStateView): void {
    this.syncTitle(v);
    this.syncHudTop(v);
    this.syncClashBanner(v);
    this.syncToast(v);
    this.syncTray(v);
    this.syncModals(v);
  }

  private syncTitle(v: UIStateView): void {
    if (v.screen !== 'title') {
      this.titleOverlay.classList.add('hidden');
      return;
    }
    this.titleOverlay.classList.remove('hidden');
    const hasProgress = v.saveData.unlockedLevelIndex > 0 || v.saveData.highScore > 0;
    const sig = `${hasProgress}_${v.saveData.highScore}_${v.saveData.totalStars}`;
    if (sig === this.lastTitleSig) return;
    this.lastTitleSig = sig;

    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    this.titleOverlay.innerHTML = `
      <div class="title-card">
        <div class="title-eyebrow">COGNITIVE SEMANTICS LAB</div>
        <h1 class="title-heading">FUZZY CATEGORY<br>RADAR</h1>
        <p class="title-tagline">
          Plot creatures, furniture, vehicles &amp; foods onto concentric bullseyes—from classic
          <strong>Prototypes</strong> to tricky <strong>Fuzzy Edges</strong>!
        </p>
        <div class="title-pills">
          <span class="pill pill-core">● Core Prototype</span>
          <span class="pill pill-edge">◎ Fuzzy Boundary</span>
          <span class="pill pill-schema">🌿 Botanical vs. 🍳 Culinary</span>
        </div>
        <div class="title-actions">
          <button id="btn-start-play" class="btn-primary btn-lg">
            ${hasProgress ? 'Continue Mapping' : 'Start Mapping'}
          </button>
          ${
            hasProgress
              ? `<button id="btn-new-run" class="btn-secondary">Restart from Tutorial</button>`
              : ''
          }
        </div>
        <div class="title-hint">
          ${
            isTouch
              ? 'Drag items onto the rings—or tap an item, then tap a ring!'
              : 'Drag items onto the radar rings (or press 1–4 + Enter).'
          }
        </div>
        ${
          v.saveData.highScore > 0
            ? `<div class="title-record">Best Score: <strong>${v.saveData.highScore}</strong> • Total Stars: <strong>★ ${v.saveData.totalStars}</strong></div>`
            : ''
        }
      </div>
    `;

    this.titleOverlay.querySelector('#btn-start-play')?.addEventListener('click', () => {
      this.cb.onStartGame(hasProgress);
    });
    this.titleOverlay.querySelector('#btn-new-run')?.addEventListener('click', () => {
      this.cb.onStartGame(false);
    });
  }

  private syncHudTop(v: UIStateView): void {
    if (v.screen === 'title') {
      this.hudTop.classList.add('hidden');
      return;
    }
    this.hudTop.classList.remove('hidden');
    const schema = SCHEMAS[v.activeSchema];
    const progressLabel = v.endlessMode
      ? `Mapped ${v.placedCount}`
      : `${v.placedCount}/${v.totalCount}`;

    this.hudTop.innerHTML = `
      <div class="hud-left">
        <div class="hud-badge hud-category">
          <span class="hud-cat-num">${v.endlessMode ? '∞' : `MAP ${v.level.number}`}</span>
          <span class="hud-cat-name">${v.level.centerLabel}</span>
        </div>
        <div class="hud-badge hud-lens" style="border-color:${schema.accentColor}; color:${schema.accentColor}">
          <span>${schema.badgeIcon}</span>
          <span>${schema.shortLabel} Lens</span>
        </div>
      </div>
      <div class="hud-right">
        <div class="hud-stat" title="Items Mapped">
          <span class="stat-label">MAP</span>
          <span class="stat-val">${progressLabel}</span>
        </div>
        <div class="hud-stat" title="Score">
          <span class="stat-label">SCORE</span>
          <span class="stat-val">${v.score}</span>
        </div>
        <div class="hud-stat hud-stars" title="Stars">
          <span class="stat-val">★ ${v.stars}</span>
        </div>
        <button id="btn-mute" class="icon-btn" aria-label="${v.muted ? 'Unmute audio' : 'Mute audio'}" title="${v.muted ? 'Unmute' : 'Mute'}">
          ${v.muted ? '🔇' : '🔊'}
        </button>
      </div>
    `;
    this.hudTop.querySelector('#btn-mute')?.addEventListener('click', () => this.cb.onToggleMute());
  }

  private syncClashBanner(v: UIStateView): void {
    if (v.screen !== 'playing' || !v.clashActive) {
      this.clashBanner.classList.add('hidden');
      return;
    }
    this.clashBanner.classList.remove('hidden');
    const schema = SCHEMAS[v.activeSchema];
    const pct = Math.max(0, Math.min(100, (v.clashTimeLeft / Math.max(1, v.clashDuration)) * 100));
    this.clashBanner.innerHTML = `
      <div class="clash-inner">
        <span class="clash-tag">⚡ SCHEMA-CLASH • 2× STARS!</span>
        <span class="clash-rule">${schema.badgeIcon} <strong>${schema.label}</strong>: ${schema.ruleSummary}</span>
        <span class="clash-timer">${Math.ceil(v.clashTimeLeft)}s</span>
      </div>
      <div class="clash-bar"><div class="clash-fill" style="width:${pct}%"></div></div>
    `;
  }

  private syncToast(v: UIStateView): void {
    if (v.screen !== 'playing') {
      this.toastBanner.classList.add('hidden');
      return;
    }
    if (v.tutorialHintText) {
      this.toastBanner.classList.remove('hidden');
      this.toastBanner.className = 'toast-banner toast-tutorial';
      this.toastBanner.innerHTML = `<strong>GUIDED STEP:</strong> ${v.tutorialHintText}`;
      return;
    }
    if (v.lastFeedbackBanner) {
      this.toastBanner.classList.remove('hidden');
      this.toastBanner.className = `toast-banner toast-${v.lastFeedbackBanner.tone}`;
      this.toastBanner.innerHTML = `<strong>${v.lastFeedbackBanner.title}</strong> — ${v.lastFeedbackBanner.body}`;
      return;
    }
    this.toastBanner.classList.add('hidden');
  }

  private syncTray(v: UIStateView): void {
    if (v.screen === 'title') {
      this.trayPanel.classList.add('hidden');
      return;
    }
    this.trayPanel.classList.remove('hidden');

    const canSwitchSchema = v.level.availableSchemas.length > 1;
    const toolsUnlocked = v.saveData.unlockedTools;
    const sig = [
      v.level.id,
      v.activeSchema,
      v.remainingItems.join(','),
      v.selectedItemId ?? '',
      v.tutorialHighlightItemId ?? '',
      canSwitchSchema,
      toolsUnlocked.fieldGuide,
      toolsUnlocked.mappingLog,
      v.mappingLog.length,
    ].join('|');

    if (sig === this.lastTraySig) return;
    this.lastTraySig = sig;

    const schema = SCHEMAS[v.activeSchema];
    const selectedItem = v.selectedItemId ? ITEMS[v.selectedItemId] : null;
    const isTouch = window.matchMedia('(pointer: coarse)').matches;

    const cardsHtml = v.remainingItems
      .map((id) => {
        const item = ITEMS[id];
        if (!item) return '';
        const isSel = v.selectedItemId === id;
        const isTut = v.tutorialHighlightItemId === id;
        const locked = v.tutorialHighlightItemId !== null && !isTut;
        const iconUrl = getIconDataUrl(item.icon, 72);
        return `
          <button
            class="tray-card ${isSel ? 'selected' : ''} ${isTut ? 'tut-pulse' : ''} ${locked ? 'locked' : ''}"
            data-item-id="${id}"
            ${locked ? 'disabled' : ''}
            type="button"
          >
            <img src="${iconUrl}" alt="${item.name}" class="tray-icon" draggable="false" />
            <span class="tray-name">${item.name}</span>
          </button>
        `;
      })
      .join('');

    this.trayPanel.innerHTML = `
      <div class="tray-header">
        <div class="tray-title-row">
          <span class="tray-title">Specimen Tray</span>
          <span class="tray-sub">${v.remainingItems.length} left</span>
        </div>
        <div class="tray-rule-pill" style="border-left-color:${schema.accentColor}">
          ${schema.ruleSummary}
        </div>
      </div>

      <div class="tray-grid" role="list">
        ${cardsHtml || `<div class="tray-empty">All specimens plotted!</div>`}
      </div>

      ${
        selectedItem
          ? `<div class="tray-hint-box">
               <div class="hint-head"><strong>${selectedItem.name}:</strong> ${selectedItem.hint}</div>
               <div class="hint-sub">${isTouch ? 'Drag onto a ring or tap a ring on the radar!' : 'Drag to a ring, click a ring, or press 1–4 + Enter.'}</div>
             </div>`
          : ''
      }

      <div class="toolkit-bar">
        ${
          canSwitchSchema
            ? `<button id="tool-schema" class="tool-btn tool-schema-btn" type="button" style="border-color:${schema.accentColor}">
                 <span>${schema.badgeIcon}</span>
                 <span>Switch Lens</span>
               </button>`
            : ''
        }
        <button id="tool-guide" class="tool-btn ${!toolsUnlocked.fieldGuide ? 'tool-dim' : ''}" type="button" title="Prototype Field Guide">
          <span>📘</span>
          <span>Guide</span>
        </button>
        <button id="tool-log" class="tool-btn ${!toolsUnlocked.mappingLog ? 'tool-dim' : ''}" type="button" title="Accuracy & Mapping Log">
          <span>📋</span>
          <span>Log (${v.mappingLog.length})</span>
        </button>
        <button id="tool-maps" class="tool-btn" type="button" title="Select Category Map">
          <span>🗺️</span>
          <span>Maps</span>
        </button>
      </div>
    `;

    // Bind card pointerdown (supports both drag and tap-to-select)
    this.trayPanel.querySelectorAll<HTMLButtonElement>('.tray-card:not([disabled])').forEach((btn) => {
      const itemId = btn.dataset.itemId!;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.cb.onSelectTrayItem(itemId);
        this.cb.onBeginDragFromTray(itemId, e.clientX, e.clientY, e.pointerId, e.pointerType);
      });
      btn.addEventListener('click', () => {
        this.cb.onSelectTrayItem(itemId);
      });
    });

    this.trayPanel.querySelector('#tool-schema')?.addEventListener('click', () => this.cb.onToggleSchema());
    this.trayPanel.querySelector('#tool-guide')?.addEventListener('click', () => this.cb.onOpenModal('field_guide'));
    this.trayPanel.querySelector('#tool-log')?.addEventListener('click', () => this.cb.onOpenModal('mapping_log'));
    this.trayPanel.querySelector('#tool-maps')?.addEventListener('click', () => this.cb.onOpenModal('levels'));
  }

  private syncModals(v: UIStateView): void {
    const mode =
      v.activeConcept !== null
        ? `concept:${v.activeConcept}`
        : v.screen === 'level_complete'
          ? `complete:${v.level.id}:${v.score}:${v.levelStarsEarned}`
          : v.openModal
            ? `tool:${v.openModal}:${v.level.id}:${v.mappingLog.length}`
            : '';

    if (!mode) {
      this.modalHost.classList.add('hidden');
      this.lastModalSig = '';
      return;
    }

    this.modalHost.classList.remove('hidden');
    if (mode === this.lastModalSig) return;
    this.lastModalSig = mode;

    // 1. Concept Explanation Dialogue (auto-triggered educational popup)
    if (v.activeConcept) {
      const c = CONCEPTS[v.activeConcept];
      this.modalHost.innerHTML = `
        <div class="modal-card modal-concept">
          <div class="modal-eyebrow">${c.badge}</div>
          <h2 class="modal-title">${c.title}</h2>
          <div class="concept-def-box">
            <span class="concept-term">${c.term}</span>
            <p>${c.definition}</p>
          </div>
          <div class="concept-example">
            <strong>Example:</strong> ${c.example}
          </div>
          <div class="concept-realworld">
            <strong>Real-World Connection:</strong> ${c.realWorldConnection}
          </div>
          <div class="modal-actions">
            <button id="btn-concept-ok" class="btn-primary">${c.buttonLabel}</button>
          </div>
        </div>
      `;
      this.modalHost.querySelector('#btn-concept-ok')?.addEventListener('click', () => {
        this.cb.onDismissConcept();
      });
      return;
    }

    // 2. Level Complete Celebration Modal
    if (v.screen === 'level_complete') {
      const isFinalStory = v.levelIndex >= LEVELS.length - 1;
      const starIcons = [1, 2, 3]
        .map((n) => `<span class="big-star ${n <= v.levelStarsEarned ? 'lit' : ''}">★</span>`)
        .join('');
      this.modalHost.innerHTML = `
        <div class="modal-card modal-complete">
          <div class="modal-eyebrow">${isFinalStory ? 'ALL 5 MAPS MASTERED!' : 'RADAR MAP COMPLETE!'}</div>
          <h2 class="modal-title">${v.level.title}</h2>
          <div class="star-row">${starIcons}</div>
          <div class="complete-stats">
            <div class="cstat"><span>Accuracy</span><strong>${v.levelAccuracyPct}%</strong></div>
            <div class="cstat"><span>Total Score</span><strong>${v.score}</strong></div>
            <div class="cstat"><span>Stars</span><strong>★ ${v.stars}</strong></div>
          </div>
          <p class="complete-note">
            ${
              isFinalStory
                ? 'Congratulations, Master Semantics Cartographer! Try the Endless Schema-Clash Lab or review your Mapping Log.'
                : 'Great cartography! Ready to explore the next fuzzy category?'
            }
          </p>
          <div class="modal-actions">
            ${
              !isFinalStory
                ? `<button id="btn-next-level" class="btn-primary">Next Map →</button>`
                : `<button id="btn-endless" class="btn-primary">⚡ Endless Schema-Clash Lab</button>`
            }
            <button id="btn-replay-level" class="btn-secondary">Replay Map</button>
            <button id="btn-view-log" class="btn-secondary">📋 Mapping Log</button>
          </div>
        </div>
      `;
      this.modalHost.querySelector('#btn-next-level')?.addEventListener('click', () => this.cb.onNextLevel());
      this.modalHost.querySelector('#btn-endless')?.addEventListener('click', () => this.cb.onStartEndlessClash());
      this.modalHost.querySelector('#btn-replay-level')?.addEventListener('click', () => this.cb.onReplayLevel());
      this.modalHost.querySelector('#btn-view-log')?.addEventListener('click', () => this.cb.onOpenModal('mapping_log'));
      return;
    }

    // 3. Prototype Field Guide Modal
    if (v.openModal === 'field_guide') {
      const ringRows = ([1, 2, 3, 4] as RingIndex[])
        .map((r) => {
          const info = RING_INFO[r];
          return `
            <div class="guide-ring-row">
              <span class="ring-dot" style="background:${info.stroke}">R${r}</span>
              <div><strong>${info.name}:</strong> ${info.desc}</div>
            </div>
          `;
        })
        .join('');

      const glossaryRows = GLOSSARY_TERMS.map(
        (g) => `
          <div class="glossary-item">
            <strong>${g.term}</strong> — ${g.plain}
            <div class="glossary-ex"><em>e.g. ${g.example}</em></div>
          </div>
        `
      ).join('');

      const specimenRows = v.level.items
        .map((id) => {
          const item = ITEMS[id];
          if (!item) return '';
          return `
            <div class="specimen-card">
              <img src="${getIconDataUrl(item.icon, 56)}" alt="${item.name}" />
              <div>
                <strong>${item.name}</strong>
                <div class="trait-chips">${item.traits.map((t) => `<span>${t}</span>`).join('')}</div>
              </div>
            </div>
          `;
        })
        .join('');

      this.modalHost.innerHTML = `
        <div class="modal-card modal-wide">
          <div class="modal-head-row">
            <div>
              <div class="modal-eyebrow">CARTOGRAPHER'S REFERENCE</div>
              <h2 class="modal-title">📘 Prototype Field Guide</h2>
            </div>
            <button id="btn-close-modal" class="btn-close" aria-label="Close">✕</button>
          </div>
          <div class="modal-scroll">
            <h3 class="section-heading">Radar Rings</h3>
            <div class="guide-rings">${ringRows}</div>
            <h3 class="section-heading">Key Vocabulary</h3>
            <div class="glossary-list">${glossaryRows}</div>
            <h3 class="section-heading">Current Map Specimens (${v.level.centerLabel})</h3>
            <div class="specimen-grid">${specimenRows}</div>
          </div>
        </div>
      `;
      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', () => this.cb.onOpenModal(null));
      return;
    }

    // 4. Accuracy & Mapping Log Modal
    if (v.openModal === 'mapping_log') {
      const total = v.mappingLog.length;
      const bullseyes = v.mappingLog.filter((e) => e.tier === 'bullseye').length;
      const close = v.mappingLog.filter((e) => e.tier === 'close').length;
      const acc = total > 0 ? Math.round(((bullseyes + close * 0.65) / total) * 100) : 100;

      const entriesHtml =
        total === 0
          ? `<div class="empty-log">No specimens mapped yet—drag an item onto the radar to record your first entry!</div>`
          : [...v.mappingLog]
              .reverse()
              .map(
                (e) => `
              <div class="log-entry log-${e.tier}">
                <img src="${getIconDataUrl(e.itemIcon, 48)}" alt="${e.itemName}" />
                <div class="log-body">
                  <div class="log-top">
                    <strong>${e.itemName}</strong>
                    <span class="log-lens">${e.schemaLabel}</span>
                    <span class="log-pts">+${e.points}${e.clashBonus ? ' ⚡2×' : ''}</span>
                  </div>
                  <div class="log-meta">Placed: Ring ${e.placedRing} • Target: Ring ${e.targetRing} (${RING_INFO[e.targetRing].shortName})</div>
                  <div class="log-exp">${e.explanation}</div>
                </div>
              </div>
            `
              )
              .join('');

      this.modalHost.innerHTML = `
        <div class="modal-card modal-wide">
          <div class="modal-head-row">
            <div>
              <div class="modal-eyebrow">ACCURACY &amp; EVIDENCE LOG</div>
              <h2 class="modal-title">📋 Cartographer's Mapping Log</h2>
            </div>
            <button id="btn-close-modal" class="btn-close" aria-label="Close">✕</button>
          </div>
          <div class="log-summary">
            <div><span>Plotted</span><strong>${total}</strong></div>
            <div><span>Bullseyes</span><strong>★ ${bullseyes}</strong></div>
            <div><span>Accuracy</span><strong>${acc}%</strong></div>
          </div>
          <div class="modal-scroll">${entriesHtml}</div>
        </div>
      `;
      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', () => this.cb.onOpenModal(null));
      return;
    }

    // 5. Category Map Selector Modal
    if (v.openModal === 'levels') {
      const levelCards = LEVELS.map((lvl, idx) => {
        const unlocked = idx <= v.saveData.unlockedLevelIndex;
        const bestStars = v.saveData.levelBestStars[lvl.id] ?? 0;
        const isCurrent = idx === v.levelIndex && !v.endlessMode;
        return `
          <button class="level-select-card ${isCurrent ? 'current' : ''} ${!unlocked ? 'locked' : ''}" data-lvl="${idx}" ${!unlocked ? 'disabled' : ''}>
            <div class="lvl-num">MAP ${lvl.number}</div>
            <div class="lvl-name">${lvl.centerLabel}</div>
            <div class="lvl-stars">${unlocked ? '★'.repeat(bestStars) + '☆'.repeat(3 - bestStars) : '🔒 Locked'}</div>
          </button>
        `;
      }).join('');

      this.modalHost.innerHTML = `
        <div class="modal-card modal-wide">
          <div class="modal-head-row">
            <div>
              <div class="modal-eyebrow">EXPEDITION ATLAS</div>
              <h2 class="modal-title">🗺️ Choose a Category Map</h2>
            </div>
            <button id="btn-close-modal" class="btn-close" aria-label="Close">✕</button>
          </div>
          <div class="level-grid">${levelCards}</div>
          <div class="modal-actions">
            <button id="btn-endless-mode" class="btn-primary">⚡ Endless Schema-Clash Lab</button>
          </div>
        </div>
      `;
      this.modalHost.querySelector('#btn-close-modal')?.addEventListener('click', () => this.cb.onOpenModal(null));
      this.modalHost.querySelectorAll<HTMLButtonElement>('.level-select-card:not([disabled])').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.lvl);
          this.cb.onJumpToLevel(idx);
        });
      });
      this.modalHost.querySelector('#btn-endless-mode')?.addEventListener('click', () => {
        this.cb.onStartEndlessClash();
      });
    }
  }
}
