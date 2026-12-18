import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { queryUsageSavings } from "./nexus";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

// The earliest recorded read with this same total, walking the git history of
// data/evals/savings.json. The current file's own chain can start later than
// the true first equal read (an intermediate file may have recorded a later
// unchangedSince), so history is the source of truth. Falls back to the given
// value when git or the history is unavailable (for example a shallow clone).
export function earliestEqualReadInHistory(
  total: number | null | undefined,
  fallback: string | null,
): string | null {
  if (total === null || total === undefined) return fallback;
  const relativePath = "data/evals/savings.json";
  try {
    const hashes = execFileSync("git", ["log", "--format=%H", "--", relativePath], {
      cwd: root,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    })
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    let earliest: string | null = null;
    for (const h of hashes) {
      let raw: string;
      try {
        raw = execFileSync("git", ["show", `${h}:${relativePath}`], {
          cwd: root,
          encoding: "utf8",
          maxBuffer: 16 * 1024 * 1024,
        });
      } catch {
        continue;
      }
      let parsed: { queriedAt?: string; generatedAt?: string; totalCostUsd?: number | null };
      try {
        parsed = JSON.parse(raw) as typeof parsed;
      } catch {
        continue;
      }
      if (parsed.totalCostUsd !== total) continue;
      const at = parsed.queriedAt ?? parsed.generatedAt ?? null;
      if (at && (earliest === null || at < earliest)) earliest = at;
    }
    return earliest ?? fallback;
  } catch {
    return fallback;
  }
}
const evalsDir = resolve(root, "data/evals");

// Build week starts 2026-12-14. The end date is exclusive: the day after the run date.
const START_UTC = Date.UTC(2026, 11, 14);

async function main(): Promise<void> {
  mkdirSync(evalsDir, { recursive: true });
  const now = new Date();
  const startDate = new Date(START_UTC);
  const endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1),
  );
  const snapshot = await queryUsageSavings(startDate, endDate, {
    scope: "ACCOUNT",
    groupBy: ["MODEL"],
    timeDimension: "DAY",
  });
  const outPath = resolve(evalsDir, "savings.json");
  interface PreviousSavings {
    generatedAt?: string;
    queriedAt?: string;
    unchangedSince?: string;
    totalCostUsd?: number | null;
    total?: { actualTotalCost?: { usd?: number | null } | null } | null;
  }
  let previous: PreviousSavings | null = null;
  if (existsSync(outPath)) {
    try {
      previous = JSON.parse(readFileSync(outPath, "utf8")) as PreviousSavings;
    } catch {
      previous = null;
    }
  }
  const queriedAt = new Date().toISOString();
  const previousTotal =
    previous?.total?.actualTotalCost?.usd ?? previous?.totalCostUsd ?? null;
  const unchanged =
    snapshot.totalCostUsd !== null &&
    snapshot.totalCostUsd !== undefined &&
    previousTotal !== null &&
    snapshot.totalCostUsd === previousTotal;
  const previousQueriedAt = previous?.queriedAt ?? previous?.generatedAt ?? null;
  // unchangedSince is the earliest recorded read with the same total, taken
  // from the git history of this file rather than the chain in the current
  // file, which can start later than the true first equal read.
  const unchangedSince = earliestEqualReadInHistory(
    snapshot.totalCostUsd,
    unchanged ? previous?.unchangedSince ?? previousQueriedAt ?? queriedAt : queriedAt,
  );
  const out = {
    generatedAt: queriedAt,
    queriedAt,
    unchangedSince,
    ...(unchanged
      ? { unchangedSincePrevious: true, previousQueriedAt }
      : {}),
    range: snapshot.range,
    basis: snapshot.basis,
    ok: snapshot.ok,
    error: snapshot.error,
    accountFound: snapshot.accountFound,
    totalCostUsd: snapshot.totalCostUsd,
    total: snapshot.total,
    byModel: snapshot.byModel,
    rawTotalSize: snapshot.rawTotalSize,
  };
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(
    `[savings] wrote ${outPath} ok=${out.ok} range=${out.range.start}..${out.range.end} total=${out.total?.actualTotalCost?.usd ?? "null"} baseline=${out.total?.baselineCost?.usd ?? "null"} savings=${out.total?.estimatedSavings?.usd ?? "null"} basis=${JSON.stringify(out.basis)}`,
  );
  if (!out.ok) {
    console.error(`[savings] query failed: ${out.error}`);
    process.exit(1);
  }
}

const isMain =
  process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
