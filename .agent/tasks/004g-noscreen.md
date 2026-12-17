# Task 004g: screened run vs every sentence to the judge

Read `pipeline/src/match.ts`, `pipeline/src/replay.ts`, `pipeline/src/export-web.ts`, `data/evals/report.md` and `.agent/runs/50062668366.md` first. Every model call stays on `auto`. Do not change any prompt, the judge, the check, the gate, retrieval or the screen.

## Why
Nexus Pro cannot pin a fixed model, so the cost comparison is Haply as built (screen every sentence, escalate only positional ones) against the same pipeline with no screen, where every sentence goes to retrieval and the judge. The point is to show what the screen saves in calls, tokens, time and cost, and what it costs in cards.

## 1. A no-screen mode
Add a `--no-screen` flag to `replay.ts`, used only together with `--fresh`. In that mode `processSentence` makes no screen call; every sentence is treated as positional and retrieval runs with the speaker's full canonical topic list (`args.topics`) in place of the screen's topics. Everything after retrieval is unchanged. The result is written to `data/replays/<package>-<speaker>-noscreen-fresh.json`. Without `--no-screen`, behaviour and file names stay exactly as now. `export-web.ts` must never read the no-screen file.

## 2. Run
Run `npm run replay` for CHRG-117shrg52248 Powell with `--fresh --no-screen` once. Do not rerun the screened replay, the eval or `export:web`; compare against the existing `data/replays/CHRG-117shrg52248-powell-fresh.json`.

## 3. Report
Add a section to `data/evals/report.md` named "Screen vs every sentence to the judge (Nov 30, 2021)" with a table, screened run against no-screen run, of: run date; calls; prompt, completion and total tokens; sum of `usage.cost`; sentences sent to the judge; p50 and p95 ms to card; cards that appeared before the answer ended out of cards timed; cards by label; models served with counts. Add the ratio of no-screen to screened for calls, total tokens and `usage.cost`. Then list Position changed cards that appear in only one of the two runs (both quotes each), and say whether the "retire that word" card against "So—and we think that those things are clearly temporary." appears in the no-screen run and its `msToCard`. Say in one sentence that the no-screen run used the full topic list for retrieval because there is no screen to supply topics.

If the run hits the Nexus usage cap (HTTP 402), stop calling the API, write whatever finished with a clear note that the no-screen run is partial, and end. Do not retry in a loop.

Run typecheck and `npm test`. Report everything. Do not change any test to make it pass.
