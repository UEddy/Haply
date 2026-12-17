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
    return {
      status: res.status,
      error: text.slice(0, 300),
      modelServed: null,
      completionTokens: null,
      ms,
      finishReason: null,
      contentEmpty: null,
      parsed: false,
      primaryChangedId: null,
    };
  }
  const json = (await res.json()) as {
    model?: string;
    choices?: { message?: { content?: string | null }; finish_reason?: string | null }[];
    usage?: { completion_tokens?: number };
  };
  const choice = json.choices?.[0];
  const content = choice?.message?.content ?? "";
  const contentEmpty = content.trim().length === 0;
  let parsed = false;
  let primaryChangedId: string | null = null;
  try {
    const data = extractJson<Record<string, unknown>>(content);
    parsed = true;
    primaryChangedId = cleanId(data.primaryChangedId);
  } catch {
    parsed = false;
  }
  return {
    status: res.status,
    error: null,
    modelServed: json.model ?? null,
    completionTokens: typeof json.usage?.completion_tokens === "number" ? json.usage.completion_tokens : null,
    ms,
    finishReason: choice?.finish_reason ?? null,
    contentEmpty,
    parsed,
    primaryChangedId,
  };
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

  // The 005 fresh replay has 17 Position changed cards, so the 16-request cap
  // takes 16 of them in replay order.
  const selected = replay.events
    .filter((e) => e.card !== null && e.card.label === "Position changed")
    .slice(0, 16);
  if (selected.length < 16) {
    const extra = replay.events.filter(
      (e) => e.card !== null && e.card.label !== "Position changed",
    );
    selected.push(...extra.slice(0, 16 - selected.length));
  }

  const requests: {
    sentenceId: string;
    cardLabel: string;
    asIs: ProbeCall;
    low: ProbeCall;
    primaryChangedIdMatches: boolean;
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
    const asIsBody = buildRequestBody(baseOpts);
    const lowBody = buildRequestBody({ ...baseOpts, reasoningEffort: "low" });

    console.log(`[probe] ${e.sentenceId} as-is`);
    const asIs = await send(asIsBody, apiKey);
    if (asIs.status === 402) {
      usageCap = true;
      break;
    }
    console.log(
      `[probe] ${e.sentenceId} low (as-is status ${asIs.status}, tokens ${asIs.completionTokens}, finish ${asIs.finishReason})`,
    );
    const low = await send(lowBody, apiKey);
    if (low.status === 402) {
      usageCap = true;
      break;
    }
    requests.push({
      sentenceId: e.sentenceId,
      cardLabel: e.card!.label,
      asIs,
      low,
      primaryChangedIdMatches: asIs.primaryChangedId === low.primaryChangedId,
    });
  }

  const baseTokens = requests
    .map((r) => r.asIs.completionTokens)
    .filter((x): x is number => x !== null);
  const lowTokens = requests
    .map((r) => r.low.completionTokens)
    .filter((x): x is number => x !== null);
  const baseMedian = median(baseTokens);
  const lowMedian = median(lowTokens);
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
  };
  const adopt =
    summary.completed === 16 &&
    summary.lowAll200 &&
    summary.lowAllParsed &&
    dropFraction !== null &&
    dropFraction >= 0.3 &&
    summary.primaryChangedIdMatches >= 14;
  const out = {
    generatedAt: new Date().toISOString(),
    modelRequested: NEXUS_AUTO_MODEL,
    judgeMaxTokens: JUDGE_MAX_TOKENS,
    selection:
      "Judge requests whose 005 fresh replay events produced cards; the 005 fresh replay has 17 Position changed cards, so 16 of them were taken in replay order under the 16-request cap.",
    summary: { ...summary, adoptReasoningEffortLow: adopt },
    requests,
  };
  mkdirSync(evalsDir, { recursive: true });
  const outPath = resolve(evalsDir, "probe-effort.json");
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(
    `[probe] wrote ${outPath} completed=${requests.length} lowAll200=${summary.lowAll200} lowAllParsed=${summary.lowAllParsed} drop=${dropFraction} matches=${summary.primaryChangedIdMatches}/16 adopt=${adopt}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
