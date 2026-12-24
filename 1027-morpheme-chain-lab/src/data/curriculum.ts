import {
  FieldNoteEntry,
  MissionDef,
  MorphemeRole,
  RegionDef,
  RoleVisual,
  WizardDef,
} from '../types';

export const ROLE_VISUALS: Record<MorphemeRole, RoleVisual> = {
  root: {
    label: 'Root',
    shortLabel: 'ROOT',
    fillHex: 0xf59e0b,
    darkHex: 0xb45309,
    cssFill: '#f59e0b',
    cssDark: '#b45309',
    description: 'Core meaning block (often a free morpheme that can stand alone).',
  },
  tense: {
    label: 'Tense / Prefix',
    shortLabel: 'TENSE',
    fillHex: 0x0ea5e9,
    darkHex: 0x0369a1,
    cssFill: '#0ea5e9',
    cssDark: '#0369a1',
    description: 'Shows when an action happens (past/future) or changes meaning via prefix.',
  },
  plural: {
    label: 'Plural / Number',
    shortLabel: 'PLURAL',
    fillHex: 0x10b981,
    darkHex: 0x047857,
    cssFill: '#10b981',
    cssDark: '#047857',
    description: 'Marks quantity (more than one) or who is doing the action (we / they).',
  },
  polite: {
    label: 'Polite / Case',
    shortLabel: 'POLITE',
    fillHex: 0x8b5cf6,
    darkHex: 0x6d28d9,
    cssFill: '#8b5cf6',
    cssDark: '#6d28d9',
    description: 'Adds respect, social politeness, possession, or location nuance.',
  },
  helper: {
    label: 'Helper Word',
    shortLabel: 'HELPER',
    fillHex: 0xf43f5e,
    darkHex: 0xbe123c,
    cssFill: '#f43f5e',
    cssDark: '#be123c',
    description: 'Standalone free word used by Isolating languages instead of glued endings.',
  },
};

export const REGIONS: RegionDef[] = [
  {
    id: 'studio',
    name: 'Starter Workbench',
    subtitle: 'Free vs. Bound Morphemes & Affixes',
    typology: 'intro',
    bgKey: 'studio_bg',
    unlockRequirementCount: 0,
  },
  {
    id: 'valley',
    name: 'Isolating Valley',
    subtitle: 'Separate Helper Words (Mandarin & Vietnamese-style)',
    typology: 'isolating',
    bgKey: 'valley_bg',
    unlockRequirementCount: 3,
  },
  {
    id: 'archipelago',
    name: 'Agglutinative Archipelago',
    subtitle: 'Word-Lego Bead Chains (Turkish, Swahili & Japanese-style)',
    typology: 'agglutinative',
    bgKey: 'archipelago_bg',
    unlockRequirementCount: 6,
  },
];

export const WIZARDS: Record<string, WizardDef> = {
  free_vs_bound: {
    id: 'free_vs_bound',
    badge: 'TUTORIAL • BASICS',
    typology: 'intro',
    title: 'Free vs. Bound Morphemes',
    body: 'A morpheme is the smallest puzzle piece of meaning in a language! A FREE morpheme (like "cat") can stand alone as a whole word. A BOUND morpheme (like "-s" for plural) must snap onto a root like a Lego brick.',
    exampleLine: 'cat  +  -s  →  cats    [CAT-PL]',
    exampleNote: 'Tip: Drag a tile onto a glowing slot—or simply tap a tile to snap it into place!',
  },
  prefix_vs_suffix: {
    id: 'prefix_vs_suffix',
    badge: 'NEW RULE • AFFIXES',
    typology: 'intro',
    title: 'Prefixes vs. Suffixes',
    body: 'Bound morphemes have a favorite side! A PREFIX (with a hyphen after it, like "un-") snaps to the LEFT of a root. A SUFFIX (hyphen before it, like "-ed") snaps to the RIGHT of a root.',
    exampleLine: 'un-  +  happy  →  unhappy    [NEG-HAPPY]',
    exampleNote: 'Watch the little hyphen on each tile—it shows which side connects!',
  },
  isolating_intro: {
    id: 'isolating_intro',
    badge: 'NEW TYPOLOGY • ISOLATING',
    typology: 'isolating',
    title: 'Welcome to Isolating Valley!',
    body: 'Not all languages glue grammar onto roots! ISOLATING languages (like Mandarin Chinese and Vietnamese) keep roots unchanged and place separate FREE helper words beside them. Notice the spaces between brackets!',
    exampleLine: 'chī (eat)  +  le (done)  →  chī le    [EAT] [PFV]',
    exampleNote: 'No hyphens needed here—each tile sits on its own stepping stone!',
  },
  agglutinative_intro: {
    id: 'agglutinative_intro',
    badge: 'NEW TYPOLOGY • AGGLUTINATIVE',
    typology: 'agglutinative',
    title: 'Welcome to Agglutinative Archipelago!',
    body: 'AGGLUTINATIVE languages (like Turkish, Swahili, and Japanese) are master Word-Lego builders! They snap clean, one-meaning-per-bead affixes in a neat chain onto a single root—packing a whole English phrase into ONE word!',
    exampleLine: 'ev + -ler + -de  →  evlerde    [HOUSE-PL-LOC]',
    exampleNote: 'Each bead has exactly one clear job: plural, location, tense, or politeness.',
  },
  politeness_intro: {
    id: 'politeness_intro',
    badge: 'NEW SYSTEM • HONORIFICS',
    typology: 'agglutinative',
    title: 'Politeness & Honorific Beads',
    body: 'Many world languages build respect right into the verb! In Japanese-style chains, a violet POLITENESS bead snaps cleanly between the verb root and the past tense bead.',
    exampleLine: 'tabe + -mashi + -ta  →  tabemashita    [EAT-POL-PAST]',
    exampleNote: 'Order matters: Root → Politeness → Past Tense!',
  },
};

export const FIELD_NOTES: FieldNoteEntry[] = [
  {
    id: 'note_free_bound',
    title: 'Free vs. Bound Morphemes',
    roleOrTag: 'STARTER GUIDE (FREE)',
    costLP: 0,
    summary:
      'Free morphemes (like "cat", "walk", "ev") work as complete words by themselves. Bound morphemes (like "-s", "-ed", "un-", "-ler") always need a root to attach to.',
    glossExample: '[CAT-PL] = cat + -s (bound suffix)',
  },
  {
    id: 'note_leipzig',
    title: 'Reading Leipzig Gloss Brackets',
    roleOrTag: 'FIELDWORK TOOL',
    costLP: 15,
    summary:
      'Linguists use CAPITAL tags in brackets to compare languages fairly. A hyphen (-) means pieces are glued into ONE word; a space means separate words!',
    glossExample: '[HOUSE-PL-LOC] = 1 glued word  |  [EAT] [PFV] = 2 separate words',
  },
  {
    id: 'note_isolating',
    title: 'Isolating Language Rules',
    roleOrTag: 'ISOLATING VALLEY',
    costLP: 15,
    summary:
      'Languages like Mandarin and Vietnamese rarely change word endings. Instead, coral Helper Words express completed action (PFV), plural (PL), future (FUT), or politeness (POL).',
    glossExample: 'sẽ (FUT) + đi (TRAVEL) + ạ (POL) → [FUT] [TRAVEL] [POL]',
  },
  {
    id: 'note_agglutinative',
    title: 'Agglutinative Bead Chains',
    roleOrTag: 'ARCHIPELAGO',
    costLP: 15,
    summary:
      'Turkish and Japanese mostly chain SUFFIXES to the right of a root, while Swahili chains PREFIXES to the left of a verb root (Subject → Tense → Verb).',
    glossExample: 'Swahili: tu- (1PL) + -li- (PAST) + soma (READ) → tulisoma',
  },
  {
    id: 'note_politeness',
    title: 'Politeness & Possession Order',
    roleOrTag: 'SUMMIT SECRET',
    costLP: 20,
    summary:
      'In multi-bead chains, inner meanings sit closer to the root: in Turkish, Plural comes before Possession, and Location comes last ([ROOT-PL-POSS-LOC]). In Japanese, Politeness sits before Past ([ROOT-POL-PAST]).',
    glossExample: 'ev-ler-imiz-de = house + s + our + in ("in our houses")',
  },
];

export const MISSIONS: MissionDef[] = [
  // REGION 1: STARTER WORKBENCH
  {
    id: 'm1_cats',
    index: 0,
    regionId: 'studio',
    title: 'First Snap: Plurals',
    languageTag: 'English Workbench',
    typology: 'intro',
    targetEnglish: '"the cats" (more than one cat)',
    joiner: '-',
    slots: [
      { gloss: 'CAT', role: 'root', acceptedTileId: 't_cat', slotHint: 'Place the amber Root (cat) first!' },
      { gloss: 'PL', role: 'plural', acceptedTileId: 't_s', slotHint: 'Snap the green Plural suffix (-s) to the right!' },
    ],
    trayTiles: [
      { id: 't_cat', surface: 'cat', gloss: 'CAT', role: 'root', meaning: 'feline animal', bound: false },
      { id: 't_s', surface: '-s', gloss: 'PL', role: 'plural', meaning: 'plural (more than 1)', bound: true },
      { id: 't_ed', surface: '-ed', gloss: 'PAST', role: 'tense', meaning: 'past tense', bound: true },
    ],
    budget: 6,
    rewardLP: 25,
    realWorldNote: 'Nice work! "cat" is a free morpheme and "-s" is a bound inflectional suffix that adds plural meaning without changing the word\'s part of speech.',
    tutorialSteps: [
      { tileId: 't_cat', slotIndex: 0, prompt: 'Tutorial Step 1: Drag or tap the FREE root "cat" (amber) into Slot 1!' },
      { tileId: 't_s', slotIndex: 1, prompt: 'Tutorial Step 2: Now snap the BOUND plural suffix "-s" (green) onto Slot 2!' },
    ],
  },
  {
    id: 'm2_walked',
    index: 1,
    regionId: 'studio',
    title: 'Past Tense Suffix',
    languageTag: 'English Workbench',
    typology: 'intro',
    targetEnglish: '"walked" (action in the past)',
    joiner: '-',
    slots: [
      { gloss: 'WALK', role: 'root', acceptedTileId: 't_walk', slotHint: 'Start with the amber Root "walk".' },
      { gloss: 'PAST', role: 'tense', acceptedTileId: 't_ed', slotHint: 'Add the sky-blue Past Tense suffix "-ed".' },
    ],
    trayTiles: [
      { id: 't_walk', surface: 'walk', gloss: 'WALK', role: 'root', meaning: 'move on foot', bound: false },
      { id: 't_ed', surface: '-ed', gloss: 'PAST', role: 'tense', meaning: 'happened earlier', bound: true },
      { id: 't_s', surface: '-s', gloss: 'PL', role: 'plural', meaning: 'plural', bound: true },
      { id: 't_un', surface: 'un-', gloss: 'NEG', role: 'tense', meaning: 'not / opposite', bound: true },
    ],
    budget: 5,
    rewardLP: 25,
    wizardId: 'free_vs_bound',
    realWorldNote: 'Inflectional suffixes like "-ed" adjust grammar (tense) while keeping the core action meaning of "walk" intact!',
  },
  {
    id: 'm3_unhappy',
    index: 2,
    regionId: 'studio',
    title: 'Prefix Power',
    languageTag: 'English Workbench',
    typology: 'intro',
    targetEnglish: '"unhappy" (not happy)',
    joiner: '-',
    slots: [
      { gloss: 'NEG', role: 'tense', acceptedTileId: 't_un', slotHint: 'Prefixes snap on the LEFT! Pick "un-".' },
      { gloss: 'HAPPY', role: 'root', acceptedTileId: 't_happy', slotHint: 'Now place the amber Root "happy" on the right.' },
    ],
    trayTiles: [
      { id: 't_happy', surface: 'happy', gloss: 'HAPPY', role: 'root', meaning: 'joyful', bound: false },
      { id: 't_un', surface: 'un-', gloss: 'NEG', role: 'tense', meaning: 'not / opposite', bound: true },
      { id: 't_ed', surface: '-ed', gloss: 'PAST', role: 'tense', meaning: 'past tense', bound: true },
      { id: 't_s', surface: '-s', gloss: 'PL', role: 'plural', meaning: 'plural', bound: true },
    ],
    budget: 5,
    rewardLP: 30,
    wizardId: 'prefix_vs_suffix',
    realWorldNote: 'Derivational prefixes like "un-" flip a root\'s meaning! You have now unlocked Isolating Valley!',
  },

  // REGION 2: ISOLATING VALLEY
  {
    id: 'm4_mandarin_ate',
    index: 3,
    regionId: 'valley',
    title: 'Completed Action Helper',
    languageTag: 'Mandarin-Style Isolating',
    typology: 'isolating',
    targetEnglish: '"ate" (eat + completed action)',
    joiner: ' ',
    slots: [
      { gloss: 'EAT', role: 'root', acceptedTileId: 't_chi', slotHint: 'Place the free verb root "chī" (eat) first.' },
      { gloss: 'PFV', role: 'helper', acceptedTileId: 't_le', slotHint: 'Place the coral Helper Word "le" (completed) beside it.' },
    ],
    trayTiles: [
      { id: 't_chi', surface: 'chī', gloss: 'EAT', role: 'root', meaning: 'eat', bound: false },
      { id: 't_le', surface: 'le', gloss: 'PFV', role: 'helper', meaning: 'action completed', bound: false },
      { id: 't_ed', surface: '-ed', gloss: 'PAST', role: 'tense', meaning: 'glued suffix (not isolating!)', bound: true },
      { id: 't_men', surface: 'men', gloss: 'PL', role: 'plural', meaning: 'plural helper', bound: false },
    ],
    budget: 5,
    rewardLP: 30,
    wizardId: 'isolating_intro',
    realWorldNote: 'In Mandarin Chinese, "chī" never changes spelling! Instead, the separate aspect helper "le" shows the action is completed.',
  },
  {
    id: 'm5_viet_plural',
    index: 4,
    regionId: 'valley',
    title: 'Standalone Plural Word',
    languageTag: 'Vietnamese-Style Isolating',
    typology: 'isolating',
    targetEnglish: '"the friends" (plural + friend)',
    joiner: ' ',
    slots: [
      { gloss: 'PL', role: 'plural', acceptedTileId: 't_cac', slotHint: 'In Vietnamese, plural helper "các" stands BEFORE the noun!' },
      { gloss: 'FRIEND', role: 'root', acceptedTileId: 't_ban', slotHint: 'Place the unchanged root "bạn" (friend) second.' },
    ],
    trayTiles: [
      { id: 't_cac', surface: 'các', gloss: 'PL', role: 'plural', meaning: 'plural marker word', bound: false },
      { id: 't_ban', surface: 'bạn', gloss: 'FRIEND', role: 'root', meaning: 'friend', bound: false },
      { id: 't_s', surface: '-s', gloss: 'PL', role: 'plural', meaning: 'glued suffix', bound: true },
      { id: 't_se', surface: 'sẽ', gloss: 'FUT', role: 'helper', meaning: 'future helper', bound: false },
    ],
    budget: 5,
    rewardLP: 30,
    realWorldNote: 'Vietnamese is a classic isolating language: "các bạn" uses a standalone plural word before the noun, leaving "bạn" completely unchanged!',
  },
  {
    id: 'm6_viet_future_polite',
    index: 5,
    regionId: 'valley',
    title: 'Three-Word Isolating Chain',
    languageTag: 'Vietnamese-Style Isolating',
    typology: 'isolating',
    targetEnglish: '"will go, politely" (future + go + polite)',
    joiner: ' ',
    slots: [
      { gloss: 'FUT', role: 'helper', acceptedTileId: 't_se', slotHint: 'Start with the coral Future helper "sẽ".' },
      { gloss: 'GO', role: 'root', acceptedTileId: 't_di', slotHint: 'Place the amber action root "đi" (go) in the middle.' },
      { gloss: 'POL', role: 'polite', acceptedTileId: 't_a', slotHint: 'Finish with the violet polite particle "ạ"!' },
    ],
    trayTiles: [
      { id: 't_se', surface: 'sẽ', gloss: 'FUT', role: 'helper', meaning: 'will (future)', bound: false },
      { id: 't_di', surface: 'đi', gloss: 'GO', role: 'root', meaning: 'go / travel', bound: false },
      { id: 't_a', surface: 'ạ', gloss: 'POL', role: 'polite', meaning: 'polite particle', bound: false },
      { id: 't_le', surface: 'le', gloss: 'PFV', role: 'helper', meaning: 'completed', bound: false },
      { id: 't_cac', surface: 'các', gloss: 'PL', role: 'plural', meaning: 'plural', bound: false },
    ],
    budget: 6,
    rewardLP: 35,
    realWorldNote: 'Three neat free words—sẽ đi ạ—carry future tense, the action, and respect without gluing a single affix! Agglutinative Archipelago is now unlocked!',
  },

  // REGION 3: AGGLUTINATIVE ARCHIPELAGO
  {
    id: 'm7_turkish_houses',
    index: 6,
    regionId: 'archipelago',
    title: 'Turkish Suffix Beads',
    languageTag: 'Turkish-Style Agglutinative',
    typology: 'agglutinative',
    targetEnglish: '"in the houses" (house + plural + in)',
    joiner: '-',
    slots: [
      { gloss: 'HOUSE', role: 'root', acceptedTileId: 't_ev', slotHint: 'Start with the amber root "ev" (house).' },
      { gloss: 'PL', role: 'plural', acceptedTileId: 't_ler', slotHint: 'Snap the green plural bead "-ler" next.' },
      { gloss: 'LOC', role: 'polite', acceptedTileId: 't_de', slotHint: 'Snap the violet location bead "-de" (in/at) at the end!' },
    ],
    trayTiles: [
      { id: 't_ev', surface: 'ev', gloss: 'HOUSE', role: 'root', meaning: 'house', bound: false },
      { id: 't_ler', surface: '-ler', gloss: 'PL', role: 'plural', meaning: 'plural (-s)', bound: true },
      { id: 't_de', surface: '-de', gloss: 'LOC', role: 'polite', meaning: 'in / at (location)', bound: true },
      { id: 't_di', surface: '-di', gloss: 'PAST', role: 'tense', meaning: 'past tense', bound: true },
      { id: 't_le', surface: 'le', gloss: 'PFV', role: 'helper', meaning: 'isolating helper', bound: false },
    ],
    budget: 6,
    rewardLP: 35,
    wizardId: 'agglutinative_intro',
    realWorldNote: 'Turkish packs "in the houses" into ONE crisp word: ev-ler-de (evlerde). Every single suffix bead has one clear, transparent job!',
  },
  {
    id: 'm8_swahili_prefix',
    index: 7,
    regionId: 'archipelago',
    title: 'Swahili Prefix Chain',
    languageTag: 'Swahili-Style Agglutinative',
    typology: 'agglutinative',
    targetEnglish: '"we read (past)" (we + past + read)',
    joiner: '-',
    slots: [
      { gloss: '1PL', role: 'plural', acceptedTileId: 't_tu', slotHint: 'Swahili puts the Subject prefix "tu-" (we) FIRST!' },
      { gloss: 'PAST', role: 'tense', acceptedTileId: 't_li', slotHint: 'Snap the sky-blue Past prefix "-li-" in the middle!' },
      { gloss: 'READ', role: 'root', acceptedTileId: 't_soma', slotHint: 'Finish with the amber verb root "soma" (read)!' },
    ],
    trayTiles: [
      { id: 't_tu', surface: 'tu-', gloss: '1PL', role: 'plural', meaning: 'we (1st plural)', bound: true },
      { id: 't_li', surface: '-li-', gloss: 'PAST', role: 'tense', meaning: 'past tense', bound: true },
      { id: 't_soma', surface: 'soma', gloss: 'READ', role: 'root', meaning: 'read / study', bound: false },
      { id: 't_ta', surface: '-ta-', gloss: 'FUT', role: 'tense', meaning: 'future tense', bound: true },
      { id: 't_ler', surface: '-ler', gloss: 'PL', role: 'plural', meaning: 'Turkish plural', bound: true },
    ],
    budget: 6,
    rewardLP: 40,
    realWorldNote: 'Swahili is a prefix-heavy agglutinative language! "tu-li-soma" (tulisoma) snaps Subject + Tense onto the LEFT of the root to mean "we read"!',
  },
  {
    id: 'm9_japanese_polite',
    index: 8,
    regionId: 'archipelago',
    title: 'Polite Verb Chain',
    languageTag: 'Japanese-Style Agglutinative',
    typology: 'agglutinative',
    targetEnglish: '"ate politely" (eat + polite + past)',
    joiner: '-',
    slots: [
      { gloss: 'EAT', role: 'root', acceptedTileId: 't_tabe', slotHint: 'Start with the amber verb stem "tabe" (eat).' },
      { gloss: 'POL', role: 'polite', acceptedTileId: 't_mashi', slotHint: 'Snap the violet politeness bead "-mashi" next!' },
      { gloss: 'PAST', role: 'tense', acceptedTileId: 't_ta', slotHint: 'Close with the sky-blue past tense bead "-ta"!' },
    ],
    trayTiles: [
      { id: 't_tabe', surface: 'tabe', gloss: 'EAT', role: 'root', meaning: 'eat', bound: false },
      { id: 't_mashi', surface: '-mashi', gloss: 'POL', role: 'polite', meaning: 'polite marker', bound: true },
      { id: 't_ta', surface: '-ta', gloss: 'PAST', role: 'tense', meaning: 'past tense', bound: true },
      { id: 't_li', surface: '-li-', gloss: 'PAST', role: 'tense', meaning: 'Swahili past prefix', bound: true },
      { id: 't_a', surface: 'ạ', gloss: 'POL', role: 'polite', meaning: 'Vietnamese particle', bound: false },
    ],
    budget: 6,
    rewardLP: 40,
    wizardId: 'politeness_intro',
    realWorldNote: 'In Japanese, "tabe-mashi-ta" (tabemashita) layers politeness right inside the verb before the past marker. One word, full respect!',
  },
  {
    id: 'm10_turkish_summit',
    index: 9,
    regionId: 'archipelago',
    title: 'Summit Challenge: 4-Bead Chain',
    languageTag: 'Turkish-Style Agglutinative',
    typology: 'agglutinative',
    targetEnglish: '"in our houses" (house + plural + our + in)',
    joiner: '-',
    slots: [
      { gloss: 'HOUSE', role: 'root', acceptedTileId: 't_ev', slotHint: 'Start with the root "ev" (house).' },
      { gloss: 'PL', role: 'plural', acceptedTileId: 't_ler', slotHint: 'Add plural "-ler" right after the root.' },
      { gloss: '1PL.POSS', role: 'tense', acceptedTileId: 't_imiz', slotHint: 'Add "-imiz" (our) in slot 3!' },
      { gloss: 'LOC', role: 'polite', acceptedTileId: 't_de', slotHint: 'Finish the chain with location "-de" (in)!' },
    ],
    trayTiles: [
      { id: 't_ev', surface: 'ev', gloss: 'HOUSE', role: 'root', meaning: 'house', bound: false },
      { id: 't_ler', surface: '-ler', gloss: 'PL', role: 'plural', meaning: 'plural', bound: true },
      { id: 't_imiz', surface: '-imiz', gloss: '1PL.POSS', role: 'tense', meaning: 'our (1st plural)', bound: true },
      { id: 't_de', surface: '-de', gloss: 'LOC', role: 'polite', meaning: 'in / at', bound: true },
      { id: 't_tu', surface: 'tu-', gloss: '1PL', role: 'plural', meaning: 'Swahili prefix', bound: true },
      { id: 't_le', surface: 'le', gloss: 'PFV', role: 'helper', meaning: 'isolating helper', bound: false },
    ],
    budget: 7,
    rewardLP: 60,
    realWorldNote: 'Master Linguist! "ev-ler-imiz-de" (evlerimizde) packs four distinct meanings—house + plural + our + in—into one crystal-clear agglutinative word!',
  },
];

export function getRegionById(id: string): RegionDef {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
}

export function isRegionUnlocked(region: RegionDef, completedCount: number): boolean {
  return completedCount >= region.unlockRequirementCount;
}

export function buildCombinedSurface(
  mission: MissionDef,
  placed: ( { surface: string } | null )[],
): string {
  const parts = placed
    .filter((t): t is { surface: string } => t !== null)
    .map((t) => t.surface);
  if (parts.length === 0) return '';
  if (mission.joiner === ' ') {
    return parts.join(' ');
  }
  // Agglutinative join: strip leading/trailing hyphens when displaying the fused surface word
  return parts.map((p) => p.replace(/^-+|-+$/g, '')).join('');
}

export function buildGlossString(
  mission: MissionDef,
  placed: ( { gloss: string } | null )[],
): string {
  if (mission.joiner === ' ') {
    return mission.slots
      .map((s, i) => `[${placed[i] ? placed[i]!.gloss : '___'}]`)
      .join(' ');
  }
  const inner = mission.slots
    .map((s, i) => (placed[i] ? placed[i]!.gloss : '___'))
    .join('-');
  return `[${inner}]`;
}
