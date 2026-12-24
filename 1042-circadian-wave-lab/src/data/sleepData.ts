import {
  CaseDefinition,
  GlossaryEntry,
  InterventionConfig,
  TutorialStep,
} from '../types';

export const INTERVENTIONS: Record<string, InterventionConfig> = {
  caffeine: {
    id: 'caffeine',
    name: 'Caffeine Cutoff',
    subtitle: 'Adenosine & Deep N3',
    steps: [
      { value: 0, shortLabel: '8 PM', detail: 'Blocks deep N3 delta waves all night' },
      { value: 1, shortLabel: '5 PM', detail: 'Half-life still weakens early N3' },
      { value: 2, shortLabel: '2 PM', detail: 'Cleared before bedtime for strong N3' },
      { value: 3, shortLabel: 'Noon', detail: 'Optimal adenosine pressure for N3' },
    ],
  },
  screens: {
    id: 'screens',
    name: 'Screen Wind-Down',
    subtitle: 'Melatonin & Late REM',
    steps: [
      { value: 0, shortLabel: 'In Bed', detail: 'Blue light delays melatonin & clips REM' },
      { value: 1, shortLabel: '20m Off', detail: 'Still delays sleep onset slightly' },
      { value: 2, shortLabel: '60m Off', detail: 'Healthy melatonin rise before bed' },
      { value: 3, shortLabel: '90m Dim', detail: 'Full circadian alignment & rich REM' },
    ],
  },
  bedtime: {
    id: 'bedtime',
    name: 'Bedtime Anchor',
    subtitle: 'Circadian Consistency',
    steps: [
      { value: 0, shortLabel: '+2.5h Shift', detail: 'Social jetlag fragments cycles' },
      { value: 1, shortLabel: '+1.5h Shift', detail: 'Late-night REM still shortened' },
      { value: 2, shortLabel: '+30m Drift', detail: 'Mostly steady internal clock' },
      { value: 3, shortLabel: 'Steady', detail: 'Locked 90-min cycle rhythm' },
    ],
  },
  winddown: {
    id: 'winddown',
    name: 'Stress Buffer',
    subtitle: 'Cortisol & Continuity',
    steps: [
      { value: 0, shortLabel: 'Cramming', detail: 'High stress sparks 2 AM wake-ups' },
      { value: 1, shortLabel: 'Audio', detail: 'Mildly calms racing thoughts' },
      { value: 2, shortLabel: 'Stretch', detail: 'Lowers heart rate before sleep' },
      { value: 3, shortLabel: 'Journal', detail: 'Offloads worries for smooth cycles' },
    ],
  },
  climate: {
    id: 'climate',
    name: 'Room Climate',
    subtitle: 'Core Cooling & Delta',
    steps: [
      { value: 0, shortLabel: '76°F', detail: 'Too warm for deep slow-wave sleep' },
      { value: 1, shortLabel: '72°F', detail: 'Causes restless light-sleep shifts' },
      { value: 2, shortLabel: '68°F', detail: 'Comfortable thermal drop for N3' },
      { value: 3, shortLabel: '66°F', detail: 'Ideal cool bedroom for deep delta' },
    ],
  },
};

export const CASES: CaseDefinition[] = [
  {
    id: 1,
    code: 'CASE 1/4',
    patientName: 'Alex (10th Grader)',
    roleLabel: 'Alex · Late Caffeine',
    shortTitle: 'Late-Night Cramming & Caffeine',
    story:
      'Alex drank an iced coffee at 8:00 PM to study for a math test, then scrolled on a bright phone in bed until midnight.',
    symptomNote:
      'EEG Alert: Early N3 Deep Delta waves are flattened by caffeine, and late-night REM is clipped.',
    unlockedTools: ['caffeine', 'screens'],
    initialInterventions: {
      caffeine: 0,
      screens: 0,
      bedtime: 3,
      winddown: 3,
      climate: 3,
    },
    targets: {
      restorativity: 80,
      memory: 78,
      emotion: 75,
    },
    introConcept: {
      tag: 'NEW LAB CONCEPT · SLEEP ARCHITECTURE',
      title: 'The 90-Minute Sleep Wave',
      summary:
        'Each night, your brain surfs 4 to 5 cycles of ~90 minutes. Early cycles are rich in deep N3 Delta sleep (body & memory repair), while late cycles expand into vivid REM dreaming (emotional reset).',
      bullets: [
        'N1/N2 (Cyan): Light sleep with quick "sleep spindles" that sort daytime facts.',
        'N3 Deep Delta (Violet): Slow, towering brainwaves that physically restore the body and lock in school lessons.',
        'REM Dreaming (Amber): Replays tough problems and gently strips painful stress from difficult memories.',
      ],
      callout:
        'Lab Clue: Caffeine stays in the brain for 6–8 hours, blocking sleep pressure (adenosine) and flattening early N3 waves.',
      calloutTone: 'violet',
    },
    successTakeaway:
      'Moving caffeine to early afternoon and dimming screens an hour before bed restored Alex’s towering N3 Delta waves and full late-night REM cycles—making math recall sharper the next morning!',
  },
  {
    id: 2,
    code: 'CASE 2/4',
    patientName: 'Maya (8th Grader)',
    roleLabel: 'Maya · Screen Glare',
    shortTitle: 'Midnight Screen Glare & Clipped REM',
    story:
      'Maya plays tablet games under the covers until 11:30 PM, then wakes at 6:30 AM for school. She feels irritable and foggy in first-period class.',
    symptomNote:
      'EEG Alert: Blue-light glare delays melatonin and pushes sleep late—clipping Cycles 4 & 5 where most REM dreaming happens.',
    unlockedTools: ['caffeine', 'screens', 'bedtime'],
    initialInterventions: {
      caffeine: 2,
      screens: 0,
      bedtime: 1,
      winddown: 3,
      climate: 3,
    },
    targets: {
      restorativity: 82,
      memory: 80,
      emotion: 82,
    },
    introConcept: {
      tag: 'TOOL UNLOCKED · BEDTIME ANCHOR',
      title: 'Melatonin & Late-Night REM Clipping',
      summary:
        'Bright blue light from phones and tablets tricks the brain’s circadian clock into thinking it is still daytime, delaying the sleep hormone melatonin.',
      bullets: [
        'When bedtime gets pushed late but the school alarm stays fixed, you lose the final 90-minute cycle.',
        'Because REM periods grow longest in the last 2 hours of sleep, losing 1.5 hours of sleep can cut 40–50% of your REM emotional reset!',
        'New Tool — Bedtime Anchor: Keeping bedtime steady locks your internal circadian rhythm in sync.',
      ],
      callout:
        'Goal for Maya: Restore her Emotional Reset to 82%+ by dimming screens early and anchoring her bedtime.',
      calloutTone: 'amber',
    },
    successTakeaway:
      'Powering down screens 60–90 minutes before bed let melatonin rise naturally, preserving Maya’s rich late-morning REM cycles so she wakes up emotionally steady and focused.',
  },
  {
    id: 3,
    code: 'CASE 3/4',
    patientName: 'Jordan (11th Grade Athlete)',
    roleLabel: 'Jordan · Social Jetlag',
    shortTitle: 'Weekend Social Jetlag & Stress',
    story:
      'Jordan stays up 2.5 hours later on weekends, grabs an afternoon energy drink, and crams homework right before bed—waking up anxious at 2:30 AM.',
    symptomNote:
      'EEG Alert: Irregular bedtimes create "Social Jetlag" while late stress triggers cortisol wake-ups mid-night.',
    unlockedTools: ['caffeine', 'screens', 'bedtime', 'winddown'],
    initialInterventions: {
      caffeine: 1,
      screens: 1,
      bedtime: 0,
      winddown: 0,
      climate: 3,
    },
    targets: {
      restorativity: 85,
      memory: 84,
      emotion: 82,
    },
    introConcept: {
      tag: 'TOOL UNLOCKED · STRESS BUFFER',
      title: 'Social Jetlag & Midnight Cortisol',
      summary:
        'Shifting bedtime by 2+ hours on weekends feels like flying across two time zones every Friday and flying back Sunday night—scientists call this Social Jetlag.',
      bullets: [
        'Cramming or worrying in bed keeps stress hormone cortisol high, causing sudden wake spikes around 2:00–3:00 AM.',
        'New Tool — Stress Buffer: A 10-minute wind-down (light stretching or writing tomorrow’s to-do list in a journal) signals safety to the nervous system.',
      ],
      callout:
        'Goal for Jordan: Calm midnight wake spikes and smooth all 5 sleep cycles to reach 85% Restorativity.',
      calloutTone: 'cyan',
    },
    successTakeaway:
      'A consistent bedtime anchor plus a 10-minute pre-sleep journal buffer eliminated Jordan’s 2:30 AM wake-ups and restored deep athletic recovery.',
  },
  {
    id: 4,
    code: 'CASE 4/4',
    patientName: 'The Park Family (Parent & Teen)',
    roleLabel: 'Park Family · Full Lab',
    shortTitle: 'Exam Week Overload (Full Lab)',
    story:
      'During finals week, both parent and teen are juggling warm stuffy bedrooms, late caffeinated tea, screens in bed, shifting bedtimes, and racing thoughts.',
    symptomNote:
      'EEG Alert: Multiple disruptors are flattening N3 Delta, fragmenting N2, and clipping late-night REM.',
    unlockedTools: ['caffeine', 'screens', 'bedtime', 'winddown', 'climate'],
    initialInterventions: {
      caffeine: 0,
      screens: 0,
      bedtime: 1,
      winddown: 0,
      climate: 0,
    },
    targets: {
      restorativity: 90,
      memory: 88,
      emotion: 88,
    },
    introConcept: {
      tag: 'FINAL TOOL UNLOCKED · ROOM CLIMATE',
      title: 'Thermoregulation & Full Sleep Architecture',
      summary:
        'Your core body temperature naturally drops by ~2°F to initiate deep N3 slow-wave sleep. A warm, stuffy bedroom fights that cooling signal.',
      bullets: [
        'New Tool — Room Climate: Keeping the bedroom cool (66°F–68°F) deepens N3 Delta waves and prevents restless awakenings.',
        'Real-World Workflow: Combine all 5 evidence-based sleep hygiene levers to achieve Master Researcher restoration (90%+).',
      ],
      callout:
        'Final Challenge: Balance all 5 habits to bring the Park Family to 90%+ Restorativity, 88%+ Memory, and 88%+ Emotion Reset!',
      calloutTone: 'violet',
    },
    successTakeaway:
      'Outstanding research! By aligning caffeine timing, dim-light wind-down, steady bedtime, stress buffering, and a cool room, you unlocked optimal 90-minute sleep architecture.',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 0,
    title: '1. Meet the 90-Minute Hypnogram',
    body: 'This glowing wave maps an 8-hour night of sleep across five 90-minute cycles. The dashed line is healthy target sleep; the solid glowing curve is Alex’s real night.',
  },
  {
    id: 1,
    title: '2. Read the 3 Brainwave Stages',
    body: 'Watch the pulsing ring & live EEG trace on the right: Cyan is N1/N2 Light Sleep, Violet is N3 Deep Delta (body & memory repair), and Amber is REM Dreaming (emotional reset).',
  },
  {
    id: 2,
    title: '3. Spot the Sleep Disruptors',
    body: 'See the glowing warning tags on the graph? Alex’s 8 PM coffee flattened early N3 Deep Sleep, and screens in bed clipped late-night REM.',
  },
  {
    id: 3,
    title: '4. Apply Your First Fix!',
    body: 'Tap "2 PM" or "Noon" on the Caffeine Cutoff card below and watch Alex’s violet N3 Deep Delta waves bloom back! Then adjust Screens and click Verify Night.',
    highlightTool: 'caffeine',
    requireAction: 'caffeine_fix',
  },
];

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Hypnogram',
    tag: 'Chart',
    definition:
      'A timeline map of a night’s sleep showing how the brain cycles up and down between Awake, REM, Light Sleep (N1/N2), and Deep Sleep (N3).',
  },
  {
    term: 'EEG (Electroencephalogram)',
    tag: 'Lab Tool',
    definition:
      'Gentle sensors placed on the scalp that record tiny electrical brainwaves so researchers can see which sleep stage the brain is in.',
  },
  {
    term: '90-Minute Sleep Cycle',
    tag: 'Rhythm',
    definition:
      'One complete lap through light sleep, deep sleep, and REM dreaming. Healthy teens and adults usually complete 4 to 5 cycles per night.',
  },
  {
    term: 'N1 / N2 (Light Sleep)',
    tag: 'Cyan Wave',
    definition:
      'The gateway stages of sleep. In N2, quick bursts called "sleep spindles" help transfer short-term memories into long-term storage.',
  },
  {
    term: 'N3 (Deep Slow-Wave Delta)',
    tag: 'Violet Wave',
    definition:
      'The deepest, most physically restorative stage. Slow, tall Delta waves repair muscles, boost immunity, and cement facts learned at school.',
  },
  {
    term: 'REM (Rapid Eye Movement)',
    tag: 'Amber Wave',
    definition:
      'Vivid dreaming sleep! The brain replays daytime problem-solving and gently strips painful emotional charge from stressful memories.',
  },
  {
    term: 'Circadian Rhythm',
    tag: 'Body Clock',
    definition:
      'Your body’s built-in 24-hour internal clock, guided by morning sunlight and evening darkness, that tells you when to feel alert or sleepy.',
  },
  {
    term: 'Sleep Architecture',
    tag: 'Structure',
    definition:
      'The overall balance and timing of all your sleep stages across the night—more N3 early in the night, more REM toward morning.',
  },
  {
    term: 'Adenosine & Caffeine',
    tag: 'Chemistry',
    definition:
      'Adenosine builds up while you are awake to create healthy "sleep pressure." Caffeine temporarily blocks its receptors, masking tiredness and weakening deep N3.',
  },
  {
    term: 'Melatonin & Blue Light',
    tag: 'Hormone',
    definition:
      'Melatonin is the hormone of darkness that signals bedtime. Bright blue light from phones and tablets suppresses melatonin and shifts sleep later.',
  },
  {
    term: 'Social Jetlag',
    tag: 'Habit',
    definition:
      'Staying up much later on weekends than school/work nights, which confuses your circadian clock like flying across time zones every week.',
  },
  {
    term: 'Memory Consolidation',
    tag: 'Brain Benefit',
    definition:
      'How the sleeping brain replays, organizes, and strengthens new skills and study material from the day so you remember them tomorrow.',
  },
];
