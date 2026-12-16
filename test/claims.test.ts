import { describe, expect, it } from 'vitest';
import { checkClaims } from '../src/engine/claims';
import { computeCoverage } from '../src/engine/coverage';
import { deriveTopicEvidence } from '../src/engine/mastery';
import type { Attempt, Claim, SyllabusTopic } from '../src/engine/types';

const topics: SyllabusTopic[] = [
  { id: 'strong', title: 'Strong' },
  { id: 'weak', title: 'Weak' },
  { id: 'empty', title: 'Empty' },
];

function att(topicId: string, correct: boolean, hints: number, at: string, id: string): Attempt {
  return { id, topicId, prompt: 'p', correct, hintsUsed: hints, at };
}

const attempts: Attempt[] = [
  att('strong', true, 0, '2026-12-08', 's1'),
  att('strong', true, 0, '2026-12-09', 's2'),
  att('strong', true, 0, '2026-12-10', 's3'),
  att('strong', true, 0, '2026-12-11', 's4'),
  att('weak', false, 2, '2026-12-12', 'w1'),
  att('weak', true, 2, '2026-12-14', 'w2'),
];

const evidence = topics.map((t) => deriveTopicEvidence(t, attempts));
const coverage = computeCoverage(evidence);

function check(claim: Claim) {
  return checkClaims([claim], evidence, coverage)[0];
}

describe('mastery claims', () => {
  it('supports a mastered claim backed by mastered evidence', () => {
    const c = check({ id: 'c1', kind: 'mastery', topicId: 'strong', text: 'Strong: mastered', claimedLevel: 'mastered' });
    expect(c.status).toBe('supported');
  });

  it('contradicts a mastered claim on weak evidence', () => {
    const c = check({ id: 'c2', kind: 'mastery', topicId: 'weak', text: 'Weak: mastered', claimedLevel: 'mastered' });
    expect(c.status).toBe('contradicted');
    expect(c.fix).toBeTruthy();
  });

  it('marks claims on untouched topics unverified', () => {
    const c = check({ id: 'c3', kind: 'mastery', topicId: 'empty', text: 'Empty: proficient', claimedLevel: 'proficient' });
    expect(c.status).toBe('unverified');
  });

  it('supports modest claims at or below the derived level', () => {
    const c = check({ id: 'c4', kind: 'mastery', topicId: 'weak', text: 'Weak: learning', claimedLevel: 'learning' });
    expect(c.status).toBe('supported');
  });
});

describe('score claims', () => {
  it('supports a score claim within 5 points of the evidence', () => {
    const c = check({ id: 'c5', kind: 'score', topicId: 'strong', text: 'Strong score 100%', claimedPct: 100 });
    expect(c.status).toBe('supported');
  });

  it('contradicts an inflated score claim', () => {
    // Weak topic: scores 0 and 0.35 -> 18% derived. Claiming 95% contradicts.
    const c = check({ id: 'c6', kind: 'score', topicId: 'weak', text: 'Weak score 95%', claimedPct: 95 });
    expect(c.status).toBe('contradicted');
    expect(c.evidence).toMatch(/18%/);
  });

  it('marks a mildly overstated score unsupported, not contradicted', () => {
    const c = check({ id: 'c7', kind: 'score', topicId: 'weak', text: 'Weak score 30%', claimedPct: 30 });
    expect(c.status).toBe('unsupported');
  });
});

describe('coverage claims', () => {
  it('contradicts a 100% coverage claim with an untouched topic', () => {
    const c = check({ id: 'c8', kind: 'coverage', text: 'Syllabus coverage 100%', claimedPct: 100 });
    expect(c.status).toBe('contradicted');
    expect(c.fix).toMatch(/Empty/);
  });

  it('supports an accurate coverage claim', () => {
    const c = check({ id: 'c9', kind: 'coverage', text: 'Syllabus coverage 67%', claimedPct: 67 });
    expect(c.status).toBe('supported');
  });
});
