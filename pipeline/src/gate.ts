import { cleanModelDashes } from "./dashes";
import { findVerbatim, type Corpus } from "./verify";

export type Relation = "consistent" | "changed" | "unrelated";

export interface JudgeRelation {
  priorSentenceId: string;
  relation: string;
}

export interface JudgeResult {
  relations: JudgeRelation[];
  primaryChangedId: string | null;
  primaryConsistentId: string | null;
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

export interface CardPrior {
  text: string;
  page: number;
  hearing: string;
  date: string;
  govinfoUrl: string;
  sentenceId: string;
}

export interface Card {
  label: string;
  current: {
    text: string;
    page: number;
    hearing: string;
    date: string;
  };
  prior: CardPrior;
  latestConsistent: CardPrior | null;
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
  priorCorpus?: Corpus;
  corporaByPackage?: Map<string, Corpus>;
  currentSentence: CurrentSentence;
  candidates: PriorCandidate[];
  judge: JudgeResult;
  speaker: string;
  replayedDate: string;
  servedBy: string;
  msToCard: number;
}

interface ResolvedPrior {
  candidate: PriorCandidate;
  sentence: CandidateSentence;
  corpus: Corpus;
}

type Resolved = { ok: true; value: ResolvedPrior } | { ok: false; reason: string };

function corpusFor(args: GateArgs, hearing: string): Corpus | undefined {
  const fromMap = args.corporaByPackage?.get(hearing);
  if (fromMap) return fromMap;
  if (args.priorCorpus && args.priorCorpus.packageId === hearing) return args.priorCorpus;
  return undefined;
}

function resolvePrior(args: GateArgs, sentenceId: string): Resolved {
  const candidate = args.candidates.find((c) => c.sentenceIds.includes(sentenceId));
  if (!candidate) return { ok: false, reason: "prior_not_in_candidates" };
  const sentence = candidate.sentences.find((s) => s.id === sentenceId);
  if (!sentence) return { ok: false, reason: "prior_sentence_missing_from_candidate" };

  if (candidate.speaker !== args.speaker) {
    return { ok: false, reason: "prior_wrong_speaker" };
  }
  if (candidate.date >= args.replayedDate) {
    return { ok: false, reason: "prior_not_before_replayed_date" };
  }

  const corpus = corpusFor(args, candidate.hearing);
  if (!corpus) return { ok: false, reason: "prior_corpus_missing" };
  if (corpus.date >= args.replayedDate) {
    return { ok: false, reason: "prior_hearing_not_before_replayed_date" };
  }

  const priorMatches = findVerbatim(corpus, args.speaker, sentence.text, ["spoken"]);
  if (!priorMatches || !priorMatches.some((m) => m.id === sentence.id)) {
    return { ok: false, reason: "prior_not_verbatim" };
  }
  return { ok: true, value: { candidate, sentence, corpus } };
}

function toCardPrior(resolved: ResolvedPrior): CardPrior {
  return {
    text: resolved.sentence.text,
    page: resolved.sentence.page,
    hearing: resolved.corpus.packageId,
    date: resolved.corpus.date,
    govinfoUrl: resolved.corpus.pdfUrl,
    sentenceId: resolved.sentence.id,
  };
}

function latestConsistentPrior(args: GateArgs, changedId: string): ResolvedPrior | null {
  const seen = new Set<string>();
  const passing: ResolvedPrior[] = [];
  for (const rel of args.judge.relations ?? []) {
    if (rel.relation !== "consistent") continue;
    if (rel.priorSentenceId === changedId) continue;
    if (seen.has(rel.priorSentenceId)) continue;
    seen.add(rel.priorSentenceId);
    const resolved = resolvePrior(args, rel.priorSentenceId);
    if (resolved.ok) passing.push(resolved.value);
  }
  passing.sort(
    (a, b) =>
      b.corpus.date.localeCompare(a.corpus.date) ||
      b.sentence.page - a.sentence.page ||
      a.sentence.id.localeCompare(b.sentence.id),
  );
  return passing[0] ?? null;
}

function ensureChangedFollowUp(
  followUp: string,
  prior: ResolvedPrior,
  currentSentenceText: string,
  currentCommittee: string,
): string {
  const text = prior.sentence.text;
  const date = prior.corpus.date;
  if (followUp.includes(text) && followUp.includes(date)) return followUp;
  const addressed =
    prior.corpus.committee === currentCommittee
      ? "you told this committee"
      : "you testified";
  return `On ${date}, ${addressed}: "${text}" Today you said: "${currentSentenceText}" What changed?`;
}

function cleanedFollowUp(followUp: string, verbatimSentences: string[]): string {
  return cleanModelDashes(followUp, verbatimSentences.filter((s) => typeof s === "string"));
}

export function gateCard(args: GateArgs): GateResult {
  const {
    currentCorpus,
    currentSentence,
    judge,
    speaker,
    replayedDate,
    servedBy,
    msToCard,
  } = args;

  const changedId = judge.primaryChangedId;
  const consistentId = judge.primaryConsistentId;
  if (!changedId && !consistentId) {
    return { ok: false, reason: "no_primary_id" };
  }

  if (currentSentence.speaker !== speaker) {
    return { ok: false, reason: "current_wrong_speaker" };
  }
  const currentMatches = findVerbatim(currentCorpus, speaker, currentSentence.text, ["spoken"]);
  if (!currentMatches || !currentMatches.some((m) => m.id === currentSentence.id)) {
    return { ok: false, reason: "current_not_verbatim" };
  }

  let changedFailure: string | null = null;
  if (changedId) {
    const resolved = resolvePrior(args, changedId);
    if (resolved.ok) {
      const prior = toCardPrior(resolved.value);
      const latest = latestConsistentPrior(args, changedId);
      return {
        ok: true,
        card: {
          label: DISPLAY_LABELS.changed,
          current: {
            text: currentSentence.text,
            page: currentSentence.page,
            hearing: currentCorpus.packageId,
            date: currentCorpus.date,
          },
          prior,
          latestConsistent: latest ? toCardPrior(latest) : null,
          followUp: cleanedFollowUp(
            ensureChangedFollowUp(
              judge.followUp,
              resolved.value,
              currentSentence.text,
              currentCorpus.committee,
            ),
            [
              resolved.value.sentence.text,
              currentSentence.text,
              ...(latest ? [latest.sentence.text] : []),
            ],
          ),
          servedBy,
          msToCard,
        },
      };
    }
    changedFailure = resolved.reason;
  }

  if (consistentId) {
    const resolved = resolvePrior(args, consistentId);
    if (resolved.ok) {
      return {
        ok: true,
        card: {
          label: DISPLAY_LABELS.consistent,
          current: {
            text: currentSentence.text,
            page: currentSentence.page,
            hearing: currentCorpus.packageId,
            date: currentCorpus.date,
          },
          prior: toCardPrior(resolved.value),
          latestConsistent: null,
          followUp: cleanedFollowUp(judge.followUp, [
            resolved.value.sentence.text,
            currentSentence.text,
          ]),
          servedBy,
          msToCard,
        },
      };
    }
    if (!changedFailure) return { ok: false, reason: resolved.reason };
  }

  if (changedFailure) return { ok: false, reason: changedFailure };
  return { ok: false, reason: "no_primary_id" };
}
