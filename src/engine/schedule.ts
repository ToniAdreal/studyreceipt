import type { MasteryLevel, ReviewItem, TopicEvidence } from './types';

/**
 * Spaced-repetition scheduling, derived deterministically from evidence.
 * Base intervals grow with mastery level; a correct streak stretches the
 * interval, and a latest incorrect attempt pulls the topic due immediately.
 * `now` is injected so the schedule is reproducible and testable.
 */

const BASE_INTERVAL_DAYS: Record<MasteryLevel, number> = {
  'not-started': 0,
  learning: 1,
  developing: 2,
  proficient: 4,
  mastered: 7,
};

function toDayNumber(iso: string): number {
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00Z` : iso);
  return Math.floor(d.getTime() / 86_400_000);
}

function toIsoDate(dayNumber: number): string {
  return new Date(dayNumber * 86_400_000).toISOString().slice(0, 10);
}

export function scheduleTopic(evidence: TopicEvidence, nowIso: string): ReviewItem {
  const nowDay = toDayNumber(nowIso);
  const { topic, level } = evidence;

  if (evidence.attemptCount === 0 || !evidence.lastAttemptAt) {
    return {
      topicId: topic.id,
      title: topic.title,
      level,
      dueAt: toIsoDate(nowDay),
      overdueDays: 0,
      intervalDays: 0,
      reason: 'Not started yet. First session is due now.',
    };
  }

  const lastDay = toDayNumber(evidence.lastAttemptAt);
  let interval = BASE_INTERVAL_DAYS[level];
  let reason: string;

  if (evidence.lastAttemptCorrect === false) {
    interval = 1;
    reason = 'Latest attempt was incorrect. Short 1-day interval until recall recovers.';
    return {
      topicId: topic.id,
      title: topic.title,
      level,
      dueAt: toIsoDate(nowDay),
      overdueDays: Math.max(0, nowDay - lastDay),
      intervalDays: interval,
      reason,
    };
  }

  if (evidence.correctStreak >= 3) {
    interval = Math.round(interval * 1.5);
    reason = `${level} with a ${evidence.correctStreak}-attempt correct streak. Interval stretched to ${interval} days.`;
  } else {
    reason = `${level} level. Base interval ${interval} day${interval === 1 ? '' : 's'} from the last attempt.`;
  }

  const dueDay = lastDay + interval;
  return {
    topicId: topic.id,
    title: topic.title,
    level,
    dueAt: toIsoDate(dueDay),
    overdueDays: nowDay - dueDay,
    intervalDays: interval,
    reason,
  };
}

/** Queue order: most overdue first, then weakest level, then title. */
export function buildReviewQueue(evidence: TopicEvidence[], nowIso: string): ReviewItem[] {
  const items = evidence.map((e) => scheduleTopic(e, nowIso));
  const rank = (level: MasteryLevel) =>
    ({ 'not-started': 0, learning: 1, developing: 2, proficient: 3, mastered: 4 })[level];
  return items.sort((a, b) => {
    if (b.overdueDays !== a.overdueDays) return b.overdueDays - a.overdueDays;
    if (rank(a.level) !== rank(b.level)) return rank(a.level) - rank(b.level);
    return a.title < b.title ? -1 : a.title > b.title ? 1 : 0;
  });
}
