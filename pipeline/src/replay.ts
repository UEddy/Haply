import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Corpus, Sentence, Turn } from "./verify";
import {
  callLog,
  NEXUS_AUTO_MODEL,
  queryUsageSavings,
  resetCallLog,
  setConcurrency,
  sumCallTokens,
  usageRangeAround,
  UsageCapError,
  type CallRecord,
  type UsageSavingsSnapshot,
} from "./nexus";
import {
  buildTopicList,
  loadFlatPositions,
  processSentence,
  SPECULATE_DEFAULT,
  type ProcessedSentence,
} from "./match";
import type { Card, JudgeResult, PriorCandidate } from "./gate";
import { loadCorpora } from "./positions";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const corpusDir = resolve(root, "data/corpus");
const replaysDir = resolve(root, "data/replays");
const mediaDir = resolve(root, "data/media");

export interface ReplayArgs {
  hearing: string;
  speaker: string;
  fresh?: boolean;
  noScreen?: boolean;
  concurrency?: number;
  runLabel?: string;
  speculate?: boolean;
}

function parseArgs(argv: string[]): ReplayArgs {
  let hearing = "";
  let speaker = "";
  let fresh = false;
  let noScreen = false;
  let concurrency = 8;
  let runLabel: string | undefined;
  let speculate: boolean | undefined;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--hearing") hearing = argv[++i] ?? "";
    else if (a === "--speaker") speaker = argv[++i] ?? "";
    else if (a === "--fresh") fresh = true;
    else if (a === "--no-screen") noScreen = true;
    else if (a === "--run-label") runLabel = argv[++i] ?? "";
    else if (a === "--speculate") speculate = true;
    else if (a === "--no-speculate") speculate = false;
    else if (a === "--concurrency") {
      const raw = argv[++i] ?? "";
      const parsed = Number(raw);
      if (!Number.isInteger(parsed) || parsed < 1) {
        throw new Error(`Invalid --concurrency value: ${raw}`);
      }
      concurrency = parsed;
    }
  }
  if (!hearing) throw new Error("Missing --hearing");
  if (!speaker) throw new Error("Missing --speaker");
  if (noScreen && !fresh) throw new Error("--no-screen can only be used together with --fresh");
  if (runLabel !== undefined && runLabel.trim().length === 0) {
    throw new Error("--run-label requires a non-empty name");
  }
  return {
    hearing,
    speaker: speaker.toLowerCase(),
    fresh,
    noScreen,
    concurrency,
    runLabel,
    speculate: speculate ?? SPECULATE_DEFAULT,
  };
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function simulateTimeline(corpus: Corpus): {
  timing: Map<string, { tStart: number; tEnd: number }>;
  turnEnd: Map<string, number>;
  durationSeconds: number;
  clock: "video-length" | "simulated-150wpm";
  scaleFactor: number;
  source: string;
} {
  const rawTiming = new Map<string, { tStart: number; tEnd: number }>();
  let rawCursor = 0;
  for (const s of corpus.sentences) {
    const duration = (wordCount(s.text) / 150) * 60;
    const tStart = rawCursor;
    const tEnd = rawCursor + duration;
    rawTiming.set(s.id, { tStart, tEnd });
    rawCursor = tEnd;
  }
  const mediaPath = resolve(mediaDir, `${corpus.packageId}.json`);
  let clock: "video-length" | "simulated-150wpm" = "simulated-150wpm";
  let scaleFactor = 1;
  let source = "simulated at 150 words per minute";
  if (existsSync(mediaPath)) {
    try {
      const media = JSON.parse(readFileSync(mediaPath, "utf8")) as {
        videoDurationSeconds?: unknown;
        source?: unknown;
      };
      if (
        typeof media.videoDurationSeconds === "number" &&
        Number.isFinite(media.videoDurationSeconds) &&
        media.videoDurationSeconds > 0 &&
        rawCursor > 0
      ) {
        clock = "video-length";
        scaleFactor = media.videoDurationSeconds / rawCursor;
        source =
          typeof media.source === "string"
            ? media.source
            : `data/media/${corpus.packageId}.json`;
      }
    } catch {
      // Fall back to the simulated clock if the media file cannot be read.
    }
  }
  const timing = new Map<string, { tStart: number; tEnd: number }>();
  const turnEnd = new Map<string, number>();
  for (const s of corpus.sentences) {
    const raw = rawTiming.get(s.id)!;
    const tStart = raw.tStart * scaleFactor;
    const tEnd = raw.tEnd * scaleFactor;
    timing.set(s.id, { tStart, tEnd });
    turnEnd.set(s.turnId, Math.max(turnEnd.get(s.turnId) ?? 0, tEnd));
  }
  return {
    timing,
    turnEnd,
    durationSeconds: rawCursor * scaleFactor,
    clock,
    scaleFactor,
    source,
  };
}

function percentile(sorted: number[], p: number): number | null {
  if (sorted.length === 0) return null;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[idx];
}

function sumCosts(records: (CallRecord | null)[]): number | null {
  let sum = 0;
  for (const r of records) {
    if (!r) continue;
    if (r.cost === null) return null;
    sum += r.cost;
  }
  return sum;
}

function summarizeAttempts(attempts: CallRecord[]): {
  attempts: number;
  msAll: number;
  tokensAll: number;
  costAll: number | null;
} {
  let msAll = 0;
  let tokensAll = 0;
  let costAll = 0;
  let anyCost = false;
  let missingCost = false;
  for (const a of attempts) {
    msAll += a.ms;
    tokensAll += a.totalTokens;
    if (a.cost === null) {
      missingCost = true;
    } else {
      costAll += a.cost;
      anyCost = true;
    }
  }
  return {
    attempts: attempts.length,
    msAll,
    tokensAll,
    costAll: attempts.length === 0 ? 0 : anyCost && !missingCost ? costAll : null,
  };
}

interface SentenceEvent {
  sentenceId: string;
  turnId: string;
  speaker: string;
  page: number;
  text: string;
  tStart: number;
  tEnd: number;
  turnEnd: number;
  remainingTurnSeconds: number;
  screen: {
    positional: boolean;
    topics: string[];
    modelRequested: string;
    modelServed: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    ms: number;
    queueMs: number;
    ttftMs: number | null;
    cost: number | null;
    cached: boolean;
    attempts: number;
    msAll: number;
    tokensAll: number;
    costAll: number | null;
    retryWaitMs: number;
  };
  screenFailed: boolean;
  candidates: { sentenceIds: string[]; topic: string; date: string; score: number }[];
  escalated: boolean;
  judge: null | {
    relations: { priorSentenceId: string; relation: string }[];
    primaryChangedId: string | null;
    primaryConsistentId: string | null;
    reason: string;
    followUp: string;
    modelRequested: string;
    modelServed: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    ms: number;
    queueMs: number;
    ttftMs: number | null;
    cost: number | null;
    cached: boolean;
    attempts: number;
    msAll: number;
    tokensAll: number;
    costAll: number | null;
    retryWaitMs: number;
  };
  check: null | {
    earlierKind: string;
    currentStatesView: boolean | null;
    wordingOnly: boolean | null;
    relation: string;
    earlierPhrase: string;
    currentPhrase: string;
    earlierPhraseMatched: boolean;
    currentPhraseMatched: boolean;
    reason: string;
    modelRequested: string;
    modelServed: string;
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    ms: number;
    queueMs: number;
    ttftMs: number | null;
    cost: number | null;
    cached: boolean;
    attempts: number;
    msAll: number;
    tokensAll: number;
    costAll: number | null;
    retryWaitMs: number;
  };
  retrievalMs: number | null;
  gateMs: number | null;
  speculativeChecks: null | {
    started: number;
    used: boolean;
    discarded: number;
    discardedAttempts: number;
    discardedMsAll: number;
    discardedTokensAll: number;
    discardedCostAll: number | null;
  };
  outcome: string;
  outcomeLabel: string | null;
  gateReason: string | null;
  card: Card | null;
  cardIndex: number | null;
  beatsTheAnswer: boolean | null;
  beatsTheAnswerWork: boolean | null;
  allCallsUncached: boolean;
  msTotal: number;
  msToCard: number | null;
  msToCardWork: number | null;
  residualMs: number | null;
  queueMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number | null;
}

export async function runReplay(args: ReplayArgs): Promise<void> {
  mkdirSync(replaysDir, { recursive: true });
  const concurrency = args.concurrency ?? 8;
  setConcurrency(concurrency);
  const corpusPath = resolve(corpusDir, `${args.hearing}.json`);
  const corpus = JSON.parse(readFileSync(corpusPath, "utf8")) as Corpus;
  if (!corpus.turns.some((t) => t.speaker === args.speaker)) {
    throw new Error(`Speaker ${args.speaker} not found in ${args.hearing}`);
  }

  const corpora = loadCorpora();
  const corporaByPackage = new Map(corpora.map((c) => [c.packageId, c]));
  corporaByPackage.set(corpus.packageId, corpus);

  const positions = await loadFlatPositions(args.speaker, corporaByPackage);
  const topics = buildTopicList(positions.filter((p) => p.date < corpus.date));

  const runStart = Date.now();
  const preRange = usageRangeAround(runStart, runStart);
  const usageBefore = await queryUsageSavings(preRange.start, preRange.end);

  resetCallLog();

  const { timing, turnEnd, durationSeconds, clock, scaleFactor, source } =
    simulateTimeline(corpus);
  const turnsById = new Map(corpus.turns.map((t) => [t.id, t]));
  const sentencesByTurn = new Map<string, Sentence[]>();
  for (const s of corpus.sentences) {
    const list = sentencesByTurn.get(s.turnId) ?? [];
    list.push(s);
    sentencesByTurn.set(s.turnId, list);
  }

  const turnIndexById = new Map<string, number>();
  corpus.turns.forEach((t, i) => turnIndexById.set(t.id, i));

  function questionForTurn(turn: Turn): string {
    const idx = turnIndexById.get(turn.id) ?? -1;
    for (let i = idx - 1; i >= 0; i--) {
      const prev = corpus.turns[i];
      if (prev.kind === "spoken" && prev.speaker !== args.speaker) {
        return prev.text;
      }
    }
    return "";
  }

  const witnessSentences = corpus.sentences.filter((s) => {
    if (s.speaker !== args.speaker) return false;
    const turn = turnsById.get(s.turnId);
    return turn?.kind === "spoken";
  });

  console.log(
    `[replay] hearing ${corpus.packageId} (${corpus.date}), speaker ${args.speaker}, model ${NEXUS_AUTO_MODEL}`,
  );
  console.log(
    `[replay] witness sentences: ${witnessSentences.length}; prior positions: ${positions.length}; topics: ${topics.length}`,
  );
  console.log(
    `[replay] timeline duration: ${(durationSeconds / 60).toFixed(1)} minutes (${clock}${clock === "video-length" ? `, scale ${scaleFactor.toFixed(4)}` : ""})`,
  );

  const results: (SentenceEvent | null)[] = new Array(witnessSentences.length).fill(null);
  const cards: Card[] = [];
  let nextIdx = 0;
  let completed = 0;

  const processOne = async (index: number, s: Sentence): Promise<void> => {
    const turn = turnsById.get(s.turnId)!;
    const turnSentences = sentencesByTurn.get(turn.id) ?? [];
    const posInTurn = turnSentences.findIndex((x) => x.id === s.id);
    const contextSentences = turnSentences
      .slice(Math.max(0, posInTurn - 2), posInTurn)
      .map((x) => x.text);
    const question = questionForTurn(turn);
    const t = timing.get(s.id)!;
    const tEndTurn = turnEnd.get(turn.id) ?? t.tEnd;
    const remainingTurnSeconds = Math.max(0, tEndTurn - t.tEnd);

    const processed: ProcessedSentence = await processSentence({
      speaker: args.speaker,
      currentCorpus: corpus,
      corporaByPackage,
      sentence: s,
      contextSentences,
      question,
      positions,
      topics,
      replayDate: corpus.date,
      fresh: args.fresh,
      noScreen: args.noScreen,
      speculate: args.speculate,
    });

    const screen = processed.screen;
    const judgeRecord = processed.judgeRecord;
    const checkRecord = processed.check?.record ?? null;
    const eventQueueMs =
      screen.record.queueMs +
      (judgeRecord?.queueMs ?? 0) +
      (checkRecord?.queueMs ?? 0);
    let beatsTheAnswer: boolean | null = null;
    let beatsTheAnswerWork: boolean | null = null;
    let msToCardWork: number | null = null;
    let cardIndex: number | null = null;
    let outcomeLabel: string | null = null;
    if (processed.card) {
      cardIndex = cards.length;
      cards.push(processed.card);
      msToCardWork = Math.max(0, processed.card.msToCard - eventQueueMs);
      beatsTheAnswer = processed.card.msToCard / 1000 < remainingTurnSeconds;
      beatsTheAnswerWork = msToCardWork / 1000 < remainingTurnSeconds;
      outcomeLabel = processed.card.label;
    } else if (processed.outcome === "no_prior_statement") {
      outcomeLabel = "No prior statement";
    }

    const screenAttempts = summarizeAttempts(screen.attempts);
    const judgeAttempts = summarizeAttempts(processed.judgeAttempts);
    const checkAttempts = summarizeAttempts(processed.check?.attempts ?? []);
    const screenRetryWaitMs = screen.retryWaitMs;
    const judgeRetryWaitMs = processed.judgeRetryWaitMs;
    const checkRetryWaitMs = processed.check?.retryWaitMs ?? 0;
    let residualMs: number | null = null;
    if (processed.card) {
      const stageMsAll =
        screenAttempts.msAll + judgeAttempts.msAll + checkAttempts.msAll;
      const waitMsAll = screenRetryWaitMs + judgeRetryWaitMs + checkRetryWaitMs;
      residualMs =
        processed.card.msToCard -
        stageMsAll -
        waitMsAll -
        (processed.retrievalMs ?? 0) -
        (processed.gateMs ?? 0);
    }

    const event: SentenceEvent = {
      sentenceId: s.id,
      turnId: s.turnId,
      speaker: s.speaker,
      page: s.page,
      text: s.text,
      tStart: t.tStart,
      tEnd: t.tEnd,
      turnEnd: tEndTurn,
      remainingTurnSeconds,
      screen: {
        positional: screen.positional,
        topics: screen.topics,
        modelRequested: screen.record.modelRequested,
        modelServed: screen.record.modelServed,
        promptTokens: screen.record.promptTokens,
        completionTokens: screen.record.completionTokens,
        totalTokens: screen.record.totalTokens,
        ms: screen.record.ms,
        queueMs: screen.record.queueMs,
        ttftMs: screen.record.ttftMs,
        cost: screen.record.cost,
        cached: screen.record.cached,
        attempts: screenAttempts.attempts,
        msAll: screenAttempts.msAll,
        tokensAll: screenAttempts.tokensAll,
        costAll: screenAttempts.costAll,
        retryWaitMs: screenRetryWaitMs,
      },
      screenFailed: processed.screenFailed,
      candidates: processed.scoredCandidates,
      escalated: processed.escalated,
      judge: processed.judge && judgeRecord
        ? {
            relations: processed.judge.relations,
            primaryChangedId: processed.judge.primaryChangedId,
            primaryConsistentId: processed.judge.primaryConsistentId,
            reason: processed.judge.reason,
            followUp: processed.judge.followUp,
            modelRequested: judgeRecord.modelRequested,
            modelServed: judgeRecord.modelServed,
            promptTokens: judgeRecord.promptTokens,
            completionTokens: judgeRecord.completionTokens,
            totalTokens: judgeRecord.totalTokens,
            ms: judgeRecord.ms,
            queueMs: judgeRecord.queueMs,
            ttftMs: judgeRecord.ttftMs,
            cost: judgeRecord.cost,
            cached: judgeRecord.cached,
            attempts: judgeAttempts.attempts,
            msAll: judgeAttempts.msAll,
            tokensAll: judgeAttempts.tokensAll,
            costAll: judgeAttempts.costAll,
            retryWaitMs: judgeRetryWaitMs,
          }
        : null,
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
            modelRequested: checkRecord?.modelRequested ?? "",
            modelServed: checkRecord?.modelServed ?? "",
            promptTokens: checkRecord?.promptTokens ?? 0,
            completionTokens: checkRecord?.completionTokens ?? 0,
            totalTokens: checkRecord?.totalTokens ?? 0,
            ms: checkRecord?.ms ?? 0,
            queueMs: checkRecord?.queueMs ?? 0,
            ttftMs: checkRecord?.ttftMs ?? null,
            cost: checkRecord?.cost ?? null,
            cached: checkRecord?.cached ?? false,
            attempts: checkAttempts.attempts,
            msAll: checkAttempts.msAll,
            tokensAll: checkAttempts.tokensAll,
            costAll: checkAttempts.costAll,
            retryWaitMs: checkRetryWaitMs,
          }
        : null,
      retrievalMs: processed.retrievalMs,
      gateMs: processed.gateMs,
      speculativeChecks: processed.speculativeChecks,
      outcome: processed.outcome,
      outcomeLabel,
      gateReason: processed.reason ?? null,
      card: processed.card,
      cardIndex,
      beatsTheAnswer,
      beatsTheAnswerWork,
      allCallsUncached:
        !screen.record.cached &&
        !(judgeRecord?.cached ?? false) &&
        !(checkRecord?.cached ?? false),
      msTotal: processed.msTotal,
      msToCard: processed.card?.msToCard ?? null,
      msToCardWork,
      residualMs,
      queueMs: eventQueueMs,
      promptTokens:
        screen.record.promptTokens +
        (judgeRecord?.promptTokens ?? 0) +
        (checkRecord?.promptTokens ?? 0),
      completionTokens:
        screen.record.completionTokens +
        (judgeRecord?.completionTokens ?? 0) +
        (checkRecord?.completionTokens ?? 0),
      totalTokens:
        screen.record.totalTokens +
        (judgeRecord?.totalTokens ?? 0) +
        (checkRecord?.totalTokens ?? 0),
      cost: sumCosts([screen.record, judgeRecord, checkRecord]),
    };
    results[index] = event;
  };

  const capState: { error: UsageCapError | null } = { error: null };
  const workers = Array.from({ length: concurrency }, async () => {
    while (true) {
      if (capState.error) return;
      const idx = nextIdx++;
      if (idx >= witnessSentences.length) return;
      try {
        await processOne(idx, witnessSentences[idx]);
      } catch (err) {
        if (err instanceof UsageCapError) {
          capState.error = err;
          return;
        }
        throw err;
      }
      completed++;
      if (completed % 25 === 0) {
        console.log(`[replay] processed ${completed}/${witnessSentences.length}`);
      }
    }
  });
  await Promise.all(workers);
  const usageCap: UsageCapError | null = capState.error;
  if (usageCap) {
    console.warn(
      `[replay] usage cap reached (HTTP ${usageCap.status}); writing partial results (${completed}/${witnessSentences.length} sentences finished)`,
    );
  }

  const events = results.filter((e): e is SentenceEvent => e !== null);
  const stats = sumCallTokens(callLog);

  const speculativeTotals = {
    eventsWithSpeculation: events.filter((e) => (e.speculativeChecks?.started ?? 0) > 0).length,
    started: events.reduce((n, e) => n + (e.speculativeChecks?.started ?? 0), 0),
    used: events.reduce((n, e) => n + (e.speculativeChecks?.used === true ? 1 : 0), 0),
    discarded: events.reduce((n, e) => n + (e.speculativeChecks?.discarded ?? 0), 0),
    discardedAttempts: events.reduce((n, e) => n + (e.speculativeChecks?.discardedAttempts ?? 0), 0),
    discardedMsAll: events.reduce((n, e) => n + (e.speculativeChecks?.discardedMsAll ?? 0), 0),
    discardedTokensAll: events.reduce((n, e) => n + (e.speculativeChecks?.discardedTokensAll ?? 0), 0),
    discardedCostAll: (() => {
      let sum = 0;
      for (const e of events) {
        const c = e.speculativeChecks?.discardedCostAll;
        if (c === null || c === undefined) continue;
        sum += c;
      }
      return sum;
    })(),
  };

  const cardsByLabel: Record<string, number> = {
    "Consistent with the record": 0,
    "Position changed": 0,
  };
  for (const c of cards) {
    cardsByLabel[c.label] = (cardsByLabel[c.label] ?? 0) + 1;
  }
  const uncachedCardEvents = events.filter((e) => e.card !== null && e.allCallsUncached);
  const msSorted = uncachedCardEvents
    .map((e) => e.msToCard)
    .filter((x): x is number => x !== null)
    .sort((a, b) => a - b);
  const msWorkSorted = uncachedCardEvents
    .map((e) => e.msToCardWork)
    .filter((x): x is number => x !== null)
    .sort((a, b) => a - b);
  const escalatedCount = events.filter((e) => e.escalated).length;
  const beatsCount = uncachedCardEvents.filter((e) => e.beatsTheAnswer === true).length;
  const beatsWorkCount = uncachedCardEvents.filter((e) => e.beatsTheAnswerWork === true).length;
  const screenFailureSentenceIds = events.filter((e) => e.screenFailed).map((e) => e.sentenceId);

  const medianP95 = (values: number[]): { median: number | null; p95: number | null } => {
    const sorted = [...values].sort((a, b) => a - b);
    return { median: percentile(sorted, 0.5), p95: percentile(sorted, 0.95) };
  };
  const stageMs = {
    screen: medianP95(events.map((e) => e.screen.ms)),
    retrieval: medianP95(
      events.map((e) => e.retrievalMs).filter((x): x is number => x !== null),
    ),
    judge: medianP95(
      events
        .map((e) => e.judge?.ms)
        .filter((x): x is number => typeof x === "number"),
    ),
    check: medianP95(
      events
        .map((e) => e.check?.ms)
        .filter((x): x is number => typeof x === "number"),
    ),
    gate: medianP95(
      events.map((e) => e.gateMs).filter((x): x is number => x !== null),
    ),
    queue: medianP95(events.map((e) => e.queueMs)),
    other: medianP95(
      events.map((e) => e.residualMs).filter((x): x is number => x !== null),
    ),
  };
  const ttftStats = (values: (number | null | undefined)[]): { p50: number | null; p95: number | null } => {
    const sorted = values
      .filter((x): x is number => typeof x === "number")
      .sort((a, b) => a - b);
    return { p50: percentile(sorted, 0.5), p95: percentile(sorted, 0.95) };
  };
  const stageTtftMs = {
    screen: ttftStats(events.filter((e) => !e.screen.cached).map((e) => e.screen.ttftMs)),
    judge: ttftStats(
      events.filter((e) => e.judge && !e.judge.cached).map((e) => e.judge?.ttftMs),
    ),
  };
  const medianOf = (values: number[]): number | null => {
    const sorted = [...values].sort((a, b) => a - b);
    return percentile(sorted, 0.5);
  };
  const stageCompletionTokensMedian = {
    screen: medianOf(
      events
        .filter((e) => !e.screen.cached && e.screen.modelServed !== "")
        .map((e) => e.screen.completionTokens),
    ),
    judge: medianOf(
      events
        .filter((e) => e.judge && !e.judge.cached && e.judge.modelServed !== "")
        .map((e) => e.judge!.completionTokens),
    ),
    check: medianOf(
      events
        .filter((e) => e.check && !e.check.cached && e.check.modelServed !== "")
        .map((e) => e.check!.completionTokens),
    ),
  };

  const runEnd = Date.now();
  const afterRange = usageRangeAround(runStart, runEnd);
  const usageAfter = await queryUsageSavings(afterRange.start, afterRange.end);
  const usageDelta =
    usageBefore.ok &&
    usageAfter.ok &&
    usageBefore.totalCostUsd !== null &&
    usageAfter.totalCostUsd !== null
      ? usageAfter.totalCostUsd - usageBefore.totalCostUsd
      : null;

  const simulatedHours = durationSeconds / 3600;
  // Sum of usage.cost over the run's calls; null when any call lacked usage.cost.
  const totalCost = stats.costSum;
  const metrics = {
    sentencesScreened: events.length,
    escalatedCount,
    escalationRate: events.length > 0 ? escalatedCount / events.length : null,
    cardsTotal: cards.length,
    cardsByLabel,
    noPriorStatementCount: events.filter((e) => e.outcome === "no_prior_statement").length,
    screenFailures: screenFailureSentenceIds.length,
    screenFailureSentenceIds,
    p50MsToCard: percentile(msSorted, 0.5),
    p95MsToCard: percentile(msSorted, 0.95),
    p50MsToCardWork: percentile(msWorkSorted, 0.5),
    p95MsToCardWork: percentile(msWorkSorted, 0.95),
    cardsBeatingAnswer: beatsCount,
    cardsBeatingAnswerWork: beatsWorkCount,
    shareCardsBeatAnswer:
      uncachedCardEvents.length > 0 ? beatsCount / uncachedCardEvents.length : null,
    shareCardsBeatAnswerWork:
      uncachedCardEvents.length > 0 ? beatsWorkCount / uncachedCardEvents.length : null,
    cardsTimedCount: uncachedCardEvents.length,
    stageMs,
    stageTtftMs,
    stageCompletionTokensMedian,
    anyQueueWait: events.some((e) => e.queueMs > 0),
    totalCost,
    perCallCostSum: stats.costSum,
    clock,
    clockSource: source,
    simulatedDurationSeconds: durationSeconds,
    costPerHearingHour:
      totalCost !== null && simulatedHours > 0 ? totalCost / simulatedHours : null,
    costPerCard:
      totalCost !== null && cards.length > 0 ? totalCost / cards.length : null,
    modelsServed: stats.servedCounts,
    modelsRequested: {
      auto: NEXUS_AUTO_MODEL,
    },
    tokens: {
      promptTokens: stats.promptTokens,
      completionTokens: stats.completionTokens,
      totalTokens: stats.totalTokens,
      calls: stats.calls,
      cachedCalls: stats.cachedCalls,
      uncachedCalls: stats.uncachedCalls,
    },
    speculativeChecks: speculativeTotals,
    usageSavings: {
      before: usageBefore,
      after: usageAfter,
      delta: usageDelta,
    },
  };

  const timelineSentences = corpus.sentences.map((s) => {
    const t = timing.get(s.id)!;
    const turn = turnsById.get(s.turnId);
    return {
      id: s.id,
      turnId: s.turnId,
      speaker: s.speaker,
      speakerLabel: turn?.speakerLabel ?? s.speaker,
      kind: turn?.kind ?? "spoken",
      page: s.page,
      text: s.text,
      tStart: t.tStart,
      tEnd: t.tEnd,
    };
  });

  const output = {
    hearing: {
      packageId: corpus.packageId,
      shrg: corpus.shrg,
      committee: corpus.committee,
      title: corpus.title,
      date: corpus.date,
      pdfUrl: corpus.pdfUrl,
      govinfoUrl: corpus.pdfUrl,
    },
    speaker: args.speaker,
    fresh: args.fresh === true,
    ...(args.runLabel ? { runLabel: args.runLabel } : {}),
    concurrency,
    speculate: args.speculate === true,
    ...(args.noScreen ? { noScreen: true } : {}),
    ...(usageCap
      ? {
          partial: true,
          partialNote: `Nexus usage cap reached (HTTP ${usageCap.status}); ${completed} of ${witnessSentences.length} sentences finished.`,
        }
      : {}),
    generatedAt: new Date().toISOString(),
    models: {
      requested: NEXUS_AUTO_MODEL,
    },
    topics: {
      canonical: topics,
    },
    timeline: {
      clock,
      scaleFactor,
      source,
      simulatedWpm: 150,
      durationSeconds,
      sentences: timelineSentences,
    },
    events,
    cards,
    metrics,
  };

  const suffix = args.noScreen ? "noscreen-fresh" : args.fresh ? "fresh" : "auto";
  const labelSuffix = args.runLabel ? `-${args.runLabel}` : "";
  const outPath = resolve(
    replaysDir,
    `${corpus.packageId}-${args.speaker}-${suffix}${labelSuffix}.json`,
  );
  writeFileSync(outPath, JSON.stringify(output, null, 2) + "\n");

  console.log(`[replay] wrote ${outPath}`);
  console.log(
    `[replay] calls=${stats.calls} prompt=${stats.promptTokens} completion=${stats.completionTokens} total=${stats.totalTokens} perCallCostSum=${stats.costSum ?? "null"}`,
  );
  console.log(
    `[replay] usageSavings delta=${usageDelta ?? "null"} before=${usageBefore.totalCostUsd ?? "null"} after=${usageAfter.totalCostUsd ?? "null"}`,
  );
  console.log(
    `[replay] screened=${metrics.sentencesScreened} escalated=${metrics.escalatedCount} (${(metrics.escalationRate ?? 0).toFixed(3)}) cards=${JSON.stringify(cardsByLabel)} p50=${metrics.p50MsToCard} p95=${metrics.p95MsToCard} beatAnswer=${metrics.shareCardsBeatAnswer}`,
  );
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  runReplay(args).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
