import {
  CASE_1_CLUES,
  DISCLOSURE_ENTRIES,
  MEDIA_QUESTIONS,
  VERDICT_OPTIONS,
} from '../data/case1';
import { bus } from '../events';
import type { AudioController } from '../audio';
import type { GameController } from '../gameController';
import type { ClueId, GameStateSnapshot } from '../types';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export class DeskUI {
  private root: HTMLElement;
  private titleOverlay!: HTMLElement;
  private gameShell!: HTMLElement;
  private hudClock!: HTMLElement;
  private hudScore!: HTMLElement;
  private hudClues!: HTMLElement;
  private pauseBtn!: HTMLButtonElement;
  private muteBtn!: HTMLButtonElement;
  private tutorialBanner!: HTMLElement;
  private tutorialTag!: HTMLElement;
  private tutorialText!: HTMLElement;

  private tabArticleBtn!: HTMLButtonElement;
  private tabDisclosureBtn!: HTMLButtonElement;
  private articlePane!: HTMLElement;
  private disclosurePane!: HTMLElement;
  private questionsList!: HTMLElement;
  private verdictCtaBtn!: HTMLButtonElement;

  private modalLayer!: HTMLElement;
  private toastEl!: HTMLElement;
  private toastTimer: number | null = null;

  constructor(
    root: HTMLElement,
    private controller: GameController,
    private audio: AudioController
  ) {
    this.root = root;
    this.buildDOM();
    this.bindEvents();
    this.render(this.controller.getSnapshot());
  }

  private buildDOM(): void {
    this.root.innerHTML = `
      <!-- TITLE OVERLAY -->
      <div class="title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="title-kicker">
            <span>MEDIA LITERACY INVESTIGATION</span>
          </div>
          <h1 class="title-heading">Truth Lens: Media Audit</h1>
          <div class="title-case-banner">CASE 01: THE TOWN DEVELOPMENT SCOOP</div>
          <p class="title-subtitle">
            Every news story is built from choices—headlines, photos, and funding.
            Inspect the dossier and uncover hidden incentives before the town meeting broadcast!
          </p>
          <div class="title-pillars">
            <span class="title-pillar">1. Who made this?</span>
            <span class="title-pillar">2. Who paid for it?</span>
            <span class="title-pillar">3. What is the purpose?</span>
            <span class="title-pillar">4. How does it persuade?</span>
            <span class="title-pillar">5. What was left out?</span>
          </div>
          <div class="title-actions">
            <button type="button" class="btn-primary" id="btn-start-audit">START AUDIT</button>
            <button type="button" class="btn-secondary" id="btn-title-mute">Sound: ON</button>
          </div>
        </div>
      </div>

      <!-- MAIN GAMEPLAY DESK HUD + WORKSPACE -->
      <div id="game-shell" class="hidden" style="display:flex;flex-direction:column;height:100%;min-height:0;">
        <header class="hud-bar interactive">
          <div class="hud-brand">
            <img src="assets/sprites/audit_badge.png" alt="Audit Seal" class="hud-badge-icon" />
            <div>
              <div class="hud-case-title">Case 01: Town Development Scoop</div>
              <div class="hud-case-sub">Audit the story before tonight’s public town meeting</div>
            </div>
          </div>

          <div class="hud-metrics">
            <div class="hud-pill" id="hud-clues">Clues: 0/5</div>
            <div class="hud-pill" id="hud-score">Score: 0</div>
            <div class="hud-pill hud-clock" id="hud-clock">ON AIR 03:00</div>
          </div>

          <div class="hud-controls">
            <button type="button" class="hud-btn" id="btn-hint" title="Highlight next clue (H)">Hint</button>
            <button type="button" class="hud-btn" id="btn-pause" title="Pause clock (P)">Pause</button>
            <button type="button" class="hud-btn" id="btn-mute" title="Toggle audio (M)">Sound</button>
          </div>
        </header>

        <div class="tutorial-banner interactive" id="tutorial-banner">
          <span class="tutorial-step-tag" id="tutorial-tag">Step 1 of 4</span>
          <div class="tutorial-text" id="tutorial-text"></div>
          <button type="button" class="tutorial-skip" id="btn-skip-tutorial">Skip Guide</button>
        </div>

        <main class="desk-workspace">
          <!-- LEFT: EVIDENCE DOSSIER FOLDER -->
          <section class="dossier-column interactive">
            <div class="folder-tabs" role="tablist">
              <button type="button" class="folder-tab active" id="tab-article" role="tab">
                <span>News Article Dossier</span>
              </button>
              <button type="button" class="folder-tab" id="tab-disclosure" role="tab">
                <span>Financial Disclosure</span>
                <span class="tab-dot hidden" id="disclosure-dot"></span>
              </button>
            </div>

            <div class="dossier-sheet" id="dossier-sheet">
              <!-- TAB 1: NEWS ARTICLE -->
              <div id="pane-article">
                <div class="paper-masthead">
                  <div class="paper-name">The Oakridge Daily</div>
                  <div class="paper-meta">SPECIAL TOWN MEETING EDITION • OCT 22</div>
                </div>

                <!-- HOTSPOT: HEADLINE -->
                <button type="button" class="hotspot" data-clue="headline" id="hs-headline">
                  <span class="hotspot-tag" id="tag-headline">Inspect Headline</span>
                  <h2 class="article-headline">Greenfield Plaza: A Win for Everyone!</h2>
                  <p class="article-deck">
                    "100% supported by local leaders—approve the new shopping plaza at tonight’s Town Council vote!"
                  </p>
                  <div class="clue-reveal-note hidden" id="note-headline"></div>
                </button>

                <!-- HOTSPOTS: BYLINE & SPONSORSHIP -->
                <div class="article-meta-row">
                  <button type="button" class="hotspot" data-clue="byline" id="hs-byline">
                    <span class="hotspot-tag" id="tag-byline">Inspect Byline</span>
                    <div class="byline-text">By Derek Vance</div>
                    <div class="byline-sub">Special Community Contributor</div>
                    <div class="clue-reveal-note hidden" id="note-byline"></div>
                  </button>

                  <button type="button" class="hotspot" data-clue="sponsor" id="hs-sponsor">
                    <span class="hotspot-tag" id="tag-sponsor">Inspect Sponsor Tag</span>
                    <div class="byline-text">Presented by Oakridge Civic Partners</div>
                    <div class="byline-sub">Civic Spotlight Series • Ad-Supported</div>
                    <div class="clue-reveal-note hidden" id="note-sponsor"></div>
                  </button>
                </div>

                <!-- HOTSPOT: CROPPED PHOTO -->
                <button type="button" class="hotspot" data-clue="photo" id="hs-photo">
                  <span class="hotspot-tag" id="tag-photo">Inspect News Photo</span>
                  <div class="photo-box">
                    <img src="assets/sprites/photo_full.png" alt="Greenfield Plaza Ribbon Cutting" class="photo-img" />
                    <span class="photo-crop-badge" id="photo-crop-badge">CROPPED FRAME — TAP TO EXPAND</span>
                  </div>
                  <p class="photo-caption" id="photo-caption">
                    "Smiles all around at the Greenfield Plaza site announcement this morning."
                  </p>
                  <div class="clue-reveal-note hidden" id="note-photo"></div>
                </button>

                <!-- ARTICLE COPY + OMITTED COUNTER-DATA HOTSPOT -->
                <div class="article-body-grid">
                  <div>
                    <p class="article-copy">
                      OAKRIDGE — Tonight at 7:00 PM, town residents will gather to vote on rezoning Willow Creek’s edge for Greenfield Plaza, a sleek retail and luxury condo complex.
                    </p>
                    <p class="article-copy">
                      Project boosters say the development brings modern energy and fresh storefronts. "Anyone who loves Oakridge should vote YES tonight without delay," the article urges.
                    </p>
                  </div>

                  <button type="button" class="hotspot" data-clue="counterdata" id="hs-counterdata">
                    <span class="hotspot-tag" id="tag-counterdata">Inspect Fact Box</span>
                    <div class="stat-callout-title">BY THE NUMBERS</div>
                    <div class="stat-callout-big">+40 New Retail Jobs!</div>
                    <p class="article-copy" style="margin-bottom:0;">
                      "Projected to add 40 part-time jobs and modernize the east corridor."
                    </p>
                    <div class="clue-reveal-note hidden" id="note-counterdata"></div>
                  </button>
                </div>
              </div>

              <!-- TAB 2: DEVELOPER FINANCIAL DISCLOSURE -->
              <div id="pane-disclosure" class="hidden">
                <div class="disclosure-header">
                  <div>
                    <h3 class="disclosure-title">PUBLIC FINANCIAL DISCLOSURE — FORM 4B</h3>
                    <div class="paper-meta">FILER: APEX LAND GROUP (GREENFIELD PLAZA DEVELOPER) • Q4</div>
                  </div>
                  <button type="button" class="hud-btn" style="color:#1e293b;border-color:#94a3b8;background:#fff;" id="btn-back-article">
                    Back to Article
                  </button>
                </div>

                <div class="disclosure-banner" id="disclosure-instruction">
                  Cross-Reference Task: Click the payment record below that proves who funded the "Oakridge Civic Partners" feature in The Oakridge Daily.
                </div>

                <div class="disclosure-list" id="disclosure-list"></div>
              </div>
            </div>
          </section>

          <!-- RIGHT: 5 CORE MEDIA LITERACY QUESTIONS CHECKLIST -->
          <aside class="sidebar-panel interactive">
            <h2 class="sidebar-heading">5 Core Questions</h2>
            <p class="sidebar-sub">Ask these before trusting or sharing any story:</p>
            <div class="questions-list" id="questions-list"></div>
            <div class="sidebar-footer">
              <button type="button" class="verdict-cta" id="btn-open-verdict">
                Submit Audit Verdict (0/5)
              </button>
            </div>
          </aside>
        </main>
      </div>

      <!-- MODAL LAYER (CONCEPT CARDS / VERDICT / PAUSE) -->
      <div id="modal-layer" class="modal-backdrop hidden"></div>

      <!-- TOAST FEEDBACK -->
      <div id="toast-banner" class="toast-banner hidden"></div>

      <!-- FLOATING MAGNIFYING LENS OVER DOSSIERS -->
      <div id="lens-cursor" class="lens-cursor" aria-hidden="true">
        <img src="assets/sprites/magnifying_lens.png" alt="" />
      </div>
    `;

    this.titleOverlay = this.root.querySelector('#title-overlay')!;
    this.gameShell = this.root.querySelector('#game-shell')!;
    this.hudClock = this.root.querySelector('#hud-clock')!;
    this.hudScore = this.root.querySelector('#hud-score')!;
    this.hudClues = this.root.querySelector('#hud-clues')!;
    this.pauseBtn = this.root.querySelector('#btn-pause')!;
    this.muteBtn = this.root.querySelector('#btn-mute')!;
    this.tutorialBanner = this.root.querySelector('#tutorial-banner')!;
    this.tutorialTag = this.root.querySelector('#tutorial-tag')!;
    this.tutorialText = this.root.querySelector('#tutorial-text')!;

    this.tabArticleBtn = this.root.querySelector('#tab-article')!;
    this.tabDisclosureBtn = this.root.querySelector('#tab-disclosure')!;
    this.articlePane = this.root.querySelector('#pane-article')!;
    this.disclosurePane = this.root.querySelector('#pane-disclosure')!;
    this.questionsList = this.root.querySelector('#questions-list')!;
    this.verdictCtaBtn = this.root.querySelector('#btn-open-verdict')!;

    this.modalLayer = this.root.querySelector('#modal-layer')!;
    this.toastEl = this.root.querySelector('#toast-banner')!;
  }

  private bindEvents(): void {
    const lensEl = this.root.querySelector<HTMLElement>('#lens-cursor');
    window.addEventListener('pointermove', (e) => {
      this.controller.setPointer(e.clientX, e.clientY);
      if (lensEl && e.pointerType !== 'touch') {
        const snap = this.controller.getSnapshot();
        const showLens =
          snap.screen === 'playing' && !snap.activeConcept && !snap.verdictModalOpen && !snap.paused;
        lensEl.classList.toggle('visible', showLens);
        if (showLens) {
          lensEl.style.transform = `translate(${e.clientX - 22}px, ${e.clientY - 22}px)`;
        }
      }
    });

    bus.on('fx:pulse', (payload) => {
      if (payload.x === undefined || payload.y === undefined) return;
      const ring = document.createElement('div');
      ring.className = 'lens-pulse-fx';
      ring.style.left = `${payload.x}px`;
      ring.style.top = `${payload.y}px`;
      if (payload.color === 0xeab308) {
        ring.style.borderColor = '#eab308';
      }
      this.root.appendChild(ring);
      window.setTimeout(() => ring.remove(), 560);
    });

    // Title screen buttons
    this.root.querySelector('#btn-start-audit')?.addEventListener('click', () => {
      this.controller.startAudit();
    });
    this.root.querySelector('#btn-title-mute')?.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButtons();
    });

    // Top HUD controls
    this.root.querySelector('#btn-hint')?.addEventListener('click', () => {
      this.controller.triggerHint();
    });
    this.pauseBtn.addEventListener('click', () => {
      this.controller.togglePause();
    });
    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButtons();
    });
    this.root.querySelector('#btn-skip-tutorial')?.addEventListener('click', () => {
      this.controller.skipTutorial();
    });

    // Folder tabs
    this.tabArticleBtn.addEventListener('click', () => {
      this.controller.setActiveTab('article');
    });
    this.tabDisclosureBtn.addEventListener('click', () => {
      this.controller.setActiveTab('disclosure');
    });
    this.root.querySelector('#btn-back-article')?.addEventListener('click', () => {
      this.controller.setActiveTab('article');
    });

    // Article hotspots
    const hotspots = this.root.querySelectorAll<HTMLButtonElement>('.hotspot[data-clue]');
    hotspots.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const clueId = btn.dataset.clue as ClueId;
        const rect = btn.getBoundingClientRect();
        const cx = e.clientX || rect.left + rect.width / 2;
        const cy = e.clientY || rect.top + rect.height / 2;
        this.controller.inspectClue(clueId, cx, cy);
      });
    });

    // Verdict CTA
    this.verdictCtaBtn.addEventListener('click', () => {
      this.controller.openVerdictModal();
    });

    // Event bus listeners
    bus.on('state:changed', (state) => this.render(state));
    bus.on('ui:toast', (msg) => this.showToast(msg));
  }

  private updateMuteButtons(): void {
    const muted = this.audio.isMuted();
    const titleMute = this.root.querySelector('#btn-title-mute');
    if (titleMute) titleMute.textContent = muted ? 'Sound: OFF' : 'Sound: ON';
    this.muteBtn.textContent = muted ? 'Muted' : 'Sound';
    this.muteBtn.classList.toggle('active', muted);
  }

  private showToast(message: string): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
      this.toastTimer = null;
    }, 3600);
  }

  private render(state: GameStateSnapshot): void {
    this.updateMuteButtons();

    // Title vs Playing shell
    const onTitle = state.screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !onTitle);
    this.gameShell.classList.toggle('hidden', onTitle);
    if (onTitle) {
      this.modalLayer.classList.add('hidden');
      return;
    }

    // HUD counters
    this.hudClues.textContent = `Clues: ${state.foundClues.length}/5`;
    this.hudScore.textContent = `Score: ${state.score}`;
    this.hudClock.textContent = `ON AIR ${formatClock(state.timeRemaining)}`;
    this.hudClock.classList.toggle('urgent', state.timeRemaining <= 45);
    this.pauseBtn.textContent = state.paused ? 'Resume' : 'Pause';
    this.pauseBtn.classList.toggle('active', state.paused);

    // Tutorial banner
    const tutStep = this.controller.getActiveTutorialStep();
    if (tutStep && !state.verdictSubmitted) {
      this.tutorialBanner.classList.remove('hidden');
      this.tutorialTag.textContent = tutStep.tag;
      this.tutorialText.textContent = tutStep.message;
    } else {
      this.tutorialBanner.classList.add('hidden');
    }

    // Tabs
    const isArticle = state.activeTab === 'article';
    this.tabArticleBtn.classList.toggle('active', isArticle);
    this.tabDisclosureBtn.classList.toggle('active', !isArticle);
    this.articlePane.classList.toggle('hidden', !isArticle);
    this.disclosurePane.classList.toggle('hidden', isArticle);

    const needsCrossRef = state.sponsorStarted && !state.sponsorLinked;
    this.tabDisclosureBtn.classList.toggle('pulse-attention', needsCrossRef && isArticle);
    this.root
      .querySelector('#disclosure-dot')
      ?.classList.toggle('hidden', !needsCrossRef);

    // Hotspots state
    const hintState = this.controller.getHintState();
    const clueIds: ClueId[] = ['headline', 'byline', 'sponsor', 'photo', 'counterdata'];
    clueIds.forEach((id) => {
      const el = this.root.querySelector<HTMLElement>(`#hs-${id}`);
      const tag = this.root.querySelector<HTMLElement>(`#tag-${id}`);
      const note = this.root.querySelector<HTMLElement>(`#note-${id}`);
      if (!el || !tag || !note) return;

      const found = state.foundClues.includes(id);
      const isSponsorPending = id === 'sponsor' && state.sponsorStarted && !state.sponsorLinked;
      const isGuided = Boolean(tutStep && tutStep.targetClue === id && !found);
      const isHinted = hintState.clue === id;

      el.classList.toggle('found', found);
      el.classList.toggle('needs-link', isSponsorPending);
      el.classList.toggle('guided', isGuided);
      el.classList.toggle('hinted', isHinted);

      if (found) {
        tag.textContent = `VERIFIED • ${CASE_1_CLUES[id].label}`;
        note.textContent = CASE_1_CLUES[id].revealNote;
        note.classList.remove('hidden');
      } else if (isSponsorPending) {
        tag.textContent = 'CROSS-REFERENCE IN DISCLOSURE TAB';
        note.textContent =
          'Step 2: Open the "Financial Disclosure" tab above and click the matching payment to The Oakridge Daily!';
        note.classList.remove('hidden');
      } else {
        tag.textContent = `Inspect ${CASE_1_CLUES[id].label}`;
        note.classList.add('hidden');
      }
    });

    // Photo crop badge copy
    const photoBadge = this.root.querySelector('#photo-crop-badge');
    const photoCaption = this.root.querySelector('#photo-caption');
    if (photoBadge && photoCaption) {
      if (state.foundClues.includes('photo')) {
        photoBadge.textContent = 'FULL UNCROPPED PHOTO REVEALED!';
        photoCaption.textContent =
          'Original wide shot: Residents protest park loss and traffic right beside the developer’s bulldozer!';
      } else {
        photoBadge.textContent = 'CROPPED FRAME — TAP TO EXPAND';
        photoCaption.textContent =
          '"Smiles all around at the Greenfield Plaza site announcement this morning."';
      }
    }

    // Disclosure list rendering
    this.renderDisclosureList(state, hintState.disclosureId, tutStep?.targetDisclosureId);

    // 5 Core Questions checklist
    this.renderQuestionsList(state);

    // Verdict CTA button
    const ready = state.foundClues.length >= 4 || state.timeRemaining === 0;
    this.verdictCtaBtn.classList.toggle('ready', ready);
    this.verdictCtaBtn.textContent = state.verdictSubmitted
      ? 'View Audit Results'
      : `Submit Audit Verdict (${state.foundClues.length}/5)`;

    // Modals
    this.renderModal(state);
  }

  private renderDisclosureList(
    state: GameStateSnapshot,
    hintedId: string | null,
    guidedId?: string
  ): void {
    const list = this.root.querySelector('#disclosure-list');
    const banner = this.root.querySelector('#disclosure-instruction');
    if (!list || !banner) return;

    if (state.sponsorLinked) {
      banner.textContent =
        'Funding Trail Verified! Apex Land Group paid $18,500 through "Oakridge Civic Partners" to run this story. Return to the News Article tab to check the remaining clues.';
    } else {
      banner.textContent =
        'Cross-Reference Task: Click the payment record below that proves who funded the "Oakridge Civic Partners" feature in The Oakridge Daily.';
    }

    list.innerHTML = '';
    DISCLOSURE_ENTRIES.forEach((entry) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'disclosure-row';
      if (entry.isSponsorMatch && state.sponsorLinked) {
        btn.classList.add('matched');
      }
      if (!state.sponsorLinked && (hintedId === entry.id || (guidedId === entry.id && state.activeTab === 'disclosure'))) {
        btn.classList.add('hinted');
      }

      btn.innerHTML = `
        <div class="disclosure-top">
          <span class="disclosure-amount">${entry.amount}</span>
          <span class="disclosure-date">${entry.date} ${entry.isSponsorMatch && state.sponsorLinked ? '• LINKED MATCH' : ''}</span>
        </div>
        <div class="disclosure-parties">${entry.from} → ${entry.to}</div>
        <div class="disclosure-memo">${entry.memo}</div>
      `;

      btn.addEventListener('click', (e) => {
        const rect = btn.getBoundingClientRect();
        const ok = this.controller.selectDisclosure(
          entry.id,
          e.clientX || rect.left + rect.width / 2,
          e.clientY || rect.top + rect.height / 2
        );
        if (!ok) {
          btn.classList.add('wrong-shake');
          window.setTimeout(() => btn.classList.remove('wrong-shake'), 360);
        }
      });

      list.appendChild(btn);
    });
  }

  private renderQuestionsList(state: GameStateSnapshot): void {
    this.questionsList.innerHTML = '';
    MEDIA_QUESTIONS.forEach((q) => {
      const answered = state.foundClues.includes(q.clueId);
      const item = document.createElement('div');
      item.className = `question-item${answered ? ' answered' : ''}`;
      item.innerHTML = `
        <div class="question-check">${answered ? '✓' : q.number}</div>
        <div>
          <div class="question-title">${q.question}</div>
          <div class="question-answer">${answered ? q.shortAnswer : 'Inspect the dossier to find out...'}</div>
        </div>
      `;
      this.questionsList.appendChild(item);
    });
  }

  private renderModal(state: GameStateSnapshot): void {
    // Priority 1: Plain-language Concept Explanation Card
    if (state.activeConcept) {
      const c = state.activeConcept;
      this.modalLayer.classList.remove('hidden');
      this.modalLayer.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-kicker">${c.questionLabel}</div>
          <h3 class="modal-title">Media Literacy Term: ${c.term}</h3>
          <p class="modal-body">${c.plainDefinition}</p>
          <div class="modal-tip">
            <strong>Real-World Habit:</strong> ${c.realWorldTip}
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-primary" id="btn-close-concept">Got It! Continue</button>
          </div>
        </div>
      `;
      this.modalLayer
        .querySelector('#btn-close-concept')
        ?.addEventListener('click', () => this.controller.dismissConcept());
      return;
    }

    // Priority 2: Verdict Selection or Case Complete Results
    if (state.verdictModalOpen) {
      this.modalLayer.classList.remove('hidden');
      if (!state.verdictSubmitted) {
        this.modalLayer.innerHTML = `
          <div class="modal-card" role="dialog" aria-modal="true">
            <div class="modal-kicker">TOWN MEETING BROADCAST AUDIT</div>
            <h3 class="modal-title">Rate This Story’s Transparency</h3>
            <p class="modal-body">
              You uncovered <strong>${state.foundClues.length} of 5</strong> clues. Based on your evidence, how should we label <em>"Greenfield Plaza: A Win for Everyone!"</em> before tonight’s vote?
            </p>
            <div class="verdict-options" id="verdict-options"></div>
            <div class="modal-actions">
              <button type="button" class="btn-secondary" id="btn-cancel-verdict">Keep Inspecting</button>
              <button type="button" class="btn-primary" id="btn-stamp-verdict">Stamp Verdict</button>
            </div>
          </div>
        `;
        const optContainer = this.modalLayer.querySelector('#verdict-options')!;
        VERDICT_OPTIONS.forEach((opt) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `verdict-option${state.selectedVerdict === opt.id ? ' selected' : ''}`;
          btn.innerHTML = `
            <div class="verdict-option-title">${opt.title}</div>
            <div class="verdict-option-desc">${opt.description}</div>
          `;
          btn.addEventListener('click', () => this.controller.selectVerdictOption(opt.id));
          optContainer.appendChild(btn);
        });

        this.modalLayer
          .querySelector('#btn-cancel-verdict')
          ?.addEventListener('click', () => this.controller.closeVerdictModal());
        this.modalLayer
          .querySelector('#btn-stamp-verdict')
          ?.addEventListener('click', () => this.controller.submitVerdict());
      } else {
        const heading = state.verdictCorrect
          ? 'Audit Complete: Hidden Sponsor Exposed!'
          : 'Audit Logged — Review the Evidence!';
        const summary = state.verdictCorrect
          ? 'Spot-on judgment! You proved Apex Land Group secretly paid $18,500 for this article, uncropped the hidden protest photo, and surfaced the missing park & traffic data before the town vote.'
          : 'Close! Take another look at the Funding Trail and cropped photo: Apex Land Group secretly paid $18,500 for this story, making it "Misleading / Undisclosed Sponsor."';

        const badgesHtml =
          state.earnedBadges.length > 0
            ? state.earnedBadges
                .map(
                  (b) => `
                <span class="earned-badge" title="${b.description}">
                  <img src="assets/sprites/audit_badge.png" alt="" />
                  <span>${b.name}</span>
                </span>
              `
                )
                .join('')
            : '<span class="earned-badge"><span>Junior Auditor</span></span>';

        this.modalLayer.innerHTML = `
          <div class="modal-card" role="dialog" aria-modal="true">
            <div class="results-hero">
              <img src="assets/sprites/audit_badge.png" alt="Audit Seal" class="results-seal" />
              <div>
                <div class="modal-kicker">CASE 01 REPORT • FINAL SCORE: ${state.score}</div>
                <h3 class="modal-title" style="margin-bottom:0;">${heading}</h3>
              </div>
            </div>
            <p class="modal-body">${summary}</p>
            <div class="badges-row">${badgesHtml}</div>
            <div class="modal-tip">
              <strong>Takeaway for Real Life:</strong> Whenever you read a viral post, video, or local scoop, run the 5 Core Questions—especially <em>Who paid for it?</em> and <em>What was left out?</em>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-secondary" id="btn-review-dossier">Review Dossier</button>
              <button type="button" class="btn-primary" id="btn-play-again">Play Case Again</button>
            </div>
          </div>
        `;
        this.modalLayer
          .querySelector('#btn-review-dossier')
          ?.addEventListener('click', () => this.controller.reviewDossier());
        this.modalLayer
          .querySelector('#btn-play-again')
          ?.addEventListener('click', () => this.controller.resetCase());
      }
      return;
    }

    // Priority 3: Pause Overlay
    if (state.paused && !state.verdictSubmitted) {
      this.modalLayer.classList.remove('hidden');
      this.modalLayer.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true" style="max-width:420px;text-align:center;">
          <div class="modal-kicker">BROADCAST CLOCK PAUSED</div>
          <h3 class="modal-title">Take Your Time!</h3>
          <p class="modal-body">
            The Town Meeting countdown is paused. Ready to keep investigating the Greenfield Plaza dossier?
          </p>
          <div class="modal-actions" style="justify-content:center;">
            <button type="button" class="btn-primary" id="btn-resume-audit">Resume Audit</button>
          </div>
        </div>
      `;
      this.modalLayer
        .querySelector('#btn-resume-audit')
        ?.addEventListener('click', () => this.controller.resume());
      return;
    }

    this.modalLayer.classList.add('hidden');
  }
}
