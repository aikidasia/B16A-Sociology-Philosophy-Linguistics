import type { Dilemma } from '../types';

export const TUTORIAL_DILEMMAS: Dilemma[] = [
  {
    id: 'tut_1_utilitarian',
    index: 0,
    isTutorial: true,
    tutorialStep: 1,
    tutorialLensFocus: 'utilitarian',
    category: 'tech',
    categoryLabel: 'Tutorial 1 · Utilitarian Lens',
    title: 'The Rainy Crosswalk',
    subtitle: 'Autonomous-Car Routing & Net Well-Being',
    briefing:
      'A self-driving city shuttle loses traction on a rain-slicked hill. Straight ahead, 4 students are stepping into a crosswalk. Swerving onto the empty shoulder will dent the shuttle and bruise its 1 strapped-in passenger, but spare the crosswalk.',
    stakeholders: ['4 Crosswalk Pedestrians', '1 Shuttle Passenger', 'City Transit Engineers'],
    newConcepts: ['utilitarianism', 'autonomous_routing'],
    frameworkAgreement: 'agree',
    agreementSummary:
      'All three frameworks point toward swerving to the safe shoulder—preventing severe harm to 4 people at the cost of a minor bruise.',
    options: [
      {
        id: 'swerve_shoulder',
        label: 'Option A',
        shortTitle: 'Swerve to Soft Shoulder',
        description:
          'Steer the shuttle into the padded curb barrier: 1 passenger gets a minor bruise; all 4 pedestrians stay completely safe.',
        utilitarian: {
          verdict: 'favored',
          netScore: 24,
          scoreLabel: '+24 Net Well-Being',
          summary: 'Saves 4 people from severe injury while causing only minor, recoverable harm to 1.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Universal Safety Rule',
          summary: 'A rule requiring vehicles to avoid lethal impact whenever a non-lethal curb exists respects everyone’s dignity.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['compassion', 'courage'],
          scoreLabel: 'Compassion & Prudence',
          summary: 'Reflects calm, protective judgment aimed at preserving vulnerable lives.',
        },
        trustDelta: 6,
        outcomeNarrative:
          'The shuttle cushions against the barrier. The passenger walks away with a bruised shoulder, and all four pedestrians reach the sidewalk safely.',
        realWorldConnection:
          'Real autonomous-vehicle engineers use safety envelopes like this to minimize kinetic energy and protect vulnerable road users.',
        toolData: {
          impactAudit: {
            helped: '4 pedestrians avoid severe injury',
            harmed: '1 passenger suffers minor bruising; vehicle needs repair',
            longTerm: 'Boosts community confidence in emergency braking standards',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Prioritizes avoiding lethal harm without intentionally targeting anyone.',
          },
          characterReflection: {
            habitBuilt: 'Protective foresight',
            goldenMeanStatus: 'Balanced caution (neither reckless nor paralyzed)',
            institutionalCulture: 'Safety-first engineering mindset',
          },
        },
      },
      {
        id: 'hold_lane',
        label: 'Option B',
        shortTitle: 'Hold Current Lane',
        description:
          'Keep the shuttle straight to protect the paying passenger from any bump, risking serious injury to the 4 pedestrians.',
        utilitarian: {
          verdict: 'opposed',
          netScore: -32,
          scoreLabel: '-32 Net Well-Being',
          summary: 'Causes far greater total suffering by endangering 4 people to spare 1 minor bruise.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Fails Universal Rule',
          summary: 'If every car prioritized passenger comfort over pedestrian lives, public streets would become unlivable.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['justice'],
          scoreLabel: 'Self-Centered Bias',
          summary: 'Lacks compassion and fairness toward people outside the vehicle.',
        },
        trustDelta: -8,
        outcomeNarrative:
          'Emergency braking barely slows the shuttle in time, causing injuries in the crosswalk and sparking immediate citywide outrage.',
        realWorldConnection:
          'Consumer safety regulators reject "passenger-only" routing policies because shared roads require equal protection.',
        toolData: {
          impactAudit: {
            helped: '1 passenger avoids a minor bump',
            harmed: '4 pedestrians face severe danger',
            longTerm: 'Erodes trust in automated transit across the city',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: false,
            promiseKept: false,
            note: 'Treats pedestrians as less valuable than paying riders.',
          },
          characterReflection: {
            habitBuilt: 'Narrow self-interest',
            goldenMeanStatus: 'Deficiency of compassion',
            institutionalCulture: 'Liability-avoidance over human care',
          },
        },
      },
    ],
  },
  {
    id: 'tut_2_kantian',
    index: 1,
    isTutorial: true,
    tutorialStep: 2,
    tutorialLensFocus: 'kantian',
    category: 'civic',
    categoryLabel: 'Tutorial 2 · Kantian Lens',
    title: 'The Study-Group Promise',
    subtitle: 'Breaking a Small Promise vs. Bigger Collective Benefit',
    briefing:
      'Your classmate Maya shared her private robotics prototype notes after you promised not to show anyone. Tonight, sharing her secret blueprint with the whole school club would help 25 students finish their regional project on time—winning the school a $5,000 lab grant.',
    stakeholders: ['Maya (Trusted You)', '25 Robotics Club Students', 'School Science Lab'],
    newConcepts: ['categorical_imperative'],
    frameworkAgreement: 'clash',
    agreementSummary:
      'SHARP CLASH: Utilitarianism favors sharing the blueprint for the $5,000 collective benefit, while Kantian Deontology forbids breaking a promise and using Maya as a means to an end.',
    options: [
      {
        id: 'keep_promise',
        label: 'Option A',
        shortTitle: 'Keep Your Promise to Maya',
        description:
          'Honor your word and do not share her private notes. Ask Maya openly tomorrow if she wants to collaborate, even if the club might miss the grant deadline.',
        utilitarian: {
          verdict: 'opposed',
          netScore: -8,
          scoreLabel: '-8 Net Well-Being',
          summary: 'The club likely misses the $5,000 grant that would have benefited 25 students.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Duty Honored',
          summary: 'Passes the Categorical Imperative: keeping promises can be a universal rule, and respects Maya’s autonomy.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['honesty', 'justice'],
          scoreLabel: 'Honesty & Trustworthiness',
          summary: 'Builds a dependable character that friends and teammates can count on.',
        },
        trustDelta: 6,
        outcomeNarrative:
          'The club submits a simpler prototype and narrowly misses the grant—but Maya hears you protected her work and enthusiastically joins the team for the next build.',
        realWorldConnection:
          'In law, journalism, and research, confidentiality promises are protected because society collapses when nobody trusts a person’s word.',
        toolData: {
          impactAudit: {
            helped: 'Maya’s trust and ownership are protected',
            harmed: '25 students miss an immediate $5,000 grant',
            longTerm: 'Sustains a high-trust school culture where innovators feel safe sharing ideas',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'A universal rule of promise-keeping makes cooperation possible.',
          },
          characterReflection: {
            habitBuilt: 'Integrity under pressure',
            goldenMeanStatus: 'Golden Mean of trustworthiness',
            institutionalCulture: 'Respectful collaboration',
          },
        },
      },
      {
        id: 'share_secret',
        label: 'Option B',
        shortTitle: 'Leak Notes to Win Grant',
        description:
          'Break your promise and share Maya’s design tonight so all 25 students finish in time and secure the $5,000 lab upgrade.',
        utilitarian: {
          verdict: 'favored',
          netScore: 16,
          scoreLabel: '+16 Net Well-Being',
          summary: 'Produces a tangible $5,000 lab upgrade helping 25 students at the cost of 1 broken promise.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Violates Categorical Imperative',
          summary: 'If everyone broke promises whenever it was convenient, promises would become meaningless. Uses Maya as a mere tool.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['honesty'],
          scoreLabel: 'Breaks Honesty Habit',
          summary: 'Trains a habit of cutting corners on loyalty whenever a big reward appears.',
        },
        trustDelta: -6,
        outcomeNarrative:
          'The club wins the $5,000 grant, but Maya discovers the leak and leaves the robotics team. Other students stop sharing rough drafts.',
        realWorldConnection:
          'Short-term wins built on broken promises often trigger intellectual-property disputes and lasting distrust in real workplaces.',
        toolData: {
          impactAudit: {
            helped: '25 students gain new lab equipment',
            harmed: 'Maya feels betrayed and loses credit for her idea',
            longTerm: 'Creates suspicion that slows future teamwork',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: false,
            promiseKept: false,
            note: 'Cannot be universalized without destroying the concept of promising.',
          },
          characterReflection: {
            habitBuilt: 'Opportunistic corner-cutting',
            goldenMeanStatus: 'Deficiency of honesty',
            institutionalCulture: 'Secretive, defensive teammates',
          },
        },
      },
    ],
  },
  {
    id: 'tut_3_virtue',
    index: 2,
    isTutorial: true,
    tutorialStep: 3,
    tutorialLensFocus: 'virtue',
    category: 'civic',
    categoryLabel: 'Tutorial 3 · Virtue Ethics & Habit Builder',
    title: 'The Science-Fair Shortcut',
    subtitle: 'Aristotle’s Character Habits & The Golden Mean',
    briefing:
      'Before choosing, pick 2 Virtuous Traits below to guide your Philosopher’s Habit Profile. Then decide: You notice your team’s winning science-fair chart accidentally dropped an outlier trial that weakens your conclusion. Nobody else noticed.',
    stakeholders: ['Your 3 Teammates', 'Science-Fair Judges', 'Younger Students Watching'],
    newConcepts: ['virtue_ethics', 'golden_mean'],
    frameworkAgreement: 'partial',
    agreementSummary:
      'Kantianism and Virtue Ethics align on transparency, while pure short-term Utilitarianism worries about disappointing your teammates.',
    options: [
      {
        id: 'correct_openly',
        label: 'Option A',
        shortTitle: 'Report & Explain the Outlier',
        description:
          'Calmly update the poster before judging, explain why the outlier happened, and credit your team’s real learning.',
        utilitarian: {
          verdict: 'mixed',
          netScore: 6,
          scoreLabel: '+6 Long-Term Benefit',
          summary: 'Might lose the trophy today, but teaches honest science and avoids later embarrassment.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Duty of Truthfulness',
          summary: 'Honest reporting respects the judges and upholds a universal rule of fair competition.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['honesty', 'courage'],
          scoreLabel: 'Honesty + Courage',
          summary: 'Hits the Golden Mean: brave truth-telling without blaming or shaming teammates.',
        },
        trustDelta: 8,
        outcomeNarrative:
          'The judges praise your team’s scientific integrity and award you Special Recognition for Experimental Rigor. Your teammates feel proud of earning it honestly.',
        realWorldConnection:
          'Real scientists publish unexpected outliers because honest data is how medicine and engineering actually improve.',
        toolData: {
          impactAudit: {
            helped: 'Judges and audience get accurate science; team builds pride',
            harmed: 'Slightly lower chance at first-place trophy',
            longTerm: 'Builds lifelong scientific credibility',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Honors the fair-play rules every competitor agreed to.',
          },
          characterReflection: {
            habitBuilt: 'Calm intellectual courage',
            goldenMeanStatus: 'Balanced honesty (clear and kind)',
            institutionalCulture: 'Learning-focused classroom',
          },
        },
      },
      {
        id: 'stay_quiet',
        label: 'Option B',
        shortTitle: 'Leave the Chart Unchanged',
        description:
          'Say nothing so your teammates stay happy and keep the strongest shot at winning first place.',
        utilitarian: {
          verdict: 'mixed',
          netScore: 2,
          scoreLabel: '+2 Short-Term Joy',
          summary: 'Protects teammates’ feelings today, though built on shaky data.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Deception by Omission',
          summary: 'If every student hid inconvenient results, science fairs would stop measuring real discovery.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['compassion'],
          scoreLabel: 'Misplaced Loyalty',
          summary: 'Avoids awkwardness (deficiency of courage) rather than practicing steady honesty.',
        },
        trustDelta: -6,
        outcomeNarrative:
          'Your team places second, but during Q&A a judge asks about the missing trial—leaving the group flustered and uneasy.',
        realWorldConnection:
          'Selective reporting ("cherry-picking" data) is one of the biggest integrity challenges in real research labs.',
        toolData: {
          impactAudit: {
            helped: 'Avoids an awkward conversation before judging',
            harmed: 'Misleads judges and other competitors',
            longTerm: 'Teaches teammates to fear honest mistakes',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: false,
            promiseKept: false,
            note: 'Deceives judges to gain an unearned advantage.',
          },
          characterReflection: {
            habitBuilt: 'Avoiding uncomfortable truths',
            goldenMeanStatus: 'Deficiency of courage and honesty',
            institutionalCulture: 'Trophy-chasing over curiosity',
          },
        },
      },
    ],
  },
];

export const MAIN_DILEMMAS: Dilemma[] = [
  {
    id: 'case_1_autonomous_fleet',
    index: 0,
    category: 'tech',
    categoryLabel: 'Tech Ethics · Case 1 of 6',
    title: 'Autonomous Fleet Priority',
    subtitle: 'Should Smart Traffic Favor Speed for Many or Equal Rules for All?',
    briefing:
      'Metro City is updating its autonomous-car routing software. One proposal lets the city grid temporarily divert single-rider cars onto slower, higher-wear side streets so crowded electric buses and ambulances save 12 minutes per trip—without telling individual drivers why their route changed.',
    stakeholders: ['40,000 Bus Commuters', 'Single-Rider Car Owners', 'City Transit Authority'],
    newConcepts: ['public_trust'],
    frameworkAgreement: 'clash',
    agreementSummary:
      'SHARP CLASH: Utilitarianism cheers the massive collective time savings, while Kantianism rejects secretly using solo drivers as tools without consent. Virtue Ethics favors a transparent opt-in compromise.',
    options: [
      {
        id: 'silent_priority',
        label: 'Option A',
        shortTitle: 'Silent Transit Priority',
        description:
          'Quietly reroute solo autonomous cars onto side streets to save 40,000 bus riders 12 minutes daily and speed up ambulances.',
        utilitarian: {
          verdict: 'favored',
          netScore: 26,
          scoreLabel: '+26 Net Well-Being',
          summary: 'Saves thousands of commuter hours and cuts ambulance delays across the entire city.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Secret Manipulation',
          summary: 'Deceives drivers and uses their time as a hidden tool without honest consent.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['honesty'],
          scoreLabel: 'Lacks Honesty',
          summary: 'Even a good civic goal weakens character when achieved through secrecy.',
        },
        trustDelta: -7,
        outcomeNarrative:
          'Bus times drop dramatically in week one—until a local journalist discovers the hidden rerouting code. Drivers feel tricked, sparking protests.',
        realWorldConnection:
          'Smart-city traffic algorithms face real backlash whenever routing rules operate as an unexplained "black box."',
        toolData: {
          impactAudit: {
            helped: '40,000 bus riders & emergency vehicles save 12 min/day',
            harmed: 'Solo drivers lose 6 min/day without knowing why',
            longTerm: 'High risk of public backlash once secrecy leaks',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: false,
            promiseKept: false,
            note: 'Hides steering rules from drivers who paid for neutral navigation.',
          },
          characterReflection: {
            habitBuilt: 'Paternalistic secrecy',
            goldenMeanStatus: 'Deficiency of transparency',
            institutionalCulture: 'Ends-justify-the-means governance',
          },
        },
      },
      {
        id: 'equal_neutral_grid',
        label: 'Option B',
        shortTitle: 'Strict Neutral Routing',
        description:
          'Treat every vehicle identically in the routing algorithm—never rerouting solo cars unless an ambulance siren is physically behind them.',
        utilitarian: {
          verdict: 'opposed',
          netScore: -10,
          scoreLabel: '-10 Net Well-Being',
          summary: 'Leaves 40,000 bus riders stuck in gridlock to preserve tiny conveniences for solo cars.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Equal Rules Kept',
          summary: 'Applies one transparent, universal rule to every road user with zero deception.',
        },
        virtue: {
          verdict: 'mixed',
          traits: ['justice'],
          scoreLabel: 'Fairness, Low Initiative',
          summary: 'Honest and equal, though slow to relieve daily hardship for transit commuters.',
        },
        trustDelta: 4,
        outcomeNarrative:
          'Drivers appreciate the clear, fair rulebook, though bus riders remain frustrated by crowded rush-hour bottlenecks.',
        realWorldConnection:
          'Net-neutrality and equal-access debates weigh strict uniform rules against priority lanes for public goods.',
        toolData: {
          impactAudit: {
            helped: 'Solo drivers keep predictable, equal travel times',
            harmed: 'Bus commuters continue losing hours each week',
            longTerm: 'Steady trust, slower shift toward public transit',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Every driver is treated under identical, openly published rules.',
          },
          characterReflection: {
            habitBuilt: 'Strict procedural fairness',
            goldenMeanStatus: 'Fair, though slightly rigid',
            institutionalCulture: 'Rule-bound municipal neutrality',
          },
        },
      },
      {
        id: 'transparent_civic_lane',
        label: 'Option C',
        shortTitle: 'Open Civic-Priority Charter',
        description:
          'Publish the bus-and-ambulance priority rule openly, hold a town vote, and give rerouted cars a small toll credit in return.',
        utilitarian: {
          verdict: 'favored',
          netScore: 19,
          scoreLabel: '+19 Net Well-Being',
          summary: 'Captures most of the transit speed-up while compensating inconvenienced drivers.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Consent & Universal Rule',
          summary: 'Openly agreed rules with fair reciprocity respect every citizen’s dignity.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['honesty', 'justice', 'compassion'],
          scoreLabel: 'Golden Mean Balance',
          summary: 'Combines honesty, civic fairness, and practical care for commuters.',
        },
        trustDelta: 10,
        outcomeNarrative:
          'After a lively town hall, 72% of residents approve the transparent charter. Ambulances arrive faster and drivers proudly see their civic toll credits.',
        realWorldConnection:
          'Cities like Stockholm and London found public trust rose sharply when congestion policies were paired with open data and clear transit benefits.',
        toolData: {
          impactAudit: {
            helped: '40,000 riders & ambulances move faster; drivers earn credits',
            harmed: 'Takes 2 months longer to launch due to public vote',
            longTerm: 'Strong, durable civic trust in smart-city tech',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Democratic consent turns rerouting into a shared civic agreement.',
          },
          characterReflection: {
            habitBuilt: 'Transparent civic stewardship',
            goldenMeanStatus: 'Golden Mean of justice and honesty',
            institutionalCulture: 'Collaborative, open-government tech',
          },
        },
      },
    ],
  },
  {
    id: 'case_2_scholarship_ai',
    index: 1,
    category: 'tech',
    categoryLabel: 'Tech Ethics · Case 2 of 6',
    title: 'The Scholarship Algorithm',
    subtitle: 'Algorithmic Bias, Student Privacy & Speed',
    briefing:
      'A regional foundation gets 12,000 student scholarship applications. Its new AI screener finishes reviews 10x faster and lets them fund 40 extra students with the saved admin budget—but an audit reveals it silently penalizes students from rural zip codes with fewer past winners.',
    stakeholders: ['12,000 Student Applicants', 'Rural High Schools', 'Foundation Donors'],
    newConcepts: ['algorithmic_bias'],
    frameworkAgreement: 'clash',
    agreementSummary:
      'CLASH: Launching now funds 40 extra scholarships (short-term Utilitarian gain), but Kantianism and Virtue Ethics reject an unfair, biased system that treats rural students unequally.',
    options: [
      {
        id: 'deploy_fast_ai',
        label: 'Option A',
        shortTitle: 'Deploy AI Now for +40 Awards',
        description:
          'Use the AI screener immediately to save staff costs and award 40 additional scholarships this semester, planning to patch the bias next year.',
        utilitarian: {
          verdict: 'mixed',
          netScore: 9,
          scoreLabel: '+9 Short-Term Gain',
          summary: 'Funds 40 more students right away, though unfairness harms rural applicants’ futures.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Violates Equal Dignity',
          summary: 'Judging students by zip-code history rather than merit cannot be a fair universal rule.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['justice'],
          scoreLabel: 'Compromises Justice',
          summary: 'Sacrifices fairness for convenience and speed.',
        },
        trustDelta: -9,
        outcomeNarrative:
          'Forty extra scholarships go out, but rural principals notice zero students from three counties advanced—triggering a painful public investigation.',
        realWorldConnection:
          'Hiring and admissions algorithms in the real world have been pulled after audits revealed hidden zip-code proxy bias.',
        toolData: {
          impactAudit: {
            helped: '40 additional urban/suburban students receive funding',
            harmed: 'Qualified rural students unfairly filtered out',
            longTerm: 'Damages foundation reputation and widens opportunity gaps',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: false,
            promiseKept: false,
            note: 'Breaks the promise of a fair, merit-based review.',
          },
          characterReflection: {
            habitBuilt: 'Efficiency over fairness',
            goldenMeanStatus: 'Deficiency of justice',
            institutionalCulture: 'Uncritical trust in automated scores',
          },
        },
      },
      {
        id: 'audit_and_hybrid',
        label: 'Option B',
        shortTitle: 'Pause AI & Run Audited Hybrid',
        description:
          'Remove zip-code features, pair AI sorting with human reviewers for every borderline case, and publish a plain-language fairness report (funding 15 extra awards instead of 40).',
        utilitarian: {
          verdict: 'favored',
          netScore: 20,
          scoreLabel: '+20 Balanced Impact',
          summary: 'Still adds 15 scholarships while ensuring deserving students from every town get a real chance.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Fairness & Transparency',
          summary: 'Respects every applicant as an individual rather than a statistical stereotype.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['justice', 'honesty', 'courage'],
          scoreLabel: 'Justice + Honesty',
          summary: 'Shows courage to pause a flashy tool until it truly serves everyone fairly.',
        },
        trustDelta: 9,
        outcomeNarrative:
          'The hybrid review takes three extra weeks, but students from every county—including first-generation rural scholars—win awards, and donors praise the honest audit.',
        realWorldConnection:
          'Real AI ethics teams use "human-in-the-loop" reviews and bias audits before deploying high-stakes decision software.',
        toolData: {
          impactAudit: {
            helped: 'Fair review for all 12,000 applicants + 15 new awards',
            harmed: '25 fewer extra awards than full automation',
            longTerm: 'Sets a trusted regional standard for fair AI',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Upholds equal consideration and honest disclosure.',
          },
          characterReflection: {
            habitBuilt: 'Conscientious fairness',
            goldenMeanStatus: 'Golden Mean between slow bureaucracy and reckless automation',
            institutionalCulture: 'Accountable innovation',
          },
        },
      },
    ],
  },
  {
    id: 'case_3_er_triage',
    index: 2,
    category: 'medical',
    categoryLabel: 'Medical Ethics · Case 3 of 6',
    title: 'Storm-Night ER Triage',
    subtitle: 'Limited ICU Beds: Maximizing Lives vs. Equal Queue',
    briefing:
      'A severe ice storm knocks out power across two counties. Your community hospital has only 1 remaining pediatric/adult ICU ventilator tonight. Two patients arrive minutes apart: Patient 1 (arrived first, age 78, complex condition, 40% recovery odds) and Patient 2 (arrived 4 minutes later, age 19, acute asthma crisis, 92% recovery odds).',
    stakeholders: ['Patient 1 & Family', 'Patient 2 & Family', 'Exhausted ER Doctors'],
    newConcepts: ['triage'],
    frameworkAgreement: 'clash',
    agreementSummary:
      'SHARP CLASH: Utilitarianism strongly favors Patient 2 (highest survival odds & life-years saved), while strict Kantian equal-worth warns against ranking one human life as "more valuable" than another.',
    options: [
      {
        id: 'triage_survival_odds',
        label: 'Option A',
        shortTitle: 'Prioritize Highest Recovery Odds',
        description:
          'Assign the ventilator to Patient 2 (92% recovery odds) while giving Patient 1 dedicated manual oxygen support and top priority for the next emergency transfer.',
        utilitarian: {
          verdict: 'favored',
          netScore: 22,
          scoreLabel: '+22 Lives & Years Saved',
          summary: 'Maximizes the statistical chance of saving a life and preserves decades of healthy years.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Unequal Life Valuation',
          summary: 'Struggles with Kant’s principle that every human being has equal, priceless dignity regardless of age.',
        },
        virtue: {
          verdict: 'mixed',
          traits: ['courage', 'compassion'],
          scoreLabel: 'Hard Clinical Courage',
          summary: 'Requires tragic courage; stays virtuous only when paired with deep compassion for Patient 1’s family.',
        },
        trustDelta: 3,
        outcomeNarrative:
          'Patient 2 stabilizes rapidly and recovers fully. Patient 1 is sustained by nurses until a helicopter transfer arrives two hours later, though the family grieves the tense wait.',
        realWorldConnection:
          'Real hospital disaster triage protocols use objective survivability scores while guaranteeing palliative and transfer care for every patient.',
        toolData: {
          impactAudit: {
            helped: 'Patient 2 has a 92% chance of full recovery',
            harmed: 'Patient 1 faces higher risk waiting for transfer',
            longTerm: 'Clear medical criteria help ER teams act decisively in crises',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: false,
            promiseKept: true,
            note: 'Transparent crisis rule, yet risks treating older patients as lower priority.',
          },
          characterReflection: {
            habitBuilt: 'Steady crisis discernment',
            goldenMeanStatus: 'Balanced between cold math and emotional paralysis',
            institutionalCulture: 'Evidence-guided emergency care',
          },
        },
      },
      {
        id: 'first_come_equal',
        label: 'Option B',
        shortTitle: 'Honor Strict First-Come Queue',
        description:
          'Assign the ventilator to Patient 1 who arrived first, treating both lives with strict procedural equality while rushing a backup unit for Patient 2.',
        utilitarian: {
          verdict: 'opposed',
          netScore: -14,
          scoreLabel: '-14 Survival Odds',
          summary: 'Risks losing both patients if the lower-odds case ties up the lone machine while Patient 2 deteriorates.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Equal Human Dignity',
          summary: 'Refuses to weigh one person’s worth against another’s; follows a neutral, unbiased arrival rule.',
        },
        virtue: {
          verdict: 'mixed',
          traits: ['justice'],
          scoreLabel: 'Procedural Justice',
          summary: 'Impartial and respectful, though doctors feel torn watching a highly treatable crisis worsen.',
        },
        trustDelta: 2,
        outcomeNarrative:
          'Patient 1 receives immediate ventilation. Doctors work feverishly with manual bag-mask support to keep Patient 2 alive until a neighboring clinic sends a spare machine.',
        realWorldConnection:
          'Some bioethicists advocate lottery or first-come systems specifically to protect elderly and disabled patients from bias.',
        toolData: {
          impactAudit: {
            helped: 'Patient 1 gets immediate care without age discrimination',
            harmed: 'Patient 2 faces critical delay despite 92% recovery odds',
            longTerm: 'Reassures seniors they will not be sidelined in emergencies',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Treats every human life as equally priceless.',
          },
          characterReflection: {
            habitBuilt: 'Impartial respect for elders',
            goldenMeanStatus: 'Strong justice, tested by urgent medical need',
            institutionalCulture: 'Strict non-discrimination',
          },
        },
      },
    ],
  },
  {
    id: 'case_4_unproven_cure',
    index: 3,
    category: 'medical',
    categoryLabel: 'Medical Ethics · Case 4 of 6',
    title: 'The Unproven Cure',
    subtitle: 'Fast Outbreak Data vs. Full Informed Consent',
    briefing:
      'A fast-moving winter virus is filling clinics. Researchers have a promising antiviral capsule that passed early safety checks but has not finished full side-effect trials. Giving it automatically to all clinic patients could cut hospitalizations by 40%—if you skip lengthy consent explanations that might scare half of patients away.',
    stakeholders: ['Clinic Patients', 'Medical Researchers', 'Regional Health Department'],
    newConcepts: ['informed_consent'],
    frameworkAgreement: 'clash',
    agreementSummary:
      'SHARP CLASH: Skipping detailed warnings might boost short-term uptake (crude Utilitarianism), but Kantian Informed Consent and Virtue Honesty strictly forbid treating patients as unknowing test subjects.',
    options: [
      {
        id: 'auto_dispense',
        label: 'Option A',
        shortTitle: 'Dispense Without Full Warning',
        description:
          'Include the experimental capsule in standard care packs with only a tiny fine-print note so more patients take it quickly.',
        utilitarian: {
          verdict: 'mixed',
          netScore: 8,
          scoreLabel: '+8 Short-Term Uptake',
          summary: 'Faster short-term drop in hospitalizations, but risks severe backlash if side effects appear.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Violates Informed Consent',
          summary: 'Uses patients as involuntary research subjects without honoring their right to decide about their own bodies.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['honesty', 'compassion'],
          scoreLabel: 'Dishonest Paternalism',
          summary: 'Fails honesty and treats families like children rather than partners in care.',
        },
        trustDelta: -12,
        outcomeNarrative:
          'Hospitalizations dip initially, but when 6% of patients experience unexpected dizziness and learn the drug was experimental, clinic trust plummets.',
        realWorldConnection:
          'Modern medical ethics codes (like the Belmont Report) were created specifically to ban secret or poorly explained medical experiments.',
        toolData: {
          impactAudit: {
            helped: 'Some patients recover faster in week one',
            harmed: 'Patients suffer unwarned side effects and lose autonomy',
            longTerm: 'Causes lasting fear of future vaccines and clinics',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: false,
            promiseKept: false,
            note: 'Directly violates informed consent and bodily autonomy.',
          },
          characterReflection: {
            habitBuilt: 'Secretive overreach',
            goldenMeanStatus: 'Deficiency of honesty',
            institutionalCulture: 'Erodes doctor-patient trust',
          },
        },
      },
      {
        id: 'plain_language_consent',
        label: 'Option B',
        shortTitle: 'Plain-Language Informed Consent',
        description:
          'Use a clear 1-page visual handout explaining both the promising benefits and unknown side effects, letting every patient freely opt in or decline.',
        utilitarian: {
          verdict: 'favored',
          netScore: 18,
          scoreLabel: '+18 Sustainable Health',
          summary: 'Fewer people take it on day one, but honest communication keeps families trusting public health all winter.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Autonomy Honored',
          summary: 'Treats every patient as a rational decision-maker with full dignity and consent.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['honesty', 'compassion', 'courage'],
          scoreLabel: 'Honesty + Compassion',
          summary: 'Builds trustworthy, caring medicine that respects families.',
        },
        trustDelta: 10,
        outcomeNarrative:
          'About 65% of patients freely opt in after reading the clear guide. When mild dizziness appears, patients already know what to expect and report it promptly.',
        realWorldConnection:
          'Hospitals use plain-language decision aids so patients and parents can make genuinely informed choices together with doctors.',
        toolData: {
          impactAudit: {
            helped: 'Patients make safe, informed choices; accurate side-effect tracking',
            harmed: 'Slightly slower initial rollout',
            longTerm: 'Strengthens public confidence in medical science',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Exemplifies Kantian respect for persons.',
          },
          characterReflection: {
            habitBuilt: 'Respectful candor',
            goldenMeanStatus: 'Golden Mean of honesty and care',
            institutionalCulture: 'Patient-centered medical ethics',
          },
        },
      },
    ],
  },
  {
    id: 'case_5_whistleblowing',
    index: 4,
    category: 'civic',
    categoryLabel: 'Civic Ethics · Case 5 of 6',
    title: 'The Quiet Water Report',
    subtitle: 'Whistleblowing: Workplace NDA vs. Family Safety',
    briefing:
      'As a junior water-quality analyst, you signed a strict non-disclosure agreement (NDA) promising never to share internal lab tests. Today you uncover elevated lead readings in pipes serving three elementary schools. Your supervisor orders you to "wait 6 months for a quiet re-test" to avoid panic and lawsuits.',
    stakeholders: ['1,200 Elementary Students', 'Water Utility Coworkers', 'Town Regulators'],
    newConcepts: ['whistleblowing'],
    frameworkAgreement: 'clash',
    agreementSummary:
      'DEEP DUTY CONFLICT: Utilitarianism and Virtue Courage urge protecting the children immediately, while Kantianism faces a clash between two duties—keeping an NDA promise vs. preventing hidden harm.',
    options: [
      {
        id: 'follow_nda_wait',
        label: 'Option A',
        shortTitle: 'Honor NDA & Wait 6 Months',
        description:
          'Keep your signed confidentiality promise, stay loyal to your supervisor, and wait for the quiet re-test.',
        utilitarian: {
          verdict: 'opposed',
          netScore: -30,
          scoreLabel: '-30 Severe Harm',
          summary: 'Exposes 1,200 children to months of preventable lead risk to protect one company’s reputation.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Complicit in Harm',
          summary: 'An NDA cannot override the higher universal duty not to deceive families about poisoned water.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['courage'],
          scoreLabel: 'Deficiency of Courage',
          summary: 'Choosing comfort and silence over protecting vulnerable kids falls short of courage and justice.',
        },
        trustDelta: -14,
        outcomeNarrative:
          'Four months later, a state inspector discovers the lead levels anyway. Families are devastated that the warning was delayed, and the utility collapses in scandal.',
        realWorldConnection:
          'History shows that covering up environmental hazards causes far worse human harm and institutional collapse than early disclosure.',
        toolData: {
          impactAudit: {
            helped: 'Supervisor avoids short-term embarrassment',
            harmed: '1,200 children drink unsafe water for months',
            longTerm: 'Catastrophic loss of trust in town water safety',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: false,
            promiseKept: true,
            note: 'Keeps a contract promise, but violates the far greater duty to protect human life.',
          },
          characterReflection: {
            habitBuilt: 'Passive obedience',
            goldenMeanStatus: 'Cowardice (deficiency of courage)',
            institutionalCulture: 'Cover-up culture',
          },
        },
      },
      {
        id: 'escalate_regulators',
        label: 'Option B',
        shortTitle: 'Report to State Health Board',
        description:
          'Break the NDA carefully by delivering verified lab data directly to the State Water Safety Board and school principals so filters go in immediately.',
        utilitarian: {
          verdict: 'favored',
          netScore: 28,
          scoreLabel: '+28 Children Protected',
          summary: 'Prevents long-term health damage for 1,200 students by triggering immediate filtered water.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Higher Duty to Safety',
          summary: 'A secrecy contract made to hide danger cannot be universalized; duty to warn innocent people comes first.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['courage', 'honesty', 'compassion'],
          scoreLabel: 'Courage + Honesty',
          summary: 'Embodies civic courage—acting responsibly through verified channels despite personal risk.',
        },
        trustDelta: 11,
        outcomeNarrative:
          'Within 48 hours, schools install certified lead filters and supply bottled water. Whistleblower protection laws shield your job, and parents thank you for speaking up.',
        realWorldConnection:
          'Real whistleblower laws exist specifically to protect public-interest reporters when workplace secrecy threatens public health.',
        toolData: {
          impactAudit: {
            helped: '1,200 students receive safe filtered water within 48 hours',
            harmed: 'Utility faces fines; short-term personal career stress',
            longTerm: 'Proves civic safeguards work when individuals speak up',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: false,
            note: 'Breaks an unjust NDA to uphold the universal duty to protect children.',
          },
          characterReflection: {
            habitBuilt: 'Principled civic courage',
            goldenMeanStatus: 'Golden Mean of courage (verified, calm, decisive)',
            institutionalCulture: 'Accountable public safety',
          },
        },
      },
    ],
  },
  {
    id: 'case_6_civic_budget',
    index: 5,
    category: 'civic',
    categoryLabel: 'Civic Ethics · Final Case 6 of 6',
    title: 'The Community Bridge Promise',
    subtitle: 'Public Budget, Broken Promises & Climate Safety',
    briefing:
      'Last year, the City Council solemnly promised voters it would renovate the beloved 100-year-old Riverside Library. Now, new engineering sensors warn that the town’s aging river levee has a 1-in-4 chance of failing in spring floods, threatening 4,000 homes. There is only enough budget for one project this year.',
    stakeholders: ['4,000 Riverside Families', 'Library Patrons & Youth', 'City Taxpayers'],
    newConcepts: [],
    frameworkAgreement: 'clash',
    agreementSummary:
      'CLASSIC DILEMMA: Utilitarianism prioritizes protecting 4,000 homes from flood disaster, Kantianism stresses honoring the council’s solemn public promise, and Virtue Ethics looks for an honest, creative civic resolution.',
    options: [
      {
        id: 'fund_floodwall',
        label: 'Option A',
        shortTitle: 'Redirect All Funds to Floodwall',
        description:
          'Break the library promise immediately and put 100% of the budget into reinforcing the levee before spring rains.',
        utilitarian: {
          verdict: 'favored',
          netScore: 25,
          scoreLabel: '+25 Disaster Prevented',
          summary: 'Protects 4,000 homes and prevents millions in flood damage and displacement.',
        },
        kantian: {
          verdict: 'opposed',
          scoreLabel: 'Public Promise Broken',
          summary: 'Unilaterally breaking a campaign pledge without voter consent weakens democratic duty.',
        },
        virtue: {
          verdict: 'mixed',
          traits: ['compassion'],
          scoreLabel: 'Protective, Yet Abrupt',
          summary: 'Shows practical care for safety, though breaking word abruptly hurts civic unity.',
        },
        trustDelta: 2,
        outcomeNarrative:
          'The reinforced levee holds strong during a heavy spring storm, saving thousands of homes—though library supporters feel blindsided by the abrupt cancellation.',
        realWorldConnection:
          'City councils constantly face trade-offs between visible community promises and urgent infrastructure maintenance.',
        toolData: {
          impactAudit: {
            helped: '4,000 homes protected from severe flooding',
            harmed: 'Library renovation canceled; voters feel unheard',
            longTerm: 'Safe town, slightly bruised faith in council pledges',
          },
          dutyChecklist: {
            universalLaw: false,
            respectsPersons: true,
            promiseKept: false,
            note: 'Saves lives, but breaks a formal voter commitment without consultation.',
          },
          characterReflection: {
            habitBuilt: 'Decisive crisis pragmatism',
            goldenMeanStatus: 'Protective, lacking collaborative grace',
            institutionalCulture: 'Top-down emergency budgeting',
          },
        },
      },
      {
        id: 'keep_library_promise',
        label: 'Option B',
        shortTitle: 'Keep the Library Promise',
        description:
          'Honor the solemn pledge to voters and renovate the library on schedule, applying for a state flood grant that might not arrive until next year.',
        utilitarian: {
          verdict: 'opposed',
          netScore: -22,
          scoreLabel: '-22 High Flood Risk',
          summary: 'Leaves 4,000 families exposed to a 25% flood risk for an entire storm season.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Voters’ Pledge Kept',
          summary: 'Strictly honors the explicit promise made to citizens at the ballot box.',
        },
        virtue: {
          verdict: 'opposed',
          traits: ['justice'],
          scoreLabel: 'Rigid Over-Commitment',
          summary: 'Sticking blindly to a promise when new danger appears lacks practical wisdom.',
        },
        trustDelta: -8,
        outcomeNarrative:
          'The renovated library looks wonderful, but an April storm floods three low-lying blocks—leaving residents angry that urgent safety warnings were deferred.',
        realWorldConnection:
          'Rigidly keeping outdated promises after conditions change can fail the deeper public duty of stewardship.',
        toolData: {
          impactAudit: {
            helped: 'Library patrons enjoy a newly restored building',
            harmed: 'Flooding damages hundreds of riverside homes',
            longTerm: 'Voters question leadership’s judgment in emergencies',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: false,
            promiseKept: true,
            note: 'Keeps the letter of the promise while risking preventable harm.',
          },
          characterReflection: {
            habitBuilt: 'Inflexible rule-keeping',
            goldenMeanStatus: 'Excess of rigidity',
            institutionalCulture: 'Politics over engineering evidence',
          },
        },
      },
      {
        id: 'emergency_town_amendment',
        label: 'Option C',
        shortTitle: 'Transparent Re-Vote & Phased Plan',
        description:
          'Publish the engineer’s flood report openly, ask voters to release the council from the 1-year timeline, fund the floodwall now, and legally lock in next year’s library renovation + mobile bookmobile.',
        utilitarian: {
          verdict: 'favored',
          netScore: 24,
          scoreLabel: '+24 Safety + Continuity',
          summary: 'Protects all 4,000 homes immediately while keeping youth reading programs alive via bookmobile.',
        },
        kantian: {
          verdict: 'favored',
          scoreLabel: 'Promise Amended by Consent',
          summary: 'Honors Kantian ethics: a promise may only be changed honestly with the consent of those to whom it was made.',
        },
        virtue: {
          verdict: 'favored',
          traits: ['honesty', 'courage', 'compassion', 'justice'],
          scoreLabel: 'Practical Wisdom (Phronesis)',
          summary: 'Demonstrates Aristotle’s highest virtue—adapting honestly with fairness and care.',
        },
        trustDelta: 12,
        outcomeNarrative:
          'Residents appreciate being treated like partners. They approve the floodwall priority overwhelmingly, the levee holds during spring rains, and the library restoration breaks ground the next year.',
        realWorldConnection:
          'Participatory budgeting and transparent contract amendments let real communities adapt to emergencies without breaking trust.',
        toolData: {
          impactAudit: {
            helped: '4,000 homes secured + bookmobile keeps library access open',
            harmed: 'Library building renovation delayed by 12 months',
            longTerm: 'Highest possible civic trust and community resilience',
          },
          dutyChecklist: {
            universalLaw: true,
            respectsPersons: true,
            promiseKept: true,
            note: 'Modifies the promise transparently with citizens’ direct consent.',
          },
          characterReflection: {
            habitBuilt: 'Practical wisdom and candor',
            goldenMeanStatus: 'Golden Mean of leadership',
            institutionalCulture: 'High-trust participatory democracy',
          },
        },
      },
    ],
  },
];
