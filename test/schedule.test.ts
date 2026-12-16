import { describe, expect, it } from 'vitest';
import { deriveTopicEvidence } from '../src/engine/mastery';
import { buildReviewQueue, scheduleTopic } from '../src/engine/schedule';
import type { Attempt, SyllabusTopic } from '../src/engine/types';

const topic: SyllabusTopic = { id: 't1', title: 'Topic One' };

function att(correct: boolean, hintsUsed: number, at: string, id: string): Attempt {
  return { id, topicId: 't1', prompt: 'p', correct, hintsUsed, at };
}

describe('scheduleTopic', () => {
  it('makes not-started topics due now', () => {
    const item = scheduleTopic(deriveTopicEvidence(topic, []), '2026-12-16');
    expect(item.dueAt).toBe('2026-12-16');
    expect(item.overdueDays).toBe(0);
    expect(item.reason).toMatch(/Not started/);
  });

  it('pulls topics due immediately after an incorrect latest attempt', () => {
    const ev = deriveTopicEvidence(topic, [
      att(true, 0, '2026-12-10', 'a1'),
      att(false, 0, '2026-12-14', 'a2'),
    ]);
    const item = scheduleTopic(ev, '2026-12-16');
    expect(item.dueAt).toBe('2026-12-16');
    expect(item.intervalDays).toBe(1);
    expect(item.reason).toMatch(/incorrect/);
  });

  it('schedules mastered topics a week out from the last attempt', () => {
    const ev = deriveTopicEvidence(topic, [
      att(true, 0, '2026-12-08', 'a1'),
      att(true, 0, '2026-12-09', 'a2'),
      att(true, 0, '2026-12-10', 'a3'),
      att(true, 0, '2026-12-11', 'a4'),
    ]);
    const item = scheduleTopic(ev, '2026-12-16');
    // mastered base 7 days, streak 4 stretches to round(7*1.5)=11 -> due 2026-12-22
    expect(item.intervalDays).toBe(11);
    expect(item.dueAt).toBe('2026-12-22');
    expect(item.overdueDays).toBeLessThan(0);
  });

  it('is deterministic for the same inputs', () => {
    const ev = deriveTopicEvidence(topic, [att(true, 1, '2026-12-10', 'a1')]);
    expect(scheduleTopic(ev, '2026-12-16')).toEqual(scheduleTopic(ev, '2026-12-16'));
  });
});

describe('buildReviewQueue', () => {
  it('orders most overdue first', () => {
    const topics: SyllabusTopic[] = [
      { id: 'fresh', title: 'Fresh' },
      { id: 'stale', title: 'Stale' },
    ];
    const attempts: Attempt[] = [
      { id: 'f1', topicId: 'fresh', prompt: 'p', correct: true, hintsUsed: 0, at: '2026-12-15' },
      { id: 's1', topicId: 'stale', prompt: 'p', correct: true, hintsUsed: 0, at: '2026-12-01' },
    ];
    const queue = buildReviewQueue(topics.map((t) => deriveTopicEvidence(t, attempts)), '2026-12-16');
    expect(queue[0].topicId).toBe('stale');
    expect(queue[0].overdueDays).toBeGreaterThan(queue[1].overdueDays);
  });
});
