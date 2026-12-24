import type { LevelDef } from './types';

export const LEVELS: LevelDef[] = [
  // =========================================================================
  // LEVEL 1: TUTORIAL — THE DOMINO CHAIN (Hard Determinism)
  // =========================================================================
  {
    id: 'level_1_domino',
    index: 0,
    title: 'The Domino Chain',
    subtitle: 'Tutorial • Cause & Effect',
    conceptId: 'hard_determinism',
    cols: 5,
    rows: 3,
    isTutorial: true,
    objectiveText: 'Tap the glowing brass pipes to rotate them and connect Genetics & Environment to the Outcome.',
    introTitle: 'Welcome to Clockwork Agency',
    introBody:
      'Every neuron follows physical cause-and-effect laws. Start by exploring Hard Determinism: rotate the brass circuit pipes so signals from Genetics (amber) and Environment (cyan) flow straight into the Predictable Result.',
    tiles: [
      {
        col: 0,
        row: 0,
        kind: 'origin',
        origin: { signal: 'genetics', label: 'Genetics', sublabel: 'Traits', outDirs: [1] },
      },
      {
        col: 1,
        row: 0,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 0, // needs 2 (W-S)
        tutorialStep: 1,
      },
      {
        col: 0,
        row: 2,
        kind: 'origin',
        origin: { signal: 'environment', label: 'Environment', sublabel: 'Context', outDirs: [1] },
      },
      {
        col: 1,
        row: 2,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 1, // needs 3 (W-N)
        tutorialStep: 2,
      },
      {
        col: 1,
        row: 1,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 0, // needs 1 (N-E-S)
        tutorialStep: 3,
      },
      {
        col: 2,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // needs 0 (E-W)
        tutorialStep: 4,
      },
      {
        col: 3,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // bolted physical law
        locked: true,
      },
      {
        col: 4,
        row: 1,
        kind: 'outcome',
        outcome: {
          label: 'Predictable Result',
          sublabel: 'Domino Chain',
          inputDirs: [3],
          requiredSignals: ['genetics', 'environment'],
          isGoal: true,
        },
      },
    ],
    summary: {
      chainBadges: [
        { label: 'Genetics', color: '#f5a623' },
        { label: 'Environment', color: '#38d9f5' },
        { label: 'Physical Law', color: '#c9a66b' },
        { label: 'Predictable Result', color: '#ffe680' },
      ],
      takeawayTitle: 'Every Gear Turns the Next',
      takeawayBody:
        'In Hard Determinism, your biology and surroundings lock together like clockwork gears. Once the first domino falls, the final outcome follows automatically—raising a big question: where does personal choice fit?',
      reflectionPrompt:
        'Discuss together: Can you think of a reflex or habit that feels automatic, versus a moment where you paused to decide?',
    },
  },

  // =========================================================================
  // LEVEL 2: THE FORKING PATH (Conscious Deliberation & Libertarian Free Will)
  // =========================================================================
  {
    id: 'level_2_fork',
    index: 1,
    title: 'The Forking Path',
    subtitle: 'Weighing Your Values',
    conceptId: 'conscious_deliberation',
    secondaryConceptId: 'libertarian_free_will',
    cols: 6,
    rows: 4,
    objectiveText: 'Route Environment & Habit into the Deliberation Gate, then tap the gate to choose Honesty.',
    introTitle: 'New Node: Conscious Deliberation Gate',
    introBody:
      'Humans don’t only react like billiard balls—we can pause and weigh our values! Route signals into the diamond Deliberation Gate, then tap the gate itself to switch between Convenience and Honesty.',
    tiles: [
      {
        col: 0,
        row: 1,
        kind: 'origin',
        origin: { signal: 'environment', label: 'Environment', sublabel: 'Temptation', outDirs: [1] },
      },
      {
        col: 1,
        row: 1,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 0, // needs 2 (E-S-W)
      },
      {
        col: 0,
        row: 2,
        kind: 'origin',
        origin: { signal: 'habit', label: 'Habit', sublabel: 'Past Practice', outDirs: [1] },
      },
      {
        col: 1,
        row: 2,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 2, // needs 3 (W-N)
      },
      {
        col: 2,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // needs 0 (E-W)
      },
      {
        col: 3,
        row: 1,
        kind: 'deliberation',
        deliberation: {
          title: 'Weigh Values',
          inputDirs: [3],
          initialOption: 0,
          options: [
            { label: 'Convenience', outDir: 0, description: 'Take the fast shortcut.' },
            { label: 'Honesty', outDir: 2, description: 'Follow your principles.' },
          ],
        },
      },
      // Upper non-goal branch (Convenience)
      {
        col: 3,
        row: 0,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 1, // E-S
        locked: true,
      },
      {
        col: 4,
        row: 0,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // E-W
        locked: true,
      },
      {
        col: 5,
        row: 0,
        kind: 'outcome',
        outcome: {
          label: 'Easy Shortcut',
          sublabel: 'Skips Values',
          inputDirs: [3],
          requiredSignals: ['environment'],
          isGoal: false,
          feedbackText: 'That routed to Easy Shortcut! Tap the Deliberation Gate to switch to Honesty.',
        },
      },
      // Lower goal branch (Honesty)
      {
        col: 3,
        row: 2,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 2, // needs 0 (N-E)
      },
      {
        col: 4,
        row: 2,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 0, // needs 2 (W-S)
      },
      {
        col: 4,
        row: 3,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 1, // needs 0 (N-E)
      },
      {
        col: 5,
        row: 3,
        kind: 'outcome',
        outcome: {
          label: 'Honest Action',
          sublabel: 'Reasoned Path',
          inputDirs: [3],
          requiredSignals: ['environment', 'habit'],
          isGoal: true,
        },
      },
    ],
    summary: {
      chainBadges: [
        { label: 'Environment', color: '#38d9f5' },
        { label: 'Habit', color: '#b37aff' },
        { label: 'Deliberation: Honesty', color: '#67e8f9' },
        { label: 'Honest Action', color: '#ffe680' },
      ],
      takeawayTitle: 'Pausing Creates a Branch',
      takeawayBody:
        'Conscious Deliberation lets you steer incoming impulses toward what you care about. Thinkers who favor Libertarian Free Will argue this fork proves we can choose freely; Compatibilists say the deliberation process itself is what makes choice meaningful!',
      reflectionPrompt:
        'Discuss together: What helps you pause and deliberate when a quick shortcut looks tempting?',
    },
  },

  // =========================================================================
  // LEVEL 3: REASONED AGENCY (Compatibilism)
  // =========================================================================
  {
    id: 'level_3_compatibilism',
    index: 2,
    title: 'Reasoned Agency',
    subtitle: 'Compatibilism in Action',
    conceptId: 'compatibilism',
    cols: 6,
    rows: 5,
    objectiveText: 'Combine Genetics, Habit, and Reflection through the Deliberation Gate into Accountable Choice.',
    introTitle: 'Concept: Compatibilism',
    introBody:
      'What if cause-and-effect and free choice work together? In Compatibilism, an Accountable Choice happens when your Genetics, Habits, and conscious Reflection align—guided by your own reasoned values rather than blind impulse.',
    tiles: [
      {
        col: 0,
        row: 0,
        kind: 'origin',
        origin: { signal: 'genetics', label: 'Genetics', sublabel: 'Temperament', outDirs: [1] },
      },
      {
        col: 1,
        row: 0,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 0, // needs 2 (W-S)
      },
      {
        col: 1,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // needs 1 (N-S)
      },
      {
        col: 0,
        row: 2,
        kind: 'origin',
        origin: { signal: 'habit', label: 'Habit', sublabel: 'Practice', outDirs: [1] },
      },
      {
        col: 1,
        row: 2,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 2, // needs 0 (N-E-W)
      },
      {
        col: 0,
        row: 4,
        kind: 'origin',
        origin: { signal: 'reflection', label: 'Reflection', sublabel: 'Core Values', outDirs: [1] },
      },
      {
        col: 1,
        row: 4,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // needs 0 (E-W)
      },
      {
        col: 2,
        row: 4,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 1, // needs 3 (W-N)
      },
      {
        col: 2,
        row: 3,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // needs 1 (N-S)
      },
      {
        col: 2,
        row: 2,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 0, // needs 2 (E-S-W)
      },
      {
        col: 3,
        row: 2,
        kind: 'deliberation',
        deliberation: {
          title: 'Internal Check',
          inputDirs: [3],
          initialOption: 0,
          options: [
            { label: 'Impulse', outDir: 0, description: 'Act without thinking.' },
            { label: 'Reasoned', outDir: 1, description: 'Align with your values.' },
          ],
        },
      },
      // Impulse branch
      {
        col: 3,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // N-S
        locked: true,
      },
      {
        col: 3,
        row: 0,
        kind: 'outcome',
        outcome: {
          label: 'Autopilot',
          sublabel: 'Unexamined',
          inputDirs: [2],
          requiredSignals: ['habit'],
          isGoal: false,
          feedbackText: 'Autopilot skips Reflection! Tap the Internal Check gate to switch to Reasoned.',
        },
      },
      // Compatibilism goal branch
      {
        col: 4,
        row: 2,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 3, // needs 2 (W-S)
      },
      {
        col: 4,
        row: 3,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 2, // needs 0 (N-E)
      },
      {
        col: 5,
        row: 3,
        kind: 'outcome',
        outcome: {
          label: 'Accountable Choice',
          sublabel: 'Reasoned Agency',
          inputDirs: [3],
          requiredSignals: ['genetics', 'habit', 'reflection'],
          isGoal: true,
          forbidCoercion: true,
        },
      },
    ],
    summary: {
      chainBadges: [
        { label: 'Genetics', color: '#f5a623' },
        { label: 'Habit', color: '#b37aff' },
        { label: 'Reflection', color: '#ffe680' },
        { label: 'Accountable Choice', color: '#4ade80' },
      ],
      takeawayTitle: 'Freedom Within Cause & Effect',
      takeawayBody:
        'Compatibilism shows you don’t have to escape your past or biology to be free. When your traits, learned habits, and conscious reflection harmonize into a reasoned choice, that choice is genuinely yours!',
      reflectionPrompt:
        'Discuss together: What is one personal value that helps steer your habits in a positive direction?',
    },
  },

  // =========================================================================
  // LEVEL 4: THE SUDDEN PRESSURE (External Coercion Event)
  // =========================================================================
  {
    id: 'level_4_coercion',
    index: 3,
    title: 'The Sudden Pressure',
    subtitle: 'External Coercion Event',
    conceptId: 'external_coercion',
    secondaryConceptId: 'moral_responsibility',
    cols: 7,
    rows: 5,
    objectiveText: 'Route Reflection & Habit to Accountable Choice—and adapt if External Coercion clamps the upper path!',
    introTitle: 'Hazard Ahead: External Coercion',
    introBody:
      'In real life, outside pressure—like peer pressure or sudden forced rules—can hijack your easiest path. Connect Reflection and Habit toward Accountable Choice, and watch how External Coercion changes the board.',
    coercionEvent: {
      triggerAfterMoves: 2,
      triggerOnTilePowered: { col: 3, row: 1 },
      activateNode: { col: 3, row: 0 },
      clampTiles: [
        { col: 3, row: 1, forceRot: 0 },
        { col: 4, row: 1, forceRot: 0 },
      ],
      alertTitle: 'External Coercion Surge!',
      alertBody:
        'Peer Pressure just clamped the upper circuit in crimson! Any signal touching that coerced line loses freedom and reduces moral responsibility. Rotate the junction at (C3, R2) to disconnect from coercion and reroute through the lower Deliberation Gate!',
      conceptId: 'external_coercion',
    },
    tiles: [
      {
        col: 0,
        row: 1,
        kind: 'origin',
        origin: { signal: 'reflection', label: 'Reflection', sublabel: 'Your Values', outDirs: [1] },
      },
      {
        col: 1,
        row: 1,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 0, // needs 2 (E-S-W)
      },
      {
        col: 0,
        row: 2,
        kind: 'origin',
        origin: { signal: 'habit', label: 'Habit', sublabel: 'Integrity', outDirs: [1] },
      },
      {
        col: 1,
        row: 2,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 1, // needs 3 (W-N)
      },
      {
        col: 2,
        row: 1,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 0, // initially N-E-W (connects to upper coercion); rotate to 3 (N-S-W) to sever E & go S!
      },
      // Coercion node + upper coerced path
      {
        col: 3,
        row: 0,
        kind: 'coercion',
        coercion: {
          label: 'Peer Pressure',
          outDirs: [2],
          initiallyActive: false,
        },
      },
      {
        col: 3,
        row: 1,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 0, // N-E-W
      },
      {
        col: 4,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // E-W
      },
      {
        col: 5,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0,
        locked: true,
      },
      {
        col: 6,
        row: 1,
        kind: 'outcome',
        outcome: {
          label: 'Coerced Action',
          sublabel: 'Reduced Blame',
          inputDirs: [3],
          requiredSignals: ['coercion'],
          isGoal: false,
          feedbackText: 'Outside pressure hijacked the upper path! Disconnect the junction from red coercion and route downward.',
        },
      },
      // Lower Deliberation bypass
      {
        col: 2,
        row: 2,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // needs 1 (N-S)
      },
      {
        col: 2,
        row: 3,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 2, // needs 0 (N-E)
      },
      {
        col: 3,
        row: 3,
        kind: 'deliberation',
        deliberation: {
          title: 'Handle Pressure',
          inputDirs: [3],
          initialOption: 0,
          options: [
            { label: 'Give In', outDir: 2, description: 'Follow the crowd.' },
            { label: 'Stand Firm', outDir: 1, description: 'Keep your agency.' },
          ],
        },
      },
      {
        col: 3,
        row: 4,
        kind: 'outcome',
        outcome: {
          label: 'Conformity',
          sublabel: 'Crowd Rules',
          inputDirs: [0],
          requiredSignals: ['reflection'],
          isGoal: false,
          feedbackText: 'Tap the Handle Pressure gate to switch from Give In to Stand Firm!',
        },
      },
      {
        col: 4,
        row: 3,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // needs 0 (E-W)
      },
      {
        col: 5,
        row: 3,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // needs 0 (E-W)
      },
      {
        col: 6,
        row: 3,
        kind: 'outcome',
        outcome: {
          label: 'Accountable Choice',
          sublabel: 'Uncoerced',
          inputDirs: [3],
          requiredSignals: ['reflection', 'habit'],
          isGoal: true,
          forbidCoercion: true,
        },
      },
    ],
    summary: {
      chainBadges: [
        { label: 'Peer Pressure Blocked', color: '#ff4d5a' },
        { label: 'Reflection + Habit', color: '#ffe680' },
        { label: 'Stand Firm', color: '#38d9f5' },
        { label: 'Accountable Choice', color: '#4ade80' },
      ],
      takeawayTitle: 'Coercion Shrinks Freedom—Rerouting Reclaims It',
      takeawayBody:
        'Compatibilists draw a bright line between internal causes (your own values) and External Coercion (force or pressure). When someone truly forces your hand, moral responsibility decreases—but noticing pressure lets you deliberately choose another path.',
      reflectionPrompt:
        'Discuss together: When have you felt peer pressure, and what helped you step back and choose for yourself?',
    },
  },

  // =========================================================================
  // LEVEL 5: REAL-WORLD INTEGRATION — THE GROUP PROJECT DILEMMA
  // =========================================================================
  {
    id: 'level_5_realworld',
    index: 4,
    title: 'The Group Project',
    subtitle: 'Real-World Character Growth',
    conceptId: 'character_growth',
    secondaryConceptId: 'compatibilism',
    cols: 7,
    rows: 5,
    objectiveText: 'Combine Clock Pressure, Past Honesty & Team Values through both Gates to Speak Up & Grow.',
    introTitle: 'Real-World Dilemma: 10 Minutes to Present',
    introBody:
      'You just spotted a factual error in your team’s science slides right before class! Social Fear is already active above—combine Environment, Habit, and Reflection, then steer through both Deliberation Gates to own the mistake and fix it together.',
    tiles: [
      {
        col: 0,
        row: 0,
        kind: 'origin',
        origin: { signal: 'environment', label: 'Environment', sublabel: '10 Min Left', outDirs: [1] },
      },
      {
        col: 1,
        row: 0,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 0, // needs 2 (W-S)
      },
      {
        col: 1,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // needs 1 (N-S)
      },
      {
        col: 0,
        row: 2,
        kind: 'origin',
        origin: { signal: 'habit', label: 'Habit', sublabel: 'Past Honesty', outDirs: [1] },
      },
      {
        col: 1,
        row: 2,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 2, // needs 0 (N-E-W)
      },
      {
        col: 0,
        row: 4,
        kind: 'origin',
        origin: { signal: 'reflection', label: 'Reflection', sublabel: 'Team Values', outDirs: [1] },
      },
      {
        col: 1,
        row: 4,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // needs 0 (E-W)
      },
      {
        col: 2,
        row: 4,
        kind: 'pipe',
        shape: 'elbow',
        initialRot: 1, // needs 3 (W-N)
      },
      {
        col: 2,
        row: 3,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0, // needs 1 (N-S)
      },
      {
        col: 2,
        row: 2,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 0, // needs 2 (E-S-W)
      },
      // Deliberation Gate #1
      {
        col: 3,
        row: 2,
        kind: 'deliberation',
        deliberation: {
          title: 'Face Mistake',
          inputDirs: [3],
          initialOption: 0,
          options: [
            { label: 'Hide Error', outDir: 0, description: 'Hope nobody notices.' },
            { label: 'Own It', outDir: 1, description: 'Tell your teammates.' },
          ],
        },
      },
      // Active Coercion branch above Gate #1
      {
        col: 3,
        row: 0,
        kind: 'coercion',
        coercion: {
          label: 'Social Fear',
          outDirs: [2],
          initiallyActive: true,
        },
      },
      {
        col: 3,
        row: 1,
        kind: 'pipe',
        shape: 'tee',
        initialRot: 1, // N-E-S
        locked: true,
      },
      {
        col: 4,
        row: 1,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 0,
        locked: true,
      },
      {
        col: 5,
        row: 1,
        kind: 'outcome',
        outcome: {
          label: 'Silent Regret',
          sublabel: 'Fear Won',
          inputDirs: [3],
          requiredSignals: ['coercion'],
          isGoal: false,
          feedbackText: 'Social Fear pulls toward hiding the error. Flip Face Mistake to Own It!',
        },
      },
      // Bridge to Deliberation Gate #2
      {
        col: 4,
        row: 2,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1, // needs 0 (E-W)
      },
      {
        col: 5,
        row: 2,
        kind: 'deliberation',
        deliberation: {
          title: 'Team Action',
          inputDirs: [3],
          initialOption: 0,
          options: [
            { label: 'Blame', outDir: 2, description: 'Point fingers.' },
            { label: 'Fix Together', outDir: 1, description: 'Solve it as a team.' },
          ],
        },
      },
      {
        col: 5,
        row: 3,
        kind: 'pipe',
        shape: 'straight',
        initialRot: 1,
        locked: true,
      },
      {
        col: 5,
        row: 4,
        kind: 'outcome',
        outcome: {
          label: 'Broken Trust',
          sublabel: 'Blame Game',
          inputDirs: [0],
          requiredSignals: ['environment'],
          isGoal: false,
          feedbackText: 'Blaming hurts the team. Tap Team Action to choose Fix Together!',
        },
      },
      // Final Goal
      {
        col: 6,
        row: 2,
        kind: 'outcome',
        outcome: {
          label: 'Speak Up & Grow',
          sublabel: 'Character Growth',
          inputDirs: [3],
          requiredSignals: ['environment', 'habit', 'reflection'],
          isGoal: true,
          forbidCoercion: true,
        },
      },
    ],
    summary: {
      chainBadges: [
        { label: 'Time Pressure', color: '#38d9f5' },
        { label: 'Past Honesty', color: '#b37aff' },
        { label: 'Team Values', color: '#ffe680' },
        { label: 'Own It + Fix Together', color: '#4ade80' },
      ],
      takeawayTitle: 'Today’s Choice Builds Tomorrow’s Character',
      takeawayBody:
        'Even under a ticking clock and social nerves, speaking up and fixing a mistake together turns reflection into a stronger habit for next time. That feedback loop—from deliberation to habit—is how character grows!',
      reflectionPrompt:
        'Family / Class Challenge: Next time you face a tough choice at school or home, pause and ask: "Which habit am I strengthening right now?"',
    },
  },
];
