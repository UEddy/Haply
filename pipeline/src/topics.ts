import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chatJson } from "./nexus";
import { loadPositionsFile, SPEAKERS } from "./positions";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const positionsDir = resolve(root, "data/positions");

export const MAX_CANONICAL_TOPICS = 24;

export interface TopicMapFile {
  speaker: string;
  generatedAt: string;
  model: { requested: string; served: string };
  labelCount: number;
  canonical: string[];
  map: Record<string, string>;
  fallbacks: string[];
}

export function topicMapPath(speaker: string): string {
  return resolve(positionsDir, `${speaker}.topics.json`);
}

export function collectTopics(speaker: string): string[] {
  const file = loadPositionsFile(speaker);
  if (!file) return [];
  const labels = new Set<string>();
  for (const entry of Object.values(file.entries)) {
    for (const p of entry.positions) {
      const t = p.topic.trim().toLowerCase();
      if (t) labels.add(t);
    }
  }
  return [...labels].sort((a, b) => a.localeCompare(b));
}

function words(label: string): Set<string> {
  return new Set(label.toLowerCase().match(/[a-z0-9]+/g) ?? []);
}

function overlap(a: string, b: string): number {
  const wa = words(a);
  const wb = words(b);
  let n = 0;
  for (const w of wa) if (wb.has(w)) n++;
  return n;
}

function fallbackTopic(label: string, canonical: string[]): string {
  let best = canonical[0];
  let bestScore = -1;
  for (const c of canonical) {
    const score = overlap(label, c);
    if (score > bestScore) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

function buildTopicMapPrompt(speaker: string, labels: string[]): string {
  const name = speaker.charAt(0).toUpperCase() + speaker.slice(1);
  return `Official: ${name} (${speaker})
Below are ${labels.length} topic labels already assigned to this official's extracted position statements, one per line.

${labels.join("\n")}

Choose at most ${MAX_CANONICAL_TOPICS} canonical labels from this list, copying them exactly, and map every label in the list to exactly one canonical label that best covers the same subject.
The canonical list must contain only labels from the list above, and it must have ${MAX_CANONICAL_TOPICS} or fewer entries.
The map must contain every label in the list as a key. Every value must be one of the canonical labels.

Return JSON only: {"canonical": string[], "map": {"<label>": "<canonical>"}}`;
}

function normalizeTopicMap(
  speaker: string,
  labels: string[],
  raw: Record<string, unknown>,
  model: { requested: string; served: string },
): TopicMapFile {
  const valid = new Set(labels);
  const rawMap: Record<string, string> = {};
  if (raw.map && typeof raw.map === "object" && !Array.isArray(raw.map)) {
    for (const [k, v] of Object.entries(raw.map as Record<string, unknown>)) {
      if (typeof v !== "string") continue;
      const key = k.trim().toLowerCase();
      const val = v.trim().toLowerCase();
      if (valid.has(key) && valid.has(val)) rawMap[key] = val;
    }
  }

  const rawCanonical = Array.isArray(raw.canonical)
    ? (raw.canonical as unknown[])
        .filter((x): x is string => typeof x === "string")
        .map((x) => x.trim().toLowerCase())
        .filter((x) => valid.has(x))
    : [];
  let canonical = [...new Set(rawCanonical)];

  const mappedCounts = new Map<string, number>();
  for (const label of labels) {
    const c = rawMap[label];
    if (c) mappedCounts.set(c, (mappedCounts.get(c) ?? 0) + 1);
  }
  for (const [c] of [...mappedCounts.entries()].sort((a, b) => b[1] - a[1])) {
    if (canonical.length >= MAX_CANONICAL_TOPICS) break;
    if (!canonical.includes(c)) canonical.push(c);
  }
  if (canonical.length > MAX_CANONICAL_TOPICS) canonical = canonical.slice(0, MAX_CANONICAL_TOPICS);
  if (canonical.length === 0) {
    throw new Error(`Topic map for ${speaker} has no canonical labels chosen from the existing labels`);
  }
  const canonicalSet = new Set(canonical);

  const map: Record<string, string> = {};
  const fallbacks: string[] = [];
  for (const label of labels) {
    const c = rawMap[label];
    if (c && canonicalSet.has(c)) {
      map[label] = c;
    } else {
      map[label] = fallbackTopic(label, canonical);
      fallbacks.push(label);
    }
  }

  return {
    speaker,
    generatedAt: new Date().toISOString(),
    model,
    labelCount: labels.length,
    canonical,
    map,
    fallbacks,
  };
}

// Load the cached map for a speaker, or build it with ONE Auto call and cache it.
export async function ensureTopicMap(speaker: string, force = false): Promise<TopicMapFile> {
  const path = topicMapPath(speaker);
  const labels = collectTopics(speaker);
  if (labels.length === 0) {
    throw new Error(`No position labels found for speaker ${speaker}`);
  }
  if (!force && existsSync(path)) {
    const cached = JSON.parse(readFileSync(path, "utf8")) as TopicMapFile;
    // Fill any label added after the cache was written without another model call.
    const known = new Set(cached.canonical);
    for (const label of labels) {
      if (!cached.map[label]) {
        cached.map[label] = fallbackTopic(label, cached.canonical);
        if (!cached.fallbacks.includes(label)) cached.fallbacks.push(label);
      } else if (!known.has(cached.map[label])) {
        cached.map[label] = fallbackTopic(label, cached.canonical);
        if (!cached.fallbacks.includes(label)) cached.fallbacks.push(label);
      }
    }
    return cached;
  }

  const res = await chatJson<Record<string, unknown>>({
    tag: `topics:${speaker}`,
    maxTokens: 20000,
    temperature: 0,
    messages: [
      {
        role: "system",
        content: "You organize topic labels into a short canonical list. Return only valid JSON.",
      },
      { role: "user", content: buildTopicMapPrompt(speaker, labels) },
    ],
  });
  const data = res.data && typeof res.data === "object" ? res.data : {};
  const out = normalizeTopicMap(
    speaker,
    labels,
    data as Record<string, unknown>,
    { requested: res.modelRequested, served: res.modelServed },
  );
  writeFileSync(path, JSON.stringify(out, null, 2) + "\n");
  return out;
}

export function canonicalTopic(topic: string, mapFile: TopicMapFile): string {
  const key = topic.trim().toLowerCase();
  return mapFile.map[key] ?? key;
}

export async function buildAllTopicMaps(force = false): Promise<void> {
  for (const speaker of SPEAKERS) {
    const mapFile = await ensureTopicMap(speaker, force);
    console.log(
      `[topics] ${speaker}: ${mapFile.labelCount} labels -> ${mapFile.canonical.length} canonical; fallbacks=${mapFile.fallbacks.length}; model=${mapFile.model.served}`,
    );
    console.log(`[topics] ${speaker} canonical: ${JSON.stringify(mapFile.canonical)}`);
  }
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const force = process.argv.includes("--force");
  buildAllTopicMaps(force).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
