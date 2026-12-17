# Task 005: honest cost and latency on screen, a stricter Position changed card, savings

Read `pipeline/src/nexus.ts`, `pipeline/src/match.ts`, `pipeline/src/replay.ts`, `pipeline/src/eval.ts`, `pipeline/src/export-web.ts`, `web/src/screens/HowItWorks.tsx`, `web/src/types.ts`, `README.md` and `data/evals/report.md` first. Every model call stays on `auto`. Do not change the screen prompt, the judge prompt, retrieval or the gate unless a section below says so.

## Why
A review of the build found five gaps:
- The README says the web app shows cost per hearing hour, but the app shows no cost at all, and `metrics.totalCost` and `metrics.costPerHearingHour` are null in the fresh replay.
- Time to card (p50 10.1 s) is measured from when a sentence is handed to the pipeline, so it includes time spent waiting for a free slot in the semaphore (8 calls in flight) while the replay pushes every sentence at once. A live hearing delivers sentences at speaking pace. Nobody can tell from the report how much of the 10.1 s is waiting and how much is work.
- Some Position changed cards rest on a current sentence that states no position by itself ("You asked about the taper, so yes.", CHRG-117shrg52248-s00546) or differ from the earlier sentence only in wording (for example "highest priority" against "number one priority").
- The judge call for CHRG-117shrg52248-s00544 failed to parse in the fresh replay even after the retries in `chatJson`.
- The Nexus Usage Savings figures (baseline cost, estimated savings) are queried but not parsed or shown.

## 1. Queue wait and per-stage timing
- In `nexus.ts`, record for every call `queueMs`: the time from asking the semaphore for a slot to getting it. Cached calls get `queueMs` 0. Keep `ms` as it is now (time of the HTTP call only); check that it does not already include queue time and say in the report what you found.
- Add a `--concurrency N` flag to `replay.ts` (default 8, the current value) that sets the semaphore size for that run.
- On every replay event, store `queueMs` (sum over the event's calls) and `msToCardWork` = `msToCard` minus the queue time spent before the card existed. Keep `msToCard` unchanged.
- In replay metrics add: `p50MsToCardWork`, `p95MsToCardWork`, `cardsBeatingAnswerWork` (same rule as `beatsTheAnswer`, using `msToCardWork`), and `stageMs`: the median and p95 of `ms` for screen, retrieval, judge, check and gate, and of `queueMs` per event. If retrieval or the gate makes no model call, time it with `performance.now()`.

## 2. Cost in the metrics
- Set `metrics.totalCost` to the sum of `usage.cost` over the run's calls (the value now called `perCallCostSum`), `metrics.costPerHearingHour` to that sum divided by the hearing's duration in hours from the replay timeline, and add `metrics.costPerCard` (sum divided by cards). Leave any of them null when a call in the run had no `usage.cost`, and say so.

## 3. Show it in the app
- `export-web.ts` copies the new metrics into `web/public/data/replay.json` (cost fields, the work-time fields, `stageMs`). Add them to `web/src/types.ts`.
- On the How it works screen, next to the existing escalation and time-to-card figures, show: cost of the run, cost per hearing hour, cost per card, p50 and p95 time to card both ways (labelled "including queue" and "work only, queue excluded"), and a small per-stage table (screen, retrieval, judge, check, gate, queue: median and p95). Each figure names its source in a short line, for example "sum of usage.cost, 484 calls". Reuse the existing metric styles; no new dependencies. Show "not measured" for a null value, as the screen already does.

## 4. Stricter Position changed
In `checkRelation`, keep every 004e input, the system message, maxTokens and temperature. In the user message, insert these two questions before the line "Then pick the one relation that fits best:", and add the two fields to the JSON line:

```
Next, answer two questions about the last line of the current statement:
- "currentStatesView": true if the last line itself states the speaker's view, expectation, judgment or plan in its own words (words such as "that" or "it" may point to earlier lines). false if it only agrees with, confirms or answers the question, for example "yes", "that's right" or "so yes", without stating the view.
- "wordingOnly": true if the two last lines say the same thing in different words, so that the speaker's position on the point did not change.
```

Return JSON line becomes: `{"earlierKind": "view" | "report", "currentStatesView": boolean, "wordingOnly": boolean, "relation": ..., "earlierPhrase": string, "currentPhrase": string, "reason": string}`.

Keep the card as Position changed only when every 004e condition holds and `currentStatesView` is exactly `true` and `wordingOnly` is exactly `false`. A missing or non-boolean value counts as failing. Everything else falls back exactly as in 004e. Store both fields on the event.

## 5. The s00544 parse failure
Find why the judge call for CHRG-117shrg52248-s00544 did not parse (look at the cached responses for that call: finish reason, content length, what the content looks like). Fix the cause in `chatJson` or `extractJson` only if it is a general parsing or token-limit problem that could hit any call, not a special case for this sentence. Say in the report what the cause was and what you changed. If you cannot tell, say so and change nothing.

## 6. Nexus Usage Savings
Extend `queryUsageSavings` to parse, for the `total` and each row: `actualTotalCost`, `baselineCost` and `estimatedSavings` (Money: units plus nanos, with currencyCode), `estimatedSavingsFraction`, `cacheHitRateFraction`, input, cache-read, cache-write and output tokens, plus the response's `basis`. These are the field names in Fireworks' Query Usage Savings reference: the response has `usageSavings` (rows), `total`, `totalSize`, `nextPageToken` and `basis`; each row has `dimensions`, `actualTotalCost`, `baselineCost`, `estimatedSavings`, `estimatedSavingsFraction`, `cacheHitRateFraction`, `inputTokens`, `cacheReadInputTokens`, `cacheWriteInputTokens` and `outputTokens` (token counts come as strings). Request dates are `startDate` and `endDate` as `{year, month, day}`, with `endDate` the day after the last day. If a real response differs, go by the response and say so. Do not pass a `baseline`; use the API's default, and record the `basis` it returns.

Add `npm run savings` (`pipeline/src/savings.ts`): one query for the whole account (`scope` ACCOUNT, `groupBy` MODEL, `timeDimension` DAY) from 2026-12-14 to the day after the run date, written to `data/evals/savings.json`. `export-web.ts` copies the total into `replay.json` as `accountSavings` with its date range and basis. Show it on How it works as one figure labelled as the whole Fireworks account for the build week, including the coding agent's own calls, not this replay. The replay's before and after Savings totals stay as they are; note in the report that they did not move within one run.

## 7. README
- Change step 3 from "Escalate the few." to "Escalate what states a position." and add the measured share in the same sentence from the new fresh replay (sent to the judge out of screened).
- Make the sentence about what the web app shows match exactly what it now shows.
- Update the Evaluation numbers from the new report. Keep every other sentence.

## 8. Rerun and report
In this order:
1. `npm run replay` for CHRG-117shrg52248 Powell with `--fresh` (concurrency default 8). This overwrites `data/replays/CHRG-117shrg52248-powell-fresh.json`.
2. The full eval from the cache as usual (pairs, controls, synthetic). Check calls will be new because the check prompt changed.
3. `npm run savings`, then `npm run export:web`.

Update `data/evals/report.md`: same sections as now, extend the comparison table with this run, add `currentStatesView` and `wordingOnly` to the table of checks, and add a "Time to card: queue vs work" table and the per-stage table. Say in the report that the check wording has now been revised three times (004d, 004e and this task) after seeing results on these same cases, so the eval cases are no longer held out. List every Position changed card on the Nov 30 replay and in the controls with both quotes, and list cards that were Position changed in the previous fresh run and are not now, with the field that removed each. Say whether the card against "So—and we think that those things are clearly temporary." (Jul 15, 2021) is still on the Nov 30 replay. Do not edit the no-screen section's numbers.

Report regressions plainly against the previous run: real-reversal catches (was 2 of 4), synthetic (was in the report), control Position changed counts. Do not tune anything to recover a case.

If the run hits the Nexus usage cap (HTTP 402), stop calling the API, write whatever finished to the report with a clear note of what did not run, and end. Do not retry in a loop.

Run typecheck, `npm test` and `npm run build -w web`. Report everything. Do not change any test to make it pass.
