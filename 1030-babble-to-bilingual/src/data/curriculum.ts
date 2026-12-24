import { ExposureActivity, PhaseDefinition, SpeechMilestone } from '../types';

export const PHASES: PhaseDefinition[] = [
  {
    id: 1,
    shortAge: '6–12m',
    title: 'Babbling & Phoneme Tuning',
    subtitle: 'From universal listeners to native sound specialists',
    zoneName: 'Sunlit Quilt Corner',
    spriteKey: 'child_phase1',
    worldX: 430,
    accentColor: 0xe9a23b,
    accentHex: '#e9a23b',
    wizardIntro:
      'At 6 months, babies are "citizens of the world" who can hear sound differences in every human language! Over the next 6 months, Maya’s brain tunes into the exact speech sounds of English and Español spoken around her.',
    glossary: [
      {
        term: 'Phoneme',
        definition: 'The smallest unit of speech sound that changes word meaning (like the /b/ in "bat" vs. /p/ in "pat").',
      },
      {
        term: 'Phoneme Pruning',
        definition: 'Around 10–12 months, the brain focuses sharply on sounds heard regularly at home while letting unused sounds fade.',
      },
    ],
    milestones: [
      {
        id: 'p1_m1',
        phaseId: 1,
        ageLabel: '7 months',
        utterance: '"ba-ba-da-da!"',
        shortLabel: 'ba-ba-da!',
        context: 'Maya shakes her wooden rattle on the quilt and repeats rhythmic consonant-vowel syllables.',
        languageTag: 'EN+ES',
        ruleName: 'Canonical Babbling',
        choices: [
          { id: 'a', label: 'Canonical Babbling (practicing syllable rhythms)', isCorrect: true },
          { id: 'b', label: 'Past-Tense Overgeneralization (-ed rule)', isCorrect: false },
          { id: 'c', label: 'Formal Written Grammar', isCorrect: false },
        ],
        hint: 'Listen to the repeating consonant + vowel pattern ("ba-ba-da-da"). Maya is exercising her speech muscles and rhythm!',
        takeaway:
          'Canonical babbling is a universal milestone around 6–8 months. Babies experiment with timing, pitch, and consonant-vowel syllables long before attaching word meanings.',
        homeTip:
          'Respond to babbles like a real conversation ("Serve and Return")! Smiling and babbling back teaches turn-taking.',
        driftDelta: -10,
        offsetX: -145,
        offsetY: -225,
      },
      {
        id: 'p1_m2',
        phaseId: 1,
        ageLabel: '9 months',
        utterance: '"ma-ma / pa-pa"',
        shortLabel: 'ma-ma!',
        context: 'Maya perks up whenever she hears the crisp English and Spanish consonants her parents use daily.',
        languageTag: 'EN',
        ruleName: 'Native Phoneme Tuning',
        choices: [
          { id: 'a', label: 'Random Imitation Without Pattern', isCorrect: false },
          { id: 'b', label: 'Native Phoneme Tuning (focusing on home sounds)', isCorrect: true },
          { id: 'c', label: 'Plural Rule Extraction (-s)', isCorrect: false },
        ],
        hint: 'Notice how Maya is zeroing in on the exact sounds spoken most often in her home.',
        takeaway:
          'Through statistical learning, infants track which sounds occur frequently around them and tune their auditory cortex to native phonemes.',
        homeTip:
          'Use warm, melodic "parentese" (clear vowels and slower rhythm). Research shows it helps babies map speech sounds faster!',
        driftDelta: -12,
        offsetX: 15,
        offsetY: -275,
      },
      {
        id: 'p1_m3',
        phaseId: 1,
        ageLabel: '11 months',
        utterance: '"rr-r / th-th"',
        shortLabel: 'rr / th!',
        context: 'Because both English and Spanish are spoken warmly at home, Maya keeps distinguishing sounds from both languages!',
        languageTag: 'ES',
        ruleName: 'Dual-Phoneme Preservation',
        choices: [
          { id: 'a', label: 'Language Confusion', isCorrect: false },
          { id: 'b', label: 'Dual-Phoneme Preservation (bilingual sound map)', isCorrect: true },
          { id: 'c', label: 'Delayed Speech Development', isCorrect: false },
        ],
        hint: 'Bilingual babies don’t get confused—they simply keep two sound maps open during the critical period!',
        takeaway:
          'Regular exposure to two languages keeps the critical-period window open for both sound systems, letting bilingual babies natively distinguish phonemes in both languages.',
        homeTip:
          'Live human interaction (singing, talking, reading) beats passive background audio for phoneme tuning.',
        driftDelta: 13,
        offsetX: 165,
        offsetY: -215,
      },
    ],
  },
  {
    id: 2,
    shortAge: '12–24m',
    title: 'First Words & Holophrases',
    subtitle: 'Single words packed with whole-sentence meaning',
    zoneName: 'Storybook Rug',
    spriteKey: 'child_phase2',
    worldX: 1220,
    accentColor: 0x5b8c6a,
    accentHex: '#5b8c6a',
    wizardIntro:
      'Between age 1 and 2, Maya connects sounds to real-world meanings! One single word can express an entire request or idea—psycholinguists call this a holophrase.',
    glossary: [
      {
        term: 'Holophrase',
        definition: 'A single word (like "Up!" or "¡Agua!") used by a toddler to communicate a complete sentence of meaning.',
      },
      {
        term: 'Conceptual Vocabulary',
        definition: 'All the concepts a bilingual child knows across BOTH languages combined—typically equal to or larger than monolingual peers.',
      },
    ],
    milestones: [
      {
        id: 'p2_m1',
        phaseId: 2,
        ageLabel: '14 months',
        utterance: '"¡Agua!"',
        shortLabel: '¡Agua!',
        context: 'Maya points eagerly at her sippy cup on the low table, using one word to mean "Please give me some water!"',
        languageTag: 'ES',
        ruleName: 'Holophrase (One-Word Sentence)',
        choices: [
          { id: 'a', label: 'Holophrase (one word meaning a full sentence)', isCorrect: true },
          { id: 'b', label: 'Irregular Verb Error', isCorrect: false },
          { id: 'c', label: 'Phoneme Pruning', isCorrect: false },
        ],
        hint: 'Maya is using one word plus a point to express an entire sentence ("I want water!").',
        takeaway:
          'Holophrases show that toddlers understand far more about communication and intent than their short vocabulary alone suggests.',
        homeTip:
          'Expand holophrases warmly: when she says "¡Agua!", reply "¡Sí, quieres agua fresca!" to model full sentence structure.',
        driftDelta: 12,
        offsetX: -145,
        offsetY: -235,
      },
      {
        id: 'p2_m2',
        phaseId: 2,
        ageLabel: '18 months',
        utterance: '"More!"',
        shortLabel: 'More!',
        context: 'Maya holds out her picture book after finishing a favorite page, asking you to read it again.',
        languageTag: 'EN',
        ruleName: 'Pragmatic Holophrase',
        choices: [
          { id: 'a', label: 'Plural Overgeneralization', isCorrect: false },
          { id: 'b', label: 'Pragmatic Holophrase (action/request word)', isCorrect: true },
          { id: 'c', label: 'Code-Switching Inhibition', isCorrect: false },
        ],
        hint: 'Here, one single word ("More!") carries the entire request: "Please read that page again!"',
        takeaway:
          'Relational words like "more", "all gone", and "up" are powerful early milestones because toddlers can apply them across dozens of daily routines.',
        homeTip:
          'Pair everyday words with gestures and point to pictures while reading together to accelerate word-object mapping.',
        driftDelta: -13,
        offsetX: 10,
        offsetY: -285,
      },
      {
        id: 'p2_m3',
        phaseId: 2,
        ageLabel: '22 months',
        utterance: '"Perro! Dog!"',
        shortLabel: 'Perro / Dog!',
        context: 'Seeing a puppy in her storybook, Maya proudly names it in both Spanish and English!',
        languageTag: 'EN+ES',
        ruleName: 'Translation Equivalents',
        choices: [
          { id: 'a', label: 'Vocabulary Delay', isCorrect: false },
          { id: 'b', label: 'Translation Equivalents (two labels, one concept)', isCorrect: true },
          { id: 'c', label: 'Canonical Babbling', isCorrect: false },
        ],
        hint: 'Maya knows that the same furry animal has a name in Spanish ("perro") and a name in English ("dog").',
        takeaway:
          'Bilingual toddlers learn translation equivalents early—a big cognitive leap showing they grasp that words are arbitrary symbols, not fixed traits of objects.',
        homeTip:
          'Count BOTH languages when celebrating vocabulary growth! A bilingual toddler’s total conceptual vocabulary is right on track.',
        driftDelta: 10,
        offsetX: 165,
        offsetY: -225,
      },
    ],
  },
  {
    id: 3,
    shortAge: '2–4y',
    title: 'Overgeneralization & Rule Extraction',
    subtitle: 'Smart "mistakes" that prove the brain builds grammar rules!',
    zoneName: 'Play Corner & Park Window',
    spriteKey: 'child_phase3',
    worldX: 2020,
    accentColor: 0xd96b43,
    accentHex: '#d96b43',
    wizardIntro:
      'Welcome to one of linguistics’ coolest discoveries! When a 3-year-old says "I goed to the park" or "two mouses", they didn’t copy that from an adult—their brain automatically extracted the -ed and -s grammar rules!',
    glossary: [
      {
        term: 'Overgeneralization',
        definition: 'Applying a regular grammar rule (like adding -ed for past tense or -s for plurals) even to irregular words ("goed", "mouses").',
      },
      {
        term: 'U-Shaped Learning',
        definition: 'Kids first memorize "went", then extract the -ed rule and say "goed", and finally master both the rule AND its exceptions!',
      },
    ],
    milestones: [
      {
        id: 'p3_m1',
        phaseId: 3,
        ageLabel: '2.5 years',
        utterance: '"I goed to the park!"',
        shortLabel: 'I goed!',
        context: 'Maya beams while telling you about her afternoon on the swings—even though no adult ever said "goed"!',
        languageTag: 'EN',
        ruleName: 'Overgeneralization (-ed Past Tense)',
        choices: [
          { id: 'a', label: 'Overgeneralization (-ed past-tense rule)', isCorrect: true },
          { id: 'b', label: 'Random Careless Mistake', isCorrect: false },
          { id: 'c', label: 'Overgeneralization (-s plural rule)', isCorrect: false },
        ],
        hint: 'Look at the ending "-ed" attached to "go". Maya figured out that English usually adds "-ed" for the past!',
        takeaway:
          'Saying "goed" instead of "went" proves children aren’t just parrots—their brains actively discover productive morphological rules like [verb + -ed].',
        homeTip:
          'Use gentle "Recasting": smile and reply, "Oh, you went to the park! Was it fun?" Modeling works far better than drilling corrections.',
        driftDelta: -14,
        offsetX: -150,
        offsetY: -245,
      },
      {
        id: 'p3_m2',
        phaseId: 3,
        ageLabel: '3 years',
        utterance: '"Look at the two mouses!"',
        shortLabel: 'Two mouses!',
        context: 'Maya points to two tiny storybook mice and adds the regular English plural ending.',
        languageTag: 'EN',
        ruleName: 'Overgeneralization (-s Plural)',
        choices: [
          { id: 'a', label: 'Holophrase Request', isCorrect: false },
          { id: 'b', label: 'Overgeneralization (-s plural rule)', isCorrect: true },
          { id: 'c', label: 'Overgeneralization (-ed past-tense rule)', isCorrect: false },
        ],
        hint: 'Notice how Maya added "-s" to "mouse" to show there are two of them!',
        takeaway:
          'Just like the famous "Wug Test" in linguistics, kids automatically apply the regular "-s" plural rule to irregular nouns ("mouses", "foots") as their grammar system matures.',
        homeTip:
          'Celebrate the logic! Read playful rhyming books that naturally feature irregular plurals like mice, feet, and geese.',
        driftDelta: -12,
        offsetX: 10,
        offsetY: -295,
      },
      {
        id: 'p3_m3',
        phaseId: 3,
        ageLabel: '3.5 years',
        utterance: '"Yo sabo / She breaked it!"',
        shortLabel: 'Yo sabo!',
        context: 'Maya regularizes Spanish "saber" ("yo sabo" instead of "yo sé") and English "break" ("breaked") in the same week!',
        languageTag: 'EN+ES',
        ruleName: 'Cross-Language Rule Extraction',
        choices: [
          { id: 'a', label: 'Cross-Language Rule Extraction', isCorrect: true },
          { id: 'b', label: 'Phoneme Pruning', isCorrect: false },
          { id: 'c', label: 'Canonical Babbling', isCorrect: false },
        ],
        hint: 'Maya is discovering regular verb patterns in BOTH Spanish (-o ending) and English (-ed ending) at the same time!',
        takeaway:
          'Overgeneralization happens in every language—Spanish speakers say "yo sabo" and "ponido" for the exact same reason English speakers say "goed" and "breaked"!',
        homeTip:
          'Play silly story games in both languages—children naturally master irregular exceptions through rich, joyful conversation.',
        driftDelta: 12,
        offsetX: 165,
        offsetY: -235,
      },
    ],
  },
  {
    id: 4,
    shortAge: '4–6y',
    title: 'Bilingual Executive Control',
    subtitle: 'Juggling two languages exercises the brain’s control center!',
    zoneName: 'Craft Table & Story Nook',
    spriteKey: 'child_phase4',
    worldX: 2820,
    accentColor: 0x4a90b8,
    accentHex: '#4a90b8',
    wizardIntro:
      'At ages 4–6, both of Maya’s languages stay active in her brain at once! Choosing the right language for each listener gives her prefrontal cortex a daily workout in focus, inhibition, and flexible task-switching.',
    glossary: [
      {
        term: 'Executive Control',
        definition: 'Brain skills for focusing attention, filtering distractions, and switching smoothly between different rules or tasks.',
      },
      {
        term: 'Code-Switching',
        definition: 'Smoothly blending two languages in one conversation while still obeying the grammar rules of both languages.',
      },
    ],
    milestones: [
      {
        id: 'p4_m1',
        phaseId: 4,
        ageLabel: '4.5 years',
        utterance: '"¡Mira, a blue mariposa!"',
        shortLabel: 'Blue mariposa!',
        context: 'Maya sketches a butterfly and smoothly combines English and Spanish while keeping every grammar rule intact.',
        languageTag: 'EN+ES',
        ruleName: 'Rule-Governed Code-Switching',
        choices: [
          { id: 'a', label: 'Rule-Governed Code-Switching', isCorrect: true },
          { id: 'b', label: 'Forgetting How Grammar Works', isCorrect: false },
          { id: 'c', label: 'Holophrase Stage', isCorrect: false },
        ],
        hint: 'Notice how natural and grammatical the sentence is—bilingual speakers switch only at valid grammar boundaries!',
        takeaway:
          'Code-switching is a sign of linguistic agility, not confusion. Bilingual children obey subtle syntactic constraints from both languages simultaneously.',
        homeTip:
          'Value code-switching as creative communication while also enjoying dedicated storytimes in each language to build deep vocabulary.',
        driftDelta: 12,
        offsetX: -145,
        offsetY: -245,
      },
      {
        id: 'p4_m2',
        phaseId: 4,
        ageLabel: '5 years',
        utterance: '"Abuela, ¿quieres té?"',
        shortLabel: '¿Quieres té?',
        context: 'Maya turns from her English-speaking friend to her Spanish-speaking grandmother and switches languages effortlessly.',
        languageTag: 'ES',
        ruleName: 'Language Inhibition & Audience Control',
        choices: [
          { id: 'a', label: 'Overgeneralization (-ed rule)', isCorrect: false },
          { id: 'b', label: 'Language Inhibition & Audience Control', isCorrect: true },
          { id: 'c', label: 'Canonical Babbling', isCorrect: false },
        ],
        hint: 'Maya actively holds back English while activating Spanish just for Abuela—pure prefrontal focus!',
        takeaway:
          'Constantly selecting the right language for each listener trains inhibitory control—the brain’s ability to stay focused and filter out competing information.',
        homeTip:
          'Family routines (like speaking Spanish with grandparents or during dinner) give kids meaningful, joyful reasons to practice switching.',
        driftDelta: 13,
        offsetX: 10,
        offsetY: -295,
      },
      {
        id: 'p4_m3',
        phaseId: 4,
        ageLabel: '6 years',
        utterance: '"First we draw, luego pintamos!"',
        shortLabel: 'Draw & Pintamos!',
        context: 'Maya plans a craft project with friends, switching smoothly between two rule systems and explaining steps clearly.',
        languageTag: 'EN+ES',
        ruleName: 'Cognitive Task-Switching',
        choices: [
          { id: 'a', label: 'Cognitive Task-Switching (Executive Control)', isCorrect: true },
          { id: 'b', label: 'Phoneme Pruning', isCorrect: false },
          { id: 'c', label: 'Single-Word Holophrase', isCorrect: false },
        ],
        hint: 'Managing two full language systems strengthens mental flexibility and shifting between rules!',
        takeaway:
          'By age 6, Maya has mastered native phonemes, regular & irregular grammar, and bilingual executive control—equipping her with lasting cognitive flexibility.',
        homeTip:
          'Encourage bilingual storytelling, board games, and reading aloud as she enters elementary school to keep both languages thriving!',
        driftDelta: -10,
        offsetX: 165,
        offsetY: -240,
      },
    ],
  },
];

export const ALL_MILESTONES: SpeechMilestone[] = PHASES.flatMap((p) => p.milestones);

export const MILESTONE_BY_ID: Record<string, SpeechMilestone> = Object.fromEntries(
  ALL_MILESTONES.map((m) => [m.id, m]),
);

export const EXPOSURE_ACTIVITIES: Record<ExposureActivity['id'], ExposureActivity> = {
  story_en: {
    id: 'story_en',
    label: 'Storytime (EN)',
    effectText: '+English Exposure',
    balanceShift: -12,
    centerPull: 0,
    focusBonus: 10,
    toastMessage: '📖 Cozy English Storytime! English exposure grew.',
  },
  story_es: {
    id: 'story_es',
    label: 'Cuento (ES)',
    effectText: '+Español Exposure',
    balanceShift: 12,
    centerPull: 0,
    focusBonus: 10,
    toastMessage: '📚 ¡Hora del Cuento! Español exposure grew.',
  },
  song_bi: {
    id: 'song_bi',
    label: 'Bilingual Song',
    effectText: 'Gently Balances EN & ES',
    balanceShift: 0,
    centerPull: 10,
    focusBonus: 15,
    toastMessage: '🎵 Joyful Bilingual Song! Both languages harmonized.',
  },
  dinner_bi: {
    id: 'dinner_bi',
    label: 'Family Dinner',
    effectText: 'Strong Balance + Focus',
    balanceShift: 0,
    centerPull: 16,
    focusBonus: 20,
    toastMessage: '🍽️ Warm Bilingual Family Dinner! Executive focus boosted.',
  },
};

export const WORLD_WIDTH = 3300;
export const SWEET_SPOT_MIN = 40;
export const SWEET_SPOT_MAX = 60;

export function isBalanceInSweetSpot(balance: number): boolean {
  return balance >= SWEET_SPOT_MIN && balance <= SWEET_SPOT_MAX;
}
