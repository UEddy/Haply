import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCorpora } from "./positions";
import {
  JUDGE_MAX_TOKENS,
  buildJudgeMessages,
  buildScreenMessages,
  buildTopicList,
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

interface ProbeRequestRecord {
  kind: "screen" | "judge";
  sentenceId: string;
  status: number;
  error: string | null;
  usageInFinalChunk: boolean;
  usageIncludesCost: boolean;
  usagePresent: boolean;
  streamOptionsUsed: boolean;
  modelServed: string | null;
  ttftMs: number | null;
  totalMs: number;
  parsed: boolean;
  shapeOk: boolean;
  contentLength: number;
}

function isTextChunk(delta: Record<string, unknown> | undefined): boolean {
  if (!delta) return false;
  for (const key of ["content", "reasoning_content", "reasoning"]) {
    const v = delta[key];
    if (typeof v === "string" && v.length > 0) return true;
  }
  return false;
}

function chunkText(delta: Record<string, unknown> | undefined): string {
  if (!delta) return "";
  return typeof delta.content === "string" ? delta.content : "";
}

function shapeOk(kind: "screen" | "judge", data: unknown): boolean {
  if (!data || typeof data !== "object" || Array.isArray(data)) return false;
  const obj = data as Record<string, unknown>;
  if (kind === "screen") {
    return typeof obj.positional === "boolean" && Array.isArray(obj.topics);
  }
  return (
    Array.isArray(obj.relations) &&
    "primaryChangedId" in obj &&
    "primaryConsistentId" in obj &&
    typeof obj.reason === "string" &&
    typeof obj.followUp === "string"
  );
}

async function sendStream(
  kind: "screen" | "judge",
  sentenceId: string,
  body: Record<string, unknown>,
  apiKey: string,
): Promise<ProbeRequestRecord> {
  const started = performance.now();
  const res = await fetch(`${INFERENCE_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (res.status !== 200) {
    const text = await res.text();
    return {
      kind,
      sentenceId,
      status: res.status,
      error: text.slice(0, 300),
      usageInFinalChunk: false,
      usageIncludesCost: false,
      usagePresent: false,
      streamOptionsUsed: body.stream_options !== undefined,
      modelServed: null,
      ttftMs: null,
      totalMs: Math.round(performance.now() - started),
      parsed: false,
      shapeOk: false,
      contentLength: 0,
    };
  }
  const reader = res.body?.getReader();
  if (!reader) {
    return {
      kind,
      sentenceId,
      status: res.status,
      error: "response had no body stream",
      usageInFinalChunk: false,
      usageIncludesCost: false,
      usagePresent: false,
      streamOptionsUsed: body.stream_options !== undefined,
      modelServed: null,
      ttftMs: null,
      totalMs: Math.round(performance.now() - started),
      parsed: false,
      shapeOk: false,
      contentLength: 0,
    };
  }
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let ttftMs: number | null = null;
  let modelServed: string | null = null;
  let usagePresent = false;
  let usageIncludesCost = false;
  let usageInFinalChunk = false;
  let lastChunkHadUsage = false;
  let sawFinalChunk = false;
  const handleLine = (line: string): void => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (payload === "" || payload === "[DONE]") return;
    let chunk: {
      model?: string;
      choices?: { delta?: Record<string, unknown> }[];
      usage?: { cost?: number; prompt_tokens?: number; completion_tokens?: number } | null;
    };
    try {
      chunk = JSON.parse(payload) as typeof chunk;
    } catch {
      return;
    }
    sawFinalChunk = true;
    if (typeof chunk.model === "string" && chunk.model.length > 0) {
      modelServed = chunk.model;
    }
    const delta = chunk.choices?.[0]?.delta;
    if (isTextChunk(delta)) {
      if (ttftMs === null) ttftMs = Math.round(performance.now() - started);
      content += chunkText(delta);
    }
    const hasUsage =
      chunk.usage !== undefined && chunk.usage !== null && typeof chunk.usage === "object";
    lastChunkHadUsage = hasUsage;
    if (hasUsage) {
      usagePresent = true;
      if (typeof chunk.usage?.cost === "number") usageIncludesCost = true;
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
  usageInFinalChunk = sawFinalChunk && lastChunkHadUsage;
  const totalMs = Math.round(performance.now() - started);
  let parsed = false;
  let okShape = false;
  try {
    const data = extractJson<unknown>(content);
    parsed = true;
    okShape = shapeOk(kind, data);
  } catch {
    parsed = false;
  }
  return {
    kind,
    sentenceId,
    status: res.status,
    error: null,
    usageInFinalChunk,
    usageIncludesCost,
    usagePresent,
    streamOptionsUsed: body.stream_options !== undefined,
    modelServed,
    ttftMs,
    totalMs,
    parsed,
    shapeOk: okShape,
    contentLength: content.length,
  };
}

async function probeOne(
  kind: "screen" | "judge",
  sentenceId: string,
  baseBody: Record<string, unknown>,
  apiKey: string,
): Promise<ProbeRequestRecord> {
  const first = await sendStream(kind, sentenceId, { ...baseBody, stream: true }, apiKey);
  if (first.status !== 200 || first.usagePresent) return first;
  // The response without stream_options had no usage, so retry with it.
  const second = await sendStream(
    kind,
    sentenceId,
    { ...baseBody, stream: true, stream_options: { include_usage: true } },
    apiKey,
  );
  return second;
}

async function main(): Promise<void> {
  const apiKey = process.env.FIREWORKS_API_KEY;
  if (!apiKey) throw new Error("FIREWORKS_API_KEY is not set");

  const replayPath = resolve(replaysDir, "CHRG-117shrg52248-powell-fresh.json");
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
  const topics = buildTopicList(positions.filter((p) => p.date < corpus.date));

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

  const contextFor = (sentence: Sentence): string[] => {
    const turn = turnsById.get(sentence.turnId)!;
    const turnSentences = sentencesByTurn.get(turn.id) ?? [];
    const posInTurn = turnSentences.findIndex((x) => x.id === sentence.id);
    return turnSentences
      .slice(Math.max(0, posInTurn - 2), posInTurn)
      .map((x) => x.text);
  };

  const screenEvents = replay.events.slice(0, 6);
  const judgeEvents = replay.events.filter((e) => e.escalated && e.judge !== null).slice(0, 2);

  const requests: ProbeRequestRecord[] = [];
  let usageCap = false;
  let notRunNote: string | null = null;

  const runRequest = async (
    kind: "screen" | "judge",
    event: ReplayEvent,
    baseBody: Record<string, unknown>,
  ): Promise<boolean> => {
    if (usageCap) return false;
    console.log(`[probe:stream] ${kind} ${event.sentenceId}`);
    const record = await probeOne(kind, event.sentenceId, baseBody, apiKey);
    if (record.status === 402) {
      usageCap = true;
      requests.push(record);
      return false;
    }
    requests.push(record);
    console.log(
      `[probe:stream] ${kind} ${event.sentenceId} status=${record.status} usage=${record.usagePresent} cost=${record.usageIncludesCost} model=${record.modelServed} ttft=${record.ttftMs} total=${record.totalMs} parsed=${record.parsed} shape=${record.shapeOk}`,
    );
    return true;
  };

  for (const event of screenEvents) {
    if (usageCap) break;
    const sentence = corpus.sentences.find((s) => s.id === event.sentenceId);
    if (!sentence) throw new Error(`Sentence ${event.sentenceId} not found in corpus`);
    const messages = buildScreenMessages({
      speaker,
      sentenceText: sentence.text,
      contextSentences: contextFor(sentence),
      question: questionForTurn(turnsById.get(sentence.turnId)!),
      topics,
    });
    const baseBody = buildRequestBody({ messages, maxTokens: 400, temperature: 0 });
    const ok = await runRequest("screen", event, baseBody);
    if (!ok && usageCap) break;
  }
  for (const event of judgeEvents) {
    if (usageCap) break;
    const sentence = corpus.sentences.find((s) => s.id === event.sentenceId);
    if (!sentence) throw new Error(`Sentence ${event.sentenceId} not found in corpus`);
    const retrieved = retrieveCandidates({
      positions,
      speaker,
      replayDate: corpus.date,
      topics: event.screen.topics,
      queryText: sentence.text,
    });
    const messages = buildJudgeMessages({
      speaker,
      replayDate: corpus.date,
      sentenceText: sentence.text,
      contextSentences: contextFor(sentence),
      question: questionForTurn(turnsById.get(sentence.turnId)!),
      candidates: retrieved.candidates,
    });
    const baseBody = buildRequestBody({
      messages,
      maxTokens: JUDGE_MAX_TOKENS,
      temperature: 0,
    });
    const ok = await runRequest("judge", event, baseBody);
    if (!ok && usageCap) break;
  }
  if (usageCap) {
    notRunNote = `Nexus usage cap reached (HTTP 402); ${requests.length} of ${screenEvents.length + judgeEvents.length} requests finished, the rest did not run.`;
  }

  const all200 = requests.length === 8 && requests.every((r) => r.status === 200);
  const allUsageWithCost =
    requests.length === 8 &&
    requests.every((r) => r.usagePresent && r.usageIncludesCost);
  const allModelServed =
    requests.length === 8 && requests.every((r) => typeof r.modelServed === "string" && r.modelServed.length > 0);
  const allParsed =
    requests.length === 8 && requests.every((r) => r.parsed && r.shapeOk);
  const adoptStreaming = all200 && allUsageWithCost && allModelServed && allParsed;
  const failedConditions: string[] = [];
  if (!all200) failedConditions.push(`only ${requests.filter((r) => r.status === 200).length} of 8 returned 200`);
  if (!allUsageWithCost) failedConditions.push("not every request carried usage with cost");
  if (!allModelServed) failedConditions.push("not every request carried the served model");
  if (!allParsed) failedConditions.push("not every content parsed as the expected JSON shape");

  const out = {
    generatedAt: new Date().toISOString(),
    modelRequested: NEXUS_AUTO_MODEL,
    sourceReplay: "data/replays/CHRG-117shrg52248-powell-fresh.json",
    selection:
      "The first 6 events of the fresh replay for screen requests, and the first 2 escalated events with a judge result for judge requests.",
    usageCapReached: usageCap,
    notRunNote,
    summary: {
      requested: 8,
      completed: requests.length,
      all200,
      allUsageWithCost,
      allModelServed,
      allParsed,
      adoptStreaming,
      failedConditions,
    },
    requests,
  };
  mkdirSync(evalsDir, { recursive: true });
  const outPath = resolve(evalsDir, "probe-stream.json");
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(
    `[probe:stream] wrote ${outPath} completed=${requests.length} all200=${all200} usageCost=${allUsageWithCost} model=${allModelServed} parsed=${allParsed} adopt=${adoptStreaming}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
