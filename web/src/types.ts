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

export interface Metrics {
  sentencesScreened: number | null;
  escalatedCount: number | null;
  escalationRate: number | null;
  cardsTotal: number | null;
  cardsByLabel: Record<string, number | null>;
  noPriorStatementCount: number | null;
  p50MsToCard: number | null;
  p95MsToCard: number | null;
  cardsBeatingAnswer: number | null;
  shareCardsBeatAnswer: number | null;
  tokens: Tokens | null;
  modelsServed: Record<string, number> | null;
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
}

export interface ReplayData {
  hearing: HearingInfo;
  events: ReplayEvent[];
  cards: CardData[];
  transcript: TranscriptSentence[];
  metrics: Metrics;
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
