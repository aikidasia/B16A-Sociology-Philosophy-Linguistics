import {
  AESTHETIC_LENSES,
  CONCEPT_POPUPS,
  LENS_ORDER,
  ROOMS,
  getArtworkById,
  getCuratorRank,
} from '../data/content';
import type { GalleryAudio } from '../audio';
import type { CritiqueResolution, GalleryGameState } from '../state';
import type { AestheticLensId, ConceptPopupId } from '../types';

const VISITOR_PORTRAITS: Record<string, string> = {
  student: 'assets/sprites/portraits/visitor_student.png',
  skeptic: 'assets/sprites/portraits/visitor_skeptic.png',
  lover: 'assets/sprites/portraits/visitor_lover.png',
};

export class OverlayUI {
  private readonly state: GalleryGameState;
  private readonly audio: GalleryAudio;

  private readonly titleScreen = document.getElementById('title-screen')!;
  private readonly titleBestRecord = document.getElementById('title-best-record')!;
  private readonly btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private readonly hudTop = document.getElementById('hud-top')!;
  private readonly hudBottom = document.getElementById('hud-bottom')!;
  private readonly hudRoomName = document.getElementById('hud-room-name')!;
  private readonly hudProgress = document.getElementById('hud-progress')!;
  private readonly hudScore = document.getElementById('hud-score')!;
  private readonly hudSpark = document.getElementById('hud-spark')!;
  private readonly hudLensDots = document.getElementById('hud-lens-dots')!;
  private readonly guideBadge = document.getElementById('guide-badge')!;
  private readonly guideText = document.getElementById('guide-text')!;
  private readonly quickActions = document.getElementById('quick-actions')!;
  private readonly btnGlossary = document.getElementById('btn-glossary') as HTMLButtonElement;
  private readonly btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private readonly modalHost = document.getElementById('modal-host')!;

  private pendingRoomComplete: { distinctLenses: number; meetsBalance: boolean } | null = null;

  constructor(state: GalleryGameState, audio: GalleryAudio) {
    this.state = state;
    this.audio = audio;

    this.btnStart.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('place');
      this.state.startNewRun();
    });

    window.addEventListener('keydown', (e) => {
      if (this.state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.audio.playSfx('place');
        this.state.startNewRun();
      }
    });

    this.btnGlossary.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx('tooltip');
      this.openGlossaryModal();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'Sound Off' : 'Sound On';
    });

    this.state.on('stateChanged', () => this.renderHud());
    this.state.on('showConcept', (id: ConceptPopupId) => this.openConceptModal(id));
    this.state.on('requestOpenCuration', (slotId: string) => this.openCurationModal(slotId));
    this.state.on('requestOpenCritique', (slotId: string) => this.openCritiqueModal(slotId));
    this.state.on('roomCompleted', (info: { distinctLenses: number; meetsBalance: boolean }) => {
      this.pendingRoomComplete = info;
    });
    this.state.on('exhibitionFinished', () => this.openFinalSummaryModal());

    this.btnMute.textContent = this.audio.isMuted() ? 'Sound Off' : 'Sound On';
    this.renderHud();
  }

  private renderHud(): void {
    const isTitle = this.state.screen === 'title';
    this.titleScreen.classList.toggle('hidden', !isTitle);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', isTitle);

    if (this.state.profile.highScore > 0) {
      this.titleBestRecord.textContent = `Best Reputation: ${this.state.profile.highScore} • ${this.state.profile.bestRank || 'Curator'}`;
    } else {
      this.titleBestRecord.textContent = 'Interactive K–12 Aesthetics & Museum Curation';
    }

    if (isTitle) return;

    const room = this.state.currentRoom;
    this.hudRoomName.textContent = room.title;
    this.hudProgress.textContent = `${this.state.getAnsweredCount()}/${this.state.slots.length} Defended`;
    this.hudScore.textContent = String(this.state.score);
    this.hudSpark.textContent = String(this.state.spark);

    // Render 4 color-coded lens dots
    const activeLenses = new Set(this.state.getDistinctLensesInRoom());
    this.hudLensDots.innerHTML = '';
    for (const lid of LENS_ORDER) {
      const def = AESTHETIC_LENSES[lid];
      const dot = document.createElement('span');
      dot.className = `lens-dot${activeLenses.has(lid) ? ' active' : ''}`;
      dot.style.backgroundColor = def.colorHex;
      dot.title = `${def.name} (${def.formalTerm})`;
      this.hudLensDots.appendChild(dot);
    }

    // Guide banner
    const guide = this.state.getGuideInstruction();
    this.guideBadge.textContent = guide.badge;
    this.guideText.textContent = guide.text;

    // Helpful quick-action button when a visitor is waiting or room is ready
    this.quickActions.innerHTML = '';
    const waitingSlot = this.state.slots.find((s) => s.artworkId && s.visitorArrived && !s.critiqueAnswered);
    if (waitingSlot && !this.state.activeModal) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = 'Answer Waiting Visitor (?)';
      btn.addEventListener('click', () => {
        this.audio.playSfx('dialogue');
        this.openCritiqueModal(waitingSlot.slotId);
      });
      this.quickActions.appendChild(btn);
    } else if (this.state.isRoomComplete() && !this.state.activeModal && this.state.screen === 'playing') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary';
      btn.textContent = this.state.roomIndex + 1 < ROOMS.length ? 'Open Room Review →' : 'View Final Rank →';
      btn.addEventListener('click', () => {
        this.audio.playSfx('room_complete');
        this.openRoomReviewModal();
      });
      this.quickActions.appendChild(btn);
    }
  }

  private closeModal(): void {
    this.modalHost.classList.add('hidden');
    this.modalHost.innerHTML = '';
    this.state.activeModal = null;
    this.renderHud();
  }

  openConceptModal(id: ConceptPopupId): void {
    const def = CONCEPT_POPUPS[id];
    if (!def) return;
    this.audio.playSfx('tooltip');
    this.state.activeModal = `concept:${id}`;

    const paragraphsHtml = def.paragraphs
      .map((p) => `<p style="margin:0 0 8px 0; white-space: pre-line; font-size:15px; line-height:1.5;">${escapeHtml(p)}</p>`)
      .join('');

    this.modalHost.innerHTML = `
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">${escapeHtml(def.badge)}</div>
            <h2 class="modal-title">${escapeHtml(def.title)}</h2>
          </div>
        </div>
        <div class="modal-body">
          ${paragraphsHtml}
          <div class="concept-box"><strong>${escapeHtml(def.highlight)}</strong></div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary" id="btn-concept-ok">${escapeHtml(def.cta)}</button>
        </div>
      </div>
    `;
    this.modalHost.classList.remove('hidden');

    const okBtn = document.getElementById('btn-concept-ok')!;
    okBtn.addEventListener('click', () => {
      this.audio.playSfx('tooltip');
      this.closeModal();
      // If this was the critique concept popup, jump right into the waiting visitor!
      if (id === 'concept_critique') {
        const waiting = this.state.slots.find((s) => s.artworkId && s.visitorArrived && !s.critiqueAnswered);
        if (waiting) {
          this.openCritiqueModal(waiting.slotId);
        }
      }
    });
  }

  openGlossaryModal(): void {
    this.state.activeModal = 'glossary';
    const cardsHtml = LENS_ORDER.map((lid) => {
      const l = AESTHETIC_LENSES[lid];
      return `
        <div class="lens-card" style="border-left: 5px solid ${l.colorHex}; cursor: default;">
          <div class="lens-card-head">
            <span class="lens-card-name" style="color:${l.colorHex}">${escapeHtml(l.name)}</span>
            <span class="lens-card-aka">${escapeHtml(l.formalTerm)}</span>
          </div>
          <div class="lens-card-desc" style="color:var(--ink);">${escapeHtml(l.shortDef)}</div>
          <div class="lens-card-desc"><em>Example:</em> ${escapeHtml(l.plainExample)}</div>
        </div>
      `;
    }).join('');

    this.modalHost.innerHTML = `
      <div class="modal-panel">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">Plain-Language Guide</div>
            <h2 class="modal-title">The 4 Aesthetic Lenses</h2>
            <p class="modal-subtitle">Philosophers use these four ideas to explain why artworks move us.</p>
          </div>
          <button type="button" class="btn btn-secondary" id="btn-glossary-close">Close</button>
        </div>
        <div class="modal-body">
          <div class="lens-grid">${cardsHtml}</div>
        </div>
      </div>
    `;
    this.modalHost.classList.remove('hidden');
    document.getElementById('btn-glossary-close')!.addEventListener('click', () => {
      this.audio.playSfx('tooltip');
      this.closeModal();
    });
  }

  openCurationModal(slotId: string): void {
    const slot = this.state.getSlot(slotId);
    const roomSlot = this.state.currentRoom.slots.find((s) => s.id === slotId);
    if (!slot || !roomSlot) return;

    this.audio.playSfx('tooltip');
    this.state.activeModal = `curate:${slotId}`;

    const available = this.state.getAvailableArtworksForSlot(slotId);
    let selectedArtId: string =
      slot.artworkId || available.find((a) => !a.usedElsewhere)?.artwork.id || available[0].artwork.id;
    let selectedLens: AestheticLensId = slot.lensId || 'form';
    let selectedPlaqueIdx = 0;

    const requirePlaque = this.state.currentRoom.requirePlaque;

    const renderBody = () => {
      const selectedArt = getArtworkById(selectedArtId)!;
      if (selectedPlaqueIdx >= selectedArt.plaqueOptions.length) {
        selectedPlaqueIdx = 0;
      }

      const artCardsHtml = available
        .map(({ artwork, usedElsewhere }) => {
          const sel = artwork.id === selectedArtId ? 'selected' : '';
          const used = usedElsewhere ? 'used' : '';
          const tag = usedElsewhere ? 'Already Placed' : artwork.medium;
          return `
            <button type="button" class="art-card ${sel} ${used}" data-art="${artwork.id}" ${usedElsewhere ? 'disabled' : ''}>
              <div class="art-thumb-wrap">
                <img src="${artwork.thumbPath}" alt="${escapeHtml(artwork.title)}" />
              </div>
              <div class="art-card-title">${escapeHtml(artwork.title)}</div>
              <div class="art-card-meta">${escapeHtml(tag)}</div>
            </button>
          `;
        })
        .join('');

      const lensCardsHtml = LENS_ORDER.map((lid) => {
        const l = AESTHETIC_LENSES[lid];
        const sel = lid === selectedLens ? 'selected' : '';
        return `
          <button type="button" class="lens-card ${sel}" data-lens="${lid}" style="border-color: ${sel ? l.colorHex : ''};">
            <div class="lens-card-head">
              <span class="lens-card-name" style="color:${l.colorHex}">${escapeHtml(l.name)}</span>
              <span class="lens-card-aka">${escapeHtml(l.formalTerm)}</span>
            </div>
            <div class="lens-card-desc">${escapeHtml(l.shortDef)}</div>
          </button>
        `;
      }).join('');

      const plaqueHtml = requirePlaque
        ? `
          <div>
            <div class="section-label">3. Choose a Museum Wall-Label Plaque</div>
            <div class="plaque-list">
              ${selectedArt.plaqueOptions
                .map(
                  (txt, idx) => `
                  <button type="button" class="plaque-option ${idx === selectedPlaqueIdx ? 'selected' : ''}" data-plaque="${idx}">
                    “${escapeHtml(txt)}”
                  </button>
                `,
                )
                .join('')}
            </div>
          </div>
        `
        : '';

      this.modalHost.innerHTML = `
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <div class="section-label" style="margin-bottom:2px;">Curating Station</div>
              <h2 class="modal-title">${escapeHtml(roomSlot.label)}</h2>
              <p class="modal-subtitle">${escapeHtml(selectedArt.title)} — ${escapeHtml(selectedArt.shortDesc)}</p>
            </div>
            <button type="button" class="btn btn-secondary" id="btn-curate-cancel">Cancel</button>
          </div>
          <div class="modal-body">
            <div>
              <div class="section-label">1. Select an Artwork</div>
              <div class="artwork-grid">${artCardsHtml}</div>
            </div>
            <div>
              <div class="section-label">2. Pair with an Aesthetic Lens</div>
              <div class="lens-grid">${lensCardsHtml}</div>
            </div>
            ${plaqueHtml}
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" id="btn-curate-help">? Lens Guide</button>
            <button type="button" class="btn btn-primary" id="btn-curate-confirm">Place Exhibit</button>
          </div>
        </div>
      `;

      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-art]').forEach((el) => {
        el.addEventListener('click', () => {
          if (el.disabled) return;
          selectedArtId = el.dataset.art!;
          selectedPlaqueIdx = 0;
          this.audio.playSfx('tooltip', 1.05);
          renderBody();
        });
      });

      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-lens]').forEach((el) => {
        el.addEventListener('click', () => {
          selectedLens = el.dataset.lens as AestheticLensId;
          this.audio.playSfx('tooltip', 1.12);
          renderBody();
        });
      });

      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-plaque]').forEach((el) => {
        el.addEventListener('click', () => {
          selectedPlaqueIdx = Number(el.dataset.plaque);
          this.audio.playSfx('tooltip', 1.0);
          renderBody();
        });
      });

      document.getElementById('btn-curate-cancel')!.addEventListener('click', () => {
        this.audio.playSfx('tooltip', 0.9);
        this.closeModal();
      });

      document.getElementById('btn-curate-help')!.addEventListener('click', () => {
        this.audio.playSfx('tooltip');
        this.openGlossaryModal();
      });

      document.getElementById('btn-curate-confirm')!.addEventListener('click', () => {
        const art = getArtworkById(selectedArtId)!;
        const plaque = art.plaqueOptions[selectedPlaqueIdx] || art.plaqueOptions[0];
        this.audio.playSfx('place');
        this.closeModal();
        this.state.curateSlot(slotId, selectedArtId, selectedLens, plaque);
      });
    };

    renderBody();
    this.modalHost.classList.remove('hidden');

    // First time opening curation drawer? Show lenses tip after closing? Better: let player see lenses right there cleanly.
  }

  openCritiqueModal(slotId: string): void {
    const slot = this.state.getSlot(slotId);
    if (!slot || !slot.artworkId || !slot.lensId) return;
    const artwork = getArtworkById(slot.artworkId);
    if (!artwork) return;

    this.audio.playSfx('dialogue');
    this.state.activeModal = `critique:${slotId}`;

    const activeLens = AESTHETIC_LENSES[slot.lensId];
    const critique = artwork.critique;
    const portraitUrl = VISITOR_PORTRAITS[critique.visitorKind] || VISITOR_PORTRAITS.student;

    const renderChoices = (resolution: CritiqueResolution | null) => {
      const plaqueStrip = slot.plaqueText
        ? `<div style="font-size:12px; color:var(--ink-soft); margin-top:6px;"><em>Wall Plaque:</em> “${escapeHtml(slot.plaqueText)}”</div>`
        : '';

      let bottomSection = '';
      if (!resolution) {
        const choicesHtml = critique.choices
          .map((c) => {
            const isMatched = c.lensId === slot.lensId;
            const lensColor = c.lensId === 'weak' ? '#7a7267' : AESTHETIC_LENSES[c.lensId].colorHex;
            const badgeText = isMatched
              ? `${c.label} ★ Matches Your Lens!`
              : c.label;
            return `
              <button type="button" class="dialogue-btn ${isMatched ? 'matched' : ''}" data-choice="${c.id}">
                <span class="dialogue-tag" style="color:${lensColor}">${escapeHtml(badgeText)}</span>
                <span class="dialogue-text">“${escapeHtml(c.text)}”</span>
              </button>
            `;
          })
          .join('');

        bottomSection = `
          <div>
            <div class="section-label">How will you defend “${escapeHtml(artwork.title)}”?</div>
            <div class="dialogue-options">${choicesHtml}</div>
          </div>
        `;
      } else {
        const isStrong = resolution.choice.lensId !== 'weak';
        bottomSection = `
          <div class="outcome-box ${isStrong ? '' : 'mild'}">
            <div class="critique-speaker" style="color:${isStrong ? '#2b7a57' : '#9c7023'}">
              ${escapeHtml(critique.visitorName)} Replies:
            </div>
            <p class="critique-quote" style="font-size:16px;">“${escapeHtml(resolution.choice.visitorReply)}”</p>
            <div style="font-size:13px; color:var(--ink-soft); line-height:1.4;">
              <strong>Key Takeaway:</strong> ${escapeHtml(resolution.choice.insight)}
            </div>
            <div class="outcome-rewards">
              <span class="reward-pill">+${resolution.reputationEarned} Reputation</span>
              <span class="reward-pill">+${resolution.sparkEarned} Debate Spark</span>
              ${resolution.matchedLens ? '<span class="reward-pill" style="border-color:var(--brass);">★ Lens Match Bonus!</span>' : ''}
            </div>
          </div>
        `;
      }

      this.modalHost.innerHTML = `
        <div class="modal-panel">
          <div class="modal-header">
            <div>
              <div class="section-label" style="margin-bottom:2px;">Visitor Critique</div>
              <h2 class="modal-title">${escapeHtml(artwork.title)}</h2>
              <p class="modal-subtitle">
                Your Lens: <strong style="color:${activeLens.colorHex}">${escapeHtml(activeLens.name)} (${escapeHtml(activeLens.formalTerm)})</strong>
              </p>
            </div>
            ${!resolution ? '<button type="button" class="btn btn-secondary" id="btn-crit-close">Later</button>' : ''}
          </div>
          <div class="modal-body">
            <div class="critique-stage">
              <img class="critique-portrait" src="${portraitUrl}" alt="${escapeHtml(critique.visitorName)}" />
              <div class="critique-speech">
                <div class="critique-speaker">${escapeHtml(critique.visitorName)} • ${escapeHtml(critique.visitorRole)}</div>
                <p class="critique-quote">“${escapeHtml(critique.quote)}”</p>
                ${plaqueStrip}
              </div>
              <img class="critique-art-mini" src="${artwork.thumbPath}" alt="${escapeHtml(artwork.title)}" />
            </div>
            ${bottomSection}
          </div>
          ${
            resolution
              ? `<div class="modal-footer">
                   <button type="button" class="btn btn-primary" id="btn-crit-done">Continue</button>
                 </div>`
              : ''
          }
        </div>
      `;

      const closeBtn = document.getElementById('btn-crit-close');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => {
          this.audio.playSfx('tooltip');
          this.closeModal();
        });
      }

      this.modalHost.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((el) => {
        el.addEventListener('click', () => {
          const cid = el.dataset.choice!;
          const res = this.state.resolveCritique(slotId, cid);
          if (res) {
            this.audio.playSfx(res.choice.lensId === 'weak' ? 'dialogue' : 'reputation');
            renderChoices(res);
          }
        });
      });

      const doneBtn = document.getElementById('btn-crit-done');
      if (doneBtn) {
        doneBtn.addEventListener('click', () => {
          this.audio.playSfx('spark');
          this.closeModal();
          if (this.pendingRoomComplete) {
            this.openRoomReviewModal();
          }
        });
      }
    };

    renderChoices(null);
    this.modalHost.classList.remove('hidden');
  }

  openRoomReviewModal(): void {
    const info = this.pendingRoomComplete || {
      distinctLenses: this.state.getDistinctLensesInRoom().length,
      meetsBalance: this.state.getDistinctLensesInRoom().length >= this.state.currentRoom.minDistinctLenses,
    };
    this.pendingRoomComplete = null;
    this.audio.playSfx('room_complete');
    this.state.activeModal = 'room_review';

    const room = this.state.currentRoom;
    const hasNextRoom = this.state.roomIndex + 1 < ROOMS.length;

    const guestbookHtml = this.state.slots
      .map((s) => {
        const art = getArtworkById(s.artworkId);
        const lens = s.lensId ? AESTHETIC_LENSES[s.lensId] : null;
        return `
          <div class="guestbook-quote">
            <strong style="color:var(--ink)">${escapeHtml(art?.title || 'Exhibit')}</strong>
            ${lens ? `<span style="color:${lens.colorHex}; font-weight:700;"> • ${escapeHtml(lens.name)}</span>` : ''}
            <div style="margin-top:3px;">“${escapeHtml(s.visitorQuoteEarned || 'A thought-provoking exhibit!')}”</div>
          </div>
        `;
      })
      .join('');

    this.modalHost.innerHTML = `
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">Exhibition Complete!</div>
            <h2 class="modal-title">${escapeHtml(room.title)}</h2>
            <p class="modal-subtitle">${escapeHtml(room.subtitle)}</p>
          </div>
        </div>
        <div class="modal-body">
          <div class="outcome-rewards">
            <span class="reward-pill">Reputation: ${this.state.score}</span>
            <span class="reward-pill">Debate Spark: ${this.state.spark}</span>
            <span class="reward-pill">Lenses Used: ${info.distinctLenses}/4</span>
            ${info.meetsBalance ? '<span class="reward-pill" style="border-color:var(--brass);">★ Balanced Room +100</span>' : ''}
          </div>
          <div>
            <div class="section-label">Visitor Guestbook Feedback</div>
            <div style="display:flex; flex-direction:column; gap:8px;">${guestbookHtml}</div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-primary" id="btn-room-next">
            ${hasNextRoom ? 'Open Room 2: Voices & Stories →' : 'See Final Curator Rank →'}
          </button>
        </div>
      </div>
    `;
    this.modalHost.classList.remove('hidden');

    document.getElementById('btn-room-next')!.addEventListener('click', () => {
      this.audio.playSfx('place');
      this.closeModal();
      this.state.advanceToNextRoom();
    });
  }

  openFinalSummaryModal(): void {
    this.audio.playSfx('room_complete');
    this.state.activeModal = 'final_summary';
    const rank = getCuratorRank(this.state.score);

    this.modalHost.innerHTML = `
      <div class="modal-panel narrow">
        <div class="modal-header">
          <div>
            <div class="section-label" style="margin-bottom:2px;">Grand Exhibition Triumph</div>
            <h2 class="modal-title">Museum of Meaning</h2>
          </div>
        </div>
        <div class="modal-body" style="text-align:center;">
          <div>
            <div class="section-label">Curator Rank Earned</div>
            <div class="rank-badge">${escapeHtml(rank.title)}</div>
          </div>
          <p style="margin:4px 0; font-size:15px; line-height:1.5; color:var(--ink-soft);">
            ${escapeHtml(rank.summary)}
          </p>
          <div class="outcome-rewards" style="justify-content:center;">
            <span class="reward-pill">Final Reputation: ${this.state.score}</span>
            <span class="reward-pill">Debate Spark: ${this.state.spark}</span>
            <span class="reward-pill">Best Score: ${this.state.profile.highScore}</span>
          </div>
          <div class="concept-box" style="text-align:left;">
            <strong>What You Practiced:</strong> Real curators defend diverse traditions using Form, Emotional Expression, Cultural Context, and Craft &amp; Function—helping visitors see everyday objects and bold ideas with fresh eyes!
          </div>
        </div>
        <div class="modal-footer" style="justify-content:center;">
          <button type="button" class="btn btn-primary" id="btn-play-again">Curate a New Exhibition</button>
        </div>
      </div>
    `;
    this.modalHost.classList.remove('hidden');

    document.getElementById('btn-play-again')!.addEventListener('click', () => {
      this.audio.playSfx('place');
      this.closeModal();
      this.state.startNewRun();
    });
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
