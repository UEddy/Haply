// Records the real Haply web app (web/dist) for the demo video's demo scene.
// Usage: node scripts/record-demo.mjs <output-dir>. Writes demo.webm at 1920x1080.
import { createServer } from "node:http";
import { mkdirSync, readFileSync, renameSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, "../dist");
const outDir = resolve(process.argv[2] ?? resolve(here, "../../video/public/app"));
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png" };

const server = createServer((req, res) => {
  const p = decodeURIComponent((req.url ?? "/").split("?")[0]);
  let f = join(dist, p === "/" ? "index.html" : p);
  try {
    if (statSync(f).isDirectory()) f = join(f, "index.html");
    res.writeHead(200, { "content-type": MIME[extname(f)] ?? "application/octet-stream" });
    res.end(readFileSync(f));
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}`;

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const size = { width: 1920, height: 1080 };
const ctx = await browser.newContext({ viewport: size, recordVideo: { dir: outDir, size } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));

try {
  await page.goto(`${url}/#/replay`);
  await page.locator(".replay-screen").waitFor({ state: "visible" });
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Jump to the demo moment" }).click();
  const card = page.locator("article.card-changed", { hasText: "retire that word" });
  await card.waitFor({ state: "visible", timeout: 60000 });
  await page.waitForTimeout(800);
  const pause = page.getByRole("button", { name: "Pause" });
  if (await pause.count()) await pause.click();
  await card.hover();
  await page.waitForTimeout(4000);

  await page.goto(`${url}/#/record`);
  await page.locator(".record-screen").waitFor({ state: "visible" });
  await page.waitForTimeout(1500);
  const mark = page.locator('button.record-mark.is-linked[aria-label*="Jul 15, 2021, page 24"]').first();
  await mark.waitFor({ state: "visible" });
  await mark.hover();
  await page.waitForTimeout(4000);

  await page.goto(`${url}/#/how-it-works`);
  await page.locator(".how-screen").waitFor({ state: "visible" });
  await page.waitForTimeout(5000);
} finally {
  const video = page.video();
  await ctx.close();
  await browser.close();
  server.close();
  if (video) renameSync(await video.path(), join(outDir, "demo.webm"));
}
if (errors.length) {
  console.error("Page errors:", errors);
  process.exit(1);
}
console.log("Recorded", join(outDir, "demo.webm"));
