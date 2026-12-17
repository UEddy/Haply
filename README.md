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

_Results to be added from `data/evals/report.md` after the final run._

The test set has three parts: real reversals with both statements under oath, made-up cases, and hearings with no reversal (to count wrong cards per hearing hour).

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
