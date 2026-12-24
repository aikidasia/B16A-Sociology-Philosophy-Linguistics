import { BuildingDef, BuildingType, ConceptCard, ThirdPlaceType } from './types';

export const GRID_SIZE = 8;

export const THIRD_PLACE_ORDER: ThirdPlaceType[] = [
  'library',
  'park',
  'transit_stop',
  'community_center',
  'night_market',
];

export const BUILDING_DEFS: Record<BuildingType, BuildingDef> = {
  home: {
    id: 'home',
    name: 'Neighborhood Home',
    shortName: 'Home',
    placeCategory: 'First Place',
    cost: 0,
    baseTrust: 0,
    baseSafety: 0,
    baseHappiness: 0,
    incomeBonus: 5,
    spriteKey: 'building_home',
    spritePath: 'assets/sprites/home.png',
    baseWidthPx: 289,
    summary: 'A private family residence ("First Place"). Residents need welcoming public spaces nearby to meet neighbors.',
    proximityRule: 'Grants bonus Civic Trust when next to Libraries, Parks, or Community Centers.',
    realWorldNote: 'Sociologist Ray Oldenburg called home our "First Place"—essential for rest, but not enough on its own for community connection.',
  },
  office: {
    id: 'office',
    name: 'Neighborhood Office',
    shortName: 'Office',
    placeCategory: 'Second Place',
    cost: 0,
    baseTrust: 0,
    baseSafety: 0,
    baseHappiness: 0,
    incomeBonus: 8,
    spriteKey: 'building_office',
    spritePath: 'assets/sprites/office.png',
    baseWidthPx: 310,
    summary: 'A local workplace ("Second Place"). Without nearby plazas or transit, streets empty out after 5 PM.',
    proximityRule: 'Grants bonus Foot-Traffic Safety when next to Transit Stops, Parks, or Night Markets.',
    realWorldNote: 'Workplaces are our "Second Place." Mixing them with welcoming Third Places keeps sidewalks lively all day and evening.',
  },
  library: {
    id: 'library',
    name: 'Public Library',
    shortName: 'Library',
    placeCategory: 'Third Place',
    cost: 120,
    baseTrust: 12,
    baseSafety: 7,
    baseHappiness: 9,
    incomeBonus: 6,
    spriteKey: 'building_library',
    spritePath: 'assets/sprites/library.png',
    baseWidthPx: 320,
    summary: 'Free books, Wi-Fi, and quiet study tables where everyone is welcome without paying a dime.',
    proximityRule: '+6 Civic Trust & +4 Safety for each adjacent Home or Office.',
    realWorldNote: 'Public libraries are called "palaces for the people"—they welcome kids, students, parents, and seniors as equals.',
  },
  park: {
    id: 'park',
    name: 'Shaded Park',
    shortName: 'Park',
    placeCategory: 'Third Place',
    cost: 90,
    baseTrust: 8,
    baseSafety: 8,
    baseHappiness: 13,
    incomeBonus: 4,
    spriteKey: 'building_park',
    spritePath: 'assets/sprites/park.png',
    baseWidthPx: 318,
    summary: 'Cool shade trees, benches, and flowerbeds that invite casual chats and lower neighborhood stress.',
    proximityRule: '+5 Happiness & +4 Safety for each adjacent Home, Office, or Road.',
    realWorldNote: 'Even a small "pocket park" cools city streets, boosts mental health, and gives neighbors a natural place to say hello.',
  },
  transit_stop: {
    id: 'transit_stop',
    name: 'Transit Stop',
    shortName: 'Transit',
    placeCategory: 'Third Place',
    cost: 110,
    baseTrust: 7,
    baseSafety: 15,
    baseHappiness: 8,
    incomeBonus: 8,
    spriteKey: 'building_transit_stop',
    spritePath: 'assets/sprites/transit_stop.png',
    baseWidthPx: 320,
    summary: 'A sheltered bus & bike pavilion that brings steady foot traffic and makes streets walkable for all ages.',
    proximityRule: '+6 Safety & +4 Trust when next to Roads, Offices, or Homes.',
    realWorldNote: 'Urban planner Jane Jacobs called steady sidewalk walkers "eyes on the street"—active transit stops make blocks feel safer.',
  },
  community_center: {
    id: 'community_center',
    name: 'Community Center',
    shortName: 'Comm. Center',
    placeCategory: 'Third Place',
    cost: 160,
    baseTrust: 16,
    baseSafety: 9,
    baseHappiness: 15,
    incomeBonus: 10,
    spriteKey: 'building_community_center',
    spritePath: 'assets/sprites/community_center.png',
    baseWidthPx: 320,
    summary: 'After-school art, town halls, and neighborhood potlucks that build lasting civic trust.',
    proximityRule: '+7 Trust & +6 Happiness for each adjacent Home or other Third Place.',
    realWorldNote: 'Shared community centers build "social capital"—the trust and teamwork neighbors rely on during both celebrations and emergencies.',
  },
  night_market: {
    id: 'night_market',
    name: 'Night Market & Cafe',
    shortName: 'Night Market',
    placeCategory: 'Third Place',
    cost: 140,
    baseTrust: 11,
    baseSafety: 13,
    baseHappiness: 13,
    incomeBonus: 22,
    spriteKey: 'building_night_market',
    spritePath: 'assets/sprites/night_market.png',
    baseWidthPx: 318,
    summary: 'String-lit food stalls and patio tables that keep plazas warm, lively, and economically vibrant after sunset.',
    proximityRule: '+6 Safety & +5 Trust for each adjacent Office or Third Place, plus +$22 block income!',
    realWorldNote: 'Evening markets and sidewalk cafes support local small businesses while lighting up plazas so families feel safe walking at night.',
  },
};

export const CONCEPT_CARDS: Record<string, ConceptCard> = {
  intro_places: {
    id: 'intro_places',
    tag: 'Welcome • Urban Sociology 101',
    title: 'First, Second & Third Places',
    body:
      'Right now, this neighborhood only has First Places (private Homes) and Second Places (Work/Offices). Without shared public spaces, neighbors stay strangers and streets feel gray.',
    tip:
      'Your first mission: place 1 Public Library and 1 Shaded Park on empty lots near Homes or Offices to spark Civic Trust!',
    buttonLabel: 'Start Building',
  },
  tutorial_complete: {
    id: 'tutorial_complete',
    tag: 'Tutorial Complete!',
    title: 'The Block Is Coming Alive!',
    body:
      'Awesome work! Your Library and Shaded Park already brought warm color and walkers back to the sidewalks. You have now unlocked the full toolkit: Transit Stops, Community Centers, and Night Markets!',
    tip:
      'Neighborhood Goal: Reach 80% Civic Trust and 80% Foot-Traffic Safety to earn the Thriving Community Charter. Watch Happiness—if it drops below 35%, residents may protest!',
    buttonLabel: 'Keep Revitalizing',
  },
  proximity_bonus: {
    id: 'proximity_bonus',
    tag: 'Concept • Mixed-Use Proximity',
    title: 'Walkable Neighbors Multiply Trust!',
    body:
      'When a Third Place sits right next to Homes or Offices, people can walk there in minutes instead of driving across town. That easy access creates a Proximity Bonus!',
    tip:
      'Real-World Link: City planners call this "mixed-use design"—putting parks, libraries, and cafes within a short walk of daily life.',
    buttonLabel: 'Nice!',
  },
  transit_stop: {
    id: 'transit_stop',
    tag: 'New Third Place • Walkability',
    title: 'Transit Stop & "Eyes on the Street"',
    body:
      'A sheltered Transit Stop with bike racks and benches invites people of all ages to walk the block. Busy sidewalks naturally deter crime and boost Foot-Traffic Safety.',
    tip:
      'Placement Tip: Place Transit Stops next to Roads, Offices, or Homes for the biggest Safety boost!',
    buttonLabel: 'Got It',
  },
  community_center: {
    id: 'community_center',
    tag: 'New Third Place • Social Capital',
    title: 'Community Center & Civic Belonging',
    body:
      'Community Centers host youth clubs, workshops, and town meetings. They build "social capital"—the everyday trust that helps a neighborhood solve problems together.',
    tip:
      'Placement Tip: Cluster a Community Center near Homes or other Third Places to create a thriving civic hub!',
    buttonLabel: 'Got It',
  },
  night_market: {
    id: 'night_market',
    tag: 'New Third Place • Evening Vitality',
    title: 'Night Market & Local Economy',
    body:
      'Warm string lights, affordable food stalls, and outdoor seating keep plazas lively after offices close—raising both Safety and periodic Community Funding (+$22)!',
    tip:
      'Placement Tip: Put Night Markets near Offices or Parks to turn quiet evening blocks into bustling plazas.',
    buttonLabel: 'Got It',
  },
  protest_triggered: {
    id: 'protest_triggered',
    tag: 'Neighborhood Alert • Civic Voice',
    isAlert: true,
    title: 'Resident Protest on the Avenue!',
    body:
      'Neighborhood Happiness dropped below 35%! Frustrated residents are gathering on the street with signs, slowing pedestrian traffic and reducing community income until their needs are heard.',
    tip:
      'How to Resolve: Listen to the community! Place a Shaded Park, Public Library, or Community Center to raise Happiness above 45% and peacefully resolve the protest.',
    buttonLabel: 'Address Concerns',
  },
  protest_resolved: {
    id: 'protest_resolved',
    tag: 'Civic Breakthrough!',
    title: 'Residents Heard — Protest Resolved!',
    body:
      'By investing in welcoming public spaces, you showed residents their voices matter. The roadblock has cleared, walkers are smiling, and Civic Trust jumped +5%!',
    tip:
      'Real-World Link: In healthy democracies, civic feedback helps cities discover where parks, transit, and libraries are needed most.',
    buttonLabel: 'Celebrate!',
  },
  charter_won: {
    id: 'charter_won',
    tag: 'Milestone Achieved!',
    title: 'Thriving Community Charter Earned!',
    body:
      'Congratulations, Urban Sociologist! Your neighborhood reached 80% Civic Trust and 80% Foot-Traffic Safety. Warm sunlit plazas, lively sidewalks, and welcoming Third Places have transformed the block.',
    tip:
      'You can keep designing your dream neighborhood in Sandbox Mode, or start a fresh block anytime!',
    buttonLabel: 'Keep Designing',
  },
};

export interface GlossaryEntry {
  term: string;
  definition: string;
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {
    term: 'First Place (Home)',
    definition: 'Your private living space where you rest with family or roommates.',
  },
  {
    term: 'Second Place (Work / School)',
    definition: 'Offices and workplaces where people spend productive hours.',
  },
  {
    term: 'Third Place (Community Spaces)',
    definition: 'Welcoming, low-cost public hangouts—like libraries, parks, cafes, and plazas—where neighbors meet as equals.',
  },
  {
    term: 'Civic Trust',
    definition: 'How much neighbors feel they can rely on each other and their community. Low trust makes streets feel gray and isolated.',
  },
  {
    term: 'Foot-Traffic Safety ("Eyes on the Street")',
    definition: 'When sidewalks are busy with walkers, commuters, and shoppers, streets naturally feel safer and friendlier.',
  },
  {
    term: 'Mixed-Use Proximity',
    definition: 'Placing Third Places right next to Homes and Offices so everyone can walk there easily—earning bonus Trust & Safety!',
  },
];

/**
 * 8x8 Starter Neighborhood Map:
 * 'R' = Road/Sidewalk
 * 'H' = Home (First Place)
 * 'O' = Office (Second Place)
 * '.' = Empty Buildable Lot
 */
export const STARTER_GRID_MAP: string[] = [
  '..H.R..O',
  '.H..R.O.',
  '....R...',
  'RRRRRRRR',
  '...R....',
  '.H.R..O.',
  '..HR....',
  '...R....',
];
