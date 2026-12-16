import type { Attempt, Claim, SyllabusTopic } from './types';

/**
 * Built-in sample data, constructed for demonstration and labelled as
 * sample in the UI and README. It is not real student data. The sample
 * deliberately contains one exaggerated claim ("Quadratics: mastered"
 * on thin evidence) so the claim-check flags are visible in the demo.
 */

export const SAMPLE_SYLLABUS_TITLE = 'Algebra Foundations (sample syllabus)';

export const SAMPLE_TOPICS: SyllabusTopic[] = [
  { id: 'fractions', title: 'Fractions', weight: 1 },
  { id: 'linear-equations', title: 'Linear Equations', weight: 2 },
  { id: 'quadratics', title: 'Quadratics', weight: 2 },
  { id: 'functions', title: 'Functions & Graphs', weight: 1 },
  { id: 'exponents', title: 'Exponents & Roots', weight: 1 },
  { id: 'word-problems', title: 'Word Problems', weight: 1 },
];

let seq = 0;
function att(topicId: string, correct: boolean, hintsUsed: number, at: string, prompt: string): Attempt {
  return { id: `sample-${++seq}`, topicId, correct, hintsUsed, at, prompt };
}

export const SAMPLE_ATTEMPTS: Attempt[] = [
  // Fractions: strong, unaided finish -> mastered
  att('fractions', true, 0, '2026-12-08', 'Add 3/4 + 5/6'),
  att('fractions', true, 1, '2026-12-09', 'Subtract 7/8 - 1/3'),
  att('fractions', true, 0, '2026-12-11', 'Multiply mixed numbers'),
  att('fractions', true, 0, '2026-12-14', 'Divide fractions with simplification'),
  att('fractions', true, 0, '2026-12-15', 'Compare fractions on a number line'),
  // Linear Equations: solid but one recent slip
  att('linear-equations', true, 1, '2026-12-09', 'Solve 2x + 5 = 17'),
  att('linear-equations', true, 0, '2026-12-11', 'Solve 3(x - 2) = 12'),
  att('linear-equations', true, 0, '2026-12-13', 'Solve with fractions on both sides'),
  att('linear-equations', false, 0, '2026-12-15', 'Solve |x - 4| = 9 (missed second case)'),
  // Quadratics: thin evidence, will contradict the "mastered" claim
  att('quadratics', false, 2, '2026-12-12', 'Factor x^2 + 5x + 6'),
  att('quadratics', true, 2, '2026-12-14', 'Quadratic formula practice'),
  // Functions & Graphs: developing
  att('functions', true, 1, '2026-12-10', 'Read f(3) from a graph'),
  att('functions', false, 0, '2026-12-12', 'Domain of a rational function'),
  att('functions', true, 0, '2026-12-14', 'Slope from two points'),
  // Exponents & Roots: untouched on purpose, shows in coverage
  // Word Problems: early learning
  att('word-problems', false, 1, '2026-12-13', 'Mixture problem setup'),
  att('word-problems', true, 2, '2026-12-15', 'Rate problem with a table'),
];

export const SAMPLE_CLAIMS: Claim[] = [
  { id: 'sample-claim-1', kind: 'mastery', topicId: 'fractions', text: 'Fractions: mastered', claimedLevel: 'mastered' },
  { id: 'sample-claim-2', kind: 'mastery', topicId: 'quadratics', text: 'Quadratics: mastered', claimedLevel: 'mastered' },
  { id: 'sample-claim-3', kind: 'score', topicId: 'linear-equations', text: 'Linear Equations score 95%', claimedPct: 95 },
  { id: 'sample-claim-4', kind: 'coverage', text: 'Syllabus coverage 100%', claimedPct: 100 },
];

export const SAMPLE_LOG_TEXT = [
  '# Sample log — edit freely, then rebuild the receipt',
  'Fractions | correct | hints=0 | 2026-12-08 | Add 3/4 + 5/6',
  'Fractions | correct | hints=1 | 2026-12-09 | Subtract 7/8 - 1/3',
  'Fractions | correct | hints=0 | 2026-12-11 | Multiply mixed numbers',
  'Fractions | correct | hints=0 | 2026-12-14 | Divide fractions',
  'Fractions | correct | hints=0 | 2026-12-15 | Compare fractions',
  'Linear Equations | correct | hints=1 | 2026-12-09 | Solve 2x + 5 = 17',
  'Linear Equations | correct | hints=0 | 2026-12-11 | Solve 3(x - 2) = 12',
  'Linear Equations | correct | hints=0 | 2026-12-13 | Fractions on both sides',
  'Linear Equations | incorrect | hints=0 | 2026-12-15 | Absolute value, missed second case',
  'Quadratics | incorrect | hints=2 | 2026-12-12 | Factor x^2 + 5x + 6',
  'Quadratics | correct | hints=2 | 2026-12-14 | Quadratic formula practice',
  'Functions & Graphs | correct | hints=1 | 2026-12-10 | Read f(3) from a graph',
  'Functions & Graphs | incorrect | hints=0 | 2026-12-12 | Domain of a rational function',
  'Functions & Graphs | correct | hints=0 | 2026-12-14 | Slope from two points',
  'Word Problems | incorrect | hints=1 | 2026-12-13 | Mixture problem setup',
  'Word Problems | correct | hints=2 | 2026-12-15 | Rate problem with a table',
  'claim: Fractions | mastered',
  'claim: Quadratics | mastered',
  'claim: Linear Equations | score 95%',
  'claim: coverage 100%',
].join('\n');

export const SAMPLE_NOW = '2026-12-16';
