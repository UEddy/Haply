import { findVerbatim, type Corpus } from "./verify";

export type JudgeLabel = "consistent" | "changed" | "none" | "decline";

export interface JudgeResult {
  label: string;
  priorSentenceId: string | null;
  reason: string;
  followUp: string;
}

export interface CandidateSentence {
  id: string;
  text: string;
  page: number;
}

export interface PriorCandidate {
  sentenceIds: string[];
  sentences: CandidateSentence[];
  text: string;
  page: number;
  hearing: string;
  date: string;
  govinfoUrl: string;
  speaker: string;
  topic: string;
  claim: string;
}

export interface Card {
  label: string;
  current: {
    text: string;
    page: number;
    hearing: string;
    date: string;
  };
  prior: {
    text: string;
    page: number;
    hearing: string;
    date: string;
    govinfoUrl: string;
  };
  followUp: string;
  servedBy: string;
  msToCard: number;
}

export interface CurrentSentence {
  id: string;
  speaker: string;
  text: string;
  page: number;
}

export const DISPLAY_LABELS: Record<string, string> = {
  consistent: "Consistent with the record",
  changed: "Position changed",
};

export type GateResult =
  | { ok: true; card: Card }
  | { ok: false; reason: string };

export interface GateArgs {
  currentCorpus: Corpus;
  priorCorpus: Corpus;
  currentSentence: CurrentSentence;
  candidates: PriorCandidate[];
  judge: JudgeResult;
  speaker: string;
  replayedDate: string;
  servedBy: string;
  msToCard: number;
}

export function gateCard(args: GateArgs): GateResult {
  const {
    currentCorpus,
    priorCorpus,
    currentSentence,
    candidates,
    judge,
    speaker,
    replayedDate,
    servedBy,
    msToCard,
  } = args;

  const display = DISPLAY_LABELS[judge.label];
  if (!display) {
    return { ok: false, reason: `label_not_card:${judge.label}` };
  }

  if (!judge.priorSentenceId) {
    return { ok: false, reason: "missing_prior_sentence_id" };
  }

  const candidate = candidates.find((c) => c.sentenceIds.includes(judge.priorSentenceId as string));
  if (!candidate) {
    return { ok: false, reason: "prior_not_in_candidates" };
  }
  const priorSentence = candidate.sentences.find((s) => s.id === judge.priorSentenceId);
  if (!priorSentence) {
    return { ok: false, reason: "prior_sentence_missing_from_candidate" };
  }

  if (candidate.speaker !== speaker) {
    return { ok: false, reason: "prior_wrong_speaker" };
  }
  if (currentSentence.speaker !== speaker) {
    return { ok: false, reason: "current_wrong_speaker" };
  }

  if (candidate.date >= replayedDate) {
    return { ok: false, reason: "prior_not_before_replayed_date" };
  }
  if (priorCorpus.date >= replayedDate) {
    return { ok: false, reason: "prior_hearing_not_before_replayed_date" };
  }

  const currentMatches = findVerbatim(currentCorpus, speaker, currentSentence.text, ["spoken"]);
  if (!currentMatches || !currentMatches.some((m) => m.id === currentSentence.id)) {
    return { ok: false, reason: "current_not_verbatim" };
  }

  const priorMatches = findVerbatim(priorCorpus, speaker, priorSentence.text, ["spoken"]);
  if (!priorMatches || !priorMatches.some((m) => m.id === priorSentence.id)) {
    return { ok: false, reason: "prior_not_verbatim" };
  }

  return {
    ok: true,
    card: {
      label: display,
      current: {
        text: currentSentence.text,
        page: currentSentence.page,
        hearing: currentCorpus.packageId,
        date: currentCorpus.date,
      },
      prior: {
        text: priorSentence.text,
        page: priorSentence.page,
        hearing: priorCorpus.packageId,
        date: priorCorpus.date,
        govinfoUrl: priorCorpus.pdfUrl,
      },
      followUp: judge.followUp,
      servedBy,
      msToCard,
    },
  };
}
