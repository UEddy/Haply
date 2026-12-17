# Task 005b: count every attempt, stop wasting judge attempts, real hearing clock

Read `pipeline/src/nexus.ts`, `pipeline/src/match.ts`, `pipeline/src/replay.ts`, `pipeline/src/eval.ts`, `pipeline/src/export-web.ts`, `web/src/screens/HowItWorks.tsx`, `data/evals/report.md`, `data/media/CHRG-117shrg52248.json` and `.agent/runs/50173535769.md` first. Every model call stays on `auto`. Do not change any prompt wording, retrieval or the gate.

## Why
In the 005 fresh replay, p50 time to card is 9330 ms but the median of screen + judge + check + retrieval + gate per card is about 3.7 s less, and some cards lose more than 20 s that no stage accounts for. `chatJson` keeps only the record of the attempt that parsed, so failed attempts (for example a judge reply cut off at `max_tokens` with empty content, then retried at a larger limit) and the 1.5 s waits between screen retries are invisible per event. Separately, the replay clock runs at a simulated 150 words per minute, which makes the Nov 30 hearing 14813 s long, while the real committee video is 9972.14 s long (`data/media/CHRG-117shrg52248.json`). Both "cards before the answer ended" and cost per hearing hour use that clock.

## 1. Count every attempt
- `chatJson` returns, with the parsed result, the list of all attempt records (each with `ms`, tokens, `cost`, `finishReason`, `queueMs`).
- On each replay event, every stage that calls the model (screen, judge, check) stores `attempts` (count) and `msAll`, `tokensAll`, `costAll` summed over all its attempts, plus `retryWaitMs` for any deliberate wait between attempts. Keep the existing per-stage fields as they are.
- Add `residualMs` per event: `msToCard` minus every stage's `msAll`, `retryWaitMs`, retrieval and gate time spent before the card existed. In the report, give the median and p95 of `residualMs` and say what remains unexplained, if anything.

## 2. Stop wasting judge attempts
Using the 005 fresh replay's cached judge responses (read from `data/cache/nexus/`, no API calls), count judge attempts that ended with `finishReason` "length", and the completion tokens of every judge attempt that parsed. Set the judge's first-attempt `maxTokens` to the smallest of 4800, 9600 or 19200 that is at least the 98th percentile of those parsed completion tokens. Do the same for the check (its current value is 400; consider 1200, 2400, 4800). Keep the retry ladder after the first attempt. Put the counts and the chosen values in the report.

## 3. Probe `reasoning_effort`
Fireworks documents a `reasoning_effort` request field ("low", "medium", "high") for reasoning models. It is not known whether Nexus Auto accepts it. Write `pipeline/src/probe-effort.ts` (`npm run probe:effort`): take 16 judge requests from the 005 fresh replay whose cards were made (mix of labels, include every Position changed one up to 16), rebuild each request body exactly as the judge sends it, and send each twice uncached: once as is, once with `"reasoning_effort": "low"` added. Record for each: HTTP status (and the error message if not 200, never the key), served model, completion tokens, `ms`, `finishReason`, whether content was empty, whether it parsed, and whether `primaryChangedId` matches between the two. Write `data/evals/probe-effort.json` and a table in the report. Never write the API key anywhere.

Adopt `reasoning_effort: "low"` for the judge and the check only if all of these hold: every "low" request returned 200, all 16 parsed, the median completion tokens fell by at least 30%, and `primaryChangedId` matched in at least 14 of 16. Make it a `ChatOptions` field so it is part of the cached request body. Otherwise do not adopt it and say why.

## 4. Real hearing clock
- `replay.ts` reads `data/media/<packageId>.json` when it exists and scales the simulated timeline so its total equals `videoDurationSeconds` (same word-proportional spacing, one scale factor). Store `clock: "video-length"`, the scale factor and the source on the replay's timeline. Without that file, the timeline stays at 150 words per minute with `clock: "simulated-150wpm"`.
- `costPerHearingHour` divides by that timeline's duration. The README and the app call it "per hour of hearing video" when the clock is video-length.

## 5. Display
- When no event in the run waited for a semaphore slot, the How it works screen shows one time-to-card row with the note "no call waited for a slot in this run" in place of the two identical rows. Show `residualMs` median in the per-stage table as "other".
- Round every ms figure to whole milliseconds in the report and the app.

## 6. Rerun and report
1. `npm run probe:effort` (32 calls).
2. `npm run replay` for CHRG-117shrg52248 Powell with `--fresh`.
3. The full eval from the cache as usual, then `npm run savings` and `npm run export:web`.

If you adopted `reasoning_effort` and the eval then shows any of: real-reversal catches below 2 of 4, synthetic below 22 of 24, control-powell-48918 above 5 Position changed cards, control-yellen-52157 above 0, or the card against "So—and we think that those things are clearly temporary." missing from the Nov 30 replay, then remove `reasoning_effort`, run step 2 and step 3 again, and report both runs.

Update `data/evals/report.md` (extend the comparison table with this run, keep every section, keep the no-screen section's numbers) and `README.md` Evaluation numbers from the new report. Report regressions plainly against the 005 run (p50 9330 ms, p95 28896 ms, 79 cards, 17 Position changed, 2 of 4, 22 of 24, controls 5 and 0). Do not tune anything to recover a case.

If the run hits the Nexus usage cap (HTTP 402), stop calling the API, write whatever finished to the report with a clear note of what did not run, and end. Do not retry in a loop.

Run typecheck, `npm test` and `npm run build -w web`. Report everything. Do not change any test to make it pass.
