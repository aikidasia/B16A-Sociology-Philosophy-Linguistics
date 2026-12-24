import type { ConceptEntry, ConceptId, CopingToolId, ScenarioDef, SaveProgress } from './types';

export const DEFAULT_SAVE: SaveProgress = {
  schemaVersion: 1,
  completedScenarios: [],
  unlockedTools: [],
  seenConcepts: [],
  tutorialCompleted: false,
  highScore: 0,
};

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  arousal_appraisal: {
    id: 'arousal_appraisal',
    title: 'Arousal vs. Appraisal',
    badge: 'Core Psychology',
    summary:
      'A pounding heart, butterflies, and quick breaths are called physical arousal. By themselves, they are just neutral fuel! Your brain’s label—your appraisal—decides whether that fuel feels like panic ("Threat!") or ready energy ("Challenge!").',
    realLifeTip:
      'Before a speech or game, notice your heartbeat and tell yourself: "My body is sending oxygen to my brain to help me perform."',
  },
  catastrophizing: {
    id: 'catastrophizing',
    title: 'Catastrophizing',
    badge: 'Thought Trap',
    summary:
      'Catastrophizing is when your brain fast-forwards straight to the worst possible disaster—like believing one stumbled word will ruin your whole week. Weighing calm, realistic evidence shrinks the disaster back to size.',
    realLifeTip:
      'Ask yourself: "What is the most realistic outcome, and how would I handle a small slip-up?"',
  },
  thought_triangle: {
    id: 'thought_triangle',
    title: 'Thought–Feeling–Action Triangle',
    badge: 'Coaching Tool',
    summary:
      'Your Thoughts, Feelings, and Actions are connected in a loop. Changing a panicked thought ("I will fail") into a grounded one ("I prepared and can take it step by step") shifts your feelings and steadies your actions.',
    realLifeTip:
      'When you feel stuck, look at the Thought corner first—it is the easiest corner of the triangle to steer.',
  },
  box_breathing: {
    id: 'box_breathing',
    title: 'Box Breathing (4–4–4–4)',
    badge: 'Unlocked Tool',
    summary:
      'Breathe in smoothly, hold, breathe out smoothly, and hold in equal beats. Steady exhales signal your nervous system that you are safe, keeping your energy focused instead of scattered.',
    realLifeTip:
      'Trace the four sides of a desk or notebook in your mind while breathing quietly before a test.',
  },
  all_or_nothing: {
    id: 'all_or_nothing',
    title: 'All-or-Nothing Thinking',
    badge: 'Thought Trap',
    summary:
      'All-or-nothing thinking treats everything as 100% perfect or 100% failure. Getting stuck on one hard math question does not erase everything else you studied!',
    realLifeTip:
      'Replace words like "always", "never", or "ruined" with "on this one step" or "so far."',
  },
  grounding_54321: {
    id: 'grounding_54321',
    title: '5-4-3-2-1 Grounding',
    badge: 'Unlocked Tool',
    summary:
      'When noisy distractions or "what-if" spirals pull your focus away, naming real things you can see, hear, and feel brings your attention right back to the present room.',
    realLifeTip:
      'Press your feet flat on the floor and notice three solid objects around you to quiet mental noise.',
  },
  mind_reading: {
    id: 'mind_reading',
    title: 'Mind Reading',
    badge: 'Thought Trap',
    summary:
      'Mind reading is guessing that other people are judging you negatively without any proof. A judge taking notes or a quiet audience usually means they are paying attention—not criticizing you!',
    realLifeTip:
      'Stick to observable facts: a neutral face is just a neutral face, not a bad review.',
  },
  excitement_reframe: {
    id: 'excitement_reframe',
    title: 'Turning Anxiety Into Excitement',
    badge: 'Mastery Skill',
    summary:
      'Trying to force yourself to "calm down" is hard when your heart is already racing. Because excitement and anxiety are both high-energy states, saying "I am excited!" is a much smoother bridge.',
    realLifeTip:
      'Out loud or in your head, try saying "I’m excited to share what I practiced!" right before stepping up.',
  },
};

export const TOOL_META: Record<CopingToolId, { name: string; short: string; desc: string }> = {
  box_breathing: {
    name: 'Box Breathing',
    short: 'Breathe',
    desc: 'Steadies pulse, adds +14s buffer & +2 calm counterweight.',
  },
  grounding_54321: {
    name: '5-4-3-2-1 Grounding',
    short: 'Ground',
    desc: 'Clears active distractions & adds +2 focus counterweight.',
  },
  cue_cards: {
    name: 'Reframe Cue Card',
    short: 'Cue Card',
    desc: 'Highlights the strongest evidence-based reframe for this thought.',
  },
};

export const SCENARIOS: ScenarioDef[] = [
  {
    id: 'presentation',
    shortTitle: '1. Class Speech',
    title: 'Class Science Presentation',
    setting: 'Front of 7th-grade science class with your project board.',
    durationSec: 90,
    startBpm: 122,
    targetBpm: 88,
    distractionTheme: 'none',
    distractionPhrases: ['Whisper...', 'Chair squeak...'],
    unlockTool: 'box_breathing',
    unlockToolName: 'Box Breathing Studio',
    layers: [
      {
        id: 'pres_1',
        distortionLabel: 'Catastrophizing',
        conceptId: 'catastrophizing',
        anxiousThought:
          'My heart is pounding so loud! I am going to freeze up and forget every single word.',
        fearWeight: 5,
        threatTriangle: {
          thought: 'Pounding heart = I will freeze',
          feeling: 'Panicked (Threat)',
          action: 'Rushing & staring at floor',
        },
        challengeTriangle: {
          thought: 'My pulse is fuel to speak clearly',
          feeling: 'Energized (Challenge)',
          action: 'Steady voice & eye contact',
        },
        cards: [
          {
            id: 'p1_c1',
            text: 'My fast heartbeat is pumping oxygen to my brain—my body is fueling me to present!',
            tag: 'Arousal Reframe',
            weight: 5,
            kind: 'strong',
            feedback:
              'Spot on! High arousal is neutral fuel—reappraising it as helpful energy tips the scale right away.',
          },
          {
            id: 'p1_c2',
            text: 'I practiced my note cards twice, and I can glance down calmly if I need a cue.',
            tag: 'Evidence Check',
            weight: 3,
            kind: 'helpful',
            feedback:
              'Great evidence! Remembering your preparation adds real counterweight against fear.',
          },
          {
            id: 'p1_c3',
            text: 'A two-second pause to breathe looks thoughtful to the audience, not broken.',
            tag: 'Perspective',
            weight: 2,
            kind: 'helpful',
            feedback: 'Smart perspective! Listeners actually appreciate a clear, unhurried pace.',
          },
          {
            id: 'p1_c4',
            text: 'Just force yourself to feel zero nerves—never let anyone see your hands shake.',
            tag: 'Avoidance Trap',
            weight: -1,
            kind: 'trap',
            feedback:
              'Careful! Trying to hide or fight jitters makes your brain treat them as danger. Channel the energy instead!',
          },
        ],
      },
      {
        id: 'pres_2',
        distortionLabel: 'Catastrophizing',
        anxiousThought:
          'If I mispronounce one tricky science word, the whole class will laugh at me all week.',
        fearWeight: 6,
        threatTriangle: {
          thought: 'One slip = everyone laughs',
          feeling: 'Embarrassed (Threat)',
          action: 'Mumbling quietly',
        },
        challengeTriangle: {
          thought: 'A quick retry is totally normal',
          feeling: 'Grounded & Ready',
          action: 'Speaking with curiosity',
        },
        cards: [
          {
            id: 'p2_c1',
            text: 'Classmates are mostly thinking about their own turns—a quick self-correction takes two seconds.',
            tag: 'Reality Test',
            weight: 4,
            kind: 'strong',
            feedback:
              'True! The spotlight effect makes small slips feel huge to us, even when others barely notice.',
          },
          {
            id: 'p2_c2',
            text: 'My teacher grades my ideas and effort, not robot-level perfection.',
            tag: 'Evidence Check',
            weight: 3,
            kind: 'helpful',
            feedback: 'Strong evidence! Focusing on sharing ideas removes perfection pressure.',
          },
          {
            id: 'p2_c3',
            text: 'I am excited to share the coolest experiment result I discovered!',
            tag: 'Excitement Shift',
            weight: 2,
            kind: 'helpful',
            feedback: 'Nice! Shifting focus toward curiosity turns nervous energy into enthusiasm.',
          },
          {
            id: 'p2_c4',
            text: 'If I stumble once, the entire presentation is a total failure.',
            tag: 'Perfection Trap',
            weight: -1,
            kind: 'trap',
            feedback:
              'That feeds the fear pan! One tiny stumble does not erase an entire presentation.',
          },
        ],
      },
    ],
  },
  {
    id: 'math_exam',
    shortTitle: '2. Math Exam',
    title: 'Big Algebra & Geometry Exam',
    setting: 'Quiet test room with a ticking wall clock and timed sections.',
    durationSec: 95,
    startBpm: 126,
    targetBpm: 86,
    distractionTheme: 'clock',
    distractionPhrases: ['Tick... tock...', 'Pencil scratching...', 'Pages flipping...'],
    unlockTool: 'grounding_54321',
    unlockToolName: '5-4-3-2-1 Grounding',
    layers: [
      {
        id: 'math_1',
        distortionLabel: 'All-or-Nothing',
        conceptId: 'all_or_nothing',
        anxiousThought:
          'I do not instantly know Question #1. That means I forgot everything and will fail!',
        fearWeight: 6,
        threatTriangle: {
          thought: 'Stuck on #1 = failing whole test',
          feeling: 'Overwhelmed (Threat)',
          action: 'Freezing on one problem',
        },
        challengeTriangle: {
          thought: 'One hard question is just one step',
          feeling: 'Strategic & Steady',
          action: 'Solving familiar items first',
        },
        cards: [
          {
            id: 'm1_c1',
            text: 'Getting stuck on one problem only tells me to star it, build momentum on #2, and come back fresh.',
            tag: 'Action Plan',
            weight: 4,
            kind: 'strong',
            feedback:
              'Excellent reframe! Breaking all-or-nothing thinking turns panic into a smart test strategy.',
          },
          {
            id: 'm1_c2',
            text: 'I solved similar practice problems this week—my brain just needs a warm-up question first.',
            tag: 'Evidence Check',
            weight: 3,
            kind: 'helpful',
            feedback: 'Great evidence! Your past practice is still there even when Question #1 is tricky.',
          },
          {
            id: 'm1_c3',
            text: 'Partial credit counts, so writing down what I know already earns progress.',
            tag: 'Perspective',
            weight: 2,
            kind: 'helpful',
            feedback: 'Helpful truth! Progress happens step by step, not all-or-nothing.',
          },
          {
            id: 'm1_c4',
            text: 'If I cannot solve #1 right now, I must be terrible at math forever.',
            tag: 'All-or-Nothing',
            weight: -1,
            kind: 'trap',
            feedback:
              'Watch out! Labeling yourself from one tough question makes the fear pan even heavier.',
          },
        ],
      },
      {
        id: 'math_2',
        distortionLabel: 'Time Pressure',
        anxiousThought:
          'That ticking clock is so loud! Everyone else is flipping pages faster than me.',
        fearWeight: 7,
        threatTriangle: {
          thought: 'Others are faster = I am behind',
          feeling: 'Rushed & Jittery',
          action: 'Skipping steps & making slips',
        },
        challengeTriangle: {
          thought: 'Steady accuracy beats rushing',
          feeling: 'Focused & Paced',
          action: 'Checking one step at a time',
        },
        cards: [
          {
            id: 'm2_c1',
            text: 'Flipping pages fast does not mean accurate answers—my job is steady, clear work at my own pace.',
            tag: 'Reality Test',
            weight: 4,
            kind: 'strong',
            feedback:
              'Awesome! Comparing page-flips creates false pressure. Accuracy wins over frantic speed.',
          },
          {
            id: 'm2_c2',
            text: 'The clock is just a neutral pacing tool; I have plenty of time to tackle one problem at a time.',
            tag: 'Appraisal Shift',
            weight: 3,
            kind: 'helpful',
            feedback: 'Nice appraisal! Reframing the timer as a guide reduces threat arousal.',
          },
          {
            id: 'm2_c3',
            text: 'One slow Box Breath lets me tune out the room and lock back onto the numbers.',
            tag: 'Grounding',
            weight: 2,
            kind: 'helpful',
            feedback: 'Solid grounding move! You can also tap the Box Breathing tool anytime.',
          },
          {
            id: 'm2_c4',
            text: 'Stop checking your work and scribble as fast as humanly possible!',
            tag: 'Panic Rush',
            weight: -1,
            kind: 'trap',
            feedback: 'Rushing blindly increases mistakes and spikes heart rate without helping focus.',
          },
        ],
      },
      {
        id: 'math_3',
        distortionLabel: 'Arousal Misread',
        anxiousThought:
          'My palms are warm and my pulse is quick—my brain must be shutting down.',
        fearWeight: 6,
        threatTriangle: {
          thought: 'Fast pulse = brain shutting down',
          feeling: 'Alarmed (Threat)',
          action: 'Blanking out',
        },
        challengeTriangle: {
          thought: 'Alert body = sharp problem-solving',
          feeling: 'Alert & Engaged',
          action: 'Writing out clear steps',
        },
        cards: [
          {
            id: 'm3_c1',
            text: 'This alertness is my focus engine kicking in—it helps me spot details when I channel it onto the paper.',
            tag: 'Arousal Reframe',
            weight: 4,
            kind: 'strong',
            feedback:
              'Spot on! Moderate-to-high arousal paired with a challenge mindset sharpens concentration.',
          },
          {
            id: 'm3_c2',
            text: 'Writing out my first equation gets my thoughts out of my head and onto the page.',
            tag: 'Action Cue',
            weight: 3,
            kind: 'helpful',
            feedback: 'Great practical cue! Externalizing steps frees up working memory.',
          },
          {
            id: 'm3_c3',
            text: 'I have handled tricky quizzes before, and I can handle this section too.',
            tag: 'Past Proof',
            weight: 2,
            kind: 'helpful',
            feedback: 'Past successes are real evidence your brain can trust!',
          },
          {
            id: 'm3_c4',
            text: 'Something is wrong with me because my heart is beating fast during a big test.',
            tag: 'Threat Label',
            weight: -1,
            kind: 'trap',
            feedback:
              'Nothing is wrong with you—an alert heartbeat is a totally normal human response to caring about a goal.',
          },
        ],
      },
    ],
  },
  {
    id: 'stage_audition',
    shortTitle: '3. Stage Audition',
    title: 'School Stage Audition',
    setting: 'Auditorium spotlight, directors taking notes, murmuring seats.',
    durationSec: 100,
    startBpm: 130,
    targetBpm: 92,
    distractionTheme: 'crowd',
    distractionPhrases: ['Crowd murmur...', 'Spotlight hum...', 'Pen clicking...', 'Whispering...'],
    unlockTool: 'cue_cards',
    unlockToolName: 'Pocket Reframe Cue Cards',
    layers: [
      {
        id: 'aud_1',
        distortionLabel: 'Mind Reading',
        conceptId: 'mind_reading',
        anxiousThought:
          'The director just wrote a note without smiling—they definitely think I am awful.',
        fearWeight: 7,
        threatTriangle: {
          thought: 'No smile = they dislike me',
          feeling: 'Self-Conscious (Threat)',
          action: 'Shrinking posture',
        },
        challengeTriangle: {
          thought: 'Notes mean they are paying attention',
          feeling: 'Curious & Poised',
          action: 'Standing tall & projecting',
        },
        cards: [
          {
            id: 'a1_c1',
            text: 'Directors take notes on every performer to remember strengths and casting fits—a neutral face is just focus.',
            tag: 'Fact Check',
            weight: 4,
            kind: 'strong',
            feedback:
              'Brilliant! Dropping mind reading lets you perform for the role instead of guessing judgments.',
          },
          {
            id: 'a1_c2',
            text: 'They invited me onstage because they want to see me succeed and find great talent.',
            tag: 'Evidence Check',
            weight: 3,
            kind: 'helpful',
            feedback: 'True! Audition panels are actually rooting for performers to shine.',
          },
          {
            id: 'a1_c3',
            text: 'I can only control my own energy and storytelling, not someone else’s facial expression.',
            tag: 'Focus Control',
            weight: 2,
            kind: 'helpful',
            feedback: 'Healthy boundary! Putting energy into what you control boosts confidence.',
          },
          {
            id: 'a1_c4',
            text: 'I can tell from their eyebrows that I already lost the part.',
            tag: 'Mind Reading',
            weight: -1,
            kind: 'trap',
            feedback: 'That is classic mind reading—assuming the worst without any real evidence.',
          },
        ],
      },
      {
        id: 'aud_2',
        distortionLabel: 'Excitement Bridge',
        conceptId: 'excitement_reframe',
        anxiousThought:
          'My stomach is full of butterflies! I have to force myself to be totally calm or I will crack.',
        fearWeight: 7,
        threatTriangle: {
          thought: 'Butterflies = I am about to crack',
          feeling: 'Tense & Fighting Nerves',
          action: 'Stiff delivery',
        },
        challengeTriangle: {
          thought: 'I am excited to perform this piece!',
          feeling: 'Excited & Alive',
          action: 'Expressive & bold delivery',
        },
        cards: [
          {
            id: 'a2_c1',
            text: 'I am excited! These butterflies are stage electricity that will make my performance lively and expressive.',
            tag: 'Excitement Reframe',
            weight: 5,
            kind: 'strong',
            feedback:
              'Yes! Reappraising anxiety as excitement keeps your high energy working FOR you on stage!',
          },
          {
            id: 'a2_c2',
            text: 'Even professional actors and musicians feel pre-show adrenaline—it means this matters to me.',
            tag: 'Normalize',
            weight: 3,
            kind: 'helpful',
            feedback: 'Great perspective! Adrenaline is a sign of caring, not weakness.',
          },
          {
            id: 'a2_c3',
            text: 'Planting my feet and relaxing my shoulders lets the energy flow into my voice.',
            tag: 'Body Anchor',
            weight: 2,
            kind: 'helpful',
            feedback: 'Awesome physical anchor to pair with your mental reframe!',
          },
          {
            id: 'a2_c4',
            text: 'Just tell yourself "Calm down! Don’t feel anything!" over and over.',
            tag: 'Suppress Trap',
            weight: -1,
            kind: 'trap',
            feedback:
              'Research shows forcing yourself to "calm down" under high arousal is tough—steering into "excitement" works much better!',
          },
        ],
      },
      {
        id: 'aud_3',
        distortionLabel: 'Perfection Pressure',
        anxiousThought:
          'What if my voice wobbles on the big line and ruins my chance forever?',
        fearWeight: 8,
        threatTriangle: {
          thought: 'One wobble = ruined forever',
          feeling: 'Tight & Guarded',
          action: 'Holding back voice',
        },
        challengeTriangle: {
          thought: 'Recovery and heart shine brightest',
          feeling: 'Brave & Focused',
          action: 'Full commitment to the scene',
        },
        cards: [
          {
            id: 'a3_c1',
            text: 'Directors love seeing bold choices and smooth recovery way more than robotic perfection.',
            tag: 'Reality Test',
            weight: 4,
            kind: 'strong',
            feedback:
              'Spot on! Confidence in recovering from a wobble is one of the top traits directors look for.',
          },
          {
            id: 'a3_c2',
            text: 'Every audition is real-world practice that makes me stronger for the next stage too.',
            tag: 'Growth Mindset',
            weight: 4,
            kind: 'strong',
            feedback: 'Empowering! Seeing performance as growth removes the "forever" catastrophe.',
          },
          {
            id: 'a3_c3',
            text: 'I rehearsed this scene because I love telling stories—time to enjoy the spotlight!',
            tag: 'Purpose Anchor',
            weight: 3,
            kind: 'helpful',
            feedback: 'Connecting to why you enjoy performing turns pressure into joy.',
          },
          {
            id: 'a3_c4',
            text: 'Stay small and quiet so nobody notices if you make a mistake.',
            tag: 'Play-It-Safe Trap',
            weight: -1,
            kind: 'trap',
            feedback: 'Shrinking back hides your talent! Use your energized focus to step forward boldly.',
          },
        ],
      },
    ],
  },
];
