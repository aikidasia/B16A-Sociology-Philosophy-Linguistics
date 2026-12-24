import type { BeliefCard, GlossaryEntry, TierConfig } from '../types';

export const CATEGORY_META = {
  empirical: {
    id: 'empirical' as const,
    title: 'Empirical Evidence',
    shortTitle: 'Empirical',
    role: 'Pyramid Stone',
    keyHint: '1',
    tagline: 'Tested by senses & experiments',
    colorHex: '#38e8ff',
    isPyramid: true,
  },
  rational: {
    id: 'rational' as const,
    title: 'Deductive Rational Proof',
    shortTitle: 'Rational Proof',
    role: 'Pyramid Stone',
    keyHint: '2',
    tagline: 'Proven by pure logic & math',
    colorHex: '#b87aff',
    isPyramid: true,
  },
  opinion: {
    id: 'opinion' as const,
    title: 'Mere Opinion',
    shortTitle: 'Mere Opinion',
    role: 'Discard Bin',
    keyHint: '3',
    tagline: 'Guesses, tastes & rumors',
    colorHex: '#e86f7c',
    isPyramid: false,
  },
  gettier: {
    id: 'gettier' as const,
    title: 'Lucky Gettier Coincidence',
    shortTitle: 'Gettier Luck',
    role: 'Discard Bin',
    keyHint: '4',
    tagline: 'Right only by sheer accident',
    colorHex: '#ff9c47',
    isPyramid: false,
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Epistemology',
    tag: 'Core Study',
    color: 'gold',
    plainDefinition:
      'The study of knowledge — how we tell the difference between what we truly know and what we merely guess.',
    example: 'Asking "How can we prove this claim is reliable?" before building on it.',
  },
  {
    term: 'Empirical Evidence',
    tag: 'Empiricism',
    color: 'cyan',
    plainDefinition:
      'Knowledge gained by observing the world with our senses, measuring carefully, and running repeatable experiments.',
    example: 'Measuring with a thermometer that water boils at 100°C at sea level.',
  },
  {
    term: 'Deductive Rational Proof',
    tag: 'Rationalism',
    color: 'violet',
    plainDefinition:
      'Knowledge built from pure logic and math. If the starting rules (premises) are true, the conclusion MUST be true.',
    example: 'All triangles have 3 sides; this shape is a triangle; therefore it has 3 sides.',
  },
  {
    term: 'Mere Opinion',
    tag: 'Unstable',
    color: 'rose',
    plainDefinition:
      'Personal preferences, hunches, or unverified rumors. Fine for conversation, but too shaky to support truth.',
    example: '"Mint chocolate chip is the best ice cream flavor."',
  },
  {
    term: 'Gettier Case',
    tag: 'Lucky Coincidence',
    color: 'amber',
    plainDefinition:
      'A belief that happens to be true ONLY by pure luck, using a broken or accidental clue. Being right by accident is not real knowledge!',
    example: 'Glancing at a stopped clock at 3:00 when it happens to actually be 3:00.',
  },
  {
    term: "Descartes's Demon & Cogito",
    tag: 'Ultimate Test',
    color: 'gold',
    plainDefinition:
      'A famous thought experiment: "What if a trickster makes my senses dream everything?" Even then, doubting proves you are thinking — "I think, therefore I am" (the Cogito).',
    example: 'You cannot doubt that a thinking mind is doing the doubting right now.',
  },
];

export const TUTORIAL_CARDS: BeliefCard[] = [
  {
    id: 'tut-1',
    statement: 'Water boils at 100°C at sea level when measured with a thermometer.',
    category: 'empirical',
    sourceMethod: 'Repeatable lab measurement using a calibrated thermometer.',
    mistakeHint:
      'This can be measured and tested in the real world — drag or send it to Empirical Evidence!',
    successNote: 'Solid! Repeatable sensory measurements lock right into your Pyramid foundation.',
  },
  {
    id: 'tut-2',
    statement: 'Pineapple is definitely the greatest pizza topping in history.',
    category: 'opinion',
    sourceMethod: 'Personal taste preference — varies from person to person.',
    mistakeHint:
      'Personal taste cannot be proven true for everyone. Send it to the Mere Opinion discard bin!',
    successNote: 'Clean sort! Keeping personal opinions out keeps your Knowledge Pyramid pure.',
  },
];

export const TIERS: TierConfig[] = [
  {
    id: 1,
    name: 'Tier 1: Senses & Logic',
    subtitle: 'Build the 4-block base of your Knowledge Pyramid',
    unlockedCategories: ['empirical', 'rational', 'opinion'],
    hasLens: false,
    hasDemon: false,
    intro: {
      badge: 'TIER 1 • TWO PILLARS OF KNOWLEDGE',
      title: 'Empiricism vs. Rationalism',
      summary:
        'Philosophers discovered two sturdy ways to build real knowledge. Sort solid truths into the Pyramid and toss shaky guesses into Mere Opinion.',
      bullets: [
        {
          label: 'Empirical Evidence',
          text: 'Facts checked by observation, measurement, and repeatable experiments.',
          color: 'cyan',
        },
        {
          label: 'Deductive Rational Proof',
          text: 'Truths proven by pure logic or math — if the premises hold, the conclusion must follow.',
          color: 'violet',
        },
        {
          label: 'Mere Opinion (Discard)',
          text: 'Personal preferences, guesses, or rumors without solid proof.',
          color: 'rose',
        },
      ],
      ctaLabel: 'Build Tier 1',
    },
    cards: [
      {
        id: 't1-1',
        statement: 'All triangles have 3 sides. This prism face is a triangle, so it has 3 sides.',
        category: 'rational',
        sourceMethod: 'Logical deduction from the geometric definition of a triangle.',
        mistakeHint:
          'Notice the "All X are Y; this is X; so Y" structure — that is a Deductive Rational Proof!',
        successNote: 'Deductive logic locked! The conclusion follows necessarily from the premises.',
      },
      {
        id: 't1-2',
        statement: 'A magnet attracts iron filings every time we bring it close in science class.',
        category: 'empirical',
        sourceMethod: 'Direct, repeatable classroom observation.',
        mistakeHint:
          'We know this by observing and testing magnets in the physical world — Empirical Evidence!',
        successNote: 'Empirical stone set! Repeatable observation builds a sturdy base.',
      },
      {
        id: 't1-3',
        statement: 'My neighbor swears that wearing blue socks always makes the home team win.',
        category: 'opinion',
        sourceMethod: 'Superstition / unverified personal hunch with no causal evidence.',
        mistakeHint:
          'Lucky-sock hunches have no proof or controlled test. Discard to Mere Opinion!',
        successNote: 'Good catch! Superstitions belong in Mere Opinion, not the pyramid.',
      },
      {
        id: 't1-4',
        statement: 'If 2x + 4 = 10, then x must equal 3.',
        category: 'rational',
        sourceMethod: 'Algebraic deduction using mathematical rules of equality.',
        mistakeHint:
          'Math equations are proven through pure logical steps — Deductive Rational Proof!',
        successNote: 'Pure mathematical proof locked cleanly into the foundation!',
      },
      {
        id: 't1-5',
        statement: 'Plants grown in sunlight produce more leaves than identical plants kept in total darkness.',
        category: 'empirical',
        sourceMethod: 'Controlled biology experiment comparing sunlight vs. darkness.',
        mistakeHint:
          'This comes from a controlled experiment measuring plant growth — Empirical Evidence!',
        successNote: 'Controlled experiment verified! Base tier reinforced.',
      },
      {
        id: 't1-6',
        statement: 'Mondays are objectively the worst day of the week.',
        category: 'opinion',
        sourceMethod: 'Subjective feeling — different people feel differently about Mondays.',
        mistakeHint:
          'Calling a day "the worst" is a personal feeling, not a testable fact — Mere Opinion!',
        successNote: 'Sorted out! Separating feelings from facts keeps your tower steady.',
      },
    ],
  },
  {
    id: 2,
    name: 'Tier 2: The Gettier Trap',
    subtitle: 'Spot beliefs that are only right by pure accident',
    unlockedCategories: ['empirical', 'rational', 'opinion', 'gettier'],
    hasLens: false,
    hasDemon: false,
    intro: {
      badge: 'TIER 2 • NEW CONCEPT UNLOCKED',
      title: 'What Is a Gettier Case?',
      summary:
        'Being right by accident is NOT real knowledge! Philosopher Edmund Gettier showed that a lucky guess or broken clue can stumble onto the right answer without truly justifying it.',
      bullets: [
        {
          label: 'The Stopped Clock Example',
          text: 'You glance at a broken clock stuck at 3:00 — and by pure coincidence, it really IS 3:00! Your belief is true, yet it was only luck.',
          color: 'amber',
        },
        {
          label: 'New Zone: Lucky Gettier Coincidence',
          text: 'Discard accidental truths here so faulty reasoning never cracks your pyramid.',
          color: 'amber',
        },
      ],
      ctaLabel: 'Watch for Traps',
    },
    cards: [
      {
        id: 't2-1',
        statement:
          'You glance at a broken wall clock stuck at 3:00, and by pure chance it really is 3:00 right now.',
        category: 'gettier',
        sourceMethod: 'Broken instrument — matches reality purely by coincidence.',
        mistakeHint:
          'The clock is broken! Even though it happens to be 3:00, that is a Lucky Gettier Coincidence.',
        successNote: 'Classic Gettier trap avoided! True by luck is not true knowledge.',
      },
      {
        id: 't2-2',
        statement: 'Sound travels slower than light: we see lightning flash before we hear thunder.',
        category: 'empirical',
        sourceMethod: 'Observable physical phenomenon measured with timers and sensors.',
        mistakeHint:
          'We verify the speed of light vs. sound through real-world measurements — Empirical Evidence!',
        successNote: 'Verified observation locked into Tier 2!',
      },
      {
        id: 't2-3',
        statement: 'You mistake a cardboard cow cutout for a real cow, not knowing a real cow is hiding behind it.',
        category: 'gettier',
        sourceMethod: 'Misleading evidence (a cutout) that accidentally coincides with a hidden cow.',
        mistakeHint:
          'You thought "there is a cow in the field" because of a fake cutout — a Lucky Gettier Coincidence!',
        successNote: 'Sharp eye! A fake clue that happens to be right is still a Gettier coincidence.',
      },
      {
        id: 't2-4',
        statement: 'Every square is a rectangle. Every rectangle has 4 right angles. So every square has 4 right angles.',
        category: 'rational',
        sourceMethod: 'Valid deductive syllogism linking geometric definitions.',
        mistakeHint:
          'This conclusion follows inevitably from logical definitions — Deductive Rational Proof!',
        successNote: 'Rock-solid deduction! Tier 2 prisms align.',
      },
      {
        id: 't2-5',
        statement: 'I bet it will snow next July just because I have a funny feeling.',
        category: 'opinion',
        sourceMethod: 'Unfounded personal hunch with zero meteorological data.',
        mistakeHint:
          'A random "funny feeling" with no evidence is Mere Opinion, not a Gettier coincidence.',
        successNote: 'Tossed cleanly into Mere Opinion!',
      },
      {
        id: 't2-6',
        statement: 'Fossil layers in canyon rock show older marine shells beneath younger land fossils.',
        category: 'empirical',
        sourceMethod: 'Field geology observations replicated across multiple dig sites.',
        mistakeHint:
          'Geologists physically observe and catalog rock strata — that is Empirical Evidence!',
        successNote: 'Tier 2 complete! Your pyramid rises above lucky guesses.',
      },
    ],
  },
  {
    id: 3,
    name: 'Tier 3: Real-World Fact-Check Lab',
    subtitle: "Use the Architect's Lens to inspect sources & methods",
    unlockedCategories: ['empirical', 'rational', 'opinion', 'gettier'],
    hasLens: true,
    hasDemon: false,
    intro: {
      badge: 'TIER 3 • REAL-WORLD TOOL UNLOCKED',
      title: "The Architect's Lens",
      summary:
        'In everyday life — from news feeds to science labs — claims rarely come labeled. Toggle the Architect\'s Lens (or press L) to inspect HOW a belief was formed!',
      bullets: [
        {
          label: 'Inspect the Source & Method',
          text: 'Real-world critical thinking asks: "Was this tested repeatedly, proven logically, guessed, or stumbled upon by luck?"',
          color: 'gold',
        },
        {
          label: 'Upper Tier Precision',
          text: 'Only verified Empirical and Rational blocks can support the narrow upper tier.',
          color: 'cyan',
        },
      ],
      ctaLabel: 'Activate Lens',
    },
    cards: [
      {
        id: 't3-1',
        statement:
          'A viral post with zero citations claims drinking glow-stick juice boosts test scores.',
        category: 'opinion',
        sourceMethod: 'Anonymous social media rumor — zero studies, zero credible source.',
        mistakeHint:
          'Use the Architect\'s Lens! An unverified viral rumor is Mere Opinion (and unsafe!).',
        successNote: 'Fact-checked! Never build knowledge on unverified viral rumors.',
      },
      {
        id: 't3-2',
        statement:
          'A double-blind clinical study across 12 hospitals shows handwashing cuts flu spread by 40%.',
        category: 'empirical',
        sourceMethod: 'Peer-reviewed, repeatable controlled study with large sample size.',
        mistakeHint:
          'Measured data across 12 hospitals in a controlled study is strong Empirical Evidence!',
        successNote: 'Real-world scientific method locked into Tier 3!',
      },
      {
        id: 't3-3',
        statement:
          'Sam guesses "Paris" on a quiz because he misread "Peru", yet the teacher had accidentally printed a question about France.',
        category: 'gettier',
        sourceMethod: 'Misreading error that accidentally matched a typo — pure luck.',
        mistakeHint:
          'Sam got the right answer purely by two mistakes canceling out — a Lucky Gettier Coincidence!',
        successNote: 'Brilliant spot! Two lucky mistakes do not equal real understanding.',
      },
      {
        id: 't3-4',
        statement:
          'No even number greater than 2 is prime, because every even number > 2 is divisible by 2.',
        category: 'rational',
        sourceMethod: 'Direct mathematical proof by definition of even and prime numbers.',
        mistakeHint:
          'This is proven strictly by the definitions of math — Deductive Rational Proof!',
        successNote: 'Upper tier complete! Only the Apex Capstone remains.',
      },
      {
        id: 't3-5',
        statement:
          'You think your friend is in the library because you see her twin sister there — and by chance your friend is asleep upstairs.',
        category: 'gettier',
        sourceMethod: 'Mistaken identity that happens to coincide with the friend being in the building.',
        mistakeHint:
          'Seeing the twin gave a false reason that happened to be true by luck — Lucky Gettier Coincidence!',
        successNote: 'Cleanly filtered! Your pyramid is ready for the ultimate test.',
      },
    ],
  },
  {
    id: 4,
    name: "Tier 4: Descartes's Demon",
    subtitle: 'Withstand the Doubt-Waves & lock the Cogito Capstone!',
    unlockedCategories: ['empirical', 'rational', 'opinion', 'gettier'],
    hasLens: true,
    hasDemon: true,
    intro: {
      badge: "FINAL TIER • DESCARTES'S DEMON",
      title: 'Can You Trust Anything?',
      summary:
        'René Descartes imagined a clever Demon trying to trick our senses with illusions and dreams. Its Doubt-Waves will test your pyramid — only rock-solid truth holds firm!',
      bullets: [
        {
          label: 'Survive the Doubt-Waves',
          text: 'The Demon sends pulsing waves of doubt. Sort carefully — mistakes weaken your shield!',
          color: 'violet',
        },
        {
          label: 'The Cogito Capstone',
          text: 'Even if a Demon tricks your eyes, you cannot doubt that YOU are thinking right now: "I think, therefore I am."',
          color: 'gold',
        },
      ],
      ctaLabel: 'Face the Demon',
    },
    cards: [
      {
        id: 't4-1',
        statement:
          'A mirage makes desert sand shimmer like water, yet a real oasis happens to lie hidden behind the dune.',
        category: 'gettier',
        sourceMethod: 'Optical illusion (mirage) coinciding accidentally with real water nearby.',
        mistakeHint:
          'The mirage was a trick of light, not reliable proof of the hidden oasis — Lucky Gettier Coincidence!',
        successNote: 'Illusion shattered! The Demon cannot fool your Gettier filter.',
      },
      {
        id: 't4-2',
        statement:
          'Independent space telescopes and ground observatories measure the same orbit for Jupiter\'s moon Europa.',
        category: 'empirical',
        sourceMethod: 'Cross-checked, independent scientific observations from multiple instruments.',
        mistakeHint:
          'Multiple independent telescopes measuring an orbit is gold-standard Empirical Evidence!',
        successNote: 'Cross-checked evidence reinforces the pyramid against the Demon!',
      },
      {
        id: 't4-3',
        statement: 'My cousin insists dreams can predict lottery numbers if you eat cheese at midnight.',
        category: 'opinion',
        sourceMethod: 'Folklore rumor with no logical proof or controlled evidence.',
        mistakeHint:
          'Midnight-cheese lottery dreams have no evidence at all — toss into Mere Opinion!',
        successNote: 'Rumor banished! One more proof before the Capstone.',
      },
      {
        id: 't4-4',
        statement: 'A statement cannot be both completely true and completely false in the exact same way at once.',
        category: 'rational',
        sourceMethod: 'Law of Non-Contradiction — a foundational rule of deductive logic.',
        mistakeHint:
          'The Law of Non-Contradiction is pure foundational logic — Deductive Rational Proof!',
        successNote: 'Logic holds firm! The Apex slot opens for the final Capstone!',
      },
      {
        id: 't4-5',
        statement:
          'Even if Descartes\'s Demon deceives my senses, I must exist as a thinking mind in order to doubt: "I think, therefore I am."',
        category: 'rational',
        sourceMethod: "Descartes's Cogito — self-verifying deductive certainty.",
        mistakeHint:
          'The Cogito ("I think, therefore I am") is proven by pure inescapable logic — Deductive Rational Proof!',
        successNote: 'THE COGITO CAPSTONE LOCKS IN! Descartes\'s Demon is vanquished!',
        isCogito: true,
      },
    ],
  },
];

export const REAL_WORLD_TAKEAWAYS = [
  {
    title: 'Check the Method, Not Just the Answer',
    text: 'Like a stopped clock (Gettier Case), a bad source can get lucky once. Real knowledge relies on repeatable evidence or sound logic.',
  },
  {
    title: 'Pair Senses with Logic',
    text: 'Empirical experiments show how the world behaves; deductive logic checks whether conclusions actually follow from the facts.',
  },
  {
    title: 'Question with Curiosity, Not Cynicism',
    text: 'Healthy doubt — like testing claims against Descartes\'s Demon — protects you from rumors while helping you build ideas you can truly trust.',
  },
];
