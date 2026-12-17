import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { queryUsageSavings } from "./nexus";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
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
  const out = {
    generatedAt: new Date().toISOString(),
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
  const outPath = resolve(evalsDir, "savings.json");
  writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
  console.log(
    `[savings] wrote ${outPath} ok=${out.ok} range=${out.range.start}..${out.range.end} total=${out.total?.actualTotalCost?.usd ?? "null"} baseline=${out.total?.baselineCost?.usd ?? "null"} savings=${out.total?.estimatedSavings?.usd ?? "null"} basis=${JSON.stringify(out.basis)}`,
  );
  if (!out.ok) {
    console.error(`[savings] query failed: ${out.error}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
