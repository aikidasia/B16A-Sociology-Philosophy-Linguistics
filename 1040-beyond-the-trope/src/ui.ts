import { CONSULTANTS, GLOSSARY } from './data/glossary';
import type { GameEngine } from './gameEngine';
import type { StudioAudio } from './audioManager';
import type { CharacterDef, ConsultantId, SlotCategory } from './types';

const SLOT_META: Array<{ key: SlotCategory; label: string; icon: string }> = [
  { key: 'motivation', label: 'Core Motivation', icon: '🎯' },
  { key: 'flawGrowth', label: 'Flaw & Growth Arc', icon: '🌱' },
  { key: 'authenticDetail', label: 'Authentic Detail', icon: '✨' },
];

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export class StoryboardUI {
  private root: HTMLElement;
  private engine: GameEngine;
  private audio: StudioAudio;

  constructor(root: HTMLElement, engine: GameEngine, audio: StudioAudio) {
    this.root = root;
    this.engine = engine;
    this.audio = audio;

    this.root.addEventListener('click', (e) => this.handleClick(e));
    this.engine.subscribe(() => this.render());
    this.render();
  }

  private handleClick(e: MouseEvent): void {
    this.audio.unlockAndStart();
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
    if (!target) return;

    const action = target.dataset.action;
    if (!action) return;

    switch (action) {
      case 'start-story':
        this.engine.startStory();
        break;
      case 'start-speedrun':
        this.engine.startSpeedrun();
        break;
      case 'return-title':
        this.engine.returnToTitle();
        break;
      case 'toggle-mute':
        this.audio.toggleMute();
        this.render();
        break;
      case 'open-char': {
        const id = target.dataset.charId;
        if (id) this.engine.openCharacter(id);
        break;
      }
      case 'close-char':
        this.engine.closeCharacter();
        break;
      case 'audit-choice': {
        const cid = target.dataset.charId;
        const choiceId = target.dataset.choiceId;
        if (cid && choiceId) this.engine.submitTropeAudit(cid, choiceId);
        break;
      }
      case 'select-trait': {
        const cid = target.dataset.charId;
        const slot = target.dataset.slot as SlotCategory | undefined;
        const tid = target.dataset.traitId;
        if (cid && slot && tid) this.engine.selectTrait(cid, slot, tid);
        break;
      }
      case 'open-writers':
        this.engine.openWritersRoom();
        break;
      case 'close-writers':
        this.engine.closeWritersRoom();
        break;
      case 'hire-consultant': {
        const id = target.dataset.consultantId as ConsultantId | undefined;
        if (id) this.engine.hireConsultant(id);
        break;
      }
      case 'open-pitch':
        this.engine.openPitch();
        break;
      case 'close-pitch':
        this.engine.closePitch();
        break;
      case 'run-focus':
        this.engine.runFocusGroup();
        break;
      case 'greenlight':
        this.engine.greenlightProject();
        break;
      case 'next-project':
        this.engine.advanceAfterGreenlight();
        break;
      case 'open-glossary':
        this.engine.toggleGlossary(true);
        break;
      case 'close-glossary':
        this.engine.toggleGlossary(false);
        break;
      case 'dismiss-concept':
        this.engine.dismissConcept();
        break;
    }
  }

  public render(): void {
    const e = this.engine;
    const parts: string[] = [];

    if (e.screen === 'title') {
      parts.push(this.renderTitleScreen());
    } else if (e.screen === 'playing') {
      if (e.activeConceptId) {
        parts.push(this.renderConceptPopup(e.activeConceptId));
      } else if (e.showGlossaryModal) {
        parts.push(this.renderGlossaryModal());
      } else if (e.activeCharacterId) {
        parts.push(this.renderCharacterModal(e.activeCharacterId));
      } else if (e.showWritersRoom) {
        parts.push(this.renderWritersRoomModal());
      } else if (e.showPitchModal) {
        parts.push(this.renderPitchModal());
      } else {
        parts.push(this.renderPlayScreen());
      }
      if (e.toastMessage) {
        parts.push(`<div class="toast-banner" role="status">${esc(e.toastMessage)}</div>`);
      }
    } else if (e.screen === 'gameover') {
      parts.push(this.renderGameOverScreen());
    }

    this.root.innerHTML = parts.join('');
  }

  private renderTitleScreen(): string {
    const { saveData } = this.engine;
    const muted = this.audio.isMuted();
    const greenlitCount = saveData.greenlitProjects.length;
    return `
      <div class="title-overlay">
        <div class="title-top-actions">
          <button class="icon-pill" data-action="toggle-mute" aria-label="Toggle Sound">
            ${muted ? '🔇 Muted' : '🔊 Sound On'}
          </button>
        </div>

        <div class="title-marquee">
          <div class="clapper-badge">🎬 SUNBEAM PICTURES • MEDIA LITERACY STUDIO</div>
          <h1 class="game-title">BEYOND THE TROPE</h1>
          <p class="game-subtitle">
            Audit flat film clichés, diversify your writers' room, and craft authentic characters that win over tough studio executives.
          </p>

          <div class="title-cast-strip" aria-hidden="true">
            <img src="assets/portraits/rayna.png" alt="" />
            <img src="assets/portraits/toby.png" alt="" />
            <img src="assets/portraits/amara.png" alt="" />
            <img src="assets/portraits/maya.png" alt="" />
            <img src="assets/portraits/rex.png" alt="" />
          </div>

          <div class="title-cta-row">
            <button class="btn-primary btn-lg" data-action="start-story">
              ▶ Start Studio Campaign
            </button>
            <button class="btn-secondary btn-lg" data-action="start-speedrun">
              ⚡ Speed-Run Casting (2:00)
            </button>
          </div>

          <div class="title-stats-row">
            <span class="stat-chip">🏆 Best Score: <strong>${saveData.bestScore}</strong></span>
            <span class="stat-chip">🎬 Films Greenlit: <strong>${greenlitCount}/3</strong></span>
            <span class="stat-chip">📚 Terms Learned: <strong>${saveData.unlockedGlossary.length}/${Object.keys(GLOSSARY).length}</strong></span>
          </div>
        </div>
      </div>
    `;
  }

  private renderTutorialBanner(): string {
    const step = this.engine.tutorialStep;
    if (step === 0) return '';

    const steps: Record<number, { title: string; text: string }> = {
      1: {
        title: 'Step 1 of 4 • Spot the Flat Trope',
        text: 'Welcome, Producer! Click Capt. Rayna Solis\'s storyboard card below and audit the cliché flattening her character.',
      },
      2: {
        title: 'Step 2 of 4 • Diversify the Writers\' Room',
        text: 'Great catch! Now hire a Writers\' Room perspective (either inside the card or via the Writers\' Room button) to unlock authentic traits.',
      },
      3: {
        title: 'Step 3 of 4 • Build a Nuanced Arc',
        text: 'Slot all 3 authentic arc tiles (Motivation, Flaw & Growth, Authentic Detail) onto Capt. Rayna\'s card to raise her Depth Meter.',
      },
      4: {
        title: 'Step 4 of 4 • Redesign the Full Cast',
        text: 'Awesome work on Rayna! Audit and upgrade Toby & Dr. Amara too, then click Pitch to Executive to present Focus Group proof!',
      },
      5: {
        title: 'Final Step • Pitch to Studio Exec Rex!',
        text: 'All 3 characters are ready! Click Pitch to Executive below, run the Focus Group simulation, and earn the GREENLIGHT stamp!',
      },
    };

    const current = steps[step];
    if (!current) return '';

    return `
      <div class="tutorial-banner" role="region" aria-label="Producer Tutorial Guide">
        <img class="tutorial-avatar" src="assets/portraits/maya.png" alt="Mentor Maya Chen" />
        <div class="tutorial-copy">
          <div class="tutorial-title">${esc(current.title)}</div>
          <div class="tutorial-text">${esc(current.text)}</div>
        </div>
      </div>
    `;
  }

  private renderPlayScreen(): string {
    const e = this.engine;
    const project = e.currentProject;
    const auth = e.getLineupAuthenticity();
    const allReady = e.areAllCharactersReady();
    const muted = this.audio.isMuted();
    const glossaryCount = e.saveData.unlockedGlossary.length;
    const totalGlossary = Object.keys(GLOSSARY).length;

    const timerHtml =
      e.mode === 'speedrun'
        ? `<div class="hud-pill hud-timer ${e.timerSeconds <= 20 ? 'timer-urgent' : ''}">⏱ ${formatTimer(e.timerSeconds)}</div>`
        : '';

    const cardsHtml = project.characters
      .map((ch) => this.renderStoryboardCard(ch))
      .join('');

    const hiredPills =
      e.hiredConsultants.size > 0
        ? Array.from(e.hiredConsultants)
            .map((id) => {
              const c = CONSULTANTS.find((x) => x.id === id);
              return c ? `<span class="hired-tag">${c.icon} ${esc(c.name.split(' ')[0])}</span>` : '';
            })
            .join('')
        : '<span class="muted-hint">No perspectives hired yet</span>';

    const writersPulse = e.tutorialStep === 2 ? 'tutorial-pulse' : '';
    const pitchPulse = allReady || e.tutorialStep === 5 ? 'tutorial-pulse' : '';

    return `
      <div class="play-shell">
        <header class="top-hud">
          <div class="hud-left">
            <button class="hud-btn" data-action="return-title" title="Main Menu">🎬 Menu</button>
            <div class="project-badge">
              <span class="project-ep">${esc(project.episodeLabel)}</span>
              <strong class="project-title">${esc(project.title)}</strong>
            </div>
          </div>

          <div class="hud-center">
            ${timerHtml}
            <div class="hud-pill" title="Studio Budget Tokens for hiring Writers' Room Perspectives">
              🎟 Budget: <strong>${e.budget}</strong>
            </div>
            <div class="hud-pill hud-meter-pill" title="Average character depth across your lineup">
              <span>Authenticity</span>
              <div class="mini-meter"><div class="mini-meter-fill" style="width:${auth}%"></div></div>
              <strong>${auth}%</strong>
            </div>
            <div class="hud-pill">⭐ <strong>${e.score}</strong></div>
          </div>

          <div class="hud-right">
            <button class="hud-btn" data-action="open-glossary">📚 Glossary (${glossaryCount}/${totalGlossary})</button>
            <button class="hud-btn" data-action="toggle-mute" aria-label="Toggle Audio">${muted ? '🔇' : '🔊'}</button>
          </div>
        </header>

        ${this.renderTutorialBanner()}

        <main class="storyboard-stage">
          <div class="logline-strip">
            <span class="logline-tag">SCRIPT LOGLINE</span>
            <span class="logline-text">${esc(project.logline)}</span>
          </div>

          <div class="storyboard-grid">
            ${cardsHtml}
          </div>
        </main>

        <footer class="bottom-dock">
          <div class="dock-writers">
            <button class="btn-writers ${writersPulse}" data-action="open-writers">
              ✍️ Writers' Room (${e.hiredConsultants.size}/4)
            </button>
            <div class="hired-list">${hiredPills}</div>
          </div>

          <div class="dock-pitch">
            <button class="btn-pitch ${pitchPulse}" data-action="open-pitch">
              🎥 Pitch to Executive ${allReady ? '✓' : ''}
            </button>
          </div>
        </footer>
      </div>
    `;
  }

  private renderStoryboardCard(ch: CharacterDef): string {
    const e = this.engine;
    const prog = e.progress[ch.id];
    const depth = e.getCharacterDepth(ch.id);
    const stars = e.getCharacterStars(ch.id);
    const slotCount = prog ? Object.keys(prog.selectedTraits).length : 0;
    const isComplete = Boolean(prog?.audited && slotCount === 3);

    const statusBadge = isComplete
      ? `<span class="status-pill status-done">✓ Authentic Arc</span>`
      : prog?.audited
        ? `<span class="status-pill status-progress">Trope Flagged (${slotCount}/3)</span>`
        : `<span class="status-pill status-flat">⚠ Flat Cliché</span>`;

    const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    const shouldPulse = e.tutorialStep === 1 && ch.id === 'rayna';

    const selectedSummary = SLOT_META.map((s) => {
      const trait = e.getSelectedTrait(ch.id, s.key);
      if (!trait) {
        return `<div class="card-slot-row empty">${s.icon} ${s.label}: <em>Not slotted</em></div>`;
      }
      return `<div class="card-slot-row ${trait.isCliche ? 'cliche' : 'auth'}">${s.icon} <strong>${esc(trait.title)}</strong></div>`;
    }).join('');

    return `
      <article class="storyboard-card ${isComplete ? 'card-complete' : ''} ${shouldPulse ? 'tutorial-pulse' : ''}" data-action="open-char" data-char-id="${ch.id}" tabindex="0" role="button">
        <div class="card-pin" aria-hidden="true"></div>
        <div class="card-header">
          <div class="portrait-frame" style="--accent:${ch.accentColor}">
            <img src="${ch.portrait}" alt="${esc(ch.name)}" />
          </div>
          <div class="card-id">
            <div class="card-role">${esc(ch.role)}</div>
            <h2 class="card-name">${esc(ch.name)}</h2>
            ${statusBadge}
          </div>
        </div>

        <div class="card-body">
          ${
            !prog?.audited
              ? `<p class="flat-draft-box"><strong>${esc(ch.flatTropeName)}:</strong> ${esc(ch.flatSummary)}</p>`
              : `<div class="card-slots-preview">${selectedSummary}</div>`
          }
        </div>

        <div class="card-footer">
          <div class="depth-row">
            <span class="stars" aria-label="${stars} of 3 depth stars">${starStr}</span>
            <span class="depth-num">Depth ${depth}%</span>
          </div>
          <span class="card-cta">${isComplete ? 'Refine Card →' : prog?.audited ? 'Build Arc →' : 'Audit Trope →'}</span>
        </div>
      </article>
    `;
  }

  private renderCharacterModal(charId: string): string {
    const e = this.engine;
    const ch = e.currentProject.characters.find((c) => c.id === charId);
    const prog = e.progress[charId];
    if (!ch || !prog) return '';

    const depth = e.getCharacterDepth(charId);

    const auditHtml = prog.audited
      ? `
        <div class="audit-solved-box">
          <strong>✓ Flat Trope Flagged:</strong> ${esc(ch.flatTropeName)}
          <p>${esc(e.auditFeedback?.text ?? 'You identified the stereotype holding this character back. Now replace it with authentic arc tiles!')}</p>
        </div>
      `
      : `
        <div class="audit-box">
          <div class="step-label">STEP 1 • SPOT THE FLAT TROPE</div>
          <p class="audit-prompt">${esc(ch.auditPrompt)}</p>
          <div class="audit-choices">
            ${ch.auditChoices
              .map(
                (choice) => `
              <button class="audit-choice-btn" data-action="audit-choice" data-char-id="${ch.id}" data-choice-id="${choice.id}">
                ${esc(choice.label)}
              </button>
            `,
              )
              .join('')}
          </div>
          ${
            e.auditFeedback
              ? `<div class="audit-feedback ${e.auditFeedback.ok ? 'ok' : 'err'}">${esc(e.auditFeedback.text)}</div>`
              : ''
          }
        </div>
      `;

    const slotsHtml = SLOT_META.map((slotMeta) => {
      const options = ch.traits[slotMeta.key];
      const currentId = prog.selectedTraits[slotMeta.key];

      const optionsHtml = options
        .map((opt) => {
          const isSelected = currentId === opt.id;
          const reqConsultant = opt.requiresConsultant
            ? CONSULTANTS.find((c) => c.id === opt.requiresConsultant)
            : null;
          const isLocked = Boolean(
            opt.requiresConsultant && !e.hiredConsultants.has(opt.requiresConsultant),
          );

          if (isLocked && reqConsultant) {
            const canAfford = e.budget >= reqConsultant.cost;
            return `
              <div class="trait-tile locked">
                <div class="trait-top">
                  <span class="trait-title">🔒 ${esc(opt.title)}</span>
                  <span class="trait-badge badge-locked">Needs ${esc(reqConsultant.role)}</span>
                </div>
                <p class="trait-desc">${esc(opt.description)}</p>
                <button class="btn-hire-inline" data-action="hire-consultant" data-consultant-id="${reqConsultant.id}" ${canAfford ? '' : 'disabled'}>
                  ${reqConsultant.icon} Hire ${esc(reqConsultant.name)} (${reqConsultant.cost} Budget)
                </button>
              </div>
            `;
          }

          return `
            <button class="trait-tile ${isSelected ? 'selected' : ''} ${opt.isCliche ? 'tile-cliche' : 'tile-auth'}"
              data-action="select-trait"
              data-char-id="${ch.id}"
              data-slot="${slotMeta.key}"
              data-trait-id="${opt.id}"
              ${!prog.audited ? 'disabled' : ''}>
              <div class="trait-top">
                <span class="trait-title">${isSelected ? '✓ ' : ''}${esc(opt.title)}</span>
                <span class="trait-badge ${opt.isCliche ? 'badge-cliche' : 'badge-auth'}">
                  ${opt.isCliche ? 'Safe Cliché' : `+${opt.depthPoints} Depth`}
                </span>
              </div>
              <p class="trait-desc">${esc(opt.description)}</p>
            </button>
          `;
        })
        .join('');

      return `
        <div class="slot-group">
          <div class="slot-heading">${slotMeta.icon} ${slotMeta.label}</div>
          <div class="trait-grid">${optionsHtml}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card char-modal" role="dialog" aria-label="${esc(ch.name)} Character Depth Card">
          <div class="modal-header">
            <div class="char-modal-title">
              <span class="modal-eyebrow">CHARACTER-DEPTH CARD</span>
              <h2>${esc(ch.name)} <span class="role-sub">• ${esc(ch.role)}</span></h2>
            </div>
            <div class="char-modal-right">
              <div class="depth-meter-wrap">
                <span>Depth <strong>${depth}%</strong></span>
                <div class="depth-bar"><div class="depth-bar-fill" style="width:${depth}%"></div></div>
              </div>
              <button class="btn-close" data-action="close-char" aria-label="Close">✕</button>
            </div>
          </div>

          <div class="char-modal-body">
            <div class="char-col-left">
              <div class="char-portrait-lg" style="--accent:${ch.accentColor}">
                <img src="${ch.portrait}" alt="${esc(ch.name)}" />
              </div>
              <div class="draft-note">
                <div class="draft-note-label">ORIGINAL DRAFT 1</div>
                <p>${esc(ch.flatSummary)}</p>
              </div>
              ${auditHtml}
            </div>

            <div class="char-col-right ${!prog.audited ? 'slots-dimmed' : ''}">
              <div class="step-label">
                STEP 2 • BUILD A MULTI-DIMENSIONAL ARC ${!prog.audited ? '(Complete Step 1 First)' : ''}
              </div>
              ${slotsHtml}
            </div>
          </div>

          <div class="modal-footer">
            <span class="footer-tip">🎟 Remaining Writers' Room Budget: <strong>${e.budget}</strong></span>
            <button class="btn-primary" data-action="close-char">Save &amp; Close ✓</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderWritersRoomModal(): string {
    const e = this.engine;
    const cards = CONSULTANTS.map((c) => {
      const hired = e.hiredConsultants.has(c.id);
      const canAfford = e.budget >= c.cost;
      return `
        <div class="consultant-card ${hired ? 'hired' : ''}">
          <div class="consultant-icon">${c.icon}</div>
          <div class="consultant-info">
            <h3>${esc(c.name)}</h3>
            <div class="consultant-role">${esc(c.role)}</div>
            <p>${esc(c.specialty)}</p>
            <div class="consultant-meta">Focus Group Bonus: +${c.resonanceBonus}% Audience Resonance</div>
          </div>
          <div class="consultant-action">
            ${
              hired
                ? `<span class="hired-badge">✓ In Room</span>`
                : `<button class="btn-primary" data-action="hire-consultant" data-consultant-id="${c.id}" ${canAfford ? '' : 'disabled'}>
                    Hire (${c.cost} 🎟)
                  </button>`
            }
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card writers-modal" role="dialog" aria-label="Writers Room Perspectives">
          <div class="modal-header">
            <div>
              <span class="modal-eyebrow">OPEN THE GATE • DIVERSIFY PERSPECTIVES</span>
              <h2>Writers' Room Consultants</h2>
            </div>
            <div class="char-modal-right">
              <span class="hud-pill">🎟 Budget: <strong>${e.budget}</strong></span>
              <button class="btn-close" data-action="close-writers" aria-label="Close">✕</button>
            </div>
          </div>

          <div class="modal-body-scroll">
            <p class="modal-intro">
              Great stories come from a room full of different life experiences. Hire perspectives below to unlock authentic character traits and boost Focus Group resonance!
            </p>
            <div class="consultants-grid">${cards}</div>
          </div>

          <div class="modal-footer">
            <span class="footer-tip">Tip: You can also hire consultants directly from locked trait slots.</span>
            <button class="btn-secondary" data-action="close-writers">Back to Storyboard</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderPitchModal(): string {
    const e = this.engine;
    const project = e.currentProject;
    const res = e.lastFocusResult;
    const allReady = e.areAllCharactersReady();

    let rexLine = project.execObjection;
    if (e.projectGreenlit) {
      rexLine = project.execWinLine;
    } else if (res) {
      rexLine = res.passed ? project.execWinLine : project.execRejectLine;
    }

    const focusHtml = res
      ? `
        <div class="focus-results">
          <div class="focus-overall ${res.passed ? 'pass' : 'fail'}">
            <div>
              <span class="overall-label">FOCUS GROUP OVERALL SCORE</span>
              <div class="overall-score">${res.overallScore}%</div>
            </div>
            <div class="threshold-tag">Target: ${project.passThreshold}%</div>
          </div>

          <div class="bars-grid">
            ${this.renderBar('🌍 Global Audiences', res.globalScore)}
            ${this.renderBar('👨‍👩‍👧 Youth & Families', res.youthScore)}
            ${this.renderBar('🏆 Film Critics', res.criticsScore)}
            ${this.renderBar('🔥 Box Office Buzz', res.buzzScore)}
          </div>

          <div class="quotes-list">
            ${res.quotes
              .map(
                (q) => `
              <div class="quote-item ${q.positive ? 'pos' : 'neg'}">
                <span class="quote-seg">${esc(q.segment)}:</span> "${esc(q.quote)}"
              </div>
            `,
              )
              .join('')}
          </div>
        </div>
      `
      : `
        <div class="focus-prompt-box">
          <h3>Prove Authenticity with Focus Group Data!</h3>
          <p>
            Rex thinks safe clichés are the only way to sell tickets. Run a diverse Test Audience screening to measure how critics and global viewers react to your revised cast.
          </p>
          ${
            !allReady
              ? `<div class="warn-box">⚠ Heads up: Some characters on your storyboard aren't fully audited & slotted yet! Finish all 3 cards for the strongest score.</div>`
              : `<div class="ready-box">✓ All 3 characters are audited and redesigned—ready to test!</div>`
          }
          <button class="btn-primary btn-lg" data-action="run-focus">
            📊 Run Focus Group Simulation
          </button>
        </div>
      `;

    let footerCta = `<button class="btn-secondary" data-action="close-pitch">Back to Storyboard</button>`;
    if (e.projectGreenlit) {
      const isLast = e.mode === 'speedrun' || e.projectIndex >= 2;
      footerCta = `
        <button class="btn-greenlight btn-lg" data-action="next-project">
          ${isLast ? '🏆 View Studio Summary →' : '🎬 Next Film Project →'}
        </button>
      `;
    } else if (res?.passed) {
      footerCta = `
        <button class="btn-secondary" data-action="close-pitch">Review Cast</button>
        <button class="btn-greenlight btn-lg tutorial-pulse" data-action="greenlight">
          ✅ STAMP GREENLIGHT!
        </button>
      `;
    } else if (res && !res.passed) {
      footerCta = `
        <button class="btn-primary" data-action="close-pitch">← Improve Storyboard Cast</button>
      `;
    }

    return `
      <div class="modal-backdrop">
        <div class="modal-card pitch-modal ${e.projectGreenlit ? 'is-greenlit' : ''}" role="dialog" aria-label="Studio Executive Pitch Room">
          ${e.projectGreenlit ? '<div class="greenlight-stamp" aria-label="Greenlit">GREENLIT!</div>' : ''}
          <div class="modal-header">
            <div>
              <span class="modal-eyebrow">EXECUTIVE PITCH ROOM • ${esc(project.studio.toUpperCase())}</span>
              <h2>Pitching "${esc(project.title)}"</h2>
            </div>
            <button class="btn-close" data-action="close-pitch" aria-label="Close">✕</button>
          </div>

          <div class="pitch-body">
            <div class="exec-column">
              <div class="exec-portrait-wrap">
                <img src="assets/portraits/rex.png" alt="Studio Executive Rex Goldwyn" />
              </div>
              <div class="exec-name">Rex Goldwyn</div>
              <div class="exec-role">Senior Studio Executive</div>
              <blockquote class="exec-bubble">"${esc(rexLine)}"</blockquote>
            </div>

            <div class="focus-column">
              ${focusHtml}
            </div>
          </div>

          <div class="modal-footer">
            ${footerCta}
          </div>
        </div>
      </div>
    `;
  }

  private renderBar(label: string, val: number): string {
    const cls = val >= 78 ? 'bar-high' : val >= 55 ? 'bar-mid' : 'bar-low';
    return `
      <div class="score-bar-row">
        <div class="score-bar-head">
          <span>${label}</span>
          <strong>${val}%</strong>
        </div>
        <div class="score-bar-track">
          <div class="score-bar-fill ${cls}" style="width:${val}%"></div>
        </div>
      </div>
    `;
  }

  private renderConceptPopup(conceptId: string): string {
    const entry = GLOSSARY[conceptId];
    if (!entry) return '';
    return `
      <div class="modal-backdrop concept-backdrop">
        <div class="modal-card concept-modal" role="dialog" aria-label="Media Literacy Concept: ${esc(entry.term)}">
          <div class="concept-header">
            <img src="assets/portraits/maya.png" alt="Mentor Maya Chen" class="concept-avatar" />
            <div>
              <span class="concept-eyebrow">💡 MEDIA LITERACY SPOTLIGHT • ${esc(entry.shortTag.toUpperCase())}</span>
              <h2>${esc(entry.term)}</h2>
            </div>
          </div>

          <div class="concept-body">
            <p class="concept-def">${esc(entry.plainDefinition)}</p>
            <div class="concept-box">
              <strong>Why it matters:</strong> ${esc(entry.whyItMatters)}
            </div>
            <div class="concept-box example">
              <strong>Real-world example:</strong> ${esc(entry.realWorldExample)}
            </div>
          </div>

          <div class="modal-footer">
            <span class="footer-tip">Saved to your Studio Glossary!</span>
            <button class="btn-primary" data-action="dismiss-concept">Got It! ✓</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGlossaryModal(): string {
    const unlocked = this.engine.saveData.unlockedGlossary;
    const entries = Object.values(GLOSSARY)
      .map((entry) => {
        const isUnlocked = unlocked.includes(entry.id);
        return `
          <div class="glossary-item ${isUnlocked ? 'unlocked' : 'locked'}">
            <div class="glossary-item-head">
              <h3>${isUnlocked ? '💡 ' : '🔒 '}${esc(entry.term)}</h3>
              <span class="glossary-tag">${esc(entry.shortTag)}</span>
            </div>
            ${
              isUnlocked
                ? `<p>${esc(entry.plainDefinition)}</p><p class="glossary-sub"><strong>Why it matters:</strong> ${esc(entry.whyItMatters)}</p>`
                : `<p class="muted-hint">Keep auditing characters, diversifying the writers' room, and pitching projects to unlock this concept!</p>`
            }
          </div>
        `;
      })
      .join('');

    return `
      <div class="modal-backdrop">
        <div class="modal-card glossary-modal" role="dialog" aria-label="Media Literacy Glossary">
          <div class="modal-header">
            <div>
              <span class="modal-eyebrow">K–12 PRODUCER FIELD GUIDE</span>
              <h2>Media Literacy Glossary</h2>
            </div>
            <button class="btn-close" data-action="close-glossary" aria-label="Close">✕</button>
          </div>
          <div class="modal-body-scroll">
            <div class="glossary-grid">${entries}</div>
          </div>
          <div class="modal-footer">
            <button class="btn-primary" data-action="close-glossary">Close Glossary</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderGameOverScreen(): string {
    const e = this.engine;
    const isWin = e.greenlitThisRun.length > 0;
    const isSpeed = e.mode === 'speedrun';
    const title = isWin
      ? isSpeed
        ? 'FESTIVAL SPEED-RUN GREENLIT!'
        : 'STUDIO SEASON GREENLIT!'
      : 'TIME UP ON THE STUDIO FLOOR!';

    const subtitle = isWin
      ? 'You replaced flat stereotypes with authentic, multi-dimensional characters and proved to studio executives that inclusive stories win audiences worldwide.'
      : 'The festival deadline passed before Rex signed off—jump back into the writers\' room and try another speed-run!';

    return `
      <div class="title-overlay">
        <div class="title-marquee gameover-card">
          <div class="clapper-badge">${isWin ? '🏆 PRODUCER HONOR ROLL' : '⏱ DEADLINE REACHED'}</div>
          <h1 class="game-title">${title}</h1>
          <p class="game-subtitle">${subtitle}</p>

          <div class="summary-stats">
            <div class="summary-box">
              <span>Final Score</span>
              <strong>${e.score}</strong>
            </div>
            <div class="summary-box">
              <span>Films Greenlit</span>
              <strong>${e.greenlitThisRun.length}</strong>
            </div>
            <div class="summary-box">
              <span>Terms Mastered</span>
              <strong>${e.saveData.unlockedGlossary.length}/${Object.keys(GLOSSARY).length}</strong>
            </div>
          </div>

          <div class="title-cta-row">
            <button class="btn-primary btn-lg" data-action="start-story">
              ▶ Play Story Campaign
            </button>
            <button class="btn-secondary btn-lg" data-action="start-speedrun">
              ⚡ Play Speed-Run (2:00)
            </button>
            <button class="hud-btn" data-action="return-title">
              Main Menu
            </button>
          </div>
        </div>
      </div>
    `;
  }
}
