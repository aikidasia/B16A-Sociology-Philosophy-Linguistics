import type { CaseData, CharacterId, MaximDefinition, MaximId, RankInfo, SaveData } from '../types';

export const CHARACTER_META: Record<
  CharacterId,
  { name: string; textureKey: string; nativeFacing: 'left' | 'right' }
> = {
  maya: { name: 'Maya', textureKey: 'char_maya', nativeFacing: 'right' },
  leo: { name: 'Leo', textureKey: 'char_leo', nativeFacing: 'left' },
  sam: { name: 'Sam', textureKey: 'char_sam', nativeFacing: 'right' },
  chef: { name: 'Chef Tessa', textureKey: 'char_chef', nativeFacing: 'left' },
};

export const MAXIMS: Record<MaximId, MaximDefinition> = {
  quantity: {
    id: 'quantity',
    name: 'Quantity',
    shortRule: 'Give just enough info',
    color: '#3a86ff',
    plainDefinition:
      'Give the right amount of information — not way too little, and not way too much.',
    floutExplanation:
      'When someone gives a surprisingly short or vague answer, they are often being polite, hiding bad news, or hinting at what they left out!',
    everydayExample:
      'Asking "How was my singing?" and hearing "Well, you sure were loud!" — leaving out "good" sends a gentle hint.',
  },
  quality: {
    id: 'quality',
    name: 'Quality',
    shortRule: 'Be truthful (no sarcasm)',
    color: '#ff595e',
    plainDefinition:
      'Say what you believe is true, and avoid saying things that are obviously false.',
    floutExplanation:
      'When someone says the obvious opposite of reality (sarcasm or wild exaggeration), they expect you to spot the joke or frustration!',
    everydayExample:
      'Stepping in a giant puddle and saying, "Oh great, my favorite part of the day!"',
  },
  relation: {
    id: 'relation',
    name: 'Relation',
    shortRule: 'Stay on topic',
    color: '#19a7a8',
    plainDefinition:
      'Keep your reply connected to what the other person just asked or talked about.',
    floutExplanation:
      'When someone suddenly changes the subject or replies with a side comment, they are nudging you to notice a hint, warning, or trade!',
    everydayExample:
      'Asking "Is that cookie for me?" and hearing "Sure would be nice to have some pretzels..."',
  },
  manner: {
    id: 'manner',
    name: 'Manner',
    shortRule: 'Be clear & direct',
    color: '#8338ec',
    plainDefinition:
      'Speak clearly, in order, and without unnecessary riddles or confusing detours.',
    floutExplanation:
      'When someone talks in a roundabout, extra-formal, or playful riddle style, they may be keeping a secret, teasing, or softening criticism!',
    everydayExample:
      'A parent saying "Let\'s go get some I-C-E C-R-E-A-M" so a toddler won\'t catch on yet.',
  },
};

export const MAXIM_ORDER: MaximId[] = ['quantity', 'quality', 'relation', 'manner'];

export const RANKS: RankInfo[] = [
  {
    index: 0,
    title: 'Cafeteria Listener',
    badge: '🥪',
    backdrop: 'cafeteria',
    minSolved: 0,
    description: 'Decode friendly lunchroom teasing, trades, and kitchen clues!',
  },
  {
    index: 1,
    title: 'Hallway Diplomat',
    badge: '🎒',
    backdrop: 'hallway',
    minSolved: 4,
    description: 'Navigate locker favors, group projects, and hallway hints!',
  },
  {
    index: 2,
    title: 'Subtext Sleuth',
    badge: '🔎',
    backdrop: 'library',
    minSolved: 7,
    description: 'Master polite requests, diplomatic feedback, and everyday irony!',
  },
  {
    index: 3,
    title: 'Master Pragmatist',
    badge: '🏆',
    backdrop: 'library',
    minSolved: 10,
    description: 'You can read between the lines like a real-life linguistics pro!',
  },
];

export const TUTORIAL_CASE = {
  backdrop: 'cafeteria' as const,
  leftChar: 'chef' as CharacterId,
  rightChar: 'leo' as CharacterId,
  setupSpeaker: 'left' as const,
  setupText: 'Hey Leo, can you pass the salt?',
  targetSpeaker: 'right' as const,
  targetText: 'Yes! (sits completely still without moving)',
  choices: [
    {
      text: 'She is politely asking Leo to hand her the salt shaker.',
      isCorrect: true,
    },
    {
      text: 'She is running a science quiz on whether Leo has working arms.',
      isCorrect: false,
      wrongFeedback:
        'That is the literal dictionary meaning! In everyday life, "Can you...?" at a table is a polite indirect request.',
    },
  ],
  literalSummary: '"Are you physically able to lift the salt?" → "Yes!"',
  intendedSummary: '"Please hand me the salt shaker!"',
  realLifeTip:
    'Polite questions like "Can you pass the salt?" or "Could you open the window?" are indirect requests — people want action, not just a "yes"!',
};

export const CASES: CaseData[] = [
  // RANK 1: CAFETERIA LISTENER (Cases 1–4, introduces each maxim one by one)
  {
    id: 'case_1_chili',
    caseNumber: 1,
    title: 'The Mystery Chili',
    rankIndex: 0,
    backdrop: 'cafeteria',
    leftChar: 'sam',
    rightChar: 'maya',
    setupSpeaker: 'left',
    setupText: 'I tried a new chili recipe for lunch! How does it taste?',
    setupExpr: 0,
    targetSpeaker: 'right',
    targetText: 'Well... it is definitely very warm!',
    targetExpr: 1,
    listenerExpr: 2,
    floutedMaxim: 'quantity',
    maximHint:
      'Notice how Maya left out any words about flavor! Which maxim is about giving enough information?',
    subtextHint:
      'If someone only compliments the temperature of food, what are they politely avoiding saying?',
    subtextChoices: [
      {
        text: 'Maya did not love the flavor, so she is trying to be polite.',
        isCorrect: true,
      },
      {
        text: 'Maya thinks the chili is the best meal she has ever tasted.',
        isCorrect: false,
        wrongFeedback:
          'If she loved it, she would say "Delicious!" Saying only "it\'s warm" leaves out praise on purpose.',
      },
      {
        text: 'Maya wants Sam to put the chili in the microwave.',
        isCorrect: false,
        wrongFeedback:
          'She already said it\'s warm! Think about what information she chose NOT to share.',
      },
    ],
    literalSummary: '"The chili has a high temperature."',
    intendedSummary: '"I\'m not a big fan of the taste, but I don\'t want to hurt your feelings."',
    replayIcon: '?',
    replayLeftExpr: 1,
    replayRightExpr: 3,
    realLifeTip:
      'When a friend gives a very short or vague compliment, they might be sparing your feelings. It\'s okay to kindly ask, "Honest feedback — would you change anything?"',
  },
  {
    id: 'case_2_fries',
    caseNumber: 2,
    title: 'The Great Fry Spill',
    rankIndex: 0,
    backdrop: 'cafeteria',
    leftChar: 'maya',
    rightChar: 'leo',
    setupSpeaker: 'left',
    setupText: 'Whoa, your tray tipped! Your fries went everywhere!',
    setupExpr: 2,
    targetSpeaker: 'right',
    targetText: 'Oh, awesome! Picking fries off the floor is my absolute favorite hobby.',
    targetExpr: 1,
    listenerExpr: 0,
    floutedMaxim: 'quality',
    maximHint:
      'Is picking fries off the floor REALLY Leo\'s favorite hobby? Which maxim is about telling the truth?',
    subtextHint:
      'Leo is using sarcasm — saying the exact opposite of how he actually feels!',
    subtextChoices: [
      {
        text: 'Leo is annoyed about spilling his lunch and would appreciate a hand.',
        isCorrect: true,
      },
      {
        text: 'Leo genuinely loves cleaning floors and spilled them on purpose.',
        isCorrect: false,
        wrongFeedback:
          'That takes his words literally! Notice his eye-roll and the obvious exaggeration.',
      },
      {
        text: 'Leo is inviting Maya to join a floor-cleaning club after school.',
        isCorrect: false,
        wrongFeedback:
          'He\'s joking through frustration, not starting a real club!',
      },
    ],
    literalSummary: '"Picking fries off the floor is my favorite hobby."',
    intendedSummary: '"Ugh, this is frustrating — I\'m having a rough lunch moment!"',
    replayIcon: '!',
    replayLeftExpr: 3,
    replayRightExpr: 3,
    realLifeTip:
      'Sarcasm bends the Maxim of Quality by saying the opposite of what\'s true. Check facial expressions and tone — and offer a kind helping hand!',
  },
  {
    id: 'case_3_cookie',
    caseNumber: 3,
    title: 'The Cookie Negotiation',
    rankIndex: 0,
    backdrop: 'cafeteria',
    leftChar: 'maya',
    rightChar: 'leo',
    setupSpeaker: 'right',
    setupText: 'Hey Maya, are you gonna eat that extra chocolate chip cookie?',
    setupExpr: 0,
    targetSpeaker: 'left',
    targetText: 'You know, I sure do love trading for crunchy cheese crackers...',
    targetExpr: 1,
    listenerExpr: 0,
    floutedMaxim: 'relation',
    maximHint:
      'Maya didn\'t answer "yes" or "no" — she brought up cheese crackers instead! Which maxim is about staying on topic?',
    subtextHint:
      'Why would Maya mention Leo\'s cheese crackers right after he asked about her cookie?',
    subtextChoices: [
      {
        text: 'She will give Leo the cookie if he trades her his cheese crackers.',
        isCorrect: true,
      },
      {
        text: 'She completely forgot what Leo asked and is daydreaming about snacks.',
        isCorrect: false,
        wrongFeedback:
          'Her playful smirk shows she heard him loud and clear — she\'s making a lunchroom deal!',
      },
      {
        text: 'She is saying "no" and never wants to share snacks.',
        isCorrect: false,
        wrongFeedback:
          'She\'s actually open to sharing — she just wants a fair trade!',
      },
    ],
    literalSummary: '"I like cheese crackers."',
    intendedSummary: '"I\'ll trade you my cookie for your cheese crackers!"',
    replayIcon: '!?',
    replayLeftExpr: 3,
    replayRightExpr: 3,
    realLifeTip:
      'When someone answers a question with a seemingly off-topic clue, ask yourself: "How does this connect to what I just asked?" Often it\'s a friendly hint or negotiation!',
  },
  {
    id: 'case_4_recipe',
    caseNumber: 4,
    title: 'Chef Tessa\'s Secret Soup',
    rankIndex: 0,
    backdrop: 'cafeteria',
    leftChar: 'maya',
    rightChar: 'chef',
    setupSpeaker: 'left',
    setupText: 'Chef Tessa, this tomato soup is amazing! What\'s the secret ingredient?',
    setupExpr: 3,
    targetSpeaker: 'right',
    targetText:
      'First, locate a sturdy pot. Second, introduce tomatoes to warmth. Third... a certain chef keeps one mystery herb under lock and key!',
    targetExpr: 1,
    listenerExpr: 2,
    floutedMaxim: 'manner',
    maximHint:
      'Chef Tessa spoke in a super formal, roundabout, playful riddle instead of answering directly! Which maxim is about being clear and direct?',
    subtextHint:
      'Why did Chef Tessa stretch out the steps and avoid naming the herb?',
    subtextChoices: [
      {
        text: 'She\'s playfully teasing Maya because she wants to keep the secret ingredient a mystery.',
        isCorrect: true,
      },
      {
        text: 'She literally locked a spice jar in a bank vault and lost the key.',
        isCorrect: false,
        wrongFeedback:
          '"Under lock and key" is a playful figure of speech, not a literal safe!',
      },
      {
        text: 'She forgot how to make tomato soup.',
        isCorrect: false,
        wrongFeedback:
          'She knows the recipe by heart — her wink shows she\'s teasing!',
      },
    ],
    literalSummary: '"Locate a pot, warm tomatoes, and lock up one herb."',
    intendedSummary: '"Haha, nice try! My secret spice stays a playful mystery!"',
    replayIcon: '!',
    replayLeftExpr: 3,
    replayRightExpr: 3,
    realLifeTip:
      'People often bend the Maxim of Manner with playful wording or riddles to tease, build suspense, or keep a fun surprise!',
  },

  // RANK 2: HALLWAY DIPLOMAT (Cases 5–7)
  {
    id: 'case_5_slides',
    caseNumber: 5,
    title: 'The Science Slides',
    rankIndex: 1,
    backdrop: 'hallway',
    leftChar: 'sam',
    rightChar: 'leo',
    setupSpeaker: 'left',
    setupText: 'Hey Leo! Did you finish your five slides for our volcano presentation?',
    setupExpr: 0,
    targetSpeaker: 'right',
    targetText: 'I made the title slide!',
    targetExpr: 2,
    listenerExpr: 2,
    floutedMaxim: 'quantity',
    maximHint:
      'Sam asked about FIVE slides, and Leo only mentioned ONE! Which maxim is about giving the full amount of information?',
    subtextHint:
      'By only reporting the title slide, what is Leo indirectly admitting?',
    subtextChoices: [
      {
        text: 'He hasn\'t finished the other four slides yet and is behind schedule.',
        isCorrect: true,
      },
      {
        text: 'He finished all five slides and forgot to mention the other four.',
        isCorrect: false,
        wrongFeedback:
          'If all five were done, he\'d happily say "Yep, all done!" Leaving out the other four is the clue.',
      },
      {
        text: 'The teacher changed the assignment to only one slide.',
        isCorrect: false,
        wrongFeedback:
          'Nothing changed about the project — Leo is nervously admitting he just got started.',
      },
    ],
    literalSummary: '"I completed slide number one."',
    intendedSummary: '"Oops, I only started — I still have four slides left to do!"',
    replayIcon: '?',
    replayLeftExpr: 0,
    replayRightExpr: 3,
    realLifeTip:
      'In group projects, partial answers like "I started the intro" usually signal someone needs help or a quick plan. Follow up kindly: "Want to tackle slides 2–5 together?"',
  },
  {
    id: 'case_6_surprise',
    caseNumber: 6,
    title: 'The Hallway Surprise',
    rankIndex: 1,
    backdrop: 'hallway',
    leftChar: 'maya',
    rightChar: 'leo',
    setupSpeaker: 'right',
    setupText: 'So for Sam\'s surprise birthday party tomorrow, should I bring the giant—',
    setupExpr: 3,
    targetSpeaker: 'left',
    targetText: 'WHOA, cool locker posters! Also, hey Sam, great seeing you right behind Leo!',
    targetExpr: 2,
    listenerExpr: 2,
    floutedMaxim: 'relation',
    maximHint:
      'Maya suddenly interrupted with an off-topic comment about locker posters! Which maxim did she bend on purpose?',
    subtextHint:
      'Why would Maya abruptly switch topics and mention Sam standing right there?',
    subtextChoices: [
      {
        text: 'She is warning Leo to stop talking immediately so Sam doesn\'t hear about the surprise party!',
        isCorrect: true,
      },
      {
        text: 'She suddenly became fascinated by hallway posters and stopped caring about the party.',
        isCorrect: false,
        wrongFeedback:
          'Look at her panicked expression! Changing the subject was an emergency rescue.',
      },
      {
        text: 'She wants Leo to hang a birthday poster on Sam\'s locker.',
        isCorrect: false,
        wrongFeedback:
          'That would spoil the surprise! She\'s trying to steer the conversation away fast.',
      },
    ],
    literalSummary: '"Nice locker posters! Hi Sam!"',
    intendedSummary: '"SHHH! Stop talking — Sam is right behind you!"',
    replayIcon: '!',
    replayLeftExpr: 3,
    replayRightExpr: 2,
    realLifeTip:
      'A sudden topic change in a busy hallway or room is often a social "heads-up" that someone nearby shouldn\'t overhear. Pause and check your surroundings!',
  },
  {
    id: 'case_7_locker',
    caseNumber: 7,
    title: 'The Jammed Locker',
    rankIndex: 1,
    backdrop: 'hallway',
    leftChar: 'sam',
    rightChar: 'maya',
    setupSpeaker: 'left',
    setupText: 'Can you hold my 18 heavy textbooks for a second while I unjam my locker?',
    setupExpr: 1,
    targetSpeaker: 'right',
    targetText: 'Sure! Let me just casually balance this feather-light skyscraper on one pinky!',
    targetExpr: 1,
    listenerExpr: 3,
    floutedMaxim: 'quality',
    maximHint:
      'Are 18 textbooks really "feather-light" or balanced on one pinky? Which maxim involves saying something obviously untrue?',
    subtextHint:
      'Maya is exaggerating playfully (hyperbole) — what does she actually mean?',
    subtextChoices: [
      {
        text: 'She\'s teasing that the stack is super heavy, so Sam should hurry or split the pile.',
        isCorrect: true,
      },
      {
        text: 'She thinks textbooks are made of feathers and wants to do a magic trick.',
        isCorrect: false,
        wrongFeedback:
          'Calling a huge pile "feather-light" is classic playful exaggeration!',
      },
      {
        text: 'She is angry at Sam and refuses to help.',
        isCorrect: false,
        wrongFeedback:
          'Her teasing smirk and "Sure!" show she\'s happy to help — just joking about the weight.',
      },
    ],
    literalSummary: '"These 18 books are as light as feathers on my pinky."',
    intendedSummary: '"Whoa, these are heavy! I\'ll help, just please be quick!"',
    replayIcon: '!?',
    replayLeftExpr: 3,
    replayRightExpr: 3,
    realLifeTip:
      'Playful exaggeration (hyperbole) bends Quality to add humor without being mean. When a friend jokes about a heavy favor, thank them and pitch in fast!',
  },

  // RANK 3: SUBTEXT SLEUTH (Cases 8–10, Library Study Nook)
  {
    id: 'case_8_library',
    caseNumber: 8,
    title: 'The Humming Study Buddy',
    rankIndex: 2,
    backdrop: 'library',
    leftChar: 'sam',
    rightChar: 'leo',
    setupSpeaker: 'right',
    setupText: 'Hmm-hmm-hmmm! ♪ Oh, hey Sam, how is your math review going?',
    setupExpr: 3,
    targetSpeaker: 'left',
    targetText: 'It\'s super easy to hear every single note in this quiet library!',
    targetExpr: 1,
    listenerExpr: 2,
    floutedMaxim: 'relation',
    maximHint:
      'Leo asked about math, and Sam commented on how loud sounds carry in the library instead! Which maxim is about staying on topic?',
    subtextHint:
      'Why is Sam mentioning how clearly every note can be heard in a quiet library?',
    subtextChoices: [
      {
        text: 'Sam is politely hinting for Leo to stop humming so Sam can concentrate.',
        isCorrect: true,
      },
      {
        text: 'Sam is complimenting Leo\'s humming and wants him to sing louder.',
        isCorrect: false,
        wrongFeedback:
          'Notice Sam\'s awkward smile and the word "quiet library" — it\'s a gentle nudge to quiet down.',
      },
      {
        text: 'Sam is studying music notes instead of math.',
        isCorrect: false,
        wrongFeedback:
          'Sam is still working on math — Leo\'s humming is just making it hard to focus!',
      },
    ],
    literalSummary: '"Sound travels clearly in this quiet room."',
    intendedSummary: '"Could you please stop humming? I\'m trying to focus on math."',
    replayIcon: '?',
    replayLeftExpr: 3,
    replayRightExpr: 3,
    realLifeTip:
      'People often use indirect hints to stay polite instead of snapping "Be quiet!" Recognizing gentle cues helps everyone share study and family spaces smoothly.',
  },
  {
    id: 'case_9_essay',
    caseNumber: 9,
    title: 'The Book Report Draft',
    rankIndex: 2,
    backdrop: 'library',
    leftChar: 'maya',
    rightChar: 'leo',
    setupSpeaker: 'right',
    setupText: 'Be honest — is my book report ready to turn in right now?',
    setupExpr: 0,
    targetSpeaker: 'left',
    targetText:
      'Your ideas are awesome, though a reader might take a scenic detour trying to connect paragraph two to your ending.',
    targetExpr: 1,
    listenerExpr: 2,
    floutedMaxim: 'manner',
    maximHint:
      'Instead of bluntly saying "It\'s disorganized," Maya used a gentle metaphor ("scenic detour")! Which maxim is about direct, plain wording?',
    subtextHint:
      'What is Maya kindly suggesting Leo fix before turning in his report?',
    subtextChoices: [
      {
        text: 'The middle and ending feel jumpy, so Leo should reorganize his transitions first.',
        isCorrect: true,
      },
      {
        text: 'Leo should add a chapter about a road trip.',
        isCorrect: false,
        wrongFeedback:
          '"Scenic detour" is a gentle metaphor for a confusing jump in the writing, not a real trip!',
      },
      {
        text: 'The essay is 100% finished and needs zero edits.',
        isCorrect: false,
        wrongFeedback:
          'She praised his ideas first, then softened a helpful revision suggestion.',
      },
    ],
    literalSummary: '"A reader might take a scenic detour between paragraphs."',
    intendedSummary: '"Great ideas! Just smooth out the flow between paragraph 2 and the ending before turning it in."',
    replayIcon: '!?',
    replayLeftExpr: 3,
    replayRightExpr: 3,
    realLifeTip:
      'Softening constructive feedback with kind phrasing (bending Manner gently) helps classmates and family members hear suggestions without feeling criticized.',
  },
  {
    id: 'case_10_finale',
    caseNumber: 10,
    title: 'The Quiz Bowl Finale',
    rankIndex: 2,
    backdrop: 'library',
    leftChar: 'leo',
    rightChar: 'chef',
    setupSpeaker: 'left',
    setupText: 'Oh no! Five minutes before the Quiz Bowl and I dropped all 60 study flashcards!',
    setupExpr: 2,
    targetSpeaker: 'right',
    targetText: 'Well, look on the bright side — now they\'re professionally shuffled!',
    targetExpr: 1,
    listenerExpr: 3,
    floutedMaxim: 'quality',
    maximHint:
      'Dropping cards on the floor isn\'t really "professional shuffling"! Which maxim uses playful untruth or irony to lighten the mood?',
    subtextHint:
      'Why did Chef Tessa make a warm joke right as Leo panicked?',
    subtextChoices: [
      {
        text: 'She\'s using gentle humor to calm Leo\'s nerves and reassure him everything will be fine.',
        isCorrect: true,
      },
      {
        text: 'She thinks Leo should scatter his cards on purpose before every test.',
        isCorrect: false,
        wrongFeedback:
          'She\'s not giving real shuffling advice — she\'s helping Leo laugh instead of panic!',
      },
      {
        text: 'She is teasing Leo to make him more nervous.',
        isCorrect: false,
        wrongFeedback:
          'Her warm wink and upbeat tone are meant to cheer him up and take the pressure off!',
      },
    ],
    literalSummary: '"Your dropped cards are now professionally shuffled."',
    intendedSummary: '"Take a deep breath — it\'s no big deal! Let\'s scoop them up; you\'ve got this!"',
    replayIcon: '!',
    replayLeftExpr: 3,
    replayRightExpr: 3,
    realLifeTip:
      'Pragmatics isn\'t just spotting sarcasm — it\'s also feeling warmth! Friendly irony can turn a stressful moment into a shared laugh.',
  },
];

export const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  tutorialDone: false,
  score: 0,
  bestScore: 0,
  streak: 0,
  bestStreak: 0,
  currentCaseIndex: 0,
  solvedCaseIds: [],
  seenMaxims: [],
};

export function getRankForSolvedCount(solvedCount: number): RankInfo {
  let rank = RANKS[0];
  for (const r of RANKS) {
    if (solvedCount >= r.minSolved) {
      rank = r;
    }
  }
  return rank;
}
