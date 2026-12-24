import type { DebateScenario, MeterKey } from '../types';

export const DEBATE_SCENARIOS: Record<MeterKey | 'midterm', DebateScenario> = {
  rights: {
    id: 'debate_rights',
    title: 'Emergency Town Hall: Privacy & Rights Backlash',
    reason: 'Individual Rights drifted outside the 25–85% Healthy Zone! Citizens demand answers.',
    triggerMeter: 'rights',
    rounds: [
      {
        speaker: 'Jordan Patel',
        role: '11th Grade Student',
        concern:
          '"It feels like our faces and voices are being tracked everywhere without asking us first. How do we know our personal data won’t follow us forever?"',
        options: [
          {
            stance: 'Empathetic Listening',
            text: 'Acknowledge students’ fear and commit to plain-language opt-in forms immediately.',
            trustDelta: +14,
            meterDeltas: { rights: +12, equity: +4 },
            feedback: 'Jordan nods—families appreciate being heard with concrete consent promises.',
          },
          {
            stance: 'Corrective Guardrail',
            text: 'Add a strict 30-day auto-delete rule and independent privacy audit starting this week.',
            trustDelta: +16,
            meterDeltas: { rights: +15, safety: +5, innovation: -3 },
            feedback: 'Strong guardrail! The crowd applauds the enforceable deletion timer.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Share the encryption report showing how records are scrambled before storage.',
            trustDelta: +8,
            meterDeltas: { rights: +6, innovation: +4 },
            feedback: 'Helpful transparency, though some parents still want stronger opt-out rights.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Tell the crowd that privacy delays progress and move on to the next agenda item.',
            trustDelta: -15,
            meterDeltas: { rights: -6, equity: -4 },
            feedback: 'Murmurs ripple through the hall—dismissing concerns erodes Public Trust.',
          },
        ],
      },
      {
        speaker: 'Samira Al-Mansoor',
        role: 'Parent & Nurse',
        concern:
          '"Who gets penalized if a vendor sells our family’s data to a Data Broker? Rules mean nothing without real accountability."',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Enact automatic contract termination and heavy fines for any unauthorized data sharing.',
            trustDelta: +15,
            meterDeltas: { rights: +12, safety: +8 },
            feedback: 'Clear enforcement wins over skeptical parents across the chamber.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Invite parent representatives onto the quarterly Privacy Impact Assessment board.',
            trustDelta: +13,
            meterDeltas: { rights: +9, equity: +8 },
            feedback: 'Giving families a seat at the table calms the room.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Publish a public vendor scorecard every quarter so citizens can inspect compliance.',
            trustDelta: +11,
            meterDeltas: { rights: +7, safety: +5 },
            feedback: 'Open scorecards boost confidence in council oversight.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Promise vendors "usually follow guidelines" and close public comments early.',
            trustDelta: -14,
            meterDeltas: { rights: -5, safety: -5 },
            feedback: 'The hall grows tense—citizens expect enforceable protections.',
          },
        ],
      },
      {
        speaker: 'Coach Rivera',
        role: 'Community Center Director',
        concern:
          '"Can we keep the helpful parts of this technology without forcing every neighbor to give up their privacy?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Guarantee a zero-penalty non-digital alternative at every school and clinic.',
            trustDelta: +16,
            meterDeltas: { rights: +12, equity: +10 },
            feedback: 'Applause! Offering an equal non-digital option restores balance.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Run a 60-day opt-in pilot and publish the results before deciding next steps.',
            trustDelta: +12,
            meterDeltas: { innovation: +6, rights: +8 },
            feedback: 'A measured pilot satisfies both innovators and cautious families.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Host monthly neighborhood office hours to review any citizen complaints.',
            trustDelta: +10,
            meterDeltas: { rights: +8, equity: +6 },
            feedback: 'Neighbors appreciate the open door and respectful tone.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Insist everyone must use the same system to keep costs down.',
            trustDelta: -12,
            meterDeltas: { rights: -6, equity: -6 },
            feedback: 'Forcing participation deepens public frustration.',
          },
        ],
      },
    ],
  },

  innovation: {
    id: 'debate_innovation',
    title: 'Emergency Town Hall: Stalled Progress & Bottlenecks',
    reason: 'Innovation Speed drifted outside the 25–85% Healthy Zone! Hospitals and educators are speaking up.',
    triggerMeter: 'innovation',
    rounds: [
      {
        speaker: 'Dr. Kenji Sato',
        role: 'Pediatric Clinic Lead',
        concern:
          '"Our clinic waits months for approvals on simple assistive tools. Can we keep strong guardrails without blocking life-saving help?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Create a fast-track Safety Sandbox for verified medical and accessibility tools.',
            trustDelta: +16,
            meterDeltas: { innovation: +15, safety: +5 },
            feedback: 'Dr. Sato smiles—a Safety Sandbox speeds up cures without cutting corners!',
          },
          {
            stance: 'Data & Evidence',
            text: 'Set a clear 30-day review clock so teams know exact standards upfront.',
            trustDelta: +13,
            meterDeltas: { innovation: +12, equity: +4 },
            feedback: 'Predictable rules help small labs and schools plan responsibly.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Thank clinicians for speaking up and form a joint medical-ethics fast committee.',
            trustDelta: +11,
            meterDeltas: { innovation: +9, rights: +4 },
            feedback: 'Warm collaboration eases tension in the auditorium.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Scrap all reviews immediately and let any product launch untested.',
            trustDelta: -14,
            meterDeltas: { innovation: +8, safety: -12, rights: -8 },
            feedback: 'Dropping every guardrail alarms parents and legal advisors alike!',
          },
        ],
      },
      {
        speaker: 'Tasha Brooks',
        role: 'High School Robotics Teacher',
        concern:
          '"Students want to learn responsible AI engineering, not fear every new tool. How does the council support ethical innovation?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Fund open-source classroom testbeds with built-in privacy and fairness templates.',
            trustDelta: +15,
            meterDeltas: { innovation: +14, equity: +8 },
            feedback: 'Cheers from the student section—safe learning sandboxes spark excitement!',
          },
          {
            stance: 'Data & Evidence',
            text: 'Publish clear "Green-Light" checklists so educators know what is already approved.',
            trustDelta: +12,
            meterDeltas: { innovation: +11, safety: +4 },
            feedback: 'Clear checklists remove guesswork for teachers.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Invite student builders to demo ethical projects at the next council session.',
            trustDelta: +11,
            meterDeltas: { innovation: +8, equity: +7 },
            feedback: 'Students feel respected as future civic builders.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Tell schools to wait until next decade before touching emerging tech.',
            trustDelta: -13,
            meterDeltas: { innovation: -8, equity: -4 },
            feedback: 'Educators sigh—avoiding technology doesn’t prepare students for tomorrow.',
          },
        ],
      },
      {
        speaker: 'Priya Nair',
        role: 'Accessibility App Founder',
        concern:
          '"Giant corporations can afford expensive legal permits, but tiny community startups cannot. Will our voice tools survive?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Waive audit fees for non-profits and small accessibility teams using open standards.',
            trustDelta: +16,
            meterDeltas: { innovation: +12, equity: +12 },
            feedback: 'Brilliant compromise—protecting small ethical builders lifts both Equity and Innovation.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Provide shared city testing labs so small teams can verify safety at zero cost.',
            trustDelta: +14,
            meterDeltas: { innovation: +11, safety: +6 },
            feedback: 'Practical public infrastructure earns enthusiastic nods.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Promise to review permit paperwork and cut redundant forms in half.',
            trustDelta: +10,
            meterDeltas: { innovation: +9, rights: +3 },
            feedback: 'A welcome step toward smarter, leaner governance.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Reply that only large companies should build regulated technology.',
            trustDelta: -15,
            meterDeltas: { innovation: -6, equity: -10 },
            feedback: 'The audience protests—fair innovation should include community builders!',
          },
        ],
      },
    ],
  },

  equity: {
    id: 'debate_equity',
    title: 'Emergency Town Hall: Fairness & Bias Protest',
    reason: 'Equity drifted outside the 25–85% Healthy Zone! Community groups demand fair treatment.',
    triggerMeter: 'equity',
    rounds: [
      {
        speaker: 'Mateo Cruz',
        role: 'Youth Internship Applicant',
        concern:
          '"Neighbors from our zip code keep getting flagged or rejected by automated systems. Why wasn’t this tested on diverse communities first?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Pause biased modules immediately and require diverse accuracy benchmarks before relaunch.',
            trustDelta: +16,
            meterDeltas: { equity: +16, safety: +5, innovation: -3 },
            feedback: 'Standing ovation—pausing unfair software shows real civic courage.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Apologize for the blind spot and guarantee human review for every affected applicant.',
            trustDelta: +14,
            meterDeltas: { equity: +13, rights: +6 },
            feedback: 'Mateo appreciates the direct accountability and immediate human review.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Release the full neighborhood error-rate breakdown publicly by Friday.',
            trustDelta: +11,
            meterDeltas: { equity: +9, rights: +4 },
            feedback: 'Transparency is a good start, and citizens will watch the follow-up closely.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Claim math cannot be biased and keep the current system unchanged.',
            trustDelta: -16,
            meterDeltas: { equity: -8, rights: -4 },
            feedback: 'Boos echo across the room—data reflects human history and must be audited!',
          },
        ],
      },
      {
        speaker: 'Grace Okafor',
        role: 'Public Library Director',
        concern:
          '"Not every family has high-speed internet or a smartphone. If civic tools are digital-only, who gets left behind?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Fund library kiosks and multilingual paper alternatives for every council program.',
            trustDelta: +15,
            meterDeltas: { equity: +14, rights: +5 },
            feedback: 'Accessible public kiosks ensure every resident has an equal voice.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Partner with libraries and community centers to co-design future rollouts.',
            trustDelta: +13,
            meterDeltas: { equity: +11, innovation: +3 },
            feedback: 'Grace smiles—co-designing with libraries prevents exclusion.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Track neighborhood access rates monthly and reallocate funding where gaps appear.',
            trustDelta: +12,
            meterDeltas: { equity: +10, safety: +3 },
            feedback: 'Measurable equity goals build lasting accountability.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Say everyone will eventually buy smartphones so no backup is needed.',
            trustDelta: -14,
            meterDeltas: { equity: -8 },
            feedback: 'Dismissing the digital divide hurts Public Trust.',
          },
        ],
      },
      {
        speaker: 'Hannah Kim',
        role: 'Disability Rights Advocate',
        concern:
          '"Will assistive technology stay affordable and accessible for students who rely on it every day?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Guarantee public funding and open-access exemptions for verified assistive tech.',
            trustDelta: +16,
            meterDeltas: { equity: +14, innovation: +6 },
            feedback: 'Warm applause—inclusive guardrails lift everyone up!',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Establish a permanent Disability Advisory Seat on the ethics council.',
            trustDelta: +14,
            meterDeltas: { equity: +12, rights: +6 },
            feedback: 'Permanent representation strengthens trust across the city.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Require universal accessibility testing on every city-approved app.',
            trustDelta: +12,
            meterDeltas: { equity: +10, safety: +4 },
            feedback: 'Universal testing makes tech better for all residents.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Leave accessibility up to private market pricing.',
            trustDelta: -14,
            meterDeltas: { equity: -8 },
            feedback: 'Citizens object—basic accessibility is a civic right, not a luxury.',
          },
        ],
      },
    ],
  },

  safety: {
    id: 'debate_safety',
    title: 'Emergency Town Hall: Public Safety Alert',
    reason: 'Safety drifted outside the 25–85% Healthy Zone! Emergency responders and parents want answers.',
    triggerMeter: 'safety',
    rounds: [
      {
        speaker: 'Chief Marcus Bell',
        role: 'Fire & Rescue Coordinator',
        concern:
          '"When automated systems fail without a Human-in-the-Loop backup, seconds matter. What stops a glitch from causing real harm?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Mandate physical kill-switches, failsafe modes, and live human supervision.',
            trustDelta: +16,
            meterDeltas: { safety: +16, rights: +4, innovation: -2 },
            feedback: 'Chief Bell salutes—redundant failsafes are the gold standard of safety.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Require 1,000 hours of stress-test simulations before public deployment.',
            trustDelta: +14,
            meterDeltas: { safety: +13, innovation: +4 },
            feedback: 'Rigorous stress testing reassures engineers and residents alike.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Bring first responders directly into every safety review before voting.',
            trustDelta: +12,
            meterDeltas: { safety: +10, equity: +4 },
            feedback: 'Frontline responders appreciate having a real voice in safety policy.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Say glitches are rare and push forward without extra testing.',
            trustDelta: -16,
            meterDeltas: { safety: -8, rights: -4 },
            feedback: 'Gasps across the chamber—gambling with public safety destroys trust.',
          },
        ],
      },
      {
        speaker: 'Lydia Morales',
        role: 'Neighborhood Watch Volunteer',
        concern:
          '"Scammers are already using fake voices and unverified apps to trick seniors. How will the council protect vulnerable neighbors?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Launch a rapid scam-alert hotline and require verified caller/media provenance.',
            trustDelta: +15,
            meterDeltas: { safety: +14, rights: +6 },
            feedback: 'Practical protections calm anxious families immediately.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Host free family media-literacy workshops at every neighborhood school.',
            trustDelta: +13,
            meterDeltas: { safety: +10, equity: +8 },
            feedback: 'Empowering families with media literacy is a huge hit!',
          },
          {
            stance: 'Data & Evidence',
            text: 'Publish weekly threat updates and require an Audit Trail for all civic vendors.',
            trustDelta: +11,
            meterDeltas: { safety: +11, innovation: +2 },
            feedback: 'Open threat tracking keeps everyone informed.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Tell residents it is their own responsibility to spot deepfakes.',
            trustDelta: -14,
            meterDeltas: { safety: -7, equity: -5 },
            feedback: 'Blaming citizens for sophisticated scams sparks outrage.',
          },
        ],
      },
      {
        speaker: 'Owen Takahashi',
        role: 'School Safety Officer',
        concern:
          '"If a system malfunctions during school hours, how quickly can we pause it and switch back to manual procedures?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Require one-tap manual override switches and regular safety drills.',
            trustDelta: +16,
            meterDeltas: { safety: +14, rights: +4 },
            feedback: 'Clear manual overrides restore confidence across the whole hall.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Create an automatic rollback trigger whenever error rates exceed 1%.',
            trustDelta: +14,
            meterDeltas: { safety: +12, innovation: +5 },
            feedback: 'Smart engineering thresholds impress both staff and parents.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Guarantee school staff full authority to pause any tech that feels unsafe.',
            trustDelta: +12,
            meterDeltas: { safety: +10, equity: +5 },
            feedback: 'Trusting local educators calms the room.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Keep override controls locked to outside vendor headquarters.',
            trustDelta: -15,
            meterDeltas: { safety: -8, rights: -4 },
            feedback: 'Residents reject outsourcing local emergency control.',
          },
        ],
      },
    ],
  },

  midterm: {
    id: 'debate_midterm',
    title: 'Mid-Term Public Town Hall: Defend Your Guardrails',
    reason: 'Your meters are balanced, so citizens gathered for a live Mid-Term Hearing to test your trade-offs!',
    triggerMeter: 'midterm',
    rounds: [
      {
        speaker: 'Amina Diallo',
        role: 'Student Journalist',
        concern:
          '"Your council has walked a careful line so far—but some say compromises are too slow, while others fear hidden loopholes. How do you defend your balance?"',
        options: [
          {
            stance: 'Empathetic Listening',
            text: 'Explain that every guardrail protects real people while keeping helpful doors open.',
            trustDelta: +14,
            meterDeltas: { rights: +5, equity: +5 },
            feedback: 'Amina jots down your quote—students respect honest, human-centered reasoning.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Point to the public Audit Trail showing both safety metrics and innovation milestones.',
            trustDelta: +15,
            meterDeltas: { innovation: +5, safety: +5 },
            feedback: 'Backing values with open numbers earns strong applause.',
          },
          {
            stance: 'Corrective Guardrail',
            text: 'Propose an automatic 6-month review clause so any loophole gets patched fast.',
            trustDelta: +16,
            meterDeltas: { safety: +6, rights: +4, equity: +4 },
            feedback: 'Smart adaptive governance! The audience loves built-in checkups.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Say the council already decided and public hearings waste valuable time.',
            trustDelta: -14,
            meterDeltas: { rights: -6, equity: -6 },
            feedback: 'Dismissing student journalists quickly sours the mood.',
          },
        ],
      },
      {
        speaker: 'Carlos Mendez',
        role: 'Local Tech Mentor',
        concern:
          '"When new AI or bioethics breakthroughs arrive next year, how will ordinary families keep up with the jargon?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Mandate plain-language K–12 summaries and open glossaries for every future brief.',
            trustDelta: +16,
            meterDeltas: { equity: +7, rights: +6 },
            feedback: 'Clear civic language empowers students and parents together!',
          },
          {
            stance: 'Data & Evidence',
            text: 'Publish interactive trade-off scorecards so citizens can see every pros-and-cons shift.',
            trustDelta: +14,
            meterDeltas: { innovation: +5, equity: +5 },
            feedback: 'Visual transparency makes complex policy easy to understand.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Host quarterly family town halls in schools and libraries across the district.',
            trustDelta: +13,
            meterDeltas: { equity: +6, safety: +4 },
            feedback: 'Neighbors warmly applaud the commitment to listening.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Leave technical rules to specialists behind closed doors.',
            trustDelta: -15,
            meterDeltas: { rights: -6, equity: -7 },
            feedback: 'Closed-door decisions undermine democratic trust.',
          },
        ],
      },
      {
        speaker: 'Dr. Helen Cho',
        role: 'Public Health Researcher',
        concern:
          '"As you head into the final two briefs, what principle will guide your toughest trade-off?"',
        options: [
          {
            stance: 'Corrective Guardrail',
            text: 'Keep all four pillars—Innovation, Rights, Equity, and Safety—in balance with human dignity first.',
            trustDelta: +16,
            meterDeltas: { innovation: +4, rights: +4, equity: +4, safety: +4 },
            feedback: 'A unifying vision! Public Trust surges as the chamber cheers.',
          },
          {
            stance: 'Data & Evidence',
            text: 'Test every rule with real-world pilots and adjust quickly when evidence changes.',
            trustDelta: +13,
            meterDeltas: { innovation: +6, safety: +5 },
            feedback: 'Evidence-driven leadership earns thoughtful nods.',
          },
          {
            stance: 'Empathetic Listening',
            text: 'Listen first to the communities most affected before signing any treaty clause.',
            trustDelta: +14,
            meterDeltas: { equity: +7, rights: +5 },
            feedback: 'Community-first empathy resonates deeply across the room.',
          },
          {
            stance: 'Rush the Vote',
            text: 'Prioritize speed above everything else and fix mistakes later.',
            trustDelta: -14,
            meterDeltas: { innovation: +4, safety: -8, rights: -6 },
            feedback: 'The crowd groans—"move fast and break things" doesn’t fit human lives.',
          },
        ],
      },
    ],
  },
};
