import type { GlossaryTerm, PolicyToolDef, VirtueTrait } from '../types';

export const VIRTUE_TRAITS: VirtueTrait[] = [
  {
    id: 'honesty',
    name: 'Honesty',
    deficiency: 'Deception / Hiding Truth',
    excess: 'Cruel Bluntness',
    plainMeaning: 'Sharing the truth clearly and kindly, even when it feels uncomfortable.',
  },
  {
    id: 'courage',
    name: 'Courage',
    deficiency: 'Cowardice / Staying Silent',
    excess: 'Recklessness',
    plainMeaning: 'Standing up for what is right despite fear, while still thinking carefully.',
  },
  {
    id: 'compassion',
    name: 'Compassion',
    deficiency: 'Cold Indifference',
    excess: 'Overwhelming Pity',
    plainMeaning: 'Caring deeply about people who are hurting and taking practical steps to help.',
  },
  {
    id: 'justice',
    name: 'Justice',
    deficiency: 'Unfair Favoritism',
    excess: 'Rigid Cruelty',
    plainMeaning: 'Giving every person a fair voice and treating similar cases equally.',
  },
];

export const POLICY_TOOLS: PolicyToolDef[] = [
  {
    id: 'impact_audit',
    name: 'Impact Audit',
    shortLabel: 'Impact Audit',
    framework: 'utilitarian',
    unlockAfterCompleted: 0,
    plainDescription:
      'Breaks down who is helped, who is harmed, and what long-term ripple effects a choice creates—just like a real city policy analyst.',
    realWorldWorkflow: 'Used by civic planners, hospital boards, and safety engineers to measure outcomes.',
  },
  {
    id: 'duty_checklist',
    name: 'Duty Checklist',
    shortLabel: 'Duty Checklist',
    framework: 'kantian',
    unlockAfterCompleted: 2,
    plainDescription:
      'Runs a 3-point ethics review: Could this be a universal rule? Does it respect consent? Does it honor promises?',
    realWorldWorkflow: 'Used by medical review boards, legal counsels, and privacy compliance teams.',
  },
  {
    id: 'character_reflection',
    name: 'Character Reflection',
    shortLabel: 'Character Lens',
    framework: 'virtue',
    unlockAfterCompleted: 4,
    plainDescription:
      'Checks what habits a choice builds over time and whether it hits Aristotle’s balanced Golden Mean.',
    realWorldWorkflow: 'Used by school leaders, journalists, and public servants to shape healthy team culture.',
  },
];

export const GLOSSARY_TERMS: Record<string, GlossaryTerm> = {
  utilitarianism: {
    id: 'utilitarianism',
    term: 'Utilitarianism',
    shortTag: 'Outcomes & Well-Being',
    framework: 'utilitarian',
    plainDefinition:
      'An ethical lens (championed by Jeremy Bentham and John Stuart Mill) that judges a choice by its results: pick the action that creates the greatest total well-being and the least harm for everyone affected.',
    everydayExample:
      'Choosing a park design that serves 500 neighborhood kids safely instead of a fancy statue only 10 people enjoy.',
  },
  categorical_imperative: {
    id: 'categorical_imperative',
    term: 'Categorical Imperative',
    shortTag: 'Universal Duties & Respect',
    framework: 'kantian',
    plainDefinition:
      'Immanuel Kant’s core rule of duty: only act in a way you would want to become a universal rule for everyone, and always treat people with dignity—never merely as tools to get a result.',
    everydayExample:
      'Refusing to lie to a friend even if the lie would win your team a prize, because a world where everyone lies breaks trust.',
  },
  virtue_ethics: {
    id: 'virtue_ethics',
    term: 'Virtue Ethics',
    shortTag: 'Character & Habits',
    framework: 'virtue',
    plainDefinition:
      'Aristotle’s approach to ethics: instead of only counting outcomes or checking rules, ask "What kind of person do I become by making this choice?" Good character is built through daily habits.',
    everydayExample:
      'Practicing honesty on small homework mistakes so telling the truth becomes second nature in tough moments.',
  },
  golden_mean: {
    id: 'golden_mean',
    term: 'The Golden Mean',
    shortTag: 'Balanced Virtue',
    framework: 'virtue',
    plainDefinition:
      'Aristotle’s idea that every virtue sits in a healthy balance between two extremes—too little and too much. Courage sits between cowardice (too little) and recklessness (too much).',
    everydayExample:
      'Speaking up calmly about an unfair rule (courage) instead of staying silent (cowardice) or shouting insults (recklessness).',
  },
  autonomous_routing: {
    id: 'autonomous_routing',
    term: 'Autonomous Routing',
    shortTag: 'Self-Driving Decisions',
    plainDefinition:
      'How self-driving vehicles use software rules to pick paths and react in split-second emergencies when humans cannot grab the wheel in time.',
    everydayExample:
      'Programmers deciding before a car ever leaves the factory how its sensors should prioritize safety on a slick road.',
  },
  algorithmic_bias: {
    id: 'algorithmic_bias',
    term: 'Algorithmic Bias',
    shortTag: 'Unfair Software Patterns',
    plainDefinition:
      'When a computer program makes unfair decisions because the historical data it learned from already contained human prejudice or missing groups.',
    everydayExample:
      'A scholarship app that scores students lower simply because their neighborhood had fewer past applicants.',
  },
  triage: {
    id: 'triage',
    term: 'Triage',
    shortTag: 'Emergency Prioritizing',
    plainDefinition:
      'A medical sorting system used during emergencies when there are more patients than doctors or supplies, deciding who receives care first.',
    everydayExample:
      'In a crowded ER after a storm, treating a patient who cannot breathe before someone with a sprained wrist.',
  },
  informed_consent: {
    id: 'informed_consent',
    term: 'Informed Consent',
    shortTag: 'Honest Permission',
    plainDefinition:
      'Making sure a person clearly understands the risks, benefits, and alternatives before they agree to a medical treatment or data collection.',
    everydayExample:
      'A doctor explaining in plain words that a new medicine is still experimental before asking a family to sign up.',
  },
  whistleblowing: {
    id: 'whistleblowing',
    term: 'Whistleblowing',
    shortTag: 'Reporting Hidden Harm',
    plainDefinition:
      'When someone inside an organization speaks out publicly or to regulators to stop unsafe, illegal, or dishonest practices—even if they signed a secrecy agreement.',
    everydayExample:
      'A lab technician alerting town residents when their employer tries to hide unsafe water test results.',
  },
  public_trust: {
    id: 'public_trust',
    term: 'Public Trust',
    shortTag: 'Community Confidence',
    plainDefinition:
      'How much citizens believe that leaders, institutions, and technologies are honest, fair, and looking out for everyone’s safety.',
    everydayExample:
      'When a city explains its budget choices openly, residents are more willing to cooperate during hard times.',
  },
};
