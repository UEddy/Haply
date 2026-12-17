# Task 004c: a strict check before any Position changed card, and a call cache

Read `pipeline/` (`nexus.ts`, `match.ts`, `gate.ts`, `eval.ts`, `replay.ts`), `data/evals/report.md` and `web/` first. Every model call stays on `auto`.

## Why
The per-candidate judge from task 004b made 15 Position changed cards on the Nov 30, 2021 replay, up from 8, and several are weak (for example a GDP growth sentence against "In the range of 6 to 7 percent."). Synthetic accuracy fell from 23 of 24 to 19 of 24. Precision matters more than recall here: a wrong card in front of a senator is worse than a missed one.

## 1. Call cache (do this first)
Cache every Nexus call on disk in `data/cache/nexus/` keyed by a hash of the request (model, messages, and any parameters). A cache hit returns the stored response and records `cached: true` with zero tokens and zero ms in the call log; latency metrics must use only uncached calls, and the report says how many calls were cached. Commit the cache. The point is that reruns stay inside the plan's 5-hour usage cap.

## 2. Strict check for Position changed
Keep the 004b retrieval, screen and judge. After the judge proposes `primaryChangedId`, make one more `auto` call with only the current sentence (plus its 2 previous sentences and the question), the proposed prior sentence (plus its 2 previous sentences), and their dates. It returns JSON `{ standsTogether: boolean, reason }`, answering: could a reasonable listener hold both statements as this speaker's position at the same time? Keep the card as Position changed only if `standsTogether` is false. Otherwise fall back to the judge's `primaryConsistentId` card if it passes the gate, else no card. Same bans as before in the prompt: no names, topics or eval sentences. Record the check's served model and ms, and add its ms to time to card.

## 3. Follow-up date shown to people
The judge writes the earlier date in YYYY-MM-DD form so the gate can check it. Keep that check as it is. In `export-web.ts` only (not in the gate or the stored replay), replace that exact ISO date inside the exported follow-up with the same form the web app uses for dates, for example "Jul 15, 2021". Add a test.

## 4. Rerun and report
Rerun the full eval (pairs, controls, synthetic) and the Nov 30, 2021 Powell replay, then `npm run export:web`. Update `data/evals/report.md`: same sections as before, plus a table comparing task 004, task 004b and this run on catch rate, synthetic correct, Position changed cards in each control, Position changed cards on the Nov 30 replay, escalation rate, p50 and p95 ms to card, tokens, calls (cached and uncached) and the sum of `usage.cost`. Take 004 and 004b numbers from git history of `data/evals/report.md`, not from memory. List every Position changed card on the Nov 30 replay and in the controls with both quotes.

If the run hits the Nexus usage cap (HTTP 402), stop calling the API, write whatever finished to the report with a clear note of what did not run, and end. Do not retry in a loop.

Run typecheck and `npm test`. Report everything, including regressions.
