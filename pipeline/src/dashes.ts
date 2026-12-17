// Removes em dashes (U+2014) and en dashes (U+2013) from model-written text
// while leaving verbatim transcript sentences exactly as they are.

const EM_DASH = "—";
const EN_DASH = "–";

const QUESTION_WORD =
  /^(?:what|how|why|when|where|which|who|do|does|did|is|are|was|were|will|would|can|could|should|have|has)\b/i;

function replaceDashes(segment: string): string {
  return segment
    // A dash between digits becomes a plain hyphen.
    .replace(/(\d)\s*[—–]\s*(\d)/g, "$1-$2")
    // A dash with spaces or none around it between two words becomes ", ",
    // or ". " with a capitalised next word when the text after it starts a question.
    .replace(
      /(\S)\s*[—–]\s*(\S)/g,
      (match: string, before: string, after: string, offset: number, whole: string) => {
        const rest = after + whole.slice(offset + match.length);
        if (QUESTION_WORD.test(rest)) return `${before}. ${after.toUpperCase()}`;
        return `${before}, ${after}`;
      },
    );
}

function protectedSpans(text: string, verbatim: string[]): [number, number][] {
  const spans: [number, number][] = [];
  for (const quote of verbatim) {
    if (typeof quote !== "string" || quote.length === 0) continue;
    let from = 0;
    while (from <= text.length - quote.length) {
      const at = text.indexOf(quote, from);
      if (at === -1) break;
      spans.push([at, at + quote.length]);
      from = at + 1;
    }
  }
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  const merged: [number, number][] = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && span[0] <= last[1]) {
      if (span[1] > last[1]) last[1] = span[1];
    } else {
      merged.push([span[0], span[1]]);
    }
  }
  return merged;
}

export function cleanModelDashes(text: string, verbatim: string[]): string {
  if (!text.includes(EM_DASH) && !text.includes(EN_DASH)) return text;
  const spans = protectedSpans(text, verbatim);
  let out = "";
  let cursor = 0;
  for (const [start, end] of spans) {
    if (start > cursor) out += replaceDashes(text.slice(cursor, start));
    out += text.slice(start, end);
    cursor = end;
  }
  if (cursor < text.length) out += replaceDashes(text.slice(cursor));
  return out;
}

// Counts em and en dashes that sit outside the verbatim spans, i.e. dashes the
// cleaner is responsible for removing.
export function countDashesOutsideVerbatim(text: string, verbatim: string[]): number {
  if (!text.includes(EM_DASH) && !text.includes(EN_DASH)) return 0;
  const spans = protectedSpans(text, verbatim);
  let count = 0;
  let cursor = 0;
  for (const [start, end] of spans) {
    if (start > cursor) count += dashCount(text.slice(cursor, start));
    cursor = end;
  }
  if (cursor < text.length) count += dashCount(text.slice(cursor));
  return count;
}

function dashCount(segment: string): number {
  let n = 0;
  for (const ch of segment) if (ch === EM_DASH || ch === EN_DASH) n++;
  return n;
}
