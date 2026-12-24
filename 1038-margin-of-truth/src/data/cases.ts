import type { PollCase } from '../types';

export const POLL_CASES: PollCase[] = [
  {
    id: 'case_1_mayor_tie',
    caseNumber: 1,
    category: 'ELECTION POLL',
    title: 'Metro City Mayoral Race',
    outlet: 'CivicPulse Metro Desk',
    hypedHeadline: 'LIN SURGES AHEAD IN MAYORAL RACE!',
    sampleSize: 800,
    moe: 3.5,
    populationLabel: 'Likely Voters',
    options: [
      { id: 'lin', label: 'Maya Lin', partyOrTag: 'Civic Coalition', percent: 49, color: '#38bdf8' },
      { id: 'brooks', label: 'Devon Brooks', partyOrTag: 'Metro Forward', percent: 47, color: '#f59e0b' },
    ],
    isStatisticalTie: true,
    requiresSmallSampleFlag: false,
    requiresBiasHighlight: false,
    requiredBiasCount: 0,
    introConcepts: ['margin_of_error', 'overlap_tie'],
    tutorialMode: true,
    analystBrief:
      'Maya Lin shows 49% and Devon Brooks shows 47% in a poll of 800 likely voters (±3.5% MOE). Turn on the Truth Bars (±MOE) to check if their ranges overlap!',
    successNote:
      'Great catch! Because 45.5%–52.5% and 43.5%–50.5% overlap heavily, calling a 2-point gap a "SURGE" misleads viewers.',
    breakdownSummary:
      'Maya Lin’s true range is 45.5%–52.5%, while Devon Brooks’s is 43.5%–50.5%. Since those bars overlap from 45.5% to 50.5%, this race is a statistical dead heat!',
    headlines: [
      {
        id: 'c1_h1',
        text: 'Lin Surges Past Brooks by 2 Points in Latest Metro Poll',
        isCorrect: false,
        flawTag: 'hype',
        feedbackTitle: 'Watch Out for Horserace Hype!',
        feedbackBody:
          'A 2-point difference (49% vs. 47%) is smaller than the ±3.5% margin of error. That means either candidate could actually be ahead!',
      },
      {
        id: 'c1_h2',
        text: 'Metro Mayoral Race in Statistical Dead Heat (Lin 45.5%–52.5%, Brooks 43.5%–50.5%)',
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Broadcast Approved!',
        feedbackBody:
          'You replaced hype with clear probability ranges and accurately called it a statistical dead heat.',
      },
      {
        id: 'c1_h3',
        text: 'Brooks Collapses Behind Lin as Voters Decide Metro Race',
        isCorrect: false,
        flawTag: 'hype',
        feedbackTitle: 'Exaggerated Framing!',
        feedbackBody:
          'With overlapping confidence intervals (45.5%–52.5% vs. 43.5%–50.5%), there is no evidence of a collapse or decisive lead.',
      },
    ],
  },
  {
    id: 'case_2_school_start',
    caseNumber: 2,
    category: 'CIVIC REFERENDUM',
    title: 'Oakridge Later School Start-Time Vote',
    outlet: 'Oakridge Community Pulse',
    hypedHeadline: 'VOTERS DIVIDED IN NAIL-BITER SCHOOL START VOTE?',
    sampleSize: 1000,
    moe: 3.1,
    populationLabel: 'Likely District Voters',
    options: [
      { id: 'later', label: 'Start at 8:30 AM', partyOrTag: 'Yes Vote', percent: 58, color: '#22c55e' },
      { id: 'keep', label: 'Keep 7:30 AM', partyOrTag: 'No Vote', percent: 40, color: '#a78bfa' },
    ],
    isStatisticalTie: false,
    requiresSmallSampleFlag: false,
    requiresBiasHighlight: false,
    requiredBiasCount: 0,
    introConcepts: ['clear_lead'],
    analystBrief:
      'Parents and residents weighed in on moving high school start times from 7:30 AM to 8:30 AM (n = 1,000, ±3.1% MOE). Check if the Truth Bars overlap or clearly separate!',
    successNote:
      'Spot on! Even at the lowest end of Yes (54.9%) and highest end of No (43.1%), there is an 11.8-point clear gap. That is a real lead!',
    breakdownSummary:
      'Start at 8:30 AM ranges from 54.9%–61.1%, while Keep 7:30 AM ranges from 36.9%–43.1%. The bars do NOT overlap, showing a clear lead for the later start time.',
    headlines: [
      {
        id: 'c2_h1',
        text: 'Oakridge School Start Vote Is Too Close to Call Due to Margin of Error',
        isCorrect: false,
        flawTag: 'wrong_math',
        feedbackTitle: 'Check the Gap Between Bars!',
        feedbackBody:
          'Here 54.9%–61.1% and 36.9%–43.1% do NOT overlap at all. Not every poll is a tie — this one shows a clear statistical lead!',
      },
      {
        id: 'c2_h2',
        text: 'Later School Start Holds Clear Lead in Oakridge (54.9%–61.1% vs. 36.9%–43.1%)',
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Accurate Data Journalism!',
        feedbackBody:
          'Clean separation between the confidence intervals confirms a real lead, and reporting the exact ranges keeps viewers informed.',
      },
      {
        id: 'c2_h3',
        text: '100% of Oakridge Families Agree on 8:30 AM School Start',
        isCorrect: false,
        flawTag: 'hype',
        feedbackTitle: 'Overstated Conclusion!',
        feedbackBody:
          '58% ± 3.1% is a clear majority lead, not unanimous agreement — roughly 37% to 43% still prefer keeping 7:30 AM.',
      },
    ],
  },
  {
    id: 'case_3_snack_small_n',
    caseNumber: 3,
    category: 'CONSUMER POLL',
    title: 'National Teen Snack Showdown',
    outlet: 'TrendWatch Wire',
    hypedHeadline: "CRUNCH-O'S DOMINATE TEEN SNACK MARKET!",
    sampleSize: 120,
    moe: 8.9,
    populationLabel: 'Teen Shoppers',
    options: [
      { id: 'crunchos', label: "Crunch-O's", partyOrTag: 'Brand A', percent: 53, color: '#f59e0b' },
      { id: 'solar', label: 'Solar Chips', partyOrTag: 'Brand B', percent: 45, color: '#38bdf8' },
    ],
    isStatisticalTie: true,
    requiresSmallSampleFlag: true,
    requiresBiasHighlight: false,
    requiredBiasCount: 0,
    introConcepts: ['small_sample'],
    analystBrief:
      "A snack company's PR wire claims Crunch-O's crushed Solar Chips (53% to 45%). Look closely at the flashing Sample Size Warning (n = 120) and inspect the massive ±8.9% Truth Bars!",
    successNote:
      'Sharp eye! With only 120 respondents, the ±8.9% error bars stretch from 44.1%–61.9% vs. 36.1%–53.9% — a huge overlap that proves nothing.',
    breakdownSummary:
      'Sample size n = 120 is far below the 400 minimum for reliable regional/national polling, creating a ±8.9% margin of error and wide overlap (44.1%–61.9% vs. 36.1%–53.9%).',
    headlines: [
      {
        id: 'c3_h1',
        text: "Crunch-O's Crush Solar Chips by 8 Points Among Teens",
        isCorrect: false,
        flawTag: 'missed_sample',
        feedbackTitle: 'Tiny Sample Size Alert!',
        feedbackBody:
          'An 8-point lead sounds big until you see n = 120 and ±8.9% MOE! The error bars overlap from 44.1% to 53.9%.',
      },
      {
        id: 'c3_h2',
        text: "Tiny Sample (n=120) Leaves Snack Poll Inconclusive (Crunch-O's 44.1%–61.9%, Solar 36.1%–53.9%)",
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Methodology Mastered!',
        feedbackBody:
          'You flagged the dangerously small sample size and showed the wide uncertainty ranges instead of repeating PR hype.',
      },
      {
        id: 'c3_h3',
        text: "Solar Chips Officially Ahead of Crunch-O's Nationwide",
        isCorrect: false,
        flawTag: 'wrong_math',
        feedbackTitle: 'Neither Brand Has a Proven Lead!',
        feedbackBody:
          'Because the sample is tiny (n = 120, ±8.9%), the poll is inconclusive — we cannot declare either brand the winner.',
      },
    ],
  },
  {
    id: 'case_4_park_bias',
    caseNumber: 4,
    category: 'CIVIC REFERENDUM',
    title: 'Greenway Park Renovation Survey',
    outlet: 'Harborview Poll Group',
    hypedHeadline: 'OVERWHELMING LANDSLIDE FOR GREENWAY PARK PLAN!',
    sampleSize: 900,
    moe: 3.3,
    populationLabel: 'City Residents',
    options: [
      { id: 'approve', label: 'Approve Plan', partyOrTag: 'Support', percent: 62, color: '#22c55e' },
      { id: 'oppose', label: 'Oppose Plan', partyOrTag: 'Oppose', percent: 34, color: '#f43f5e' },
    ],
    isStatisticalTie: false,
    requiresSmallSampleFlag: false,
    requiresBiasHighlight: true,
    requiredBiasCount: 3,
    introConcepts: ['leading_bias'],
    surveyQuestions: [
      {
        label: 'SURVEY QUESTION',
        spans: [
          { id: 'q4_1', text: 'Do you support the ', isBias: false },
          {
            id: 'q4_b1',
            text: 'visionary new',
            isBias: true,
            biasReason: 'Flattering buzzwords nudge respondents toward saying Yes.',
          },
          { id: 'q4_2', text: ' Greenway Park that will ', isBias: false },
          {
            id: 'q4_b2',
            text: 'keep neighborhood families safe',
            isBias: true,
            biasReason: 'Emotional trigger linking the proposal to family safety without mentioning cost.',
          },
          { id: 'q4_3', text: ', or do you prefer leaving a ', isBias: false },
          {
            id: 'q4_b3',
            text: 'rundown eyesore lot',
            isBias: true,
            biasReason: 'Loaded negative label makes the opposing choice sound unreasonable.',
          },
          { id: 'q4_4', text: ' sitting empty?', isBias: false },
        ],
      },
    ],
    analystBrief:
      'The numbers look like a huge lead (62% vs. 34%, n = 900). Before you publish, inspect the Survey Questionnaire below and click all 3 leading or emotional phrases!',
    successNote:
      'Brilliant reporting! Even with n = 900 and separated error bars, heavily loaded wording inflates support and makes the poll unreliable.',
    breakdownSummary:
      'The survey used 3 loaded phrases ("visionary new", "keep neighborhood families safe", "rundown eyesore lot") that pushed people to say Approve.',
    headlines: [
      {
        id: 'c4_h1',
        text: 'Greenway Park Wins Massive Landslide Approval (58.7%–65.3%)',
        isCorrect: false,
        flawTag: 'missed_bias',
        feedbackTitle: 'Biased Wording Caught!',
        feedbackBody:
          'Even though the error bars do not overlap, the survey question used loaded emotional language that unfairly inflated the "Approve" number.',
      },
      {
        id: 'c4_h2',
        text: 'Park Poll Shows 58.7%–65.3% Support, But Heavily Loaded Wording Skews Results',
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Bias Exposed!',
        feedbackBody:
          'Reporting both the range AND the biased survey wording gives readers the full truth instead of falling for a push poll.',
      },
      {
        id: 'c4_h3',
        text: 'Park Poll Cancelled Because Sample Size Was Too Small',
        isCorrect: false,
        flawTag: 'wrong_math',
        feedbackTitle: 'Check the Real Flaw!',
        feedbackBody:
          'The sample size here (n = 900, ±3.3%) is actually solid. The real flaw is the leading, emotionally loaded wording in the questionnaire!',
      },
    ],
  },
  {
    id: 'case_5_transit_order',
    caseNumber: 5,
    category: 'CIVIC REFERENDUM',
    title: 'Bayview 1% Transit Tax Poll',
    outlet: 'Metro Commuter Survey',
    hypedHeadline: 'RESIDENTS DEMAND NEW 1% TRANSIT TAX!',
    sampleSize: 850,
    moe: 3.4,
    populationLabel: 'Likely Voters',
    options: [
      { id: 'support', label: 'Support Tax', partyOrTag: 'Yes', percent: 55, color: '#38bdf8' },
      { id: 'oppose', label: 'Oppose Tax', partyOrTag: 'No', percent: 41, color: '#f59e0b' },
    ],
    isStatisticalTie: false,
    requiresSmallSampleFlag: false,
    requiresBiasHighlight: true,
    requiredBiasCount: 2,
    introConcepts: ['order_bias'],
    surveyQuestions: [
      {
        label: 'Q1 (ASKED IMMEDIATELY BEFORE TAX QUESTION)',
        spans: [
          { id: 'q5_1', text: 'How angry are you about ', isBias: false },
          {
            id: 'q5_b1',
            text: 'dangerous, car-wrecking potholes',
            isBias: true,
            biasReason: 'Emotional priming in Q1 stirs frustration right before asking about taxes.',
          },
          { id: 'q5_2', text: ' and ', isBias: false },
          {
            id: 'q5_b2',
            text: 'endless gridlock traffic delays',
            isBias: true,
            biasReason: 'Priming respondents to think about worst-case traffic skews Q2.',
          },
          { id: 'q5_3', text: ' on your commute?', isBias: false },
        ],
      },
      {
        label: 'Q2 (MAIN POLL QUESTION)',
        spans: [
          {
            id: 'q5_4',
            text: 'Would you support or oppose a 1% local sales tax to fund road and transit repairs?',
            isBias: false,
          },
        ],
      },
    ],
    analystBrief:
      'Q2 looks completely neutral, and Support leads 55% to 41% (±3.4%). Check Q1 in the Questionnaire Inspector — highlight the 2 priming phrases that triggered Question-Order Bias!',
    successNote:
      'Great journalism! Asking an angry priming question right before a tax question artificially boosts "Support" answers.',
    breakdownSummary:
      'Q1 primed voters with "dangerous, car-wrecking potholes" and "endless gridlock traffic delays" immediately before Q2, creating Question-Order Bias.',
    headlines: [
      {
        id: 'c5_h1',
        text: 'Voters Overwhelmingly Back 1% Transit Tax in Unbiased Survey',
        isCorrect: false,
        flawTag: 'missed_bias',
        feedbackTitle: 'Missed Question-Order Bias!',
        feedbackBody:
          'Q2 sounded neutral, but Q1 primed respondents with anger about potholes and traffic right before they answered Q2.',
      },
      {
        id: 'c5_h2',
        text: 'Transit Tax Leads (51.6%–58.4%), Though Priming Question May Inflate Support',
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Nuanced & Transparent!',
        feedbackBody:
          'You reported the exact confidence range while warning viewers about the question-order priming effect.',
      },
      {
        id: 'c5_h3',
        text: 'Transit Tax Poll Ends in Exact 50–50 Statistical Tie',
        isCorrect: false,
        flawTag: 'wrong_math',
        feedbackTitle: 'Check the Truth Bars!',
        feedbackBody:
          '51.6%–58.4% and 37.6%–44.4% do not overlap. The issue here is Question-Order Bias from Q1, not overlapping error bars.',
      },
    ],
  },
  {
    id: 'case_6_senate_screen',
    caseNumber: 6,
    category: 'ELECTION POLL',
    title: 'Pinecrest State Senate Race',
    outlet: 'Northern Star Analytics',
    hypedHeadline: 'ORTIZ BREAKS AWAY WITH 5-POINT LEAD!',
    sampleSize: 600,
    moe: 4.0,
    populationLabel: 'All Adults (Unscreened)',
    populationWarning: 'Includes non-voters! Not screened for Likely Voters.',
    options: [
      { id: 'ortiz', label: 'Elena Ortiz', partyOrTag: 'Unity Party', percent: 51, color: '#38bdf8' },
      { id: 'cole', label: 'Marcus Cole', partyOrTag: 'Heritage Party', percent: 46, color: '#f43f5e' },
    ],
    isStatisticalTie: true,
    requiresSmallSampleFlag: false,
    requiresBiasHighlight: false,
    requiredBiasCount: 0,
    introConcepts: ['likely_voters'],
    analystBrief:
      'Elena Ortiz leads 51% to 46% (n = 600, ±4.0% MOE) among "All Adults (Unscreened)". Check both the Truth Bars AND the Voter Screen badge!',
    successNote:
      'Pro-level check! A 5-point gap looks convincing at a glance, but ±4.0% bars overlap (47%–55% vs. 42%–50%) AND the poll did not screen for likely voters.',
    breakdownSummary:
      'Ortiz (47.0%–55.0%) and Cole (42.0%–50.0%) overlap between 47% and 50%, AND the poll surveyed unscreened All Adults instead of Likely Voters.',
    headlines: [
      {
        id: 'c6_h1',
        text: 'Ortiz Breaks Away From Cole With Decisive 5-Point Cushion',
        isCorrect: false,
        flawTag: 'hype',
        feedbackTitle: 'Look at Both the Overlap & Voter Screen!',
        feedbackBody:
          'With ±4.0% MOE, Ortiz (47%–55%) and Cole (42%–50%) still overlap — plus this poll surveyed All Adults, not Likely Voters.',
      },
      {
        id: 'c6_h2',
        text: 'Pinecrest Senate Race Statistically Tied in All-Adults Poll (Ortiz 47%–55%, Cole 42%–50%)',
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Senior Analyst Precision!',
        feedbackBody:
          'You caught both the overlapping error bars AND noted that the poll surveyed All Adults rather than Likely Voters.',
      },
      {
        id: 'c6_h3',
        text: 'Pinecrest Poll Thrown Out Because Leading Words Biased Voters',
        isCorrect: false,
        flawTag: 'wrong_math',
        feedbackTitle: 'Check the Actual Methodology!',
        feedbackBody:
          'There is no biased wording in this survey — the real issues are overlapping ±4.0% error bars and an unscreened All-Adults sample.',
      },
    ],
  },
  {
    id: 'case_7_app_double',
    caseNumber: 7,
    category: 'CONSUMER POLL',
    title: 'Youth Streaming App Battle',
    outlet: 'ViralBuzz Tech Report',
    hypedHeadline: 'STREAMZAP OBLITERATES VIBECAST AMONG GEN-Z!',
    sampleSize: 180,
    moe: 7.3,
    populationLabel: 'Online App Users',
    options: [
      { id: 'streamzap', label: 'StreamZap', partyOrTag: 'App A', percent: 56, color: '#a78bfa' },
      { id: 'vibecast', label: 'VibeCast', partyOrTag: 'App B', percent: 42, color: '#38bdf8' },
    ],
    isStatisticalTie: true,
    requiresSmallSampleFlag: true,
    requiresBiasHighlight: true,
    requiredBiasCount: 2,
    introConcepts: [],
    surveyQuestions: [
      {
        label: 'SURVEY QUESTION',
        spans: [
          { id: 'q7_1', text: 'Which app do you prefer: ', isBias: false },
          {
            id: 'q7_b1',
            text: 'the exciting next-gen',
            isBias: true,
            biasReason: 'Hype phrasing flatters StreamZap before the user even answers.',
          },
          { id: 'q7_2', text: ' StreamZap, or ', isBias: false },
          {
            id: 'q7_b2',
            text: 'outdated and clunky',
            isBias: true,
            biasReason: 'Insulting label biases respondents against VibeCast.',
          },
          { id: 'q7_3', text: ' VibeCast?', isBias: false },
        ],
      },
    ],
    analystBrief:
      'DOUBLE TROUBLE! Check the flashing Sample Size Warning (n = 180) AND highlight the 2 biased phrases in the survey question before rewriting the headline.',
    successNote:
      'Double catch! Tiny sample (n = 180, ±7.3% overlap: 48.7%–63.3% vs. 34.7%–49.3%) PLUS blatantly biased wording make the headline total clickbait.',
    breakdownSummary:
      'This poll fails two checks at once: tiny sample size (n = 180, ±7.3% MOE with overlapping ranges) AND loaded words ("exciting next-gen" vs. "outdated and clunky").',
    headlines: [
      {
        id: 'c7_h1',
        text: 'StreamZap Leads VibeCast by 14 Points in Reliable Youth Survey',
        isCorrect: false,
        flawTag: 'hype',
        feedbackTitle: 'Double Methodology Failure!',
        feedbackBody:
          'A 14-point gap shrinks to an overlap when n = 180 (±7.3% MOE) — and the survey used biased wording favoring StreamZap.',
      },
      {
        id: 'c7_h2',
        text: 'Streaming Poll Unreliable: Tiny Sample (n=180, ±7.3%) and Biased Wording Overlap Results',
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Clickbait Busted!',
        feedbackBody:
          'You flagged both the tiny sample size and the loaded wording, saving viewers from a deeply flawed tech poll.',
      },
      {
        id: 'c7_h3',
        text: 'VibeCast Wins Youth Streaming War With 49.3% Maximum Range',
        isCorrect: false,
        flawTag: 'wrong_math',
        feedbackTitle: 'Do Not Cherry-Pick One Endpoint!',
        feedbackBody:
          'Overlapping bars with biased wording mean the poll is unreliable — we cannot declare VibeCast the winner either.',
      },
    ],
  },
  {
    id: 'case_8_governor_finale',
    caseNumber: 8,
    category: 'ELECTION POLL',
    title: "Election Night Finale: 3-Way Governor's Race",
    outlet: 'CivicPulse National Desk',
    hypedHeadline: 'NAIR PULLS AWAY IN 3-WAY GOVERNOR BATTLE!',
    sampleSize: 1100,
    moe: 3.0,
    populationLabel: 'Likely Voters',
    options: [
      { id: 'nair', label: 'Priya Nair', partyOrTag: 'Civic Party', percent: 39, color: '#38bdf8' },
      { id: 'patel', label: 'Samir Patel', partyOrTag: 'Progress Union', percent: 37, color: '#f59e0b' },
      { id: 'lee', label: 'Jordan Lee', partyOrTag: 'Independent', percent: 21, color: '#22c55e' },
    ],
    isStatisticalTie: true,
    requiresSmallSampleFlag: false,
    requiresBiasHighlight: false,
    requiredBiasCount: 0,
    introConcepts: [],
    analystBrief:
      'Final Broadcast Test! Three candidates, solid sample (n = 1,100, ±3.0% MOE). Inspect all three Truth Bars carefully: who is tied, and who is clearly trailing?',
    successNote:
      'Chief Data Editor level! Nair (36%–42%) and Patel (34%–40%) are locked in a statistical tie for first, while Lee (18%–24%) clearly trails in third.',
    breakdownSummary:
      'Priya Nair (36.0%–42.0%) and Samir Patel (34.0%–40.0%) overlap for first place, while Jordan Lee (18.0%–24.0%) has no overlap with the top two and clearly trails.',
    headlines: [
      {
        id: 'c8_h1',
        text: 'All Three Candidates Locked in a 3-Way Statistical Tie for Governor',
        isCorrect: false,
        flawTag: 'wrong_math',
        feedbackTitle: 'Check the Third Bar!',
        feedbackBody:
          'Nair (36%–42%) and Patel (34%–40%) overlap, but Lee (18%–24%) is far below both of them — it is a 2-way tie for first, not a 3-way tie.',
      },
      {
        id: 'c8_h2',
        text: 'Nair & Patel Statistically Tied for First (36%–42% vs. 34%–40%); Lee Trails Clearly in Third',
        isCorrect: true,
        flawTag: 'accurate',
        feedbackTitle: 'Master Broadcast Complete!',
        feedbackBody:
          'You nailed the exact multi-candidate nuance: statistical dead heat at the top, clear separation for third place!',
      },
      {
        id: 'c8_h3',
        text: 'Nair Pulls Away With Commanding Lead Over Patel and Lee',
        isCorrect: false,
        flawTag: 'hype',
        feedbackTitle: 'Horserace Hype Alert!',
        feedbackBody:
          'Nair (39% ± 3.0%) and Patel (37% ± 3.0%) overlap heavily from 36% to 40%. Nair has not pulled away from Patel!',
      },
    ],
  },
];
