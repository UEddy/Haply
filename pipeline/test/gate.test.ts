import { describe, expect, it } from "vitest";
import {
  followUpFailureRules,
  gateCard,
  resolveFollowUp,
  type FollowUpCardInput,
  type JudgeResult,
  type PriorCandidate,
} from "../src/gate";
import type { Corpus, Sentence, Turn } from "../src/verify";

function makeCorpus(opts: {
  packageId: string;
  date: string;
  speaker: string;
  committee?: string;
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
    committee: opts.committee ?? "Senate Banking",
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

const consistentCorpus = makeCorpus({
  packageId: "CHRG-117shrg52157",
  date: "2021-09-28",
  speaker: "powell",
  sentences: [
    {
      id: "consistent-s1",
      text: "We do believe that it will.",
      page: 11,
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

function consistentCandidate(): PriorCandidate {
  return {
    sentenceIds: ["consistent-s1"],
    sentences: [
      {
        id: "consistent-s1",
        text: "We do believe that it will.",
        page: 11,
      },
    ],
    text: "We do believe that it will.",
    page: 11,
    hearing: "CHRG-117shrg52157",
    date: "2021-09-28",
    govinfoUrl: consistentCorpus.pdfUrl,
    speaker: "powell",
    topic: "inflation persistence",
    claim: "Inflation will come down.",
  };
}

function judge(overrides: Partial<JudgeResult> = {}): JudgeResult {
  return {
    relations: [{ priorSentenceId: "prior-s1", relation: "changed" }],
    primaryChangedId: "prior-s1",
    primaryConsistentId: null,
    reason: "The earlier statement called inflation temporary.",
    followUp: "On 2021-07-15, you said those things are clearly temporary. What changed?",
    ...overrides,
  };
}

const baseArgs = {
  currentCorpus,
  priorCorpus,
  corporaByPackage: new Map([
    [priorCorpus.packageId, priorCorpus],
    [consistentCorpus.packageId, consistentCorpus],
  ]),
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
    const res = gateCard({ ...baseArgs, judge: judge() });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.label).toBe("Position changed");
      expect(res.card.prior.text).toBe("And we think that those things are clearly temporary.");
      expect(res.card.prior.date).toBe("2021-07-15");
      expect(res.card.prior.govinfoUrl).toBe(priorCorpus.pdfUrl);
      expect(res.card.servedBy).toBe("test-model");
      expect(res.card.msToCard).toBe(1234);
      expect(res.card.latestConsistent).toBeNull();
    }
  });

  it("carries the most recent consistent prior on a changed card", () => {
    const res = gateCard({
      ...baseArgs,
      candidates: [candidate(), consistentCandidate()],
      judge: judge({
        relations: [
          { priorSentenceId: "prior-s1", relation: "changed" },
          { priorSentenceId: "consistent-s1", relation: "consistent" },
        ],
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.latestConsistent).not.toBeNull();
      expect(res.card.latestConsistent!.date).toBe("2021-09-28");
      expect(res.card.latestConsistent!.page).toBe(11);
      expect(res.card.latestConsistent!.text).toBe("We do believe that it will.");
    }
  });

  it("quotes the changed prior exactly and names its date in the follow-up", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({ followUp: "What changed since then?" }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUp).toContain("And we think that those things are clearly temporary.");
      expect(res.card.followUp).toContain("2021-07-15");
    }
  });

  it("uses the exact fallback follow-up with both sentences when the judge follow-up lacks the earlier sentence and date", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({ followUp: "What changed since then?" }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUp).toBe(
        'On 2021-07-15, you told this committee: "And we think that those things are clearly temporary." Today you said: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." What changed?',
      );
    }
  });

  it("says you testified in the fallback when the earlier hearing was before a different committee", () => {
    const otherCommitteeCorpus = makeCorpus({
      packageId: "CHRG-117shrg48918",
      date: "2021-07-15",
      speaker: "powell",
      committee: "House Financial Services",
      sentences: [
        {
          id: "prior-s1",
          text: "And we think that those things are clearly temporary.",
          page: 42,
        },
      ],
    });
    const res = gateCard({
      ...baseArgs,
      priorCorpus: otherCommitteeCorpus,
      corporaByPackage: new Map([
        [otherCommitteeCorpus.packageId, otherCommitteeCorpus],
        [consistentCorpus.packageId, consistentCorpus],
      ]),
      judge: judge({ followUp: "What changed since then?" }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUp).toBe(
        'On 2021-07-15, you testified: "And we think that those things are clearly temporary." Today you said: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." What changed?',
      );
    }
  });

  it("cleans model dashes in the follow-up but keeps a quoted verbatim sentence unchanged", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        followUp:
          "On 2021-07-15 you said, 'And we think that those things are clearly temporary.' Prices rose 5–7 percent—what changed?",
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUp).toBe(
        "On 2021-07-15 you said, 'And we think that those things are clearly temporary.' Prices rose 5-7 percent. What changed?",
      );
    }
  });

  it("accepts a valid consistent card", () => {
    const res = gateCard({
      ...baseArgs,
      candidates: [consistentCandidate()],
      judge: judge({
        relations: [{ priorSentenceId: "consistent-s1", relation: "consistent" }],
        primaryChangedId: null,
        primaryConsistentId: "consistent-s1",
        reason: "Same position.",
        followUp:
          "On 2021-09-28, you said we do believe that it will. Is that still your view?",
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.card.label).toBe("Consistent with the record");
  });

  it("falls back to a consistent card when the changed primary fails the gate", () => {
    const res = gateCard({
      ...baseArgs,
      candidates: [candidate(), consistentCandidate()],
      judge: judge({
        relations: [
          { priorSentenceId: "prior-s1", relation: "changed" },
          { priorSentenceId: "consistent-s1", relation: "consistent" },
        ],
        primaryChangedId: "missing-id",
        primaryConsistentId: "consistent-s1",
      }),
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
      judge: judge({ followUp: "On 2021-07-15 you said something different." }),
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
      judge: judge({ followUp: "On 2021-07-15 you said something different." }),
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
      corporaByPackage: new Map([[laterCorpus.packageId, laterCorpus]]),
      candidates: [laterCandidate],
      judge: judge({ followUp: "On 2022-06-22 you said something different." }),
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("prior_not_before_replayed_date");
  });

  it("rejects a prior from a different speaker", () => {
    const otherSpeakerCandidate = candidate({ speaker: "yellen" });
    const res = gateCard({
      ...baseArgs,
      candidates: [otherSpeakerCandidate],
      judge: judge({ followUp: "On 2021-07-15 you said something different." }),
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("prior_wrong_speaker");
  });

  it("rejects a prior sentence id that is not in the candidate list", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        primaryChangedId: "not-a-candidate",
        followUp: "On 2021-07-15 you said something different.",
      }),
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("prior_not_in_candidates");
  });

  it("rejects a card with neither primary id", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        relations: [{ priorSentenceId: "prior-s1", relation: "unrelated" }],
        primaryChangedId: null,
        primaryConsistentId: null,
        reason: "Unrelated.",
        followUp: "",
      }),
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.reason).toBe("no_primary_id");
  });

  it("marks a valid model follow-up with followUpSource model", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        followUp:
          "On 2021-07-15 you said, 'And we think that those things are clearly temporary.' What changed?",
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.card.followUpSource).toBe("model");
  });

  it("replaces a changed follow-up that quotes a sentence not on the card", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        followUp:
          'On 2021-07-15 you said, "And we think that those things are clearly temporary." Earlier you said, "This sentence is definitely not anywhere on the card." What changed?',
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUpSource).toBe("template");
      expect(res.card.followUp).toBe(
        'On 2021-07-15, you told this committee: "And we think that those things are clearly temporary." Today you said: "I think it is probably a good time to retire that word and try to explain more clearly what we mean." What changed?',
      );
    }
  });

  it("replaces a follow-up that names Sep 28, 2021 on a Jul 15, 2021 prior", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        followUp:
          'On Sep 28, 2021 you said, "And we think that those things are clearly temporary." What changed?',
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUpSource).toBe("template");
      expect(res.card.followUp).toContain("On 2021-07-15,");
      expect(res.card.followUp).not.toContain("Sep 28");
    }
  });

  it("replaces a consistent follow-up that asks what changed with the consistent template", () => {
    const res = gateCard({
      ...baseArgs,
      candidates: [consistentCandidate()],
      judge: judge({
        relations: [{ priorSentenceId: "consistent-s1", relation: "consistent" }],
        primaryChangedId: null,
        primaryConsistentId: "consistent-s1",
        reason: "Same position.",
        followUp:
          'On 2021-09-28 you said, "We do believe that it will." What changed in your assessment?',
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUpSource).toBe("template");
      expect(res.card.followUp).toBe(
        'On 2021-09-28, you told this committee: "We do believe that it will." Does that still hold today, and what would change it?',
      );
    }
  });

  it("replaces a consistent follow-up that quotes a sentence not on the card", () => {
    const res = gateCard({
      ...baseArgs,
      candidates: [consistentCandidate()],
      judge: judge({
        relations: [{ priorSentenceId: "consistent-s1", relation: "consistent" }],
        primaryChangedId: null,
        primaryConsistentId: "consistent-s1",
        reason: "Same position.",
        followUp:
          'On 2021-09-28 you said, "A quote that is not on the card at all." Is that still your view?',
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUpSource).toBe("template");
      expect(res.card.followUp).toBe(
        'On 2021-09-28, you told this committee: "We do believe that it will." Does that still hold today, and what would change it?',
      );
    }
  });

  it("uses you testified in the consistent template for a different committee", () => {
    const otherCommitteeCorpus = makeCorpus({
      packageId: "CHRG-117shrg52157",
      date: "2021-09-28",
      speaker: "powell",
      committee: "House Financial Services",
      sentences: [
        { id: "consistent-s1", text: "We do believe that it will.", page: 11 },
      ],
    });
    const res = gateCard({
      ...baseArgs,
      candidates: [consistentCandidate()],
      priorCorpus: otherCommitteeCorpus,
      corporaByPackage: new Map([[otherCommitteeCorpus.packageId, otherCommitteeCorpus]]),
      judge: judge({
        relations: [{ priorSentenceId: "consistent-s1", relation: "consistent" }],
        primaryChangedId: null,
        primaryConsistentId: "consistent-s1",
        reason: "Same position.",
        followUp:
          'On 2021-09-28 you said, "We do believe that it will." What changed?',
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUpSource).toBe("template");
      expect(res.card.followUp).toBe(
        'On 2021-09-28, you testified: "We do believe that it will." Does that still hold today, and what would change it?',
      );
    }
  });
});

const consistentInput = (currentText: string): FollowUpCardInput => ({
  label: "Consistent with the record",
  prior: {
    text: "We would continue to add accommodation, not subtract it, until well into the middle of next year.",
    date: "2021-09-28",
    committee: "Senate Banking",
  },
  current: { text: currentText, date: "2021-11-30", committee: "Senate Banking" },
  latestConsistentText: null,
  modelFollowUp: "",
});

describe("followUpFailureRules: widened Consistent rule (task 006b)", () => {
  it("replaces a consistent follow-up that asks how to reconcile", () => {
    const input = consistentInput("Yes.");
    input.modelFollowUp =
      'On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." How do you reconcile that with the pace of tapering you described today?';
    const outcome = resolveFollowUp(input);
    expect(outcome.followUpSource).toBe("template");
    expect(outcome.failedRules).toContain("consistent_asks_what_changed");
    expect(outcome.followUp).toBe(
      'On 2021-09-28, you told this committee: "We would continue to add accommodation, not subtract it, until well into the middle of next year." Does that still hold today, and what would change it?',
    );
  });

  it("replaces a consistent follow-up that asks what led the speaker to raise an assessment", () => {
    const input = consistentInput("Yes.");
    input.modelFollowUp =
      'On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." What led you to raise your assessment of inflation pressures?';
    const outcome = resolveFollowUp(input);
    expect(outcome.followUpSource).toBe("template");
    expect(outcome.failedRules).toContain("consistent_asks_what_changed");
  });

  it("replaces a consistent follow-up that asks why the speaker lowered an assessment", () => {
    const input = consistentInput("Yes.");
    input.modelFollowUp =
      'On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." Why did you lower your assessment of growth?';
    const outcome = resolveFollowUp(input);
    expect(outcome.followUpSource).toBe("template");
    expect(outcome.failedRules).toContain("consistent_asks_what_changed");
  });

  it("keeps a changed follow-up that asks how to reconcile", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        followUp:
          'On 2021-07-15 you said, "And we think that those things are clearly temporary." Today you say they are not. How do you reconcile those statements?',
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.card.followUpSource).toBe("model");
      expect(res.card.followUp).toContain("How do you reconcile those statements?");
    }
  });
});

describe("followUpFailureRules: unquoted claims about today (task 006b)", () => {
  it("replaces a follow-up that says what the speaker stands by today when the current sentence does not carry it", () => {
    const input = consistentInput("Yes.");
    input.modelFollowUp =
      "Today you stand by inflation pressures lingering well into next year.";
    const outcome = resolveFollowUp(input);
    expect(outcome.followUpSource).toBe("template");
    expect(outcome.failedRules).toContain("unquoted_today_claim");
    expect(outcome.followUp).toBe(
      'On 2021-09-28, you told this committee: "We would continue to add accommodation, not subtract it, until well into the middle of next year." Does that still hold today, and what would change it?',
    );
  });

  it("replaces a changed follow-up that says what the speaker now says when the current sentence does not carry it", () => {
    const input: FollowUpCardInput = {
      label: "Position changed",
      prior: {
        text: "And we think that those things are clearly temporary.",
        date: "2021-07-15",
        committee: "Senate Banking",
      },
      current: { text: "Yes.", date: "2021-11-30", committee: "Senate Banking" },
      latestConsistentText: null,
      modelFollowUp:
        'On 2021-07-15 you said, "And we think that those things are clearly temporary." You now say inflation pressures will linger well into next year. What changed?',
    };
    const outcome = resolveFollowUp(input);
    expect(outcome.followUpSource).toBe("template");
    expect(outcome.failedRules).toContain("unquoted_today_claim");
    expect(outcome.followUp).toContain('Today you said: "Yes."');
  });

  it("keeps a changed follow-up whose claim about today is carried by the current sentence", () => {
    const input: FollowUpCardInput = {
      label: "Position changed",
      prior: {
        text: "And we think that those things are clearly temporary.",
        date: "2021-07-15",
        committee: "Senate Banking",
      },
      current: {
        text: "It is difficult to predict the persistence and effects of supply constraints, but it now appears that factors pushing inflation upward will linger well into next year.",
        date: "2021-11-30",
        committee: "Senate Banking",
      },
      latestConsistentText: null,
      modelFollowUp:
        'On 2021-07-15 you said, "And we think that those things are clearly temporary." Today you say factors pushing inflation upward will linger well into next year.',
    };
    const outcome = resolveFollowUp(input);
    expect(outcome.followUpSource).toBe("model");
    expect(outcome.failedRules).toEqual([]);
  });

  it("keeps a follow-up whose claim about today quotes the current sentence", () => {
    const res = gateCard({
      ...baseArgs,
      judge: judge({
        followUp:
          'On 2021-07-15 you said, "And we think that those things are clearly temporary." Today you said: "I think it is probably a good time to retire that word and try to explain more clearly what we mean."',
      }),
    });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.card.followUpSource).toBe("model");
  });

  it("ignores a today claim that sits inside a quotation", () => {
    const input = consistentInput("Yes.");
    input.modelFollowUp =
      'On 2021-09-28 you said, "We would continue to add accommodation, not subtract it, until well into the middle of next year." You told the committee "today you see it differently". Does that still hold?';
    const rules = followUpFailureRules(input, input.modelFollowUp);
    expect(rules).not.toContain("unquoted_today_claim");
  });
});
