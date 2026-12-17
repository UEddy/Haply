import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Corpus, Sentence, Turn } from "./verify";
import {
  callLog,
  chatJson,
  fetchAndSaveModels,
  getModelSelection,
  queryUsageSavings,
  resetCallLog,
  sumCallTokens,
  usageRangeAround,
  type UsageSavingsSnapshot,
} from "./nexus";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const corpusDir = resolve(root, "data/corpus");
const positionsDir = resolve(root, "data/positions");

export interface RawPosition {
  topic: string;
  claim: string;
  sentenceIds: string[];
}

export interface PositionSentence {
  id: string;
  text: string;
  page: number;
}

export interface CachedPosition extends RawPosition {
  sentences: PositionSentence[];
  text: string;
  page: number;
}

export interface CacheEntry {
  hash: string;
  packageId: string;
  date: string;
  hearing: string;
  turnId: string;
  modelRequested: string;
  modelServed: string;
  positions: CachedPosition[];
}

export interface PositionsFile {
  speaker: string;
  generatedAt: string;
  model: { requested: string; servedCounts: Record<string, number> };
  entries: Record<string, CacheEntry>;
}

export const SPEAKERS = ["powell", "yellen"] as const;
export type Speaker = (typeof SPEAKERS)[number];

const SPEAKER_NAMES: Record<string, string> = {
  powell: "Jerome Powell",
  yellen: "Janet Yellen",
};

export const CANONICAL_TOPICS = [
  "inflation outlook",
  "inflation persistence",
  "bank capital requirements",
  "rate path",
  "balance sheet",
  "labor market",
  "debt limit",
  "deposit insurance",
];

export function loadCorpora(): Corpus[] {
  const files = readdirSync(corpusDir).filter((f) => f.endsWith(".json"));
  const corpora = files.map(
    (f) => JSON.parse(readFileSync(resolve(corpusDir, f), "utf8")) as Corpus,
  );
  corpora.sort((a, b) => a.date.localeCompare(b.date) || a.packageId.localeCompare(b.packageId));
  return corpora;
}

export function turnHash(speaker: string, text: string): string {
  return createHash("sha256").update(`${speaker}\n${text}`).digest("hex").slice(0, 24);
}

function buildPrompt(speaker: string, date: string, sentences: Sentence[]): string {
  const lines = sentences.map((s) => `[${s.id}] ${s.text}`).join("\n");
  return `Official: ${SPEAKER_NAMES[speaker] ?? speaker} (${speaker})
Hearing date: ${date}
Speaker turn:
${lines}

Extract the substantive position statements this official makes in this turn.
A position statement is a claim about policy, the economy, a financial institution, or how the official characterizes conditions.
Skip greetings, thanks, procedural remarks, and pure courtesies.

Return JSON only: an array of objects {"topic": string, "claim": string, "sentenceIds": string[]}.
- topic: short lowercase canonical label. Prefer one of: ${CANONICAL_TOPICS.map((t) => `"${t}"`).join(", ")}. Use "inflation persistence" for claims about whether inflation is transitory, temporary, or persistent. Use another short label only if none fit.
- claim: one-line neutral paraphrase of the position, not a quote.
- sentenceIds: exact ids from the bracketed list above that state this position (one or more).
If there are no position statements, return [].
`;
}

function normalizeRawPositions(raw: unknown, turnSentences: Sentence[]): RawPosition[] {
  const arr = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as { positions?: unknown }).positions)
      ? (raw as { positions: unknown[] }).positions
      : [];
  const validIds = new Set(turnSentences.map((s) => s.id));
  const out: RawPosition[] = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const topic = typeof rec.topic === "string" ? rec.topic.trim().toLowerCase() : "";
    const claim = typeof rec.claim === "string" ? rec.claim.trim() : "";
    const idsRaw = Array.isArray(rec.sentenceIds) ? rec.sentenceIds : [];
    const ids = idsRaw
      .filter((x): x is string => typeof x === "string")
      .map((x) => x.trim())
      .filter((id) => validIds.has(id));
    const uniqueIds = [...new Set(ids)];
    if (!topic || !claim || uniqueIds.length === 0) continue;
    out.push({ topic, claim, sentenceIds: uniqueIds });
  }
  return out;
}

function attachVerbatim(raw: RawPosition[], turnSentences: Sentence[]): CachedPosition[] {
  const byId = new Map(turnSentences.map((s) => [s.id, s]));
  const out: CachedPosition[] = [];
  for (const p of raw) {
    const ids = p.sentenceIds.filter((id) => byId.has(id));
    if (ids.length === 0) continue;
    const ordered = turnSentences.filter((s) => ids.includes(s.id));
    const sentences: PositionSentence[] = ordered.map((s) => ({
      id: s.id,
      text: s.text,
      page: s.page,
    }));
    out.push({
      topic: p.topic,
      claim: p.claim,
      sentenceIds: ordered.map((s) => s.id),
      sentences,
      text: sentences.map((s) => s.text).join(" "),
      page: sentences[0]?.page ?? 0,
    });
  }
  return out;
}

export function loadPositionsFile(speaker: string): PositionsFile | null {
  const path = resolve(positionsDir, `${speaker}.json`);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf8")) as PositionsFile;
}

export async function buildPositions(): Promise<void> {
  mkdirSync(positionsDir, { recursive: true });
  const ids = await fetchAndSaveModels();
  const selection = getModelSelection();
  console.log(`Models listed: ${ids.length}`);
  console.log(`Selected FAST model: ${selection.fast}`);
  console.log(`Selected STRONG model: ${selection.strong}`);

  const corpora = loadCorpora();
  const runStart = Date.now();
  const range = usageRangeAround(runStart, runStart);
  const usageBefore: UsageSavingsSnapshot = await queryUsageSavings(range.start, range.end);

  resetCallLog();
  for (const speaker of SPEAKERS) {
    const filePath = resolve(positionsDir, `${speaker}.json`);
    const existing: PositionsFile = existsSync(filePath)
      ? (JSON.parse(readFileSync(filePath, "utf8")) as PositionsFile)
      : {
          speaker,
          generatedAt: new Date().toISOString(),
          model: { requested: selection.fast, servedCounts: {} },
          entries: {},
        };

    const jobs: { corpus: Corpus; turn: Turn; sentences: Sentence[]; hash: string }[] = [];
    for (const corpus of corpora) {
      const turnSentences = new Map<string, Sentence[]>();
      for (const s of corpus.sentences) {
        if (s.speaker !== speaker) continue;
        const list = turnSentences.get(s.turnId) ?? [];
        list.push(s);
        turnSentences.set(s.turnId, list);
      }
      for (const turn of corpus.turns) {
        if (turn.speaker !== speaker || turn.kind !== "spoken") continue;
        const sentences = turnSentences.get(turn.id) ?? [];
        if (sentences.length === 0) continue;
        const hash = turnHash(speaker, turn.text);
        jobs.push({ corpus, turn, sentences, hash });
      }
    }

    const todo = jobs.filter((j) => !existing.entries[j.hash]);
    const cached = jobs.length - todo.length;
    const logStart = callLog.length;
    console.log(
      `[${speaker}] spoken turns: ${jobs.length}, cached: ${cached}, to extract: ${todo.length}`,
    );

    const flush = () => {
      existing.generatedAt = new Date().toISOString();
      writeFileSync(filePath, JSON.stringify(existing, null, 2) + "\n");
    };

    let completed = 0;
    let failed = 0;
    const workers = Array.from({ length: 4 }, async () => {
      while (true) {
        const job = todo.shift();
        if (!job) return;
        const prompt = buildPrompt(speaker, job.corpus.date, job.sentences);
        try {
          const res = await chatJson<unknown>({
            kind: "fast",
            tag: `positions:${speaker}:${job.turn.id}`,
            maxTokens: 4000,
            temperature: 0,
            messages: [
              {
                role: "system",
                content:
                  "You extract sworn testimony positions. Return only valid JSON, with no commentary.",
              },
              { role: "user", content: prompt },
            ],
          });
          const raw = normalizeRawPositions(res.data, job.sentences);
          const positions = attachVerbatim(raw, job.sentences);
          existing.entries[job.hash] = {
            hash: job.hash,
            packageId: job.corpus.packageId,
            date: job.corpus.date,
            hearing: job.corpus.packageId,
            turnId: job.turn.id,
            modelRequested: res.modelRequested,
            modelServed: res.modelServed,
            positions,
          };
        } catch (err) {
          failed++;
          console.error(
            `[${speaker}] turn ${job.turn.id} failed: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
        completed++;
        if (completed % 15 === 0) {
          console.log(`[${speaker}] processed ${completed}/${jobs.length - cached}`);
          flush();
        }
      }
    });
    await Promise.all(workers);
    flush();

    const speakerStats = sumCallTokens(callLog.slice(logStart));
    const positionCount = Object.values(existing.entries).reduce(
      (n, e) => n + e.positions.length,
      0,
    );
    const cachedServed: Record<string, number> = {};
    for (const entry of Object.values(existing.entries)) {
      cachedServed[entry.modelServed] = (cachedServed[entry.modelServed] ?? 0) + 1;
    }
    existing.model = { requested: selection.fast, servedCounts: cachedServed };
    flush();

    console.log(
      `[${speaker}] done. new calls: ${speakerStats.calls}, failed turns: ${failed}, total cached positions: ${positionCount}`,
    );
    console.log(
      `[${speaker}] tokens: prompt=${speakerStats.promptTokens} completion=${speakerStats.completionTokens} total=${speakerStats.totalTokens}; per-call cost sum=${speakerStats.costSum ?? "null"}`,
    );
  }

  const allStats = sumCallTokens(callLog);
  console.log(
    `[positions] totals: calls=${allStats.calls} prompt=${allStats.promptTokens} completion=${allStats.completionTokens} total=${allStats.totalTokens}`,
  );
  console.log(`[positions] models served: ${JSON.stringify(allStats.servedCounts)}`);
  console.log(`[positions] per-call cost sum (from API usage.cost): ${allStats.costSum ?? "null"}`);

  const runEnd = Date.now();
  const afterRange = usageRangeAround(runStart, runEnd);
  const usageAfter = await queryUsageSavings(afterRange.start, afterRange.end);
  const delta =
    usageBefore.ok &&
    usageAfter.ok &&
    usageBefore.totalCostUsd !== null &&
    usageAfter.totalCostUsd !== null
      ? usageAfter.totalCostUsd - usageBefore.totalCostUsd
      : null;
  console.log(
    `[positions] Usage Savings range ${afterRange.start.toISOString().slice(0, 10)}..${afterRange.end.toISOString().slice(0, 10)}: before=${usageBefore.totalCostUsd ?? "null"} after=${usageAfter.totalCostUsd ?? "null"} delta=${delta ?? "null"}`,
  );
  console.log(`[positions] Usage Savings by model: ${JSON.stringify(usageAfter.byModel)}`);
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  buildPositions().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
