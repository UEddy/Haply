import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { Corpus } from "./verify";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const manifestPath = resolve(root, "data/hearings.json");
const corpusDir = resolve(root, "data/corpus");

interface Hearing {
  packageId: string;
}

async function main() {
  const manifest: Hearing[] = JSON.parse(await readFile(manifestPath, "utf8"));
  const rows: Array<Record<string, string | number>> = [];
  let totalTurns = 0;
  let totalSentences = 0;
  for (const h of manifest) {
    let c: Corpus;
    try {
      c = JSON.parse(await readFile(resolve(corpusDir, `${h.packageId}.json`), "utf8"));
    } catch {
      continue;
    }
    const powell = c.sentences.filter((s) => s.speaker === "powell").length;
    const yellen = c.sentences.filter((s) => s.speaker === "yellen").length;
    totalTurns += c.turns.length;
    totalSentences += c.sentences.length;
    rows.push({
      package: c.packageId,
      date: c.date,
      committee: c.committee,
      turns: c.turns.length,
      sentences: c.sentences.length,
      powell,
      yellen,
    });
  }
  console.table(rows);
  console.log(`Total: ${rows.length} hearings, ${totalTurns} turns, ${totalSentences} sentences`);
}

main();
