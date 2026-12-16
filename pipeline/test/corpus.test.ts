import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findVerbatim, type Corpus } from "../src/verify";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function loadCorpus(packageId: string): Corpus {
  return JSON.parse(
    readFileSync(resolve(root, "data/corpus", `${packageId}.json`), "utf8"),
  );
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

const cases: Array<{
  n: number;
  packageId: string;
  date: string;
  speaker: string;
  quote: string;
  page: number;
}> = [
  {
    n: 1,
    packageId: "CHRG-117shrg48918",
    date: "2021-07-15",
    speaker: "powell",
    quote: "we think that those things are clearly temporary",
    page: 24,
  },
  {
    n: 2,
    packageId: "CHRG-117shrg52248",
    date: "2021-11-30",
    speaker: "powell",
    quote: "it is probably a good time to retire that word",
    page: 11,
  },
  {
    n: 3,
    packageId: "CHRG-117shrg47083",
    date: "2021-03-24",
    speaker: "powell",
    quote: "We expect that they will be transitory or temporary.",
    page: 16,
  },
  {
    n: 4,
    packageId: "CHRG-117shrg44741",
    date: "2021-02-23",
    speaker: "powell",
    quote:
      "I really do not expect that we will be in a situation where inflation rises to troubling levels.",
    page: 18,
  },
  {
    n: 5,
    packageId: "CHRG-117shrg55794",
    date: "2022-06-22",
    speaker: "powell",
    quote: "Inflation has obviously surprised to the upside over the past year",
    page: 7,
  },
  {
    n: 6,
    packageId: "CHRG-117shrg51633",
    date: "2021-06-16",
    speaker: "yellen",
    quote: "this bout is temporary",
    page: 16,
  },
];

describe("sworn-record corpus", () => {
  for (const c of cases) {
    it(`quote ${c.n} is verbatim from ${c.speaker} on ${c.date}, page ${c.page}`, () => {
      const corpus = loadCorpus(c.packageId);
      expect(corpus.date).toBe(c.date);
      const matches = findVerbatim(corpus, c.speaker, c.quote);
      expect(matches, `quote ${c.n} not found`).not.toBeNull();
      const turns = new Map(corpus.turns.map((t) => [t.id, t]));
      for (const m of matches!) {
        expect(m.speaker).toBe(c.speaker);
        const turn = turns.get(m.turnId)!;
        expect(turn.speaker).toBe(c.speaker);
        expect(turn.text.slice(m.start, m.end)).toBe(m.text);
        expect(norm(m.text)).toContain(norm(c.quote));
      }
      const spoken = matches!.filter((m) => turns.get(m.turnId)?.kind === "spoken");
      expect(spoken.length).toBeGreaterThan(0);
      const pages = spoken.map((m) => m.page);
      console.log(
        `quote ${c.n} (${c.speaker}, ${c.date}): page ${pages.join(", ")}`,
      );
      expect(pages).toContain(c.page);
    });
  }

  it("returns null when one word is changed", () => {
    const corpus = loadCorpus("CHRG-117shrg47083");
    expect(
      findVerbatim(
        corpus,
        "powell",
        "We expect that they will be transitory or permanent.",
      ),
    ).toBeNull();
  });

  it("returns null when a real Powell quote is searched under yellen", () => {
    const corpus = loadCorpus("CHRG-117shrg44741");
    expect(
      findVerbatim(
        corpus,
        "yellen",
        "I really do not expect that we will be in a situation where inflation rises to troubling levels.",
      ),
    ).toBeNull();
  });

  it("every sentence offset points at its exact text in the turn", () => {
    for (const c of cases) {
      const corpus = loadCorpus(c.packageId);
      const turns = new Map(corpus.turns.map((t) => [t.id, t]));
      for (const s of corpus.sentences) {
        const turn = turns.get(s.turnId)!;
        expect(turn.text.slice(s.start, s.end)).toBe(s.text);
      }
    }
  });
});
