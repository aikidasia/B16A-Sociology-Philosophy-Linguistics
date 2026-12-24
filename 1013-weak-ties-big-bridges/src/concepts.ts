import type { ConceptEntry, ConceptId, TutorialStep } from './types';

export const CONCEPTS: Record<ConceptId, ConceptEntry> = {
  bonding_tie: {
    id: 'bonding_tie',
    title: 'Bonding Ties (Strong Ties)',
    badge: 'Core Concept',
    accent: '#38bdf8',
    summary:
      'Close friends, family, and teammates form tight clusters. They support you every day—but because everyone talks to the same circle, you mostly hear news and job leads you already know.',
    realWorldTip:
      'Real-Life Connection: Your closest friend group is great for trust and backup, yet rarely brings totally new opportunities from outside your neighborhood.',
  },
  weak_tie: {
    id: 'weak_tie',
    title: 'Weak-Tie Bridge',
    badge: 'Granovetter’s Discovery',
    accent: '#fbbf24',
    summary:
      'A casual acquaintance—like a neighbor, club teammate, or former classmate—connects two separate groups. Sociologist Mark Granovetter showed that these “weak ties” are surprisingly powerful bridges for finding jobs and fresh ideas!',
    realWorldTip:
      'Real-Life Connection: Saying hello to someone in a different club, class, or community event can connect your entire circle to opportunities they never knew existed.',
  },
  info_distance: {
    id: 'info_distance',
    title: 'Information Distance',
    badge: 'Network Metric',
    accent: '#22d3ee',
    summary:
      'Information Distance counts the average number of “hops” (introductions) it takes for a message to travel from one person to another across town. Just 2 or 3 smart bridges can slash distance in half!',
    realWorldTip:
      'Real-Life Connection: In small-world networks, a handful of cross-community links connect everyone in just a few steps.',
  },
  opportunity_cascade: {
    id: 'opportunity_cascade',
    title: 'Opportunity Cascade',
    badge: 'Network Effect',
    accent: '#34d399',
    summary:
      'When a Weak-Tie Bridge links two isolated groups, trapped job leads and fresh ideas suddenly flood across the bridge and ripple through every close-knit friend in the receiving cluster!',
    realWorldTip:
      'Real-Life Connection: Sharing one internship posting with a friend from another school can quickly spread to their whole robotics team or art club.',
  },
  echo_chamber: {
    id: 'echo_chamber',
    title: 'Echo Chamber Resistance',
    badge: 'Social Barrier',
    accent: '#f472b6',
    summary:
      'Some tight-knit groups develop protective norms and distrust cold messages from strangers. A glowing magenta shield shows an Echo Chamber—direct cold bridges bounce right off!',
    realWorldTip:
      'Real-Life Connection: Cold-messaging a skeptical group rarely works. Trust grows faster when you find common ground or a trusted local introduction.',
  },
  warm_intro: {
    id: 'warm_intro',
    title: 'Warm Introduction',
    badge: 'Real-World Tool',
    accent: '#fbbf24',
    summary:
      'Connecting two people who share a hobby or interest—like Robotics, Gardening, or Running—builds instant trust! A Warm Introduction bypasses Echo Chamber Resistance and speeds up information flow.',
    realWorldTip:
      'Real-Life Connection: Mentioning a shared club, hobby, or mutual acquaintance turns a cold message into a friendly conversation.',
  },
  civic_tools: {
    id: 'civic_tools',
    title: 'Civic Hubs & Informational Interviews',
    badge: 'Real-World Tools',
    accent: '#a78bfa',
    summary:
      'A Community Bulletin turns a person into a neighborhood hub that lowers local skepticism, while an Informational Interview opens a respectful 1-on-1 door into a resistant group even without a shared hobby.',
    realWorldTip:
      'Real-Life Connection: Asking someone for a 15-minute chat about their career—or posting at a local library or makerspace—builds real bridging social capital!',
  },
};

export const CONCEPT_ORDER: ConceptId[] = [
  'bonding_tie',
  'weak_tie',
  'opportunity_cascade',
  'info_distance',
  'echo_chamber',
  'warm_intro',
  'civic_tools',
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'select_first',
    title: 'Step 1 of 3 · Spot the Trapped Leads',
    instructionDesktop:
      'Watch the glowing rings bouncing inside each clique. Click Maya (Riverbend) or drag from her toward Oakwood.',
    instructionTouch:
      'Watch the glowing rings bouncing inside each clique. Tap Maya (Riverbend) or drag from her toward Oakwood.',
    highlightNodeIds: ['r1'],
  },
  {
    id: 'wire_first',
    title: 'Step 2 of 3 · Wire a Weak-Tie Bridge',
    instructionDesktop:
      'Now click Devon (Oakwood) to build your first Weak-Tie Bridge across neighborhoods!',
    instructionTouch:
      'Now tap Devon (Oakwood) to build your first Weak-Tie Bridge across neighborhoods!',
    highlightNodeIds: ['o1'],
  },
  {
    id: 'slash_distance',
    title: 'Step 3 of 3 · Slash Information Distance',
    instructionDesktop:
      'Opportunity Cascade! Add 1–2 more cross-cluster bridges to bring Avg. Distance down to ≤ 2.0 hops.',
    instructionTouch:
      'Opportunity Cascade! Add 1–2 more cross-cluster bridges to bring Avg. Distance down to ≤ 2.0 hops.',
  },
];
