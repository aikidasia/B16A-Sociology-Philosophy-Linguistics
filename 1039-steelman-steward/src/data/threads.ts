import { ConceptWizardData, ForumThread, GlossaryEntry } from '../types';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Strawman',
    plainDef:
      'Twisting or exaggerating what someone said into an unfair cartoon version so it is easier to attack.',
    example:
      'Example: Someone asks for safer bike lanes, and a reply says, "So you want to ban all cars forever?!"',
  },
  {
    term: 'Steelmanning',
    plainDef:
      'The opposite of a strawman! You state the other person’s strongest, fairest point first—so they feel truly heard—before sharing your own view.',
    example:
      'Example: "You care about making sure parents can still get to work on time—that matters a lot. What if we test one side street first?"',
  },
  {
    term: 'De-escalation',
    plainDef:
      'Lowering the emotional temperature of a heated argument using calm words, curiosity, and shared goals instead of insults.',
    example:
      'Example: Replacing "You obviously didn’t read!" with "Could we look at the schedule together?"',
  },
  {
    term: 'Context Pin',
    plainDef:
      'A verified fact or trusted local source pinned to the top of a thread. It clears up rumors and cools down heated replies.',
    example:
      'Example: Pinning the actual Park Noise Study so everyone debates real numbers instead of guesses.',
  },
  {
    term: 'Escalation Wave',
    plainDef:
      'A sudden burst of heated comments when emotions run high online. Deploying Context Pins and steelmanning fast keeps Community Trust healthy.',
    example:
      'Example: A rumor spreads in a neighborhood forum and three angry replies pop up in a row.',
  },
  {
    term: 'Community Trust',
    plainDef:
      'How safe and respected people feel sharing ideas in the forum. Unchecked flame wars drain Trust; Steelmanning and Context Pins raise it!',
    example:
      'Goal: Resolve all heated comments while keeping Community Trust above the target line.',
  },
];

export const CONCEPT_WIZARDS: Record<string, ConceptWizardData> = {
  tutorial_intro: {
    id: 'tutorial_intro',
    title: 'Welcome, Community Steward!',
    icon: 'steward',
    subtitle: 'Your job: turn heated flame wars into thoughtful conversations.',
    paragraphs: [
      'Online forums get heated fast when people attack a Strawman—an unfair, exaggerated cartoon of what the other side actually means.',
      'You can flip the script with Steelmanning: summarizing the other person’s strongest, fairest concern before offering a calm, evidence-based reply.',
    ],
    bulletTips: [
      '1. Tap any heated (red-orange) comment to open the Steward Workbench.',
      '2. Spot the Strawman phrase, pick the fair Steelman summary, and pair it with a Calm Response.',
      '3. Watch Community Trust and the Calm-Tone Thermometer rise!',
    ],
    buttonLabel: 'Start Guided Tutorial',
  },
  context_pins_intro: {
    id: 'context_pins_intro',
    title: 'New Tool: Context Pins',
    icon: 'pin',
    subtitle: 'Freeze helpful, verified sources right onto the thread!',
    paragraphs: [
      'In real online communities, moderators share trusted local reports or schedules so neighbors aren’t arguing over rumors.',
      'Look for the teal Context Pin Tray above the comments. Tap any verified source card to pin it to the thread!',
    ],
    bulletTips: [
      'Pinning a Context Pin instantly boosts Community Trust.',
      'It also cools down misinformation, slowing how fast heated comments drain Trust.',
    ],
    buttonLabel: 'Got It — Let’s Pin & Moderate',
  },
  escalation_waves_intro: {
    id: 'escalation_waves_intro',
    title: 'New Challenge: Escalation Waves',
    icon: 'badge',
    subtitle: 'Sometimes heated replies arrive in waves while you moderate.',
    paragraphs: [
      'When a topic goes viral in a school or town forum, new heated comments can pop up before you finish reading the first ones!',
      'Watch the Wave Timer badge at the top of the thread. Pinning Context Pins early helps cool the whole thread while you steelman each reply.',
    ],
    bulletTips: [
      'Keep an eye on Community Trust—if it hits 0%, the thread locks.',
      'Deploy Context Pins right away to slow Trust drain during busy waves.',
      'Steelman every heated comment to earn the Calm Under Fire badge!',
    ],
    buttonLabel: 'Ready for the Wave',
  },
  mastery_intro: {
    id: 'mastery_intro',
    title: 'Civic Mastery: Full Town Forum',
    icon: 'badge',
    subtitle: 'Combine every Steward skill on a lively neighborhood proposal.',
    paragraphs: [
      'Neighbors are debating a new Protected Bike Lane Pilot on Maple Street. Strong feelings are flying from commuters, parents, and students alike.',
      'Use everything you’ve practiced: deploy Context Pins to anchor the facts, handle Escalation Waves calmly, and steelman every heated comment!',
    ],
    bulletTips: [
      '3 Context Pins are available in your tray—use them strategically.',
      'Resolve all heated comments above 70% Trust to earn the Master Steelman Steward badge!',
    ],
    buttonLabel: 'Open the Town Forum',
  },
};

export const FORUM_THREADS: ForumThread[] = [
  {
    id: 'school-start-times',
    levelNumber: 1,
    title: 'Later School Start Times (8:30 AM)',
    subtitle:
      'The school board is considering shifting middle & high school start times from 7:45 AM to 8:30 AM so teens get more sleep.',
    isTutorial: true,
    introWizardId: 'tutorial_intro',
    targetTrust: 70,
    startingTrust: 58,
    waveIntervalSec: 0,
    badgeName: 'Bridge Builder',
    badgeDesc: 'Completed your first guided thread by turning strawmen into fair steelman exchanges.',
    skillTakeaway: 'Always name the other person’s real underlying concern before offering a solution.',
    pins: [],
    comments: [
      {
        id: 't1-op',
        author: 'Principal Alvarez',
        role: 'Forum Host · Oakridge School District',
        avatarIndex: 3,
        isOpeningPost: true,
        rawText:
          'Welcome, families and students! We are gathering community input on moving the first bell from 7:45 AM to 8:30 AM next fall. What opportunities or challenges should we plan for?',
      },
      {
        id: 't1-c1',
        author: 'EarlyBirdDad',
        role: 'Parent of 8th Grader',
        avatarIndex: 1,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0, // Tutorial first thread has zero stress drain
        rawText:
          'This is ridiculous. People pushing for 8:30 AM just want lazy kids to sleep all day! What about working parents who have to commute at 8:00?',
        tokens: [
          {
            id: 't1-c1-a',
            text: 'This is ridiculous.',
            clickable: true,
            feedback: 'That sounds frustrated, but look for the phrase that twists the other side’s motive into an unfair cartoon!',
          },
          {
            id: 't1-c1-b',
            text: 'People pushing for 8:30 AM just want lazy kids to sleep all day!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't1-c1-c',
            text: 'What about working parents who have to commute at 8:00?',
            clickable: true,
            feedback: 'Wait—that part is actually his real, valid concern about commuting! Look for the unfair exaggeration instead.',
          },
        ],
        strawmanExplanation:
          'Spot on! Claiming supporters "just want lazy kids to sleep all day" is a Strawman—it ignores health research and attacks a cartoon motive instead.',
        steelmanOptions: [
          {
            id: 't1-c1-s1',
            text: 'You’re pointing out a real challenge: shifting the bell later could clash with parents’ morning work commutes and drop-off schedules.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'True Steelman! You lifted up his strongest real concern—morning drop-off for working families—fairly and respectfully.',
          },
          {
            id: 't1-c1-s2',
            text: 'You clearly hate teen health and only care about your own morning schedule.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'Careful—that’s another Strawman! Accusing him of hating teen health will escalate the flame war.',
          },
          {
            id: 't1-c1-s3',
            text: 'Schedules are hard for everyone, so let’s just ignore commute timing for now.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Too dismissive! A real steelman shows you actually understood why their concern matters.',
          },
        ],
        responseOptions: [
          {
            id: 't1-c1-r1',
            text: 'If the district offered a free 7:45 AM supervised library or breakfast club for early drop-offs, would that help your family’s commute?',
            isCorrect: true,
            feedback: 'Warm, curious, and solution-focused! That invites collaboration instead of an argument.',
          },
          {
            id: 't1-c1-r2',
            text: 'Maybe you should just ask your boss for a different job schedule instead of complaining.',
            isCorrect: false,
            feedback: 'That sounds sarcastic and defensive—try asking a curious question that explores a shared solution.',
          },
        ],
        steelmannedSummary:
          'You’re raising an important concern: a later bell could make morning drop-off tough for parents with 8:00 AM commutes.',
        calmResponse:
          'If the school offered a free 7:45 AM supervised breakfast & study hall for early drop-offs, would that help bridge the gap?',
      },
      {
        id: 't1-c2',
        author: 'Maya_Plays_Soccer',
        role: '10th Grade Student',
        avatarIndex: 0,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0,
        rawText:
          'Adults who oppose 8:30 AM literally don’t care if students are exhausted zombies! And if practice runs later, we’ll be playing in the dark anyway.',
        tokens: [
          {
            id: 't1-c2-a',
            text: 'Adults who oppose 8:30 AM literally don’t care if students are exhausted zombies!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't1-c2-b',
            text: 'And if practice runs later, we’ll be playing in the dark anyway.',
            clickable: true,
            feedback: 'That’s a practical worry about daylight for sports—look for the phrase that unfairly assumes adults don’t care at all.',
          },
        ],
        strawmanExplanation:
          'Nice catch! Saying adults "literally don’t care" turns people with real scheduling worries into uncaring villains.',
        steelmanOptions: [
          {
            id: 't1-c2-s1',
            text: 'You’re emphasizing two real priorities: students genuinely need healthy sleep to focus, and athletes still need safe daylight for after-school sports.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Excellent Steelman! You captured both her care for student sleep and her practical concern about sports daylight.',
          },
          {
            id: 't1-c2-s2',
            text: 'You just want to skip first period and complain about soccer practice.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman—it belittles her real concerns about sleep and athletics.',
          },
          {
            id: 't1-c2-s3',
            text: 'Sleep is fine, let’s talk about bus routes instead.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'That brushes past her point without showing you heard her strongest concern.',
          },
        ],
        responseOptions: [
          {
            id: 't1-c2-r1',
            text: 'Both sleep and athletics matter. Several nearby schools added field lights or morning weight-room hours—what ideas do players like best?',
            isCorrect: true,
            feedback: 'Great evidence-based curiosity! Bringing real examples and asking students’ ideas builds trust.',
          },
          {
            id: 't1-c2-r2',
            text: 'Stop exaggerating about being zombies—plenty of people woke up early in the past.',
            isCorrect: false,
            feedback: 'Dismissing her experience raises the temperature. Try validating the goal and sharing practical options.',
          },
        ],
        steelmannedSummary:
          'You’re highlighting two real needs: students perform better with enough sleep, and teams need safe daylight for practice.',
        calmResponse:
          'Nearby districts tested field lights and staggered practice times—which options do you think would work best for Oakridge teams?',
      },
      {
        id: 't1-c3',
        author: 'BusRouteBen',
        role: 'Neighbor & Transit Volunteer',
        avatarIndex: 2,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0,
        rawText:
          'Nobody on the board has ever used a calendar! Changing the bell means double the buses and total gridlock on Elm Street.',
        tokens: [
          {
            id: 't1-c3-a',
            text: 'Nobody on the board has ever used a calendar!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't1-c3-b',
            text: 'Changing the bell means double the buses and total gridlock on Elm Street.',
            clickable: true,
            feedback: 'Traffic and bus routing is his real practical concern! Spot the personal jab that assumes the board can’t plan.',
          },
        ],
        strawmanExplanation:
          'Right! Claiming "nobody has ever used a calendar" mocks the planners instead of focusing on bus logistics.',
        steelmanOptions: [
          {
            id: 't1-c3-s1',
            text: 'You’re raising a crucial logistics question: if elementary and high school buses overlap, traffic on Elm Street could get congested.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Spot-on Steelman! You turned a jab into a clear, actionable transit question.',
          },
          {
            id: 't1-c3-s2',
            text: 'You just hate school buses and don’t want kids getting to school.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'Whoa, that’s a Strawman! Keep it fair to what Ben actually worries about.',
          },
          {
            id: 't1-c3-s3',
            text: 'Traffic happens everywhere, no need to look at Elm Street.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Brushing off neighborhood traffic worries lowers Community Trust.',
          },
        ],
        responseOptions: [
          {
            id: 't1-c3-r1',
            text: 'Great point to check early. The transit office modeled a flipped tier where elementary starts 20 minutes earlier—would you look over the Elm Street map with us?',
            isCorrect: true,
            feedback: 'Wonderful! Inviting a skeptical neighbor to review real data turns critics into collaborators.',
          },
          {
            id: 't1-c3-r2',
            text: 'If you actually attended board meetings you’d know they already thought of that.',
            isCorrect: false,
            feedback: 'A scolding tone makes people defensive. Share the info warmly and invite their input!',
          },
        ],
        steelmannedSummary:
          'You’re flagging a key logistics risk: overlapping bus tiers could cause rush-hour gridlock on Elm Street.',
        calmResponse:
          'The transit team modeled a staggered route to avoid overlap—would you like to review the Elm Street timing map and spot any blind spots?',
      },
    ],
  },

  {
    id: 'park-skate-zone',
    levelNumber: 2,
    title: 'Community Park Skate Zone',
    subtitle:
      'Neighbors are discussing adding a small beginner-friendly skate plaza to the east corner of Willow Park.',
    introWizardId: 'context_pins_intro',
    targetTrust: 70,
    startingTrust: 55,
    waveIntervalSec: 0,
    badgeName: 'Fact Anchor',
    badgeDesc: 'Used verified Context Pins alongside Steelmanning to cool down neighborhood rumors.',
    skillTakeaway: 'Pairing trusted facts (Context Pins) with empathy stops rumors before they spread.',
    pins: [
      {
        id: 'pin-noise',
        title: 'Pin: Acoustic Noise Study',
        source: 'Parks Dept. 2026 Report',
        summary: 'Smooth concrete + cedar hedge buffer keeps skate plaza sound below normal playground levels (58 dB).',
        trustBoost: 10,
        coolBonus: 0.45,
      },
      {
        id: 'pin-youth',
        title: 'Pin: Youth Rec Survey',
        source: 'Oakridge Youth Council',
        summary: '74% of local middle-schoolers requested a safe, lit spot to skate off busy sidewalks.',
        trustBoost: 10,
        coolBonus: 0.45,
      },
    ],
    comments: [
      {
        id: 't2-op',
        author: 'Nadia Chen',
        role: 'Parks Planner · Willow District',
        avatarIndex: 3,
        isOpeningPost: true,
        rawText:
          'Hello neighbors! We’re reviewing a proposal for a beginner skate & scooter zone on the paved east corner of Willow Park. Share your hopes and questions below!',
      },
      {
        id: 't2-c1',
        author: 'GardenGrace',
        role: 'Willow St. Homeowner',
        avatarIndex: 2,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.35,
        rawText:
          'So the city wants to turn our peaceful park into a 24/7 deafening rock concert?! My porch faces the east corner.',
        tokens: [
          {
            id: 't2-c1-a',
            text: 'So the city wants to turn our peaceful park into a 24/7 deafening rock concert?!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't2-c1-b',
            text: 'My porch faces the east corner.',
            clickable: true,
            feedback: 'Living right across from the east corner is a real fact! Look for the exaggerated cartoon claim.',
          },
        ],
        strawmanExplanation:
          'Yes! Comparing a daytime beginner skate corner to a "24/7 deafening rock concert" is a classic Strawman exaggeration.',
        steelmanOptions: [
          {
            id: 't2-c1-s1',
            text: 'Because your porch faces that corner, you want to protect the quiet, relaxing feel of your home—especially in the evenings.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Thoughtful Steelman! Anyone living next to a park would care about peace and quiet.',
          },
          {
            id: 't2-c1-s2',
            text: 'You don’t want kids to have fun anywhere in the neighborhood.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman in reverse! Focus on her genuine wish for a peaceful porch.',
          },
          {
            id: 't2-c1-s3',
            text: 'Parks are supposed to be noisy, so porches shouldn’t matter.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Dismissing a neighbor’s home comfort won’t build trust.',
          },
        ],
        responseOptions: [
          {
            id: 't2-c1-r1',
            text: 'The plan closes the plaza at dusk and adds a thick cedar sound-buffer hedge—testing showed it’s quieter than the swings. What evening hours feel fairest to you?',
            isCorrect: true,
            feedback: 'Clear evidence + a respectful question! That lowers the heat immediately.',
          },
          {
            id: 't2-c1-r2',
            text: 'You’re overreacting—it’s just skateboards, not a stadium.',
            isCorrect: false,
            feedback: 'Telling someone they’re "overreacting" almost always makes arguments hotter.',
          },
        ],
        steelmannedSummary:
          'Since your porch faces the east corner, preserving a peaceful home environment—especially at night—is really important to you.',
        calmResponse:
          'The design closes at dusk with a cedar hedge buffer that tests quieter than the playground. Would a 7:30 PM closing sign help protect evening quiet?',
      },
      {
        id: 't2-c2',
        author: 'KickflipKai',
        role: '9th Grade Skater',
        avatarIndex: 0,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.35,
        rawText:
          'Neighbors complaining about noise obviously just hate teenagers existing outside. Where else are we supposed to practice safely?',
        tokens: [
          {
            id: 't2-c2-a',
            text: 'Neighbors complaining about noise obviously just hate teenagers existing outside.',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't2-c2-b',
            text: 'Where else are we supposed to practice safely?',
            clickable: true,
            feedback: 'Asking for a safe place to practice is a super fair question—spot the unfair assumption about neighbors!',
          },
        ],
        strawmanExplanation:
          'Spot on! Assuming neighbors "hate teenagers existing" turns a sound-level worry into personal hostility.',
        steelmanOptions: [
          {
            id: 't2-c2-s1',
            text: 'You’re looking for a safe, welcoming spot off busy streets where young people can stay active and build skills.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Great Steelman! You focused on Kai’s real need for a safe, welcoming space.',
          },
          {
            id: 't2-c2-s2',
            text: 'You just want to be loud and ignore park rules.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'Careful—that’s a Strawman about Kai! Look for the strongest, fairest version of his point.',
          },
          {
            id: 't2-c2-s3',
            text: 'Maybe try a different hobby that doesn’t need concrete.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'That dismisses his interest instead of engaging constructively.',
          },
        ],
        responseOptions: [
          {
            id: 't2-c2-r1',
            text: 'Having a dedicated safe spot off traffic sidewalks helps everyone! Would local skaters be open to co-designing a courtesy code with nearby neighbors?',
            isCorrect: true,
            feedback: 'Awesome! Co-designing community agreements creates shared ownership.',
          },
          {
            id: 't2-c2-r2',
            text: 'If skaters were more polite, neighbors wouldn’t complain in the first place.',
            isCorrect: false,
            feedback: 'Blaming all skaters escalates defensiveness. Invite partnership instead!',
          },
        ],
        steelmannedSummary:
          'You’re advocating for a safe, welcoming place off busy roads where teens can stay active and practice.',
        calmResponse:
          'A dedicated spot keeps sidewalks safer for everyone—would youth skaters like to help co-write the park’s courtesy signs with Willow St. neighbors?',
      },
      {
        id: 't2-c3',
        author: 'StrollerSam',
        role: 'Parent of Toddler',
        avatarIndex: 1,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.35,
        rawText:
          'Great, so now reckless skaters are going to fly straight into the toddler sandbox! Why are we putting kids in danger?',
        tokens: [
          {
            id: 't2-c3-a',
            text: 'Great, so now reckless skaters are going to fly straight into the toddler sandbox!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't2-c3-b',
            text: 'Why are we putting kids in danger?',
            clickable: true,
            feedback: 'Protecting little kids is a genuine concern—look for the dramatic caricature of skaters flying into the sandbox.',
          },
        ],
        strawmanExplanation:
          'Right! Imagining "reckless skaters flying into the sandbox" exaggerates the layout before checking the safety barriers.',
        steelmanOptions: [
          {
            id: 't2-c3-s1',
            text: 'Keeping toddlers safely separated from fast-moving wheels is a top priority for families using the playground.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Crystal-clear Steelman! Safety separation is something every skater and parent agrees on.',
          },
          {
            id: 't2-c3-s2',
            text: 'You think older kids shouldn’t even be allowed inside Willow Park.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That exaggerates Sam’s view into a Strawman.',
          },
          {
            id: 't2-c3-s3',
            text: 'Toddlers should just stay on the other side of town.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'That ignores a very real playground safety need.',
          },
        ],
        responseOptions: [
          {
            id: 't2-c3-r1',
            text: 'Totally agree on clear separation: the skate zone is 90 feet away with a low fence and separate path. Would adding clear sightlines near the bench help?',
            isCorrect: true,
            feedback: 'Evidence + empathy! Sharing the exact safety layout reassures parents immediately.',
          },
          {
            id: 't2-c3-r2',
            text: 'Read the blueprint next time before panicking about the sandbox.',
            isCorrect: false,
            feedback: 'Scolding people for not reading blueprints raises heat. Share the facts kindly!',
          },
        ],
        steelmannedSummary:
          'You want to be 100% sure toddlers have a clearly separated, safe play zone away from fast wheels.',
        calmResponse:
          'The blueprint places the skate zone 90 feet from the sandbox with a low safety fence—would a dedicated walking path make it feel even safer?',
      },
      {
        id: 't2-c4',
        author: 'BudgetBarb',
        role: 'Neighborhood Treasurer',
        avatarIndex: 2,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.35,
        rawText:
          'The city loves throwing taxpayer money in the trash on trendy fads! We still need fresh paint on the picnic pavilion.',
        tokens: [
          {
            id: 't2-c4-a',
            text: 'The city loves throwing taxpayer money in the trash on trendy fads!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't2-c4-b',
            text: 'We still need fresh paint on the picnic pavilion.',
            clickable: true,
            feedback: 'Maintaining existing park spaces is a real priority! Spot the exaggerated attack on city spending.',
          },
        ],
        strawmanExplanation:
          'Good eye! Calling a youth rec area "throwing money in the trash on fads" dismisses the project instead of debating budget priorities.',
        steelmanOptions: [
          {
            id: 't2-c4-s1',
            text: 'You want to make sure park funds are spent responsibly and that existing features like the picnic pavilion don’t get neglected.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Great Steelman! Responsible stewardship of shared funds is a strong, fair point.',
          },
          {
            id: 't2-c4-s2',
            text: 'You’re refusing to spend a single dime on anything new.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That turns Barb’s concern into an unfair extreme.',
          },
          {
            id: 't2-c4-s3',
            text: 'Old picnic tables aren’t as cool as skateboards anyway.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'That brushes off her maintenance priority.',
          },
        ],
        responseOptions: [
          {
            id: 't2-c4-r1',
            text: 'Good news: a state youth-health grant covers 80% of the skate plaza, leaving the regular maintenance budget intact for painting the pavilion!',
            isCorrect: true,
            feedback: 'Fact-based and reassuring! Now both priorities can win together.',
          },
          {
            id: 't2-c4-r2',
            text: 'You clearly don’t understand how municipal grants work.',
            isCorrect: false,
            feedback: 'Condescending replies shut down dialogue. Share budget facts warmly!',
          },
        ],
        steelmannedSummary:
          'You want park dollars used responsibly so existing spaces like the picnic pavilion stay well-maintained.',
        calmResponse:
          'A state youth-health grant funds 80% of the skate zone, which leaves our regular park maintenance budget open for repainting the pavilion!',
      },
    ],
  },

  {
    id: 'library-gaming-club',
    levelNumber: 3,
    title: 'Public Library Gaming Club',
    subtitle:
      'The town library wants to host a Friday afternoon Tabletop & Co-op Video Game Club for ages 10–17 in Community Room B.',
    introWizardId: 'escalation_waves_intro',
    targetTrust: 70,
    startingTrust: 58,
    waveIntervalSec: 18,
    badgeName: 'Calm Under Fire',
    badgeDesc: 'Guided a lively thread through Escalation Waves with steady Steelmanning and Context Pins.',
    skillTakeaway: 'When replies arrive fast, anchor facts first with Context Pins, then steelman one voice at a time.',
    pins: [
      {
        id: 'pin-rooms',
        title: 'Pin: Library Floorplan',
        source: 'Oakridge Public Library',
        summary: 'Community Room B has sound-insulated glass doors—completely separate from the Quiet Reading Wing.',
        trustBoost: 11,
        coolBonus: 0.45,
      },
      {
        id: 'pin-literacy',
        title: 'Pin: Digital Literacy Data',
        source: 'ALA Youth Learning Brief',
        summary: 'Library game clubs boost teen library card sign-ups by 40% and teach teamwork & problem-solving.',
        trustBoost: 11,
        coolBonus: 0.45,
      },
    ],
    comments: [
      {
        id: 't3-op',
        author: 'Librarian Tessa',
        role: 'Youth Services · Oakridge Library',
        avatarIndex: 3,
        isOpeningPost: true,
        rawText:
          'Hi everyone! We’re planning a free Friday 3:30–5:30 PM Tabletop & Co-op Gaming Club in Room B. How can we make it welcoming for both players and quiet readers?',
      },
      {
        id: 't3-c1',
        author: 'QuietReaderRon',
        role: 'Daily Newspaper Visitor',
        avatarIndex: 2,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.45,
        rawText:
          'Libraries are for books! Turning the whole building into a screaming arcade destroys the last quiet place in town.',
        tokens: [
          {
            id: 't3-c1-a',
            text: 'Libraries are for books!',
            clickable: true,
            feedback: 'That’s his core value—look for the exaggerated claim about the whole building!',
          },
          {
            id: 't3-c1-b',
            text: 'Turning the whole building into a screaming arcade destroys the last quiet place in town.',
            clickable: true,
            isStrawman: true,
          },
        ],
        strawmanExplanation:
          'Caught it! Saying one closed room for two hours turns the "whole building into a screaming arcade" is a Strawman.',
        steelmanOptions: [
          {
            id: 't3-c1-s1',
            text: 'You deeply value having a peaceful, distraction-free space in town where people can read and focus.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Warm, accurate Steelman! Everyone respects the value of a quiet reading sanctuary.',
          },
          {
            id: 't3-c1-s2',
            text: 'You want to ban kids from stepping foot in the library.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman—Ron cares about quiet reading, not banning kids.',
          },
          {
            id: 't3-c1-s3',
            text: 'Books are old-fashioned anyway, get used to noise.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Dismissing readers lowers Community Trust fast.',
          },
        ],
        responseOptions: [
          {
            id: 't3-c1-r1',
            text: 'Protecting the Quiet Reading Wing is essential! Room B has sound-insulated doors on the opposite side, and headphones are required for console stations.',
            isCorrect: true,
            feedback: 'Clear, calm, and directly answers his core need!',
          },
          {
            id: 't3-c1-r2',
            text: 'Buy earplugs if you can’t handle two hours of teens having fun.',
            isCorrect: false,
            feedback: 'Sarcasm sparks flame wars. Share how both spaces stay protected!',
          },
        ],
        steelmannedSummary:
          'You care deeply about keeping the library a peaceful sanctuary for quiet reading and focus.',
        calmResponse:
          'The Quiet Reading Wing stays completely separate—Room B is sound-insulated and uses headphones so readers keep their calm space.',
      },
      {
        id: 't3-c2',
        author: 'PixelPriya',
        role: '7th Grade Builder',
        avatarIndex: 0,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.45,
        rawText:
          'People against game club obviously think all games rot your brain! Some of us don’t have consoles or board games at home.',
        tokens: [
          {
            id: 't3-c2-a',
            text: 'People against game club obviously think all games rot your brain!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't3-c2-b',
            text: 'Some of us don’t have consoles or board games at home.',
            clickable: true,
            feedback: 'Equal access for families is a powerful real point! Spot the unfair assumption about critics.',
          },
        ],
        strawmanExplanation:
          'Yes! Assuming everyone with questions thinks "games rot your brain" misses their actual concern about noise or balance.',
        steelmanOptions: [
          {
            id: 't3-c2-s1',
            text: 'You’re pointing out that a free library club gives all kids—regardless of budget—a safe place to connect and play together.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Spot-on Steelman! Highlighting fairness and community access resonates with everyone.',
          },
          {
            id: 't3-c2-s2',
            text: 'You just want free screen time instead of doing homework.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman! Recognize her real point about inclusion and access.',
          },
          {
            id: 't3-c2-s3',
            text: 'Not everyone needs games to make friends.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'That brushes past her point about community access.',
          },
        ],
        responseOptions: [
          {
            id: 't3-c2-r1',
            text: 'Equal access is what libraries do best! Pairing cooperative board games with team strategy games lets everyone join in—what games would you nominate?',
            isCorrect: true,
            feedback: 'Curiosity-driven and welcoming!',
          },
          {
            id: 't3-c2-r2',
            text: 'Calm down, nobody said games rot your brain.',
            isCorrect: false,
            feedback: 'Telling someone to "calm down" rarely calms them down. Validate their core point first!',
          },
        ],
        steelmannedSummary:
          'You’re highlighting how a free club opens up teamwork and social fun for kids who don’t have games at home.',
        calmResponse:
          'Free access for every family is a core library mission—which co-op board or video games would you love to see on the starter shelf?',
      },
      {
        id: 't3-c3',
        author: 'ScreenWatchMom',
        role: 'Parent of 5th Grader',
        avatarIndex: 1,
        initialHeated: true,
        waveIndex: 1,
        heatDrainPerSec: 0.5,
        rawText:
          'Unbelievable—now the library is going to glue kids to violent screens with zero supervision! Who is even watching them?',
        tokens: [
          {
            id: 't3-c3-a',
            text: 'Unbelievable—now the library is going to glue kids to violent screens with zero supervision!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't3-c3-b',
            text: 'Who is even watching them?',
            clickable: true,
            feedback: 'Asking who supervises youth programs is a super fair parent question! Spot the dramatic strawman.',
          },
        ],
        strawmanExplanation:
          'Nice catch! Assuming "violent screens with zero supervision" invents a scary picture that isn’t in the proposal.',
        steelmanOptions: [
          {
            id: 't3-c3-s1',
            text: 'As a parent, you want assurance that the games are age-appropriate and that a caring adult is actively guiding the room.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Great Steelman! Every parent wants age-appropriate, well-supervised youth programs.',
          },
          {
            id: 't3-c3-s2',
            text: 'You want to control every single minute of what other people’s kids do.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s an unfair Strawman! Focus on her genuine safety question.',
          },
          {
            id: 't3-c3-s3',
            text: 'Kids play games everywhere, supervision isn’t a big deal.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Dismissing parent safety concerns lowers Community Trust.',
          },
        ],
        responseOptions: [
          {
            id: 't3-c3-r1',
            text: 'Youth librarians host every session, all titles are rated E for Everyone, and half the tables are screen-free board games. Would you like to preview the game list?',
            isCorrect: true,
            feedback: 'Reassuring, factual, and transparent!',
          },
          {
            id: 't3-c3-r2',
            text: 'Obviously a librarian isn’t going to show violent games—use common sense.',
            isCorrect: false,
            feedback: 'Snarky replies escalate tension. Share the clear safety plan warmly!',
          },
        ],
        steelmannedSummary:
          'You want to be confident that activities are age-appropriate and led by an attentive adult.',
        calmResponse:
          'Two youth librarians host every club, all games are E-rated, and half the room is tabletop board games—we’d love to share the game list with parents!',
      },
      {
        id: 't3-c4',
        author: 'StudyHallSam',
        role: '11th Grade Tutor',
        avatarIndex: 0,
        initialHeated: true,
        waveIndex: 2,
        heatDrainPerSec: 0.5,
        rawText:
          'So tutors get kicked to the curb just so freshmen can play Mario Kart?! Room B is where my math group meets on Fridays.',
        tokens: [
          {
            id: 't3-c4-a',
            text: 'So tutors get kicked to the curb just so freshmen can play Mario Kart?!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't3-c4-b',
            text: 'Room B is where my math group meets on Fridays.',
            clickable: true,
            feedback: 'That’s a real scheduling conflict we need to solve! Spot the exaggerated phrasing.',
          },
        ],
        strawmanExplanation:
          'Good catch! Framing a room booking conflict as "tutors kicked to the curb" assumes the library doesn’t value tutoring.',
        steelmanOptions: [
          {
            id: 't3-c4-s1',
            text: 'Your Friday math tutoring group relies on having a reliable room, and you don’t want academic support displaced.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Spot-on Steelman! Protecting tutoring space is a super valid concern.',
          },
          {
            id: 't3-c4-s2',
            text: 'You think tutoring is the only thing that matters in town.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That exaggerates Sam’s point into a Strawman.',
          },
          {
            id: 't3-c4-s3',
            text: 'Just tutor somewhere else on Fridays.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Dismissing a student tutor hurts trust.',
          },
        ],
        responseOptions: [
          {
            id: 't3-c4-r1',
            text: 'Thanks for flagging that conflict! Study Room C has a bigger whiteboard and is open Fridays—could we reserve Room C permanently for your math group?',
            isCorrect: true,
            feedback: 'Practical problem-solving that makes everyone feel valued!',
          },
          {
            id: 't3-c4-r2',
            text: 'You don’t own Room B, anyone can reserve it.',
            isCorrect: false,
            feedback: 'A blunt reply creates resentment. Offer a helpful alternative!',
          },
        ],
        steelmannedSummary:
          'Your Friday math tutoring group depends on a dependable room, and academic support shouldn’t be bumped.',
        calmResponse:
          'Thank you for catching that! Study Room C has a full whiteboard and is open Fridays—can we lock that in for your tutoring group?',
      },
      {
        id: 't3-c5',
        author: 'BookLoverLou',
        role: 'Library Friend Volunteer',
        avatarIndex: 2,
        initialHeated: true,
        waveIndex: 2,
        heatDrainPerSec: 0.5,
        rawText:
          'If we spend our budget on game clubs, nobody will ever read a novel again! Why abandon literacy?',
        tokens: [
          {
            id: 't3-c5-a',
            text: 'If we spend our budget on game clubs, nobody will ever read a novel again! Why abandon literacy?',
            clickable: true,
            isStrawman: true,
          },
        ],
        strawmanExplanation:
          'Yes! Claiming a club means "abandoning literacy" is a slippery-slope Strawman.',
        steelmanOptions: [
          {
            id: 't3-c5-s1',
            text: 'You want to make sure the library’s core mission of inspiring lifelong readers stays strong and well-funded.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Wonderful Steelman! You honored Lou’s deep love of reading.',
          },
          {
            id: 't3-c5-s2',
            text: 'You’re stuck in the past and dislike anything modern.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That attacks Lou personally instead of addressing his goal.',
          },
          {
            id: 't3-c5-s3',
            text: 'Reading rates are fine, don’t worry about it.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Too dismissive—show you share his passion for literacy!',
          },
        ],
        responseOptions: [
          {
            id: 't3-c5-r1',
            text: 'Reading is still #1 here! Libraries with game clubs actually see a 40% jump in teen book checkouts—what if we put a "Books Like This Game" display right by the door?',
            isCorrect: true,
            feedback: 'Brilliant bridge-building! Connecting evidence with a creative idea wins hearts.',
          },
          {
            id: 't3-c5-r2',
            text: 'Stop being dramatic—one club isn’t going to burn all the novels.',
            isCorrect: false,
            feedback: 'Mocking someone’s worry raises heat. Share the positive data warmly!',
          },
        ],
        steelmannedSummary:
          'You want to protect the library’s heart: keeping books and lifelong reading well-supported.',
        calmResponse:
          'Library data shows game clubs actually lift teen book checkouts by 40%! What if we display adventure & sci-fi novels right next to the club table?',
      },
    ],
  },

  {
    id: 'bike-lane-pilot',
    levelNumber: 4,
    title: 'Neighborhood Bike Lane Pilot',
    subtitle:
      'Maple Street is testing a 6-month protected bike lane connecting Oakridge Middle School to Main Street shops.',
    introWizardId: 'mastery_intro',
    targetTrust: 70,
    startingTrust: 56,
    waveIntervalSec: 17,
    badgeName: 'Master Steelman Steward',
    badgeDesc: 'Mastered Steelmanning, Context Pins, and Escalation Waves in a full civic policy forum!',
    skillTakeaway: 'Real civic leadership means holding two truths at once: listening deeply and anchoring in shared facts.',
    pins: [
      {
        id: 'pin-safety',
        title: 'Pin: Safe Routes Data',
        source: 'Town Traffic Engineering',
        summary: 'Protected bike lanes reduce student bike/scooter near-misses by 62% along school corridors.',
        trustBoost: 10,
        coolBonus: 0.35,
      },
      {
        id: 'pin-parking',
        title: 'Pin: Main St. Parking Map',
        source: 'Downtown Merchants Assoc.',
        summary: 'Zero handicap spots removed; 18 new 15-minute pickup spots added around the corner on Cedar Ave.',
        trustBoost: 10,
        coolBonus: 0.35,
      },
      {
        id: 'pin-trial',
        title: 'Pin: 6-Month Trial Rules',
        source: 'City Council Resolution',
        summary: 'Uses removable planters & paint first—neighbors vote after 6 months of real traffic data.',
        trustBoost: 10,
        coolBonus: 0.35,
      },
    ],
    comments: [
      {
        id: 't4-op',
        author: 'Councilmember Ortiz',
        role: 'Civic Forum Host · Maple District',
        avatarIndex: 3,
        isOpeningPost: true,
        rawText:
          'Welcome neighbors! We are launching a 6-month reversible test of a protected bike lane on Maple Street. Let’s gather practical feedback from students, drivers, and shop owners!',
      },
      {
        id: 't4-c1',
        author: 'BakeryBob',
        role: 'Maple St. Bakery Owner',
        avatarIndex: 2,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.5,
        rawText:
          'City hall is trying to bankrupt small businesses on purpose! Taking street spaces in front of my bakery will kill morning pickups.',
        tokens: [
          {
            id: 't4-c1-a',
            text: 'City hall is trying to bankrupt small businesses on purpose!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't4-c1-b',
            text: 'Taking street spaces in front of my bakery will kill morning pickups.',
            clickable: true,
            feedback: 'Protecting quick morning customer pickups is a real business concern! Spot the accusation of bad motives.',
          },
        ],
        strawmanExplanation:
          'Right! Claiming the city wants to "bankrupt small businesses on purpose" attacks imaginary motives instead of solving pickup parking.',
        steelmanOptions: [
          {
            id: 't4-c1-s1',
            text: 'Your bakery depends on quick, convenient morning pickups, and losing convenient spots right outside is a real business risk.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Empathetic, strong Steelman! Small business access matters to the whole town.',
          },
          {
            id: 't4-c1-s2',
            text: 'You don’t care if kids get hit by cars as long as you sell muffins.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'Whoa—that’s a harsh Strawman! Never accuse someone of wanting kids hurt.',
          },
          {
            id: 't4-c1-s3',
            text: 'People can just walk three blocks for pastries.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Brushing off a local business owner’s livelihood lowers Trust.',
          },
        ],
        responseOptions: [
          {
            id: 't4-c1-r1',
            text: 'Local shops are the heart of Maple St.! The plan adds 18 free 15-minute pickup spots right on Cedar Ave plus bike racks by your door—would a dedicated delivery loading zone help too?',
            isCorrect: true,
            feedback: 'Constructive, practical, and respectful!',
          },
          {
            id: 't4-c1-r2',
            text: 'You’re just afraid of change—bike lanes always help businesses.',
            isCorrect: false,
            feedback: 'Dismissing his worry as "fear of change" feels patronizing. Offer real parking solutions!',
          },
        ],
        steelmannedSummary:
          'Quick morning customer access is vital for your bakery, so losing front-door spots feels like a serious risk.',
        calmResponse:
          'The pilot adds 18 quick-pickup spots around the corner on Cedar Ave plus bike racks—would marking a morning loading zone right by your alley help?',
      },
      {
        id: 't4-c2',
        author: 'PedalPowerZoe',
        role: '8th Grade Bike Commuter',
        avatarIndex: 0,
        initialHeated: true,
        waveIndex: 0,
        heatDrainPerSec: 0.5,
        rawText:
          'Drivers complaining about 30 extra seconds literally value their convenience more than kids’ lives! I almost got doored twice this month.',
        tokens: [
          {
            id: 't4-c2-a',
            text: 'Drivers complaining about 30 extra seconds literally value their convenience more than kids’ lives!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't4-c2-b',
            text: 'I almost got doored twice this month.',
            clickable: true,
            feedback: 'Her close calls on the road are real and scary—spot the strawman that attacks drivers’ character!',
          },
        ],
        strawmanExplanation:
          'Spot on! Accusing drivers of valuing seconds over kids’ lives makes commuters defensive instead of allies.',
        steelmanOptions: [
          {
            id: 't4-c2-s1',
            text: 'Having two close calls with car doors is genuinely scary, and students deserve a safe, predictable way to bike to school.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Powerful Steelman! It honors Zoe’s real safety experience without attacking drivers.',
          },
          {
            id: 't4-c2-s2',
            text: 'You just want to take over the entire road for bikes.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman—she just wants to get to school safely.',
          },
          {
            id: 't4-c2-s3',
            text: 'Just ride slower on the sidewalk then.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Sidewalks aren’t safe for fast bikes or pedestrians, and that brushes off her worry.',
          },
        ],
        responseOptions: [
          {
            id: 't4-c2-r1',
            text: 'Nobody wants students having close calls! Sharing your exact near-miss intersections helps engineers place the buffer planters where they protect riders most.',
            isCorrect: true,
            feedback: 'Turns frustration into actionable safety input!',
          },
          {
            id: 't4-c2-r2',
            text: 'Stop blaming drivers for everything—cyclists run stop signs too.',
            isCorrect: false,
            feedback: 'Whataboutism heats up flame wars fast. Focus on shared safety!',
          },
        ],
        steelmannedSummary:
          'Nearly getting hit by car doors twice is frightening, and students need a genuinely safe route to school.',
        calmResponse:
          'Every neighbor wants kids arriving safely—could you mark which Maple St. blocks felt most dangerous so planners prioritize the buffer planters there?',
      },
      {
        id: 't4-c3',
        author: 'CarpoolCarlos',
        role: 'Parent & Nurse',
        avatarIndex: 1,
        initialHeated: true,
        waveIndex: 1,
        heatDrainPerSec: 0.55,
        rawText:
          'These bike extremists want to trap ambulances in permanent gridlock! I drive to the hospital at 7 AM and Maple St. is already tight.',
        tokens: [
          {
            id: 't4-c3-a',
            text: 'These bike extremists want to trap ambulances in permanent gridlock!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't4-c3-b',
            text: 'I drive to the hospital at 7 AM and Maple St. is already tight.',
            clickable: true,
            feedback: 'Emergency access and hospital commutes are real concerns! Spot the "bike extremists" caricature.',
          },
        ],
        strawmanExplanation:
          'Caught it! Calling neighbors "bike extremists who want to trap ambulances" is a dramatic Strawman.',
        steelmanOptions: [
          {
            id: 't4-c3-s1',
            text: 'Emergency vehicles and essential workers like nurses need clear, reliable passage without bottlenecks.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Strong Steelman! Emergency access is a shared priority for everyone.',
          },
          {
            id: 't4-c3-s2',
            text: 'You’re against any safety upgrades on Maple Street.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That turns Carlos’s real concern into a Strawman.',
          },
          {
            id: 't4-c3-s3',
            text: 'Just leave earlier for your shift.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Dismissing a nurse’s commute and ambulance access hurts trust.',
          },
        ],
        responseOptions: [
          {
            id: 't4-c3-r1',
            text: 'Emergency access is non-negotiable. The fire chief reviewed the lane width—it keeps an 11-foot travel lane plus mountable flex-posts so ambulances pass smoothly.',
            isCorrect: true,
            feedback: 'Evidence-based and calming! Direct fire-chief review builds real confidence.',
          },
          {
            id: 't4-c3-r2',
            text: 'Nobody is trapping ambulances, stop spreading fear.',
            isCorrect: false,
            feedback: 'Accusing him of "spreading fear" raises the temperature. Share the engineering facts!',
          },
        ],
        steelmannedSummary:
          'Ambulances and hospital workers need reliable, unobstructed lanes during morning shifts.',
        calmResponse:
          'The fire department signed off on the 11-foot travel lane and soft flex-posts so emergency vehicles can always clear traffic smoothly.',
      },
      {
        id: 't4-c4',
        author: 'WinterWalkerWanda',
        role: 'Retired Teacher',
        avatarIndex: 2,
        initialHeated: true,
        waveIndex: 1,
        heatDrainPerSec: 0.55,
        rawText:
          'What a joke—nobody bikes when it rains or snows! Why ruin the street permanently for three sunny weeks a year?',
        tokens: [
          {
            id: 't4-c4-a',
            text: 'What a joke—nobody bikes when it rains or snows! Why ruin the street permanently for three sunny weeks a year?',
            clickable: true,
            isStrawman: true,
          },
        ],
        strawmanExplanation:
          'Yes! Claiming it’s "permanent" and only used "three weeks a year" exaggerates both the weather and the 6-month trial.',
        steelmanOptions: [
          {
            id: 't4-c4-s1',
            text: 'You want street investments to be genuinely useful across the seasons and reversible if usage turns out to be low.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Thoughtful Steelman! Asking for real-world data and reversibility is smart civic thinking.',
          },
          {
            id: 't4-c4-s2',
            text: 'You think nobody should exercise outdoors.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman about Wanda.',
          },
          {
            id: 't4-c4-s3',
            text: 'People have raincoats, so weather doesn’t matter.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'That brushes off her practical question about year-round value.',
          },
        ],
        responseOptions: [
          {
            id: 't4-c4-r1',
            text: 'That’s why this is a 6-month reversible test using planters! Traffic counters will measure real ridership in rain and shine before any permanent vote.',
            isCorrect: true,
            feedback: 'Great! Highlighting the reversible pilot and real metrics answers her concern directly.',
          },
          {
            id: 't4-c4-r2',
            text: 'Actually plenty of people bike in rain—you just don’t notice them.',
            isCorrect: false,
            feedback: 'That feels argumentative. Point to the reversible trial and real data instead!',
          },
        ],
        steelmannedSummary:
          'You want to be sure a major street change gets steady use—and isn’t locked in permanently if it doesn’t work.',
        calmResponse:
          'That’s why the city is using temporary planters for a 6-month pilot with real usage counters before neighbors vote on keeping it!',
      },
      {
        id: 't4-c5',
        author: 'ScooterDevon',
        role: '6th Grade Student',
        avatarIndex: 0,
        initialHeated: true,
        waveIndex: 2,
        heatDrainPerSec: 0.55,
        rawText:
          'Older neighbors just hate anything new and fun! We never get asked what helps kids get around safely.',
        tokens: [
          {
            id: 't4-c5-a',
            text: 'Older neighbors just hate anything new and fun!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't4-c5-b',
            text: 'We never get asked what helps kids get around safely.',
            clickable: true,
            feedback: 'Wanting youth voices included in town planning is super important! Spot the unfair stereotype.',
          },
        ],
        strawmanExplanation:
          'Good eye! Saying older neighbors "hate anything new and fun" stereotypes a whole group instead of listening.',
        steelmanOptions: [
          {
            id: 't4-c5-s1',
            text: 'Students travel Maple Street every day and deserve a real voice in making their own route to school safer.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Awesome Steelman! Elevating youth voices without stereotyping older neighbors unites the thread.',
          },
          {
            id: 't4-c5-s2',
            text: 'You think kids should make all the traffic laws.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman exaggeration.',
          },
          {
            id: 't4-c5-s3',
            text: 'Kids don’t pay property taxes so let adults handle it.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Dismissing youth perspectives hurts Community Trust.',
          },
        ],
        responseOptions: [
          {
            id: 't4-c5-r1',
            text: 'Student perspectives are essential! What if middle-schoolers and senior walkers do a joint "walk & roll audit" of Maple St. next Saturday?',
            isCorrect: true,
            feedback: 'Intergenerational teamwork! That’s peak digital citizenship.',
          },
          {
            id: 't4-c5-r2',
            text: 'Respect your elders instead of complaining about them.',
            isCorrect: false,
            feedback: 'Scolding shuts kids down. Invite collaboration across generations!',
          },
        ],
        steelmannedSummary:
          'Kids use Maple Street every day and deserve a meaningful seat at the table when planning safer routes.',
        calmResponse:
          'Youth input makes streets better for everyone—would you join a Saturday "Walk & Roll Audit" alongside older neighbors to spot tricky crossings together?',
      },
      {
        id: 't4-c6',
        author: 'HandicapAccessHannah',
        role: 'Mobility Advocate',
        avatarIndex: 3,
        initialHeated: true,
        waveIndex: 2,
        heatDrainPerSec: 0.55,
        rawText:
          'Planners completely erased disabled residents from the map! If you block curb drop-offs, how do wheelchair vans reach Main Street?',
        tokens: [
          {
            id: 't4-c6-a',
            text: 'Planners completely erased disabled residents from the map!',
            clickable: true,
            isStrawman: true,
          },
          {
            id: 't4-c6-b',
            text: 'If you block curb drop-offs, how do wheelchair vans reach Main Street?',
            clickable: true,
            feedback: 'Wheelchair van curb access is a vital real-world question! Spot the "completely erased" exaggeration.',
          },
        ],
        strawmanExplanation:
          'Right! Saying planners "completely erased" residents assumes bad intent—while her actual question about wheelchair curb drop-offs is crucial.',
        steelmanOptions: [
          {
            id: 't4-c6-s1',
            text: 'Accessible curb drop-offs for wheelchair vans and mobility aids must be protected—not blocked—by any street redesign.',
            isCorrect: true,
            kind: 'steelman',
            feedback: 'Essential Steelman! Accessibility is a cornerstone of a healthy community.',
          },
          {
            id: 't4-c6-s2',
            text: 'You think bike lanes are always illegal.',
            isCorrect: false,
            kind: 'strawman',
            feedback: 'That’s a Strawman—she’s asking for safe curb access.',
          },
          {
            id: 't4-c6-s3',
            text: 'Most people walk or bike anyway, so curb spaces are minor.',
            isCorrect: false,
            kind: 'dismissive',
            feedback: 'Accessibility is never minor—always affirm it!',
          },
        ],
        responseOptions: [
          {
            id: 't4-c6-r1',
            text: 'Zero handicap spots are removed, and the pilot includes flush ADA ramp cutouts at every block. Would you test the curb ramp spacing with our design team before paint goes down?',
            isCorrect: true,
            feedback: 'Gold-standard civic moderation: facts + inclusion + real partnership!',
          },
          {
            id: 't4-c6-r2',
            text: 'Calm down, obviously the city follows ADA rules.',
            isCorrect: false,
            feedback: 'Brushing off accessibility questions undermines trust. Invite real review!',
          },
        ],
        steelmannedSummary:
          'Safe, unobstructed curb drop-offs for wheelchair vans and mobility aids must be guaranteed on Maple Street.',
        calmResponse:
          'Zero handicap spaces are removed, and flush ADA curb cutouts are built into every block—would you join our pre-launch curb check to verify every ramp?',
      },
    ],
  },
];
