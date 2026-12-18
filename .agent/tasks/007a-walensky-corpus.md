# Task 007a: add CDC Director Walensky's hearings to the corpus (no model calls)

Read `pipeline/src/fetch.ts`, `pipeline/src/parse.ts`, `pipeline/src/verify.ts`, `pipeline/src/summary.ts`, `data/hearings.json`, `.agent/tasks/006a-heldout.md` and `data/evals/report.md` first.

This task makes no chat/completions call, no replay, no eval and no change to any prompt, `maxTokens`, retrieval, screen, judge, check or gate. Its only job is to add a second official, from a different policy area, to the transcript corpus, so held-out cases can be locked from her transcripts before anything runs on her.

## Why
The record today covers two officials in one area (Powell and Yellen, economic policy). The project spec (section 14) checks each official against their own testimony to every congressional committee on govinfo. Rochelle Walensky, CDC Director, testified many times in 2021 and 2022 on COVID-19.

## 1. Find her hearings on govinfo
Download only from govinfo.gov. Use the govinfo search API the same way the files in `data/cache/` and `data/cache/hhrg-search/` were made, and save each raw search response under `data/cache/walensky-search/`. Find every 117th Congress hearing transcript (collection CHRG, House or Senate) in which Walensky gave spoken testimony as a witness. Read each candidate's own metadata or transcript to confirm she is a witness; do not add one where she only appears in a statement for the record.

These five are already confirmed on govinfo (Senate HELP) and must be included:
- `CHRG-117shrg46755`: expected Mar 18, 2021
- `CHRG-117shrg46775`: expected Jul 20, 2021
- `CHRG-117shrg46782`: expected Nov 4, 2021
- `CHRG-117shrg48897`: expected Jan 11, 2022
- `CHRG-117shrg48911`: expected Jun 16, 2022

Also look for the Senate HELP hearing of May 11, 2021 ("An Update from Federal Officials on Efforts to Combat COVID-19") and any House hearings (for example Energy and Commerce, Appropriations, the Select Subcommittee on the Coronavirus Crisis). If a hearing you expect is not on govinfo, leave it out and say so.

Append the new hearings to `data/hearings.json` (keep every existing entry and its order). Fill `committee`, `date`, `title` and the serial or S. Hrg. number from the downloaded transcript or govinfo's own metadata, never from this file. `note` names Walensky and the topic; `foundVia` says how you found it.

## 2. Parse with a new speaker id `walensky`
Fetch and parse with the existing `npm run fetch` and `npm run parse` steps. Make `parse.ts` assign Walensky's spoken turns to the speaker id `walensky` (transcripts likely label her "Dr. Walensky"; check the real labels), with role "Director, Centers for Disease Control and Prevention" taken from the transcript's witness list. Other witnesses on her panels (for example Fauci, Woodcock, O'Connell, Kessler, Marks, Califf) must not be assigned to `walensky`.

Do not change how any existing hearing parses: re-parse every hearing and confirm with a diff that the ten existing corpus files in `data/corpus/` are byte-identical. Add a parser test for her speaker label. Add `walensky` to `summary.ts` counts.

Do not add `walensky` to `SPEAKERS` in `positions.ts` and do not touch `data/positions/`, `export-web.ts` or the web app in this task.

## 3. Candidate sentences for the held-out cases
Write `data/evals/walensky-candidates.md`. For each new hearing, in date order, list every Walensky spoken sentence (spoken turns only, the way `findVerbatim` sees them) that contains any of these, case-insensitive: "transmit", "transmission", "contagious", "infectious", "mask", "isolat", "quarantine", "guidance", "five days", "5 days", "ten days", "10 days". Give sentence id, page and the full sentence text exactly as in the corpus. Do not pick, rank, label or comment on them. Do not create any held-out file; that choice is made outside this task.

## 4. Checks
Run typecheck, `npm test` and `npm run build -w web`. Report: files changed, each new hearing's package id, committee, date, title and serial, how you found it, the speaker labels you saw, spoken sentence counts for `walensky` per hearing, the byte-identical check on the ten existing corpus files, any hearing you expected but could not find, and the number of candidate sentences per hearing.
