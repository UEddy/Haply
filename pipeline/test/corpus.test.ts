import { readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findVerbatim, type Corpus } from "../src/verify";
import { QUOTE_CASES } from "../src/quotes";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

function loadCorpus(packageId: string): Corpus {
  return JSON.parse(
    readFileSync(resolve(root, "data/corpus", `${packageId}.json`), "utf8"),
  );
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

const cases = QUOTE_CASES;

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

  it("no spoken or written-answer turn starts with a question marker", () => {
    for (const file of readdirSync(resolve(root, "data/corpus"))) {
      if (!file.endsWith(".json")) continue;
      const corpus: Corpus = JSON.parse(
        readFileSync(resolve(root, "data/corpus", file), "utf8"),
      );
      for (const turn of corpus.turns) {
        if (turn.kind !== "spoken" && turn.kind !== "written-answer") continue;
        expect(
          /^(?:Q\.|Question\.)/.test(turn.text.trim()),
          `${corpus.packageId} ${turn.id} starts with a question marker`,
        ).toBe(false);
      }
    }
  });

  it("every hearing with a written-questions section has written-question turns", () => {
    const withWrittenQuestions = [
      "CHRG-117shrg44741",
      "CHRG-117shrg47083",
      "CHRG-117shrg48918",
      "CHRG-117shrg51633",
      "CHRG-117shrg52248",
      "CHRG-117shrg55411",
    ];
    for (const packageId of withWrittenQuestions) {
      const corpus = loadCorpus(packageId);
      const questions = corpus.turns.filter((t) => t.kind === "written-question");
      expect(questions.length, `${packageId} has no written-question turns`).toBeGreaterThan(0);
    }
  });
});

describe("house hearing speaker labels", () => {
  const houseHearings = ["CHRG-117hhrg46301", "CHRG-117hhrg47131"];

  it("maps Mr. POWELL and Secretary YELLEN to powell and yellen with the same roles as Senate hearings", () => {
    for (const packageId of houseHearings) {
      const corpus = loadCorpus(packageId);
      const spoken = corpus.turns.filter((t) => t.kind === "spoken");
      const powell = spoken.filter((t) => t.speakerLabel === "Mr. POWELL");
      expect(powell.length, `${packageId} has no Mr. POWELL spoken turns`).toBeGreaterThan(0);
      for (const t of powell) {
        expect(t.speaker, `${packageId} ${t.id}`).toBe("powell");
        expect(t.speakerRole, `${packageId} ${t.id}`).toBe(
          "Chair, Board of Governors of the Federal Reserve System",
        );
      }
      const yellen = spoken.filter((t) => t.speakerLabel === "Secretary YELLEN");
      for (const t of yellen) {
        expect(t.speaker, `${packageId} ${t.id}`).toBe("yellen");
        expect(t.speakerRole, `${packageId} ${t.id}`).toBe("Secretary of the Treasury");
      }
      // No spoken turn may reach powell or yellen through any other label.
      for (const t of spoken) {
        if (t.speaker === "powell") {
          expect(t.speakerLabel, `${packageId} ${t.id}`).toBe("Mr. POWELL");
        }
        if (t.speaker === "yellen") {
          expect(t.speakerLabel, `${packageId} ${t.id}`).toBe("Secretary YELLEN");
        }
      }
    }
  });

  it("keeps every Mr. POWELL and Secretary YELLEN speaker line as a spoken turn", () => {
    // Counts of "Mr. POWELL." / "Secretary YELLEN." speaker lines measured on the
    // source transcripts (pdftotext -layout over data/raw/CHRG-117hhrg46301.pdf
    // and data/raw/CHRG-117hhrg47131.pdf). A dropped turn changes these counts.
    const expectedTurns: Record<string, { powell: number; yellen: number }> = {
      "CHRG-117hhrg46301": { powell: 50, yellen: 61 },
      "CHRG-117hhrg47131": { powell: 137, yellen: 0 },
    };
    for (const packageId of houseHearings) {
      const corpus = loadCorpus(packageId);
      const spoken = corpus.turns.filter(
        (t) => t.kind === "spoken" && (t.speaker === "powell" || t.speaker === "yellen"),
      );
      expect(spoken.length, packageId).toBe(
        expectedTurns[packageId].powell + expectedTurns[packageId].yellen,
      );
    }
  });
});
