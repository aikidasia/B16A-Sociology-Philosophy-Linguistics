import type {
  ConceptPopupData,
  CustomCardData,
  NormCategory,
  TravelerScenarioData,
} from '../types';

export const GATE_META: Record<
  NormCategory,
  {
    title: string;
    subtitle: string;
    keyHint: string;
    color: number;
    hex: string;
    spriteKey: string;
  }
> = {
  folkways: {
    title: 'FOLKWAYS',
    subtitle: 'Polite Habits',
    keyHint: '1',
    color: 0x1e6f73,
    hex: '#1e6f73',
    spriteKey: 'gate_folkways',
  },
  mores: {
    title: 'MORES',
    subtitle: 'Moral Codes',
    keyHint: '2',
    color: 0xc28b29,
    hex: '#9c6f1c',
    spriteKey: 'gate_mores',
  },
  taboos: {
    title: 'TABOOS',
    subtitle: 'Strictly Forbidden',
    keyHint: '3',
    color: 0xc85a32,
    hex: '#c85a32',
    spriteKey: 'gate_taboos',
  },
};

export const CONCEPTS: Record<string, ConceptPopupData> = {
  welcome: {
    id: 'welcome',
    kicker: 'Elder Mentor • Expedition Briefing',
    title: 'Welcome to the Cultural Norms Compass!',
    speaker: 'Dr. Arun, Field Sociologist',
    body:
      'Every culture has unwritten social scripts called norms. Together, we will sort real-world customs on the conveyor belt by how strongly a community enforces them. If you ever make a misstep, our gentle Rewind Compass lets you learn and try again!',
    vocab: [
      {
        term: 'Folkways',
        definition: 'Everyday polite habits and manners (like table etiquette or greetings). Breaking one feels awkward, not immoral.',
        tone: 'folkway',
      },
      {
        term: 'Mores (MOR-ayz)',
        definition: 'Important moral values about right and wrong (like honesty and respecting elders). Communities take these seriously.',
        tone: 'more',
      },
      {
        term: 'Taboos',
        definition: 'Strictly forbidden behaviors that cross deep sacred or cultural boundaries, bringing strong social rejection.',
        tone: 'taboo',
      },
    ],
    ctaLabel: 'Start Guided Sort',
  },
  relativism: {
    id: 'relativism',
    kicker: 'New Sociology Concept • Traveler Dispatch',
    title: 'Cultural Relativism vs. Ethnocentrism',
    speaker: 'Dr. Arun, Field Sociologist',
    body:
      'Now that you know how norms work, a traveler needs your advice! When visiting a new place, sociologists practice Cultural Relativism instead of Ethnocentrism.',
    vocab: [
      {
        term: 'Cultural Relativism',
        definition: 'Understanding a custom inside its own cultural context—asking "What does this mean here?" with curiosity and respect.',
        tone: 'relativism',
      },
      {
        term: 'Ethnocentrism',
        definition: 'Judging another culture as "weird" or "wrong" just because it differs from your own habits.',
        tone: 'ethno',
      },
    ],
    ctaLabel: 'Guide Traveler',
  },
  sanctions: {
    id: 'sanctions',
    kicker: 'Wave 2 Briefing • How Norms Are Enforced',
    title: 'Social Sanctions: Informal & Formal',
    speaker: 'Dr. Arun, Field Sociologist',
    body:
      'How do communities encourage people to follow norms? Through Sanctions—reactions that reward respectful choices or discourage rule-breaking.',
    vocab: [
      {
        term: 'Informal Sanctions',
        definition: 'Everyday reactions like a warm smile, a thank-you, or a raised eyebrow when someone skips a folkway.',
        tone: 'folkway',
      },
      {
        term: 'Formal Sanctions',
        definition: 'Official rewards or consequences—such as school rules, fines, or laws—that protect serious mores and taboos.',
        tone: 'more',
      },
    ],
    ctaLabel: 'Begin Wave 2',
  },
  socialization: {
    id: 'socialization',
    kicker: 'Wave 3 Briefing • Where We Learn Norms',
    title: 'Agents of Socialization',
    speaker: 'Dr. Arun, Field Sociologist',
    body:
      'Nobody is born knowing unwritten social rules! We learn them throughout life from Agents of Socialization—our families, schools, friend groups, and media.',
    vocab: [
      {
        term: 'Socialization Agents',
        definition: 'The people and groups (family, teachers, peers, community elders) who pass down everyday folkways, moral mores, and taboos.',
        tone: 'relativism',
      },
      {
        term: 'Field Sociologist Skill',
        definition: 'Notice both the custom and its norm strength as the dispatch belt speeds up in our final wave!',
        tone: 'more',
      },
    ],
    ctaLabel: 'Begin Final Wave',
  },
};

export const CUSTOM_CARDS: CustomCardData[] = [
  // WAVE 1 (6 cards — first 2 are interactive guided tutorial cards)
  {
    id: 'w1_noodles',
    wave: 1,
    title: 'Slurping Hot Noodles',
    region: 'Japan',
    shortDesc: 'Compliments the chef at a ramen shop',
    category: 'folkways',
    icon: 'icon_dining',
    explanation:
      'Slurping ramen in Japan is a Folkway—an everyday dining custom that cools the noodles and signals the meal is delicious!',
    sanctionNote: 'Informal positive sanction: A happy smile from the chef.',
    isTutorial: true,
    tutorialHint: 'Dr. Arun: "Everyday polite dining habits are FOLKWAYS! Drag or tap this card into the teal Folkways gate."',
  },
  {
    id: 'w1_promises',
    wave: 1,
    title: 'Keeping a Promise',
    region: 'Global',
    shortDesc: 'Honoring your word to neighbors',
    category: 'mores',
    icon: 'icon_community',
    explanation:
      'Keeping promises is a More—a core moral value that builds honesty and trust across an entire community.',
    sanctionNote: 'Breaking a more damages community trust and reputation.',
    isTutorial: true,
    tutorialHint: 'Dr. Arun: "Core moral values like honesty are MORES! Sort this card into the golden Mores gate."',
  },
  {
    id: 'w1_shoes',
    wave: 1,
    title: 'Shoes Off at Doorway',
    region: 'Korea & Japan',
    shortDesc: 'Leaving street shoes in the entryway',
    category: 'folkways',
    icon: 'icon_greeting',
    explanation:
      'Removing shoes at the door is a polite Folkway that keeps home floors clean and comfortable.',
    sanctionNote: 'Informal sanction: A polite reminder and a pair of house slippers.',
  },
  {
    id: 'w1_elders',
    wave: 1,
    title: 'Respecting Elders',
    region: 'Kenya & Global',
    shortDesc: 'Greeting older community members first',
    category: 'mores',
    icon: 'icon_community',
    explanation:
      'Showing care and deference to elders is a deeply held More reflecting moral gratitude for community wisdom.',
    sanctionNote: 'Strong community disapproval follows if elders are ignored.',
  },
  {
    id: 'w1_head_touch',
    wave: 1,
    title: 'Touching a Sacred Head',
    region: 'Thailand',
    shortDesc: 'Patting someone on top of the head',
    category: 'taboos',
    icon: 'icon_sacred',
    explanation:
      'In traditional Thai culture, the head is considered the most sacred part of the body, so touching it is a Taboo.',
    sanctionNote: 'Strong negative sanction: Deep offense and immediate shock.',
  },
  {
    id: 'w1_shrine_boots',
    wave: 1,
    title: 'Muddy Boots in a Shrine',
    region: 'Global',
    shortDesc: 'Tracking mud onto sacred temple floors',
    category: 'taboos',
    icon: 'icon_sacred',
    explanation:
      'Disrespecting a sacred space violates a strict cultural boundary, making it a Taboo.',
    sanctionNote: 'Formal & informal sanction: Being asked to leave immediately.',
  },

  // WAVE 2 (6 cards — Sanctions in Action)
  {
    id: 'w2_bow',
    wave: 2,
    title: 'Greeting with a Bow',
    region: 'Japan',
    shortDesc: 'Polite everyday bow instead of handshake',
    category: 'folkways',
    icon: 'icon_greeting',
    explanation:
      'Bowing is an everyday Folkway for polite greetings. Travelers who forget usually just receive a friendly smile.',
    sanctionNote: 'Informal positive sanction: A warm bow returned in kind.',
  },
  {
    id: 'w2_right_hand',
    wave: 2,
    title: 'Passing Food Right-Handed',
    region: 'Morocco & India',
    shortDesc: 'Sharing dishes with the right hand',
    category: 'folkways',
    icon: 'icon_dining',
    explanation:
      'Using the right hand at shared meals is a traditional dining Folkway practiced across many regions.',
    sanctionNote: 'Informal sanction: A gentle host tip for new guests.',
  },
  {
    id: 'w2_honor_box',
    wave: 2,
    title: 'Paying an Honor Box',
    region: 'Switzerland',
    shortDesc: 'Leaving fair payment at an unstaffed stand',
    category: 'mores',
    icon: 'icon_community',
    explanation:
      'Honesty at an unstaffed farm stand is a More—stealing violates shared moral ethics and local laws.',
    sanctionNote: 'Formal & informal sanction: Community trust or legal penalty.',
  },
  {
    id: 'w2_lost_wallet',
    wave: 2,
    title: 'Returning a Lost Wallet',
    region: 'Global',
    shortDesc: 'Turning in found money untouched',
    category: 'mores',
    icon: 'icon_community',
    explanation:
      'Returning lost belongings is a Moral Code (More) rooted in fairness and empathy for neighbors.',
    sanctionNote: 'Positive sanction: Deep gratitude and community praise.',
  },
  {
    id: 'w2_chopsticks',
    wave: 2,
    title: 'Upright Chopsticks in Rice',
    region: 'East Asia',
    shortDesc: 'Sticking chopsticks straight up in a bowl',
    category: 'taboos',
    icon: 'icon_dining',
    explanation:
      'Standing chopsticks upright in rice mirrors funeral incense rituals, making it a serious dining Taboo.',
    sanctionNote: 'Strong negative sanction: Shocked silence at the table.',
  },
  {
    id: 'w2_memorial',
    wave: 2,
    title: 'Defacing a Memorial',
    region: 'Global',
    shortDesc: 'Carving names onto ancestral monuments',
    category: 'taboos',
    icon: 'icon_sacred',
    explanation:
      'Harming a sacred or ancestral memorial crosses a strict cultural Taboo and carries serious formal sanctions.',
    sanctionNote: 'Formal sanction: Legal fines and strong public condemnation.',
  },

  // WAVE 3 (6 cards — Socialization Agents & Master Dispatch)
  {
    id: 'w3_host_gift',
    wave: 3,
    title: 'Bringing Fruit for a Host',
    region: 'China & Brazil',
    shortDesc: 'Small thank-you gift when visiting',
    category: 'folkways',
    icon: 'icon_greeting',
    explanation:
      'Bringing a small gift like fruit or tea is a warm Folkway learned from family socialization.',
    sanctionNote: 'Informal positive sanction: Gracious hospitality.',
  },
  {
    id: 'w3_queue',
    wave: 3,
    title: 'Waiting in a Bus Queue',
    region: 'United Kingdom',
    shortDesc: 'Lining up calmly in arrival order',
    category: 'folkways',
    icon: 'icon_greeting',
    explanation:
      'Forming a neat queue is an everyday Folkway taught in schools and public spaces.',
    sanctionNote: 'Informal sanction: Polite tutting or side-glances if skipped.',
  },
  {
    id: 'w3_truth_witness',
    wave: 3,
    title: 'Truthful Community Witness',
    region: 'Global',
    shortDesc: 'Telling the truth to protect fairness',
    category: 'mores',
    icon: 'icon_community',
    explanation:
      'Speaking honestly when someone could be harmed is a vital More reinforced by both conscience and law.',
    sanctionNote: 'Formal sanction: Truthfulness is required by courts.',
  },
  {
    id: 'w3_clean_water',
    wave: 3,
    title: 'Protecting Shared Water',
    region: 'Global',
    shortDesc: 'Keeping village wells and rivers clean',
    category: 'mores',
    icon: 'icon_community',
    explanation:
      'Protecting shared drinking water is a critical More because the whole community depends on it.',
    sanctionNote: 'Formal & moral sanction: Protecting public health.',
  },
  {
    id: 'w3_mock_ceremony',
    wave: 3,
    title: 'Mocking a Sacred Rite',
    region: 'Global',
    shortDesc: 'Laughing loudly during a solemn ceremony',
    category: 'taboos',
    icon: 'icon_sacred',
    explanation:
      'Ridiculing a sacred ceremony breaks a strict cultural Taboo and deeply hurts the hosting community.',
    sanctionNote: 'Strong social sanction: Immediate removal from the ceremony.',
  },
  {
    id: 'w3_sacred_silence',
    wave: 3,
    title: 'Breaking Sacred Silence',
    region: 'Global',
    shortDesc: 'Playing loud music in a sanctuary',
    category: 'taboos',
    icon: 'icon_sacred',
    explanation:
      'Disrupting a designated sacred silence sanctuary crosses a strictly enforced Taboo.',
    sanctionNote: 'Strong negative sanction: Immediate intervention by guardians.',
  },
];

export const TRAVELER_SCENARIOS: TravelerScenarioData[] = [
  {
    id: 'scenario_kyoto',
    afterWave: 1,
    location: 'Kyoto, Japan',
    stampTitle: 'Kyoto Etiquette Stamp',
    travelerRole: 'Student Exchange Traveler',
    situation:
      'Maya is eating steaming ramen at a cozy Kyoto shop. Diners around her are slurping their noodles loudly. Maya was taught at home that slurping is rude. How should she respond?',
    choices: [
      {
        id: 'kyoto_rel',
        label:
          'Practice Cultural Relativism: Smile, recognize that slurping compliments the chef here, and enjoy her meal respectfully.',
        isRelativism: true,
        feedback:
          'Wonderful Cultural Relativism! Maya understood the custom within Japanese dining culture instead of judging it by her home habits.',
      },
      {
        id: 'kyoto_ethno',
        label:
          'Judge with Ethnocentrism: Frown at the other diners and whisper that everyone here has terrible table manners.',
        isRelativism: false,
        feedback:
          'That is Ethnocentrism—judging another culture by your own rules. Let us rewind and try viewing the custom in its local context!',
      },
    ],
  },
  {
    id: 'scenario_bangkok',
    afterWave: 2,
    location: 'Bangkok, Thailand',
    stampTitle: 'Sacred Respect Stamp',
    travelerRole: 'Youth Photojournalist',
    situation:
      'Leo visits a peaceful temple courtyard in Bangkok. A sign reminds visitors to cover their shoulders, remove shoes indoors, and never pat anyone on the head. What should Leo do?',
    choices: [
      {
        id: 'bangkok_ethno',
        label:
          'Dismiss the local norms: Complain that these rules are inconvenient and walk past the sign without taking off his shoes.',
        isRelativism: false,
        feedback:
          'Dismissing a host community’s sacred boundaries is ethnocentric and triggers strong negative sanctions. Try the respectful approach!',
      },
      {
        id: 'bangkok_rel',
        label:
          'Honor the local context: Slip off his shoes, follow the dress code, and ask a guide what the customs symbolize.',
        isRelativism: true,
        feedback:
          'Respectful Cultural Relativism! By honoring local taboos and asking curious questions, Leo builds genuine cross-cultural trust.',
      },
    ],
  },
  {
    id: 'scenario_marrakech',
    afterWave: 3,
    location: 'Marrakech, Morocco',
    stampTitle: 'Global Relativism Stamp',
    travelerRole: 'Cultural Exchange Guest',
    situation:
      'A welcoming family in Marrakech invites Sam to share a warm stew from a central clay tagine using flatbread and the right hand. Sam usually eats with a fork. What is the best choice?',
    choices: [
      {
        id: 'marrakech_rel',
        label:
          'Embrace the shared custom: Thank the hosts warmly, watch how they scoop bread with the right hand, and join in!',
        isRelativism: true,
        feedback:
          'Master Sociologist! Sam practiced Cultural Relativism, connecting warmly with the hosts through their dining folkway.',
      },
      {
        id: 'marrakech_ethno',
        label:
          'Insist on home habits: Tell the hosts that eating without forks is uncivilized and refuse to taste the shared dish.',
        isRelativism: false,
        feedback:
          'Calling another culture’s dining tradition "uncivilized" is classic Ethnocentrism. Let us rewind and choose curiosity and respect!',
      },
    ],
  },
];

export const TOTAL_WAVES = 3;
