import { CONCEPTS } from './data';
import type { ConceptId, ScenarioDef } from './types';

export interface ModalController {
  showTutorial(onFinish: () => void): void;
  showConcept(conceptId: ConceptId, onClose: () => void): void;
  showGlossary(seenIds: ConceptId[], onClose: () => void): void;
  showBoxBreathing(
    onTickSound: () => void,
    onComplete: () => void,
    onCancel: () => void
  ): void;
  showGrounding(
    onTapSound: () => void,
    onComplete: () => void,
    onCancel: () => void
  ): void;
  showScenarioResult(opts: {
    won: boolean;
    scenario: ScenarioDef;
    score: number;
    finalBpm: number;
    hasNextScenario: boolean;
    newlyUnlockedTool: string | null;
    onNext: () => void;
    onReplay: () => void;
    onMenu: () => void;
  }): void;
  close(): void;
  isOpen(): boolean;
}

const TUTORIAL_STEPS = [
  {
    badge: 'Step 1 of 3 • Welcome Coach!',
    title: 'A Racing Heart Is Neutral Fuel',
    body: 'Before a big speech or exam, your heart speeds up and your palms warm up. Psychology calls this <b>arousal</b>—your body sending oxygen and energy so you can perform! It only turns into panic when our thoughts label it as danger.',
    callout:
      'Watch the live Heartbeat Monitor at the top: our goal is to steer high arousal from <b>Threat Mode</b> into <b>Excited Focus</b>.',
    button: 'Next: Balance Scale →',
  },
  {
    badge: 'Step 2 of 3 • Balance Scale Fulcrum',
    title: 'Weigh Fears Against Real Evidence',
    body: 'Catastrophic thoughts sit on the <b>left pan</b>, tipping the scale toward panic. Below the scale are <b>Reframe Cards</b>. Tap a card (or drag it onto the right pan) to add grounded evidence and tip the scale back!',
    callout:
      'Watch out for <b>Avoidance or Perfection Traps</b>—trying to pretend you feel zero nerves makes the fear heavier!',
    button: 'Next: Thought Triangle →',
  },
  {
    badge: 'Step 3 of 3 • Coaching Toolkit',
    title: 'Shift the Triangle & Unlock Tools',
    body: 'Every time you tip the scale, the <b>Thought → Feeling → Action Triangle</b> turns from coral to mint, steadying your student’s performance. Finishing scenarios unlocks real-world tools like <b>Box Breathing</b> and <b>5-4-3-2-1 Grounding</b>!',
    callout:
      'Tip: The timer pauses whenever a concept guide or breathing tool is open, so you can read comfortably.',
    button: 'Start Coaching!',
  },
];

export function createModalController(
  backdrop: HTMLElement,
  card: HTMLElement,
  onVisibilityChange?: (isOpen: boolean) => void
): ModalController {
  let open = false;
  let breathTimer: number | null = null;
  let primaryAction: (() => void) | null = null;

  const clearTimers = () => {
    if (breathTimer !== null) {
      window.clearInterval(breathTimer);
      breathTimer = null;
    }
  };

  const close = () => {
    clearTimers();
    open = false;
    primaryAction = null;
    backdrop.classList.add('hidden');
    card.innerHTML = '';
    onVisibilityChange?.(false);
  };

  const openHtml = (html: string) => {
    clearTimers();
    open = true;
    card.innerHTML = html;
    backdrop.classList.remove('hidden');
    onVisibilityChange?.(true);
  };

  window.addEventListener('keydown', (e) => {
    if (!open || !primaryAction) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
      e.preventDefault();
      primaryAction();
    }
  });

  const showTutorial = (onFinish: () => void) => {
    let stepIdx = 0;

    const advance = () => {
      if (stepIdx < TUTORIAL_STEPS.length - 1) {
        stepIdx++;
        renderStep();
      } else {
        close();
        onFinish();
      }
    };

    const renderStep = () => {
      const s = TUTORIAL_STEPS[stepIdx];
      openHtml(`
        <div class="modal-header">
          <img src="assets/sprites/heart_compass.png" alt="" style="width:46px;height:46px;object-fit:contain;" />
          <div>
            <div class="modal-badge">${s.badge}</div>
            <h2 class="modal-title">${s.title}</h2>
          </div>
        </div>
        <div class="modal-body">${s.body}</div>
        <div class="modal-callout">${s.callout}</div>
        <div class="modal-actions">
          ${stepIdx > 0 ? '<button class="btn btn-soft" id="tut-prev" type="button">Back</button>' : '<button class="btn btn-soft" id="tut-skip" type="button">Skip</button>'}
          <button class="btn btn-primary" id="tut-next" type="button">${s.button}</button>
        </div>
      `);

      primaryAction = advance;

      card.querySelector('#tut-prev')?.addEventListener('click', () => {
        stepIdx = Math.max(0, stepIdx - 1);
        renderStep();
      });
      card.querySelector('#tut-skip')?.addEventListener('click', () => {
        close();
        onFinish();
      });
      card.querySelector('#tut-next')?.addEventListener('click', advance);
    };

    renderStep();
  };

  const showConcept = (conceptId: ConceptId, onClose: () => void) => {
    const entry = CONCEPTS[conceptId];
    if (!entry) {
      onClose();
      return;
    }
    openHtml(`
      <div class="modal-header">
        <img src="assets/sprites/heart_compass.png" alt="" style="width:44px;height:44px;object-fit:contain;" />
        <div>
          <div class="modal-badge">New Concept • ${entry.badge}</div>
          <h2 class="modal-title">${entry.title}</h2>
        </div>
      </div>
      <div class="modal-body">${entry.summary}</div>
      <div class="modal-callout"><b>Real-Life Practice:</b> ${entry.realLifeTip}</div>
      <div class="modal-actions">
        <button class="btn btn-mint" id="concept-ok" type="button">Got It!</button>
      </div>
    `);
    const finish = () => {
      close();
      onClose();
    };
    primaryAction = finish;
    card.querySelector('#concept-ok')?.addEventListener('click', finish);
  };

  const showGlossary = (seenIds: ConceptId[], onClose: () => void) => {
    const allEntries = Object.values(CONCEPTS);
    const itemsHtml = allEntries
      .map((entry) => {
        const unlocked = seenIds.includes(entry.id) || entry.id === 'arousal_appraisal' || entry.id === 'thought_triangle';
        return `
          <div class="glossary-item">
            <h4>${entry.title} ${unlocked ? '' : '• (Preview)'}</h4>
            <p>${entry.summary}</p>
            <p style="margin-top:4px;color:#256D4E;"><b>Try it:</b> ${entry.realLifeTip}</p>
          </div>
        `;
      })
      .join('');

    openHtml(`
      <div class="modal-header">
        <div>
          <div class="modal-badge">K-12 Performance Psychology</div>
          <h2 class="modal-title">Coach’s Field Guide</h2>
        </div>
      </div>
      <div class="glossary-list">${itemsHtml}</div>
      <div class="modal-actions">
        <button class="btn btn-primary" id="glossary-close" type="button">Close Guide</button>
      </div>
    `);

    card.querySelector('#glossary-close')?.addEventListener('click', () => {
      close();
      onClose();
    });
  };

  const showBoxBreathing = (
    onTickSound: () => void,
    onComplete: () => void,
    onCancel: () => void
  ) => {
    const phases = [
      { label: 'Inhale', scale: 1.16, hint: 'Breathe in gently through your nose...' },
      { label: 'Hold', scale: 1.16, hint: 'Hold softly—shoulders relaxed...' },
      { label: 'Exhale', scale: 0.86, hint: 'Breathe out slowly like fogging a mirror...' },
      { label: 'Hold', scale: 0.86, hint: 'Pause calmly before the next breath...' },
    ];
    let phaseIdx = 0;
    let stepTick = 0;
    const ticksPerPhase = 2; // crisp ~1.8s per phase so it feels lively in gameplay

    openHtml(`
      <div class="modal-header">
        <div>
          <div class="modal-badge">Coping Tool • Box Breathing</div>
          <h2 class="modal-title">Steady Your Pulse (4–4–4–4)</h2>
        </div>
      </div>
      <div class="breath-stage">
        <div class="breath-ring" id="breath-ring">
          <span class="breath-phase-label" id="breath-label">Inhale</span>
          <span class="breath-count" id="breath-step">Phase 1 / 4</span>
        </div>
        <div class="modal-body" id="breath-hint" style="text-align:center;">
          Breathe in gently through your nose...
        </div>
      </div>
      <div class="modal-actions">
        <button class="btn btn-soft" id="breath-cancel" type="button">Close</button>
        <button class="btn btn-mint" id="breath-tap" type="button">Next Beat</button>
      </div>
    `);

    const ring = card.querySelector<HTMLElement>('#breath-ring');
    const labelEl = card.querySelector<HTMLElement>('#breath-label');
    const stepEl = card.querySelector<HTMLElement>('#breath-step');
    const hintEl = card.querySelector<HTMLElement>('#breath-hint');

    const applyPhase = () => {
      const p = phases[phaseIdx];
      if (ring) ring.style.transform = `scale(${p.scale})`;
      if (labelEl) labelEl.textContent = p.label;
      if (stepEl) stepEl.textContent = `Phase ${phaseIdx + 1} / 4`;
      if (hintEl) hintEl.textContent = p.hint;
      onTickSound();
    };

    const advancePhase = () => {
      phaseIdx++;
      stepTick = 0;
      if (phaseIdx >= phases.length) {
        close();
        onComplete();
      } else {
        applyPhase();
      }
    };

    applyPhase();

    breathTimer = window.setInterval(() => {
      stepTick++;
      if (stepTick >= ticksPerPhase) {
        advancePhase();
      }
    }, 850);

    card.querySelector('#breath-tap')?.addEventListener('click', () => {
      advancePhase();
    });
    card.querySelector('#breath-cancel')?.addEventListener('click', () => {
      close();
      onCancel();
    });
  };

  const showGrounding = (
    onTapSound: () => void,
    onComplete: () => void,
    onCancel: () => void
  ) => {
    const items = [
      { id: 'see', title: 'See', text: 'Spot 1 calm color in the room' },
      { id: 'feel', title: 'Feel', text: 'Press both feet flat on the floor' },
      { id: 'hear', title: 'Hear', text: 'Notice 1 steady background sound' },
    ];
    const checked = new Set<string>();

    openHtml(`
      <div class="modal-header">
        <div>
          <div class="modal-badge">Coping Tool • 5-4-3-2-1 Grounding</div>
          <h2 class="modal-title">Anchor in the Present Moment</h2>
        </div>
      </div>
      <div class="modal-body">
        Tap all 3 sensory anchors below to clear noisy distractions and bring your attention back to the room.
      </div>
      <div class="grounding-grid">
        ${items
          .map(
            (it) => `
          <button class="ground-btn" data-gid="${it.id}" type="button">
            <strong style="font-size:15px;">${it.title}</strong>
            <span>${it.text}</span>
          </button>
        `
          )
          .join('')}
      </div>
      <div class="modal-actions">
        <button class="btn btn-soft" id="ground-cancel" type="button">Close</button>
      </div>
    `);

    card.querySelectorAll<HTMLButtonElement>('.ground-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const gid = btn.dataset.gid;
        if (!gid || checked.has(gid)) return;
        checked.add(gid);
        btn.classList.add('checked');
        onTapSound();
        if (checked.size >= items.length) {
          window.setTimeout(() => {
            close();
            onComplete();
          }, 220);
        }
      });
    });

    card.querySelector('#ground-cancel')?.addEventListener('click', () => {
      close();
      onCancel();
    });
  };

  const showScenarioResult: ModalController['showScenarioResult'] = ({
    won,
    scenario,
    score,
    finalBpm,
    hasNextScenario,
    newlyUnlockedTool,
    onNext,
    onReplay,
    onMenu,
  }) => {
    openHtml(`
      <div class="modal-header">
        <img src="assets/sprites/heart_compass.png" alt="" style="width:50px;height:50px;object-fit:contain;" />
        <div>
          <div class="modal-badge">${won ? 'Session Mastered!' : 'Time Up • Keep Practicing!'}</div>
          <h2 class="modal-title">${won ? `${scenario.title} Stabilized` : 'Let’s Reset & Try Again'}</h2>
        </div>
      </div>
      <div class="modal-body">
        ${
          won
            ? `Awesome coaching! You turned pre-stage jitters into energized <b>Challenge Focus</b> at <b>${Math.round(finalBpm)} BPM</b> and earned <b>${score} Focus Points</b>.`
            : `The countdown reached zero before every anxious thought was reframed. Remember: a racing heart is neutral energy—try pairing evidence cards or using your coping tools!`
        }
      </div>
      ${
        won && newlyUnlockedTool
          ? `<div class="modal-callout"><b>New Real-World Tool Unlocked:</b> ${newlyUnlockedTool}! You can now use it during future sessions.</div>`
          : `<div class="modal-callout"><b>Coach Takeaway:</b> High arousal + evidence-based appraisal = confident, focused performance.</div>`
      }
      <div class="modal-actions">
        <button class="btn btn-soft" id="res-menu" type="button">Scenarios</button>
        <button class="btn btn-soft" id="res-replay" type="button">Replay</button>
        ${won && hasNextScenario ? '<button class="btn btn-primary" id="res-next" type="button">Next Scenario →</button>' : ''}
      </div>
    `);

    card.querySelector('#res-menu')?.addEventListener('click', () => {
      close();
      onMenu();
    });
    card.querySelector('#res-replay')?.addEventListener('click', () => {
      close();
      onReplay();
    });
    card.querySelector('#res-next')?.addEventListener('click', () => {
      close();
      onNext();
    });
  };

  return {
    showTutorial,
    showConcept,
    showGlossary,
    showBoxBreathing,
    showGrounding,
    showScenarioResult,
    close,
    isOpen: () => open,
  };
}
