import { existsSync, mkdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const manifestPath = resolve(root, "data/hearings.json");
const rawDir = resolve(root, "data/raw");

interface Hearing {
  packageId: string;
  date: string;
  committee: string;
  note: string;
}

export function pdfUrl(packageId: string): string {
  return `https://www.govinfo.gov/content/pkg/${packageId}/pdf/${packageId}.pdf`;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function downloadOnce(url: string, dest: string): Promise<void> {
  const res = await fetch(url, {
    headers: { "User-Agent": "Haply corpus pipeline (govinfo official transcripts)" },
  });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const tmp = `${dest}.part`;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length === 0) {
    throw new Error(`Empty body for ${url}`);
  }
  writeFileSync(tmp, buf);
  renameSync(tmp, dest);
}

async function main() {
  const hearings: Hearing[] = JSON.parse(await readFile(manifestPath, "utf8"));
  mkdirSync(rawDir, { recursive: true });
  for (const h of hearings) {
    const dest = resolve(rawDir, `${h.packageId}.pdf`);
    if (existsSync(dest) && statSync(dest).size > 0) {
      console.log(`skip ${h.packageId} (already present)`);
      continue;
    }
    const url = pdfUrl(h.packageId);
    let ok = false;
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        console.log(`fetch ${h.packageId} attempt ${attempt}`);
        await downloadOnce(url, dest);
        ok = true;
        break;
      } catch (err) {
        console.error(`  failed: ${(err as Error).message}`);
        if (attempt < 4) await sleep(1000 * 2 ** attempt);
      }
    }
    if (!ok) {
      console.error(`FAILED ${h.packageId}`);
      process.exitCode = 1;
    }
    await sleep(1000);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
