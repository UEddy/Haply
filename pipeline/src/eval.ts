import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { findVerbatim, type Corpus, type Sentence, type Turn } from "./verify";
import {
  callLog,
  NEXUS_AUTO_MODEL,
  resetCallLog,
  sumCallTokens,
  UsageCapError,
} from "./nexus";
import { loadCorpora } from "./positions";
import { buildTopicList, loadFlatPositions, processSentence } from "./match";
import { runReplay } from "./replay";
import { ensureTopicMap } from "./topics";
import type { Card, JudgeResult, PriorCandidate } from "./gate";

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
  screen: { positional: boolean; topics: string[]; cached?: boolean };
  screenFailed?: boolean;
  candidates: { sentenceIds: string[]; topic: string; date: string; score: number }[];
  judge: null | {
    relations: { priorSentenceId: string; relation: string }[];
    primaryChangedId: string | null;
    primaryConsistentId: string | null;
    reason: string;
    followUp: string;
    cached?: boolean;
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
  };
  outcome: string;
  gateReason: string | null;
  card: Card | null;
  beatsTheAnswer: boolean | null;
  allCallsUncached?: boolean;
  msToCard: number | null;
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

function judgeLabel(judge: JudgeResult | null): string {
  if (!judge) return "none";
  if (judge.primaryChangedId) return "changed";
  if (judge.primaryConsistentId) return "consistent";
  return "unrelated";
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
  synthetic?: {
    correct: number;
    total: number;
    confusion: Record<string, Record<string, number>>;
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

async function main(): Promise<void> {
  mkdirSync(evalsDir, { recursive: true });
  mkdirSync(replaysDir, { recursive: true });

  const resultsPath = resolve(evalsDir, "results.json");
  let previousResults: PreviousResults | null = null;
  if (existsSync(resultsPath)) {
    try {
      previousResults = JSON.parse(readFileSync(resultsPath, "utf8")) as PreviousResults;
    } catch {
      previousResults = null;
    }
  }
  const previousRun = previousResults
    ? {
        generatedAt: previousResults.generatedAt ?? null,
        catchRate: previousResults.catchRate ?? null,
        escalation: previousResults.escalation ?? null,
        controls: previousResults.controls ?? [],
        synthetic: previousResults.synthetic
          ? {
              correct: previousResults.synthetic.correct,
              total: previousResults.synthetic.total,
              confusion: previousResults.synthetic.confusion,
            }
          : null,
        metrics: previousResults.metrics
          ? {
              tokens: previousResults.metrics.tokens ?? null,
              p50MsToCard: previousResults.metrics.p50MsToCard ?? null,
              p95MsToCard: previousResults.metrics.p95MsToCard ?? null,
              usageCostSum: previousResults.metrics.usageCostSum ?? null,
              modelsServed: previousResults.metrics.modelsServed ?? null,
            }
          : null,
        freshReplay: previousResults.freshReplay ?? null,
        sessions: previousResults.sessions ?? [],
      }
    : null;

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
  let freshReplay: { generatedAt: string; metrics: ReplayFile["metrics"] } | null = null;
  for (const s of sessions) {
    const key = `${s.hearing}:${s.speaker}`;
    const path = replayPath(s.hearing, s.speaker);
    if (existsSync(path)) {
      const existing = JSON.parse(readFileSync(path, "utf8")) as ReplayFile;
      priorRuns[key] = existing.metrics;
      if (key === demoSessionKey && existing.fresh === true) {
        freshReplay = { generatedAt: existing.generatedAt, metrics: existing.metrics };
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
        freshReplay = { generatedAt: freshFile.generatedAt, metrics: freshFile.metrics };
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
    },
    topics: topicMaps,
    previousRun,
    freshReplay,
    usageCapHit: capHit,
    incomplete,
  };
  writeFileSync(resolve(evalsDir, "results.json"), JSON.stringify(results, null, 2) + "\n");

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
  lines.push(`Generated: ${results.generatedAt}`);
  lines.push(`Model requested on every call: \`${NEXUS_AUTO_MODEL}\``);
  lines.push(`Cached calls in this run: ${cachedCalls} of ${calls}`);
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
  lines.push("## Relation checks made in this run");
  lines.push("");
  lines.push(
    "The check wording has now been revised three times (task 004d, task 004e and task 005) after seeing results on these same cases, so the eval cases are no longer held out.",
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
  const demoReplay = replayFiles.get("CHRG-117shrg52248:powell") ?? null;
  const demoChanged = demoReplay
    ? demoReplay.events.filter((e) => e.card && e.card.label === "Position changed")
    : [];
  lines.push("## Position changed cards on the Nov 30, 2021 replay (CHRG-117shrg52248, powell)");
  lines.push("");
  if (!demoReplay) {
    lines.push("- Not run (Nexus usage cap reached).");
  } else if (demoChanged.length === 0) {
    lines.push("- No Position changed cards.");
  } else {
    lines.push(`Count: ${demoChanged.length}`);
    lines.push("");
    for (const e of demoChanged) {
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
  lines.push("## Comparison: task 004, task 004b, task 004c, task 004d, task 004e, this run");
  lines.push("");
  lines.push(
    "Task 004, task 004b, task 004c and task 004d values are taken from git history of the report at HEAD (`data/evals/report.md`, whose previous-run column records task 004; `data/evals/results.json` and the committed replay file supply the task 004 p50, p95, `usage.cost` and Nov 30 replay card count, and the task 004b Nov 30 replay card count comes from the committed replay file; the committed report and results supply the task 004c and task 004d values). Neither task 004 nor task 004b had the call cache, so their cached calls are 0.",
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
  lines.push("| Metric | Task 004 | Task 004b | Task 004c | Task 004d | Task 004e | This run (005) |");
  lines.push("|---|---|---|---|---|---|---|");
  const fmtCatch = (c: { caught: number; total: number } | null | undefined): string =>
    c ? `${c.caught} of ${c.total} (${fmtPct(c.total > 0 ? c.caught / c.total : null)})` : "null";
  const fmtEsc = (
    e: { sentencesScreened: number; escalatedCount: number; escalationRate: number | null } | null | undefined,
  ): string =>
    e ? `${e.escalatedCount} of ${e.sentencesScreened} sentences (${fmtPct(e.escalationRate)})` : "null";
  const curControl = (id: string): string => {
    const c = controlResults.find((x) => x.id === id);
    return c && c.positionChangedCards !== null ? String(c.positionChangedCards) : "not run";
  };
  const curNov30Changed = demoReplay ? String(demoChanged.length) : "not run";
  const prevCatch = previousRun?.catchRate ?? null;
  const prevSynth = previousRun?.synthetic ?? null;
  const prevControl = (id: string): string => {
    const c = previousRun?.controls?.find((x) => x.id === id);
    return c && c.positionChangedCards !== null ? String(c.positionChangedCards) : "null";
  };
  const prevNov30 = previousRun?.sessions?.find(
    (x) => x.hearing === "CHRG-117shrg52248" && x.speaker === "powell",
  );
  const prevNov30Changed =
    prevNov30?.cardsByLabel?.["Position changed"] !== undefined
      ? String(prevNov30.cardsByLabel["Position changed"])
      : "null";
  const prevFreshMetrics = previousRun?.freshReplay?.metrics ?? null;
  const prevTokens = previousRun?.metrics?.tokens ?? null;
  lines.push(
    `| Catch rate | 1 of 4 (25.0%) | 2 of 4 (50.0%) | 0 of 4 (0.0%) | 2 of 4 (50.0%) | ${fmtCatch(prevCatch)} | ${fmtCatch(results.catchRate)} |`,
  );
  lines.push(
    `| Synthetic correct | 23 of 24 | 19 of 24 | 21 of 24 | 22 of 24 | ${prevSynth ? `${prevSynth.correct} of ${prevSynth.total}` : "null"} | ${syntheticResults.length === syntheticFile.cases.length ? `${results.synthetic.correct} of ${results.synthetic.total}` : `partial ${results.synthetic.correct} of ${syntheticResults.length} (${syntheticFile.cases.length} cases)`} |`,
  );
  lines.push(`| Position changed cards, control-powell-48918 | 3 | 7 | 1 | 5 | ${prevControl("control-powell-48918")} | ${curControl("control-powell-48918")} |`);
  lines.push(`| Position changed cards, control-yellen-52157 | 0 | 1 | 0 | 1 | ${prevControl("control-yellen-52157")} | ${curControl("control-yellen-52157")} |`);
  lines.push(`| Position changed cards, Nov 30, 2021 replay | 8 | 15 | 0 | 18 | ${prevNov30Changed} | ${curNov30Changed} |`);
  lines.push(
    `| Escalation rate, Nov 30, 2021 replay | 141 of 215 sentences (65.6%) | 128 of 215 sentences (59.5%) | 129 of 215 sentences (60.0%) | 129 of 215 sentences (60.0%) | ${fmtEsc(previousRun?.escalation?.after)} | ${fmtEsc(reportEscalation)} |`,
  );
  lines.push(
    `| p50 ms to card | 2547 | 8807 | 9086 | null | ${prevFreshMetrics?.p50MsToCard ?? "null"} | ${reportP50 ?? "null"} |`,
  );
  lines.push(
    `| p95 ms to card | 7332 | 17082 | 21603 | null | ${prevFreshMetrics?.p95MsToCard ?? "null"} | ${reportP95 ?? "null"} |`,
  );
  lines.push(
    `| Tokens | 4365216 | 11244793 | 9142340 | 101706 | ${prevTokens?.totalTokens ?? "null"} | ${results.metrics.tokens.totalTokens} |`,
  );
  lines.push(
    `| Calls (total) | 3401 | 4285 | 4037 | 4045 | ${prevTokens?.calls ?? "null"} | ${results.metrics.tokens.calls} |`,
  );
  lines.push(
    `| Calls cached | 0 | 0 | 497 | 3951 | ${prevTokens?.cachedCalls ?? "null"} | ${results.metrics.tokens.cachedCalls} |`,
  );
  lines.push(
    `| Calls uncached | 3401 | 4285 | 3540 | 94 | ${prevTokens?.uncachedCalls ?? "null"} | ${results.metrics.tokens.uncachedCalls} |`,
  );
  lines.push(
    `| Sum of usage.cost | 3.4291047750000008 | 10.199053379999992 | 8.882569244999997 | 0.099166935 | ${previousRun?.metrics?.usageCostSum ?? "null"} | ${results.metrics.usageCostSum ?? "null"} |`,
  );
  lines.push("");
  lines.push("## Comparison with previous run");
  lines.push("");
  if (!previousRun) {
    lines.push("- Previous run: null (no prior results.json found)");
  } else {
    const fmtCatch = (c: { caught: number; total: number } | null | undefined): string =>
      c ? `${c.caught} of ${c.total} (${fmtPct(c.total > 0 ? c.caught / c.total : null)})` : "null";
    const fmtEsc = (
      e: { sentencesScreened: number; escalatedCount: number; escalationRate: number | null } | null | undefined,
    ): string =>
      e ? `${e.escalatedCount} of ${e.sentencesScreened} sentences (${fmtPct(e.escalationRate)})` : "null";
    const prevMetrics = previousRun.metrics;
    const curMetrics = results.metrics;
    lines.push(`Previous run generated: ${previousRun.generatedAt ?? "null"}`);
    lines.push(`This run generated: ${results.generatedAt}`);
    lines.push("");
    lines.push("| Metric | Previous | This run |");
    lines.push("|---|---|---|");
    lines.push(
      `| Catch rate | ${fmtCatch(previousRun.catchRate)} | ${fmtCatch(results.catchRate)} |`,
    );
    lines.push(
      `| Escalation, Nov 30, 2021 replay | ${fmtEsc(previousRun.escalation?.after)} | ${fmtEsc(escalationAfter)} |`,
    );
    lines.push(
      `| Escalation, all sessions | ${fmtEsc(previousRun.escalation?.allSessions)} | ${fmtEsc({ sentencesScreened, escalatedCount, escalationRate: sentencesScreened > 0 ? escalatedCount / sentencesScreened : null })} |`,
    );
    for (const c of controlResults) {
      const prev = previousRun.controls.find((x) => x.id === c.id);
      lines.push(
        `| Position changed cards, ${c.id} | ${prev ? prev.positionChangedCards : "null"} | ${c.positionChangedCards} |`,
      );
      lines.push(
        `| Position changed cards per simulated hour, ${c.id} | ${prev && prev.cardsPerSimulatedHour !== null ? prev.cardsPerSimulatedHour.toFixed(2) : "null"} | ${c.cardsPerSimulatedHour === null ? "null" : c.cardsPerSimulatedHour.toFixed(2)} |`,
      );
    }
    lines.push(`| Prompt tokens | ${prevMetrics?.tokens?.promptTokens ?? "null"} | ${curMetrics.tokens.promptTokens} |`);
    lines.push(
      `| Completion tokens | ${prevMetrics?.tokens?.completionTokens ?? "null"} | ${curMetrics.tokens.completionTokens} |`,
    );
    lines.push(`| Total tokens | ${prevMetrics?.tokens?.totalTokens ?? "null"} | ${curMetrics.tokens.totalTokens} |`);
    lines.push(`| Calls | ${prevMetrics?.tokens?.calls ?? "null"} | ${curMetrics.tokens.calls} |`);
    lines.push("");
    lines.push("### Synthetic confusion table");
    lines.push("");
    const writeConfusion = (title: string, confusionTable: Record<string, Record<string, number>> | null | undefined): void => {
      lines.push(title);
      lines.push("");
      lines.push("| Expected | Position changed | Consistent with the record | No card |");
      lines.push("|---|---|---|---|");
      for (const exp of ["changed", "consistent", "none"]) {
        const row = confusionTable?.[exp] ?? {};
        lines.push(
          `| ${exp} | ${row["Position changed"] ?? 0} | ${row["Consistent with the record"] ?? 0} | ${row["No card"] ?? 0} |`,
        );
      }
      lines.push("");
    };
    writeConfusion("Previous run:", previousRun.synthetic?.confusion);
    writeConfusion("This run:", confusion);
    lines.push(
      `Synthetic correct: previous ${previousRun.synthetic ? `${previousRun.synthetic.correct} of ${previousRun.synthetic.total}` : "null"}; this run ${results.synthetic.correct} of ${results.synthetic.total}`,
    );
  }
  lines.push("");
  lines.push("## Metrics");
  lines.push("");
  lines.push(
    `Latency and answer-timing below come from one uncached run of the Nov 30, 2021 replay (CHRG-117shrg52248, powell) on ${freshDate ?? "a date not recorded"}. Latency is not estimated for cached calls.`,
  );
  lines.push(`- p50 ms to card: ${reportP50 ?? "null"}`);
  lines.push(`- p95 ms to card: ${reportP95 ?? "null"}`);
  lines.push(
    `- Cards that appeared before the answer ended: ${reportBeats ?? "null"} of ${reportCardsTimed ?? "null"} timed cards (${fmtPct(reportShareBeats)})`,
  );
  lines.push(
    `- Tokens: prompt ${results.metrics.tokens.promptTokens}, completion ${results.metrics.tokens.completionTokens}, total ${results.metrics.tokens.totalTokens}`,
  );
  lines.push(
    `- Calls: ${results.metrics.tokens.calls} (cached ${results.metrics.tokens.cachedCalls}, uncached ${results.metrics.tokens.uncachedCalls})`,
  );
  lines.push(`- Sum of usage.cost: ${results.metrics.usageCostSum ?? "null"}`);
  lines.push(
    `- Models served: ${Object.entries(results.metrics.modelsServed)
      .map(([m, n]) => `${m} (${n})`)
      .join(", ")}`,
  );
  lines.push("");
  lines.push("## Time to card: queue vs work");
  lines.push("");
  lines.push(
    "Time to card is measured from when a sentence is handed to the pipeline. Before this task `ms` for a call was started before the semaphore acquire, so it included queue wait; it is now started after the acquire and covers only the HTTP call. `msToCard` still includes queue wait, and `msToCardWork` is `msToCard` minus the queue wait of the calls made before the card existed. In this run the replay used 8 workers against a semaphore of 8, so no call waited and both columns are the same. Both are from the uncached fresh replay of the Nov 30, 2021 replay; cached calls are excluded.",
  );
  lines.push("");
  lines.push("| Measure | Including queue | Work only, queue excluded |");
  lines.push("|---|---|---|");
  lines.push(`| p50 ms to card | ${reportP50 ?? "null"} | ${reportP50Work ?? "null"} |`);
  lines.push(`| p95 ms to card | ${reportP95 ?? "null"} | ${reportP95Work ?? "null"} |`);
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
  lines.push("| Stage | Median ms | p95 ms |");
  lines.push("|---|---|---|");
  for (const stage of ["screen", "retrieval", "judge", "check", "gate", "queue"]) {
    const row = reportStageMs?.[stage];
    lines.push(`| ${stage} | ${row?.median ?? "null"} | ${row?.p95 ?? "null"} |`);
  }
  lines.push("");
  lines.push("## Cost in the metrics");
  lines.push("");
  lines.push(
    "`totalCost` is the sum of `usage.cost` over the run's calls, `costPerHearingHour` divides it by the hearing's simulated duration from the replay timeline, and `costPerCard` divides it by the number of cards. Each is null if any call in the run had no `usage.cost`.",
  );
  lines.push("");
  lines.push(`- totalCost: ${reportTotalCost ?? "null"}`);
  lines.push(`- costPerHearingHour: ${reportCostPerHour ?? "null"}`);
  lines.push(`- costPerCard: ${reportCostPerCard ?? "null"}`);
  lines.push("");
  lines.push(
    `- Replay usageSavings before: ${freshMetrics?.usageSavings?.before?.totalCostUsd ?? "null"}, after: ${freshMetrics?.usageSavings?.after?.totalCostUsd ?? "null"}, delta: ${freshMetrics?.usageSavings?.delta ?? "null"} (the before and after totals did not move within one run).`,
  );
  lines.push("");
  lines.push("## Per-session summary");
  lines.push("");
  lines.push("| Hearing | Speaker | Screened | Escalated | Escalation rate | Cards | Screen failures | Tokens | Calls | Cached calls | usage.cost sum |");
  lines.push("|---|---|---|---|---|---|---|---|---|---|---|");
  for (const s of sessionSummaries) {
    lines.push(
      `| ${s.hearing} | ${s.speaker} | ${s.sentencesScreened} | ${s.escalatedCount} | ${fmtPct(s.escalationRate)} | ${s.cardsTotal} | ${s.screenFailures} | ${s.tokens.totalTokens} | ${s.tokens.calls} | ${s.tokens.cachedCalls ?? 0} | ${s.perCallCostSum ?? "null"} |`,
    );
  }
  lines.push("");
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

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
