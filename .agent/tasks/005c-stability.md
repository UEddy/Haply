# Task 005c: stability over three runs, a fresh no-screen comparison, streaming probe, better follow-ups

Read `pipeline/src/nexus.ts`, `pipeline/src/match.ts`, `pipeline/src/gate.ts`, `pipeline/src/replay.ts`, `pipeline/src/eval.ts`, `pipeline/src/export-web.ts`, `web/src/screens/HowItWorks.tsx`, `data/evals/report.md`, `video/src/facts.ts`, `video/SCRIPT.md` and `.agent/runs/50176365600.md` first. Every model call stays on `auto`. Do not change any prompt wording, any `maxTokens`, retrieval, the screen, the judge or the check.

## Why
- Position changed counts on the Nov 30 replay moved between 12, 13 and 17 across single runs, so nobody can tell signal from run-to-run noise.
- The "Screen vs every sentence to the judge" section compares against a no-screen run made with older code (before 005 and 005b), so its ratios no longer describe the build.
- `report.md` gives different "sent to the judge" counts for the same run in different sections (for example 129 and 126); every count for one run must agree.
- `ttftMs` is null on every call because nothing streams.
- 6 of 17 Position changed cards in the 005 run used the fallback follow-up "Do you still stand by that?" (`ensureChangedFollowUp` in `gate.ts`), which does not use the current quote.
- The app shows the Savings `basis` as raw JSON. The video facts and script still carry numbers from an older run (58.6%, $0.42, 10.1 s, 6.3 s).

## 1. Better fallback follow-up
`ensureChangedFollowUp` gets the current sentence text too. When the judge's follow-up does not contain the earlier sentence and its date, use exactly: `On {date}, you told this committee: "{earlier sentence}" Today you said: "{current sentence}" What changed?` with both sentences verbatim. Add a unit test for it. No model call.

## 2. Streaming probe
Write `pipeline/src/probe-stream.ts` (`npm run probe:stream`): send 6 screen requests and 2 judge requests rebuilt from the current fresh replay, uncached, with `"stream": true` (and `"stream_options": {"include_usage": true}` if the response without it has no usage). Record per request: HTTP status, whether a final chunk carried `usage` and whether it included `cost`, served model, time to the first chunk that carries content or reasoning text, total ms, and whether the concatenated content parses as the same JSON shape. Write `data/evals/probe-stream.json` and a table in the report. Never write the key.

Switch `chat` to streaming for every call only if all 8 returned 200, every one carried `usage` with `cost` and the served model, and every content parsed. Then record `ttftMs` (first content or reasoning chunk) on every uncached call, add p50 and p95 `ttftMs` for screen and judge to the per-stage table and the app, and keep everything else the same, including the cache format (cache the final content and usage). If any condition fails, keep non-streaming, leave `ttftMs` null, and say which condition failed.

## 3. Runs
In this order:
1. `npm run probe:stream`.
2. The fresh replay of CHRG-117shrg52248 Powell three times with `--fresh`. Add a `--run-label <name>` flag so runs 2 and 3 write `data/replays/CHRG-117shrg52248-powell-fresh-run2.json` and `-run3.json`; run 1 overwrites the usual fresh file, which stays the one the app and README use. `export-web.ts` reads only the usual file.
3. The no-screen replay once with `--fresh --no-screen`, overwriting `data/replays/CHRG-117shrg52248-powell-noscreen-fresh.json`.
4. The full eval from the cache as usual, then `npm run savings` and `npm run export:web`.

If the usage cap (HTTP 402) is hit, stop calling the API, write what finished with a clear note of what did not run, and end. Do not retry in a loop.

## 4. Report
- New section "Run-to-run spread (three fresh runs, Nov 30, 2021)": a table with one column per run and min, max and median for: sentences sent to the judge, cards, Position changed cards, p50 and p95 ms to card, cards before the answer ended, calls, sum of `usage.cost`, models served. Then list each Position changed card with how many of the three runs produced it (both quotes once).
- Replace the numbers in "Screen vs every sentence to the judge (Nov 30, 2021)" with run 1 against the new no-screen run, same rows and ratios as before. Keep one sentence saying the earlier comparison (Dec 17, before task 005) found the no-screen run cost 1.20x, and that this one replaces it.
- Make every count for one run agree across sections. If two sections count different things, name the difference in the row label.
- Extend the comparison table with this run. Report regressions plainly against 005b (p50 5258 ms, p95 12813 ms, 81 cards, 12 Position changed, catches 2 of 4, synthetic 21 of 24, controls 6 and 0). Do not tune anything to recover a case.

## 5. App
- Show the Savings basis in words, for example "baseline: claude-opus-5-5 (Anthropic) list prices", built from the fields of `basis`, with no JSON.
- In the per-stage table add a median completion tokens column for screen, judge and check.
- Add one line under the time-to-card figures with the spread across the three runs (min to max of p50 and of Position changed cards), labelled as three uncached runs.

## 6. README and video numbers
- Update README Evaluation numbers from run 1, add one line with the three-run spread, and update the no-screen comparison if the README mentions it.
- Update `video/src/facts.ts` values from run 1 and the report, each with its source comment in the same style as now (escalation rate, cost per hour of hearing video using the clock in the replay, p50 time to card, the "retire that word" card's `msToCard`, catch rate). In `video/SCRIPT.md`, change only the figures that come from those facts so the spoken numbers match (for example "about 59 percent" and "about 42 cents"), and keep every other word.

Run typecheck, `npm test` and `npm run build -w web`. Report everything, including what did not change. Do not change any test to make it pass, except adding the new one in section 1.
