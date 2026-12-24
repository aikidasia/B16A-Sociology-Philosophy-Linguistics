import { audio } from '../audio';
import { CONCEPTS, GATE_META, TRAVELER_SCENARIOS } from '../data/curriculum';
import { gameEvents } from '../events';
import type {
  ConceptPopupData,
  HudSnapshot,
  RewindNoticeData,
  SaveData,
  TravelerScenarioData,
} from '../types';

export class OverlayUI {
  private root: HTMLElement;
  private titleEl!: HTMLElement;
  private hudBarEl!: HTMLElement;
  private hintEl!: HTMLElement;
  private modalBackdropEl!: HTMLElement;
  private modalCardEl!: HTMLElement;

  private scoreValEl!: HTMLElement;
  private badgeValEl!: HTMLElement;
  private waveValEl!: HTMLElement;
  private stampValEl!: HTMLElement;
  private muteBtnEl!: HTMLButtonElement;

  private latestHud: HudSnapshot | null = null;
  private saveData: SaveData;

  constructor(root: HTMLElement, saveData: SaveData) {
    this.root = root;
    this.saveData = saveData;
    this.buildBaseDom();
    this.bindEvents();
  }

  private buildBaseDom(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    const hintText = isCoarse
      ? 'Drag a custom card into a gate, or tap a card and tap a gate!'
      : 'Drag cards into gates, click a gate, or press 1 (Folkways) • 2 (Mores) • 3 (Taboos)';

    this.root.innerHTML = `
      <div class="hud-bar hidden" id="hud-bar">
        <div class="hud-group">
          <div class="hud-pill" title="Score">
            <span class="label">Score</span>
            <span id="hud-score">0</span>
          </div>
          <div class="hud-pill" title="Compass Badges">
            <img src="assets/sprites/compass_badge.png" alt="Badge">
            <span id="hud-badges">0</span>
          </div>
          <div class="hud-pill" title="Wave Progress">
            <span class="label">Wave</span>
            <span id="hud-wave">1/3 (0/6)</span>
          </div>
          <div class="hud-pill" title="Passport Stamps">
            <img src="assets/sprites/passport_stamp.png" alt="Passport">
            <span id="hud-stamps">0/3</span>
          </div>
        </div>
        <div class="hud-group">
          <button class="hud-btn accent" id="btn-journal" type="button">Field Journal</button>
          <button class="hud-btn" id="btn-mute" type="button" aria-label="Toggle Audio">Sound On</button>
        </div>
      </div>

      <div class="control-hint hidden" id="control-hint">${hintText}</div>

      <div class="title-screen" id="title-screen">
        <div class="title-panel">
          <img class="title-emblem" src="assets/sprites/compass_badge.png" alt="Cultural Norms Compass Emblem">
          <h1 class="title-heading">Cultural Norms Compass</h1>
          <p class="title-subtitle">
            Step into a field sociologist's studio! Sort global customs by norm strength and guide travelers with Cultural Relativism.
          </p>
          <div class="norm-pills">
            <span class="norm-pill folkway">Folkways • Polite Habits</span>
            <span class="norm-pill more">Mores • Moral Codes</span>
            <span class="norm-pill taboo">Taboos • Strictly Forbidden</span>
          </div>
          <button class="primary-btn" id="btn-start" type="button">Begin Expedition</button>
          <div class="saved-badge-note" id="saved-note"></div>
        </div>
      </div>

      <div class="modal-backdrop hidden" id="modal-backdrop">
        <div class="parchment-card" id="modal-card"></div>
      </div>
    `;

    this.titleEl = this.root.querySelector('#title-screen') as HTMLElement;
    this.hudBarEl = this.root.querySelector('#hud-bar') as HTMLElement;
    this.hintEl = this.root.querySelector('#control-hint') as HTMLElement;
    this.modalBackdropEl = this.root.querySelector('#modal-backdrop') as HTMLElement;
    this.modalCardEl = this.root.querySelector('#modal-card') as HTMLElement;

    this.scoreValEl = this.root.querySelector('#hud-score') as HTMLElement;
    this.badgeValEl = this.root.querySelector('#hud-badges') as HTMLElement;
    this.waveValEl = this.root.querySelector('#hud-wave') as HTMLElement;
    this.stampValEl = this.root.querySelector('#hud-stamps') as HTMLElement;
    this.muteBtnEl = this.root.querySelector('#btn-mute') as HTMLButtonElement;

    this.updateSavedNote();

    const startBtn = this.root.querySelector('#btn-start') as HTMLButtonElement;
    startBtn.addEventListener('click', () => {
      gameEvents.emit('ui:start');
    });

    const journalBtn = this.root.querySelector('#btn-journal') as HTMLButtonElement;
    journalBtn.addEventListener('click', () => {
      if (this.latestHud?.activeModal === 'journal') {
        gameEvents.emit('ui:toggle-journal', false);
      } else {
        gameEvents.emit('ui:toggle-journal', true);
      }
    });

    this.muteBtnEl.addEventListener('click', () => {
      audio.toggleMute();
    });

    this.updateMuteLabel(audio.isMuted());
  }

  private updateSavedNote(): void {
    const noteEl = this.root.querySelector('#saved-note') as HTMLElement;
    if (!noteEl) return;
    if (this.saveData.highScore > 0 || this.saveData.unlockedStamps.length > 0) {
      noteEl.textContent = `Best Score: ${this.saveData.highScore} • Passport Stamps Earned: ${this.saveData.unlockedStamps.length}/3`;
    } else {
      noteEl.textContent = 'Guided by Dr. Arun • K-12 Sociology Adventure';
    }
  }

  private updateMuteLabel(muted: boolean): void {
    this.muteBtnEl.textContent = muted ? 'Muted' : 'Sound On';
  }

  private bindEvents(): void {
    gameEvents.on('hud:update', (snap) => {
      this.latestHud = snap;
      this.scoreValEl.textContent = String(snap.score);
      this.badgeValEl.textContent = String(snap.badges);
      this.waveValEl.textContent = `${snap.wave}/${snap.totalWaves} (${snap.sortedInWave}/${snap.totalInWave})`;
      this.stampValEl.textContent = `${snap.stamps.length}/3`;

      const onTitle = snap.screen === 'title';
      this.titleEl.classList.toggle('hidden', !onTitle);
      this.hudBarEl.classList.toggle('hidden', onTitle);
      this.hintEl.classList.toggle('hidden', onTitle || snap.activeModal !== 'none');

      if (snap.activeModal === 'journal') {
        this.renderJournalModal(snap);
      } else if (snap.activeModal === 'none') {
        this.modalBackdropEl.classList.add('hidden');
      }
    });

    gameEvents.on('modal:concept', (concept) => this.renderConceptModal(concept));
    gameEvents.on('modal:rewind', (notice) => this.renderRewindModal(notice));
    gameEvents.on('modal:scenario', (scenario) => this.renderScenarioModal(scenario));
    gameEvents.on('modal:victory', (snap) => this.renderVictoryModal(snap));
    gameEvents.on('audio:mute-changed', (muted) => this.updateMuteLabel(muted));
  }

  private renderConceptModal(concept: ConceptPopupData): void {
    const vocabHtml = concept.vocab
      .map(
        (v) => `
        <div class="vocab-item ${v.tone}">
          <strong>${v.term}:</strong> ${v.definition}
        </div>
      `
      )
      .join('');

    this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">${concept.kicker}</div>
          <h2 class="modal-title">${concept.title}</h2>
        </div>
      </div>
      <p class="modal-body">${concept.body}</p>
      <div class="vocab-list">${vocabHtml}</div>
      <div class="modal-actions">
        <button class="primary-btn" id="btn-concept-ok" type="button">${concept.ctaLabel}</button>
      </div>
    `;

    this.modalBackdropEl.classList.remove('hidden');
    this.modalCardEl.querySelector('#btn-concept-ok')?.addEventListener('click', () => {
      gameEvents.emit('ui:dismiss-concept');
    });
  }

  private renderRewindModal(notice: RewindNoticeData): void {
    const trueMeta = GATE_META[notice.card.category];
    const reasonIntro =
      notice.chosenGate === 'missed'
        ? `<strong>${notice.card.title}</strong> reached the end of the conveyor belt! Let's rewind it gently and look closer.`
        : `Good try! You sorted <strong>${notice.card.title}</strong> into <strong>${GATE_META[notice.chosenGate].title}</strong>, but it actually belongs in <strong>${trueMeta.title}</strong>.`;

    this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">Gentle Rewind Compass • Learn & Retry</div>
          <h2 class="modal-title">${notice.card.title} (${notice.card.region})</h2>
        </div>
      </div>
      <p class="modal-body">${reasonIntro}</p>
      <div class="vocab-list">
        <div class="vocab-item ${notice.card.category === 'folkways' ? 'folkway' : notice.card.category === 'mores' ? 'more' : 'taboo'}">
          <strong>Why ${trueMeta.title}?</strong> ${notice.card.explanation}
        </div>
        <div class="vocab-item relativism">
          <strong>Social Sanction:</strong> ${notice.card.sanctionNote}
        </div>
      </div>
      <div class="modal-actions">
        <button class="primary-btn" id="btn-rewind-retry" type="button">Rewind & Try Again</button>
      </div>
    `;

    this.modalBackdropEl.classList.remove('hidden');
    this.modalCardEl.querySelector('#btn-rewind-retry')?.addEventListener('click', () => {
      gameEvents.emit('ui:dismiss-rewind');
    });
  }

  private renderScenarioModal(scenario: TravelerScenarioData): void {
    this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">Traveler Dispatch • ${scenario.location}</div>
          <h2 class="modal-title">${scenario.travelerRole}</h2>
        </div>
      </div>
      <div class="scenario-box">${scenario.situation}</div>
      <div class="choice-grid" id="scenario-choices">
        ${scenario.choices
          .map(
            (c) => `
          <button class="choice-btn" data-choice-id="${c.id}" type="button">${c.label}</button>
        `
          )
          .join('')}
      </div>
      <div id="scenario-feedback"></div>
    `;

    this.modalBackdropEl.classList.remove('hidden');

    const feedbackEl = this.modalCardEl.querySelector('#scenario-feedback') as HTMLElement;
    const choiceBtns = this.modalCardEl.querySelectorAll<HTMLButtonElement>('.choice-btn');

    choiceBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const choiceId = btn.dataset.choiceId;
        const choice = scenario.choices.find((c) => c.id === choiceId);
        if (!choice) return;

        if (choice.isRelativism) {
          audio.playSfx('badge_spin');
          choiceBtns.forEach((b) => (b.disabled = true));
          feedbackEl.innerHTML = `
            <div class="feedback-banner success">
              <strong>Cultural Relativism Achieved!</strong> ${choice.feedback}
              <div class="stamp-celebration">
                <img src="assets/sprites/passport_stamp.png" alt="Passport Stamp">
                <div>
                  <strong>Passport Milestone Stamped!</strong><br>
                  <span>${scenario.stampTitle} (+250 pts & Compass Badge)</span>
                </div>
              </div>
            </div>
            <div class="modal-actions">
              <button class="primary-btn" id="btn-scenario-next" type="button">Continue Expedition</button>
            </div>
          `;
          feedbackEl.querySelector('#btn-scenario-next')?.addEventListener('click', () => {
            gameEvents.emit('ui:scenario-complete', scenario.id, scenario.stampTitle);
          });
        } else {
          audio.playSfx('rewind');
          feedbackEl.innerHTML = `
            <div class="feedback-banner rewind">
              <strong>Ethnocentrism Detected — Gentle Rewind:</strong> ${choice.feedback}
            </div>
          `;
        }
      });
    });
  }

  private renderJournalModal(snap: HudSnapshot): void {
    const unlockedTerms = snap.unlockedConcepts
      .map((id) => CONCEPTS[id])
      .filter(Boolean)
      .flatMap((c) => c.vocab);

    const stampsHtml = TRAVELER_SCENARIOS.map((s) => {
      const earned = snap.stamps.includes(s.stampTitle);
      return `
        <div class="stamp-card ${earned ? '' : 'locked'}">
          <img src="assets/sprites/passport_stamp.png" alt="${s.stampTitle}">
          <strong>${s.stampTitle}</strong><br>
          <span>${earned ? s.location : 'Locked'}</span>
        </div>
      `;
    }).join('');

    this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/compass_badge.png" alt="Field Journal">
        <div>
          <div class="modal-kicker">Sociologist's Field Notebook</div>
          <h2 class="modal-title">Glossary & Passport Milestones</h2>
        </div>
      </div>
      <div class="stamps-row">${stampsHtml}</div>
      <div class="vocab-list">
        ${unlockedTerms
          .map(
            (v) => `
          <div class="vocab-item ${v.tone}">
            <strong>${v.term}:</strong> ${v.definition}
          </div>
        `
          )
          .join('')}
      </div>
      <div class="modal-actions">
        <button class="primary-btn" id="btn-journal-close" type="button">Back to Sorting Desk</button>
      </div>
    `;

    this.modalBackdropEl.classList.remove('hidden');
    this.modalCardEl.querySelector('#btn-journal-close')?.addEventListener('click', () => {
      gameEvents.emit('ui:toggle-journal', false);
    });
  }

  private renderVictoryModal(snap: HudSnapshot): void {
    const stampsHtml = TRAVELER_SCENARIOS.map(
      (s) => `
      <div class="stamp-card">
        <img src="assets/sprites/passport_stamp.png" alt="${s.stampTitle}">
        <strong>${s.stampTitle}</strong><br>
        <span>${s.location}</span>
      </div>
    `
    ).join('');

    this.modalCardEl.innerHTML = `
      <div class="mentor-header">
        <img class="mentor-avatar" src="assets/sprites/mentor_portrait.png" alt="Dr. Arun">
        <div>
          <div class="modal-kicker">Expedition Complete • Master Sociologist</div>
          <h2 class="modal-title">Global Passport Complete!</h2>
        </div>
      </div>
      <p class="modal-body">
        Bravo! You decoded Folkways, Mores, Taboos, and Social Sanctions across every wave—and guided travelers with genuine Cultural Relativism.
      </p>
      <div class="stamps-row">${stampsHtml}</div>
      <div class="vocab-list">
        <div class="vocab-item relativism">
          <strong>Final Score:</strong> ${snap.score} points • <strong>Compass Badges:</strong> ${snap.badges} • <strong>Gentle Rewinds Used:</strong> ${snap.rewindsUsed}
        </div>
      </div>
      <div class="modal-actions">
        <button class="secondary-btn" id="btn-victory-journal" type="button">View Field Journal</button>
        <button class="primary-btn" id="btn-play-again" type="button">Play Again</button>
      </div>
    `;

    this.modalBackdropEl.classList.remove('hidden');
    this.modalCardEl.querySelector('#btn-play-again')?.addEventListener('click', () => {
      gameEvents.emit('ui:restart');
    });
    this.modalCardEl.querySelector('#btn-victory-journal')?.addEventListener('click', () => {
      this.renderJournalModal(snap);
    });
  }
}
