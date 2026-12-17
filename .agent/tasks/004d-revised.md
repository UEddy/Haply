# Task 004d: replace the strict check question

Read `pipeline/src/match.ts`, `pipeline/src/replay.ts`, `pipeline/src/eval.ts`, `data/evals/report.md` and `.agent/runs/50054607813.md` first. Every model call stays on `auto`. Keep the call cache from task 004c.

## Why
Task 004c added a strict check that asked whether a reasonable listener could hold both statements "at the same time". It answered yes for all 19 real proposals on the Nov 30, 2021 replay, including "retire that word" against "clearly temporary", because a view that moved over time can always be read as an evolving assessment. Catch rate fell to 0 of 4 and the demo card is gone. The question was wrong, not the idea of a second check.

## 1. New question for the check
Replace the prompt in `checkStandsTogether` (rename it `checkRelation`) with exactly this user message, filling in the same inputs as now (current sentence plus its 2 previous sentences and date, earlier sentence plus its 2 previous sentences and date, the question):

```
Current statement (date {currentDate}):
{current context and sentence as "- " lines}

Earlier statement (date {priorDate}):
{prior context and sentence as "- " lines}

Question asked at the current hearing: {question or "(none)"}

Pick the one relation that fits best:
- "revised": the last line of the current statement departs from a view, expectation, characterization or plan stated in the last line of the earlier statement, on the same specific point. This includes withdrawing or replacing an earlier word or description, saying an earlier expectation did not hold, or now expecting something different from what was expected before.
- "new_conditions": the current statement reports newer data or conditions, but does not depart from any view stated in the earlier statement.
- "same": the current statement repeats or agrees with the earlier view.
- "unrelated": the two statements are about different points.
Copy the shortest phrase from the last line of each statement that shows your answer, character for character.
Return JSON only: {"relation": "revised" | "new_conditions" | "same" | "unrelated", "earlierPhrase": string, "currentPhrase": string, "reason": string}
```

System message: `You compare an earlier and a current statement by the same speaker. Return only valid JSON.` Same bans as before: no names, topics or eval sentences in the prompt. `maxTokens` 400, temperature 0.

## 2. Decision
Keep the card as Position changed only when all three hold:
- `relation` is `"revised"`;
- `earlierPhrase` is non-empty and appears in the earlier sentence itself (not its context);
- `currentPhrase` is non-empty and appears in the current sentence itself (not its context).

Compare after lowercasing, collapsing whitespace, and mapping curly quotes and apostrophes to straight ones and any dash character to "-". Anything else falls back exactly as in 004c (the judge's consistent card if it passes the gate, else no card). An invalid or missing `relation` counts as not revised. Store `relation`, both phrases, whether each phrase matched, `reason`, served model, ms, tokens and cost on the event, replacing `standsTogether`. Keep adding the check's ms to time to card.

## 3. Screen failures
Task 004c made screen failures after retries non-fatal. Count them: the report states how many screen calls failed after retries in each session and lists the sentence ids. Do not change retry behaviour.

## 4. Rerun and report
Rerun the full eval (pairs, controls, synthetic) and the Nov 30, 2021 Powell replay, then `npm run export:web`. Update `data/evals/report.md`: same sections as 004c, with the comparison table extended to 004, 004b, 004c and this run (older numbers from git history of the report). Add a table of every check made in this run across all sessions and synthetic cases: session, current sentence id, relation, both phrases, whether each matched, and the final label. List every Position changed card on the Nov 30 replay and in the controls with both quotes. Say in the report that this check's wording was chosen after seeing the 004c results on these same cases.

If the run hits the Nexus usage cap (HTTP 402), stop calling the API, write whatever finished to the report with a clear note of what did not run, and end. Do not retry in a loop.

Run typecheck and `npm test`. Report everything, including regressions. Do not change any test to make it pass.
