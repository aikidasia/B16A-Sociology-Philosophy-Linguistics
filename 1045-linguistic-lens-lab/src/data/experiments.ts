import type {
  BriefingSpec,
  CardinalDir,
  ColorCategoryId,
  ColorTrialSpec,
  CompassTrialSpec,
  LevelId,
  MythTrialSpec,
  TrialSpec,
} from '../types';

export interface ColorCategoryMeta {
  id: ColorCategoryId;
  label: string;
  sublabel: string;
  hex: string;
  colorInt: number;
  slot: 0 | 1 | 2 | 3;
}

export const COLOR_CATEGORIES: readonly ColorCategoryMeta[] = [
  {
    id: 'goluboy',
    label: 'SKY BLUE',
    sublabel: 'Goluboy',
    hex: '#57d4ff',
    colorInt: 0x57d4ff,
    slot: 0,
  },
  {
    id: 'siniy',
    label: 'DEEP BLUE',
    sublabel: 'Siniy',
    hex: '#1c4ed8',
    colorInt: 0x1c4ed8,
    slot: 1,
  },
  {
    id: 'emerald',
    label: 'EMERALD',
    sublabel: 'Green',
    hex: '#1fd689',
    colorInt: 0x1fd689,
    slot: 2,
  },
  {
    id: 'violet',
    label: 'VIOLET',
    sublabel: 'Purple',
    hex: '#9354ff',
    colorInt: 0x9354ff,
    slot: 3,
  },
] as const;

export const GLOSSARY_ENTRIES: ReadonlyArray<{ term: string; def: string }> = [
  {
    term: 'Psycholinguistics',
    def: 'The science of how our brains learn, understand, and use language in everyday life.',
  },
  {
    term: 'Linguistic Relativity (Sapir-Whorf)',
    def: 'The idea that the words in your language can gently nudge what your brain notices faster—like a spotlight, NOT a prison!',
  },
  {
    term: 'Color Boundary (Goluboy vs. Siniy)',
    def: 'Russian uses two basic everyday words for light blue (goluboy) and dark blue (siniy). Speakers still see the exact same rainbow as English speakers, but they spot that light/dark border milliseconds faster.',
  },
  {
    term: 'Cardinal Directions (Absolute Frame)',
    def: 'Using fixed compass points (North, South, East, West) instead of "left" or "right"—just like speakers of Guugu Yimithirr in Australia.',
  },
  {
    term: 'Reaction Time (ms)',
    def: 'How many milliseconds (thousandths of a second) it takes your brain to spot a match and respond.',
  },
];

export const LEVEL_META: Record<
  LevelId,
  { name: string; shortTitle: string; durationSec: number; subtitle: string }
> = {
  1: {
    name: 'Lab 1: Color Boundary Lab',
    shortTitle: 'LAB 1 • COLOR',
    durationSec: 45,
    subtitle: 'Russian Light Blue (Goluboy) vs. Dark Blue (Siniy) speed trials',
  },
  2: {
    name: 'Lab 2: Cardinal Compass Lab',
    shortTitle: 'LAB 2 • COMPASS',
    durationSec: 50,
    subtitle: 'Guugu Yimithirr rotating North / South / East / West mental compass',
  },
  3: {
    name: 'Lab 3: Myth vs. Nudge Reality Check',
    shortTitle: 'LAB 3 • REALITY',
    durationSec: 60,
    subtitle: 'Combined color + compass trials plus real-world science verdict',
  },
};

export const LEVEL_BRIEFINGS: Record<LevelId, BriefingSpec> = {
  1: {
    tag: 'LEVEL 1 • COLOR BOUNDARY EXPERIMENT',
    title: 'Goluboy vs. Siniy: Splitting Blue',
    body: 'In English, sky blue and navy blue are both called "blue." In Russian, light blue (goluboy) and dark blue (siniy) are two separate everyday color words! Match each glowing center swatch to its color-wheel wedge as fast as you can.',
    glossaryTerm: 'Plain-Language Term: Color Boundary',
    glossaryDef:
      'The dividing line where one color name ends and another begins. Naming a boundary helps your brain sort edge shades a tiny fraction of a second faster!',
    realWorld:
      'In a famous 2007 Stanford/MIT study, Russian speakers were ~124 ms faster than English speakers when spotting shades across the light/dark blue border—yet both groups saw every shade clearly.',
    buttonLabel: 'START COLOR LAB',
  },
  2: {
    tag: 'LEVEL 2 • CARDINAL COMPASS EXPERIMENT',
    title: 'Guugu Yimithirr: Your Mental Compass',
    body: 'Most English speakers say "turn left" or "to your right." Speakers of Guugu Yimithirr (an Indigenous Australian language) use fixed compass directions—North, South, East, and West—even indoors! Track the rotating red North needle and tap the true cardinal direction.',
    glossaryTerm: 'Plain-Language Term: Absolute Direction',
    glossaryDef:
      'Describing location using fixed compass points (N/S/E/W) that stay true to the Earth even when your body turns around.',
    realWorld:
      'Practising cardinal directions builds a sharp mental map—great for hiking, reading maps, and navigating new neighborhoods!',
    buttonLabel: 'START COMPASS LAB',
  },
  3: {
    tag: 'LEVEL 3 • COMBINED REALITY CHECK',
    title: 'Myth vs. Gentle Nudge',
    body: 'Ready for the full psycholinguistics test? You will switch rapidly between Color Boundaries, Rotating Compass trials, and quick "Myth or Nudge?" science claims to separate sci-fi language myths from real brain habits.',
    glossaryTerm: 'Plain-Language Term: Strong vs. Weak Sapir-Whorf',
    glossaryDef:
      'Strong ("language traps your mind") = MYTH. Weak ("language gently nudges attention & speed") = REAL SCIENCE!',
    realWorld:
      'After this final run, you will unlock your complete Lab Report comparing your own reaction times in milliseconds.',
    buttonLabel: 'BEGIN FINAL LAB',
  },
};

export const MID_LEVEL_RULES: Record<'boundaryEdge' | 'mentalCompass', BriefingSpec> = {
  boundaryEdge: {
    tag: 'NEW RULE UNLOCKED • BOUNDARY-EDGE BLUES',
    title: 'Watch the Light / Dark Blue Border!',
    body: 'Next up: trickier shades right near the border between Sky Blue (goluboy) and Deep Blue (siniy). Notice how having two clear labels nudges your eyes to focus on lightness!',
    glossaryTerm: 'Why does this matter?',
    glossaryDef:
      'You can still see both shades without Russian words—language just acts like a quick highlighter for your attention.',
    realWorld:
      'Tip: Lightning-fast answers under 1.2 seconds build your Streak Multiplier up to x5!',
    buttonLabel: 'CONTINUE LAB',
  },
  mentalCompass: {
    tag: 'NEW RULE UNLOCKED • MENTAL COMPASS MODE',
    title: 'Only North Stays Labeled!',
    body: 'Just like real-world compass navigators, E, S, and W will now dim into compass ticks while the red North (N) needle stays bright. Use North to figure out East (clockwise), South (opposite), and West!',
    glossaryTerm: 'Quick Memory Trick',
    glossaryDef:
      'Going clockwise from North: Never (N) Eat (E) Soggy (S) Waffles (W)!',
    realWorld:
      'Real-World Skill: Pilots, sailors, and hikers orient from a single North reference just like this.',
    buttonLabel: 'ACTIVATE COMPASS MODE',
  },
};

const CORE_SWATCHES: ReadonlyArray<{
  category: ColorCategoryId;
  hex: string;
  colorInt: number;
  swatchName: string;
}> = [
  { category: 'goluboy', hex: '#6be0ff', colorInt: 0x6be0ff, swatchName: 'Bright Sky' },
  { category: 'goluboy', hex: '#7ce8ff', colorInt: 0x7ce8ff, swatchName: 'Glacier Mist' },
  { category: 'siniy', hex: '#1438b8', colorInt: 0x1438b8, swatchName: 'Midnight Cobalt' },
  { category: 'siniy', hex: '#1e40af', colorInt: 0x1e40af, swatchName: 'Royal Navy' },
  { category: 'emerald', hex: '#22d98a', colorInt: 0x22d98a, swatchName: 'Mint Emerald' },
  { category: 'emerald', hex: '#16a34a', colorInt: 0x16a34a, swatchName: 'Forest Leaf' },
  { category: 'violet', hex: '#9b5cff', colorInt: 0x9b5cff, swatchName: 'Bright Violet' },
  { category: 'violet', hex: '#7c3aed', colorInt: 0x7c3aed, swatchName: 'Iris Purple' },
];

const BOUNDARY_BLUE_SWATCHES: ReadonlyArray<{
  category: 'goluboy' | 'siniy';
  hex: string;
  colorInt: number;
  swatchName: string;
}> = [
  { category: 'goluboy', hex: '#4ecbff', colorInt: 0x4ecbff, swatchName: 'Border Sky (Goluboy)' },
  { category: 'goluboy', hex: '#5fd4f8', colorInt: 0x5fd4f8, swatchName: 'Light Azure (Goluboy)' },
  { category: 'goluboy', hex: '#63d8ff', colorInt: 0x63d8ff, swatchName: 'Clear Cyan (Goluboy)' },
  { category: 'siniy', hex: '#1d4ed8', colorInt: 0x1d4ed8, swatchName: 'Deep Cobalt (Siniy)' },
  { category: 'siniy', hex: '#1e3a9a', colorInt: 0x1e3a9a, swatchName: 'Indigo Ink (Siniy)' },
  { category: 'siniy', hex: '#2346c4', colorInt: 0x2346c4, swatchName: 'Border Navy (Siniy)' },
];

const MYTH_CARDS: ReadonlyArray<MythTrialSpec> = [
  {
    kind: 'myth',
    statement:
      'Claim: "English speakers literally CANNOT see the difference between light blue and dark blue because English has one word for blue."',
    correctAnswer: 'myth',
    explanation:
      'MYTH! Human eyes see the exact same colors regardless of language. Vocabulary only nudges how fast your brain groups and reacts to a boundary.',
    realWorldTip: 'Language is a spotlight for attention, not a blindfold!',
  },
  {
    kind: 'myth',
    statement:
      'Claim: "Speaking a language that uses North/South/East/West every day measurably sharpens a person\'s internal sense of direction."',
    correctAnswer: 'nudge',
    explanation:
      'REAL NUDGE! Psycholinguistics studies show Guugu Yimithirr speakers stay remarkably oriented even indoors, because their daily grammar practices compass tracking.',
    realWorldTip: 'Daily language habits train your brain like a gentle workout.',
  },
  {
    kind: 'myth',
    statement:
      'Claim: "If a language has no single word for an idea, its speakers are completely trapped and unable to think that thought."',
    correctAnswer: 'myth',
    explanation:
      'MYTH! That exaggerated "language traps thought" idea fails scientific tests—people easily describe new ideas using phrases or borrow words.',
    realWorldTip: 'That is why modern science supports gentle linguistic nudges, not mind traps!',
  },
];

function pick<T>(arr: readonly T[], indexSeed: number): T {
  return arr[indexSeed % arr.length];
}

export function buildLevelTrials(levelId: LevelId): TrialSpec[] {
  if (levelId === 1) {
    const trials: ColorTrialSpec[] = [];
    // 6 Core color-wheel trials
    const coreOrder = [0, 2, 4, 6, 1, 3];
    for (let i = 0; i < coreOrder.length; i++) {
      const sw = pick(CORE_SWATCHES, coreOrder[i]);
      trials.push({
        kind: 'color',
        category: sw.category,
        hex: sw.hex,
        colorInt: sw.colorInt,
        swatchName: sw.swatchName,
        isBoundaryEdge: false,
        prompt: 'Sort the center swatch into its color wedge!',
      });
    }
    // 6 Boundary-Edge Blue + mixed trials
    const edgeOrder = [0, 3, 1, 4, 2, 5];
    for (let i = 0; i < edgeOrder.length; i++) {
      const sw = pick(BOUNDARY_BLUE_SWATCHES, edgeOrder[i]);
      trials.push({
        kind: 'color',
        category: sw.category,
        hex: sw.hex,
        colorInt: sw.colorInt,
        swatchName: sw.swatchName,
        isBoundaryEdge: true,
        prompt: 'Boundary-Edge Blue! Sky Blue (Goluboy) or Deep Blue (Siniy)?',
      });
    }
    return trials;
  }

  if (levelId === 2) {
    const dirs: CardinalDir[] = ['N', 'E', 'S', 'W'];
    const rotations: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270, 90, 270, 0, 180, 90, 270, 180, 90];
    const targetSeq: CardinalDir[] = ['N', 'E', 'S', 'W', 'N', 'W', 'E', 'S', 'W', 'N', 'E', 'S'];
    const trials: CompassTrialSpec[] = [];
    for (let i = 0; i < 12; i++) {
      const targetDir = targetSeq[i] ?? dirs[i % 4];
      const mental = i >= 6;
      const fullName =
        targetDir === 'N' ? 'NORTH' : targetDir === 'E' ? 'EAST' : targetDir === 'S' ? 'SOUTH' : 'WEST';
      trials.push({
        kind: 'compass',
        targetDir,
        northAngleDeg: rotations[i],
        mentalCompassMode: mental,
        prompt: mental
          ? `Mental Compass! Locate TRUE ${fullName} using the red N needle!`
          : `Compass Rotated! Tap TRUE ${fullName} (${targetDir})!`,
      });
    }
    return trials;
  }

  // Level 3: Combined Color + Compass + 3 Myth vs. Nudge cards (13 total trials)
  const trials: TrialSpec[] = [
    {
      kind: 'color',
      ...BOUNDARY_BLUE_SWATCHES[0],
      isBoundaryEdge: true,
      prompt: 'Color Check: Sky Blue (Goluboy) or Deep Blue (Siniy)?',
    },
    {
      kind: 'compass',
      targetDir: 'E',
      northAngleDeg: 90,
      mentalCompassMode: false,
      prompt: 'Compass Switch! Tap TRUE EAST!',
    },
    {
      kind: 'color',
      ...BOUNDARY_BLUE_SWATCHES[3],
      isBoundaryEdge: true,
      prompt: 'Color Check: Sort this blue boundary shade!',
    },
    MYTH_CARDS[0],
    {
      kind: 'compass',
      targetDir: 'W',
      northAngleDeg: 180,
      mentalCompassMode: true,
      prompt: 'Mental Compass! Find TRUE WEST from red N!',
    },
    {
      kind: 'color',
      ...CORE_SWATCHES[4],
      isBoundaryEdge: false,
      prompt: 'Color Check: Sort the center swatch!',
    },
    {
      kind: 'color',
      ...BOUNDARY_BLUE_SWATCHES[1],
      isBoundaryEdge: true,
      prompt: 'Boundary-Edge Blue! Goluboy or Siniy?',
    },
    MYTH_CARDS[1],
    {
      kind: 'compass',
      targetDir: 'S',
      northAngleDeg: 270,
      mentalCompassMode: true,
      prompt: 'Mental Compass! Find TRUE SOUTH!',
    },
    {
      kind: 'color',
      ...BOUNDARY_BLUE_SWATCHES[4],
      isBoundaryEdge: true,
      prompt: 'Boundary-Edge Blue! Goluboy or Siniy?',
    },
    {
      kind: 'compass',
      targetDir: 'N',
      northAngleDeg: 180,
      mentalCompassMode: true,
      prompt: 'Mental Compass! Pinpoint TRUE NORTH!',
    },
    {
      kind: 'color',
      ...CORE_SWATCHES[6],
      isBoundaryEdge: false,
      prompt: 'Final Speed Sort! Match the center color!',
    },
    MYTH_CARDS[2],
  ];
  return trials;
}

/**
 * Given a compass rotation (0=Top, 90=Right, 180=Bottom, 270=Left),
 * returns which CardinalDir sits at each screen slot (0=Top, 1=Right, 2=Bottom, 3=Left).
 */
export function getSlotCardinals(northAngleDeg: 0 | 90 | 180 | 270): [CardinalDir, CardinalDir, CardinalDir, CardinalDir] {
  const northSlot = (northAngleDeg / 90) % 4;
  const order: CardinalDir[] = ['N', 'E', 'S', 'W'];
  const result: CardinalDir[] = ['N', 'E', 'S', 'W'];
  for (let i = 0; i < 4; i++) {
    const slot = (northSlot + i) % 4;
    result[slot] = order[i];
  }
  return result as [CardinalDir, CardinalDir, CardinalDir, CardinalDir];
}
