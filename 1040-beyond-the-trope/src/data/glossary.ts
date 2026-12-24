import type { ConsultantDef, GlossaryEntry } from '../types';

export const GLOSSARY: Record<string, GlossaryEntry> = {
  trope: {
    id: 'trope',
    term: 'Trope',
    shortTag: 'Story Pattern',
    plainDefinition:
      'A familiar storytelling pattern or character shortcut that shows up again and again in movies, TV, and books (like "the fearless hero who never asks for help").',
    whyItMatters:
      'Tropes are not automatically bad—they help audiences recognize a genre fast. They become a problem when writers rely on them lazily instead of creating real, believable people.',
    realWorldExample:
      'Think of every sci-fi movie where one scientist only appears for two minutes to explain a space engine and then disappears from the story.',
  },
  stereotype: {
    id: 'stereotype',
    term: 'Stereotype',
    shortTag: 'Unfair Label',
    plainDefinition:
      'An oversimplified, unfair idea about an entire group of people based on their background, gender, age, or job—treating everyone in that group as if they are the same.',
    whyItMatters:
      'When media repeats the same narrow stereotypes, viewers can start believing those labels in real life—affecting who kids imagine they can become.',
    realWorldExample:
      'Always portraying older characters as forgetful comic relief instead of skilled mentors or problem-solvers.',
  },
  gatekeeping: {
    id: 'gatekeeping',
    term: 'Gatekeeping',
    shortTag: 'Who Decides',
    plainDefinition:
      'When a small group of decision-makers controls which stories get funded, who gets hired in the writers\' room, and whose perspectives are left out.',
    whyItMatters:
      'Bringing diverse writers and consultants into the room opens the gate to fresh, specific details that a single viewpoint might miss.',
    realWorldExample:
      'A studio executive insisting "we only make movies the old way" until a producer brings in new co-writers and test-audience proof.',
  },
  agency: {
    id: 'agency',
    term: 'Character Agency',
    shortTag: 'Real Choices',
    plainDefinition:
      'When a character has their own goals and makes meaningful decisions that actually change what happens in the plot.',
    whyItMatters:
      'Characters with agency feel alive and memorable. Without agency, a character is just a prop waiting for someone else to move the story forward.',
    realWorldExample:
      'Instead of only cheering from the sidelines, a student journalist uncovers a key clue and chooses to broadcast the truth.',
  },
  tokenism: {
    id: 'tokenism',
    term: 'Tokenism',
    shortTag: 'Surface Inclusion',
    plainDefinition:
      'Adding a character from an underrepresented group just to "check a box" on a poster, without giving them real motivations, flaws, or story impact.',
    whyItMatters:
      'Audiences can immediately tell when a character feels tacked on. True representation means giving every cast member genuine depth and purpose.',
    realWorldExample:
      'Putting a brilliant doctor on the movie poster, but cutting all of her personal stakes and decisions from the script.',
  },
  focusGroup: {
    id: 'focusGroup',
    term: 'Focus Group',
    shortTag: 'Test Audience',
    plainDefinition:
      'A diverse group of everyday viewers who watch an early version of a film or pitch and give honest feedback on what felt exciting, authentic, or boring.',
    whyItMatters:
      'In real studios, producers use focus-group data to prove to cautious executives that fresh, authentic stories attract bigger, happier global audiences.',
    realWorldExample:
      'Test screenings showing that audiences connect most with flawed, relatable characters who grow over time.',
  },
};

export const CONSULTANTS: ConsultantDef[] = [
  {
    id: 'cultural',
    name: 'Elena Morales',
    role: 'Cultural & Regional Consultant',
    cost: 2,
    specialty: 'Unlocks authentic cultural, family, and heritage details that break flat regional clichés.',
    icon: '🌍',
    resonanceBonus: 7,
    glossaryId: 'gatekeeping',
  },
  {
    id: 'lived',
    name: 'Devon Brooks',
    role: 'Lived-Experience Co-Writer',
    cost: 2,
    specialty: 'Unlocks nuanced flaws, emotional growth, and genuine character agency.',
    icon: '✍️',
    resonanceBonus: 7,
    glossaryId: 'agency',
  },
  {
    id: 'youth',
    name: 'Samira Patel',
    role: 'Youth & Peer Advisor',
    cost: 2,
    specialty: 'Spotlights relatable teen & community dynamics beyond one-note school cliques.',
    icon: '🎙️',
    resonanceBonus: 6,
    glossaryId: 'tokenism',
  },
  {
    id: 'age',
    name: 'Prof. Hector Lin',
    role: 'Accessibility & Generations Advisor',
    cost: 2,
    specialty: 'Challenges age and ability stereotypes with sharp, multi-generational expertise.',
    icon: '🧭',
    resonanceBonus: 6,
    glossaryId: 'stereotype',
  },
];
