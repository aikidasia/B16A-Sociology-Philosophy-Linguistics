import type { GlossaryTerm } from '../types';

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'primary',
    term: 'Primary Source',
    shortDef: 'Original, firsthand data or official records.',
    plainExplanation:
      'A primary source is direct evidence created at the time of an event—like a city budget, a scientific dataset, a school board policy draft, or a court filing. Nobody has filtered or spun it yet.',
    realLifeTip:
      'Look for links to raw reports, .gov/.edu datasets, or full transcripts rather than someone summarizing them.',
    color: '#1f4e79',
  },
  {
    id: 'wire',
    term: 'Wire Report',
    shortDef: 'Straight-fact reporting written to inform, not persuade.',
    plainExplanation:
      'Wire journalism focuses on the core who, what, when, and where using verified quotes and neutral wording. Other newsrooms rely on wire reports as a factual backbone.',
    realLifeTip:
      'Notice calm headlines, named sources, and multiple dates or numbers without emotional adjectives.',
    color: '#2c6e63',
  },
  {
    id: 'expert',
    term: 'Domain Expert',
    shortDef: 'Analysis from a trained specialist who studies the topic.',
    plainExplanation:
      'A domain expert—such as a transit engineer, education researcher, or hydrologist—explains what raw data actually means and points out trade-offs or hidden risks.',
    realLifeTip:
      'Check whether the person’s background matches the topic and whether they cite peer-reviewed evidence.',
    color: '#5b3f8c',
  },
  {
    id: 'oped',
    term: 'Op-Ed (Opinion)',
    shortDef: 'A labeled argument showing one informed viewpoint.',
    plainExplanation:
      'Short for "opposite the editorial page," an op-ed is a clearly labeled opinion essay. Reading two thoughtful, opposing op-eds helps you see why reasonable people disagree on solutions.',
    realLifeTip:
      'Op-eds are valuable when paired with opposing views—just never confuse an opinion column with raw fact.',
    color: '#a3571a',
  },
  {
    id: 'clickbait',
    term: 'Clickbait & Rumor',
    shortDef: 'Sensational headlines built to spark outrage or clicks.',
    plainExplanation:
      'Clickbait uses ALL-CAPS panic, anonymous "insider" claims, or cherry-picked numbers to grab attention instead of informing you. It weakens a briefing if left inside.',
    realLifeTip:
      'Pause when a headline makes you instantly angry or shocked—check if any named data or primary source backs it up.',
    color: '#b4232c',
  },
  {
    id: 'triangulation',
    term: 'Triangulation',
    shortDef: 'Cross-checking multiple independent source types.',
    plainExplanation:
      'Just like navigators use three points to find a true location, critical readers combine primary data, wire reporting, expert context, and diverse viewpoints to see the full picture.',
    realLifeTip:
      'Never rely on a single post. Combine at least 3–5 complementary source types before forming a conclusion.',
    color: '#1b365d',
  },
  {
    id: 'consensus',
    term: 'Consensus',
    shortDef: 'Core facts that reliable, independent sources agree on.',
    plainExplanation:
      'Consensus is the shared foundation of verified facts—such as project cost, timeline, or measured test results—that hold steady across official records, wire news, and experts.',
    realLifeTip:
      'Ask: "What concrete numbers or events do both sides accept as true?"',
    color: '#8a6500',
  },
  {
    id: 'divergence',
    term: 'Divergence',
    shortDef: 'Where informed people interpret the same facts differently.',
    plainExplanation:
      'Even when everyone agrees on the facts, people may prioritize different values—like speed vs. cost, or privacy vs. convenience. Spotting divergence builds Intellectual Balance.',
    realLifeTip:
      'Look for the value trade-off behind each opinion rather than assuming one side is acting in bad faith.',
    color: '#0e6274',
  },
];

export function getGlossaryById(id: string): GlossaryTerm | undefined {
  return GLOSSARY_TERMS.find((item) => item.id === id);
}
