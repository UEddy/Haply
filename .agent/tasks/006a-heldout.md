# Task 006a: lock a held-out set before any more tuning

Read `pipeline/src/fetch.ts`, `pipeline/src/parse.ts`, `pipeline/src/verify.ts`, `pipeline/src/eval.ts`, `data/hearings.json` and `data/evals/report.md` first.

This task makes no chat/completions call, no replay and no change to any prompt, `maxTokens`, retrieval, the screen, the judge, the check or the gate. Its only job is to add new hearings to the corpus and write a held-out case file that is committed before the next tuning task, so later results on it are honest.

## Why
The four labelled cases A to D are no longer held out: the check was revised three times after seeing them (report.md says so). The judges want recall measured on cases nobody tuned on.

## 1. Add three House hearings
Add these to `data/hearings.json` (keep the existing entries and their order, append these) and fetch and parse them with the existing `npm run fetch` and `npm run parse` steps. Download only from govinfo.gov. Fill `committee`, `date`, `title` and the serial number from the downloaded transcript or govinfo's own metadata, never from this file.
- `CHRG-117hhrg46301`: House Financial Services, Powell and Yellen, expected Dec 1, 2021.
- `CHRG-117hhrg47131`: House Financial Services, Powell, expected Mar 2, 2022.
- The House Ways and Means hearing with Secretary Yellen on the President's fiscal year 2023 budget, expected Jun 8, 2022. Find its package id with the govinfo search API the same way `data/cache/search_117-428.json` was made (collection CHRG, Ways and Means, 2022, Yellen). If you cannot find it on govinfo, leave it out and say so.

The House transcripts may label speakers differently from the Senate ones (for example "Chairman Powell", "Mr. Powell", "Secretary Yellen"). Make `parse.ts` assign their spoken turns to `powell` and `yellen` exactly as for the Senate hearings, without changing how any existing hearing parses: re-parse every hearing and confirm with a diff that the eight existing corpus files are byte-identical. Add a parser test for the House speaker labels. Report the number of spoken sentences per speaker for each new hearing.

## 2. Write data/evals/heldout.json
Resolve each case with the existing `findVerbatim` (spoken turns only), exactly as `buildPairs` in eval.ts does. A quote below may be the start or middle of a longer sentence: match it as a substring, and store the full sentence text, id, page and date from the corpus. If a quote does not resolve verbatim, do not edit it to make it match: record it as unresolved with the closest sentence id you found and say so in the report.

Current sentences (all Powell):
- H1, `CHRG-117hhrg46301`: "Inflation has been more persistent and higher than we have expected"
- H2, `CHRG-117hhrg46301`: "the risk of persistent higher inflation has clearly risen"
- H3, `CHRG-117hhrg47131`: "the supply-side constraints have been much, much more durable and persistent than we had expected"

Accepted priors for H1, H2 and H3 (the same list for each; all Powell, all already in the corpus):
- `CHRG-117shrg44741`: "it does not seem likely that would result in very large increases or that they would be persistent"
- `CHRG-117shrg44741`: "I do not think that those effects should either be large or persistent"
- `CHRG-117shrg47083`: "We do not expect that that upward pressure will produce substantially higher prices or that the effects will be persistent."
- `CHRG-117shrg47083`: "We expect that they will be transitory or temporary."
- `CHRG-117shrg47083`: "a bottleneck by definition is temporary as the supply side adjusts"
- `CHRG-117shrg48918`: "we think that those things are clearly temporary"
- `CHRG-117shrg52157`: "We do believe that it will."

For each case store `source`: H1 and H2 "AP, Dec 1, 2021: Fed 'not at all sure' inflation will fade next year, Powell says (news4jax.com/business/2021/12/01/powell-fed-not-at-all-sure-inflation-will-fade-next-year/)"; H3 "Washington Times, Mar 2, 2022 (washingtontimes.com/news/2022/mar/2/jerome-powell-tells-congress-that-fed-will-raise-r/)". These are the press sources that chose the cases; store them as given.

Yellen: in the Ways and Means hearing (if found), list every Yellen spoken sentence that contains "transitory", "temporary", "persistent", "wrong" or "better term", with id, page and full text, in a section of the report called "Yellen candidates". Do not add any of them to heldout.json; that choice is made outside this task.

Also store at the top of heldout.json: `lockedBeforeTask: "006b"`, `createdAt` (ISO time), and the git commit hash of HEAD when you start (`git rev-parse HEAD`). Add a short note to `data/evals/report.md`'s top saying the held-out file exists and that no prompt, retrieval or gate change has been tested on it.

## 3. Checks
Run typecheck, `npm test` and `npm run build -w web`. Report: files changed, the three hearings' ids, dates, titles and serials, sentence counts per speaker, H1 to H3 resolution with sentence ids and pages, accepted-prior resolution, and the Yellen candidates. Do not run any replay or eval that calls the model.
