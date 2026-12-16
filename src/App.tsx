import { useMemo, useState } from 'react';
import { Logo } from './components/Logo';
import { parseStudyLog } from './engine/parse';
import { buildReceipt, receiptToMarkdown, verifyReceipt } from './engine/receipt';
import { SAMPLE_LOG_TEXT, SAMPLE_NOW, SAMPLE_SYLLABUS_TITLE, SAMPLE_TOPICS } from './engine/sample';
import type { ClaimStatus, MasteryLevel, ReceiptVerification } from './engine/types';

const LEVEL_LABEL: Record<MasteryLevel, string> = {
  'not-started': 'Not started',
  learning: 'Learning',
  developing: 'Developing',
  proficient: 'Proficient',
  mastered: 'Mastered',
};

const STATUS_LABEL: Record<ClaimStatus, string> = {
  supported: 'Supported',
  unsupported: 'Unsupported',
  unverified: 'Unverified',
  contradicted: 'Contradicted',
};

function download(filename: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [logText, setLogText] = useState(SAMPLE_LOG_TEXT);
  const [studentLabel, setStudentLabel] = useState('Sample student');
  const [verification, setVerification] = useState<ReceiptVerification | null>(null);
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(
    () => parseStudyLog(logText, SAMPLE_TOPICS, SAMPLE_NOW),
    [logText],
  );
  const receipt = useMemo(
    () =>
      buildReceipt({
        studentLabel,
        syllabusTitle: SAMPLE_SYLLABUS_TITLE,
        topics: SAMPLE_TOPICS,
        attempts: parsed.attempts,
        claims: parsed.claims,
        now: SAMPLE_NOW,
      }),
    [parsed, studentLabel],
  );

  const runVerify = () => setVerification(verifyReceipt(receipt));
  const copyShare = async () => {
    await navigator.clipboard.writeText(receiptToMarkdown(receipt));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="page">
      <header className="hero">
        <Logo size={52} />
        <div>
          <h1>StudyReceipt</h1>
          <p className="tagline">Prove what you studied. Every level points at its evidence.</p>
          <p className="sub">
            Paste practice attempts and claims. StudyReceipt derives coverage and mastery from the
            evidence, schedules spaced review, flags claims the evidence cannot back, and seals it
            all in a receipt a teacher can verify. Fully offline, no account, no API key.
          </p>
        </div>
      </header>

      <div className="sample-banner" role="note">
        Sample data: the syllabus, attempts, and claims below are constructed for demonstration,
        including one exaggerated claim so the flags are visible. Edit the log and rebuild live.
      </div>

      <main className="grid">
        <section className="card" aria-label="Study log input">
          <h2>1. Your study log</h2>
          <label className="field">
            Student label
            <input value={studentLabel} onChange={(e) => setStudentLabel(e.target.value)} />
          </label>
          <p className="hint">
            One attempt per line: <code>Topic | correct | hints=0 | 2026-12-10 | note</code>.
            Claims: <code>claim: Topic | mastered</code>, <code>claim: Topic | score 90%</code>,{' '}
            <code>claim: coverage 80%</code>.
          </p>
          <textarea
            value={logText}
            onChange={(e) => {
              setLogText(e.target.value);
              setVerification(null);
            }}
            rows={18}
            spellCheck={false}
            aria-label="Study log"
          />
          {parsed.errors.length > 0 && (
            <div className="errors" role="alert">
              <strong>{parsed.errors.length} line(s) need attention:</strong>
              <ul>
                {parsed.errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}
          <button className="ghost" onClick={() => setLogText(SAMPLE_LOG_TEXT)}>
            Reset to sample log
          </button>
        </section>

        <section className="card" aria-label="Coverage and mastery">
          <h2>2. Coverage map &amp; mastery evidence</h2>
          <div className="coverage-head">
            <div className="big-number">{receipt.coverage.coveragePct}%</div>
            <div>
              <p>
                {receipt.coverage.touchedTopics} of {receipt.coverage.totalTopics} syllabus topics
                touched · {receipt.coverage.evidencedPct}% with 3+ attempts
              </p>
              <p className="muted">
                Overall hint-adjusted score {receipt.summary.overallScorePct}% over{' '}
                {receipt.summary.totalAttempts} attempts. Levels are derived, never self-reported.
              </p>
            </div>
          </div>
          <div className="topics">
            {receipt.topics.map((t) => (
              <article key={t.topic.id} className={`topic level-${t.level}`}>
                <header>
                  <h3>{t.topic.title}</h3>
                  <span className="badge">{LEVEL_LABEL[t.level]}</span>
                </header>
                <div className="bar" aria-hidden="true">
                  <div style={{ width: `${Math.round(t.score * 100)}%` }} />
                </div>
                <p className="topic-meta">
                  Score {Math.round(t.score * 100)}% · {t.correctCount}/{t.attemptCount} correct
                  {t.hintedCorrectCount > 0 ? ` (${t.hintedCorrectCount} with hints)` : ''}
                  {t.lastAttemptAt ? ` · last ${t.lastAttemptAt}` : ''}
                </p>
                <details>
                  <summary>How this level was derived</summary>
                  <ul>
                    {t.derivation.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ul>
                  {t.attempts.length > 0 && (
                    <ul className="attempts">
                      {t.attempts.map((a) => (
                        <li key={a.id}>
                          {a.at} — {a.correct ? '✓' : '✗'} {a.prompt}
                          {a.hintsUsed > 0 ? ` (hints: ${a.hintsUsed})` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </details>
              </article>
            ))}
          </div>
        </section>

        <section className="card" aria-label="Review queue">
          <h2>3. Spaced-repetition review queue</h2>
          <p className="muted">
            Derived from mastery level, correct streaks, and the latest attempt. An incorrect
            latest attempt pulls a topic due immediately.
          </p>
          <ol className="queue">
            {receipt.reviewQueue.map((r) => (
              <li key={r.topicId} className={r.overdueDays >= 0 ? 'due' : ''}>
                <div className="queue-top">
                  <strong>{r.title}</strong>
                  <span>
                    {r.overdueDays > 0
                      ? `${r.overdueDays} day${r.overdueDays === 1 ? '' : 's'} overdue`
                      : r.overdueDays === 0
                        ? 'Due today'
                        : `Due ${r.dueAt}`}
                  </span>
                </div>
                <p className="muted">{r.reason}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="card" aria-label="Claim checks">
          <h2>4. Claim checks</h2>
          <p className="muted">
            Every claim on the receipt is checked against the attempt evidence behind it. Supported
            claims pass; the rest carry a concrete fix.
          </p>
          {receipt.claimChecks.length === 0 && <p>No claims in the log yet.</p>}
          <ul className="claims">
            {receipt.claimChecks.map((c) => (
              <li key={c.claim.id} className={`claim status-${c.status}`}>
                <div className="queue-top">
                  <strong>“{c.claim.text}”</strong>
                  <span className="badge">{STATUS_LABEL[c.status]}</span>
                </div>
                <p>{c.evidence}</p>
                {c.fix && <p className="fix">Fix: {c.fix}</p>}
              </li>
            ))}
          </ul>
        </section>

        <section className="card receipt-card" aria-label="Shareable receipt">
          <h2>5. Shareable receipt</h2>
          <p className="muted">
            Sealed with a hash over the full receipt body. Verification recomputes the hash and
            re-derives every level, score, and claim status from the embedded attempts, so edits
            are caught even if the hash is recomputed.
          </p>
          <p className="hash">
            Receipt hash <code>{receipt.receiptHash}</code> · issued {receipt.generatedAt} ·{' '}
            {receipt.summary.supportedClaims} supported / {receipt.summary.flaggedClaims} flagged
            claims
          </p>
          <div className="actions">
            <button onClick={runVerify}>Verify receipt</button>
            <button onClick={copyShare}>{copied ? 'Copied ✓' : 'Copy share text'}</button>
            <button onClick={() => download('studyreceipt.md', receiptToMarkdown(receipt), 'text/markdown')}>
              Download Markdown
            </button>
            <button
              onClick={() => download('studyreceipt.json', JSON.stringify(receipt, null, 2), 'application/json')}
            >
              Download JSON
            </button>
          </div>
          {verification && (
            <div className={verification.ok ? 'verify ok' : 'verify fail'} role="status">
              {verification.ok ? (
                <p>✓ Verification passed: hash matches and every value recomputes from the attempt evidence.</p>
              ) : (
                <>
                  <p>✗ Verification failed:</p>
                  <ul>
                    {verification.problems.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          <details>
            <summary>Preview the shareable receipt</summary>
            <pre className="receipt-preview">{receiptToMarkdown(receipt)}</pre>
          </details>
        </section>
      </main>

      <footer>
        <p>
          Built for ConstructEd 2026. Deterministic engine: hint-adjusted scoring, evidence-gated
          mastery levels, spaced-repetition scheduling, and claim–evidence reconciliation. Sample
          data is constructed and labelled; no real student data is used.
        </p>
      </footer>
    </div>
  );
}
