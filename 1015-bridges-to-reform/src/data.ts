import type {
  CampaignConfig,
  CampaignId,
  ConceptExplainer,
  GlossaryEntry,
  RoadblockEvent,
  StrategyCardDef,
} from './types';

export const SIGNATURE_GOAL = 1000;
export const TOTAL_QUARTERS = 20; // 5 years x 4 quarters

export const CAMPAIGNS: Record<CampaignId, CampaignConfig> = {
  clean_air: {
    id: 'clean_air',
    title: 'Clean-Air Transit Reform',
    billName: 'Zero-Emission Bus & Safe Corridors Act',
    badge: 'Environment & Health',
    summary:
      'Turn neighborhood complaints about diesel bus fumes into a binding 5-year Clean-Air City Ordinance.',
    realWorldContext:
      'Real city transit reforms start when parents, commuters, and youth document air quality, gather ballot signatures, and testify at City Council hearings.',
    groups: [
      { id: 'parents', name: 'Neighborhood Parents', shortName: 'Parents', role: 'School-zone air safety' },
      { id: 'riders', name: 'Transit Riders Union', shortName: 'Riders', role: 'Reliable electric buses' },
      { id: 'teachers', name: 'Local Teachers Guild', shortName: 'Teachers', role: 'Student asthma reduction' },
      { id: 'youth', name: 'Youth Climate Advocates', shortName: 'Youth', role: 'Community outreach & posters' },
    ],
    councilMembers: [
      { name: 'Councilor Alvarez', district: 'Northside', focus: 'Family Health' },
      { name: 'Councilor Chen', district: 'Central Hub', focus: 'Transit Budgets' },
      { name: 'Councilor Okafor', district: 'East River', focus: 'Neighborhood Equity' },
      { name: 'Councilor Bennett', district: 'West Hills', focus: 'Fiscal Caution' },
      { name: 'Councilor Patel', district: 'South Park', focus: 'Youth & Schools' },
    ],
  },
  library: {
    id: 'library',
    title: 'Public Library Funding Reform',
    billName: 'Open Branches & Evening Access Charter',
    badge: 'Education & Access',
    summary:
      'Reverse branch closures and win dedicated city funding for neighborhood libraries and student study rooms.',
    realWorldContext:
      'Public library charters are often won through neighborhood petitions, cross-generational coalitions, and packed budget hearings at City Hall.',
    groups: [
      { id: 'students', name: 'Student Readers Council', shortName: 'Students', role: 'After-school study access' },
      { id: 'teachers', name: 'Local Teachers Guild', shortName: 'Teachers', role: 'Literacy & research tools' },
      { id: 'seniors', name: 'Senior Patrons Circle', shortName: 'Seniors', role: 'Civic hub & internet access' },
      { id: 'parents', name: 'Neighborhood Parents', shortName: 'Parents', role: 'Weekend story hours' },
    ],
    councilMembers: [
      { name: 'Councilor Brooks', district: 'Old Town', focus: 'Civic Heritage' },
      { name: 'Councilor Kim', district: 'Midtown', focus: 'School Partnerships' },
      { name: 'Councilor Rivera', district: 'Harbor Ward', focus: 'Senior Services' },
      { name: 'Councilor Grant', district: 'Hillcrest', focus: 'Tax Oversight' },
      { name: 'Councilor Morales', district: 'Oakwood', focus: 'Community Centers' },
    ],
  },
};

export const STRATEGY_DECK: StrategyCardDef[] = [
  {
    id: 'volunteer_drive',
    title: 'Grassroots Volunteer Drive',
    category: 'grassroots',
    cost: 1,
    signatures: 110,
    momentum: 8,
    icon: 'assets/sprites/icon_grassroots.png',
    summary: 'Recruit neighborhood block captains to knock on doors and share why the reform matters.',
    realWorldTool: 'Door-to-door canvassing & sign-up clipboards',
    realWorldDetail:
      'Grassroots organizers map neighborhoods by block so volunteers talk face-to-face with neighbors.',
  },
  {
    id: 'legal_petition',
    title: 'Verified Ballot Petition',
    category: 'petition',
    cost: 2,
    signatures: 210,
    momentum: 4,
    icon: 'assets/sprites/icon_petition.png',
    summary: 'Set up weekend signature tables outside markets and transit stops to collect verified voter names.',
    realWorldTool: 'Official municipal petition sheets',
    realWorldDetail:
      'City clerks verify registered addresses on petition sheets before placing an item on the Council agenda.',
  },
  {
    id: 'coalition_bridge',
    title: 'Build Coalition Bridge',
    category: 'coalition',
    cost: 2,
    signatures: 70,
    momentum: 10,
    buildsBridge: true,
    icon: 'assets/sprites/icon_coalition.png',
    summary: 'Unite a new community group into your movement. Multiplies all future signatures (+25%) and earns Council backing!',
    realWorldTool: 'Shared Coalition Agreement & joint flyer',
    realWorldDetail:
      'Coalitions connect groups with different daily concerns around one clear, shared policy demand.',
  },
  {
    id: 'public_workshop',
    title: 'Public-Education Workshop',
    category: 'education',
    cost: 1,
    signatures: 75,
    momentum: 14,
    icon: 'assets/sprites/icon_grassroots.png',
    summary: 'Host a family-friendly community teach-in explaining the facts, budget, and benefits of reform.',
    realWorldTool: 'Plain-language fact sheet & Q&A night',
    realWorldDetail:
      'Clear public education helps everyday residents understand policy and resist misinformation.',
  },
  {
    id: 'town_hall',
    title: 'Town Hall Listening Session',
    category: 'education',
    cost: 2,
    signatures: 145,
    momentum: 16,
    icon: 'assets/sprites/icon_petition.png',
    summary: 'Invite neighbors to share personal stories and co-write the final policy proposal.',
    realWorldTool: 'Public comment sign-in & community agenda',
    realWorldDetail:
      'Listening sessions turn scattered complaints into concrete, practical solutions lawmakers can vote on.',
  },
  {
    id: 'youth_posters',
    title: 'Neighborhood Poster Blitz',
    category: 'grassroots',
    cost: 1,
    signatures: 95,
    momentum: 10,
    icon: 'assets/sprites/icon_grassroots.png',
    summary: 'Students and local artists design bold window posters for shops, libraries, and bus shelters.',
    realWorldTool: 'Community bulletin boards & visual flyers',
    realWorldDetail:
      'Memorable visual posters make a local civic issue recognizable across the whole city.',
  },
  {
    id: 'policy_brief',
    title: 'Independent Policy Brief',
    category: 'petition',
    cost: 2,
    signatures: 175,
    momentum: 9,
    icon: 'assets/sprites/icon_petition.png',
    summary: 'Publish a short, transparent cost-and-benefit report answering City Council budget questions.',
    realWorldTool: 'One-page municipal budget analysis',
    realWorldDetail:
      'Lawmakers rely on clear fiscal summaries to see how a reform can be funded responsibly.',
  },
  {
    id: 'bridge_summit',
    title: 'Cross-Neighborhood Summit',
    category: 'coalition',
    cost: 2,
    signatures: 90,
    momentum: 12,
    buildsBridge: true,
    icon: 'assets/sprites/icon_coalition.png',
    summary: 'Bring two neighborhoods together to coordinate outreach and forge a new Coalition Bridge.',
    realWorldTool: 'Joint neighborhood steering committee',
    realWorldDetail:
      'When multiple districts speak together, city officials see broad, citywide support.',
  },
];

export const ROADBLOCK_EVENTS: RoadblockEvent[] = [
  {
    id: 'hostile_ordinance',
    title: 'Hostile City Ordinance',
    type: 'City Ordinance Roadblock',
    description:
      'A sudden municipal ordinance restricts petition tables within 100 feet of public transit stops and plazas.',
    realWorldExplanation:
      'A city ordinance is a local law passed by a city council. Civic groups often respond through legal appeals or moving outreach to permitted public venues.',
    choices: [
      {
        id: 'legal_appeal',
        title: 'File Legal Appeal & Relocate Tables',
        cost: 2,
        momentumDelta: 6,
        signaturesDelta: 45,
        description: 'Spend 2 TP to challenge the unfair rule and partner with local shops for petition tables.',
        outcomeText: 'Your calm legal pivot kept signatures flowing and impressed local reporters!',
      },
      {
        id: 'absorb_ordinance',
        title: 'Pause Tabling Until Clarified',
        cost: 0,
        momentumDelta: -18,
        signaturesDelta: 0,
        description: 'Spend 0 TP. Avoid conflict for now, but lose 18% Momentum as outreach slows.',
        outcomeText: 'Outreach stalled for the quarter while volunteers waited for new rules.',
      },
    ],
  },
  {
    id: 'permit_delay',
    title: 'City Hall Permit Delay',
    type: 'Administrative Hurdle',
    description:
      'Officials unexpectedly delay your park rally permit by six weeks, threatening to deflate volunteer energy.',
    realWorldExplanation:
      'Movements often face slow paperwork or scheduling delays. Disciplined nonviolent strategists pivot to decentralized neighborhood actions so momentum never stops.',
    choices: [
      {
        id: 'counter_rally',
        title: 'Nonviolent Porch & Sidewalk Vigils',
        cost: 1,
        momentumDelta: 10,
        signaturesDelta: 35,
        description: 'Spend 1 TP to pivot to small, permit-free neighborhood listening circles.',
        outcomeText: 'Neighbors gathered peacefully on porches across the city, boosting Momentum!',
      },
      {
        id: 'wait_permit',
        title: 'Wait for the Paperwork',
        cost: 0,
        momentumDelta: -15,
        signaturesDelta: 0,
        description: 'Spend 0 TP. Wait quietly, losing 15% Momentum.',
        outcomeText: 'Several volunteers drifted away during the long delay.',
      },
    ],
  },
  {
    id: 'media_misinfo',
    title: 'Misleading Op-Ed Campaign',
    type: 'Public Information Hurdle',
    description:
      'An anonymous flyer claims your reform will double local fees and shut down neighborhood services.',
    realWorldExplanation:
      'When public debates heat up, misleading claims can confuse voters. Fact-based community sheets with transparent numbers rebuild public trust.',
    choices: [
      {
        id: 'fact_sheet',
        title: 'Launch Plain-Language Fact-Sheet Blitz',
        cost: 2,
        momentumDelta: 8,
        signaturesDelta: 65,
        description: 'Spend 2 TP to distribute clear, verified budget facts to every neighborhood.',
        outcomeText: 'Clear facts won back undecided families and brought in new signatures!',
      },
      {
        id: 'ignore_misinfo',
        title: 'Ignore the Rumors',
        cost: 0,
        momentumDelta: -20,
        signaturesDelta: -30,
        description: 'Spend 0 TP. Save points, but confusion costs 20% Momentum and 30 Signatures.',
        outcomeText: 'Unanswered rumors made several residents hesitate to sign.',
      },
    ],
  },
  {
    id: 'signature_audit',
    title: 'Strict Ballot Signature Audit',
    type: 'Legal Verification Roadblock',
    description:
      'The City Clerk announces a strict line-by-line review of all petition addresses and dates.',
    realWorldExplanation:
      'In real ballot initiatives, clerks reject incomplete lines. Organizers train volunteers to double-check every signature sheet before submission.',
    choices: [
      {
        id: 'verify_team',
        title: 'Organize Volunteer Verification Night',
        cost: 1,
        momentumDelta: 6,
        signaturesDelta: 50,
        description: 'Spend 1 TP to review sheets cleanly and collect fresh backup signatures.',
        outcomeText: 'Your verification team passed the audit with flying colors!',
      },
      {
        id: 'submit_unchecked',
        title: 'Submit Sheets Without Review',
        cost: 0,
        momentumDelta: -12,
        signaturesDelta: -70,
        description: 'Spend 0 TP. Several incomplete pages are disqualified (-70 Signatures, -12% Momentum).',
        outcomeText: 'Dozens of messy lines were rejected during the clerk review.',
      },
    ],
  },
  {
    id: 'budget_freeze',
    title: 'Committee Agenda Bottleneck',
    type: 'Legislative Roadblock',
    description:
      'A council committee votes to postpone public discussion of new reforms until next fiscal year.',
    realWorldExplanation:
      'Bills often stall in committee. Attending open public-comment hours and bringing coalition partners keeps the proposal on the official calendar.',
    choices: [
      {
        id: 'public_comment',
        title: 'Pack the Open Public-Comment Hour',
        cost: 2,
        momentumDelta: 12,
        signaturesDelta: 60,
        description: 'Spend 2 TP to coordinate 2-minute respectful testimonies from every district.',
        outcomeText: 'Dozens of calm, prepared citizens persuaded the committee to restore the hearing!',
      },
      {
        id: 'wait_committee',
        title: 'Accept the Postponement',
        cost: 0,
        momentumDelta: -18,
        signaturesDelta: 0,
        description: 'Spend 0 TP. Momentum drops by 18% while the bill sits on a shelf.',
        outcomeText: 'Supporters grew frustrated waiting for the committee to act.',
      },
    ],
  },
];

export const CONCEPT_EXPLAINERS: Record<string, ConceptExplainer> = {
  coalition_bridge: {
    id: 'coalition_bridge',
    kicker: 'New Concept · Coalition Building',
    title: 'You Built Your First Coalition Bridge!',
    body: 'A coalition connects different community groups—like parents, teachers, riders, and students—around one shared goal. Every bridge you build multiplies your future Ballot Signatures by +25% and earns you stronger backing at City Council!',
    realWorldConnection:
      'Historic civic movements rarely succeed alone. When neighborhoods link arms, lawmakers see that reform helps the entire city.',
    icon: 'assets/sprites/icon_coalition.png',
  },
  roadblock_intro: {
    id: 'roadblock_intro',
    kicker: 'New Concept · Tactical Pivot',
    title: 'A Legal Roadblock Has Struck!',
    body: 'Real civic movements face unexpected hurdles like permit delays, restrictive city ordinances, or rumors. Spend Tactical Points (TP) to pivot peacefully and protect your Momentum!',
    realWorldConnection:
      'Sociologists call this "strategic adaptation"—using disciplined, nonviolent planning to turn setbacks into renewed public support.',
    icon: 'assets/sprites/icon_roadblock.png',
  },
  vote_ready: {
    id: 'vote_ready',
    kicker: 'Milestone Reached · Ballot Threshold',
    title: '1,000 Verified Signatures Collected!',
    body: 'You have enough public support to trigger the official City Council Legislative Vote! Click "Call Legislative Vote" whenever you feel ready—or spend a quarter building one more Coalition Bridge to lock in extra Council votes.',
    realWorldConnection:
      'Once a civic petition passes its verified signature threshold, the City Council must place the reform on the public hearing docket.',
    icon: 'assets/sprites/civic_emblem.png',
  },
};

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'Coalition',
    category: 'Organizing',
    definition:
      'A partnership between different community groups who team up to support one shared public goal.',
    example: 'Example: Parents, teachers, and bus riders uniting for cleaner school-zone air.',
  },
  {
    term: 'City Ordinance',
    category: 'Local Law',
    definition:
      'An official local law passed by a city council that sets rules for neighborhoods, transit, parks, or funding.',
    example: 'Example: A city ordinance setting clean-air standards for municipal buses.',
  },
  {
    term: 'Legal Petition',
    category: 'Civic Tool',
    definition:
      'A formal written request signed by residents asking lawmakers to vote on a specific reform or policy.',
    example: 'Example: Collecting 1,000 verified resident signatures to trigger a City Council hearing.',
  },
  {
    term: 'Nonviolent Strategy',
    category: 'Strategy',
    definition:
      'Disciplined, peaceful methods—like workshops, petitions, vigils, and public testimony—used to persuade communities and win lasting reform.',
    example: 'Example: Hosting peaceful sidewalk listening circles when a park permit is delayed.',
  },
  {
    term: 'Resource Mobilization',
    category: 'Sociology',
    definition:
      'How a civic movement gathers and organizes time, volunteers, information, and alliances to turn everyday concerns into action.',
    example: 'Example: Managing Tactical Points and volunteers across a 5-year timeline.',
  },
  {
    term: 'Grassroots Organizing',
    category: 'Organizing',
    definition:
      'Building a movement from the ground up through everyday neighbors rather than big institutions.',
    example: 'Example: Block captains knocking on doors to invite neighbors to a town hall.',
  },
  {
    term: 'Public Comment',
    category: 'Local Law',
    definition:
      'Scheduled time at a City Council or school board meeting where any resident can speak directly to elected officials.',
    example: 'Example: A student sharing a 2-minute speech on why evening library hours help with homework.',
  },
  {
    term: 'Tactical Pivot',
    category: 'Strategy',
    definition:
      'Quickly adjusting your campaign plan when a legal hurdle or setback appears so your movement keeps its energy.',
    example: 'Example: Moving petition tables to friendly local storefronts after a plaza rule changes.',
  },
];

export const TUTORIAL_STEPS: { step: number; label: string; text: string }[] = [
  {
    step: 1,
    label: 'Step 1 of 4 · Your 5-Year Mission',
    text: 'Welcome, Civic Strategist! Guide your movement across 5 years (20 quarters). Gather 1,000 Ballot Signatures and pass the City Council Vote before Year 5 ends.',
  },
  {
    step: 2,
    label: 'Step 2 of 4 · Track Your Resources',
    text: 'Watch the top bar: Tactical Points (TP) pay for cards, Momentum keeps the movement alive (never let it hit 0%), and Coalition Bridges multiply your signatures by +25% each!',
  },
  {
    step: 3,
    label: 'Step 3 of 4 · Play Your First Strategy Card',
    text: 'Try it now! Click any highlighted Strategy Card below to mobilize neighbors and stamp Year 1 · Q1 on your timeline.',
  },
  {
    step: 4,
    label: 'Step 4 of 4 · Advance & Pivot',
    text: 'Great work! Play another card if you have TP left, or click "Advance Quarter" to refresh TP and draw new cards. Keep 1–2 TP ready when Legal Roadblocks strike!',
  },
];

export const TESTIMONY_OPTIONS = [
  {
    id: 'personal_stories',
    title: 'Share Community Stories',
    description: 'Invite families and students to speak from the heart about how this reform improves daily life.',
    bonusAyes: 1,
    realWorld: 'Personal stories help lawmakers understand the human impact behind policy statistics.',
  },
  {
    id: 'budget_data',
    title: 'Present Transparent Cost-Benefit Data',
    description: 'Walk the Council through your verified budget brief showing long-term savings for the city.',
    bonusAyes: 1,
    realWorld: 'Clear fiscal data reassures cautious council members that a reform is practical.',
  },
  {
    id: 'coalition_statement',
    title: 'Deliver Joint Coalition Statement',
    description: 'Leaders from every connected community group stand together at the podium to read one unified demand.',
    bonusAyes: 2,
    requiresBridges: 2,
    realWorld: 'A broad coalition speaking with one voice is one of the strongest signals in local democracy.',
  },
];
