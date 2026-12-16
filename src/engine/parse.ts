import type { Attempt, Claim, MasteryLevel, SyllabusTopic } from './types';

/**
 * Tolerant parser for pasted study logs. One entry per line:
 *
 *   Fractions | correct | hints=0 | 2026-12-10 | added unlike denominators
 *   Fractions | incorrect | hints=1 | 2026-12-11
 *   claim: Fractions | mastered
 *   claim: Quadratics | score 90%
 *   claim: coverage 80%
 *
 * Blank lines and lines starting with # are ignored. Topic names match
 * syllabus titles case-insensitively; unknown topics are reported, not
 * silently dropped.
 */

export interface ParseResult {
  attempts: Attempt[];
  claims: Claim[];
  errors: string[];
}

const LEVELS: MasteryLevel[] = ['not-started', 'learning', 'developing', 'proficient', 'mastered'];

function findTopic(name: string, topics: SyllabusTopic[]): SyllabusTopic | undefined {
  const needle = name.trim().toLowerCase();
  return topics.find((t) => t.title.toLowerCase() === needle || t.id.toLowerCase() === needle);
}

export function parseStudyLog(text: string, topics: SyllabusTopic[], defaultDate: string): ParseResult {
  const attempts: Attempt[] = [];
  const claims: Claim[] = [];
  const errors: string[] = [];
  let attemptSeq = 0;
  let claimSeq = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    if (/^claim\s*:/i.test(line)) {
      const rest = line.replace(/^claim\s*:/i, '').trim();
      const coverageMatch = rest.match(/coverage\s*(\d{1,3})\s*%/i);
      if (coverageMatch) {
        claims.push({
          id: `claim-${++claimSeq}`,
          kind: 'coverage',
          text: `Syllabus coverage ${coverageMatch[1]}%`,
          claimedPct: Number(coverageMatch[1]),
        });
        continue;
      }
      const parts = rest.split('|').map((p) => p.trim());
      const topic = parts[0] ? findTopic(parts[0], topics) : undefined;
      if (!topic) {
        errors.push(`Claim references unknown topic: "${line}"`);
        continue;
      }
      const detail = (parts[1] ?? '').toLowerCase();
      const scoreMatch = detail.match(/(\d{1,3})\s*%/);
      const level = LEVELS.find((l) => detail.includes(l));
      if (scoreMatch) {
        claims.push({
          id: `claim-${++claimSeq}`,
          kind: 'score',
          topicId: topic.id,
          text: `${topic.title} score ${scoreMatch[1]}%`,
          claimedPct: Number(scoreMatch[1]),
        });
      } else if (level) {
        claims.push({
          id: `claim-${++claimSeq}`,
          kind: 'mastery',
          topicId: topic.id,
          text: `${topic.title}: ${level}`,
          claimedLevel: level,
        });
      } else {
        errors.push(`Could not read claim level or score: "${line}"`);
      }
      continue;
    }

    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 2) {
      errors.push(`Could not parse line (expected "Topic | correct/incorrect | ..."): "${line}"`);
      continue;
    }
    const topic = findTopic(parts[0], topics);
    if (!topic) {
      errors.push(`Unknown topic "${parts[0]}" in line: "${line}"`);
      continue;
    }
    const verdict = parts[1].toLowerCase();
    const correct = verdict.startsWith('correct') || verdict === 'right' || verdict === '✓';
    const incorrect = verdict.startsWith('incorrect') || verdict === 'wrong' || verdict === '✗' || verdict === 'x';
    if (!correct && !incorrect) {
      errors.push(`Expected correct/incorrect in line: "${line}"`);
      continue;
    }
    let hintsUsed = 0;
    let at = defaultDate;
    let note: string | undefined;
    for (const part of parts.slice(2)) {
      const hintsMatch = part.match(/hints?\s*=\s*(\d+)/i);
      const dateMatch = part.match(/(\d{4}-\d{2}-\d{2})/);
      if (hintsMatch) hintsUsed = Number(hintsMatch[1]);
      else if (dateMatch) at = dateMatch[1];
      else if (part) note = note ? `${note}; ${part}` : part;
    }
    attempts.push({
      id: `attempt-${++attemptSeq}`,
      topicId: topic.id,
      prompt: note ?? `Practice attempt on ${topic.title}`,
      correct,
      hintsUsed,
      at,
      note,
    });
  }

  return { attempts, claims, errors };
}
