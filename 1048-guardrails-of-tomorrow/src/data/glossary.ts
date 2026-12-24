import type { GlossaryEntry } from '../types';

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Biometric Data',
    plainTitle: 'Biometric Data (Body-Based ID)',
    definition:
      'Unique physical traits—like your face shape, fingerprints, or voiceprint—used by computers to recognize who you are.',
    example:
      'Unlike a password, you cannot reset your face or fingerprint if a database gets leaked.',
  },
  {
    term: 'Informed Consent',
    plainTitle: 'Informed Consent (Clear Permission)',
    definition:
      'Saying "yes" only after someone explains—in plain words—what data they collect, why they need it, and what happens if you say "no."',
    example:
      'A school form that clearly asks parents and students before turning on a new camera feature.',
  },
  {
    term: 'Algorithmic Bias',
    plainTitle: 'Algorithmic Bias (Unfair Computer Patterns)',
    definition:
      'When a computer program treats some groups of people less fairly because it learned from incomplete or lopsided past examples.',
    example:
      'A face scanner trained mostly on adult faces that makes more mistakes on kids or darker skin tones.',
  },
  {
    term: 'Synthetic Media',
    plainTitle: 'Synthetic Media (AI-Made Audio or Video)',
    definition:
      'Voices, photos, or videos created or edited by AI rather than recorded directly from a real person.',
    example:
      'An AI voice clone that can read a book aloud—or pretend to be a principal making a fake announcement.',
  },
  {
    term: 'Genetic Screening',
    plainTitle: 'Genetic Screening (DNA Health Check)',
    definition:
      'Testing a tiny saliva or blood sample to look for inherited health clues written in a person’s DNA.',
    example:
      'Spotting a treatable heart condition early so doctors can keep a student athlete safe.',
  },
  {
    term: 'Data Broker',
    plainTitle: 'Data Broker (Information Reseller)',
    definition:
      'A company that collects personal information from apps or records and sells it to advertisers, insurers, or other organizations.',
    example:
      'When health-app quiz answers get sold to outside marketing companies without users realizing it.',
  },
  {
    term: 'Human-in-the-Loop',
    plainTitle: 'Human-in-the-Loop (Real Person Review)',
    definition:
      'A safety rule requiring a trained person to check and approve important AI decisions before they affect someone’s life.',
    example:
      'A hiring manager reading an application themselves instead of letting software reject it automatically.',
  },
  {
    term: 'Audit Trail',
    plainTitle: 'Audit Trail (Accountability Log)',
    definition:
      'A tamper-proof record showing who used a tech system, when they used it, and why—so mistakes can be caught and fixed.',
    example:
      'Flight logs for emergency drones so residents can verify cameras were only on during actual rescues.',
  },
  {
    term: 'Privacy Impact Assessment',
    plainTitle: 'Privacy Impact Assessment (Safety Check Before Launch)',
    definition:
      'A structured checklist teams fill out before launching a new technology to spot privacy risks and fix them early.',
    example:
      'Checking how long hospital DNA records are stored and who has the encryption key.',
  },
  {
    term: 'Public Comment Period',
    plainTitle: 'Public Comment Period (Community Listening Window)',
    definition:
      'An official time when students, families, and neighbors can read a draft rule and suggest changes before leaders vote.',
    example:
      'A city council posting a draft hiring-AI rule online for 30 days so local workers can share concerns.',
  },
  {
    term: 'Autonomous System',
    plainTitle: 'Autonomous System (Self-Steering Tech)',
    definition:
      'A machine or software that uses sensors and rules to navigate or act on its own without a human steering every second.',
    example:
      'A medical delivery drone that charts a safe path around trees and buildings to deliver a defibrillator.',
  },
];

export function findGlossaryEntry(term: string): GlossaryEntry | undefined {
  const lower = term.toLowerCase();
  return GLOSSARY_ENTRIES.find((g) => g.term.toLowerCase() === lower);
}

/**
 * Wraps known plain-language glossary terms in clickable <button class="term-link"> elements.
 */
export function linkGlossaryTerms(text: string): string {
  let html = escapeHtml(text);
  // Sort longest first so multi-word terms match before substrings
  const sorted = [...GLOSSARY_ENTRIES].sort((a, b) => b.term.length - a.term.length);
  for (const entry of sorted) {
    const escaped = entry.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b(${escaped})\\b`, 'gi');
    html = html.replace(
      regex,
      `<span role="button" tabindex="0" class="term-link interactive" data-term="${escapeHtml(entry.term)}" title="Tap for plain-language definition">$1</span>`,
    );
  }
  return html;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
