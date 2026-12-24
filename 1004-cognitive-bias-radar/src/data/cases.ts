import { CaseFile } from '../types';

export const CASES: CaseFile[] = [
  // CASE 0 — INTERACTIVE TUTORIAL (Consumer / Anchoring)
  {
    id: 'case-0-jacket',
    caseNumber: 0,
    code: 'CASE 00 • TUTORIAL',
    title: 'The $999 "Steal" Jacket',
    domain: 'consumer',
    isTutorial: true,
    deadlineSeconds: 0,
    defaultClockOn: false,
    introConcepts: ['dual_track', 'anchoring'],
    system1Quote: '"Whoa! It was $999 and now it is $399—I am saving $600 if I buy it right now!"',
    scenarioBrief:
      'At a weekend pop-up sale, a shiny winter jacket hangs under a giant red sign: "WAS $999 — TODAY ONLY $399!" A shopper feels a rush of excitement and reaches for their wallet. Audit the clues to spot the System 1 shortcut and deploy System 2!',
    clues: [
      {
        id: 'c0-1',
        label: 'Giant "$999" Crossed-Out Tag',
        detail: 'Printed in bold red letters three times larger than the actual $399 price.',
        isMisdirection: false,
        analystNote: 'Core Evidence! This sky-high first number acts as an anchor to make $399 feel tiny.',
      },
      {
        id: 'c0-2',
        label: 'Independent Store Price Check',
        detail: 'Three local outdoor shops sell nearly identical winter jackets every day for $180–$220.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Real market prices show $399 is actually overpriced, not a bargain.',
      },
      {
        id: 'c0-3',
        label: 'Free Cloth Tote Bag',
        detail: 'Every shopper at the mall entrance gets a free logo tote bag.',
        isMisdirection: true,
        analystNote: 'Red Herring! Nice bonus, but it does not change whether the jacket price is fair.',
      },
    ],
    correctBias: 'anchoring',
    checklist: [
      {
        id: 'c0-k1',
        text: 'Ignore the crossed-out "$999" tag and check real prices at other stores.',
        isCorrect: true,
        coachTip: 'Yes! Independent benchmarks break the pull of an inflated anchor.',
      },
      {
        id: 'c0-k2',
        text: 'Decide the jacket\'s true value to your budget before looking at the discount.',
        isCorrect: true,
        coachTip: 'Spot on! Setting your own limit first puts System 2 in charge.',
      },
      {
        id: 'c0-k3',
        text: 'Buy it quickly because saving "$600" is too good to pass up.',
        isCorrect: false,
        coachTip: 'Careful! Treating a made-up discount as "savings" is System 1 falling for the anchor.',
      },
    ],
    successSummary:
      'You disarmed the Anchoring trap! By ignoring the inflated $999 tag and checking real $200 market prices, System 2 saved the shopper from overpaying by $199.',
    realWorldTakeaway:
      'Next time you see a huge "Was $___" price tag, cover it up and ask: "Would I happily pay the current price on its own?"',
  },

  // CASE 1 — Consumer / Framing
  {
    id: 'case-1-snack',
    caseNumber: 1,
    code: 'CASE 01 • CONSUMER',
    title: 'The "90% Fat-Free" Snack Bar',
    domain: 'consumer',
    deadlineSeconds: 0,
    defaultClockOn: false,
    introConcepts: ['framing'],
    system1Quote: '"90% Fat-Free sounds super healthy! I will pay double instead of that 10% fat bar."',
    scenarioBrief:
      'In the school store, Snack Brand A costs $3.50 and shouts "90% FAT-FREE!" in bright green letters. Right beside it, Plain Brand B costs $1.75 and simply notes "Contains 10% fat" on the label. Audit why shoppers are paying twice as much.',
    clues: [
      {
        id: 'c1-1',
        label: 'Nutrition Facts Comparison',
        detail: 'Both bars have 200 calories, 10% fat, 6g protein, and identical oat ingredients.',
        isMisdirection: false,
        analystNote: 'Core Evidence! The two bars are nutritionally identical—only the wording changed.',
      },
      {
        id: 'c1-2',
        label: 'Positive Green Label Wording',
        detail: 'Brand A highlights the 90% without fat instead of the 10% with fat.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Positive gain wording triggers a warm System 1 halo.',
      },
      {
        id: 'c1-3',
        label: 'Snack Shelf Height',
        detail: 'Both bars are stocked on the exact same middle shelf near the register.',
        isMisdirection: true,
        analystNote: 'Red Herring! Since both are on the same shelf, placement is not the trick here.',
      },
    ],
    correctBias: 'framing',
    checklist: [
      {
        id: 'c1-k1',
        text: 'Flip the wording: rewrite "90% fat-free" as "10% fat" to compare fairly.',
        isCorrect: true,
        coachTip: 'Great move! Translating both claims into the same frame exposes the illusion.',
      },
      {
        id: 'c1-k2',
        text: 'Check the plain nutrition facts table instead of the front-of-box slogan.',
        isCorrect: true,
        coachTip: 'Exactly right! Raw numbers cut straight through marketing spin.',
      },
      {
        id: 'c1-k3',
        text: 'Trust the pricier bar because green packaging usually means healthier food.',
        isCorrect: false,
        coachTip: 'Watch out! Package color and price are System 1 cues, not nutrition facts.',
      },
    ],
    successSummary:
      'Framing neutralised! Both bars have 10% fat—flipping the wording revealed that Brand A was charging double for a brighter slogan.',
    realWorldTakeaway:
      'Whenever an ad brags "90% X-free" or "4 out of 5 agree," flip the number in your head to see the hidden side.',
  },

  // CASE 2 — Consumer / Sunk Cost + Tool: Cost-Benefit Sheet
  {
    id: 'case-2-concert',
    caseNumber: 2,
    code: 'CASE 02 • CONSUMER',
    title: 'The $80 Rain-Soaked Concert',
    domain: 'consumer',
    deadlineSeconds: 0,
    defaultClockOn: false,
    introConcepts: ['sunk_cost', 'cost_benefit_sheet'],
    unlockedTool: 'cost_benefit_sheet',
    system1Quote: '"I already paid $80 for this ticket! If I stay home, that $80 is totally wasted!"',
    scenarioBrief:
      'Maya bought a non-refundable $80 outdoor concert ticket last month. Tonight, a freezing rainstorm hits and Maya has a nasty cold. Standing in the mud will make her sicker before Monday\'s big game, yet she feels forced to go.',
    clues: [
      {
        id: 'c2-1',
        label: 'Non-Refundable Ticket Receipt',
        detail: 'The $80 is already gone whether Maya goes into the rainstorm or stays warm at home.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Past spending that cannot be recovered is a classic Sunk Cost.',
      },
      {
        id: 'c2-2',
        label: 'Weather & Health Forecast',
        detail: '42°F pouring rain; Maya has a fever and wants to be healthy for Monday\'s tournament.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Going adds future misery and missed tournament play.',
      },
      {
        id: 'c2-3',
        label: 'Band\'s Opening Song Rumor',
        detail: 'A fan blog guesses the band might play a cover song during soundcheck.',
        isMisdirection: true,
        analystNote: 'Red Herring! A minor rumor does not outweigh freezing rain with a fever.',
      },
    ],
    correctBias: 'sunk_cost',
    checklist: [
      {
        id: 'c2-k1',
        text: 'Cross out the already-spent $80—it stays spent no matter what you pick.',
        isCorrect: true,
        coachTip: 'Yes! Separating past sunk costs from future choices is the #1 cure.',
      },
      {
        id: 'c2-k2',
        text: 'Compare only future outcomes: warm rest tonight vs. freezing rain while sick.',
        isCorrect: true,
        coachTip: 'Smart System 2 thinking! Future well-being beats chasing past money.',
      },
      {
        id: 'c2-k3',
        text: 'Go for at least an hour so you get your money\'s worth.',
        isCorrect: false,
        coachTip: 'That is the Sunk Cost trap talking—suffering in the rain will not refund the $80!',
      },
    ],
    toolData: {
      toolId: 'cost_benefit_sheet',
      title: 'Cost-Benefit Comparison Sheet',
      prompt: 'Strip away past sunk costs to compare only what happens from right now forward.',
      beforeLabel: 'System 1 View (Includes Sunk Cost)',
      beforeText: 'Stay Home = Lose $80! Go to Concert = "Save" my $80 ticket.',
      afterLabel: 'System 2 View (Future-Only Sheet)',
      afterText: 'The $80 is already gone in BOTH choices. Stay Home = Cozy rest + healthy for Monday. Go = Freezing rain + worse cold.',
      takeaway: 'Once past costs are crossed off, staying home is the clear winner!',
    },
    successSummary:
      'Sunk Cost disarmed! Using the Cost-Benefit Sheet showed that the $80 is gone either way—staying warm protects Maya\'s health and Monday\'s game.',
    realWorldTakeaway:
      'When stuck in a bad subscription, boring book, or ruined plan, ask: "Would I choose this today if it were free?"',
  },

  // CASE 3 — Medical / Availability + Deadline Clock
  {
    id: 'case-3-headline',
    caseNumber: 3,
    code: 'CASE 03 • MEDICAL',
    title: 'The Viral Clinic Headline',
    domain: 'medical',
    deadlineSeconds: 95,
    defaultClockOn: true,
    introConcepts: ['availability', 'deadline_clock'],
    system1Quote: '"I just saw a scary viral video about a bad side effect—it must happen all the time!"',
    scenarioBrief:
      'Flu season is peaking at school. A dramatic social-media clip went viral showing 1 person who had a rare allergic reaction to a flu shot. Now dozens of families are cancelling appointments, even though clinic nurses are busy and need a clear audit fast.',
    clues: [
      {
        id: 'c3-1',
        label: 'Viral Video Replay Count',
        detail: 'Shared 400,000 times with dramatic music, making the story instantly jump to mind.',
        isMisdirection: false,
        analystNote: 'Core Evidence! High emotional vividness tricks System 1 into overestimating risk.',
      },
      {
        id: 'c3-2',
        label: 'Health Department Safety Log',
        detail: '250,000 flu shots given this year: 1 severe reaction (0.0004%) vs. 1,800 hospitalized from untreated flu.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Real numbers show untreated flu is thousands of times riskier.',
      },
      {
        id: 'c3-3',
        label: 'Clinic Waiting Room Posters',
        detail: 'The clinic recently repainted its hallway light blue.',
        isMisdirection: true,
        analystNote: 'Red Herring! Hallway paint has nothing to do with medical risk perception.',
      },
    ],
    correctBias: 'availability',
    checklist: [
      {
        id: 'c3-k1',
        text: 'Separate how vivid a story feels from how often it actually happens.',
        isCorrect: true,
        coachTip: 'Yes! Viral clips are memorable precisely because they are rare.',
      },
      {
        id: 'c3-k2',
        text: 'Compare the real total numbers: 1 in 250,000 vs. 1,800 flu hospitalizations.',
        isCorrect: true,
        coachTip: 'Excellent! Comparing denominators grounds fear in real probability.',
      },
      {
        id: 'c3-k3',
        text: 'Cancel the shot because if a video got 400,000 views, the danger must be huge.',
        isCorrect: false,
        coachTip: 'Watch out! Views measure attention and shock value, not real-world probability.',
      },
    ],
    toolData: {
      toolId: 'cost_benefit_sheet',
      title: 'Risk vs. Benefit Comparison',
      prompt: 'Compare the actual odds of getting protected vs. skipping protection.',
      beforeLabel: 'System 1 Fear (Viral Clip)',
      beforeText: '"That scary reaction video is all I can picture—it feels like a 50/50 risk!"',
      afterLabel: 'System 2 Facts (Full Clinic Data)',
      afterText: 'Severe reaction risk: 0.0004% (1 in 250,000). Skipping during peak flu: 1,800 local hospital visits.',
      takeaway: 'Comparing real totals turns a scary headline into a clear, calm decision.',
    },
    successSummary:
      'Availability Heuristic spotted! One vivid viral clip made a 1-in-250,000 event feel common, while the real clinic data kept everyone safe.',
    realWorldTakeaway:
      'News and social feeds show rare, dramatic stories because ordinary safe days do not go viral. Always ask for the total numbers!',
  },

  // CASE 4 — Medical / Representativeness + Tool: Base-Rate Calculator
  {
    id: 'case-4-athlete',
    caseNumber: 4,
    code: 'CASE 04 • MEDICAL',
    title: 'The Varsity Runner\'s Cough',
    domain: 'medical',
    deadlineSeconds: 95,
    defaultClockOn: true,
    introConcepts: ['representativeness', 'base_rate_calc'],
    unlockedTool: 'base_rate_calc',
    system1Quote: '"He is a star track runner who looks super fit—no way he has real bronchitis, probably just mild allergies!"',
    scenarioBrief:
      'Leo, a varsity distance runner, visits the urgent care clinic with a deep cough, chest tightness, and 10 days of fatigue during a winter respiratory outbreak. A rushed intake note dismisses it as "mild pollen allergies" because Leo looks athletic and healthy.',
    clues: [
      {
        id: 'c4-1',
        label: 'Winter Clinic Base-Rate Chart',
        detail: 'In January, 78% of patients with a 10-day deep cough + fatigue have viral bronchitis; only 4% have pollen allergies.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Ignoring the 78% winter base rate because of how Leo looks is a classic bias.',
      },
      {
        id: 'c4-2',
        label: 'Intake Stereotype Note',
        detail: 'Note reads: "Varsity track captain, very athletic build—does not look like a bronchitis patient."',
        isMisdirection: false,
        analystNote: 'Core Evidence! Judging by a "healthy athlete" stereotype instead of symptoms and base rates.',
      },
      {
        id: 'c4-3',
        label: 'Leo\'s Running Shoes',
        detail: 'Leo arrived wearing bright neon track spikes in his gym bag.',
        isMisdirection: true,
        analystNote: 'Red Herring! His gear reinforces the athlete stereotype, not a medical diagnosis.',
      },
    ],
    correctBias: 'representativeness',
    checklist: [
      {
        id: 'c4-k1',
        text: 'Check the winter base rate (78% bronchitis vs. 4% pollen allergy) first.',
        isCorrect: true,
        coachTip: 'Yes! Starting with base rates prevents stereotypes from hijacking diagnosis.',
      },
      {
        id: 'c4-k2',
        text: 'Evaluate Leo\'s actual symptoms (10-day deep cough + fatigue) instead of his athletic look.',
        isCorrect: true,
        coachTip: 'Spot on! Anyone—even top athletes—can catch winter bronchitis.',
      },
      {
        id: 'c4-k3',
        text: 'Send Leo back to track practice since fit runners rarely get sick.',
        isCorrect: false,
        coachTip: 'That is the Representativeness stereotype! Surface appearance cannot override clinical odds.',
      },
    ],
    toolData: {
      toolId: 'base_rate_calc',
      title: 'Base-Rate Calculator',
      prompt: 'Visualize 100 winter clinic patients with Leo\'s exact symptoms (10-day deep cough + fatigue).',
      beforeLabel: 'System 1 Stereotype Guess',
      beforeText: '"Fit runner = mild allergies. Bronchitis happens to other people."',
      afterLabel: 'System 2 Base-Rate Reality',
      afterText: '78 out of 100 patients with these winter symptoms have bronchitis. Only 4 out of 100 have pollen allergies!',
      takeaway: 'Base rates beat stereotypes—Leo gets a proper lung check and recovers fast!',
      baseRatePercent: 78,
      baseRateCaption: '78 of 100 winter patients with these symptoms have bronchitis',
    },
    successSummary:
      'Representativeness caught! Checking the Base-Rate Calculator ensured Leo got proper care instead of being brushed off because he "looked too fit."',
    realWorldTakeaway:
      'Before judging someone by how well they "fit the picture," always check the real background odds and actual facts.',
  },

  // CASE 5 — Hiring / Anchoring
  {
    id: 'case-5-salary',
    caseNumber: 5,
    code: 'CASE 05 • HIRING',
    title: 'The Past-Pay Internship Offer',
    domain: 'hiring',
    deadlineSeconds: 90,
    defaultClockOn: true,
    introConcepts: [],
    system1Quote: '"She only made $11/hr babysitting last summer, so offering $12/hr for our coding internship seems generous!"',
    scenarioBrief:
      'Priya built two award-winning school apps and applied for a summer web-development internship. Standard pay for this role is $20/hr. After seeing "$11/hr babysitting" on her old job form, the hiring manager proposes $12/hr.',
    clues: [
      {
        id: 'c5-1',
        label: 'Old Job Pay Stub ($11/hr)',
        detail: 'Unrelated babysitting pay from age 14 was listed at the top of the application form.',
        isMisdirection: false,
        analystNote: 'Core Evidence! The unrelated $11/hr number anchored the manager\'s offer way too low.',
      },
      {
        id: 'c5-2',
        label: 'Company Role Pay Band',
        detail: 'Every other summer web-development intern in the department earns $19–$21/hr.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Fair market value for the actual role is $20/hr.',
      },
      {
        id: 'c5-3',
        label: 'Resume Font Choice',
        detail: 'Priya formatted her resume cleanly in dark navy headings.',
        isMisdirection: true,
        analystNote: 'Red Herring! Nice design, but unrelated to the pay-anchoring error.',
      },
    ],
    correctBias: 'anchoring',
    checklist: [
      {
        id: 'c5-k1',
        text: 'Remove past unrelated pay from the offer formula and use the $20/hr role pay band.',
        isCorrect: true,
        coachTip: 'Yes! Pay should match the job\'s value, not an unrelated past anchor.',
      },
      {
        id: 'c5-k2',
        text: 'Compare Priya\'s coding portfolio against the standard intern rubric.',
        isCorrect: true,
        coachTip: 'Spot on! Objective job benchmarks replace unfair anchors.',
      },
      {
        id: 'c5-k3',
        text: 'Offer $12/hr because it is $1 more than her old babysitting job.',
        isCorrect: false,
        coachTip: 'Careful! Comparing to $11/hr keeps the anchor firmly in charge.',
      },
    ],
    toolData: {
      toolId: 'cost_benefit_sheet',
      title: 'Fair Pay Benchmark Sheet',
      prompt: 'Strip out unrelated past pay to see the true role benchmark.',
      beforeLabel: 'Anchored Offer',
      beforeText: 'Old babysitting pay ($11/hr) + $1 bump = $12/hr (40% below teammates!).',
      afterLabel: 'Market Benchmark Offer',
      afterText: 'Web Dev Intern Band = $20/hr. Fair pay keeps top talent and avoids bias.',
      takeaway: 'Always anchor offers to the value of the work—never to an unrelated past number!',
    },
    successSummary:
      'Salary Anchoring disarmed! Many states even ban asking for past salary for this exact reason—Priya receives a fair $20/hr offer.',
    realWorldTakeaway:
      'In negotiations (allowance, freelance work, or future jobs), research the real market rate first so lowball numbers do not anchor you.',
  },

  // CASE 6 — Hiring / Representativeness + Tool: Blind-Review Filter
  {
    id: 'case-6-robotics',
    caseNumber: 6,
    code: 'CASE 06 • HIRING',
    title: 'The Sharp Blazer vs. Real Bots',
    domain: 'hiring',
    deadlineSeconds: 90,
    defaultClockOn: true,
    introConcepts: ['blind_review_filter'],
    unlockedTool: 'blind_review_filter',
    system1Quote: '"Candidate A wore a sharp blazer and sounded just like a tech CEO—they must be the best robotics captain!"',
    scenarioBrief:
      'The school robotics club is picking its Lead Engineer. Candidate A gave a charismatic speech in a tailored blazer, while Candidate B spoke quietly in a hoodie. Use your new Blind-Review Filter to audit who actually delivers.',
    clues: [
      {
        id: 'c6-1',
        label: 'First-Impression Scorecard',
        detail: 'Judge wrote: "Candidate A looks like a born leader—reminds me of founders on TV!"',
        isMisdirection: false,
        analystNote: 'Core Evidence! Matching a TV "leader stereotype" is the Representativeness trap.',
      },
      {
        id: 'c6-2',
        label: 'Lab Build & Test Logs',
        detail: 'Candidate A: 0 finished bots, 2 missed deadlines. Candidate B: 3 working bots, 98% code test pass rate.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Objective engineering logs tell a completely different story.',
      },
      {
        id: 'c6-3',
        label: 'Club T-Shirt Color',
        detail: 'This year\'s robotics club shirts are teal with gold gears.',
        isMisdirection: true,
        analystNote: 'Red Herring! Fun club merch, zero relevance to engineering skill.',
      },
    ],
    correctBias: 'representativeness',
    checklist: [
      {
        id: 'c6-k1',
        text: 'Turn on Blind Review to hide outfits and charisma while scoring actual build logs.',
        isCorrect: true,
        coachTip: 'Yes! Blind review stops "looks the part" stereotypes from overriding skill.',
      },
      {
        id: 'c6-k2',
        text: 'Weight verified test results (3 working bots, 98% pass rate) over interview polish.',
        isCorrect: true,
        coachTip: 'Great System 2 calibration! Past performance predicts engineering success.',
      },
      {
        id: 'c6-k3',
        text: 'Pick Candidate A because looking confident guarantees technical skill.',
        isCorrect: false,
        coachTip: 'Watch out! Confident style does not equal engineering reliability.',
      },
    ],
    toolData: {
      toolId: 'blind_review_filter',
      title: 'Blind-Review Filter',
      prompt: 'Redact surface traits (outfits, speaking style) to compare pure engineering evidence.',
      beforeLabel: 'Unfiltered View (Stereotype Active)',
      beforeText: 'Candidate A: Sharp blazer, charismatic pitch! Candidate B: Quiet, plain hoodie.',
      afterLabel: 'Blind-Filtered View (Work Only)',
      afterText: 'Applicant #1: 0 completed bots, 2 missed deadlines. Applicant #2: 3 working bots, 98% test pass rate.',
      takeaway: 'With surface stereotypes hidden, Applicant #2 (Candidate B) is the undeniable choice!',
    },
    successSummary:
      'Representativeness disarmed! The Blind-Review Filter revealed that Candidate B\'s actual engineering work towered over Candidate A\'s flashy pitch.',
    realWorldTakeaway:
      'When picking teammates or judging ideas, cover up who said it or how fancy they look—judge the work itself!',
  },

  // CASE 7 — Hiring / Availability (Final Master Audit)
  {
    id: 'case-7-tutor',
    caseNumber: 7,
    code: 'CASE 07 • FINAL AUDIT',
    title: 'The Memorable Flashcard Flop',
    domain: 'hiring',
    deadlineSeconds: 85,
    defaultClockOn: true,
    introConcepts: [],
    system1Quote: '"Last week a 9th-grader forgot their flashcards during tutoring—I cannot risk hiring another 9th-grader!"',
    scenarioBrief:
      'The tutoring center needs a Math Peer Tutor. Sam, a 9th-grader, has 40 logged tutoring hours and a 4.9/5 student rating. However, last Tuesday a different 9th-grader dramatically spilled coffee on the math flashcards right in front of the coordinator, who now wants to reject Sam.',
    clues: [
      {
        id: 'c7-1',
        label: 'Last Tuesday\'s Vivid Mishap',
        detail: 'A completely different student spilled coffee on flashcards—it was messy and unforgettable.',
        isMisdirection: false,
        analystNote: 'Core Evidence! One fresh, vivid memory is distorting the coordinator\'s judgment.',
      },
      {
        id: 'c7-2',
        label: 'Tutoring Center Track Record',
        detail: 'Out of 50 ninth-grade tutors this year, 48 earned 4.5+ ratings; Sam has 40 flawless hours.',
        isMisdirection: false,
        analystNote: 'Core Evidence! Both group data (96% reliable) and Sam\'s own record are stellar.',
      },
      {
        id: 'c7-3',
        label: 'Tutoring Room Whiteboard Markers',
        detail: 'The math room recently switched to low-odor blue markers.',
        isMisdirection: true,
        analystNote: 'Red Herring! Totally unrelated to hiring fairness.',
      },
    ],
    correctBias: 'availability',
    checklist: [
      {
        id: 'c7-k1',
        text: 'Recognize that one vivid memory from last Tuesday does not represent all 50 tutors.',
        isCorrect: true,
        coachTip: 'Master-level System 2 thinking! Recent dramatic events feel bigger than they are.',
      },
      {
        id: 'c7-k2',
        text: 'Use the Base-Rate data (48/50 strong tutors) and Sam\'s personal 40-hour log.',
        isCorrect: true,
        coachTip: 'Yes! Full data and individual evidence beat a single fresh anecdote.',
      },
      {
        id: 'c7-k3',
        text: 'Ban all 9th-grade applicants so the coffee spill never happens again.',
        isCorrect: false,
        coachTip: 'Overreacting to one memorable incident is the classic Availability Heuristic!',
      },
    ],
    toolData: {
      toolId: 'base_rate_calc',
      title: 'Tutor Reliability Base-Rate Grid',
      prompt: 'Check how 9th-grade tutors actually perform across the whole school year.',
      beforeLabel: 'System 1 Vivid Memory',
      beforeText: '"All I can picture is that coffee-soaked flashcard disaster from Tuesday!"',
      afterLabel: 'System 2 Full-Year Data',
      afterText: '48 of 50 (96%) ninth-grade tutors earned 4.5+ ratings—and Sam has 40 top-rated hours!',
      takeaway: 'One memorable flop is just 2% of the story. Sam is hired!',
      baseRatePercent: 96,
      baseRateCaption: '96% of 9th-grade tutors (48 of 50) earned top ratings',
    },
    successSummary:
      'Final Audit Complete! You caught how one vivid, recent mishap hijacked the coordinator\'s memory, and used full-year data to make a fair hire.',
    realWorldTakeaway:
      'Whenever one recent disaster makes you want to say "Never again!", zoom out and check the whole track record.',
  },
];
