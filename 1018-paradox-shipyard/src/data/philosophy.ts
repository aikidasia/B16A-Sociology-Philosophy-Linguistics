import type { ActiveWizard, CriterionKey } from '../types';

export interface GlossaryTerm {
  key: string;
  label: string;
  shortDef: string;
  plainExplanation: string;
  realWorldExample: string;
}

export const GLOSSARY: Record<string, GlossaryTerm> = {
  material: {
    key: 'material',
    label: 'Material Continuity (Physical Stuff)',
    shortDef: 'Being made of the exact same physical parts or atoms.',
    plainExplanation:
      'Material Continuity says something stays the same object only if it is still made of the same physical pieces (like the original oak planks or the original atoms in your body).',
    realWorldExample:
      'If you repair a wooden skateboard by replacing a cracked wheel, most of the original stuff is still there. If you replace EVERY single part, zero original physical stuff remains!',
  },
  pattern: {
    key: 'pattern',
    label: 'Functional Pattern (Form & Design)',
    shortDef: 'Keeping the same shape, blueprint, and job over time.',
    plainExplanation:
      'Functional Pattern says identity comes from how parts are arranged and work together smoothly—even when individual parts are gradually swapped out.',
    realWorldExample:
      'A river is always filled with brand-new water molecules every second, yet we still call it the same river because its path and flowing pattern continue!',
  },
  memory: {
    key: 'memory',
    label: 'Psychological Continuity (Continuous Memory)',
    shortDef: 'Connected memories, personality, and personal history over time.',
    plainExplanation:
      'Psychological Continuity says you are the same person as your younger self because your memories, thoughts, and personality form an unbroken chain from day to day.',
    realWorldExample:
      'You remember your 6th birthday even though almost all the cells in your skin have been replaced since then—your memory thread connects past-you and today-you.',
  },
  numerical: {
    key: 'numerical',
    label: 'Numerical vs. Qualitative Identity',
    shortDef: 'Being the ONE exact same thing vs. being two identical twins.',
    plainExplanation:
      'Qualitative Identity means two things look and act exactly alike (like two brand-new baseballs from the same factory). Numerical Identity means they are literally ONE single object.',
    realWorldExample:
      'If a copy machine prints an exact duplicate of your notebook, the two notebooks are qualitatively identical—but numerically they are TWO separate notebooks!',
  },
  ship_of_theseus: {
    key: 'ship_of_theseus',
    label: 'Ship of Theseus Paradox',
    shortDef: 'If every plank of a ship is replaced, is it still the same ship?',
    plainExplanation:
      'An ancient Greek thought experiment recorded by Plutarch: sailors replace every rotting plank of a historic ship one by one over many years. Later, someone builds a second ship from all the discarded old planks. Which one is the real ship?',
    realWorldExample:
      'Historic wooden ships in real museums (like the USS Constitution) have had over 85% of their timber replaced during repairs—yet historians still treat it as the same ship!',
  },
};

export const CRITERION_META: Record<CriterionKey, { label: string; hint: string; glossaryKey: string }> = {
  material: {
    label: 'Physical Stuff',
    hint: 'Same original matter / atoms?',
    glossaryKey: 'material',
  },
  pattern: {
    label: 'Functional Pattern',
    hint: 'Same working structure / form?',
    glossaryKey: 'pattern',
  },
  memory: {
    label: 'Continuous Memory',
    hint: 'Unbroken history / memories?',
    glossaryKey: 'memory',
  },
};

export const CONCEPT_WIZARDS: Record<string, ActiveWizard> = {
  welcome_museum: {
    id: 'welcome_museum',
    eyebrow: 'Onboarding Step 1 of 3 • Welcome Explorer!',
    title: 'Welcome to Paradox Shipyard',
    body: 'You are a Metaphysics Explorer! Your mission is to test three famous identity puzzles, record observations in your Identity Logbook, and defend your conclusions in the Philosopher Courtroom.',
    example:
      'Controls: Walk with WASD / Arrow keys, or simply Click / Tap anywhere on the blueprint floor or directly on an exhibit table to inspect it!',
  },
  drydock_intro: {
    id: 'drydock_intro',
    eyebrow: 'Exhibit 1 • Ship of Theseus',
    title: 'Gradual Replacement & The Two Ships',
    body: 'Over 10 years, replace each original Oak plank with a fresh Pine plank. Watch the old Oak planks stack up in the Discard Pile—then assemble a SECOND ship from them!',
    example:
      'Big Question: When Ship A has 100% new Pine planks and Ship B has 100% original Oak planks, which ship is the real Ship of Theseus?',
  },
  discard_assembly: {
    id: 'discard_assembly',
    eyebrow: 'New Paradox Unlocked!',
    title: 'The Second Ship (Numerical vs. Qualitative)',
    body: 'Whoa! Now there are TWO ships in the harbor. Ship A kept its unbroken sailing history and form (Functional Pattern), while Ship B has all the original wood (Material Continuity).',
    example:
      'Real-World Link: Museums, vintage guitars, and family houses face this exact question whenever worn parts are restored!',
  },
  biolab_intro: {
    id: 'biolab_intro',
    eyebrow: 'Exhibit 2 • Cell Regeneration Lab',
    title: 'Are You Still Made of the Same Stuff?',
    body: 'Human bodies are like living ships! Slide the timeline from Year 0 to Year 10 to see how fast skin, blood, stomach, and bone cells replace themselves while your Functional Pattern and Continuous Memory stay connected.',
    example:
      'Fun Science Fact: Your stomach lining renews in days and your outer skin renews in weeks—yet nobody thinks you become a stranger every month!',
  },
  teleporter_intro: {
    id: 'teleporter_intro',
    eyebrow: 'Exhibit 3 • Teleporter & Mind Upload',
    title: 'Copying vs. Moving a Mind',
    body: 'Test two futuristic machines: first a Destructive Teleporter (scans and rebuilds you elsewhere), then a Copy Branch (leaves the original behind AND makes a digital copy).',
    example:
      'Real-World Link: Think about copying a video game save file to the cloud. Both files share the same memories up to the moment of copying—then they branch into two separate lives!',
  },
  outage_intro: {
    id: 'outage_intro',
    eyebrow: 'Emergency Drill • Power Outage!',
    title: 'Secure the Museum Breakers!',
    body: 'A sudden museum power surge tripped the brass Backup Power Switches! Walk or tap the flashing red-amber breaker boxes around the hall (or hit Quick-Lock Logbook) before the timer runs out.',
    example:
      'Real-World Lab Skill: Scientists and engineers always back up their logbooks and check surge protection so valuable experiment data is never lost!',
  },
  courtroom_intro: {
    id: 'courtroom_intro',
    eyebrow: 'Exhibit 4 • Philosopher Courtroom',
    title: 'Present Your Logbook Evidence!',
    body: 'Three whimsical philosophers disagree about what makes something "the same" over time. In each round, pick a Logbook Note you recorded as evidence, then choose the philosophical argument that best defends your answer!',
    example:
      'Tip for Young Philosophers: In philosophy, there is rarely one lazy answer—strong arguments connect real observations to clear definitions!',
  },
};

export interface OrganInfo {
  id: string;
  name: string;
  turnoverText: string;
  /** Years to reach ~100% replacement */
  yearsToReplace: number;
  note: string;
}

export const ORGANS: OrganInfo[] = [
  { id: 'stomach', name: 'Stomach Lining', turnoverText: '~5 days', yearsToReplace: 0.2, note: 'Renews super fast to handle digestion.' },
  { id: 'skin', name: 'Outer Skin', turnoverText: '~3–4 weeks', yearsToReplace: 0.5, note: 'Fresh skin cells constantly rise to the surface.' },
  { id: 'blood', name: 'Red Blood Cells', turnoverText: '~4 months', yearsToReplace: 1.0, note: 'Bone marrow builds millions of new cells daily.' },
  { id: 'liver', name: 'Liver Tissue', turnoverText: '~1–2 years', yearsToReplace: 2.5, note: 'Repairs and regenerates steadily.' },
  { id: 'bone', name: 'Skeleton / Bones', turnoverText: '~7–10 years', yearsToReplace: 9.0, note: 'Slowly remodeled over a full decade!' },
  { id: 'brain', name: 'Neural Memory Web', turnoverText: 'Pattern persists', yearsToReplace: 100, note: 'Most brain neurons last a lifetime, keeping your memory thread intact!' },
];

export interface CourtRound {
  id: string;
  philosopherName: string;
  philosopherRole: string;
  portraitPath: string;
  claim: string;
  bestExhibitId: 'drydock' | 'biolab' | 'teleporter';
  stances: {
    id: string;
    label: string;
    detail: string;
    feedbackStrong: string;
    feedbackPartial: string;
  }[];
}

export const COURT_ROUNDS: CourtRound[] = [
  {
    id: 'round_ship',
    philosopherName: 'Captain Matter',
    philosopherRole: 'Champion of Physical Stuff',
    portraitPath: 'assets/sprites/phil_matter.png',
    claim:
      '“Ahoy! Only Ship B—built from the original Oak planks—is the real Ship of Theseus! Same wood equals same ship. Case closed!”',
    bestExhibitId: 'drydock',
    stances: [
      {
        id: 'pattern_counter',
        label: 'Defend Functional Pattern (Ship A)',
        detail: 'Ship A sailed continuously for 10 years with gradual repairs; Ship B was just a pile of lumber!',
        feedbackStrong:
          'Brilliant objection! Using your Dry Dock Logbook, you showed that Ship A kept continuous form and function every single year—just like real historic ships!',
        feedbackPartial:
          'Good reasoning! Pairing this defense with your Dry Dock Logbook evidence makes your case against Captain Matter even stronger.',
      },
      {
        id: 'agree_matter',
        label: 'Agree with Material Continuity (Ship B)',
        detail: 'Original oak wood matters most; a ship is defined by its original physical materials.',
        feedbackStrong:
          'A bold Materialist stance! Your Dry Dock notes prove Ship B has 100% of the original Oak—though Professor Pattern reminds you that Ship B stopped being a ship while in pieces!',
        feedbackPartial:
          'Clear philosophical stance! Next time, cite your Dry Dock Logbook to back up the exact plank counts.',
      },
      {
        id: 'hybrid_context',
        label: 'Context-Based Identity (Both Count Differently)',
        detail: 'Ship A is the active vessel (pattern), while Ship B is the material artifact (original wood).',
        feedbackStrong:
          'Masterful synthesis! Many modern philosophers agree: our word “same” mixes together physical stuff and functional pattern, so both ships tell part of the story!',
        feedbackPartial:
          'Thoughtful nuance! Backing this up with your Dry Dock Logbook shows exactly how the two criteria split apart.',
      },
    ],
  },
  {
    id: 'round_cells',
    philosopherName: 'Professor Pattern',
    philosopherRole: 'Architect of Form & Function',
    portraitPath: 'assets/sprites/phil_pattern.png',
    claim:
      '“Aha! Look at biology: human cells replace themselves constantly! That proves physical stuff NEVER matters—only Functional Pattern keeps you ‘you’!”',
    bestExhibitId: 'biolab',
    stances: [
      {
        id: 'pattern_and_memory',
        label: 'Combine Pattern + Continuous Memory',
        detail: 'Body cells swap out, so Functional Pattern AND Psychological Continuity (memories) work together.',
        feedbackStrong:
          'Outstanding science-meets-philosophy! Your Cell Lab log shows skin, blood, and bone renew over 7–10 years while your living pattern and neural memory web stay unbroken.',
        feedbackPartial:
          'Smart argument! Cite your Cell Regeneration Lab notes to show the exact organ renewal timelines.',
      },
      {
        id: 'pure_pattern',
        label: 'Agree: Pure Functional Pattern',
        detail: 'Just like a river with new water, your organized pattern is what makes you the same person.',
        feedbackStrong:
          'Strong defense! Your Cell Lab evidence backs up Professor Pattern cleanly—though Judge Memory asks: what if someone lost all their memories?',
        feedbackPartial:
          'Good point! Adding your Cell Lab logbook evidence would prove how quickly body cells turn over.',
      },
    ],
  },
  {
    id: 'round_teleporter',
    philosopherName: 'Judge Memory',
    philosopherRole: 'Keeper of Psychological Continuity',
    portraitPath: 'assets/sprites/phil_memory.png',
    claim:
      '“Order in the harbor! If a mind-upload machine copies your memories into a second pod while you stay alive, BOTH versions remember being you. Does that break identity?”',
    bestExhibitId: 'teleporter',
    stances: [
      {
        id: 'branching_breaks_numerical',
        label: 'Numerical Identity Breaks on Branching!',
        detail: 'Both copies are Qualitatively alike at first, but ONE person cannot literally be TWO separate people.',
        feedbackStrong:
          'Gavel-worthy philosophy! With your Teleporter Logbook, you nailed philosopher Derek Parfit’s famous insight: branching splits Numerical Identity into two new paths, even when memories match!',
        feedbackPartial:
          'Sharp distinction! Citing your Teleporter Chamber notes makes the branching paradox crystal clear to the court.',
      },
      {
        id: 'memory_survives',
        label: 'Psychological Continuity Still Matters Most',
        detail: 'Even if identity branches, carrying forward memories and values is what we care about in survival.',
        feedbackStrong:
          'Deeply thoughtful! Judge Memory applauds your Teleporter evidence—you distinguished strict one-to-one identity from what actually matters for personal survival.',
        feedbackPartial:
          'A compelling view! Backing it with your Teleporter Logbook shows how destructive vs. copy modes differ.',
      },
    ],
  },
];
