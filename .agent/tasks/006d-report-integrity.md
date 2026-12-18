# Task 006d: make the held-out results reproducible and fix three report details

No model calls in this task except one Usage Savings API read. Do not change any prompt, maxTokens, reasoning effort, retrieval, screen, judge, check, gate or speculation setting. Do not rerun any replay. Do not edit `data/evals/heldout.json`, `data/positions/*` or anything under `data/replays/`.

## 1. Generate the held-out section from code

`data/evals/report.md` has a section "Held-out hearings (locked in task 006a, run once in 006c)" that was written by hand. `pipeline/src/eval.ts` rewrites the whole report, so the next `npm run eval` would drop it. Make `eval.ts` build that section from the files on disk: `data/evals/heldout.json` and the three held-out replay files that task 006c wrote under `data/replays/`. It must reproduce the same content: the H1 to H3 table with the prior used and caught yes or no, the recall line, the A to D line kept separate, the per-replay metrics table, and the full list of Position changed cards on the held-out replays (with current, prior and follow-up). Caught means a "Position changed" card whose prior is one of that case's accepted priors.

Then run the eval from cache only (no model calls, no `--fresh`) and check with a diff that the regenerated report matches the current one except for the commit citation in step 2. Report the diff. If any number differs, stop and report it rather than editing numbers by hand.

## 2. Fix the lock citation

The held-out file was first committed in commit `ba6c9ae` (task 006a), confirmed with `git log --follow -- data/evals/heldout.json` on a full clone (`git fetch --unshallow` first if the checkout is shallow). The report cites `d7498057...` instead. Cite `ba6c9ae` (full hash) and keep the `headCommit` `bdf7fc1...` line. Generate this from git at eval time if practical; otherwise a constant with a comment.

## 3. Explain the judge time change

In the comparison section of `report.md`, add a short paragraph comparing the 005e run and the latest Nov 30 run (task 006b): per-stage median ms, time to first token p50 and median completion tokens, from the replay files' metrics. State only what the numbers show (for example, if token counts are about the same while time to first token and stage times rose, say that the slower run produced about the same output more slowly). Do not guess at causes beyond the numbers. Generate it in `eval.ts` like the rest.

## 4. Refresh the savings figure

Re-query the Usage Savings API the same way `pipeline/src/savings.ts` does, update `data/evals/savings.json`, and let the report and README show the new total and read time. Update `video/src/facts.ts` only for values that changed, each with its source comment.

## 5. Run reports

`.agent/runs/<id>.md` reports were cut off at about 6 KB for runs 50231883083 and 50236711667. Find where the run report is written (the workflow or a script under `.agent/`) and raise or remove that cut so the final report is kept whole. Do not rewrite old run reports.

## Checks

Typecheck, all tests and the web build must pass. Add a pipeline test for the caught rule in step 1. Do not touch `video/SCRIPT.md`. No em or en dashes in new text. In your final report list every file changed.
