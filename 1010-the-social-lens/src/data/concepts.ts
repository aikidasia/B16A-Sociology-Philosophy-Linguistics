import { ConceptDefinition, ConceptId } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptDefinition> = {
  sociological_imagination: {
    id: 'sociological_imagination',
    term: 'Sociological Imagination',
    shortTag: 'Core Tool',
    plainDefinition:
      'The ability to zoom out from one person’s daily story and see how bigger community forces—like jobs, laws, schools, and transit—shape what happens to them.',
    everydayExample:
      'Think of it like using a camera zoom: up close you see one student struggling with homework; zoomed out you see whether the whole neighborhood has reliable internet and quiet study spaces.',
  },
  personal_trouble: {
    id: 'personal_trouble',
    term: 'Personal Trouble',
    shortTag: 'Micro Scale',
    plainDefinition:
      'A challenge felt by one individual or family in their private daily life—like paying rent this month, finishing homework tonight, or making a doctor’s appointment.',
    everydayExample:
      'If 1 person in a town of 100,000 loses their job, it might be a personal trouble tied to their own skills or choices.',
  },
  public_issue: {
    id: 'public_issue',
    term: 'Public Issue',
    shortTag: 'Macro Scale',
    plainDefinition:
      'A widespread pattern affecting thousands of people at once because of how institutions, the economy, or public rules are organized.',
    everydayExample:
      'If 25,000 people in a town of 100,000 lose work when the main factory closes, that is a public issue—no single person’s budget alone can fix a town-wide economic shift.',
  },
  structural_solution: {
    id: 'structural_solution',
    term: 'Structural Solution',
    shortTag: 'Policy Craft',
    plainDefinition:
      'A policy or community change that repairs the root system causing a public issue, rather than only asking individuals to try harder on their own.',
    everydayExample:
      'Adding a direct neighborhood bus route and a local clinic helps thousands of families reach healthcare, instead of just mailing reminder cards to people who have no ride.',
  },
  policy_map: {
    id: 'policy_map',
    term: 'Town Policy Map',
    shortTag: 'Systems View',
    plainDefinition:
      'A visual map showing how housing, schools, jobs, transit, and health are connected—so fixing one system strengthens the others too.',
    everydayExample:
      'Stable affordable housing helps kids stay at the same school all year, and clean neighborhood air reduces asthma days missed from class and work.',
  },
  community_summit: {
    id: 'community_summit',
    term: 'Community Summit',
    shortTag: 'Civic Action',
    plainDefinition:
      'A public town hall where residents, students, business owners, and leaders debate competing policies and weigh how each choice affects the whole community.',
    everydayExample:
      'Just like real city council meetings, sociologists share evidence from both interviews and town data to help neighbors choose fair, lasting solutions.',
  },
};

export const CONCEPT_ORDER: ConceptId[] = [
  'sociological_imagination',
  'personal_trouble',
  'public_issue',
  'structural_solution',
  'policy_map',
  'community_summit',
];
