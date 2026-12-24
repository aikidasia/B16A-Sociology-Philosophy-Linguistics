import type { ConceptGuide, DeskId, RoundData, TutorialStep } from '../types';

export const DESK_META: Record<
  DeskId,
  { name: string; shortName: string; discipline: string; colorHex: string; colorNum: number; icon: string }
> = {
  psych: {
    name: 'Psychology Desk',
    shortName: 'Psychology',
    discipline: 'Cognitive Framing',
    colorHex: '#f59e0b',
    colorNum: 0xf59e0b,
    icon: '🧠',
  },
  media: {
    name: 'Media Literacy Desk',
    shortName: 'Media Audit',
    discipline: 'Misinformation Audit',
    colorHex: '#22d3ee',
    colorNum: 0x22d3ee,
    icon: '🔍',
  },
  ethics: {
    name: 'Philosophy & Ethics Desk',
    shortName: 'Ethics',
    discipline: 'Veil of Ignorance',
    colorHex: '#c084fc',
    colorNum: 0xc084fc,
    icon: '⚖️',
  },
  ling: {
    name: 'Linguistics & Sociology Desk',
    shortName: 'Linguistics',
    discipline: 'Jargon & Outreach',
    colorHex: '#34d399',
    colorNum: 0x34d399,
    icon: '🌐',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 0,
    title: 'Welcome to Civic Truth Lab',
    body: 'You are Metrovale’s Civic Humanities Director. Our city is voting on Measure T-7: adding electric shuttles and AI-managed bus lanes. Your mission is to help every resident make a calm, well-informed choice.',
  },
  {
    id: 1,
    title: 'Watch the City’s Vital Meters',
    body: 'At the top, track Public Trust (raise it high!), Polarization (lower it so neighbors listen instead of arguing), and Voter Readiness (fills as you finish all 4 desks across 4 campaign rounds).',
  },
  {
    id: 2,
    title: 'Four Interconnected Humanities Desks',
    body: 'Around the central City Holo-Table sit four glowing stations: Media Audit (cyan), Psychology (amber), Ethics (violet), and Linguistics (emerald). Each desk unlocks a real-world Policy Brief when completed.',
  },
  {
    id: 3,
    title: 'Your First Assignment: Psychology Desk',
    body: 'Click or tap the glowing amber Psychology Desk (top-right on the studio floor, or in the bottom dock) to reframe an alarming transit rumor into calm, evidence-based language!',
    highlightDesk: 'psych',
    actionRequired: true,
  },
];

export const CONCEPT_GUIDES: Record<DeskId, ConceptGuide> = {
  psych: {
    id: 'concept_psych',
    desk: 'psych',
    kicker: 'New Concept · Psychology',
    title: 'What Is Cognitive Framing?',
    plainDefinition:
      'Cognitive framing is how the exact same fact feels totally different depending on the words and emotions wrapped around it. Alarmist or "us-vs-them" framing triggers fear and anger, making people stop listening.',
    realWorldExample:
      'Everyday example: Saying "90% of buses arrive on time" feels reassuring, while "1 in 10 buses fails you every day!" uses the same math to spark outrage. Use the sliders to find a calm, honest, community-minded tone.',
    ctaLabel: 'Got it — Open Psychology Desk',
  },
  media: {
    id: 'concept_media',
    desk: 'media',
    kicker: 'New Concept · Media Literacy',
    title: 'What Is Algorithmic Amplification?',
    plainDefinition:
      'Social media algorithms promote posts that get fast, emotional reactions—even if the post uses cherry-picked numbers, missing sources, or automated bot accounts to look more popular than it really is.',
    realWorldExample:
      'Everyday example: A video shared 40,000 times in 10 minutes might be boosted by coordinated bots or a cropped chart. Auditing the tactics and adding primary sources helps voters see the full picture.',
    ctaLabel: 'Got it — Open Media Audit Desk',
  },
  ethics: {
    id: 'concept_ethics',
    desk: 'ethics',
    kicker: 'New Concept · Philosophy & Ethics',
    title: 'What Is the Veil of Ignorance?',
    plainDefinition:
      'Proposed by philosopher John Rawls, the Veil of Ignorance is a fairness test: imagine designing city rules without knowing your own age, income, job, or ability. You would naturally make sure every group is treated fairly!',
    realWorldExample:
      'Everyday example: If you didn’t know whether you’d be a wheelchair rider, a senior on a fixed income, or a busy commuter, you’d add accessibility and fare-cap clauses before approving a new transit rule.',
    ctaLabel: 'Got it — Open Ethics Desk',
  },
  ling: {
    id: 'concept_ling',
    desk: 'ling',
    kicker: 'New Concept · Linguistics & Sociology',
    title: 'Why Translate Legal Jargon?',
    plainDefinition:
      'Jargon is specialized legal or technical wording that only experts easily understand. When ballot measures are packed with jargon or printed in only one language, whole neighborhoods get left out of democracy.',
    realWorldExample:
      'Everyday example: Replacing "municipal right-of-way preemption" with "giving buses a clear green-light lane" lets students, parents, and multilingual families vote with confidence.',
    ctaLabel: 'Got it — Open Linguistics Desk',
  },
};

export const ROUNDS: RoundData[] = [
  // ================= ROUND 1 =================
  {
    index: 0,
    badge: 'Round 1 of 4',
    title: 'Rumors on the Bus Line',
    cityPulse: 'Measure T-7 was just announced. Flyers and viral posts are already heating up neighborhood group chats.',
    psych: {
      id: 'r1_psych',
      roundIndex: 0,
      title: 'Reframe the Downtown Shuttle Flyer',
      sourceLabel: 'Viral Neighborhood Flyer',
      originalQuote:
        '"WARNING: City Hall’s robot buses will DESTROY neighborhood parking and trap commuters in endless gridlock while downtown elites laugh!"',
      slider1Label: ['Alarmist / Fear', 'Evidence-Based / Calm'],
      slider2Label: ['Us-vs-Them', 'Shared Community'],
      target1: [68, 92],
      target2: [68, 95],
      previews: {
        low: '"WARNING: Robot buses will wreck your street parking while downtown planners ignore working families!"',
        mid: '"Measure T-7 adds electric shuttles on 3 corridors, though some drivers worry about losing curbside spots."',
        balanced:
          '"Measure T-7 proposes electric shuttles on 3 busy corridors to cut commute times by 18%, while keeping 94% of residential parking and adding public review."',
      },
      successNote:
        'Replacing fear triggers and "us-vs-them" blame with concrete data (18% faster commutes, 94% parking kept) lowers defensiveness and invites real conversation.',
      brief: {
        id: 'brief_r1_psych',
        roundIndex: 0,
        desk: 'psych',
        title: 'Debiasing Loss-Aversion Framing',
        summary: 'People react twice as strongly to feared losses as to equal gains. Presenting clear facts alongside shared community goals keeps civic debates constructive.',
        keyTerm: 'Cognitive Framing',
        keyDefinition: 'Shaping how an audience interprets facts through word choice, emotional tone, and perspective.',
      },
    },
    media: {
      id: 'r1_media',
      roundIndex: 0,
      title: 'Audit the "Empty Bus" Viral Video',
      handle: '@MetroAlertNow · 42.8K shares in 11 mins',
      viralStat: '⚡ Bot-like share spike detected',
      postBody:
        '"PROOF Measure T-7 is a total waste! Look at this brand-new electric bus with ZERO passengers on Oak Ave! No source needed—just use your eyes! #CancelT7"',
      tactics: [
        { id: 'cherry', label: 'Cherry-Picked Snapshot (filmed at 5:15 AM test run)', isPresent: true },
        { id: 'bots', label: 'Bot Amplification (42.8K shares in 11 mins)', isPresent: true },
        { id: 'nosource', label: 'Missing Primary Source / Timestamp', isPresent: true },
        { id: 'satire', label: 'Labeled Comedy Satire', isPresent: false },
      ],
      actions: [
        {
          id: 'ignore',
          label: 'Leave it alone — people will figure it out',
          isBest: false,
          feedback: 'Unchecked viral clips spread 6× faster than corrections. Adding verified context early helps voters.',
        },
        {
          id: 'context',
          label: 'Attach Transit Log Timestamp & Flag Bot Spike',
          isBest: true,
          feedback: 'Spot on! Showing the 5:15 AM pre-service safety test log and flagging coordinated bot shares restores clarity without attacking viewers.',
        },
        {
          id: 'delete_all',
          label: 'Post an angry reply calling sharers gullible',
          isBest: false,
          feedback: 'Shaming people increases polarization and makes them double down instead of checking the facts.',
        },
      ],
      explanation:
        'The clip was filmed during a 5:15 AM driver safety test before passenger service began, then boosted by automated accounts.',
      brief: {
        id: 'brief_r1_media',
        roundIndex: 0,
        desk: 'media',
        title: 'Spotting Out-of-Context Media',
        summary: 'Always check when and where a viral clip was recorded, and watch for unnatural sharing spikes driven by automated accounts.',
        keyTerm: 'Algorithmic Amplification',
        keyDefinition: 'When platform ranking systems rapidly push high-outrage posts to huge audiences.',
      },
    },
    ethics: {
      id: 'r1_ethics',
      roundIndex: 0,
      title: 'Fairness Test: Express Shuttle Stops',
      proposedRule:
        'Draft Rule 1A: Place new AI-routed electric shuttle stops only in high-fare downtown tech zones to pay off costs faster.',
      residents: [
        { id: 'commuter', name: 'Maya · Commuter', role: 'Downtown office worker', baseImpact: 'fair', baseNote: 'Fast ride to work.' },
        { id: 'senior', name: 'Mr. Alvarez · Senior', role: 'Eastside retired teacher', baseImpact: 'excluded', baseNote: 'No shuttle stop near clinic.' },
        { id: 'student', name: 'Devon · High Schooler', role: 'Southside student', baseImpact: 'strained', baseNote: 'Must transfer twice to school.' },
        { id: 'wheelchair', name: 'Priya · Accessibility Rider', role: 'Uses power wheelchair', baseImpact: 'excluded', baseNote: 'Old buses lack level boarding.' },
      ],
      clauses: [
        {
          id: 'c_clinic',
          label: 'Add Eastside Clinic & School Loop',
          description: 'Guarantees stops at community clinics and public schools in every ward.',
          helps: { senior: 'fair', student: 'fair' },
          isRecommended: true,
        },
        {
          id: 'c_level',
          label: 'Mandate Level-Boarding Ramps on All Shuttles',
          description: 'Every new vehicle includes automated low-floor ramps and audio stop announcements.',
          helps: { wheelchair: 'fair' },
          isRecommended: true,
        },
        {
          id: 'c_vip',
          label: 'Offer Priority Wi-Fi for Express Pass Holders',
          description: 'Adds faster Wi-Fi for premium monthly subscribers.',
          helps: { commuter: 'fair' },
          isRecommended: false,
        },
      ],
      maxClauses: 2,
      successNote:
        'Under the Veil of Ignorance, you protected seniors, students, and riders with disabilities—not just the highest-paying downtown commuters!',
      brief: {
        id: 'brief_r1_ethics',
        roundIndex: 0,
        desk: 'ethics',
        title: 'Applying the Veil of Ignorance',
        summary: 'Testing a transit map without knowing which neighborhood you live in quickly reveals service gaps affecting seniors, students, and riders with disabilities.',
        keyTerm: 'Veil of Ignorance',
        keyDefinition: 'A philosophical thought experiment for designing fair rules without knowing your own place in society.',
      },
    },
    ling: {
      id: 'r1_ling',
      roundIndex: 0,
      title: 'Translate the Shuttle Launch Clause',
      clauseParts: [
        'Measure T-7 authorizes ',
        { jargonId: 'j1' },
        ' along main avenues and provides ',
        { jargonId: 'j2' },
        ' for qualifying households.',
      ],
      jargonItems: [
        {
          id: 'j1',
          term: 'municipal right-of-way preemption',
          options: [
            { id: 'a', text: 'green-light priority lanes for buses and shuttles', isClear: true },
            { id: 'b', text: 'statutory vehicular corridor exclusivity', isClear: false },
            { id: 'c', text: 'banning all family cars from the city', isClear: false },
          ],
        },
        {
          id: 'j2',
          term: 'means-tested fare-abatement subsidies',
          options: [
            { id: 'a', text: 'discounted bus passes for lower-income families', isClear: true },
            { id: 'b', text: 'fiscal revenue redistribution credits', isClear: false },
            { id: 'c', text: 'extra taxes on bus riders', isClear: false },
          ],
        },
      ],
      outreachChannels: [
        { id: 'es', label: 'Spanish & Mandarin Printed Guides', recommended: true },
        { id: 'audio', label: 'Large-Print & Audio Library Editions', recommended: true },
        { id: 'pdf', label: 'Legal-Only 80-Page PDF', recommended: false },
      ],
      successNote:
        'Clear everyday wording plus multilingual and audio guides ensure parents, students, and seniors all understand what Measure T-7 actually does!',
      brief: {
        id: 'brief_r1_ling',
        roundIndex: 0,
        desk: 'ling',
        title: 'Plain Language Builds Civic Access',
        summary: 'Replacing dense legal phrases with accurate everyday words—and sharing them in community languages—turns confusing ballots into informed votes.',
        keyTerm: 'Legal Jargon',
        keyDefinition: 'Technical legal phrasing that can unintentionally exclude everyday readers from civic decisions.',
      },
    },
  },

  // ================= ROUND 2 =================
  {
    index: 1,
    badge: 'Round 2 of 4',
    title: 'Viral Feeds & Algorithm Waves',
    cityPulse: 'A manipulated budget chart is trending online, and neighborhood groups are blaming each other over bus lane funding.',
    psych: {
      id: 'r2_psych',
      roundIndex: 1,
      title: 'Reframe the Tax-Split Radio Script',
      sourceLabel: 'Talk-Radio Call-In Script',
      originalQuote:
        '"Suburban families are getting ROBBED blind to pay for shiny tech toys that only downtown hipsters will ever ride!"',
      slider1Label: ['Outrage / Blame', 'Calm / Fact-Checked'],
      slider2Label: ['Suburb vs. City', 'One Connected Metro'],
      target1: [70, 95],
      target2: [70, 95],
      previews: {
        low: '"Suburban taxpayers are being forced to fund downtown tech toys they will never use!"',
        mid: '"Measure T-7 uses a shared regional fund, though people disagree about which neighborhoods benefit first."',
        balanced:
          '"Measure T-7 invests across all 5 wards—linking suburban park-and-ride hubs to downtown jobs and hospitals—with an independent public budget tracker."',
      },
      successNote:
        'Moving from regional rivalry ("suburbs vs. downtown") to shared benefits ("all 5 wards connected") reduces group polarization.',
      brief: {
        id: 'brief_r2_psych',
        roundIndex: 1,
        desk: 'psych',
        title: 'Overcoming In-Group vs. Out-Group Bias',
        summary: 'Social psychology shows that framing a policy as "us vs. them" hardens tribal divides. Highlighting shared neighborhood goals builds cooperation.',
        keyTerm: 'In-Group Bias',
        keyDefinition: 'The tendency to favor people we see as part of our own group while viewing outsiders with suspicion.',
      },
    },
    media: {
      id: 'r2_media',
      roundIndex: 1,
      title: 'Audit the Truncated Budget Graph',
      handle: '@CivicWatchDaily · 19.4K reposts',
      viralStat: '📊 Altered Y-axis detected',
      postBody:
        '"SHOCKING: Bus maintenance costs SKYROCKETED 500% after electric pilots! (Graph Y-axis starts at $9.8M and ends at $10.0M—making a 2% rise look like a cliff!)"',
      tactics: [
        { id: 'axis', label: 'Misleading Truncated Y-Axis Chart', isPresent: true },
        { id: 'exag', label: 'Sensationalized Headline ("500% Skyrocket")', isPresent: true },
        { id: 'peer', label: 'Peer-Reviewed Independent Audit', isPresent: false },
      ],
      actions: [
        {
          id: 'rechart',
          label: 'Publish Zero-Baseline Chart & Full City Ledger',
          isBest: true,
          feedback: 'Great media literacy! Showing the honest 0-to-$12M axis reveals the actual 2% seasonal change clearly.',
        },
        {
          id: 'hide',
          label: 'Block everyone who shared the chart',
          isBest: false,
          feedback: 'Blocking viewers without showing the accurate chart fuels suspicion instead of teaching chart literacy.',
        },
      ],
      explanation:
        'Cropping a graph’s vertical axis is a classic visual trick that makes tiny differences look dramatic.',
      brief: {
        id: 'brief_r2_media',
        roundIndex: 1,
        desk: 'media',
        title: 'Visual Literacy & Truncated Axes',
        summary: 'Always inspect the numbers on a chart’s vertical axis. A cropped baseline can turn a 2% shift into a scary-looking cliff.',
        keyTerm: 'Truncated Axis',
        keyDefinition: 'Starting a graph above zero to visually exaggerate small changes in data.',
      },
    },
    ethics: {
      id: 'r2_ethics',
      roundIndex: 1,
      title: 'Fairness Test: Night-Shift AI Routing',
      proposedRule:
        'Draft Rule 2B: Let the AI shut off low-ridership bus routes after 9 PM automatically to save electricity.',
      residents: [
        { id: 'commuter', name: 'Maya · Commuter', role: '9-to-5 office schedule', baseImpact: 'fair', baseNote: 'Already home by 6 PM.' },
        { id: 'gig', name: 'Carlos · Night-Shift Nurse & Gig Worker', role: 'Hospital shift ends at 11 PM', baseImpact: 'excluded', baseNote: 'Stranded without safe late ride.' },
        { id: 'student', name: 'Devon · Evening Study', role: 'Library & evening shift', baseImpact: 'strained', baseNote: 'Long dark walk home.' },
        { id: 'senior', name: 'Mr. Alvarez · Senior', role: 'Evening family dinners', baseImpact: 'strained', baseNote: 'Limited safe evening mobility.' },
      ],
      clauses: [
        {
          id: 'c_ondemand',
          label: 'Guarantee On-Demand Micro-Shuttles After 9 PM',
          description: 'Replaces empty large buses with smaller electric vans that still serve every late-night stop within 12 minutes.',
          helps: { gig: 'fair', student: 'fair', senior: 'fair' },
          isRecommended: true,
        },
        {
          id: 'c_cutoff',
          label: 'Save Energy by Ending Service at 8:30 PM',
          description: 'Cuts power bills slightly but leaves late workers without transit.',
          helps: {},
          isRecommended: false,
        },
      ],
      maxClauses: 1,
      successNote:
        'Smart ethical engineering! On-demand electric micro-shuttles save energy *and* keep night-shift workers, students, and seniors safely connected.',
      brief: {
        id: 'brief_r2_ethics',
        roundIndex: 1,
        desk: 'ethics',
        title: 'Protecting Essential Night-Shift Riders',
        summary: 'Pure efficiency algorithms often overlook small groups with vital needs. Ethical policy pairs energy savings with universal late-night access.',
        keyTerm: 'Algorithmic Equity',
        keyDefinition: 'Ensuring automated systems serve all community members fairly, not only the largest or wealthiest groups.',
      },
    },
    ling: {
      id: 'r2_ling',
      roundIndex: 1,
      title: 'Translate the AI Data Privacy Notice',
      clauseParts: [
        'Shuttle sensors use ',
        { jargonId: 'j1' },
        ' and enforce ',
        { jargonId: 'j2' },
        ' so riders stay protected.',
      ],
      jargonItems: [
        {
          id: 'j1',
          term: 'anonymized edge-telemetry aggregation',
          options: [
            { id: 'a', text: 'counting riders without saving faces or names', isClear: true },
            { id: 'b', text: 'decentralized biometric node ingestion', isClear: false },
            { id: 'c', text: 'posting rider photos on city websites', isClear: false },
          ],
        },
        {
          id: 'j2',
          term: 'zero-retention third-party non-monetization',
          options: [
            { id: 'a', text: 'never selling or keeping personal rider data', isClear: true },
            { id: 'b', text: 'commercial data-brokerage exclusion covenants', isClear: false },
            { id: 'c', text: 'selling ride logs to advertisers', isClear: false },
          ],
        },
      ],
      outreachChannels: [
        { id: 'vi', label: 'Vietnamese & Arabic Community Radio', recommended: true },
        { id: 'youth', label: 'Student Civic Visual Explainer', recommended: true },
        { id: 'footnote', label: 'Tiny 6pt Back-Page Footnote', recommended: false },
      ],
      successNote:
        'Residents immediately feel safer when privacy promises are written in plain, verifiable English and shared across community radio and schools!',
      brief: {
        id: 'brief_r2_ling',
        roundIndex: 1,
        desk: 'ling',
        title: 'Transparent Privacy Communication',
        summary: 'When people can’t understand a privacy policy, they assume the worst. Plain language builds earned trust.',
        keyTerm: 'Inclusive Outreach',
        keyDefinition: 'Sharing civic information in the languages, formats, and local channels real communities actually use.',
      },
    },
  },

  // ================= ROUND 3 =================
  {
    index: 2,
    badge: 'Round 3 of 4',
    title: 'AI Routing & Fairness Rules',
    cityPulse: 'With election week approaching, residents are asking tough questions about AI safety, job transitions, and algorithmic bias.',
    psych: {
      id: 'r3_psych',
      roundIndex: 2,
      title: 'Reframe the Driver Automation Debate',
      sourceLabel: 'Community Forum Poster',
      originalQuote:
        '"AI algorithms are coming to REPLACE human bus drivers overnight and hand our streets to soulless machines!"',
      slider1Label: ['Panic / Catastrophe', 'Grounded / Solution-Focused'],
      slider2Label: ['Human vs. Machine', 'Human-Centered Partnership'],
      target1: [70, 95],
      target2: [70, 95],
      previews: {
        low: '"Soulless AI machines are taking over our streets and firing veteran drivers overnight!"',
        mid: '"Measure T-7 introduces AI routing tools, which may change some transit jobs over time."',
        balanced:
          '"Measure T-7 keeps trained human Transit Ambassadors on every shuttle and funds paid upskilling so current drivers lead safety and rider support."',
      },
      successNote:
        'Acknowledging real job worries while showing concrete human-centered safeguards calms anxiety and builds trust.',
      brief: {
        id: 'brief_r3_psych',
        roundIndex: 2,
        desk: 'psych',
        title: 'Validating Concerns Without Panic',
        summary: 'Empathy plus concrete plans works far better than dismissing fears or stoking catastrophe.',
        keyTerm: 'Catastrophizing',
        keyDefinition: 'Framing a manageable challenge as an unavoidable disaster, which spikes stress and blocks problem-solving.',
      },
    },
    media: {
      id: 'r3_media',
      roundIndex: 2,
      title: 'Audit the Synthetic Quote Graphic',
      handle: '@MetroRumors247 · 31.2K shares',
      viralStat: '⚠️ Unverified quote card',
      postBody:
        '"BREAKING QUOTE from Transit Chief: \'We don’t care if buses skip older neighborhoods, the AI decides everything!\' — Share before they delete it!"',
      tactics: [
        { id: 'fakequote', label: 'Fabricated / Out-of-Context Quote Graphic', isPresent: true },
        { id: 'urgency', label: 'False Urgency ("Share before they delete it!")', isPresent: true },
        { id: 'transcript', label: 'Linked Official Town Hall Transcript', isPresent: false },
      ],
      actions: [
        {
          id: 'verify',
          label: 'Link Full Town Hall Video & Public Transcript',
          isBest: true,
          feedback: 'Excellent! Linking the full unedited transcript shows the quote was fabricated and teaches voters to check primary recordings.',
        },
        {
          id: 'repost',
          label: 'Quote-tweet it with "Is this true?!"',
          isBest: false,
          feedback: 'Amplifying unverified rumors—even to ask questions—feeds the algorithm and spreads the falsehood further.',
        },
      ],
      explanation:
        'Urgent "share before it’s deleted!" prompts are designed to bypass your critical thinking before you verify the source.',
      brief: {
        id: 'brief_r3_media',
        roundIndex: 2,
        desk: 'media',
        title: 'Resisting False Urgency',
        summary: 'Phrases like "share before they delete this" exploit emotion to stop you from checking primary transcripts or recordings.',
        keyTerm: 'Primary Source Verification',
        keyDefinition: 'Checking the original recording, document, or dataset instead of trusting a screenshot or meme.',
      },
    },
    ethics: {
      id: 'r3_ethics',
      roundIndex: 2,
      title: 'Fairness Test: Surge-Pricing AI Algorithm',
      proposedRule:
        'Draft Rule 3C: Allow AI to raise shuttle fares automatically during rainstorms and rush hour to balance demand.',
      residents: [
        { id: 'commuter', name: 'Maya · Commuter', role: 'Salaried worker', baseImpact: 'strained', baseNote: 'Unpredictable weekly budget.' },
        { id: 'gig', name: 'Carlos · Hourly Worker', role: 'Fixed hourly wage', baseImpact: 'excluded', baseNote: 'Cannot afford sudden 3× rain fares.' },
        { id: 'student', name: 'Devon · High Schooler', role: 'Student allowance', baseImpact: 'excluded', baseNote: 'Priced out during rainy mornings.' },
        { id: 'senior', name: 'Mr. Alvarez · Senior', role: 'Fixed pension', baseImpact: 'excluded', baseNote: 'Stranded during bad weather.' },
      ],
      clauses: [
        {
          id: 'c_cap',
          label: 'Ban Weather Surge Pricing & Cap All Fares',
          description: 'Keeps fares flat and predictable in rain, heatwaves, and rush hour, with free student and senior passes.',
          helps: { commuter: 'fair', gig: 'fair', student: 'fair', senior: 'fair' },
          isRecommended: true,
        },
        {
          id: 'c_surge',
          label: 'Allow 2.5× Rainstorm Surge Fees',
          description: 'Raises extra revenue during storms at riders’ expense.',
          helps: {},
          isRecommended: false,
        },
      ],
      maxClauses: 1,
      successNote:
        'Through the Veil of Ignorance, flat predictable fares protect everyone when they need transit most—especially during bad weather!',
      brief: {
        id: 'brief_r3_ethics',
        roundIndex: 2,
        desk: 'ethics',
        title: 'Fair Pricing Over Algorithmic Surges',
        summary: 'Public transit is a shared civic utility. Capping fares ensures bad weather never prices working families, students, or seniors off the bus.',
        keyTerm: 'Distributive Justice',
        keyDefinition: 'Fairly sharing public benefits and costs across all members of a community.',
      },
    },
    ling: {
      id: 'r3_ling',
      roundIndex: 2,
      title: 'Translate the Algorithmic Audit Clause',
      clauseParts: [
        'Every year, Measure T-7 requires ',
        { jargonId: 'j1' },
        ' with ',
        { jargonId: 'j2' },
        ' open to every resident.',
      ],
      jargonItems: [
        {
          id: 'j1',
          term: 'independent disparate-impact algorithmic auditing',
          options: [
            { id: 'a', text: 'yearly fairness checks by outside experts', isClear: true },
            { id: 'b', text: 'stochastic regression bias diagnostics', isClear: false },
            { id: 'c', text: 'secret closed-door software updates', isClear: false },
          ],
        },
        {
          id: 'j2',
          term: 'binding citizen-oversight remediation',
          options: [
            { id: 'a', text: 'power for a resident board to fix unfair routes', isClear: true },
            { id: 'b', text: 'non-justiciable advisory memoranda', isClear: false },
            { id: 'c', text: 'canceling public meetings forever', isClear: false },
          ],
        },
      ],
      outreachChannels: [
        { id: 'asl', label: 'Captioned & ASL Video Briefings', recommended: true },
        { id: 'town', label: 'Translated Neighborhood Town Halls', recommended: true },
        { id: 'memo', label: 'Internal-Only Legal Memo', recommended: false },
      ],
      successNote:
        'Clear accountability rules translated into captioned videos and multilingual town halls empower residents to hold AI systems accountable!',
      brief: {
        id: 'brief_r3_ling',
        roundIndex: 2,
        desk: 'ling',
        title: 'Democratic Accountability in Plain Words',
        summary: 'Oversight only works when citizens know they have the right to review and fix public algorithms.',
        keyTerm: 'Civic Transparency',
        keyDefinition: 'Making public rules, data, and oversight powers easy for everyday people to read and use.',
      },
    },
  },

  // ================= ROUND 4 =================
  {
    index: 3,
    badge: 'Round 4 of 4',
    title: 'Final Ballot Readiness',
    cityPulse: 'Election Eve! Deliver a calm, verified, fair, and inclusive final voter guide so Metrovale casts a well-informed vote.',
    psych: {
      id: 'r4_psych',
      roundIndex: 3,
      title: 'Reframe the Election-Eve Civic Message',
      sourceLabel: 'Citywide Broadcast Draft',
      originalQuote:
        '"If you don’t vote YES tomorrow, Metrovale will collapse into chaos—and anyone voting differently doesn’t care about our future!"',
      slider1Label: ['Pressure / Guilt', 'Respectful / Empowering'],
      slider2Label: ['Divisive Ultimatum', 'Shared Civic Voice'],
      target1: [72, 96],
      target2: [72, 96],
      previews: {
        low: '"Vote our way tomorrow or watch Metrovale collapse—opponents don’t care about our future!"',
        mid: '"Election Day is tomorrow. Measure T-7 is a big decision, so please read a flyer before voting."',
        balanced:
          '"Tomorrow, every Metrovale voice counts. Review the verified facts, weigh the pros and trade-offs for your neighborhood, and cast an informed vote!"',
      },
      successNote:
        'Respecting voters’ autonomy instead of pressuring them creates lasting civic trust—whatever the ballot outcome!',
      brief: {
        id: 'brief_r4_psych',
        roundIndex: 3,
        desk: 'psych',
        title: 'Respecting Voter Autonomy',
        summary: 'Healthy democracies invite informed judgment rather than bullying or guilt-tripping neighbors.',
        keyTerm: 'Psychological Reactance',
        keyDefinition: 'When feeling pressured or manipulated makes people push back against a message—even a good one.',
      },
    },
    media: {
      id: 'r4_media',
      roundIndex: 3,
      title: 'Audit the Election-Eve Poll-Location Hoax',
      handle: '@MetroVotesInfo_99 · 58.1K shares',
      viralStat: '🚨 Lookalike spoof account',
      postBody:
        '"OFFICIAL UPDATE: Because of shuttle construction, Eastside voting booths moved to THURSDAY! Don’t waste time going Tuesday!"',
      tactics: [
        { id: 'spoof', label: 'Impersonation / Lookalike Account Handle', isPresent: true },
        { id: 'suppress', label: 'False Voting Date Disinformation', isPresent: true },
        { id: 'gov', label: 'Verified Official City Elections Portal', isPresent: false },
      ],
      actions: [
        {
          id: 'alert',
          label: 'Flag Spoof Account & Pin Official Tuesday Polling Map',
          isBest: true,
          feedback: 'Crucial catch! Stopping election-day date hoaxes protects every neighborhood’s right to vote.',
        },
        {
          id: 'wait',
          label: 'Wait until Wednesday to issue a correction',
          isBest: false,
          feedback: 'Waiting until after polls close would disenfranchise Eastside voters!',
        },
      ],
      explanation:
        'Lookalike accounts often mimic official names with extra numbers to spread wrong voting dates or locations.',
      brief: {
        id: 'brief_r4_media',
        roundIndex: 3,
        desk: 'media',
        title: 'Verifying Election Logistics',
        summary: 'Always verify polling dates and locations directly on official civic websites—never from lookalike social accounts.',
        keyTerm: 'Disinformation',
        keyDefinition: 'False information intentionally created to mislead people or disrupt civic participation.',
      },
    },
    ethics: {
      id: 'r4_ethics',
      roundIndex: 3,
      title: 'Fairness Test: Final Charter Sign-Off',
      proposedRule:
        'Final Charter 4D: Lock in the transit rules for 10 years with no public review, so planners don’t have to hold community hearings.',
      residents: [
        { id: 'commuter', name: 'Maya · Commuter', role: 'Growing transit needs', baseImpact: 'strained', baseNote: 'Routes could get outdated.' },
        { id: 'senior', name: 'Mr. Alvarez · Senior', role: 'Eastside resident', baseImpact: 'excluded', baseNote: 'No voice if clinics move.' },
        { id: 'wheelchair', name: 'Priya · Accessibility Rider', role: 'Accessibility advocate', baseImpact: 'excluded', baseNote: 'Cannot flag broken ramps.' },
        { id: 'student', name: 'Devon · Youth Representative', role: 'Future voter', baseImpact: 'strained', baseNote: 'Zero youth input for a decade.' },
      ],
      clauses: [
        {
          id: 'c_review',
          label: 'Annual Open Community Review & Adjustment',
          description: 'Requires yearly neighborhood listening sessions so routes, ramps, and schedules evolve with real needs.',
          helps: { commuter: 'fair', senior: 'fair', wheelchair: 'fair', student: 'fair' },
          isRecommended: true,
        },
        {
          id: 'c_lock',
          label: 'Keep 10-Year No-Change Lock',
          description: 'Prevents residents from requesting route improvements.',
          helps: {},
          isRecommended: false,
        },
      ],
      maxClauses: 1,
      successNote:
        'A fair society stays open to feedback! Annual public reviews keep Measure T-7 accountable to every generation of Metrovale residents.',
      brief: {
        id: 'brief_r4_ethics',
        roundIndex: 3,
        desk: 'ethics',
        title: 'Iterative Democratic Fairness',
        summary: 'Even well-designed policies need regular community check-ins so no neighborhood is left behind as a city grows.',
        keyTerm: 'Procedural Justice',
        keyDefinition: 'Ensuring the process for making and updating rules is open, transparent, and gives everyone a voice.',
      },
    },
    ling: {
      id: 'r4_ling',
      roundIndex: 3,
      title: 'Publish the Final Multilingual Voter Guide',
      clauseParts: [
        'A YES vote approves ',
        { jargonId: 'j1' },
        ', while a NO vote keeps ',
        { jargonId: 'j2' },
        ' without new ballot funding.',
      ],
      jargonItems: [
        {
          id: 'j1',
          term: 'phased multimodal electrification with equitable governance',
          options: [
            { id: 'a', text: 'step-by-step electric shuttles with public fairness checks', isClear: true },
            { id: 'b', text: 'tiered municipal rolling-stock transition covenants', isClear: false },
            { id: 'c', text: 'instant mandatory robot taxis for everyone', isClear: false },
          ],
        },
        {
          id: 'j2',
          term: 'status-quo baseline diesel-fleet operations',
          options: [
            { id: 'a', text: 'our current bus routes and schedules as they are today', isClear: true },
            { id: 'b', text: 'legacy internal-combustion transit stasis', isClear: false },
            { id: 'c', text: 'shutting down every bus in the city', isClear: false },
          ],
        },
      ],
      outreachChannels: [
        { id: 'all_lang', label: '6-Language Voter Guide (Print + Audio + Web)', recommended: true },
        { id: 'school', label: 'Family & K–12 Civic Discussion Sheet', recommended: true },
        { id: 'jargon_only', label: 'Unedited Legal Filing Only', recommended: false },
      ],
      successNote:
        'Your balanced, jargon-free, 6-language voter guide reached every corner of Metrovale. The city is ready for Ballot Day!',
      brief: {
        id: 'brief_r4_ling',
        roundIndex: 3,
        desk: 'ling',
        title: 'Nonpartisan Ballot Clarity',
        summary: 'Explaining both YES and NO outcomes honestly in plain language helps every family feel respected and ready to vote.',
        keyTerm: 'Civic Synthesis',
        keyDefinition: 'Bringing psychology, media literacy, ethics, and clear language together so a diverse community can decide wisely.',
      },
    },
  },
];
