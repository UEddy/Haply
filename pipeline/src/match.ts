import type { Corpus, Sentence } from "./verify";
import { loadPositionsFile } from "./positions";
import { canonicalTopic, ensureTopicMap } from "./topics";
import {
  chatJson,
  type CallRecord,
} from "./nexus";
import {
  gateCard,
  type Card,
  type CurrentSentence,
  type GateResult,
  type JudgeResult,
  type PriorCandidate,
} from "./gate";

export interface FlatPosition {
  speaker: string;
  topic: string;
  claim: string;
  sentenceIds: string[];
  sentences: { id: string; text: string; page: number }[];
  text: string;
  page: number;
  hearing: string;
  date: string;
  govinfoUrl: string;
  turnId: string;
}

export async function loadFlatPositions(
  speaker: string,
  corporaByPackage: Map<string, Corpus>,
): Promise<FlatPosition[]> {
  const file = loadPositionsFile(speaker);
  if (!file) return [];
  const topicMap = await ensureTopicMap(speaker);
  const out: FlatPosition[] = [];
  for (const entry of Object.values(file.entries)) {
    const corpus = corporaByPackage.get(entry.packageId);
    for (const p of entry.positions) {
      out.push({
        speaker,
        topic: canonicalTopic(p.topic, topicMap),
        claim: p.claim,
        sentenceIds: p.sentenceIds,
        sentences: p.sentences,
        text: p.text,
        page: p.page,
        hearing: entry.hearing ?? entry.packageId,
        date: entry.date,
        govinfoUrl: corpus?.pdfUrl ?? "",
        turnId: entry.turnId,
      });
    }
  }
  return out;
}

export function buildTopicList(positions: FlatPosition[]): string[] {
  const counts = new Map<string, number>();
  for (const p of positions) {
    counts.set(p.topic, (counts.get(p.topic) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([topic]) => topic);
}

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "been", "but", "by", "can", "could", "did",
  "do", "does", "for", "from", "had", "has", "have", "he", "her", "him", "his", "how",
  "i", "if", "in", "into", "is", "it", "its", "me", "my", "no", "not", "of", "on", "or",
  "our", "out", "she", "so", "that", "the", "their", "them", "then", "there", "these",
  "they", "this", "those", "to", "us", "was", "we", "were", "what", "when", "where",
  "which", "who", "will", "with", "would", "you", "your", "about", "all", "also", "any",
  "because", "more", "most", "some", "such", "than", "very", "just", "now", "well",
]);

export function tokenize(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const out: string[] = [];
  for (const t of raw) {
    if (t.length < 2 || STOPWORDS.has(t)) continue;
    let norm = t;
    if (norm.endsWith("ies") && norm.length > 4) norm = norm.slice(0, -3) + "y";
    else if (norm.endsWith("s") && !norm.endsWith("ss") && norm.length > 3) norm = norm.slice(0, -1);
    out.push(norm);
  }
  return out;
}

interface Bm25Index {
  df: Map<string, number>;
  docLen: number[];
  avgdl: number;
  n: number;
}

function buildBm25(docs: string[][]): Bm25Index {
  const df = new Map<string, number>();
  const docLen: number[] = [];
  for (const tokens of docs) {
    docLen.push(tokens.length);
    for (const term of new Set(tokens)) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }
  const n = docs.length;
  const avgdl = n > 0 ? docLen.reduce((a, b) => a + b, 0) / n : 0;
  return { df, docLen, avgdl, n };
}

function bm25Score(index: Bm25Index, docTokens: string[], docIdx: number, query: string[]): number {
  const k1 = 1.5;
  const b = 0.75;
  const tf = new Map<string, number>();
  for (const t of docTokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  let score = 0;
  for (const term of query) {
    const f = tf.get(term) ?? 0;
    if (f === 0) continue;
    const df = index.df.get(term) ?? 0;
    const idf = Math.log(1 + (index.n - df + 0.5) / (df + 0.5));
    const dl = index.docLen[docIdx] || 1;
    const denom = f + k1 * (1 - b + (b * dl) / (index.avgdl || 1));
    score += idf * ((f * (k1 + 1)) / denom);
  }
  return score;
}

export interface RetrieveArgs {
  positions: FlatPosition[];
  speaker: string;
  replayDate: string;
  topics: string[];
  queryText: string;
  topK?: number;
}

export function retrieveCandidates(args: RetrieveArgs): {
  candidates: PriorCandidate[];
  scored: { sentenceIds: string[]; topic: string; date: string; score: number }[];
} {
  const { positions, speaker, replayDate, topics, queryText } = args;
  const topK = args.topK ?? 6;
  const topicSet = new Set(topics.map((t) => t.toLowerCase()));
  const earlier = positions.filter(
    (p) => p.speaker === speaker && p.date < replayDate && p.govinfoUrl !== undefined,
  );
  if (earlier.length === 0 || topicSet.size === 0) return { candidates: [], scored: [] };

  const docs = earlier.map((p) => tokenize(`${p.claim} ${p.text}`));
  const index = buildBm25(docs);
  const queryTokens = tokenize(queryText);

  const matching = earlier
    .map((p, i) => ({ p, i, score: bm25Score(index, docs[i], i, queryTokens) }))
    .filter((x) => topicSet.has(x.p.topic));

  matching.sort(
    (a, b) =>
      b.score - a.score ||
      b.p.date.localeCompare(a.p.date) ||
      a.p.sentenceIds[0].localeCompare(b.p.sentenceIds[0]),
  );
  const top = matching.slice(0, topK);

  // De-duplicate positions that point at the same sentence set.
  const seen = new Set<string>();
  const candidates: PriorCandidate[] = [];
  const scored: { sentenceIds: string[]; topic: string; date: string; score: number }[] = [];
  for (const { p, score } of top) {
    const key = p.sentenceIds.join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    scored.push({ sentenceIds: p.sentenceIds, topic: p.topic, date: p.date, score });
    candidates.push({
      sentenceIds: p.sentenceIds,
      sentences: p.sentences,
      text: p.text,
      page: p.page,
      hearing: p.hearing,
      date: p.date,
      govinfoUrl: p.govinfoUrl,
      speaker: p.speaker,
      topic: p.topic,
      claim: p.claim,
    });
  }
  return { candidates, scored };
}

export interface ScreenResult {
  positional: boolean;
  topics: string[];
  record: CallRecord;
}

export async function screenSentence(args: {
  speaker: string;
  sentenceText: string;
  contextSentences: string[];
  question: string;
  topics: string[];
  tag: string;
}): Promise<ScreenResult> {
  const contextBlock =
    args.contextSentences.length > 0
      ? args.contextSentences.map((s) => `- ${s}`).join("\n")
      : "- (none)";
  const prompt = `Speaker: ${args.speaker}
Question: ${args.question.slice(0, 700)}
Preceding sentences by the speaker:
${contextBlock}
Sentence: ${args.sentenceText}

Topics: ${args.topics.join("; ")}

Set positional to true only if the Sentence does one of these:
- states the speaker's own assessment, forecast, expectation, intention or commitment;
- describes the speaker's own earlier words, positions or commitments.
Set positional to false for pleasantries, procedure, thanks, restating the question, plain descriptions of facts, and announcements of data releases.
If positional is true, list applicable topic labels chosen only from Topics.
Return JSON only: {"positional": boolean, "topics": string[]}`;

  const res = await chatJson<{ positional?: unknown; topics?: unknown }>({
    tag: args.tag,
    maxTokens: 400,
    temperature: 0,
    messages: [
      {
        role: "system",
        content: "You screen testimony sentences. Return only valid JSON.",
      },
      { role: "user", content: prompt },
    ],
  });

  const positional = res.data.positional === true;
  const existing = new Map(args.topics.map((t) => [t.toLowerCase(), t]));
  const rawTopics = Array.isArray(res.data.topics) ? res.data.topics : [];
  const topics: string[] = [];
  for (const t of rawTopics) {
    if (typeof t !== "string") continue;
    const key = t.trim().toLowerCase();
    const match = existing.get(key);
    if (match && !topics.includes(match)) topics.push(match);
  }
  const record: CallRecord = {
    tag: res.tag,
    modelRequested: res.modelRequested,
    modelServed: res.modelServed,
    promptTokens: res.promptTokens,
    completionTokens: res.completionTokens,
    totalTokens: res.totalTokens,
    ms: res.ms,
    ttftMs: res.ttftMs,
    cost: res.cost,
    finishReason: res.finishReason,
  };
  return { positional, topics, record };
}

const VALID_LABELS = new Set(["consistent", "changed", "none", "decline"]);

export async function judgeCandidates(args: {
  speaker: string;
  replayDate: string;
  sentenceText: string;
  contextSentences: string[];
  question: string;
  candidates: PriorCandidate[];
  tag: string;
}): Promise<{ judge: JudgeResult; record: CallRecord }> {
  const contextBlock =
    args.contextSentences.length > 0
      ? args.contextSentences.map((s) => `- ${s}`).join("\n")
      : "- (none)";
  const candidateBlocks = args.candidates
    .map((c, idx) => {
      const sentenceLines = c.sentences
        .map((s) => `  [${s.id}] ${s.text}`)
        .join("\n");
      return `Candidate ${idx + 1} (hearing ${c.hearing}, date ${c.date}, topic ${c.topic}, claim: ${c.claim}):\n${sentenceLines}`;
    })
    .join("\n\n");

  const prompt = `Compare a current statement by ${args.speaker} with their own earlier sworn statements. Do not judge whether any statement is true or false. Only compare the speaker with their own earlier words.

Current hearing date: ${args.replayDate}
Question: ${args.question.slice(0, 900)}
Preceding sentences by the speaker:
${contextBlock}
Current sentence: ${args.sentenceText}

Earlier candidate statements:
${candidateBlocks}

Choose one label:
- "consistent": the current sentence makes essentially the same substantive claim as an earlier candidate about the same subject, and the speaker is not stepping away from the earlier characterization. Mere topical overlap is not enough.
- "changed": the earlier statement and the current sentence cannot both stand as the speaker's position. This includes abandoning, retiring, walking back, or ceasing to use a characterization the speaker earlier applied to the same subject, even if the speaker frames it as a clarification. An ordinary update in data or a statement about a different subject is not changed.
- "none": the candidates are only loosely related or about a different subject.
- "decline": you are unsure or the comparison is not clear.
Prefer "decline" when unsure.

Return JSON only: {"label": "consistent" | "changed" | "none" | "decline", "priorSentenceId": string | null, "reason": string, "followUp": string}
- priorSentenceId: the exact id of the single best earlier sentence for consistent or changed, copied from the brackets without the brackets; null for none or decline.
- reason: one short sentence.
- followUp: one question a senator could ask now. Quote the earlier sentence words exactly and name the earlier hearing date in YYYY-MM-DD form. Empty string if label is none or decline.`;

  const res = await chatJson<Record<string, unknown>>({
    tag: args.tag,
    maxTokens: 1800,
    temperature: 0,
    messages: [
      {
        role: "system",
        content:
          "You compare a speaker only with their own earlier sworn words. Return only valid JSON.",
      },
      { role: "user", content: prompt },
    ],
  });

  const rawLabel = typeof res.data.label === "string" ? res.data.label.trim().toLowerCase() : "decline";
  const label = VALID_LABELS.has(rawLabel) ? rawLabel : "decline";
  let rawPrior: unknown = res.data.priorSentenceId;
  if (Array.isArray(rawPrior)) rawPrior = rawPrior[0];
  let priorSentenceId: string | null = null;
  if (typeof rawPrior === "string") {
    const cleaned = rawPrior.trim().replace(/^[\[\]"']+/, "").replace(/[\[\]"']+$/, "").trim();
    if (cleaned.length > 0) priorSentenceId = cleaned;
  }
  const reason = typeof res.data.reason === "string" ? res.data.reason.trim() : "";
  const followUp = typeof res.data.followUp === "string" ? res.data.followUp.trim() : "";
  const record: CallRecord = {
    tag: res.tag,
    modelRequested: res.modelRequested,
    modelServed: res.modelServed,
    promptTokens: res.promptTokens,
    completionTokens: res.completionTokens,
    totalTokens: res.totalTokens,
    ms: res.ms,
    ttftMs: res.ttftMs,
    cost: res.cost,
    finishReason: res.finishReason,
  };
  return {
    judge: { label, priorSentenceId, reason, followUp },
    record,
  };
}

export interface ProcessedSentence {
  screen: ScreenResult;
  candidates: PriorCandidate[];
  scoredCandidates: { sentenceIds: string[]; topic: string; date: string; score: number }[];
  escalated: boolean;
  judge: JudgeResult | null;
  judgeRecord: CallRecord | null;
  gate: GateResult | null;
  card: Card | null;
  outcome: "not_positional" | "no_prior_statement" | "card" | "no_card" | "rejected";
  reason?: string;
  msTotal: number;
}

export async function processSentence(args: {
  speaker: string;
  currentCorpus: Corpus;
  corporaByPackage: Map<string, Corpus>;
  sentence: Sentence;
  contextSentences: string[];
  question: string;
  positions: FlatPosition[];
  topics: string[];
  replayDate: string;
}): Promise<ProcessedSentence> {
  const started = Date.now();
  let screen: ScreenResult | null = null;
  let lastScreenErr: unknown = null;
  for (let attempt = 0; attempt < 3 && screen === null; attempt++) {
    try {
      screen = await screenSentence({
        speaker: args.speaker,
        sentenceText: args.sentence.text,
        contextSentences: args.contextSentences,
        question: args.question,
        topics: args.topics,
        tag:
          attempt === 0
            ? `screen:${args.sentence.id}`
            : `screen:${args.sentence.id}:retry-${attempt}`,
      });
    } catch (err) {
      lastScreenErr = err;
      if (attempt < 2) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  if (screen === null) {
    throw lastScreenErr instanceof Error ? lastScreenErr : new Error(String(lastScreenErr));
  }

  let candidates: PriorCandidate[] = [];
  let scoredCandidates: ProcessedSentence["scoredCandidates"] = [];
  let escalated = false;
  let judge: JudgeResult | null = null;
  let judgeRecord: CallRecord | null = null;
  let gate: GateResult | null = null;
  let card: Card | null = null;
  let outcome: ProcessedSentence["outcome"] = "not_positional";
  let reason: string | undefined;

  if (screen.positional) {
    const queryText = args.sentence.text;
    const retrieved = retrieveCandidates({
      positions: args.positions,
      speaker: args.speaker,
      replayDate: args.replayDate,
      topics: screen.topics,
      queryText,
    });
    candidates = retrieved.candidates;
    scoredCandidates = retrieved.scored;

    if (candidates.length === 0) {
      outcome = "no_prior_statement";
    } else {
      escalated = true;
      try {
        const judged = await judgeCandidates({
          speaker: args.speaker,
          replayDate: args.replayDate,
          sentenceText: args.sentence.text,
          contextSentences: args.contextSentences,
          question: args.question,
          candidates,
          tag: `judge:${args.sentence.id}`,
        });
        judge = judged.judge;
        judgeRecord = judged.record;

        const priorCandidate = candidates.find((c) =>
          c.sentenceIds.includes(judge!.priorSentenceId ?? ""),
        );
        const priorCorpus = priorCandidate
          ? args.corporaByPackage.get(priorCandidate.hearing)
          : undefined;
        const currentSentence: CurrentSentence = {
          id: args.sentence.id,
          speaker: args.sentence.speaker,
          text: args.sentence.text,
          page: args.sentence.page,
        };
        if (judge.label !== "consistent" && judge.label !== "changed") {
          outcome = "no_card";
          reason = `judge_${judge.label}`;
        } else if (priorCorpus) {
          const msToCard = Date.now() - started;
          gate = gateCard({
            currentCorpus: args.currentCorpus,
            priorCorpus,
            currentSentence,
            candidates,
            judge,
            speaker: args.speaker,
            replayedDate: args.replayDate,
            servedBy: judgeRecord.modelServed,
            msToCard,
          });
          if (gate.ok) {
            card = gate.card;
            outcome = "card";
          } else {
            outcome = "rejected";
            reason = gate.reason;
          }
        } else {
          outcome = "rejected";
          reason = "prior_corpus_missing";
        }
      } catch (err) {
        judge = null;
        judgeRecord = null;
        outcome = "no_card";
        reason = `judge_error:${err instanceof Error ? err.message.slice(0, 160) : String(err)}`;
      }
    }
  }

  return {
    screen,
    candidates,
    scoredCandidates,
    escalated,
    judge,
    judgeRecord,
    gate,
    card,
    outcome,
    reason,
    msTotal: Date.now() - started,
  };
}
