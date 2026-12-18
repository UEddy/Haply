# Task 006c: run the held-out hearings once, untuned, and show them in the app

Read `data/evals/heldout.json`, `pipeline/src/positions.ts`, `pipeline/src/topics.ts`, `pipeline/src/replay.ts`, `pipeline/src/eval.ts`, `pipeline/src/export-web.ts`, `web/src/App.tsx`, `web/src/data.ts`, `web/src/screens/HowItWorks.tsx`, `data/evals/report.md` and the last two files in `.agent/runs/` first.

This task changes no prompt, `maxTokens`, reasoning effort, retrieval, screen, judge, check, gate or speculation setting. It uses the settings task 006b left as the defaults. Nothing in this task may be tuned after seeing a held-out result. If something breaks, report it; do not fix it by changing the pipeline.

## 1. Add the two House hearings to the record
Run position extraction for `CHRG-117hhrg46301` (powell and yellen) and `CHRG-117hhrg47131` (powell) only. Every existing entry in `data/positions/powell.json` and `data/positions/yellen.json` must stay byte-identical (check with a diff that only new entries were added). Map the new positions' topic labels onto the existing canonical topic list in `powell.topics.json` and `yellen.topics.json`: the `canonical` list must not change. If mapping a new label needs a model call, it may only choose among the existing canonical topics. Report how many positions each hearing added and every new label with the canonical topic it mapped to.

## 2. Replay the held-out hearings once
Fresh replays (`--fresh`), one each: `CHRG-117hhrg46301` powell, `CHRG-117hhrg46301` yellen, `CHRG-117hhrg47131` powell. The record for each is every hearing before its date, as for the other replays (so the Mar 2, 2022 replay sees the Dec 1, 2021 House hearing). These hearings have no video file, so they use the word-count clock; say so in each replay's metrics.
Run each exactly once. Do not rerun a held-out replay to get a different result; if one fails partway (for example the Nexus 5-hour cap, HTTP 402), resume it from where it stopped with the call cache and say so.

## 3. Held-out results in report.md
Add a section "Held-out hearings (locked in task 006a, run once in 006c)" with:
- For H1, H2 and H3: the card label on that sentence, the prior used, and whether it counts as caught. Caught means the card is "Position changed" and its prior sentence is one of the case's accepted priors. If the card is "Position changed" with a prior that is not accepted, show it as "flagged, other prior" with both sentences, and do not count it as caught.
- Recall on H1 to H3, and the combined figure with cases A to D shown separately, never merged into one number.
- For each held-out replay: sentences, escalated, cards, Position changed count, p50 and p95 ms to card, total cost, cost per card, models served.
- Every Position changed card on the held-out replays, numbered, with both sentences, dates, pages and the follow-up, so a person can label them later. Do not label them yourself.
State plainly at the top of the section that the held-out file was committed in task 006a (give its commit) before tasks 006b and 006c changed or ran anything.

## 4. Show the held-out hearings in the app
Export each held-out replay with `export-web.ts` to its own data file, and add a simple hearing switcher to the app: the Nov 30, 2021 demo replay stays the default and keeps its video clock, and the held-out hearings are listed after it, each marked "Held-out hearing, not used in tuning". The rest of the app (cards, record timeline, How it works) shows whichever hearing is selected. Keep the current design language. The record timeline should include the two new House hearings. Add a web test for the switcher.

## 5. Finish
Update the evaluation numbers in `README.md` and `video/src/facts.ts` from `report.md` (add the held-out recall; keep A to D separate). Do not edit `video/SCRIPT.md`. Run typecheck, `npm test` and `npm run build -w web`. Report every number, the commit of `heldout.json`, the models served, and anything left undone.
