import { createServer } from "node:http";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const dist = resolve(root, "web/dist");
const outDir = resolve(root, ".agent/screens/003b");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function startServer() {
  const server = createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url ?? "/").split("?")[0]);
    let filePath = join(dist, urlPath === "/" ? "index.html" : urlPath);
    try {
      if (statSync(filePath).isDirectory()) filePath = join(filePath, "index.html");
    } catch {
      res.writeHead(404);
      res.end("not found");
      return;
    }
    try {
      const body = readFileSync(filePath);
      res.writeHead(200, { "content-type": MIME[extname(filePath)] ?? "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end("not found");
    }
  });
  return new Promise((resolvePromise) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolvePromise({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function waitForDemoCard(page) {
  await page.locator(".replay-screen").waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Jump to the demo moment" }).click();
  const card = page.locator("article.card-changed", { hasText: "retire that word" });
  await card.waitFor({ state: "visible", timeout: 20000 });
  const pause = page.getByRole("button", { name: "Pause" });
  if (await pause.count()) await pause.click();
  await page.waitForTimeout(700);
  return card;
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const { server, url } = await startServer();
  const browser = await chromium.launch();
  const errors = [];

  try {
    const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktop.newPage();
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });

    await page.goto(`${url}/#/replay`);
    await waitForDemoCard(page);
    await page.screenshot({ path: resolve(outDir, "replay-1440.png") });

    await page.goto(`${url}/#/record`);
    await page.locator(".record-screen").waitFor({ state: "visible" });
    const linkedMark = page
      .locator('button.record-mark.is-linked[aria-label*="Jul 15, 2021, page 24"]')
      .first();
    await linkedMark.waitFor({ state: "visible" });
    await linkedMark.hover();
    await page.waitForTimeout(250);
    await page.screenshot({ path: resolve(outDir, "record-1440.png") });

    await page.goto(`${url}/#/how-it-works`);
    await page.locator(".how-screen").waitFor({ state: "visible" });
    await page.waitForTimeout(200);
    await page.screenshot({ path: resolve(outDir, "how-it-works-1440.png") });
    await desktop.close();

    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mpage = await mobile.newPage();
    mpage.on("pageerror", (e) => errors.push(String(e)));
    mpage.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await mpage.goto(`${url}/#/replay`);
    const mcard = await waitForDemoCard(mpage);
    await mcard.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      window.scrollBy(0, rect.top - 16);
    });
    await mpage.waitForTimeout(250);
    await mpage.screenshot({ path: resolve(outDir, "replay-390.png") });
    await mobile.close();
  } finally {
    await browser.close();
    server.close();
  }

  if (errors.length > 0) {
    console.error("Page errors:", errors);
    process.exitCode = 1;
  } else {
    console.log("Screenshots written to .agent/screens/003b");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
