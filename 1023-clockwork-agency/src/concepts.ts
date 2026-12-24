import type { ConceptDef, SignalType } from './types';

export const SIGNAL_COLORS: Record<SignalType, { hex: string; glow: string; label: string }> = {
  genetics: { hex: '#f5a623', glow: 'rgba(245, 166, 35, 0.55)', label: 'Genetics' },
  environment: { hex: '#38d9f5', glow: 'rgba(56, 217, 245, 0.55)', label: 'Environment' },
  habit: { hex: '#b37aff', glow: 'rgba(179, 122, 255, 0.55)', label: 'Habit' },
  reflection: { hex: '#ffe680', glow: 'rgba(255, 230, 128, 0.6)', label: 'Reflection' },
  coercion: { hex: '#ff4d5a', glow: 'rgba(255, 77, 90, 0.65)', label: 'Coercion' },
};

export const CONCEPTS: Record<string, ConceptDef> = {
  hard_determinism: {
    id: 'hard_determinism',
    term: 'Hard Determinism',
    shortBadge: 'Hard Determinism',
    accentColor: '#f5a623',
    summary:
      'The idea that every event—including every human thought and action—is locked in by earlier causes like genetics, upbringing, and physics, just like falling dominoes or colliding billiard balls.',
    everydayExample:
      'If a billiard ball rolls into a pocket because another ball hit it at an exact angle, it could not have rolled anywhere else. Hard Determinism asks: are our brains like that too?',
    keyQuestion: 'If every choice has prior causes, can people truly be held responsible?',
  },
  conscious_deliberation: {
    id: 'conscious_deliberation',
    term: 'Conscious Deliberation',
    shortBadge: 'Deliberation',
    accentColor: '#38d9f5',
    summary:
      'Pausing to weigh your options, think about consequences, and compare choices against your values instead of reacting on autopilot.',
    everydayExample:
      'Stopping for five seconds before replying to an angry text so you can choose a respectful response instead of snapping back.',
    keyQuestion: 'How does pausing to think change the path your actions take?',
  },
  libertarian_free_will: {
    id: 'libertarian_free_will',
    term: 'Libertarian Free Will',
    shortBadge: 'Libertarian Free Will',
    accentColor: '#67e8f9',
    summary:
      'The philosophical view that humans can sometimes break free from prior physical causes and genuinely choose differently, even if everything in the past stayed exactly the same.',
    everydayExample:
      'Believing that even with the exact same mood, habits, and surroundings, you could still freely choose either chocolate or vanilla—or honesty over a shortcut.',
    keyQuestion: 'Does free choice require breaking cause-and-effect, or working with it?',
  },
  compatibilism: {
    id: 'compatibilism',
    term: 'Compatibilism',
    shortBadge: 'Compatibilism',
    accentColor: '#ffe680',
    summary:
      'The view that cause-and-effect and free will can live together. You act freely whenever your choice flows from your own reasoned values, habits, and reflection—without someone forcing your hand.',
    everydayExample:
      'A practiced musician plays a song because of years of training (causes!), yet still chooses the song freely because it matches what they truly want to express.',
    keyQuestion: 'Why does acting from your own values feel free even when those values have causes?',
  },
  external_coercion: {
    id: 'external_coercion',
    term: 'External Coercion',
    shortBadge: 'External Coercion',
    accentColor: '#ff4d5a',
    summary:
      'Outside pressure, threats, or forced rules that block your real options and push you into acting against your own reasoned values.',
    everydayExample:
      'Being pushed by a crowd or threatened by a bully to break a rule you normally care about. The stronger the coercion, the less freedom—and less blame—you carry.',
    keyQuestion: 'When outside pressure narrows your choices, how can you tell what is still up to you?',
  },
  moral_responsibility: {
    id: 'moral_responsibility',
    term: 'Moral Responsibility',
    shortBadge: 'Moral Responsibility',
    accentColor: '#c084fc',
    summary:
      'Being fairly accountable—worthy of praise or constructive feedback—for actions that come from your own understanding and uncoerced choices.',
    everydayExample:
      'Taking credit for helping a classmate because you chose to care, and owning up to a mistake so you can make it right.',
    keyQuestion: 'What makes a choice truly "yours" to own?',
  },
  character_growth: {
    id: 'character_growth',
    term: 'Character Growth',
    shortBadge: 'Character Growth',
    accentColor: '#4ade80',
    summary:
      'The way today’s deliberate, honest choices slowly rewire your future habits—so over time, doing the right thing becomes a stronger part of who you are.',
    everydayExample:
      'Speaking up about an error on a group project feels scary the first time, but each honest choice builds courage and trust for the next time.',
    keyQuestion: 'How do your choices today shape the causes of your actions tomorrow?',
  },
};

export function getConcept(id: string): ConceptDef {
  return CONCEPTS[id] ?? CONCEPTS.hard_determinism;
}
