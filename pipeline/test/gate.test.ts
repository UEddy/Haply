import { describe, expect, it } from "vitest";
import { gateCard, type PriorCandidate } from "../src/gate";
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
    committee: "Senate Banking",
    title: "Test hearing",
    date: opts.date,
    pdfUrl: `https://www.govinfo.gov/content/pkg/${opts.packageId}/pdf/${opts.packageId}.pdf`,
    pages: [],
    turns: [turn],
    sentences,
  };
}

const currentCorpus = makeCorpus({
  packageId: "CHRG-117shrg52248",
  date: "2021-11-30",
  speaker: "powell",
  sentences: [
    {
      id: "cur-s1",
      text: "I think it is probably a good time to retire that word and try to explain more clearly what we mean.",
      page: 11,
    },
  ],
});

const priorCorpus = makeCorpus({
  packageId: "CHRG-117shrg48918",
  date: "2021-07-15",
  speaker: "powell",
  sentences: [
    {
      id: "prior-s1",
      text: "And we think that those things are clearly temporary.",
      page: 42,
    },
  ],
});

function candidate(overrides: Partial<PriorCandidate> = {}): PriorCandidate {
  return {
    sentenceIds: ["prior-s1"],
    sentences: [
      {
        id: "prior-s1",
        text: "And we think that those things are clearly temporary.",
        page: 42,
      },
    ],
    text: "And we think that those things are clearly temporary.",
    page: 42,
    hearing: "CHRG-117shrg48918",
    date: "2021-07-15",
    govinfoUrl: priorCorpus.pdfUrl,
    speaker: "powell",
    topic: "inflation persistence",
    claim: "Inflation pressure is temporary.",
    ...overrides,
  };
}

const baseArgs = {
  currentCorpus,
  priorCorpus,
  currentSentence: {
    id: "cur-s1",
    speaker: "powell",
    text: "I think it is probably a good time to retire that word and try to explain more clearly what we mean.",
    page: 11,
  },
  candidates: [candidate()],
  speaker: "powell",
  replayedDate: "2021-11-30",
  servedBy: "test-model",
  msToCard: 1234,
};

describe("gateCard", () => {
  it("accepts a valid changed card with verbatim quotes from an earlier hearing", () => {
    const res = gateCard({
      ...baseArgs,
      judge: {
        label: "changed",
        priorSentenceId: "prior-s1",
        reason: "The earlier statement called inflation temporary.",
        followUp: "On 2021-07-15, you said those things are clearly temporary. What changed?",
      },
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.label).toBe("Position changed");
      expect(res.card.prior.text).toBe("And we think that those things are clearly temporary.");
      expect(res.card.prior.date).toBe("2021-07-15");
      expect(res.card.prior.govinfoUrl).toBe(priorCorpus.pdfUrl);
      expect(res.card.servedBy).toBe("test-model");
      expect(res.card.msToCard).toBe(1234);
    }
  });

  it("accepts a valid consistent card", () => {
    const res = gateCard({
      ...baseArgs,
      judge: {
        label: "consistent",
        priorSentenceId: "prior-s1",
        reason: "Same position.",
        followUp: "On 2021-07-15, you said those things are clearly temporary. Is that still your view?",
      },
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.card.label).toBe("Consistent with the record");
  });

  it("rejects a card whose prior quote is not verbatim", () => {
    const badCandidate = candidate({
      sentences: [
        {
          id: "prior-s1",
          text: "And we think that those things are clearly temporary, honestly.",
          page: 42,
        },
      ],
      text: "And we think that those things are clearly temporary, honestly.",
    });
    const res = gateCard({
      ...baseArgs,
      candidates: [badCandidate],
      judge: {
        label: "changed",
        priorSentenceId: "prior-s1",
        reason: "Changed.",
        followUp: "On 2021-07-15 you said something different.",
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("prior_not_verbatim");
  });

  it("rejects a card whose current quote is not verbatim", () => {
    const res = gateCard({
      ...baseArgs,
      currentSentence: {
        ...baseArgs.currentSentence,
        text: "I think it is probably a good time to retire that word entirely.",
      },
      judge: {
        label: "changed",
        priorSentenceId: "prior-s1",
        reason: "Changed.",
        followUp: "On 2021-07-15 you said something different.",
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("current_not_verbatim");
  });

  it("rejects a prior from a date after the replayed hearing", () => {
    const laterCandidate = candidate({ date: "2022-06-22", hearing: "CHRG-117shrg55794" });
    const laterCorpus = makeCorpus({
      packageId: "CHRG-117shrg55794",
      date: "2022-06-22",
      speaker: "powell",
      sentences: [
        {
          id: "prior-s1",
          text: "And we think that those things are clearly temporary.",
          page: 12,
        },
      ],
    });
    const res = gateCard({
      ...baseArgs,
      priorCorpus: laterCorpus,
      candidates: [laterCandidate],
      judge: {
        label: "changed",
        priorSentenceId: "prior-s1",
        reason: "Changed.",
        followUp: "On 2022-06-22 you said something different.",
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("prior_not_before_replayed_date");
  });

  it("rejects a prior from a different speaker", () => {
    const otherSpeakerCandidate = candidate({ speaker: "yellen" });
    const res = gateCard({
      ...baseArgs,
      candidates: [otherSpeakerCandidate],
      judge: {
        label: "changed",
        priorSentenceId: "prior-s1",
        reason: "Changed.",
        followUp: "On 2021-07-15 you said something different.",
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("prior_wrong_speaker");
  });

  it("rejects a prior sentence id that is not in the candidate list", () => {
    const res = gateCard({
      ...baseArgs,
      judge: {
        label: "changed",
        priorSentenceId: "not-a-candidate",
        reason: "Changed.",
        followUp: "On 2021-07-15 you said something different.",
      },
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("prior_not_in_candidates");
  });

  it("rejects none and decline labels", () => {
    for (const label of ["none", "decline"]) {
      const res = gateCard({
        ...baseArgs,
        judge: {
          label,
          priorSentenceId: "prior-s1",
          reason: "Not a card.",
          followUp: "",
        },
      });
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.reason).toBe(`label_not_card:${label}`);
    }
  });
});
