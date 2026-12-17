import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { findVerbatim, type Corpus } from "../../pipeline/src/verify";
import {
  formatFollowUpForWeb,
  formatWebDate,
} from "../../pipeline/src/export-web";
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

      if (card.latestConsistent) {
        const latest = card.latestConsistent;
        const latestCorpus = corpus(latest.hearing);
        const latestMatches = findVerbatim(latestCorpus, "powell", latest.text);
        expect(
          latestMatches,
          `latestConsistent text of card ${card.index}`,
        ).not.toBeNull();
        expect(
          latestMatches!.some((m) => m.page === latest.page),
          `latestConsistent page of card ${card.index}`,
        ).toBe(true);
        expect(latest.govinfoUrl).toContain(latest.hearing);
      }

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
      expect(p).not.toHaveProperty("claim");
    }
  });

  it("replaces the prior ISO date in exported follow-ups with the web date form", () => {
    expect(formatWebDate("2021-07-15")).toBe("Jul 15, 2021");
    expect(
      formatFollowUpForWeb(
        'On 2021-07-15, you said: "Those things are temporary." Do you still stand by that?',
        "2021-07-15",
      ),
    ).toBe(
      'On Jul 15, 2021, you said: "Those things are temporary." Do you still stand by that?',
    );

    const demo = replay.cards.find(
      (c) =>
        c.label === "Position changed" &&
        c.prior.date === "2021-07-15" &&
        c.prior.page === 24,
    );
    if (demo) {
      expect(demo.followUp).toContain("Jul 15, 2021");
      expect(demo.followUp).not.toContain("2021-07-15");
    }

    for (const card of replay.cards as CardData[]) {
      expect(card.followUp, `followUp of card ${card.index}`).not.toMatch(
        /\b\d{4}-\d{2}-\d{2}\b/,
      );
    }
    expect(
      replay.cards.some((c) => /[A-Z][a-z]{2} \d{1,2}, \d{4}/.test(c.followUp)),
    ).toBe(true);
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

interface CopyChunk {
  index: number;
  text: string;
}

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (source[i] === "\n") line++;
  return line;
}

// Extracts user-facing copy from TSX: JSX text, string literals and the static
// parts of template literals. Identifiers, keywords, comments and boolean
// literals are skipped. Quoted transcript text comes from the data at runtime,
// so it never appears in web/src.
function extractCopy(source: string): CopyChunk[] {
  const out: CopyChunk[] = [];
  let i = 0;
  let prevToken = "";
  const n = source.length;

  const isIdentStart = (ch: string): boolean => /[A-Za-z_$]/.test(ch);
  const isIdentPart = (ch: string): boolean => /[A-Za-z0-9_$]/.test(ch);

  function readString(quote: string): void {
    const start = i;
    i++;
    let value = "";
    while (i < n) {
      const ch = source[i];
      if (ch === "\\") {
        value += source[i + 1] ?? "";
        i += 2;
        continue;
      }
      if (ch === quote) {
        i++;
        break;
      }
      value += ch;
      i++;
    }
    out.push({ index: start, text: value });
  }

  function readTemplate(): void {
    const start = i;
    i++;
    let chunk = "";
    while (i < n) {
      const ch = source[i];
      if (ch === "\\") {
        chunk += source[i + 1] ?? "";
        i += 2;
        continue;
      }
      if (ch === "`") {
        i++;
        break;
      }
      if (ch === "$" && source[i + 1] === "{") {
        if (chunk.trim()) out.push({ index: start, text: chunk });
        chunk = "";
        i += 2;
        scanCode(true);
        continue;
      }
      chunk += ch;
      i++;
    }
    if (chunk.trim()) out.push({ index: start, text: chunk });
  }

  function isJsxStart(): boolean {
    const next = source[i + 1];
    if (next === undefined) return false;
    if (!(isIdentStart(next) || next === ">")) return false;
    if (prevToken === "") return true;
    return [
      "(",
      "{",
      "[",
      ",",
      "=",
      ":",
      "?",
      ">",
      ";",
      "!",
      "&",
      "|",
      "return",
      "case",
      "yield",
      "await",
      "default",
    ].includes(prevToken);
  }

  function parseJsxElement(): void {
    i++;
    if (source[i] === ">") {
      i++;
      scanJsxChildren();
      return;
    }
    while (i < n && (isIdentPart(source[i]) || source[i] === "." || source[i] === "-" || source[i] === ":")) {
      i++;
    }
    while (i < n) {
      const ch = source[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (ch === "/" && source[i + 1] === ">") {
        i += 2;
        return;
      }
      if (ch === ">") {
        i++;
        scanJsxChildren();
        return;
      }
      if (ch === "{") {
        i++;
        scanCode(true);
        continue;
      }
      if (ch === '"' || ch === "'") {
        readString(ch);
        continue;
      }
      i++;
    }
  }

  function scanJsxChildren(): void {
    while (i < n) {
      const ch = source[i];
      if (ch === "{") {
        i++;
        scanCode(true);
        continue;
      }
      if (ch === "<") {
        if (source[i + 1] === "/") {
          i += 2;
          while (i < n && source[i] !== ">") i++;
          if (source[i] === ">") i++;
          return;
        }
        parseJsxElement();
        continue;
      }
      const start = i;
      while (i < n && source[i] !== "<" && source[i] !== "{") i++;
      const text = source.slice(start, i);
      if (text.trim()) out.push({ index: start, text });
    }
  }

  function scanCode(stopAtBrace: boolean): void {
    let depth = 0;
    while (i < n) {
      const ch = source[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (ch === "/" && source[i + 1] === "/") {
        while (i < n && source[i] !== "\n") i++;
        continue;
      }
      if (ch === "/" && source[i + 1] === "*") {
        i += 2;
        while (i < n && !(source[i] === "*" && source[i + 1] === "/")) i++;
        i += 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        readString(ch);
        prevToken = ch;
        continue;
      }
      if (ch === "`") {
        readTemplate();
        prevToken = "`";
        continue;
      }
      if (ch === "{") {
        depth++;
        prevToken = ch;
        i++;
        continue;
      }
      if (ch === "}") {
        if (stopAtBrace && depth === 0) {
          i++;
          return;
        }
        depth--;
        prevToken = ch;
        i++;
        continue;
      }
      if (ch === "<" && isJsxStart()) {
        parseJsxElement();
        prevToken = ">";
        continue;
      }
      if (isIdentStart(ch)) {
        const start = i;
        while (i < n && isIdentPart(source[i])) i++;
        prevToken = source.slice(start, i);
        continue;
      }
      if (/[0-9]/.test(ch)) {
        while (i < n && /[0-9A-Za-z_.]/.test(source[i])) i++;
        prevToken = "0";
        continue;
      }
      prevToken = ch;
      i++;
    }
  }

  scanCode(false);
  return out;
}

describe("UI source scan", () => {
  const files = walk(resolve(root, "web/src"));
  const banned = /\b(true|false|lie|liar|misleading|contradiction)\b/i;

  it("contains no banned words in user-facing copy", () => {
    const hits: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const chunk of extractCopy(source)) {
        if (banned.test(chunk.text)) {
          hits.push(
            `${file}:${lineAt(source, chunk.index)}: ${chunk.text.trim().slice(0, 80)}`,
          );
        }
      }
    }
    const html = readFileSync(resolve(root, "web/dist/index.html"), "utf8");
    if (banned.test(html)) hits.push("web/dist/index.html");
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
