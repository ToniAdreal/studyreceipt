# StudyReceipt

**Prove what you studied. Every level points at its evidence.**

Built for [ConstructEd 2026](https://constructed-2026.devpost.com/) (LeapOn, Devpost).

## The problem

Study trackers record that a student *says* they studied. Grades record what a test measured once. Neither answers the question teachers and students actually argue about: **what does the evidence show?** A student claims "I've mastered quadratics"; the practice log shows two attempts, one wrong, one right with two hints. Self-reported progress inflates, review happens by gut feel, and nobody can replay how a mastery claim was earned.

## What StudyReceipt does

Paste a study log (practice attempts plus the claims you want to make). StudyReceipt produces a verifiable receipt:

1. **Coverage map** — syllabus topics checked against attempt evidence, weighted by topic weight. "Touched" (1+ attempts) and "evidenced" (3+ attempts) coverage are reported separately, so one lucky answer cannot masquerade as coverage.
2. **Mastery evidence** — each topic's level (not-started → learning → developing → proficient → mastered) is *derived*, never self-reported. Attempts score hint-adjusted (unaided correct = 100, correct with 1 hint = 60, correct with 2+ hints = 35, incorrect = 0). Mastered requires score ≥ 85%, at least 4 attempts, and a latest unaided correct attempt. Every level ships with its derivation lines and the attempt list behind it.
3. **Spaced-repetition review queue** — intervals grow with level (1/2/4/7 days), stretch 1.5× on a 3+ correct streak, and collapse to "due now" after an incorrect latest attempt. The queue is deterministic: same evidence, same schedule.
4. **Claim checks** — every claim on the receipt ("Quadratics: mastered", "Linear Equations score 95%", "Syllabus coverage 100%") is reconciled against the evidence and marked **supported**, **unsupported**, **unverified**, or **contradicted**, each with the evidence value and a concrete fix.
5. **Shareable, sealed receipt** — Markdown/JSON export sealed with a hash over the full body. Verification recomputes the hash *and* re-derives every level, score, and claim status from the embedded attempts, so editing a level is caught even if the hash is recomputed.

Everything runs locally in the browser. No account, no API key, no upload.

## Sample data

The built-in sample (Algebra Foundations syllabus, 16 attempts, 4 claims) is **constructed for demonstration and labelled as sample** in the UI. It deliberately includes an exaggerated claim ("Quadratics: mastered" on 2 weak attempts) and a false "coverage 100%" claim (Exponents & Roots is untouched) so the flags are visible. No real student data is used anywhere.

## Run it

```bash
npm install
npm run dev     # local demo
npm test        # engine test suite
npm run build   # production build
```

## Log format

One attempt per line:

```
Fractions | correct | hints=0 | 2026-12-10 | Add 3/4 + 5/6
Fractions | incorrect | hints=1 | 2026-12-11
claim: Fractions | mastered
claim: Quadratics | score 90%
claim: coverage 80%
```

Topic names match syllabus titles case-insensitively. Unknown topics and malformed lines are reported in the UI, never silently dropped.

## Architecture

- `src/engine/mastery.ts` — hint-adjusted scoring and evidence-gated level derivation
- `src/engine/coverage.ts` — weighted touched/evidenced coverage
- `src/engine/schedule.ts` — deterministic spaced-repetition scheduling (injected `now`)
- `src/engine/claims.ts` — claim–evidence reconciliation
- `src/engine/receipt.ts` — receipt assembly, FNV-1a 64-bit sealing, two-way verification, Markdown export
- `src/engine/parse.ts` — tolerant study-log parser
- `src/engine/sample.ts` — labelled constructed sample data
- `test/` — Vitest suites for mastery, coverage, scheduling, claims, receipt tamper cases, and parsing

## Evaluation

The engine is verified by its test suite: level derivation boundaries (including the "high score but hinted latest attempt stays proficient" case), weighted coverage, schedule determinism and overdue ordering, all four claim statuses, and receipt tamper cases (edited level, rehashed edit caught by re-derivation, edited attempt). All numbers shown in the demo come from the real engine running on the labelled sample log.

## AI disclosure

AI assistance (coding agents) was used to build this project, as explicitly permitted by ConstructEd 2026 rules. The engine logic, thresholds, and sample data were designed for this submission; all test results are from commands actually run. The sample student data is synthetic and labelled as such.

## License

MIT
