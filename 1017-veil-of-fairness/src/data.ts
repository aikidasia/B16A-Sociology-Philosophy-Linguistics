import {
  CitizenArchetype,
  ConceptPopup,
  EconomicShock,
  GlossaryEntry,
  PillarMeta,
  PolicyOption,
  PolicySelection,
  TutorialStep,
} from './types';

export const PILLARS: PillarMeta[] = [
  {
    id: 'taxes',
    title: 'Taxes & Wealth',
    shortTitle: 'Taxes',
    subtitle: 'How citizens pool money to pay for shared public services.',
  },
  {
    id: 'schools',
    title: 'Schools & Opportunity',
    shortTitle: 'Schools',
    subtitle: 'How classrooms, books, and learning support are funded across towns.',
  },
  {
    id: 'healthcare',
    title: 'Healthcare & Safety Net',
    shortTitle: 'Safety Net',
    subtitle: 'How society protects families when illness or job loss strikes.',
  },
  {
    id: 'accessibility',
    title: 'Accessibility & Rights',
    shortTitle: 'Access',
    subtitle: 'How roads, transit, and buildings include disabled and rural citizens.',
  },
];

export const POLICIES: PolicyOption[] = [
  // TAXES
  {
    id: 'tax_flat',
    pillar: 'taxes',
    name: 'Flat Tax (15%)',
    shortLabel: 'Flat Tax',
    budgetDelta: 34,
    fairnessImpact: -12,
    prosperityImpact: 20,
    description: 'Everyone pays the exact same 15% of their income, whether wealthy or struggling.',
    realWorldNote: 'Simple to calculate, but leaves less public funding and takes a bigger bite from low-income families.',
    glossaryTerm: 'Flat Tax',
  },
  {
    id: 'tax_progressive',
    pillar: 'taxes',
    name: 'Progressive Tax',
    shortLabel: 'Progressive',
    budgetDelta: 62,
    fairnessImpact: 18,
    prosperityImpact: 14,
    description: 'Higher earners pay a larger percentage; low-income families pay very little.',
    realWorldNote: 'Used by most modern democracies to fund schools and clinics while keeping everyday essentials affordable.',
    glossaryTerm: 'Progressive Tax',
  },
  {
    id: 'tax_wealth_share',
    pillar: 'taxes',
    name: 'Fair-Share Wealth Fund',
    shortLabel: 'Wealth Fund',
    budgetDelta: 84,
    fairnessImpact: 26,
    prosperityImpact: 6,
    description: 'Progressive income taxes plus a modest fee on extreme fortunes to fund strong public goods.',
    realWorldNote: 'Raises the largest budget for safety nets, though ultra-high earners invest slightly more cautiously.',
    glossaryTerm: 'Progressive Tax',
  },

  // SCHOOLS
  {
    id: 'school_local',
    pillar: 'schools',
    name: 'Local-Only Funding',
    shortLabel: 'Local Only',
    budgetDelta: 0,
    fairnessImpact: -18,
    prosperityImpact: 10,
    description: 'Each neighborhood funds its own schools using only local property taxes.',
    realWorldNote: 'Wealthy suburbs get state-of-the-art labs while rural and low-income towns lack basic supplies.',
  },
  {
    id: 'school_equalized',
    pillar: 'schools',
    name: 'Equalized Public Schools',
    shortLabel: 'Equalized',
    budgetDelta: -18,
    fairnessImpact: 16,
    prosperityImpact: 14,
    description: 'Shared national funds make sure every school receives the same per-student budget.',
    realWorldNote: 'Closes the biggest gap between rich and poor zip codes so every child gets solid teachers and books.',
  },
  {
    id: 'school_grants',
    pillar: 'schools',
    name: 'Equal Schools + Opportunity Grants',
    shortLabel: 'Grants + Equal',
    budgetDelta: -28,
    fairnessImpact: 28,
    prosperityImpact: 18,
    description: 'Equal school funding plus extra tutors, laptops, and trade/college grants for underserved students.',
    realWorldNote: 'Gives students in rural or low-income homes a real ladder to thrive in a changing economy.',
  },

  // HEALTHCARE & SAFETY NET
  {
    id: 'health_private',
    pillar: 'healthcare',
    name: 'Private Market Only',
    shortLabel: 'Private Only',
    budgetDelta: 0,
    fairnessImpact: -22,
    prosperityImpact: 12,
    description: 'Families pay out-of-pocket for doctors, medicine, and emergencies with no public aid.',
    realWorldNote: 'Works for wealthy healthy families, but one chronic illness or layoff can wipe out a family.',
    glossaryTerm: 'Safety Net',
  },
  {
    id: 'health_floor',
    pillar: 'healthcare',
    name: 'Basic Safety Floor',
    shortLabel: 'Basic Floor',
    budgetDelta: -18,
    fairnessImpact: 14,
    prosperityImpact: 10,
    description: 'Public emergency clinics and temporary job-loss support keep families out of deep poverty.',
    realWorldNote: 'Prevents the worst hardships, though chronic conditions still bring heavy ongoing bills.',
    glossaryTerm: 'Safety Net',
  },
  {
    id: 'health_universal',
    pillar: 'healthcare',
    name: 'Universal Care & Retraining',
    shortLabel: 'Universal Care',
    budgetDelta: -30,
    fairnessImpact: 28,
    prosperityImpact: 14,
    description: 'Guaranteed medical coverage for all ages plus paid job retraining whenever industries shift.',
    realWorldNote: 'Keeps families healthy and financially steady even during sudden economic shocks.',
    glossaryTerm: 'Safety Net',
  },

  // ACCESSIBILITY & RIGHTS
  {
    id: 'access_standard',
    pillar: 'accessibility',
    name: 'Standard City Roads',
    shortLabel: 'Standard',
    budgetDelta: 0,
    fairnessImpact: -14,
    prosperityImpact: 8,
    description: 'Focuses spending only on major city highways with no required accessibility upgrades.',
    realWorldNote: 'Citizens with mobility disabilities or rural addresses struggle to reach schools, clinics, and jobs.',
  },
  {
    id: 'access_ada',
    pillar: 'accessibility',
    name: 'Access Ramps & Rural Broadband',
    shortLabel: 'Access + Net',
    budgetDelta: -14,
    fairnessImpact: 16,
    prosperityImpact: 14,
    description: 'Requires wheelchair-accessible buildings, workplace accommodations, and high-speed rural internet.',
    realWorldNote: 'Opens remote learning, telehealth doctors, and fair workplaces to millions.',
  },
  {
    id: 'access_universal',
    pillar: 'accessibility',
    name: 'Full Inclusion & Rural Transit',
    shortLabel: 'Full Inclusion',
    budgetDelta: -22,
    fairnessImpact: 26,
    prosperityImpact: 16,
    description: 'Full disability care stipends, accessible public transit, and reliable rural buses and clinics.',
    realWorldNote: 'Ensures where you live or how you move never locks you out of a dignified life.',
  },
];

export const DEFAULT_POLICIES: PolicySelection = {
  taxes: 'tax_flat',
  schools: 'school_local',
  healthcare: 'health_private',
  accessibility: 'access_standard',
};

export const ROUNDS: EconomicShock[] = [
  {
    id: 'round_founding',
    roundNumber: 1,
    title: 'Round 1: The Founding Charter',
    shortName: 'Founding Charter',
    description:
      'A calm economy. Draft a balanced constitution where even the least-advantaged citizen enjoys a decent life (Wellbeing 60+).',
    realWorldContext: 'Every country starts by choosing how taxes, schools, healthcare, and public access work together.',
    financialPenaltyLowIncome: 0,
    financialPenaltyRural: 0,
    healthPenaltyChronic: 0,
    accessPenaltyDisability: 0,
    budgetPressure: 0,
    minFloorTarget: 60,
    minAvgTarget: 65,
  },
  {
    id: 'shock_automation',
    roundNumber: 2,
    title: 'Round 2: Automation Wave',
    shortName: 'Automation Wave',
    description:
      'Economic Shock! New factory robots replace entry-level jobs, squeezing low-income and rural families unless strong schools and safety nets help them adapt.',
    realWorldContext: 'When technology shifts rapidly, retraining grants and safety nets protect workers from falling through the cracks.',
    financialPenaltyLowIncome: 16,
    financialPenaltyRural: 10,
    healthPenaltyChronic: 0,
    accessPenaltyDisability: 4,
    budgetPressure: 6,
    minFloorTarget: 60,
    minAvgTarget: 64,
  },
  {
    id: 'shock_compound',
    roundNumber: 3,
    title: 'Round 3: Drought & Medical Spike',
    shortName: 'Drought & Med Spike',
    description:
      'Compound Shock! A regional drought hurts rural incomes while medicine prices jump sharply. Can your constitution protect vulnerable citizens without going broke?',
    realWorldContext: 'Real constitutions are stress-tested by overlapping crises like extreme weather and rising healthcare costs.',
    financialPenaltyLowIncome: 10,
    financialPenaltyRural: 16,
    healthPenaltyChronic: 18,
    accessPenaltyDisability: 12,
    budgetPressure: 10,
    minFloorTarget: 60,
    minAvgTarget: 63,
  },
];

export const CITIZEN_ARCHETYPES: CitizenArchetype[] = [
  {
    id: 0,
    name: 'Elena',
    shortTag: 'Wealthy • Urban',
    wealth: 'Wealthy',
    health: 'Healthy',
    location: 'Urban',
    bio: 'Born into a thriving city household with private tutors and top clinics nearby.',
    wheelColor: '#312E81',
  },
  {
    id: 1,
    name: 'Marcus',
    shortTag: 'Middle • Suburban',
    wealth: 'Middle-Class',
    health: 'Healthy',
    location: 'Suburban',
    bio: 'Grows up in a busy suburb with steady family work and a local public high school.',
    wheelColor: '#1E293B',
  },
  {
    id: 2,
    name: 'Maya',
    shortTag: 'Low-Inc • Rural • Disab.',
    wealth: 'Low-Income',
    health: 'Mobility Disability',
    location: 'Rural',
    bio: 'Uses a wheelchair in a small farming town far from big hospitals and transit hubs.',
    wheelColor: '#4338CA',
  },
  {
    id: 3,
    name: 'Devon',
    shortTag: 'Low-Inc • Urban',
    wealth: 'Low-Income',
    health: 'Healthy',
    location: 'Urban',
    bio: 'Ambitious city student whose parents work two hourly shifts to cover rent.',
    wheelColor: '#1E1B4B',
  },
  {
    id: 4,
    name: 'Priya',
    shortTag: 'Middle • Chronic',
    wealth: 'Middle-Class',
    health: 'Chronic Condition',
    location: 'Urban',
    bio: 'Talented designer managing a lifelong asthma and autoimmune condition needing monthly medicine.',
    wheelColor: '#3730A3',
  },
  {
    id: 5,
    name: 'Caleb',
    shortTag: 'Low-Inc • Rural',
    wealth: 'Low-Income',
    health: 'Healthy',
    location: 'Rural',
    bio: 'Lives in an agricultural valley where job options depend on weather and internet access.',
    wheelColor: '#0F172A',
  },
  {
    id: 6,
    name: 'Sofia',
    shortTag: 'Wealthy • Chronic',
    wealth: 'Wealthy',
    health: 'Chronic Condition',
    location: 'Suburban',
    bio: 'Has family savings to help, yet still depends on reliable medical specialists.',
    wheelColor: '#312E81',
  },
  {
    id: 7,
    name: 'Noah',
    shortTag: 'Middle • Mobility',
    wealth: 'Middle-Class',
    health: 'Mobility Disability',
    location: 'Suburban',
    bio: 'Loves robotics and needs accessible transit and ramps to commute to school and work.',
    wheelColor: '#1E293B',
  },
  {
    id: 8,
    name: 'Amina',
    shortTag: 'Low-Inc • Chronic',
    wealth: 'Low-Income',
    health: 'Chronic Condition',
    location: 'Suburban',
    bio: 'Bright student whose family stretches every dollar to pay for regular clinic visits.',
    wheelColor: '#4338CA',
  },
  {
    id: 9,
    name: 'Liam',
    shortTag: 'Middle • Rural',
    wealth: 'Middle-Class',
    health: 'Healthy',
    location: 'Rural',
    bio: 'Runs a family repair shop in a small town that relies on good local schools and broadband.',
    wheelColor: '#1E1B4B',
  },
];

export const GLOSSARY: Record<string, GlossaryEntry> = {
  'Veil of Ignorance': {
    term: 'Veil of Ignorance',
    plainDefinition:
      'A fairness thought experiment: imagine designing society’s rules without knowing if you will be born rich or poor, healthy or disabled, or in a city or small town.',
    example: 'Just like splitting a cake fairly by having one person cut the slices and the other person pick first!',
  },
  'Least-Advantaged': {
    term: 'Least-Advantaged',
    plainDefinition:
      'The person in society facing the toughest starting conditions (such as low income, a disability, or few local services).',
    example: 'A fair constitution makes sure even the least-advantaged citizen still has a safe, dignified life.',
  },
  'Progressive Tax': {
    term: 'Progressive Tax',
    plainDefinition:
      'A tax system where people with higher incomes contribute a larger percentage than people with lower incomes.',
    example: 'Someone earning a huge salary pays a higher rate than a student working a part-time job.',
  },
  'Flat Tax': {
    term: 'Flat Tax',
    plainDefinition:
      'A tax where everyone pays the exact same percentage of their income, no matter how much or little they earn.',
    example: 'Paying 15% hurts a family struggling to buy groceries much more than a billionaire.',
  },
  'Safety Net': {
    term: 'Safety Net',
    plainDefinition:
      'Public programs like healthcare coverage, emergency aid, and job retraining that catch families if hard times hit.',
    example: 'Like a trapeze net at a circus—it lets people take bold leaps without falling into ruin.',
  },
  'Budget Balance': {
    term: 'Budget Balance',
    plainDefinition:
      'Public tax revenue minus the cost of all schools, clinics, and transit programs. It must stay at 0 or higher to be sustainable!',
    example: 'If your programs cost 70 coins, your taxes need to raise at least 70 coins.',
  },
  'Economic Shock': {
    term: 'Economic Shock',
    plainDefinition:
      'A sudden real-world event—like a drought, factory automation, or rising medicine costs—that tests how strong a society’s rules really are.',
    example: 'Strong safety nets keep a temporary shock from turning into lifelong poverty.',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 0,
    title: 'Welcome Behind the Veil of Ignorance',
    body: 'Imagine writing the rules for a whole country BEFORE knowing who you will be born as—wealthy or low-income, healthy or disabled, urban or rural. That is the Veil of Ignorance!',
    actionHint: 'Tap "Next Step" to see how your choices tilt the Scales of Justice.',
  },
  {
    id: 1,
    title: 'Draft Fair Rules & Balance the Budget',
    body: 'Pick one policy in each of the 4 pillars (Taxes, Schools, Safety Net, Access). Taxes raise public funds; programs spend them. Watch the gold Balance Scale tilt as you raise fairness while keeping Budget ≥ 0!',
    actionHint: 'Try selecting a policy card above, then tap "Next Step".',
    highlightPillar: 'taxes',
  },
  {
    id: 2,
    title: 'Test with the 10-Spin Birth Wheel',
    body: 'Once you lock in your constitution, the Veil lifts! You will spin the Random-Birth Wheel 10 times to see how real citizens fare. Your goal: make sure even the Least-Advantaged citizen reaches a Decent Life (60+).',
    actionHint: 'Tap "Start Drafting" to forge your first constitution!',
  },
];

export const CONCEPT_POPUPS: Record<string, ConceptPopup> = {
  wheel_intro: {
    id: 'wheel_intro',
    title: 'The Veil Has Lifted — Spin the Birth Wheel!',
    body: 'Now we test your constitution! Each spin places you into a random citizen’s shoes—different wealth, health, and hometown.',
    tip: 'Watch the Least-Advantaged citizen (lowest score). In a fair society, every seat should reach at least 60 Wellbeing!',
  },
  shock_intro: {
    id: 'shock_intro',
    title: 'New Challenge: Economic Shocks!',
    body: 'Real societies face surprises like factory automation, droughts, or rising medical prices. These shocks hit vulnerable citizens hardest.',
    tip: 'Review the red Shock Banner on the left, then adjust your taxes and safety nets so nobody falls below 60!',
  },
};

export function getPolicyById(id: string): PolicyOption {
  const found = POLICIES.find((p) => p.id === id);
  return found ?? POLICIES[0];
}
