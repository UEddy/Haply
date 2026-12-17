# Task 005e: follow-ups that match their card, report hygiene

Read `pipeline/src/gate.ts`, `pipeline/src/dashes.ts`, `pipeline/src/export-web.ts`, `pipeline/src/savings.ts`, `pipeline/src/eval.ts`, `web/public/data/replay.json`, `data/evals/report.md` and `.agent/runs/50183649188.md` first. This task makes no chat/completions call and no new replay. Do not change any prompt, `maxTokens`, retrieval, the screen, the judge, the check or the gate's verbatim checks.

## Why
- 4 of 79 cards in `web/public/data/replay.json` carry a follow-up that quotes a sentence or a date that is not on the card (for example Powell's Jul 15, 2021 "We do not really see price pressures..." on a card whose earlier quote is from Sep 28, 2021). Three of them are "Consistent with the record" cards whose follow-up asks what changed.
- The 005d dash rule turns a dash before a question into a comma splice, for example "in 2021, what changed in your assessment?".
- `report.md` prints follow-ups uncleaned, and its comparison table gives 11 Position changed cards in the 005c column while the text says 12.

## 1. Follow-up must match its card
In `gate.ts` add a check on every card's follow-up, run after the dash cleaning:
- Every quoted span (text between matching double or single quotes) longer than 20 characters must be a substring of the card's earlier sentence or current sentence (after the same normalisation the gate already uses). Every date the follow-up names, in any format the cards use, must be the earlier quote's date or the current hearing's date.
- On a "Consistent with the record" card the follow-up must not ask what changed (for example the words "changed", "what changed", "no longer", "reversed", "retire").
- If any rule fails, replace the follow-up with a template built from the card alone: for Position changed, the existing `ensureChangedFollowUp` fallback; for Consistent with the record, exactly `On {date}, you {told this committee|testified}: "{earlier sentence}" Does that still hold today, and what would change it?` using the same committee rule as `ensureChangedFollowUp`. Store `followUpSource: "model" | "template"` on the card.
- Apply the same check in `export-web.ts` so the committed replay data is fixed without model calls. Unit-test each rule, including the Sep 28 vs Jul 15 date case and a Consistent card that asks what changed.
- Report how many cards switched to the template, with each card's sentence id and which rule fired.

## 2. Dash before a question
In `dashes.ts`, when the text after a removed dash starts a question (what, how, why, when, where, which, who, do, does, did, is, are, was, were, will, would, can, could, should, have, has), end the sentence before it with a full stop and capitalise the next word, instead of ", ". Keep every other 005d behaviour and the verbatim protection. Update and add tests.

## 3. Report hygiene
- `report.md` prints follow-ups after the same cleaning and checking as the app.
- Make the Position changed count in the comparison table's 005c column and the text agree, and name what each counts if they count different things.
- Savings: store `unchangedSince` as the earliest recorded read with the same total and show "unchanged since {that time}" in the app and report. Do not query the API again in this task.

Regenerate `report.md` from cache (no model calls) and run `npm run export:web`. Run typecheck, `npm test` and `npm run build -w web`. Report everything. Do not change any test to make it pass, except tests you update for section 2.
