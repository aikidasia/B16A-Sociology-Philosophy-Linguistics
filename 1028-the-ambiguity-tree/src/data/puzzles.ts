import type { ConceptDefinition, PuzzleLevel } from '../types';

export const CONCEPTS: Record<string, ConceptDefinition> = {
  ambiguity: {
    id: 'ambiguity',
    term: 'Structural Ambiguity',
    tag: 'BIG IDEA',
    color: '#7C3AED',
    shortDef:
      'When the exact same sentence can mean two totally different things depending on how its words are grouped together!',
    kidExample:
      '"I saw the astronomer with the telescope" — Does "with the telescope" belong to SAW (my tool) or ASTRONOMER (their gear)?',
    realWorldTip:
      'Writers, journalists, and voice assistants watch out for structural ambiguity so readers and robots never misunderstand them.',
  },
  vp: {
    id: 'vp',
    term: 'Verb Phrase (VP)',
    tag: 'VP',
    color: '#0D9488',
    shortDef:
      'The ACTION part of a sentence! Attaching a branch to the Verb Phrase tells us HOW, WHERE, or WITH WHAT the action happened.',
    kidExample:
      'In "saw the astronomer [with the telescope]", hooking to VP means the telescope helped you DO the seeing.',
    realWorldTip:
      'When giving instructions or recipes, make sure action modifiers clearly describe the verb!',
  },
  np: {
    id: 'np',
    term: 'Noun Phrase (NP)',
    tag: 'NP',
    color: '#2563EB',
    shortDef:
      'A PERSON, PLACE, or THING plus its describing words! Attaching a branch to a Noun Phrase tells us WHICH person or thing we mean.',
    kidExample:
      'In "the astronomer [with the telescope]", hooking to NP describes which astronomer—the one holding a telescope!',
    realWorldTip:
      'In mysteries and news reports, attaching details to the right Noun Phrase makes sure everyone knows who did what.',
  },
  pp: {
    id: 'pp',
    term: 'Prepositional Phrase (PP)',
    tag: 'PP',
    color: '#D97706',
    shortDef:
      'A mini-phrase starting with a helper word like "with", "in", "on", or "from" that adds time, place, or tool details.',
    kidExample:
      '"in the red hat", "on the porch", and "from the balcony" are all Prepositional Phrases that can snap onto VP or NP!',
    realWorldTip:
      'Moving a Prepositional Phrase to the front of a sentence ("On the porch, she fed the dog") often removes confusion immediately.',
  },
  rc: {
    id: 'rc',
    term: 'Relative Clause (RC)',
    tag: 'RC',
    color: '#DB2777',
    shortDef:
      'A mini-sentence starting with "who", "which", or "that" tucked inside a Noun Phrase to give extra info about a noun.',
    kidExample:
      'In "the student [who won]", the Relative Clause "who won" lives inside the Noun Phrase—and another modifier can even attach inside it!',
    realWorldTip:
      'Recursion lets sentences nest phrases inside phrases like Russian dolls—that is how human language creates infinite new ideas!',
  },
};

export const PUZZLE_LEVELS: PuzzleLevel[] = [
  {
    id: 1,
    title: 'The Starry Telescope',
    sentence: 'I saw the astronomer with the telescope.',
    subjectNP: 'I',
    verb: 'saw',
    objectNP: 'the astronomer',
    modifierTag: 'PP',
    modifierText: 'with the telescope',
    goalOrder: ['VP', 'NP'],
    introConceptIds: ['ambiguity'],
    timerSeconds: 45,
    realWorldContext:
      'Science Journalism Tip: Clarify who used the instrument so readers picture the exact observation!',
    sticker: {
      id: 's1_telescope',
      name: 'Starry Telescope',
      subtitle: 'Untangled your first PP branch!',
      image: 'assets/stickers/s1_telescope.png',
    },
    meanings: {
      VP: {
        target: 'VP',
        promptTitle: 'Meaning 1: YOU have the telescope!',
        promptQuestion: 'Build the tree where YOU used the telescope to see the astronomer.',
        sceneImage: 'assets/scenes/l1_vp.png',
        sceneCaption: 'VP Branch: I used a brass telescope to spot the astronomer!',
        grammarExplanation:
          'Because "with the telescope" connects to the Verb Phrase (saw), it describes HOW you did the seeing.',
        clearRewrite: '"Using my telescope, I saw the astronomer."',
        hintText: 'Ask: HOW did I see? Actions live in the teal Verb Phrase (VP)!',
      },
      NP: {
        target: 'NP',
        promptTitle: 'Meaning 2: The ASTRONOMER has it!',
        promptQuestion: 'Now flip the tree so the ASTRONOMER is the one holding the telescope.',
        sceneImage: 'assets/scenes/l1_np.png',
        sceneCaption: 'NP Branch: I waved at the astronomer who was holding a telescope!',
        grammarExplanation:
          'Because "with the telescope" connects to the Noun Phrase (the astronomer), it describes WHICH astronomer you saw.',
        clearRewrite: '"I saw the astronomer who was carrying a telescope."',
        hintText: 'Ask: WHICH astronomer? People and things live in the blue Noun Phrase (NP)!',
      },
    },
  },
  {
    id: 2,
    title: 'The Red Hat Chase',
    sentence: 'The detective chased the suspect in the red hat.',
    subjectNP: 'The detective',
    verb: 'chased',
    objectNP: 'the suspect',
    modifierTag: 'PP',
    modifierText: 'in the red hat',
    goalOrder: ['NP', 'VP'],
    introConceptIds: ['pp'],
    timerSeconds: 45,
    realWorldContext:
      'Mystery Reporting Tip: Witness statements need crystal-clear syntax so the right person gets spotted!',
    sticker: {
      id: 's2_redhat',
      name: 'Sleuth Fedora',
      subtitle: 'Solved the Red Hat mystery!',
      image: 'assets/stickers/s2_redhat.png',
    },
    meanings: {
      NP: {
        target: 'NP',
        promptTitle: 'Meaning 1: The SUSPECT wears the red hat!',
        promptQuestion: 'Attach the branch so the SUSPECT is the one wearing the big red hat.',
        sceneImage: 'assets/scenes/l2_np.png',
        sceneCaption: 'NP Branch: The detective chased the suspect who was wearing a red hat!',
        grammarExplanation:
          'Attaching "in the red hat" to the Noun Phrase (the suspect) tells us which suspect was running away.',
        clearRewrite: '"The detective chased the suspect who wore a red hat."',
        hintText: 'If the hat describes the SUSPECT (a noun), snap it to the blue NP node!',
      },
      VP: {
        target: 'VP',
        promptTitle: 'Meaning 2: The DETECTIVE wears it!',
        promptQuestion: 'Now flip it so the DETECTIVE is wearing the red hat during the chase.',
        sceneImage: 'assets/scenes/l2_vp.png',
        sceneCaption: 'VP Branch: Wearing a big red hat, the detective chased the suspect!',
        grammarExplanation:
          'Attaching "in the red hat" to the Verb Phrase (chased) describes how the detective carried out the chase.',
        clearRewrite: '"Wearing a red hat, the detective chased the suspect."',
        hintText: 'To describe HOW the detective did the chasing, connect to the teal VP node!',
      },
    },
  },
  {
    id: 3,
    title: 'The Porch Puppy',
    sentence: 'She fed the dog on the porch.',
    subjectNP: 'She',
    verb: 'fed',
    objectNP: 'the dog',
    modifierTag: 'PP',
    modifierText: 'on the porch',
    goalOrder: ['VP', 'NP'],
    introConceptIds: [],
    timerSeconds: 45,
    realWorldContext:
      'Storybook Editing Tip: Location phrases can place the whole action OR just point out one character!',
    sticker: {
      id: 's3_puppy',
      name: 'Porch Puppy',
      subtitle: 'Mastered location phrases!',
      image: 'assets/stickers/s3_puppy.png',
    },
    meanings: {
      VP: {
        target: 'VP',
        promptTitle: 'Meaning 1: BOTH are on the porch!',
        promptQuestion: 'Build the tree where the whole feeding action happens ON the porch.',
        sceneImage: 'assets/scenes/l3_vp.png',
        sceneCaption: 'VP Branch: Both of them are on the porch while she feeds the puppy!',
        grammarExplanation:
          'Connecting "on the porch" to the Verb Phrase (fed) sets the location of the entire feeding action.',
        clearRewrite: '"On the porch, she fed the dog."',
        hintText: 'WHERE did the feeding action happen? Attach to the teal VP node!',
      },
      NP: {
        target: 'NP',
        promptTitle: 'Meaning 2: Only the DOG is on the porch!',
        promptQuestion: 'Flip the tree so she tosses a treat from the yard to the dog ON the porch.',
        sceneImage: 'assets/scenes/l3_np.png',
        sceneCaption: 'NP Branch: From the lawn, she tossed a biscuit to the dog on the porch!',
        grammarExplanation:
          'Connecting "on the porch" to the Noun Phrase (the dog) identifies WHICH dog got fed—the one on the porch.',
        clearRewrite: '"She fed the dog that was sitting on the porch."',
        hintText: 'WHICH dog did she feed? Attach to the blue NP node ("the dog")!',
      },
    },
  },
  {
    id: 4,
    title: 'Sprinkle Surprise',
    sentence: 'The baker decorated the cake with sprinkles.',
    subjectNP: 'The baker',
    verb: 'decorated',
    objectNP: 'the cake',
    modifierTag: 'PP',
    modifierText: 'with sprinkles',
    goalOrder: ['VP', 'NP'],
    introConceptIds: [],
    timerSeconds: 45,
    realWorldContext:
      'Recipe Writing Tip: Chefs avoid ambiguity so nobody pours sprinkles when they meant to frost a sprinkle cake!',
    sticker: {
      id: 's4_cake',
      name: 'Sprinkle Cake',
      subtitle: 'Tool vs. Topping pro!',
      image: 'assets/stickers/s4_cake.png',
    },
    meanings: {
      VP: {
        target: 'VP',
        promptTitle: 'Meaning 1: Sprinkles are the TOOL!',
        promptQuestion: 'Build the tree where the baker USES sprinkles to decorate a plain cake.',
        sceneImage: 'assets/scenes/l4_vp.png',
        sceneCaption: 'VP Branch: The baker shakes a shower of rainbow sprinkles onto the cake!',
        grammarExplanation:
          'Attaching "with sprinkles" to the Verb Phrase (decorated) means sprinkles are the ingredient used for decorating.',
        clearRewrite: '"Using sprinkles, the baker decorated the cake."',
        hintText: 'WHAT did the baker use to decorate? Action tools hook to the teal VP node!',
      },
      NP: {
        target: 'NP',
        promptTitle: 'Meaning 2: The CAKE already has sprinkles!',
        promptQuestion: 'Flip the tree so the baker frosts the cake that ALREADY has sprinkles on it.',
        sceneImage: 'assets/scenes/l4_np.png',
        sceneCaption: 'NP Branch: The baker pipes frosting onto the sprinkle-covered cake!',
        grammarExplanation:
          'Attaching "with sprinkles" to the Noun Phrase (the cake) tells us WHICH cake got frosted.',
        clearRewrite: '"The baker decorated the cake that had sprinkles on it."',
        hintText: 'WHICH cake is the baker frosting? Hook it to the blue NP node ("the cake")!',
      },
    },
  },
  {
    id: 5,
    title: 'Balcony Birdwatching',
    sentence: 'We watched the birds from the balcony.',
    subjectNP: 'We',
    verb: 'watched',
    objectNP: 'the birds',
    modifierTag: 'PP',
    modifierText: 'from the balcony',
    goalOrder: ['NP', 'VP'],
    introConceptIds: [],
    timerSeconds: 45,
    realWorldContext:
      'Field Notes Tip: Naturalists separate where the observer stood from where the wildlife was spotted!',
    sticker: {
      id: 's5_birds',
      name: 'Bluebird Spotter',
      subtitle: 'Eagle-eyed syntactician!',
      image: 'assets/stickers/s5_birds.png',
    },
    meanings: {
      NP: {
        target: 'NP',
        promptTitle: 'Meaning 1: Birds FROM the balcony!',
        promptQuestion: 'Build the tree where the birds are perched on the balcony while we look up!',
        sceneImage: 'assets/scenes/l5_np.png',
        sceneCaption: 'NP Branch: Down on the lawn, we watched the birds perched on the balcony!',
        grammarExplanation:
          'Attaching "from the balcony" to the Noun Phrase (the birds) identifies which birds—the balcony birds!',
        clearRewrite: '"We watched the birds that were perched on the balcony."',
        hintText: 'WHICH birds are we watching? Snap the branch to the blue NP node!',
      },
      VP: {
        target: 'VP',
        promptTitle: 'Meaning 2: WE are on the balcony!',
        promptQuestion: 'Flip the tree so WE stand on the balcony watching birds in the sky.',
        sceneImage: 'assets/scenes/l5_vp.png',
        sceneCaption: 'VP Branch: From up on our cozy balcony, we watched birds soar in the sky!',
        grammarExplanation:
          'Attaching "from the balcony" to the Verb Phrase (watched) describes WHERE our watching took place.',
        clearRewrite: '"From the balcony, we watched the birds."',
        hintText: 'WHERE did our watching happen? Connect it to the teal VP node!',
      },
    },
  },
  {
    id: 6,
    title: 'The Winning Smile',
    sentence: 'The teacher praised the student who won with a smile.',
    subjectNP: 'The teacher',
    verb: 'praised',
    objectNP: 'the student',
    objectHasRC: true,
    objectRC: 'who won',
    modifierTag: 'RC',
    modifierText: 'with a smile',
    goalOrder: ['VP', 'NP'],
    introConceptIds: ['rc'],
    timerSeconds: 50,
    realWorldContext:
      'Editor-in-Chief Boss Level: Nested Relative Clauses ("who won") create recursive trees—great editors untangle them!',
    sticker: {
      id: 's6_owl',
      name: 'Golden Syntax Owl',
      subtitle: 'Mastered Relative Clauses & Recursion!',
      image: 'assets/stickers/s6_owl.png',
    },
    meanings: {
      VP: {
        target: 'VP',
        promptTitle: 'Meaning 1: The TEACHER is smiling!',
        promptQuestion: 'Attach "with a smile" so the TEACHER praises with a big cheerful grin.',
        sceneImage: 'assets/scenes/l6_vp.png',
        sceneCaption: 'VP Branch: With a huge smile, the teacher praised the winning student!',
        grammarExplanation:
          'Attaching "with a smile" high up on the main Verb Phrase (praised) describes HOW the teacher gave praise.',
        clearRewrite: '"With a smile, the teacher praised the student who won."',
        hintText: 'WHO is doing the praising? Hook "with a smile" to the main teal VP node!',
      },
      NP: {
        target: 'NP',
        promptTitle: 'Meaning 2: The STUDENT won with a smile!',
        promptQuestion: 'Flip the tree so "with a smile" tucks inside the Relative Clause ("who won")!',
        sceneImage: 'assets/scenes/l6_np.png',
        sceneCaption: 'NP/RC Branch: The serious teacher praised the student who won with a huge grin!',
        grammarExplanation:
          'Attaching "with a smile" inside the Noun Phrase\'s Relative Clause ("who won") means the STUDENT won with a smile!',
        clearRewrite: '"The teacher praised the student who had won with a big smile."',
        hintText: 'Tuck "with a smile" into the blue NP + RC branch ("the student who won")!',
      },
    },
  },
];
