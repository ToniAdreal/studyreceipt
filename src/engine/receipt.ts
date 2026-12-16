import { checkClaims } from './claims';
import { computeCoverage } from './coverage';
import { deriveTopicEvidence } from './mastery';
import { buildReviewQueue } from './schedule';
import type {
  Attempt,
  Claim,
  ReceiptVerification,
  StudyReceipt,
  SyllabusTopic,
} from './types';

/** Canonical JSON: stable key order so the hash is reproducible anywhere. */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalStringify(v)}`).join(',')}}`;
}

/** FNV-1a 64-bit hash, hex. Deterministic in browser and tests alike. */
export function fnv1a64(text: string): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  for (let i = 0; i < text.length; i++) {
    hash ^= BigInt(text.charCodeAt(i));
    hash = (hash * prime) & mask;
  }
  return hash.toString(16).padStart(16, '0');
}

export interface ReceiptInput {
  studentLabel: string;
  syllabusTitle: string;
  topics: SyllabusTopic[];
  attempts: Attempt[];
  claims: Claim[];
  /** ISO date used as "today" for scheduling; injected for reproducibility. */
  now: string;
}

export function buildReceipt(input: ReceiptInput): StudyReceipt {
  const evidence = input.topics.map((t) => deriveTopicEvidence(t, input.attempts));
  const coverage = computeCoverage(evidence);
  const reviewQueue = buildReviewQueue(evidence, input.now);
  const claimChecks = checkClaims(input.claims, evidence, coverage);

  const totalAttempts = evidence.reduce((s, e) => s + e.attemptCount, 0);
  const weightedScore =
    totalAttempts === 0
      ? 0
      : evidence.reduce((s, e) => s + e.score * e.attemptCount, 0) / totalAttempts;

  const body = {
    version: 1 as const,
    studentLabel: input.studentLabel,
    syllabusTitle: input.syllabusTitle,
    generatedAt: input.now,
    coverage,
    topics: evidence,
    reviewQueue,
    claimChecks,
    summary: {
      totalAttempts,
      overallScorePct: Math.round(weightedScore * 100),
      masteredCount: evidence.filter((e) => e.level === 'mastered').length,
      dueNowCount: reviewQueue.filter((r) => r.overdueDays >= 0).length,
      supportedClaims: claimChecks.filter((c) => c.status === 'supported').length,
      flaggedClaims: claimChecks.filter((c) => c.status !== 'supported').length,
    },
  };

  return { ...body, receiptHash: fnv1a64(canonicalStringify(body)) };
}

/**
 * Verify a receipt two ways: the hash must match the body, and every
 * derived value must recompute from the embedded attempt evidence.
 * Editing a level, a score, or an attempt without recomputing breaks it;
 * editing and rehashing still breaks it, because re-derivation disagrees.
 */
export function verifyReceipt(receipt: StudyReceipt): ReceiptVerification {
  const problems: string[] = [];
  const { receiptHash, ...body } = receipt;
  const recomputed = fnv1a64(canonicalStringify(body));
  if (recomputed !== receiptHash) {
    problems.push('Receipt hash does not match the receipt body. The receipt was edited after issue.');
  }

  const attempts = receipt.topics.flatMap((t) => t.attempts);
  const topics = receipt.topics.map((t) => t.topic);
  const claims = receipt.claimChecks.map((c) => c.claim);
  const rebuilt = buildReceipt({
    studentLabel: receipt.studentLabel,
    syllabusTitle: receipt.syllabusTitle,
    topics,
    attempts,
    claims,
    now: receipt.generatedAt,
  });

  for (const t of receipt.topics) {
    const r = rebuilt.topics.find((x) => x.topic.id === t.topic.id);
    if (!r) continue;
    if (r.level !== t.level) {
      problems.push(`Topic "${t.topic.title}": level "${t.level}" does not recompute from its attempts (evidence gives "${r.level}").`);
    }
    if (Math.abs(r.score - t.score) > 1e-9) {
      problems.push(`Topic "${t.topic.title}": score does not recompute from its attempts.`);
    }
  }
  if (rebuilt.coverage.coveragePct !== receipt.coverage.coveragePct) {
    problems.push('Coverage percentage does not recompute from the topic evidence.');
  }
  for (const c of receipt.claimChecks) {
    const r = rebuilt.claimChecks.find((x) => x.claim.id === c.claim.id);
    if (r && r.status !== c.status) {
      problems.push(`Claim "${c.claim.text}": status "${c.status}" does not recompute (evidence gives "${r.status}").`);
    }
  }

  return { ok: problems.length === 0, problems };
}

/** Shareable Markdown receipt a teacher can read without the app. */
export function receiptToMarkdown(receipt: StudyReceipt): string {
  const lines: string[] = [];
  lines.push(`# StudyReceipt — ${receipt.syllabusTitle}`);
  lines.push('');
  lines.push(`Student: ${receipt.studentLabel} · Issued: ${receipt.generatedAt} · Receipt hash: \`${receipt.receiptHash}\``);
  lines.push('');
  lines.push(
    `Coverage: ${receipt.coverage.coveragePct}% of syllabus topics touched ` +
      `(${receipt.coverage.touchedTopics}/${receipt.coverage.totalTopics}), ` +
      `${receipt.coverage.evidencedPct}% with 3+ attempts. ` +
      `Overall hint-adjusted score: ${receipt.summary.overallScorePct}% over ${receipt.summary.totalAttempts} attempts.`,
  );
  lines.push('');
  lines.push('## Topic evidence');
  for (const t of receipt.topics) {
    lines.push(
      `- **${t.topic.title}** — ${t.level}, score ${Math.round(t.score * 100)}%, ` +
        `${t.correctCount}/${t.attemptCount} correct` +
        (t.hintedCorrectCount > 0 ? ` (${t.hintedCorrectCount} with hints)` : '') +
        (t.lastAttemptAt ? `, last attempt ${t.lastAttemptAt}` : ''),
    );
  }
  lines.push('');
  lines.push('## Review queue');
  for (const r of receipt.reviewQueue) {
    lines.push(`- ${r.title}: due ${r.dueAt} (${r.reason})`);
  }
  lines.push('');
  lines.push('## Claim checks');
  for (const c of receipt.claimChecks) {
    lines.push(`- [${c.status.toUpperCase()}] "${c.claim.text}" — ${c.evidence}${c.fix ? ` Fix: ${c.fix}` : ''}`);
  }
  lines.push('');
  lines.push('Levels and scores are derived from the attempt evidence above, not self-reported. Verify by recomputing the receipt hash and re-deriving each level from its attempts.');
  return lines.join('\n');
}
