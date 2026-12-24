import type { ConceptContent, ConceptId, PingTemplate, TrialId } from './types';

export const TRIAL_META: Record<
  TrialId,
  { badge: string; name: string; targetPasses: number; durationHint: string }
> = {
  0: {
    badge: 'TRAINING',
    name: 'Focus Calibration',
    targetPasses: 3,
    durationHint: 'Interactive Tutorial',
  },
  1: {
    badge: 'TRIAL 1 / 3',
    name: 'Single-Task Flow',
    targetPasses: 8,
    durationHint: 'Baseline Speed',
  },
  2: {
    badge: 'TRIAL 2 / 3',
    name: 'Ping Multitasking',
    targetPasses: 9,
    durationHint: 'Switch-Cost Audit',
  },
  3: {
    badge: 'TRIAL 3 / 3',
    name: 'Blindspot Audit',
    targetPasses: 10,
    durationHint: 'Anomaly Detection',
  },
};

export const CONCEPTS: Record<ConceptId, ConceptContent> = {
  selective_attention: {
    id: 'selective_attention',
    eyebrow: 'CONCEPT 01 // SELECTIVE ATTENTION',
    title: 'Your Brain Is a Spotlight',
    body: 'Selective Attention is your brain’s ability to aim a mental spotlight at one important job—like counting glowing Cyan Focus orbs—while tuning out distracting Amber tokens.',
    example:
      '<strong>Real-Life Example (Cocktail Party Effect):</strong> Even in a noisy cafeteria full of chatter, you can lock onto one friend’s voice—or instantly hear your own name from across the room.',
    buttonLabel: 'START TRIAL 1: SINGLE-TASK FLOW',
  },
  cocktail_party: {
    id: 'cocktail_party',
    eyebrow: 'CONCEPT 02 // COCKTAIL PARTY EFFECT',
    title: 'Filtering Signal from Noise',
    body: 'Your brain constantly scans background noise for urgent signals. That is helpful for hearing your name, but it also means sudden alerts can hijack your focus.',
    example:
      '<strong>Study Tip:</strong> A quiet desk or headphones helps your brain spend less energy filtering out background distractions.',
    buttonLabel: 'CONTINUE',
  },
  switch_cost: {
    id: 'switch_cost',
    eyebrow: 'CONCEPT 02 // MULTITASKING SWITCH-COST',
    title: 'Why "Multitasking" Slows You Down',
    body: 'Human brains cannot do two demanding jobs at the exact same instant. Instead, we rapidly switch back and forth. Every switch forces your brain to reload the rules—losing up to 40% of your speed!',
    example:
      '<strong>In Trial 2:</strong> Keep counting Cyan passes, but urgent chat pings will flash on screen. Dismiss each ping fast and watch the live <strong>Switch-Cost Stopwatch</strong> measure your slowdown.',
    buttonLabel: 'START TRIAL 2: MULTITASKING',
  },
  inattentional_blindness: {
    id: 'inattentional_blindness',
    eyebrow: 'CONCEPT 03 // INATTENTIONAL BLINDNESS',
    title: 'Missing What Is Right in Front of You',
    body: 'Inattentional Blindness happens when you focus so hard on one demanding task that your brain completely ignores giant, unexpected things happening right in your field of view!',
    example:
      '<strong>In Trial 3:</strong> Keep tracking Cyan passes and clearing pings—but stay alert! If anything strange strolls across the lab floor or shifts color, click/tap it or hit <strong>SPOT ANOMALY</strong>.',
    buttonLabel: 'START TRIAL 3: BLINDSPOT AUDIT',
  },
};

export const PING_TEMPLATES: PingTemplate[] = [
  {
    app: 'GROUP CHAT',
    title: 'URGENT PING! (4 new)',
    body: 'Maya: "Wait did anyone finish question 7 before tomorrow??"',
  },
  {
    app: 'LAB ALERT',
    title: 'SENSOR CALIBRATION',
    body: 'Oscilloscope channel B reports minor drift. Tap to acknowledge.',
  },
  {
    app: 'SOCIAL FEED',
    title: 'TRENDING CLIP!',
    body: 'Sam tagged you in a 12-second video. View now?',
  },
  {
    app: 'STUDY REMINDER',
    title: 'QUIZ IN 15 MIN',
    body: 'Flashcard deck "Brain & Perception" is ready for review.',
  },
  {
    app: 'DIRECT MESSAGE',
    title: 'NEW MESSAGE',
    body: 'Coach: "Practice starts 10 minutes earlier today!"',
  },
];

export const TUTORIAL_STEPS = [
  {
    tag: 'STEP 1 OF 3 // AIM SPOTLIGHT',
    text: 'Move your mouse (or drag your finger) across the lab ring to aim your glowing Focus Cone.',
    touchText: 'Drag your finger across the lab ring to aim your glowing Focus Cone.',
  },
  {
    tag: 'STEP 2 OF 3 // COUNT CYAN PASSES',
    text: 'Watch the glowing CYAN Focus orb travel between researchers. When it arrives and pulses, click/tap it or press SPACE!',
    touchText: 'Watch the glowing CYAN Focus orb. When it arrives and pulses, tap it or tap COUNT CYAN PASS!',
  },
  {
    tag: 'STEP 3 OF 3 // IGNORE DISTRACTORS',
    text: 'Amber hexagons are distractors—do NOT count them! Count 2 more Cyan passes to finish calibration.',
    touchText: 'Amber hexagons are distractors—ignore them! Count 2 more Cyan passes to finish calibration.',
  },
];

export function buildRealWorldTakeaway(
  trialId: TrialId,
  switchCostPct: number,
  gorillaSpotted: boolean,
  accuracyPct: number
): string {
  if (trialId === 1) {
    return `<strong>Baseline Logged (${accuracyPct}% accuracy):</strong> Notice how calm and steady single-task flow feels. When your brain only tracks one clear goal at a time, reaction speed stays sharp and errors stay low.`;
  }
  if (trialId === 2) {
    if (switchCostPct >= 12) {
      return `<strong>Real-World Study Connection:</strong> Those brief chat pings slowed your reactions by <strong>${switchCostPct}%</strong>! During homework, even a 3-second phone check forces your brain to rebuild focus. Try putting your phone on Do Not Disturb for 20-minute study blocks.`;
    }
    return `<strong>Real-World Study Connection:</strong> Even with quick reflexes, switching between pings and counting added a measurable delay. Silencing notifications during homework protects your peak speed and keeps study sessions shorter.`;
  }
  if (gorillaSpotted) {
    return `<strong>Eagle-Eyed Researcher!</strong> You spotted the unexpected lab visitor while juggling passes and pings. Most people miss it completely due to <em>Inattentional Blindness</em>. In real life, this is why texting while walking or biking is risky—narrow focus hides surprises!`;
  }
  return `<strong>Classic Inattentional Blindness!</strong> Over half of real lab participants miss the gorilla too—not because their eyes are broken, but because a busy brain filters out unexpected sights. In real life, keeping phones away while walking, biking, or studying keeps your full awareness online.`;
}
