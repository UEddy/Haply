# Task 004f: the web replay comes from an uncached run

Read `pipeline/src/replay.ts`, `pipeline/src/export-web.ts`, `pipeline/src/eval.ts`, `web/` and `.agent/runs/50061339881.md` first. Every model call stays on `auto`. Do not change the check, the judge, the screen or any prompt.

## Why
Task 004e measured latency on a fresh Nov 30, 2021 replay, but the cached eval then overwrote `data/replays/CHRG-117shrg52248-powell-auto.json`, and `npm run export:web` read that file. The web replay now shows cached timings (the demo card has `msToCard` 43) and null p50 and p95. People watching the replay must see the time each card really took.

## 1. Keep the fresh replay in its own file
When `replay.ts` runs with `--fresh`, write the result to `data/replays/<package>-<speaker>-fresh.json` instead of the `-auto.json` file. A run without `--fresh` keeps writing `-auto.json` as now. The eval keeps reading what it reads now.

## 2. Export from the fresh file
`export-web.ts` reads `data/replays/CHRG-117shrg52248-powell-fresh.json` and fails with a clear error if it is missing or if any of its calls were cached. Card `msToCard`, `appearAt` and the exported metrics come from that file unchanged.

## 3. Run
Run `npm run replay` for CHRG-117shrg52248 Powell with `--fresh` once, then `npm run export:web`. Do not rerun the eval. Add a short section to `data/evals/report.md` named "Web replay (uncached run)" with: the run date, calls, escalation, p50 and p95 ms to card, how many cards appeared before the answer ended out of how many timed, the sum of `usage.cost` for the run, the models served with counts, and every Position changed card with both quotes, its `msToCard` and its follow-up. Say plainly whether the card for "I think it is probably a good time to retire that word" against "So—and we think that those things are clearly temporary." is present, and its `msToCard`.

## 4. Note on two synthetic cases
Add one paragraph under the synthetic section of `data/evals/report.md`: the synthetic cases are dated 2022-12-01, after the Nov 30, 2021 hearing, so for `syn-c02` and `syn-c08` the record already holds "I think it is probably a good time to retire that word" and the check matched against it. Do not change the synthetic cases, their expected labels or the scoring.

If the run hits the Nexus usage cap (HTTP 402), stop, report what finished, and end. Do not retry in a loop.

Run typecheck and `npm test`. Report everything. Do not change any test to make it pass, except a web test fixture that must now read the fresh file; say so if you do.
