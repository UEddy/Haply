import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalTopic, ensureTopicMap } from "./topics";
import { resolveFollowUp, type FollowUpSource } from "./gate";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = resolve(root, "data");
const outDir = resolve(root, "web/public/data");

const REPLAY_ID = "CHRG-117shrg52248";
const SPEAKER = "powell";

interface HearingRow {
  packageId: string;
  committee: string;
  date: string;
  shrg?: string | null;
  title: string;
  note?: string;
}

interface ReplayEvent {
  sentenceId: string;
  turnId: string;
  speaker: string;
  page: number;
  text: string;
  tStart: number;
  tEnd: number;
  screen: {
    positional: boolean;
    modelServed: string;
    ms: number;
  };
  judge: null | {
    primaryChangedId: string | null;
    primaryConsistentId: string | null;
    followUp?: string;
  };
  check?: null | {
    cached?: boolean;
    ttftMs?: number | null;
  };
  outcome: string;
  outcomeLabel: string | null;
  card: null | {
    label: string;
    current: { text: string; page: number; hearing: string; date: string };
    prior: {
      text: string;
      page: number;
      hearing: string;
      date: string;
      govinfoUrl: string;
      sentenceId?: string;
    };
    latestConsistent: null | {
      text: string;
      page: number;
      hearing: string;
      date: string;
      govinfoUrl: string;
      sentenceId?: string;
    };
    followUp: string;
    followUpSource?: FollowUpSource;
    servedBy: string;
    msToCard: number;
  };
  cardIndex: number | null;
  msToCard: number | null;
  allCallsUncached?: boolean;
}

interface ReplayFile {
  hearing: {
    packageId: string;
    shrg: string | null;
    committee: string;
    title: string;
    date: string;
    pdfUrl: string;
  };
  timeline: {
    clock?: "video-length" | "simulated-150wpm";
    scaleFactor?: number;
    source?: string;
    durationSeconds: number;
    sentences: {
      id: string;
      speaker: string;
      speakerLabel: string;
      kind: string;
      page: number;
      text: string;
      tStart: number;
      tEnd: number;
    }[];
  };
  events: ReplayEvent[];
  metrics: {
    sentencesScreened: number;
    escalatedCount: number;
    escalationRate: number | null;
    cardsTotal: number;
    cardsByLabel: Record<string, number>;
    noPriorStatementCount: number;
    p50MsToCard: number | null;
    p95MsToCard: number | null;
    p50MsToCardWork?: number | null;
    p95MsToCardWork?: number | null;
    cardsBeatingAnswer: number;
    cardsBeatingAnswerWork?: number | null;
    shareCardsBeatAnswer: number | null;
    shareCardsBeatAnswerWork?: number | null;
    cardsTimedCount?: number;
    stageMs?: Record<string, { median: number | null; p95: number | null }> | null;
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
    tokens: {
      promptTokens: number;
      completionTokens: number;
      totalTokens: number;
      calls: number;
      cachedCalls?: number;
      uncachedCalls?: number;
    };
    modelsServed: Record<string, number>;
  };
}

interface PositionEntry {
  packageId: string;
  date: string;
  positions: {
    topic: string;
    sentenceIds: string[];
    sentences: { id: string; text: string; page: number }[];
    text: string;
    page: number;
  }[];
}

interface PositionsFile {
  entries: Record<string, PositionEntry>;
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatWebDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return iso;
  return `${month} ${Number(match[3])}, ${match[1]}`;
}

export function formatFollowUpForWeb(followUp: string, _priorDate?: string): string {
  return followUp.replace(/\b(\d{4}-\d{2}-\d{2})\b/g, (iso) => formatWebDate(iso));
}

function shortName(title: string): string {
  return title.replace(/^THE\s+/i, "");
}

interface ReplaySpec {
  id: string;
  packageId: string;
  speaker: string;
  sourceFile: string;
  outFile: string;
  heldOut: boolean;
}

const DEMO_REPLAY: ReplaySpec = {
  id: "CHRG-117shrg52248-powell",
  packageId: "CHRG-117shrg52248",
  speaker: "powell",
  sourceFile: "CHRG-117shrg52248-powell-fresh.json",
  outFile: "replay.json",
  heldOut: false,
};

const HELD_OUT_REPLAYS: ReplaySpec[] = [
  {
    id: "CHRG-117hhrg46301-powell",
    packageId: "CHRG-117hhrg46301",
    speaker: "powell",
    sourceFile: "CHRG-117hhrg46301-powell-fresh.json",
    outFile: "replay-CHRG-117hhrg46301-powell.json",
    heldOut: true,
  },
  {
    id: "CHRG-117hhrg46301-yellen",
    packageId: "CHRG-117hhrg46301",
    speaker: "yellen",
    sourceFile: "CHRG-117hhrg46301-yellen-fresh.json",
    outFile: "replay-CHRG-117hhrg46301-yellen.json",
    heldOut: true,
  },
  {
    id: "CHRG-117hhrg47131-powell",
    packageId: "CHRG-117hhrg47131",
    speaker: "powell",
    sourceFile: "CHRG-117hhrg47131-powell-fresh.json",
    outFile: "replay-CHRG-117hhrg47131-powell.json",
    heldOut: true,
  },
];

const HELD_OUT_NOTE = "Held-out hearing, not used in tuning";

function loadFreshReplay(sourceFile: string): ReplayFile {
  const replayPath = resolve(dataDir, "replays", sourceFile);
  if (!existsSync(replayPath)) {
    throw new Error(
      `Missing fresh replay file ${replayPath}. Run the replay with --fresh first; cached replays are not exported to web/.`,
    );
  }
  const replay = readJson<ReplayFile>(replayPath);
  const cachedCalls = replay.metrics.tokens.cachedCalls ?? 0;
  const uncachedCalls = replay.metrics.tokens.uncachedCalls;
  const cachedEvents = replay.events.filter((e) => e.allCallsUncached === false);
  if (
    cachedCalls > 0 ||
    (uncachedCalls !== undefined && uncachedCalls < replay.metrics.tokens.calls) ||
    cachedEvents.length > 0
  ) {
    throw new Error(
      `Refusing to export ${replayPath}: it contains cached calls (cachedCalls=${cachedCalls}, events with cached calls=${cachedEvents.length}). Re-run the replay with --fresh.`,
    );
  }
  return replay;
}

interface ExportContext {
  hearings: HearingRow[];
  hearingByPackage: Map<string, HearingRow>;
  runSpread: {
    runCount: number;
    p50MsToCard: { min: number; max: number };
    p95MsToCard: { min: number; max: number } | null;
    positionChangedCards: { min: number; max: number };
  } | null;
  accountSavings: {
    generatedAt?: string;
    queriedAt?: string;
    unchangedSince?: string;
    unchangedSincePrevious?: boolean;
    previousQueriedAt?: string | null;
    range: { start: string; end: string } | null;
    basis: unknown;
    total: unknown;
  } | null;
}

function buildReplayPayload(replay: ReplayFile, ctx: ExportContext, isDemo: boolean) {
  const hearingMeta = (packageId: string): HearingRow | null =>
    ctx.hearingByPackage.get(packageId) ?? null;
  const labelBySentence = new Map(
    replay.timeline.sentences.map((s) => [s.id, s.speakerLabel]),
  );

  const events = replay.events.map((e) => ({
    sentenceId: e.sentenceId,
    speaker: e.speaker,
    speakerLabel: labelBySentence.get(e.sentenceId) ?? e.speaker,
    text: e.text,
    page: e.page,
    tStart: e.tStart,
    tEnd: e.tEnd,
    positional: e.screen.positional,
    outcome: e.outcome,
    label: e.outcomeLabel,
    model: e.screen.modelServed,
    ms: e.screen.ms,
    cardIndex: e.cardIndex,
    msToCard: e.msToCard,
  }));

  const eventByCardIndex = new Map<number, ReplayEvent>();
  for (const e of replay.events) {
    if (e.card && e.cardIndex !== null) eventByCardIndex.set(e.cardIndex, e);
  }

  const templateSwitches: {
    sentenceId: string;
    label: string;
    rules: string[];
  }[] = [];
  const cards = [...eventByCardIndex.keys()]
    .sort((a, b) => a - b)
    .map((index) => {
      const e = eventByCardIndex.get(index)!;
      const c = e.card!;
      const priorHearing = hearingMeta(c.prior.hearing);
      const currentHearing = hearingMeta(c.current.hearing);
      const priorSentenceId =
        c.prior.sentenceId ??
        (c.label === "Position changed"
          ? e.judge?.primaryChangedId ?? null
          : e.judge?.primaryConsistentId ?? null);
      const latest = c.latestConsistent ?? null;
      const latestHearing = latest ? hearingMeta(latest.hearing) : null;
      // The stored card follow-up is already resolved (a template when the
      // model draft failed the rules). Re-run the rules on the raw judge draft
      // to report which ones fired; trust the stored source when present.
      const followUpOutcome = resolveFollowUp({
        label: c.label,
        prior: {
          text: c.prior.text,
          date: c.prior.date,
          committee: priorHearing?.committee ?? null,
        },
        current: {
          text: c.current.text,
          date: c.current.date,
          committee: currentHearing?.committee ?? null,
        },
        latestConsistentText: latest ? latest.text : null,
        modelFollowUp: e.judge?.followUp ?? c.followUp,
      });
      if (followUpOutcome.followUpSource === "template") {
        templateSwitches.push({
          sentenceId: e.sentenceId,
          label: c.label,
          rules: followUpOutcome.failedRules,
        });
      }
      const finalFollowUp = c.followUpSource ? c.followUp : followUpOutcome.followUp;
      const finalFollowUpSource = c.followUpSource ?? followUpOutcome.followUpSource;
      return {
        index,
        label: c.label,
        sentenceId: e.sentenceId,
        current: {
          text: c.current.text,
          page: c.current.page,
          date: c.current.date,
          hearing: c.current.hearing,
          hearingName: currentHearing ? shortName(currentHearing.title) : c.current.hearing,
          committee: currentHearing?.committee ?? null,
          sentenceId: e.sentenceId,
        },
        prior: {
          text: c.prior.text,
          page: c.prior.page,
          date: c.prior.date,
          hearing: c.prior.hearing,
          hearingName: priorHearing ? shortName(priorHearing.title) : c.prior.hearing,
          committee: priorHearing?.committee ?? null,
          shrg: priorHearing?.shrg ?? null,
          govinfoUrl: c.prior.govinfoUrl,
          sentenceId: priorSentenceId,
        },
        latestConsistent: latest
          ? {
              text: latest.text,
              page: latest.page,
              date: latest.date,
              hearing: latest.hearing,
              hearingName: latestHearing ? shortName(latestHearing.title) : latest.hearing,
              committee: latestHearing?.committee ?? null,
              shrg: latestHearing?.shrg ?? null,
              govinfoUrl: latest.govinfoUrl,
              sentenceId: latest.sentenceId ?? null,
            }
          : null,
        followUp: formatFollowUpForWeb(finalFollowUp, c.prior.date),
        followUpSource: finalFollowUpSource,
        model: c.servedBy,
        msToCard: c.msToCard,
        appearAt: e.tEnd + c.msToCard / 1000,
      };
    });

  const transcript = replay.timeline.sentences
    .filter((s) => s.kind === "spoken")
    .map((s) => ({
      id: s.id,
      speaker: s.speaker,
      speakerLabel: s.speakerLabel,
      text: s.text,
      page: s.page,
      tStart: s.tStart,
      tEnd: s.tEnd,
    }));

  const m = replay.metrics;
  const percentile = (sorted: number[], p: number): number | null => {
    if (sorted.length === 0) return null;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
    return sorted[idx];
  };
  const checkTtftValues = replay.events
    .filter((e) => e.check && !e.check.cached && typeof e.check.ttftMs === "number")
    .map((e) => e.check!.ttftMs as number)
    .sort((a, b) => a - b);
  const checkTtft = {
    p50: percentile(checkTtftValues, 0.5),
    p95: percentile(checkTtftValues, 0.95),
  };
  const stageTtftMs =
    m.stageTtftMs || checkTtft.p50 !== null
      ? {
          screen: m.stageTtftMs?.screen ?? { p50: null, p95: null },
          judge: m.stageTtftMs?.judge ?? { p50: null, p95: null },
          check: checkTtft,
        }
      : null;
  const metrics = {
    sentencesScreened: m.sentencesScreened,
    escalatedCount: m.escalatedCount,
    escalationRate: m.escalationRate,
    cardsTotal: m.cardsTotal,
    cardsByLabel: m.cardsByLabel,
    noPriorStatementCount: m.noPriorStatementCount,
    p50MsToCard: m.p50MsToCard,
    p95MsToCard: m.p95MsToCard,
    p50MsToCardWork: m.p50MsToCardWork ?? null,
    p95MsToCardWork: m.p95MsToCardWork ?? null,
    cardsBeatingAnswer: m.cardsBeatingAnswer,
    cardsBeatingAnswerWork: m.cardsBeatingAnswerWork ?? null,
    shareCardsBeatAnswer: m.shareCardsBeatAnswer,
    shareCardsBeatAnswerWork: m.shareCardsBeatAnswerWork ?? null,
    cardsTimedCount: m.cardsTimedCount ?? null,
    stageMs: m.stageMs ?? null,
    stageTtftMs,
    stageCompletionTokensMedian: m.stageCompletionTokensMedian ?? null,
    runSpread: isDemo ? ctx.runSpread : null,
    anyQueueWait: m.anyQueueWait ?? null,
    totalCost: m.totalCost ?? null,
    costPerHearingHour: m.costPerHearingHour ?? null,
    costPerCard: m.costPerCard ?? null,
    tokens: m.tokens,
    modelsServed: m.modelsServed,
  };

  return {
    payload: {
      hearing: {
        packageId: replay.hearing.packageId,
        shrg: replay.hearing.shrg,
        committee: replay.hearing.committee,
        date: replay.hearing.date,
        title: replay.hearing.title,
        hearingName: shortName(replay.hearing.title),
        pdfUrl: replay.hearing.pdfUrl,
        durationSeconds: replay.timeline.durationSeconds,
        clock: replay.timeline.clock ?? "simulated-150wpm",
        scaleFactor: replay.timeline.scaleFactor ?? 1,
        clockSource: replay.timeline.source ?? null,
      },
      events,
      cards,
      transcript,
      metrics,
      accountSavings: ctx.accountSavings,
    },
    templateSwitches,
  };
}

function speakerName(speaker: string): string {
  return speaker.charAt(0).toUpperCase() + speaker.slice(1);
}

async function main(): Promise<void> {
  mkdirSync(outDir, { recursive: true });

  const hearings = readJson<HearingRow[]>(resolve(dataDir, "hearings.json"));
  const hearingByPackage = new Map(hearings.map((h) => [h.packageId, h]));
  const positionsFile = readJson<PositionsFile>(
    resolve(dataDir, "positions", "powell.json"),
  );
  const topicMap = await ensureTopicMap("powell");

  const exportHearings = hearings.map((h) => {
    const row: Record<string, string> = {
      packageId: h.packageId,
      committee: h.committee,
      date: h.date,
      title: h.title,
    };
    if (h.shrg) row.shrg = h.shrg;
    return row;
  });

  interface RunSpreadFile {
    runCount?: number;
    spread?: {
      p50MsToCard?: { min: number | null; max: number | null };
      p95MsToCard?: { min: number | null; max: number | null };
      positionChangedCards?: { min: number | null; max: number | null };
    };
  }
  const runSpreadPath = resolve(dataDir, "evals", "run-spread.json");
  let runSpread: ExportContext["runSpread"] = null;
  if (existsSync(runSpreadPath)) {
    const raw = readJson<RunSpreadFile>(runSpreadPath);
    const p50 = raw.spread?.p50MsToCard;
    const p95 = raw.spread?.p95MsToCard;
    const changed = raw.spread?.positionChangedCards;
    if (
      typeof raw.runCount === "number" &&
      typeof p50?.min === "number" &&
      typeof p50?.max === "number" &&
      typeof changed?.min === "number" &&
      typeof changed?.max === "number"
    ) {
      runSpread = {
        runCount: raw.runCount,
        p50MsToCard: { min: p50.min, max: p50.max },
        p95MsToCard:
          typeof p95?.min === "number" && typeof p95?.max === "number"
            ? { min: p95.min, max: p95.max }
            : null,
        positionChangedCards: { min: changed.min, max: changed.max },
      };
    }
  }

  interface SavingsFile {
    generatedAt?: string;
    queriedAt?: string;
    unchangedSince?: string;
    unchangedSincePrevious?: boolean;
    previousQueriedAt?: string | null;
    range?: { start: string; end: string };
    basis?: unknown;
    total?: unknown;
  }
  const savingsPath = resolve(dataDir, "evals", "savings.json");
  let accountSavings: ExportContext["accountSavings"] = null;
  if (existsSync(savingsPath)) {
    const savings = readJson<SavingsFile>(savingsPath);
    const unchangedSince =
      savings.unchangedSince ??
      (savings.unchangedSincePrevious === true
        ? savings.previousQueriedAt ?? savings.queriedAt ?? savings.generatedAt
        : savings.queriedAt ?? savings.generatedAt);
    accountSavings = {
      generatedAt: savings.generatedAt,
      queriedAt: savings.queriedAt,
      ...(unchangedSince ? { unchangedSince } : {}),
      ...(savings.unchangedSincePrevious === true
        ? {
            unchangedSincePrevious: true,
            previousQueriedAt: savings.previousQueriedAt ?? null,
          }
        : {}),
      range: savings.range ?? null,
      basis: savings.basis ?? null,
      total: savings.total ?? null,
    };
  }

  const ctx: ExportContext = {
    hearings,
    hearingByPackage,
    runSpread,
    accountSavings,
  };

  const positions: {
    topic: string;
    date: string;
    page: number;
    text: string;
    sentenceId: string;
    sentenceIds?: string[];
    sentences?: { id: string; text: string; page: number }[];
    packageId: string;
  }[] = [];
  for (const entry of Object.values(positionsFile.entries)) {
    for (const pos of entry.positions) {
      const row: {
        topic: string;
        date: string;
        page: number;
        text: string;
        sentenceId: string;
        sentenceIds?: string[];
        sentences?: { id: string; text: string; page: number }[];
        packageId: string;
      } = {
        topic: canonicalTopic(pos.topic, topicMap),
        date: entry.date,
        page: pos.page,
        text: pos.text,
        sentenceId: pos.sentenceIds[0] ?? "",
        packageId: entry.packageId,
      };
      if (pos.sentenceIds.length > 1) {
        row.sentenceIds = pos.sentenceIds;
        row.sentences = pos.sentences.map((x) => ({ id: x.id, text: x.text, page: x.page }));
      }
      positions.push(row);
    }
  }

  const write = (name: string, value: unknown): void => {
    writeFileSync(resolve(outDir, name), JSON.stringify(value));
  };

  const manifest: {
    id: string;
    file: string;
    packageId: string;
    speaker: string;
    date: string;
    label: string;
    heldOut: boolean;
    note?: string;
  }[] = [];

  const specs = [DEMO_REPLAY, ...HELD_OUT_REPLAYS];
  for (const spec of specs) {
    const replay = loadFreshReplay(spec.sourceFile);
    const { payload, templateSwitches } = buildReplayPayload(replay, ctx, !spec.heldOut);
    write(spec.outFile, payload);
    const meta = hearingByPackage.get(spec.packageId) ?? replay.hearing;
    const entry: (typeof manifest)[number] = {
      id: spec.id,
      file: spec.outFile,
      packageId: spec.packageId,
      speaker: spec.speaker,
      date: replay.hearing.date,
      label: `${formatWebDate(replay.hearing.date)}: ${meta.committee}, ${speakerName(spec.speaker)}`,
      heldOut: spec.heldOut,
    };
    if (spec.heldOut) entry.note = HELD_OUT_NOTE;
    manifest.push(entry);
    console.log(
      `[export-web] ${spec.outFile}: events ${payload.events.length}, cards ${payload.cards.length}, transcript ${payload.transcript.length}, clock ${payload.hearing.clock}`,
    );
    console.log(
      `[export-web] follow-ups switched to template: ${templateSwitches.length} of ${payload.cards.length}`,
    );
    for (const s of templateSwitches) {
      console.log(`[export-web]   ${s.sentenceId} (${s.label}): ${s.rules.join(", ")}`);
    }
  }
  write("replays.json", manifest);
  write("hearings.json", exportHearings);
  write("positions.json", positions);

  console.log(
    `[export-web] positions ${positions.length}, hearings ${exportHearings.length}, replays ${manifest.length}`,
  );
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
