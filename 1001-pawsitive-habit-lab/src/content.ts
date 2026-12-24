import type { ClassroomLoopScenario, ConceptEntry, ConceptId, OperantScenario } from './types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  classical: {
    id: 'classical',
    badge: 'Stage 1 • Learning by Association',
    title: 'Classical Conditioning',
    body: 'When a neutral cue (like a silver bell) is paired several times with something naturally wonderful (like a tasty treat), the brain links them together. Soon, the bell ALONE sparks happy anticipation!',
    realWorldTip:
      'In real life, a cheerful 5-minute tidy-up song at home or a calm chime in class becomes a friendly cue that automatically helps students feel ready to transition.'
  },
  operant: {
    id: 'operant',
    badge: 'Stage 2 • Learning by Consequences',
    title: 'Operant Conditioning',
    body: 'While Classical Conditioning pairs automatic cues, Operant Conditioning shapes voluntary choices! When a helpful action leads to a good outcome, that habit grows stronger on our Balance Scale Fulcrum.',
    realWorldTip:
      'Every time you praise effort, remove a study distraction, or practice a steady routine, you are using humane Operant Conditioning.'
  },
  positive_reinf: {
    id: 'positive_reinf',
    badge: 'Tool 1 • + Add Reward',
    title: 'Positive Reinforcement',
    body: '“Positive” in psychology means ADDING something. Positive Reinforcement means adding a pleasant reward—like a dog biscuit, warm praise, or a star sticker—right after a helpful behavior so it happens more often.',
    realWorldTip:
      'Specific praise like “I love how calmly you waited!” works even better than generic praise for both rescue dogs and K–12 learners.'
  },
  negative_reinf: {
    id: 'negative_reinf',
    badge: 'Tool 2 • − Remove Annoyance',
    title: 'Negative Reinforcement',
    body: '“Negative” in psychology means SUBTRACTING something—just like a minus sign! Negative Reinforcement strengthens a good habit by REMOVING an unpleasant annoyance (like turning off a loud vacuum or blocking hallway noise).',
    mythBuster:
      'NOT Punishment! Punishment tries to stop a behavior by adding something harsh. Negative Reinforcement is kind and helpful: it REMOVES an annoyance to make a calm habit feel great.',
    realWorldTip:
      'Buckling a seatbelt stops the annoying car beep, and putting on cozy headphones removes noisy distractions during reading time!'
  },
  extinction: {
    id: 'extinction',
    badge: 'Tool 3 • ○ Withhold Reward',
    title: 'Extinction',
    body: 'Sometimes an unhelpful habit (like jumping up on guests) keeps happening because it accidentally earns attention. Extinction means calmly withholding that reward—no scolding, just quiet patience—until the habit fades away.',
    realWorldTip:
      'As soon as all four paws touch the floor—or a student raises a quiet hand—immediately switch back to warm Positive Reinforcement!'
  },
  schedules: {
    id: 'schedules',
    badge: 'Stage 3 • Sticky Habit Science',
    title: 'Fixed vs. Variable Ratio Schedules',
    body: 'A Fixed Ratio schedule rewards every exact Nth try (like every 3rd rep)—amazing for teaching a brand-new habit! A Variable Ratio schedule rewards after a surprise number of tries, making habits ultra-sticky even when rewards pause.',
    realWorldTip:
      'Teachers and parents can start a new routine with Fixed Ratio rewards, then gradually shift to Variable Ratio “surprise praise” so kids stay motivated on their own!'
  }
};

export const OPERANT_SCENARIOS: OperantScenario[] = [
  {
    id: 'sit_calmly',
    title: 'Goal 1 of 4: Calm Doorway Sit',
    subjectLabel: 'Barnaby sits politely on his mat!',
    goalText: 'Barnaby chose to sit calmly by the door. Which tool strengthens this helpful habit by ADDING something pleasant?',
    propFrame: -1,
    barnabyFrame: 0,
    correctTool: 'positive',
    successMessage: 'Sparkling praise! Adding a biscuit & warm praise is Positive Reinforcement (+ Add Reward).',
    unlockConcept: 'positive_reinf',
    wrongHints: {
      positive: '',
      negative: 'Gentle nudge: There is no loud annoyance to remove here—try ADDING a pleasant reward!',
      extinction: 'Gentle nudge: Extinction fades out unhelpful habits. Here we want to GROW Barnaby’s calm sit!'
    }
  },
  {
    id: 'vacuum_relief',
    title: 'Goal 2 of 4: Quiet Vacuum Relief',
    subjectLabel: 'A noisy toy vacuum is buzzing nearby!',
    goalText: 'Barnaby steps bravely onto his calm mat, and you turn OFF the loud vacuum noise. Which tool removes an annoyance to strengthen his calm mat habit?',
    propFrame: 1, // toy vacuum
    barnabyFrame: 2,
    correctTool: 'negative',
    successMessage: 'Spot on! Turning off the noisy vacuum REMOVES an annoyance—that is Negative Reinforcement (never punishment!).',
    unlockConcept: 'negative_reinf',
    wrongHints: {
      positive: 'Gentle nudge: Look closely—we are SUBTRACTING the loud vacuum noise, not adding a treat!',
      negative: '',
      extinction: 'Gentle nudge: We aren’t ignoring a habit here—we are REMOVING a loud annoyance to reward calm bravery!'
    }
  },
  {
    id: 'calm_paws',
    title: 'Goal 3 of 4: Four Paws on the Floor',
    subjectLabel: 'Barnaby is bouncing up for attention!',
    goalText: 'Barnaby jumps up excitedly because jumping used to earn pets. Which humane tool calmly withholds attention until his paws return to the floor?',
    propFrame: 0, // butterfly
    barnabyFrame: 3,
    correctTool: 'extinction',
    successMessage: 'Kind and calm! Withholding the accidental reward is Extinction—then we praise the moment all four paws land!',
    unlockConcept: 'extinction',
    wrongHints: {
      positive: 'Gentle nudge: Giving a treat right while he jumps would accidentally strengthen jumping! Try withholding the reward.',
      negative: 'Gentle nudge: There isn’t an annoyance to turn off here—try calmly withholding attention (Extinction).',
      extinction: ''
    }
  },
  {
    id: 'reading_headphones',
    title: 'Goal 4 of 4: Classroom Reading Focus',
    subjectLabel: 'Hallway chatter makes reading tricky!',
    goalText: 'A student opens their book in the Reading Corner and slips on cozy noise-canceling headphones to block loud hallway chatter. Which tool is this?',
    propFrame: 2, // books
    barnabyFrame: 0,
    correctTool: 'negative',
    successMessage: 'Brilliant real-world match! Blocking distracting noise REMOVES an annoyance—humane Negative Reinforcement!',
    unlockConcept: 'negative_reinf',
    wrongHints: {
      positive: 'Gentle nudge: The headphones don’t add a prize—they SUBTRACT distracting hallway noise!',
      negative: '',
      extinction: 'Gentle nudge: We want to strengthen reading focus by removing an annoyance, not fade out a habit.'
    }
  }
];

export const CLASSROOM_LOOPS: ClassroomLoopScenario[] = [
  {
    id: 'homework_routine',
    title: 'Classroom Loop 1 of 3: Homework Launch',
    setting: 'After-School Study Desk',
    goalText: 'A 4th-grader is building a brand-new 15-minute homework habit from scratch. Which humane recipe builds a NEW habit fastest?',
    propFrame: 3,
    options: [
      {
        id: 'pos_fixed',
        label: '+ Praise & Sticker (Fixed Ratio)',
        detail: 'Reward every completed session at first',
        isCorrect: true,
        feedback: 'Yes! Positive Reinforcement on a Fixed Ratio makes a brand-new routine predictable and encouraging!'
      },
      {
        id: 'ext_only',
        label: '○ Extinction Only',
        detail: 'Give zero feedback after homework',
        isCorrect: false,
        feedback: 'Gentle nudge: Extinction fades habits away! A brand-new homework habit needs warm, steady reinforcement first.'
      },
      {
        id: 'neg_var',
        label: '− Surprise Annoyance Removal',
        detail: 'Only remove noise on random days',
        isCorrect: false,
        feedback: 'Gentle nudge: Starting a brand-new habit works best with predictable Positive Reinforcement (Fixed Ratio).'
      }
    ]
  },
  {
    id: 'reading_corner',
    title: 'Classroom Loop 2 of 3: Reading Corner Focus',
    setting: 'Cozy Classroom Reading Nook',
    goalText: 'Students already know how to read quietly, and you want their reading habit to stay ULTRA-STICKY all semester. What works best?',
    propFrame: 2,
    options: [
      {
        id: 'neg_vr',
        label: '− Quiet Space + Variable Ratio Praise',
        detail: 'Remove noise + surprise star bookmarks',
        isCorrect: true,
        feedback: 'Ultra-sticky mastery! Removing noise (Negative Reinf.) + surprise Variable Ratio praise keeps focus strong!'
      },
      {
        id: 'fixed_every',
        label: '+ Candy Every Single Page',
        detail: 'Fixed reward every 1 page forever',
        isCorrect: false,
        feedback: 'Gentle nudge: Rewarding every single page forever fades quickly the moment treats stop—Variable Ratio stays sticky!'
      },
      {
        id: 'ignore_reading',
        label: '○ Extinction for Reading',
        detail: 'Never acknowledge quiet reading',
        isCorrect: false,
        feedback: 'Gentle nudge: Extinction weakens a habit. Try combining a quiet space with Variable Ratio surprise praise!'
      }
    ]
  },
  {
    id: 'calm_down_corner',
    title: 'Classroom Loop 3 of 3: Calm-Down Corner',
    setting: 'Classroom Calm-Down Cushion',
    goalText: 'When frustrated, a student shouts out for attention instead of visiting the Calm-Down Cushion. What humane loop reshapes this habit?',
    propFrame: 3,
    options: [
      {
        id: 'ext_plus_pos',
        label: '○ Extinction for Shouts + Praise Cushion',
        detail: 'Calmly don’t reward shouting; celebrate cushion use',
        isCorrect: true,
        feedback: 'Wonderful humane design! Extinction fades shouting while Positive Reinforcement grows healthy calm-down skills!'
      },
      {
        id: 'reward_shout',
        label: '+ Immediate Spotlight for Shouting',
        detail: 'Give big attention during shouting',
        isCorrect: false,
        feedback: 'Gentle nudge: Big attention during shouting accidentally reinforces it! Try Extinction for shouts + Positive praise for the cushion.'
      },
      {
        id: 'fixed_bell',
        label: '🔔 Ring Bell Only',
        detail: 'Ring a bell with no follow-up',
        isCorrect: false,
        feedback: 'Gentle nudge: A bell alone doesn’t teach the calm-down choice—pair Extinction for shouting with Positive Reinforcement for the cushion!'
      }
    ]
  }
];
