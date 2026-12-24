import { ConceptExplanation, ConceptId, ItemDef, LevelDef, RingIndex, SchemaDef, SchemaId } from './types';

export const RING_INFO: Record<
  RingIndex,
  {
    name: string;
    shortName: string;
    fill: string;
    stroke: string;
    labelColor: string;
    desc: string;
  }
> = {
  1: {
    name: 'Core Prototype',
    shortName: 'CORE',
    fill: 'rgba(255, 118, 77, 0.22)',
    stroke: '#E85D3B',
    labelColor: '#B8391B',
    desc: 'Classic, first-thing-you-think-of example',
  },
  2: {
    name: 'Typical Member',
    shortName: 'TYPICAL',
    fill: 'rgba(246, 178, 52, 0.18)',
    stroke: '#DE9216',
    labelColor: '#9C6208',
    desc: 'Clearly belongs, with a few differences',
  },
  3: {
    name: 'Unusual Member',
    shortName: 'UNUSUAL',
    fill: 'rgba(43, 179, 163, 0.16)',
    stroke: '#219A8C',
    labelColor: '#126E63',
    desc: 'Still in the group, but missing classic traits',
  },
  4: {
    name: 'Fuzzy Edge',
    shortName: 'FUZZY EDGE',
    fill: 'rgba(107, 92, 231, 0.14)',
    stroke: '#6B5CE7',
    labelColor: '#4838B8',
    desc: 'Debatable boundary case or near-miss!',
  },
};

export const SCHEMAS: Record<SchemaId, SchemaDef> = {
  everyday: {
    id: 'everyday',
    label: 'Everyday Mind Lens',
    shortLabel: 'Everyday',
    badgeIcon: '🧭',
    accentColor: '#E85D3B',
    description: 'How people naturally picture this category in daily life.',
    ruleSummary: 'Center = classic everyday image; Outer = rare or debatable.',
  },
  botanical: {
    id: 'botanical',
    label: 'Botanical Lens',
    shortLabel: 'Botanical',
    badgeIcon: '🌿',
    accentColor: '#1E9B78',
    description: 'Plant-science rule: grows from a flower and holds seeds.',
    ruleSummary: 'Science rule: Has seeds from a flower? It moves toward the Center!',
  },
  culinary: {
    id: 'culinary',
    label: 'Culinary Lens',
    shortLabel: 'Culinary',
    badgeIcon: '🍳',
    accentColor: '#D95A3A',
    description: 'Kitchen rule: sweet & juicy snacks vs. savory cooking veggies.',
    ruleSummary: 'Kitchen rule: Sweet fruit snacks at Center; savory veggies at Fuzzy Edge!',
  },
  classic_sandwich: {
    id: 'classic_sandwich',
    label: 'Classic Lunchbox Lens',
    shortLabel: 'Classic',
    badgeIcon: '🥪',
    accentColor: '#D97B1E',
    description: 'Traditional rule: two separate slices of bread with filling.',
    ruleSummary: 'Classic rule: Two flat bread slices = Core; folded buns/wraps = Fuzzy Edge!',
  },
  structural_sandwich: {
    id: 'structural_sandwich',
    label: 'Structural Food Lens',
    shortLabel: 'Structural',
    badgeIcon: '📐',
    accentColor: '#6B5CE7',
    description: 'Shape rule: any savory filling cradled by bread or dough.',
    ruleSummary: 'Structure rule: Bread/bun holding filling = closer to Center!',
  },
};

export const CONCEPTS: Record<ConceptId, ConceptExplanation> = {
  prototype: {
    id: 'prototype',
    badge: 'CONCEPT 1 • COGNITIVE SEMANTICS',
    title: 'Welcome, Semantics Cartographer!',
    term: 'Prototype',
    definition:
      'A Prototype is the most classic, "first-thing-that-pops-into-your-head" example of a category.',
    example:
      'When someone says "Bird", most people picture a Robin before a Penguin—so Robin sits right on the Center Bullseye!',
    realWorldConnection:
      'Understanding prototypes explains why dictionaries feel stiff while human brains sort new things effortlessly.',
    buttonLabel: 'Let’s Map Robin!',
  },
  fuzzy_boundary: {
    id: 'fuzzy_boundary',
    badge: 'CONCEPT 2 • EDGE CASES',
    title: 'Meet the Fuzzy Boundary!',
    term: 'Fuzzy Boundary',
    definition:
      'A Fuzzy Boundary is the blurry outer rim of a category where items share some traits, causing friendly debates.',
    example:
      'A Bat has wings and flies at night like a bird, even though it is a mammal—so it lands on Ring 4 (Fuzzy Edge)!',
    realWorldConnection:
      'Scientists, chefs, and even judges argue over fuzzy boundaries when writing laws or organizing libraries.',
    buttonLabel: 'Plot the Edge Case!',
  },
  field_guide: {
    id: 'field_guide',
    badge: 'TOOL UNLOCKED • REFERENCE',
    title: 'Prototype Field Guide Unlocked!',
    term: 'Category Traits',
    definition:
      'Instead of one strict yes/no rule, categories work like a bundle of family traits. The more classic traits an item has, the closer to the center it sits.',
    example:
      'Open the Field Guide anytime to inspect an item’s traits and review vocabulary terms.',
    realWorldConnection:
      'Designers and researchers use field guides and taxonomy cards to keep complex information clear.',
    buttonLabel: 'Start Furniture Map!',
  },
  mapping_log: {
    id: 'mapping_log',
    badge: 'TOOL UNLOCKED • ANALYTICS',
    title: 'Accuracy & Mapping Log Unlocked!',
    term: 'Semantic Mapping',
    definition:
      'Your Mapping Log tracks every item you plot, your bullseye accuracy, and the reasoning behind each ring.',
    example:
      'Does an Elevator count as a Vehicle? Check your Mapping Log after plotting to review tricky cases!',
    realWorldConnection:
      'Data scientists and linguists log classification decisions to spot patterns and improve AI search engines.',
    buttonLabel: 'Start Vehicle Map!',
  },
  schema: {
    id: 'schema',
    badge: 'CONCEPT 3 • SHIFTING LENSES',
    title: 'Botanical vs. Culinary Schemas!',
    term: 'Schema',
    definition:
      'A Schema is the mental rulebook or lens you use to organize information. Switch the lens, and the exact same item changes rings!',
    example:
      'A Tomato is a Core Fruit under the Botanical (science) lens because it has seeds—but a Fuzzy Edge under the Culinary (kitchen) lens because we put it in savory pasta sauce!',
    realWorldConnection:
      'Use the Schema Switcher tool to flip lenses and see how scientists and chefs classify the same foods differently.',
    buttonLabel: 'Try the Schema Switcher!',
  },
  schema_clash: {
    id: 'schema_clash',
    badge: 'CONCEPT 4 • RAPID ADAPTATION',
    title: 'Schema-Clash Event Incoming!',
    term: 'Schema-Clash',
    definition:
      'A Schema-Clash happens when the active rulebook suddenly swaps mid-task—testing how fast your brain can switch perspectives!',
    example:
      'Is a Hot Dog a Sandwich? Under the Classic Lunchbox lens it’s a Fuzzy Edge—under the Structural Bread+Filling lens it leaps inward! Watch the top banner for 2x Bonus Stars.',
    realWorldConnection:
      'Switching mental lenses quickly is a real-world superpower called cognitive flexibility!',
    buttonLabel: 'Bring on the Clash!',
  },
};

export const ITEMS: Record<string, ItemDef> = {
  // === BIRDS / CREATURES ===
  robin: {
    id: 'robin',
    name: 'Robin',
    icon: 'robin',
    category: 'Bird',
    hint: 'Small, feathered, sings, builds nests, and flies everywhere.',
    traits: ['Flies well', 'Feathers & beak', 'Sings', 'Builds tree nests'],
    targets: { everyday: 1 },
    explanations: {
      everyday: 'Bullseye! Robins have every classic "Bird" trait, making them the textbook prototype.',
    },
  },
  sparrow: {
    id: 'sparrow',
    name: 'Sparrow',
    icon: 'sparrow',
    category: 'Bird',
    hint: 'Tiny everyday songbird perched on branches and sidewalks.',
    traits: ['Flies well', 'Small & nimble', 'Chirps', 'Feathered'],
    targets: { everyday: 1 },
    explanations: {
      everyday: 'Spot on! Like the robin, a sparrow sits right in the Core Prototype ring of Bird.',
    },
  },
  eagle: {
    id: 'eagle',
    name: 'Eagle',
    icon: 'eagle',
    category: 'Bird',
    hint: 'Huge soaring bird of prey—definitely a bird, just bigger and fiercer.',
    traits: ['Soars high', 'Large wingspan', 'Sharp talons', 'Feathered'],
    targets: { everyday: 2 },
    explanations: {
      everyday: 'Eagles are typical birds, sitting just outside the small songbird core.',
    },
  },
  duck: {
    id: 'duck',
    name: 'Duck',
    icon: 'duck',
    category: 'Bird',
    hint: 'Flies and has feathers, but spends lots of time swimming with webbed feet.',
    traits: ['Swims & flies', 'Webbed feet', 'Flat bill', 'Waterfowl'],
    targets: { everyday: 2 },
    explanations: {
      everyday: 'Ducks are clearly birds, though swimming and webbed feet put them in Ring 2 (Typical).',
    },
  },
  ostrich: {
    id: 'ostrich',
    name: 'Ostrich',
    icon: 'ostrich',
    category: 'Bird',
    hint: 'Giant runner with feathers, but way too heavy to fly!',
    traits: ['Cannot fly', 'Runs fast', 'Huge eggs', 'Feathered'],
    targets: { everyday: 3 },
    explanations: {
      everyday: 'Ostriches are real birds, but being giant and flightless puts them in Ring 3 (Unusual).',
    },
  },
  penguin: {
    id: 'penguin',
    name: 'Penguin',
    icon: 'penguin',
    category: 'Bird',
    hint: 'Waddles on ice and swims like a fish—wings act like flippers!',
    traits: ['Cannot fly', 'Expert swimmer', 'Tuxedo feathers', 'Lays eggs'],
    targets: { everyday: 3 },
    explanations: {
      everyday: 'Penguins are birds, yet swimming instead of flying makes them an Unusual Member (Ring 3).',
    },
  },
  bat: {
    id: 'bat',
    name: 'Bat',
    icon: 'bat',
    category: 'Bird',
    hint: 'Flies through the night sky with wings—wait, it has fur, not feathers!',
    traits: ['Flies at night', 'Leathery wings', 'Mammal (fur)', 'No beak'],
    targets: { everyday: 4 },
    explanations: {
      everyday: 'Classic Fuzzy Edge! Bats fly like birds, which tricks our brains—but they are mammals.',
    },
  },

  // === FURNITURE ===
  chair: {
    id: 'chair',
    name: 'Wooden Chair',
    icon: 'chair',
    category: 'Furniture',
    hint: 'Four legs, a backrest, and a seat—found in almost every room.',
    traits: ['For sitting', '4 legs & backrest', 'Indoor staple', 'Solid frame'],
    targets: { everyday: 1 },
    explanations: {
      everyday: 'Wooden Chair is the #1 prototype people picture when they hear "Furniture"!',
    },
  },
  sofa: {
    id: 'sofa',
    name: 'Sofa',
    icon: 'sofa',
    category: 'Furniture',
    hint: 'Big cozy centerpiece of the living room.',
    traits: ['Cushioned seating', 'Living room anchor', 'Heavy & sturdy'],
    targets: { everyday: 1 },
    explanations: {
      everyday: 'Sofas are Core Prototypes of home furniture—large, cushioned, and built for gathering.',
    },
  },
  table: {
    id: 'table',
    name: 'Dining Table',
    icon: 'table',
    category: 'Furniture',
    hint: 'Flat wooden surface on four legs for meals and homework.',
    traits: ['Flat surface', 'Four legs', 'Daily use', 'Wood frame'],
    targets: { everyday: 2 },
    explanations: {
      everyday: 'Dining Tables are classic Typical Furniture—right next to chairs and sofas.',
    },
  },
  stool: {
    id: 'stool',
    name: 'Bar Stool',
    icon: 'stool',
    category: 'Furniture',
    hint: 'A tall seat with no backrest or armrests.',
    traits: ['Seat only', 'No backrest', 'Tall legs'],
    targets: { everyday: 2 },
    explanations: {
      everyday: 'A Bar Stool is clearly furniture (Typical), just simpler than a full chair.',
    },
  },
  beanbag: {
    id: 'beanbag',
    name: 'Beanbag',
    icon: 'beanbag',
    category: 'Furniture',
    hint: 'Squishy fabric sack you sink into—no legs or wooden frame!',
    traits: ['No legs', 'Soft & shapeless', 'Casual seating'],
    targets: { everyday: 3 },
    explanations: {
      everyday: 'Beanbags let you sit, but lacking legs or a rigid frame makes them Unusual Furniture.',
    },
  },
  cushion: {
    id: 'cushion',
    name: 'Floor Cushion',
    icon: 'cushion',
    category: 'Furniture',
    hint: 'Is a thick pillow on the rug really furniture, or just bedding?',
    traits: ['Soft pillow', 'Sits on floor', 'Borderline decor'],
    targets: { everyday: 4 },
    explanations: {
      everyday: 'Floor Cushions sit right on the Fuzzy Edge between furniture and soft decor!',
    },
  },
  lamp: {
    id: 'lamp',
    name: 'Desk Lamp',
    icon: 'lamp',
    category: 'Furniture',
    hint: 'Plugs into the wall to give light—furniture or electrical appliance?',
    traits: ['Needs electricity', 'Gives light', 'Sits on a desk'],
    targets: { everyday: 4 },
    explanations: {
      everyday: 'Desk Lamps live on the Fuzzy Edge—some stores call them furniture, others call them lighting!',
    },
  },

  // === VEHICLES ===
  car: {
    id: 'car',
    name: 'Car',
    icon: 'car',
    category: 'Vehicle',
    hint: 'Four wheels, steering wheel, engine, and drives on roads.',
    traits: ['4 wheels', 'Engine powered', 'Carries passengers', 'Road travel'],
    targets: { everyday: 1 },
    explanations: {
      everyday: 'Car is the Core Prototype of Vehicle—almost everyone pictures a car first!',
    },
  },
  bus: {
    id: 'bus',
    name: 'School Bus',
    icon: 'bus',
    category: 'Vehicle',
    hint: 'Big yellow road vehicle carrying lots of passengers.',
    traits: ['Wheels & engine', 'Public transit', 'Drives on roads'],
    targets: { everyday: 1 },
    explanations: {
      everyday: 'Buses share almost every core vehicle trait—engine, wheels, steering, and roads.',
    },
  },
  bicycle: {
    id: 'bicycle',
    name: 'Bicycle',
    icon: 'bicycle',
    category: 'Vehicle',
    hint: 'Two wheels and handlebars, powered by your own pedals!',
    traits: ['2 wheels', 'Human-powered', 'Road/path travel'],
    targets: { everyday: 2 },
    explanations: {
      everyday: 'Bicycles are Typical Vehicles—no engine, yet clearly built for wheeled transportation.',
    },
  },
  airplane: {
    id: 'airplane',
    name: 'Airplane',
    icon: 'airplane',
    category: 'Vehicle',
    hint: 'Carries travelers across continents through the sky.',
    traits: ['Flies in air', 'Jet engines', 'Long-distance travel'],
    targets: { everyday: 2 },
    explanations: {
      everyday: 'Airplanes are Typical Vehicles—different medium (sky), same core travel purpose.',
    },
  },
  skateboard: {
    id: 'skateboard',
    name: 'Skateboard',
    icon: 'skateboard',
    category: 'Vehicle',
    hint: 'A wooden deck with four tiny wheels—toy, sports gear, or vehicle?',
    traits: ['4 small wheels', 'Foot-pushed', 'Sport & short trips'],
    targets: { everyday: 3 },
    explanations: {
      everyday: 'Skateboards move you along sidewalks, placing them in Unusual Vehicle (Ring 3).',
    },
  },
  submarine: {
    id: 'submarine',
    name: 'Submarine',
    icon: 'submarine',
    category: 'Vehicle',
    hint: 'Dives deep beneath the ocean waves with a crew inside.',
    traits: ['Underwater craft', 'No wheels', 'Specialized crew'],
    targets: { everyday: 3 },
    explanations: {
      everyday: 'Submarines are real vehicles, but diving underwater makes them an Unusual Member.',
    },
  },
  elevator: {
    id: 'elevator',
    name: 'Elevator',
    icon: 'elevator',
    category: 'Vehicle',
    hint: 'Carries people up and down inside a building—no wheels, no steering!',
    traits: ['Moves vertically', 'Inside buildings', 'No steering wheel'],
    targets: { everyday: 4 },
    explanations: {
      everyday: 'Classic Fuzzy Edge! Elevators transport people every day, yet rarely feel like a "vehicle".',
    },
  },

  // === FRUIT: BOTANICAL vs CULINARY ===
  apple: {
    id: 'apple',
    name: 'Apple',
    icon: 'apple',
    category: 'Fruit',
    hint: 'Sweet, crisp, grows on trees, and has seeds in its core.',
    traits: ['Sweet & crisp', 'Seeds inside', 'Grows from blossom'],
    targets: { botanical: 1, culinary: 1 },
    explanations: {
      botanical: 'Apple is a Core Fruit in botany—it develops directly from an apple blossom with seeds.',
      culinary: 'Apple is also a Core Fruit in the kitchen—sweet, juicy, and great in pies!',
    },
  },
  banana: {
    id: 'banana',
    name: 'Banana',
    icon: 'banana',
    category: 'Fruit',
    hint: 'Sweet yellow snack; botanists actually call it a berry!',
    traits: ['Sweet snack', 'Peelable skin', 'Botanical berry'],
    targets: { botanical: 2, culinary: 1 },
    explanations: {
      botanical: 'In botany, bananas are Typical fruits (technically berries with tiny soft seeds!).',
      culinary: 'In the kitchen, bananas are a Core Fruit prototype—sweet and loved in smoothies.',
    },
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    icon: 'strawberry',
    category: 'Fruit',
    hint: 'Sweet red dessert favorite—but its seeds are on the OUTSIDE!',
    traits: ['Sweet & juicy', 'Seeds on outside', 'Aggregate accessory fruit'],
    targets: { botanical: 3, culinary: 1 },
    explanations: {
      botanical: 'Plot twist! Botanically, strawberries are Unusual accessory fruits—the tiny dots are the real fruits!',
      culinary: 'In the Culinary lens, strawberries are a Core Fruit—sweet, bright, and classic in desserts!',
    },
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    icon: 'tomato',
    category: 'Fruit',
    hint: 'Grows from a flower full of seeds—yet we slice it for pizza and salsa!',
    traits: ['Grows from flower', 'Packed with seeds', 'Savory flavor'],
    targets: { botanical: 1, culinary: 4 },
    explanations: {
      botanical: 'Under the Botanical lens, Tomato is a Core Fruit (a true berry grown from a flower)!',
      culinary: 'Under the Culinary lens, Tomato jumps to Fuzzy Edge—chefs treat it as a savory vegetable!',
    },
  },
  avocado: {
    id: 'avocado',
    name: 'Avocado',
    icon: 'avocado',
    category: 'Fruit',
    hint: 'Creamy green guacamole star with one giant pit inside.',
    traits: ['One big seed', 'Creamy & savory', 'Single-seeded berry'],
    targets: { botanical: 2, culinary: 3 },
    explanations: {
      botanical: 'Botanically, an Avocado is a Typical fruit—specifically a large single-seeded berry!',
      culinary: 'In the kitchen, its creamy savory taste makes Avocado an Unusual fruit (Ring 3).',
    },
  },
  cucumber: {
    id: 'cucumber',
    name: 'Cucumber',
    icon: 'cucumber',
    category: 'Fruit',
    hint: 'Crunchy green salad staple—look inside and you’ll see rows of seeds!',
    traits: ['Rows of seeds', 'Grows from flower', 'Crisp salad veggie'],
    targets: { botanical: 2, culinary: 4 },
    explanations: {
      botanical: 'Botanically, Cucumber is a Typical fruit (same melon family as watermelon)!',
      culinary: 'In the Culinary lens, Cucumber sits on the Fuzzy Edge—almost everyone cooks it as a vegetable.',
    },
  },
  peanut: {
    id: 'peanut',
    name: 'Peanut',
    icon: 'peanut',
    category: 'Fruit',
    hint: 'Crunchy snack pod that grows underground—a legume, not a sweet fruit!',
    traits: ['Dry seed pod', 'Grows underground', 'Savory/salty snack'],
    targets: { botanical: 3, culinary: 4 },
    explanations: {
      botanical: 'Botanically, a peanut shell is an Unusual dry fruit (a legume pod) holding seeds!',
      culinary: 'In the kitchen, peanuts are on the Fuzzy Edge of fruit—we treat them as savory nuts!',
    },
  },

  // === SANDWICHES & SCHEMA CLASH ===
  club_sandwich: {
    id: 'club_sandwich',
    name: 'Club Sandwich',
    icon: 'club_sandwich',
    category: 'Sandwich',
    hint: 'Toasted bread slices stacked with lettuce, tomato, and filling.',
    traits: ['Two bread slices', 'Layered filling', 'Handheld lunch'],
    targets: { classic_sandwich: 1, structural_sandwich: 1 },
    explanations: {
      classic_sandwich: 'Bullseye! Stacked slices of bread with filling is the Core Prototype of Sandwich.',
      structural_sandwich: 'Core Prototype in both lenses—classic layered bread holding a savory filling!',
    },
  },
  burger: {
    id: 'burger',
    name: 'Burger',
    icon: 'burger',
    category: 'Sandwich',
    hint: 'A hot patty tucked between a top bun and a bottom bun.',
    traits: ['Top & bottom bun', 'Hot savory patty', 'Handheld'],
    targets: { classic_sandwich: 2, structural_sandwich: 1 },
    explanations: {
      classic_sandwich: 'A Burger uses a round bun instead of sliced loaf bread, putting it in Typical (Ring 2).',
      structural_sandwich: 'Structurally, two pieces of bread around a filling = Core Prototype (Ring 1)!',
    },
  },
  hotdog: {
    id: 'hotdog',
    name: 'Hot Dog',
    icon: 'hotdog',
    category: 'Sandwich',
    hint: 'The internet’s favorite debate: a frankfurter inside ONE hinged bun!',
    traits: ['Single hinged bun', 'Open top', 'Handheld meat'],
    targets: { classic_sandwich: 4, structural_sandwich: 2 },
    explanations: {
      classic_sandwich: 'Classic Lunchbox Lens: One hinged bun puts Hot Dog right on the Fuzzy Edge (Ring 4)!',
      structural_sandwich: 'Structural Lens: Bread cradling a savory filling moves Hot Dog inward to Typical (Ring 2)!',
    },
  },
  taco: {
    id: 'taco',
    name: 'Taco',
    icon: 'taco',
    category: 'Sandwich',
    hint: 'A folded corn or flour tortilla cradling crunchy toppings.',
    traits: ['Folded tortilla', 'U-shaped shell', 'Savory filling'],
    targets: { classic_sandwich: 4, structural_sandwich: 3 },
    explanations: {
      classic_sandwich: 'Under Classic rules, a folded tortilla is firmly on the Fuzzy Edge (Ring 4).',
      structural_sandwich: 'Under Structural rules, a folded wrap around filling sits at Unusual (Ring 3).',
    },
  },
  burrito: {
    id: 'burrito',
    name: 'Burrito',
    icon: 'burrito',
    category: 'Sandwich',
    hint: 'Filling completely rolled and sealed inside a warm tortilla.',
    traits: ['Fully wrapped', 'Tortilla exterior', 'Handheld meal'],
    targets: { classic_sandwich: 4, structural_sandwich: 3 },
    explanations: {
      classic_sandwich: 'Classic rules put sealed wraps on the Fuzzy Edge—not two slices of bread!',
      structural_sandwich: 'Structurally, dough completely enclosing filling makes it an Unusual cousin (Ring 3).',
    },
  },
  pizza: {
    id: 'pizza',
    name: 'Pizza Slice',
    icon: 'pizza',
    category: 'Sandwich',
    hint: 'Crust only on the bottom, toppings open on top—unless you fold it!',
    traits: ['Flat dough base', 'Open-faced', 'Baked cheese'],
    targets: { classic_sandwich: 4, structural_sandwich: 4 },
    explanations: {
      classic_sandwich: 'Open-faced crust with melted toppings stays on the Fuzzy Edge (Ring 4)!',
      structural_sandwich: 'Even structurally, toppings sit only on one side—so Pizza stays on the Fuzzy Edge!',
    },
  },
};

export const LEVELS: LevelDef[] = [
  {
    id: 'birds',
    number: 1,
    title: 'Map 1: What Makes a Bird?',
    categoryLabel: 'Category: BIRD',
    centerLabel: 'BIRD',
    subtitle: 'Drag each creature onto the ring that matches how "bird-like" it feels.',
    defaultSchema: 'everyday',
    availableSchemas: ['everyday'],
    items: ['robin', 'penguin', 'bat', 'sparrow', 'eagle', 'duck', 'ostrich'],
    hasTutorial: true,
    introConcept: 'prototype',
  },
  {
    id: 'furniture',
    number: 2,
    title: 'Map 2: Everyday Furniture',
    categoryLabel: 'Category: FURNITURE',
    centerLabel: 'FURNITURE',
    subtitle: 'From wooden chairs to squishy beanbags—map the furniture spectrum.',
    defaultSchema: 'everyday',
    availableSchemas: ['everyday'],
    items: ['chair', 'sofa', 'table', 'stool', 'beanbag', 'cushion', 'lamp'],
    unlocksTool: 'field_guide',
    introConcept: 'field_guide',
  },
  {
    id: 'vehicles',
    number: 3,
    title: 'Map 3: What Counts as a Vehicle?',
    categoryLabel: 'Category: VEHICLE',
    centerLabel: 'VEHICLE',
    subtitle: 'Test how wheels, engines, and direction shape our mental map of vehicles.',
    defaultSchema: 'everyday',
    availableSchemas: ['everyday'],
    items: ['car', 'bus', 'bicycle', 'airplane', 'skateboard', 'submarine', 'elevator'],
    unlocksTool: 'mapping_log',
    introConcept: 'mapping_log',
  },
  {
    id: 'food_schemas',
    number: 4,
    title: 'Map 4: Botanical vs. Culinary Fruit',
    categoryLabel: 'Category: FRUIT',
    centerLabel: 'FRUIT',
    subtitle: 'Use the Schema Switcher! Notice how Tomato & Cucumber move between lenses.',
    defaultSchema: 'botanical',
    availableSchemas: ['botanical', 'culinary'],
    items: ['apple', 'tomato', 'cucumber', 'strawberry', 'avocado', 'banana', 'peanut'],
    unlocksTool: 'schema_switcher',
    introConcept: 'schema',
  },
  {
    id: 'sandwich_clash',
    number: 5,
    title: 'Map 5: The Sandwich Schema-Clash!',
    categoryLabel: 'Category: SANDWICH',
    centerLabel: 'SANDWICH',
    subtitle: 'Is a Hot Dog a sandwich? Watch for Schema-Clash swaps for 2× Bonus Stars!',
    defaultSchema: 'classic_sandwich',
    availableSchemas: ['classic_sandwich', 'structural_sandwich'],
    items: ['club_sandwich', 'burger', 'hotdog', 'taco', 'burrito', 'pizza'],
    introConcept: 'schema_clash',
    enableSchemaClash: true,
    clashSchemas: ['classic_sandwich', 'structural_sandwich'],
  },
];

export const GLOSSARY_TERMS: Array<{ term: string; plain: string; example: string }> = [
  {
    term: 'Prototype',
    plain: 'The most classic, central example that pops into your head first.',
    example: 'Robin for Bird, Wooden Chair for Furniture, Car for Vehicle.',
  },
  {
    term: 'Fuzzy Boundary',
    plain: 'The blurry outer edge where an item shares some traits and sparks debate.',
    example: 'A Bat flies like a bird, and an Elevator moves people like a vehicle!',
  },
  {
    term: 'Schema',
    plain: 'The mental lens or rulebook you use to sort things in a given moment.',
    example: 'Botanical Schema (seeds from flowers) vs. Culinary Schema (sweet vs. savory).',
  },
  {
    term: 'Schema-Clash',
    plain: 'When two rulebooks collide or swap quickly, forcing your brain to re-sort.',
    example: 'Hot Dog jumps from Fuzzy Edge to Typical when switching from Classic to Structural!',
  },
];
