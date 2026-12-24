import { CaseId, CaseStudy, SummitRound } from '../types';

export const CASE_STUDIES: Record<CaseId, CaseStudy> = {
  housing: {
    id: 'housing',
    domain: 'Housing & Economy',
    title: "Maya Lin's Eviction Notice",
    residentName: 'Maya Lin',
    residentRole: 'Former Mill Technician & Parent',
    residentPortrait: 'assets/sprites/resident_maya.png',
    microBackground: 'micro_housing',
    interviewIntro:
      'Maya has lived in Alderbrook’s Brickrow Apartments for seven years. She invites you to her kitchen table to talk about why she is packing boxes.',
    interviewLines: [
      {
        speaker: 'Maya Lin',
        text: '“I never missed a single rent check in seven years. I keep a strict weekly budget and even fixed our leaky faucet myself.”',
      },
      {
        speaker: 'Maya Lin',
        text: '“When the Riverside Mill shut down last autumn, my whole shift was laid off—and then our building’s rent jumped by \$420 a month.”',
      },
      {
        speaker: 'Maya Lin',
        text: '“Neighbors tell me to ‘just move somewhere cheaper,’ but every affordable apartment in town has a two-year waitlist.”',
      },
    ],
    clues: [
      {
        id: 'h_micro_rent',
        scale: 'micro',
        label: 'Rent Notice',
        title: '38% Rent Increase Letter',
        summary: 'Maya’s monthly rent rose from \$1,100 to \$1,520 in one lease renewal.',
        detail:
          'On the kitchen table sits a renewal notice with a 30-day deadline. Even working part-time shifts, Maya cannot cover the sudden jump.',
        quote: '“I cut groceries and canceled our streaming plan, but you can’t budget your way out of a \$420 jump.”',
        x: 0.23,
        y: 0.65,
      },
      {
        id: 'h_micro_folder',
        scale: 'micro',
        label: 'Job Folder',
        title: '14 Job Applications',
        summary: 'Maya applied to 14 local employers in three weeks—all flooded with applicants.',
        detail:
          'Her notebook lists careful follow-up calls. Several managers told her they received over 300 applications for a single opening.',
        quote: '“It’s not that I’m avoiding work. Half the people on my street are applying for the exact same open shifts.”',
        x: 0.66,
        y: 0.57,
      },
      {
        id: 'h_micro_window',
        scale: 'micro',
        label: 'Moving Boxes',
        title: 'Neighborhood Displacement',
        summary: 'Three other families in Brickrow Apartments received similar notices this month.',
        detail:
          'Looking out the apartment window, moving vans have parked along the block every weekend since the mill closed.',
        x: 0.45,
        y: 0.43,
      },
      {
        id: 'h_macro_factory',
        scale: 'macro',
        label: 'Mill Closure',
        title: 'Riverside Mill Shutdown',
        summary: '25,000 jobs and local supplier roles were disrupted across Alderbrook.',
        detail:
          'When Alderbrook’s largest employer automated and relocated its plant, unemployment spiked across the entire riverfront district—turning a personal job loss into a town-wide public issue.',
        dataStat: 'TOWN DATA: 25,000 of 100,000 residents affected by mill & supplier layoffs.',
        x: 0.30,
        y: 0.42,
      },
      {
        id: 'h_macro_zoning',
        scale: 'macro',
        label: 'Zoning Rules',
        title: 'Restrictive Housing Zoning',
        summary: '78% of Alderbrook residential land prohibits duplexes or affordable apartments.',
        detail:
          'City zoning maps restrict new multi-family homes to tiny parcels. With few new apartments built in 15 years, landlords can raise rents sharply even during a downturn.',
        dataStat: 'ZONING AUDIT: Apartment vacancy fell to 1.4%; average rent rose 34% in 3 years.',
        x: 0.14,
        y: 0.54,
      },
      {
        id: 'h_macro_bridge',
        scale: 'macro',
        label: 'Commute Gap',
        title: 'Regional Job Disconnect',
        summary: 'Newer jobs exist across the river, but transit and retraining lag behind.',
        detail:
          'Without affordable transit across the arch bridge or short-term skills retraining, laid-off riverfront workers are cut off from growing green-energy employers.',
        dataStat: 'LABOR REPORT: 62% of displaced mill workers lack transit or certification for new east-side jobs.',
        x: 0.48,
        y: 0.56,
      },
    ],
    linkPrompt:
      'Zooming between Maya’s kitchen table and Alderbrook’s city map, how do her Personal Trouble and the town’s Public Issue connect?',
    linkOptions: [
      {
        id: 'h_link_wrong1',
        title: 'Maya simply needs better personal budgeting habits.',
        description: 'Focus only on individual spending choices at the kitchen table.',
        isCorrect: false,
        feedback:
          'Look closer at both scales! Maya never missed rent for 7 years—the mill shutdown and 1.4% vacancy rate are structural forces far bigger than one household budget.',
      },
      {
        id: 'h_link_correct',
        title: 'The mill closure and restrictive zoning created a town-wide housing & job squeeze.',
        description:
          'Connect Maya’s rent shock to the 25,000-worker disruption and city rules blocking affordable apartments.',
        isCorrect: true,
        feedback:
          'Spot on! That is the Sociological Imagination in action: Maya’s eviction threat is part of a larger public issue shaped by economic shifts and housing policy.',
      },
      {
        id: 'h_link_wrong2',
        title: 'Housing prices rise randomly and cannot be changed by city decisions.',
        description: 'Treat rent increases as natural weather rather than policy outcomes.',
        isCorrect: false,
        feedback:
          'Check the Zoning Audit clue! City zoning laws and retraining programs are human-made rules that communities can redesign.',
      },
    ],
    policyPrompt: 'Choose the most effective solution for Alderbrook’s Housing & Jobs challenge:',
    policies: [
      {
        id: 'h_pol_individual',
        title: 'Mail Free Budgeting Pamphlets',
        kind: 'individual',
        summary: 'Send money-saving tips to every household facing late rent.',
        impactScore: 10,
        wellBeingDelta: { housing: 3, education: 0, health: 0, trust: 2 },
        feedback:
          'Helpful for daily tips, but pamphlets alone cannot replace 25,000 lost jobs or build affordable homes. Systemic issues need systemic tools!',
        unlockedPolicyName: 'Household Budget Workshops',
      },
      {
        id: 'h_pol_partial',
        title: 'Two-Month Emergency Rent Grants',
        kind: 'partial',
        summary: 'Offer one-time short-term rental assistance for laid-off workers.',
        impactScore: 22,
        wellBeingDelta: { housing: 10, education: 3, health: 3, trust: 8 },
        feedback:
          'A caring short-term safety net that keeps Maya housed this season! However, without expanding housing supply and job retraining, rent pressure will return.',
        unlockedPolicyName: 'Emergency Rental Relief Fund',
      },
      {
        id: 'h_pol_systemic',
        title: 'Mixed-Income Zoning + Green-Jobs Retraining Trust',
        kind: 'systemic',
        summary:
          'Update zoning near transit to allow affordable apartments, cap sudden rent spikes, and fund paid retraining for displaced mill workers.',
        impactScore: 35,
        wellBeingDelta: { housing: 22, education: 8, health: 6, trust: 16 },
        feedback:
          'Strong structural solution! By expanding affordable housing supply AND connecting workers to new careers, Alderbrook addresses both the root economic shock and the housing shortage.',
        unlockedPolicyName: 'Mixed-Income Zoning & Retraining',
      },
    ],
    policyMapConnection: 'Stable housing reduces student school transfers and lowers family stress.',
  },

  education: {
    id: 'education',
    domain: 'Education & Opportunity',
    title: "Leo Ortiz's Homework Gap",
    residentName: 'Leo Ortiz',
    residentRole: '8th-Grade Student at Riverbend Middle',
    residentPortrait: 'assets/sprites/resident_leo.png',
    microBackground: 'micro_education',
    interviewIntro:
      'Leo loves robotics and science, yet his math grades dropped this semester. He shows you his study desk after dinner.',
    interviewLines: [
      {
        speaker: 'Leo Ortiz',
        text: '“I actually like math! I just keep getting marked late because the online homework portal freezes at 7 PM when my sisters are also online.”',
      },
      {
        speaker: 'Leo Ortiz',
        text: '“I used to stay after school for robotics club, but when the east-side youth bus was cut, I have to walk 45 minutes home before dark.”',
      },
      {
        speaker: 'Leo Ortiz',
        text: '“Our science lab only has six working microscopes for thirty kids, so we mostly read from photocopied sheets.”',
      },
    ],
    clues: [
      {
        id: 'e_micro_desk',
        scale: 'micro',
        label: 'Study Desk',
        title: 'Timed-Out Online Portal',
        summary: 'Leo’s assignments show “connection lost” timestamps three nights a week.',
        detail:
          'His notebook is full of neat practice problems done by hand, showing strong effort even when the digital upload fails.',
        quote: '“I finish the problems on paper, then wait 20 minutes hoping the submit button loads.”',
        x: 0.28,
        y: 0.58,
      },
      {
        id: 'e_micro_shelf',
        scale: 'micro',
        label: 'Shared Hotspot',
        title: 'Spotty Household Internet',
        summary: 'Four family members share one capped mobile hotspot on the top shelf.',
        detail:
          'High-speed fiber lines stop four blocks away from Leo’s apartment building, leaving families with expensive, slow wireless plans.',
        x: 0.37,
        y: 0.31,
      },
      {
        id: 'e_micro_window',
        scale: 'micro',
        label: 'Long Walk',
        title: 'Early Morning Commute',
        summary: 'Leo wakes at 5:45 AM to walk across two busy intersections to school.',
        detail:
          'Without the neighborhood school bus, rainy mornings make dozens of students tardy through no fault of their own.',
        x: 0.67,
        y: 0.49,
      },
      {
        id: 'e_macro_school',
        scale: 'macro',
        label: 'School Funding',
        title: 'Property-Tax Funding Gap',
        summary: 'Riverbend schools receive \$3,400 less per student than hillside schools.',
        detail:
          'Because Alderbrook funds schools mainly through local neighborhood property taxes, districts with lower property values have fewer labs, counselors, and updated laptops.',
        dataStat: 'BUDGET DATA: \$9,100/student at Riverbend vs. \$12,500/student in Hillside District.',
        x: 0.69,
        y: 0.52,
      },
      {
        id: 'e_macro_broadband',
        scale: 'macro',
        label: 'Digital Divide',
        title: 'Broadband Coverage Map',
        summary: '31% of riverside homes lack reliable high-speed home internet.',
        detail:
          'Private providers skipped wiring older riverfront apartment blocks, creating a “homework gap” whenever schools assign online-only work.',
        dataStat: 'CONNECTIVITY SURVEY: 1 in 3 riverfront students rely on slow cellular hotspots.',
        x: 0.16,
        y: 0.48,
      },
      {
        id: 'e_macro_bus',
        scale: 'macro',
        label: 'Bus Cutbacks',
        title: 'Canceled Youth Bus Loops',
        summary: 'Two morning & after-school bus routes were cut to balance transit costs.',
        detail:
          'Cutting bus lines saved a small amount on fuel but caused chronic tardiness and forced students to drop out of after-school clubs.',
        dataStat: 'ATTENDANCE LOG: Tardy rates jumped 28% on streets where Route 4 was canceled.',
        x: 0.50,
        y: 0.57,
      },
    ],
    linkPrompt:
      'How does Leo’s homework and attendance struggle reflect a larger Public Issue in Alderbrook?',
    linkOptions: [
      {
        id: 'e_link_wrong1',
        title: 'Leo is unmotivated and needs stricter late-homework penalties.',
        description: 'Assume falling grades always come from a lack of personal effort.',
        isCorrect: false,
        feedback:
          'Check Leo’s study desk! He writes out his math work by hand and loves science—the barriers are funding formulas, broadband access, and cut bus routes.',
      },
      {
        id: 'e_link_correct',
        title: 'Unequal school funding, broadband gaps, and bus cuts create structural barriers to learning.',
        description: 'Connect Leo’s daily hurdles to how Alderbrook funds schools, internet, and youth transit.',
        isCorrect: true,
        feedback:
          'Exactly right! What looks like one student’s grade dip is tied to a neighborhood-wide resource gap that policy can fix.',
      },
      {
        id: 'e_link_wrong2',
        title: 'Online homework should be banned forever so no one needs internet.',
        description: 'Avoid technology rather than expanding fair access for all students.',
        isCorrect: false,
        feedback:
          'Digital skills matter in modern life! The structural issue is unequal access to reliable broadband and school resources.',
      },
    ],
    policyPrompt: 'Choose the most effective solution for Alderbrook’s Education Opportunity Gap:',
    policies: [
      {
        id: 'e_pol_individual',
        title: 'Stricter Tardiness & Late-Work Detention',
        kind: 'individual',
        summary: 'Assign after-school detention whenever students arrive late or miss online uploads.',
        impactScore: 8,
        wellBeingDelta: { housing: 0, education: 2, health: -2, trust: 0 },
        feedback:
          'Punishing students for missing buses or slow internet does not solve the root cause—it makes school feel less welcoming.',
        unlockedPolicyName: 'Strict Attendance Enforcement',
      },
      {
        id: 'e_pol_partial',
        title: 'Weekend Library Wi-Fi Hours',
        kind: 'partial',
        summary: 'Keep the public library open two extra hours on Saturdays for homework.',
        impactScore: 21,
        wellBeingDelta: { housing: 0, education: 11, health: 2, trust: 8 },
        feedback:
          'A nice community boost for weekends, though students still need reliable weekday internet, fair school funding, and safe morning rides.',
        unlockedPolicyName: 'Extended Library Study Hours',
      },
      {
        id: 'e_pol_systemic',
        title: 'Equitable School Funding + Municipal Broadband & Youth Bus Loop',
        kind: 'systemic',
        summary:
          'Pool city-wide school funding fairly across all districts, wire affordable municipal Wi-Fi to every apartment block, and restore Route 4.',
        impactScore: 35,
        wellBeingDelta: { housing: 6, education: 24, health: 6, trust: 16 },
        feedback:
          'Outstanding structural solution! Restoring fair funding, broadband, and youth transit lifts thousands of students like Leo all at once.',
        unlockedPolicyName: 'Equitable Funding & Youth Transit',
      },
    ],
    policyMapConnection: 'Strong neighborhood schools and youth transit strengthen family stability and future careers.',
  },

  health: {
    id: 'health',
    domain: 'Health & Environment',
    title: "Samira Okafor's Missed Checkups",
    residentName: 'Samira Okafor',
    residentRole: 'Retired Baker & Community Gardener',
    residentPortrait: 'assets/sprites/resident_samira.png',
    microBackground: 'micro_health',
    interviewIntro:
      'Samira brews mint tea in her kitchen and shows you her wall calendar with two crossed-out clinic appointments.',
    interviewLines: [
      {
        speaker: 'Samira Okafor',
        text: '“I want to keep my asthma under control—I love walking to the garden every morning! I just couldn’t make the 9-mile trip to the hospital.”',
      },
      {
        speaker: 'Samira Okafor',
        text: '“Our corner clinic closed last spring. Now getting to a checkup takes two bus transfers and nearly two hours each way.”',
      },
      {
        speaker: 'Samira Okafor',
        text: '“And on warm afternoons when diesel freight trucks idle near the river warehouses, half the seniors on my porch reach for their inhalers.”',
      },
    ],
    clues: [
      {
        id: 'he_micro_counter',
        scale: 'micro',
        label: 'Clinic Card',
        title: 'Two Rescheduled Appointments',
        summary: 'Samira’s reminder card shows missed follow-ups after the local clinic closed.',
        detail:
          'She carefully tracks her prescriptions on the counter, proving she values preventive care when it is reachable.',
        quote: '“When the clinic was three blocks away, I never missed a single checkup.”',
        x: 0.24,
        y: 0.62,
      },
      {
        id: 'he_micro_window',
        scale: 'micro',
        label: 'Air Journal',
        title: 'Asthma Flare-Up Notes',
        summary: 'Breathing symptoms spike on days when wind blows from the river freight corridor.',
        detail:
          'Samira keeps windows shut on heavy-truck afternoons, along with several young families on the same street.',
        x: 0.34,
        y: 0.42,
      },
      {
        id: 'he_micro_porch',
        scale: 'micro',
        label: 'Porch View',
        title: 'Distant Stacks & Quiet Bus Stop',
        summary: 'From the porch doorway, industrial haze is visible and no direct clinic bus passes.',
        detail:
          'Neighbors without cars have to ask relatives to take unpaid hours off work just to drive them to routine appointments.',
        x: 0.63,
        y: 0.52,
      },
      {
        id: 'he_macro_clinic',
        scale: 'macro',
        label: 'Clinic Closure',
        title: 'Healthcare Access Desert',
        summary: 'Consolidating clinics moved primary care 9 miles outside Riverbend.',
        detail:
          'When regional health networks closed smaller neighborhood clinics to centralize offices, preventive visits dropped 41% across Alderbrook’s south and river districts.',
        dataStat: 'HEALTH REPORT: Preventive checkups fell 41% after the Riverbend Clinic closed.',
        x: 0.84,
        y: 0.46,
      },
      {
        id: 'he_macro_air',
        scale: 'macro',
        label: 'Air Quality',
        title: 'Industrial Zoning & Freight Haze',
        summary: 'Heavy diesel truck routes pass within 200 feet of homes and playgrounds.',
        detail:
          'Outdated industrial zoning allows high-emission freight idling next to apartments and schools, doubling childhood and senior asthma rates in the river valley.',
        dataStat: 'AIR MONITOR: Riverbend asthma ER visits are 2.3x higher than hillside neighborhoods.',
        x: 0.31,
        y: 0.39,
      },
      {
        id: 'he_macro_transit',
        scale: 'macro',
        label: 'Medical Transit',
        title: 'Missing Direct Medical Bus',
        summary: 'Zero direct bus lines link riverfront homes to the regional hospital.',
        detail:
          'Transit maps prioritize highway commuters over seniors and caregivers traveling to clinics during midday hours.',
        dataStat: 'TRANSIT AUDIT: Average round-trip clinic travel by bus is 105 minutes.',
        x: 0.52,
        y: 0.59,
      },
    ],
    linkPrompt:
      'Connecting Samira’s kitchen to Alderbrook’s health and zoning map, what is the Public Issue behind her missed checkups?',
    linkOptions: [
      {
        id: 'he_link_wrong1',
        title: 'Samira forgets her appointments and needs more reminder postcards.',
        description: 'Treat missed visits as an individual memory problem.',
        isCorrect: false,
        feedback:
          'Look at her kitchen counter—she never missed a checkup when the clinic was nearby! The barrier is distance, transit, and local air quality.',
      },
      {
        id: 'he_link_correct',
        title: 'Clinic closures, transit deserts, and industrial air zoning create unequal health outcomes.',
        description: 'Connect Samira’s asthma and missed visits to healthcare geography and clean-air rules.',
        isCorrect: true,
        feedback:
          'Well reasoned! Where a community places clinics, bus lines, and clean-air buffers directly shapes residents’ everyday health.',
      },
      {
        id: 'he_link_wrong2',
        title: 'Asthma only depends on genetics and has nothing to do with neighborhood design.',
        description: 'Ignore environmental air-quality data across districts.',
        isCorrect: false,
        feedback:
          'Check the Air Monitor clue! Riverbend asthma ER visits are 2.3x higher right next to the freight corridor—environment and policy matter hugely.',
      },
    ],
    policyPrompt: 'Choose the most effective solution for Alderbrook’s Community Health challenge:',
    policies: [
      {
        id: 'he_pol_individual',
        title: 'Send Automated Reminder Texts',
        kind: 'individual',
        summary: 'Text residents twice before every medical appointment.',
        impactScore: 9,
        wellBeingDelta: { housing: 0, education: 0, health: 3, trust: 2 },
        feedback:
          'Reminders are polite, but they cannot shorten a 105-minute bus transfer or clean up diesel exhaust outside people’s windows.',
        unlockedPolicyName: 'Automated Appointment Reminders',
      },
      {
        id: 'he_pol_partial',
        title: 'Monthly Pop-Up Checkup Tent',
        kind: 'partial',
        summary: 'Host a volunteer blood-pressure tent at the park once a month.',
        impactScore: 22,
        wellBeingDelta: { housing: 0, education: 2, health: 12, trust: 8 },
        feedback:
          'A friendly neighborhood step that helps some residents, though ongoing asthma care and cleaner air need permanent infrastructure.',
        unlockedPolicyName: 'Monthly Wellness Pop-Up',
      },
      {
        id: 'he_pol_systemic',
        title: 'Neighborhood Health Hub + Direct Medical Bus & Clean-Air Buffer',
        kind: 'systemic',
        summary:
          'Reopen a community clinic hub, add a direct 15-minute medical shuttle, and create green tree buffers with electric freight zones.',
        impactScore: 35,
        wellBeingDelta: { housing: 6, education: 6, health: 24, trust: 16 },
        feedback:
          'Transformative structural solution! Preventive care becomes easy to reach, and cleaner riverfront air protects both seniors and kids at school.',
        unlockedPolicyName: 'Neighborhood Clinic & Clean-Air Buffer',
      },
    ],
    policyMapConnection: 'Clean air and local clinics reduce missed school days and keep working families healthy.',
  },
};

export const CASE_ORDER: CaseId[] = ['housing', 'education', 'health'];

export const SUMMIT_ROUNDS: SummitRound[] = [
  {
    id: 'summit_1',
    topic: 'Motion 1: Economic Recovery & Affordable Homes',
    speaker: 'Councilmember Patel',
    dilemma:
      '“We have \$12 million in recovery funds after the mill closure. Some argue we should only run resume workshops; others want to pair mixed-income apartments with paid green-tech retraining.”',
    choices: [
      {
        id: 's1_ind',
        label: 'Resume Workshops Only',
        approach: 'individual',
        description: 'Spend minimally on job-interview coaching and keep current single-family zoning unchanged.',
        outcome:
          'Residents polish their resumes, but rents remain unaffordable and 18,000 workers still lack local openings.',
        deltas: { housing: 2, education: 0, health: 0, trust: -4 },
      },
      {
        id: 's1_comp',
        label: 'Short-Term Tax Rebates',
        approach: 'compromise',
        description: 'Give one-time rebate checks to families without updating zoning or retraining programs.',
        outcome:
          'Families get a brief breathing spell this winter, though housing shortages continue next year.',
        deltas: { housing: 6, education: 2, health: 2, trust: 4 },
      },
      {
        id: 's1_sys',
        label: 'Mixed-Income Housing + Retraining Compact',
        approach: 'systemic',
        description:
          'Co-invest in affordable apartments near transit and paid apprenticeships for former mill workers.',
        outcome:
          'Applause fills the hall! Evictions drop 60% and displaced workers transition into clean-energy careers.',
        deltas: { housing: 14, education: 5, health: 4, trust: 12 },
      },
    ],
  },
  {
    id: 'summit_2',
    topic: 'Motion 2: Closing the Youth Opportunity Gap',
    speaker: 'Principal Brooks (Riverbend Middle)',
    dilemma:
      '“Our students are bright and eager, yet digital homework and cut bus lines leave riverfront kids behind. How should the town invest its education levy?”',
    choices: [
      {
        id: 's2_ind',
        label: 'Honor-Roll Gift Cards',
        approach: 'individual',
        description: 'Reward top individual grades with prizes while keeping district funding unequal.',
        outcome:
          'Students who already have home Wi-Fi win prizes, while the homework gap widens across town.',
        deltas: { housing: 0, education: 2, health: 0, trust: -3 },
      },
      {
        id: 's2_comp',
        label: 'Loaner Tablets Without Home Wi-Fi',
        approach: 'compromise',
        description: 'Hand out tablets at school, though families still lack reliable home broadband.',
        outcome:
          'Classrooms improve modestly, yet students still crowd into parking lots for Wi-Fi after dinner.',
        deltas: { housing: 0, education: 7, health: 1, trust: 4 },
      },
      {
        id: 's2_sys',
        label: 'Fair Per-Student Funding + Town Wi-Fi & Youth Bus',
        approach: 'systemic',
        description:
          'Equalize per-student funding, wire affordable municipal internet, and restore youth bus routes.',
        outcome:
          'Homework completion jumps 42% and after-school robotics & arts clubs double in enrollment!',
        deltas: { housing: 4, education: 15, health: 4, trust: 12 },
      },
    ],
  },
  {
    id: 'summit_3',
    topic: 'Motion 3: Healthy Air & Reachable Care',
    speaker: 'Nurse Elena Reyes',
    dilemma:
      '“Riverbend’s asthma visits are more than double the hillside’s, and seniors spend nearly two hours reaching a clinic. What is our shared public commitment?”',
    choices: [
      {
        id: 's3_ind',
        label: 'Healthy-Living Flyers',
        approach: 'individual',
        description: 'Encourage residents to exercise indoors on hazy days without changing clinic or freight rules.',
        outcome:
          'Residents feel unheard—indoor tips cannot solve diesel exhaust or a 9-mile clinic gap.',
        deltas: { housing: 0, education: 0, health: 2, trust: -4 },
      },
      {
        id: 's3_comp',
        label: 'Weekend Shuttle Only',
        approach: 'compromise',
        description: 'Run a Saturday hospital van, leaving weekday appointments and air quality unchanged.',
        outcome:
          'Weekend visits rise slightly, though weekday asthma flare-ups continue near the riverfront.',
        deltas: { housing: 1, education: 2, health: 7, trust: 5 },
      },
      {
        id: 's3_sys',
        label: 'Riverbend Clinic Hub + Clean-Air Freight Corridor',
        approach: 'systemic',
        description:
          'Open a neighborhood clinic, run a 15-minute medical loop, and plant a green clean-air buffer.',
        outcome:
          'Preventive checkups rebound by 55%, asthma ER trips fall sharply, and Alderbrook thrives together!',
        deltas: { housing: 5, education: 5, health: 15, trust: 12 },
      },
    ],
  },
];
