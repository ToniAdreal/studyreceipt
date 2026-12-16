export type MasteryLevel =
  | 'not-started'
  | 'learning'
  | 'developing'
  | 'proficient'
  | 'mastered';

export const LEVEL_RANK: Record<MasteryLevel, number> = {
  'not-started': 0,
  learning: 1,
  developing: 2,
  proficient: 3,
  mastered: 4,
};

export interface SyllabusTopic {
  id: string;
  title: string;
  /** Relative syllabus weight; defaults to 1. */
  weight?: number;
}

export interface Attempt {
  id: string;
  topicId: string;
  prompt: string;
  correct: boolean;
  hintsUsed: number;
  /** ISO date (yyyy-mm-dd) or datetime. */
  at: string;
  note?: string;
}

export type ClaimKind = 'mastery' | 'score' | 'coverage';

export interface Claim {
  id: string;
  kind: ClaimKind;
  /** Topic id for mastery/score claims; omitted for coverage claims. */
  topicId?: string;
  text: string;
  claimedLevel?: MasteryLevel;
  claimedPct?: number;
}

export interface TopicEvidence {
  topic: SyllabusTopic;
  attempts: Attempt[];
  attemptCount: number;
  correctCount: number;
  hintedCorrectCount: number;
  /** Mean hint-adjusted attempt score, 0..1. */
  score: number;
  level: MasteryLevel;
  /** Consecutive correct attempts at the end of the log. */
  correctStreak: number;
  lastAttemptAt: string | null;
  lastAttemptCorrect: boolean | null;
  /** Human-readable derivation lines, so a teacher can audit the level. */
  derivation: string[];
}

export interface CoverageResult {
  totalTopics: number;
  touchedTopics: number;
  evidencedTopics: number;
  /** Weighted share of topics with at least one attempt, 0..100. */
  coveragePct: number;
  /** Weighted share of topics with at least 3 attempts, 0..100. */
  evidencedPct: number;
  untouched: string[];
}

export interface ReviewItem {
  topicId: string;
  title: string;
  level: MasteryLevel;
  /** ISO date the topic is next due. */
  dueAt: string;
  /** Days overdue relative to `now`; negative means not yet due. */
  overdueDays: number;
  intervalDays: number;
  reason: string;
}

export type ClaimStatus = 'supported' | 'unsupported' | 'unverified' | 'contradicted';

export interface ClaimCheck {
  claim: Claim;
  status: ClaimStatus;
  /** What the evidence actually shows. */
  evidence: string;
  /** Concrete fix when the claim overstates the evidence. */
  fix: string | null;
}

export interface StudyReceipt {
  version: 1;
  studentLabel: string;
  syllabusTitle: string;
  generatedAt: string;
  coverage: CoverageResult;
  topics: TopicEvidence[];
  reviewQueue: ReviewItem[];
  claimChecks: ClaimCheck[];
  summary: {
    totalAttempts: number;
    overallScorePct: number;
    masteredCount: number;
    dueNowCount: number;
    supportedClaims: number;
    flaggedClaims: number;
  };
  /** FNV-1a 64-bit hash over the canonical receipt body (excluding this field). */
  receiptHash: string;
}

export interface ReceiptVerification {
  ok: boolean;
  problems: string[];
}
