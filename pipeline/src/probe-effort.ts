import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCorpora } from "./positions";
import {
  JUDGE_MAX_TOKENS,
  buildJudgeMessages,
  loadFlatPositions,
  retrieveCandidates,
} from "./match";
import { buildRequestBody, extractJson, NEXUS_AUTO_MODEL } from "./nexus";
import type { Corpus, Sentence, Turn } from "./verify";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const corpusDir = resolve(root, "data/corpus");
const replaysDir = resolve(root, "data/replays");
const evalsDir = resolve(root, "data/evals");
const INFERENCE_BASE = "https://api.fireworks.ai/inference/v1";

interface ReplayEvent {
  sentenceId: string;
  text: string;
  screen: { positional: boolean; topics: string[] };
  escalated: boolean;
  judge: null | {
    primaryChangedId: string | null;
    primaryConsistentId: string | null;
  };
  card: null | { label: string };
}

interface ReplayFile {
  hearing: { packageId: string; date: string };
  speaker: string;
  events: ReplayEvent[];
}

function cleanId(raw: unknown): string | null {
  let value: unknown = raw;
  if (Array.isArray(value)) value = value[0];
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/^[\[\]"']+/, "").replace(/[\[\]"']+$/, "").trim();
  return cleaned.length > 0 ? cleaned : null;
}

interface ProbeCall {
  status: number;
  error: string | null;
  modelServed: string | null;
  completionTokens: number | null;
  ms: number;
  ttftMs: number | null;
  finishReason: string | null;
  contentEmpty: boolean | null;
  parsed: boolean;
  primaryChangedId: string | null;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function parseResult(
  status: number,
  ms: number,
  content: string,
  modelServed: string | null,
  completionTokens: number | null,
  finishReason: string | null,
  ttftMs: number | null,
  error: string | null,
): ProbeCall {
  const contentEmpty = status === 200 ? content.trim().length === 0 : null;
  let parsed = false;
  let primaryChangedId: string | null = null;
  if (status === 200) {
    try {
      const data = extractJson<Record<string, unknown>>(content);
      parsed = true;
      primaryChangedId = cleanId(data.primaryChangedId);
    } catch {
      parsed = false;
    }
  }
  return {
    status,
    error,
    modelServed,
    completionTokens,
    ms,
    ttftMs,
    finishReason,
    contentEmpty,
    parsed,
    primaryChangedId,
  };
}

async function send(body: Record<string, unknown>, apiKey: string): Promise<ProbeCall> {
  const started = Date.now();
  const res = await fetch(`${INFERENCE_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const ms = Date.now() - started;
  if (res.status !== 200) {
    const text = await res.text();
    return parseResult(res.status, ms, "", null, null, null, null, text.slice(0, 300));
  }
  const json = (await res.json()) as {
    model?: string;
    choices?: { message?: { content?: string | null }; finish_reason?: string | null }[];
    usage?: { completion_tokens?: number };
  };
  const choice = json.choices?.[0];
  return parseResult(
    res.status,
    ms,
    choice?.message?.content ?? "",
    json.model ?? null,
    typeof json.usage?.completion_tokens === "number" ? json.usage.completion_tokens : null,
    choice?.finish_reason ?? null,
    null,
    null,
  );
}

// Streamed variant so TTFT can be recorded. The body carries the same model,
// messages, temperature, max_tokens and reasoning_effort fields; only the
// streaming transport fields are added.
async function sendStreamed(
  body: Record<string, unknown>,
  apiKey: string,
): Promise<ProbeCall> {
  const startedPerf = performance.now();
  const res = await fetch(`${INFERENCE_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...body,
      stream: true,
      stream_options: { include_usage: true },
    }),
  });
  if (res.status !== 200) {
    const text = await res.text();
    return parseResult(
      res.status,
      Math.round(performance.now() - startedPerf),
      "",
      null,
      null,
      null,
      null,
      text.slice(0, 300),
    );
  }
  const reader = res.body?.getReader();
  if (!reader) {
    return parseResult(
      res.status,
      Math.round(performance.now() - startedPerf),
      "",
      null,
      null,
      null,
      null,
      "no response body",
    );
  }
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let ttftMs: number | null = null;
  let modelServed: string | null = null;
  let finishReason: string | null = null;
  let completionTokens: number | null = null;
  const handleLine = (line: string): void => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (payload === "" || payload === "[DONE]") return;
    let chunk: {
      model?: string;
      choices?: {
        delta?: {
          content?: string | null;
          reasoning_content?: string | null;
          reasoning?: string | null;
        };
        finish_reason?: string | null;
      }[];
      usage?: { completion_tokens?: number } | null;
    };
    try {
      chunk = JSON.parse(payload) as typeof chunk;
    } catch {
      return;
    }
    if (typeof chunk.model === "string" && chunk.model.length > 0) modelServed = chunk.model;
    const choice = chunk.choices?.[0];
    const delta = choice?.delta;
    if (delta) {
      const hasContent = typeof delta.content === "string" && delta.content.length > 0;
      const hasReasoning =
        (typeof delta.reasoning_content === "string" && delta.reasoning_content.length > 0) ||
        (typeof delta.reasoning === "string" && delta.reasoning.length > 0);
      if ((hasContent || hasReasoning) && ttftMs === null) {
        ttftMs = Math.round(performance.now() - startedPerf);
      }
      if (typeof delta.content === "string") content += delta.content;
    }
    if (typeof choice?.finish_reason === "string") finishReason = choice.finish_reason;
    if (chunk.usage && typeof chunk.usage === "object") {
      if (typeof chunk.usage.completion_tokens === "number") {
        completionTokens = chunk.usage.completion_tokens;
      }
    }
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl = buffer.indexOf("\n");
    while (nl >= 0) {
      handleLine(buffer.slice(0, nl));
      buffer = buffer.slice(nl + 1);
      nl = buffer.indexOf("\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim().length > 0) handleLine(buffer);
  return parseResult(
    200,
    Math.round(performance.now() - startedPerf),
    content,
    modelServed,
    completionTokens,
    finishReason,
    ttftMs,
    null,
  );
}

interface StoredRequest {
  sentenceId: string;
  cardLabel: string;
  asIs: ProbeCall;
  low: ProbeCall;
  primaryChangedIdMatches: boolean;
}

interface StoredFile {
  requests?: StoredRequest[];
  summary?: Record<string, unknown>;
  [key: string]: unknown;
}

async function main(): Promise<void> {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) throw new Error("FIREWORKS_API_KEY is not set");

  // Stored default-effort (as-is) and low results from the earlier probe are
  // reused: their 16 requests were built from the 005 fresh replay, so that
  // file (preserved as CHRG-117shrg52248-powell-fresh-005.json) is the source
  // replay whenever a stored probe exists. Re-sending the as-is and low calls
  // would only re-bill the same requests.
  const outPath = resolve(evalsDir, "probe-effort.json");
  let stored: StoredFile | null = null;
  if (existsSync(outPath)) {
    try {
      stored = JSON.parse(readFileSync(outPath, "utf8")) as StoredFile;
    } catch {
      stored = null;
    }
  }
  const storedBySentence = new Map<string, StoredRequest>();
  for (const r of stored?.requests ?? []) storedBySentence.set(r.sentenceId, r);

  const replay005Path = resolve(replaysDir, "CHRG-117shrg52248-powell-fresh-005.json");
  const replayPath =
    stored && stored.requests && stored.requests.length > 0 && existsSync(replay005Path)
      ? replay005Path
      : resolve(replaysDir, "CHRG-117shrg52248-powell-fresh.json");
  if (!existsSync(replayPath)) throw new Error(`Missing replay file ${replayPath}`);
  const replay = JSON.parse(readFileSync(replayPath, "utf8")) as ReplayFile;
  const corpus = JSON.parse(
    readFileSync(resolve(corpusDir, `${replay.hearing.packageId}.json`), "utf8"),
  ) as Corpus;
  const speaker = replay.speaker;
  const corpora = loadCorpora();
  const corporaByPackage = new Map(corpora.map((c) => [c.packageId, c]));
  corporaByPackage.set(corpus.packageId, corpus);
  const positions = await loadFlatPositions(speaker, corporaByPackage);

  const turnsById = new Map(corpus.turns.map((t) => [t.id, t]));
  const sentencesByTurn = new Map<string, Sentence[]>();
  for (const s of corpus.sentences) {
    const list = sentencesByTurn.get(s.turnId) ?? [];
    list.push(s);
    sentencesByTurn.set(s.turnId, list);
  }
  const turnIndexById = new Map<string, number>();
  corpus.turns.forEach((t, i) => turnIndexById.set(t.id, i));
  const questionForTurn = (turn: Turn): string => {
    const idx = turnIndexById.get(turn.id) ?? -1;
    for (let i = idx - 1; i >= 0; i--) {
      const prev = corpus.turns[i];
      if (prev.kind === "spoken" && prev.speaker !== speaker) return prev.text;
    }
    return "";
  };

  // Selection: the same 16 judge requests the low probe used. When a stored
  // probe exists, those are exactly its sentenceIds (built from the 005 fresh
  // replay, which has 17 Position changed cards, so the 16-request cap takes
  // 16 of them in replay order). Otherwise a first run selects from the
  // current fresh replay the same way.
  const selected: ReplayEvent[] = [];
  if (stored && stored.requests && stored.requests.length > 0) {
    for (const r of stored.requests) {
      const ev = replay.events.find((e) => e.sentenceId === r.sentenceId);
      if (!ev) throw new Error(`Stored probe sentence ${r.sentenceId} not found in ${replayPath}`);
      selected.push(ev);
    }
  } else {
    const picked = replay.events
      .filter((e) => e.card !== null && e.card.label === "Position changed")
      .slice(0, 16);
    selected.push(...picked);
    if (selected.length < 16) {
      const extra = replay.events.filter(
        (e) => e.card !== null && e.card.label !== "Position changed",
      );
      selected.push(...extra.slice(0, 16 - selected.length));
    }
  }

  const requests: {
    sentenceId: string;
    cardLabel: string;
    asIs: ProbeCall;
    low: ProbeCall;
    medium: ProbeCall;
    primaryChangedIdMatches: boolean;
    mediumPrimaryChangedIdMatches: boolean;
  }[] = [];
  let usageCap = false;
  for (const e of selected) {
    if (usageCap) break;
    const sentence = corpus.sentences.find((s) => s.id === e.sentenceId);
    if (!sentence) throw new Error(`Sentence ${e.sentenceId} not found in corpus`);
    const turn = turnsById.get(sentence.turnId)!;
    const turnSentences = sentencesByTurn.get(turn.id) ?? [];
    const posInTurn = turnSentences.findIndex((x) => x.id === sentence.id);
    const contextSentences = turnSentences
      .slice(Math.max(0, posInTurn - 2), posInTurn)
      .map((x) => x.text);
    const retrieved = retrieveCandidates({
      positions,
      speaker,
      replayDate: corpus.date,
      topics: e.screen.topics,
      queryText: sentence.text,
    });
    const messages = buildJudgeMessages({
      speaker,
      replayDate: corpus.date,
      sentenceText: sentence.text,
      contextSentences,
      question: questionForTurn(turn),
      candidates: retrieved.candidates,
    });
    const baseOpts = { messages, maxTokens: JUDGE_MAX_TOKENS, temperature: 0 };
    const mediumBody = buildRequestBody({ ...baseOpts, reasoningEffort: "medium" });

    const prev = storedBySentence.get(e.sentenceId);
    let asIs: ProbeCall;
    let low: ProbeCall;
    if (prev && prev.asIs.status === 200 && prev.low.status === 200) {
      asIs = prev.asIs;
      low = prev.low;
    } else {
      console.log(`[probe] ${e.sentenceId} as-is (re-sent; no stored result)`);
      const asIsBody = buildRequestBody(baseOpts);
      asIs = await send(asIsBody, apiKey);
      if (asIs.status === 402) {
        usageCap = true;
        break;
      }
      console.log(`[probe] ${e.sentenceId} low (re-sent; no stored result)`);
      const lowBody = buildRequestBody({ ...baseOpts, reasoningEffort: "low" });
      low = await send(lowBody, apiKey);
      if (low.status === 402) {
        usageCap = true;
        break;
      }
    }
    console.log(
      `[probe] ${e.sentenceId} medium (as-is tokens ${asIs.completionTokens}, ms ${asIs.ms})`,
    );
    const medium = await sendStreamed(mediumBody, apiKey);
    if (medium.status === 402) {
      usageCap = true;
      break;
    }
    requests.push({
      sentenceId: e.sentenceId,
      cardLabel: e.card!.label,
      asIs,
      low,
      medium,
      primaryChangedIdMatches: asIs.primaryChangedId === low.primaryChangedId,
      mediumPrimaryChangedIdMatches: asIs.primaryChangedId === medium.primaryChangedId,
    });
  }

  const baseTokens = requests
    .map((r) => r.asIs.completionTokens)
    .filter((x): x is number => x !== null);
  const lowTokens = requests
    .map((r) => r.low.completionTokens)
    .filter((x): x is number => x !== null);
  const mediumTokens = requests
    .map((r) => r.medium.completionTokens)
    .filter((x): x is number => x !== null);
  const baseMs = requests.map((r) => r.asIs.ms);
  const mediumMs = requests.map((r) => r.medium.ms);
  const baseMedian = median(baseTokens);
  const lowMedian = median(lowTokens);
  const mediumMedianTokens = median(mediumTokens);
  const baseMedianMs = median(baseMs);
  const mediumMedianMs = median(mediumMs);
  const dropFraction =
    baseMedian !== null && lowMedian !== null && baseMedian > 0
      ? (baseMedian - lowMedian) / baseMedian
      : null;
  const summary = {
    requested: selected.length,
    completed: requests.length,
    usageCapReached: usageCap,
    lowAll200: requests.length > 0 && requests.every((r) => r.low.status === 200),
    lowAllParsed: requests.length > 0 && requests.every((r) => r.low.parsed),
    asIsAllParsed: requests.length > 0 && requests.every((r) => r.asIs.parsed),
    asIsMedianCompletionTokens: baseMedian,
    lowMedianCompletionTokens: lowMedian,
    completionTokensDropFraction: dropFraction,
    primaryChangedIdMatches: requests.filter((r) => r.primaryChangedIdMatches).length,
    total: requests.length,
    // medium probe (task 006b)
    mediumAll200: requests.length > 0 && requests.every((r) => r.medium.status === 200),
    mediumAllParsed: requests.length > 0 && requests.every((r) => r.medium.parsed),
    mediumAnyCutAtTokenLimit:
      requests.length > 0 && requests.some((r) => r.medium.finishReason === "length"),
    asIsMedianMs: baseMedianMs,
    mediumMedianCompletionTokens: mediumMedianTokens,
    mediumMedianMs: mediumMedianMs,
    mediumPrimaryChangedIdMatches: requests.filter((r) => r.mediumPrimaryChangedIdMatches).length,
    mediumTtftP50: median(
      requests.map((r) => r.medium.ttftMs).filter((x): x is number => x !== null),
    ),
  };
  const adoptLow =
    summary.completed === 16 &&
    summary.lowAll200 &&
    summary.lowAllParsed &&
    dropFraction !== null &&
    dropFraction >= 0.3 &&
    summary.primaryChangedIdMatches >= 14;
  // Task 006b rule: adopt "medium" for the judge only if all of these hold:
  // at least 14 of 16 medium primaryChangedId values match the stored
  // default-effort result, no medium request is cut at the token limit, and
  // median completion tokens and median ms are both lower than the default.
  const adoptMedium =
    summary.completed === 16 &&
    summary.mediumAll200 &&
    summary.mediumAllParsed &&
    !summary.mediumAnyCutAtTokenLimit &&
    summary.mediumPrimaryChangedIdMatches >= 14 &&
    mediumMedianTokens !== null &&
    baseMedian !== null &&
    mediumMedianTokens < baseMedian &&
    mediumMedianMs !== null &&
    baseMedianMs !== null &&
    mediumMedianMs < baseMedianMs;
  const out = {
    generatedAt: new Date().toISOString(),
    modelRequested: NEXUS_AUTO_MODEL,
    judgeMaxTokens: JUDGE_MAX_TOKENS,
    selection:
      "Judge requests whose 005 fresh replay events produced cards; the 005 fresh replay has 17 Position changed cards, so 16 of them were taken in replay order under the 16-request cap.",
    sourceReplay: replayPath.slice(root.length + 1),
    mediumNote:
      "Task 006b: the medium requests use the same bodies as the low probe with only reasoning_effort changed to \"medium\"; they were sent streamed (stream: true, stream_options: {include_usage: true}) so TTFT could be recorded. The stored default-effort (as-is) and low results are reused as recorded by the earlier probe.",
    summary: {
      ...summary,
      adoptReasoningEffortLow: adoptLow,
      adoptReasoningEffortMedium: adoptMedium,
      mediumAdoptionRule:
        "Adopt reasoning_effort medium for the judge only if at least 14 of 16 medium primaryChangedId values match the default-effort result, no medium request is cut at the token limit, and median completion tokens and median ms are both lower than the default.",
    },
    requests,
  };
  mkdirSync(evalsDir, { recursive: true });
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(
    `[probe] wrote ${outPath} completed=${requests.length} mediumAll200=${summary.mediumAll200} mediumAllParsed=${summary.mediumAllParsed} mediumCutAtLimit=${summary.mediumAnyCutAtTokenLimit} mediumTokens=${mediumMedianTokens} (as-is ${baseMedian}) mediumMs=${mediumMedianMs} (as-is ${baseMedianMs}) mediumMatches=${summary.mediumPrimaryChangedIdMatches}/16 adoptMedium=${adoptMedium}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
