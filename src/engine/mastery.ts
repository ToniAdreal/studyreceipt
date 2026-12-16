import type { Attempt, MasteryLevel, SyllabusTopic, TopicEvidence } from './types';

/**
 * Hint-adjusted score for a single attempt, 0..1.
 * A correct answer with no hints is full evidence; hints discount it,
 * because the receipt should reward unaided recall, not assisted completion.
 */
export function attemptScore(attempt: Attempt): number {
  if (!attempt.correct) return 0;
  if (attempt.hintsUsed <= 0) return 1;
  if (attempt.hintsUsed === 1) return 0.6;
  return 0.35;
}

function sortAttempts(attempts: Attempt[]): Attempt[] {
  return [...attempts].sort((a, b) => {
    if (a.at !== b.at) return a.at < b.at ? -1 : 1;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/**
 * Deterministic mastery derivation. The level is never self-reported:
 * it comes only from attempt evidence (count, hint-adjusted score,
 * recent streak, and whether the latest attempt was unaided-correct).
 */
export function deriveTopicEvidence(topic: SyllabusTopic, allAttempts: Attempt[]): TopicEvidence {
  const attempts = sortAttempts(allAttempts.filter((a) => a.topicId === topic.id));
  const n = attempts.length;
  const correctCount = attempts.filter((a) => a.correct).length;
  const hintedCorrectCount = attempts.filter((a) => a.correct && a.hintsUsed > 0).length;
  const score = n === 0 ? 0 : attempts.reduce((sum, a) => sum + attemptScore(a), 0) / n;

  let correctStreak = 0;
  for (let i = attempts.length - 1; i >= 0; i--) {
    if (attempts[i].correct) correctStreak++;
    else break;
  }

  const last = n > 0 ? attempts[n - 1] : null;
  const lastUnaidedCorrect = !!last && last.correct && last.hintsUsed <= 0;

  let level: MasteryLevel;
  if (n === 0) level = 'not-started';
  else if (score >= 0.85 && n >= 4 && lastUnaidedCorrect) level = 'mastered';
  else if (score >= 0.65 && n >= 3) level = 'proficient';
  else if (score >= 0.4) level = 'developing';
  else level = 'learning';

  const derivation: string[] = [];
  if (n === 0) {
    derivation.push('No attempts recorded for this topic.');
  } else {
    derivation.push(
      `${n} attempt${n === 1 ? '' : 's'}: ${correctCount} correct` +
        (hintedCorrectCount > 0 ? ` (${hintedCorrectCount} with hints)` : '') +
        `, ${n - correctCount} incorrect.`,
    );
    derivation.push(
      `Hint-adjusted score ${(score * 100).toFixed(0)}% (correct = 100, correct with 1 hint = 60, correct with 2+ hints = 35, incorrect = 0).`,
    );
    if (level === 'mastered') {
      derivation.push('Mastered requires score ≥ 85%, at least 4 attempts, and a latest unaided correct attempt. All three hold.');
    } else if (score >= 0.85 && n >= 4 && !lastUnaidedCorrect) {
      derivation.push('Score and volume reach the mastered bar, but the latest attempt was not an unaided correct answer, so the level stays proficient.');
    } else if (level === 'proficient') {
      derivation.push('Proficient requires score ≥ 65% over at least 3 attempts.');
    } else if (n < 3) {
      derivation.push('Fewer than 3 attempts: evidence is too thin for proficient or mastered, whatever the score.');
    }
    if (correctStreak >= 2) derivation.push(`Current correct streak: ${correctStreak}.`);
    if (last && !last.correct) derivation.push('Latest attempt was incorrect; the topic is due for review now.');
  }

  return {
    topic,
    attempts,
    attemptCount: n,
    correctCount,
    hintedCorrectCount,
    score,
    level,
    correctStreak,
    lastAttemptAt: last ? last.at : null,
    lastAttemptCorrect: last ? last.correct : null,
    derivation,
  };
}
