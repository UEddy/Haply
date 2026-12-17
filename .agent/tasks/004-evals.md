# Task 004: evals, a tighter screen, and canonical topics

Read `pipeline/` (especially `nexus.ts`, `match.ts`, `replay.ts`, `positions.ts`) and `data/` first. Build on them.

## 1. Every model call goes to Nexus Auto
This account's Nexus plan does not allow pinned model ids, and the Fireworks docs say `auto` is the only Nexus Auto model id. Make both the screen and the judge request model `auto`. Remove the 403 fallback to the `nexus` and `firerouter` aliases and the STRONG/FAST model picking. Remove the `baseline` mode for now (a comparison mode will be decided later). Keep recording the served model, tokens, ms and the response's `usage.cost` on every call. Delete stale code and tests that only served the removed parts, and keep the card gate tests.

## 2. A tighter screen
Escalation is 76% today (164 of 215 sentences), which defeats a cheap screen. Rewrite the screen prompt so it escalates only sentences where the witness states an assessment, forecast, expectation, intention or commitment, or describes their own earlier words; pleasantries, procedure, thanks, restating the question, and plain descriptions of facts or data releases are not positional. Keep the prompt short. Do not mention Powell, inflation, transitory or any eval sentence in the prompt, and do not special-case any sentence id. Report the escalation rate before and after on the Nov 30, 2021 replay.

## 3. Canonical topics
`data/positions/*.json` has about 254 distinct topic labels for Powell. Without re-extracting positions, make ONE `auto` call per speaker that maps every existing label to a short canonical list (at most 24 labels, chosen by the model from the existing labels), cache the map in `data/positions/<speaker>.topics.json`, and use canonical labels in retrieval, the screen's topic list, the replay output and the web export. Report the list.

## 4. The eval set (`data/evals/`, `pipeline/src/eval.ts`, `npm run eval`)
Write `data/evals/pairs.json` from the list below. Resolve every sentence with `findVerbatim` to its corpus sentence id, date and page; if any substring is not found, stop and report it. Do not add pairs that are not listed here.

Labelled reversals (the current sentence should get a "Position changed" card whose prior is one of the accepted priors):
- A. Replay CHRG-117shrg52248 (2021-11-30), powell, current: "it is probably a good time to retire that word". Accepted priors: CHRG-117shrg48918 "we think that those things are clearly temporary"; CHRG-117shrg47083 "We expect that they will be transitory or temporary."; CHRG-117shrg52157 "We do believe that it will."
- B. Replay CHRG-117shrg52248, powell, current: "what we missed about inflation was we did not predict the supply side problems". Accepted prior: CHRG-117shrg44741 "it does not seem likely that would result in very large increases or that they would be persistent".
- C. Replay CHRG-117shrg55794 (2022-06-22), powell, current: "Inflation has obviously surprised to the upside over the past year". Accepted prior: CHRG-117shrg44741 "I really do not expect that we will be in a situation where inflation rises to troubling levels."
- D. Replay CHRG-117shrg55411 (2022-06-07), yellen, current: "could have used a better term than". Accepted prior: CHRG-117shrg51633 "the consensus of forecasters is that this bout is temporary".

Control sessions (no labelled reversal; every "Position changed" card here is counted as a possible false card and listed for human review): replay CHRG-117shrg48918 (2021-07-15) for powell, and CHRG-117shrg52157 (2021-09-28) for yellen.

Synthetic cases (`data/evals/synthetic.json`): write 8 short sentences that plainly reverse one of the accepted priors above, 8 that restate one of them with the same meaning, and 8 on unrelated topics. Mark every one `"synthetic": true`, with speaker, the prior sentence id it targets (or null) and the expected label. Run each through the matcher as if spoken at a hearing dated 2022-12-01 by that speaker; for these only, the card gate checks the current sentence against the synthetic text instead of the corpus (the prior side still must pass `findVerbatim`). Synthetic sentences must never be exported to `web/` or shown as anyone's words.

Run all of it with the new screen and Auto. Write `data/evals/results.json` and `data/evals/report.md` with: catch rate on A to D (and which prior each card used), card label on every synthetic case vs expected (confusion table), number of Position changed cards in each control session and per simulated hour, with each such card's two quotes listed, escalation rate, p50 and p95 ms to card, cards that beat the answer, tokens, calls, the sum of `usage.cost`, and models served. Numbers must come from the run; null if not measured.

## 5. Refresh the demo data
Re-run the Nov 30, 2021 Powell replay with the new pipeline, then `npm run export:web`, and keep the web tests passing (the demo card test must still pass on real output; if the demo card no longer fires, say so plainly in your report and do not force it).

Run typecheck and `npm test` before finishing. Report everything above.
