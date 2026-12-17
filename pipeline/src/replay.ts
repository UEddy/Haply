import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Corpus, Sentence, Turn } from "./verify";
import {
  callLog,
  NEXUS_AUTO_MODEL,
  queryUsageSavings,
  resetCallLog,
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
  type ProcessedSentence,
} from "./match";
import type { Card, JudgeResult, PriorCandidate } from "./gate";
import { loadCorpora } from "./positions";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const corpusDir = resolve(root, "data/corpus");
const replaysDir = resolve(root, "data/replays");

export interface ReplayArgs {
  hearing: string;
  speaker: string;
  fresh?: boolean;
  noScreen?: boolean;
}

function parseArgs(argv: string[]): ReplayArgs {
  let hearing = "";
  let speaker = "";
  let fresh = false;
  let noScreen = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--hearing") hearing = argv[++i] ?? "";
    else if (a === "--speaker") speaker = argv[++i] ?? "";
    else if (a === "--fresh") fresh = true;
    else if (a === "--no-screen") noScreen = true;
  }
  if (!hearing) throw new Error("Missing --hearing");
  if (!speaker) throw new Error("Missing --speaker");
  if (noScreen && !fresh) throw new Error("--no-screen can only be used together with --fresh");
  return { hearing, speaker: speaker.toLowerCase(), fresh, noScreen };
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function simulateTimeline(corpus: Corpus): {
  timing: Map<string, { tStart: number; tEnd: number }>;
  turnEnd: Map<string, number>;
  durationSeconds: number;
} {
  const timing = new Map<string, { tStart: number; tEnd: number }>();
  const turnEnd = new Map<string, number>();
  let cursor = 0;
  for (const s of corpus.sentences) {
    const duration = (wordCount(s.text) / 150) * 60;
    const tStart = cursor;
    const tEnd = cursor + duration;
    timing.set(s.id, { tStart, tEnd });
    turnEnd.set(s.turnId, Math.max(turnEnd.get(s.turnId) ?? 0, tEnd));
    cursor = tEnd;
  }
  return { timing, turnEnd, durationSeconds: cursor };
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
    cost: number | null;
    cached: boolean;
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
    cost: number | null;
    cached: boolean;
  };
  check: null | {
    earlierKind: string;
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
    cost: number | null;
    cached: boolean;
  };
  outcome: string;
  outcomeLabel: string | null;
  gateReason: string | null;
  card: Card | null;
  cardIndex: number | null;
  beatsTheAnswer: boolean | null;
  allCallsUncached: boolean;
  msTotal: number;
  msToCard: number | null;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number | null;
}

export async function runReplay(args: ReplayArgs): Promise<void> {
  mkdirSync(replaysDir, { recursive: true });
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

  const { timing, turnEnd, durationSeconds } = simulateTimeline(corpus);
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
  console.log(`[replay] simulated duration: ${(durationSeconds / 60).toFixed(1)} minutes`);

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
    });

    const screen = processed.screen;
    const judgeRecord = processed.judgeRecord;
    const checkRecord = processed.check?.record ?? null;
    let beatsTheAnswer: boolean | null = null;
    let cardIndex: number | null = null;
    let outcomeLabel: string | null = null;
    if (processed.card) {
      cardIndex = cards.length;
      cards.push(processed.card);
      beatsTheAnswer = processed.card.msToCard / 1000 < remainingTurnSeconds;
      outcomeLabel = processed.card.label;
    } else if (processed.outcome === "no_prior_statement") {
      outcomeLabel = "No prior statement";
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
        cost: screen.record.cost,
        cached: screen.record.cached,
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
            cost: judgeRecord.cost,
            cached: judgeRecord.cached,
          }
        : null,
      check: processed.check
        ? {
            earlierKind: processed.check.earlierKind,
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
            cost: checkRecord?.cost ?? null,
            cached: checkRecord?.cached ?? false,
          }
        : null,
      outcome: processed.outcome,
      outcomeLabel,
      gateReason: processed.reason ?? null,
      card: processed.card,
      cardIndex,
      beatsTheAnswer,
      allCallsUncached:
        !screen.record.cached &&
        !(judgeRecord?.cached ?? false) &&
        !(checkRecord?.cached ?? false),
      msTotal: processed.msTotal,
      msToCard: processed.card?.msToCard ?? null,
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
  const workers = Array.from({ length: 8 }, async () => {
    while (true) {
      if (capState.error) return;
      const idx = nextIdx++;
      if (idx >= witnessSentences.length) return;
      try {
        await processOne(idx, witnessSentences[idx]);
      } catch (err) {
        if (args.noScreen && err instanceof UsageCapError) {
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
  const escalatedCount = events.filter((e) => e.escalated).length;
  const beatsCount = uncachedCardEvents.filter((e) => e.beatsTheAnswer === true).length;
  const screenFailureSentenceIds = events.filter((e) => e.screenFailed).map((e) => e.sentenceId);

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
  // Only treat the Usage Savings delta as the run's cost when it actually moved;
  // otherwise the API has not settled the run's usage yet.
  const totalCost =
    usageDelta !== null && (usageDelta > 0 || stats.calls === 0) ? usageDelta : null;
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
    cardsBeatingAnswer: beatsCount,
    shareCardsBeatAnswer:
      uncachedCardEvents.length > 0 ? beatsCount / uncachedCardEvents.length : null,
    cardsTimedCount: uncachedCardEvents.length,
    totalCost,
    perCallCostSum: stats.costSum,
    simulatedDurationSeconds: durationSeconds,
    costPerHearingHour:
      totalCost !== null && simulatedHours > 0 ? totalCost / simulatedHours : null,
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
      simulatedWpm: 150,
      durationSeconds,
      sentences: timelineSentences,
    },
    events,
    cards,
    metrics,
  };

  const suffix = args.noScreen ? "noscreen-fresh" : args.fresh ? "fresh" : "auto";
  const outPath = resolve(replaysDir, `${corpus.packageId}-${args.speaker}-${suffix}.json`);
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
