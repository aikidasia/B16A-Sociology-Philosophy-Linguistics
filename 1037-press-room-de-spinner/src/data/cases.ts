import { CaseData, ConceptDef, ConceptId } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptDef> = {
  euphemism: {
    id: 'euphemism',
    title: 'Euphemism',
    tag: 'PR SPIN TOOL',
    plainDefinition:
      'A polite, soft, or fancy-sounding phrase used to disguise harsh, unpopular, or embarrassing news.',
    exampleSpin: '"Strategic workforce rightsizing"',
    exampleFact: '"Laying off 180 employees"',
    whyItMatters:
      'Translating euphemisms into everyday words helps readers understand what actually happened.',
  },
  hard_metric: {
    id: 'hard_metric',
    title: 'Hard Metric vs. Vague Spin',
    tag: 'FACT-CHECKING',
    plainDefinition:
      'A Hard Metric is a specific number, date, or verifiable fact you can check. Vague Spin uses upbeat buzzwords with no proof.',
    exampleSpin: '"World-class innovation momentum"',
    exampleFact: '"Operating costs rose 14% since March"',
    whyItMatters:
      'Fair reporting leads with checkable facts and leaves empty slogans on the cutting-room floor.',
  },
  passive_voice: {
    id: 'passive_voice',
    title: 'Passive Voice (Hiding Who Acted)',
    tag: 'LANGUAGE TRICK',
    plainDefinition:
      'Writing a sentence so the action happens "by itself" without naming the person or organization responsible.',
    exampleSpin: '"Service delays were experienced by commuters"',
    exampleFact: '"MetroLoop delayed 42% of morning trains"',
    whyItMatters:
      'Asking "Who did this?" reveals accountability that PR writers often try to blur.',
  },
  shrinkflation: {
    id: 'shrinkflation',
    title: 'Shrinkflation Framing',
    tag: 'CONSUMER LITERACY',
    plainDefinition:
      'Making a product package smaller while keeping the price the same—then calling it a "handy new size" in a press release.',
    exampleSpin: '"Streamlined pocket-friendly portion harmony"',
    exampleFact: '"25% fewer chips for the same $4.50 price"',
    whyItMatters:
      'Checking unit weight and price reveals hidden cost increases that catchy packaging hides.',
  },
  source_check: {
    id: 'source_check',
    title: 'Cross-Checking Primary Sources',
    tag: 'NEWSROOM TOOL',
    plainDefinition:
      'Comparing a press release against independent records—like nutrition labels, public filings, or budget tables.',
    exampleSpin: '"Minor adjustment to package specs"',
    exampleFact: 'Label Archive: Net weight dropped from 12 oz to 9 oz',
    whyItMatters:
      'A press release is only one side of the story. Real copy editors verify claims against primary documents.',
  },
  greenwashing: {
    id: 'greenwashing',
    title: 'Greenwashing',
    tag: 'PR SPIN TOOL',
    plainDefinition:
      'Using nature words and eco-friendly imagery to make a company look greener than its actual environmental record.',
    exampleSpin: '"Nature-inspired carbon harmony initiative"',
    exampleFact: '"Only 6% of power came from solar; coal rose 9%"',
    whyItMatters:
      'Look past green buzzwords and check measurable percentages and official emissions reports.',
  },
  cherry_picking: {
    id: 'cherry_picking',
    title: 'Cherry-Picking & Framing',
    tag: 'DATA LITERACY',
    plainDefinition:
      'Spotlighting one small positive number while hiding a much larger cut or negative impact in the fine print.',
    exampleSpin: '"100% increase in digital tablet licenses!"',
    exampleFact: '"Cut $420,000 from school libraries and art classes"',
    whyItMatters:
      'Percentages without totals can mislead readers. Always compare the full budget side by side.',
  },
};

export const CASES: CaseData[] = [
  {
    id: 'case-1-cloudsprout',
    caseNumber: 1,
    beat: 'TECH STARTUP',
    company: 'CloudSprout Technologies',
    companyTagline: 'PRESS OFFICE • SILICON HARBOR',
    releaseDate: 'OCT 14 • FOR IMMEDIATE RELEASE',
    prHeadline: 'CloudSprout Unveils Agile Future-Ready Restructuring',
    plainHeadline: 'CloudSprout Lays Off 180 Staff and Cancels Free App Tier',
    deadlineSeconds: 180,
    isTutorial: true,
    introConcepts: ['euphemism'],
    vanceIntro:
      'Welcome to the copy desk, rookie! CloudSprout just sent over a shiny press release. Tap the first glowing phrase to fire up the De-Spinner Lens.',
    vanceMidHint:
      'Nice translation! Now finish decoding the glowing spin phrases, then sort the claims on your Clipboard into Hard Metrics vs. Vague Spin.',
    vanceReady:
      'Sharp copy! Every euphemism is decoded and your facts are sorted. Slam that red APPROVED stamp to send it to print!',
    paragraphs: [
      [
        {
          type: 'text',
          text: 'To accelerate our next chapter of synergy, CloudSprout is launching a ',
        },
        { type: 'spin', spinId: 'c1-s1' },
        {
          type: 'text',
          text: ' affecting 180 full-time employees across engineering and customer support effective Friday.',
        },
      ],
      [
        {
          type: 'text',
          text: 'In addition, our beloved Starter App will undergo a ',
        },
        { type: 'spin', spinId: 'c1-s2' },
        {
          type: 'text',
          text: ' on November 1, moving all 45,000 student users onto the $12/month Pro Plan. Leadership remains committed to ',
        },
        { type: 'spin', spinId: 'c1-s3' },
        {
          type: 'text',
          text: ' as quarterly operating costs climbed 14% this year.',
        },
      ],
    ],
    spinPhrases: [
      {
        id: 'c1-s1',
        original: 'strategic workforce rightsizing',
        plainTruth: 'laying off 180 workers',
        conceptId: 'euphemism',
        choices: [
          {
            id: 'a',
            text: 'laying off 180 workers',
            isCorrect: true,
            feedback:
              'Spot on! "Workforce rightsizing" is classic corporate spin for layoffs.',
          },
          {
            id: 'b',
            text: 'rebalancing team synergy for growth',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Careful—that is still vague PR spin! Pick the plain-English reality.',
          },
          {
            id: 'c',
            text: 'shutting down the entire company forever',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Too far! Good reporting is accurate and fair—they are cutting 180 jobs, not closing completely.',
          },
        ],
      },
      {
        id: 'c1-s2',
        original: 'planned legacy sunsetting',
        plainTruth: 'canceling the free app',
        choices: [
          {
            id: 'a',
            text: 'upgrading the app with sunset themes',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              '"Sunsetting" has nothing to do with visual themes—it means shutting a product down.',
          },
          {
            id: 'b',
            text: 'canceling the free app',
            isCorrect: true,
            feedback:
              'Bingo! "Legacy sunsetting" means discontinuing a product or service.',
          },
          {
            id: 'c',
            text: 'banning students from using computers',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Stick strictly to what the facts support—they are ending the free plan, not banning computers.',
          },
        ],
      },
      {
        id: 'c1-s3',
        original: 'unlocking stakeholder value',
        plainTruth: 'boosting investor profits',
        choices: [
          {
            id: 'a',
            text: 'giving free rewards to every customer',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Customers are actually paying more here—look at who benefits financially.',
          },
          {
            id: 'b',
            text: 'secretly hoarding gold in a vault',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Keep it grounded! Fair editors avoid wild guesses and stick to plain meaning.',
          },
          {
            id: 'c',
            text: 'boosting investor profits',
            isCorrect: true,
            feedback:
              'Exactly right! "Unlocking stakeholder value" usually means raising profit margins for shareholders.',
          },
        ],
      },
    ],
    claims: [
      {
        id: 'c1-cl1',
        text: '180 full-time employees lose jobs on Friday',
        category: 'fact',
        explanation: 'Specific headcount and date—a verifiable Hard Metric.',
      },
      {
        id: 'c1-cl2',
        text: 'Accelerating our next chapter of synergy',
        category: 'spin',
        explanation: 'Upbeat buzzwords with no measurable proof—pure Vague Spin.',
      },
      {
        id: 'c1-cl3',
        text: '45,000 student users moved to $12/month plan',
        category: 'fact',
        explanation: 'Concrete user count and price—a verifiable Hard Metric.',
      },
    ],
    takeaway:
      'Corporate layoff memos often replace blunt words like "firing" or "canceling" with upbeat words like "rightsizing" and "sunsetting."',
  },
  {
    id: 'case-2-metroloop',
    caseNumber: 2,
    beat: 'CITY TRANSIT',
    company: 'MetroLoop Transit Authority',
    companyTagline: 'PUBLIC AFFAIRS • DOWNTOWN',
    releaseDate: 'OCT 15 • SERVICE BULLETIN',
    prHeadline: 'MetroLoop Announces Rider-Centric Network Recalibration',
    plainHeadline: 'MetroLoop Cuts Night Trains and Raises Bus Fares by 50 Cents',
    deadlineSeconds: 160,
    introConcepts: ['passive_voice'],
    vanceIntro:
      'Case 2 just hit the wire! Watch out for Passive Voice—when an agency hides who caused a problem. Decode the spin and sort the claims.',
    vanceMidHint:
      'Keep digging! Ask "Who actually made this decision?" whenever a sentence sounds like delays happened by magic.',
    vanceReady:
      'Clear, fair, and accountability-first! Stamp this transit report APPROVED before deadline.',
    paragraphs: [
      [
        {
          type: 'text',
          text: 'During October, ',
        },
        { type: 'spin', spinId: 'c2-s1' },
        {
          type: 'text',
          text: ' on the Blue Line as 38% of morning trains arrived more than 12 minutes late. Starting Monday, MetroLoop will begin a ',
        },
        { type: 'spin', spinId: 'c2-s2' },
        {
          type: 'text',
          text: ' that eliminates all rail service after 10:00 PM.',
        },
      ],
      [
        {
          type: 'text',
          text: 'To keep our world-class transit vision vibrant, riders will also see a ',
        },
        { type: 'spin', spinId: 'c2-s3' },
        {
          type: 'text',
          text: ' raising single-ride bus tickets from $2.00 to $2.50.',
        },
      ],
    ],
    spinPhrases: [
      {
        id: 'c2-s1',
        original: 'schedule variance was experienced',
        plainTruth: 'MetroLoop delayed morning trains',
        conceptId: 'passive_voice',
        choices: [
          {
            id: 'a',
            text: 'MetroLoop delayed morning trains',
            isCorrect: true,
            feedback:
              'Great catch! Active voice names who is responsible instead of letting delays "just happen."',
          },
          {
            id: 'b',
            text: 'flexible arrival windows occurred naturally',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Still passive and euphemistic! Name the transit agency and the actual delays.',
          },
          {
            id: 'c',
            text: 'train drivers refused to work all month',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'There is no evidence of a strike—stick strictly to the documented delays.',
          },
        ],
      },
      {
        id: 'c2-s2',
        original: 'temporary network recalibration',
        plainTruth: 'cutting late-night train service',
        choices: [
          {
            id: 'a',
            text: 'tuning the tracks for faster speeds',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Look at the rest of the sentence: they are eliminating all rail service after 10 PM.',
          },
          {
            id: 'b',
            text: 'cutting late-night train service',
            isCorrect: true,
            feedback:
              'Clean translation! "Recalibration" softens a concrete service cut.',
          },
          {
            id: 'c',
            text: 'closing every bus and train permanently',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Only rail service after 10:00 PM is being cut—keep the facts exact.',
          },
        ],
      },
      {
        id: 'c2-s3',
        original: 'modest fare alignment',
        plainTruth: 'a 50-cent ticket price hike',
        choices: [
          {
            id: 'a',
            text: 'a 50-cent ticket price hike',
            isCorrect: true,
            feedback:
              'Yes! "Fare alignment" is a polite disguise for raising ticket prices.',
          },
          {
            id: 'b',
            text: 'harmonizing rider contribution tiers',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'That sounds straight out of a PR handbook! Say "price hike" plainly.',
          },
          {
            id: 'c',
            text: 'tripling the cost of every ride',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Going from $2.00 to $2.50 is a 25% (50-cent) increase, not triple.',
          },
        ],
      },
    ],
    claims: [
      {
        id: 'c2-cl1',
        text: '38% of morning trains arrived 12+ minutes late',
        category: 'fact',
        explanation: 'Exact percentage and delay threshold—verifiable Hard Metric.',
      },
      {
        id: 'c2-cl2',
        text: 'Keeping our world-class transit vision vibrant',
        category: 'spin',
        explanation: 'Feel-good slogan with zero testable details—Vague Spin.',
      },
      {
        id: 'c2-cl3',
        text: 'Single-ride bus tickets rise from $2.00 to $2.50',
        category: 'fact',
        explanation: 'Specific before-and-after prices—verifiable Hard Metric.',
      },
      {
        id: 'c2-cl4',
        text: 'Rider-centric excellence for every journey',
        category: 'spin',
        explanation: 'Marketing fluff that cannot be measured—Vague Spin.',
      },
    ],
    takeaway:
      'Passive phrases like "delays were experienced" hide who made the mistake. Good journalists rewrite them in active voice.',
  },
  {
    id: 'case-3-crunchbite',
    caseNumber: 3,
    beat: 'CONSUMER GOODS',
    company: 'CrunchBite Snacks Co.',
    companyTagline: 'BRAND STUDIO • CHICAGO',
    releaseDate: 'OCT 16 • PRODUCT NEWS',
    prHeadline: 'CrunchBite Celebrates Sleek New Pocket-Friendly Chip Bags',
    plainHeadline: 'CrunchBite Shrinks Chip Bags by 25% While Keeping $4.50 Price',
    deadlineSeconds: 165,
    introConcepts: ['shrinkflation', 'source_check'],
    vanceIntro:
      'Time to level up your toolkit! CrunchBite says their new bag is "portion harmony"—use the CHECK SOURCE drawer to inspect the real nutrition label!',
    vanceMidHint:
      'Check the Label Archive on your Clipboard whenever a company hides exact numbers.',
    vanceReady:
      'Consumers deserve to know what they are paying for. Slam that APPROVED stamp!',
    sourceDoc: {
      title: 'Consumer Label Archive — CrunchBite Sea Salt',
      sourceLabel: 'PRIMARY SOURCE • STORE SHELF AUDIT',
      date: 'Verified Oct 16',
      highlights: [
        'OLD BAG (Sept): Net Weight 12 oz — Retail Price $4.50 ($0.38/oz)',
        'NEW BAG (Oct): Net Weight 9 oz — Retail Price $4.50 ($0.50/oz)',
        'Same outer bag height; 31% higher price per ounce.',
      ],
      summaryNote:
        'Package weight dropped by 3 ounces (25% less food) with zero price reduction.',
    },
    paragraphs: [
      [
        {
          type: 'text',
          text: 'Listening closely to modern snackers, CrunchBite is proud to introduce ',
        },
        { type: 'spin', spinId: 'c3-s1' },
        {
          type: 'text',
          text: ' across our flagship Sea Salt Potato Chips line this month.',
        },
      ],
      [
        {
          type: 'text',
          text: 'Thanks to ',
        },
        { type: 'spin', spinId: 'c3-s2' },
        {
          type: 'text',
          text: ', shoppers can enjoy the exact same shelf price of $4.50 while our crispier bag delivers ',
        },
        { type: 'spin', spinId: 'c3-s3' },
        {
          type: 'text',
          text: ' for busy families on the go.',
        },
      ],
    ],
    spinPhrases: [
      {
        id: 'c3-s1',
        original: 'streamlined portion harmony',
        plainTruth: 'putting 25% fewer chips in the bag',
        conceptId: 'shrinkflation',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'putting 25% fewer chips in the bag',
            isCorrect: true,
            feedback:
              'Nailed it! Cross-checking the label proved the bag shrank from 12 oz to 9 oz.',
          },
          {
            id: 'b',
            text: 'curating balanced snack ergonomics',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'That is still PR fluff—check the Label Archive for what actually changed.',
          },
          {
            id: 'c',
            text: 'selling completely empty bags of air',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'There are still 9 ounces of chips inside—stick to the exact 25% cut.',
          },
        ],
      },
      {
        id: 'c3-s2',
        original: 'ingredient cost optimization',
        plainTruth: 'cutting food quantity to keep profits up',
        choices: [
          {
            id: 'a',
            text: 'adding expensive gourmet potatoes',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              '"Cost optimization" means spending less to make each bag, not more.',
          },
          {
            id: 'b',
            text: 'cutting food quantity to keep profits up',
            isCorrect: true,
            feedback:
              'Right on target! Less product at the same price raises the company’s margin.',
          },
          {
            id: 'c',
            text: 'replacing potatoes with cardboard',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Whoa, no wild claims without proof! Stick to the verified weight cut.',
          },
        ],
      },
      {
        id: 'c3-s3',
        original: 'unchanged everyday affordability',
        plainTruth: 'a hidden 31% price hike per ounce',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'a hidden 31% price hike per ounce',
            isCorrect: true,
            feedback:
              'Sharp math! Same $4.50 price for 9 oz instead of 12 oz costs 31% more per ounce.',
          },
          {
            id: 'b',
            text: 'budget-friendly family value',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Paying the same for 25% less food is not more affordable—check the unit price!',
          },
          {
            id: 'c',
            text: 'raising the bag price to $9.00',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'The sticker price stayed $4.50—the hike is in the price per ounce.',
          },
        ],
      },
    ],
    claims: [
      {
        id: 'c3-cl1',
        text: 'Net weight fell from 12 oz to 9 oz (Label Archive)',
        category: 'fact',
        explanation: 'Directly verified on the nutrition label—a Hard Metric.',
        requiresSourceCheck: true,
      },
      {
        id: 'c3-cl2',
        text: 'Listening closely to modern snackers',
        category: 'spin',
        explanation: 'Warm PR storytelling with no verifiable evidence—Vague Spin.',
      },
      {
        id: 'c3-cl3',
        text: 'Retail shelf price remains $4.50 per bag',
        category: 'fact',
        explanation: 'Checkable retail price—a Hard Metric.',
      },
      {
        id: 'c3-cl4',
        text: 'Sleek new pocket-friendly enjoyment',
        category: 'spin',
        explanation: 'Positive framing designed to distract from a smaller bag—Vague Spin.',
      },
    ],
    takeaway:
      'Shrinkflation hides price hikes behind "new convenient sizes." Always compare unit price (cost per ounce or gram).',
  },
  {
    id: 'case-4-sungrid',
    caseNumber: 4,
    beat: 'ENERGY & CLIMATE',
    company: 'SunGrid Energy Corp.',
    companyTagline: 'SUSTAINABILITY DESK • HOUSTON',
    releaseDate: 'OCT 17 • ANNUAL REPORT',
    prHeadline: 'SunGrid Pioneers Bold Eco-Forward Transition Synergy',
    plainHeadline: 'SunGrid Emissions Rose 9% While Only 6% of Power Was Solar',
    deadlineSeconds: 165,
    introConcepts: ['greenwashing'],
    vanceIntro:
      'SunGrid’s release is covered in leafy buzzwords! Open the Public Emissions Filing in CHECK SOURCE to test their green claims against real data.',
    vanceMidHint:
      'Watch for Greenwashing—compare their eco-slogans to the verified megawatt numbers in the filing.',
    vanceReady:
      'You cut right through the greenwashing! Stamp this report APPROVED.',
    sourceDoc: {
      title: 'State Energy Commission — Annual Emissions Filing',
      sourceLabel: 'PRIMARY SOURCE • PUBLIC RECORD #4408',
      date: 'Filed Oct 10',
      highlights: [
        'Total Electricity Mix: 81% Coal & Gas, 13% Nuclear, 6% Solar/Wind',
        'Year-over-Year Carbon Emissions: UP +9.2% (two new gas plants opened)',
        'Advertising Spend on "Green Future" Ads: $18 million vs. $4 million on solar panels',
      ],
      summaryNote:
        'Company spent 4.5× more on eco-themed advertising than on building solar capacity.',
    },
    paragraphs: [
      [
        {
          type: 'text',
          text: 'SunGrid is proud to champion an ',
        },
        { type: 'spin', spinId: 'c4-s1' },
        {
          type: 'text',
          text: ' with $18 million dedicated to sharing our green vision across billboards and broadcasts.',
        },
      ],
      [
        {
          type: 'text',
          text: 'While our grid continues ',
        },
        { type: 'spin', spinId: 'c4-s2' },
        {
          type: 'text',
          text: ' at two newly constructed thermal stations, we achieved ',
        },
        { type: 'spin', spinId: 'c4-s3' },
        {
          type: 'text',
          text: ' as solar reached 6% of total generation, proving our ',
        },
        { type: 'spin', spinId: 'c4-s4' },
        {
          type: 'text',
          text: ' for generations to come.',
        },
      ],
    ],
    spinPhrases: [
      {
        id: 'c4-s1',
        original: 'eco-forward awareness investment',
        plainTruth: 'spending $18M on green-themed ads',
        conceptId: 'greenwashing',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'spending $18M on green-themed ads',
            isCorrect: true,
            feedback:
              'Spot on! Spending millions on ads about being green is not the same as building clean energy.',
          },
          {
            id: 'b',
            text: 'building $18M worth of solar farms',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Check the filing! Only $4M went to solar panels—the $18M was for advertising.',
          },
          {
            id: 'c',
            text: 'illegally bribing weather reporters',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Stick to the public filing—there is no evidence of bribery, only heavy ad spending.',
          },
        ],
      },
      {
        id: 'c4-s2',
        original: 'reliable legacy fuel stewardship',
        plainTruth: 'burning more coal and natural gas',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'preserving historic museum engines',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              '"Legacy fuel" is a euphemism for fossil fuels (coal and natural gas).',
          },
          {
            id: 'b',
            text: 'burning more coal and natural gas',
            isCorrect: true,
            feedback:
              'Clear as day! The filing shows 81% fossil fuels and two new gas plants.',
          },
          {
            id: 'c',
            text: 'turning off all power to the city',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'No power shutoff occurred—they expanded fossil-fuel power generation.',
          },
        ],
      },
      {
        id: 'c4-s3',
        original: 'milestone renewable momentum',
        plainTruth: 'only 6% solar while emissions rose 9%',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'only 6% solar while emissions rose 9%',
            isCorrect: true,
            feedback:
              'Great context! Pairing the 6% solar share with the 9.2% emissions rise gives the full picture.',
          },
          {
            id: 'b',
            text: 'leading the planet in clean wind power',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'That repeats the company’s greenwashing without the real numbers.',
          },
          {
            id: 'c',
            text: 'zero renewable energy of any kind',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Be precise: solar/wind is 6% of their mix, not zero.',
          },
        ],
      },
      {
        id: 'c4-s4',
        original: 'planet-positive harmony',
        plainTruth: 'unverified eco-marketing slogan',
        choices: [
          {
            id: 'a',
            text: 'certified zero-carbon electricity',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Emissions actually went up 9.2%—this phrase has no measurable backing.',
          },
          {
            id: 'b',
            text: 'unverified eco-marketing slogan',
            isCorrect: true,
            feedback:
              'Exactly! Calling it out as an unverified slogan keeps your reporting honest.',
          },
          {
            id: 'c',
            text: 'a secret plan to melt glaciers',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Keep your tone professional and factual—never invent cartoon motives.',
          },
        ],
      },
    ],
    claims: [
      {
        id: 'c4-cl1',
        text: 'Carbon emissions increased 9.2% year-over-year',
        category: 'fact',
        explanation: 'Measured in the State Energy Commission filing—Hard Metric.',
        requiresSourceCheck: true,
      },
      {
        id: 'c4-cl2',
        text: 'Bold eco-forward transition synergy',
        category: 'spin',
        explanation: 'Classic greenwashing buzzwords with no proof—Vague Spin.',
      },
      {
        id: 'c4-cl3',
        text: 'Company spent $18M on green ads vs. $4M on solar',
        category: 'fact',
        explanation: 'Verifiable dollar figures from the public filing—Hard Metric.',
        requiresSourceCheck: true,
      },
      {
        id: 'c4-cl4',
        text: 'Championing nature for generations to come',
        category: 'spin',
        explanation: 'Emotional slogan unsupported by the emissions data—Vague Spin.',
      },
    ],
    takeaway:
      'Greenwashing dresses up rising pollution in leafy words. Always compare eco-claims against actual percentages and spending.',
  },
  {
    id: 'case-5-oakridge',
    caseNumber: 5,
    beat: 'EDUCATION & BUDGET',
    company: 'Oakridge Unified School District',
    companyTagline: 'OFFICE OF COMMUNICATIONS • OAKRIDGE',
    releaseDate: 'OCT 18 • BUDGET BRIEFING',
    prHeadline: 'Oakridge Doubles Digital Learning Licenses in Bold Tech Leap!',
    plainHeadline: 'Oakridge Cuts $420K From Libraries & Arts to Fund $18K Tablet App',
    deadlineSeconds: 170,
    introConcepts: ['cherry_picking'],
    vanceIntro:
      'Final deadline of the shift! This district memo shouts "100% increase!"—check the Line-Item Budget Sheet in CHECK SOURCE to spot Cherry-Picking.',
    vanceMidHint:
      'Always compare small percentage gains against the actual dollar totals in the budget!',
    vanceReady:
      'Front-page material! You’ve got the instincts of a seasoned investigative editor. Slam APPROVED!',
    sourceDoc: {
      title: 'Oakridge District — FY26 Line-Item Budget Summary',
      sourceLabel: 'PRIMARY SOURCE • PUBLIC BOARD PACKET',
      date: 'Approved Oct 17',
      highlights: [
        'Digital Quiz App Licenses: $9,000 → $18,000 (+100% increase, +$9,000)',
        'School Library Books & Librarians: $380,000 → $140,000 (-$240,000 cut)',
        'Elementary Music & Art Programs: $260,000 → $80,000 (-$180,000 cut)',
        'Net Student Program Impact: -$411,000 overall reduction',
      ],
      summaryNote:
        'The highlighted "100% increase" is $9,000, while libraries and arts lost $420,000 combined.',
    },
    paragraphs: [
      [
        {
          type: 'text',
          text: 'Oakridge is thrilled to announce a ',
        },
        { type: 'spin', spinId: 'c5-s1' },
        {
          type: 'text',
          text: ' as we expand our digital quiz app budget from $9,000 to $18,000 this fall.',
        },
      ],
      [
        {
          type: 'text',
          text: 'To support this future-focused vision, the board approved a ',
        },
        { type: 'spin', spinId: 'c5-s2' },
        {
          type: 'text',
          text: ' alongside ',
        },
        { type: 'spin', spinId: 'c5-s3' },
        {
          type: 'text',
          text: ' across all four elementary campuses, ensuring ',
        },
        { type: 'spin', spinId: 'c5-s4' },
        {
          type: 'text',
          text: ' for every Oakridge household.',
        },
      ],
    ],
    spinPhrases: [
      {
        id: 'c5-s1',
        original: 'historic 100% tech funding surge',
        plainTruth: 'a $9,000 quiz-app increase',
        conceptId: 'cherry_picking',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'a $9,000 quiz-app increase',
            isCorrect: true,
            feedback:
              'Brilliant! "100% surge" sounds huge until you see it is only $9,000 next to $420,000 in cuts.',
          },
          {
            id: 'b',
            text: 'doubling the entire school district budget',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'That is the exact misconception the cherry-picked percentage wants readers to make!',
          },
          {
            id: 'c',
            text: 'buying every student a brand-new laptop',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Check the budget sheet—it only covers quiz app software licenses, not laptops.',
          },
        ],
      },
      {
        id: 'c5-s2',
        original: 'dynamic resource reallocation',
        plainTruth: 'cutting $240,000 from school libraries',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'moving books onto shinier shelves',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              '"Resource reallocation" here hides a $240,000 library cut—check the board packet.',
          },
          {
            id: 'b',
            text: 'cutting $240,000 from school libraries',
            isCorrect: true,
            feedback:
              'Exact and fair! Naming the real dollar cut gives parents the facts they need.',
          },
          {
            id: 'c',
            text: 'demolishing all four school buildings',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Stay accurate—library funding was cut by $240,000, not the buildings themselves.',
          },
        ],
      },
      {
        id: 'c5-s3',
        original: 'creative enrichment consolidation',
        plainTruth: 'slashing $180,000 from music and art',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'slashing $180,000 from music and art',
            isCorrect: true,
            feedback:
              'Right on the money! "Consolidation" often disguises deep program cuts.',
          },
          {
            id: 'b',
            text: 'combining art and music into mega-festivals',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Look at the line item: music and art dropped from $260,000 down to $80,000.',
          },
          {
            id: 'c',
            text: 'canceling math and science classes too',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'The budget sheet only documents cuts to libraries, music, and art.',
          },
        ],
      },
      {
        id: 'c5-s4',
        original: 'modern fiscal stewardship',
        plainTruth: 'an overall $411,000 student program cut',
        requiresSourceCheck: true,
        choices: [
          {
            id: 'a',
            text: 'more funding for every single classroom',
            isCorrect: false,
            trapType: 'still_spin',
            feedback:
              'Add up the budget lines: +$9K minus $420K is a net cut of $411,000.',
          },
          {
            id: 'b',
            text: 'an overall $411,000 student program cut',
            isCorrect: true,
            feedback:
              'Masterful copy editing! Putting the net total in plain view defeats cherry-picking.',
          },
          {
            id: 'c',
            text: 'the district going completely bankrupt',
            isCorrect: false,
            trapType: 'exaggerated',
            feedback:
              'Report the verified -$411,000 net cut without speculating about bankruptcy.',
          },
        ],
      },
    ],
    claims: [
      {
        id: 'c5-cl1',
        text: 'Library funding dropped $240,000; arts dropped $180,000',
        category: 'fact',
        explanation: 'Line-item figures from the public board packet—Hard Metric.',
        requiresSourceCheck: true,
      },
      {
        id: 'c5-cl2',
        text: 'Future-focused vision for every household',
        category: 'spin',
        explanation: 'Upbeat political framing with no concrete proof—Vague Spin.',
      },
      {
        id: 'c5-cl3',
        text: 'Quiz app license spending rose from $9,000 to $18,000',
        category: 'fact',
        explanation: 'True dollar figures—a Hard Metric (even if cherry-picked in the headline!).',
      },
      {
        id: 'c5-cl4',
        text: 'Bold leap into modern excellence',
        category: 'spin',
        explanation: 'Vague praise used to distract from major cuts—Vague Spin.',
      },
    ],
    takeaway:
      'A dramatic percentage ("100% increase!") can hide tiny dollar amounts while burying massive cuts. Always ask: "100% of how much?"',
  },
];
