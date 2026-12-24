import { BrainBoost, ConceptEntry, ConceptId, StageDefinition } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  chunking: {
    id: 'chunking',
    badge: 'Memory Science • Chunking',
    badgeStyle: 'cyan',
    title: 'Grouping Data Into Chunks',
    body: 'Your brain struggles to hold 16 separate digits at once, but grouping them into small, meaningful bundles—called chunks—lets you remember way more with less effort!',
    realLifeTip:
      'Phone numbers work the same way: 555-019-4826 is 3 easy chunks instead of 10 loose digits.',
  },
  working_memory: {
    id: 'working_memory',
    badge: 'Memory Science • 7±2 Limit',
    badgeStyle: 'amber',
    title: 'Short-Term Buffer Limit (7±2)',
    body: 'Short-term working memory can only hold about 7 items (give or take 2) at a time. When unbundled tokens pile up past the limit, older items spill out and get forgotten!',
    realLifeTip:
      'When studying, pause every few facts to group them into notes instead of cramming 15 things at once.',
  },
  forgetting_curve: {
    id: 'forgetting_curve',
    badge: 'Memory Science • Spaced Review',
    badgeStyle: 'cyan',
    title: 'Beating the Forgetting Curve',
    body: 'Psychologist Hermann Ebbinghaus discovered that new memories fade quickly unless you review them. Tap any Long-Term Vault card when its curve dips to refresh it—each review makes the memory fade slower!',
    realLifeTip:
      'Reviewing flashcards for 5 minutes today, tomorrow, and next week beats cramming for 2 hours right before a test.',
  },
  static_bursts: {
    id: 'static_bursts',
    badge: 'Lab Hazard • Static Bursts',
    badgeStyle: 'magenta',
    title: 'Distractions & Static Bursts',
    body: 'Sudden interruptions scramble information before you can encode it. Watch for pulsing red edge warnings on the conveyor—tap the glowing Shield Emitter (or press SPACE) to block static before it scrambles loose tokens!',
    realLifeTip:
      'Silencing phone notifications during homework acts just like a real-life static shield for your focus.',
  },
  attention_filter: {
    id: 'attention_filter',
    badge: 'Sensory Register • Filtering',
    badgeStyle: 'amber',
    title: 'Using Your Attention Filter',
    body: 'Your senses take in sights and sounds every second, including junk noise. Red-tinted static tokens (#@!) waste precious buffer slots—tap them to zap them away before they enter working memory!',
    realLifeTip:
      'Skimming headings and highlighting key terms helps your attention filter ignore filler details.',
  },
};

export const STAGES: StageDefinition[] = [
  {
    stageNumber: 1,
    title: 'Phone & PIN Chunking',
    realWorldContext: 'Everyday Life Skill: Turning 16 loose digits into 4 easy number chunks',
    conveyorSpeed: 74,
    spawnInterval: 1.55,
    enableStaticBursts: false,
    staticInterval: 18,
    enableDistractors: false,
    distractorChance: 0,
    decayRateMultiplier: 0.72,
    chunks: [
      {
        id: 'phone_area',
        tokens: ['5', '5', '5'],
        label: '555',
        story: '555 • Local Area Code',
        color: 0x00e5ff,
        hexColor: '#00e5ff',
      },
      {
        id: 'phone_mid',
        tokens: ['0', '1', '9'],
        label: '019',
        story: '019 • Prefix Exchange',
        color: 0xffb800,
        hexColor: '#ffb800',
      },
      {
        id: 'phone_end',
        tokens: ['4', '8', '2', '6'],
        label: '4826',
        story: '4826 • Home Line PIN',
        color: 0x22e58a,
        hexColor: '#22e58a',
      },
      {
        id: 'year_now',
        tokens: ['2', '0', '2', '6'],
        label: '2026',
        story: '2026 • Current Lab Year',
        color: 0xff5fd2,
        hexColor: '#ff5fd2',
      },
    ],
  },
  {
    stageNumber: 2,
    title: 'History Timeline',
    realWorldContext: 'Social Studies: Anchoring 16 digits to famous milestone years',
    conveyorSpeed: 84,
    spawnInterval: 1.4,
    enableStaticBursts: true,
    staticInterval: 14,
    enableDistractors: false,
    distractorChance: 0,
    decayRateMultiplier: 0.9,
    chunks: [
      {
        id: 'hist_1776',
        tokens: ['1', '7', '7', '6'],
        label: '1776',
        story: '1776 • Declaration Signed',
        color: 0x00e5ff,
        hexColor: '#00e5ff',
      },
      {
        id: 'hist_1969',
        tokens: ['1', '9', '6', '9'],
        label: '1969',
        story: '1969 • First Moon Landing',
        color: 0xffb800,
        hexColor: '#ffb800',
      },
      {
        id: 'hist_2001',
        tokens: ['2', '0', '0', '1'],
        label: '2001',
        story: '2001 • Space Station Era',
        color: 0x22e58a,
        hexColor: '#22e58a',
      },
      {
        id: 'hist_2026',
        tokens: ['2', '0', '2', '6'],
        label: '2026',
        story: '2026 • Next-Gen Mars Mission',
        color: 0xff5fd2,
        hexColor: '#ff5fd2',
      },
    ],
  },
  {
    stageNumber: 3,
    title: 'Science Lab Formulas',
    realWorldContext: 'STEM Study: Chunking atoms and molecules into vivid science concepts',
    conveyorSpeed: 92,
    spawnInterval: 1.32,
    enableStaticBursts: true,
    staticInterval: 12.5,
    enableDistractors: false,
    distractorChance: 0,
    decayRateMultiplier: 1.05,
    chunks: [
      {
        id: 'sci_h2o',
        tokens: ['H', '2', 'O'],
        label: 'H2O',
        story: 'H2O • Liquid Water Molecule',
        color: 0x00e5ff,
        hexColor: '#00e5ff',
      },
      {
        id: 'sci_co2',
        tokens: ['C', 'O', '2'],
        label: 'CO2',
        story: 'CO2 • Plants Breathe It In',
        color: 0x22e58a,
        hexColor: '#22e58a',
      },
      {
        id: 'sci_dna',
        tokens: ['D', 'N', 'A'],
        label: 'DNA',
        story: 'DNA • Genetic Blueprint',
        color: 0xff5fd2,
        hexColor: '#ff5fd2',
      },
      {
        id: 'sci_atp',
        tokens: ['A', 'T', 'P'],
        label: 'ATP',
        story: 'ATP • Cellular Energy Fuel',
        color: 0xffb800,
        hexColor: '#ffb800',
      },
    ],
  },
  {
    stageNumber: 4,
    title: 'Vocabulary Root Builder',
    realWorldContext: 'Language Arts: Filtering distractions while chunking Greek & Latin roots',
    conveyorSpeed: 100,
    spawnInterval: 1.22,
    enableStaticBursts: true,
    staticInterval: 11.5,
    enableDistractors: true,
    distractorChance: 0.2,
    decayRateMultiplier: 1.15,
    chunks: [
      {
        id: 'voc_bio',
        tokens: ['B', 'I', 'O'],
        label: 'BIO',
        story: 'BIO • Means "Life" (Biology)',
        color: 0x22e58a,
        hexColor: '#22e58a',
      },
      {
        id: 'voc_geo',
        tokens: ['G', 'E', 'O'],
        label: 'GEO',
        story: 'GEO • Means "Earth" (Geology)',
        color: 0xffb800,
        hexColor: '#ffb800',
      },
      {
        id: 'voc_ast',
        tokens: ['A', 'S', 'T', 'R'],
        label: 'ASTR',
        story: 'ASTR • Means "Star" (Astronomy)',
        color: 0x00e5ff,
        hexColor: '#00e5ff',
      },
      {
        id: 'voc_eco',
        tokens: ['E', 'C', 'O'],
        label: 'ECO',
        story: 'ECO • Means "Habitat" (Ecology)',
        color: 0xff5fd2,
        hexColor: '#ff5fd2',
      },
    ],
  },
  {
    stageNumber: 5,
    title: 'Master Study Pipeline',
    realWorldContext: 'Full Workflow: Combining dates, formulas & spaced retrieval under pressure',
    conveyorSpeed: 110,
    spawnInterval: 1.12,
    enableStaticBursts: true,
    staticInterval: 10.5,
    enableDistractors: true,
    distractorChance: 0.24,
    decayRateMultiplier: 1.25,
    chunks: [
      {
        id: 'mas_1969',
        tokens: ['1', '9', '6', '9'],
        label: '1969',
        story: '1969 • Apollo Moon Landing',
        color: 0x00e5ff,
        hexColor: '#00e5ff',
      },
      {
        id: 'mas_atom',
        tokens: ['A', 'T', 'O', 'M'],
        label: 'ATOM',
        story: 'ATOM • Building Block of Matter',
        color: 0xffb800,
        hexColor: '#ffb800',
      },
      {
        id: 'mas_cell',
        tokens: ['C', 'E', 'L', 'L'],
        label: 'CELL',
        story: 'CELL • Basic Unit of Life',
        color: 0x22e58a,
        hexColor: '#22e58a',
      },
      {
        id: 'mas_2026',
        tokens: ['2', '0', '2', '6'],
        label: '2026',
        story: '2026 • Future Lab Milestone',
        color: 0xff5fd2,
        hexColor: '#ff5fd2',
      },
    ],
  },
];

export const BRAIN_BOOSTS: BrainBoost[] = [
  {
    id: 'buffer_plus',
    tag: 'Working Memory',
    name: 'Expanded Buffer (+2)',
    description: 'Raises your Short-Term Buffer capacity by +2 slots (toward the top of 7±2).',
    apply: (m) => {
      m.bufferCapacity = Math.min(11, m.bufferCapacity + 2);
    },
  },
  {
    id: 'mnemonic_anchor',
    tag: 'Long-Term Memory',
    name: 'Mnemonic Stories (-28% Decay)',
    description: 'Links chunks to vivid mental images so your Ebbinghaus forgetting curve slows down.',
    apply: (m) => {
      m.decayMultiplier *= 0.72;
    },
  },
  {
    id: 'calm_conveyor',
    tag: 'Pacing Control',
    name: 'Focus Pace (-18% Belt Speed)',
    description: 'Slows the sensory conveyor belt so you have extra time to sort and bundle tokens.',
    apply: (m) => {
      m.conveyorSlowFactor *= 0.82;
    },
  },
  {
    id: 'static_dampener',
    tag: 'Distraction Defense',
    name: 'Static Dampener (+1.5s Alert)',
    description: 'Extends red edge warning time before Static Bursts strike the conveyor.',
    apply: (m) => {
      m.staticWarningBonus += 1.5;
    },
  },
  {
    id: 'auto_filter',
    tag: 'Attention Filter',
    name: 'Smart Noise Filter',
    description: 'Automatically zaps distractor (#@!) tokens halfway down the belt for bonus points.',
    apply: (m) => {
      m.autoFilterDistractors = true;
    },
  },
  {
    id: 'deep_encode',
    tag: 'Mastery Bonus',
    name: 'Deep Encoding (+25% Score)',
    description: 'Earns 25% more points on every chunk encoded and spaced review completed.',
    apply: (m) => {
      m.scoreMultiplier *= 1.25;
    },
  },
];

export function getStageForNumber(stageNum: number): StageDefinition {
  const idx = (stageNum - 1) % STAGES.length;
  const base = STAGES[idx];
  const loop = Math.floor((stageNum - 1) / STAGES.length);
  if (loop === 0) return base;
  return {
    ...base,
    stageNumber: stageNum,
    title: `${base.title} (Cycle ${loop + 1})`,
    conveyorSpeed: base.conveyorSpeed + loop * 14,
    spawnInterval: Math.max(0.85, base.spawnInterval - loop * 0.1),
    enableStaticBursts: true,
    staticInterval: Math.max(8, base.staticInterval - loop * 1.2),
    enableDistractors: true,
    distractorChance: Math.min(0.32, base.distractorChance + 0.08 * loop),
    decayRateMultiplier: base.decayRateMultiplier + loop * 0.15,
  };
}
