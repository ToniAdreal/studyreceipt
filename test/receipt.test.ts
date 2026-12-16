import { describe, expect, it } from 'vitest';
import { buildReceipt, canonicalStringify, fnv1a64, receiptToMarkdown, verifyReceipt } from '../src/engine/receipt';
import { SAMPLE_ATTEMPTS, SAMPLE_CLAIMS, SAMPLE_NOW, SAMPLE_SYLLABUS_TITLE, SAMPLE_TOPICS } from '../src/engine/sample';
import type { StudyReceipt } from '../src/engine/types';

function sampleReceipt(): StudyReceipt {
  return buildReceipt({
    studentLabel: 'Sample student',
    syllabusTitle: SAMPLE_SYLLABUS_TITLE,
    topics: SAMPLE_TOPICS,
    attempts: SAMPLE_ATTEMPTS,
    claims: SAMPLE_CLAIMS,
    now: SAMPLE_NOW,
  });
}

describe('buildReceipt on sample data', () => {
  it('derives the expected levels', () => {
    const r = sampleReceipt();
    const byId = new Map(r.topics.map((t) => [t.topic.id, t]));
    expect(byId.get('fractions')?.level).toBe('mastered');
    expect(byId.get('exponents')?.level).toBe('not-started');
    expect(byId.get('quadratics')?.level).toBe('learning');
  });

  it('flags the exaggerated sample claims', () => {
    const r = sampleReceipt();
    const byId = new Map(r.claimChecks.map((c) => [c.claim.id, c]));
    expect(byId.get('sample-claim-1')?.status).toBe('supported');
    expect(byId.get('sample-claim-2')?.status).toBe('contradicted');
    // Coverage evidence is 88% (Exponents untouched): claiming 100% overstates by 12 points -> unsupported.
    expect(byId.get('sample-claim-4')?.status).toBe('unsupported');
    expect(r.summary.flaggedClaims).toBeGreaterThanOrEqual(2);
  });

  it('produces a stable hash for identical inputs', () => {
    expect(sampleReceipt().receiptHash).toBe(sampleReceipt().receiptHash);
    expect(sampleReceipt().receiptHash).toMatch(/^[0-9a-f]{16}$/);
  });

  it('renders a teacher-readable Markdown receipt', () => {
    const md = receiptToMarkdown(sampleReceipt());
    expect(md).toMatch(/# StudyReceipt/);
    expect(md).toMatch(/Fractions/);
    expect(md).toMatch(/CONTRADICTED/);
  });
});

describe('verifyReceipt', () => {
  it('accepts an untampered receipt', () => {
    const v = verifyReceipt(sampleReceipt());
    expect(v.ok).toBe(true);
    expect(v.problems).toEqual([]);
  });

  it('rejects a receipt with an edited level', () => {
    const r = sampleReceipt();
    const tampered: StudyReceipt = {
      ...r,
      topics: r.topics.map((t) =>
        t.topic.id === 'quadratics' ? { ...t, level: 'mastered' as const } : t,
      ),
    };
    const v = verifyReceipt(tampered);
    expect(v.ok).toBe(false);
    expect(v.problems.join(' ')).toMatch(/hash|recompute/);
  });

  it('rejects a rehashed tamper via re-derivation', () => {
    const r = sampleReceipt();
    const body = {
      ...r,
      topics: r.topics.map((t) =>
        t.topic.id === 'quadratics' ? { ...t, level: 'mastered' as const } : t,
      ),
    };
    const { receiptHash: _old, ...rest } = body;
    const rehashed: StudyReceipt = { ...rest, receiptHash: fnv1a64(canonicalStringify(rest)) };
    const v = verifyReceipt(rehashed);
    expect(v.ok).toBe(false);
    expect(v.problems.join(' ')).toMatch(/Quadratics.*recompute/);
  });

  it('rejects a receipt with an edited attempt', () => {
    const r = sampleReceipt();
    const tampered: StudyReceipt = {
      ...r,
      topics: r.topics.map((t) =>
        t.topic.id === 'quadratics'
          ? { ...t, attempts: t.attempts.map((a) => ({ ...a, correct: true, hintsUsed: 0 })) }
          : t,
      ),
    };
    expect(verifyReceipt(tampered).ok).toBe(false);
  });
});
