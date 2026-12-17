# Task 003b: web replay fixes

Read `web/` and `pipeline/src/export-web.ts` first. Change only what is listed.

1. Undo the `!0` / `!1` workaround: use `true` and `false` everywhere in `web/src`. Then narrow the banned-word test in `web/test/export.test.ts` so it checks user-facing copy only: JSX text and string literals in `web/src` (not identifiers, keywords or boolean literals), plus the built `web/dist/index.html`. Banned words stay: true, false, lie, liar, misleading, contradiction, matched as whole words in that copy. Quoted transcript text from the data is exempt.
2. Do not show model-written paraphrases anywhere in the UI. Remove the position `claim` text from the Record detail panel and from the exported `positions.json`. The panel shows the topic, the verbatim sentence(s), date, hearing, committee and page only.
3. On cards, replace the divider word "TODAY" with "THIS HEARING".
4. Show dates as "Jul 15, 2021" in the UI (keep ISO in data). Keep the monospace style.
5. Record screen: show the 12 topics with the most marks first, plus every topic that has a mark linked to a Position changed card, and a "Show all topics (N)" toggle for the rest.
6. Run `npm run export:web`, typecheck, `npm test`, `npm run build -w web`, and redo the four screenshots into `.agent/screens/003b/` (install Playwright Chromium in the job as before; do not commit browser binaries). Report what changed.
