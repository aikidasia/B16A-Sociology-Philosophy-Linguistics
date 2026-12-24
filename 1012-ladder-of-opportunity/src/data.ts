import {
  DownturnEventConfig,
  GlossaryTerm,
  PolicyPillarConfig,
  TaxBracketConfig,
  TutorialStep,
} from './types';

export const MAX_GENERATIONS = 5;
export const BASE_GENERATION_BUDGET = 12;

export const POLICY_PILLARS: PolicyPillarConfig[] = [
  {
    id: 'literacy',
    name: 'Early Childhood Literacy',
    icon: '📚',
    costPerLevel: 2,
    maxLevelPerGen: 4,
    unlockGen: 1,
    shortDesc: 'Pre-K reading tutors & well-stocked classrooms. Compounds strongly across future generations.',
    realWorldNote: 'Children reading proficiently by 3rd grade are 4× more likely to graduate high school on time.',
  },
  {
    id: 'transit',
    name: 'Reliable Transit',
    icon: '🚆',
    costPerLevel: 2,
    maxLevelPerGen: 4,
    unlockGen: 1,
    shortDesc: 'Frequent buses & light rail connecting Cedar Creek families to magnet schools and jobs.',
    realWorldNote: 'Shortening daily commutes is one of the strongest predictors of escaping neighborhood poverty.',
  },
  {
    id: 'broadband',
    name: 'Community Broadband',
    icon: '📡',
    costPerLevel: 2,
    maxLevelPerGen: 4,
    unlockGen: 1,
    shortDesc: 'Affordable high-speed internet & homework hubs that close the digital divide.',
    realWorldNote: 'Reliable home internet lets students complete online assignments, apply for financial aid, and reach remote mentors.',
  },
  {
    id: 'apprenticeship',
    name: 'Apprenticeship Bridges',
    icon: '🤝',
    costPerLevel: 2,
    maxLevelPerGen: 4,
    unlockGen: 2,
    shortDesc: 'Paid internships & mentorship networks that build social capital and career pathways.',
    realWorldNote: 'Unlocks in Generation 2: pairs talented teens with local engineers, nurses, and skilled trades.',
  },
];

export const TAX_BRACKETS: TaxBracketConfig[] = [
  {
    id: 'low',
    label: 'Low 3%',
    ratePercent: 3,
    revenueDelta: -4,
    growthModifier: 1.5,
    tradeoffText: 'Smaller city budget (-$4M), but slightly faster private job growth.',
  },
  {
    id: 'balanced',
    label: 'Balanced 5%',
    ratePercent: 5,
    revenueDelta: 0,
    growthModifier: 0,
    tradeoffText: 'Standard city funding with steady local business growth.',
  },
  {
    id: 'progressive',
    label: 'Progressive 7%',
    ratePercent: 7,
    revenueDelta: 6,
    growthModifier: -1.5,
    tradeoffText: 'Raises +$6M more for public infrastructure; slightly cools private hiring.',
  },
];

export const GLOSSARY_TERMS: Record<string, GlossaryTerm> = {
  'upward-mobility': {
    id: 'upward-mobility',
    term: 'Upward Mobility',
    definition: 'The ability of a person or family to move to a higher economic and educational level than where they started.',
    example: 'Example: Leo’s child becoming the first in the family to finish college or a skilled trade program.',
  },
  'opportunity-gap': {
    id: 'opportunity-gap',
    term: 'Opportunity Gap',
    definition: 'The unfair difference in resources—like school funding, safe transit, and mentors—available to equally talented students in different ZIP codes.',
    example: 'Example: Maya and Leo both have 92 Talent, yet start 46 mobility points apart because of their neighborhoods.',
  },
  'social-capital': {
    id: 'social-capital',
    term: 'Social Capital',
    definition: 'The helpful connections, mentors, and community networks that share advice, job leads, and encouragement.',
    example: 'Example: Apprenticeship Bridges introduce Cedar Creek students to mentors who help them land their first career.',
  },
  'structural-barrier': {
    id: 'structural-barrier',
    term: 'Structural Barrier',
    definition: 'An obstacle built into a community’s systems—like underfunded schools or missing bus routes—that holds people back regardless of personal effort.',
    example: 'Example: A 90-minute bus ride that makes it hard to attend after-school robotics or a part-time job.',
  },
  'tax-base': {
    id: 'tax-base',
    term: 'Local Tax Base',
    definition: 'The total local income and property value a city can tax to pay for public schools, buses, libraries, and broadband.',
    example: 'Example: Raising the local bracket funds more classrooms now, while keeping taxes balanced supports local businesses.',
  },
  'intergenerational': {
    id: 'intergenerational',
    term: 'Intergenerational Mobility',
    definition: 'How opportunities compound from parents to children and grandchildren across multiple generations.',
    example: 'Example: Early literacy investments in Generation 1 help parents read with their own kids in Generation 2.',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    badge: 'Step 1 of 3 · The Starting Line',
    title: 'Equal Talent, Different Neighborhoods',
    bodyHtml:
      '<p>Meet <strong>Maya</strong> (Oakridge Heights) and <strong>Leo</strong> (Cedar Creek). Both students start with the exact same <strong>92 Talent</strong>—curious, hardworking, and bright.</p>' +
      '<p>Yet Oakridge has well-funded schools, rapid transit, and strong mentors, while Cedar Creek faces <strong>Structural Barriers</strong> that create a <strong>46-point Opportunity Gap</strong>.</p>',
    callout: 'Your goal as Civic Policy Planner: narrow the Opportunity Gap over 5 generations without letting either neighborhood fall behind.',
  },
  {
    badge: 'Step 2 of 3 · Your Policy Toolkit',
    title: 'Invest City Budgets & Watch the Curves',
    bodyHtml:
      '<p>Each generation, spend your <strong>City Equity Budget</strong> using the <strong>+ / −</strong> buttons on Literacy, Transit, Broadband, and (starting Gen 2) Apprenticeship Bridges.</p>' +
      '<p>Notice the <strong>dashed projection line</strong> on the Mobility Curve chart—it previews how your choices will lift Cedar Creek’s next generation!</p>',
    callout: 'Tip: You can also adjust the Local Tax Bracket to raise extra revenue, or tap any dotted teal word for a plain-language definition.',
  },
  {
    badge: 'Step 3 of 3 · Real-World Trade-Offs',
    title: 'Plan Across 5 Generations',
    bodyHtml:
      '<p>Good policies compound over time—early literacy and broadband help today’s students become tomorrow’s mentors.</p>' +
      '<p>Watch out for <strong>Economic Downturns</strong> in later generations: when tax revenue drops, you will face realistic tough choices on public school budgets.</p>',
    callout: 'Ready? Allocate your Generation 1 budget and click "Simulate Generation 2 →" when set!',
  },
];

export const DOWNTURN_EVENT_GEN3: DownturnEventConfig = {
  id: 'downturn-gen3',
  generation: 3,
  title: 'Regional Economic Downturn!',
  badge: 'Fiscal Crisis · Generation 3',
  description:
    'A nationwide recession hits local businesses and property values. City tax revenue suddenly drops by $6M! As Policy Planner, you must choose how the city responds before allocating this generation’s budget.',
  revenueDrop: 6,
  choices: [
    {
      id: 'protect-schools',
      title: 'Protect Public Schools, Pause Transit Expansion',
      effectSummary: 'Keeps school funding intact, gives +$4M emergency relief, but Transit Access drops −6.',
      schoolDelta: 2,
      transitDelta: -6,
      mentorDelta: 0,
      budgetDelta: 4,
      civicLesson: 'Protecting classrooms preserved foundational learning, though longer commutes briefly slowed job access.',
    },
    {
      id: 'progressive-levy',
      title: 'Pass Progressive Stabilization Levy (7% Tax)',
      effectSummary: 'Shifts tax bracket to Progressive (+$6M), protecting schools & transit, but private hiring softens (−3 Mentors).',
      schoolDelta: 0,
      transitDelta: 0,
      mentorDelta: -3,
      budgetDelta: 6,
      taxShift: 'progressive',
      civicLesson: 'A progressive levy shielded public infrastructure during the recession, showing how counter-cyclical funding steadies mobility.',
    },
    {
      id: 'budget-freeze',
      title: 'Across-the-Board Public Budget Freeze',
      effectSummary: 'Avoids raising taxes, but School Funding drops −6 and Transit drops −4 in Cedar Creek.',
      schoolDelta: -6,
      transitDelta: -4,
      mentorDelta: -2,
      budgetDelta: 2,
      civicLesson: 'Equal percentage cuts hit underfunded neighborhoods hardest because they have less private cushion to fall back on.',
    },
  ],
};

export const GENERATION_STORIES: Record<number, { a: string; bHigh: string; bLow: string }> = {
  1: {
    a: 'Gen 1 · Maya: Strong public library, rapid rail, active mentors.',
    bHigh: 'Gen 1 · Leo: Equally bright, ready for new neighborhood investments.',
    bLow: 'Gen 1 · Leo: Equally bright, facing crowded classrooms & slow buses.',
  },
  2: {
    a: 'Gen 2 · Maya’s family: College scholarships & summer lab internships.',
    bHigh: 'Gen 2 · Leo’s family: New reading labs & faster buses open magnet schools!',
    bLow: 'Gen 2 · Leo’s family: Long commutes still limit after-school programs.',
  },
  3: {
    a: 'Gen 3 · Oakridge youth: Alumni networks buffer the economic downturn.',
    bHigh: 'Gen 3 · Cedar Creek youth: Broadband & apprenticeships keep careers on track.',
    bLow: 'Gen 3 · Cedar Creek youth: Recession squeezes family budgets & school supplies.',
  },
  4: {
    a: 'Gen 4 · Oakridge: Homeownership & university pathways remain steady.',
    bHigh: 'Gen 4 · Cedar Creek: Local graduates return as mentors—social capital grows!',
    bLow: 'Gen 4 · Cedar Creek: Talent stays high, but structural gaps slow promotions.',
  },
  5: {
    a: 'Gen 5 · Oakridge: Thriving civic ecosystem across five generations.',
    bHigh: 'Gen 5 · Cedar Creek: Opportunity ladder built—ZIP code no longer limits talent!',
    bLow: 'Gen 5 · Cedar Creek: Resilient community, still working to close historic gaps.',
  },
};
