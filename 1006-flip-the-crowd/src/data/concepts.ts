import type { ConceptCard, ConceptId } from '../types';

export const CONCEPTS: Record<ConceptId, ConceptCard> = {
  conformity: {
    id: 'conformity',
    badge: 'Psych Concept 1 • Asch Effect',
    title: 'Conformity Pressure',
    plainDefinition:
      'In Solomon Asch’s classic line test, people often agreed with an obviously wrong answer just to fit in with the crowd. Social pressure nudges us to doubt our own eyes when everyone else agrees.',
    realWorldSkill:
      'Notice when you are agreeing just to avoid feeling awkward. Trust the evidence in front of you—and remember that just ONE honest ally cuts conformity dramatically!',
  },
  dissenter: {
    id: 'dissenter',
    badge: 'Lab Action • Ally Power',
    title: 'The Independent Dissenter',
    plainDefinition:
      'Research shows that when even one person speaks up calmly and honestly, the spell of unanimity shatters. Suddenly the majority pauses, double-checks the facts, and hesitant voices feel safe to speak.',
    realWorldSkill:
      'You don’t need a whole crowd to change a room. Being the first polite, fact-based voice gives everyone else permission to be honest too.',
  },
  groupthink: {
    id: 'groupthink',
    badge: 'Psych Concept 2 • Boardrooms',
    title: 'Groupthink',
    plainDefinition:
      'Groupthink happens when a team cares more about quick agreement and harmony than checking facts. Warning signs get brushed aside until someone challenges the room with clear evidence.',
    realWorldSkill:
      'In school projects, clubs, or meetings, appoint a friendly “fact-checker” whose job is to ask “What could go wrong?” before the group votes.',
  },
  bystander_effect: {
    id: 'bystander_effect',
    badge: 'Psych Concept 3 • Emergencies',
    title: 'Bystander Effect & Diffusion of Responsibility',
    plainDefinition:
      'When an emergency happens in a big crowd, everyone assumes someone else will step up—so responsibility spreads out (diffuses) and nobody acts at all.',
    realWorldSkill:
      'Never yell “Someone call 911!” Instead, point to ONE specific person, make eye contact, and give them one clear job: “You in the teal jacket—call 911 now!”',
  },
  rhythm_sync: {
    id: 'rhythm_sync',
    badge: 'Lab Action • Teamwork',
    title: 'Synchronized Emergency Response',
    plainDefinition:
      'Once specific roles are assigned, coordinated timing keeps everyone moving together instead of freezing up. Hit each beat cue to keep the rescue team in sync!',
    realWorldSkill:
      'Stay steady and keep communicating. If someone hesitates or loses focus, a clear cue brings the whole team right back into action.',
  },
};
