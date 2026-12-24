import type { ConceptId, ConceptWizardData } from '../types';

export const CONCEPT_WIZARDS: Record<ConceptId, ConceptWizardData> = {
  margin_of_error: {
    id: 'margin_of_error',
    badge: 'CONCEPT 1 • ERROR BARS',
    title: 'What Is Margin of Error (±MOE)?',
    plainSummary:
      'A poll only asks a slice of people, not every single person in a city or country. The Margin of Error (±MOE) shows the wiggle room around each poll number.',
    realWorldAnalogy:
      'Think of tasting one spoonful of soup instead of drinking the whole pot. One spoon gives a good estimate, with a little wiggle room!',
    exampleFormula: '49% with ±3.5% MOE  →  Real support is likely between 45.5% and 52.5%.',
    takeaway: 'Always look at the full range (low to high), never just the single headline number.',
  },
  overlap_tie: {
    id: 'overlap_tie',
    badge: 'CONCEPT 2 • STATISTICAL TIE',
    title: 'Overlapping Truth Bars = Dead Heat!',
    plainSummary:
      'When two candidates’ error bars overlap, either candidate could actually be ahead in real life. Calling a 49%–47% poll a "SURGE" is pure media hype!',
    realWorldAnalogy:
      'If Maya could be anywhere from 45.5%–52.5% and Devon from 43.5%–50.5%, their ranges cross between 45.5% and 50.5%. That is a statistical tie!',
    exampleFormula: '45.5%–52.5%  overlaps  43.5%–50.5%  →  STATISTICAL DEAD HEAT',
    takeaway: 'Toggle the Truth Bars (±MOE) on every poll. If the top bars overlap, report a statistical tie!',
  },
  clear_lead: {
    id: 'clear_lead',
    badge: 'CONCEPT 3 • REAL SEPARATION',
    title: 'When Is a Lead Actually Real?',
    plainSummary:
      'Not every poll lead is hype! When there is a clean gap between the bottom of the leader’s error bar and the top of the runner-up’s error bar, the lead is statistically meaningful.',
    realWorldAnalogy:
      'If Team A’s lowest possible score is still higher than Team B’s highest possible score, Team A truly leads.',
    exampleFormula: '58% ± 3.1% (54.9%–61.1%)  vs.  40% ± 3.1% (36.9%–43.1%)  →  CLEAR LEAD',
    takeaway: 'Report a real lead when bars do not overlap — and still include the probability ranges for transparency.',
  },
  small_sample: {
    id: 'small_sample',
    badge: 'CONCEPT 4 • SAMPLE SIZE ALERT',
    title: 'Dangerously Small Sample Size (n < 400)',
    plainSummary:
      'Sample size ("n") is how many people answered the poll. When fewer than 400 people are surveyed, the margin of error balloons and results become shaky.',
    realWorldAnalogy:
      'Asking just 120 people to speak for an entire region is like judging a 1,000-student school’s favorite lunch by asking a single lunch table!',
    exampleFormula: 'n = 120 → ±8.9% MOE (Huge!)   vs.   n = 1,000 → ±3.1% MOE (Solid)',
    takeaway: 'Watch for the flashing Sample Size Warning! Click it to inspect the breakdown and flag tiny samples before going to air.',
  },
  leading_bias: {
    id: 'leading_bias',
    badge: 'CONCEPT 5 • BIAS DETECTOR',
    title: 'Leading Words & Emotional Triggers',
    plainSummary:
      'Even a large sample can be misleading if the survey question pushes people toward one answer using dramatic, flattering, or scary words.',
    realWorldAnalogy:
      'Asking "Do you want our amazing, safe new park or a gloomy empty lot?" nudges everyone to say Yes before they even think about the cost.',
    exampleFormula: 'Loaded praise ("visionary", "safe") + scary contrast ("rundown") = BIASED POLL',
    takeaway: 'Inspect the Questionnaire tab and tap/click every leading or emotional phrase to expose hidden bias!',
  },
  order_bias: {
    id: 'order_bias',
    badge: 'CONCEPT 6 • QUESTION-ORDER BIAS',
    title: 'Priming & Question-Order Bias',
    plainSummary:
      'Sometimes the poll question itself looks neutral — but an earlier question puts a strong emotion in the person’s head right before they answer!',
    realWorldAnalogy:
      'If someone asks "How annoyed are you by flat tires?" right before asking "Should we spend more on roads?", more people say Yes than they normally would.',
    exampleFormula: 'Emotional Q1 ("dangerous potholes")  →  Primes answers to neutral Q2',
    takeaway: 'Always check the questions that came BEFORE the main poll question to catch priming bias.',
  },
  likely_voters: {
    id: 'likely_voters',
    badge: 'CONCEPT 7 • VOTER SCREENS',
    title: 'Likely Voters vs. All Adults',
    plainSummary:
      'Not every adult votes in every election. Polls of "All Adults" include people who may not be registered or plan to stay home, while "Likely Voter" polls screen for people who actually vote.',
    realWorldAnalogy:
      'Asking everyone in a mall who will win a school election gives a fuzzier picture than asking students who actually have a ballot.',
    exampleFormula: 'Unscreened "All Adults" + overlapping MOE = Extra caution needed!',
    takeaway: 'Check the Methodology badge on election polls to see who was actually surveyed.',
  },
};
