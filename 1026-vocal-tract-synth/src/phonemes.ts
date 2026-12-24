import type { Acoustics, ConceptId, ConceptInfo, PhonemeTarget, TractState } from './types';

export const CONCEPTS: Record<ConceptId, ConceptInfo> = {
  voicing: {
    id: 'voicing',
    eyebrow: 'Concept 1 · Larynx & Voicing',
    title: 'Voiced vs. Voiceless Sounds',
    body: 'Inside your throat sit two elastic bands called vocal cords. When air rushes past them while they stay open, you get a whispery voiceless sound like /s/. When they close and vibrate, you add a buzzing hum—turning /s/ into /z/!',
    tryIt: 'Try it right now: gently place two fingers on your throat and say "ssssss" then "zzzzzz". Feel the buzz switch on and off? That is voicing!',
  },
  formants: {
    id: 'formants',
    eyebrow: 'Concept 2 · Acoustic Formants',
    title: 'How Vowels Shape Sound Waves',
    body: 'Your mouth and throat act like a customizable musical tube. Raising or lowering your tongue changes the lowest resonant wave (F1), while sliding your tongue forward or back shifts the second wave (F2). Together, these formant peaks create every vowel!',
    tryIt: 'Watch the F1 and F2 bars on the oscilloscope as you drag the tongue around the open mouth space.',
  },
  rounding: {
    id: 'rounding',
    eyebrow: 'Concept 3 · Lip Rounding',
    title: 'Pursing the Lips Lengthens the Tube',
    body: 'Just like a longer flute plays a lower note, rounding your lips forward makes your vocal tract slightly longer. That lowers the upper formant frequencies (F2 & F3)—letting French speakers make /y/ by keeping an /i/ tongue with /u/ lips!',
    tryIt: 'Toggle Lips between Spread and Rounded while holding a vowel to hear the resonant tone deepen.',
  },
  nasalization: {
    id: 'nasalization',
    eyebrow: 'Concept 4 · The Velum Trapdoor',
    title: 'Oral vs. Nasal Airflow',
    body: 'At the back of the roof of your mouth hangs a soft muscular flap called the velum. Normally it lifts up to seal off your nose. Lower it, and sound waves resonate through your nasal cavity to make /m/, /n/, and /ŋ/!',
    tryIt: 'Pinch your nose and try to hum "mmmm"—the sound stops immediately because nasal sounds need the velum open!',
  },
  place: {
    id: 'place',
    eyebrow: 'Concept 5 · Place of Articulation',
    title: 'One Instrument, Every Language',
    body: 'Human languages use the exact same vocal tract, just tuned to different articulation spots: Bilabial (lips), Dental (teeth), Alveolar (ridge), Palatal (hard roof), and Velar (soft back roof).',
    tryIt: 'Explore cross-linguistic phonemes from Burmese, Japanese, French, and English by matching each target wave.',
  },
};

export const PHONEMES: PhonemeTarget[] = [
  {
    id: 'en_s',
    ipa: '/s/',
    language: 'English',
    exampleWord: '"sun"',
    name: 'Voiceless Alveolar Fricative',
    hint: 'Drag tongue tip up to the Alveolar Ridge (top-front). Keep Vocal Cords OFF.',
    target: { tongueX: 0.30, tongueY: 0.92, voiced: false, nasal: false, rounded: false },
    tongueTolerance: 0.16,
    introConcept: 'voicing',
    tutorialPrompt: 'Step 1: Drag the glowing tongue handle up to the Alveolar Ridge (amber ring) to hiss /s/!',
  },
  {
    id: 'en_z',
    ipa: '/z/',
    language: 'English',
    exampleWord: '"zoo"',
    name: 'Voiced Alveolar Fricative',
    hint: 'Keep your tongue at the Alveolar Ridge, and flip Vocal Cords ON to buzz!',
    target: { tongueX: 0.30, tongueY: 0.92, voiced: true, nasal: false, rounded: false },
    tongueTolerance: 0.16,
    tutorialPrompt: 'Step 2: Keep the tongue right where it is—tap the Vocal Cords switch to turn /s/ into /z/!',
  },
  {
    id: 'en_i',
    ipa: '/i/',
    language: 'English',
    exampleWord: '"see"',
    name: 'High Front Unrounded Vowel',
    hint: 'Slide tongue High & Front (just below the roof), Voiced ON, Lips Spread.',
    target: { tongueX: 0.24, tongueY: 0.72, voiced: true, nasal: false, rounded: false },
    tongueTolerance: 0.17,
    introConcept: 'formants',
    tutorialPrompt: 'Lower the tongue slightly from the roof into the High Front zone to resonate a clear /i/ vowel.',
  },
  {
    id: 'ja_a',
    ipa: '/a/',
    language: 'Japanese',
    exampleWord: '"aka" (red)',
    name: 'Open Central Vowel',
    hint: 'Drop tongue Low & Central to open the mouth wide. Voiced ON, Oral, Spread.',
    target: { tongueX: 0.50, tongueY: 0.14, voiced: true, nasal: false, rounded: false },
    tongueTolerance: 0.18,
  },
  {
    id: 'en_u',
    ipa: '/u/',
    language: 'English',
    exampleWord: '"moon"',
    name: 'High Back Rounded Vowel',
    hint: 'Pull tongue High & Back, Voiced ON, and switch Lips to Rounded.',
    target: { tongueX: 0.80, tongueY: 0.72, voiced: true, nasal: false, rounded: true },
    tongueTolerance: 0.17,
    introConcept: 'rounding',
  },
  {
    id: 'fr_y',
    ipa: '/y/',
    language: 'French',
    exampleWord: '"lune" (moon)',
    name: 'High Front Rounded Vowel',
    hint: 'Tongue High & Front like /i/, but keep Lips Rounded like /u/! Voiced ON.',
    target: { tongueX: 0.24, tongueY: 0.72, voiced: true, nasal: false, rounded: true },
    tongueTolerance: 0.17,
  },
  {
    id: 'en_n',
    ipa: '/n/',
    language: 'English',
    exampleWord: '"no"',
    name: 'Voiced Alveolar Nasal',
    hint: 'Press tongue to the Alveolar Ridge, Voiced ON, and lower the Velum to Nasal!',
    target: { tongueX: 0.30, tongueY: 0.92, voiced: true, nasal: true, rounded: false },
    tongueTolerance: 0.17,
    introConcept: 'nasalization',
  },
  {
    id: 'my_m',
    ipa: '/m/',
    language: 'Burmese',
    exampleWord: '"mi" (fire)',
    name: 'Voiced Bilabial Nasal',
    hint: 'Close at the Lips (far front-top), Voiced ON, Velum set to Nasal.',
    target: { tongueX: 0.08, tongueY: 0.90, voiced: true, nasal: true, rounded: false },
    tongueTolerance: 0.17,
  },
  {
    id: 'my_theta',
    ipa: '/θ/',
    language: 'Burmese',
    exampleWord: '"thwa" (go)',
    name: 'Voiceless Dental Fricative',
    hint: 'Place tongue tip at the front Teeth, Constricted high, Vocal Cords OFF.',
    target: { tongueX: 0.16, tongueY: 0.92, voiced: false, nasal: false, rounded: false },
    tongueTolerance: 0.15,
    introConcept: 'place',
  },
  {
    id: 'ja_phi',
    ipa: '/ɸ/',
    language: 'Japanese',
    exampleWord: '"fuji" (Mt. Fuji)',
    name: 'Voiceless Bilabial Fricative',
    hint: 'Constrict right at the Lips (far front), Vocal Cords OFF, and Lips Rounded.',
    target: { tongueX: 0.08, tongueY: 0.90, voiced: false, nasal: false, rounded: true },
    tongueTolerance: 0.16,
  },
  {
    id: 'en_ng',
    ipa: '/ŋ/',
    language: 'English',
    exampleWord: '"sing"',
    name: 'Voiced Velar Nasal',
    hint: 'Raise the back of the tongue to the Velum (top-back), Voiced ON, Velum Nasal.',
    target: { tongueX: 0.82, tongueY: 0.92, voiced: true, nasal: true, rounded: false },
    tongueTolerance: 0.17,
  },
  {
    id: 'my_n_voiceless',
    ipa: '/n̥/',
    language: 'Burmese',
    exampleWord: '"hna" (nose)',
    name: 'Voiceless Alveolar Nasal',
    hint: 'Rare Burmese phoneme! Alveolar Ridge + Velum Nasal, with Vocal Cords OFF.',
    target: { tongueX: 0.30, tongueY: 0.92, voiced: false, nasal: true, rounded: false },
    tongueTolerance: 0.17,
  },
];

export function describeArticulationZone(tract: TractState): string {
  let place = 'Central';
  if (tract.tongueX < 0.13) place = 'Bilabial';
  else if (tract.tongueX < 0.22) place = 'Dental';
  else if (tract.tongueX < 0.42) place = 'Alveolar';
  else if (tract.tongueX < 0.68) place = 'Palatal';
  else place = 'Velar';

  let height = 'Mid';
  if (tract.tongueY < 0.30) height = 'Open';
  else if (tract.tongueY < 0.58) height = 'Mid';
  else if (tract.tongueY < 0.82) height = 'Close';
  else height = tract.nasal ? 'Nasal Stop' : 'Fricative';

  return `${place} · ${height}`;
}

export function computeAcoustics(tract: TractState): Acoustics {
  const x = Math.max(0, Math.min(1, tract.tongueX));
  const y = Math.max(0, Math.min(1, tract.tongueY));

  // Formant F1: low tongue (y=0) -> ~800Hz, high tongue (y=1) -> ~260Hz
  let f1 = 800 - y * 530;
  // Formant F2: front tongue (x=0) -> ~2400Hz, back tongue (x=1) -> ~800Hz
  let f2 = 2400 - x * 1600;
  // Formant F3: front -> ~3050Hz, back -> ~2350Hz
  let f3 = 3050 - x * 700;

  // Lip rounding elongates the vocal tract, lowering F2 & F3 (and slightly F1)
  if (tract.rounded) {
    f1 *= 0.92;
    f2 *= 0.76;
    f3 *= 0.84;
  }

  // Nasalization pulls F1 toward nasal murmur (~260Hz) and dampens oral F2
  if (tract.nasal) {
    f1 = f1 * 0.35 + 260 * 0.65;
    f2 = f2 * 0.72 + 1050 * 0.28;
  }

  const constricted = Math.max(0, (y - 0.76) / 0.24);
  const fricativeGain = tract.nasal
    ? (tract.voiced ? 0.04 : 0.42 * (0.4 + 0.6 * constricted))
    : constricted * (tract.voiced ? 0.55 : 0.92);

  // Place-dependent fricative noise band center frequency
  let fricativeFreq = 3200;
  if (x < 0.13) fricativeFreq = tract.rounded ? 1500 : 1900; // Bilabial /ɸ/
  else if (x < 0.22) fricativeFreq = 5100; // Dental /θ/
  else if (x < 0.44) fricativeFreq = 6200; // Alveolar /s/, /z/
  else if (x < 0.68) fricativeFreq = 2900; // Palatal
  else fricativeFreq = 1450; // Velar

  if (tract.nasal && !tract.voiced) {
    fricativeFreq = 1850; // Breathy voiceless nasal airflow
  }

  const voicingGain = tract.voiced ? (tract.nasal ? 0.85 : 1.0 - constricted * 0.32) : 0.0;
  const nasalGain = tract.nasal ? 0.9 : 0.0;
  const f0 = tract.voiced ? 138 : 0;

  // Compute 24 normalized spectrogram energy bins from 150 Hz to 7000 Hz (log-ish scale)
  const spectrum: number[] = [];
  const binCount = 24;
  for (let i = 0; i < binCount; i++) {
    const t = i / (binCount - 1);
    const freq = 180 * Math.pow(7000 / 180, t);
    let energy = 0.04;

    if (voicingGain > 0.01) {
      const p1 = Math.exp(-Math.pow((freq - f1) / (f1 * 0.28), 2));
      const p2 = Math.exp(-Math.pow((freq - f2) / (f2 * 0.24), 2)) * (tract.nasal ? 0.55 : 0.88);
      const p3 = Math.exp(-Math.pow((freq - f3) / (f3 * 0.22), 2)) * (tract.nasal ? 0.35 : 0.55);
      energy += voicingGain * (p1 * 0.95 + p2 * 0.82 + p3 * 0.52);
    }

    if (nasalGain > 0.01 && tract.voiced) {
      const pn = Math.exp(-Math.pow((freq - 260) / 110, 2));
      energy += nasalGain * pn * 0.55;
    }

    if (fricativeGain > 0.01) {
      const pf = Math.exp(-Math.pow((freq - fricativeFreq) / (fricativeFreq * 0.34), 2));
      energy += fricativeGain * pf * 0.95;
    }

    spectrum.push(Math.min(1, energy));
  }

  return {
    f0,
    f1: Math.round(f1),
    f2: Math.round(f2),
    f3: Math.round(f3),
    fricativeFreq: Math.round(fricativeFreq),
    fricativeGain,
    voicingGain,
    nasalGain,
    spectrum,
  };
}

export interface MatchEvaluation {
  percent: number;
  isMatched: boolean;
  tongueDist: number;
  wrongSwitches: Array<'voiced' | 'nasal' | 'rounded'>;
}

export function evaluateMatch(current: TractState, target: PhonemeTarget): MatchEvaluation {
  const dx = current.tongueX - target.target.tongueX;
  const dy = current.tongueY - target.target.tongueY;
  const dist = Math.hypot(dx, dy);

  const wrongSwitches: Array<'voiced' | 'nasal' | 'rounded'> = [];
  if (current.voiced !== target.target.voiced) wrongSwitches.push('voiced');
  if (current.nasal !== target.target.nasal) wrongSwitches.push('nasal');
  if (current.rounded !== target.target.rounded) wrongSwitches.push('rounded');

  // Tongue contributes 55% of the visual match meter, each switch contributes 15%
  const tongueScore = Math.max(0, 1 - dist / (target.tongueTolerance * 3.1));
  const switchScore = (3 - wrongSwitches.length) / 3;
  const percent = Math.round((tongueScore * 0.55 + switchScore * 0.45) * 100);

  const isMatched = dist <= target.tongueTolerance && wrongSwitches.length === 0;
  return {
    percent: isMatched ? Math.max(92, Math.min(100, Math.round(100 - (dist / target.tongueTolerance) * 8))) : Math.min(89, percent),
    isMatched,
    tongueDist: dist,
    wrongSwitches,
  };
}
