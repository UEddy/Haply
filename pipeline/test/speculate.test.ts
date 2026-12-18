import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CallRecord, ChatOptions } from "../src/nexus";

// Fixed fake model outputs. The mock replaces chatJson only; every other
// export of nexus is the real one. The fake distinguishes the screen, judge
// and check prompts and records every call so the two paths can be compared
// on identical model outputs.
const fake = vi.hoisted(() => ({
  judgePick: "p1-s1" as string | null,
  judgeConsistent: null as string | null,
  calls: [] as { kind: string; priorSentenceId: string | null; body: unknown }[],
}));

vi.mock("../src/nexus", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/nexus")>();
  return {
    ...actual,
    chatJson: async (opts: ChatOptions) => {
      const system = opts.messages[0]?.content ?? "";
      const user = opts.messages[1]?.content ?? "";
      const record: CallRecord = {
        tag: opts.tag ?? "call",
        modelRequested: "auto",
        modelServed: "fake-model",
        promptTokens: 100,
        completionTokens: 100,
        totalTokens: 200,
        ms: 10,
        queueMs: 0,
        ttftMs: 5,
        cost: 0.001,
        finishReason: "stop",
        cached: false,
      };
      const attempts = [record];
      if (system.includes("screen testimony sentences")) {
        fake.calls.push({ kind: "screen", priorSentenceId: null, body: opts });
        return { ...record, content: "{}", data: { positional: true, topics: ["inflation"] }, attempts };
      }
      if (system.includes("compare a speaker only with their own earlier sworn words")) {
        fake.calls.push({ kind: "judge", priorSentenceId: null, body: opts });
        const data = {
          relations: fake.judgePick
            ? [{ priorSentenceId: fake.judgePick, relation: "changed" }]
            : [],
          primaryChangedId: fake.judgePick,
          primaryConsistentId: fake.judgeConsistent,
          reason: "fixed fake reason",
          followUp: "fixed fake follow-up",
        };
        return { ...record, content: "{}", data, attempts };
      }
      if (system.includes("compare an earlier and a current statement by the same speaker")) {
        const priorTexts: Record<string, string> = {
          "We think prices will be temporary.": "p1-s1",
          "The effects will be short-lived.": "p1-s2",
          "Inflation will fade quickly.": "p2-s1",
          "We expect relief soon.": "p2-s2",
          "Supply will normalize.": "p3-s1",
        };
        const phrases: Record<string, string> = {
          "p1-s1": "temporary",
          "p1-s2": "short-lived",
          "p2-s1": "fade quickly",
          "p2-s2": "relief soon",
          "p3-s1": "normalize",
        };
        // The prior sentence is the last bullet line of the earlier block;
        // earlier bullets are its context and may hold other fixture texts.
        const earlierStart = user.indexOf("Earlier statement");
        const earlierEnd = user.indexOf("Question asked");
        const lines = user
          .slice(earlierStart, earlierEnd)
          .split("\n")
          .filter((l) => l.startsWith("- "));
        const lastLine = lines.length > 0 ? lines[lines.length - 1].slice(2) : "";
        const priorId = priorTexts[lastLine] ?? null;
        fake.calls.push({ kind: "check", priorSentenceId: priorId, body: opts });
        const data = {
          earlierKind: "view",
          currentStatesView: true,
          wordingOnly: false,
          relation: "revised",
          earlierPhrase: priorId ? phrases[priorId] : "temporary",
          currentPhrase: "persist",
          reason: "fixed fake check reason",
        };
        return { ...record, content: "{}", data, attempts };
      }
      throw new Error(`Unexpected prompt in fake chatJson: ${system.slice(0, 60)}`);
    },
  };
});

import {
  SPECULATIVE_CHECK_COUNT,
  processSentence,
  type FlatPosition,
} from "../src/match";
import { buildRequestBody } from "../src/nexus";
import type { Corpus, Sentence, Turn } from "../src/verify";

function makeCorpus(opts: {
  packageId: string;
  date: string;
  speaker: string;
  sentences: { id: string; text: string; page: number }[];
}): Corpus {
  const turnId = `${opts.packageId}-t0001`;
  const turn: Turn = {
    id: turnId,
    speaker: opts.speaker,
    speakerLabel: opts.speaker,
    speakerRole: "witness",
    kind: "spoken",
    page: opts.sentences[0]?.page ?? 1,
    text: opts.sentences.map((s) => s.text).join(" "),
  };
  const sentences: Sentence[] = opts.sentences.map((s, i) => ({
    id: s.id,
    turnId,
    speaker: opts.speaker,
    page: s.page,
    text: s.text,
    start: i * 10,
    end: i * 10 + 10,
  }));
  return {
    packageId: opts.packageId,
    shrg: null,
    committee: "Test hearing",
    title: "Test hearing",
    date: opts.date,
    pdfUrl: `https://example.gov/${opts.packageId}.pdf`,
    pages: [],
    turns: [turn],
    sentences,
  };
}

const currentCorpus = makeCorpus({
  packageId: "SYN-CUR",
  date: "2022-01-01",
  speaker: "powell",
  sentences: [{ id: "cur-s1", text: "Prices will persist.", page: 1 }],
});

const priorCorpora = [
  makeCorpus({
    packageId: "SYN-P1",
    date: "2021-06-01",
    speaker: "powell",
    sentences: [
      { id: "p1-s1", text: "We think prices will be temporary.", page: 10 },
      { id: "p1-s2", text: "The effects will be short-lived.", page: 10 },
    ],
  }),
  makeCorpus({
    packageId: "SYN-P2",
    date: "2021-09-01",
    speaker: "powell",
    sentences: [
      { id: "p2-s1", text: "Inflation will fade quickly.", page: 3 },
      { id: "p2-s2", text: "We expect relief soon.", page: 3 },
    ],
  }),
  makeCorpus({
    packageId: "SYN-P3",
    date: "2021-10-01",
    speaker: "powell",
    sentences: [{ id: "p3-s1", text: "Supply will normalize.", page: 5 }],
  }),
];

const positions: FlatPosition[] = [
  {
    speaker: "powell",
    topic: "inflation",
    claim: "Claim one",
    sentenceIds: ["p1-s1", "p1-s2"],
    sentences: [
      { id: "p1-s1", text: "We think prices will be temporary.", page: 10 },
      { id: "p1-s2", text: "The effects will be short-lived.", page: 10 },
    ],
    text: "We think prices will be temporary. The effects will be short-lived.",
    page: 10,
    hearing: "SYN-P1",
    date: "2021-06-01",
    govinfoUrl: "https://example.gov/SYN-P1.pdf",
    turnId: "SYN-P1-t0001",
  },
  {
    speaker: "powell",
    topic: "inflation",
    claim: "Claim two",
    sentenceIds: ["p2-s1", "p2-s2"],
    sentences: [
      { id: "p2-s1", text: "Inflation will fade quickly.", page: 3 },
      { id: "p2-s2", text: "We expect relief soon.", page: 3 },
    ],
    text: "Inflation will fade quickly. We expect relief soon.",
    page: 3,
    hearing: "SYN-P2",
    date: "2021-09-01",
    govinfoUrl: "https://example.gov/SYN-P2.pdf",
    turnId: "SYN-P2-t0001",
  },
  {
    speaker: "powell",
    topic: "inflation",
    claim: "Claim three",
    sentenceIds: ["p3-s1"],
    sentences: [{ id: "p3-s1", text: "Supply will normalize.", page: 5 }],
    text: "Supply will normalize.",
    page: 5,
    hearing: "SYN-P3",
    date: "2021-10-01",
    govinfoUrl: "https://example.gov/SYN-P3.pdf",
    turnId: "SYN-P3-t0001",
  },
];

const corporaByPackage = new Map<string, Corpus>([
  [currentCorpus.packageId, currentCorpus],
  ...priorCorpora.map((c) => [c.packageId, c] as const),
]);

async function run(speculate: boolean) {
  const sentence = currentCorpus.sentences[0];
  return processSentence({
    speaker: "powell",
    currentCorpus,
    corporaByPackage,
    sentence,
    contextSentences: [],
    question: "What is your outlook?",
    positions,
    topics: ["inflation"],
    replayDate: "2022-01-01",
    noScreen: true,
    speculate,
  });
}

const labelOf = (p: Awaited<ReturnType<typeof run>>): string => p.card?.label ?? p.outcome;

beforeEach(() => {
  fake.calls.length = 0;
  fake.judgePick = "p1-s1";
  fake.judgeConsistent = null;
});

describe("speculative checks (task 006b)", () => {
  it("retrieves the fixture candidates in the expected order", async () => {
    const p = await run(false);
    expect(p.candidates.map((c) => c.hearing)).toEqual(["SYN-P1", "SYN-P3", "SYN-P2"]);
  });

  it("produces identical labels when the judge picks a speculated sentence, and uses the speculative check", async () => {
    fake.judgePick = "p1-s2"; // flattened retrieval rank 2, within the top 3
    const seq = await run(false);
    const seqCheckCalls = fake.calls.filter((c) => c.kind === "check");
    expect(seqCheckCalls.length).toBe(1);
    expect(seqCheckCalls[0].priorSentenceId).toBe("p1-s2");
    fake.calls.length = 0;
    const spec = await run(true);
    expect(labelOf(seq)).toBe("Position changed");
    expect(labelOf(spec)).toBe(labelOf(seq));
    expect(spec.card?.prior.sentenceId).toBe(seq.card?.prior.sentenceId);
    expect(spec.card?.prior.text).toBe(seq.card?.prior.text);
    expect(spec.card?.followUp).toBe(seq.card?.followUp);
    expect(spec.card?.label).toBe("Position changed");
    expect(spec.check?.relation).toBe("revised");
    expect(spec.check?.earlierPhrase).toBe(seq.check?.earlierPhrase);
    // Speculative path: the top-3 checks ran and the one on the judge's pick
    // was reused; no extra sequential check was made after the judge.
    const specCheckCalls = fake.calls.filter((c) => c.kind === "check");
    expect(specCheckCalls.length).toBe(SPECULATIVE_CHECK_COUNT);
    expect(specCheckCalls.map((c) => c.priorSentenceId).sort()).toEqual(
      ["p1-s1", "p1-s2", "p3-s1"].sort(),
    );
    expect(spec.speculativeChecks).toEqual({
      started: SPECULATIVE_CHECK_COUNT,
      used: true,
      discarded: SPECULATIVE_CHECK_COUNT - 1,
      discardedAttempts: SPECULATIVE_CHECK_COUNT - 1,
      discardedMsAll: (SPECULATIVE_CHECK_COUNT - 1) * 10,
      discardedTokensAll: (SPECULATIVE_CHECK_COUNT - 1) * 200,
      discardedCostAll: (SPECULATIVE_CHECK_COUNT - 1) * 0.001,
    });
  });

  it("produces identical labels when the judge picks outside the speculated sentences, and runs the check after the judge", async () => {
    fake.judgePick = "p2-s1"; // flattened retrieval rank 4, outside the top 3
    const seq = await run(false);
    const seqCheckCalls = fake.calls.filter((c) => c.kind === "check").length;
    expect(seqCheckCalls).toBe(1);
    fake.calls.length = 0;
    const spec = await run(true);
    expect(labelOf(spec)).toBe(labelOf(seq));
    expect(spec.card?.prior.sentenceId).toBe(seq.card?.prior.sentenceId);
    expect(spec.card?.followUp).toBe(seq.card?.followUp);
    expect(spec.check?.relation).toBe(seq.check?.relation);
    // Speculative checks on the top 3 ran, then a sequential check on p2-s1.
    const specCheckCalls = fake.calls.filter((c) => c.kind === "check");
    expect(specCheckCalls.length).toBe(SPECULATIVE_CHECK_COUNT + 1);
    expect(specCheckCalls.filter((c) => c.priorSentenceId === "p2-s1").length).toBe(1);
    expect(spec.speculativeChecks?.started).toBe(SPECULATIVE_CHECK_COUNT);
    expect(spec.speculativeChecks?.used).toBe(false);
    expect(spec.speculativeChecks?.discarded).toBe(SPECULATIVE_CHECK_COUNT);
  });

  it("sends byte-identical check request bodies on both paths", async () => {
    fake.judgePick = "p1-s2";
    const seq = await run(false);
    const seqCheckCall = fake.calls.find((c) => c.kind === "check");
    expect(seqCheckCall).toBeDefined();
    expect(seq.card?.label).toBe("Position changed");
    fake.calls.length = 0;
    await run(true);
    const specCheckCall = fake.calls.find(
      (c) => c.kind === "check" && c.priorSentenceId === "p1-s2",
    );
    expect(specCheckCall).toBeDefined();
    // The request body (not the tag) is what is sent and cached, so the two
    // paths must produce identical bodies for the same prior sentence.
    expect(JSON.stringify(buildRequestBody(specCheckCall!.body as ChatOptions))).toBe(
      JSON.stringify(buildRequestBody(seqCheckCall!.body as ChatOptions)),
    );
  });

  it("discards every speculative check, with no card change, when the judge returns no changed id", async () => {
    fake.judgePick = null;
    fake.judgeConsistent = "p2-s1";
    const seq = await run(false);
    const spec = await run(true);
    expect(labelOf(seq)).toBe("Consistent with the record");
    expect(labelOf(spec)).toBe(labelOf(seq));
    expect(spec.card?.prior.sentenceId).toBe(seq.card?.prior.sentenceId);
    expect(spec.check).toBeNull();
    expect(seq.check).toBeNull();
    expect(spec.speculativeChecks?.used).toBe(false);
    expect(spec.speculativeChecks?.discarded).toBe(SPECULATIVE_CHECK_COUNT);
  });
});
