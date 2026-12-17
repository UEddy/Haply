# Task 001b: split written questions from answers, and write a page audit

Read `pipeline/` and `data/corpus/` from task 001 first. Change only what this task asks.

## 1. Written questions are not the witness's words
In the record sections headed "RESPONSES TO WRITTEN QUESTIONS OF ..." (Senate Banking) and "QUESTIONS SUBMITTED BY HON. ..." (Senate Finance), the whole section is currently one turn attributed to the witness (powell or yellen). That turn mixes the senator's questions with the witness's answers, so a senator's question can look like the witness's words. Fix the parser so that:
- Each question becomes its own turn with `kind: "written-question"`. Its `speaker` is the senator named in the section heading, resolved with the existing alias table (for example "OF SENATOR TOOMEY" gives `toomey`, "BY HON. RON WYDEN" gives `wyden`). If the heading names nobody, use `unknown`.
- Each answer becomes its own turn with `kind: "written-answer"` attributed to the witness the section belongs to.
- Markers look like `Q.1.` / `A.1.` in the Banking PDFs and `Question.` / `Answer.` in the Finance PDFs. Keep the marker out of the turn text. Look at the real extracted text before you write the rule; if a section has a pattern you cannot split reliably, leave that section as one `kind: "prepared"` turn and list it in your report.
- Spoken turns and prepared opening statements must not change. Check that every sentence id and text for `kind: "spoken"` is identical before and after your change (write the before set to a temp file and compare), and say so in your report.
- `findVerbatim` keeps working for all kinds; add an optional `kinds` filter argument.

## 2. Page audit file (script output only, no model writing)
Add `pipeline/src/audit.ts` and `npm run audit`. For each of the six quotes in `pipeline/test/corpus.test.ts`, find the PDF page in `data/raw` that contains the quote, and write to `data/audit/quotes.md`: the package id, the quote, the physical page index, the printed page number your parser assigned, and the raw `pdftotext -layout` text of that page's first 4 lines, last 4 lines, and the 3 lines around the quote, inside a fenced block, copied exactly. This file must be written by the script from the raw text, not typed by you.

## 3. Tests
- Add tests: in each corpus file, no `kind: "spoken"` or `kind: "written-answer"` turn text starts with `Q.` or `Question.`; at least one written-question turn per hearing that has a written-questions section; the six quote tests still pass.
- Run `npm run corpus`, `npm run audit`, `npm test` and the typecheck. Report counts of each kind per hearing.
