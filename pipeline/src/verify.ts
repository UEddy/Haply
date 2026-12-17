export interface Turn {
  id: string;
  speaker: string;
  speakerLabel: string;
  speakerRole: string;
  kind: "spoken" | "prepared" | "written-question" | "written-answer";
  page: number;
  text: string;
}

export interface Sentence {
  id: string;
  turnId: string;
  speaker: string;
  page: number;
  text: string;
  start: number;
  end: number;
}

export interface PageInfo {
  physicalPage: number;
  page: number;
  source: "header" | "footer" | "physical";
}

export interface Corpus {
  packageId: string;
  shrg: string | null;
  committee: string;
  title: string;
  date: string;
  pdfUrl: string;
  pages: PageInfo[];
  turns: Turn[];
  sentences: Sentence[];
}

const normWs = (s: string): string => s.replace(/\s+/g, " ").trim();

export function findVerbatim(
  corpus: Corpus,
  speaker: string,
  quote: string,
  kinds?: Turn["kind"][],
): Sentence[] | null {
  const needle = normWs(quote);
  if (!needle) return null;
  const turnsById = new Map(corpus.turns.map((t) => [t.id, t]));
  const kindAllowed = (turnId: string): boolean => {
    if (!kinds) return true;
    const turn = turnsById.get(turnId);
    return turn ? kinds.includes(turn.kind) : false;
  };
  const matches: Sentence[] = [];

  for (const s of corpus.sentences) {
    if (s.speaker !== speaker) continue;
    const turn = turnsById.get(s.turnId);
    if (!turn) continue;
    if (!kindAllowed(s.turnId)) continue;
    if (normWs(s.text).includes(needle)) {
      matches.push({ ...s });
    }
  }
  if (matches.length > 0) return matches;

  // A quote may span more than one sentence. Check consecutive sentences in the
  // same turn for the same speaker.
  const byTurn = new Map<string, Sentence[]>();
  for (const s of corpus.sentences) {
    if (s.speaker !== speaker) continue;
    if (!kindAllowed(s.turnId)) continue;
    const list = byTurn.get(s.turnId) ?? [];
    list.push(s);
    byTurn.set(s.turnId, list);
  }
  for (const list of byTurn.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i; j < list.length; j++) {
        const span = normWs(list.slice(i, j + 1).map((x) => x.text).join(" "));
        if (span.includes(needle)) {
          for (const s of list.slice(i, j + 1)) matches.push({ ...s });
        }
      }
    }
  }
  return matches.length > 0 ? matches : null;
}
