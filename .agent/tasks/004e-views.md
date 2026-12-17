# Task 004e: a Position changed card needs an earlier view, and real latency

Read `pipeline/src/match.ts`, `pipeline/src/nexus.ts`, `pipeline/src/replay.ts`, `pipeline/src/eval.ts`, `data/evals/report.md` and `.agent/runs/50060637812.md` first. Every model call stays on `auto`.

## Why
Task 004d brought back the demo card and 2 of 4 catches, but the check still answers "revised" when the earlier sentence only described conditions at that time (for example "We do not really see price pressures, prices moving up broadly across the economy at this point" against a later "inflationary pressures are high"). A newer report of conditions is not a changed position. It also used the context lines, so two synthetic restatements ("We still expect that they will be transitory or temporary.") got Position changed cards. Separately, p50 and p95 time to card came out null because almost every call was cached.

## 1. Check prompt
In `checkRelation`, keep the 004d inputs, system message, maxTokens and temperature. Replace the user message with exactly this:

```
Current statement (date {currentDate}):
{current context and sentence as "- " lines}

Earlier statement (date {priorDate}):
{prior context and sentence as "- " lines}

Question asked at the current hearing: {question or "(none)"}

Judge only the last line of each statement. Use the lines before it only to understand what words such as "that" or "it" refer to.

First, what kind of claim is the last line of the earlier statement?
- "view": an expectation, forecast, judgment, characterization, plan or goal of the speaker.
- "report": a description of data or conditions as they stood at that time.

Then pick the one relation that fits best:
- "revised": the last line of the current statement departs from a view, expectation, characterization or plan stated in the last line of the earlier statement, on the same specific point. This includes withdrawing or replacing an earlier word or description, saying an earlier expectation did not hold, or now expecting something different from what was expected before.
- "new_conditions": the current statement reports newer data or conditions, but does not depart from any view stated in the earlier statement.
- "same": the last line of the current statement repeats or agrees with the earlier view, even if the lines before it say something else.
- "unrelated": the two statements are about different points.
Copy the shortest phrase from the last line of each statement that shows your answer, character for character.
Return JSON only: {"earlierKind": "view" | "report", "relation": "revised" | "new_conditions" | "same" | "unrelated", "earlierPhrase": string, "currentPhrase": string, "reason": string}
```

## 2. Decision
Keep the card as Position changed only when `earlierKind` is `"view"` and every 004d condition holds (relation `"revised"`, both phrases non-empty and found in their own sentence after the same normalisation). A missing or invalid `earlierKind` counts as not a view. Everything else falls back exactly as in 004d. Store `earlierKind` on the event with the other check fields.

## 3. Real latency
Add an option to `replay.ts` (a `--fresh` flag) that skips cache reads for that replay but still writes every response to the cache, overwriting the entry for the same key. Run the Nov 30, 2021 Powell replay once with `--fresh` before the eval. Then run the full eval from the cache as usual; its Nov 30 replay will reuse the fresh responses. In the report, take p50 and p95 ms to card, the share of cards that appeared before the answer ended, and escalation from the fresh replay, and say they come from one uncached run of the Nov 30, 2021 replay on a stated date. Do not estimate latency for cached calls. Do not change how ms is recorded for uncached calls.

## 4. Rerun and report
After the fresh replay, rerun the full eval (pairs, controls, synthetic), then `npm run export:web`. Update `data/evals/report.md`: same sections as 004d, add `earlierKind` to the table of checks, and extend the comparison table with this run. Say in the report that the check wording was revised twice (004d and this task) after seeing results on these same cases. List every Position changed card on the Nov 30 replay and in the controls with both quotes. Keep the screen failures section.

If the run hits the Nexus usage cap (HTTP 402), stop calling the API, write whatever finished to the report with a clear note of what did not run, and end. Do not retry in a loop.

Run typecheck and `npm test`. Report everything, including regressions. Do not change any test to make it pass.
