import { describe, expect, it } from 'vitest';
import { computeCoverage } from '../src/engine/coverage';
import { deriveTopicEvidence } from '../src/engine/mastery';
import type { Attempt, SyllabusTopic } from '../src/engine/types';

const topics: SyllabusTopic[] = [
  { id: 'a', title: 'Alpha', weight: 2 },
  { id: 'b', title: 'Beta', weight: 1 },
  { id: 'c', title: 'Gamma', weight: 1 },
];

function att(topicId: string, at: string, id: string): Attempt {
  return { id, topicId, prompt: 'p', correct: true, hintsUsed: 0, at };
}

describe('computeCoverage', () => {
  it('weights coverage by syllabus weight', () => {
    const attempts = [att('a', '2026-12-01', 'a1'), att('b', '2026-12-01', 'b1')];
    const cov = computeCoverage(topics.map((t) => deriveTopicEvidence(t, attempts)));
    // Alpha (2) + Beta (1) touched of total weight 4 -> 75%
    expect(cov.coveragePct).toBe(75);
    expect(cov.touchedTopics).toBe(2);
    expect(cov.untouched).toEqual(['Gamma']);
  });

  it('counts evidenced topics at 3+ attempts', () => {
    const attempts = [
      att('a', '2026-12-01', 'a1'),
      att('a', '2026-12-02', 'a2'),
      att('a', '2026-12-03', 'a3'),
      att('b', '2026-12-01', 'b1'),
    ];
    const cov = computeCoverage(topics.map((t) => deriveTopicEvidence(t, attempts)));
    expect(cov.evidencedTopics).toBe(1);
    expect(cov.evidencedPct).toBe(50); // weight 2 of 4
    expect(cov.coveragePct).toBe(75);
  });

  it('reports zero coverage with no attempts', () => {
    const cov = computeCoverage(topics.map((t) => deriveTopicEvidence(t, [])));
    expect(cov.coveragePct).toBe(0);
    expect(cov.untouched).toHaveLength(3);
  });
});
