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
3. **Escalate the few.** Only sentences that state a position are compared with the official's earlier sworn sentences on the same topic.
4. **Gate.** Both quotes are checked character for character against the transcript, and the speaker must match. Anything else is dropped.
5. **Card.** The card shows both quotes with date, hearing and page, a link to the govinfo PDF, and a drafted follow-up question.

Haply records, for every call, which model Nexus Auto served, the tokens used, the time taken and the reported cost. The web app shows the escalation rate, the cost per hearing hour and the time to card.

## Evaluation

Every number here comes from [`data/evals/report.md`](data/evals/report.md).

**The Nov 30, 2021 replay.** One uncached run on Dec 17, 2026. It is the run the live replay shows.
- Sentences: 215 of Powell's sentences were screened, and 126 (58.6%) went up to the judge.
- Cards: 71 in all, 13 of them "Position changed".
- Time to card: p50 10.1 s, p95 22.8 s. 45 of 71 cards appeared before the answer ended on the replay clock.
- Cost: 484 Nexus calls. The API's `usage.cost` came to $1.15, about $0.42 per hour of the committee's 2 h 46 min video.
- Models: Nexus Auto served 481 calls with `deepseek-v4p1-flash-1214-ultrafast` and 3 with `glm-5p3`.

**Real reversals.** Four pairs, labelled by hand, with both statements under oath. Haply caught 2 of 4 (A and D). For B and C it showed a "Position changed" card against a different earlier sentence than the labelled one, so those don't count.

**Made-up cases.** 22 of 24 correct. The two misses are restatements dated after Nov 30, 2021, when the record already holds "retire that word". The report explains them.

**Control hearings.** The Jul 15, 2021 Powell hearing and the Sep 28, 2021 Yellen hearing were chosen as hearings with no reversal. They got 5 and 0 "Position changed" cards. In our reading, at least two of the five Jul 15 cards are real revisions, for example "bigger than certainly I expected". So that hearing was not free of reversals, and 5 is an upper bound on wrong cards there.

**How the check was tuned.** The check that runs before a "Position changed" card was reworded twice after seeing results on these same cases (tasks 004d and 004e). These numbers are not from a held-out set.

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
