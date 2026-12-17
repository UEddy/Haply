# Haply

**Their own sworn words, while they testify.**

Haply is for the person asking the questions at a congressional hearing: a committee staffer, a senator's aide, a reporter. While an official testifies, Haply puts that official's own earlier sworn words on screen, quoted word for word from the government transcript with the hearing, date and page, and drafts the follow-up question.

It never rules on truth. A card carries one of three labels:

- **Consistent with the record**
- **Position changed**
- **No prior statement**

A card appears only when both quotes match the transcript text exactly. If either quote fails that check, there is no card.

Live replay: _link to be added_

## The demo

On Nov 30, 2021, Federal Reserve Chair Jerome Powell told the Senate Banking Committee: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." (S. Hrg. 117-670, p. 11)

Haply's card shows his words to the same committee on Jul 15, 2021: "So—and we think that those things are clearly temporary." (S. Hrg. 117-407, p. 24)

## How it works

1. **Corpus.** Hearing transcripts come from govinfo.gov (U.S. Government Publishing Office). Each sentence is kept with its speaker and printed page number. Written questions for the record are kept apart from spoken testimony.
2. **Screen every sentence.** Each sentence the official speaks goes to Fireworks Nexus with the model set to Nexus Auto, which decides whether it states a position.
3. **Escalate what states a position.** Only sentences that state a position are compared with the official's earlier sworn sentences on the same topic; in the Nov 30, 2021 replay, 131 of 215 screened sentences (60.9%) went to the judge.
4. **Gate.** Both quotes are checked character for character against the transcript, and the speaker must match. Anything else is dropped.
5. **Card.** The card shows both quotes with date, hearing and page, a link to the govinfo PDF, and a drafted follow-up question.

Haply records, for every call, which model Nexus Auto served, the tokens used, the time taken and the reported cost. The web app shows the escalation rate, cards before the answer ended, cards by label, tokens, models served, the cost of the run, cost per hour of hearing video, cost per card, time to card including queue and work only, a per-stage timing table, and the whole Fireworks account cost for the build week.

## Evaluation

Every number here comes from [`data/evals/report.md`](data/evals/report.md).

**The Nov 30, 2021 replay.** The first of three uncached runs on Dec 17, 2026. It is the run the live replay shows.
- Sentences: 215 of Powell's sentences were screened, and 131 (60.9%) went up to the judge.
- Cards: 79 in all, 12 of them "Position changed".
- Time to card: p50 5.7 s, p95 12.7 s (including queue; the same work-only figures because no call waited for a semaphore slot). 52 of 79 cards appeared before the answer ended on the clock scaled to the hearing video length (9972.14 s).
- Cost: 397 Nexus calls. The API's `usage.cost` came to $0.84, about $0.30 per hour of hearing video and $0.011 per card.
- Models: Nexus Auto served 394 calls with `deepseek-v4p1-flash-1214-ultrafast` and 3 with `glm-5p3`.
- Spread across three uncached runs: p50 time to card 5.2 s to 5.7 s, p95 12.2 s to 22.2 s, 77 to 79 cards, and 11 to 13 "Position changed" cards (median 12).

**Real reversals.** Four pairs, labelled by hand, with both statements under oath. Haply caught 2 of 4 (A and D). For B and C it showed a "Position changed" card against a different earlier sentence than the labelled one, so those don't count.

**Made-up cases.** 21 of 24 correct. Two misses are restatements dated after Nov 30, 2021, when the record already holds "retire that word"; the third is an unrelated sentence ("We are committed to finishing our review of the payments system this year.") that got a "Consistent with the record" card. The report explains them.

**Control hearings.** The Jul 15, 2021 Powell hearing and the Sep 28, 2021 Yellen hearing were chosen as hearings with no reversal. They got 6 and 0 "Position changed" cards. In our reading, at least two of the six Jul 15 cards are real revisions, for example "bigger than certainly I expected". So that hearing was not free of reversals, and 6 is an upper bound on wrong cards there.

**How the check was tuned.** The check that runs before a "Position changed" card was reworded three times after seeing results on these same cases (tasks 004d, 004e and 005). These numbers are not from a held-out set.

## How it was built

The build ran on GitHub Actions (`.github/workflows/agent.yml`): a coding agent pointed at Fireworks Nexus with the model set to `auto`, one task file at a time (`.agent/tasks/`). Each run writes a report in `.agent/runs/` listing which models Nexus Auto chose.

## Repository

| Path | What it holds |
|---|---|
| `pipeline/` | Fetch, parse, match, gate, replay and eval code (TypeScript) |
| `data/` | Hearing list, parsed transcripts, replays, eval sets and results |
| `web/` | The replay app (Vite and React) |
| `video/` | The demo video (Remotion) |

## Run it

The web app replays committed data and needs no key.

```bash
npm ci
npm run build -w web
npm run preview -w web
```

The pipeline calls Fireworks Nexus and needs `FIREWORKS_API_KEY` in the environment.

## Sources and credits

- Transcripts: U.S. Government Publishing Office, govinfo.gov
- Video: U.S. Senate Committee on Banking, Housing, and Urban Affairs
