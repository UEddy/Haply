import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findVerbatim, type Corpus } from "../../pipeline/src/verify";
import type { CardData, Position, ReplayData } from "../src/types";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const dataDir = resolve(root, "web/public/data");

const replay = JSON.parse(
  readFileSync(resolve(dataDir, "replay.json"), "utf8"),
) as ReplayData;
const positions = JSON.parse(
  readFileSync(resolve(dataDir, "positions.json"), "utf8"),
) as Position[];

const corpusCache = new Map<string, Corpus>();
function corpus(packageId: string): Corpus {
  let c = corpusCache.get(packageId);
  if (!c) {
    c = JSON.parse(
      readFileSync(resolve(root, "data/corpus", `${packageId}.json`), "utf8"),
    ) as Corpus;
    corpusCache.set(packageId, c);
  }
  return c;
}

describe("web data export", () => {
  it("contains the demo card with its prior quote from 2021-07-15 page 24", () => {
    const demo = replay.cards.find(
      (c) =>
        c.label === "Position changed" &&
        c.prior.date === "2021-07-15" &&
        c.prior.page === 24,
    );
    expect(demo).toBeDefined();
    expect(demo!.prior.hearing).toBe("CHRG-117shrg48918");
    expect(demo!.prior.govinfoUrl).toContain("CHRG-117shrg48918");
    expect(demo!.current.text).toContain("retire");
    const matches = findVerbatim(
      corpus("CHRG-117shrg48918"),
      "powell",
      demo!.prior.text,
    );
    expect(matches).not.toBeNull();
    expect(matches!.some((m) => m.page === 24)).toBe(true);
  });

  it("every card's prior and current text is found verbatim in the corpus", () => {
    expect(replay.cards.length).toBeGreaterThan(0);
    for (const card of replay.cards as CardData[]) {
      const priorCorpus = corpus(card.prior.hearing);
      const priorMatches = findVerbatim(priorCorpus, "powell", card.prior.text);
      expect(priorMatches, `prior text of card ${card.index}`).not.toBeNull();
      expect(
        priorMatches!.some((m) => m.page === card.prior.page),
        `prior page of card ${card.index}`,
      ).toBe(true);
      expect(card.prior.govinfoUrl).toContain(card.prior.hearing);

      const currentCorpus = corpus(card.current.hearing);
      const currentMatches = findVerbatim(currentCorpus, "powell", card.current.text);
      expect(currentMatches, `current text of card ${card.index}`).not.toBeNull();
      expect(
        currentMatches!.some((m) => m.page === card.current.page),
        `current page of card ${card.index}`,
      ).toBe(true);

      expect(["Consistent with the record", "Position changed"]).toContain(card.label);
    }
  });

  it("every exported position text is found verbatim in the corpus", () => {
    expect(positions.length).toBeGreaterThan(0);
    for (const p of positions) {
      const c = corpus(p.packageId);
      const parts = p.sentences ?? [{ id: p.sentenceId, text: p.text, page: p.page }];
      for (const part of parts) {
        const matches = findVerbatim(c, "powell", part.text);
        expect(matches, `position ${p.topic} ${p.date} p.${part.page}`).not.toBeNull();
        expect(matches!.some((m) => m.page === part.page)).toBe(true);
      }
      expect(p.sentenceId).not.toBe("");
    }
  });

  it("events carry screen result, served model and ms", () => {
    expect(replay.events.length).toBeGreaterThan(0);
    for (const e of replay.events) {
      expect(typeof e.sentenceId).toBe("string");
      expect(typeof e.speaker).toBe("string");
      expect(typeof e.text).toBe("string");
      expect(typeof e.page).toBe("number");
      expect(typeof e.tStart).toBe("number");
      expect(typeof e.tEnd).toBe("number");
      expect(typeof e.model).toBe("string");
      expect(typeof e.ms).toBe("number");
      expect(typeof e.outcome).toBe("string");
    }
  });
});

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

describe("UI source scan", () => {
  const files = walk(resolve(root, "web/src"));

  it("contains no banned words", () => {
    const banned = /\b(true|false|lie|liar|misleading|contradiction)\b/i;
    const hits: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      const lines = text.split("\n");
      lines.forEach((line, i) => {
        if (banned.test(line)) hits.push(`${file}:${i + 1}: ${line.trim()}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it("contains no em or en dashes", () => {
    const hits: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, "utf8");
      if (text.includes("\u2014") || text.includes("\u2013")) hits.push(file);
    }
    expect(hits).toEqual([]);
  });
});
