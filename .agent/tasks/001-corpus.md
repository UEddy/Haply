# Task 001: project scaffold and the sworn-record corpus

## What Haply is (context, do not build the UI yet)
Haply is a tool for the person asking questions at a congressional hearing. While an official testifies, it shows that official's own earlier sworn words, quoted word for word from the official government transcript (govinfo.gov) with hearing, date and page, and drafts a follow-up question. Its only evidence is the official's own past testimony to any congressional committee. No web, news or fact-check sources. Cards are labelled only "Consistent with the record", "Position changed" or "No prior statement". A card may only show quotes that match the transcript text exactly.

This task builds the foundation: a clean, speaker-attributed, page-cited corpus of hearing transcripts.

## Stack
- Node 22, TypeScript, npm workspaces. Root `package.json` with workspaces `pipeline` (and later `web`).
- `pipeline/`: TypeScript scripts run with `tsx`, tests with `vitest`.
- Use `pdftotext` from poppler-utils (install with `sudo apt-get install -y poppler-utils` if missing) for PDFs. Pin exact dependency versions in package.json.

## Data sources (official only)
- govinfo.gov hearing packages (collection CHRG). PDF: `https://www.govinfo.gov/content/pkg/<PACKAGE_ID>/pdf/<PACKAGE_ID>.pdf`. HTML: `https://www.govinfo.gov/content/pkg/<PACKAGE_ID>/html/<PACKAGE_ID>.htm`.
- Page numbers only exist in the PDF (printed page numbers). The HTML has no page markers. Use the PDF as the source of truth for page numbers. Use form feeds from `pdftotext -layout` to split pages and read the printed page number from each page's header or footer (fall back to physical page index only if no printed number exists, and record which was used).
- Transcript speaker turns start with a title and name followed by a period, for example `Mr. Powell.`, `Secretary Yellen.`, `Chairman Brown.`, `Senator Toomey.`, `Chair Powell.`, `Chairman Powell.`. Handle both mixed case and ALL CAPS surnames. Text uses `--` for dashes: keep source text exactly as written, never convert it.

## Hearing manifest
Create `data/hearings.json`. Start with these packages (all verified to exist):
| Package | Committee | Date | Note |
|---|---|---|---|
| CHRG-117shrg44741 | Senate Banking | 2021-02-23 | Powell, Monetary Policy Report |
| CHRG-117shrg47083 | Senate Banking | 2021-03-24 | Powell and Yellen, CARES Act oversight |
| CHRG-117shrg48918 | Senate Banking | 2021-07-15 | Powell, Monetary Policy Report |
| CHRG-117shrg52248 | Senate Banking | 2021-11-30 | Powell and Yellen, CARES Act oversight (THE DEMO HEARING) |
| CHRG-117shrg55794 | Senate Banking | 2022-06-22 | Powell, Monetary Policy Report |
| CHRG-117shrg51633 | Senate Finance | 2021-06-16 | Yellen, budget |

Then find these via the govinfo API (`https://api.govinfo.gov/search` or `https://api.govinfo.gov/collections/CHRG/...`, with `api_key=DEMO_KEY`; it is rate limited, so cache every response under `data/cache/` and keep calls few): S. Hrg. 117-664 (Senate Banking, 2021-09-28, Powell and Yellen) and S. Hrg. 117-428 (Senate Finance, 2022-06-07, Yellen). If the API refuses or a package cannot be found, list it in the report as missing and move on.

Then widen: add other 2021 to 2022 hearings where Jerome Powell or Janet Yellen testified before any congressional committee (for example House Financial Services), up to 20 packages total. Same caching rules. Record how each was found.

## Pipeline scripts (in `pipeline/src/`)
1. `fetch.ts`: downloads each manifest PDF into `data/raw/<PACKAGE_ID>.pdf` (skip if present). Polite: sequential, 1 second gap, retries with backoff.
2. `parse.ts`: turns each PDF into `data/corpus/<PACKAGE_ID>.json`:
   - hearing metadata: package id, S. Hrg. number if present, committee, title, date, govinfo PDF URL.
   - turns: `{ id, speaker, speakerRole, page, text }` with `speaker` normalised to a canonical id (`powell`, `yellen`, `brown`, `toomey`, ...) via a small alias table, and the original label kept.
   - sentences: `{ id, turnId, speaker, page, text, start, end }` where `start/end` are character offsets into the turn text, so any quote can be checked verbatim later. Sentence splitting must not break on `Mr.`, `Dr.`, `U.S.`, numbers like `2.5`, or `--`.
   - Rejoin words hyphenated across PDF line breaks and normalise whitespace, but do not change any other character. Strip running headers, footers and page numbers out of the text.
   - Skip prepared written statements and inserted material for the record when they are clearly marked as such (for example "PREPARED STATEMENT OF", "RESPONSES TO WRITTEN QUESTIONS"), and tag them `kind: "prepared"` instead of dropping them if unsure. Spoken exchanges are `kind: "spoken"`.
3. `verify.ts` exported function `findVerbatim(corpus, speaker, quote)` returning the matching sentence(s) with page and offsets, or null. Matching is exact after whitespace normalisation only.

## Tests (`pipeline/test/`), must pass
Using the real downloaded data, assert each of these is found verbatim, attributed to the right speaker, in the right hearing, and report the page you found:
1. powell, 2021-07-15: `we think that those things are clearly temporary`
2. powell, 2021-11-30: `it is probably a good time to retire that word` (expected page 11)
3. powell, 2021-03-24: `We expect that they will be transitory or temporary.` (expected page 16)
4. powell, 2021-02-23: `I really do not expect that we will be in a situation where inflation rises to troubling levels.`
5. powell, 2022-06-22: `Inflation has obviously surprised to the upside over the past year`
6. yellen, 2021-06-16: `this bout is temporary`
7. Negative: `findVerbatim` returns null for a quote with one word changed, and for a real Powell quote searched under speaker `yellen`.
If an expected page differs from what the PDF shows, trust the PDF and say so in the report.

## Output summary
`npm run corpus` at the root runs fetch then parse and prints a table: package, date, committee, turns, sentences, sentences by powell, sentences by yellen.
Commit the manifest, cache of API responses, `data/corpus/*.json`, but not `data/raw/` (add it to .gitignore).

## Report
Finish with: packages found and missing, corpus totals, test results, the pages found for quotes 1 to 6, and anything that looked unreliable in parsing.
