import type {
  AuditBadgeDef,
  ClueDef,
  ClueId,
  DisclosureEntry,
  MediaQuestionDef,
  TutorialStep,
  VerdictOption,
} from '../types';

export const CASE_1_DURATION_SECONDS = 180; // 3:00 before the Public Town Meeting Broadcast

export const MEDIA_QUESTIONS: MediaQuestionDef[] = [
  {
    id: 'q1',
    number: 1,
    question: 'Who made this?',
    clueId: 'byline',
    shortAnswer: 'Written by a paid PR consultant, not an independent reporter.',
  },
  {
    id: 'q2',
    number: 2,
    question: 'Who paid for it?',
    clueId: 'sponsor',
    shortAnswer: 'Apex Land Group paid $18,500 for this undisclosed "Spotlight" story.',
  },
  {
    id: 'q3',
    number: 3,
    question: 'What is the purpose & target?',
    clueId: 'headline',
    shortAnswer: 'Persuade local families before tonight’s Town Council vote.',
  },
  {
    id: 'q4',
    number: 4,
    question: 'What techniques persuade?',
    clueId: 'photo',
    shortAnswer: 'Photo cropping hid protesters and a bulldozer on the right side.',
  },
  {
    id: 'q5',
    number: 5,
    question: 'What was left out?',
    clueId: 'counterdata',
    shortAnswer: 'Omitted park loss (12 acres), +35% school traffic, and 3 displaced shops.',
  },
];

export const CASE_1_CLUES: Record<ClueId, ClueDef> = {
  byline: {
    id: 'byline',
    label: 'Byline & Author',
    questionId: 'q1',
    revealNote:
      'Audit Note: Derek Vance is listed as a "Special Contributor"—our newsroom records show he is a public relations consultant hired by real estate developers, not an independent journalist!',
    concept: {
      id: 'concept_byline',
      term: 'Byline & Authorship',
      questionLabel: 'Core Question #1: Who made this?',
      plainDefinition:
        'A byline tells you who wrote a news story. Checking the author’s job or background helps you spot if they are an independent reporter or someone hired to promote a product or project.',
      realWorldTip:
        'Before trusting an article or video, tap the creator’s name. Ask: Are they an independent journalist, an expert, or a paid promoter?',
    },
    points: 200,
  },
  sponsor: {
    id: 'sponsor',
    label: 'Hidden Sponsorship',
    questionId: 'q2',
    requiresCrossReference: true,
    revealNote:
      'Funding Trail Linked! "Oakridge Civic Partners" is funded by $18,500 from Apex Land Group—the exact real estate developer building Greenfield Plaza.',
    concept: {
      id: 'concept_sponsor',
      term: 'Undisclosed Sponsor & Funding Trail',
      questionLabel: 'Core Question #2: Who paid for it?',
      plainDefinition:
        'Sometimes an advertisement is dressed up to look like a regular news article (called "sponsored content"). When the real payer hides behind a friendly-sounding group name, readers are misled.',
      realWorldTip:
        'Look for small labels like "Partner Content," "Presented By," or "Promoted," and trace who actually funds the group!',
    },
    points: 300,
  },
  headline: {
    id: 'headline',
    label: 'Headline & Framing',
    questionId: 'q3',
    revealNote:
      'Framing Check: Calling the project "A Win for Everyone!" right before tonight’s Town Council vote uses loaded language to steer undecided parents and homeowners.',
    concept: {
      id: 'concept_framing',
      term: 'Purpose, Target Audience & Loaded Language',
      questionLabel: 'Core Question #3: What is the purpose & who is the target?',
      plainDefinition:
        'Headlines are written to grab attention and set a mood. "Loaded language" uses big emotional claims ("A Win for Everyone!") instead of neutral facts to push a specific audience to agree.',
      realWorldTip:
        'Ask yourself: Is this headline trying to inform me calmly, or push me to feel excited, angry, or rushed into a decision?',
    },
    points: 200,
  },
  photo: {
    id: 'photo',
    label: 'Cropped Photo Context',
    questionId: 'q4',
    revealNote:
      'Photo Uncropped! The original wide shot reveals dozens of local residents holding "SAVE OUR PARK" and "TOO MUCH TRAFFIC" signs right beside a yellow bulldozer.',
    concept: {
      id: 'concept_cropping',
      term: 'Photo Cropping & Visual Framing',
      questionLabel: 'Core Question #4: What techniques are used to persuade?',
      plainDefinition:
        'Cropping cuts off the edges of a photo. By cutting out protesters or construction equipment, a single photograph can make a controversial event look calm and popular.',
      realWorldTip:
        'Remember that every photo shows only what fits inside the camera frame. Always wonder: What might be standing just outside the edges?',
    },
    points: 250,
  },
  counterdata: {
    id: 'counterdata',
    label: 'Omitted Counter-Data',
    questionId: 'q5',
    revealNote:
      'Missing Data Found! The official Town Planning Report warns the plaza removes 12 acres of Willow Creek Park, adds +35% rush-hour traffic near Oakridge Middle School, and displaces 3 family shops.',
    concept: {
      id: 'concept_omitted',
      term: 'Omitted Counter-Data (Cherry-Picking)',
      questionLabel: 'Core Question #5: What was left out?',
      plainDefinition:
        'Cherry-picking means sharing only the numbers that sound good ("40 new jobs!") while leaving out important downsides or opposing viewpoints.',
      realWorldTip:
        'When a post highlights one exciting statistic, ask: What costs, trade-offs, or other voices are missing from this story?',
    },
    points: 250,
  },
};

export const DISCLOSURE_ENTRIES: DisclosureEntry[] = [
  {
    id: 'disc_utilities',
    date: 'Oct 04',
    amount: '$4,200',
    from: 'Apex Land Group',
    to: 'Oakridge Water & Power',
    memo: 'Standard site-survey permit fee for Parcel 14B.',
    isSponsorMatch: false,
    matchFeedback:
      'That is a normal utility permit fee—keep checking for a payment linked to the newspaper or "Civic Partners"!',
  },
  {
    id: 'disc_sponsorship',
    date: 'Oct 18',
    amount: '$18,500',
    from: 'Apex Land Group (via Oakridge Civic Partners)',
    to: 'The Oakridge Daily — Ad Desk',
    memo: '"Civic Spotlight" front-page feature package for Greenfield Plaza prior to Town Council vote.',
    isSponsorMatch: true,
    matchFeedback:
      'Direct match! Apex Land Group secretly paid $18,500 through "Oakridge Civic Partners" to run this glowing story.',
  },
  {
    id: 'disc_pr_retainer',
    date: 'Oct 12',
    amount: '$3,800',
    from: 'Apex Land Group',
    to: 'Derek Vance Communications LLC',
    memo: 'Copywriting & community outreach articles for Greenfield Plaza campaign.',
    isSponsorMatch: false,
    isBylineBonus: true,
    matchFeedback:
      'Great eye! That confirms author Derek Vance was on Apex’s payroll—now click the $18,500 newspaper payment to link the Sponsorship tag!',
  },
  {
    id: 'disc_catering',
    date: 'Oct 20',
    amount: '$950',
    from: 'Apex Land Group',
    to: 'Maple Street Bakery',
    memo: 'Coffee and pastries for ribbon-cutting photo opportunity.',
    isSponsorMatch: false,
    matchFeedback:
      'That is just catering for the photo shoot—look for a payment made directly to The Oakridge Daily!',
  },
];

export const VERDICT_OPTIONS: VerdictOption[] = [
  {
    id: 'transparent',
    title: 'Transparent & Balanced',
    description: 'Independent reporting with clear sources, full context, and no hidden funding.',
    isCorrect: false,
  },
  {
    id: 'needs_context',
    title: 'Needs Minor Context',
    description: 'Mostly independent news, just missing one or two minor details.',
    isCorrect: false,
  },
  {
    id: 'misleading_sponsored',
    title: 'Misleading / Undisclosed Sponsor',
    description: 'Paid developer promotion disguised as news—cropped photo, loaded headline, and missing counter-data.',
    isCorrect: true,
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'step_byline',
    tag: 'Step 1 of 4',
    message:
      'Welcome, Auditor! Click or tap the glowing BYLINE ("By Derek Vance") to check Question #1: Who made this?',
    targetClue: 'byline',
    targetTab: 'article',
  },
  {
    id: 'step_sponsor',
    tag: 'Step 2 of 4',
    message:
      'Great find! Now tap the SPONSORSHIP tag ("Presented by Oakridge Civic Partners") to trace who paid for this story.',
    targetClue: 'sponsor',
    targetTab: 'article',
  },
  {
    id: 'step_crossref',
    tag: 'Step 3 of 4',
    message:
      'Switch to the "Financial Disclosure" tab and click the matching payment to The Oakridge Daily to prove the Funding Trail!',
    targetTab: 'disclosure',
    targetDisclosureId: 'disc_sponsorship',
  },
  {
    id: 'step_independent',
    tag: 'Step 4 of 4',
    message:
      'You’ve got the hang of it! Inspect the Headline, Cropped Photo, and Job Stats box before the Town Meeting clock hits 0:00, then submit your Verdict!',
  },
];

export const AUDIT_BADGES: Record<string, AuditBadgeDef> = {
  funding: {
    id: 'funding',
    name: 'Funding Trail Sleuth',
    description: 'Cross-referenced financial disclosures to uncover an undisclosed sponsor.',
  },
  framer: {
    id: 'framer',
    name: 'Frame Breaker',
    description: 'Uncropped the news photograph to reveal hidden community context.',
  },
  missing_data: {
    id: 'missing_data',
    name: 'Missing-Data Detective',
    description: 'Spotted cherry-picked job stats and uncovered omitted impact data.',
  },
  five_questions: {
    id: 'five_questions',
    name: '5-Question Master',
    description: 'Answered all 5 Core Media Literacy Questions before broadcast!',
  },
};
