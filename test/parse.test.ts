import { describe, expect, it } from 'vitest';
import { parseStudyLog } from '../src/engine/parse';
import { SAMPLE_LOG_TEXT, SAMPLE_NOW, SAMPLE_TOPICS } from '../src/engine/sample';

describe('parseStudyLog', () => {
  it('parses the built-in sample log without errors', () => {
    const r = parseStudyLog(SAMPLE_LOG_TEXT, SAMPLE_TOPICS, SAMPLE_NOW);
    expect(r.errors).toEqual([]);
    expect(r.attempts).toHaveLength(16);
    expect(r.claims).toHaveLength(4);
  });

  it('reads hints, dates, and notes', () => {
    const r = parseStudyLog(
      'Fractions | incorrect | hints=2 | 2026-12-03 | sign error',
      SAMPLE_TOPICS,
      SAMPLE_NOW,
    );
    expect(r.attempts[0]).toMatchObject({ correct: false, hintsUsed: 2, at: '2026-12-03' });
    expect(r.attempts[0].note).toMatch(/sign error/);
  });

  it('defaults the date when omitted', () => {
    const r = parseStudyLog('Fractions | correct', SAMPLE_TOPICS, SAMPLE_NOW);
    expect(r.attempts[0].at).toBe(SAMPLE_NOW);
    expect(r.attempts[0].hintsUsed).toBe(0);
  });

  it('parses mastery, score, and coverage claims', () => {
    const r = parseStudyLog(
      ['claim: Fractions | mastered', 'claim: Quadratics | score 90%', 'claim: coverage 80%'].join('\n'),
      SAMPLE_TOPICS,
      SAMPLE_NOW,
    );
    expect(r.claims.map((c) => c.kind)).toEqual(['mastery', 'score', 'coverage']);
    expect(r.claims[0].claimedLevel).toBe('mastered');
    expect(r.claims[1].claimedPct).toBe(90);
  });

  it('reports unknown topics instead of dropping them silently', () => {
    const r = parseStudyLog('Trigonometry | correct', SAMPLE_TOPICS, SAMPLE_NOW);
    expect(r.attempts).toHaveLength(0);
    expect(r.errors[0]).toMatch(/Unknown topic/);
  });

  it('ignores blank lines and comments', () => {
    const r = parseStudyLog('\n# a comment\n\nFractions | correct\n', SAMPLE_TOPICS, SAMPLE_NOW);
    expect(r.attempts).toHaveLength(1);
    expect(r.errors).toEqual([]);
  });
});
