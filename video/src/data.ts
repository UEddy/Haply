import replay from "../../web/public/data/replay.json";

// The demo card comes from the same exported replay the web app shows; nothing is retyped here.
type Side = { text: string; page: number; date: string; hearingName: string; committee: string; shrg?: string };
type Card = { label: string; current: Side; prior: Side; followUp: string; model: string; msToCard: number };

const cards = (replay as unknown as { cards: Card[] }).cards;
const demo = cards.find((c) => c.label === "Position changed" && c.current.text.includes("retire that word"));
if (!demo) throw new Error("demo card missing from web/public/data/replay.json");
export const DEMO = demo;

export const fmtDate = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

import jul15 from "../../data/corpus/CHRG-117shrg48918.json";

type Sentence = { id: string; speaker: string; page: number; text: string };
const jul = jul15 as unknown as { sentences: Sentence[]; title: string; shrg: string };

// Real sentences from the Jul 15, 2021 transcript, pages 1 to 24, ending on the line Haply later finds.
export const JUL15_TARGET = jul.sentences.find((x) => x.id === "CHRG-117shrg48918-s00688")!;
export const JUL15_LINES = jul.sentences.filter((x) => x.page <= 24 && x.text.length > 30 && x.text.length < 160);
export const JUL15_SHRG = jul.shrg;
