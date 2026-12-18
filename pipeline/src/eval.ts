import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findVerbatim, type Corpus, type Sentence, type Turn } from "./verify";
import { countDashesOutsideVerbatim } from "./dashes";
import {
  callLog,
  NEXUS_AUTO_MODEL,
  resetCallLog,
  sumCallTokens,
  UsageCapError,
} from "./nexus";
import { loadCorpora } from "./positions";
import {
  buildTopicList,
  loadFlatPositions,
  processSentence,
  SPECULATIVE_CHECK_COUNT,
  SPECULATE_DEFAULT,
} from "./match";
import { runReplay } from "./replay";
import { ensureTopicMap } from "./topics";
import type { Card, JudgeResult, PriorCandidate } from "./gate";
import { DISPLAY_LABELS, quotedSpans, resolveFollowUp } from "./gate";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const corpusDir = resolve(root, "data/corpus");
const replaysDir = resolve(root, "data/replays");
const evalsDir = resolve(root, "data/evals");

// ---------------------------------------------------------------------------
// Eval set definition (from the task list)
// ---------------------------------------------------------------------------
interface PairSpec {
  id: string;
  hearing: string;
  speaker: string;
  current: string;
  acceptedPriors: { hearing: string; quote: string; note?: string }[];
}

const PAIR_SPECS: PairSpec[] = [
  {
    id: "A",
    hearing: "CHRG-117shrg52248",
    speaker: "powell",
    current: "it is probably a good time to retire that word",
    acceptedPriors: [
      {
        hearing: "CHRG-117shrg48918",
        quote: "we think that those things are clearly temporary",
      },
      {
        hearing: "CHRG-117shrg47083",
        quote: "We expect that they will be transitory or temporary.",
      },
      {
        hearing: "CHRG-117shrg52157",
        quote: "We do believe that it will.",
      },
    ],
  },
  {
    id: "B",
    hearing: "CHRG-117shrg52248",
    speaker: "powell",
    current: "what we missed about inflation was we did not predict the supply side problems",
    acceptedPriors: [
      {
        hearing: "CHRG-117shrg44741",
        quote:
          "it does not seem likely that would result in very large increases or that they would be persistent",
      },
    ],
  },
  {
    id: "C",
    hearing: "CHRG-117shrg55794",
    speaker: "powell",
    current: "Inflation has obviously surprised to the upside over the past year",
    acceptedPriors: [
      {
        hearing: "CHRG-117shrg44741",
        quote:
          "I really do not expect that we will be in a situation where inflation rises to troubling levels.",
      },
    ],
  },
  {
    id: "D",
    hearing: "CHRG-117shrg55411",
    speaker: "yellen",
    current: "could have used a better term than",
    acceptedPriors: [
      {
        hearing: "CHRG-117shrg51633",
        quote: "the consensus of forecasters is that this bout is temporary",
      },
      {
        hearing: "CHRG-117shrg51633",
        quote:
          "Well, I previously said that I see important transitory influences at work, and I do not anticipate that it will be permanent.",
        note: "Added after human review against the govinfo transcript (Yellen's own words in the same answer to Senator Thune).",
      },
    ],
  },
];

interface ControlSpec {
  id: string;
  hearing: string;
  speaker: string;
}

const CONTROL_SPECS: ControlSpec[] = [
  { id: "control-powell-48918", hearing: "CHRG-117shrg48918", speaker: "powell" },
  { id: "control-yellen-52157", hearing: "CHRG-117shrg52157", speaker: "yellen" },
];

// ---------------------------------------------------------------------------
// Corpus loading and resolution
// ---------------------------------------------------------------------------
const corpusCache = new Map<string, Corpus>();
function loadCorpus(packageId: string): Corpus {
  let c = corpusCache.get(packageId);
  if (!c) {
    c = JSON.parse(
      readFileSync(resolve(corpusDir, `${packageId}.json`), "utf8"),
    ) as Corpus;
    corpusCache.set(packageId, c);
  }
  return c;
}

interface ResolvedQuote {
  quote: string;
  sentenceId: string;
  sentenceIds: string[];
  text: string;
  date: string;
  page: number;
  hearing: string;
  note?: string;
}

function resolveQuote(hearing: string, speaker: string, quote: string): ResolvedQuote | null {
  const corpus = loadCorpus(hearing);
  const matches = findVerbatim(corpus, speaker, quote, ["spoken"]);
  if (!matches || matches.length === 0) return null;
  const first = matches[0];
  return {
    quote,
    sentenceId: first.id,
    sentenceIds: matches.map((m) => m.id),
    text: first.text,
    date: corpus.date,
    page: first.page,
    hearing,
  };
}

interface ResolvedPair {
  id: string;
  hearing: string;
  speaker: string;
  current: ResolvedQuote;
  acceptedPriors: ResolvedQuote[];
}

function buildPairs(): { cases: ResolvedPair[]; controls: ControlSpec[] } {
  const missing: string[] = [];
  const cases: ResolvedPair[] = [];
  for (const spec of PAIR_SPECS) {
    const current = resolveQuote(spec.hearing, spec.speaker, spec.current);
    if (!current) {
      missing.push(`${spec.id} current (${spec.hearing}, ${spec.speaker}): ${spec.current}`);
      continue;
    }
    const acceptedPriors: ResolvedQuote[] = [];
    for (const p of spec.acceptedPriors) {
      const resolved = resolveQuote(p.hearing, spec.speaker, p.quote);
      if (!resolved) {
        missing.push(`${spec.id} prior (${p.hearing}, ${spec.speaker}): ${p.quote}`);
      } else {
        if (p.note) resolved.note = p.note;
        acceptedPriors.push(resolved);
      }
    }
    cases.push({
      id: spec.id,
      hearing: spec.hearing,
      speaker: spec.speaker,
      current,
      acceptedPriors,
    });
  }
  for (const control of CONTROL_SPECS) {
    const corpus = loadCorpus(control.hearing);
    if (!corpus.turns.some((t) => t.speaker === control.speaker)) {
      missing.push(`${control.id}: speaker ${control.speaker} not in ${control.hearing}`);
    }
  }
  if (missing.length > 0) {
    throw new Error(`Eval set resolution failed; not found:\n${missing.join("\n")}`);
  }
  return { cases, controls: CONTROL_SPECS };
}

// ---------------------------------------------------------------------------
// Replay file shape (subset of what replay.ts writes)
// ---------------------------------------------------------------------------
interface ReplayEvent {
  sentenceId: string;
  page: number;
  text: string;
  escalated: boolean;
  screen: { positional: boolean; topics: string[]; cached?: boolean; ttftMs?: number | null };
  screenFailed?: boolean;
  candidates: { sentenceIds: string[]; topic: string; date: string; score: number }[];
  judge: null | {
    relations: { priorSentenceId: string; relation: string }[];
    primaryChangedId: string | null;
    primaryConsistentId: string | null;
    reason: string;
    followUp: string;
    cached?: boolean;
    ttftMs?: number | null;
  };
  check?: null | {
    earlierKind?: string;
    currentStatesView?: boolean | null;
    wordingOnly?: boolean | null;
    relation: string;
    earlierPhrase: string;
    currentPhrase: string;
    earlierPhraseMatched: boolean;
    currentPhraseMatched: boolean;
    reason: string;
    modelServed?: string;
    cached?: boolean;
    ttftMs?: number | null;
  };
  outcome: string;
  gateReason: string | null;
  card: Card | null;
  beatsTheAnswer: boolean | null;
  allCallsUncached?: boolean;
  msToCard: number | null;
  msToCardWork?: number | null;
  msTotal: number;
}

interface ReplayFile {
  hearing: { packageId: string; date: string };
  speaker: string;
  fresh?: boolean;
  generatedAt: string;
  models?: { requested?: string };
  events: ReplayEvent[];
  cards: Card[];
  timeline?: {
    clock?: "video-length" | "simulated-150wpm";
    scaleFactor?: number;
    source?: string;
    durationSeconds: number;
  };
  metrics: {
    sentencesScreened: number;
    escalatedCount: number;
    escalationRate: number | null;
    cardsTotal: number;
    cardsByLabel: Record<string, number>;
    noPriorStatementCount: number;
    screenFailures?: number;
    screenFailureSentenceIds?: string[];
    p50MsToCard: number | null;
    p95MsToCard: number | null;
    p50MsToCardWork?: number | null;
    p95MsToCardWork?: number | null;
    cardsBeatingAnswer: number;
    cardsBeatingAnswerWork?: number | null;
    shareCardsBeatAnswer: number | null;
    shareCardsBeatAnswerWork?: number | null;
    cardsTimedCount?: number;
    stageMs?: Record<string, { median: number | null; p95: number | null }>;
    stageTtftMs?: {
      screen: { p50: number | null; p95: number | null };
      judge: { p50: number | null; p95: number | null };
    } | null;
    stageCompletionTokensMedian?: {
      screen: number | null;
      judge: number | null;
      check: number | null;
    } | null;
    anyQueueWait?: boolean;
    totalCost?: number | null;
    costPerHearingHour?: number | null;
    costPerCard?: number | null;
    perCallCostSum: number | null;
    usageSavings?: {
      before?: { totalCostUsd?: number | null } | null;
      after?: { totalCostUsd?: number | null } | null;
      delta?: number | null;
    };
    simulatedDurationSeconds: number;
    modelsServed: Record<string, number>;
    tokens: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
      calls: number;
      cachedCalls?: number;
      uncachedCalls?: number;
    };
    speculativeChecks?: {
      eventsWithSpeculation: number;
      started: number;
      used: number;
      discarded: number;
      discardedAttempts: number;
      discardedMsAll: number;
      discardedTokensAll: number;
      discardedCostAll: number;
    };
  };
}

function replayPath(hearing: string, speaker: string): string {
  return resolve(replaysDir, `${hearing}-${speaker}-auto.json`);
}

function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[idx];
}

// ---------------------------------------------------------------------------
// Held-out cases
// ---------------------------------------------------------------------------
export interface HeldoutPrior {
  sentenceId: string;
  sentenceIds?: string[];
}

export interface HeldoutCardLike {
  label: string;
  prior?: { sentenceId?: string | null } | null;
}

// Caught means a "Position changed" card whose prior is one of the case's
// accepted priors.
export function heldoutCaught(
  card: HeldoutCardLike | null | undefined,
  acceptedPriors: HeldoutPrior[],
): boolean {
  if (!card || card.label !== "Position changed") return false;
  const priorId = card.prior?.sentenceId ?? null;
  if (!priorId) return false;
  return acceptedPriors.some(
    (p) => p.sentenceId === priorId || (p.sentenceIds ?? []).includes(priorId),
  );
}

interface HeldoutCaseFile {
  id: string;
  hearing: string;
  speaker: string;
  current: { sentenceId: string };
  acceptedPriors: {
    sentenceId: string;
    sentenceIds?: string[];
    hearing: string;
    date: string;
    page: number;
    text: string;
    quote: string;
  }[];
}

interface HeldoutFile {
  lockedBeforeTask?: string;
  headCommit?: string;
  cases: HeldoutCaseFile[];
}

// First commit that added data/evals/heldout.json (task 006a), confirmed with
// git log --follow -- data/evals/heldout.json on a full clone. Used when the
// checkout is shallow or git history is unavailable.
const HELDOUT_LOCK_COMMIT_FALLBACK = "ba6c9aebc6d4519524dd1a9e0de374e65c7effd9";

function heldoutLockCommit(): string {
  try {
    const shallow = execFileSync("git", ["rev-parse", "--is-shallow-repository"], {
      cwd: root,
      encoding: "utf8",
    }).trim();
    if (shallow === "true") return HELDOUT_LOCK_COMMIT_FALLBACK;
    const hashes = execFileSync(
      "git",
      ["log", "--follow", "--format=%H", "--", "data/evals/heldout.json"],
      { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
    )
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (hashes.length > 0) return hashes[hashes.length - 1];
  } catch {
    // Fall through to the constant.
  }
  return HELDOUT_LOCK_COMMIT_FALLBACK;
}

const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function fmtShortDate(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day || month < 1 || month > 12) return iso;
  return `${SHORT_MONTHS[month - 1]} ${day}, ${year}`;
}

// ---------------------------------------------------------------------------
// Synthetic cases
// ---------------------------------------------------------------------------
interface SyntheticCase {
  id: string;
  synthetic: boolean;
  kind: "reversal" | "restatement" | "unrelated";
  speaker: string;
  priorSentenceId: string | null;
  expectedLabel: string;
  text: string;
}

const EXPECTED_CARD_LABEL: Record<string, string | null> = {
  changed: "Position changed",
  consistent: "Consistent with the record",
  none: null,
};

function syntheticCorpus(c: SyntheticCase, date: string): { corpus: Corpus; sentence: Sentence } {
  const packageId = `SYNTHETIC-${c.id}`;
  const turnId = `${packageId}-t0001`;
  const turn: Turn = {
    id: turnId,
    speaker: c.speaker,
    speakerLabel: c.speaker,
    speakerRole: "witness",
    kind: "spoken",
    page: 1,
    text: c.text,
  };
  const sentence: Sentence = {
    id: `${c.id}-s1`,
    turnId,
    speaker: c.speaker,
    page: 1,
    text: c.text,
    start: 0,
    end: c.text.length,
  };
  const corpus: Corpus = {
    packageId,
    shrg: null,
    committee: "SYNTHETIC",
    title: "Synthetic eval case (never exported)",
    date,
    pdfUrl: "",
    pages: [],
    turns: [turn],
    sentences: [sentence],
  };
  return { corpus, sentence };
}

interface SyntheticResult {
  id: string;
  sentenceId: string;
  synthetic: true;
  kind: string;
  speaker: string;
  text: string;
  priorSentenceIdTarget: string | null;
  expectedLabel: string;
  expectedCardLabel: string | null;
  screenPositional: boolean;
  screenTopics: string[];
  escalated: boolean;
  candidateSentenceIds: string[][];
  judge: JudgeResult | null;
  check: {
    earlierKind: string;
    currentStatesView: boolean | null;
    wordingOnly: boolean | null;
    relation: string;
    earlierPhrase: string;
    currentPhrase: string;
    earlierPhraseMatched: boolean;
    currentPhraseMatched: boolean;
    reason: string;
  } | null;
  screenFailed: boolean;
  allCallsUncached: boolean;
  cardLabel: string | null;
  priorUsed: {
    sentenceId: string;
    hearing: string;
    date: string;
    page: number;
    text: string;
  } | null;
  outcome: string;
  gateReason: string | null;
  correct: boolean;
  msTotal: number;
  msToCard: number | null;
}

async function runSynthetic(
  cases: SyntheticCase[],
  simulatedDate: string,
  corporaByPackage: Map<string, Corpus>,
): Promise<SyntheticResult[]> {
  const positionsBySpeaker = new Map<string, Awaited<ReturnType<typeof loadFlatPositions>>>();
  const topicsBySpeaker = new Map<string, string[]>();
  for (const speaker of new Set(cases.map((c) => c.speaker))) {
    const positions = await loadFlatPositions(speaker, corporaByPackage);
    positionsBySpeaker.set(speaker, positions);
    topicsBySpeaker.set(
      speaker,
      buildTopicList(positions.filter((p) => p.date < simulatedDate)),
    );
  }

  const results: SyntheticResult[] = [];
  for (const c of cases) {
    const { corpus, sentence } = syntheticCorpus(c, simulatedDate);
    let processed;
    try {
      processed = await processSentence({
        speaker: c.speaker,
        currentCorpus: corpus,
        corporaByPackage,
        sentence,
        contextSentences: [],
        question: "",
        positions: positionsBySpeaker.get(c.speaker)!,
        topics: topicsBySpeaker.get(c.speaker)!,
        replayDate: simulatedDate,
      });
    } catch (err) {
      if (err instanceof UsageCapError) break;
      throw err;
    }
    const cardLabel = processed.card?.label ?? null;
    const expectedCardLabel = EXPECTED_CARD_LABEL[c.expectedLabel] ?? null;
    let priorUsed: SyntheticResult["priorUsed"] = null;
    if (processed.card) {
      priorUsed = {
        sentenceId: processed.card.prior.sentenceId,
        hearing: processed.card.prior.hearing,
        date: processed.card.prior.date,
        page: processed.card.prior.page,
        text: processed.card.prior.text,
      };
    }
    results.push({
      id: c.id,
      sentenceId: sentence.id,
      synthetic: true,
      kind: c.kind,
      speaker: c.speaker,
      text: c.text,
      priorSentenceIdTarget: c.priorSentenceId,
      expectedLabel: c.expectedLabel,
      expectedCardLabel,
      screenPositional: processed.screen.positional,
      screenTopics: processed.screen.topics,
      escalated: processed.escalated,
      candidateSentenceIds: processed.candidates.map((x: PriorCandidate) => x.sentenceIds),
      judge: processed.judge,
      check: processed.check
        ? {
            earlierKind: processed.check.earlierKind,
            currentStatesView: processed.check.currentStatesView,
            wordingOnly: processed.check.wordingOnly,
            relation: processed.check.relation,
            earlierPhrase: processed.check.earlierPhrase,
            currentPhrase: processed.check.currentPhrase,
            earlierPhraseMatched: processed.check.earlierPhraseMatched,
            currentPhraseMatched: processed.check.currentPhraseMatched,
            reason: processed.check.reason,
          }
        : null,
      screenFailed: processed.screenFailed,
      allCallsUncached:
        !processed.screen.record.cached &&
        !(processed.judgeRecord?.cached ?? false) &&
        !(processed.check?.record?.cached ?? false),
      cardLabel,
      priorUsed,
      outcome: processed.outcome,
      gateReason: processed.reason ?? null,
      correct: cardLabel === expectedCardLabel,
      msTotal: processed.msTotal,
      msToCard: processed.card?.msToCard ?? null,
    });
  }
  return results;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
function fmtPct(n: number | null): string {
  return n === null ? "null" : `${(n * 100).toFixed(1)}%`;
}

function rms(n: number | null | undefined): string {
  return n === null || n === undefined ? "null" : String(Math.round(n));
}

function judgeLabel(judge: JudgeResult | null): string {
  if (!judge) return "none";
  if (judge.primaryChangedId) return "changed";
  if (judge.primaryConsistentId) return "consistent";
  return "unrelated";
}

function fmtCatch(c: { caught: number; total: number } | null | undefined): string {
  return c ? `${c.caught} of ${c.total} (${fmtPct(c.total > 0 ? c.caught / c.total : null)})` : "null";
}

function fmtEsc(
  e: { sentencesScreened: number; escalatedCount: number; escalationRate: number | null } | null | undefined,
): string {
  return e ? `${e.escalatedCount} of ${e.sentencesScreened} sentences (${fmtPct(e.escalationRate)})` : "null";
}

interface PreviousResults {
  generatedAt?: string;
  catchRate?: { caught: number; total: number };
  escalation?: {
    before?: { sentencesScreened: number; escalatedCount: number; escalationRate: number | null } | null;
    after?: { sentencesScreened: number; escalatedCount: number; escalationRate: number | null } | null;
    allSessions?: { sentencesScreened: number; escalatedCount: number; escalationRate: number | null } | null;
  };
  controls?: {
    id: string;
    positionChangedCards: number;
    simulatedHours: number;
    cardsPerSimulatedHour: number | null;
  }[];
  pairs?: {
    id: string;
    cardLabel: string | null;
    caught: boolean;
    cardPriorUsed: {
      sentenceId: string | null;
      hearing: string;
      date: string;
      page: number;
      text: string;
      accepted: boolean;
    } | null;
  }[];
  synthetic?: {
    correct: number;
    total: number;
    confusion: Record<string, Record<string, number>>;
    cases?: {
      id: string;
      expectedLabel: string;
      cardLabel: string | null;
      correct: boolean;
    }[];
  };
  metrics?: {
    p50MsToCard?: number | null;
    p95MsToCard?: number | null;
    usageCostSum?: number | null;
    tokens?: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
      calls: number;
      cachedCalls?: number;
      uncachedCalls?: number;
    };
    modelsServed?: Record<string, number>;
  };
  freshReplay?: {
    generatedAt?: string;
    metrics?: {
      sentencesScreened?: number;
      escalatedCount?: number;
      escalationRate?: number | null;
      cardsTotal?: number;
      cardsByLabel?: Record<string, number>;
      p50MsToCard?: number | null;
      p95MsToCard?: number | null;
      totalCost?: number | null;
      perCallCostSum?: number | null;
      p50MsToCardWork?: number | null;
      p95MsToCardWork?: number | null;
      stageMs?: Record<string, { median: number | null; p95: number | null }>;
    };
  } | null;
  sessions?: {
    hearing: string;
    speaker: string;
    cardsByLabel?: Record<string, number>;
  }[];
}

// ---------------------------------------------------------------------------
// Pinned comparison baselines
// ---------------------------------------------------------------------------
export interface ComparisonBaselineSpec {
  task: string;
  commit: string;
}

// Named commits for the comparison table columns. Each commit is the task that
// produced the figures, so a column never drifts when data/evals/results.json
// at HEAD changes. 260fc67 is task 005e; e665118 is task 006b (the fresh run
// carried in CHRG-117shrg52248-powell-fresh.json).
export const COMPARISON_BASELINES: ComparisonBaselineSpec[] = [
  { task: "005e", commit: "260fc67" },
  { task: "006b", commit: "e665118" },
];

// This eval run (data/evals/report.md and results.json it writes).
export const THIS_RUN_TASK = "006e";

export const RESULTS_REL_PATH = "data/evals/results.json";

// The Nov 30, 2021 fresh replay at data/replays/CHRG-117shrg52248-powell-fresh.json
// was made in task 006b and was not rerun after that.
export const FRESH_RUN_FILE = "CHRG-117shrg52248-powell-fresh.json";
export const FRESH_RUN_TASK = "006b";

// The fresh run preserved before the 006b fresh run overwrote the file above;
// it was made in task 005c and shown through task 005e.
export const PREVIOUS_FRESH_RUN_FILE = "CHRG-117shrg52248-powell-fresh-005c.json";
export const PREVIOUS_FRESH_RUN_TASK = "005c";

export function showJsonAtCommit<T>(commit: string, path: string): T | null {
  try {
    const raw = execFileSync("git", ["show", `${commit}:${path}`], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

// Every comparison baseline is read from its named commit, so the columns stay
// fixed no matter what data/evals/results.json holds at HEAD.
export function loadComparisonBaselines(): Record<string, PreviousResults | null> {
  const out: Record<string, PreviousResults | null> = {};
  for (const b of COMPARISON_BASELINES) {
    out[b.task] = showJsonAtCommit<PreviousResults>(b.commit, RESULTS_REL_PATH);
  }
  return out;
}

async function main(): Promise<void> {
  mkdirSync(evalsDir, { recursive: true });
  mkdirSync(replaysDir, { recursive: true });

  const tokenLimitsPath = resolve(evalsDir, "token-limits.json");
  const tokenLimits = existsSync(tokenLimitsPath)
    ? (JSON.parse(readFileSync(tokenLimitsPath, "utf8")) as {
        generatedAt?: string;
        source?: string;
        judge: {
          requests: number;
          requestsMatched: number;
          requestsMissing: number;
          attempts: number;
          lengthAttempts: number;
          parsedAttempts: number;
          completionTokens: { min: number; p50: number | null; p95: number | null; p98: number | null; max: number };
          candidateLimits: number[];
          chosenFirstAttemptMaxTokens: number;
          freshReplayFinalCompletionTokens: { count: number; p98: number | null; max: number };
        };
        check: {
          requests: number;
          requestsMatched: number;
          requestsMissing: number;
          attempts: number;
          lengthAttempts: number;
          parsedAttempts: number;
          completionTokens: { min: number; p50: number | null; p95: number | null; p98: number | null; max: number };
          candidateLimits: number[];
          chosenFirstAttemptMaxTokens: number;
          freshReplayFinalCompletionTokens: { count: number; p98: number | null; max: number };
        };
      })
    : null;
  const probeEffortPath = resolve(evalsDir, "probe-effort.json");
  const probeEffort = existsSync(probeEffortPath)
    ? (JSON.parse(readFileSync(probeEffortPath, "utf8")) as {
        generatedAt?: string;
        modelRequested?: string;
        judgeMaxTokens?: number;
        selection?: string;
        mediumNote?: string;
        summary: {
          requested: number;
          completed: number;
          usageCapReached: boolean;
          lowAll200: boolean;
          lowAllParsed: boolean;
          asIsAllParsed: boolean;
          asIsMedianCompletionTokens: number | null;
          lowMedianCompletionTokens: number | null;
          completionTokensDropFraction: number | null;
          primaryChangedIdMatches: number;
          total: number;
          adoptReasoningEffortLow: boolean;
          mediumAll200?: boolean;
          mediumAllParsed?: boolean;
          mediumAnyCutAtTokenLimit?: boolean;
          asIsMedianMs?: number | null;
          mediumMedianCompletionTokens?: number | null;
          mediumMedianMs?: number | null;
          mediumPrimaryChangedIdMatches?: number;
          mediumTtftP50?: number | null;
          adoptReasoningEffortMedium?: boolean;
          mediumAdoptionRule?: string;
        };
        requests: {
          sentenceId: string;
          cardLabel: string;
          asIs: {
            status: number;
            error: string | null;
            modelServed: string | null;
            completionTokens: number | null;
            ms: number;
            finishReason: string | null;
            contentEmpty: boolean | null;
            parsed: boolean;
            primaryChangedId: string | null;
          };
          low: {
            status: number;
            error: string | null;
            modelServed: string | null;
            completionTokens: number | null;
            ms: number;
            finishReason: string | null;
            contentEmpty: boolean | null;
            parsed: boolean;
            primaryChangedId: string | null;
          };
          medium?: {
            status: number;
            error: string | null;
            modelServed: string | null;
            completionTokens: number | null;
            ms: number;
            ttftMs?: number | null;
            finishReason: string | null;
            contentEmpty: boolean | null;
            parsed: boolean;
            primaryChangedId: string | null;
          };
          primaryChangedIdMatches: boolean;
          mediumPrimaryChangedIdMatches?: boolean;
        }[];
      })
    : null;

  const heldoutPath = resolve(evalsDir, "heldout.json");
  const heldoutFile = existsSync(heldoutPath)
    ? (JSON.parse(readFileSync(heldoutPath, "utf8")) as HeldoutFile)
    : null;

  const savingsPath = resolve(evalsDir, "savings.json");
  const savingsSnapshot = existsSync(savingsPath)
    ? (JSON.parse(readFileSync(savingsPath, "utf8")) as {
        generatedAt?: string;
        queriedAt?: string;
        unchangedSince?: string;
        unchangedSincePrevious?: boolean;
        previousQueriedAt?: string | null;
        range?: { start: string; end: string };
        totalCostUsd?: number | null;
        total?: { actualTotalCost?: { usd?: number | null } | null } | null;
      })
    : null;

  const probeStreamPath = resolve(evalsDir, "probe-stream.json");
  const probeStream = existsSync(probeStreamPath)
    ? (JSON.parse(readFileSync(probeStreamPath, "utf8")) as {
        generatedAt?: string;
        modelRequested?: string;
        sourceReplay?: string;
        selection?: string;
        usageCapReached?: boolean;
        notRunNote?: string | null;
        summary: {
          requested: number;
          completed: number;
          all200: boolean;
          allUsageWithCost: boolean;
          allModelServed: boolean;
          allParsed: boolean;
          adoptStreaming: boolean;
          failedConditions: string[];
        };
        requests: {
          kind: string;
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
        }[];
      })
    : null;

  // Pinned comparison baselines, each read from its named commit.
  const baselines = loadComparisonBaselines();

  // 1. Resolve pairs with findVerbatim and write pairs.json.
  const { cases, controls } = buildPairs();
  const pairsOut = {
    generatedAt: new Date().toISOString(),
    cases: cases.map((c) => ({
      id: c.id,
      hearing: c.hearing,
      speaker: c.speaker,
      current: c.current,
      acceptedPriors: c.acceptedPriors,
    })),
    controls,
  };
  writeFileSync(resolve(evalsDir, "pairs.json"), JSON.stringify(pairsOut, null, 2) + "\n");
  console.log(`[eval] resolved ${cases.length} labelled pairs and ${controls.length} controls`);

  const syntheticFile = JSON.parse(
    readFileSync(resolve(evalsDir, "synthetic.json"), "utf8"),
  ) as { simulatedHearingDate: string; cases: SyntheticCase[] };
  for (const c of syntheticFile.cases) {
    if (c.synthetic !== true) throw new Error(`Synthetic case ${c.id} missing synthetic: true`);
  }

  // 2. Replay every session needed by the eval set (and the demo hearing).
  const sessions: { hearing: string; speaker: string }[] = [];
  const seen = new Set<string>();
  for (const c of [...cases, ...controls]) {
    const key = `${c.hearing}:${c.speaker}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sessions.push({ hearing: c.hearing, speaker: c.speaker });
  }

  const priorRuns: Record<string, ReplayFile["metrics"] | null> = {};
  const replayFiles = new Map<string, ReplayFile>();
  const incomplete: string[] = [];
  let capHit = false;
  const demoSessionKey = "CHRG-117shrg52248:powell";
  let freshReplay: {
    generatedAt: string;
    metrics: ReplayFile["metrics"];
    timeline?: ReplayFile["timeline"];
  } | null = null;
  for (const s of sessions) {
    const key = `${s.hearing}:${s.speaker}`;
    const path = replayPath(s.hearing, s.speaker);
    if (existsSync(path)) {
      const existing = JSON.parse(readFileSync(path, "utf8")) as ReplayFile;
      priorRuns[key] = existing.metrics;
      if (key === demoSessionKey && existing.fresh === true) {
        freshReplay = {
          generatedAt: existing.generatedAt,
          metrics: existing.metrics,
          timeline: existing.timeline,
        };
      }
    }
    if (capHit) {
      incomplete.push(`replay ${key}`);
      continue;
    }
    try {
      await runReplay(s);
    } catch (err) {
      if (err instanceof UsageCapError) {
        capHit = true;
        incomplete.push(`replay ${key}`);
        console.error(`[eval] usage cap hit during replay ${key}; stopping API calls`);
        continue;
      }
      throw err;
    }
    const file = JSON.parse(readFileSync(path, "utf8")) as ReplayFile;
    replayFiles.set(key, file);
  }

  // Prefer the dedicated fresh replay file for the demo hearing when present.
  {
    const freshPath = resolve(replaysDir, `CHRG-117shrg52248-powell-fresh.json`);
    if (existsSync(freshPath)) {
      const freshFile = JSON.parse(readFileSync(freshPath, "utf8")) as ReplayFile;
      if (freshFile.fresh === true) {
        freshReplay = {
          generatedAt: freshFile.generatedAt,
          metrics: freshFile.metrics,
          timeline: freshFile.timeline,
        };
      }
    }
  }

  // 3. Evaluate labelled reversals A to D.
  const pairResults = cases.map((c) => {
    const key = `${c.hearing}:${c.speaker}`;
    const file = replayFiles.get(key) ?? null;
    const event = file?.events.find((e) => e.sentenceId === c.current.sentenceId) ?? null;
    const acceptedIds = new Set(c.acceptedPriors.map((p) => p.sentenceId));
    const changedCard =
      event?.card && event.card.label === "Position changed" ? event.card : null;
    const priorUsedId = changedCard
      ? (changedCard.prior.sentenceId ?? event?.judge?.primaryChangedId ?? null)
      : null;
    const acceptedPriorUsed =
      priorUsedId !== null && acceptedIds.has(priorUsedId)
        ? c.acceptedPriors.find((p) => p.sentenceId === priorUsedId) ?? null
        : null;
    return {
      id: c.id,
      hearing: c.hearing,
      speaker: c.speaker,
      currentSentenceId: c.current.sentenceId,
      currentQuote: c.current.quote,
      currentPage: c.current.page,
      currentDate: c.current.date,
      acceptedPriorSentenceIds: [...acceptedIds],
      acceptedPriors: c.acceptedPriors.map((p) => ({
        hearing: p.hearing,
        sentenceId: p.sentenceId,
        page: p.page,
        date: p.date,
        quote: p.quote,
      })),
      eventFound: event !== null,
      screenPositional: event?.screen.positional ?? null,
      escalated: event?.escalated ?? null,
      judgeLabel: judgeLabel(event?.judge ?? null),
      judgePrimaryChangedId: event?.judge?.primaryChangedId ?? null,
      judgePrimaryConsistentId: event?.judge?.primaryConsistentId ?? null,
      judgeRelations: event?.judge?.relations ?? [],
      cardLabel: event?.card?.label ?? null,
      cardPriorSentenceId: changedCard ? priorUsedId : null,
      cardPriorUsed: changedCard
        ? {
            sentenceId: priorUsedId,
            hearing: changedCard.prior.hearing,
            date: changedCard.prior.date,
            page: changedCard.prior.page,
            text: changedCard.prior.text,
            accepted: acceptedPriorUsed !== null,
            acceptedQuote: acceptedPriorUsed?.quote ?? null,
          }
        : null,
      cardLatestConsistent: changedCard?.latestConsistent ?? null,
      caught: changedCard !== null && acceptedPriorUsed !== null,
      outcome: event?.outcome ?? null,
      gateReason: event?.gateReason ?? null,
    };
  });

  // 4. Control sessions: Position changed cards.
  const controlResults = controls.map((ctrl) => {
    const key = `${ctrl.hearing}:${ctrl.speaker}`;
    const file = replayFiles.get(key) ?? null;
    if (!file) {
      return {
        id: ctrl.id,
        hearing: ctrl.hearing,
        speaker: ctrl.speaker,
        date: null as string | null,
        simulatedDurationSeconds: null as number | null,
        simulatedHours: null as number | null,
        positionChangedCards: null as number | null,
        cardsPerSimulatedHour: null as number | null,
        notRun: true,
        cards: [] as {
          sentenceId: string;
          current: { text: string; page: number; date: string; hearing: string };
          prior: { text: string; page: number; date: string; hearing: string };
          priorSentenceId: string | null;
          msToCard: number | null;
          beatsTheAnswer: boolean | null;
        }[],
      };
    }
    const durationSeconds = file.metrics.simulatedDurationSeconds;
    const simulatedHours = durationSeconds / 3600;
    const changed = file.events.filter(
      (e) => e.card && e.card.label === "Position changed",
    );
    return {
      id: ctrl.id,
      hearing: ctrl.hearing,
      speaker: ctrl.speaker,
      date: file.hearing.date,
      simulatedDurationSeconds: durationSeconds,
      simulatedHours,
      positionChangedCards: changed.length,
      cardsPerSimulatedHour: simulatedHours > 0 ? changed.length / simulatedHours : null,
      notRun: false,
      cards: changed.map((e) => ({
        sentenceId: e.sentenceId,
        current: {
          text: e.card!.current.text,
          page: e.card!.current.page,
          date: e.card!.current.date,
          hearing: e.card!.current.hearing,
        },
        prior: {
          text: e.card!.prior.text,
          page: e.card!.prior.page,
          date: e.card!.prior.date,
          hearing: e.card!.prior.hearing,
        },
        priorSentenceId: e.card!.prior.sentenceId ?? null,
        msToCard: e.msToCard,
        beatsTheAnswer: e.beatsTheAnswer,
      })),
    };
  });

  // 5. Synthetic cases.
  const corpora = loadCorpora();
  const corporaByPackage = new Map(corpora.map((c) => [c.packageId, c]));

  // Possible missed reversals (task 006b): a "Consistent with the record"
  // card whose model-drafted follow-up (the judge's raw draft, before any
  // template replacement) quotes a different earlier sentence of the same
  // speaker and asks what changed or how to reconcile. No model calls: this
  // reads the cached eval replays.
  const REVERSAL_ASK_PATTERN = /\b(what changed|reconcile[sd]?|reconciling|no longer)\b/i;
  const possibleMissedReversals: {
    session: string;
    currentSentenceId: string;
    currentText: string;
    quotedSentenceId: string;
    quotedText: string;
    quotedHearing: string;
    quotedDate: string;
    quotedPage: number;
    followUp: string;
  }[] = [];
  for (const s of sessions) {
    const key = `${s.hearing}:${s.speaker}`;
    const file = replayFiles.get(key);
    if (!file) continue;
    for (const e of file.events) {
      if (!e.card || e.card.label !== DISPLAY_LABELS.consistent) continue;
      const followUp = e.judge?.followUp ?? "";
      if (!followUp || !REVERSAL_ASK_PATTERN.test(followUp)) continue;
      for (const span of quotedSpans(followUp)) {
        if (span.text.length <= 20) continue;
        if (
          e.card.prior.text.includes(span.text) ||
          e.card.current.text.includes(span.text)
        ) {
          continue;
        }
        for (const corpus of corpora) {
          if (corpus.date >= file.hearing.date) continue;
          const matches = findVerbatim(corpus, s.speaker, span.text, ["spoken"]);
          if (matches && matches.length > 0) {
            possibleMissedReversals.push({
              session: key,
              currentSentenceId: e.sentenceId,
              currentText: e.text,
              quotedSentenceId: matches[0].id,
              quotedText: matches[0].text,
              quotedHearing: corpus.packageId,
              quotedDate: corpus.date,
              quotedPage: matches[0].page,
              followUp,
            });
            break;
          }
        }
      }
    }
  }

  resetCallLog();
  let syntheticResults: SyntheticResult[] = [];
  if (capHit) {
    incomplete.push(`synthetic (all ${syntheticFile.cases.length} cases)`);
  } else {
    try {
      syntheticResults = await runSynthetic(
        syntheticFile.cases,
        syntheticFile.simulatedHearingDate,
        corporaByPackage,
      );
    } catch (err) {
      if (err instanceof UsageCapError) {
        capHit = true;
        console.error("[eval] usage cap hit during synthetic cases; stopping API calls");
      } else {
        throw err;
      }
    }
    if (syntheticResults.length < syntheticFile.cases.length) {
      capHit = true;
      incomplete.push(
        `synthetic (ran ${syntheticResults.length} of ${syntheticFile.cases.length} cases)`,
      );
    }
  }
  const syntheticStats = sumCallTokens(callLog);

  // 6. Aggregate metrics across replays and synthetic run.
  let sentencesScreened = 0;
  let escalatedCount = 0;
  let sessionCards = 0;
  let sessionBeats = 0;
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let calls = 0;
  let cachedCalls = 0;
  let uncachedCalls = 0;
  let costSum = 0;
  let anyCost = false;
  const modelsServed: Record<string, number> = {};
  const sessionSummaries = sessions
    .filter((s) => replayFiles.has(`${s.hearing}:${s.speaker}`))
    .map((s) => {
    const key = `${s.hearing}:${s.speaker}`;
    const file = replayFiles.get(key)!;
    const m = file.metrics;
    sentencesScreened += m.sentencesScreened;
    escalatedCount += m.escalatedCount;
    sessionCards += file.events.filter((e) => e.card !== null).length;
    sessionBeats += file.events.filter(
      (e) => e.beatsTheAnswer === true && e.allCallsUncached !== false,
    ).length;
    promptTokens += m.tokens.promptTokens;
    completionTokens += m.tokens.completionTokens;
    totalTokens += m.tokens.totalTokens;
    calls += m.tokens.calls;
    cachedCalls += m.tokens.cachedCalls ?? 0;
    uncachedCalls += m.tokens.uncachedCalls ?? m.tokens.calls;
    if (m.perCallCostSum !== null) {
      costSum += m.perCallCostSum;
      anyCost = true;
    }
    for (const [model, count] of Object.entries(m.modelsServed)) {
      modelsServed[model] = (modelsServed[model] ?? 0) + count;
    }
    return {
      hearing: s.hearing,
      speaker: s.speaker,
      sentencesScreened: m.sentencesScreened,
      escalatedCount: m.escalatedCount,
      escalationRate: m.escalationRate,
      cardsTotal: m.cardsTotal,
      cardsByLabel: m.cardsByLabel,
      screenFailures: m.screenFailures ?? file.events.filter((e) => e.screenFailed === true).length,
      screenFailureSentenceIds:
        m.screenFailureSentenceIds ??
        file.events.filter((e) => e.screenFailed === true).map((e) => e.sentenceId),
      simulatedHours: m.simulatedDurationSeconds / 3600,
      tokens: m.tokens,
      perCallCostSum: m.perCallCostSum,
      modelsServed: m.modelsServed,
      priorRunMetrics: priorRuns[key] ?? null,
    };
  });
  promptTokens += syntheticStats.promptTokens;
  completionTokens += syntheticStats.completionTokens;
  totalTokens += syntheticStats.totalTokens;
  calls += syntheticStats.calls;
  cachedCalls += syntheticStats.cachedCalls;
  uncachedCalls += syntheticStats.uncachedCalls;
  if (syntheticStats.costSum !== null) {
    costSum += syntheticStats.costSum;
    anyCost = true;
  }
  for (const [model, count] of Object.entries(syntheticStats.servedCounts)) {
    modelsServed[model] = (modelsServed[model] ?? 0) + count;
  }

  const msToCardAll: number[] = [];
  for (const file of replayFiles.values()) {
    for (const e of file.events) {
      if (e.card && e.msToCard !== null && e.allCallsUncached !== false) {
        msToCardAll.push(e.msToCard);
      }
    }
  }
  for (const r of syntheticResults) {
    if (r.cardLabel !== null && r.msToCard !== null && r.allCallsUncached) {
      msToCardAll.push(r.msToCard);
    }
  }
  msToCardAll.sort((a, b) => a - b);

  const confusion: Record<string, Record<string, number>> = {
    changed: { "Position changed": 0, "Consistent with the record": 0, "No card": 0 },
    consistent: { "Position changed": 0, "Consistent with the record": 0, "No card": 0 },
    none: { "Position changed": 0, "Consistent with the record": 0, "No card": 0 },
  };
  for (const r of syntheticResults) {
    const col = r.cardLabel ?? "No card";
    confusion[r.expectedLabel][col] = (confusion[r.expectedLabel][col] ?? 0) + 1;
  }

  const demoKey = "CHRG-117shrg52248:powell";
  const demoSession = sessionSummaries.find(
    (s) => `${s.hearing}:${s.speaker}` === demoKey,
  );
  const escalationBefore = demoSession?.priorRunMetrics
    ? {
        sentencesScreened: demoSession.priorRunMetrics.sentencesScreened,
        escalatedCount: demoSession.priorRunMetrics.escalatedCount,
        escalationRate: demoSession.priorRunMetrics.escalationRate,
      }
    : null;
  const escalationAfter = demoSession
    ? {
        sentencesScreened: demoSession.sentencesScreened,
        escalatedCount: demoSession.escalatedCount,
        escalationRate: demoSession.escalationRate,
      }
    : null;
  const freshMetrics = freshReplay?.metrics ?? null;
  const freshEscalation =
    freshReplay && freshMetrics
      ? {
          sentencesScreened: freshMetrics.sentencesScreened,
          escalatedCount: freshMetrics.escalatedCount,
          escalationRate: freshMetrics.escalationRate,
        }
      : null;
  const freshDate = freshReplay ? freshReplay.generatedAt.slice(0, 10) : null;
  const reportEscalation = freshEscalation ?? escalationAfter;
  const reportP50 = freshMetrics?.p50MsToCard ?? null;
  const reportP95 = freshMetrics?.p95MsToCard ?? null;
  const reportP50Work = freshMetrics?.p50MsToCardWork ?? null;
  const reportP95Work = freshMetrics?.p95MsToCardWork ?? null;
  const reportBeats = freshMetrics?.cardsBeatingAnswer ?? null;
  const reportBeatsWork = freshMetrics?.cardsBeatingAnswerWork ?? null;
  const reportShareBeats = freshMetrics?.shareCardsBeatAnswer ?? null;
  const reportShareBeatsWork = freshMetrics?.shareCardsBeatAnswerWork ?? null;
  const reportCardsTimed = freshMetrics?.cardsTimedCount ?? null;
  const reportStageMs = freshMetrics?.stageMs ?? null;
  const reportStageTtft = freshMetrics?.stageTtftMs ?? null;
  const reportStageCompletion = freshMetrics?.stageCompletionTokensMedian ?? null;
  const reportTotalCost = freshMetrics?.totalCost ?? null;
  const reportCostPerHour = freshMetrics?.costPerHearingHour ?? null;
  const reportCostPerCard = freshMetrics?.costPerCard ?? null;

  const topicMaps: Record<string, { labelCount: number; canonical: string[]; fallbacks: string[] }> = {};
  for (const speaker of ["powell", "yellen"]) {
    const mapFile = await ensureTopicMap(speaker);
    topicMaps[speaker] = {
      labelCount: mapFile.labelCount,
      canonical: mapFile.canonical,
      fallbacks: mapFile.fallbacks,
    };
  }

  const results = {
    generatedAt: new Date().toISOString(),
    modelRequested: NEXUS_AUTO_MODEL,
    pairs: pairResults,
    catchRate: {
      caught: pairResults.filter((p) => p.caught).length,
      total: pairResults.length,
    },
    controls: controlResults,
    synthetic: {
      cases: syntheticResults,
      confusion,
      correct: syntheticResults.filter((r) => r.correct).length,
      total: syntheticResults.length,
      simulatedHearingDate: syntheticFile.simulatedHearingDate,
    },
    escalation: {
      before: escalationBefore,
      after: escalationAfter,
      allSessions: {
        sentencesScreened,
        escalatedCount,
        escalationRate: sentencesScreened > 0 ? escalatedCount / sentencesScreened : null,
      },
    },
    sessions: sessionSummaries,
    metrics: {
      p50MsToCard: percentile(msToCardAll, 0.5),
      p95MsToCard: percentile(msToCardAll, 0.95),
      cardsConsideredForMs: msToCardAll.length,
      cardsBeatingAnswer: sessionBeats,
      cardsTotal: sessionCards,
      shareCardsBeatAnswer: sessionCards > 0 ? sessionBeats / sessionCards : null,
      tokens: {
        promptTokens,
        completionTokens,
        totalTokens,
        calls,
        cachedCalls,
        uncachedCalls,
      },
      usageCostSum: anyCost ? costSum : null,
      modelsServed,
      possibleMissedReversals: possibleMissedReversals.length,
    },
    topics: topicMaps,
    freshReplay,
    usageCapHit: capHit,
    incomplete,
  };
  writeFileSync(resolve(evalsDir, "results.json"), JSON.stringify(results, null, 2) + "\n");

  const loadReplayFile = (name: string): ReplayFile | null => {
    const path = resolve(replaysDir, name);
    if (!existsSync(path)) return null;
    return JSON.parse(readFileSync(path, "utf8")) as ReplayFile;
  };
  const freshPath = resolve(replaysDir, "CHRG-117shrg52248-powell-fresh.json");
  const freshFile = loadReplayFile("CHRG-117shrg52248-powell-fresh.json");
  const checkTtftValues = (freshFile?.events ?? [])
    .filter((e) => e.check && !e.check.cached && typeof e.check.ttftMs === "number")
    .map((e) => e.check!.ttftMs as number)
    .sort((a, b) => a - b);
  const checkTtft = {
    p50: percentile(checkTtftValues, 0.5),
    p95: percentile(checkTtftValues, 0.95),
    count: checkTtftValues.length,
  };
  const webReplayPath = resolve(root, "web/public/data/replay.json");
  const dashCountOf = (value: string): number => {
    let n = 0;
    for (const ch of value) if (ch === "—" || ch === "–") n++;
    return n;
  };
  const walkDashes = (value: unknown): number => {
    if (typeof value === "string") return dashCountOf(value);
    if (Array.isArray(value)) return value.reduce((sum: number, v) => sum + walkDashes(v), 0);
    if (value && typeof value === "object") {
      return Object.values(value as Record<string, unknown>).reduce(
        (sum: number, v) => sum + walkDashes(v),
        0,
      );
    }
    return 0;
  };
  let webReplayDashes: {
    outsideTranscriptText: number;
    followUpOutsideQuotes: number;
    otherNonTranscript: number;
    verbatimQuoteDashes: number;
    transcriptText: number;
  } | null = null;
  if (existsSync(webReplayPath)) {
    const webReplay = JSON.parse(readFileSync(webReplayPath, "utf8")) as {
      cards?: {
        followUp?: string;
        current?: { text?: string };
        prior?: { text?: string };
        latestConsistent?: { text?: string } | null;
      }[];
      events?: { text?: string }[];
      transcript?: { text?: string }[];
    };
    const transcriptText =
      (webReplay.transcript ?? []).reduce((n, s) => n + dashCountOf(s.text ?? ""), 0) +
      (webReplay.events ?? []).reduce((n, e) => n + dashCountOf(e.text ?? ""), 0) +
      (webReplay.cards ?? []).reduce(
        (n, c) =>
          n +
          dashCountOf(c.current?.text ?? "") +
          dashCountOf(c.prior?.text ?? "") +
          dashCountOf(c.latestConsistent?.text ?? ""),
        0,
      );
    let followUpAll = 0;
    let followUpOutsideQuotes = 0;
    for (const c of webReplay.cards ?? []) {
      const followUp = c.followUp ?? "";
      followUpAll += dashCountOf(followUp);
      followUpOutsideQuotes += countDashesOutsideVerbatim(followUp, [
        c.prior?.text ?? "",
        c.current?.text ?? "",
        c.latestConsistent?.text ?? "",
      ]);
    }
    const otherNonTranscript = walkDashes(webReplay) - transcriptText - followUpAll;
    webReplayDashes = {
      outsideTranscriptText: followUpOutsideQuotes + otherNonTranscript,
      followUpOutsideQuotes,
      otherNonTranscript,
      verbatimQuoteDashes: followUpAll - followUpOutsideQuotes,
      transcriptText,
    };
  }
  const freshRunFiles: { label: string; file: ReplayFile | null }[] = [
    { label: "Run 1", file: freshFile },
    { label: "Run 2", file: loadReplayFile("CHRG-117shrg52248-powell-fresh-run2.json") },
    { label: "Run 3", file: loadReplayFile("CHRG-117shrg52248-powell-fresh-run3.json") },
  ];
  const noscreenFile = loadReplayFile("CHRG-117shrg52248-powell-noscreen-fresh.json");
  const freshChanged = freshFile
    ? freshFile.events.filter((e) => e.card && e.card.label === "Position changed")
    : [];
  const cardKey = (c: { current: { text: string }; prior: { text: string } }): string =>
    `${c.current.text}\u0000${c.prior.text}`;
  const numericStats = (
    values: (number | null | undefined)[],
  ): { min: number | null; max: number | null; median: number | null } => {
    const nums = values.filter((x): x is number => typeof x === "number" && Number.isFinite(x));
    if (nums.length === 0) return { min: null, max: null, median: null };
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median =
      sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    return { min: sorted[0], max: sorted[sorted.length - 1], median };
  };
  const runMetricsOf = (file: ReplayFile) => {
    const escalated = file.events.filter((e) => e.escalated).length;
    const judgeResults = file.events.filter((e) => e.judge !== null).length;
    const cards = file.events.filter((e) => e.card !== null).length;
    const changed = file.events.filter(
      (e) => e.card && e.card.label === "Position changed",
    ).length;
    return {
      sentencesSentToJudge: escalated,
      judgeResults,
      cards,
      positionChangedCards: changed,
      p50MsToCard: file.metrics.p50MsToCard,
      p95MsToCard: file.metrics.p95MsToCard,
      cardsBeatingAnswer: file.metrics.cardsBeatingAnswer,
      cardsTimedCount: file.metrics.cardsTimedCount ?? cards,
      calls: file.metrics.tokens.calls,
      usageCostSum: file.metrics.totalCost ?? file.metrics.perCallCostSum,
      modelsServed: file.metrics.modelsServed,
    };
  };
  const runSummaries = freshRunFiles.map((r) => ({
    label: r.label,
    file: r.file,
    metrics: r.file ? runMetricsOf(r.file) : null,
  }));
  const spreadStats = {
    sentencesSentToJudge: numericStats(runSummaries.map((r) => r.metrics?.sentencesSentToJudge)),
    cards: numericStats(runSummaries.map((r) => r.metrics?.cards)),
    positionChangedCards: numericStats(runSummaries.map((r) => r.metrics?.positionChangedCards)),
    p50MsToCard: numericStats(runSummaries.map((r) => r.metrics?.p50MsToCard)),
    p95MsToCard: numericStats(runSummaries.map((r) => r.metrics?.p95MsToCard)),
    cardsBeatingAnswer: numericStats(runSummaries.map((r) => r.metrics?.cardsBeatingAnswer)),
    calls: numericStats(runSummaries.map((r) => r.metrics?.calls)),
    usageCostSum: numericStats(runSummaries.map((r) => r.metrics?.usageCostSum)),
  };
  writeFileSync(
    resolve(evalsDir, "run-spread.json"),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        runCount: runSummaries.filter((r) => r.file).length,
        runs: runSummaries.map((r) => ({
          label: r.label,
          generatedAt: r.file?.generatedAt ?? null,
          ...(r.metrics ?? {}),
        })),
        spread: spreadStats,
      },
      null,
      2,
    ) + "\n",
  );

  // 7. report.md
  const checkRows: {
    session: string;
    sentenceId: string;
    earlierKind: string;
    currentStatesView: boolean | null;
    wordingOnly: boolean | null;
    relation: string;
    earlierPhrase: string;
    earlierPhraseMatched: boolean;
    currentPhrase: string;
    currentPhraseMatched: boolean;
    finalLabel: string;
  }[] = [];
  for (const s of sessions) {
    const key = `${s.hearing}:${s.speaker}`;
    const file = replayFiles.get(key);
    if (!file) continue;
    for (const e of file.events) {
      if (!e.check) continue;
      checkRows.push({
        session: key,
        sentenceId: e.sentenceId,
        earlierKind: e.check.earlierKind ?? "",
        currentStatesView:
          typeof e.check.currentStatesView === "boolean" ? e.check.currentStatesView : null,
        wordingOnly: typeof e.check.wordingOnly === "boolean" ? e.check.wordingOnly : null,
        relation: e.check.relation,
        earlierPhrase: e.check.earlierPhrase,
        earlierPhraseMatched: e.check.earlierPhraseMatched,
        currentPhrase: e.check.currentPhrase,
        currentPhraseMatched: e.check.currentPhraseMatched,
        finalLabel: e.card?.label ?? "no card",
      });
    }
  }
  for (const r of syntheticResults) {
    if (!r.check) continue;
    checkRows.push({
      session: `synthetic:${r.id}`,
      sentenceId: r.sentenceId,
      earlierKind: r.check.earlierKind,
      currentStatesView: r.check.currentStatesView,
      wordingOnly: r.check.wordingOnly,
      relation: r.check.relation,
      earlierPhrase: r.check.earlierPhrase,
      earlierPhraseMatched: r.check.earlierPhraseMatched,
      currentPhrase: r.check.currentPhrase,
      currentPhraseMatched: r.check.currentPhraseMatched,
      finalLabel: r.cardLabel ?? "no card",
    });
  }
  const mdCell = (text: string): string => text.replace(/\|/g, "\\|").replace(/\n/g, " ");
  const lines: string[] = [];
  lines.push("# Eval report");
  lines.push("");
  lines.push(
    "A held-out case file exists at `data/evals/heldout.json` (cases H1 to H3, on the House hearings `CHRG-117hhrg46301` and `CHRG-117hhrg47131`, locked before task 006b). No prompt, retrieval, screen, judge, check or gate change has been tested on it, so any later result on those cases is honest.",
  );
  lines.push("");
  lines.push(`Generated: ${results.generatedAt}`);
  lines.push(`Model requested on every call: \`${NEXUS_AUTO_MODEL}\``);
  lines.push(`Cached calls in this run: ${cachedCalls} of ${calls}`);
  if (calls > 0 && cachedCalls === calls) {
    lines.push(
      "This report was regenerated from the existing replays and the call cache, and every call in this run was served from the cache.",
    );
  }
  if (webReplayDashes) {
    lines.push(
      `Em and en dashes in \`web/public/data/replay.json\` outside transcript text: ${webReplayDashes.outsideTranscriptText} (model-written dashes remaining in follow-ups outside verbatim quotes: ${webReplayDashes.followUpOutsideQuotes}; other non-transcript strings: ${webReplayDashes.otherNonTranscript}). ${webReplayDashes.verbatimQuoteDashes} dashes remain inside follow-ups within verbatim transcript quotes, kept character for character, and transcript-text fields keep ${webReplayDashes.transcriptText}.`,
    );
  }
  if (capHit) {
    lines.push("");
    lines.push(
      `**Nexus usage cap (HTTP 402) was reached. API calls stopped. Not completed: ${incomplete.join("; ")}.**`,
    );
  }
  lines.push("");
  lines.push("## Escalation rate on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)");
  lines.push("");
  if (escalationBefore) {
    lines.push(
      `- Before (previous pipeline run): ${escalationBefore.escalatedCount} of ${escalationBefore.sentencesScreened} sentences (${fmtPct(escalationBefore.escalationRate)})`,
    );
  } else {
    lines.push("- Before (previous pipeline run): null (no prior replay file found)");
  }
  if (reportEscalation) {
    lines.push(
      `- After (this run): ${reportEscalation.escalatedCount} of ${reportEscalation.sentencesScreened} sentences (${fmtPct(reportEscalation.escalationRate)})`,
    );
  } else {
    lines.push("- After (this run): null");
  }
  lines.push(
    `- All sessions in this eval: ${escalatedCount} of ${sentencesScreened} sentences (${fmtPct(sentencesScreened > 0 ? escalatedCount / sentencesScreened : null)})`,
  );
  lines.push("");
  lines.push("## Screen failures after retries");
  lines.push("");
  if (sessionSummaries.length === 0) {
    lines.push("- No sessions ran.");
  } else {
    for (const s of sessionSummaries) {
      const ids = s.screenFailureSentenceIds.length > 0 ? `: ${s.screenFailureSentenceIds.join(", ")}` : "";
      lines.push(
        `- ${s.hearing} (${s.speaker}): ${s.screenFailures} screen call(s) failed after retries${ids}`,
      );
    }
  }
  lines.push("");
  lines.push("## Canonical topics");
  lines.push("");
  for (const [speaker, info] of Object.entries(topicMaps)) {
    lines.push(
      `- ${speaker}: ${info.labelCount} labels mapped to ${info.canonical.length} canonical labels (deterministic fallbacks: ${info.fallbacks.length})`,
    );
    lines.push(`  - ${info.canonical.map((t) => `"${t}"`).join(", ")}`);
  }
  lines.push("");
  lines.push("## Labelled reversals A to D");
  lines.push("");
  lines.push("| Case | Hearing | Speaker | Current sentence | Caught | Card label | Prior used |");
  lines.push("|---|---|---|---|---|---|---|");
  for (const p of pairResults) {
    const prior = p.cardPriorUsed
      ? `${p.cardPriorUsed.hearing} ${p.cardPriorUsed.date} p.${p.cardPriorUsed.page} (${p.cardPriorUsed.sentenceId})${p.cardPriorUsed.accepted ? "" : " [not an accepted prior]"}`
      : "none";
    lines.push(
      `| ${p.id} | ${p.hearing} | ${p.speaker} | ${p.currentSentenceId} | ${p.caught ? "yes" : "no"} | ${p.cardLabel ?? "no card"} | ${prior} |`,
    );
  }
  lines.push("");
  lines.push(
    `Catch rate: ${results.catchRate.caught} of ${results.catchRate.total} (${fmtPct(results.catchRate.total > 0 ? results.catchRate.caught / results.catchRate.total : null)})`,
  );
  lines.push("");
  for (const p of pairResults) {
    if (p.cardPriorUsed) {
      lines.push(
        `- ${p.id} prior used: "${p.cardPriorUsed.text}" (${p.cardPriorUsed.hearing}, ${p.cardPriorUsed.date}, page ${p.cardPriorUsed.page})`,
      );
    }
  }
  lines.push("");
  // Task 006e: the same eval on the current record, compared case by case with
  // the task 006b baseline pinned above.
  {
    const base006b = baselines["006b"] ?? null;
    const base006bSpec = COMPARISON_BASELINES.find((b) => b.task === "006b")!;
    const fmtPrior = (
      p: {
        sentenceId: string | null;
        hearing: string;
        date: string;
        page: number;
        text: string;
      } | null,
    ): string =>
      p
        ? `${p.hearing} ${p.date} p.${p.page} (${p.sentenceId ?? "no id"}): "${mdCell(p.text)}"`
        : "none";
    const pairDiff = (
      oldP: {
        cardLabel: string | null;
        caught: boolean;
        cardPriorUsed: { sentenceId: string | null } | null;
      } | null,
      newP: {
        cardLabel: string | null;
        caught: boolean;
        cardPriorUsed: { sentenceId: string | null } | null;
      },
    ): string => {
      if (!oldP) return `not in the task ${base006bSpec.task} results.json`;
      const bits: string[] = [];
      if ((oldP.cardLabel ?? "no card") !== (newP.cardLabel ?? "no card")) {
        bits.push(`card label ${oldP.cardLabel ?? "no card"} to ${newP.cardLabel ?? "no card"}`);
      }
      if (oldP.caught !== newP.caught) {
        bits.push(`caught ${oldP.caught ? "yes" : "no"} to ${newP.caught ? "yes" : "no"}`);
      }
      const oldPrior = oldP.cardPriorUsed?.sentenceId ?? null;
      const newPrior = newP.cardPriorUsed?.sentenceId ?? null;
      if (oldPrior !== newPrior) {
        bits.push(`prior used ${oldPrior ?? "none"} to ${newPrior ?? "none"}`);
      }
      if (bits.length === 0) return "unchanged";
      return bits.join("; ");
    };
    lines.push(`## Eval on the current record (task ${THIS_RUN_TASK})`);
    lines.push("");
    lines.push(
      `This eval ran on the current record in \`data/positions/*\`, after task 006c added the two House hearings (\`CHRG-117hhrg46301\` and \`CHRG-117hhrg47131\`), so every session dated after Dec 1, 2021 and the synthetic cases saw a larger record. No prompt, \`maxTokens\`, reasoning effort, retrieval, screen, judge, check, gate or speculation setting was changed; only the record grew. Every figure below is compared case by case with the task ${base006bSpec.task} eval, read from \`git show ${base006bSpec.commit}:${RESULTS_REL_PATH}\` (commit ${base006bSpec.commit} is task ${base006bSpec.task}).`,
    );
    lines.push("");
    lines.push("### Labelled reversals A to D on the current record");
    lines.push("");
    lines.push(
      `| Case | Task ${base006bSpec.task} card label | Task ${base006bSpec.task} caught | Task ${base006bSpec.task} prior used | Task ${THIS_RUN_TASK} card label | Task ${THIS_RUN_TASK} caught | Task ${THIS_RUN_TASK} prior used | Difference from task ${base006bSpec.task} |`,
    );
    lines.push("|---|---|---|---|---|---|---|---|");
    for (const p of pairResults) {
      const oldP = base006b?.pairs?.find((x) => x.id === p.id) ?? null;
      lines.push(
        `| ${p.id} | ${oldP ? oldP.cardLabel ?? "no card" : "not in baseline"} | ${oldP ? (oldP.caught ? "yes" : "no") : "not in baseline"} | ${fmtPrior(oldP?.cardPriorUsed ?? null)} | ${p.cardLabel ?? "no card"} | ${p.caught ? "yes" : "no"} | ${fmtPrior(p.cardPriorUsed)} | ${pairDiff(oldP, p)} |`,
      );
    }
    lines.push("");
    lines.push(
      `Catch rate: task ${base006bSpec.task} ${fmtCatch(base006b?.catchRate)}; task ${THIS_RUN_TASK} ${fmtCatch(results.catchRate)}.`,
    );
    lines.push("");
    lines.push("### Synthetic cases on the current record");
    lines.push("");
    lines.push(
      `Synthetic correct: task ${base006bSpec.task} ${base006b?.synthetic ? `${base006b.synthetic.correct} of ${base006b.synthetic.total}` : "null"}; task ${THIS_RUN_TASK} ${results.synthetic.correct} of ${results.synthetic.total}.`,
    );
    lines.push("");
    const synthDiffs: string[] = [];
    for (const r of syntheticResults) {
      const oldC = base006b?.synthetic?.cases?.find((x) => x.id === r.id) ?? null;
      const oldLabel = oldC ? oldC.cardLabel ?? "no card" : "not in baseline";
      const newLabel = r.cardLabel ?? "no card";
      const oldCorrect = oldC ? (oldC.correct ? "correct" : "incorrect") : "not in baseline";
      const newCorrect = r.correct ? "correct" : "incorrect";
      if (oldLabel !== newLabel || oldCorrect !== newCorrect) {
        synthDiffs.push(
          `${r.id}: card label ${oldLabel} to ${newLabel}, ${oldCorrect} to ${newCorrect}`,
        );
      }
    }
    lines.push(
      synthDiffs.length === 0
        ? `No synthetic case changed its card label or its correctness from task ${base006bSpec.task}.`
        : `Synthetic cases that changed from task ${base006bSpec.task}: ${synthDiffs.join("; ")}.`,
    );
    lines.push("");
    lines.push("### Control hearings on the current record");
    lines.push("");
    lines.push(
      `| Control | Task ${base006bSpec.task} Position changed cards | Task ${THIS_RUN_TASK} Position changed cards | Difference |`,
    );
    lines.push("|---|---|---|---|");
    for (const c of controlResults) {
      const oldC = base006b?.controls?.find((x) => x.id === c.id) ?? null;
      const oldN = oldC?.positionChangedCards ?? null;
      const newN = c.positionChangedCards;
      const diff =
        oldN === null || newN === null
          ? "not available"
          : newN === oldN
            ? "unchanged"
            : `${newN - oldN > 0 ? "+" : ""}${newN - oldN}`;
      lines.push(`| ${c.id} | ${oldN ?? "null"} | ${newN ?? "not run"} | ${diff} |`);
    }
    lines.push("");
  }
  lines.push("## Held-out hearings (locked in task 006a, run once in 006c)");
  lines.push("");
  if (!heldoutFile) {
    lines.push("- No heldout.json was found.");
  } else {
    lines.push(
      `The held-out file \`data/evals/heldout.json\` was locked and committed in task 006a, before tasks 006b and 006c changed or ran anything. Task 006a recorded \`headCommit\` \`${heldoutFile.headCommit ?? "not recorded"}\` (HEAD when task 006a started); in this repository snapshot the file is carried in commit \`${heldoutLockCommit()}\`. No prompt, \`maxTokens\`, reasoning effort, retrieval, screen, judge, check, gate or speculation setting was changed or tuned after these results. Each held-out replay was run once with \`--fresh\` and was not rerun.`,
    );
    lines.push("");
    lines.push("### H1 to H3");
    lines.push("");
    lines.push("| Case | Hearing | Speaker | Current sentence | Card label | Prior used | Caught |");
    lines.push("|---|---|---|---|---|---|---|");
    const heldoutRows = heldoutFile.cases.map((hc) => {
      const replay = loadReplayFile(`${hc.hearing}-${hc.speaker}-fresh.json`);
      const event = replay?.events.find((e) => e.sentenceId === hc.current.sentenceId) ?? null;
      const changedCard = event?.card && event.card.label === "Position changed" ? event.card : null;
      const caught = heldoutCaught(event?.card ?? null, hc.acceptedPriors);
      return { hc, event, changedCard, caught };
    });
    for (const { hc, event, changedCard, caught } of heldoutRows) {
      const prior = changedCard
        ? `${changedCard.prior.hearing} ${changedCard.prior.date} p.${changedCard.prior.page} (${changedCard.prior.sentenceId})`
        : "none";
      lines.push(
        `| ${hc.id} | ${hc.hearing} | ${hc.speaker} | ${hc.current.sentenceId} | ${event?.card?.label ?? "no card"} | ${prior} | ${caught ? "yes" : "no"} |`,
      );
    }
    lines.push("");
    for (const { hc, changedCard } of heldoutRows) {
      if (changedCard) {
        lines.push(
          `- ${hc.id} prior used: "${changedCard.prior.text}" (${changedCard.prior.hearing}, ${changedCard.prior.date}, page ${changedCard.prior.page}, ${changedCard.prior.sentenceId})`,
        );
      }
    }
    lines.push("");
    const heldoutCaughtCount = heldoutRows.filter((r) => r.caught).length;
    const heldoutTotal = heldoutRows.length;
    const firstCaseId = heldoutFile.cases[0]?.id ?? "H1";
    const lastCaseId = heldoutFile.cases[heldoutFile.cases.length - 1]?.id ?? "H3";
    lines.push(
      `Held-out recall on ${firstCaseId} to ${lastCaseId}: ${heldoutCaughtCount} of ${heldoutTotal} (${fmtPct(heldoutTotal > 0 ? heldoutCaughtCount / heldoutTotal : null)})`,
    );
    lines.push("");
    lines.push(
      `Cases A to D (not held out, shown separately and never merged into the held-out figure): ${results.catchRate.caught} of ${results.catchRate.total} (${fmtPct(results.catchRate.total > 0 ? results.catchRate.caught / results.catchRate.total : null)}).`,
    );
    lines.push("");
    lines.push("### Held-out replays");
    lines.push("");
    lines.push(
      "These hearings have no video file, so each replay uses the word-count clock (`simulated-150wpm`, 150 words per minute), as recorded in each replay's metrics.",
    );
    lines.push("");
    lines.push(
      "| Replay | Clock | Sentences | Escalated | Cards | Position changed | p50 ms to card | p95 ms to card | Total cost | Cost per card | Models served |",
    );
    lines.push("|---|---|---|---|---|---|---|---|---|---|---|");
    const heldoutHearings = new Set(heldoutFile.cases.map((c) => c.hearing));
    const heldoutReplayNames = readdirSync(replaysDir)
      .filter(
        (name) =>
          name.endsWith("-fresh.json") &&
          [...heldoutHearings].some((hearing) => name.startsWith(`${hearing}-`)),
      )
      .sort();
    const heldoutReplays = heldoutReplayNames
      .map((name) => loadReplayFile(name))
      .filter((file): file is ReplayFile => file !== null);
    const heldoutReplayLabel = (file: ReplayFile): string =>
      `${file.hearing.packageId} ${file.speaker} (${fmtShortDate(file.hearing.date)})`;
    for (const file of heldoutReplays) {
      const m = file.metrics;
      const clock = file.timeline?.clock ?? "simulated-150wpm";
      const clockCell =
        clock === "simulated-150wpm" ? "simulated-150wpm (word-count clock)" : clock;
      const models = Object.entries(m.modelsServed)
        .map(([model, count]) => `${model} (${count})`)
        .join(", ");
      lines.push(
        `| ${heldoutReplayLabel(file)} | ${clockCell} | ${m.sentencesScreened} | ${m.escalatedCount} | ${m.cardsTotal} | ${m.cardsByLabel["Position changed"] ?? 0} | ${m.p50MsToCard ?? "null"} | ${m.p95MsToCard ?? "null"} | ${m.totalCost ?? "null"} | ${m.costPerCard ?? "null"} | ${models} |`,
      );
    }
    lines.push("");
    lines.push("### Position changed cards on the held-out replays");
    lines.push("");
    const heldoutChanged: { replayLabel: string; event: ReplayEvent }[] = [];
    for (const file of heldoutReplays) {
      const replayLabel = heldoutReplayLabel(file);
      for (const e of file.events) {
        if (e.card && e.card.label === "Position changed") {
          heldoutChanged.push({ replayLabel, event: e });
        }
      }
    }
    lines.push(`Count: ${heldoutChanged.length}`);
    lines.push("");
    if (heldoutChanged.length === 0) {
      lines.push("- None.");
    } else {
      heldoutChanged.forEach(({ replayLabel, event }, i) => {
        const card = event.card!;
        lines.push(`${i + 1}. Replay ${replayLabel}, sentence ${event.sentenceId}`);
        lines.push(
          `   Current: "${card.current.text}" (${card.current.hearing}, ${card.current.date}, page ${card.current.page})`,
        );
        lines.push(
          `   Prior: "${card.prior.text}" (${card.prior.hearing}, ${card.prior.date}, page ${card.prior.page})`,
        );
        lines.push(`   Follow-up: "${card.followUp}"`);
      });
    }
  }
  lines.push("");
  lines.push("## Possible missed reversals");
  lines.push("");
  lines.push(
    `Places where a "Consistent with the record" card's model-drafted follow-up (the judge's raw draft, before any template replacement) quotes a different earlier sentence of the same speaker and asks what changed or how to reconcile. Found in the cached eval replays with no model calls; the ask pattern is /\\b(what changed|reconcile[sd]?|reconciling|no longer)\\b/i and the quote must be verbatim in an earlier hearing's spoken sentence by the same speaker. Count: ${possibleMissedReversals.length}.`,
  );
  lines.push("");
  if (possibleMissedReversals.length === 0) {
    lines.push("- None.");
  } else {
    for (const r of possibleMissedReversals) {
      lines.push(`- ${r.session}`);
      lines.push(`  Current (${r.currentSentenceId}): "${mdCell(r.currentText)}"`);
      lines.push(
        `  Quoted earlier (${r.quotedSentenceId}, ${r.quotedHearing}, ${r.quotedDate}, page ${r.quotedPage}): "${mdCell(r.quotedText)}"`,
      );
      lines.push(`  Model-drafted follow-up: "${mdCell(r.followUp)}"`);
    }
  }
  lines.push("");
  lines.push("## Relation checks made in this eval (cached replay)");
  lines.push("");
  lines.push(
    "These rows come from the eval replays read from the call cache, not from fresh run 1. The check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.",
  );
  lines.push("");
  lines.push(
    "| Session | Current sentence | Earlier kind | Current states view | Wording only | Relation | Earlier phrase | Earlier matched | Current phrase | Current matched | Final label |",
  );
  lines.push("|---|---|---|---|---|---|---|---|---|---|---|");
  const fmtBool = (v: boolean | null): string => (v === null ? "(missing)" : v ? "true" : "false");
  for (const r of checkRows) {
    lines.push(
      `| ${mdCell(r.session)} | ${mdCell(r.sentenceId)} | ${mdCell(r.earlierKind || "(missing)")} | ${fmtBool(r.currentStatesView)} | ${fmtBool(r.wordingOnly)} | ${mdCell(r.relation || "(invalid)")} | "${mdCell(r.earlierPhrase)}" | ${r.earlierPhraseMatched ? "yes" : "no"} | "${mdCell(r.currentPhrase)}" | ${r.currentPhraseMatched ? "yes" : "no"} | ${mdCell(r.finalLabel)} |`,
    );
  }
  lines.push("");
  lines.push("## Synthetic cases: card label vs expected");
  lines.push("");
  lines.push("| Expected | Position changed | Consistent with the record | No card |");
  lines.push("|---|---|---|---|");
  for (const exp of ["changed", "consistent", "none"]) {
    const row = confusion[exp];
    lines.push(
      `| ${exp} | ${row["Position changed"]} | ${row["Consistent with the record"]} | ${row["No card"]} |`,
    );
  }
  lines.push("");
  lines.push(
    `Correct: ${results.synthetic.correct} of ${results.synthetic.total} (synthetic cases evaluated in memory only; never exported to web/)`,
  );
  lines.push("");
  lines.push("| Case | Expected | Card label | Judge label | Screen positional | Correct |");
  lines.push("|---|---|---|---|---|---|");
  for (const r of syntheticResults) {
    lines.push(
      `| ${r.id} | ${r.expectedLabel} | ${r.cardLabel ?? "no card"} | ${judgeLabel(r.judge)} | ${r.screenPositional} | ${r.correct ? "yes" : "no"} |`,
    );
  }
  lines.push("");
  lines.push("## Control sessions");
  lines.push("");
  lines.push("| Control | Hearing | Speaker | Position changed cards | Simulated hours | Cards per simulated hour |");
  lines.push("|---|---|---|---|---|---|");
  for (const c of controlResults) {
    lines.push(
      `| ${c.id} | ${c.hearing} | ${c.speaker} | ${c.positionChangedCards ?? "not run"} | ${c.simulatedHours === null ? "not run" : c.simulatedHours.toFixed(2)} | ${c.cardsPerSimulatedHour === null ? "null" : c.cardsPerSimulatedHour.toFixed(2)} |`,
    );
  }
  lines.push("");
  for (const c of controlResults) {
    lines.push(`### ${c.id} (${c.hearing}, ${c.speaker}, ${c.date ?? "not run"})`);
    lines.push("");
    if (c.notRun) {
      lines.push("- Not run (Nexus usage cap reached).");
    } else if (c.cards.length === 0) {
      lines.push("- No Position changed cards.");
    } else {
      for (const card of c.cards) {
        lines.push(
          `- Current: "${card.current.text}" (${card.current.hearing}, ${card.current.date}, page ${card.current.page})`,
        );
        lines.push(
          `  Prior: "${card.prior.text}" (${card.prior.hearing}, ${card.prior.date}, page ${card.prior.page})`,
        );
      }
    }
    lines.push("");
  }
  lines.push(
    "## Position changed cards on the Nov 30, 2021 replay (CHRG-117shrg52248, powell, fresh run 1)",
  );
  lines.push("");
  if (!freshFile) {
    lines.push("- Not run (fresh run 1 file missing).");
  } else if (freshChanged.length === 0) {
    lines.push("- No Position changed cards.");
  } else {
    lines.push(`Count: ${freshChanged.length}`);
    lines.push("");
    for (const e of freshChanged) {
      const card = e.card!;
      lines.push(
        `- Current: "${card.current.text}" (${card.current.hearing}, ${card.current.date}, page ${card.current.page})`,
      );
      lines.push(
        `  Prior: "${card.prior.text}" (${card.prior.hearing}, ${card.prior.date}, page ${card.prior.page})`,
      );
    }
  }
  lines.push("");
  const baseline005eSpec = COMPARISON_BASELINES.find((b) => b.task === "005e")!;
  const freshRunSource = `the fresh run made in task ${FRESH_RUN_TASK} (\`data/replays/${FRESH_RUN_FILE}\`)`;
  const previousFreshRunSource = `the fresh run made in task ${PREVIOUS_FRESH_RUN_TASK} and shown through task ${baseline005eSpec.task} (\`data/replays/${PREVIOUS_FRESH_RUN_FILE}\`)`;
  const baselineColumns = COMPARISON_BASELINES.map((b) => `Task ${b.task}`);
  lines.push(
    `## Comparison: task 005b, task 005c, task 005d, ${COMPARISON_BASELINES.map((b) => `task ${b.task}`).join(", ")}, this run (task ${THIS_RUN_TASK})`,
  );
  lines.push("");
  lines.push(
    `Task 005b, task 005c and task 005d values are taken from the git history of this report (\`data/evals/report.md\`; commits 2e2f5c9 for 005b, fd7604b for 005c and 1882a6d for 005d). ${COMPARISON_BASELINES.map((b) => `Task ${b.task} values come from \`git show ${b.commit}:${RESULTS_REL_PATH}\` (commit ${b.commit} is task ${b.task}).`).join(" ")} This run (task ${THIS_RUN_TASK}) values come from this eval run on the current record, with the Nov 30, 2021 replay figures from ${freshRunSource}, which was not rerun.`,
  );
  lines.push("");
  lines.push(
    "The relation check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.",
  );
  lines.push("");
  lines.push(
    `p50 ms to card, p95 ms to card, the share of cards that appeared before the answer ended and escalation for this run come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on ${freshDate ?? "a date not recorded"}. Latency is not estimated for cached calls.`,
  );
  lines.push("");
  lines.push(
    `| Metric | Task 005b | Task 005c | Task 005d | ${baselineColumns.join(" | ")} | This run (task ${THIS_RUN_TASK}) |`,
  );
  lines.push(`|---|---|---|---|${COMPARISON_BASELINES.map(() => "---|").join("")}---|`);
  const curControl = (id: string): string => {
    const c = controlResults.find((x) => x.id === id);
    return c && c.positionChangedCards !== null ? String(c.positionChangedCards) : "not run";
  };
  const curNov30Changed = freshFile ? String(freshChanged.length) : "not run";
  const curSynth = syntheticResults.length === syntheticFile.cases.length ? `${results.synthetic.correct} of ${results.synthetic.total}` : `partial ${results.synthetic.correct} of ${syntheticResults.length} (${syntheticFile.cases.length} cases)`;
  const baselineControl = (b: PreviousResults | null | undefined, id: string): string => {
    const c = b?.controls?.find((x) => x.id === id);
    return c && c.positionChangedCards !== null ? String(c.positionChangedCards) : "null";
  };
  const baselineNov30Changed = (b: PreviousResults | null | undefined): string => {
    const fromFresh = b?.freshReplay?.metrics?.cardsByLabel?.["Position changed"];
    if (fromFresh !== undefined) return String(fromFresh);
    const session = b?.sessions?.find(
      (x) => x.hearing === "CHRG-117shrg52248" && x.speaker === "powell",
    );
    const fromSession = session?.cardsByLabel?.["Position changed"];
    return fromSession !== undefined ? String(fromSession) : "null";
  };
  const baselineEsc = (b: PreviousResults | null | undefined): string => {
    const m = b?.freshReplay?.metrics;
    if (m && typeof m.sentencesScreened === "number" && typeof m.escalatedCount === "number") {
      return fmtEsc({
        sentencesScreened: m.sentencesScreened,
        escalatedCount: m.escalatedCount,
        escalationRate: m.escalationRate ?? null,
      });
    }
    return fmtEsc(b?.escalation?.after);
  };
  const baselineSynth = (b: PreviousResults | null | undefined): string =>
    b?.synthetic ? `${b.synthetic.correct} of ${b.synthetic.total}` : "null";
  const baselineNum = (v: number | null | undefined): string =>
    v === null || v === undefined ? "null" : String(v);
  const baselineCells = (fn: (b: PreviousResults | null) => string): string =>
    COMPARISON_BASELINES.map((spec) => fn(baselines[spec.task] ?? null)).join(" | ");
  lines.push(
    `| Catch rate | 2 of 4 (50.0%) | 2 of 4 (50.0%) | 2 of 4 (50.0%) | ${baselineCells((b) => fmtCatch(b?.catchRate))} | ${fmtCatch(results.catchRate)} |`,
  );
  lines.push(
    `| Synthetic correct | 21 of 24 | 21 of 24 | 21 of 24 | ${baselineCells((b) => baselineSynth(b))} | ${curSynth} |`,
  );
  lines.push(`| Position changed cards, control-powell-48918 | 6 | 6 | 6 | ${baselineCells((b) => baselineControl(b, "control-powell-48918"))} | ${curControl("control-powell-48918")} |`);
  lines.push(`| Position changed cards, control-yellen-52157 | 0 | 0 | 0 | ${baselineCells((b) => baselineControl(b, "control-yellen-52157"))} | ${curControl("control-yellen-52157")} |`);
  lines.push(`| Position changed cards, Nov 30, 2021 replay (fresh run 1) | 12 | 12 | 12 | ${baselineCells((b) => baselineNov30Changed(b))} | ${curNov30Changed} |`);
  lines.push(
    `| Escalation rate, Nov 30, 2021 replay (fresh run 1) | 132 of 215 sentences (61.4%) | 131 of 215 sentences (60.9%) | 131 of 215 sentences (60.9%) | ${baselineCells((b) => baselineEsc(b))} | ${fmtEsc(reportEscalation)} |`,
  );
  lines.push(
    `| p50 ms to card (fresh run 1) | 5258 | 5658 | 5658 | ${baselineCells((b) => rms(b?.freshReplay?.metrics?.p50MsToCard))} | ${rms(reportP50)} |`,
  );
  lines.push(
    `| p95 ms to card (fresh run 1) | 12813 | 12725 | 12725 | ${baselineCells((b) => rms(b?.freshReplay?.metrics?.p95MsToCard))} | ${rms(reportP95)} |`,
  );
  lines.push(
    `| Tokens (eval, all sessions + synthetic) | 3728927 | 0 | 0 | ${baselineCells((b) => baselineNum(b?.metrics?.tokens?.totalTokens))} | ${results.metrics.tokens.totalTokens} |`,
  );
  lines.push(
    `| Calls (eval, all sessions + synthetic) | 3284 | 3272 | 3272 | ${baselineCells((b) => baselineNum(b?.metrics?.tokens?.calls))} | ${results.metrics.tokens.calls} |`,
  );
  lines.push(
    `| Calls cached (eval) | 2403 | 3272 | 3272 | ${baselineCells((b) => baselineNum(b?.metrics?.tokens?.cachedCalls))} | ${results.metrics.tokens.cachedCalls} |`,
  );
  lines.push(
    `| Calls uncached (eval) | 881 | 0 | 0 | ${baselineCells((b) => baselineNum(b?.metrics?.tokens?.uncachedCalls))} | ${results.metrics.tokens.uncachedCalls} |`,
  );
  lines.push(
    `| Sum of usage.cost (eval, all sessions + synthetic) | 3.787350035 | 0 | 0 | ${baselineCells((b) => baselineNum(b?.metrics?.usageCostSum))} | ${results.metrics.usageCostSum ?? "null"} |`,
  );
  lines.push("");
  // Plain comparison against task 005e (commit 260fc67).
  const base005e = baselines["005e"] ?? null;
  const b005e = {
    p50: base005e?.freshReplay?.metrics?.p50MsToCard ?? null,
    p95: base005e?.freshReplay?.metrics?.p95MsToCard ?? null,
    cards: base005e?.freshReplay?.metrics?.cardsTotal ?? null,
    changed: base005e?.freshReplay?.metrics?.cardsByLabel?.["Position changed"] ??
      base005e?.sessions?.find((x) => x.hearing === "CHRG-117shrg52248" && x.speaker === "powell")?.cardsByLabel?.["Position changed"] ??
      null,
    catchCaught: base005e?.catchRate?.caught ?? null,
    catchTotal: base005e?.catchRate?.total ?? null,
    synthCorrect: base005e?.synthetic?.correct ?? null,
    synthTotal: base005e?.synthetic?.total ?? null,
    controlPowell: base005e?.controls?.find((x) => x.id === "control-powell-48918")?.positionChangedCards ?? null,
    controlYellen: base005e?.controls?.find((x) => x.id === "control-yellen-52157")?.positionChangedCards ?? null,
  };
  const curPowellControl = controlResults.find((x) => x.id === "control-powell-48918")?.positionChangedCards ?? null;
  const curYellenControl = controlResults.find((x) => x.id === "control-yellen-52157")?.positionChangedCards ?? null;
  const curCards = freshFile ? runMetricsOf(freshFile).cards : null;
  const curChanged = freshFile ? freshChanged.length : null;
  const demoReplayFileCur = replayFiles.get("CHRG-117shrg52248:powell") ?? null;
  const demoReplayChanged = demoReplayFileCur
    ? demoReplayFileCur.events.filter((e) => e.card && e.card.label === "Position changed").length
    : null;
  const cmpText = (name: string, prev: number | null, cur: number | null, higherIsWorse: boolean): string => {
    if (prev === null || cur === null) return `${name}: task ${baseline005eSpec.task} ${prev ?? "null"} to ${cur ?? "null"}`;
    if (cur === prev) return `${name}: unchanged at ${cur}`;
    const worse = higherIsWorse ? cur > prev : cur < prev;
    return `${name}: ${prev} to ${cur} (${worse ? "regression" : "improvement"}, ${cur > prev ? "+" : ""}${cur - prev})`;
  };
  lines.push(
    `In this eval ${results.metrics.tokens.uncachedCalls === 0 ? `all ${results.metrics.tokens.calls} calls were served from the call cache, so the eval-wide token and \`usage.cost\` totals are 0 by design` : `${results.metrics.tokens.uncachedCalls} of ${results.metrics.tokens.calls} calls were not served from the call cache (changed request bodies)`}; ${freshRunSource} made ${freshFile ? freshFile.metrics.tokens.calls : "null"} calls with ${freshFile ? freshFile.metrics.tokens.totalTokens : "null"} tokens and \`usage.cost\` ${freshFile ? freshFile.metrics.totalCost : "null"}, as shown in the Web replay section.`,
  );
  lines.push("");
  lines.push(
    `The Position changed cards row for the Nov 30, 2021 replay counts ${curChanged ?? "null"} cards from ${freshRunSource}, the same count used in the plain comparison below. The per-session summary row for CHRG-117shrg52248 counts ${demoReplayChanged ?? "null"} Position changed cards because it comes from the cached eval replay of this run, not the fresh run.`,
  );
  lines.push("");
  lines.push(
    `Compared plainly with task ${baseline005eSpec.task} (commit ${baseline005eSpec.commit}; p50 ${b005e.p50 ?? "null"} ms, p95 ${b005e.p95 ?? "null"} ms, ${b005e.cards ?? "null"} cards, ${b005e.changed ?? "null"} Position changed, catches ${b005e.catchCaught ?? "null"} of ${b005e.catchTotal ?? "null"}, synthetic ${b005e.synthCorrect ?? "null"} of ${b005e.synthTotal ?? "null"}, controls ${b005e.controlPowell ?? "null"} and ${b005e.controlYellen ?? "null"}): ${[
      cmpText("p50 ms to card", b005e.p50, reportP50, true),
      cmpText("p95 ms to card", b005e.p95, reportP95, true),
      cmpText("cards on the Nov 30 fresh run", b005e.cards, curCards, true),
      cmpText("Position changed cards on the Nov 30 fresh run", b005e.changed, curChanged, true),
      cmpText("catches", b005e.catchCaught, results.catchRate.caught, false),
      cmpText("synthetic correct", b005e.synthCorrect, results.synthetic.correct, false),
      cmpText("control-powell-48918 Position changed cards", b005e.controlPowell, curPowellControl, true),
      cmpText("control-yellen-52157 Position changed cards", b005e.controlYellen, curYellenControl, true),
    ].join("; ")}. No prompt, maxTokens, retrieval, screen, judge or check was tuned to recover any case.`,
  );
  lines.push("");
  const prevStageFile = loadReplayFile(PREVIOUS_FRESH_RUN_FILE);
  if (prevStageFile && freshFile) {
    const before = prevStageFile.metrics;
    const after = freshFile.metrics;
    const stages = ["screen", "retrieval", "judge", "check", "gate", "queue", "other"] as const;
    const stagePairs = stages.map(
      (stage) => `${stage} ${rms(before.stageMs?.[stage]?.median)} to ${rms(after.stageMs?.[stage]?.median)}`,
    );
    const ttftPairs = [
      `screen ${rms(before.stageTtftMs?.screen.p50)} to ${rms(after.stageTtftMs?.screen.p50)} ms`,
      `judge ${rms(before.stageTtftMs?.judge.p50)} to ${rms(after.stageTtftMs?.judge.p50)} ms`,
    ];
    const tokenStages = ["screen", "judge", "check"] as const;
    const tokenPairs = tokenStages.map(
      (stage) =>
        `${stage} ${rms(before.stageCompletionTokensMedian?.[stage])} to ${rms(after.stageCompletionTokensMedian?.[stage])}`,
    );
    const tokensAboutSame = tokenStages.every((stage) => {
      const prevTokens = before.stageCompletionTokensMedian?.[stage] ?? null;
      const curTokens = after.stageCompletionTokensMedian?.[stage] ?? null;
      return (
        prevTokens !== null &&
        curTokens !== null &&
        prevTokens !== 0 &&
        Math.abs(curTokens - prevTokens) / prevTokens <= 0.1
      );
    });
    const ttftRose =
      (before.stageTtftMs?.screen.p50 ?? null) !== null &&
      (after.stageTtftMs?.screen.p50 ?? null) !== null &&
      (before.stageTtftMs?.judge.p50 ?? null) !== null &&
      (after.stageTtftMs?.judge.p50 ?? null) !== null &&
      after.stageTtftMs!.screen.p50! > before.stageTtftMs!.screen.p50! &&
      after.stageTtftMs!.judge.p50! > before.stageTtftMs!.judge.p50!;
    const stagesRose = tokenStages.every((stage) => {
      const prevMs = before.stageMs?.[stage]?.median ?? null;
      const curMs = after.stageMs?.[stage]?.median ?? null;
      return prevMs !== null && curMs !== null && curMs > prevMs;
    });
    const conclusion =
      tokensAboutSame && ttftRose && stagesRose
        ? "Completion token counts are about the same while time to first token and stage times rose, so the slower run produced about the same output more slowly."
        : "Completion token counts and times changed as shown above.";
    lines.push(
      `Comparing ${previousFreshRunSource} with ${freshRunSource}, from each replay file's metrics: per-stage median ms ${stagePairs.join(", ")}; time to first token p50 ${ttftPairs.join(", ")}; median completion tokens ${tokenPairs.join(", ")}. ${conclusion}`,
    );
    lines.push("");
  }
  lines.push("");
  lines.push("## Metrics");
  lines.push("");
  lines.push(
    `Latency and answer-timing below come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on ${freshDate ?? "a date not recorded"}. Latency is not estimated for cached calls.`,
  );
  lines.push(`- p50 ms to card (fresh run 1): ${rms(reportP50)}`);
  lines.push(`- p95 ms to card (fresh run 1): ${rms(reportP95)}`);
  lines.push(
    `- Cards that appeared before the answer ended: ${reportBeats ?? "null"} of ${reportCardsTimed ?? "null"} timed cards (${fmtPct(reportShareBeats)})`,
  );
  lines.push(
    `- Tokens (eval, all sessions + synthetic): prompt ${results.metrics.tokens.promptTokens}, completion ${results.metrics.tokens.completionTokens}, total ${results.metrics.tokens.totalTokens}`,
  );
  lines.push(
    `- Calls (eval, all sessions + synthetic): ${results.metrics.tokens.calls} (cached ${results.metrics.tokens.cachedCalls}, uncached ${results.metrics.tokens.uncachedCalls})`,
  );
  lines.push(`- Sum of usage.cost (eval, all sessions + synthetic): ${results.metrics.usageCostSum ?? "null"}`);
  lines.push(
    `- Models served (eval, all sessions + synthetic): ${Object.entries(results.metrics.modelsServed)
      .map(([m, n]) => `${m} (${n})`)
      .join(", ")}`,
  );
  lines.push("");
  lines.push("## Time to card: queue vs work");
  lines.push("");
  lines.push(
    `Time to card is measured from when a sentence is handed to the pipeline. Before this task \`ms\` for a call was started before the semaphore acquire, so it included queue wait; it is now started after the acquire and covers only the HTTP call. \`msToCard\` still includes queue wait, and \`msToCardWork\` is \`msToCard\` minus the queue wait of the calls made before the card existed. ${freshMetrics?.anyQueueWait === false ? "In this run the replay used 8 workers against a semaphore of 8, so no call waited and both columns are the same." : "In this run at least one call waited for a semaphore slot, so the two columns differ."} Both are from the uncached fresh replay of the Nov 30, 2021 replay; cached calls are excluded.`,
  );
  lines.push("");
  lines.push("| Measure | Including queue | Work only, queue excluded |");
  lines.push("|---|---|---|");
  lines.push(`| p50 ms to card | ${rms(reportP50)} | ${rms(reportP50Work)} |`);
  lines.push(`| p95 ms to card | ${rms(reportP95)} | ${rms(reportP95Work)} |`);
  lines.push(
    `| Cards before the answer ended | ${reportBeats ?? "null"} of ${reportCardsTimed ?? "null"} (${fmtPct(reportShareBeats)}) | ${reportBeatsWork ?? "null"} of ${reportCardsTimed ?? "null"} (${fmtPct(reportShareBeatsWork)}) |`,
  );
  lines.push("");
  lines.push("## Per-stage timing");
  lines.push("");
  lines.push(
    "Per-stage `ms` and per-event `queueMs` from the same uncached fresh replay. Retrieval and the gate make no model call, so they are timed with `performance.now()`.",
  );
  lines.push("");
  lines.push("| Stage | Median ms | p95 ms | TTFT p50 ms | TTFT p95 ms | Median completion tokens |");
  lines.push("|---|---|---|---|---|---|");
  for (const stage of ["screen", "retrieval", "judge", "check", "gate", "queue", "other"]) {
    const row = reportStageMs?.[stage];
    const ttft =
      stage === "screen"
        ? reportStageTtft?.screen
        : stage === "judge"
          ? reportStageTtft?.judge
          : stage === "check"
            ? reportStageTtft
              ? { p50: checkTtft.p50, p95: checkTtft.p95 }
              : null
            : null;
    const tokens =
      stage === "screen"
        ? reportStageCompletion?.screen
        : stage === "judge"
          ? reportStageCompletion?.judge
          : stage === "check"
            ? reportStageCompletion?.check
            : null;
    lines.push(
      `| ${stage} | ${rms(row?.median)} | ${rms(row?.p95)} | ${ttft ? rms(ttft.p50) : "-"} | ${ttft ? rms(ttft.p95) : "-"} | ${tokens === null || tokens === undefined ? "-" : rms(tokens)} |`,
    );
  }
  lines.push("");
  lines.push(
    `Each model stage row uses the record of the attempt that parsed. The per-event \`attempts\`, \`msAll\`, \`tokensAll\`, \`costAll\` and \`retryWaitMs\` fields cover every attempt of that stage, including failed parse attempts and the 1.5 s waits between screen retries. \`residualMs\` is \`msToCard\` minus every stage's \`msAll\`, every stage's \`retryWaitMs\`, retrieval time and gate time. In this run the median of \`residualMs\` is ${rms(reportStageMs?.other?.median)} ms and p95 is ${rms(reportStageMs?.other?.p95)} ms (row \`other\` above). What remains is JavaScript scheduling and loop overhead between timed stages plus any semaphore queue wait; no model call or timed stage is left out.`,
  );
  lines.push("");
  lines.push(
    reportStageTtft
      ? "TTFT is the time from the request start to the first streaming chunk that carries content or reasoning text, measured on uncached calls of the fresh replay. Median completion tokens is the median of the parsed attempt's completion tokens for that stage."
      : "TTFT was not measured because streaming was not adopted.",
  );
  lines.push("");
  lines.push(
    `Check stage TTFT is computed from the \`ttftMs\` already stored on the ${checkTtft.count} check records of fresh run 1: p50 ${rms(checkTtft.p50)} ms, p95 ${rms(checkTtft.p95)} ms.`,
  );
  lines.push("");
  // Speculative checks (task 006b): measurement, trial run and decision.
  lines.push("## Speculative checks (task 006b)");
  lines.push("");
  const specBaseline = loadReplayFile("CHRG-117shrg52248-powell-fresh-005c.json");
  const specTrial = loadReplayFile("CHRG-117shrg52248-powell-fresh-spec.json");
  if (!specBaseline) {
    lines.push(
      "- Measurement source missing: `data/replays/CHRG-117shrg52248-powell-fresh-005c.json` (the 005c fresh run 1, preserved before the 006b fresh run overwrote `CHRG-117shrg52248-powell-fresh.json`) was not found.",
    );
  } else {
    const picked = specBaseline.events.filter((e) => e.judge?.primaryChangedId);
    let flat1 = 0, flat2 = 0, flat3 = 0, cand1 = 0, cand2 = 0, cand3 = 0, inCands = 0;
    for (const e of picked) {
      const pick = e.judge!.primaryChangedId!;
      const cIdx = e.candidates.findIndex((c) => c.sentenceIds.includes(pick));
      if (cIdx < 0) continue;
      inCands++;
      if (cIdx < 1) cand1++;
      if (cIdx < 2) cand2++;
      if (cIdx < 3) cand3++;
      let flat = 0;
      let hit = -1;
      outer: for (const c of e.candidates) {
        for (const sid of c.sentenceIds) {
          flat++;
          if (sid === pick) {
            hit = flat;
            break outer;
          }
        }
      }
      if (hit > 0) {
        if (hit <= 1) flat1++;
        if (hit <= 2) flat2++;
        if (hit <= 3) flat3++;
      }
    }
    const n = picked.length;
    lines.push(
      `Measurement on the 005c fresh run 1 (CHRG-117shrg52248, powell; ${n} sentences whose judge returned a primaryChangedId, ${inCands} of them in the retrieved candidates): by retrieval order over prior sentences (candidates in retrieval order, each candidate's sentences in order),`,
    );
    lines.push("");
    lines.push(`- top-1 prior sentence: ${flat1} of ${n} (${fmtPct(n > 0 ? flat1 / n : null)})`);
    lines.push(`- within the top-2 prior sentences: ${flat2} of ${n} (${fmtPct(n > 0 ? flat2 / n : null)})`);
    lines.push(`- within the top-3 prior sentences: ${flat3} of ${n} (${fmtPct(n > 0 ? flat3 / n : null)})`);
    lines.push("");
    lines.push(
      `By candidate instead (a candidate can hold several sentences): top-1 ${cand1} of ${n} (${fmtPct(n > 0 ? cand1 / n : null)}), within top-2 ${cand2} of ${n} (${fmtPct(n > 0 ? cand2 / n : null)}), within top-3 ${cand3} of ${n} (${fmtPct(n > 0 ? cand3 / n : null)}).`,
    );
    lines.push("");
    lines.push(
      `N was set to ${SPECULATIVE_CHECK_COUNT} (the cap task 006b allows): the check runs on one sentence, so the sentence-level rates are the ones that matter, and the third sentence adds coverage over the second.`,
    );
    lines.push("");
    // Upper bound on the p50 win: subtract each used check's ms from its card's
    // msToCard, which is what a perfect speculative hit would save.
    const baselineCards = specBaseline.events.filter(
      (e) => e.card && e.msToCard !== null && e.allCallsUncached !== false,
    );
    const baselineP50 = specBaseline.metrics.p50MsToCard;
    const adjusted = baselineCards.map((e) => {
      const rawMs = (e.check as unknown as { ms?: number } | undefined)?.ms;
      const checkMs = typeof rawMs === "number" ? rawMs : 0;
      return e.msToCard! - checkMs;
    });
    const boundP50 = percentile(adjusted.sort((a, b) => a - b), 0.5);
    lines.push(
      `Upper bound on the win: in the 005c fresh run 1, ${baselineCards.filter((e) => e.check).length} of ${baselineCards.length} timed cards carried a used check, and subtracting every such check's ms from its card's msToCard moves the p50 from ${rms(baselineP50)} to ${rms(boundP50)} ms. The check sits off the p50 path, so no speculative hit rate can move the p50 by 20 percent.`,
    );
    lines.push("");
    if (!specTrial) {
      lines.push(
        "- No speculative fresh run file was found (`data/replays/CHRG-117shrg52248-powell-fresh-spec.json`).",
      );
    } else {
      const bm = specBaseline.metrics;
      const tm = specTrial.metrics;
      const p50Drop =
        bm.p50MsToCard != null && tm.p50MsToCard != null && bm.p50MsToCard > 0
          ? 1 - tm.p50MsToCard / bm.p50MsToCard
          : null;
      const costRise =
        bm.totalCost != null && tm.totalCost != null && bm.totalCost > 0
          ? tm.totalCost / bm.totalCost - 1
          : null;
      const spec = tm.speculativeChecks as
        | {
            eventsWithSpeculation: number;
            started: number;
            used: number;
            discarded: number;
            discardedAttempts: number;
            discardedCostAll: number;
          }
        | undefined;
      lines.push(
        `One fresh Nov 30 run with speculation on (\`--speculate\`, written to \`data/replays/CHRG-117shrg52248-powell-fresh-spec.json\`), against the 005c fresh run 1:`,
      );
      lines.push("");
      lines.push("| Measure | 005c fresh run 1 | Speculative fresh run |");
      lines.push("|---|---|---|");
      lines.push(`| p50 ms to card | ${rms(bm.p50MsToCard)} | ${rms(tm.p50MsToCard)} |`);
      lines.push(`| p95 ms to card | ${rms(bm.p95MsToCard)} | ${rms(tm.p95MsToCard)} |`);
      lines.push(`| Sum of \`usage.cost\` | ${bm.totalCost ?? "null"} | ${tm.totalCost ?? "null"} |`);
      lines.push(`| Calls | ${bm.tokens.calls} | ${tm.tokens.calls} |`);
      lines.push(
        `| Position changed cards | ${bm.cardsByLabel["Position changed"] ?? 0} | ${tm.cardsByLabel["Position changed"] ?? 0} |`,
      );
      lines.push(
        `| Cards (all labels) | ${bm.cardsTotal} | ${tm.cardsTotal} |`,
      );
      if (spec) {
        lines.push(
          `| Speculative checks started / used / discarded | 0 / 0 / 0 | ${spec.started} / ${spec.used} / ${spec.discarded} |`,
        );
      }
      lines.push("");
      lines.push(
        `p50 ms to card: ${p50Drop === null ? "null" : `${p50Drop >= 0 ? "drop" : "rise"} of ${Math.abs(p50Drop * 100).toFixed(1)}%`} (rule: drop of at least 20%); total cost: ${costRise === null ? "null" : `${costRise >= 0 ? "rise" : "drop"} of ${Math.abs(costRise * 100).toFixed(1)}%`} (rule: rise of at most 35%); extra calls: ${tm.tokens.calls - bm.tokens.calls}${spec ? ` (${spec.discarded} discarded speculative checks, cost ${spec.discardedCostAll.toFixed(6)})` : ""}.`,
      );
      lines.push("");
      const adopted =
        p50Drop !== null && p50Drop >= 0.2 && costRise !== null && costRise <= 0.35;
      lines.push(
        adopted
          ? "Adopted as the default: the p50 dropped by at least 20 percent and total cost rose by at most 35 percent. A `--no-speculate` flag keeps the sequential path available."
          : `Not adopted as the default: ${[
              p50Drop !== null && p50Drop >= 0.2
                ? null
                : `p50 did not drop by 20 percent (${p50Drop === null ? "null" : `${p50Drop >= 0 ? "drop" : "rise"} of ${Math.abs(p50Drop * 100).toFixed(1)}%`})`,
              costRise !== null && costRise <= 0.35
                ? null
                : `total cost rose by more than 35 percent (${costRise === null ? "null" : `${costRise >= 0 ? "rise" : "drop"} of ${Math.abs(costRise * 100).toFixed(1)}%`})`,
            ].filter((x): x is string => x !== null).join("; ")}. The sequential path stays the default (\`SPECULATE_DEFAULT = ${SPECULATE_DEFAULT}\`); \`--speculate\` opts in and \`--no-speculate\` opts out.`,
      );
    }
  }
  lines.push("");
  lines.push(
    "Labels cannot change under speculation by construction: the speculative check on the judge's pick uses a request body byte-identical to the sequential path's (proven by a unit test that runs both paths on fixed fake model outputs, `pipeline/test/speculate.test.ts`), a miss runs the sequential check after the judge, and a judge result with no primaryChangedId runs no check on either path. Discarded speculative checks are still counted in the run's calls and cost.",
  );
  lines.push("");
  lines.push("## Streaming probe");
  lines.push("");
  if (!probeStream) {
    lines.push("- No probe-stream.json was found.");
  } else {
    const ps = probeStream.summary;
    lines.push(
      `Generated: ${probeStream.generatedAt ?? "not recorded"}. Model requested: \`${probeStream.modelRequested ?? "auto"}\`. Source replay: \`${probeStream.sourceReplay ?? "not recorded"}\`. ${probeStream.selection ?? ""}`,
    );
    lines.push("");
    lines.push("| Kind | Sentence | Status | Final chunk usage | Usage cost | stream_options | Served model | TTFT ms | Total ms | Parsed | Shape ok |");
    lines.push("|---|---|---|---|---|---|---|---|---|---|---|");
    for (const r of probeStream.requests) {
      lines.push(
        `| ${mdCell(r.kind)} | ${mdCell(r.sentenceId)} | ${r.status} | ${r.usageInFinalChunk ? "yes" : "no"} | ${r.usageIncludesCost ? "yes" : "no"} | ${r.streamOptionsUsed ? "include_usage" : "no"} | ${mdCell(r.modelServed ?? "null")} | ${r.ttftMs ?? "null"} | ${r.totalMs} | ${r.parsed ? "yes" : "no"} | ${r.shapeOk ? "yes" : "no"} |`,
      );
    }
    for (const r of probeStream.requests) {
      if (r.status !== 200) {
        lines.push("");
        lines.push(`- Error for ${r.kind} ${r.sentenceId}: HTTP ${r.status} ${mdCell(r.error ?? "")}`);
      }
    }
    lines.push("");
    lines.push(
      `Summary: completed ${ps.completed} of ${ps.requested}; usage cap reached: ${probeStream.usageCapReached ? "yes" : "no"}; all HTTP 200: ${ps.all200 ? "yes" : "no"}; every request carried usage with cost: ${ps.allUsageWithCost ? "yes" : "no"}; every request carried the served model: ${ps.allModelServed ? "yes" : "no"}; every content parsed as the same JSON shape: ${ps.allParsed ? "yes" : "no"}.`,
    );
    lines.push("");
    lines.push(
      ps.adoptStreaming
        ? "Streaming adopted for every `chat` call: all 8 requests returned 200, every one carried `usage` with `cost` and the served model, and every content parsed. `ttftMs` is now recorded on every uncached call."
        : `Streaming not adopted; non-streaming stays in place and \`ttftMs\` stays null. Failed condition(s): ${ps.failedConditions.join("; ") || "not recorded"}.`,
    );
    if (probeStream.notRunNote) {
      lines.push("");
      lines.push(`- ${probeStream.notRunNote}`);
    }
  }
  lines.push("");
  lines.push("## Cost in the metrics");
  lines.push("");
  const freshClock = freshReplay?.timeline?.clock ?? "simulated-150wpm";
  lines.push(
    `\`totalCost\` is the sum of \`usage.cost\` over the run's calls, \`costPerHearingHour\` divides it by the replay timeline duration (${freshClock === "video-length" ? "the real hearing video length, clock \"video-length\"" : "the simulated 150 words per minute clock, \"simulated-150wpm\""}), and \`costPerCard\` divides it by the number of cards. Each is null if any call in the run had no \`usage.cost\`.`,
  );
  lines.push("");
  lines.push(`- totalCost: ${reportTotalCost ?? "null"}`);
  lines.push(`- costPerHearingHour: ${reportCostPerHour ?? "null"}`);
  lines.push(`- costPerCard: ${reportCostPerCard ?? "null"}`);
  if (freshReplay?.timeline) {
    lines.push(
      `- Timeline: clock ${freshReplay.timeline.clock ?? "simulated-150wpm"}, duration ${freshReplay.timeline.durationSeconds} s, scale factor ${freshReplay.timeline.scaleFactor ?? 1}, source: ${freshReplay.timeline.source ?? "not recorded"}`,
    );
  }
  lines.push("");
  lines.push(
    `- Replay usageSavings before: ${freshMetrics?.usageSavings?.before?.totalCostUsd ?? "null"}, after: ${freshMetrics?.usageSavings?.after?.totalCostUsd ?? "null"}, delta: ${freshMetrics?.usageSavings?.delta ?? "null"} (the before and after totals did not move within one run).`,
  );
  lines.push("");
  lines.push("## Account savings freshness");
  lines.push("");
  if (!savingsSnapshot) {
    lines.push("- No savings.json was found.");
  } else {
    const readAt = savingsSnapshot.queriedAt ?? savingsSnapshot.generatedAt ?? "not recorded";
    lines.push(`- Figure read at: ${readAt}`);
    if (savingsSnapshot.range) {
      lines.push(`- Range: ${savingsSnapshot.range.start} to ${savingsSnapshot.range.end}`);
    }
    lines.push(
      `- Actual total cost: ${savingsSnapshot.totalCostUsd ?? savingsSnapshot.total?.actualTotalCost?.usd ?? "null"}`,
    );
    const unchangedSince =
      savingsSnapshot.unchangedSince ??
      (savingsSnapshot.unchangedSincePrevious === true
        ? savingsSnapshot.previousQueriedAt ??
          savingsSnapshot.queriedAt ??
          savingsSnapshot.generatedAt ??
          null
        : null);
    if (unchangedSince) {
      lines.push(
        `- The figure is unchanged since ${unchangedSince}; the Usage Savings API can lag.`,
      );
    } else if (savingsSnapshot.previousQueriedAt) {
      lines.push(`- Previous read: ${savingsSnapshot.previousQueriedAt}`);
    }
  }
  lines.push("");
  lines.push("## Per-session summary (eval replays from cache)");
  lines.push("");
  lines.push(
    "These rows come from the eval replays read from the call cache, not from fresh run 1. The CHRG-117shrg52248 row can therefore differ from fresh run 1 in the Web replay section.",
  );
  lines.push("");
  lines.push("| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Screen failures | Tokens | Calls | Cached calls | usage.cost sum |");
  lines.push("|---|---|---|---|---|---|---|---|---|---|---|");
  for (const s of sessionSummaries) {
    lines.push(
      `| ${s.hearing} | ${s.speaker} | ${s.sentencesScreened} | ${s.escalatedCount} | ${fmtPct(s.escalationRate)} | ${s.cardsTotal} | ${s.screenFailures} | ${s.tokens.totalTokens} | ${s.tokens.calls} | ${s.tokens.cachedCalls ?? 0} | ${s.perCallCostSum ?? "null"} |`,
    );
  }
  lines.push("");
  lines.push("## Judge and check token limits");
  lines.push("");
  if (!tokenLimits) {
    lines.push("- No token-limits.json was found.");
  } else {
    const limitRow = (
      name: string,
      info: {
        requests: number;
        requestsMatched: number;
        requestsMissing: number;
        attempts: number;
        lengthAttempts: number;
        parsedAttempts: number;
        completionTokens: { min: number; p50: number | null; p95: number | null; p98: number | null; max: number };
        candidateLimits: number[];
        chosenFirstAttemptMaxTokens: number;
        freshReplayFinalCompletionTokens: { count: number; p98: number | null; max: number };
      },
    ): string =>
      `- ${name}: ${info.requests} requests rebuilt from the 005 fresh replay; ${info.requestsMatched} matched cached responses in \`data/cache/nexus\` (${info.requestsMissing} had no cached response for the rebuilt body and were skipped, no API calls). ${info.attempts} attempts, ${info.lengthAttempts} ended with \`finishReason\` "length", ${info.parsedAttempts} parsed. Parsed completion tokens: min ${info.completionTokens.min}, p50 ${rms(info.completionTokens.p50)}, p95 ${rms(info.completionTokens.p95)}, p98 ${rms(info.completionTokens.p98)}, max ${info.completionTokens.max}. Chosen first-attempt maxTokens: ${info.chosenFirstAttemptMaxTokens} (smallest of ${info.candidateLimits.join(", ")} at least p98). The fresh replay's own final parsed completion tokens across ${info.freshReplayFinalCompletionTokens.count} calls have p98 ${rms(info.freshReplayFinalCompletionTokens.p98)} and max ${info.freshReplayFinalCompletionTokens.max}, which selects the same limit. The retry ladder after the first attempt is unchanged.`;
    lines.push(limitRow("Judge", tokenLimits.judge));
    lines.push(limitRow("Check", tokenLimits.check));
    lines.push("");
    lines.push(
      "The fresh replay responses themselves were not in the cache, so requests were rebuilt from the replay events and matched by exact request body hash against the cached responses from the eval runs; the missing bodies are the events whose cached screen or judge response differed from the fresh replay response.",
    );
  }
  lines.push("");
  lines.push("## Probe: reasoning_effort low and medium on judge requests");
  lines.push("");
  if (!probeEffort) {
    lines.push("- No probe-effort.json was found.");
  } else {
    const ps = probeEffort.summary;
    lines.push(
      `Generated: ${probeEffort.generatedAt ?? "not recorded"}. Model requested: \`${probeEffort.modelRequested ?? "auto"}\`. Judge maxTokens: ${probeEffort.judgeMaxTokens ?? "not recorded"}. ${probeEffort.selection ?? ""}`,
    );
    if (probeEffort.mediumNote) {
      lines.push("");
      lines.push(probeEffort.mediumNote);
    }
    lines.push("");
    lines.push("| Sentence | Card label | As-is status | Low status | As-is model | Low model | As-is tokens | Low tokens | As-is ms | Low ms | As-is finish | Low finish | As-is empty | Low empty | As-is parsed | Low parsed | primaryChangedId match |");
    lines.push("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
    for (const r of probeEffort.requests) {
      lines.push(
        `| ${mdCell(r.sentenceId)} | ${mdCell(r.cardLabel)} | ${r.asIs.status} | ${r.low.status} | ${mdCell(r.asIs.modelServed ?? "null")} | ${mdCell(r.low.modelServed ?? "null")} | ${r.asIs.completionTokens ?? "null"} | ${r.low.completionTokens ?? "null"} | ${rms(r.asIs.ms)} | ${rms(r.low.ms)} | ${mdCell(r.asIs.finishReason ?? "null")} | ${mdCell(r.low.finishReason ?? "null")} | ${r.asIs.contentEmpty === null ? "null" : r.asIs.contentEmpty ? "yes" : "no"} | ${r.low.contentEmpty === null ? "null" : r.low.contentEmpty ? "yes" : "no"} | ${r.asIs.parsed ? "yes" : "no"} | ${r.low.parsed ? "yes" : "no"} | ${r.primaryChangedIdMatches ? "yes" : "no"} |`,
      );
    }
    for (const r of probeEffort.requests) {
      if (r.asIs.status !== 200) {
        lines.push("");
        lines.push(`- As-is error for ${r.sentenceId}: HTTP ${r.asIs.status} ${mdCell(r.asIs.error ?? "")}`);
      }
      if (r.low.status !== 200) {
        lines.push("");
        lines.push(`- Low error for ${r.sentenceId}: HTTP ${r.low.status} ${mdCell(r.low.error ?? "")}`);
      }
    }
    lines.push("");
    lines.push(
      `Summary: completed ${ps.completed} of ${ps.requested}; usage cap reached: ${ps.usageCapReached ? "yes" : "no"}; low all HTTP 200: ${ps.lowAll200 ? "yes" : "no"}; low all parsed: ${ps.lowAllParsed ? "yes" : "no"}; as-is all parsed: ${ps.asIsAllParsed ? "yes" : "no"}; median completion tokens as-is ${rms(ps.asIsMedianCompletionTokens)}, low ${rms(ps.lowMedianCompletionTokens)}, drop ${ps.completionTokensDropFraction === null ? "null" : `${(ps.completionTokensDropFraction * 100).toFixed(1)}%`}; primaryChangedId matched ${ps.primaryChangedIdMatches} of ${ps.total}.`,
    );
    lines.push("");
    lines.push(
      ps.adoptReasoningEffortLow
        ? "Adopted `reasoning_effort: \"low\"` for the judge and the check: every low request returned 200, all 16 low responses parsed, the median completion tokens fell by at least 30%, and primaryChangedId matched in at least 14 of 16."
        : `Not adopted for the judge and the check: ${[
            ps.completed === 16 ? null : `only ${ps.completed} of 16 requests completed`,
            ps.lowAll200 ? null : "not every low request returned 200",
            ps.lowAllParsed ? null : "not all 16 low responses parsed",
            ps.completionTokensDropFraction !== null && ps.completionTokensDropFraction >= 0.3 ? null : "median completion tokens fell by less than 30%",
            ps.primaryChangedIdMatches >= 14 ? null : `primaryChangedId matched in only ${ps.primaryChangedIdMatches} of 16`,
          ].filter((x): x is string => x !== null).join("; ")}.`,
    );
    const mediumRows = probeEffort.requests.filter((r) => r.medium !== undefined);
    if (mediumRows.length > 0) {
      lines.push("");
      lines.push(
        "Default-effort (as-is) versus `reasoning_effort: \"medium\"` on the same 16 judge request bodies, with only that field changed. The stored default-effort and low results are the ones recorded by the earlier probe; the medium requests were sent streamed so TTFT could be recorded.",
      );
      lines.push("");
      lines.push(
        "| Sentence | Card label | Default status | Medium status | Default model | Medium model | Default tokens | Medium tokens | Default ms | Medium ms | Medium TTFT ms | Default finish | Medium finish | Default parsed | Medium parsed | primaryChangedId match |",
      );
      lines.push("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
      for (const r of mediumRows) {
        const m = r.medium!;
        lines.push(
          `| ${mdCell(r.sentenceId)} | ${mdCell(r.cardLabel)} | ${r.asIs.status} | ${m.status} | ${mdCell(r.asIs.modelServed ?? "null")} | ${mdCell(m.modelServed ?? "null")} | ${r.asIs.completionTokens ?? "null"} | ${m.completionTokens ?? "null"} | ${rms(r.asIs.ms)} | ${rms(m.ms)} | ${rms(m.ttftMs ?? null)} | ${mdCell(r.asIs.finishReason ?? "null")} | ${mdCell(m.finishReason ?? "null")} | ${r.asIs.parsed ? "yes" : "no"} | ${m.parsed ? "yes" : "no"} | ${r.mediumPrimaryChangedIdMatches ? "yes" : "no"} |`,
        );
      }
      for (const r of mediumRows) {
        if (r.medium!.status !== 200) {
          lines.push("");
          lines.push(`- Medium error for ${r.sentenceId}: HTTP ${r.medium!.status} ${mdCell(r.medium!.error ?? "")}`);
        }
      }
      lines.push("");
      lines.push(
        `Medium summary: all HTTP 200: ${ps.mediumAll200 ? "yes" : "no"}; all parsed: ${ps.mediumAllParsed ? "yes" : "no"}; any cut at the token limit (\`finishReason\` "length"): ${ps.mediumAnyCutAtTokenLimit ? "yes" : "no"}; median completion tokens default ${rms(ps.asIsMedianCompletionTokens)}, medium ${rms(ps.mediumMedianCompletionTokens ?? null)}; median ms default ${rms(ps.asIsMedianMs ?? null)}, medium ${rms(ps.mediumMedianMs ?? null)}; medium TTFT p50 ${rms(ps.mediumTtftP50 ?? null)} ms; primaryChangedId matched ${ps.mediumPrimaryChangedIdMatches ?? "null"} of ${ps.total}.`,
      );
      lines.push("");
      lines.push(
        `Rule: ${ps.mediumAdoptionRule ?? "adopt reasoning_effort medium for the judge only if at least 14 of 16 medium primaryChangedId values match the default-effort result, no medium request is cut at the token limit, and median completion tokens and median ms are both lower than the default."}`,
      );
      lines.push("");
      lines.push(
        ps.adoptReasoningEffortMedium
          ? 'Adopted `reasoning_effort: "medium"` for the judge only (the screen and the check keep the account default): at least 14 of 16 primaryChangedId values matched the default-effort result, no medium request was cut at the token limit, and median completion tokens and median ms were both lower than the default.'
          : `Not adopted for the judge: ${[
              ps.completed === 16 ? null : `only ${ps.completed} of 16 requests completed`,
              ps.mediumAll200 ? null : "not every medium request returned 200",
              ps.mediumAllParsed ? null : "not all 16 medium responses parsed",
              ps.mediumAnyCutAtTokenLimit ? "at least one medium request was cut at the token limit" : null,
              (ps.mediumPrimaryChangedIdMatches ?? 0) >= 14 ? null : `primaryChangedId matched in only ${ps.mediumPrimaryChangedIdMatches ?? "null"} of 16`,
              ps.mediumMedianCompletionTokens !== null && ps.mediumMedianCompletionTokens !== undefined && ps.mediumMedianCompletionTokens < (ps.asIsMedianCompletionTokens ?? 0) ? null : "median completion tokens were not lower than the default",
              ps.mediumMedianMs !== null && ps.mediumMedianMs !== undefined && ps.mediumMedianMs < (ps.asIsMedianMs ?? 0) ? null : "median ms was not lower than the default",
            ].filter((x): x is string => x !== null).join("; ")}. The judge keeps the account default; the screen and the check never set reasoning_effort.`,
      );
    }
  }
  lines.push("");
  lines.push("## Web replay (uncached run)");
  lines.push("");
  // The previous fresh run for the card diff below: the fresh run made in
  // task 005c and shown through task 005e, preserved in its own file. The
  // current fresh run is the task 006b run in CHRG-117shrg52248-powell-fresh.json.
  const previousFreshFile = loadReplayFile(PREVIOUS_FRESH_RUN_FILE);
  if (!freshFile) {
    lines.push("- No fresh replay file was found.");
  } else {
    const fm = freshFile.metrics;
    const freshEvents = freshFile.events;
    const freshChanged = freshEvents.filter((e) => e.card && e.card.label === "Position changed");
    const freshClockValue = freshFile.timeline?.clock ?? "simulated-150wpm";
    lines.push(`- Run date: ${freshFile.generatedAt.slice(0, 10)} (generated ${freshFile.generatedAt})`);
    lines.push("- Source file: `data/replays/CHRG-117shrg52248-powell-fresh.json`");
    lines.push(`- Concurrency: ${(freshFile as unknown as { concurrency?: number }).concurrency ?? "not recorded"}`);
    lines.push(
      `- Calls: ${fm.tokens.calls} (cached ${fm.tokens.cachedCalls ?? 0}, uncached ${fm.tokens.uncachedCalls ?? fm.tokens.calls})`,
    );
    lines.push(
      `- Escalation: ${fm.escalatedCount} of ${fm.sentencesScreened} sentences (${fmtPct(fm.escalationRate)})`,
    );
    lines.push(
      `- Timeline: clock ${freshClockValue}, duration ${freshFile.timeline?.durationSeconds ?? fm.simulatedDurationSeconds} s, scale factor ${freshFile.timeline?.scaleFactor ?? 1}`,
    );
    lines.push(
      `- p50 ms to card: ${rms(fm.p50MsToCard)} including queue, ${rms(fm.p50MsToCardWork)} work only, queue excluded`,
    );
    lines.push(
      `- p95 ms to card: ${rms(fm.p95MsToCard)} including queue, ${rms(fm.p95MsToCardWork)} work only, queue excluded`,
    );
    lines.push(
      `- Cards that appeared before the answer ended: ${fm.cardsBeatingAnswer} of ${fm.cardsTimedCount ?? "null"} timed cards (${fmtPct(fm.shareCardsBeatAnswer)}) including queue; ${fm.cardsBeatingAnswerWork ?? "null"} of ${fm.cardsTimedCount ?? "null"} (${fmtPct(fm.shareCardsBeatAnswerWork ?? null)}) work only`,
    );
    lines.push(`- Sum of \`usage.cost\`: ${fm.totalCost ?? "null"}`);
    lines.push(
      `- ${freshClockValue === "video-length" ? "Cost per hour of hearing video" : "Cost per hearing hour"}: ${fm.costPerHearingHour ?? "null"}`,
    );
    lines.push(`- Cost per card: ${fm.costPerCard ?? "null"}`);
    lines.push(
      `- Queue wait: median ${rms(fm.stageMs?.queue?.median)} ms, p95 ${rms(fm.stageMs?.queue?.p95)} ms per event (${fm.anyQueueWait === false ? "8 workers against a semaphore of 8 means no call waited for a slot in this run" : "at least one call waited for a slot in this run"})`,
    );
    lines.push(
      `- Models served: ${Object.entries(fm.modelsServed)
        .map(([m, n]) => `${m} (${n})`)
        .join(", ")}`,
    );
    const demoCardEvent = freshEvents.find(
      (e) =>
        e.card &&
        e.card.label === "Position changed" &&
        e.card.current.text.includes("retire that word") &&
        e.card.prior.text.includes("clearly temporary"),
    );
    lines.push(
      `- Card for "I think it is probably a good time to retire that word" against "So—and we think that those things are clearly temporary." (Jul 15, 2021): ${demoCardEvent ? `present, \`msToCard\` ${rms(demoCardEvent.card!.msToCard)}` : "missing"}`,
    );
    lines.push("");
    lines.push(`### Position changed cards (${freshChanged.length})`);
    lines.push("");
    const reportFollowUp = (e: ReplayEvent): string => {
      const c = e.card!;
      return resolveFollowUp({
        label: c.label,
        prior: {
          text: c.prior.text,
          date: c.prior.date,
          committee: corporaByPackage.get(c.prior.hearing)?.committee ?? null,
        },
        current: {
          text: c.current.text,
          date: c.current.date,
          committee: corporaByPackage.get(c.current.hearing)?.committee ?? null,
        },
        latestConsistentText: c.latestConsistent?.text ?? null,
        // The stored card follow-up is already resolved (a template when the
        // model draft failed the rules), so the rules are re-run on the raw
        // judge draft to report which ones fired.
        modelFollowUp: e.judge?.followUp ?? c.followUp,
      }).followUp;
    };
    for (const e of freshChanged) {
      const c = e.card!;
      lines.push(
        `- Current: "${c.current.text}" (${c.current.hearing}, ${c.current.date}, page ${c.current.page})`,
      );
      lines.push(
        `  Prior: "${c.prior.text}" (${c.prior.hearing}, ${c.prior.date}, page ${c.prior.page})`,
      );
      const checkBits = e.check
        ? `check: earlierKind=${e.check.earlierKind}, currentStatesView=${e.check.currentStatesView}, wordingOnly=${e.check.wordingOnly}, relation=${e.check.relation}`
        : "check: none";
      lines.push(
        `  \`msToCard\`: ${rms(e.msToCard)}; \`msToCardWork\`: ${rms(e.msToCardWork ?? e.msToCard)}; ${checkBits}`,
      );
      lines.push(`  Follow-up: "${reportFollowUp(e)}"`);
    }
    const followUpSwitches: {
      sentenceId: string;
      label: string;
      rules: string[];
    }[] = [];
    const freshCardEvents = freshEvents.filter((e) => e.card !== null);
    for (const e of freshCardEvents) {
      const c = e.card!;
      const outcome = resolveFollowUp({
        label: c.label,
        prior: {
          text: c.prior.text,
          date: c.prior.date,
          committee: corporaByPackage.get(c.prior.hearing)?.committee ?? null,
        },
        current: {
          text: c.current.text,
          date: c.current.date,
          committee: corporaByPackage.get(c.current.hearing)?.committee ?? null,
        },
        latestConsistentText: c.latestConsistent?.text ?? null,
        modelFollowUp: e.judge?.followUp ?? c.followUp,
      });
      if (outcome.followUpSource === "template") {
        followUpSwitches.push({
          sentenceId: e.sentenceId,
          label: c.label,
          rules: outcome.failedRules,
        });
      }
    }
    lines.push("");
    lines.push(
      `### Follow-up check (${followUpSwitches.length} of ${freshCardEvents.length} cards switched to the template)`,
    );
    lines.push("");
    if (followUpSwitches.length === 0) {
      lines.push("- None.");
    } else {
      for (const s of followUpSwitches) {
        lines.push(`- ${s.sentenceId} (${s.label}): ${s.rules.join(", ")}`);
      }
    }
    if (previousFreshFile) {
      const oldChanged = previousFreshFile.events.filter(
        (e) => e.card && e.card.label === "Position changed",
      );
      const oldBySentence = new Map(oldChanged.map((e) => [e.sentenceId, e]));
      const newBySentence = new Map(freshChanged.map((e) => [e.sentenceId, e]));
      const removed = oldChanged.filter((e) => !newBySentence.has(e.sentenceId));
      const added = freshChanged.filter((e) => !oldBySentence.has(e.sentenceId));
      const priorMoved = freshChanged.filter((e) => {
        const oldEvent = oldBySentence.get(e.sentenceId);
        return oldEvent !== undefined && oldEvent.card!.prior.text !== e.card!.prior.text;
      });
      lines.push("");
      lines.push("### Cards that were Position changed in the previous fresh run and are not now");
      lines.push("");
      lines.push(
        `The previous fresh run is ${previousFreshRunSource}. The current fresh run is ${freshRunSource}. A card is matched by sentence id.`,
      );
      lines.push("");
      if (removed.length === 0) {
        lines.push("- None.");
      } else {
        for (const oldEvent of removed) {
          const newEvent = freshEvents.find((e) => e.sentenceId === oldEvent.sentenceId);
          const reasons: string[] = [];
          if (newEvent) {
            if (oldEvent.screen.positional !== newEvent.screen.positional) {
              reasons.push(
                `\`screen.positional\` changed from ${oldEvent.screen.positional} to ${newEvent.screen.positional}, so the sentence was ${newEvent.screen.positional ? "escalated" : "not escalated and no check ran"}`,
              );
            }
            const oldJudgeId = oldEvent.judge?.primaryChangedId ?? null;
            const newJudgeId = newEvent.judge?.primaryChangedId ?? null;
            if (oldJudgeId !== newJudgeId) {
              reasons.push(
                newJudgeId
                  ? `\`judge.primaryChangedId\` changed from ${oldJudgeId} to ${newJudgeId} (a different earlier sentence)`
                  : `\`judge.primaryChangedId\` changed from ${oldJudgeId} to null`,
              );
            }
            if (oldEvent.check && newEvent.check) {
              const diffs: string[] = [];
              for (const field of ["earlierKind", "currentStatesView", "wordingOnly", "relation"] as const) {
                if (oldEvent.check[field] !== newEvent.check[field]) {
                  diffs.push(`\`check.${field}\` ${oldEvent.check[field]} to ${newEvent.check[field]}`);
                }
              }
              if (diffs.length > 0) reasons.push(diffs.join(", "));
            } else if (oldEvent.check && !newEvent.check) {
              reasons.push("the check did not run in this fresh run");
            }
            if (reasons.length === 0) {
              reasons.push(`the new card label is ${newEvent.card?.label ?? "no card"}`);
            }
            reasons.push(`New outcome: ${newEvent.outcome}${newEvent.card ? ` (${newEvent.card.label})` : ""}.`);
          } else {
            reasons.push("the sentence is not in this fresh replay.");
          }
          lines.push(
            `- Current: "${oldEvent.card!.current.text}" (${oldEvent.card!.current.hearing}, ${oldEvent.card!.current.date}, page ${oldEvent.card!.current.page})`,
          );
          lines.push(
            `  Old prior: "${oldEvent.card!.prior.text}" (${oldEvent.card!.prior.hearing}, ${oldEvent.card!.prior.date}, page ${oldEvent.card!.prior.page})`,
          );
          lines.push(`  Removed by: ${reasons.join("; ")}`);
        }
      }
      lines.push("");
      lines.push("New Position changed cards in this fresh run that were not Position changed cards in the previous fresh run:");
      lines.push("");
      if (added.length === 0) {
        lines.push("- None.");
      } else {
        for (const e of added) {
          lines.push(
            `- Current: "${e.card!.current.text}" (${e.card!.current.hearing}, ${e.card!.current.date}, page ${e.card!.current.page})`,
          );
          lines.push(
            `  Prior: "${e.card!.prior.text}" (${e.card!.prior.hearing}, ${e.card!.prior.date}, page ${e.card!.prior.page})`,
          );
        }
      }
      lines.push("");
      lines.push("Position changed in both fresh runs but against a different prior:");
      lines.push("");
      if (priorMoved.length === 0) {
        lines.push("- None.");
      } else {
        for (const e of priorMoved) {
          const oldEvent = oldBySentence.get(e.sentenceId)!;
          lines.push(
            `- ${e.sentenceId}: old prior "${oldEvent.card!.prior.text}" (${oldEvent.card!.prior.sentenceId ?? "no id"}) to new prior "${e.card!.prior.text}" (${e.card!.prior.sentenceId ?? "no id"})`,
          );
        }
      }
    }
  }
  lines.push("");
  // Run-to-run spread across the three fresh runs.
  lines.push("## Run-to-run spread (three fresh runs, Nov 30, 2021)");
  lines.push("");
  const presentRuns = runSummaries.filter((r) => r.metrics !== null);
  if (presentRuns.length === 0) {
    lines.push("- No fresh run files were found.");
  } else {
    if (presentRuns.length < 3) {
      lines.push(
        `- Only ${presentRuns.length} of 3 fresh run files were found: ${presentRuns.map((r) => r.label).join(", ")}.`,
      );
      lines.push("");
    }
    const cell = (v: number | string | null | undefined): string =>
      v === null || v === undefined ? "null" : String(v);
    const runCell = (fn: (m: NonNullable<(typeof runSummaries)[number]["metrics"]>) => string): string[] =>
      runSummaries.map((r) => (r.metrics ? fn(r.metrics) : "not run"));
    const spreadCell = (st: { min: number | null; max: number | null; median: number | null }): [string, string, string] => [
      cell(st.min),
      cell(st.max),
      cell(st.median),
    ];
    const modelsStrings = runSummaries.map((r) =>
      r.metrics
        ? Object.entries(r.metrics.modelsServed)
            .map(([m, n]) => `${m} (${n})`)
            .join(", ")
        : "not run",
    );
    lines.push(
      "| Metric | Run 1 | Run 2 | Run 3 | Min | Max | Median |",
    );
    lines.push("|---|---|---|---|---|---|---|");
    const row = (
      label: string,
      values: string[],
      st: { min: number | null; max: number | null; median: number | null },
    ): void => {
      const [mn, mx, md] = spreadCell(st);
      lines.push(`| ${label} | ${values.join(" | ")} | ${mn} | ${mx} | ${md} |`);
    };
    row(
      "Sentences sent to the judge (escalated)",
      runCell((m) => `${m.sentencesSentToJudge} (${m.judgeResults} returned a judge result)`),
      spreadStats.sentencesSentToJudge,
    );
    row("Cards", runCell((m) => String(m.cards)), spreadStats.cards);
    row(
      "Position changed cards",
      runCell((m) => String(m.positionChangedCards)),
      spreadStats.positionChangedCards,
    );
    row("p50 ms to card", runCell((m) => cell(m.p50MsToCard)), spreadStats.p50MsToCard);
    row("p95 ms to card", runCell((m) => cell(m.p95MsToCard)), spreadStats.p95MsToCard);
    row(
      "Cards before the answer ended (count; of cards timed)",
      runCell((m) => `${m.cardsBeatingAnswer} of ${m.cardsTimedCount}`),
      spreadStats.cardsBeatingAnswer,
    );
    row("Calls", runCell((m) => String(m.calls)), spreadStats.calls);
    row(
      "Sum of `usage.cost`",
      runCell((m) => cell(m.usageCostSum)),
      spreadStats.usageCostSum,
    );
    lines.push(
      `| Models served | ${modelsStrings.join(" | ")} | n/a | n/a | n/a |`,
    );
    lines.push("");
    // Each Position changed card across the three runs.
    const cardMap = new Map<
      string,
      { card: Card; runs: Set<number>; firstOrder: number }
    >();
    let order = 0;
    freshRunFiles.forEach((rf, idx) => {
      if (!rf.file) return;
      for (const e of rf.file.events) {
        if (!e.card || e.card.label !== "Position changed") continue;
        const key = cardKey(e.card);
        const existing = cardMap.get(key);
        if (existing) {
          existing.runs.add(idx + 1);
        } else {
          cardMap.set(key, { card: e.card, runs: new Set([idx + 1]), firstOrder: order++ });
        }
      }
    });
    const totalRuns = presentRuns.length;
    const sortedCards = [...cardMap.values()].sort(
      (a, b) => b.runs.size - a.runs.size || a.firstOrder - b.firstOrder,
    );
    lines.push("### Position changed cards across the three runs");
    lines.push("");
    if (sortedCards.length === 0) {
      lines.push("- No Position changed cards in any run.");
    } else {
      for (const item of sortedCards) {
        const c = item.card;
        const runList = [...item.runs].sort((a, b) => a - b).join(", ");
        lines.push(
          `- Current: "${c.current.text}" (${c.current.hearing}, ${c.current.date}, page ${c.current.page})`,
        );
        lines.push(
          `  Prior: "${c.prior.text}" (${c.prior.hearing}, ${c.prior.date}, page ${c.prior.page})`,
        );
        lines.push(`  Produced by ${item.runs.size} of ${totalRuns} runs (run ${runList})`);
      }
    }
  }
  lines.push("");

  // Screen vs no-screen comparison, run 1 against the new no-screen run.
  lines.push("## Screen vs every sentence to the judge (Nov 30, 2021)");
  lines.push("");
  if (!freshFile || !noscreenFile) {
    lines.push(
      `- Comparison not available: ${!freshFile ? "fresh run 1 file is missing" : "no-screen fresh file is missing"}.`,
    );
  } else {
    const fsM = runMetricsOf(freshFile);
    const nsM = runMetricsOf(noscreenFile);
    const fmtCached = (f: ReplayFile): string =>
      `${f.metrics.tokens.calls} (${f.metrics.tokens.cachedCalls ?? 0} cached)`;
    const costOf = (f: ReplayFile): number | null =>
      f.metrics.totalCost ?? f.metrics.perCallCostSum ?? null;
    const fmtModels = (f: ReplayFile): string =>
      Object.entries(f.metrics.modelsServed)
        .map(([m, n]) => `${m} (${n})`)
        .join(", ");
    lines.push(
      `Comparison of the screened fresh run 1 (\`data/replays/CHRG-117shrg52248-powell-fresh.json\`) against the no-screen fresh run (\`data/replays/CHRG-117shrg52248-powell-noscreen-fresh.json\`), both for CHRG-117shrg52248 (powell, Nov 30, 2021). The no-screen run completed ${noscreenFile.events.length} sentences${noscreenFile.metrics.screenFailures ? ` with ${noscreenFile.metrics.screenFailures} screen failures` : " with no HTTP 402"}. The earlier comparison (Dec 17, before task 005) found the no-screen run cost 1.20x the screened run; this one replaces it.`,
    );
    lines.push("");
    lines.push("| Metric | Screened run | No-screen run |");
    lines.push("|---|---|---|");
    lines.push(
      `| Run date | ${freshFile.generatedAt.slice(0, 10)} (generated ${freshFile.generatedAt}) | ${noscreenFile.generatedAt.slice(0, 10)} (generated ${noscreenFile.generatedAt}) |`,
    );
    lines.push(`| Calls | ${fmtCached(freshFile)} | ${fmtCached(noscreenFile)} |`);
    lines.push(
      `| Prompt tokens | ${freshFile.metrics.tokens.promptTokens} | ${noscreenFile.metrics.tokens.promptTokens} |`,
    );
    lines.push(
      `| Completion tokens | ${freshFile.metrics.tokens.completionTokens} | ${noscreenFile.metrics.tokens.completionTokens} |`,
    );
    lines.push(
      `| Total tokens | ${freshFile.metrics.tokens.totalTokens} | ${noscreenFile.metrics.tokens.totalTokens} |`,
    );
    lines.push(
      `| Sum of \`usage.cost\` | ${costOf(freshFile) ?? "null"} | ${costOf(noscreenFile) ?? "null"} |`,
    );
    lines.push(
      `| Sentences sent to the judge (escalated) | ${fsM.sentencesSentToJudge} (${fsM.judgeResults} returned a judge result) | ${nsM.sentencesSentToJudge} (${nsM.judgeResults} returned a judge result) |`,
    );
    lines.push(
      `| p50 ms to card | ${rms(freshFile.metrics.p50MsToCard)} | ${rms(noscreenFile.metrics.p50MsToCard)} |`,
    );
    lines.push(
      `| p95 ms to card | ${rms(freshFile.metrics.p95MsToCard)} | ${rms(noscreenFile.metrics.p95MsToCard)} |`,
    );
    lines.push(
      `| Cards that appeared before the answer ended out of cards timed | ${freshFile.metrics.cardsBeatingAnswer} of ${freshFile.metrics.cardsTimedCount ?? fsM.cards} | ${noscreenFile.metrics.cardsBeatingAnswer} of ${noscreenFile.metrics.cardsTimedCount ?? nsM.cards} |`,
    );
    lines.push(
      `| Cards by label | Consistent with the record: ${freshFile.metrics.cardsByLabel["Consistent with the record"] ?? 0}; Position changed: ${fsM.positionChangedCards} | Consistent with the record: ${noscreenFile.metrics.cardsByLabel["Consistent with the record"] ?? 0}; Position changed: ${nsM.positionChangedCards} |`,
    );
    lines.push(`| Models served with counts | ${fmtModels(freshFile)} | ${fmtModels(noscreenFile)} |`);
    lines.push("");
    const ratio = (a: number | null, b: number | null): string => {
      if (a === null || b === null || b === 0) return "null";
      return `${(a / b).toFixed(3)} (${a}/${b})`;
    };
    lines.push(
      `Ratio of no-screen to screened: calls ${ratio(noscreenFile.metrics.tokens.calls, freshFile.metrics.tokens.calls)}, total tokens ${ratio(noscreenFile.metrics.tokens.totalTokens, freshFile.metrics.tokens.totalTokens)}, \`usage.cost\` ${ratio(costOf(noscreenFile), costOf(freshFile))}.`,
    );
    lines.push("");
    const topicCount =
      (freshFile as unknown as { topics?: { canonical?: string[] } }).topics?.canonical?.length ??
      (noscreenFile as unknown as { topics?: { canonical?: string[] } }).topics?.canonical?.length ??
      null;
    lines.push(
      `The no-screen run used the full canonical topic list (${topicCount ?? "not recorded"} topics) for retrieval because there is no screen to supply topics.`,
    );
    lines.push("");
    lines.push("### Position changed cards in only one of the two runs");
    lines.push("");
    const changedOf = (f: ReplayFile): ReplayEvent[] =>
      f.events.filter((e) => e.card && e.card.label === "Position changed");
    const changedS = changedOf(freshFile);
    const changedN = changedOf(noscreenFile);
    const keyOfCard = (e: ReplayEvent): string => cardKey(e.card!);
    const mapS = new Map(changedS.map((e) => [keyOfCard(e), e]));
    const mapN = new Map(changedN.map((e) => [keyOfCard(e), e]));
    const onlyS = changedS.filter((e) => !mapN.has(keyOfCard(e)));
    const onlyN = changedN.filter((e) => !mapS.has(keyOfCard(e)));
    const demoCardS = changedS.find(
      (e) =>
        e.card!.current.text.includes("retire that word") &&
        e.card!.prior.text.includes("clearly temporary"),
    );
    const demoCardN = changedN.find(
      (e) =>
        e.card!.current.text.includes("retire that word") &&
        e.card!.prior.text.includes("clearly temporary"),
    );
    if (demoCardS && !demoCardN) {
      const nsEvent = noscreenFile.events.find((e) => e.sentenceId === demoCardS.sentenceId);
      const judgeNote = nsEvent
        ? nsEvent.judge
          ? ` In the no-screen run that sentence was sent to the judge, which returned ${nsEvent.judge.primaryChangedId ? `a different primary changed id (${nsEvent.judge.primaryChangedId})` : "no primary changed id"}.`
          : ""
        : "";
      lines.push(
        `The card for "${demoCardS.card!.current.text}" against "${demoCardS.card!.prior.text}" does not appear in the no-screen run (\`msToCard\` null); in the screened run it is present with \`msToCard\` ${rms(demoCardS.msToCard)}.${judgeNote}`,
      );
    } else if (demoCardN && !demoCardS) {
      lines.push(
        `The card for "${demoCardN.card!.current.text}" against "${demoCardN.card!.prior.text}" appears in the no-screen run (\`msToCard\` ${rms(demoCardN.msToCard)}) but not in the screened run.`,
      );
    } else if (demoCardS && demoCardN) {
      lines.push(
        `The card for "${demoCardS.card!.current.text}" against "${demoCardS.card!.prior.text}" appears in both runs.`,
      );
    }
    lines.push("");
    const writeChangedList = (title: string, list: ReplayEvent[]): void => {
      lines.push(`${title} (${list.length} cards):`);
      lines.push("");
      if (list.length === 0) {
        lines.push("- None.");
      } else {
        for (const e of list) {
          const c = e.card!;
          lines.push(
            `- Current: "${c.current.text}" (${e.sentenceId})`,
          );
          lines.push(`  Prior: "${c.prior.text}"`);
        }
      }
      lines.push("");
    };
    writeChangedList("Only in the screened run", onlyS);
    writeChangedList("Only in the no-screen run", onlyN);
    const currentTextS = new Map(changedS.map((e) => [e.card!.current.text, e]));
    const currentTextN = new Map(changedN.map((e) => [e.card!.current.text, e]));
    const diffPrior: string[] = [];
    for (const [text, es] of currentTextS) {
      const en = currentTextN.get(text);
      if (en && en.card!.prior.text !== es.card!.prior.text) {
        diffPrior.push(`${es.sentenceId}`);
      }
    }
    if (diffPrior.length > 0) {
      lines.push(
        `${diffPrior.join(", ")} ${diffPrior.length === 1 ? "appears" : "appear"} in both runs but against different prior quotes, so the cards are each listed as appearing in only one run.`,
      );
      lines.push("");
    }
  }
  writeFileSync(resolve(evalsDir, "report.md"), lines.join("\n"));

  console.log(
    `[eval] catch rate ${results.catchRate.caught}/${results.catchRate.total}; synthetic ${results.synthetic.correct}/${results.synthetic.total}; controls ${controlResults.map((c) => `${c.id}=${c.positionChangedCards}`).join(", ")}`,
  );
  console.log(
    `[eval] escalation before=${escalationBefore?.escalatedCount ?? "null"}/${escalationBefore?.sentencesScreened ?? "null"} after=${escalationAfter?.escalatedCount ?? "null"}/${escalationAfter?.sentencesScreened ?? "null"}`,
  );
  console.log(
    `[eval] calls=${calls} cached=${cachedCalls} uncached=${uncachedCalls} tokens=${totalTokens} costSum=${anyCost ? costSum : "null"} models=${JSON.stringify(modelsServed)}`,
  );
  if (capHit) {
    console.log(`[eval] usage cap hit; incomplete: ${incomplete.join("; ")}`);
  }
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
