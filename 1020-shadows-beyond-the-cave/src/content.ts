import type { ConceptEntry, PuzzleStep, TruthCheckpoint } from './types';

export const CONCEPTS: Record<string, ConceptEntry> = {
  perspective: {
    id: 'perspective',
    term: 'Perspective',
    tag: 'Core Concept • 1 of 5',
    explanation:
      'Perspective is the angle or point of view you look from. When you only see a 3D object from one fixed seat, you miss the rest of its shape.',
    realWorldExample:
      'Real-World Link: Two classmates can witness the same moment from different sides of a room and genuinely remember different details.',
  },
  projection: {
    id: 'projection',
    term: 'Projection (3D → 2D)',
    tag: 'Core Concept • 2 of 5',
    explanation:
      'Projection happens when a full 3D object is flattened into a 2D shadow on a wall. Flattening loses depth—so one object can cast completely different shadows!',
    realWorldExample:
      'Real-World Link: A short video clip or cropped photo is like a 2D shadow—it captures one slice, not the entire 3D story behind the camera.',
  },
  echo_chamber: {
    id: 'echo_chamber',
    term: 'Echo Chamber',
    tag: 'Core Concept • 3 of 5',
    explanation:
      'An echo chamber is like staring at the same cave wall every day: you only hear opinions and see angles that repeat what you already believe.',
    realWorldExample:
      'Real-World Link: Social media algorithms recommend posts similar to what you clicked before, hiding other viewpoints unless you deliberately step outside.',
  },
  sunlight_glare: {
    id: 'sunlight_glare',
    term: 'Stepping Into Sunlight',
    tag: 'Core Concept • 4 of 5',
    explanation:
      'In Plato\'s allegory, leaving the dark cave feels blinding at first. Learning a bigger truth can feel uncomfortable until your eyes adjust to the wider light.',
    realWorldExample:
      'Real-World Link: Discovering you had a misconception in science or history feels jarring at first—but adjusting to better evidence makes everything clearer.',
  },
  intellectual_humility: {
    id: 'intellectual_humility',
    term: 'Intellectual Humility',
    tag: 'Core Concept • 5 of 5',
    explanation:
      'Intellectual humility means remembering "I might only be seeing one shadow." It gives you the courage to ask questions, check sources, and update your view.',
    realWorldExample:
      'Real-World Link: Scientists, journalists, and great thinkers actively look for angles that could prove them wrong—because truth gets stronger under scrutiny.',
  },
};

export const PUZZLE_STEPS: PuzzleStep[] = [
  {
    id: 'cave_1a_circle',
    stage: 'cave',
    stageLabel: 'Stage 1 • The Cave (Tutorial 1/2)',
    title: 'The Two-Faced Column',
    objective: 'Rotate the 3D cylinder to cast a Circle shadow',
    modelPath: 'assets/models/puzzle_cylinder_prism.glb',
    targetEuler: [Math.PI / 2, 0, 0],
    startEuler: [0.35, 0.72, 0.2],
    glintPoints: [
      [0, 0.68, 0],
      [0, -0.68, 0],
      [0.64, 0, 0],
      [-0.64, 0, 0],
    ],
    scale: 1.05,
    matchThreshold: 0.88,
    introConceptId: 'perspective',
    tutorialText:
      'Drag anywhere (or use Arrow Keys / WASD) to rotate the 3D object. Follow the glowing golden glints to match the Circle outline on the cave wall!',
    solveMessage: 'Circle Matched! Now watch what happens from another angle...',
  },
  {
    id: 'cave_1b_rectangle',
    stage: 'cave',
    stageLabel: 'Stage 1 • The Cave (Tutorial 2/2)',
    title: 'Same Object, New Shadow',
    objective: 'Rotate the exact same cylinder to cast a Rectangle shadow',
    modelPath: 'assets/models/puzzle_cylinder_prism.glb',
    targetEuler: [0, 0, 0],
    startEuler: [Math.PI / 2, 0.15, 0.1],
    glintPoints: [
      [0, 0.68, 0],
      [0, -0.68, 0],
      [0.64, 0.52, 0],
      [-0.64, -0.52, 0],
    ],
    scale: 1.05,
    matchThreshold: 0.87,
    introConceptId: 'projection',
    tutorialText:
      'Same 3D cylinder—different angle! Rotate it 90 degrees so its side casts a tall Rectangle shadow.',
    solveMessage: 'One 3D truth, two totally different 2D shadows!',
  },
  {
    id: 'cave_2_bird',
    stage: 'cave',
    stageLabel: 'Stage 1 • The Cave (Puzzle 2 of 3)',
    title: 'Bird or Mountain?',
    objective: 'Rotate the bronze chimera to reveal the Soaring Bird',
    modelPath: 'assets/models/puzzle_bird_mountain.glb',
    targetEuler: [0, 0, 0],
    startEuler: [0.55, 1.45, -0.3],
    glintPoints: [
      [-1.18, 0.36, 0],
      [1.18, 0.36, 0],
      [0, 0.54, 0],
      [0, -0.45, 0],
    ],
    scale: 0.86,
    matchThreshold: 0.82,
    tutorialText:
      'From the side this looks like a jagged mountain ridge. Rotate it to find the hidden Soaring Bird silhouette!',
    solveMessage: 'Clarity! Surface shadows hide what lies in depth.',
  },
  {
    id: 'cave_3_echo_cube',
    stage: 'cave',
    stageLabel: 'Stage 1 • The Cave (Puzzle 3 of 3)',
    title: 'Breaking the Echo Chamber',
    objective: 'Tilt the hollow frame to reveal the Hexagonal Star',
    modelPath: 'assets/models/puzzle_echo_cube.glb',
    targetEuler: [0.615, Math.PI / 4, 0],
    startEuler: [0.05, 0.08, 0.0],
    glintPoints: [
      [0.62, 0.62, 0.62],
      [-0.62, -0.62, -0.62],
      [0.62, -0.62, 0.62],
      [-0.62, 0.62, -0.62],
    ],
    scale: 0.98,
    matchThreshold: 0.80,
    introConceptId: 'echo_chamber',
    solveMessage: 'The cave opens! Stepping out into the sunlight...',
    triggersSunlightTransition: true,
  },
  {
    id: 'sun_4_owl_key',
    stage: 'sunlight',
    stageLabel: 'Stage 3 • Sunlit Observatory (1 of 2)',
    title: 'The Key of Clarity',
    objective: 'Align the sunlit totem to cast the Owl Key silhouette',
    modelPath: 'assets/models/puzzle_sun_key.glb',
    targetEuler: [0, 0, 0],
    startEuler: [0.85, -1.25, 0.6],
    glintPoints: [
      [-0.28, 0.88, 0],
      [0.28, 0.88, 0],
      [0.36, -0.45, 0],
      [0, -0.82, 0],
    ],
    scale: 0.92,
    matchThreshold: 0.80,
    solveMessage: 'Owl Key aligned! Ready for a Truth Checkpoint.',
    afterCheckpointId: 'cp_2_echo_chamber',
  },
  {
    id: 'sun_5_scales',
    stage: 'sunlight',
    stageLabel: 'Stage 3 • Sunlit Observatory (2 of 2)',
    title: 'The Scales of Truth',
    objective: 'Balance the astrolabe to cast the Scales of Truth',
    modelPath: 'assets/models/puzzle_prism_compass.glb',
    targetEuler: [0, 0, 0],
    startEuler: [-0.7, 1.35, -0.55],
    glintPoints: [
      [-0.78, 0.42, 0],
      [0.78, 0.42, 0],
      [0, 0.84, 0],
      [0, -0.78, 0],
    ],
    scale: 0.88,
    matchThreshold: 0.80,
    introConceptId: 'intellectual_humility',
    solveMessage: 'Perfect balance! Final Truth Checkpoint ahead.',
    afterCheckpointId: 'cp_3_humility',
  },
];

export const CHECKPOINTS: Record<string, TruthCheckpoint> = {
  cp_1_perspective: {
    id: 'cp_1_perspective',
    number: 1,
    total: 3,
    title: 'Truth Checkpoint: Beyond the Wall',
    scenario:
      'Inside the cave, one prisoner insists the cylinder is "definitely a Circle," while another swears it is "obviously a Rectangle." Who is right—and what is the deeper lesson?',
    conceptId: 'sunlight_glare',
    choices: [
      {
        label: 'Only the first prisoner is right; shadows never lie.',
        isCorrect: false,
        feedback:
          'Not quite! Each shadow is real, yet incomplete. Remember how rotating the same cylinder revealed both shapes.',
      },
      {
        label: 'Both see real shadows, yet both miss the full 3D truth until they change angles.',
        isCorrect: true,
        feedback:
          'Spot on! Seeing from multiple perspectives transforms a debate over flat shadows into shared understanding of the 3D reality.',
      },
      {
        label: 'Neither shadow exists; we can never know anything about the object.',
        isCorrect: false,
        feedback:
          'We CAN learn the truth! By moving around the object and comparing angles, we piece together the real 3D form.',
      },
    ],
  },
  cp_2_echo_chamber: {
    id: 'cp_2_echo_chamber',
    number: 2,
    total: 3,
    title: 'Truth Checkpoint: The Algorithmic Cave',
    scenario:
      'Your video feed only shows posts agreeing with one heated opinion about a school policy. Everyone in the comments agrees too. How is this like Plato\'s Cave?',
    choices: [
      {
        label: 'The algorithm projects one familiar angle on the wall, creating a modern Echo Chamber.',
        isCorrect: true,
        feedback:
          'Exactly! Just like chained cave dwellers seeing one wall, a personalized feed hides other viewpoints unless you deliberately look outside it.',
      },
      {
        label: 'It means everyone in the real world must agree with your feed.',
        isCorrect: false,
        feedback:
          'Careful! A feed is curated to keep you watching—it reflects your past clicks, not the whole population.',
      },
      {
        label: 'It proves you should stop reading news or learning online altogether.',
        isCorrect: false,
        feedback:
          'You don\'t have to quit learning! Instead, check multiple reliable sources and ask what viewpoints might be missing.',
      },
    ],
  },
  cp_3_humility: {
    id: 'cp_3_humility',
    number: 3,
    total: 3,
    title: 'Final Checkpoint: Intellectual Humility',
    scenario:
      'You see a dramatic viral headline that makes you immediately want to repost it. What does a "light-seeker" with intellectual humility do first?',
    choices: [
      {
        label: 'Share it right away so friends see it first.',
        isCorrect: false,
        feedback:
          'Reacting instantly is like mistaking the first flickering shadow for the whole truth.',
      },
      {
        label: 'Pause, ask "What angle am I missing?", and verify the full source before sharing.',
        isCorrect: true,
        feedback:
          'Brilliant! Pausing to rotate the problem and check evidence is how you step out of the cave in everyday life.',
      },
      {
        label: 'Assume every headline is completely fake without checking.',
        isCorrect: false,
        feedback:
          'Dismissing everything blindly is just another dark cave. True clarity comes from curious, careful verification.',
      },
    ],
  },
};
