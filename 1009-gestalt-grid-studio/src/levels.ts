import type { LevelDef, SandboxItem } from './types';

export const PALETTE = {
  paper: '#F5F3EE',
  paperAlt: '#EBE7DF',
  gridMinor: '#DCD7CC',
  gridMajor: '#C5BFB2',
  ink: '#1A1A1A',
  inkMuted: '#5C5A54',
  red: '#E63946',
  cobalt: '#1D3557',
  ochre: '#E9C46A',
  sage: '#2A9D8F',
} as const;

export const LEVELS: LevelDef[] = [
  // 1. CLOSURE — Kanizsa Triangle Logo Alignment
  {
    id: 'closure',
    index: 0,
    lawName: 'Closure',
    briefTitle: 'Logo Alignment · Apex Studio',
    clientSubtitle: 'Minimalist Brand Identity',
    cols: 8,
    rows: 6,
    plainDefinition:
      'Your brain automatically fills in missing lines and gaps to see a complete, familiar shape—even when that shape is not actually drawn!',
    briefTask:
      'Place the 3 notched circles onto the triangle corners so their cutouts face inward and reveal an implied white triangle logo.',
    solveWhy:
      'Look at the center! Even though no triangle lines were drawn, your brain closed the gaps between the three notches to invent a crisp, bright white triangle.',
    solveRealWorld:
      'Famous minimalist logos (like panda emblems, sports marks, and tech icons) use Closure to stay clean and memorable with fewer ink strokes.',
    revealType: 'kanizsa-triangle',
    fixedProps: [
      { kind: 'regMark', col: 4, row: 3, color: PALETTE.gridMajor, label: 'APEX' },
    ],
    targets: [
      {
        id: 'c_top',
        col: 4,
        row: 1,
        acceptTag: 'pac_down',
        hintLabel: 'TOP VERTEX',
        ghostKind: 'pacman',
        ghostRotation: 90,
      },
      {
        id: 'c_bl',
        col: 2,
        row: 4,
        acceptTag: 'pac_tr',
        hintLabel: 'LEFT VERTEX',
        ghostKind: 'pacman',
        ghostRotation: -30,
      },
      {
        id: 'c_br',
        col: 6,
        row: 4,
        acceptTag: 'pac_tl',
        hintLabel: 'RIGHT VERTEX',
        ghostKind: 'pacman',
        ghostRotation: 210,
      },
    ],
    pieces: [
      { id: 'p_c1', kind: 'pacman', color: PALETTE.ink, rotation: 90, tag: 'pac_down', label: 'Top' },
      { id: 'p_c2', kind: 'pacman', color: PALETTE.ink, rotation: -30, tag: 'pac_tr', label: 'Left' },
      { id: 'p_c3', kind: 'pacman', color: PALETTE.ink, rotation: 210, tag: 'pac_tl', label: 'Right' },
    ],
    tutorialSteps: [
      '<strong>Drag a notched circle</strong> from the tray onto a matching crosshair on the grid (or tap it, then tap the target).',
      '<strong>Nice snap!</strong> Place the second notched circle so its cutout faces toward the center.',
      '<strong>One last corner!</strong> Snap the final piece to reveal the hidden Kanizsa triangle.',
    ],
  },

  // 2. PROXIMITY — Transit Map Station Grouping
  {
    id: 'proximity',
    index: 1,
    lawName: 'Proximity',
    briefTitle: 'Transit Map · Twin Districts',
    clientSubtitle: 'City Wayfinding Infographic',
    cols: 8,
    rows: 6,
    plainDefinition:
      'Objects placed close together feel like they belong to the same group, while wide empty space separates them into distinct teams.',
    briefTask:
      'Group the 6 identical station dots into two tight horizontal clusters—3 stations in the West Hub and 3 in the East Hub—leaving clean negative space between them.',
    solveWhy:
      'Even though every station dot looks identical, tightening their spacing instantly splits the clutter into two clear neighborhood hubs.',
    solveRealWorld:
      'Map makers, textbooks, and web layouts use whitespace and tight spacing so you can scan paragraphs, menus, and map districts without extra borders.',
    revealType: 'proximity-clusters',
    fixedProps: [
      { kind: 'stationLabel', col: 2, row: 1, color: PALETTE.cobalt, label: 'WEST HUB' },
      { kind: 'stationLabel', col: 6, row: 1, color: PALETTE.red, label: 'EAST HUB' },
    ],
    targets: [
      { id: 'pr_w1', col: 1, row: 3, acceptTag: 'dot', ghostKind: 'circle' },
      { id: 'pr_w2', col: 2, row: 3, acceptTag: 'dot', ghostKind: 'circle' },
      { id: 'pr_w3', col: 3, row: 3, acceptTag: 'dot', ghostKind: 'circle' },
      { id: 'pr_e1', col: 5, row: 3, acceptTag: 'dot', ghostKind: 'circle' },
      { id: 'pr_e2', col: 6, row: 3, acceptTag: 'dot', ghostKind: 'circle' },
      { id: 'pr_e3', col: 7, row: 3, acceptTag: 'dot', ghostKind: 'circle' },
    ],
    pieces: [
      { id: 'p_pr1', kind: 'circle', color: PALETTE.ink, rotation: 0, tag: 'dot' },
      { id: 'p_pr2', kind: 'circle', color: PALETTE.ink, rotation: 0, tag: 'dot' },
      { id: 'p_pr3', kind: 'circle', color: PALETTE.ink, rotation: 0, tag: 'dot' },
      { id: 'p_pr4', kind: 'circle', color: PALETTE.ink, rotation: 0, tag: 'dot' },
      { id: 'p_pr5', kind: 'circle', color: PALETTE.ink, rotation: 0, tag: 'dot' },
      { id: 'p_pr6', kind: 'circle', color: PALETTE.ink, rotation: 0, tag: 'dot' },
    ],
  },

  // 3. SIMILARITY — Dashboard Category Alignment
  {
    id: 'similarity',
    index: 2,
    lawName: 'Similarity',
    briefTitle: 'Analytics Dashboard · Data Sort',
    clientSubtitle: 'Live Metrics Panel',
    cols: 8,
    rows: 6,
    plainDefinition:
      'Items that share the same color, shape, or size are instantly linked together by your eye as part of the same category.',
    briefTask:
      'Sort the mixed dashboard tokens into 3 unified columns: Cobalt Circles on the left, Swiss Red Squares in the center, and Ochre Triangles on the right.',
    solveWhy:
      'Matching shapes and colors act like visual magnets—your brain reads three clean data columns in a split second instead of six scattered pieces.',
    solveRealWorld:
      'Dashboards, calendars, and subway lines color-code matching icons so you can spot alerts, categories, and trends at a single glance.',
    revealType: 'similarity-columns',
    fixedProps: [
      { kind: 'columnRail', col: 2, row: 1, color: PALETTE.cobalt, label: 'USERS' },
      { kind: 'columnRail', col: 4, row: 1, color: PALETTE.red, label: 'ALERTS' },
      { kind: 'columnRail', col: 6, row: 1, color: PALETTE.ochre, label: 'GOALS' },
      // Anchor top row tokens already in place so the pattern is unmistakable
      { kind: 'circle', col: 2, row: 2, color: PALETTE.cobalt },
      { kind: 'square', col: 4, row: 2, color: PALETTE.red },
      { kind: 'triangle', col: 6, row: 2, color: PALETTE.ochre },
    ],
    targets: [
      { id: 's_c1', col: 2, row: 3, acceptTag: 'sim_circle', ghostKind: 'circle' },
      { id: 's_c2', col: 2, row: 4, acceptTag: 'sim_circle', ghostKind: 'circle' },
      { id: 's_s1', col: 4, row: 3, acceptTag: 'sim_square', ghostKind: 'square' },
      { id: 's_s2', col: 4, row: 4, acceptTag: 'sim_square', ghostKind: 'square' },
      { id: 's_t1', col: 6, row: 3, acceptTag: 'sim_tri', ghostKind: 'triangle' },
      { id: 's_t2', col: 6, row: 4, acceptTag: 'sim_tri', ghostKind: 'triangle' },
    ],
    pieces: [
      { id: 'p_s1', kind: 'square', color: PALETTE.red, rotation: 0, tag: 'sim_square' },
      { id: 'p_s2', kind: 'circle', color: PALETTE.cobalt, rotation: 0, tag: 'sim_circle' },
      { id: 'p_s3', kind: 'triangle', color: PALETTE.ochre, rotation: 0, tag: 'sim_tri' },
      { id: 'p_s4', kind: 'circle', color: PALETTE.cobalt, rotation: 0, tag: 'sim_circle' },
      { id: 'p_s5', kind: 'triangle', color: PALETTE.ochre, rotation: 0, tag: 'sim_tri' },
      { id: 'p_s6', kind: 'square', color: PALETTE.red, rotation: 0, tag: 'sim_square' },
    ],
  },

  // 4. CONTINUITY — Wayfinding Metro Route
  {
    id: 'continuity',
    index: 3,
    lawName: 'Continuity',
    briefTitle: 'Wayfinding · Express Line',
    clientSubtitle: 'Smooth Route Architecture',
    cols: 8,
    rows: 6,
    plainDefinition:
      'Our eyes love to follow smooth, unbroken lines and curves rather than making sharp, awkward jumps.',
    briefTask:
      'Bridge the gap between Station A and Station B using the straight bars and curved arcs to create one smooth, unbroken route.',
    solveWhy:
      'Because every bar and curve connects smoothly edge-to-edge, your gaze glides effortlessly from Start to Finish as a single continuous line.',
    solveRealWorld:
      'Airport signs, GPS navigation lines, and transit maps use smooth curves and aligned rails to guide people quickly without confusion.',
    revealType: 'continuity-pulse',
    fixedProps: [
      { kind: 'stationLabel', col: 1, row: 2, color: PALETTE.sage, label: 'START A' },
      { kind: 'bar', col: 2, row: 2, color: PALETTE.cobalt, rotation: 0 },
      { kind: 'bar', col: 6, row: 4, color: PALETTE.cobalt, rotation: 0 },
      { kind: 'stationLabel', col: 7, row: 4, color: PALETTE.red, label: 'END B' },
    ],
    targets: [
      // (3,2): curve from left (W) to down (S) -> arc rotation 90
      { id: 'ct_1', col: 3, row: 2, acceptTag: 'arc_ws', ghostKind: 'arc', ghostRotation: 90 },
      // (3,3): vertical bar -> bar rotation 90
      { id: 'ct_2', col: 3, row: 3, acceptTag: 'bar_v', ghostKind: 'bar', ghostRotation: 90 },
      // (3,4): curve from up (N) to right (E) -> arc rotation 270
      { id: 'ct_3', col: 3, row: 4, acceptTag: 'arc_ne', ghostKind: 'arc', ghostRotation: 270 },
      // (4,4) and (5,4): horizontal bars -> bar rotation 0
      { id: 'ct_4', col: 4, row: 4, acceptTag: 'bar_h', ghostKind: 'bar', ghostRotation: 0 },
      { id: 'ct_5', col: 5, row: 4, acceptTag: 'bar_h', ghostKind: 'bar', ghostRotation: 0 },
    ],
    pieces: [
      { id: 'p_ct1', kind: 'arc', color: PALETTE.cobalt, rotation: 90, tag: 'arc_ws', label: 'Turn ↴' },
      { id: 'p_ct2', kind: 'bar', color: PALETTE.cobalt, rotation: 90, tag: 'bar_v', label: 'Vert' },
      { id: 'p_ct3', kind: 'arc', color: PALETTE.cobalt, rotation: 270, tag: 'arc_ne', label: 'Turn ↳' },
      { id: 'p_ct4', kind: 'bar', color: PALETTE.cobalt, rotation: 0, tag: 'bar_h', label: 'Horiz' },
      { id: 'p_ct5', kind: 'bar', color: PALETTE.cobalt, rotation: 0, tag: 'bar_h', label: 'Horiz' },
    ],
  },

  // 5. FIGURE-GROUND — Exhibition Poster Focal Contrast
  {
    id: 'figure-ground',
    index: 4,
    lawName: 'Figure-Ground',
    briefTitle: 'Poster Design · Kunsthalle',
    clientSubtitle: 'Exhibition Focal Hierarchy',
    cols: 8,
    rows: 6,
    plainDefinition:
      'Your brain automatically splits any image into the main subject in front (the Figure) and the quiet backdrop behind it (the Ground).',
    briefTask:
      'Frame the exhibition poster with dark Cobalt pillars on the sides and snap the high-contrast Red focal emblem into the center negative space.',
    solveWhy:
      'Strong contrast and generous breathing room push the dark frame into the Ground so the bold geometric emblem pops unmistakably as the Figure!',
    solveRealWorld:
      'Book covers, movie posters, and app buttons rely on crisp Figure-Ground contrast so the most important message stands out immediately.',
    revealType: 'figure-ground-pop',
    fixedProps: [
      { kind: 'posterBg', col: 4, row: 3, color: PALETTE.paperAlt, widthCells: 6, heightCells: 4 },
      { kind: 'stationLabel', col: 4, row: 1, color: PALETTE.ink, label: 'KUNSTHALLE 2026' },
    ],
    targets: [
      { id: 'fg_l1', col: 2, row: 2, acceptTag: 'pillar', ghostKind: 'frameBlock' },
      { id: 'fg_l2', col: 2, row: 4, acceptTag: 'pillar', ghostKind: 'frameBlock' },
      { id: 'fg_r1', col: 6, row: 2, acceptTag: 'pillar', ghostKind: 'frameBlock' },
      { id: 'fg_r2', col: 6, row: 4, acceptTag: 'pillar', ghostKind: 'frameBlock' },
      { id: 'fg_center', col: 4, row: 3, acceptTag: 'focal', ghostKind: 'diamondRing' },
    ],
    pieces: [
      { id: 'p_fg1', kind: 'frameBlock', color: PALETTE.cobalt, rotation: 0, tag: 'pillar' },
      { id: 'p_fg2', kind: 'frameBlock', color: PALETTE.cobalt, rotation: 0, tag: 'pillar' },
      { id: 'p_fg3', kind: 'diamondRing', color: PALETTE.red, rotation: 0, tag: 'focal', label: 'Focal' },
      { id: 'p_fg4', kind: 'frameBlock', color: PALETTE.cobalt, rotation: 0, tag: 'pillar' },
      { id: 'p_fg5', kind: 'frameBlock', color: PALETTE.cobalt, rotation: 0, tag: 'pillar' },
    ],
  },

  // 6. COMMON FATE — Live Traffic Flow Stream
  {
    id: 'common-fate',
    index: 5,
    lawName: 'Common Fate',
    briefTitle: 'Live Traffic · Wind & Flow',
    clientSubtitle: 'Synchronized Motion Map',
    cols: 8,
    rows: 6,
    plainDefinition:
      'Elements that move or point in the same direction are instantly perceived by your brain as a single coordinated team.',
    briefTask:
      'Place the 4 eastward chevron markers into the open flow corridor so all directional arrows pulse and travel together in one unified stream.',
    solveWhy:
      'Shared direction and synchronized motion override everything else—your brain immediately links all six chevrons into one smooth current!',
    solveRealWorld:
      'Weather wind maps, traffic dashboards, and game UI indicators use Common Fate so viewers instantly read direction and momentum.',
    revealType: 'common-fate-stream',
    fixedProps: [
      { kind: 'flowGuide', col: 4, row: 3, color: PALETTE.sage, widthCells: 6, heightCells: 2 },
      { kind: 'chevron', col: 2, row: 2, color: PALETTE.sage, rotation: 0 },
      { kind: 'chevron', col: 6, row: 4, color: PALETTE.sage, rotation: 0 },
    ],
    targets: [
      { id: 'cf_1', col: 4, row: 2, acceptTag: 'chev_e', ghostKind: 'chevron', ghostRotation: 0 },
      { id: 'cf_2', col: 6, row: 2, acceptTag: 'chev_e', ghostKind: 'chevron', ghostRotation: 0 },
      { id: 'cf_3', col: 2, row: 4, acceptTag: 'chev_e', ghostKind: 'chevron', ghostRotation: 0 },
      { id: 'cf_4', col: 4, row: 4, acceptTag: 'chev_e', ghostKind: 'chevron', ghostRotation: 0 },
    ],
    pieces: [
      { id: 'p_cf1', kind: 'chevron', color: PALETTE.sage, rotation: 0, tag: 'chev_e' },
      { id: 'p_cf2', kind: 'chevron', color: PALETTE.sage, rotation: 0, tag: 'chev_e' },
      { id: 'p_cf3', kind: 'chevron', color: PALETTE.sage, rotation: 0, tag: 'chev_e' },
      { id: 'p_cf4', kind: 'chevron', color: PALETTE.sage, rotation: 0, tag: 'chev_e' },
    ],
  },
];

export interface SandboxPreset {
  name: string;
  items: Omit<SandboxItem, 'x' | 'y' | 'snapPulse'>[];
}

export const SANDBOX_PRESETS: SandboxPreset[] = [
  {
    name: 'Kanizsa Lab',
    items: [
      { id: 'sb_1', kind: 'pacman', color: PALETTE.ink, col: 4, row: 1, rotation: 90 },
      { id: 'sb_2', kind: 'pacman', color: PALETTE.ink, col: 2, row: 4, rotation: -30 },
      { id: 'sb_3', kind: 'pacman', color: PALETTE.ink, col: 6, row: 4, rotation: 210 },
    ],
  },
  {
    name: 'Proximity Matrix',
    items: [
      { id: 'sb_p1', kind: 'circle', color: PALETTE.cobalt, col: 2, row: 2, rotation: 0 },
      { id: 'sb_p2', kind: 'circle', color: PALETTE.cobalt, col: 3, row: 2, rotation: 0 },
      { id: 'sb_p3', kind: 'circle', color: PALETTE.cobalt, col: 2, row: 3, rotation: 0 },
      { id: 'sb_p4', kind: 'circle', color: PALETTE.red, col: 5, row: 3, rotation: 0 },
      { id: 'sb_p5', kind: 'circle', color: PALETTE.red, col: 6, row: 3, rotation: 0 },
      { id: 'sb_p6', kind: 'circle', color: PALETTE.red, col: 6, row: 4, rotation: 0 },
    ],
  },
  {
    name: 'Flow Stream',
    items: [
      { id: 'sb_f1', kind: 'chevron', color: PALETTE.sage, col: 2, row: 3, rotation: 0 },
      { id: 'sb_f2', kind: 'chevron', color: PALETTE.sage, col: 3, row: 3, rotation: 0 },
      { id: 'sb_f3', kind: 'chevron', color: PALETTE.sage, col: 4, row: 3, rotation: 0 },
      { id: 'sb_f4', kind: 'chevron', color: PALETTE.sage, col: 5, row: 3, rotation: 0 },
      { id: 'sb_f5', kind: 'chevron', color: PALETTE.sage, col: 6, row: 3, rotation: 0 },
    ],
  },
];
