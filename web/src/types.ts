export interface TranscriptSentence {
  id: string;
  speaker: string;
  speakerLabel: string;
  text: string;
  page: number;
  tStart: number;
  tEnd: number;
}

export interface CardCurrent {
  text: string;
  page: number;
  date: string;
  hearing: string;
  hearingName: string;
  committee: string | null;
  sentenceId: string;
}

export interface CardPrior {
  text: string;
  page: number;
  date: string;
  hearing: string;
  hearingName: string;
  committee: string | null;
  shrg: string | null;
  govinfoUrl: string;
  sentenceId: string | null;
}

export interface CardLatestConsistent {
  text: string;
  page: number;
  date: string;
  hearing: string;
  hearingName: string;
  committee: string | null;
  shrg: string | null;
  govinfoUrl: string;
  sentenceId: string | null;
}

export interface CardData {
  index: number;
  label: string;
  sentenceId: string;
  current: CardCurrent;
  prior: CardPrior;
  latestConsistent?: CardLatestConsistent | null;
  followUp: string;
  followUpSource?: "model" | "template";
  model: string;
  msToCard: number;
  appearAt: number;
}

export interface ReplayEvent {
  sentenceId: string;
  speaker: string;
  speakerLabel: string;
  text: string;
  page: number;
  tStart: number;
  tEnd: number;
  positional: boolean;
  outcome: string;
  label: string | null;
  model: string;
  ms: number;
  cardIndex: number | null;
  msToCard: number | null;
}

export interface Tokens {
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  calls: number | null;
}

export interface StageTiming {
  median: number | null;
  p95: number | null;
}

export interface StageTtft {
  p50: number | null;
  p95: number | null;
}

export interface RunSpread {
  runCount: number;
  p50MsToCard: { min: number; max: number };
  p95MsToCard: { min: number; max: number } | null;
  positionChangedCards: { min: number; max: number };
}

export interface Metrics {
  sentencesScreened: number | null;
  escalatedCount: number | null;
  escalationRate: number | null;
  cardsTotal: number | null;
  cardsByLabel: Record<string, number | null>;
  noPriorStatementCount: number | null;
  p50MsToCard: number | null;
  p95MsToCard: number | null;
  p50MsToCardWork: number | null;
  p95MsToCardWork: number | null;
  cardsBeatingAnswer: number | null;
  cardsBeatingAnswerWork: number | null;
  shareCardsBeatAnswer: number | null;
  shareCardsBeatAnswerWork: number | null;
  cardsTimedCount: number | null;
  stageMs: Record<string, StageTiming> | null;
  stageTtftMs: { screen: StageTtft; judge: StageTtft; check?: StageTtft | null } | null;
  stageCompletionTokensMedian: {
    screen: number | null;
    judge: number | null;
    check: number | null;
  } | null;
  runSpread: RunSpread | null;
  anyQueueWait: boolean | null;
  totalCost: number | null;
  costPerHearingHour: number | null;
  costPerCard: number | null;
  tokens: Tokens | null;
  modelsServed: Record<string, number> | null;
}

export interface MoneyValue {
  units: number | null;
  nanos: number | null;
  currencyCode: string | null;
  usd: number | null;
}

export interface AccountSavingsTotal {
  costUsd: number | null;
  actualTotalCost: MoneyValue | null;
  baselineCost: MoneyValue | null;
  estimatedSavings: MoneyValue | null;
  estimatedSavingsFraction: number | null;
  cacheHitRateFraction: number | null;
  inputTokens: number;
  cacheReadInputTokens: number;
  cacheWriteInputTokens: number;
  outputTokens: number;
}

export interface AccountSavings {
  generatedAt?: string;
  queriedAt?: string;
  unchangedSince?: string;
  unchangedSincePrevious?: boolean;
  previousQueriedAt?: string | null;
  range: { start: string; end: string } | null;
  basis: unknown;
  total: AccountSavingsTotal | null;
}

export interface HearingInfo {
  packageId: string;
  shrg: string | null;
  committee: string;
  date: string;
  title: string;
  hearingName: string;
  pdfUrl: string;
  durationSeconds: number;
  clock?: "video-length" | "simulated-150wpm";
  scaleFactor?: number;
  clockSource?: string | null;
}

export interface ReplayData {
  hearing: HearingInfo;
  events: ReplayEvent[];
  cards: CardData[];
  transcript: TranscriptSentence[];
  metrics: Metrics;
  accountSavings?: AccountSavings | null;
}

export interface HearingRow {
  packageId: string;
  shrg?: string;
  committee: string;
  date: string;
  title: string;
}

export interface Position {
  topic: string;
  date: string;
  page: number;
  text: string;
  sentenceId: string;
  sentenceIds?: string[];
  sentences?: { id: string; text: string; page: number }[];
  packageId: string;
}

export interface ReplayIndexEntry {
  id: string;
  file: string;
  packageId: string;
  speaker: string;
  date: string;
  label: string;
  heldOut: boolean;
  note?: string;
}
