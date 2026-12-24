import { AnalystRank, BiasId, ConceptExplanation, ConceptId } from '../types';

export const BIAS_LIST: { id: BiasId; name: string; shortTag: string }[] = [
  { id: 'anchoring', name: 'Anchoring', shortTag: 'First number pulls you' },
  { id: 'framing', name: 'Framing', shortTag: 'Wording spins the facts' },
  { id: 'sunk_cost', name: 'Sunk Cost', shortTag: 'Chasing past spending' },
  { id: 'availability', name: 'Availability', shortTag: 'Vivid story feels common' },
  { id: 'representativeness', name: 'Representativeness', shortTag: 'Judging by stereotypes' },
];

export const CONCEPTS: Record<ConceptId, ConceptExplanation> = {
  dual_track: {
    id: 'dual_track',
    badge: 'CORE RULE',
    track: 'system2',
    title: 'System 1 vs. System 2 Thinking',
    plainDefinition:
      'Your brain runs on two tracks! System 1 (warm coral) is fast, automatic gut feeling—great for dodging a flying ball, but easily tricked by shortcuts. System 2 (cool teal) is slow, careful detective thinking that checks the facts.',
    everydayExample:
      'Seeing a huge "70% OFF!" sign makes System 1 shout "Buy it now!" System 2 pauses to ask, "Wait—do I actually need this, and is the price really fair?"',
    debiasTip:
      'Whenever a choice involves money, health, or fairness, switch on System 2 and run your checklist before deciding.',
  },
  anchoring: {
    id: 'anchoring',
    badge: 'SYSTEM 1 SHORTCUT',
    track: 'system1',
    title: 'Anchoring Heuristic',
    plainDefinition:
      'Anchoring happens when the very first number you see acts like a heavy ship anchor, pulling your estimate toward it—even if that first number is totally made up or inflated!',
    everydayExample:
      'A sneaker tag says "Was $300, Now $160!" Even if the sneakers are really worth $90, the $300 anchor makes $160 feel like a bargain.',
    debiasTip:
      'Ignore the first "suggested" or "was" price. Look up independent prices from other stores to set your own fair benchmark.',
  },
  framing: {
    id: 'framing',
    badge: 'SYSTEM 1 SHORTCUT',
    track: 'system1',
    title: 'Framing Effect',
    plainDefinition:
      'Framing means reacting differently to the exact same facts depending on whether they are dressed up in positive words ("90% success!") or scary negative words ("10% failure!").',
    everydayExample:
      'Yogurt labeled "90% Fat-Free" sounds much healthier than "Contains 10% Fat," even though both cups have the exact same nutrition!',
    debiasTip:
      'Flip the frame! Rewrite the claim in the opposite way (gain ↔ loss) to see if the deal still looks good.',
  },
  sunk_cost: {
    id: 'sunk_cost',
    badge: 'SYSTEM 1 SHORTCUT',
    track: 'system1',
    title: 'Sunk Cost Fallacy',
    plainDefinition:
      'A "sunk cost" is time, money, or effort you already spent and cannot get back. The trap is sticking with a miserable or bad choice just so you do not feel like you wasted the past.',
    everydayExample:
      'Keeping on watching a boring 2-hour movie you hate just because you already paid for the ticket—losing both your money AND your free time.',
    debiasTip:
      'Ask yourself: "If I had not spent anything yet, would I choose this today?" Base your decision only on future value.',
  },
  availability: {
    id: 'availability',
    badge: 'SYSTEM 1 SHORTCUT',
    track: 'system1',
    title: 'Availability Heuristic',
    plainDefinition:
      'Your brain judges how likely something is by how easily a dramatic memory or viral news story pops into your head—making rare, scary events feel way more common than they really are.',
    everydayExample:
      'After watching a viral clip about a shark sighting, a swimmer panics at the beach even though getting sunburned or slipping on wet stairs is thousands of times more likely.',
    debiasTip:
      'Pause when a story feels super vivid or scary. Check real statistics and total numbers instead of one viral headline.',
  },
  representativeness: {
    id: 'representativeness',
    badge: 'SYSTEM 1 SHORTCUT',
    track: 'system1',
    title: 'Representativeness Heuristic',
    plainDefinition:
      'Judging someone or something by how closely they match a mental stereotype or "look the part," while ignoring the real background odds (called base rates) or actual track record.',
    everydayExample:
      'Assuming a tall student wearing a jersey must be the team captain instead of checking who actually leads practice and knows the plays.',
    debiasTip:
      'Look past surface appearances and stereotypes. Check actual evidence, skill records, and base rates.',
  },
  cost_benefit_sheet: {
    id: 'cost_benefit_sheet',
    badge: 'ANALYST TOOL UNLOCKED',
    track: 'tool',
    title: 'Cost-Benefit Comparison Sheet',
    plainDefinition:
      'A real-world decision worksheet that separates past "sunk" expenses from future gains and costs—so you only weigh what happens next.',
    everydayExample:
      'Families and businesses use cost-benefit sheets to decide whether to repair an old bike or buy a reliable replacement.',
    debiasTip:
      'Open the "Analyst Tools" tab inside your Case File to strip away sunk costs and compare real future outcomes!',
  },
  base_rate_calc: {
    id: 'base_rate_calc',
    badge: 'ANALYST TOOL UNLOCKED',
    track: 'tool',
    title: 'Base-Rate Calculator',
    plainDefinition:
      'A probability tool that shows how common something really is across a whole group (the "base rate") before you let one stereotype or headline steer your judgment.',
    everydayExample:
      'Doctors check how common flu vs. rare conditions are in winter before ordering unusual tests.',
    debiasTip:
      'Open the "Analyst Tools" tab inside your Case File to visualize the real 100-person odds grid!',
  },
  blind_review_filter: {
    id: 'blind_review_filter',
    badge: 'ANALYST TOOL UNLOCKED',
    track: 'tool',
    title: 'Blind-Review Filter',
    plainDefinition:
      'A fairness tool used by orchestras, schools, and hiring teams that hides distracting personal traits (outfits, names, or past pay) so everyone is judged strictly on real work.',
    everydayExample:
      'Symphony orchestras hold auditions behind a curtain so judges hear only the music, not who is playing.',
    debiasTip:
      'Open the "Analyst Tools" tab to apply the Blind-Review Filter and compare pure performance data!',
  },
  deadline_clock: {
    id: 'deadline_clock',
    badge: 'NEW CHALLENGE',
    track: 'clock',
    title: 'Deadline Pressure Clock',
    plainDefinition:
      'Real-world decisions often happen under a ticking clock! Time pressure pushes your brain toward fast System 1 shortcuts—your job is to stay calm and still run System 2.',
    everydayExample:
      'A "Sale ends in 5 minutes!" countdown or a busy doctor\'s waiting room can rush people into snap judgments.',
    debiasTip:
      'Beat the clock for a Speed Calibration bonus—or toggle the Deadline Clock OFF in the top bar anytime for relaxed practice!',
  },
};

export const ANALYST_RANKS: AnalystRank[] = [
  {
    id: 'junior',
    title: 'Junior Observer',
    minScore: 0,
    tagline: 'Learning to spot fast System 1 shortcuts.',
  },
  {
    id: 'spotter',
    title: 'Bias Spotter',
    minScore: 150,
    tagline: 'Catching consumer traps before they hook you.',
  },
  {
    id: 'auditor',
    title: 'System-2 Auditor',
    minScore: 350,
    tagline: 'Applying real tools to medical and everyday evidence.',
  },
  {
    id: 'senior',
    title: 'Senior Decision Analyst',
    minScore: 600,
    tagline: 'Disarming complex hiring and statistical traps.',
  },
  {
    id: 'chief',
    title: 'Chief Calibration Officer',
    minScore: 850,
    tagline: 'Master of calm, fair, evidence-based thinking!',
  },
];

export function getRankForScore(score: number): AnalystRank {
  let current = ANALYST_RANKS[0];
  for (const rank of ANALYST_RANKS) {
    if (score >= rank.minScore) {
      current = rank;
    }
  }
  return current;
}
