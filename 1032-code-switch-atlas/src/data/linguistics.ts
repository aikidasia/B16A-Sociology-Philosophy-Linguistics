import { DialectRule, GlossaryTerm, ScenarioData, ScenarioId } from '../types';

export const GLOSSARY_TERMS: Record<string, GlossaryTerm> = {
  code_switching: {
    id: 'code_switching',
    term: 'Code-Switching',
    shortTag: 'Core Skill',
    plainDefinition:
      'Shifting smoothly between different ways of speaking—like dialects, slang, or formal language—depending on who you are with and where you are.',
    everydayExample:
      'Saying "Y\'all ready to eat?" at Grandma\'s table, then saying "Good evening, everyone, thank you for joining us" at a school presentation.',
    realWorldTip:
      'Almost everyone code-switches every day! It is a superpower of social awareness, not a sign that one way of speaking is better than another.'
  },
  register: {
    id: 'register',
    term: 'Social Register',
    shortTag: 'Tone & Setting',
    plainDefinition:
      'The level of formality and style you choose for a specific situation—such as Family Warmth, Peer Banter, or Formal Presentation.',
    everydayExample:
      'You wouldn\'t wear a tuxedo to play pickup basketball, and you wouldn\'t speak like a textbook while sharing cornbread with Grandma!',
    realWorldTip:
      'Reading the room helps you pick a register that makes your audience feel comfortable and respected.'
  },
  rule_governed: {
    id: 'rule_governed',
    term: 'Rule-Governed Grammar',
    shortTag: 'Linguistic Truth',
    plainDefinition:
      'Every dialect follows consistent, predictable grammar rules—even when those rules are different from "Standard" textbook English.',
    everydayExample:
      'In African American Vernacular English (AAVE), "She be working" means she works regularly, while "She working" means right now. Mixing those up actually breaks the dialect\'s grammar!',
    realWorldTip:
      'Linguists say no dialect is "broken" or "sloppy." Every regional variety has its own smart, organized system.'
  },
  habitual_aspect: {
    id: 'habitual_aspect',
    term: 'Habitual Aspect',
    shortTag: 'Grammar Feature',
    plainDefinition:
      'A special verb form that shows an action happens regularly over time, rather than just once right now.',
    everydayExample:
      '"Grandma be baking pies every Sunday" tells you it is a weekly tradition—something Standard English needs extra words like "usually" to say!',
    realWorldTip:
      'Many languages around the world (like Irish English and AAVE) have a built-in habitual aspect.'
  },
  prestige_dialect: {
    id: 'prestige_dialect',
    term: 'Prestige Dialect',
    shortTag: 'History & Society',
    plainDefinition:
      'The dialect that happens to be used in textbooks, newsrooms, and courts because of history and social power—NOT because its grammar is more logical.',
    everydayExample:
      'Hundreds of years ago, London\'s regional dialect became "Standard" English simply because printing presses and lawmakers were centered there.',
    realWorldTip:
      'Prestige is social, not linguistic! Knowing the prestige register opens doors, while honoring home dialects keeps communities strong.'
  },
  authentic_voice: {
    id: 'authentic_voice',
    term: 'Authentic Voice',
    shortTag: 'Identity & Pride',
    plainDefinition:
      'Staying proud of your community, stories, and perspective even when you switch into a formal register.',
    everydayExample:
      'In a Town Hall speech, you can use clear formal structure while warmly quoting your family\'s traditions and defending home dialects.',
    realWorldTip:
      'Agile code-switching means adding new tools to your voice—never erasing where you come from.'
  }
};

export const DIALECT_RULES: Record<string, DialectRule> = {
  habitual_be: {
    id: 'habitual_be',
    title: 'Habitual "Be"',
    variety: 'African American Vernacular English (AAVE)',
    scenarioId: 'kitchen',
    highlightPhrase: 'be baking',
    exampleQuote: '"Your cousin Maya be baking peach cobbler every Sunday!"',
    plainRule:
      'Using uninflected "be" + an "-ing" verb signals a regular, ongoing habit—different from something happening only at this exact moment.',
    whyItMatters:
      'This adds an extra shade of meaning (Habitual Aspect) that Standard English cannot express with a single verb form!',
    glossaryLink: 'habitual_aspect'
  },
  plural_yall: {
    id: 'plural_yall',
    title: 'Plural Second-Person "Y\'all"',
    variety: 'Southern & General Regional U.S. English',
    scenarioId: 'kitchen',
    highlightPhrase: 'y\'all',
    exampleQuote: '"Are y\'all ready for seconds before the pie cools?"',
    plainRule:
      '"Y\'all" (from "you all") clearly distinguishes talking to a group ("y\'all") from talking to one person ("you").',
    whyItMatters:
      'Older English had "thou" (one person) and "ye" (a group). When "thou" disappeared, speakers invented smart plural pronouns like "y\'all" and "yinz" to fill the gap!'
  },
  fixin_to: {
    id: 'fixin_to',
    title: '"Fixin\' To" Immediate Future',
    variety: 'Southern English & AAVE',
    scenarioId: 'court',
    highlightPhrase: 'fixin\' to',
    exampleQuote: '"Grab your sneakers—we\'re fixin\' to tip off the next game!"',
    plainRule:
      '"Fixin\' to" (often spoken as "finna") marks an action that is about to happen very soon—more immediate than a general "going to."',
    whyItMatters:
      'It follows strict grammar: you can say "I\'m fixin\' to leave" (right now), not "I\'m fixin\' to graduate in six years."'
  },
  positive_anymore: {
    id: 'positive_anymore',
    title: 'Positive "Anymore"',
    variety: 'Midland & Midwest U.S. English',
    scenarioId: 'court',
    highlightPhrase: 'packed anymore',
    exampleQuote: '"This court gets super packed anymore on Friday afternoons."',
    plainRule:
      'In Midland dialects, "anymore" can be used in positive statements to mean "nowadays" or "lately," showing a change over time.',
    whyItMatters:
      'Millions of speakers across Pennsylvania, Ohio, Indiana, and the Midwest use this consistent rule naturally every day.'
  },
  double_modals: {
    id: 'double_modals',
    title: 'Double Modals ("Might Could")',
    variety: 'Southern & Appalachian English',
    scenarioId: 'townhall',
    highlightPhrase: 'might could',
    exampleQuote: '"The school board might could sponsor a student language fair."',
    plainRule:
      'Pairing two helping verbs like "might could" softens a request or suggestion, making it extra polite and collaborative.',
    whyItMatters:
      'It obeys strict word order: speakers say "might could" (never "could might"), proving it is a systematic grammar rule!'
  },
  a_prefixing: {
    id: 'a_prefixing',
    title: 'A-Prefixing ("A-Gathering")',
    variety: 'Appalachian & Historic English',
    scenarioId: 'townhall',
    highlightPhrase: 'a-gathering',
    exampleQuote: '"Neighbors have been a-gathering in this hall for sixty years."',
    plainRule:
      'An "a-" prefix attaches to "-ing" action verbs that start with a stressed consonant sound (like "a-running" or "a-gathering"), never before vowels or nouns.',
    whyItMatters:
      'This rule dates back centuries to historical English ("on gathering" -> "a-gathering") and follows precise sound patterns!'
  }
};

export const SCENARIOS: Record<ScenarioId, ScenarioData> = {
  kitchen: {
    id: 'kitchen',
    title: 'Family Kitchen',
    shortName: 'Family Dinner',
    register: 'family',
    registerLabel: 'Family Warmth',
    registerSubtitle: 'Warm, relaxed, affectionate, and personal',
    accentColor: '#C85A32',
    bgKey: 'bg_kitchen',
    portraitKey: 'char_grandma',
    portraitPath: 'assets/sprites/char_grandma.png',
    mapX: 0.31,
    mapY: 0.72,
    summary:
      'Start your fieldwork at Sunday dinner with Grandma Mae. Practice warm family register and spot your first dialect rules!',
    completionTakeaway:
      'Wonderful work at the dinner table! You matched Family Warmth without sounding stiff, and you logged real grammatical rules from everyday family speech.',
    turns: [
      {
        id: 'kitchen_1',
        speakerName: 'Grandma Mae',
        speakerRole: 'Family Elder & Storyteller',
        portraitPath: 'assets/sprites/char_grandma.png',
        prompt:
          'Pull up a chair, sweetheart! Your cousin Maya be baking peach cobbler every Sunday, and the whole house smells like heaven. How\'s that school language project going?',
        discoverableRuleId: 'habitual_be',
        introduceConceptId: 'rule_governed',
        audienceCue: 'Target Register: Family Warmth — Be affectionate, relaxed, and genuine.',
        choices: [
          {
            id: 'k1_match',
            toneLabel: 'Family Warmth',
            toneKind: 'match',
            text: '"Mmm, I smelled that cobbler from the porch! My project\'s going great, Grandma—I\'m mapping how families talk and why every way of speaking has real rules."',
            isMatch: true,
            comfortDelta: 25,
            reactionTitle: 'Warm Connection!',
            reactionText:
              '"Aww, listen to you! Come get a big spoonful—you always know how to make this kitchen feel bright."',
            linguisticNote:
              'You matched Grandma\'s warmth and shared your project in friendly, everyday language.',
            burstColor: 'warm'
          },
          {
            id: 'k1_stiff',
            toneLabel: 'Overly Stiff Academic',
            toneKind: 'too-formal',
            text: '"Greetings, Grandmother. The olfactory aroma of your baked dessert is optimal. My sociolinguistic dissertation is progressing per schedule."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Grandma Chuckles Gently',
            reactionText:
              '"Whoa there, Professor! \'Olfactory aroma\'? Put down the dictionary at the dinner table, honey—talk to me like family! Try another response."',
            burstColor: 'gold'
          },
          {
            id: 'k1_slang',
            toneLabel: 'Hype Peer Slang',
            toneKind: 'too-casual',
            text: '"Yo, lowkey that cobbler slaps no cap, bruh. Project is mad chill, finna wrap it up."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Grandma Raises a Playful Eyebrow',
            reactionText:
              '"Haha, \'no cap\'? You\'re gonna have to translate that for your grandma! Save the court banter for your friends and give me some table warmth."',
            burstColor: 'gold'
          }
        ]
      },
      {
        id: 'kitchen_2',
        speakerName: 'Grandma Mae',
        speakerRole: 'Family Elder & Storyteller',
        portraitPath: 'assets/sprites/char_grandma.png',
        prompt:
          'I love that you\'re studying how people actually talk. Some folks used to tell me saying "y\'all" wasn\'t proper, even though everybody knows right away who I\'m talking to!',
        discoverableRuleId: 'plural_yall',
        introduceConceptId: 'prestige_dialect',
        audienceCue: 'Target Register: Family Warmth — Validate Grandma\'s voice with warmth and respect.',
        choices: [
          {
            id: 'k2_match',
            toneLabel: 'Warm & Affirming',
            toneKind: 'match',
            text: '"Honestly, Grandma, linguists love \'y\'all\'! It does something textbook English can\'t—it tells everyone you mean the whole table, not just one person."',
            isMatch: true,
            comfortDelta: 30,
            reactionTitle: 'Elder Pride Unlocked!',
            reactionText:
              '"Well look at that—I knew it made sense! Pass the sweet tea, sweetheart, you just made my whole week."',
            linguisticNote:
              'You explained a real linguistic truth ("prestige is social, not logical") in a cozy, family-friendly register!',
            burstColor: 'warm'
          },
          {
            id: 'k2_dismiss',
            toneLabel: 'Textbook Correction',
            toneKind: 'dismissive',
            text: '"Technically, \'you all\' is more prestigious in formal writing, so we should probably avoid \'y\'all\' even at home."',
            isMatch: false,
            comfortDelta: -8,
            reactionTitle: 'Grandma Offers Gentle Wisdom',
            reactionText:
              '"Now wait a minute, honey—knowing formal speech for a stage is great, but home speech isn\'t broken! Can you affirm our family voice instead?"',
            burstColor: 'gold'
          },
          {
            id: 'k2_stiff',
            toneLabel: 'Robotic Lecture',
            toneKind: 'too-formal',
            text: '"Indeed. The second-person plural pronoun exhibits morphological efficiency relative to standardized English paradigms."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Grandma Laughs Warmly',
            reactionText:
              '"My goodness, you swallowed a textbook before dinner! Tell me in plain, warm words why \'y\'all\' is so clever."',
            burstColor: 'gold'
          }
        ]
      }
    ]
  },

  court: {
    id: 'court',
    title: 'Community Basketball Court',
    shortName: 'Park Court',
    register: 'peer',
    registerLabel: 'Peer Banter',
    registerSubtitle: 'Upbeat, friendly, quick-witted, and authentic',
    accentColor: '#5A8F76',
    bgKey: 'bg_court',
    portraitKey: 'char_peer',
    portraitPath: 'assets/sprites/char_peer.png',
    mapX: 0.81,
    mapY: 0.66,
    summary:
      'Meet Devon at the sunlit park court! Switch smoothly into friendly Peer Banter and map two regional grammar rules in action.',
    completionTakeaway:
      'Smooth footwork AND smooth code-switching! You matched the upbeat peer vibe on the court while spotting systematic regional grammar.',
    turns: [
      {
        id: 'court_1',
        speakerName: 'Devon',
        speakerRole: 'Neighborhood Hoops Captain',
        portraitPath: 'assets/sprites/char_peer.png',
        prompt:
          'Hey, glad you pulled up! Lace up quick—we\'re fixin\' to start a 3-on-3 run before the sun drops. You got time for a quick game, or are you on full detective duty with that notebook?',
        discoverableRuleId: 'fixin_to',
        introduceConceptId: 'code_switching',
        audienceCue: 'Target Register: Peer Banter — Keep it lively, friendly, and natural.',
        choices: [
          {
            id: 'c1_match',
            toneLabel: 'Peer Banter',
            toneKind: 'match',
            text: '"Always down for a quick run! Give me two minutes to stash my notebook and I\'ll guard the perimeter—just don\'t leave me hanging on the pass!"',
            isMatch: true,
            comfortDelta: 25,
            reactionTitle: 'Squad Energy!',
            reactionText:
              '"Haha, bet! That\'s what I like to hear—let\'s see if your jump shot is as sharp as your field notes!"',
            linguisticNote:
              'Great agile shift! You moved from Family Warmth straight into upbeat Peer Banter.',
            burstColor: 'sage'
          },
          {
            id: 'c1_stiff',
            toneLabel: 'Boardroom Formal',
            toneKind: 'too-formal',
            text: '"Thank you for the invitation, Devon. I shall allocate fifteen minutes to recreational basketball prior to resuming my empirical documentation."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Devon Grins & Teases',
            reactionText:
              '"Whoa, did you just send me a calendar invite on the blacktop? Relax, we\'re just hooping! Try keeping it casual and friendly."',
            burstColor: 'gold'
          },
          {
            id: 'c1_family',
            toneLabel: 'Overly Parental',
            toneKind: 'too-casual',
            text: '"Oh sweetheart, make sure everyone drinks plenty of water and stretches their ankles carefully before we play."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Devon Laughs',
            reactionText:
              '"Haha, alright Coach Grandma! Hydration is cool, but hit me with that teammate energy instead."',
            burstColor: 'gold'
          }
        ]
      },
      {
        id: 'court_2',
        speakerName: 'Devon',
        speakerRole: 'Neighborhood Hoops Captain',
        portraitPath: 'assets/sprites/char_peer.png',
        prompt:
          'Good game! This court gets super packed anymore on Fridays—half the block shows up. Wait, are you really gonna talk about how our neighborhood talks in front of the whole Town Hall?',
        discoverableRuleId: 'positive_anymore',
        audienceCue: 'Target Register: Peer Banter — Share excitement like a friend, not a stiff pamphlet.',
        choices: [
          {
            id: 'c2_match',
            toneLabel: 'Authentic Peer Pride',
            toneKind: 'match',
            text: '"For real! I\'m showing the council that phrases we use every day actually follow super smart grammar rules. You gotta come sit in the front row!"',
            isMatch: true,
            comfortDelta: 30,
            reactionTitle: 'Hype & Support!',
            reactionText:
              '"Count me in! Putting our neighborhood\'s voice on the big map? That\'s legendary. Go crush that presentation!"',
            linguisticNote:
              'You shared your research clearly in Peer Banter—inviting your friend in without sounding stiff.',
            burstColor: 'sage'
          },
          {
            id: 'c2_stiff',
            toneLabel: 'Press Release',
            toneKind: 'too-formal',
            text: '"Affirmative. I will deliver a formal civic address regarding regional syntactic variations at 18:00 hours. Attendance is encouraged."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Devon Chuckles',
            reactionText:
              '"18:00 hours?! Bro, you\'re talking to me, not the mayor yet! Tell me like a friend why the presentation is gonna be cool."',
            burstColor: 'gold'
          },
          {
            id: 'c2_dismiss',
            toneLabel: 'Putting Down Slang',
            toneKind: 'dismissive',
            text: '"Yeah, I\'m going to explain why court slang is bad grammar and everyone should stop using it."',
            isMatch: false,
            comfortDelta: -8,
            reactionTitle: 'Devon Looks Surprised',
            reactionText:
              '"Wait, what? I thought your whole Atlas was about how every dialect has real rules! Let\'s re-frame that with pride."',
            burstColor: 'gold'
          }
        ]
      }
    ]
  },

  townhall: {
    id: 'townhall',
    title: 'Town Hall Auditorium',
    shortName: 'Town Hall',
    register: 'formal',
    registerLabel: 'Formal Presentation',
    registerSubtitle: 'Clear, poised, structured—while keeping authentic pride',
    accentColor: '#1E2D40',
    bgKey: 'bg_townhall',
    portraitKey: 'char_council',
    portraitPath: 'assets/sprites/char_council.png',
    mapX: 0.62,
    mapY: 0.25,
    summary:
      'Step up to the podium with Chairwoman Elena Morales! Code-switch into Formal Presentation register while celebrating your community\'s authentic voice.',
    completionTakeaway:
      'Standing ovation! You mastered Formal Presentation register while championing the core truth of sociolinguistics: every dialect is rule-governed, and prestige is social, not linguistic.',
    turns: [
      {
        id: 'townhall_1',
        speakerName: 'Chairwoman Elena Morales',
        speakerRole: 'Town Council & School Board Chair',
        portraitPath: 'assets/sprites/char_council.png',
        prompt:
          'Welcome to the podium! Neighbors have been a-gathering in this hall for sixty years, and we\'re eager to hear your student research. How would you open your presentation on our community\'s dialects?',
        discoverableRuleId: 'a_prefixing',
        introduceConceptId: 'authentic_voice',
        audienceCue: 'Target Register: Formal Presentation — Poised, clear, and proud of your community.',
        choices: [
          {
            id: 't1_match',
            toneLabel: 'Formal & Authentic',
            toneKind: 'match',
            text: '"Good evening, Chairwoman Morales and neighbors. Today I\'m proud to share our Code-Switch Atlas—showing how every regional English variety in our town follows consistent, rule-governed grammar."',
            isMatch: true,
            comfortDelta: 25,
            reactionTitle: 'Poised Opening!',
            reactionText:
              '"What a clear, engaging opening! You have the whole council\'s attention—please tell us what you discovered."',
            linguisticNote:
              'You nailed Formal Presentation register—respectful, clear, and brimming with pride in your community!',
            burstColor: 'gold'
          },
          {
            id: 't1_slang',
            toneLabel: 'Too Casual for Stage',
            toneKind: 'too-casual',
            text: '"Yo what\'s up council squad! My notebook is lowkey fire, so check out these wild words I found around the block."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Chairwoman Morales Smiles Kindly',
            reactionText:
              '"I love your enthusiasm! For a Town Hall presentation, though, let\'s switch into our formal stage register so every resident and board member can follow clearly."',
            burstColor: 'warm'
          },
          {
            id: 't1_family',
            toneLabel: 'Dinner-Table Casual',
            toneKind: 'too-casual',
            text: '"Hey y\'all, pass the mic—Grandma made cobbler and told me to tell you guys our neighborhood talks great."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Gentle Podium Coaching',
            reactionText:
              '"That sounds so warm! Try framing your family\'s inspiration in a poised opening statement fit for the auditorium."',
            burstColor: 'warm'
          }
        ]
      },
      {
        id: 'townhall_2',
        speakerName: 'Chairwoman Elena Morales',
        speakerRole: 'Town Council & School Board Chair',
        portraitPath: 'assets/sprites/char_council.png',
        prompt:
          'That\'s fascinating. The school board might could sponsor a Community Language Fair next spring! Before we vote, one parent asks: "If we teach Standard English in school, does that mean home dialects are wrong?"',
        discoverableRuleId: 'double_modals',
        audienceCue: 'Target Register: Formal Presentation — Answer clearly, accurately, and inclusively.',
        choices: [
          {
            id: 't2_match',
            toneLabel: 'Clear Sociolinguist Answer',
            toneKind: 'match',
            text: '"Not at all! Standard English is a prestige dialect shaped by history, not superior logic. Teaching students to code-switch adds a formal tool while honoring the rich, rule-governed dialects spoken at home."',
            isMatch: true,
            comfortDelta: 35,
            reactionTitle: 'Unanimous Applause!',
            reactionText:
              '"Bravo! You answered that with clarity, respect, and real evidence. The Community Language Fair is officially approved!"',
            linguisticNote:
              'Masterful code-switching! You used Formal Presentation register to defend linguistic equality and authentic voice.',
            burstColor: 'gold'
          },
          {
            id: 't2_dismiss',
            toneLabel: 'Reinforcing Myth',
            toneKind: 'dismissive',
            text: '"Yes, home dialects are broken grammar, so students should replace them completely with textbook English."',
            isMatch: false,
            comfortDelta: -10,
            reactionTitle: 'Chairwoman Morales Prompts Reflection',
            reactionText:
              '"Wait—remember what your own Field Notebook proved! Every dialect has consistent grammar rules. Try explaining how formal skills and home dialects work together."',
            burstColor: 'warm'
          },
          {
            id: 't2_slang',
            toneLabel: 'Informal Shrug',
            toneKind: 'too-casual',
            text: '"Nah, chill out—people just talk however they wanna vibe, it\'s no big deal."',
            isMatch: false,
            comfortDelta: -5,
            reactionTitle: 'Chairwoman Morales Guides You',
            reactionText:
              '"You\'ve got the right spirit, but parents want to hear the linguistic reasoning clearly. Try giving a structured, reassuring presentation answer."',
            burstColor: 'warm'
          }
        ]
      }
    ]
  }
};

export const SCENARIO_ORDER: ScenarioId[] = ['kitchen', 'court', 'townhall'];

export const TUTORIAL_STEPS = [
  {
    step: 1,
    badge: 'Step 1 of 3 • Welcome, Sociolinguist!',
    title: 'Audience & Social Register',
    body: 'Every place has its own vibe—called a Social Register. Right now you\'re at Grandma\'s dinner table, where Family Warmth shines. Switching smoothly between settings is called Code-Switching!'
  },
  {
    step: 2,
    badge: 'Step 2 of 3 • Reading the Room',
    title: 'Watch the Comfort Meter',
    body: 'Picking a response that fits the audience triggers colorful dialogue bursts and raises the Comfort Meter. Pick a mismatch? No worries—elders and friends will give you a warm, funny hint so you can try again!'
  },
  {
    step: 3,
    badge: 'Step 3 of 3 • Your Field Notebook',
    title: 'Tap Glowing Dialect Phrases!',
    body: 'Look for golden underlined phrases in speech bubbles (like "be baking" or "y\'all"). Tap them to uncover the consistent grammar rules inside regional English and save them to your Field Notebook!'
  }
];
