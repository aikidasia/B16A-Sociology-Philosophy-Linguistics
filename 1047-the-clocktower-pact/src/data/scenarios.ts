import type { LandmarkId, LandmarkMeta, ScenarioConfig } from '../types';

export const LANDMARK_CATALOG: Record<LandmarkId, LandmarkMeta> = {
  clocktower: {
    id: 'clocktower',
    name: 'Central Clocktower',
    textureKey: 'landmark_clocktower',
    spritePath: 'assets/sprites/landmark_clocktower.png',
    nx: 0.348,
    ny: 0.495,
    baseScale: 0.68,
    shortTag: 'City Center',
  },
  station: {
    id: 'station',
    name: 'Grand Train Station',
    textureKey: 'landmark_station',
    spritePath: 'assets/sprites/landmark_station.png',
    nx: 0.725,
    ny: 0.145,
    baseScale: 0.62,
    shortTag: 'North Hub',
  },
  library: {
    id: 'library',
    name: 'Civic Library',
    textureKey: 'landmark_library',
    spritePath: 'assets/sprites/landmark_library.png',
    nx: 0.518,
    ny: 0.215,
    baseScale: 0.6,
    shortTag: 'Public Hall',
  },
  fountain: {
    id: 'fountain',
    name: 'Emerald Park Fountain',
    textureKey: 'landmark_fountain',
    spritePath: 'assets/sprites/landmark_fountain.png',
    nx: 0.858,
    ny: 0.495,
    baseScale: 0.56,
    shortTag: 'East Park',
  },
  pier: {
    id: 'pier',
    name: 'Riverfront Ferry Pier',
    textureKey: 'landmark_pier',
    spritePath: 'assets/sprites/landmark_pier.png',
    nx: 0.625,
    ny: 0.735,
    baseScale: 0.6,
    shortTag: 'South River',
  },
  market: {
    id: 'market',
    name: 'Old Plaza Market',
    textureKey: 'landmark_market',
    spritePath: 'assets/sprites/landmark_market.png',
    nx: 0.172,
    ny: 0.215,
    baseScale: 0.56,
    shortTag: 'West Square',
  },
  observatory: {
    id: 'observatory',
    name: 'Signal Observatory',
    textureKey: 'landmark_observatory',
    spritePath: 'assets/sprites/landmark_observatory.png',
    nx: 0.108,
    ny: 0.505,
    baseScale: 0.62,
    shortTag: 'West Ridge',
  },
};

export const SCENARIOS: ScenarioConfig[] = [
  // LEVEL 1 — Guided Tutorial: Schelling Focal Point
  {
    id: 1,
    title: 'The Central Clocktower',
    subtitle: 'Guided Tutorial • Finding the Obvious Meeting Spot',
    conceptId: 'schelling_focal_point',
    objectiveText:
      'Meet the Stranger at noon without phones! Tap the landmark that stands out most to BOTH of you, then confirm.',
    hintText:
      'Look at where all the city avenues meet. One iconic landmark sits right at the compass center with a soft golden glow.',
    weather: 'clear',
    playerCanSignal: false,
    startingEnergy: 0,
    costlySignalCost: 2,
    tutorialSteps: [
      {
        badge: 'Step 1 of 3',
        text: 'Welcome! You and a Stranger must pick the exact same spot on this city map—with zero texting or calling.',
      },
      {
        badge: 'Step 2 of 3',
        text: 'Notice how every major street leads to the Central Clocktower. Tap the Clocktower (or any landmark) to inspect it.',
        highlightLandmark: 'clocktower',
      },
      {
        badge: 'Step 3 of 3',
        text: 'Great! Now press "Meet Here!" at the bottom to lock in your meeting spot and see if the Stranger chose it too.',
        highlightLandmark: 'clocktower',
      },
    ],
    conceptPopup: {
      conceptId: 'schelling_focal_point',
      eyebrow: 'New Concept Unlocked',
      title: 'Schelling Focal Point',
      plainExplanation:
        'When two people need to coordinate without talking, they naturally gravitate toward the most obvious, unique, or central choice. Economist Thomas Schelling called this a "Focal Point."',
      realWorldExample:
        'If your phone dies at a big mall or park, you and your family probably both walk to the main clock, entrance arch, or information desk.',
    },
    landmarks: [
      {
        id: 'clocktower',
        description:
          'Tall brass clocktower at the exact center of the city where every main boulevard converges. Visible from almost anywhere!',
        tags: [
          { label: 'Iconic Center', kind: 'shared' },
          { label: 'Unique Landmark', kind: 'shared' },
        ],
        subtleHint: true,
      },
      {
        id: 'market',
        description:
          'A cozy neighborhood market on a side roundabout. Pleasant, but tucked away off the main avenues.',
        tags: [{ label: 'Side District', kind: 'shared' }],
      },
      {
        id: 'pier',
        description:
          'A quiet wooden ferry dock along the southern riverbend. One of several river crossings.',
        tags: [{ label: 'South Edge', kind: 'shared' }],
      },
      {
        id: 'fountain',
        description:
          'A pretty fountain inside the eastern park, surrounded by trees and footpaths.',
        tags: [{ label: 'East Park', kind: 'shared' }],
      },
    ],
    resolvePartnerChoice: () => ({
      partnerLandmark: 'clocktower',
      partnerThought:
        'Every avenue points straight to the Central Clocktower—it is the one unmistakable spot in town!',
    }),
    debriefSuccess: {
      headline: 'Perfect Silent Synchronization!',
      whyItWorked:
        'Even without a single word, you both picked the Central Clocktower because it is unique, central, and visible to everyone.',
      realWorldTakeaway:
        'Schelling Focal Points help millions of strangers coordinate effortlessly every day—from meeting at famous landmarks to picking round numbers like "noon."',
    },
    debriefMiss: {
      headline: 'So Close—You Missed Each Other!',
      whyItMissed:
        'The Stranger headed to the Central Clocktower because all roads lead there. Off-center spots are harder for two strangers to guess at the same time.',
      tip: 'Ask yourself: "Which single landmark would a total stranger guess I am thinking of?"',
    },
  },

  // LEVEL 2 — Information Asymmetry
  {
    id: 2,
    title: 'The Asymmetry Detour',
    subtitle: 'Shared Knowledge vs. Private Clues',
    conceptId: 'information_asymmetry',
    objectiveText:
      'The Clocktower is closed for repairs! Watch out for labels only YOU can see—pick the major public hub open on BOTH maps.',
    hintText:
      'Ignore landmarks marked "Only on Your Map." Which major public transport hub is open and obvious to everyone?',
    weather: 'clear',
    playerCanSignal: false,
    startingEnergy: 0,
    costlySignalCost: 2,
    conceptPopup: {
      conceptId: 'information_asymmetry',
      eyebrow: 'New Concept Unlocked',
      title: 'Information Asymmetry',
      plainExplanation:
        'In real life, two people rarely see the exact same information. Your map might have personal notes ("My Favorite Bench") that the Stranger does not know about! To meet up, rely on Common Knowledge—landmarks you BOTH know.',
      realWorldExample:
        'If you tell a new friend "meet at my usual spot," they will be lost. Picking the main city train station works because everyone shares that map.',
    },
    landmarks: [
      {
        id: 'clocktower',
        description:
          'Scaffolding surrounds the plaza for clock repairs today—entry is cordoned off.',
        tags: [{ label: 'Closed Today', kind: 'private' }],
        closed: true,
        closedReason: 'Under Repair',
      },
      {
        id: 'station',
        description:
          'The city’s Grand Train Station—the biggest transit hub on every visitor and local map.',
        tags: [
          { label: 'Major Public Hub', kind: 'shared' },
          { label: 'On Both Maps', kind: 'shared' },
        ],
        subtleHint: true,
      },
      {
        id: 'pier',
        description:
          'Your handwritten note says "Best sunset bench!"—but the Stranger has never seen your personal note.',
        tags: [{ label: 'Only on Your Map', kind: 'private' }],
      },
      {
        id: 'market',
        description:
          'A side-street produce market with a local shortcut only residents know.',
        tags: [{ label: 'Local Note Only', kind: 'private' }],
      },
      {
        id: 'observatory',
        description:
          'A quiet hill tower on the western edge. Scenic, but tucked away from main transit.',
        tags: [{ label: 'Quiet Overlook', kind: 'shared' }],
      },
    ],
    resolvePartnerChoice: () => ({
      partnerLandmark: 'station',
      partnerThought:
        'Since the Clocktower is closed, the Grand Train Station is the biggest public hub everyone has on their map.',
    }),
    debriefSuccess: {
      headline: 'You Saw Through the Asymmetry!',
      whyItWorked:
        'You skipped your private local notes and chose the Grand Train Station—the strongest focal point visible on BOTH maps.',
      realWorldTakeaway:
        'Great communicators always pause and ask: "Does the other person know what I know?"',
    },
    debriefMiss: {
      headline: 'Different Maps, Different Choices!',
      whyItMissed:
        'The Stranger could not see your private map notes, so they went to the Grand Train Station—the biggest shared hub still open.',
      tip: 'Look for tags that say "On Both Maps" or "Major Public Hub" instead of private notes.',
    },
  },

  // LEVEL 3 — Cultural Conventions
  {
    id: 3,
    title: 'Sudden Downpour',
    subtitle: 'Cultural Focal Points & Shared Common Sense',
    conceptId: 'cultural_convention',
    objectiveText:
      'A heavy afternoon rainstorm just rolled in! Where will a sensible stranger expect to meet out of the rain?',
    hintText:
      'Check each landmark’s description—most are open-air and soaked. Which welcoming public building is dry and indoors?',
    weather: 'rain',
    playerCanSignal: false,
    startingEnergy: 0,
    costlySignalCost: 2,
    conceptPopup: {
      conceptId: 'cultural_convention',
      eyebrow: 'New Concept Unlocked',
      title: 'Cultural Conventions',
      plainExplanation:
        'Shared habits and everyday common sense create invisible rules we all follow—like stepping inside a warm public building during a rainstorm instead of standing by an outdoor fountain.',
      realWorldExample:
        'Walking on the right side of a crowded hallway or holding the elevator door are cultural conventions that keep groups moving smoothly.',
    },
    landmarks: [
      {
        id: 'fountain',
        description:
          'Open-air park plaza with zero roof cover. Puddles are already forming everywhere.',
        tags: [{ label: 'Open-Air • Wet', kind: 'cheap' }],
      },
      {
        id: 'pier',
        description:
          'Windy river dock with splashing rain and only a tiny ticket awning.',
        tags: [{ label: 'Windy • Exposed', kind: 'cheap' }],
      },
      {
        id: 'market',
        description:
          'Outdoor canvas stalls are packing up early because of the storm.',
        tags: [{ label: 'Closing for Rain', kind: 'cheap' }],
      },
      {
        id: 'library',
        description:
          'Grand Civic Library with a dry marble lobby, warm lights, and free public entry—the city’s classic rainy-day shelter.',
        tags: [
          { label: 'Dry Indoor Shelter', kind: 'shared' },
          { label: 'Free Public Entry', kind: 'shared' },
        ],
        subtleHint: true,
      },
      {
        id: 'observatory',
        description:
          'Steep outdoor hill climb in the rain; the telescope dome is closed during storms.',
        tags: [{ label: 'Dome Closed', kind: 'cheap' }],
      },
    ],
    resolvePartnerChoice: () => ({
      partnerLandmark: 'library',
      partnerThought:
        'No one wants to wait in pouring rain! The Civic Library is warm, dry, and open to everyone.',
    }),
    debriefSuccess: {
      headline: 'Dry, Warm, and Synchronized!',
      whyItWorked:
        'You used shared context—the rainstorm—to realize both of you would naturally seek dry indoor shelter at the Civic Library.',
      realWorldTakeaway:
        'Focal points shift with context! Paying attention to weather, time of day, and shared social norms makes silent teamwork effortless.',
    },
    debriefMiss: {
      headline: 'Caught in the Rain!',
      whyItMissed:
        'The Stranger ducked inside the dry Civic Library lobby instead of waiting outdoors in the downpour.',
      tip: 'Read each landmark’s traits carefully—think about what makes sense in pouring rain.',
    },
  },

  // LEVEL 4 — Costly Signals vs. Cheap Talk (Reading Signals)
  {
    id: 4,
    title: 'Whisper vs. Beacon',
    subtitle: 'Distinguishing Honest Costly Signals from Cheap Talk',
    conceptId: 'costly_signal',
    objectiveText:
      'Two signals appeared on your map! One is free "Cheap Talk" and one is a real "Costly Beacon." Trust the honest signal.',
    hintText:
      'Cheap Talk costs 0 Energy so anyone can spam it. A Costly Beacon costs 2 Energy tokens—proving your partner truly committed to that spot!',
    weather: 'clear',
    playerCanSignal: false,
    startingEnergy: 0,
    costlySignalCost: 2,
    conceptPopup: {
      conceptId: 'costly_signal',
      eyebrow: 'New Concept Unlocked',
      title: 'Costly Signal vs. Cheap Talk',
      plainExplanation:
        'Cheap Talk is a free message anyone can send without backing it up. A Costly Signal uses real effort or limited resources (like spending 2 Energy tokens to light a city beacon), proving the sender truly means it!',
      realWorldExample:
        'A stranger saying "trust me!" is Cheap Talk. A teammate who shows up early with snacks and slides already made is sending a Costly Signal.',
    },
    landmarks: [
      {
        id: 'market',
        description:
          'A flickering anonymous message reads: "Meet at Market?? Maybe lol" — sent for 0 Energy.',
        tags: [{ label: '💬 Cheap Talk (0 ⚡)', kind: 'cheap' }],
        incomingSignal: 'cheap_talk',
        incomingSignalText: 'Cheap Talk (0 ⚡): "Market? Maybe?"',
      },
      {
        id: 'pier',
        description:
          'A brilliant golden Signal Beacon burns steadily above the Ferry Pier! Lighting it cost your partner 2 precious Energy tokens.',
        tags: [
          { label: '🔥 Costly Beacon (2 ⚡)', kind: 'costly' },
          { label: 'Verified Commitment', kind: 'shared' },
        ],
        incomingSignal: 'costly_signal',
        incomingSignalText: 'Costly Beacon (2 ⚡): Partner committed!',
        subtleHint: true,
      },
      {
        id: 'library',
        description:
          'Quiet afternoon at the Civic Library. No signals here.',
        tags: [{ label: 'No Signal', kind: 'shared' }],
      },
      {
        id: 'fountain',
        description:
          'Sunny afternoon at the Park Fountain. No signals here.',
        tags: [{ label: 'No Signal', kind: 'shared' }],
      },
    ],
    resolvePartnerChoice: () => ({
      partnerLandmark: 'pier',
      partnerThought:
        'I spent 2 Energy tokens lighting the Riverfront Ferry Pier beacon so you would know for sure I am heading there!',
    }),
    debriefSuccess: {
      headline: 'Signal Decoded—Trust Earned!',
      whyItWorked:
        'You ignored the free, flaky Cheap Talk ping at the Market and followed the Costly Beacon at the Ferry Pier.',
      realWorldTakeaway:
        'In everyday life—from online reviews to friendships—actions that require genuine effort are much more trustworthy than empty words.',
    },
    debriefMiss: {
      headline: 'Fooled by Cheap Talk!',
      whyItMissed:
        'The anonymous Cheap Talk ping cost 0 Energy and was just noise. Your real partner spent 2 Energy to light the beacon at the Ferry Pier.',
      tip: 'Look for the bright golden Costly Beacon—it proves real commitment!',
    },
  },

  // LEVEL 5 — Active Costly Signaling (Sending Your Own Signal)
  {
    id: 5,
    title: 'Lighting the Pact',
    subtitle: 'Sending a Credible Commitment',
    conceptId: 'credible_commitment',
    objectiveText:
      'Two twin landmarks look equally good! Pick one and light a Costly Beacon (2 ⚡) before meeting so your partner trusts your plan.',
    hintText:
      'Tap either the Grand Train Station or the Signal Observatory, click "Light Costly Beacon (2 ⚡)", then click "Meet Here!" on that same spot.',
    weather: 'clear',
    playerCanSignal: true,
    startingEnergy: 3,
    costlySignalCost: 2,
    conceptPopup: {
      conceptId: 'credible_commitment',
      eyebrow: 'New Mechanic Unlocked',
      title: 'Credible Commitment (Your Turn to Signal!)',
      plainExplanation:
        'Now YOU have 3 Signal Energy (⚡)! When two landmarks are tied, sending free Cheap Talk leaves your partner unsure. Spending 2 ⚡ to light a Costly Beacon proves you are serious—so your partner will gladly meet you there!',
      realWorldExample:
        'Reserving a table or buying event tickets in advance shows your group you are 100% committed, making it easy for everyone else to join.',
    },
    landmarks: [
      {
        id: 'station',
        description:
          'Major northern transit hub. Equally prominent to the Observatory today—a 50/50 toss-up without a strong signal.',
        tags: [{ label: 'Tied Focal Point', kind: 'shared' }],
        subtleHint: true,
      },
      {
        id: 'observatory',
        description:
          'Gleaming hilltop tower visible across the skyline. Equally prominent to the Train Station—a 50/50 toss-up without a strong signal.',
        tags: [{ label: 'Tied Focal Point', kind: 'shared' }],
        subtleHint: true,
      },
      {
        id: 'market',
        description: 'Ordinary side square.',
        tags: [{ label: 'Side Spot', kind: 'shared' }],
      },
      {
        id: 'fountain',
        description: 'Quiet park fountain.',
        tags: [{ label: 'Side Spot', kind: 'shared' }],
      },
    ],
    resolvePartnerChoice: ({ landmarkId, type }) => {
      if (type === 'costly_signal' && landmarkId) {
        return {
          partnerLandmark: landmarkId,
          partnerThought: `I saw your bright Costly Beacon at the ${LANDMARK_CATALOG[landmarkId].name}! Spending 2 Energy proved you were serious, so I hurried straight there.`,
        };
      }
      // Without a costly signal, partner hesitates and picks the opposite tied landmark
      const fallback: LandmarkId = landmarkId === 'station' ? 'observatory' : 'station';
      return {
        partnerLandmark: fallback,
        partnerThought:
          type === 'cheap_talk'
            ? `Your free Cheap Talk ping could have been a rumor or mistake, so I guessed the ${LANDMARK_CATALOG[fallback].name} instead.`
            : `Without a clear beacon to break the tie, I guessed the ${LANDMARK_CATALOG[fallback].name}.`,
      };
    },
    debriefSuccess: {
      headline: 'Credible Commitment Unlocked!',
      whyItWorked:
        'By investing 2 Energy tokens into a Costly Beacon, you broke the 50/50 tie and gave the Stranger total confidence to meet you.',
      realWorldTakeaway:
        'When a situation is uncertain, taking the first visible step of real effort builds instant trust and rallies others around your plan.',
    },
    debriefMiss: {
      headline: 'The Tie Wasn’t Broken!',
      whyItMissed:
        'Without a Costly Beacon, two equally famous landmarks create a guessing game—and free Cheap Talk wasn’t convincing enough.',
      tip: 'Before pressing "Meet Here!", spend 2 ⚡ to light a Costly Beacon at your chosen landmark, then meet there!',
    },
  },

  // LEVEL 6 — Real-World Integration #1: Festival Crowd (No Cell Service)
  {
    id: 6,
    title: 'Festival Crowd — No Cell Service',
    subtitle: 'Real-World Integration • Filtering Rumors & Finding the Hub',
    conceptId: 'schelling_focal_point',
    objectiveText:
      'Cell service crashed at the Summer Street Festival! Ignore the noisy crowd rumor and find the unmistakable Festival Info Hub.',
    hintText:
      'There is a Cheap Talk rumor at the Market, and a private note at the Fountain. Look for the central landmark serving as the official Festival Info Hub!',
    weather: 'festival',
    playerCanSignal: false,
    startingEnergy: 0,
    costlySignalCost: 2,
    conceptPopup: {
      conceptId: 'cheap_talk',
      eyebrow: 'Real-World Scenario',
      title: 'Crowded Festival, Zero Bars',
      plainExplanation:
        'At concerts, fairs, and parades, overloaded cell towers often stop texts from going through. Combine everything you learned: ignore shaky Cheap Talk rumors, skip private spots, and pick the clearest public Focal Point!',
      realWorldExample:
        'Smart families and school trips always agree on a backup focal point—like the main Info Booth or Central Clocktower—before entering a huge crowd.',
    },
    landmarks: [
      {
        id: 'clocktower',
        displayName: 'Clocktower Info Booth',
        description:
          'Right at the heart of the festival with a giant "LOST & FOUND / MEETING POINT" banner visible over the crowd.',
        tags: [
          { label: 'Official Meeting Hub', kind: 'shared' },
          { label: 'Visible Above Crowd', kind: 'shared' },
        ],
        subtleHint: true,
      },
      {
        id: 'market',
        displayName: 'Crowded Food Stalls',
        description:
          'Someone in the crowd shouted a rumor: "I think your group went by the tacos?" (Unverified Cheap Talk).',
        tags: [{ label: '💬 Crowd Rumor (0 ⚡)', kind: 'cheap' }],
        incomingSignal: 'cheap_talk',
        incomingSignalText: 'Unverified Rumor: "Maybe the food stalls?"',
      },
      {
        id: 'fountain',
        description:
          'Your personal favorite shaded bench, hidden behind tall festival tents.',
        tags: [{ label: 'Hidden • Private Note', kind: 'private' }],
      },
      {
        id: 'pier',
        description:
          'Fireworks barge setup zone—fenced off until tonight.',
        tags: [{ label: 'Fenced Off', kind: 'private' }],
        closed: true,
        closedReason: 'Fireworks Prep',
      },
      {
        id: 'library',
        description:
          'Calm side street outside the festival perimeter.',
        tags: [{ label: 'Outside Festival', kind: 'shared' }],
      },
      {
        id: 'station',
        description:
          'Busy commuter platform north of the festival gates.',
        tags: [{ label: 'North Exit', kind: 'shared' }],
      },
    ],
    resolvePartnerChoice: () => ({
      partnerLandmark: 'clocktower',
      partnerThought:
        'With cell service down, I walked straight to the Clocktower Info Booth where everyone can spot each other above the crowd!',
    }),
    debriefSuccess: {
      headline: 'Reunited in the Crowd!',
      whyItWorked:
        'You filtered out the noisy Cheap Talk rumor and private spots, heading straight to the clearest shared focal point: the Clocktower Info Booth.',
      realWorldTakeaway:
        'Next time you visit a busy fair, stadium, or airport, spot the #1 Schelling Focal Point right away—it is your built-in safety net!',
    },
    debriefMiss: {
      headline: 'Lost in the Festival Buzz!',
      whyItMissed:
        'Your partner skipped the unverified food-stall rumor and waited at the central Clocktower Info Booth.',
      tip: 'Look for the landmark with the shared official meeting-point tag at the center of the map.',
    },
  },

  // LEVEL 7 — Real-World Integration #2: Capstone (Group Project Pact)
  {
    id: 7,
    title: 'The Science Showcase Pact',
    subtitle: 'Capstone • Asymmetry + Costly Signaling in Action',
    conceptId: 'credible_commitment',
    objectiveText:
      'Coordinate a student project meetup! One hall is booked, and two venues are open. Reserve a room with a Costly Signal (2 ⚡) at an open shared venue, then meet there!',
    hintText:
      'The Library is booked today. Pick an open shared venue (Train Station or Observatory), click "Light Costly Beacon (2 ⚡)" to reserve it, then click "Meet Here!"',
    weather: 'clear',
    playerCanSignal: true,
    startingEnergy: 3,
    costlySignalCost: 2,
    conceptPopup: {
      conceptId: 'credible_commitment',
      eyebrow: 'Final Challenge',
      title: 'The Group Project Pact',
      plainExplanation:
        'Put all your skills together! You are teaming up with a student from another school for the City Science Showcase. Check which venues are actually open, invest Energy in a Costly Signal (room reservation) to prove commitment, and lock in your meeting spot!',
      realWorldExample:
        'In school projects and real careers, clear preparation—like booking a study room and sharing an agenda—turns strangers into reliable teammates.',
    },
    landmarks: [
      {
        id: 'library',
        displayName: 'Civic Library Study Hall',
        description:
          'Booked for a regional chess tournament all afternoon—no tables available.',
        tags: [{ label: 'Fully Booked', kind: 'private' }],
        closed: true,
        closedReason: 'Booked Out',
      },
      {
        id: 'station',
        displayName: 'Station Innovation Lounge',
        description:
          'Bright public study lounge with power outlets and project tables. Open to both schools!',
        tags: [
          { label: 'Open Shared Venue', kind: 'shared' },
          { label: 'Reservable', kind: 'costly' },
        ],
        subtleHint: true,
      },
      {
        id: 'observatory',
        displayName: 'Observatory Science Lab',
        description:
          'Public maker-space terrace with whiteboards and demo benches. Open to both schools!',
        tags: [
          { label: 'Open Shared Venue', kind: 'shared' },
          { label: 'Reservable', kind: 'costly' },
        ],
        subtleHint: true,
      },
      {
        id: 'fountain',
        description:
          'Outdoor park benches—no outlets or tables for a science display.',
        tags: [{ label: 'No Tables', kind: 'cheap' }],
      },
      {
        id: 'market',
        description:
          'Noisy outdoor food market—hard to set up a presentation board.',
        tags: [{ label: 'Too Noisy', kind: 'cheap' }],
      },
    ],
    resolvePartnerChoice: ({ landmarkId, type }) => {
      if (
        type === 'costly_signal' &&
        (landmarkId === 'station' || landmarkId === 'observatory')
      ) {
        return {
          partnerLandmark: landmarkId,
          partnerThought: `Seeing your confirmed Costly Reservation at the ${LANDMARK_CATALOG[landmarkId].name} proved you were ready to collaborate—I brought our prototype right over!`,
        };
      }
      const fallback: LandmarkId = landmarkId === 'station' ? 'observatory' : 'station';
      return {
        partnerLandmark: fallback,
        partnerThought:
          type === 'costly_signal'
            ? `That spot did not have project tables, so I headed to the ${LANDMARK_CATALOG[fallback].name} instead.`
            : `Without a confirmed reservation beacon between the two great labs, I guessed the ${LANDMARK_CATALOG[fallback].name}.`,
      };
    },
    debriefSuccess: {
      headline: 'Master of Silent Coordination!',
      whyItWorked:
        'You avoided the booked hall and noisy spots, then used a Costly Signal reservation to unite your partner at an ideal shared venue.',
      realWorldTakeaway:
        'Focal points, shared awareness, and credible commitments are the invisible glue of human cooperation—from classrooms to whole cities!',
    },
    debriefMiss: {
      headline: 'Almost a Pact!',
      whyItMissed:
        'To guarantee a meetup between two equally good venues, reserve an open shared venue (Station Lounge or Observatory Lab) with a Costly Beacon (2 ⚡) before confirming.',
      tip: 'Select Station Innovation Lounge or Observatory Science Lab → Light Costly Beacon (2 ⚡) → Meet Here!',
    },
  },
];
