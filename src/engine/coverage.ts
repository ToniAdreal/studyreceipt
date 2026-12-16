import type { CoverageResult, TopicEvidence } from './types';

/**
 * Coverage is computed against the syllabus checklist, weighted by topic
 * weight. "Touched" means at least one attempt; "evidenced" means at
 * least three attempts, the minimum volume the mastery rules treat as
 * real evidence rather than a single lucky answer.
 */
export function computeCoverage(evidence: TopicEvidence[]): CoverageResult {
  const totalWeight = evidence.reduce((sum, e) => sum + (e.topic.weight ?? 1), 0) || 1;
  const touched = evidence.filter((e) => e.attemptCount >= 1);
  const evidenced = evidence.filter((e) => e.attemptCount >= 3);
  const touchedWeight = touched.reduce((sum, e) => sum + (e.topic.weight ?? 1), 0);
  const evidencedWeight = evidenced.reduce((sum, e) => sum + (e.topic.weight ?? 1), 0);

  return {
    totalTopics: evidence.length,
    touchedTopics: touched.length,
    evidencedTopics: evidenced.length,
    coveragePct: Math.round((touchedWeight / totalWeight) * 100),
    evidencedPct: Math.round((evidencedWeight / totalWeight) * 100),
    untouched: evidence.filter((e) => e.attemptCount === 0).map((e) => e.topic.title),
  };
}
