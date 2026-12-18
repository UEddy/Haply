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

export type FollowUpSource = "model" | "template";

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
  followUpSource: FollowUpSource;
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

const normWs = (s: string): string => s.replace(/\s+/g, " ").trim();

const MONTH_NUMBER: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const MONTH_NAME_PATTERN =
  "January|February|March|April|May|June|July|August|September|October|November|December|Sept|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec";

const QUOTE_PATTERN = /"([^"]*)"|'([^']*)'|“([^”]*)”|‘([^’]*)’/g;

interface QuotedSpan {
  text: string;
  start: number;
  end: number;
}

export function quotedSpans(text: string): QuotedSpan[] {
  const spans: QuotedSpan[] = [];
  const re = new RegExp(QUOTE_PATTERN.source, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const raw = match[0];
    const inner = match[1] ?? match[2] ?? match[3] ?? match[4] ?? "";
    if (raw.startsWith("'")) {
      const open = match.index;
      const close = match.index + raw.length - 1;
      const before = open > 0 ? text[open - 1] : "";
      const after = close + 1 < text.length ? text[close + 1] : "";
      if (/[A-Za-z0-9]/.test(before) || /[A-Za-z0-9]/.test(after)) continue;
    }
    spans.push({ text: inner, start: match.index, end: match.index + raw.length });
  }
  return spans;
}

function extractDates(text: string): string[] {
  const dates: string[] = [];
  for (const match of text.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)) {
    dates.push(`${match[1]}-${match[2]}-${match[3]}`);
  }
  const monthFirst = new RegExp(
    `\\b(${MONTH_NAME_PATTERN})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(\\d{4})\\b`,
    "g",
  );
  for (const match of text.matchAll(monthFirst)) {
    const month = MONTH_NUMBER[match[1].toLowerCase()];
    if (!month) continue;
    dates.push(
      `${match[3]}-${String(month).padStart(2, "0")}-${match[2].padStart(2, "0")}`,
    );
  }
  const dayFirst = new RegExp(
    `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_NAME_PATTERN})\\.?,?\\s+(\\d{4})\\b`,
    "g",
  );
  for (const match of text.matchAll(dayFirst)) {
    const month = MONTH_NUMBER[match[2].toLowerCase()];
    if (!month) continue;
    dates.push(
      `${match[3]}-${String(month).padStart(2, "0")}-${match[1].padStart(2, "0")}`,
    );
  }
  for (const match of text.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/g)) {
    const year = match[3].length === 2 ? `20${match[3]}` : match[3];
    dates.push(
      `${year}-${match[1].padStart(2, "0")}-${match[2].padStart(2, "0")}`,
    );
  }
  return dates;
}

export interface FollowUpCardInput {
  label: string;
  prior: { text: string; date: string; committee: string | null };
  current: { text: string; date: string; committee: string | null };
  latestConsistentText?: string | null;
  modelFollowUp: string;
}

export interface FollowUpOutcome {
  followUp: string;
  followUpSource: FollowUpSource;
  failedRules: string[];
}

function committeeAddress(
  priorCommittee: string | null,
  currentCommittee: string | null,
): string {
  return priorCommittee !== null && priorCommittee === currentCommittee
    ? "you told this committee"
    : "you testified";
}

export function changedFollowUpTemplate(
  priorText: string,
  priorDate: string,
  currentText: string,
  priorCommittee: string | null,
  currentCommittee: string | null,
): string {
  return `On ${priorDate}, ${committeeAddress(priorCommittee, currentCommittee)}: "${priorText}" Today you said: "${currentText}" What changed?`;
}

export function consistentFollowUpTemplate(
  priorText: string,
  priorDate: string,
  priorCommittee: string | null,
  currentCommittee: string | null,
): string {
  return `On ${priorDate}, ${committeeAddress(priorCommittee, currentCommittee)}: "${priorText}" Does that still hold today, and what would change it?`;
}

const TODAY_CLAIM_PATTERN = /\b(today you|you now|now you say|you now say)\b/gi;

const TODAY_CLAIM_STOPWORDS = new Set([
  "today", "you", "your", "now", "say", "says", "said", "saying", "stand",
  "stands", "by", "the", "a", "an", "and", "or", "of", "to", "in", "into",
  "on", "for", "with", "that", "this", "those", "these", "it", "is", "are",
  "was", "were", "be", "been", "we", "our", "they", "their", "he", "she",
  "his", "her", "i", "me", "my", "do", "does", "did", "not", "no", "so",
  "as", "at", "from", "will", "would", "can", "could", "should", "have",
  "has", "had", "what", "when", "where", "which", "who", "how", "why",
  "than", "then", "there", "here", "well", "just", "also", "very", "more",
  "most", "some", "any", "all", "about", "such", "but", "if", "because",
  "while", "up", "down", "out", "over", "under", "again", "once", "only",
  "own", "same", "still",
]);

function claimWordVariants(word: string): string[] {
  const variants = new Set<string>([word]);
  if (word.endsWith("ies") && word.length > 4) variants.add(word.slice(0, -3) + "y");
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) variants.add(word.slice(0, -1));
  if (word.endsWith("ing") && word.length > 5) {
    variants.add(word.slice(0, -3));
    variants.add(word.slice(0, -3) + "e");
  }
  if (word.endsWith("ed") && word.length > 4) {
    variants.add(word.slice(0, -2));
    variants.add(word.slice(0, -2) + "e");
  }
  return [...variants];
}

function claimWords(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  const out: string[] = [];
  for (const t of raw) {
    if (t.length < 2 || TODAY_CLAIM_STOPWORDS.has(t)) continue;
    out.push(t);
  }
  return out;
}

function todayClaimOutsideQuotes(followUp: string, spans: QuotedSpan[], currentText: string): boolean {
  const insideQuote = new Array<boolean>(followUp.length).fill(false);
  for (const span of spans) {
    for (let i = span.start; i < span.end && i < insideQuote.length; i++) insideQuote[i] = true;
  }
  const currentWords = new Set<string>();
  for (const w of claimWords(normWs(currentText))) {
    for (const v of claimWordVariants(w)) currentWords.add(v);
  }
  for (const match of followUp.matchAll(TODAY_CLAIM_PATTERN)) {
    const start = match.index ?? 0;
    if (start >= insideQuote.length || insideQuote[start]) continue;
    // The clause runs to the next sentence-ending punctuation outside quotes.
    let end = followUp.length;
    for (let i = start; i < followUp.length; i++) {
      if (insideQuote[i]) continue;
      if (/[.?!]/.test(followUp[i])) {
        end = i + 1;
        break;
      }
    }
    const clause = followUp.slice(start, end);
    const words = claimWords(clause);
    if (words.length === 0) continue;
    const present = words.filter((w) => claimWordVariants(w).some((v) => currentWords.has(v)));
    if (present.length < words.length / 2) return true;
  }
  return false;
}

export function followUpFailureRules(
  input: FollowUpCardInput,
  followUp: string,
): string[] {
  const rules: string[] = [];
  const normPrior = normWs(input.prior.text);
  const normCurrent = normWs(input.current.text);
  const spans = quotedSpans(followUp);
  const badQuote = spans.some((span) => {
    if (span.text.length <= 20) return false;
    const needle = normWs(span.text);
    return !normPrior.includes(needle) && !normCurrent.includes(needle);
  });
  if (badQuote) rules.push("quote_not_on_card");

  const allowedDates = new Set([input.prior.date, input.current.date]);
  const badDate = extractDates(followUp).some((date) => !allowedDates.has(date));
  if (badDate) rules.push("date_not_on_card");

  if (todayClaimOutsideQuotes(followUp, spans, input.current.text)) {
    rules.push("unquoted_today_claim");
  }

  if (input.label === DISPLAY_LABELS.consistent) {
    let outside = "";
    let cursor = 0;
    for (const span of spans) {
      if (span.start > cursor) outside += followUp.slice(cursor, span.start);
      cursor = span.end;
    }
    if (cursor < followUp.length) outside += followUp.slice(cursor);
    if (
      /\b(changed|no longer|reversed|retire[sd]?|retiring|reconcile[sd]?|reconciling|rais(e|es|ed|ing)|lower(s|ed|ing)?)\b/i.test(
        outside,
      )
    ) {
      rules.push("consistent_asks_what_changed");
    }
  }
  return rules;
}

export function resolveFollowUp(input: FollowUpCardInput): FollowUpOutcome {
  const isChanged = input.label === DISPLAY_LABELS.changed;
  const protectedTexts = [
    input.prior.text,
    input.current.text,
    ...(typeof input.latestConsistentText === "string" && input.latestConsistentText.length > 0
      ? [input.latestConsistentText]
      : []),
  ];
  let candidate = input.modelFollowUp;
  let followUpSource: FollowUpSource = "model";
  const failedRules: string[] = [];

  if (isChanged && !(candidate.includes(input.prior.text) && candidate.includes(input.prior.date))) {
    candidate = changedFollowUpTemplate(
      input.prior.text,
      input.prior.date,
      input.current.text,
      input.prior.committee,
      input.current.committee,
    );
    followUpSource = "template";
    failedRules.push("missing_earlier_quote_or_date");
  } else {
    candidate = cleanModelDashes(candidate, protectedTexts);
    const rules = followUpFailureRules(input, candidate);
    if (rules.length > 0) {
      failedRules.push(...rules);
      candidate = isChanged
        ? changedFollowUpTemplate(
            input.prior.text,
            input.prior.date,
            input.current.text,
            input.prior.committee,
            input.current.committee,
          )
        : consistentFollowUpTemplate(
            input.prior.text,
            input.prior.date,
            input.prior.committee,
            input.current.committee,
          );
      followUpSource = "template";
    }
  }

  return { followUp: candidate, followUpSource, failedRules };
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
      const followUpOutcome = resolveFollowUp({
        label: DISPLAY_LABELS.changed,
        prior: {
          text: resolved.value.sentence.text,
          date: resolved.value.corpus.date,
          committee: resolved.value.corpus.committee,
        },
        current: {
          text: currentSentence.text,
          date: currentCorpus.date,
          committee: currentCorpus.committee,
        },
        latestConsistentText: latest ? latest.sentence.text : null,
        modelFollowUp: judge.followUp,
      });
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
          followUp: followUpOutcome.followUp,
          followUpSource: followUpOutcome.followUpSource,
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
      const followUpOutcome = resolveFollowUp({
        label: DISPLAY_LABELS.consistent,
        prior: {
          text: resolved.value.sentence.text,
          date: resolved.value.corpus.date,
          committee: resolved.value.corpus.committee,
        },
        current: {
          text: currentSentence.text,
          date: currentCorpus.date,
          committee: currentCorpus.committee,
        },
        latestConsistentText: null,
        modelFollowUp: judge.followUp,
      });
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
          followUp: followUpOutcome.followUp,
          followUpSource: followUpOutcome.followUpSource,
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
