import { describe, expect, it } from 'vitest';
import { attemptScore, deriveTopicEvidence } from '../src/engine/mastery';
import type { Attempt, SyllabusTopic } from '../src/engine/types';

const topic: SyllabusTopic = { id: 't1', title: 'Topic One' };

function att(correct: boolean, hintsUsed: number, at: string, id: string): Attempt {
  return { id, topicId: 't1', prompt: 'p', correct, hintsUsed, at };
}

describe('attemptScore', () => {
  it('scores unaided correct as full evidence', () => {
    expect(attemptScore(att(true, 0, '2026-12-01', 'a'))).toBe(1);
  });
  it('discounts hinted correct answers', () => {
    expect(attemptScore(att(true, 1, '2026-12-01', 'a'))).toBe(0.6);
    expect(attemptScore(att(true, 3, '2026-12-01', 'a'))).toBe(0.35);
  });
  it('scores incorrect as zero regardless of hints', () => {
    expect(attemptScore(att(false, 0, '2026-12-01', 'a'))).toBe(0);
    expect(attemptScore(att(false, 2, '2026-12-01', 'a'))).toBe(0);
  });
});

describe('deriveTopicEvidence', () => {
  it('marks empty topics not-started', () => {
    const ev = deriveTopicEvidence(topic, []);
    expect(ev.level).toBe('not-started');
    expect(ev.attemptCount).toBe(0);
  });

  it('grants mastered only with score, volume, and unaided latest attempt', () => {
    const ev = deriveTopicEvidence(topic, [
      att(true, 0, '2026-12-01', 'a1'),
      att(true, 0, '2026-12-02', 'a2'),
      att(true, 1, '2026-12-03', 'a3'),
      att(true, 0, '2026-12-04', 'a4'),
    ]);
    expect(ev.score).toBeCloseTo(0.9);
    expect(ev.level).toBe('mastered');
  });

  it('holds at proficient when the latest attempt needed hints', () => {
    const ev = deriveTopicEvidence(topic, [
      att(true, 0, '2026-12-01', 'a1'),
      att(true, 0, '2026-12-02', 'a2'),
      att(true, 0, '2026-12-03', 'a3'),
      att(true, 1, '2026-12-04', 'a4'),
    ]);
    expect(ev.level).toBe('proficient');
    expect(ev.derivation.join(' ')).toMatch(/latest attempt was not an unaided/);
  });

  it('caps thin evidence below proficient even at 100% score', () => {
    const ev = deriveTopicEvidence(topic, [
      att(true, 0, '2026-12-01', 'a1'),
      att(true, 0, '2026-12-02', 'a2'),
    ]);
    expect(ev.score).toBe(1);
    expect(ev.level).toBe('developing');
  });

  it('derives learning for mostly incorrect evidence', () => {
    const ev = deriveTopicEvidence(topic, [
      att(false, 1, '2026-12-01', 'a1'),
      att(true, 2, '2026-12-02', 'a2'),
    ]);
    expect(ev.level).toBe('learning');
    expect(ev.correctStreak).toBe(1);
  });

  it('counts the trailing correct streak', () => {
    const ev = deriveTopicEvidence(topic, [
      att(false, 0, '2026-12-01', 'a1'),
      att(true, 0, '2026-12-02', 'a2'),
      att(true, 1, '2026-12-03', 'a3'),
      att(true, 0, '2026-12-04', 'a4'),
    ]);
    expect(ev.correctStreak).toBe(3);
    expect(ev.lastAttemptCorrect).toBe(true);
  });
});
