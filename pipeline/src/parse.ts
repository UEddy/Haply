import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Corpus, PageInfo, Sentence, Turn } from "./verify";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const manifestPath = resolve(root, "data/hearings.json");
const rawDir = resolve(root, "data/raw");
const corpusDir = resolve(root, "data/corpus");

export interface ManifestHearing {
  packageId: string;
  committee: string;
  date: string;
  shrg: string | null;
  title: string | null;
  note: string;
  foundVia: string;
}

export const pdfUrl = (packageId: string): string =>
  `https://www.govinfo.gov/content/pkg/${packageId}/pdf/${packageId}.pdf`;

const ALIAS_ROLES: Record<string, string> = {
  powell: "Chair, Board of Governors of the Federal Reserve System",
  yellen: "Secretary of the Treasury",
};

const KNOWN_SURNAMES: Record<string, string> = {
  powell: "powell",
  yellen: "yellen",
  brown: "brown",
  toomey: "toomey",
  wyden: "wyden",
  crapo: "crapo",
};

function canonicalId(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[.'\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "");
  return KNOWN_SURNAMES[cleaned] ?? cleaned;
}

function romanToInt(s: string): number {
  const vals: Record<string, number> = {
    i: 1,
    v: 5,
    x: 10,
    l: 50,
    c: 100,
    d: 500,
    m: 1000,
  };
  const t = s.toLowerCase();
  let total = 0;
  for (let i = 0; i < t.length; i++) {
    const cur = vals[t[i]] ?? 0;
    const next = vals[t[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}

function isGpoLine(line: string): boolean {
  const t = line.trim();
  if (!t) return false;
  if (/^VerDate\b/.test(t)) return true;
  if (/^\d{1,2}:\d{2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},\s+\d{4}\b/.test(t))
    return true;
  if (/^(?:Jkt|PO)\s+\d+/.test(t)) return true;
  if (/^Frm\s+\d+/.test(t)) return true;
  if (/^Fmt\s+\d+/.test(t)) return true;
  if (/^Sfmt\s+\d+/.test(t)) return true;
  if (/^R:\\DOCS\\/.test(t)) return true;
  if (/^TIM$/.test(t)) return true;
  return false;
}

function parsePageNumber(text: string): number | null {
  const t = text.trim();
  let m = t.match(/^\((\d{1,3})\)$/);
  if (m) return Number(m[1]);
  m = t.match(/^(\d{1,3})$/);
  if (m) return Number(m[1]);
  m = t.match(/^\(([ivxlcdm]+)\)$/i);
  if (m) return romanToInt(m[1]);
  return null;
}

interface CleanPage {
  physicalPage: number;
  page: number;
  source: PageInfo["source"];
  lines: string[];
}

function cleanPage(raw: string, physicalPage: number): CleanPage {
  let lines = raw.split("\n").map((l) => l.replace(/\r$/, ""));
  lines = lines.filter((l) => !isGpoLine(l));

  const nonEmpty: Array<[string, number]> = [];
  lines.forEach((l, i) => {
    if (l.trim()) nonEmpty.push([l, i]);
  });

  let page: number | null = null;
  let source: PageInfo["source"] | null = null;

  if (nonEmpty.length > 0) {
    const [topLine, topIdx] = nonEmpty[0];
    const topNum = parsePageNumber(topLine);
    if (topNum !== null) {
      page = topNum;
      source = "header";
      lines[topIdx] = "";
    } else {
      for (let k = nonEmpty.length - 1; k >= Math.max(0, nonEmpty.length - 3); k--) {
        const [line, idx] = nonEmpty[k];
        const t = line.trim();
        const bottomNum = parsePageNumber(t);
        if (bottomNum !== null && (t.startsWith("(") || /^\d+$/.test(t))) {
          page = bottomNum;
          source = "footer";
          lines[idx] = "";
          break;
        }
      }
    }
  }

  if (page === null || source === null) {
    page = physicalPage;
    source = "physical";
  }
  return { physicalPage, page, source, lines };
}

const TITLE_RE =
  /^(?:The\s+)?((?:Vice\s+|Ranking\s+|Acting\s+|Deputy\s+)?(?:Chairman|Chairwoman|Chair|Ranking Member|Senator|Representative|Congressman|Congresswoman|Delegate|Mr\.|Mrs\.|Ms\.|Miss|Dr\.|Secretary|Director|Administrator|Comptroller|Governor|Mayor|Ambassador|Commissioner|Attorney General|General|Admiral|Treasurer))(?:\s+((?:[A-Z][A-Za-z'\u2019-]*|[A-Z]{2,})(?:\s+(?:[A-Z][A-Za-z'\u2019-]*|[A-Z]{2,})){0,3}))?\.\s*(.*)$/;

interface TurnMatch {
  label: string;
  title: string;
  name: string;
  rest: string;
}

function matchTurnLine(line: string, baseline: number): TurnMatch | null {
  const indent = line.length - line.trimStart().length;
  if (indent <= baseline) return null;
  const m = line.trim().match(TITLE_RE);
  if (!m) return null;
  const title = m[1].trim();
  const name = (m[2] ?? "").trim();
  const rest = (m[3] ?? "").trim();
  if (/^(?:Chairman|Chairwoman|Chair)$/i.test(name)) return null;
  const label = name ? `${title} ${name}` : title;
  return { label, title, name, rest };
}

function speakerFromLabel(
  tm: TurnMatch,
  chairmanId: string | null,
): { speaker: string; role: string } {
  let speaker: string;
  if (!tm.name) {
    speaker = chairmanId ?? "unknown";
  } else {
    speaker = canonicalId(tm.name);
  }
  if (!tm.name && /chairman|chairwoman/i.test(tm.title)) {
    return { speaker, role: "Chairman" };
  }
  if (ALIAS_ROLES[speaker]) {
    return { speaker, role: ALIAS_ROLES[speaker] };
  }
  let role = "Member";
  if (/Chairman|Chairwoman/i.test(tm.title)) role = "Chairman";
  else if (/^Chair$/i.test(tm.title)) role = "Chair";
  else if (/Ranking Member/i.test(tm.title)) role = "Ranking Member";
  else if (/Senator/i.test(tm.title)) role = "Senator";
  else if (/Representative|Congressman|Congresswoman|Delegate/i.test(tm.title))
    role = "Representative";
  else if (/Secretary/i.test(tm.title)) role = "Secretary";
  return { speaker, role };
}

function isHeadingLike(trimmed: string): boolean {
  if (/^(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)\s+\d{1,2},\s+\d{4}$/i.test(trimmed))
    return true;
  if (/^FROM\s+/i.test(trimmed) && trimmed === trimmed.toUpperCase()) return true;
  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  if (letters.length < 3) return false;
  const upper = trimmed.replace(/[^A-Z]/g, "").length;
  return upper / letters.length >= 0.8;
}

function isPreparedHeading(trimmed: string): boolean {
  const up = trimmed.toUpperCase();
  return (
    up === "APPENDIX" ||
    up.startsWith("PREPARED STATEMENT OF") ||
    up.startsWith("RESPONSES TO WRITTEN QUESTIONS") ||
    /^QUESTIONS? SUBMITTED BY\b/.test(up) ||
    up === "COMMUNICATION" ||
    up.startsWith("ADDITIONAL MATERIAL SUPPLIED FOR THE RECORD") ||
    up.startsWith("ADDITIONAL MATERIAL SUBMITTED FOR THE RECORD")
  );
}

function isSpokenHeading(trimmed: string): boolean {
  return /^(?:OPENING\s+)?STATEMENT OF\s+/.test(trimmed);
}

interface PageStart {
  offset: number;
  page: number;
}

interface TurnBuilder {
  label: string;
  speaker: string;
  role: string;
  kind: Turn["kind"];
  headingLines: string[];
  text: string;
  pageStarts: PageStart[];
  lastPage: number | null;
}

function newBuilder(
  label: string,
  speaker: string,
  role: string,
  kind: Turn["kind"],
): TurnBuilder {
  return {
    label,
    speaker,
    role,
    kind,
    headingLines: [],
    text: "",
    pageStarts: [],
    lastPage: null,
  };
}

function appendLine(
  b: TurnBuilder,
  line: string,
  page: number,
  hyphenSet: Set<string>,
): void {
  const content = line.replace(/\s+/g, " ").trim();
  if (!content) return;
  let prefix = " ";
  if (b.text.length === 0) {
    prefix = "";
  } else if (b.text.endsWith("--") || /[\u2013\u2014]$/.test(b.text)) {
    prefix = "";
  } else if (b.text.endsWith("-")) {
    if (/^[a-z]/.test(content)) {
      const prev = b.text.match(/([A-Za-z]+)-$/);
      const next = content.match(/^([A-Za-z]+)/);
      const hyphenated = prev && next ? `${prev[1]}-${next[1]}`.toLowerCase() : "";
      if (hyphenSet.has(hyphenated)) {
        // The hyphenated compound appears elsewhere in the document, so keep
        // the hyphen and join without a space.
        prefix = "";
      } else {
        b.text = b.text.slice(0, -1);
        prefix = "";
      }
    } else {
      prefix = "";
    }
  }
  const contentStart = b.text.length + prefix.length;
  if (b.lastPage !== page) {
    b.pageStarts.push({ offset: contentStart, page });
    b.lastPage = page;
  }
  b.text += prefix + content;
}

function pageAtOffset(starts: PageStart[], offset: number): number {
  let page = starts[0]?.page ?? 1;
  for (const s of starts) {
    if (s.offset <= offset) page = s.page;
    else break;
  }
  return page;
}

function splitSentences(text: string): Array<{ start: number; end: number; text: string }> {
  const out: Array<{ start: number; end: number; text: string }> = [];
  const abbreviations = new Set([
    "mr",
    "mrs",
    "ms",
    "dr",
    "st",
    "hon",
    "sen",
    "rep",
    "gov",
    "gen",
    "col",
    "lt",
    "sgt",
    "capt",
    "prof",
    "jr",
    "sr",
    "vs",
    "etc",
    "no",
    "nos",
    "inc",
    "corp",
    "co",
    "ltd",
    "jan",
    "feb",
    "mar",
    "apr",
    "jun",
    "jul",
    "aug",
    "sep",
    "sept",
    "oct",
    "nov",
    "dec",
    "fig",
    "est",
  ]);
  const closing = new Set(['"', "'", "\u2019", "\u201d", "\u2018", ")", "]"]);
  let start = 0;
  let i = 0;

  const skipLeading = (from: number): number => {
    let k = from;
    while (k < text.length && /\s/.test(text[k])) k++;
    return k;
  };

  const pushSentence = (s: number, e: number) => {
    let a = s;
    let b = e;
    while (a < b && /\s/.test(text[a])) a++;
    while (b > a && /\s/.test(text[b - 1])) b--;
    if (b > a) out.push({ start: a, end: b, text: text.slice(a, b) });
  };

  while (i < text.length) {
    const ch = text[i];
    if (ch !== "." && ch !== "!" && ch !== "?") {
      i++;
      continue;
    }
    let j = i;
    while (j < text.length && /[.!?]/.test(text[j])) j++;
    const punct = text.slice(i, j);
    let end = j;
    while (end < text.length && closing.has(text[end])) end++;

    if (end < text.length && !/\s/.test(text[end])) {
      i = j;
      continue;
    }

    let isBoundary = true;
    if (punct === "." || punct === "..." || /^\.+$/.test(punct)) {
      // Decimal number or number followed by digit.
      if (i > 0 && /\d/.test(text[i - 1]) && i + 1 < text.length && /\d/.test(text[i + 1])) {
        isBoundary = false;
      }
      if (isBoundary) {
        // Word immediately before the period.
        let w = i;
        while (w > start && /[A-Za-z.]/.test(text[w - 1])) w--;
        const word = text.slice(w, i);
        const lower = word.toLowerCase().replace(/\./g, "");
        if (abbreviations.has(lower)) isBoundary = false;
        if (/^[A-Za-z]$/.test(word)) isBoundary = false;
        if (/^(?:[A-Za-z]\.)+[A-Za-z]?$/.test(word)) isBoundary = false;
        if (lower === "us" || lower === "dc" || lower === "am" || lower === "pm") isBoundary = false;
      }
    }

    if (isBoundary) {
      const next = skipLeading(end);
      if (next < text.length) {
        const nextCh = text[next];
        const upperOrStart = /[A-Z0-9]/.test(nextCh) || closing.has(nextCh) || nextCh === "(";
        if (!upperOrStart && punct === ".") isBoundary = false;
      }
    }

    if (isBoundary) {
      pushSentence(start, end);
      start = end;
      i = end;
    } else {
      i = j;
    }
  }
  pushSentence(start, text.length);
  return out;
}

function detectChairman(fullText: string): string | null {
  let m = fullText.match(/Hon\.\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)\s*\(chairman of the committee\)\s+presiding/i);
  if (m) {
    const parts = m[1].trim().split(/\s+/);
    return canonicalId(parts[parts.length - 1]);
  }
  m = fullText.match(/^\s*([A-Z][A-Z .]+),\s*[A-Za-z]+,\s*Chairman\b/m);
  if (m) {
    const parts = m[1].trim().split(/\s+/);
    return canonicalId(parts[parts.length - 1]);
  }
  m = fullText.match(/OPENING STATEMENT OF CHAIRMAN\s+([A-Z][A-Za-z]+)/);
  if (m) return canonicalId(m[1]);
  return null;
}

function extractShrg(firstPageText: string, fallback: string | null): string | null {
  const m = firstPageText.match(/S\.\s*HRG\.\s*(\d+)[\u2013\u2014-](\d+)/i);
  if (m) return `${m[1]}-${m[2]}`;
  return fallback;
}

function extractTitle(firstPageText: string, fallback: string | null): string {
  const lines = firstPageText.split("\n").map((l) => l.trim());
  let startIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^S\.\s*HRG\./i.test(lines[i])) {
      startIdx = i + 1;
      break;
    }
  }
  const titleLines: string[] = [];
  if (startIdx >= 0) {
    for (let i = startIdx; i < lines.length; i++) {
      const l = lines[i];
      if (!l) continue;
      if (/^(?:HEARING|BEFORE THE|JOINT HEARING)\b/i.test(l)) break;
      titleLines.push(l);
    }
  }
  if (titleLines.length > 0) {
    let title = "";
    for (const l of titleLines) {
      if (!title) title = l;
      else if (title.endsWith("-")) title = title.slice(0, -1) + l;
      else title += " " + l;
    }
    title = title.replace(/\s+/g, " ").trim();
    if (title) return title;
  }
  return fallback ?? "";
}


function findKnownSpeakerInHeading(
  heading: string,
  knownIds: Set<string>,
): string | null {
  const up = heading.trim().toUpperCase();
  if (
    /^QUESTIONS? SUBMITTED BY\b/.test(up) ||
    up.startsWith("COMMUNICATION") ||
    up.startsWith("ADDITIONAL MATERIAL")
  ) {
    return null;
  }
  const fromMatch = heading.match(/\bFROM\s+(.+)$/i);
  if (fromMatch) {
    const tokens = fromMatch[1].match(/[A-Za-z]+/g) ?? [];
    for (let i = tokens.length - 1; i >= 0; i--) {
      const id = canonicalId(tokens[i]);
      if (KNOWN_SURNAMES[id] || knownIds.has(id)) return id;
    }
  }
  const tokens = heading.match(/[A-Za-z]+/g) ?? [];
  for (const tok of tokens) {
    const id = canonicalId(tok);
    if (KNOWN_SURNAMES[id]) return id;
  }
  for (let i = tokens.length - 1; i >= 0; i--) {
    const id = canonicalId(tokens[i]);
    if (knownIds.has(id)) return id;
  }
  return null;
}

function resolveNamedPerson(raw: string, knownIds: Set<string>): string | null {
  const stripped = raw
    .replace(/\b(?:HON|SENATOR|CHAIRMAN|CHAIRWOMAN|CHAIR|RANKING\s+MEMBER|MR|MRS|MS|DR)\.?/gi, " ")
    .trim();
  const tokens = (stripped.match(/[A-Za-z]+/g) ?? []).filter((t) => t.length > 1);
  if (tokens.length === 0) return null;
  for (let k = 1; k <= tokens.length; k++) {
    const candidate = canonicalId(tokens.slice(tokens.length - k).join(" "));
    if (KNOWN_SURNAMES[candidate]) return KNOWN_SURNAMES[candidate];
    if (knownIds.has(candidate)) return candidate;
  }
  return canonicalId(tokens[tokens.length - 1]) || null;
}

function writtenHeadingStyle(trimmed: string): "banking" | "finance" | null {
  if (/^RESPONSES TO WRITTEN QUESTIONS\b/i.test(trimmed)) return "banking";
  if (/^QUESTIONS? SUBMITTED BY\b/i.test(trimmed)) return "finance";
  return null;
}

interface WrittenLine {
  text: string;
  page: number;
}

interface WrittenSection {
  style: "banking" | "finance";
  headingLines: string[];
  content: WrittenLine[];
}

export function parsePdf(
  pdfPath: string,
  hearing: ManifestHearing,
): Corpus {
  const raw = execFileSync("pdftotext", ["-layout", pdfPath, "-"], {
    encoding: "utf8",
    maxBuffer: 512 * 1024 * 1024,
  });
  const hyphenSet = new Set(
    (raw.match(/[A-Za-z]+-[A-Za-z]+/g) ?? []).map((w) => w.toLowerCase()),
  );
  const rawPages = raw.split("\f");
  const cleaned: CleanPage[] = rawPages.map((p, idx) => cleanPage(p, idx + 1));

  // Document baseline indent: the most common leading indent among content lines.
  const indentCounts = new Map<number, number>();
  for (const p of cleaned) {
    for (const l of p.lines) {
      if (!l.trim()) continue;
      const ind = l.length - l.trimStart().length;
      if (ind > 80) continue;
      indentCounts.set(ind, (indentCounts.get(ind) ?? 0) + 1);
    }
  }
  let baseline = 0;
  let bestCount = -1;
  for (const [ind, count] of indentCounts) {
    if (count > bestCount) {
      baseline = ind;
      bestCount = count;
    }
  }

  const chairmanId = detectChairman(raw);
  const firstPageText = rawPages[0] ?? "";
  const shrg = extractShrg(firstPageText, hearing.shrg);
  const title = extractTitle(firstPageText, hearing.title);

  const pages: PageInfo[] = cleaned.map((p) => ({
    physicalPage: p.physicalPage,
    page: p.page,
    source: p.source,
  }));

  // Find the first transcript page (first page with a valid speaker turn or
  // opening statement heading). Front matter (cover, contents) is skipped.
  let transcriptStart = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const p = cleaned[i];
    const hasTurn = p.lines.some((l) => {
      const tm = matchTurnLine(l, baseline);
      return tm !== null && tm.rest.length > 0;
    });
    const hasHeading = p.lines.some((l) => isSpokenHeading(l.trim()));
    if (hasTurn || hasHeading) {
      transcriptStart = i;
      break;
    }
  }

  const builders: TurnBuilder[] = [];
  let kind: Turn["kind"] = "spoken";
  let currentSpoken: TurnBuilder | null = null;
  let currentPrepared: TurnBuilder | null = null;
  let currentWritten: WrittenSection | null = null;
  let headingMode: "spoken" | "prepared" | null = null;
  const knownIds = new Set<string>();
  const witnessIds = new Set<string>();
  const financeWitnessMatch = raw.match(
    /QUESTIONS SUBMITTED FOR THE RECORD TO HON\.\s+([^\n]+)/i,
  );
  const financeWitnessRaw = financeWitnessMatch ? financeWitnessMatch[1].trim() : "";

  const flushSpoken = () => {
    if (currentSpoken) {
      if (currentSpoken.text.length > 0) {
        builders.push(currentSpoken);
        knownIds.add(currentSpoken.speaker);
        if (ALIAS_ROLES[currentSpoken.speaker]) witnessIds.add(currentSpoken.speaker);
      }
      currentSpoken = null;
    }
  };

  const flushPrepared = () => {
    if (currentPrepared) {
      if (currentPrepared.text.length > 0) {
        const headingText = currentPrepared.headingLines.join(" ");
        let speaker = findKnownSpeakerInHeading(headingText, knownIds);
        if (
          !speaker &&
          /^QUESTIONS? SUBMITTED BY\b/i.test(headingText.trim()) &&
          witnessIds.size === 1
        ) {
          speaker = [...witnessIds][0];
        }
        if (speaker) {
          currentPrepared.speaker = speaker;
          currentPrepared.role = ALIAS_ROLES[speaker] ?? "Member";
        }
        builders.push(currentPrepared);
      }
      currentPrepared = null;
    }
  };

  const flushWritten = () => {
    if (!currentWritten) return;
    const ws = currentWritten;
    currentWritten = null;
    const headingText = ws.headingLines.join(" ").replace(/\s+/g, " ").trim();

    let senatorRaw = "";
    let witnessRaw = "";
    if (ws.style === "banking") {
      const rest = headingText.replace(/^RESPONSES TO WRITTEN QUESTIONS(?:\s+OF)?\s*/i, "");
      const fromMatch = rest.match(/^(.*?)\s+FROM\s+(.+)$/i);
      if (fromMatch) {
        senatorRaw = fromMatch[1].trim();
        witnessRaw = fromMatch[2].trim();
      } else {
        senatorRaw = rest.trim();
      }
    } else {
      senatorRaw = headingText
        .replace(/^QUESTIONS?\s+SUBMITTED\s+BY\s*/i, "")
        .replace(/^HON\.?\s*/i, "")
        .trim();
      witnessRaw = financeWitnessRaw;
    }

    const senatorId = resolveNamedPerson(senatorRaw, knownIds) ?? "unknown";
    let witnessId = resolveNamedPerson(witnessRaw, knownIds);
    if (!witnessId && witnessIds.size === 1) witnessId = [...witnessIds][0];
    if (!witnessId) witnessId = "unknown";
    const senatorRole = /CHAIRMAN|CHAIRWOMAN/i.test(senatorRaw)
      ? "Chairman"
      : senatorRaw
        ? "Senator"
        : "Member";
    const witnessRole = ALIAS_ROLES[witnessId] ?? "Record material";

    interface Segment {
      type: "question" | "answer";
      number?: number;
      lines: WrittenLine[];
    }
    const preamble: WrittenLine[] = [];
    const segments: Segment[] = [];
    let valid = true;
    for (const cl of ws.content) {
      let marker: { type: "question" | "answer"; number?: number; rest: string } | null = null;
      if (ws.style === "banking") {
        const m = cl.text.match(/^(Q|A)\.(\d+)\.\s*(.*)$/);
        if (m) {
          marker = {
            type: m[1] === "Q" ? "question" : "answer",
            number: Number(m[2]),
            rest: m[3] ?? "",
          };
        }
      } else {
        const m = cl.text.match(/^(Question|Answer)\.\s*(.*)$/);
        if (m) {
          marker = {
            type: m[1] === "Question" ? "question" : "answer",
            rest: m[2] ?? "",
          };
        }
      }
      if (marker) {
        const expected = segments.length % 2 === 0 ? "question" : "answer";
        if (marker.type !== expected) valid = false;
        segments.push({
          type: marker.type,
          number: marker.number,
          lines: marker.rest ? [{ text: marker.rest, page: cl.page }] : [],
        });
      } else if (segments.length === 0) {
        preamble.push(cl);
      } else {
        segments[segments.length - 1].lines.push(cl);
      }
    }
    if (segments.length === 0 || segments[segments.length - 1].type !== "answer") {
      valid = false;
    }
    if (valid) {
      for (let i = 0; i < segments.length; i += 2) {
        const q = segments[i];
        const a = segments[i + 1];
        if (q.number !== undefined && a.number !== undefined && q.number !== a.number) {
          valid = false;
          break;
        }
      }
    }

    if (valid) {
      let first = true;
      for (const seg of segments) {
        const isQuestion = seg.type === "question";
        const b = newBuilder(
          isQuestion
            ? senatorRaw || "Written question"
            : witnessRaw || "Written answer",
          isQuestion ? senatorId : witnessId,
          isQuestion ? senatorRole : witnessRole,
          isQuestion ? "written-question" : "written-answer",
        );
        const lines = first ? [...preamble, ...seg.lines] : seg.lines;
        first = false;
        for (const l of lines) appendLine(b, l.text, l.page, hyphenSet);
        if (b.text.length > 0) builders.push(b);
      }
      knownIds.add(senatorId);
      knownIds.add(witnessId);
      return;
    }

    // A section whose markers do not split cleanly stays as one prepared turn.
    const fallback = newBuilder(headingText, witnessId, witnessRole, "prepared");
    for (const l of ws.content) appendLine(fallback, l.text, l.page, hyphenSet);
    if (fallback.text.length > 0) builders.push(fallback);
  };

  for (let pi = transcriptStart; pi < cleaned.length; pi++) {
    const p = cleaned[pi];
    for (const line of p.lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (isPreparedHeading(trimmed)) {
        flushSpoken();
        flushPrepared();
        flushWritten();
        kind = "prepared";
        headingMode = "prepared";
        const style = writtenHeadingStyle(trimmed);
        if (style) {
          currentWritten = {
            style,
            headingLines: [trimmed],
            content: [],
          };
          continue;
        }
        const speaker = findKnownSpeakerInHeading(trimmed, knownIds) ?? "unknown";
        const role = ALIAS_ROLES[speaker] ?? "Record material";
        currentPrepared = newBuilder(trimmed, speaker, role, "prepared");
        currentPrepared.headingLines.push(trimmed);
        continue;
      }

      if (currentWritten) {
        const ws = currentWritten;
        if (
          ws.style === "banking" &&
          ws.content.length === 0 &&
          ws.headingLines.length < 3 &&
          !/\bFROM\s+/i.test(ws.headingLines.join(" ")) &&
          /\bFROM\s+[A-Z]/i.test(trimmed) &&
          isHeadingLike(trimmed)
        ) {
          ws.headingLines.push(trimmed);
          continue;
        }
        ws.content.push({ text: trimmed, page: p.page });
        continue;
      }

      if (kind === "prepared") {
        if (headingMode === "prepared" && isHeadingLike(trimmed)) {
          currentPrepared?.headingLines.push(trimmed);
          continue;
        }
        headingMode = null;
        if (currentPrepared) appendLine(currentPrepared, trimmed, p.page, hyphenSet);
        continue;
      }

      if (isSpokenHeading(trimmed)) {
        flushSpoken();
        headingMode = "spoken";
        continue;
      }

      if (headingMode === "spoken") {
        const tm = matchTurnLine(line, baseline);
        if (isHeadingLike(trimmed) && !(tm && tm.rest.length > 0)) {
          continue;
        }
        headingMode = null;
      }

      const tm = matchTurnLine(line, baseline);
      if (tm && tm.rest.length > 0) {
        flushSpoken();
        const { speaker, role } = speakerFromLabel(tm, chairmanId);
        currentSpoken = newBuilder(tm.label, speaker, role, "spoken");
        appendLine(currentSpoken, tm.rest, p.page, hyphenSet);
        continue;
      }

      if (currentSpoken) {
        appendLine(currentSpoken, trimmed, p.page, hyphenSet);
      }
    }
  }
  flushSpoken();
  flushPrepared();
  flushWritten();

  const turns: Turn[] = [];
  const sentences: Sentence[] = [];
  let turnCounter = 0;
  let sentenceCounter = 0;
  for (const b of builders) {
    if (!b.text) continue;
    turnCounter++;
    const turnId = `${hearing.packageId}-t${String(turnCounter).padStart(4, "0")}`;
    const turnPage = b.pageStarts[0]?.page ?? 1;
    turns.push({
      id: turnId,
      speaker: b.speaker,
      speakerLabel: b.label,
      speakerRole: b.role,
      kind: b.kind,
      page: turnPage,
      text: b.text,
    });
    for (const s of splitSentences(b.text)) {
      sentenceCounter++;
      sentences.push({
        id: `${hearing.packageId}-s${String(sentenceCounter).padStart(5, "0")}`,
        turnId,
        speaker: b.speaker,
        page: pageAtOffset(b.pageStarts, s.start),
        text: s.text,
        start: s.start,
        end: s.end,
      });
    }
  }

  return {
    packageId: hearing.packageId,
    shrg,
    committee: hearing.committee,
    title,
    date: hearing.date,
    pdfUrl: pdfUrl(hearing.packageId),
    pages,
    turns,
    sentences,
  };
}

async function main() {
  const manifest: ManifestHearing[] = JSON.parse(await readFile(manifestPath, "utf8"));
  mkdirSync(corpusDir, { recursive: true });
  for (const h of manifest) {
    const pdfPath = resolve(rawDir, `${h.packageId}.pdf`);
    console.log(`parse ${h.packageId}`);
    const corpus = parsePdf(pdfPath, h);
    const outPath = resolve(corpusDir, `${h.packageId}.json`);
    writeFileSync(outPath, JSON.stringify(corpus, null, 2) + "\n");
    console.log(
      `  ${corpus.turns.length} turns, ${corpus.sentences.length} sentences, title: ${corpus.title}`,
    );
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
