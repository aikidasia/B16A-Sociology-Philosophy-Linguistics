import { ConceptId, GlossaryConcept, ScenarioData } from './types';

export const GLOSSARY: Record<ConceptId, GlossaryConcept> = {
  cognitive_dissonance: {
    id: 'cognitive_dissonance',
    term: 'Cognitive Dissonance',
    plainDefinition:
      'That uncomfortable mental tug-of-war you feel when new facts clash with something you already believed or chose.',
    realLifeExample:
      'Example: You believe you are always right about movies, then your favorite director makes a boring film—so you feel tempted to pretend you liked it.'
  },
  soldier_vs_scout: {
    id: 'soldier_vs_scout',
    term: 'Soldier vs. Scout Mindset',
    plainDefinition:
      'A Soldier tries to defend their old belief no matter what. A Scout tries to see the map clearly—even when new facts mean changing their mind!',
    realLifeExample:
      'Example: Changing your mind when new evidence arrives is not weakness—it is a Scout superpower.'
  },
  rationalization: {
    id: 'rationalization',
    term: 'Rationalization',
    plainDefinition:
      'Making up a smooth-sounding excuse to protect an old choice instead of looking honestly at the real evidence.',
    realLifeExample:
      'Example: Saying "The teacher just graded unfairly" instead of noticing you skipped studying Chapter 4.'
  },
  sunk_cost: {
    id: 'sunk_cost',
    term: 'Sunk Cost Fallacy',
    plainDefinition:
      'Sticking with a bad choice just because you already spent money, time, or effort on it—even though past spending is already gone and cannot come back.',
    realLifeExample:
      'Example: Sitting through a miserable movie you hate just because you paid $12 for the ticket. Only your future time matters now!'
  },
  identity_vs_hypothesis: {
    id: 'identity_vs_hypothesis',
    term: 'Identity vs. Hypothesis',
    plainDefinition:
      'Your Identity is who you are as a person (smart, kind, capable). A Hypothesis is just a testable guess or plan. When a plan fails, your guess was wrong—not YOU.',
    realLifeExample:
      'Example: "I am a curious builder" (Identity) stays true even if "This specific kit is fun" (Hypothesis) turns out false.'
  },
  cherry_picking: {
    id: 'cherry_picking',
    term: 'Cherry-Picking Data',
    plainDefinition:
      'Only counting the results that support your favorite guess while hiding or ignoring the results that disagree.',
    realLifeExample:
      'Example: Recording only the one day your plant grew fast and erasing the ten days it barely grew.'
  },
  perspective_mirror: {
    id: 'perspective_mirror',
    term: 'Perspective Mirror',
    plainDefinition:
      'A mental tool where you step back and look at feedback like an outside coach: "Is this person attacking ME, or helping improve our shared IDEA?"',
    realLifeExample:
      'Example: Turning "She hates my slides" into "She spotted a date error that will save our grade."'
  },
  future_value_matrix: {
    id: 'future_value_matrix',
    term: 'Future-Value Matrix',
    plainDefinition:
      'A real-world decision table that compares options using ONLY what happens next (future joy, growth, energy)—leaving past sunk costs out of the math.',
    realLifeExample:
      'Example: Choosing next semester’s club based on what excites you now, not how much gear you bought two years ago.'
  }
};

export const SCENARIOS: ScenarioData[] = [
  {
    id: 'tutorial_hoodie',
    shortTitle: 'Tutorial',
    title: 'The Fulcrum Basics: The Lucky Hoodie',
    category: 'Interactive Tutorial',
    isTutorial: true,
    introConceptIds: ['cognitive_dissonance', 'soldier_vs_scout'],
    dilemma:
      'You believe your blue hoodie is "lucky" for soccer games, but your team just lost 3 games in a row while you wore it.',
    leftPanLabel: 'OLD BELIEF + EXCUSES',
    rightPanLabel: 'NEW EVIDENCE',
    beliefSummary: '"My blue hoodie makes us win!"',
    evidenceSummary: 'Team lost 3 straight games in the hoodie.',
    thoughts: [
      {
        id: 'tut_r1',
        text: '"Those 3 losses do not count—the refs were totally unfair!"',
        isRationalization: true,
        label: 'Rationalization',
        weight: 2.2,
        feedback:
          'Nice spot! Blaming the refs is a Rationalization—an excuse to protect the lucky-hoodie belief. Watch the scale shift!'
      },
      {
        id: 'tut_r2',
        text: '"Maybe the hoodie only works on sunny Saturdays."',
        isRationalization: true,
        label: 'Moving the Goalposts',
        weight: 1.8,
        feedback:
          'Sharp Scout eyes! Changing the rules after losing is another excuse. Both excuses are cleared!'
      },
      {
        id: 'tut_f1',
        text: '"The hoodie is super warm and cozy on chilly mornings."',
        isRationalization: false,
        label: 'Simple Fact',
        weight: 0.6,
        feedback:
          'Hold on—that is just a harmless, honest fact! Keep real facts on the scale and only clear the excuses.'
      }
    ],
    tool: { type: 'none' },
    conclusionPrompt:
      'Excuses cleared! Now update your mind honestly to bring the Fulcrum into golden balance:',
    conclusions: [
      {
        id: 'tut_c1',
        text: 'Keep insisting the hoodie is magic and refuse to check the win record.',
        isScoutChoice: false,
        feedback:
          'That is Soldier Mindset—defending an old belief instead of looking at the evidence. Try the Scout choice!'
      },
      {
        id: 'tut_c2',
        text: 'Admit the hoodie is just cozy—not magic—and focus on passing practice to win.',
        isScoutChoice: true,
        feedback:
          'Balance achieved! Updating your mind with new facts earns a Scout Mindset Bonus!'
      }
    ],
    scoutTakeaway:
      'You learned the 3 Scout steps: notice Cognitive Dissonance, clear Rationalization excuses, and update your mind cleanly with evidence.',
    badgeName: 'Fulcrum Apprentice'
  },
  {
    id: 'case1_sunk_cost',
    shortTitle: 'Case 1: Sunk Cost',
    title: 'The $60 Robotics Kit Trap',
    category: 'Financial Investment',
    introConceptIds: ['sunk_cost', 'rationalization'],
    dilemma:
      'You spent $60 of your saved birthday money on a 6-week robotics kit. After 2 weeks, parts are missing and you dread opening it—while a free school robotics club starts next week.',
    leftPanLabel: 'PAST SPENDING + EXCUSES',
    rightPanLabel: 'FUTURE VALUE',
    beliefSummary: '"I must finish this $60 kit."',
    evidenceSummary: 'Kit is broken; free club has mentors & parts.',
    thoughts: [
      {
        id: 'c1_r1',
        text: '"I already spent $60! If I stop now, that money is wasted."',
        isRationalization: true,
        label: 'Sunk Cost Fallacy',
        weight: 2.4,
        feedback:
          'Cleared! The $60 is already gone either way. Spending 4 more miserable weeks will not bring the $60 back!'
      },
      {
        id: 'c1_r2',
        text: '"If I switch to the free club, everyone will think I am a quitter."',
        isRationalization: true,
        label: 'Ego Defense',
        weight: 1.9,
        feedback:
          'Great catch! Worrying about looking wrong is Soldier Mindset protecting your ego instead of your future.'
      },
      {
        id: 'c1_r3',
        text: '"Maybe box 3 will magically have better instructions."',
        isRationalization: true,
        label: 'Wishful Thinking',
        weight: 1.6,
        feedback:
          'Cleared! Hoping without evidence keeps you stuck in a bad investment.'
      },
      {
        id: 'c1_f1',
        text: '"I only have 4 free hours each week for robotics."',
        isRationalization: false,
        label: 'Real Constraint',
        weight: 0.7,
        feedback:
          'That is a real-world fact! Your 4 weekly hours are precious future value—leave this fact on the scale.'
      }
    ],
    tool: {
      type: 'identity_splitter',
      title: 'Tool: Identity vs. Hypothesis Splitter',
      instruction:
        'Sort each statement: is it part of your Identity (who you are) or a Testable Hypothesis (an idea you can update)?',
      conceptId: 'identity_vs_hypothesis',
      cards: [
        {
          id: 'sp1',
          statement: '"I am a curious, capable learner who loves building things."',
          correctBucket: 'identity',
          feedback: 'Yes! Your core identity stays strong even when a specific product fails.'
        },
        {
          id: 'sp2',
          statement: '"This $60 subscription kit is the best way to spend my next 4 weeks."',
          correctBucket: 'hypothesis',
          feedback: 'Correct! That is a testable hypothesis—and new evidence shows it is false.'
        },
        {
          id: 'sp3',
          statement: '"Smart people make smart updates when they get better information."',
          correctBucket: 'identity',
          feedback: 'Spot on! Being a Scout is an identity you can be proud of.'
        }
      ]
    },
    conclusionPrompt:
      'Since the $60 is already gone (sunk cost), which choice gives you the highest FUTURE value?',
    conclusions: [
      {
        id: 'c1_c1',
        text: 'Force yourself through 4 more weeks of the broken kit so the $60 feels "used."',
        isScoutChoice: false,
        feedback:
          'Watch out for the Sunk Cost Trap! That trades 4 future weeks of misery for money that is already spent.'
      },
      {
        id: 'c1_c2',
        text: 'Accept the $60 as a lesson learned, stop the kit, and invest your 4 weekly hours in the free robotics club.',
        isScoutChoice: true,
        feedback:
          'Clean Scout update! You protected your future time and separated your worth from one bad purchase.'
      },
      {
        id: 'c1_c3',
        text: 'Quit robotics completely because buying a broken kit proves you are bad at tech.',
        isScoutChoice: false,
        feedback:
          'Remember the Identity Splitter: the kit was flawed, not your ability to learn robotics!'
      }
    ],
    scoutTakeaway:
      'Past money is already gone (sunk cost). Scouts judge choices by FUTURE value—and separate their personal identity from a testable plan.',
    badgeName: 'Sunk-Cost Navigator'
  },
  {
    id: 'case2_science_fair',
    shortTitle: 'Case 2: Science Fair',
    title: 'The Science Fair Hypothesis',
    category: 'Academic & Testing',
    introConceptIds: ['cherry_picking'],
    dilemma:
      'You painted a giant poster titled "Classical Music = Super Sprouts!"—but your 14-day lab data shows silent bean sprouts grew 2 cm taller.',
    leftPanLabel: 'FAVORITE GUESS',
    rightPanLabel: 'LAB MEASUREMENTS',
    beliefSummary: '"Music makes sprouts grow faster!"',
    evidenceSummary: 'Silent plants grew taller in 3 of 4 trials.',
    thoughts: [
      {
        id: 'c2_r1',
        text: '"I will just delete Trial 3 from my chart—that silent plant looks like a fluke."',
        isRationalization: true,
        label: 'Cherry-Picking',
        weight: 2.3,
        feedback:
          'Caught it! Deleting inconvenient measurements is Cherry-Picking Data—it breaks honest science.'
      },
      {
        id: 'c2_r2',
        text: '"My poster is already painted in glitter glue, so my guess HAS to be right!"',
        isRationalization: true,
        label: 'Sunk Effort',
        weight: 1.9,
        feedback:
          'Cleared! Past poster effort does not change how bean sprouts actually grow.'
      },
      {
        id: 'c2_r3',
        text: '"The silent plants must have secretly heard music through the wall."',
        isRationalization: true,
        label: 'Invented Excuse',
        weight: 1.8,
        feedback:
          'Cleared! Making up untested stories to rescue a favorite guess is classic Soldier Mindset.'
      },
      {
        id: 'c2_f1',
        text: '"Both plant trays got the exact same water and windowsill light."',
        isRationalization: false,
        label: 'Fair Test Fact',
        weight: 0.7,
        feedback:
          'Good eye! That is a controlled-variable fact that makes your lab data trustworthy.'
      }
    ],
    tool: {
      type: 'evidence_log',
      title: 'Tool: Evidence Log & Hypothesis Checker',
      instruction:
        'Log each lab trial honestly: does it SUPPORT or CHALLENGE "Music makes sprouts grow faster"?',
      conceptId: 'cherry_picking',
      hypothesisText: 'Hypothesis: Classical music makes bean sprouts grow taller.',
      trials: [
        {
          id: 'tr1',
          trialName: 'Trial 1 (Day 14)',
          result: 'Music: 11.2 cm | Silent: 13.4 cm',
          correctVerdict: 'challenges',
          feedback: 'Logged honestly! Silent grew 2.2 cm taller—challenges the hypothesis.'
        },
        {
          id: 'tr2',
          trialName: 'Trial 2 (Day 14)',
          result: 'Music: 12.1 cm | Silent: 11.9 cm',
          correctVerdict: 'supports',
          feedback: 'Logged! Music was slightly taller by 0.2 cm—we record EVERY trial fairly.'
        },
        {
          id: 'tr3',
          trialName: 'Trial 3 (Day 14)',
          result: 'Music: 10.5 cm | Silent: 13.1 cm',
          correctVerdict: 'challenges',
          feedback: 'Logged! Silent grew 2.6 cm taller—another clear challenge.'
        },
        {
          id: 'tr4',
          trialName: 'Trial 4 (Day 14)',
          result: 'Music: 11.0 cm | Silent: 12.9 cm',
          correctVerdict: 'challenges',
          feedback: 'Evidence Log complete! 3 of 4 trials challenge the original guess.'
        }
      ]
    },
    conclusionPrompt:
      'Your Evidence Log is complete and unbiased. How should a Scout Scientist present the project?',
    conclusions: [
      {
        id: 'c2_c1',
        text: 'Only display Trial 2 on the poster so the original title still looks true.',
        isScoutChoice: false,
        feedback:
          'That is Cherry-Picking! Judges respect honest data far more than a "proven" guess.'
      },
      {
        id: 'c2_c2',
        text: 'Keep all 4 trials, add a neat "What We Actually Discovered!" banner, and explain why the hypothesis updated.',
        isScoutChoice: true,
        feedback:
          'Brilliant Scout science! Real scientists celebrate when an experiment teaches them something unexpected.'
      }
    ],
    scoutTakeaway:
      'In science and school, an Evidence Log protects you from Cherry-Picking. Disproving your own guess with honest data is a huge win!',
    badgeName: 'Honest Empiricist'
  },
  {
    id: 'case3_group_project',
    shortTitle: 'Case 3: Feedback',
    title: 'The Group Project & Feedback',
    category: 'Social & Life Skills',
    introConceptIds: ['perspective_mirror'],
    dilemma:
      'You built the history slides last night. Your teammate Maya points out two swapped dates and says the slides have too much text to read aloud.',
    leftPanLabel: 'EGO & DEFENSIVENESS',
    rightPanLabel: 'TEAM CLARITY',
    beliefSummary: '"My slides are already great!"',
    evidenceSummary: '2 dates are swapped; slides have dense paragraphs.',
    thoughts: [
      {
        id: 'c3_r1',
        text: '"Maya is just trying to boss me around and take credit."',
        isRationalization: true,
        label: 'Mind-Reading Defense',
        weight: 2.2,
        feedback:
          'Cleared! Assuming bad motives protects our pride, but blocks helpful feedback.'
      },
      {
        id: 'c3_r2',
        text: '"Nobody in class will even notice two swapped dates."',
        isRationalization: true,
        label: 'Minimizing the Flaw',
        weight: 1.9,
        feedback:
          'Cleared! Downplaying a real mistake is Soldier Mindset trying to avoid a quick fix.'
      },
      {
        id: 'c3_r3',
        text: '"I stayed up late making these, so we should keep every word."',
        isRationalization: true,
        label: 'Sunk Effort',
        weight: 1.8,
        feedback:
          'Cleared! Hard work is awesome, and editing makes that hard work shine even brighter.'
      },
      {
        id: 'c3_f1',
        text: '"We have 20 minutes before class to polish the presentation."',
        isRationalization: false,
        label: 'Useful Fact',
        weight: 0.7,
        feedback:
          'Real fact! 20 minutes is plenty of time to fix the dates and trim bullet points.'
      }
    ],
    tool: {
      type: 'perspective_mirror',
      title: 'Tool: The Perspective Mirror',
      instruction:
        'Flip each defensive Soldier thought in the mirror to see the calm, objective Scout reframing.',
      conceptId: 'perspective_mirror',
      pairs: [
        {
          id: 'mp1',
          soldierThought: '"She thinks I did a terrible job."',
          scoutReframe: '"She checked the dates because she cares about our team grade."'
        },
        {
          id: 'mp2',
          soldierThought: '"Changing my slides means I failed."',
          scoutReframe: '"Editing a first draft is how great presentations are made."'
        },
        {
          id: 'mp3',
          soldierThought: '"If I admit a mistake, I will look weak."',
          scoutReframe: '"Welcoming good catches makes me a trusted teammate."'
        }
      ]
    },
    conclusionPrompt:
      'With your Perspective Mirror clear, how do you respond to Maya?',
    conclusions: [
      {
        id: 'c3_c1',
        text: 'Argue back and point out a typo Maya made last month.',
        isScoutChoice: false,
        feedback:
          'That escalates Soldier Mindset! Deflecting does not fix the swapped dates.'
      },
      {
        id: 'c3_c2',
        text: 'Say "Great catch on those dates—let us shorten the bullets together in the next 15 minutes!"',
        isScoutChoice: true,
        feedback:
          'Outstanding! You separated your ego from the slide deck and turned feedback into teamwork.'
      }
    ],
    scoutTakeaway:
      'The Perspective Mirror separates WHO you are from the work on the table. Thanking someone for a catch is a sign of confidence!',
    badgeName: 'Mirror Diplomat'
  },
  {
    id: 'case4_decision_matrix',
    shortTitle: 'Case 4: Life Matrix',
    title: 'The Real-World Decision Matrix',
    category: 'Future-Focused Choices',
    introConceptIds: ['future_value_matrix'],
    dilemma:
      'You played travel soccer for 3 years ($120 cleats, trophies), but now feel burned out. Should you sign up for Year 4 or switch to Track & Digital Art Club?',
    leftPanLabel: 'PAST HABITS & SUNK COSTS',
    rightPanLabel: 'FUTURE-VALUE SCORE',
    beliefSummary: '"I have always been the soccer kid."',
    evidenceSummary: 'Low joy in soccer; high excitement for Track & Art.',
    thoughts: [
      {
        id: 'c4_r1',
        text: '"I spent $120 on cleats last year—I HAVE to play another season."',
        isRationalization: true,
        label: 'Sunk Cost',
        weight: 2.3,
        feedback:
          'Cleared! Past cleat money is gone. Only your next 6 months of happiness and growth count.'
      },
      {
        id: 'c4_r2',
        text: '"Three years of practice would be completely wasted if I switch."',
        isRationalization: true,
        label: 'Sunk Time Myth',
        weight: 2.1,
        feedback:
          'Cleared! Your fitness, teamwork, and friendships stay with you forever—nothing is wasted!'
      },
      {
        id: 'c4_r3',
        text: '"People know me as the soccer kid—I cannot change my label."',
        isRationalization: true,
        label: 'Identity Lock-In',
        weight: 1.9,
        feedback:
          'Cleared! You are allowed to grow and explore new interests as you change.'
      },
      {
        id: 'c4_f1',
        text: '"Both options fit my school homework schedule."',
        isRationalization: false,
        label: 'Schedule Fact',
        weight: 0.7,
        feedback:
          'Helpful constraint fact—leave it on the scale so you can compare future value fairly.'
      }
    ],
    tool: {
      type: 'future_matrix',
      title: 'Tool: Pros/Cons & Future-Value Matrix',
      instruction:
        'First filter out past Sunk Costs, then verify each forward-looking criterion (1–5 scale) to compute the true Future Value.',
      conceptId: 'future_value_matrix',
      optionAName: 'Year 4 Travel Soccer',
      optionBName: 'Track + Digital Art',
      sunkCostNote: 'Past Sunk Cost: $120 cleats + 3 years of past practices (Click to Filter Out!)',
      rows: [
        { id: 'm1', criterion: 'Weekly Joy & Fun', optionAScore: 2, optionBScore: 5, isFutureFocused: true },
        { id: 'm2', criterion: 'New Skills I Want to Learn', optionAScore: 2, optionBScore: 5, isFutureFocused: true },
        { id: 'm3', criterion: 'Healthy Rest & Energy', optionAScore: 2, optionBScore: 4, isFutureFocused: true },
        { id: 'm4', criterion: 'Excitement for Next 6 Months', optionAScore: 1, optionBScore: 5, isFutureFocused: true }
      ]
    },
    conclusionPrompt:
      'Your Future-Value Matrix shows Track + Digital Art leads 19 to 7. What is the honest Scout move?',
    conclusions: [
      {
        id: 'c4_c1',
        text: 'Sign up for Year 4 Travel Soccer anyway so the old cleats do not sit in the closet.',
        isScoutChoice: false,
        feedback:
          'That lets past spending boss your future around! Look back at the 19 vs. 7 Future-Value score.'
      },
      {
        id: 'c4_c2',
        text: 'Celebrate 3 great years of soccer, thank your coach, and sign up for Track + Digital Art for next season.',
        isScoutChoice: true,
        feedback:
          'Master Scout decision! You honored your past without letting it trap your future.'
      }
    ],
    scoutTakeaway:
      'A Future-Value Matrix filters out sunk costs and scores only what matters going forward: joy, growth, energy, and excitement.',
    badgeName: 'Master Scout Strategist'
  }
];
