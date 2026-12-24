import type { CaseData, ConceptPopup, TutorialStep } from './types';

export const CONCEPT_POPUPS: Record<string, ConceptPopup> = {
  date_check: {
    id: 'date_check',
    badge: 'FORENSIC TOOL • DATE CHECK',
    title: 'Reverse-Image Date Check',
    whatItIs:
      'A Reverse-Image Search scans a photo’s visual fingerprint to find the earliest date it appeared online—even if someone changed the caption.',
    realLifeTip:
      'Old storm, protest, or celebration photos are often recycled as "breaking news today." Always check when a dramatic photo was first posted!',
    accent: 'cyan',
  },
  uncrop: {
    id: 'uncrop',
    badge: 'FORENSIC TOOL • FRAME WIDENING',
    title: 'Widen Frame (Uncrop)',
    whatItIs:
      'Cropping trims away the edges of a photo. Widening the frame restores what was hidden outside the borders.',
    realLifeTip:
      'A tight crop can make 12 people look like a massive crowd or hide a movie camera crew. Always ask: "What might be just outside the frame?"',
    accent: 'amber',
  },
  loupe: {
    id: 'loupe',
    badge: 'FORENSIC TOOL • ZOOM LOUPE',
    title: 'Zoom Loupe & Artifact Inspection',
    whatItIs:
      'Drag or hover the Zoom Loupe to magnify fine details—like background text, hands, shadows, and edges—where AI generators and photo edits leave mistakes.',
    realLifeTip:
      'Look for melting straight lines, scrambled sign letters, extra fingers, or shadows pointing in opposite directions. Tap any clue you spot to pin it!',
    accent: 'cyan',
  },
  metadata: {
    id: 'metadata',
    badge: 'FORENSIC TOOL • METADATA & SYNC',
    title: 'Metadata & Audio-Visual Sync',
    whatItIs:
      'Metadata (like EXIF camera tags) records when and how a file was created. Audio-Visual Sync checks whether a speaker’s lips match the sound waveform.',
    realLifeTip:
      'Missing camera info, AI software tags, or a voice track that drifts out of sync with a speaker’s mouth are strong clues of a synthetic deepfake.',
    accent: 'rose',
  },
  outlets: {
    id: 'outlets',
    badge: 'FORENSIC HABIT • PROVENANCE',
    title: 'Two-Outlet Provenance Check',
    whatItIs:
      'Provenance means where a story truly came from. Professional fact-checkers cross-check breaking claims with at least TWO independent, trustworthy outlets.',
    realLifeTip:
      'If a wild "breaking" claim only appears on one unknown social account and zero independent newsrooms confirm it, pause before sharing!',
    accent: 'emerald',
  },
  authentic_lesson: {
    id: 'authentic_lesson',
    badge: 'MEDIA LITERACY TIP',
    title: 'Not Everything Is Fake!',
    whatItIs:
      'Good verification is about finding the truth—not calling everything fake. Real breaking news also needs careful checking before you publish.',
    realLifeTip:
      'When the date matches, the wider frame fits, details look natural, and two independent outlets confirm the event, you can safely verify it as Authentic!',
    accent: 'emerald',
  },
};

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'step_date',
    title: 'Step 1 of 5 — Check the Date',
    instruction:
      'Welcome to Truth Lens! Protect Reader Trust and hit your Daily Quota (4 verified reports). Start by clicking the DATE tab and running a Reverse-Image Date Check.',
    highlightTarget: 'tab-date',
  },
  {
    id: 'step_pin',
    title: 'Step 2 of 5 — Pin Your Evidence',
    instruction:
      'Aha! This photo first appeared in 2014, not today. Click "Pin Date Finding" to attach this proof to your Evidence Pinboard.',
    highlightTarget: 'btn-pin-date',
  },
  {
    id: 'step_inspect',
    title: 'Step 3 of 5 — Inspect with the Loupe',
    instruction:
      'Open the INSPECT tab, turn on the Zoom Loupe, and inspect the glowing clue hotspot on the brick wall (or click it directly) to verify the 2014 banner!',
    highlightTarget: 'tab-inspect',
  },
  {
    id: 'step_outlets',
    title: 'Step 4 of 5 — Verify with 2 Outlets',
    instruction:
      'Before publishing, open the OUTLETS tab and check at least TWO independent news outlets to confirm what really happened today.',
    highlightTarget: 'tab-outlets',
  },
  {
    id: 'step_publish',
    title: 'Step 5 of 5 — Publish Your Fact-Check',
    instruction:
      'Open the REPORT tab, choose "Misleading / Out of Context" (a real 2014 photo recycled as today’s news), and click Publish Fact-Check Report!',
    highlightTarget: 'tab-report',
  },
];

export const CASES: CaseData[] = [
  {
    id: 'case_01_flood',
    caseNumber: 1,
    sceneId: 'flood_2014',
    mediaType: 'PHOTO',
    claimedHeadline: 'BREAKING: Downtown Riverfront Floods Overnight!',
    claimedSource: 'ViralPulse Now (Social Repost)',
    claimedTimestamp: 'TODAY • 06:14 AM',
    claimedCaption:
      '"Water is waist-deep on Main Street right now! Share immediately to warn commuters!"',
    initialCrop: { x: 0.04, y: 0.04, w: 0.92, h: 0.92 },
    hasDeceptiveCrop: false,
    uncropSummary:
      'Full frame shows the same flooded brick street and sidewalk. No hidden film crew—the trick here is the DATE, not the crop.',
    uncropPinLabel: 'Full street frame checked (no crop trick)',
    reverseImage: {
      foundEarlier: true,
      firstSeenDate: 'Oct 14, 2014',
      originalSource: 'Riverview Gazette — Old Harbor Storm Archive',
      originalContext:
        'Archived photo from the October 2014 coastal storm that flooded Old Harbor during the Autumn Harvest Expo.',
      similarityPct: 99,
      pinLabel: 'Reverse-image match: Photo is from Oct 14, 2014',
    },
    metadata: {
      captureDate: '2014-10-14 17:42:08',
      cameraDevice: 'Canon-Style DSLR (Old Harbor Press)',
      gpsLocation: 'Old Harbor Brick District',
      cropStatus: 'Original 96% aspect ratio',
      softwareTag: 'ArchiveScan JPEG v2.1',
      audioSyncStatus: 'N/A — Still Image',
      isSuspicious: true,
      suspiciousReason: 'EXIF capture timestamp is from October 2014—not today.',
    },
    visualClues: [
      {
        id: 'clue_banner_2014',
        label: '2014 Harvest Banner',
        shortTag: '2014 BANNER',
        description:
          'Magnifying the brick storefront reveals a faded banner reading "AUTUMN HARVEST EXPO 2014".',
        x: 0.72,
        y: 0.34,
        radius: 0.085,
        category: 'date',
      },
    ],
    outlets: [
      {
        id: 'mcw_1',
        outletName: 'Metro Civic Wire',
        tagline: 'Regional Public Newsroom',
        stance: 'contradicts',
        headline: 'Riverfront Dry & Clear This Morning',
        summary:
          'City water gauges are normal and all downtown streets are dry. No flood advisories are active today.',
        timestamp: 'TODAY • 06:30 AM',
      },
      {
        id: 'hd_1',
        outletName: 'Harborline Dispatch',
        tagline: 'Local Investigative Desk',
        stance: 'contradicts',
        headline: 'Viral Flood Photo Is From 2014 Storm',
        summary:
          'Our archive team matched the blue delivery van and brick storefront to the October 2014 harbor storm.',
        timestamp: 'TODAY • 06:42 AM',
      },
      {
        id: 'ifl_1',
        outletName: 'Independent Fact Lab',
        tagline: 'Non-Profit Verification Hub',
        stance: 'contradicts',
        headline: 'Recycled Archive Image Flagged',
        summary:
          'Real photograph from 2014 being reposted with a false "breaking today" caption.',
        timestamp: 'TODAY • 06:50 AM',
      },
    ],
    correctVerdict: 'misleading',
    verdictExplanation:
      'This is a real photo, but it was taken during a 2014 storm—not today! Recycling old photos as breaking news is a classic "Misleading / Out of Context" trick.',
    keyTakeaway:
      'Always run a Reverse-Image Date Check before sharing dramatic breaking-weather posts.',
  },
  {
    id: 'case_02_rally',
    caseNumber: 2,
    sceneId: 'rally_crop',
    mediaType: 'PHOTO',
    claimedHeadline: 'MASSIVE 10,000-Person Rally Fills Civic Plaza!',
    claimedSource: 'CivicBuzz Stream',
    claimedTimestamp: 'TODAY • 09:30 AM',
    claimedCaption:
      '"Unbelievable turnout—the entire plaza is packed shoulder to shoulder!"',
    initialCrop: { x: 0.33, y: 0.27, w: 0.34, h: 0.44 },
    hasDeceptiveCrop: true,
    uncropSummary:
      'Widening the frame reveals an almost empty gray parking lot! Only 12 actors are huddled together in front of studio lights and a boom microphone.',
    uncropPinLabel: 'Uncrop reveals empty parking lot & small film crew',
    reverseImage: {
      foundEarlier: false,
      firstSeenDate: 'Today • 09:28 AM',
      originalSource: 'No earlier archive matches found',
      originalContext:
        'This photo was taken today, so the date is real—try widening the frame to check the full context!',
      similarityPct: 0,
      pinLabel: 'Photo was taken today (no older archive match)',
    },
    metadata: {
      captureDate: 'TODAY • 08:50:19',
      cameraDevice: 'CinemaPro 4K Still Grab',
      gpsLocation: 'Studio Lot B (Westside)',
      cropStatus: 'HEAVILY CROPPED — Showing only 28% of frame',
      softwareTag: 'QuickCrop Editor',
      audioSyncStatus: 'N/A — Still Image',
      isSuspicious: true,
      suspiciousReason: 'Image was heavily cropped (28% of original) and GPS says Studio Lot B, not Civic Plaza.',
    },
    visualClues: [
      {
        id: 'clue_film_crew',
        label: 'Studio Boom Mic & Light Rig',
        shortTag: 'FILM CREW',
        description:
          'Outside the tight crop, a crew member holds a boom microphone beside a tripod studio light.',
        x: 0.82,
        y: 0.48,
        radius: 0.09,
        requiresUncrop: true,
        category: 'context',
      },
      {
        id: 'clue_permit_sign',
        label: '"Film Permit — Set B" Sign',
        shortTag: 'SET B SIGN',
        description:
          'A yellow curb sign on the left reads "COMMERCIAL FILM PERMIT — SET B", proving this is a small ad shoot.',
        x: 0.16,
        y: 0.62,
        radius: 0.085,
        requiresUncrop: true,
        category: 'text',
      },
    ],
    outlets: [
      {
        id: 'mcw_2',
        outletName: 'Metro Civic Wire',
        tagline: 'Regional Public Newsroom',
        stance: 'contradicts',
        headline: 'Civic Plaza Quiet With No Rally Today',
        summary:
          'Reporters at Civic Plaza confirmed normal morning foot traffic and zero scheduled demonstrations.',
        timestamp: 'TODAY • 09:45 AM',
      },
      {
        id: 'hd_2',
        outletName: 'Harborline Dispatch',
        tagline: 'Local Investigative Desk',
        stance: 'contradicts',
        headline: 'Ad Agency Filmed 12-Person Promo in Lot B',
        summary:
          'City permit logs show BrightSpark Ads reserved Parking Lot B from 8–10 AM for a 12-extra commercial.',
        timestamp: 'TODAY • 09:52 AM',
      },
      {
        id: 'ifl_2',
        outletName: 'Independent Fact Lab',
        tagline: 'Non-Profit Verification Hub',
        stance: 'contradicts',
        headline: 'Tight Crop Exaggerates Crowd Size',
        summary:
          'Zooming in tightly on a small group hides the empty lot and film crew around them.',
        timestamp: 'TODAY • 09:58 AM',
      },
    ],
    correctVerdict: 'misleading',
    verdictExplanation:
      'Even though the photo was taken today, a tight crop hid the empty parking lot and film crew to make 12 actors look like 10,000 people!',
    keyTakeaway:
      'Tight crops can completely change a photo’s meaning. Always look for wider angles and context.',
    introConceptId: 'uncrop',
  },
  {
    id: 'case_03_solar',
    caseNumber: 3,
    sceneId: 'solar_high',
    mediaType: 'PHOTO',
    claimedHeadline: 'Solar Microgrid Canopy Opens at Pinecrest High!',
    claimedSource: 'Pinecrest School District Press',
    claimedTimestamp: 'TODAY • 11:05 AM',
    claimedCaption:
      '"Students and Principal Morales cut the ribbon on the new student-designed solar canopy in the main courtyard."',
    initialCrop: { x: 0.08, y: 0.06, w: 0.84, h: 0.86 },
    hasDeceptiveCrop: false,
    uncropSummary:
      'Widening the frame shows the full Pinecrest High courtyard, bleachers, trees, and a local news van—100% consistent with the story!',
    uncropPinLabel: 'Wider frame confirms school courtyard & news van',
    reverseImage: {
      foundEarlier: false,
      firstSeenDate: 'Today • 11:02 AM',
      originalSource: 'Pinecrest District Media Portal',
      originalContext:
        'Original photograph first published 3 minutes ago by the official school district press office.',
      similarityPct: 0,
      pinLabel: 'Original photo published today by school district',
    },
    metadata: {
      captureDate: 'TODAY • 10:55:12',
      cameraDevice: 'ProLens Mirrorless M5',
      gpsLocation: 'Pinecrest High Main Courtyard',
      cropStatus: 'Standard 92% press crop',
      softwareTag: 'Camera Original RAW -> JPG',
      audioSyncStatus: 'N/A — Still Image',
      isSuspicious: false,
      suspiciousReason: 'All EXIF metadata (date, GPS, camera) matches the claimed ceremony.',
    },
    visualClues: [
      {
        id: 'clue_crisp_banner',
        label: 'Crisp Legible School Banner',
        shortTag: 'CLEAR TEXT',
        description:
          'Under the Zoom Loupe, the banner text "PINECREST SOLAR LAB" is sharp, evenly spaced, and free of AI glitches.',
        x: 0.5,
        y: 0.27,
        radius: 0.09,
        category: 'text',
      },
      {
        id: 'clue_consistent_shadows',
        label: 'Consistent Natural Shadows',
        shortTag: 'REAL SHADOWS',
        description:
          'Shadows from the canopy posts, students, and trees all angle consistently toward the northeast.',
        x: 0.65,
        y: 0.78,
        radius: 0.09,
        category: 'lighting',
      },
    ],
    outlets: [
      {
        id: 'mcw_3',
        outletName: 'Metro Civic Wire',
        tagline: 'Regional Public Newsroom',
        stance: 'corroborates',
        headline: 'Pinecrest High Launches Student Solar Microgrid',
        summary:
          'Our education reporter attended the 10:55 AM ribbon-cutting ceremony in Pinecrest High’s courtyard.',
        timestamp: 'TODAY • 11:12 AM',
      },
      {
        id: 'hd_3',
        outletName: 'Harborline Dispatch',
        tagline: 'Local Investigative Desk',
        stance: 'corroborates',
        headline: 'Clean Energy Milestone at Pinecrest Courtyard',
        summary:
          'District officials and engineering students unveiled the 40-panel solar canopy this morning.',
        timestamp: 'TODAY • 11:18 AM',
      },
      {
        id: 'ifl_3',
        outletName: 'Independent Fact Lab',
        tagline: 'Non-Profit Verification Hub',
        stance: 'corroborates',
        headline: 'Verified Authentic Local Event',
        summary:
          'EXIF date, natural lighting, ungarbled signage, and multiple on-site reporters confirm authenticity.',
        timestamp: 'TODAY • 11:20 AM',
      },
    ],
    correctVerdict: 'authentic',
    verdictExplanation:
      'Every check lines up! The photo is original from today, the lighting and text are natural, metadata matches, and two independent outlets were on-site.',
    keyTakeaway:
      'Verification isn’t just about spotting fakes—it’s how we confirm real news we can trust.',
    introConceptId: 'authentic_lesson',
  },
  {
    id: 'case_04_jellyfish',
    caseNumber: 4,
    sceneId: 'jellyfish_ai',
    mediaType: 'PHOTO',
    claimedHeadline: 'UNREAL: Giant Glowing Jellyfish Floats Over Harbor Bridge!',
    claimedSource: 'SkyWatch Viral Clips',
    claimedTimestamp: 'TODAY • 01:40 PM',
    claimedCaption:
      '"Caught this glowing sea creature hovering over the bridge! Nobody can explain it!"',
    initialCrop: { x: 0.03, y: 0.03, w: 0.94, h: 0.94 },
    hasDeceptiveCrop: false,
    uncropSummary:
      'Full frame shows the entire bridge and bay—no hidden props. Inspect closely with the Zoom Loupe for synthetic AI artifacts!',
    uncropPinLabel: 'Full bridge frame checked—inspect details closely',
    reverseImage: {
      foundEarlier: false,
      firstSeenDate: 'Today • 01:36 PM',
      originalSource: 'Anonymous social upload (4 min ago)',
      originalContext:
        'Brand-new image with no newsroom origin. Brand-new doesn’t mean real—AI images are also brand-new!',
      similarityPct: 0,
      pinLabel: 'No prior archive—uploaded by anonymous account',
    },
    metadata: {
      captureDate: 'MISSING / STRIPPED',
      cameraDevice: 'None (No Camera Sensor Data)',
      gpsLocation: 'Unavailable',
      cropStatus: 'Square-to-Wide AI Upscale',
      softwareTag: 'SynthDiffuser v4.2 (AI Generator)',
      audioSyncStatus: 'N/A — Still Image',
      isSuspicious: true,
      suspiciousReason:
        'Camera EXIF data is completely missing and software metadata flags "SynthDiffuser v4.2".',
    },
    visualClues: [
      {
        id: 'clue_melting_cables',
        label: 'Melting Bridge Cables',
        shortTag: 'MELTING LINES',
        description:
          'Under the Zoom Loupe, the steel suspension cables bend and melt like wavy noodles instead of hanging straight.',
        x: 0.25,
        y: 0.37,
        radius: 0.085,
        category: 'texture',
      },
      {
        id: 'clue_garbled_sign',
        label: 'Garbled AI Highway Sign',
        shortTag: 'GARBLED TEXT',
        description:
          'The green road sign displays scrambled nonsense glyphs ("H4R8ØR 8R1D6Ξ")—a classic AI generation error.',
        x: 0.78,
        y: 0.65,
        radius: 0.085,
        category: 'text',
      },
      {
        id: 'clue_shadow_mismatch',
        label: 'Impossible Lighting & Shadows',
        shortTag: 'BAD SHADOWS',
        description:
          'The glowing neon jellyfish casts zero light onto the water below, and boardwalk shadows point in opposite directions!',
        x: 0.52,
        y: 0.79,
        radius: 0.09,
        category: 'lighting',
      },
    ],
    outlets: [
      {
        id: 'mcw_4',
        outletName: 'Metro Civic Wire',
        tagline: 'Regional Public Newsroom',
        stance: 'contradicts',
        headline: 'Harbor Bridge Cameras Show Clear Skies',
        summary:
          'Live DOT bridge cameras show normal afternoon traffic and clear skies—zero floating objects.',
        timestamp: 'TODAY • 01:48 PM',
      },
      {
        id: 'hd_4',
        outletName: 'Harborline Dispatch',
        tagline: 'Local Investigative Desk',
        stance: 'contradicts',
        headline: 'Port Authority Confirms Viral Image Is Fake',
        summary:
          'No mariners, pilots, or commuters reported anything unusual over the harbor today.',
        timestamp: 'TODAY • 01:52 PM',
      },
      {
        id: 'ifl_4',
        outletName: 'Independent Fact Lab',
        tagline: 'Non-Profit Verification Hub',
        stance: 'contradicts',
        headline: 'AI-Generated Image Detected',
        summary:
          'Warped bridge cables, garbled sign letters, and missing camera metadata confirm synthetic generation.',
        timestamp: 'TODAY • 01:55 PM',
      },
    ],
    correctVerdict: 'fabricated',
    verdictExplanation:
      'This entire scene was generated by AI! Melting bridge cables, garbled sign text, impossible shadows, and missing camera EXIF prove it is Fabricated / Synthetic.',
    keyTakeaway:
      'When an image looks jaw-dropping, zoom in on background lines, text signs, and reflections!',
    introConceptId: 'loupe',
  },
  {
    id: 'case_05_deepfake',
    caseNumber: 5,
    sceneId: 'deepfake_press',
    mediaType: 'VIDEO CLIP',
    claimedHeadline: 'Transit Director Announces Free Hover-Buses Tomorrow!',
    claimedSource: 'MetroLeak Clips',
    claimedTimestamp: 'TODAY • 03:20 PM',
    claimedCaption:
      '"Watch Director Elena Vance announce that all city buses will be replaced with free hover-buses at dawn!"',
    initialCrop: { x: 0.03, y: 0.03, w: 0.94, h: 0.94 },
    hasDeceptiveCrop: false,
    uncropSummary:
      'Full broadcast frame shows the studio podium and lower-third ticker. Check the Zoom Loupe AND the Audio-Visual Sync readout!',
    uncropPinLabel: 'Full studio frame checked—inspect face & audio sync',
    reverseImage: {
      foundEarlier: true,
      firstSeenDate: '3 Weeks Ago (Dec 1)',
      originalSource: 'City Channel — Routine Transit Budget Briefing',
      originalContext:
        'The podium video frame matches a routine budget meeting from 3 weeks ago—someone swapped the face movement and audio!',
      similarityPct: 91,
      pinLabel: 'Base podium clip recycled from Dec 1 budget meeting',
    },
    metadata: {
      captureDate: 'RE-ENCODED TODAY • 03:11 PM',
      cameraDevice: 'Stripped (Re-rendered MP4)',
      gpsLocation: 'None',
      cropStatus: '16:9 Broadcast Re-encode',
      softwareTag: 'FaceSwapNet + VoiceClone Synth',
      audioSyncStatus: 'ALERT: +340ms Lip-Sync Drift & Voice-Clone Spike (4.2 kHz)',
      isSuspicious: true,
      suspiciousReason:
        'Lip-sync lags 340ms behind speech peaks, and audio spectrum shows synthetic voice-cloning artifacts.',
    },
    visualClues: [
      {
        id: 'clue_skin_warp',
        label: 'Jawline Skin Warping & Halo',
        shortTag: 'SKIN WARP',
        description:
          'Magnifying the jawline and glasses reveals a blurry, shimmering mask boundary where a deepfake face was pasted on.',
        x: 0.5,
        y: 0.36,
        radius: 0.085,
        category: 'texture',
      },
      {
        id: 'clue_six_fingers',
        label: 'Distorted 6-Finger Hand & Seal',
        shortTag: '6 FINGERS',
        description:
          'The hand resting on the podium has 6 warped fingers, and the podium seal text is scrambled ("MΞTRØ TR4NS1T").',
        x: 0.62,
        y: 0.67,
        radius: 0.09,
        category: 'texture',
      },
      {
        id: 'clue_audio_sync',
        label: 'Audio-Visual Lip-Sync Drift',
        shortTag: 'SYNC DRIFT',
        description:
          'The live audio waveform spikes loudly while the speaker’s mouth is closed (+340ms splice mismatch).',
        x: 0.5,
        y: 0.89,
        radius: 0.09,
        category: 'audio',
      },
    ],
    outlets: [
      {
        id: 'mcw_5',
        outletName: 'Metro Civic Wire',
        tagline: 'Regional Public Newsroom',
        stance: 'contradicts',
        headline: 'Transit Agency Debunks Viral Hover-Bus Clip',
        summary:
          'Director Elena Vance did not hold a briefing today; the agency confirmed no hover-bus program exists.',
        timestamp: 'TODAY • 03:32 PM',
      },
      {
        id: 'hd_5',
        outletName: 'Harborline Dispatch',
        tagline: 'Local Investigative Desk',
        stance: 'contradicts',
        headline: 'Audio Lab Flags Synthetic Voice Clone',
        summary:
          'Forensic analysts matched the backdrop to a Dec 1 budget meeting and detected a cloned voice track.',
        timestamp: 'TODAY • 03:38 PM',
      },
      {
        id: 'ifl_5',
        outletName: 'Independent Fact Lab',
        tagline: 'Non-Profit Verification Hub',
        stance: 'contradicts',
        headline: 'Deepfake Video Confirmed',
        summary:
          'Jawline blending artifacts, lip-sync drift, and agency denial confirm this clip is fabricated.',
        timestamp: 'TODAY • 03:41 PM',
      },
    ],
    correctVerdict: 'fabricated',
    verdictExplanation:
      'This clip is a synthetic deepfake! Someone took an old budget meeting video and added an AI-warped face and cloned voice track with noticeable lip-sync drift.',
    keyTakeaway:
      'In suspicious video clips, watch the jawline, hands, and whether the mouth matches the sound—then check two independent outlets!',
    introConceptId: 'metadata',
  },
];
