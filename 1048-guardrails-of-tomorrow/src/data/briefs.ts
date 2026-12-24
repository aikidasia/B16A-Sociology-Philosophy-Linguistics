import type { AdvisorProfile, MeterKey, PolicyBrief } from '../types';

export const METER_META: Record<
  MeterKey,
  { label: string; short: string; color: string; desc: string }
> = {
  innovation: {
    label: 'Innovation Speed',
    short: 'Innovation',
    color: '#38bdf8',
    desc: 'How fast helpful new technology reaches schools, clinics, and neighborhoods.',
  },
  rights: {
    label: 'Individual Rights',
    short: 'Rights',
    color: '#a78bfa',
    desc: 'Personal privacy, Informed Consent, and control over your own voice and body.',
  },
  equity: {
    label: 'Equity',
    short: 'Equity',
    color: '#34d399',
    desc: 'Fair treatment for every community, checking for Algorithmic Bias before harm happens.',
  },
  safety: {
    label: 'Safety',
    short: 'Safety',
    color: '#fbbf24',
    desc: 'Protection from accidents, fraud, leaks, and unsafe automation.',
  },
};

export const ADVISORS: AdvisorProfile[] = [
  {
    id: 'ethicist',
    name: 'Dr. Maya Lin',
    role: 'Bioethicist',
    accent: '#2dd4bf',
    spriteKey: 'advisor_ethicist',
    imagePath: 'assets/sprites/advisor_ethicist.png',
    focusMeter: 'rights',
  },
  {
    id: 'engineer',
    name: 'Devon Park',
    role: 'Systems Engineer',
    accent: '#38bdf8',
    spriteKey: 'advisor_engineer',
    imagePath: 'assets/sprites/advisor_engineer.png',
    focusMeter: 'innovation',
  },
  {
    id: 'advocate',
    name: 'Elena Morales',
    role: 'Community Advocate',
    accent: '#34d399',
    spriteKey: 'advisor_advocate',
    imagePath: 'assets/sprites/advisor_advocate.png',
    focusMeter: 'equity',
  },
  {
    id: 'legal',
    name: 'Marcus Vance',
    role: 'Legal Counsel',
    accent: '#fbbf24',
    spriteKey: 'advisor_legal',
    imagePath: 'assets/sprites/advisor_legal.png',
    focusMeter: 'safety',
  },
];

export const POLICY_BRIEFS: PolicyBrief[] = [
  {
    id: 'facial_recognition',
    number: 1,
    title: 'Facial Recognition in Public Schools & Transit',
    category: 'Brief 1 of 5 • Biometrics & Public Space',
    scenario:
      'City transit and local schools want to install automatic face-scanning cameras at entrances to speed up attendance and spot trespassers. Critics warn that Biometric Data is permanent and that Algorithmic Bias causes false matches on students.',
    realWorldContext:
      'Real-world civic boards weigh faster entry and campus security against student privacy and fair testing.',
    advisorNotes: {
      ethicist:
        'A faceprint cannot be changed like a password. Without Informed Consent, students lose control over their own identity just to walk into class.',
      engineer:
        'If we ban all smart cameras, we lose helpful safety alerts. Using strict accuracy testing and short auto-delete windows gives us safer tech.',
      advocate:
        'Tests show face scanners misidentify students of color and younger kids far more often. One wrong alert can unfairly embarrass or detain an innocent teen.',
      legal:
        'Schools can face lawsuits if Biometric Data leaks or gets shared with outside agencies. Clear retention limits and Human-in-the-Loop rules protect everyone.',
    },
    clauses: [
      {
        id: 'fr_open',
        title: 'Fast-Track Campus & Transit Rollout',
        description:
          'Deploy face scanners at all gates immediately with a central 1-year log to maximize speed and security alerts.',
        deltas: { innovation: +16, rights: -22, equity: -16, safety: +14 },
        outcomeNote: 'Fast rollout boosted security speed, but families raised strong privacy and fairness concerns.',
      },
      {
        id: 'fr_guardrails',
        title: 'Opt-In Access + Accuracy Guardrails',
        description:
          'Allow badge-tap by default; face scan is strictly optional with Informed Consent, quarterly Algorithmic Bias audits, and 24-hour auto-delete.',
        deltas: { innovation: +6, rights: +10, equity: +10, safety: +6 },
        outcomeNote: 'Balanced opt-in guardrails protected student dignity while keeping modern safety tools viable.',
      },
      {
        id: 'fr_moratorium',
        title: 'Strict Public-Space Ban',
        description:
          'Prohibit facial recognition in schools and transit completely for 5 years until independent national standards exist.',
        deltas: { innovation: -18, rights: +18, equity: +12, safety: -8 },
        outcomeNote: 'The ban safeguarded student privacy, though transit teams worried about slower emergency response.',
      },
    ],
    civicTool: {
      id: 'consent_checklist',
      name: 'Civic Tool: Consent Checklist',
      wizardTitle: 'New Civic Tool: Consent Checklist',
      wizardBody:
        'Real ethics councils pair laws with practical checklists! Toggle up to 2 everyday safeguards below to fine-tune your treaty clause before ratifying.',
      prompt: 'Select up to 2 practical safeguards to attach to Brief 1:',
      mode: 'multi',
      maxSelections: 2,
      options: [
        {
          id: 'cc_plain_form',
          label: '1-Page Plain-Language Family Notice',
          hint: '+5 Rights, +4 Equity',
          deltas: { rights: 5, equity: 4 },
        },
        {
          id: 'cc_human_review',
          label: 'Require Human-in-the-Loop Alert Check',
          hint: '+6 Safety, +4 Equity, -3 Innovation',
          deltas: { safety: 6, equity: 4, innovation: -3 },
        },
        {
          id: 'cc_sandbox',
          label: '90-Day Pilot Sandbox with Open Metrics',
          hint: '+6 Innovation, +3 Safety',
          deltas: { innovation: 6, safety: 3 },
        },
      ],
    },
  },
  {
    id: 'synthetic_voices',
    number: 2,
    title: 'Synthetic Voices & AI Authorship',
    category: 'Brief 2 of 5 • Media Literacy & Consent',
    scenario:
      'New voice-cloning apps let students with speech disabilities communicate in natural voices, and help teachers translate lessons. However, Synthetic Media is also being used for prank calls, scam impersonations, and copying musicians without permission.',
    realWorldContext:
      'Media literacy councils protect creative ownership and accessibility while stopping deceptive deepfakes.',
    advisorNotes: {
      ethicist:
        'Your voice is part of your personal identity. Cloning anyone’s voice without explicit Informed Consent crosses a fundamental ethical line.',
      engineer:
        'Digital watermarks and open provenance tags let assistive voice tools thrive while helping phones flag fake scam calls automatically.',
      advocate:
        'Small artists and multilingual students need affordable creative tools—do not lock assistive speech tech behind expensive corporate licenses.',
      legal:
        'Clear authorship labels and strict penalties for non-consensual impersonation give schools and courts enforceable rules.',
    },
    clauses: [
      {
        id: 'sv_unrestricted',
        title: 'Open Creative Market (Minimal Rules)',
        description:
          'Allow any voice cloning and AI authorship tool with only voluntary labels so startups can innovate rapidly.',
        deltas: { innovation: +18, rights: -18, equity: -10, safety: -18 },
        outcomeNote: 'Open tools accelerated creative apps, but voice scams and uncredited copying surged.',
      },
      {
        id: 'sv_watermark',
        title: 'Consent-First + Mandatory Watermarks',
        description:
          'Require verified voice-owner Informed Consent, invisible provenance watermarks on Synthetic Media, and free licenses for accessibility tools.',
        deltas: { innovation: +8, rights: +12, equity: +10, safety: +10 },
        outcomeNote: 'Verified consent and watermarks curbed scams while supporting assistive speech tech.',
      },
      {
        id: 'sv_lockdown',
        title: 'Heavy Licensing & School Ban',
        description:
          'Ban AI voice and text generators in public schools and require government permits for every Synthetic Media model.',
        deltas: { innovation: -20, rights: +10, equity: -12, safety: +14 },
        outcomeNote: 'Strict permits cut deepfakes, but students needing assistive voice tools lost valuable support.',
      },
    ],
    civicTool: {
      id: 'attribution_stamp',
      name: 'Civic Tool: Disclosure & Attribution Stamp',
      wizardTitle: 'New Civic Tool: Disclosure & Attribution Stamp',
      wizardBody:
        'Media literacy relies on transparent labels! Choose 1 standard disclosure stamp that every AI tool in your district must display.',
      prompt: 'Choose 1 public disclosure rule to attach to Brief 2:',
      mode: 'single',
      maxSelections: 1,
      options: [
        {
          id: 'as_audio_chime',
          label: 'Audible "AI-Generated" Tag on Cloned Audio',
          hint: '+7 Safety, +4 Rights, -3 Innovation',
          deltas: { safety: 7, rights: 4, innovation: -3 },
        },
        {
          id: 'as_creator_credit',
          label: 'Creator Credit & Royalty Ledger',
          hint: '+7 Equity, +5 Rights',
          deltas: { equity: 7, rights: 5 },
        },
        {
          id: 'as_assistive_fast',
          label: 'Fast-Track Assistive Speech Exemption',
          hint: '+7 Innovation, +5 Equity',
          deltas: { innovation: 7, equity: 5 },
        },
      ],
    },
  },
  {
    id: 'genetic_screening',
    number: 3,
    title: 'Genetic Screening & Health Privacy',
    category: 'Brief 3 of 5 • Bioethics & DNA Privacy',
    scenario:
      'A new low-cost Genetic Screening program can spot treatable childhood heart and metabolic conditions from a quick cheek swab. Hospitals want to pool DNA records to speed up cures, while families fear a Data Broker or insurer could misuse their results.',
    realWorldContext:
      'Bioethics boards balance life-saving medical research against lifelong genetic privacy and discrimination risks.',
    advisorNotes: {
      ethicist:
        'DNA tells stories not just about you, but about your parents and siblings too. Families must have the right to opt out or erase samples at any time.',
      engineer:
        'Privacy-preserving encryption lets researchers spot disease patterns without ever seeing a patient’s name or home address.',
      advocate:
        'Historically, medical databases under-represented minority communities—making treatments less accurate for them. Fair access matters as much as privacy.',
      legal:
        'A strict firewall banning insurers and any Data Broker from touching screening records is essential before a single swab is collected.',
    },
    clauses: [
      {
        id: 'gs_commercial',
        title: 'Shared Research & Biotech Marketplace',
        description:
          'Auto-enroll clinics and allow de-identified DNA datasets to be licensed to private biotech firms to fund faster cures.',
        deltas: { innovation: +18, rights: -20, equity: -10, safety: +6 },
        outcomeNote: 'Shared DNA datasets sped up drug discovery, but families feared re-identification and broker sales.',
      },
      {
        id: 'gs_firewall',
        title: 'Strict Medical Firewall + Opt-In Research',
        description:
          'Offer free voluntary Genetic Screening with encrypted storage, zero Data Broker access, and separate Informed Consent for research.',
        deltas: { innovation: +8, rights: +12, equity: +10, safety: +10 },
        outcomeNote: 'The medical firewall built family confidence while advancing life-saving early screening.',
      },
      {
        id: 'gs_paper_only',
        title: 'Clinic-Only Records (No Digital Sharing)',
        description:
          'Keep every DNA result isolated on local clinic records with no shared research network allowed.',
        deltas: { innovation: -18, rights: +16, equity: -8, safety: +4 },
        outcomeNote: 'Local-only records maximized privacy, but rare-disease research slowed sharply.',
      },
    ],
    civicTool: {
      id: 'privacy_impact',
      name: 'Civic Tool: Privacy Impact Assessment',
      wizardTitle: 'New Civic Tool: Privacy Impact Assessment',
      wizardBody:
        'Before hospitals launch a health-tech system, they run a Privacy Impact Assessment (PIA) to catch leaks early. Pick up to 2 PIA protections below.',
      prompt: 'Select up to 2 Privacy Impact Assessment safeguards:',
      mode: 'multi',
      maxSelections: 2,
      options: [
        {
          id: 'pia_delete',
          label: 'Right to Delete Sample at Age 18',
          hint: '+7 Rights, +3 Safety',
          deltas: { rights: 7, safety: 3 },
        },
        {
          id: 'pia_equity_fund',
          label: 'Free Counseling & Access for Rural Clinics',
          hint: '+8 Equity, -2 Innovation',
          deltas: { equity: 8, innovation: -2 },
        },
        {
          id: 'pia_anon_api',
          label: 'Encrypted Research Sandbox for Universities',
          hint: '+7 Innovation, +4 Safety',
          deltas: { innovation: 7, safety: 4 },
        },
      ],
    },
  },
  {
    id: 'automated_hiring',
    number: 4,
    title: 'Automated Hiring & Equity Audits',
    category: 'Brief 4 of 5 • Fairness & Opportunity',
    scenario:
      'Local employers and summer youth-internship programs adopted AI resume screeners to sort 10,000 applications in minutes. Community testers discovered Algorithmic Bias: the model penalized applicants from certain zip codes and non-traditional schools.',
    realWorldContext:
      'City councils increasingly require independent bias audits and human appeals for automated hiring tools.',
    advisorNotes: {
      ethicist:
        'When an algorithm quietly rejects a student’s first internship without explanation, it strips away fairness and transparency.',
      engineer:
        'We can strip zip-code proxies and run automated fairness benchmarks every month—faster than manual review if designed carefully.',
      advocate:
        'Affected job seekers deserve a voice! A Public Comment Period lets students and workers point out blind spots engineers miss.',
      legal:
        'Requiring an Audit Trail and a Human-in-the-Loop appeal process prevents unlawful discrimination claims.',
    },
    clauses: [
      {
        id: 'ah_speed',
        title: 'Self-Regulated Fast Screening',
        description:
          'Let employers tune their own AI screeners privately to keep hiring costs low and response times instant.',
        deltas: { innovation: +16, rights: -12, equity: -22, safety: -8 },
        outcomeNote: 'Hiring stayed rapid, but zip-code bias deepened distrust among young applicants.',
      },
      {
        id: 'ah_audited',
        title: 'Independent Bias Audits + Human Appeal',
        description:
          'Require annual third-party Algorithmic Bias audits, plain-language rejection reasons, and Human-in-the-Loop review on request.',
        deltas: { innovation: +4, rights: +10, equity: +16, safety: +8 },
        outcomeNote: 'Audited hiring tools plus human appeals caught unfair filters while keeping applications moving.',
      },
      {
        id: 'ah_manual',
        title: 'Ban Automated Screening Completely',
        description:
          'Require 100% manual human reading for every resume in city-funded programs, banning AI sorting tools.',
        deltas: { innovation: -18, rights: +8, equity: +10, safety: +4 },
        outcomeNote: 'Manual review removed AI bias, though small employers struggled with huge backlogs.',
      },
    ],
    civicTool: {
      id: 'public_comment',
      name: 'Civic Tool: Public Comment Period',
      wizardTitle: 'New Civic Tool: Public Comment Period',
      wizardBody:
        'In real civic governance, leaders open a Public Comment Period so residents can propose amendments before a rule becomes final. Adopt 1 citizen amendment below!',
      prompt: 'Read citizen feedback and adopt 1 community amendment:',
      mode: 'single',
      maxSelections: 1,
      options: [
        {
          id: 'pc_student',
          label: 'High Schooler Testimony: "Show applicants what skills were scored."',
          hint: '+7 Rights, +5 Equity',
          deltas: { rights: 7, equity: 5 },
        },
        {
          id: 'pc_smallbiz',
          label: 'Small Business Owner: "Provide a free city-vetted fair screener."',
          hint: '+7 Innovation, +5 Equity',
          deltas: { innovation: 7, equity: 5 },
        },
        {
          id: 'pc_watchdog',
          label: 'Civic Watchdog: "Publish an open annual Audit Trail report."',
          hint: '+6 Safety, +6 Equity, -2 Innovation',
          deltas: { safety: 6, equity: 6, innovation: -2 },
        },
      ],
    },
  },
  {
    id: 'emergency_drones',
    number: 5,
    title: 'Autonomous Emergency Drones & Safety',
    category: 'Brief 5 of 5 • Final Charter Ratification',
    scenario:
      'An Autonomous System of medical drones can fly defibrillators and allergy injectors to parks and schools in 90 seconds—five times faster than traffic. Residents love the life-saving speed, but worry about backyard camera privacy and low-altitude crash risks.',
    realWorldContext:
      'Final council charters combine safety engineering, flight-log transparency, and emergency oversight boards.',
    advisorNotes: {
      ethicist:
        'Emergency life-saving tech earns trust when cameras strictly point downward at the landing pad and never record neighborhoods.',
      engineer:
        'Redundant parachutes, obstacle radar, and dedicated aerial corridors make these drones dramatically safer than road traffic.',
      advocate:
        'Make sure drone hubs are placed in underserved neighborhoods first—not only wealthy downtown districts.',
      legal:
        'Publish an open Audit Trail for every flight and require a certified human supervisor with an instant emergency kill-switch.',
    },
    clauses: [
      {
        id: 'ed_rapid',
        title: 'Citywide Instant Drone Network',
        description:
          'Approve 24/7 autonomous flights across all neighborhoods with continuous HD navigation recording to train faster routes.',
        deltas: { innovation: +18, rights: -20, equity: +4, safety: -12 },
        outcomeNote: 'Response times dropped dramatically, but backyard filming and near-miss reports sparked uproar.',
      },
      {
        id: 'ed_charter',
        title: 'Safety-Corridor Medical Charter',
        description:
          'Deploy drones in underserved & school zones first with parachute failsafes, downward-only blurred sensors, and an open flight Audit Trail.',
        deltas: { innovation: +10, rights: +8, equity: +12, safety: +14 },
        outcomeNote: 'Life-saving drones launched safely with strong privacy shields and neighborhood-first coverage.',
      },
      {
        id: 'ed_grounded',
        title: 'Delay Drones Until 2030',
        description:
          'Keep emergency medical deliveries road-only until federal aviation agencies complete multi-year urban studies.',
        deltas: { innovation: -20, rights: +12, equity: -10, safety: +6 },
        outcomeNote: 'Skies stayed quiet, but clinics lost precious minutes during cardiac and allergy emergencies.',
      },
    ],
    civicTool: {
      id: 'oversight_charter',
      name: 'Civic Tool: Oversight & Kill-Switch Charter',
      wizardTitle: 'Final Civic Tool: Oversight Charter',
      wizardBody:
        'Great treaties don’t end at signing—they include ongoing accountability! Choose up to 2 oversight rules to seal the Guardrails of Tomorrow Charter.',
      prompt: 'Select up to 2 permanent oversight mechanisms:',
      mode: 'multi',
      maxSelections: 2,
      options: [
        {
          id: 'oc_killswitch',
          label: 'Instant Human-in-the-Loop Emergency Kill-Switch',
          hint: '+8 Safety, -2 Innovation',
          deltas: { safety: 8, innovation: -2 },
        },
        {
          id: 'oc_open_logs',
          label: 'Public Flight Audit Trail & Privacy Blur',
          hint: '+7 Rights, +4 Safety',
          deltas: { rights: 7, safety: 4 },
        },
        {
          id: 'oc_youth_seat',
          label: 'Youth & Community Seat on Review Board',
          hint: '+7 Equity, +4 Innovation',
          deltas: { equity: 7, innovation: 4 },
        },
      ],
    },
  },
];
