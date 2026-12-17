# Task 005d: dashes in model text, savings freshness, p95 spread, follow-up wording

Read `pipeline/src/gate.ts`, `pipeline/src/export-web.ts`, `pipeline/src/savings.ts`, `pipeline/src/eval.ts`, `web/src/screens/HowItWorks.tsx`, `web/src/screens/Replay.tsx`, `web/src/components/CardBody.tsx`, `data/evals/report.md` and `.agent/runs/50181072763.md` first. No new replay and no eval rerun: this task makes no chat/completions call. Do not change any prompt, `maxTokens`, retrieval, the screen, the judge, the check or the gate's verbatim checks.

## 1. Dashes in model-written text
The house rule bans em dashes and en dashes in project content, but text the model writes (21 of 79 follow-up questions in `web/public/data/replay.json`, and possibly other model-written fields the app shows, such as reasons) contains them. Quoted transcript text must stay character for character: it contains dashes such as "So—and".
- Add a function in `pipeline/src` that, given model-written text and the list of verbatim sentences it may quote (the card's earlier and current sentence texts), replaces U+2014 and U+2013 only outside those verbatim spans: a dash with spaces or none around it between two words becomes ", " (no double spaces, no space before the comma), and a dash between digits becomes "-". Unit-test it, including a follow-up that quotes "So—and we think that those things are clearly temporary." and must keep that quote unchanged.
- Apply it in `gate.ts` to every model-written string a card carries (follow-up and any other the app shows), and in `export-web.ts` to the same fields when exporting, so the committed replay data is cleaned without new model calls. Do not change any field holding transcript text.
- After `npm run export:web`, count U+2014 and U+2013 in `web/public/data/replay.json` outside transcript-text fields and report the count (it should be 0).

## 2. Follow-up wording
In `ensureChangedFollowUp`, say "you told this committee" only when the earlier sentence's hearing is from the same committee as the current hearing (compare the committee fields of both corpora); otherwise say "you testified". Update the unit test and add a case for each.

## 3. Savings freshness
Run `npm run savings` once (this is the Usage Savings API, not a model call). Keep the previous `data/evals/savings.json` values long enough to compare: store `queriedAt` and, if the new total equals the previous one exactly, `unchangedSincePrevious: true` with the previous `queriedAt`. The report and the app say when the figure was read, and say plainly when it has not moved since the previous read, since the API can lag. Then `npm run export:web`.

## 4. Spread and check timing
- In README Evaluation and in the app's line under time to card, give the p95 range across the three runs beside the p50 range (from `data/evals/run-spread.json`).
- Add the check stage's p50 and p95 time to first token to `stageTtftMs` from the run 1 replay events if the per-call `ttftMs` is already stored on check records; if it is not stored, leave it out and say so. Show it in the per-stage table and the report.

## 5. Report
Regenerate `data/evals/report.md` from the existing replays and cache (all cached, no new calls) so it includes the savings freshness line, the p95 spread and the dash count, and keep every other number unchanged. Say in the report that this task made no model calls.

Run typecheck, `npm test` and `npm run build -w web`. Report everything. Do not change any test to make it pass, except updating the follow-up test in section 2 and adding the new tests.
