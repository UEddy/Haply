# Task 002: the sworn-record matcher (the core of Haply)

Read `pipeline/` and `data/corpus/` from task 001 first. Build on them; do not rewrite them.

## Goal
Given a hearing being replayed sentence by sentence, Haply checks each sentence spoken by the witness (Powell or Yellen) against that same person's EARLIER sworn testimony (only hearings dated before the replayed one), and emits a card when there is a relevant earlier statement. Everything goes through Fireworks Nexus.

## Fireworks Nexus client (`pipeline/src/nexus.ts`)
- OpenAI-compatible Chat Completions: `POST https://api.fireworks.ai/inference/v1/chat/completions`, header `Authorization: Bearer ${process.env.FIREWORKS_API_KEY}`. Never log or persist the key.
- Model `auto` is Nexus Auto (Nexus picks the model per request). The response `model` field says which model actually served it: record it on every call.
- First, call `GET https://api.fireworks.ai/inference/v1/models` once, save the list (ids only) to `data/nexus-models.json`, and pick from it: a FAST model for screening (prefer a "flash" model, e.g. deepseek-v4p1-flash or glm-5p3-flash, whichever is listed) and a STRONG fixed model for the baseline (e.g. kimi-k3 or glm-5p3). Record the exact ids used.
- Every call records: model requested, model served, prompt and completion tokens, wall-clock ms, time to first token if streaming. Append to an in-memory call log that scripts write out.
- Cost: use the Usage Savings API (`POST https://api.fireworks.ai/v1/accounts/<ACCOUNT_ID>/usageSavings:query`, same bearer key, body with startDate, endDate and groupBy ["MODEL"]) to read actual cost for the run's date. If you cannot find the account id or the call is refused, record per-call token counts only, set cost fields to null, and say so in the report. Never estimate or invent prices.
- Retries with backoff on 429/5xx. Concurrency limit 4.

## Step A: the prior record as positions (`pipeline/src/positions.ts`, `npm run positions`)
For each official (powell, yellen) and each hearing in the corpus, take their `kind: "spoken"` sentences. In batches (one speaker turn per request), ask the FAST model to return JSON: a list of position statements, each `{ topic, claim, sentenceIds }` where topic is a short canonical label (e.g. "inflation outlook", "inflation persistence", "bank capital requirements", "rate path", "balance sheet", "labor market", "debt limit", "deposit insurance"), claim is a one-line neutral paraphrase, and sentenceIds point at the exact corpus sentences. Skip pleasantries and procedure. Then attach the verbatim sentence text, date, hearing and page from the corpus (the model never writes the quote; the quote always comes from the corpus). Cache results by content hash in `data/positions/<speaker>.json` so reruns cost nothing. Print token totals and cost.

## Step B: the live matcher (`pipeline/src/match.ts`)
For one witness sentence at a time (plus the previous 2 sentences of the same turn and the question that prompted it, for context):
1. Screen (FAST model, always): is this sentence a position-bearing claim? If yes, which topic labels from the official's existing topic list apply? Output JSON `{ positional: boolean, topics: string[] }`. Keep the prompt tiny so it is fast.
2. Retrieve: candidate earlier positions of the SAME speaker, dated BEFORE the replayed hearing, with matching topics, ranked by a simple lexical score (BM25 or TF-IDF over claim plus sentence), top 6.
3. Escalate only if the screen says positional and there is at least one candidate. Judge with model `auto` (Nexus Auto). It returns JSON `{ label: "consistent" | "changed" | "none" | "decline", priorSentenceId, reason, followUp }`. Rules in the prompt: never judge truth, only compare the speaker with their own earlier words; "changed" only if the earlier statement and the current one cannot both stand as the speaker's position; prefer "decline" when unsure; `followUp` is one question a senator could ask now, which quotes the earlier words exactly and names the hearing date.
4. Card gate: emit a card only if label is consistent or changed, `priorSentenceId` exists in the candidates, and both the current sentence and the prior sentence pass `findVerbatim` for the right speaker. Card = `{ label, current: {text, page, hearing, date}, prior: {text, page, hearing, date, govinfoUrl}, followUp, servedBy, msToCard }`. Labels shown to users are exactly "Consistent with the record" and "Position changed". If no candidate exists for a positional claim, the event is "No prior statement" (shown quietly, not as a card).
5. The judge step must also run in a BASELINE mode where the STRONG fixed model is used instead of `auto`, so we can compare.

## Step C: replay (`pipeline/src/replay.ts`, `npm run replay -- --hearing CHRG-117shrg52248 --speaker powell [--mode auto|baseline]`)
- Walk the replayed hearing's turns in order. Assign simulated speaking times at 150 words per minute so each sentence has `tStart`/`tEnd` seconds from the hearing start.
- Process each witness sentence as it "ends" (do not wait between sentences; process as fast as possible but record real latency per sentence).
- A card "beats the answer" if `msToCard/1000` is less than the remaining simulated time of that witness turn. Record it.
- Output `data/replays/<package>-<speaker>-<mode>.json`: hearing metadata, every sentence event (screen result, escalated or not, models served, ms, tokens, cost), all cards, and a metrics block: sentences screened, escalation rate, cards by label, p50/p95 ms to card, share of cards that beat the answer, total cost, cost per hearing hour (simulated duration), models served with counts.
- This file must be self-contained: the web app will play it back with no API key.

## Acceptance (must hold, check and report)
Run `npm run positions` then the Powell replay of CHRG-117shrg52248 in both modes. In `auto` mode, a "Position changed" card must fire on Powell's sentence containing "it is probably a good time to retire that word", citing an earlier sworn statement on transitory or temporary inflation (ideally the 2021-07-15 "clearly temporary" or the 2021-03-24 "transitory or temporary" sentence). If it does not, iterate on retrieval and prompts until it does, without hard-coding that sentence or that hearing anywhere. Add vitest unit tests for the card gate (a card with a non-verbatim quote, or a prior from a later date, or a different speaker, is rejected).

## Report
Models found and chosen, token totals and cost of each step, metrics from both replays side by side, every card from the auto replay (label, both quotes, dates), and anything that looked wrong.
