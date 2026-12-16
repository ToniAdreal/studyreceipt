import { LEVEL_RANK, type Claim, type ClaimCheck, type CoverageResult, type TopicEvidence } from './types';

/**
 * Claim–evidence reconciliation. Every claim a student writes on the
 * receipt is checked against the attempt evidence behind it:
 * - supported: the evidence meets or beats the claim
 * - unsupported: the claim is modest but the evidence is too thin to prove it
 * - unverified: no evidence exists for the claim at all
 * - contradicted: the evidence shows materially less than claimed
 */

function checkMasteryClaim(claim: Claim, evidence: TopicEvidence | undefined): ClaimCheck {
  if (!evidence || evidence.attemptCount === 0) {
    return {
      claim,
      status: 'unverified',
      evidence: 'No attempts recorded for this topic.',
      fix: 'Record at least 3 practice attempts on this topic before claiming a level.',
    };
  }
  const claimed = claim.claimedLevel ?? 'learning';
  const claimedRank = LEVEL_RANK[claimed];
  const derivedRank = LEVEL_RANK[evidence.level];
  const pct = Math.round(evidence.score * 100);
  const evidenceText =
    `${evidence.attemptCount} attempts, hint-adjusted score ${pct}%, derived level "${evidence.level}".`;

  if (claimedRank <= derivedRank) {
    return { claim, status: 'supported', evidence: evidenceText, fix: null };
  }
  if (claimedRank - derivedRank >= 2 || (claimed === 'mastered' && evidence.score < 0.65)) {
    return {
      claim,
      status: 'contradicted',
      evidence: evidenceText,
      fix: `Claim "${evidence.level}" instead, or add unaided correct attempts until the score reaches the "${claimed}" bar.`,
    };
  }
  if (evidence.attemptCount < 3) {
    return {
      claim,
      status: 'unsupported',
      evidence: evidenceText + ' Fewer than 3 attempts cannot prove this level yet.',
      fix: 'Add more attempts. Levels above "developing" need at least 3 attempts of evidence.',
    };
  }
  return {
    claim,
    status: 'unsupported',
    evidence: evidenceText,
    fix: `The evidence supports "${evidence.level}". One more unaided correct attempt may close the gap.`,
  };
}

function checkScoreClaim(claim: Claim, evidence: TopicEvidence | undefined): ClaimCheck {
  if (!evidence || evidence.attemptCount === 0) {
    return {
      claim,
      status: 'unverified',
      evidence: 'No attempts recorded for this topic.',
      fix: 'Record practice attempts so the score can be computed from evidence.',
    };
  }
  const derivedPct = Math.round(evidence.score * 100);
  const claimedPct = claim.claimedPct ?? 0;
  const evidenceText = `Hint-adjusted score from ${evidence.attemptCount} attempts is ${derivedPct}%.`;
  const gap = claimedPct - derivedPct;
  if (gap <= 5) return { claim, status: 'supported', evidence: evidenceText, fix: null };
  if (gap > 15) {
    return {
      claim,
      status: 'contradicted',
      evidence: evidenceText,
      fix: `Report ${derivedPct}% (the evidence value), or keep practicing and re-issue the receipt.`,
    };
  }
  return {
    claim,
    status: 'unsupported',
    evidence: evidenceText,
    fix: `The claim runs ${gap} points ahead of the evidence. Report ${derivedPct}% or add stronger attempts.`,
  };
}

function checkCoverageClaim(claim: Claim, coverage: CoverageResult): ClaimCheck {
  const claimedPct = claim.claimedPct ?? 0;
  const evidenceText =
    `${coverage.touchedTopics} of ${coverage.totalTopics} syllabus topics have attempts ` +
    `(weighted coverage ${coverage.coveragePct}%).`;
  const gap = claimedPct - coverage.coveragePct;
  if (gap <= 5) return { claim, status: 'supported', evidence: evidenceText, fix: null };
  if (gap > 15) {
    return {
      claim,
      status: 'contradicted',
      evidence: evidenceText,
      fix: `Untouched topics: ${coverage.untouched.join(', ') || 'none'}. Study them or report ${coverage.coveragePct}%.`,
    };
  }
  return {
    claim,
    status: 'unsupported',
    evidence: evidenceText,
    fix: `Report ${coverage.coveragePct}% coverage, the value the attempt log supports.`,
  };
}

export function checkClaims(
  claims: Claim[],
  evidence: TopicEvidence[],
  coverage: CoverageResult,
): ClaimCheck[] {
  const byTopic = new Map(evidence.map((e) => [e.topic.id, e]));
  return claims.map((claim) => {
    if (claim.kind === 'coverage') return checkCoverageClaim(claim, coverage);
    const ev = claim.topicId ? byTopic.get(claim.topicId) : undefined;
    if (claim.kind === 'score') return checkScoreClaim(claim, ev);
    return checkMasteryClaim(claim, ev);
  });
}
