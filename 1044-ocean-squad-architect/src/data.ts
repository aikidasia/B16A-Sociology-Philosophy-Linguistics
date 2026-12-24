import {
  Candidate,
  ConceptExplainer,
  FrictionEvent,
  OceanKey,
  ProjectScenario,
  RoleDefinition,
  TraitInfo,
  TutorialStep,
} from './types';

export const OCEAN_KEYS: OceanKey[] = ['O', 'C', 'E', 'A', 'S'];

export const TRAIT_INFO: Record<OceanKey, TraitInfo> = {
  O: {
    key: 'O',
    letter: 'O',
    name: 'Openness',
    shortName: 'Openness',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.45)',
    plainDefinition:
      'Curiosity, imagination, and eagerness to try fresh ideas or creative approaches.',
    highExample: 'Loves brainstorming wild prototypes, art, and "what if?" questions.',
    lowExample: 'Prefers tried-and-true methods, clear steps, and practical routines.',
    realLifeTip:
      'Pair high-Openness brainstormers with detail-focused finishers so great ideas actually ship!',
  },
  C: {
    key: 'C',
    letter: 'C',
    name: 'Conscientiousness',
    shortName: 'Conscientious',
    color: '#34d399',
    glow: 'rgba(52, 211, 153, 0.45)',
    plainDefinition:
      'Organization, dependability, planning ahead, and sticking with tasks until they are done.',
    highExample: 'Builds checklists, tracks deadlines, and double-checks every detail.',
    lowExample: 'Works spontaneously and flexibly, but may lose track of schedules.',
    realLifeTip:
      'Shared checklists and mini-deadlines help spontaneous teammates stay in sync without feeling boxed in.',
  },
  E: {
    key: 'E',
    letter: 'E',
    name: 'Extraversion',
    shortName: 'Extraversion',
    color: '#fb923c',
    glow: 'rgba(251, 146, 60, 0.45)',
    plainDefinition:
      'Social energy, speaking up in groups, and getting energized by collaborating or presenting.',
    highExample: 'Loves pitching to judges, interviewing people, and rallying team energy.',
    lowExample: 'Recharges in quiet focus, listens deeply, and shines in written or solo work.',
    realLifeTip:
      'Great teams mix talkers and quiet thinkers—give introverts a turn to share before deciding!',
  },
  A: {
    key: 'A',
    letter: 'A',
    name: 'Agreeableness',
    shortName: 'Agreeable',
    color: '#38bdf8',
    glow: 'rgba(56, 189, 248, 0.45)',
    plainDefinition:
      'Kindness, empathy, cooperation, and caring about keeping the whole group working smoothly.',
    highExample: 'Listens warmly, checks how others feel, and builds bridges during disagreements.',
    lowExample: 'Direct, competitive, and focused on honest critique over politeness.',
    realLifeTip:
      'Direct teammates spot flaws fast, while high-Agreeableness teammates keep feedback constructive.',
  },
  S: {
    key: 'S',
    letter: 'N/S',
    name: 'Emotional Stability',
    shortName: 'Stability',
    color: '#facc15',
    glow: 'rgba(250, 204, 21, 0.45)',
    plainDefinition:
      'Staying calm, steady, and resilient when plans change or deadlines get tight (the calm side of "N" in OCEAN).',
    highExample: 'Keeps a cool head during last-minute glitches and reassures stressed peers.',
    lowExample: 'Feels stress and worry more strongly—often spotting risks early, but needing support.',
    realLifeTip:
      'When pressure spikes, calm teammates anchor the room while planners break big scares into tiny next steps.',
  },
};

export const ROLES: RoleDefinition[] = [
  {
    id: 'none',
    name: 'Flex Member',
    shortLabel: 'No Role',
    boostTrait: null,
    boostAmount: 0,
    description: 'Contributes natural OCEAN strengths evenly across the team.',
  },
  {
    id: 'creative',
    name: 'Creative Lead',
    shortLabel: 'Creative +8 O',
    boostTrait: 'O',
    boostAmount: 8,
    description: 'Leads brainstorming and design choices (+8 Openness).',
  },
  {
    id: 'planner',
    name: 'Project Planner',
    shortLabel: 'Planner +8 C',
    boostTrait: 'C',
    boostAmount: 8,
    description: 'Tracks checklists, supplies, and milestones (+8 Conscientiousness).',
  },
  {
    id: 'presenter',
    name: 'Outreach Lead',
    shortLabel: 'Outreach +8 E',
    boostTrait: 'E',
    boostAmount: 8,
    description: 'Handles demos, pitches, and group energy (+8 Extraversion).',
  },
  {
    id: 'mediator',
    name: 'Team Mediator',
    shortLabel: 'Mediator +8 A/S',
    boostTrait: 'A',
    boostAmount: 8,
    description: 'Checks in on teammates and keeps collaboration calm (+8 Agreeableness, +4 Stability).',
  },
];

export const CANDIDATES: Candidate[] = [
  {
    id: 'maya',
    name: 'Maya Lin',
    archetype: 'The Idea Spark',
    portrait: 'assets/sprites/char_maya.png',
    accentColor: '#c084fc',
    traits: { O: 92, C: 48, E: 76, A: 70, S: 62 },
    strength: 'Invents bold concepts & eye-catching visuals.',
    blindSpot: 'Jumps to new ideas before finishing rough drafts.',
    bio: 'Always carries a sketchbook full of wild prototypes.',
    bestTrait: 'O',
    lowTrait: 'C',
  },
  {
    id: 'devon',
    name: 'Devon Brooks',
    archetype: 'The Checklist Pro',
    portrait: 'assets/sprites/char_devon.png',
    accentColor: '#34d399',
    traits: { O: 54, C: 94, E: 44, A: 72, S: 78 },
    strength: 'Keeps schedules rock-solid & catches tiny errors.',
    blindSpot: 'Gets flustered when plans change suddenly.',
    bio: 'Color-codes timelines so nothing gets forgotten.',
    bestTrait: 'C',
    lowTrait: 'E',
  },
  {
    id: 'sofia',
    name: 'Sofia Reyes',
    archetype: 'The Bridge Builder',
    portrait: 'assets/sprites/char_sofia.png',
    accentColor: '#38bdf8',
    traits: { O: 68, C: 66, E: 74, A: 95, S: 82 },
    strength: 'Helps everyone feel heard & cools down debates.',
    blindSpot: 'Sometimes avoids tough feedback to keep peace.',
    bio: 'Turns awkward group meetings into friendly teamwork.',
    bestTrait: 'A',
    lowTrait: 'C',
  },
  {
    id: 'liam',
    name: 'Liam Patel',
    archetype: 'The Stage Captain',
    portrait: 'assets/sprites/char_liam.png',
    accentColor: '#fb923c',
    traits: { O: 74, C: 58, E: 95, A: 66, S: 68 },
    strength: 'Energizes audiences, pitches & recruits helpers.',
    blindSpot: 'Can talk over quieter teammates when excited.',
    bio: 'Loves live demos and rallying classmates together.',
    bestTrait: 'E',
    lowTrait: 'C',
  },
  {
    id: 'zoe',
    name: 'Zoe Okafor',
    archetype: 'The Calm Anchor',
    portrait: 'assets/sprites/char_zoe.png',
    accentColor: '#facc15',
    traits: { O: 64, C: 82, E: 38, A: 80, S: 95 },
    strength: 'Unshakable focus during crunch-time glitches.',
    blindSpot: 'Rarely speaks up unless directly invited.',
    bio: 'Stays cool and methodical even with 5 minutes left.',
    bestTrait: 'S',
    lowTrait: 'E',
  },
  {
    id: 'noah',
    name: 'Noah Kim',
    archetype: 'The Deep Maker',
    portrait: 'assets/sprites/char_noah.png',
    accentColor: '#818cf8',
    traits: { O: 88, C: 80, E: 34, A: 58, S: 74 },
    strength: 'Builds clever working prototypes & loves testing.',
    blindSpot: 'Prefers solo focus and forgets to share updates.',
    bio: 'Headphones on, soldering iron ready, ideas flowing.',
    bestTrait: 'O',
    lowTrait: 'E',
  },
  {
    id: 'chloe',
    name: 'Chloe Vance',
    archetype: 'The Audience Empath',
    portrait: 'assets/sprites/char_chloe.png',
    accentColor: '#22d3ee',
    traits: { O: 82, C: 46, E: 68, A: 92, S: 50 },
    strength: 'Spots what users need & supports stressed peers.',
    blindSpot: 'Worries deeply when deadlines tighten.',
    bio: 'Designs projects with real people in mind.',
    bestTrait: 'A',
    lowTrait: 'C',
  },
  {
    id: 'marcus',
    name: 'Marcus Grant',
    archetype: 'The Finisher',
    portrait: 'assets/sprites/char_marcus.png',
    accentColor: '#f59e0b',
    traits: { O: 44, C: 91, E: 84, A: 48, S: 86 },
    strength: 'Drives fast decisions & ships projects on time.',
    blindSpot: 'Direct blunt tone can ruffle sensitive peers.',
    bio: 'Lives by the motto: done beats perfect.',
    bestTrait: 'C',
    lowTrait: 'O',
  },
];

export const PROJECTS: ProjectScenario[] = [
  {
    id: 'science_fair',
    index: 0,
    title: 'School Science Fair',
    category: 'STEM Lab · 3-Person Squad',
    subtitle: 'Build & present a Solar Water Purifier prototype.',
    description:
      'Your squad needs creative design (Openness), careful testing (Conscientiousness), and steady teamwork to impress the science judges.',
    slotCount: 3,
    targets: { O: 66, C: 66, E: 56, A: 64, S: 64 },
    milestones: [
      {
        id: 'sf_1',
        title: 'Idea Sketch',
        focusTrait: 'O',
        description: 'Brainstorming how to channel sunlight efficiently.',
      },
      {
        id: 'sf_2',
        title: 'Filter Build',
        focusTrait: 'C',
        description: 'Measuring layers and sealing the test chamber.',
      },
      {
        id: 'sf_3',
        title: 'Lab Trials',
        focusTrait: 'S',
        description: 'Running cloudy-water tests and fixing leaks calmly.',
      },
      {
        id: 'sf_4',
        title: 'Judge Demo',
        focusTrait: 'E',
        description: 'Explaining the science clearly to parents and judges.',
      },
    ],
    realLifeTakeaway:
      'No single person is maxed out on every OCEAN trait—great teams combine different peaks to cover each other’s blind spots!',
    candidatePoolIds: ['maya', 'devon', 'sofia', 'liam', 'zoe'],
  },
  {
    id: 'community_garden',
    index: 1,
    title: 'Community Garden Launch',
    category: 'Civic Action · 3-Person Squad',
    subtitle: 'Rally neighbors, plan raised beds, and host Planting Day.',
    description:
      'Outreach and volunteer harmony matter most here! Assign real-world Roles to boost specific OCEAN strengths.',
    slotCount: 3,
    targets: { O: 62, C: 68, E: 70, A: 72, S: 66 },
    unlocksTool: 'roles',
    unlockLabel: 'New Tool: Role Assignment',
    milestones: [
      {
        id: 'cg_1',
        title: 'Plot Layout',
        focusTrait: 'O',
        description: 'Designing accessible paths and pollinator corners.',
      },
      {
        id: 'cg_2',
        title: 'Neighbor Outreach',
        focusTrait: 'E',
        description: 'Inviting local families and signing up volunteers.',
      },
      {
        id: 'cg_3',
        title: 'Supply Schedule',
        focusTrait: 'C',
        description: 'Coordinating soil, tools, and watering shifts.',
      },
      {
        id: 'cg_4',
        title: 'Planting Day',
        focusTrait: 'A',
        description: 'Welcoming everyone and keeping volunteers smiling.',
      },
    ],
    realLifeTakeaway:
      'Giving teammates clear real-world roles (Planner, Outreach, Mediator) channels their natural strengths and prevents overlap.',
    candidatePoolIds: ['maya', 'devon', 'sofia', 'liam', 'zoe', 'chloe'],
  },
  {
    id: 'robotics_showcase',
    index: 2,
    title: 'Robotics Club Showcase',
    category: 'Engineering · 4-Person Squad',
    subtitle: 'Design, code, and debug an autonomous classroom rover.',
    description:
      'High precision and calm debugging under demo-day pressure. Use Milestone Check-Ins during the build to catch stress early!',
    slotCount: 4,
    targets: { O: 72, C: 76, E: 58, A: 66, S: 74 },
    unlocksTool: 'checkin',
    unlockLabel: 'New Tool: Team Check-In',
    milestones: [
      {
        id: 'rb_1',
        title: 'Sensor Concept',
        focusTrait: 'O',
        description: 'Designing an obstacle-avoiding rover chassis.',
      },
      {
        id: 'rb_2',
        title: 'Code & Wiring',
        focusTrait: 'C',
        description: 'Writing clean motor logic and checking batteries.',
      },
      {
        id: 'rb_3',
        title: 'Arena Stress Test',
        focusTrait: 'S',
        description: 'Debugging unexpected turns without panicking.',
      },
      {
        id: 'rb_4',
        title: 'Live Showcase',
        focusTrait: 'E',
        description: 'Narrating the rover run for the school assembly.',
      },
    ],
    realLifeTakeaway:
      'Quick 2-minute Team Check-Ins (stand-ups) help quiet makers share blockers before small bugs become big emergencies.',
    candidatePoolIds: ['maya', 'devon', 'sofia', 'liam', 'zoe', 'noah', 'marcus'],
  },
  {
    id: 'yearbook_media',
    index: 3,
    title: 'Yearbook & Media Studio',
    category: 'Editorial · 4-Person Squad',
    subtitle: 'Produce the school’s digital & print yearbook on a tight deadline.',
    description:
      'The ultimate all-around challenge: creative spreads, strict print deadlines, student interviews, and calm conflict coaching.',
    slotCount: 4,
    targets: { O: 70, C: 74, E: 70, A: 72, S: 72 },
    unlocksTool: 'playbook',
    unlockLabel: 'New Tool: Coaching Playbook',
    milestones: [
      {
        id: 'yb_1',
        title: 'Theme & Art',
        focusTrait: 'O',
        description: 'Crafting a memorable visual theme for the whole school.',
      },
      {
        id: 'yb_2',
        title: 'Campus Interviews',
        focusTrait: 'E',
        description: 'Gathering quotes and photos from every club.',
      },
      {
        id: 'yb_3',
        title: 'Proof & Print Lock',
        focusTrait: 'C',
        description: 'Verifying every student name and layout margin.',
      },
      {
        id: 'yb_4',
        title: 'Launch Assembly',
        focusTrait: 'A',
        description: 'Celebrating contributors and handing out copies.',
      },
    ],
    realLifeTakeaway:
      'Understanding OCEAN traits lets you coach through clashes with empathy—turning different working styles into a superpower!',
    candidatePoolIds: ['maya', 'devon', 'sofia', 'liam', 'zoe', 'noah', 'chloe', 'marcus'],
  },
];

export const FRICTION_EVENTS: FrictionEvent[] = [
  {
    id: 'brainstorm_vs_checklist',
    title: 'Scope Creep Clash!',
    category: 'Openness vs. Conscientiousness',
    triggerHint: 'O_vs_C',
    story: ([a, b]) =>
      `${a} wants to redesign the whole layout with a cool new idea right before the deadline, while ${b} is frustrated because the checklist was almost finished.`,
    choices: [
      {
        id: 'timebox_idea',
        label: 'Time-box a 15-minute mini-test for the new idea, keeping the finished version as backup.',
        traitTag: 'Balances O + C',
        outcome: 'great',
        moraleDelta: 14,
        qualityDelta: 12,
        explanation:
          'Smart mediation! Time-boxing honors curiosity (Openness) while protecting the deadline and backup plan (Conscientiousness).',
      },
      {
        id: 'vote_quickly',
        label: 'Hold a quick majority vote and move on immediately.',
        traitTag: 'Fast Decision',
        outcome: 'okay',
        moraleDelta: 4,
        qualityDelta: 5,
        explanation:
          'Voting keeps the schedule moving, though the outvoted teammate may still feel unheard unless you explain the trade-off.',
      },
      {
        id: 'ban_changes',
        label: 'Tell them to stop brainstorming and stick strictly to the original sheet.',
        traitTag: 'Rigid Control',
        outcome: 'poor',
        moraleDelta: -10,
        qualityDelta: 2,
        explanation:
          'Shutting down ideas abruptly lowers energy. Next time, park great late ideas in a "Version 2" list so everyone feels respected.',
      },
    ],
  },
  {
    id: 'quiet_voice_drowned',
    title: 'Unheard Teammate',
    category: 'Extraversion Gap',
    triggerHint: 'E_imbalance',
    story: ([a, b]) =>
      `During a lively huddle, ${a} shares five rapid-fire ideas in a row. ${b} has noticed a critical flaw in the plan, but stays quiet because they can’t get a word in.`,
    choices: [
      {
        id: 'round_robin',
        label: 'Pause for a 1-minute "silent sticky-note" round so everyone shares one thought uninterrupted.',
        traitTag: 'Includes Low-E',
        outcome: 'great',
        moraleDelta: 15,
        qualityDelta: 13,
        explanation:
          'Awesome facilitation! Quiet thinkers (lower Extraversion) often spot hidden flaws—structured turns let their insights shine.',
      },
      {
        id: 'ask_after',
        label: 'Let the huddle finish, then ask them privately for feedback later.',
        traitTag: '1-on-1 Check',
        outcome: 'okay',
        moraleDelta: 6,
        qualityDelta: 5,
        explanation:
          'Private follow-ups help, though inviting quieter voices into the group discussion builds stronger team trust.',
      },
      {
        id: 'keep_momentum',
        label: 'Keep the energetic momentum going—if someone has an issue, they can speak up.',
        traitTag: 'Unbalanced Floor',
        outcome: 'poor',
        moraleDelta: -12,
        qualityDelta: -6,
        explanation:
          'In fast meetings, quieter teammates rarely interrupt. Great leaders actively create space for every voice.',
      },
    ],
  },
  {
    id: 'crunch_time_stress',
    title: 'Deadline Jitters!',
    category: 'Emotional Stability Check',
    triggerHint: 'low_S',
    story: ([a, b]) =>
      `A key part just broke during testing! ${a} starts worrying that the whole project will fail, while ${b} tries to push forward without pausing.`,
    choices: [
      {
        id: 'calm_triage',
        label: 'Take a 2-minute breather, acknowledge the stress, and split the fix into two tiny 5-minute steps.',
        traitTag: 'Builds Stability',
        outcome: 'great',
        moraleDelta: 16,
        qualityDelta: 10,
        explanation:
          'Textbook emotional coaching! Validating feelings first and shrinking a scary problem into small steps restores calm focus.',
      },
      {
        id: 'swap_tasks',
        label: 'Quietly hand the broken piece to someone else so they don’t have to worry.',
        traitTag: 'Short-Term Relief',
        outcome: 'okay',
        moraleDelta: 5,
        qualityDelta: 4,
        explanation:
          'Swapping tasks eases immediate pressure, but working through a small recovery step together builds lasting confidence.',
      },
      {
        id: 'say_dont_worry',
        label: 'Tell them to "just relax and stop stressing" so the team doesn’t lose time.',
        traitTag: 'Dismissive',
        outcome: 'poor',
        moraleDelta: -11,
        qualityDelta: -4,
        explanation:
          'Telling a stressed teammate to "just relax" usually backfires. Practical micro-steps work much better!',
      },
    ],
  },
  {
    id: 'blunt_feedback_clash',
    title: 'Blunt Critique Friction',
    category: 'Agreeableness Balance',
    triggerHint: 'low_A',
    story: ([a, b]) =>
      `${a} points out directly that the presentation slides look "cluttered and confusing." ${b}, who spent hours designing them, feels stung and pulls back.`,
    choices: [
      {
        id: 'reframe_feedback',
        label: 'Guide a "Glow & Grow" review: name one part that works well, then co-edit the confusing slide together.',
        traitTag: 'Empathy + Honesty',
        outcome: 'great',
        moraleDelta: 15,
        qualityDelta: 12,
        explanation:
          'Great bridge-building! You kept the honest improvement (low-A strength) while framing it with kindness (high-A empathy).',
      },
      {
        id: 'soften_changes',
        label: 'Keep the slides mostly as-is so nobody’s feelings get hurt.',
        traitTag: 'Avoids Conflict',
        outcome: 'okay',
        moraleDelta: 6,
        qualityDelta: -2,
        explanation:
          'Harmony matters, but skipping helpful fixes lowers project quality. Kind honesty beats silent avoidance!',
      },
      {
        id: 'side_with_critic',
        label: 'Agree that feelings don’t matter as much as getting a top score.',
        traitTag: 'Harsh Tone',
        outcome: 'poor',
        moraleDelta: -13,
        qualityDelta: 2,
        explanation:
          'Teammates who feel disrespected disengage quickly. Constructive framing gets both high quality AND high morale.',
      },
    ],
  },
  {
    id: 'solo_silo_update',
    title: 'Silent Progress Gap',
    category: 'Communication Sync',
    triggerHint: 'general',
    story: ([a, b]) =>
      `${a} went deep into solo work for an hour and built a great component—but ${b} didn’t know what changed, so their two halves don’t quite fit together yet.`,
    choices: [
      {
        id: 'mini_standup',
        label: 'Run a 3-minute "Show & Align" huddle so both teammates sketch how their pieces connect.',
        traitTag: 'Workflow Sync',
        outcome: 'great',
        moraleDelta: 13,
        qualityDelta: 12,
        explanation:
          'Real-world teams use quick "stand-up" check-ins to respect deep solo focus while keeping everyone’s pieces compatible!',
      },
      {
        id: 'patch_adapter',
        label: 'Have one teammate quickly patch the gap alone to save meeting time.',
        traitTag: 'Quick Patch',
        outcome: 'okay',
        moraleDelta: 3,
        qualityDelta: 5,
        explanation:
          'Patching works in a pinch, though syncing up early prevents double work later.',
      },
      {
        id: 'redo_together',
        label: 'Ask them to start over from scratch and stay glued together the whole time.',
        traitTag: 'Over-Correcting',
        outcome: 'poor',
        moraleDelta: -9,
        qualityDelta: -4,
        explanation:
          'Independent work is valuable! Short alignment check-ins beat micromanaging every minute.',
      },
    ],
  },
];

export const CONCEPT_EXPLAINERS: Record<string, ConceptExplainer> = {
  blindspots: {
    id: 'blindspots',
    badge: 'Psychology Insight',
    title: 'Covering Blind Spots Together',
    body: 'Every person has natural peaks AND blind spots on the Big Five (OCEAN) spectrum. Notice how pairing a high-Openness brainstormer with a high-Conscientiousness planner lifts the whole team’s radar into the green target zone!',
    realWorldLink:
      'Real-World Skill: Instead of wishing everyone worked the same way, great team builders match complementary strengths.',
  },
  roles: {
    id: 'roles',
    badge: 'Workflow Tool Unlocked',
    title: 'Real-World Role Assignment',
    body: 'You can now assign a specific Role to each slotted teammate! Tap the role pill on any filled squad slot to designate a Creative Lead, Project Planner, Outreach Lead, or Team Mediator for a +8 trait boost.',
    realWorldLink:
      'Real-World Skill: Clear roles prevent teammates from stepping on each other’s toes and help quieter members own their domain.',
  },
  friction: {
    id: 'friction',
    badge: 'Team Dynamics',
    title: 'Team Friction Events',
    body: 'Even balanced squads experience friction when different personality styles collide under deadline pressure. Friction isn’t failure—it’s a chance to practice guided mediation!',
    realWorldLink:
      'Real-World Skill: Naming the difference in working styles turns personal arguments into solvable teamwork puzzles.',
  },
  checkin: {
    id: 'checkin',
    badge: 'Workflow Tool Unlocked',
    title: 'Milestone Team Check-In',
    body: 'During a project run, you now have a "Team Check-In" button! Triggering a quick stand-up boosts Morale and Quality when you see your squad working through a tough milestone.',
    realWorldLink:
      'Real-World Skill: Engineers, designers, and student clubs use 2-minute stand-ups to spot roadblocks early.',
  },
  playbook: {
    id: 'playbook',
    badge: 'Workflow Tool Unlocked',
    title: 'Conflict Coaching Playbook',
    body: 'Your Mediation screen now displays OCEAN trait tags on every coaching option, helping you connect real-life communication habits directly to the Big Five traits.',
    realWorldLink:
      'Real-World Skill: Recognizing which trait is driving a reaction helps you choose the most empathetic response.',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome_radar',
    title: '1. Meet the OCEAN Radar',
    body: 'This 5-axis pentagon measures the scientific Big Five traits: Openness, Conscientiousness, Extraversion, Agreeableness, and Emotional Stability. Tap any glowing trait badge on the chart to read its plain-language meaning—or click Next!',
    highlightSelector: '.radar-stage',
    actionHint: 'Tap a trait badge (O, C, E, A, S) or click Next',
  },
  {
    id: 'add_first',
    title: '2. Draft Your First Teammate',
    body: 'Drag any student card into an empty Squad Slot (or just tap a card to assign them!). Watch how their personal OCEAN shape blooms onto the radar chart.',
    highlightSelector: '.roster-panel',
    actionHint: 'Drag or tap a candidate card to fill Slot 1',
    requiresAction: 'slot_first',
  },
  {
    id: 'hit_targets',
    title: '3. Reach the Green Target Zone',
    body: 'The dashed emerald pentagon shows what the Science Fair needs. Fill all 3 Squad Slots with complementary personalities until all 5 OCEAN targets light up!',
    highlightSelector: '.slots-bar',
    actionHint: 'Fill all 3 slots and cover all 5 target traits',
    requiresAction: 'meet_targets',
  },
  {
    id: 'launch_now',
    title: '4. Launch Your Project!',
    body: 'Awesome squad balance! Click "Launch Project" to watch your team tackle real milestones—and be ready to coach them if a teamwork clash pops up.',
    highlightSelector: '#btn-launch',
    actionHint: 'Click Launch Project to begin!',
    requiresAction: 'launch',
  },
];
