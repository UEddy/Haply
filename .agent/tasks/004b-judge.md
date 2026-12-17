# Task 004b: judge every candidate, wider retrieval, rerun evals

Read `pipeline/` (`match.ts`, `eval.ts`, `replay.ts`, `gate.ts`), `data/evals/` and `web/` first. Build on them. Every model call stays on `auto`.

## Why
In the last eval, cases B and C were labelled "Consistent with the record" because the judge picked one prior, and the closest prior was a later statement (Sep 28, 2021) that already agreed. The earlier statements that the current sentence departs from (Feb 23, 2021) were ignored. A questioner wants both facts.

## 1. Retrieval
Return up to 10 candidates: first the best-scoring candidate from each earlier hearing of the same speaker that has any matching canonical topic, then fill by score. Keep the same-speaker and earlier-date rules.

## 2. Judge every candidate
Change the judge output to `{ relations: [{ priorSentenceId, relation: "consistent" | "changed" | "unrelated" }], primaryChangedId, primaryConsistentId, reason, followUp }`.
- "changed": the earlier statement and the current one cannot both stand as the speaker's position. This includes the speaker now acknowledging that an earlier expectation, forecast or characterisation did not hold, judged against the earlier sentence that stated it.
- Keep: never judge truth; compare the speaker only with their own earlier words; prefer "unrelated" when unsure; do not name any person, topic or eval sentence in the prompt.
- Card label: "Position changed" if `primaryChangedId` is set and passes the gate; else "Consistent with the record" if `primaryConsistentId` passes the gate; else no card. A changed card also carries the most recent consistent prior (if any, and it passes the gate) as `latestConsistent`, so the UI can say the position already moved by that date. The follow-up question quotes the changed prior exactly and names its date.
- The gate (verbatim current and prior, same speaker, earlier date, prior is in the candidates) applies to every quote on a card.

## 3. Screen
Escalation is still 65.6% on Nov 30, 2021. Tighten the screen prompt once more toward sentences that carry the speaker's own assessment, forecast, expectation, intention or commitment, or that look back on their own earlier words. Report before and after. Same bans as before: no names, topics or eval sentences in the prompt.

## 4. Eval set change
In `data/evals/pairs.json` add `CHRG-117shrg51633-s00347` ("Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent.", Yellen, 2021-06-16, p. 16) as an accepted prior for case D, with a note that it was added after human review against the govinfo transcript (Yellen's own words in the same answer to Senator Thune). Change nothing else in the pairs.

## 5. Rerun and report
Rerun the whole eval (pairs, controls, synthetic) and the Nov 30, 2021 Powell replay, then `npm run export:web`. In the web card, show `latestConsistent` as one quiet line under the prior quote, for example "Consistent with this record since Sep 28, 2021, p. 11" with the quote on expand. Update the web tests so every quote on every card, `latestConsistent` included, is checked with `findVerbatim`.

Update `data/evals/report.md` with the same sections as before, and add a section comparing this run with the previous one (catch rate, synthetic confusion table, Position changed cards in controls, escalation, tokens, calls). Every number from the runs; nothing estimated. List every Position changed card in the controls with both quotes. Run typecheck and `npm test`. Report everything, including any regressions.
