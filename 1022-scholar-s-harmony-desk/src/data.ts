import { GlossaryTerm, ScenarioData, TraditionId, TraditionMeta } from './types';

export const TRADITIONS: Record<TraditionId, TraditionMeta> = {
  confucianism: {
    id: 'confucianism',
    name: 'Confucianism',
    subtitle: 'Ren & Civic Harmony',
    emblemPath: 'assets/sprites/emblem_confucian.png',
    emblemKey: 'emblem_confucian',
    accentColor: '#5B8A7B',
    shortPrinciple: 'Relational duty, reciprocity, respect, and lifelong learning.',
  },
  daoism: {
    id: 'daoism',
    name: 'Daoism',
    subtitle: 'Wu Wei & Effortless Flow',
    emblemPath: 'assets/sprites/emblem_daoist.png',
    emblemKey: 'emblem_daoist',
    accentColor: '#7FA99B',
    shortPrinciple: 'Working with nature’s grain instead of forcing outcomes.',
  },
  buddhism: {
    id: 'buddhism',
    name: 'Buddhism',
    subtitle: 'Mindfulness & Compassion',
    emblemPath: 'assets/sprites/emblem_buddhist.png',
    emblemKey: 'emblem_buddhist',
    accentColor: '#D99B52',
    shortPrinciple: 'Awareness of impermanence, non-attachment, and empathy.',
  },
};

export const GLOSSARY_TERMS: Record<string, GlossaryTerm> = {
  ren: {
    id: 'ren',
    term: 'Ren (Human-Heartedness)',
    pronunciation: 'pronounced "ruhn"',
    tradition: 'confucianism',
    shortDef: 'Caring actively for others through respect, kindness, and shared responsibility.',
    plainExplanation:
      'In Confucian philosophy, Ren means caring genuinely about the people around you—family, classmates, and community—and showing that care through fair, dependable actions.',
    everydayExample:
      'Checking in kindly when a teammate falls behind instead of blaming them or ignoring the problem.',
  },
  reciprocity: {
    id: 'reciprocity',
    term: 'Reciprocity (Shu)',
    pronunciation: 'pronounced "shoo"',
    tradition: 'confucianism',
    shortDef: 'Treating others with the same fairness and respect you hope to receive.',
    plainExplanation:
      'Reciprocity asks you to step into another person’s shoes before acting: "Would I want to be spoken to or treated this way?" It builds trust in classrooms and clubs.',
    everydayExample:
      'Making sure every group member gets a clear role and a chance to be heard.',
  },
  mindfulness: {
    id: 'mindfulness',
    term: 'Mindfulness (Sati)',
    pronunciation: 'pronounced "sah-tee"',
    tradition: 'buddhism',
    shortDef: 'Noticing your thoughts and feelings calmly right now without rushing to react.',
    plainExplanation:
      'Mindfulness is like pressing a gentle pause button in your mind. Instead of reacting automatically to peer pressure or stress, you notice what you feel and choose wisely.',
    everydayExample:
      'Taking one slow breath before replying to a tense group chat message.',
  },
  wu_wei: {
    id: 'wu_wei',
    term: 'Wu Wei (Effortless Flow)',
    pronunciation: 'pronounced "woo-way"',
    tradition: 'daoism',
    shortDef: 'Working with the natural rhythm of a situation instead of straining against it.',
    plainExplanation:
      'Wu Wei does not mean doing nothing—it means acting smoothly and wisely, like a woodcarver following the grain of the wood or a swimmer moving with the current rather than exhausting themselves fighting it.',
    everydayExample:
      'Taking a short walk and sleeping on time so your brain remembers what you studied, instead of cramming in panic at 2 a.m.',
  },
  civic_harmony: {
    id: 'civic_harmony',
    term: 'Civic Harmony (He)',
    pronunciation: 'pronounced "huh"',
    tradition: 'confucianism',
    shortDef: 'Blending different voices and talents together fairly, like instruments in a song.',
    plainExplanation:
      'Harmony does not mean everyone agrees on everything. Like soup with balanced flavors or an orchestra with different instruments, Civic Harmony welcomes diverse strengths under fair rules.',
    everydayExample:
      'Rotating speaking turns in a school club so both experienced and new students can shine.',
  },
  impermanence: {
    id: 'impermanence',
    term: 'Impermanence (Anicca)',
    pronunciation: 'pronounced "ah-nee-chah"',
    tradition: 'buddhism',
    shortDef: 'Understanding that feelings, seasons, and setbacks naturally change and pass.',
    plainExplanation:
      'In Buddhist wisdom, remembering impermanence softens fear and perfectionism. A stressful moment, a hard test, or uncertainty about the future is temporary—not your whole story.',
    everydayExample:
      'Reminding yourself that nervous feelings before graduation will shift as you take one steady step at a time.',
  },
  harmony_journal: {
    id: 'harmony_journal',
    term: 'Harmony Journal',
    pronunciation: 'Real-World Reflection Tool',
    tradition: 'general',
    shortDef: 'A practical log that turns philosophical wisdom into everyday K–12 life habits.',
    plainExplanation:
      'As you help each student, your Harmony Journal records the real-world skill you practiced—from teamwork agreements to mindful pauses—so you can use them at school and home.',
    everydayExample:
      'Opening your Journal anytime to review your collected strategies and build your Real-Life Action Plan.',
  },
};

export const SCENARIOS: ScenarioData[] = [
  {
    id: 'maya_group_project',
    index: 0,
    studentName: 'Maya',
    studentGrade: '7th Grade · Science Fair',
    studentPortraitKey: 'student_maya',
    studentPortraitPath: 'assets/sprites/student_maya.png',
    category: 'School Teamwork',
    title: 'The Unfinished Science Board',
    dilemmaText:
      'Maya’s science fair project is due in three days, and her partner Jordan hasn’t finished the experiment charts. Maya feels frustrated—part of her wants to take over the whole board in silence, while another part wants to complain angrily to the teacher.',
    initialStress: 72,
    idealTradition: 'confucianism',
    idealScaleRange: [54, 78],
    balanceHintLow:
      'Your heart is in the right place with Confucian Ren, but leaning too far toward Patience leaves the deadline unspoken. Try nudging the scale toward gentle, proactive Action.',
    balanceHintHigh:
      'Confucian Ren values shared duty, yet pushing all the way to forceful Action can feel controlling. Ease the fulcrum slightly toward balanced, respectful Action.',
    introTerms: ['ren', 'reciprocity'],
    highlightTerms: ['ren', 'reciprocity'],
    approaches: {
      confucianism: {
        tradition: 'confucianism',
        actionTitle: 'Invite Reciprocity & Shared Duty',
        actionSummary: 'Check in respectfully with Jordan, ask what’s blocking them, and split the remaining charts clearly.',
        feedbackIfChosen:
          'Beautiful! By leading with Ren and Reciprocity, Maya turns frustration into respectful teamwork.',
      },
      daoism: {
        tradition: 'daoism',
        actionTitle: 'Step Back & Let It Flow',
        actionSummary: 'Wait without saying anything and hope Jordan finishes the charts on their own.',
        feedbackIfChosen:
          'Wu Wei works best when we don’t force nature, but here a real team commitment needs clear, caring communication first. Try a tradition focused on relational duty.',
      },
      buddhism: {
        tradition: 'buddhism',
        actionTitle: 'Detach From the Grade',
        actionSummary: 'Quietly let go of caring about the project result and accept whatever happens.',
        feedbackIfChosen:
          'Mindful calm helps Maya cool down, yet simply detaching leaves Jordan unsupported and the teamwork unresolved. Which tradition emphasizes relational duty and reciprocity?',
      },
    },
    resolutionTitle: 'Harmony Through Shared Duty',
    resolutionReflection:
      'Maya calmly asked Jordan if the graph software was confusing. Together they split the data table and finished a day early—practicing Confucian Ren (caring responsibility) with balanced Action.',
    realWorldToolName: '3-Step Shared Responsibility Check-In',
    realWorldToolSteps: [
      'Ask with curiosity ("What part feels stuck?") instead of blame.',
      'Agree on two small, clear tasks with a friendly check-in time.',
      'Share credit openly when the team succeeds.',
    ],
  },
  {
    id: 'leo_peer_pressure',
    index: 1,
    studentName: 'Leo',
    studentGrade: '9th Grade · Group Chat',
    studentPortraitKey: 'student_leo',
    studentPortraitPath: 'assets/sprites/student_leo.png',
    category: 'Peer Pressure',
    title: 'The Viral Classmate Meme',
    dilemmaText:
      'In a noisy after-school group chat, several friends start teasing a quiet classmate with an embarrassing photo. They tag Leo and dare him to add a funny caption. Leo’s heart races—he doesn’t want to be mean, yet he worries they’ll tease him next if he doesn’t join in.',
    initialStress: 80,
    idealTradition: 'buddhism',
    idealScaleRange: [22, 46],
    balanceHintLow:
      'Buddhist Mindfulness is the right compass here, though staying at near-zero Patience can feel like freezing. Shift slightly closer to calm, steady Patience.',
    balanceHintHigh:
      'Buddhist Compassion fits Leo’s dilemma, yet pushing too far into reactive Action can escalate an online argument. Ease the scale toward reflective Patience first.',
    introTerms: ['mindfulness'],
    highlightTerms: ['mindfulness'],
    approaches: {
      confucianism: {
        tradition: 'confucianism',
        actionTitle: 'Lecture the Whole Chat',
        actionSummary: 'Send a long speech scolding everyone about school rules right away.',
        feedbackIfChosen:
          'Standing up for respect matters, but a heated lecture right now spikes tension in the chat. First, Leo needs a mindful pause and empathy for both himself and his classmate.',
      },
      daoism: {
        tradition: 'daoism',
        actionTitle: 'Go Along With the Crowd',
        actionSummary: 'Drift with the chat’s momentum and post a quick joke so nobody notices.',
        feedbackIfChosen:
          'Going with a harmful crowd isn’t true Wu Wei—it causes harm and leaves Leo feeling uneasy. Which tradition centers on mindful pause and compassion?',
      },
      buddhism: {
        tradition: 'buddhism',
        actionTitle: 'Pause With Mindful Compassion',
        actionSummary: 'Breathe through the pressure to fit in, refuse to pile on, and privately check on the classmate.',
        feedbackIfChosen:
          'Well balanced! Mindful Patience lets Leo notice the fear of judgment without obeying it, choosing genuine compassion.',
      },
    },
    resolutionTitle: 'Strength in the Mindful Pause',
    resolutionReflection:
      'Leo took a slow breath, recognized that the urge to impress the chat would pass, changed the subject calmly, and sent his classmate an encouraging message. Compassion lowered everyone’s stress.',
    realWorldToolName: 'The 10-Second Digital Pause',
    realWorldToolSteps: [
      'Notice body tension (racing heart, urge to reply fast) before typing.',
      'Ask: "Does this protect someone’s dignity, or feed a pile-on?"',
      'Redirect the group or offer quiet, kind support directly.',
    ],
  },
  {
    id: 'priya_exam_anxiety',
    index: 2,
    studentName: 'Priya',
    studentGrade: '11th Grade · Midterm Week',
    studentPortraitKey: 'student_priya',
    studentPortraitPath: 'assets/sprites/student_priya.png',
    category: 'Personal Stress',
    title: 'The 2 A.M. Study Spiral',
    dilemmaText:
      'Priya has a big chemistry midterm tomorrow. After missing two practice problems, she drank iced coffee and decided to force herself to re-read every chapter until dawn. Now the formulas blur together and her stress is climbing.',
    initialStress: 84,
    idealTradition: 'daoism',
    idealScaleRange: [18, 44],
    balanceHintLow:
      'Daoist Wu Wei is exactly what Priya needs, though total inaction might leave her feeling unprepared. Nudge slightly toward gentle, restorative Patience.',
    balanceHintHigh:
      'Daoist Wu Wei invites Priya to stop fighting her exhaustion—pushing the scale toward high Action repeats the forcing habit. Slide toward calm Patience.',
    introTerms: ['wu_wei'],
    highlightTerms: ['wu_wei'],
    approaches: {
      confucianism: {
        tradition: 'confucianism',
        actionTitle: 'Double Down on Discipline',
        actionSummary: 'Force herself to stay awake and drill three more practice sheets out of strict duty.',
        feedbackIfChosen:
          'Lifelong learning is noble, but forcing an exhausted brain past midnight works against how memory actually consolidates. Which tradition teaches working with nature’s grain?',
      },
      daoism: {
        tradition: 'daoism',
        actionTitle: 'Honor Natural Rhythm (Wu Wei)',
        actionSummary: 'Review just the two tricky concepts for 15 calm minutes, drink water, and sleep so memory settles naturally.',
        feedbackIfChosen:
          'Serene wisdom! Working with her mind’s natural sleep-and-memory rhythm is classic Wu Wei.',
      },
      buddhism: {
        tradition: 'buddhism',
        actionTitle: 'Ignore the Exam Altogether',
        actionSummary: 'Close the notebook in frustration and decide studying does not matter at all.',
        feedbackIfChosen:
          'Letting go of panic is helpful, yet Priya still benefits from a gentle, natural study rhythm rather than giving up. Try Daoist effortless flow.',
      },
    },
    resolutionTitle: 'Effortless Focus Over Burnout',
    resolutionReflection:
      'Instead of forcing through brain fog, Priya wrote down the two formulas cleanly, rested for eight hours, and walked into the exam clear-headed—discovering that Daoist Wu Wei achieves more with less strain.',
    realWorldToolName: 'Energy-Rhythm Study Plan',
    realWorldToolSteps: [
      'Study in 25-minute focused waves followed by a 5-minute stretch.',
      'Stop cramming when sentences blur—sleep locks in memory.',
      'Target 2–3 key weak spots instead of re-reading everything.',
    ],
  },
  {
    id: 'sam_club_leadership',
    index: 3,
    studentName: 'Sam',
    studentGrade: '10th Grade · Robotics Club',
    studentPortraitKey: 'student_sam',
    studentPortraitPath: 'assets/sprites/student_sam.png',
    category: 'Leadership Fairness',
    title: 'Who Speaks at the Showcase?',
    dilemmaText:
      'Sam is captain of the Robotics Club. Two close friends who built the robot arm insist only seniors should present at the school showcase, while a creative freshman who coded the sensors feels shut out. Tension is splitting the club.',
    initialStress: 76,
    idealTradition: 'confucianism',
    idealScaleRange: [58, 82],
    balanceHintLow:
      'Confucian Civic Harmony is the right path, but staying too passive lets unfairness linger. Move the scale toward steady, principled Action.',
    balanceHintHigh:
      'Great instinct with Confucian leadership, though pushing to extreme Action could feel dictatorial. Settle into confident, collaborative Action.',
    introTerms: ['civic_harmony'],
    highlightTerms: ['civic_harmony', 'reciprocity'],
    approaches: {
      confucianism: {
        tradition: 'confucianism',
        actionTitle: 'Lead With Fair Civic Harmony',
        actionSummary: 'Model fair leadership by setting a shared presentation rotation where builders and coders each present their craft.',
        feedbackIfChosen:
          'Inspiring leadership! Civic Harmony blends every member’s strengths under fair, transparent expectations.',
      },
      daoism: {
        tradition: 'daoism',
        actionTitle: 'Let Them Sort It Out Alone',
        actionSummary: 'Avoid making any club rule and let the loudest voices decide who presents.',
        feedbackIfChosen:
          'When a leader steps back completely during unfair exclusion, quieter students lose their voice. Which tradition emphasizes fair civic harmony and leadership by example?',
      },
      buddhism: {
        tradition: 'buddhism',
        actionTitle: 'Cancel the Showcase Speech',
        actionSummary: 'Remove the presentation entirely so nobody feels attached to the spotlight.',
        feedbackIfChosen:
          'Non-attachment eases ego, yet the club worked hard to share their robot! Sam can guide the group toward fair, inclusive Civic Harmony.',
      },
    },
    resolutionTitle: 'Many Voices, One Harmony',
    resolutionReflection:
      'Sam thanked the seniors for their craftsmanship and paired them with the freshman coder so each presented a two-minute segment. True Confucian leadership earns trust through fairness, not favoritism.',
    realWorldToolName: 'Fair Voice Rotation',
    realWorldToolSteps: [
      'Acknowledge experienced contributors while welcoming newcomers.',
      'Assign visible roles based on each person’s real work, not popularity.',
      'Publish clear, fair guidelines before showcase day.',
    ],
  },
  {
    id: 'kai_future_uncertainty',
    index: 4,
    studentName: 'Kai',
    studentGrade: '12th Grade · Graduation Season',
    studentPortraitKey: 'student_kai',
    studentPortraitPath: 'assets/sprites/student_kai.png',
    category: 'Life Transitions',
    title: 'Crossroads After Graduation',
    dilemmaText:
      'Everyone in Kai’s senior homeroom seems certain about their college or career path. Kai loves both art and environmental science and feels paralyzed—worried that picking the "wrong" first step will ruin everything forever.',
    initialStress: 78,
    idealTradition: 'buddhism',
    idealScaleRange: [38, 62],
    balanceHintLow:
      'Buddhist Impermanence brings real relief, yet leaning too far toward Patience keeps Kai stuck on the sidelines. Aim for the serene middle balance.',
    balanceHintHigh:
      'Buddhist mindfulness helps Kai breathe through comparison, yet rushing toward high Action feeds the panic to decide everything today. Find the centered middle balance.',
    introTerms: ['impermanence', 'harmony_journal'],
    highlightTerms: ['impermanence', 'mindfulness'],
    approaches: {
      confucianism: {
        tradition: 'confucianism',
        actionTitle: 'Copy the Safest Traditional Path',
        actionSummary: 'Pick whatever prestigious major impresses others most, ignoring Kai’s curiosity.',
        feedbackIfChosen:
          'Respecting mentors is valuable, yet choosing purely out of comparison misses Kai’s deeper fear of change. Which tradition teaches Impermanence and calm detachment from comparison?',
      },
      daoism: {
        tradition: 'daoism',
        actionTitle: 'Skip All Applications This Year',
        actionSummary: 'Make zero plans at all and wait for a completely random sign.',
        feedbackIfChosen:
          'Easing perfectionism helps, but Kai still wants a thoughtful next step—held lightly, not abandoned. Look to Impermanence and balanced mindfulness.',
      },
      buddhism: {
        tradition: 'buddhism',
        actionTitle: 'Embrace Impermanence & Balanced Steps',
        actionSummary: 'Recognize that careers evolve over time, release comparison to peers, and apply to flexible programs blending art and science.',
        feedbackIfChosen:
          'Profound balance! Holding the future lightly while taking steady, centered steps transforms anxiety into curiosity.',
      },
    },
    resolutionTitle: 'Walking Forward With an Open Hand',
    resolutionReflection:
      'Kai realized that a first step after high school is a doorway, not a cage. By pairing Buddhist Impermanence with a centered balance of Patience and Action, Kai planned two exciting interdisciplinary visits.',
    realWorldToolName: 'Open-Hand Next Step Plan',
    realWorldToolSteps: [
      'Separate curiosity ("What excites me?") from comparison ("What are peers doing?").',
      'Remember paths can grow and pivot—focus on the next good step, not forever.',
      'Combine patience (reflection) with one concrete action each week.',
    ],
  },
];

export interface TutorialStepData {
  title: string;
  body: string;
  tip: string;
  highlightTarget: 'desk' | 'scale' | 'cards' | 'stress';
}

export const TUTORIAL_STEPS: TutorialStepData[] = [
  {
    title: 'Welcome to the Harmony Desk',
    body: 'You are a comparative-philosophy scholar. K–12 students visit your serene desk facing everyday dilemmas—teamwork conflicts, peer pressure, exam stress, and leadership choices.',
    tip: 'Read each student’s story calmly. Underlined terms can be tapped anytime for plain-English explanations.',
    highlightTarget: 'desk',
  },
  {
    title: 'Adjust the Balance Scale Fulcrum',
    body: 'Every dilemma calls for the right blend of Patience (reflective stillness on the left) and Action (proactive engagement on the right).',
    tip: 'Drag the golden scale directly on the desk, use the slider, or press Left / Right keys to tune the balance.',
    highlightTarget: 'scale',
  },
  {
    title: 'Choose a Wisdom Tradition',
    body: 'Select one of three complementary Eastern traditions—Confucianism (Ren & Civic Harmony), Daoism (Wu Wei effortless flow), or Buddhism (Mindfulness & Compassion)—then tap Apply Wisdom.',
    tip: 'Each tradition shines in different situations—none is "better," they work together like tools in a scholar’s kit.',
    highlightTarget: 'cards',
  },
  {
    title: 'Watch the Stress Heartbeat & Lotus',
    body: 'The glowing Heartbeat Meter tracks the student’s stress (0–100%). Balanced wisdom lowers stress and blooms an ink-wash lotus beneath their feet, unlocking a real-world skill for your Harmony Journal.',
    tip: 'If a choice raises stress, read the gentle hint, adjust your scale or tradition, and try again!',
    highlightTarget: 'stress',
  },
];
