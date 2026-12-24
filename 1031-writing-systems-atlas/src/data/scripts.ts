import { GuideModalPayload, ScriptFamilyDef, ScriptFamilyId, ShiftDef, WordEntry } from '../types';

export const SCRIPT_FAMILIES: Record<ScriptFamilyId, ScriptFamilyDef> = {
  logogram: {
    id: 'logogram',
    name: 'Logograms',
    shortName: 'Logogram',
    keyNumber: 1,
    colorHex: '#b83b2e',
    colorInt: 0xb83b2e,
    emblem: '字',
    tagline: 'Meaning + Sound Blocks',
    plainDefinition:
      'Each character encodes a whole word or meaningful unit (morpheme) together with its sound—like Chinese Hanzi.',
    realWorldExample: 'Chinese Hanzi & Japanese Kanji',
    anatomyExample: '山 (shān = mountain) · 你好 (nǐ hǎo = hello)',
    anatomyNote:
      'One compact square block carries both a core meaning and a spoken syllable, rather than spelling out individual A-B-C letters.',
    acousticDescription: 'Deep resonant bell chord — meaning and sound fused in one unified strike.',
    sortingTip: 'Look for dense, balanced square characters where just 1–4 blocks hold a full greeting or city name.'
  },
  syllabary: {
    id: 'syllabary',
    name: 'Syllabaries',
    shortName: 'Syllabary',
    keyNumber: 2,
    colorHex: '#2b4b7a',
    colorInt: 0x2b4b7a,
    emblem: 'か',
    tagline: 'Whole Syllable Signs',
    plainDefinition:
      'Each symbol stands for one complete spoken syllable (like ka, ki, ku, or sa), not a single consonant or vowel—like Japanese Kana.',
    realWorldExample: 'Japanese Hiragana & Katakana, Cherokee',
    anatomyExample: 'さ + く + ら  →  sa-ku-ra (cherry blossom)',
    anatomyNote:
      'You cannot split さ (sa) into a separate "s" piece and "a" piece—the whole brushstroke is the syllable "sa".',
    acousticDescription: 'Crisp, even wooden beats — one steady pulse per syllable (ka-ki-ku).',
    sortingTip: 'Watch for flowing Hiragana or crisp angular Katakana where every character equals one spoken beat.'
  },
  abjad: {
    id: 'abjad',
    name: 'Abjads',
    shortName: 'Abjad',
    keyNumber: 3,
    colorHex: '#2b6f5c',
    colorInt: 0x2b6f5c,
    emblem: 'س',
    tagline: 'Consonant Skeletons',
    plainDefinition:
      'Letters mainly write the consonants, while short vowels are left out or shown with tiny optional marks—like Arabic and Hebrew.',
    realWorldExample: 'Arabic & Hebrew scripts (read right-to-left)',
    anatomyExample: 'سلام  →  s-l-ā-m  (salām = peace / hello)',
    anatomyNote:
      'Think of reading "WTR" as "water"—fluent readers fill in the short vowels from context and root patterns!',
    acousticDescription: 'Dry plucked consonant root strokes with airy pauses where short vowels are omitted.',
    sortingTip: 'Spot flowing connected Arabic or squared Hebrew letters built around a strong consonant skeleton.'
  },
  abugida: {
    id: 'abugida',
    name: 'Abugidas',
    shortName: 'Abugida',
    keyNumber: 4,
    colorHex: '#6d3d68',
    colorInt: 0x6d3d68,
    emblem: 'क',
    tagline: 'Consonant Core + Vowel Marks',
    plainDefinition:
      'Every consonant letter already includes a default vowel ("a"), and small diacritic marks attach above, below, or beside it to change the vowel.',
    realWorldExample: 'Devanagari (Hindi/Sanskrit), Burmese, Geʽez',
    anatomyExample: 'क (ka) → कि (ki) → कु (ku) · नमस्ते (namaste)',
    anatomyNote:
      'Unlike an alphabet, the vowel isn’t a full standalone letter—it orbits the consonant core like a satellite mark!',
    acousticDescription: 'Warm drone core with bright orbiting grace-note chimes representing attached vowel diacritics.',
    sortingTip: 'Look for Devanagari’s top connecting bar (shirorekha) or rounded Burmese loops with orbiting vowel hooks.'
  },
  alphabet: {
    id: 'alphabet',
    name: 'Alphabets',
    shortName: 'Alphabet',
    keyNumber: 5,
    colorHex: '#b56528',
    colorInt: 0xb56528,
    emblem: 'A',
    tagline: 'Separate Consonants & Vowels',
    plainDefinition:
      'Consonants and vowels each get their own equal, independent letters arranged side-by-side—like Latin, Greek, and Cyrillic.',
    realWorldExample: 'Latin (English/Spanish), Greek, Cyrillic, Hangul',
    anatomyExample: 'P - a - r - i - s  (5 equal C & V letters)',
    anatomyNote:
      'Every consonant and every vowel sits on the baseline as its own standalone character.',
    acousticDescription: 'Clear alternating paired tones — separate consonant and vowel notes side by side.',
    sortingTip: 'Every vowel (A, E, I, O, U) has its own full-sized letter right next to the consonants.'
  }
};

export const FAMILY_ORDER: ScriptFamilyId[] = [
  'logogram',
  'syllabary',
  'abjad',
  'abugida',
  'alphabet'
];

export const WORD_ENTRIES: WordEntry[] = [
  // --- LOGOGRAMS (Chinese Hanzi) ---
  {
    id: 'logo_nihao',
    family: 'logogram',
    scriptText: '你好',
    pronunciation: 'nǐ hǎo',
    meaning: 'Hello (lit. "you good")',
    language: 'Mandarin Chinese',
    category: 'greeting',
    structureHint: '2 meaning+sound blocks',
    outageHint: '2 unified meaning-blocks: "you" + "good"',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'logo_beijing',
    family: 'logogram',
    scriptText: '北京',
    pronunciation: 'Běijīng',
    meaning: 'Beijing (lit. "North Capital")',
    language: 'Mandarin Chinese',
    category: 'place',
    structureHint: '2 meaning+sound blocks',
    outageHint: '2 meaning-blocks: "north" + "capital"',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'logo_shanghai',
    family: 'logogram',
    scriptText: '上海',
    pronunciation: 'Shànghǎi',
    meaning: 'Shanghai (lit. "Upon the Sea")',
    language: 'Mandarin Chinese',
    category: 'place',
    structureHint: '2 meaning+sound blocks',
    outageHint: '2 meaning-blocks: "upon" + "sea"',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'logo_xiexie',
    family: 'logogram',
    scriptText: '谢谢',
    pronunciation: 'xièxie',
    meaning: 'Thank you',
    language: 'Mandarin Chinese',
    category: 'greeting',
    structureHint: '2 repeated meaning blocks',
    outageHint: 'Doubled meaning-block for gratitude',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'logo_zhongguo',
    family: 'logogram',
    scriptText: '中国',
    pronunciation: 'Zhōngguó',
    meaning: 'China (lit. "Middle Kingdom")',
    language: 'Mandarin Chinese',
    category: 'place',
    structureHint: '2 meaning+sound blocks',
    outageHint: '2 meaning-blocks: "center" + "nation"',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'logo_kafei_loan',
    family: 'logogram',
    scriptText: '咖啡',
    pronunciation: 'kāfēi',
    meaning: 'Coffee (loanword in Hanzi)',
    language: 'Mandarin Chinese',
    category: 'word',
    structureHint: '2 Hanzi blocks (mouth radical)',
    outageHint: 'Sounds like "coffee", encoded in 2 meaning-sound blocks',
    hazard: 'loanword',
    hazardNote: 'Loanword alert! It sounds like "coffee", but it is written using Chinese Logograms (Hanzi)!',
    minShift: 2
  },
  {
    id: 'logo_tokyo_kanji',
    family: 'logogram',
    scriptText: '東京',
    pronunciation: 'Tōkyō',
    meaning: 'Tokyo (lit. "East Capital")',
    language: 'Japanese Kanji',
    category: 'place',
    structureHint: '2 Kanji meaning blocks',
    outageHint: 'Japanese city written in 2 Kanji meaning-blocks ("east" + "capital")',
    hazard: 'false_cognate',
    hazardNote: 'Tricky! Tokyo is in Japan, but 東+京 are Kanji Logograms (not Kana syllabary)!',
    minShift: 3
  },

  // --- ALPHABETS (Latin & Greek/Cyrillic examples) ---
  {
    id: 'alpha_hello',
    family: 'alphabet',
    scriptText: 'Hello',
    pronunciation: 'he-lo',
    meaning: 'Hello',
    language: 'English (Latin)',
    category: 'greeting',
    structureHint: '5 separate C & V letters',
    outageHint: '5 individual consonant & vowel letters side by side',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'alpha_paris',
    family: 'alphabet',
    scriptText: 'Paris',
    pronunciation: 'pa-ris',
    meaning: 'Paris (Capital of France)',
    language: 'French (Latin)',
    category: 'place',
    structureHint: '5 separate C & V letters',
    outageHint: 'C-V-C-V-C separate equal letters',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'alpha_hola',
    family: 'alphabet',
    scriptText: 'Hola',
    pronunciation: 'o-la',
    meaning: 'Hello',
    language: 'Spanish (Latin)',
    category: 'greeting',
    structureHint: '4 separate C & V letters',
    outageHint: '4 individual baseline letters (H-o-l-a)',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'alpha_athens',
    family: 'alphabet',
    scriptText: 'Αθήνα',
    pronunciation: 'A-thí-na',
    meaning: 'Athens (Capital of Greece)',
    language: 'Greek Alphabet',
    category: 'place',
    structureHint: '5 separate Greek C & V letters',
    outageHint: 'Greek alphabet: separate letters for A, th, i, n, a',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'alpha_nairobi',
    family: 'alphabet',
    scriptText: 'Nairobi',
    pronunciation: 'nai-ro-bi',
    meaning: 'Nairobi (Capital of Kenya)',
    language: 'Swahili / English (Latin)',
    category: 'place',
    structureHint: '7 separate C & V letters',
    outageHint: '7 standalone consonant and vowel letters',
    hazard: 'none',
    minShift: 1
  },
  {
    id: 'alpha_sushi_loan',
    family: 'alphabet',
    scriptText: 'Sushi',
    pronunciation: 'su-shi',
    meaning: 'Sushi (Japanese word in Latin)',
    language: 'English (Latin)',
    category: 'word',
    structureHint: '5 separate Latin letters',
    outageHint: 'Borrowed from Japanese, spelled with 5 separate C & V letters',
    hazard: 'loanword',
    hazardNote: 'Loanword alert! "Sushi" is a Japanese word, but here it is spelled with the Latin Alphabet!',
    minShift: 2
  },
  {
    id: 'alpha_safari_loan',
    family: 'alphabet',
    scriptText: 'Safari',
    pronunciation: 'sa-fa-ri',
    meaning: 'Journey (Swahili/Arabic origin in Latin)',
    language: 'English (Latin)',
    category: 'word',
    structureHint: '6 separate Latin letters',
    outageHint: 'Borrowed word spelled with equal C-V-C-V-C-V letters',
    hazard: 'loanword',
    hazardNote: 'Loanword alert! Originated from Arabic/Swahili, but written here in the Latin Alphabet!',
    minShift: 3
  },

  // --- SYLLABARIES (Japanese Hiragana & Katakana) ---
  {
    id: 'syl_konnichiwa',
    family: 'syllabary',
    scriptText: 'こんにちは',
    pronunciation: 'ko-n-ni-chi-wa',
    meaning: 'Hello / Good afternoon',
    language: 'Japanese Hiragana',
    category: 'greeting',
    structureHint: '5 whole-syllable Kana signs',
    outageHint: '5 even syllable pulses: ko-n-ni-chi-wa',
    hazard: 'none',
    minShift: 2
  },
  {
    id: 'syl_sakura',
    family: 'syllabary',
    scriptText: 'さくら',
    pronunciation: 'sa-ku-ra',
    meaning: 'Cherry blossom',
    language: 'Japanese Hiragana',
    category: 'word',
    structureHint: '3 whole-syllable signs (sa+ku+ra)',
    outageHint: '3 even syllable beats: sa · ku · ra',
    hazard: 'none',
    minShift: 2
  },
  {
    id: 'syl_osaka',
    family: 'syllabary',
    scriptText: 'おおさか',
    pronunciation: 'o-o-sa-ka',
    meaning: 'Osaka (City in Japan)',
    language: 'Japanese Hiragana',
    category: 'place',
    structureHint: '4 whole-syllable Kana signs',
    outageHint: '4 steady syllable signs: o · o · sa · ka',
    hazard: 'none',
    minShift: 2
  },
  {
    id: 'syl_arigato',
    family: 'syllabary',
    scriptText: 'ありがとう',
    pronunciation: 'a-ri-ga-to-u',
    meaning: 'Thank you',
    language: 'Japanese Hiragana',
    category: 'greeting',
    structureHint: '5 whole-syllable Kana signs',
    outageHint: '5 even syllable pulses: a-ri-ga-to-u',
    hazard: 'none',
    minShift: 2
  },
  {
    id: 'syl_kohi_loan',
    family: 'syllabary',
    scriptText: 'コーヒー',
    pronunciation: 'kō-hī',
    meaning: 'Coffee (loanword in Katakana)',
    language: 'Japanese Katakana',
    category: 'word',
    structureHint: 'Katakana syllable signs',
    outageHint: 'Loanword "coffee" encoded as Japanese Katakana syllable beats',
    hazard: 'loanword',
    hazardNote: 'Loanword alert! "Kōhī" sounds like English "coffee", but Katakana is a Syllabary!',
    minShift: 2
  },
  {
    id: 'syl_tokyo_kana',
    family: 'syllabary',
    scriptText: 'とうきょう',
    pronunciation: 'to-u-kyo-u',
    meaning: 'Tokyo (spelled in Hiragana)',
    language: 'Japanese Hiragana',
    category: 'place',
    structureHint: '4 Hiragana syllable signs',
    outageHint: 'City name spelled purely in Hiragana syllable beats',
    hazard: 'false_cognate',
    hazardNote: 'Look closely! Unlike 東京 (Kanji Logogram), とうきょう uses Hiragana Syllabary signs!',
    minShift: 3
  },

  // --- ABJADS (Arabic & Hebrew) ---
  {
    id: 'abj_salam',
    family: 'abjad',
    scriptText: 'سلام',
    pronunciation: 's-l-ā-m (salām)',
    meaning: 'Peace / Hello',
    language: 'Arabic',
    category: 'greeting',
    structureHint: 'Consonant root s-l-m',
    outageHint: 'Consonant skeleton S-L-M (short vowels omitted)',
    hazard: 'none',
    minShift: 3
  },
  {
    id: 'abj_cairo',
    family: 'abjad',
    scriptText: 'القاهرة',
    pronunciation: 'al-q-h-r-h (Al-Qāhira)',
    meaning: 'Cairo (Capital of Egypt)',
    language: 'Arabic',
    category: 'place',
    structureHint: 'Connected consonant skeleton',
    outageHint: 'Right-to-left consonant root for Cairo',
    hazard: 'none',
    minShift: 3
  },
  {
    id: 'abj_marhaba',
    family: 'abjad',
    scriptText: 'مرحبا',
    pronunciation: 'm-r-ḥ-b-ā (marḥaban)',
    meaning: 'Welcome / Hello',
    language: 'Arabic',
    category: 'greeting',
    structureHint: 'Consonant skeleton m-r-ḥ-b',
    outageHint: 'Consonant root M-R-H-B with unwritten short "a"s',
    hazard: 'none',
    minShift: 3
  },
  {
    id: 'abj_shalom',
    family: 'abjad',
    scriptText: 'שלום',
    pronunciation: 'sh-l-w-m (shalōm)',
    meaning: 'Peace / Hello',
    language: 'Hebrew',
    category: 'greeting',
    structureHint: 'Hebrew consonant root sh-l-m',
    outageHint: 'Hebrew consonant skeleton SH-L-M (vowels omitted)',
    hazard: 'none',
    minShift: 3
  },
  {
    id: 'abj_baghdad',
    family: 'abjad',
    scriptText: 'بغداد',
    pronunciation: 'b-gh-d-ā-d (Baghdād)',
    meaning: 'Baghdad (Capital of Iraq)',
    language: 'Arabic',
    category: 'place',
    structureHint: 'Consonant skeleton b-gh-d-d',
    outageHint: 'Consonant root B-GH-D-D (short vowel implied)',
    hazard: 'none',
    minShift: 3
  },
  {
    id: 'abj_tilifun_loan',
    family: 'abjad',
    scriptText: 'تلفون',
    pronunciation: 't-l-f-ū-n (tilifūn)',
    meaning: 'Telephone (loanword in Arabic)',
    language: 'Arabic',
    category: 'word',
    structureHint: 'Consonant skeleton t-l-f-n',
    outageHint: 'Loanword "telephone" stripped to consonant skeleton T-L-F-N',
    hazard: 'loanword',
    hazardNote: 'Loanword alert! It sounds like "telephone", written as an Arabic Abjad consonant skeleton!',
    minShift: 3
  },

  // --- ABUGIDAS (Devanagari & Burmese) ---
  {
    id: 'abu_namaste',
    family: 'abugida',
    scriptText: 'नमस्ते',
    pronunciation: 'na-ma-stē',
    meaning: 'Hello / Respectful greeting',
    language: 'Hindi (Devanagari)',
    category: 'greeting',
    structureHint: 'Consonant cores + top "e" mark',
    outageHint: 'Consonant cores with built-in "a" + orbiting "e" mark',
    hazard: 'none',
    minShift: 4
  },
  {
    id: 'abu_delhi',
    family: 'abugida',
    scriptText: 'दिल्ली',
    pronunciation: 'di-llī',
    meaning: 'Delhi (Capital of India)',
    language: 'Hindi (Devanagari)',
    category: 'place',
    structureHint: 'Consonant cores + side "i" hooks',
    outageHint: 'Consonant cores with orbiting left & right "i" vowel hooks',
    hazard: 'none',
    minShift: 4
  },
  {
    id: 'abu_mumbai',
    family: 'abugida',
    scriptText: 'मुंबई',
    pronunciation: 'mu-m-ba-ī',
    meaning: 'Mumbai (City in India)',
    language: 'Hindi (Devanagari)',
    category: 'place',
    structureHint: 'Consonant core + lower "u" curl',
    outageHint: 'Consonant core with attached lower "u" vowel diacritic',
    hazard: 'none',
    minShift: 4
  },
  {
    id: 'abu_mingalaba',
    family: 'abugida',
    scriptText: 'မင်္ဂလာပါ',
    pronunciation: 'min-ga-la-ba',
    meaning: 'Hello / Auspiciousness to you',
    language: 'Burmese',
    category: 'greeting',
    structureHint: 'Rounded consonant cores + vowel marks',
    outageHint: 'Burmese consonant circles with orbiting vowel strokes',
    hazard: 'none',
    minShift: 4
  },
  {
    id: 'abu_yangon',
    family: 'abugida',
    scriptText: 'ရန်ကုန်',
    pronunciation: 'yan-gon',
    meaning: 'Yangon (City in Myanmar)',
    language: 'Burmese',
    category: 'place',
    structureHint: 'Consonant cores + lower vowel mark',
    outageHint: 'Burmese consonant cores with attached vowel diacritics',
    hazard: 'none',
    minShift: 4
  },
  {
    id: 'abu_computer_loan',
    family: 'abugida',
    scriptText: 'कंप्यूटर',
    pronunciation: 'ka-m-pyū-ṭa-r',
    meaning: 'Computer (loanword in Devanagari)',
    language: 'Hindi (Devanagari)',
    category: 'word',
    structureHint: 'Consonant cores + orbiting marks',
    outageHint: 'Loanword "computer" built from consonant cores + vowel marks',
    hazard: 'loanword',
    hazardNote: 'Loanword alert! Sounds like English "computer", written in Devanagari Abugida!',
    minShift: 4
  },
  {
    id: 'abu_dhanyavad',
    family: 'abugida',
    scriptText: 'धन्यवाद',
    pronunciation: 'dha-nya-vā-d',
    meaning: 'Thank you',
    language: 'Hindi (Devanagari)',
    category: 'greeting',
    structureHint: 'Consonant cores + side "ā" bar',
    outageHint: 'Devanagari consonant cores with default "a" + side vowel bar',
    hazard: 'none',
    minShift: 4
  }
];

export const SHIFTS: ShiftDef[] = [
  {
    shiftNumber: 1,
    title: 'Foundations of Script',
    subtitle: 'Logograms vs. Alphabets',
    activeFamilies: ['logogram', 'alphabet'],
    targetSorts: 6,
    beltSpeed: 48,
    spawnInterval: 4.0,
    loanwordChance: 0,
    falseCognateChance: 0,
    hasPowerOutage: false
  },
  {
    shiftNumber: 2,
    title: 'Syllable Pulses & Loanwords',
    subtitle: '+ Syllabaries & Loanword Hazards',
    activeFamilies: ['logogram', 'syllabary', 'alphabet'],
    targetSorts: 8,
    beltSpeed: 54,
    spawnInterval: 3.7,
    loanwordChance: 0.25,
    falseCognateChance: 0,
    hasPowerOutage: false
  },
  {
    shiftNumber: 3,
    title: 'Consonant Roots & Lookalikes',
    subtitle: '+ Abjads & False Cognates',
    activeFamilies: ['logogram', 'syllabary', 'abjad', 'alphabet'],
    targetSorts: 10,
    beltSpeed: 58,
    spawnInterval: 3.5,
    loanwordChance: 0.2,
    falseCognateChance: 0.22,
    hasPowerOutage: false
  },
  {
    shiftNumber: 4,
    title: 'Orbiting Vowels & Dimmed Lanterns',
    subtitle: 'All 5 Families + Archival Power Outage',
    activeFamilies: ['logogram', 'syllabary', 'abjad', 'abugida', 'alphabet'],
    targetSorts: 11,
    beltSpeed: 62,
    spawnInterval: 3.4,
    loanwordChance: 0.2,
    falseCognateChance: 0.15,
    hasPowerOutage: true,
    outageAtSortIndex: 5,
    outageDurationSorts: 3
  },
  {
    shiftNumber: 5,
    title: 'Grand Curator’s Archive',
    subtitle: 'Full Global Mastery Challenge',
    activeFamilies: ['logogram', 'syllabary', 'abjad', 'abugida', 'alphabet'],
    targetSorts: 14,
    beltSpeed: 70,
    spawnInterval: 3.1,
    loanwordChance: 0.24,
    falseCognateChance: 0.2,
    hasPowerOutage: true,
    outageAtSortIndex: 7,
    outageDurationSorts: 4
  }
];

export const CONCEPT_GUIDES: Record<string, GuideModalPayload> = {
  family_logogram: {
    id: 'family_logogram',
    badge: 'Script Family 1',
    badgeColor: '#b83b2e',
    title: 'Logograms (Meaning + Sound)',
    body: SCRIPT_FAMILIES.logogram.plainDefinition,
    exampleGlyph: SCRIPT_FAMILIES.logogram.anatomyExample,
    exampleNote: SCRIPT_FAMILIES.logogram.anatomyNote,
    tip: `Curator Tip: ${SCRIPT_FAMILIES.logogram.sortingTip}`
  },
  family_alphabet: {
    id: 'family_alphabet',
    badge: 'Script Family 5',
    badgeColor: '#b56528',
    title: 'Alphabets (Separate Consonants & Vowels)',
    body: SCRIPT_FAMILIES.alphabet.plainDefinition,
    exampleGlyph: SCRIPT_FAMILIES.alphabet.anatomyExample,
    exampleNote: SCRIPT_FAMILIES.alphabet.anatomyNote,
    tip: `Curator Tip: ${SCRIPT_FAMILIES.alphabet.sortingTip}`
  },
  family_syllabary: {
    id: 'family_syllabary',
    badge: 'New Script Family',
    badgeColor: '#2b4b7a',
    title: 'Syllabaries (Whole Syllable Signs)',
    body: SCRIPT_FAMILIES.syllabary.plainDefinition,
    exampleGlyph: SCRIPT_FAMILIES.syllabary.anatomyExample,
    exampleNote: SCRIPT_FAMILIES.syllabary.anatomyNote,
    tip: `Curator Tip: ${SCRIPT_FAMILIES.syllabary.sortingTip}`
  },
  family_abjad: {
    id: 'family_abjad',
    badge: 'New Script Family',
    badgeColor: '#2b6f5c',
    title: 'Abjads (Consonant Skeletons)',
    body: SCRIPT_FAMILIES.abjad.plainDefinition,
    exampleGlyph: SCRIPT_FAMILIES.abjad.anatomyExample,
    exampleNote: SCRIPT_FAMILIES.abjad.anatomyNote,
    tip: `Curator Tip: ${SCRIPT_FAMILIES.abjad.sortingTip}`
  },
  family_abugida: {
    id: 'family_abugida',
    badge: 'New Script Family',
    badgeColor: '#6d3d68',
    title: 'Abugidas (Consonant Core + Vowel Marks)',
    body: SCRIPT_FAMILIES.abugida.plainDefinition,
    exampleGlyph: SCRIPT_FAMILIES.abugida.anatomyExample,
    exampleNote: SCRIPT_FAMILIES.abugida.anatomyNote,
    tip: `Curator Tip: ${SCRIPT_FAMILIES.abugida.sortingTip}`
  },
  hazard_loanword: {
    id: 'hazard_loanword',
    badge: 'Sorting Hazard',
    badgeColor: '#b83b2e',
    title: 'Watch Out for Loanwords!',
    body: 'Languages borrow words from each other all the time—like "coffee" or "sushi". A wax-sealed Loanword scroll sounds familiar, so it can trick you into picking the wrong gate!',
    exampleGlyph: 'コーヒー (kōhī = coffee)',
    exampleNote: 'Even though it sounds like English "coffee", it is written in Japanese Katakana—so route it to Syllabaries!',
    tip: 'Always sort by HOW the script encodes speech, not by which language originally invented the word.'
  },
  hazard_false_cognate: {
    id: 'hazard_false_cognate',
    badge: 'Sorting Hazard',
    badgeColor: '#9e2d22',
    title: 'Watch Out for Script Lookalikes!',
    body: 'Some places and languages use more than one writing system! For example, Tokyo can be written in Kanji (Logograms) OR Hiragana (Syllabary).',
    exampleGlyph: '東京 (Logogram)  vs.  とうきょう (Syllabary)',
    exampleNote: 'Same city, same pronunciation—completely different writing architecture!',
    tip: 'Inspect the characters closely before pulling the sorting lever.'
  },
  event_power_outage: {
    id: 'event_power_outage',
    badge: 'Archival Event',
    badgeColor: '#2b4b7a',
    title: 'Archival Power Outage!',
    body: 'The archive lanterns have flickered out, veiling the ink on incoming scrolls! Rely on the structural clue and the musical acoustic signature of each writing system.',
    exampleGlyph: '🔔 Bell = Logogram · 🥁 Beats = Syllabary · 🎻 Plucked = Abjad · 🎶 Drone+Chime = Abugida · 🎹 Pairs = Alphabet',
    exampleNote: 'Tap "Cue" (or press R) anytime to replay the current scroll’s acoustic pattern.',
    tip: 'Complete a few outage scrolls to restore full lantern light!'
  }
};
