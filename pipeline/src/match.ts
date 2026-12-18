import type { Corpus, Sentence } from "./verify";
import { loadPositionsFile } from "./positions";
import { canonicalTopic, ensureTopicMap } from "./topics";
import {
  chatJson,
  ChatJsonError,
  NEXUS_AUTO_MODEL,
  UsageCapError,
  type CallRecord,
  type ChatMessage,
} from "./nexus";
import {
  gateCard,
  type Card,
  type CurrentSentence,
  type GateResult,
  type JudgeRelation,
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
  const topK = args.topK ?? 10;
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

  // First take the best-scoring candidate from each earlier hearing that has
  // any matching canonical topic, then fill the remaining slots by score.
  const keyOf = (p: FlatPosition): string => p.sentenceIds.join(",");
  const seenKeys = new Set<string>();
  const seenHearings = new Set<string>();
  const top: typeof matching = [];
  for (const item of matching) {
    if (top.length >= topK) break;
    if (seenHearings.has(item.p.hearing)) continue;
    const key = keyOf(item.p);
    if (seenKeys.has(key)) continue;
    seenHearings.add(item.p.hearing);
    seenKeys.add(key);
    top.push(item);
  }
  for (const item of matching) {
    if (top.length >= topK) break;
    const key = keyOf(item.p);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    top.push(item);
  }

  const candidates: PriorCandidate[] = [];
  const scored: { sentenceIds: string[]; topic: string; date: string; score: number }[] = [];
  for (const { p, score } of top) {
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
  attempts: CallRecord[];
  retryWaitMs: number;
}

export function buildScreenMessages(args: {
  speaker: string;
  sentenceText: string;
  contextSentences: string[];
  question: string;
  topics: string[];
}): ChatMessage[] {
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

Set positional to true only if the Sentence itself carries the speaker's own assessment, forecast, expectation, intention, or commitment, or explicitly looks back on the speaker's own earlier words, positions, or commitments.
Set positional to false for everything else, including:
- plain facts, figures, data, or descriptions of conditions without the speaker's own judgment;
- descriptions of what others said or did, or of existing rules, laws, or institutional procedures;
- restating the question, answering with information only, greetings, thanks, or procedure;
- announcing data releases, reports, or publications.
When in doubt, set positional to false.
If positional is true, list applicable topic labels chosen only from Topics. If positional is false, return an empty topics array.
Return JSON only: {"positional": boolean, "topics": string[]}`;
  return [
    {
      role: "system",
      content: "You screen testimony sentences. Return only valid JSON.",
    },
    { role: "user", content: prompt },
  ];
}

export async function screenSentence(args: {
  speaker: string;
  sentenceText: string;
  contextSentences: string[];
  question: string;
  topics: string[];
  tag: string;
  fresh?: boolean;
}): Promise<ScreenResult> {
  const res = await chatJson<{ positional?: unknown; topics?: unknown }>({
    tag: args.tag,
    maxTokens: 400,
    temperature: 0,
    fresh: args.fresh,
    messages: buildScreenMessages(args),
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
    queueMs: res.queueMs,
    ttftMs: res.ttftMs,
    cost: res.cost,
    finishReason: res.finishReason,
    cached: res.cached,
  };
  return {
    positional,
    topics,
    record,
    attempts: res.attempts,
    retryWaitMs: 0,
  };
}

const VALID_RELATIONS = new Set(["consistent", "changed", "unrelated"]);

function cleanId(raw: unknown): string | null {
  let value: unknown = raw;
  if (Array.isArray(value)) value = value[0];
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/^[\[\]"']+/, "").replace(/[\[\]"']+$/, "").trim();
  return cleaned.length > 0 ? cleaned : null;
}

function cleanRelation(raw: unknown): string {
  if (typeof raw !== "string") return "unrelated";
  const value = raw.trim().toLowerCase();
  return VALID_RELATIONS.has(value) ? value : "unrelated";
}

export const JUDGE_MAX_TOKENS = 9600;
export const CHECK_MAX_TOKENS = 2400;

// Reasoning effort sent on judge requests only. Set to "medium" by the task
// 006b probe (data/evals/probe-effort.json) only if its adoption rule passed;
// undefined keeps the account default. The screen and the check never set it.
export const JUDGE_REASONING_EFFORT: "low" | "medium" | "high" | undefined = undefined;

// Speculative checks: when a sentence escalates, checks are started on this
// many prior sentences (candidates in retrieval order, sentences in candidate
// order) while the judge runs. 3 is the cap allowed by task 006b and covers
// the most judge picks in the 005c fresh run 1 measurement.
export const SPECULATIVE_CHECK_COUNT = 3;

// Whether processSentence speculates by default. Task 006b adoption rule:
// default on only if one fresh Nov 30 run showed p50 ms to card down at least
// 20 percent and total cost up at most 35 percent against 005c fresh run 1.
// The measured run did not meet the p50 rule, so the default stays off and
// --speculate opts in.
export const SPECULATE_DEFAULT = false;


export function buildJudgeMessages(args: {
  speaker: string;
  replayDate: string;
  sentenceText: string;
  contextSentences: string[];
  question: string;
  candidates: PriorCandidate[];
}): ChatMessage[] {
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

Judge every candidate. For each candidate choose one relation:
- "consistent": the current sentence makes essentially the same substantive claim as the candidate about the same subject, and the speaker is not stepping away from the earlier characterization. Mere topical overlap is not enough.
- "changed": the earlier statement and the current sentence cannot both stand as the speaker's position. This includes abandoning, retiring, walking back, or ceasing to use a characterization the speaker earlier applied to the same subject, even if the speaker frames it as a clarification. It also includes the speaker now acknowledging that an earlier expectation, forecast, or characterization did not hold, judged against the earlier sentence that stated it. An ordinary update in data or a statement about a different subject is not changed.
- "unrelated": the candidate is only loosely related, about a different subject, or you are unsure whether the positions conflict or agree.
Prefer "unrelated" when unsure.

Return JSON only: {"relations": [{"priorSentenceId": string, "relation": "consistent" | "changed" | "unrelated"}], "primaryChangedId": string | null, "primaryConsistentId": string | null, "reason": string, "followUp": string}
- relations: one entry for every candidate above. priorSentenceId is the exact id of the sentence within that candidate that states the comparison, copied from the brackets without the brackets.
- primaryChangedId: the exact sentence id of the single strongest changed candidate, or null if none.
- primaryConsistentId: the exact sentence id of the single strongest consistent candidate, or null if none. Do not use the same id for both.
- reason: one short sentence.
- followUp: one question a senator could ask now. If primaryChangedId is set, quote that earlier sentence word for word and name its hearing date in YYYY-MM-DD form. Otherwise quote the primary consistent sentence word for word and name its date. Empty string if neither id is set.`;
  return [
    {
      role: "system",
      content:
        "You compare a speaker only with their own earlier sworn words. Return only valid JSON.",
    },
    { role: "user", content: prompt },
  ];
}

export async function judgeCandidates(args: {
  speaker: string;
  replayDate: string;
  sentenceText: string;
  contextSentences: string[];
  question: string;
  candidates: PriorCandidate[];
  tag: string;
  fresh?: boolean;
}): Promise<{ judge: JudgeResult; record: CallRecord; attempts: CallRecord[]; retryWaitMs: number }> {
  const res = await chatJson<Record<string, unknown>>({
    tag: args.tag,
    maxTokens: JUDGE_MAX_TOKENS,
    temperature: 0,
    fresh: args.fresh,
    ...(JUDGE_REASONING_EFFORT !== undefined
      ? { reasoningEffort: JUDGE_REASONING_EFFORT }
      : {}),
    messages: buildJudgeMessages(args),
  });

  const candidateSentenceIds = new Set<string>();
  for (const c of args.candidates) {
    for (const id of c.sentenceIds) candidateSentenceIds.add(id);
    for (const s of c.sentences) candidateSentenceIds.add(s.id);
  }

  const resolveCandidateId = (raw: unknown): string | null => {
    const id = cleanId(raw);
    if (!id) return null;
    if (candidateSentenceIds.has(id)) return id;
    const suffixMatches = [...candidateSentenceIds].filter((cid) => cid.endsWith(`-${id}`));
    return suffixMatches.length === 1 ? suffixMatches[0] : id;
  };

  const rawRelations = Array.isArray(res.data.relations) ? res.data.relations : [];
  const relations: JudgeRelation[] = [];
  const seenRelationIds = new Set<string>();
  for (const item of rawRelations) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const id = resolveCandidateId(rec.priorSentenceId);
    if (!id || !candidateSentenceIds.has(id) || seenRelationIds.has(id)) continue;
    seenRelationIds.add(id);
    relations.push({ priorSentenceId: id, relation: cleanRelation(rec.relation) });
  }

  let primaryChangedId = resolveCandidateId(res.data.primaryChangedId);
  let primaryConsistentId = resolveCandidateId(res.data.primaryConsistentId);
  const relationById = new Map(relations.map((r) => [r.priorSentenceId, r.relation]));
  if (primaryChangedId) {
    const rel = relationById.get(primaryChangedId);
    if (rel && rel !== "changed") primaryChangedId = null;
  }
  if (primaryConsistentId) {
    const rel = relationById.get(primaryConsistentId);
    if (rel && rel !== "consistent") primaryConsistentId = null;
  }
  if (primaryChangedId && primaryChangedId === primaryConsistentId) {
    primaryConsistentId = null;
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
    queueMs: res.queueMs,
    ttftMs: res.ttftMs,
    cost: res.cost,
    finishReason: res.finishReason,
    cached: res.cached,
  };
  return {
    judge: {
      relations,
      primaryChangedId,
      primaryConsistentId,
      reason,
      followUp,
    },
    record,
    attempts: res.attempts,
    retryWaitMs: 0,
  };
}

export interface CheckResult {
  earlierKind: string;
  currentStatesView: boolean | null;
  wordingOnly: boolean | null;
  relation: string;
  earlierPhrase: string;
  currentPhrase: string;
  earlierPhraseMatched: boolean;
  currentPhraseMatched: boolean;
  reason: string;
  record: CallRecord | null;
  attempts: CallRecord[];
  retryWaitMs: number;
}

const CHECK_RELATIONS = new Set(["revised", "new_conditions", "same", "unrelated"]);
const EARLIER_KINDS = new Set(["view", "report"]);

export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212\u2E3A\u2E3B\uFE58\uFE63\uFF0D]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export function phraseAppearsInSentence(phrase: string, sentence: string): boolean {
  const needle = normalizeForMatch(phrase);
  if (needle.length === 0) return false;
  return normalizeForMatch(sentence).includes(needle);
}

export function buildCheckMessages(args: {
  currentSentenceText: string;
  currentContext: string[];
  currentDate: string;
  priorSentenceText: string;
  priorContext: string[];
  priorDate: string;
  question: string;
}): ChatMessage[] {
  const block = (context: string[], sentence: string): string =>
    [...context, sentence].map((s) => `- ${s}`).join("\n");
  const prompt = `Current statement (date ${args.currentDate}):
${block(args.currentContext, args.currentSentenceText)}

Earlier statement (date ${args.priorDate}):
${block(args.priorContext, args.priorSentenceText)}

Question asked at the current hearing: ${args.question.slice(0, 900) || "(none)"}

Judge only the last line of each statement. Use the lines before it only to understand what words such as "that" or "it" refer to.

First, what kind of claim is the last line of the earlier statement?
- "view": an expectation, forecast, judgment, characterization, plan or goal of the speaker.
- "report": a description of data or conditions as they stood at that time.

Next, answer two questions about the last line of the current statement:
- "currentStatesView": true if the last line itself states the speaker's view, expectation, judgment or plan in its own words (words such as "that" or "it" may point to earlier lines). false if it only agrees with, confirms or answers the question, for example "yes", "that's right" or "so yes", without stating the view.
- "wordingOnly": true if the two last lines say the same thing in different words, so that the speaker's position on the point did not change.

Then pick the one relation that fits best:
- "revised": the last line of the current statement departs from a view, expectation, characterization or plan stated in the last line of the earlier statement, on the same specific point. This includes withdrawing or replacing an earlier word or description, saying an earlier expectation did not hold, or now expecting something different from what was expected before.
- "new_conditions": the current statement reports newer data or conditions, but does not depart from any view stated in the earlier statement.
- "same": the last line of the current statement repeats or agrees with the earlier view, even if the lines before it say something else.
- "unrelated": the two statements are about different points.
Copy the shortest phrase from the last line of each statement that shows your answer, character for character.
Return JSON only: {"earlierKind": "view" | "report", "currentStatesView": boolean, "wordingOnly": boolean, "relation": "revised" | "new_conditions" | "same" | "unrelated", "earlierPhrase": string, "currentPhrase": string, "reason": string}`;
  return [
    {
      role: "system",
      content:
        "You compare an earlier and a current statement by the same speaker. Return only valid JSON.",
    },
    { role: "user", content: prompt },
  ];
}

export async function checkRelation(args: {
  currentSentenceText: string;
  currentContext: string[];
  currentDate: string;
  priorSentenceText: string;
  priorContext: string[];
  priorDate: string;
  question: string;
  tag: string;
  fresh?: boolean;
}): Promise<{
  earlierKind: string;
  currentStatesView: boolean | null;
  wordingOnly: boolean | null;
  relation: string;
  earlierPhrase: string;
  currentPhrase: string;
  earlierPhraseMatched: boolean;
  currentPhraseMatched: boolean;
  reason: string;
  record: CallRecord;
  attempts: CallRecord[];
  retryWaitMs: number;
}> {
  const res = await chatJson<{
    earlierKind?: unknown;
    currentStatesView?: unknown;
    wordingOnly?: unknown;
    relation?: unknown;
    earlierPhrase?: unknown;
    currentPhrase?: unknown;
    reason?: unknown;
  }>({
    tag: args.tag,
    maxTokens: CHECK_MAX_TOKENS,
    temperature: 0,
    fresh: args.fresh,
    messages: buildCheckMessages(args),
  });

  const record: CallRecord = {
    tag: res.tag,
    modelRequested: res.modelRequested,
    modelServed: res.modelServed,
    promptTokens: res.promptTokens,
    completionTokens: res.completionTokens,
    totalTokens: res.totalTokens,
    ms: res.ms,
    queueMs: res.queueMs,
    ttftMs: res.ttftMs,
    cost: res.cost,
    finishReason: res.finishReason,
    cached: res.cached,
  };
  const rawKind =
    typeof res.data.earlierKind === "string" ? res.data.earlierKind.trim().toLowerCase() : "";
  const earlierKind = EARLIER_KINDS.has(rawKind) ? rawKind : "";
  const currentStatesView =
    typeof res.data.currentStatesView === "boolean" ? res.data.currentStatesView : null;
  const wordingOnly = typeof res.data.wordingOnly === "boolean" ? res.data.wordingOnly : null;
  const rawRelation =
    typeof res.data.relation === "string" ? res.data.relation.trim().toLowerCase() : "";
  const relation = CHECK_RELATIONS.has(rawRelation) ? rawRelation : "";
  const earlierPhrase =
    typeof res.data.earlierPhrase === "string" ? res.data.earlierPhrase.trim() : "";
  const currentPhrase =
    typeof res.data.currentPhrase === "string" ? res.data.currentPhrase.trim() : "";
  return {
    earlierKind,
    currentStatesView,
    wordingOnly,
    relation,
    earlierPhrase,
    currentPhrase,
    earlierPhraseMatched: phraseAppearsInSentence(earlierPhrase, args.priorSentenceText),
    currentPhraseMatched: phraseAppearsInSentence(currentPhrase, args.currentSentenceText),
    reason: typeof res.data.reason === "string" ? res.data.reason.trim() : "",
    record,
    attempts: res.attempts,
    retryWaitMs: 0,
  };
}

function priorContextSentences(
  corporaByPackage: Map<string, Corpus>,
  candidate: PriorCandidate | undefined,
  sentenceId: string,
): string[] {
  if (!candidate) return [];
  const corpus = corporaByPackage.get(candidate.hearing);
  if (!corpus) return [];
  const idx = corpus.sentences.findIndex((s) => s.id === sentenceId);
  if (idx < 0) return [];
  const sentence = corpus.sentences[idx];
  const out: string[] = [];
  for (let i = idx - 1; i >= 0 && out.length < 2; i--) {
    const prev = corpus.sentences[i];
    if (prev.turnId !== sentence.turnId) break;
    if (prev.speaker !== sentence.speaker) continue;
    out.unshift(prev.text);
  }
  return out;
}

export interface SpeculativeCheckStats {
  started: number;
  used: boolean;
  discarded: number;
  discardedAttempts: number;
  discardedMsAll: number;
  discardedTokensAll: number;
  discardedCostAll: number | null;
}

export interface ProcessedSentence {
  screen: ScreenResult;
  candidates: PriorCandidate[];
  scoredCandidates: { sentenceIds: string[]; topic: string; date: string; score: number }[];
  escalated: boolean;
  judge: JudgeResult | null;
  judgeRecord: CallRecord | null;
  judgeAttempts: CallRecord[];
  judgeRetryWaitMs: number;
  check: CheckResult | null;
  gate: GateResult | null;
  card: Card | null;
  outcome: "not_positional" | "no_prior_statement" | "card" | "no_card" | "rejected";
  reason?: string;
  screenFailed: boolean;
  retrievalMs: number | null;
  gateMs: number | null;
  msTotal: number;
  speculativeChecks: SpeculativeCheckStats | null;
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
  fresh?: boolean;
  noScreen?: boolean;
  speculate?: boolean;
}): Promise<ProcessedSentence> {
  const started = Date.now();
  let screen: ScreenResult | null = null;
  let lastScreenErr: unknown = null;
  let screenFailure: string | undefined;
  let screenFailed = false;
  const screenAttempts: CallRecord[] = [];
  let screenRetryWaitMs = 0;
  if (args.noScreen) {
    screen = {
      positional: true,
      topics: args.topics,
      record: {
        tag: `screen:${args.sentence.id}:no-screen`,
        modelRequested: NEXUS_AUTO_MODEL,
        modelServed: "",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        ms: 0,
        queueMs: 0,
        ttftMs: null,
        cost: 0,
        finishReason: null,
        cached: false,
      },
      attempts: [],
      retryWaitMs: 0,
    };
  } else {
    for (let attempt = 0; attempt < 3 && screen === null; attempt++) {
      try {
        const result = await screenSentence({
          speaker: args.speaker,
          sentenceText: args.sentence.text,
          contextSentences: args.contextSentences,
          question: args.question,
          topics: args.topics,
          tag:
            attempt === 0
              ? `screen:${args.sentence.id}`
              : `screen:${args.sentence.id}:retry-${attempt}`,
          fresh: args.fresh,
        });
        screenAttempts.push(...result.attempts);
        screen = { ...result, attempts: screenAttempts, retryWaitMs: screenRetryWaitMs };
      } catch (err) {
        if (err instanceof UsageCapError) throw err;
        if (err instanceof ChatJsonError) screenAttempts.push(...err.attempts);
        lastScreenErr = err;
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 1500));
          screenRetryWaitMs += 1500;
        }
      }
    }
  }
  if (screen === null) {
    if (lastScreenErr instanceof UsageCapError) throw lastScreenErr;
    const message =
      lastScreenErr instanceof Error ? lastScreenErr.message.slice(0, 160) : String(lastScreenErr);
    screen = {
      positional: false,
      topics: [],
      record: {
        tag: `screen:${args.sentence.id}`,
        modelRequested: NEXUS_AUTO_MODEL,
        modelServed: "",
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        ms: 0,
        queueMs: 0,
        ttftMs: null,
        cost: null,
        finishReason: null,
        cached: false,
      },
      attempts: screenAttempts,
      retryWaitMs: screenRetryWaitMs,
    };
    screenFailure = `screen_error:${message}`;
    screenFailed = true;
  }

  let candidates: PriorCandidate[] = [];
  let scoredCandidates: ProcessedSentence["scoredCandidates"] = [];
  let escalated = false;
  let judge: JudgeResult | null = null;
  let judgeRecord: CallRecord | null = null;
  let judgeAttempts: CallRecord[] = [];
  let judgeRetryWaitMs = 0;
  let check: CheckResult | null = null;
  let gate: GateResult | null = null;
  let card: Card | null = null;
  let outcome: ProcessedSentence["outcome"] = "not_positional";
  let reason: string | undefined = screenFailure;
  let retrievalMs: number | null = null;
  let gateMs: number | null = null;
  let speculativeChecks: SpeculativeCheckStats | null = null;

  if (screen.positional) {
    const queryText = args.sentence.text;
    const retrievalStarted = performance.now();
    const retrieved = retrieveCandidates({
      positions: args.positions,
      speaker: args.speaker,
      replayDate: args.replayDate,
      topics: args.noScreen ? args.topics : screen.topics,
      queryText,
    });
    retrievalMs = performance.now() - retrievalStarted;
    candidates = retrieved.candidates;
    scoredCandidates = retrieved.scored;

    if (candidates.length === 0) {
      outcome = "no_prior_statement";
    } else {
      escalated = true;
      // Speculative checks: start checks on the top prior sentences (candidates
      // in retrieval order, sentences in candidate order) while the judge runs.
      // The check request body for a given prior sentence is byte-identical to
      // the sequential path's, so cached results match.
      const specTargets: { sentenceId: string; candidate: PriorCandidate }[] = [];
      if (args.speculate === true) {
        outer: for (const c of candidates) {
          for (const s of c.sentences) {
            if (specTargets.length >= SPECULATIVE_CHECK_COUNT) break outer;
            if (specTargets.some((t) => t.sentenceId === s.id)) continue;
            specTargets.push({ sentenceId: s.id, candidate: c });
          }
        }
      }
      const specChecks = specTargets.map((t, i) => ({
        ...t,
        promise: checkRelation({
          currentSentenceText: args.sentence.text,
          currentContext: args.contextSentences,
          currentDate: args.replayDate,
          priorSentenceText:
            t.candidate.sentences.find((s) => s.id === t.sentenceId)?.text ??
            args.corporaByPackage
              .get(t.candidate.hearing)
              ?.sentences.find((s) => s.id === t.sentenceId)?.text ??
            "",
          priorContext: priorContextSentences(
            args.corporaByPackage,
            t.candidate,
            t.sentenceId,
          ),
          priorDate: t.candidate.date,
          question: args.question,
          tag: `relation:${args.sentence.id}:spec-${i + 1}`,
          fresh: args.fresh,
        }),
      }));
      let specUsedId: string | null = null;
      try {
        const judged = await judgeCandidates({
          speaker: args.speaker,
          replayDate: args.replayDate,
          sentenceText: args.sentence.text,
          contextSentences: args.contextSentences,
          question: args.question,
          candidates,
          tag: `judge:${args.sentence.id}`,
          fresh: args.fresh,
        });
        judge = judged.judge;
        judgeRecord = judged.record;
        judgeAttempts = judged.attempts;
        judgeRetryWaitMs = judged.retryWaitMs;

        let gatingJudge: JudgeResult = judge;
        if (judge.primaryChangedId) {
          const changedId = judge.primaryChangedId;
          const priorCandidate = candidates.find((c) => c.sentenceIds.includes(changedId));
          const priorSentence = priorCandidate?.sentences.find((s) => s.id === changedId);
          const priorCorpus = priorCandidate
            ? args.corporaByPackage.get(priorCandidate.hearing)
            : undefined;
          const priorDate =
            priorCandidate?.date ??
            priorCorpus?.date ??
            "";
          const priorText =
            priorSentence?.text ??
            priorCorpus?.sentences.find((s) => s.id === changedId)?.text ??
            "";
          const toCheckResult = (checked: Awaited<ReturnType<typeof checkRelation>>): CheckResult => ({
            earlierKind: checked.earlierKind,
            currentStatesView: checked.currentStatesView,
            wordingOnly: checked.wordingOnly,
            relation: checked.relation,
            earlierPhrase: checked.earlierPhrase,
            currentPhrase: checked.currentPhrase,
            earlierPhraseMatched: checked.earlierPhraseMatched,
            currentPhraseMatched: checked.currentPhraseMatched,
            reason: checked.reason,
            record: checked.record,
            attempts: checked.attempts,
            retryWaitMs: checked.retryWaitMs,
          });
          const errorCheck = (err: unknown): CheckResult => ({
            earlierKind: "",
            currentStatesView: null,
            wordingOnly: null,
            relation: "",
            earlierPhrase: "",
            currentPhrase: "",
            earlierPhraseMatched: false,
            currentPhraseMatched: false,
            reason: `check_error:${err instanceof Error ? err.message.slice(0, 160) : String(err)}`,
            record: null,
            attempts: err instanceof ChatJsonError ? err.attempts : [],
            retryWaitMs: 0,
          });
          const spec = changedId === null ? undefined : specChecks.find((t) => t.sentenceId === changedId);
          if (spec) {
            specUsedId = changedId;
            try {
              check = toCheckResult(await spec.promise);
            } catch (err) {
              if (err instanceof UsageCapError) throw err;
              check = errorCheck(err);
            }
          } else {
            try {
              const checked = await checkRelation({
                currentSentenceText: args.sentence.text,
                currentContext: args.contextSentences,
                currentDate: args.replayDate,
                priorSentenceText: priorText,
                priorContext: priorContextSentences(
                  args.corporaByPackage,
                  priorCandidate,
                  changedId,
                ),
                priorDate,
                question: args.question,
                tag: `relation:${args.sentence.id}`,
                fresh: args.fresh,
              });
              check = toCheckResult(checked);
            } catch (err) {
              if (err instanceof UsageCapError) throw err;
              check = errorCheck(err);
            }
          }
          const revisedAccepted =
            check.earlierKind === "view" &&
            check.currentStatesView === true &&
            check.wordingOnly === false &&
            check.relation === "revised" &&
            check.earlierPhraseMatched &&
            check.currentPhraseMatched;
          if (!revisedAccepted) {
            gatingJudge = { ...judge, primaryChangedId: null };
          }
        }

        const currentSentence: CurrentSentence = {
          id: args.sentence.id,
          speaker: args.sentence.speaker,
          text: args.sentence.text,
          page: args.sentence.page,
        };
        if (!gatingJudge.primaryChangedId && !gatingJudge.primaryConsistentId) {
          outcome = "no_card";
          reason = check && check.relation !== "" ? "relation_not_revised" : "judge_unrelated";
        } else {
          const gateStarted = performance.now();
          gate = gateCard({
            currentCorpus: args.currentCorpus,
            corporaByPackage: args.corporaByPackage,
            currentSentence,
            candidates,
            judge: gatingJudge,
            speaker: args.speaker,
            replayedDate: args.replayDate,
            servedBy: judgeRecord.modelServed,
            msToCard: Date.now() - started,
          });
          gateMs = performance.now() - gateStarted;
          const msToCard = Date.now() - started;
          if (gate.ok) {
            gate.card.msToCard = msToCard;
            card = gate.card;
            outcome = "card";
          } else {
            outcome = "rejected";
            reason = gate.reason;
          }
        }
      } catch (err) {
        if (err instanceof UsageCapError) throw err;
        if (err instanceof ChatJsonError) judgeAttempts = err.attempts;
        judge = null;
        judgeRecord = null;
        outcome = "no_card";
        reason = `judge_error:${err instanceof Error ? err.message.slice(0, 160) : String(err)}`;
      }
      // Await the discarded speculative checks so their cost is counted. The
      // card's msToCard was already fixed before this await, so waiting here
      // does not change any reported latency to card.
      let discardedAttempts = 0;
      let discardedMsAll = 0;
      let discardedTokensAll = 0;
      let discardedCostAll = 0;
      let anyCost = false;
      let missingCost = false;
      for (const t of specChecks) {
        if (specUsedId !== null && t.sentenceId === specUsedId) continue;
        const countAttempt = (a: CallRecord): void => {
          discardedAttempts++;
          discardedMsAll += a.ms;
          discardedTokensAll += a.totalTokens;
          if (a.cost === null) {
            missingCost = true;
          } else {
            discardedCostAll += a.cost;
            anyCost = true;
          }
        };
        try {
          const r = await t.promise;
          for (const a of r.attempts) countAttempt(a);
        } catch (err) {
          if (err instanceof UsageCapError) throw err;
          if (err instanceof ChatJsonError) for (const a of err.attempts) countAttempt(a);
        }
      }
      speculativeChecks = {
        started: specChecks.length,
        used: specUsedId !== null,
        discarded: specChecks.length - (specUsedId !== null ? 1 : 0),
        discardedAttempts,
        discardedMsAll,
        discardedTokensAll,
        discardedCostAll:
          specChecks.length - (specUsedId !== null ? 1 : 0) === 0
            ? 0
            : anyCost && !missingCost
              ? discardedCostAll
              : null,
      };
    }
  }

  return {
    screen,
    candidates,
    scoredCandidates,
    escalated,
    judge,
    judgeRecord,
    judgeAttempts,
    judgeRetryWaitMs,
    check,
    gate,
    card,
    outcome,
    reason,
    screenFailed,
    retrievalMs,
    gateMs,
    msTotal: Date.now() - started,
    speculativeChecks,
  };
}
