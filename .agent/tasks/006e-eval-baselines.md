# Task 006e: pin the comparison baselines and re-run the eval on the current record

Do not change any prompt, maxTokens, reasoning effort, retrieval, screen, judge, check, gate or speculation setting. Do not edit `data/evals/heldout.json`, `data/positions/*`, or the replay files under `data/replays/` that already exist. Do not rerun any held-out replay or the Nov 30, 2021 fresh replay.

## 1. Pin the comparison baselines in `pipeline/src/eval.ts`

The report's comparison now reads "previous" values from `HEAD:data/evals/results.json`, so after task 006b the "Task 005e" column, the plain comparison paragraph and the "Cards that were Position changed in the previous fresh run" section show 006b values against themselves (for example the 005e column says p50 7764 and 13 Position changed, but the 005e figures were p50 5658, p95 12725, 12 Position changed, 131 of 215 escalated). Fix this so every baseline is named and fixed:

- The "Task 005e" column and the plain comparison paragraph read `git show 260fc67:data/evals/results.json` (commit 260fc67 is task 005e). Fetch full history first if the checkout is shallow.
- Add a "Task 006b" column read from `git show e665118:data/evals/results.json` (commit e665118 is task 006b, the fresh run in `data/replays/CHRG-117shrg52248-powell-fresh.json`).
- "This run" is this eval (task 006e). No section header or label may name a task number that does not match where its numbers come from; replace hard-coded "(006b)" labels with labels built from the source.
- "Cards that were Position changed in the previous fresh run and are not now" compares `data/replays/CHRG-117shrg52248-powell-fresh.json` (006b fresh run) with `data/replays/CHRG-117shrg52248-powell-fresh-005c.json` (the fresh run made in task 005c and shown through task 005e), naming both files. Expected from the files: s00177 dropped; s00379 and s00545 new.
- Where the report calls `fresh-005c.json` "the 005e run", say "the fresh run made in task 005c and shown through task 005e".
- Remove the separate "Comparison with previous run" section, since the pinned table replaces it, or pin it to commit 260fc67 with that label. Pick one and say which.

## 2. Re-run the eval on the current record

Task 006c added the two House hearings to `data/positions/*`, so every session dated after Dec 1, 2021 now has a larger record and its retrieval changed. The A to D, synthetic and control numbers in the report were computed with the positions from commit e665118. Run `npm run eval` on the current positions. Calls that are not in the cache go to Nexus Auto as usual. Do not pass `--fresh`; only the requests that changed should miss the cache. If the Nexus 5-hour cap stops it, resume from cache after the reset rather than starting over.

Report, in a new report section "Eval on the current record (task 006e)": catches A to D with prior used, synthetic correct, control Position changed counts, and how each differs from the task 006b eval (positions from e665118), case by case. State plainly that no setting was changed, only the record grew. Every headline figure in README.md and `video/src/facts.ts` must match this eval; update them with source comments where they change. Held-out results stay as reported in 006c and keep their own section; do not merge them with A to D.

## 3. Checks

Typecheck, all tests and the web build must pass. Add a test that the comparison baselines come from the named commits (mock the git read). Do not touch `video/SCRIPT.md`. No em or en dashes in new text. In your final report list every file changed and every number that changed in README.md or facts.ts.
