import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const INFERENCE_BASE = "https://api.fireworks.ai/inference/v1";
const API_BASE = "https://api.fireworks.ai/v1";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const nexusCacheDir = resolve(root, "data/cache/nexus");

// Nexus Auto is the only model id this account's plan allows.
export const NEXUS_AUTO_MODEL = "auto";

export interface CallRecord {
  tag: string;
  modelRequested: string;
  modelServed: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  ms: number;
  ttftMs: number | null;
  cost: number | null;
  finishReason: string | null;
  cached: boolean;
}

export const callLog: CallRecord[] = [];

export function resetCallLog(): void {
  callLog.length = 0;
}

export class UsageCapError extends Error {
  constructor(
    public readonly status: number,
    public readonly bodyText: string,
  ) {
    super(`Nexus usage cap reached (HTTP ${status})`);
    this.name = "UsageCapError";
  }
}

let usageCapHit = false;

export function hasHitUsageCap(): boolean {
  return usageCapHit;
}

function apiKey(): string {
  const key = process.env.FIREWORKS_API_KEY;
  if (!key) throw new Error("FIREWORKS_API_KEY is not set");
  return key;
}

// ---------------------------------------------------------------------------
// Concurrency limit (8 in-flight requests)
// ---------------------------------------------------------------------------
class Semaphore {
  private active = 0;
  private queue: (() => void)[] = [];
  constructor(private readonly max: number) {}
  async acquire(): Promise<void> {
    if (this.active < this.max) {
      this.active++;
      return;
    }
    await new Promise<void>((res) => this.queue.push(res));
    this.active++;
  }
  release(): void {
    this.active--;
    const next = this.queue.shift();
    if (next) next();
  }
  async run<T>(fn: () => Promise<T>): Promise<T> {
    await this.acquire();
    try {
      return await fn();
    } finally {
      this.release();
    }
  }
}

const limiter = new Semaphore(8);

// ---------------------------------------------------------------------------
// Chat completions
// ---------------------------------------------------------------------------
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  tag?: string;
  json?: boolean;
  fresh?: boolean;
}

interface RawChatResult {
  content: string;
  modelServed: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  cost: number | null;
  finishReason: string | null;
}

class HttpStatusError extends Error {
  constructor(
    public readonly status: number,
    public readonly bodyText: string,
  ) {
    super(`HTTP ${status}: ${bodyText.slice(0, 300)}`);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function buildRequestBody(opts: ChatOptions): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: NEXUS_AUTO_MODEL,
    messages: opts.messages,
    temperature: opts.temperature ?? 0,
  };
  if (opts.maxTokens !== undefined) body.max_tokens = opts.maxTokens;
  if (opts.json) body.response_format = { type: "json_object" };
  return body;
}

function cacheKeyForBody(body: Record<string, unknown>): string {
  return createHash("sha256").update(JSON.stringify(body)).digest("hex");
}

function cachePath(key: string): string {
  return resolve(nexusCacheDir, `${key}.json`);
}

function readCache(key: string): RawChatResult | null {
  const path = cachePath(key);
  if (!existsSync(path)) return null;
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as { response?: RawChatResult };
    if (!parsed || typeof parsed.response !== "object" || parsed.response === null) return null;
    const r = parsed.response;
    if (typeof r.content !== "string" || typeof r.modelServed !== "string") return null;
    return r;
  } catch {
    return null;
  }
}

function writeCache(key: string, result: RawChatResult): void {
  mkdirSync(nexusCacheDir, { recursive: true });
  const path = cachePath(key);
  const tmp = `${path}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  writeFileSync(tmp, JSON.stringify({ response: result }, null, 2) + "\n");
  renameSync(tmp, path);
}

async function rawChat(body: Record<string, unknown>): Promise<RawChatResult> {
  if (usageCapHit) throw new UsageCapError(402, "usage cap already reached");
  const maxAttempts = 5;
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(`${INFERENCE_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      if (res.status === 402) {
        const text = await res.text();
        usageCapHit = true;
        throw new UsageCapError(402, text);
      }
      if (res.status === 429 || res.status >= 500) {
        const text = await res.text();
        const retryAfter = res.headers.get("retry-after");
        const waitMs = retryAfter
          ? Number(retryAfter) * 1000
          : Math.min(8000, 500 * 2 ** attempt) + Math.floor(Math.random() * 200);
        lastErr = new HttpStatusError(res.status, text);
        await sleep(waitMs);
        continue;
      }
      if (!res.ok) {
        const text = await res.text();
        throw new HttpStatusError(res.status, text);
      }
      const json = (await res.json()) as {
        model?: string;
        choices?: {
          message?: { content?: string | null };
          finish_reason?: string | null;
        }[];
        usage?: {
          prompt_tokens?: number;
          completion_tokens?: number;
          total_tokens?: number;
          cost?: number;
        };
      };
      const choice = json.choices?.[0];
      const content = choice?.message?.content ?? "";
      return {
        content,
        modelServed: json.model ?? NEXUS_AUTO_MODEL,
        promptTokens: json.usage?.prompt_tokens ?? 0,
        completionTokens: json.usage?.completion_tokens ?? 0,
        totalTokens:
          json.usage?.total_tokens ??
          (json.usage?.prompt_tokens ?? 0) + (json.usage?.completion_tokens ?? 0),
        cost: typeof json.usage?.cost === "number" ? json.usage.cost : null,
        finishReason: choice?.finish_reason ?? null,
      };
    } catch (err) {
      lastErr = err;
      if (err instanceof HttpStatusError || err instanceof UsageCapError) throw err;
      if (attempt < maxAttempts - 1) {
        await sleep(Math.min(8000, 500 * 2 ** attempt) + Math.floor(Math.random() * 200));
        continue;
      }
      throw err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("chat completion failed");
}

function cachedRecord(tag: string, result: RawChatResult): CallRecord {
  return {
    tag,
    modelRequested: NEXUS_AUTO_MODEL,
    modelServed: result.modelServed,
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    ms: 0,
    ttftMs: null,
    cost: 0,
    finishReason: result.finishReason,
    cached: true,
  };
}

export async function chat(opts: ChatOptions): Promise<CallRecord & { content: string }> {
  const tag = opts.tag ?? "call";
  const body = buildRequestBody(opts);
  const key = cacheKeyForBody(body);
  const fresh = opts.fresh === true;
  const hit = fresh ? null : readCache(key);
  if (hit) {
    const record = cachedRecord(tag, hit);
    callLog.push(record);
    return { ...record, content: hit.content };
  }
  const started = Date.now();
  return limiter.run(async () => {
    const hitInside = fresh ? null : readCache(key);
    if (hitInside) {
      const record = cachedRecord(tag, hitInside);
      callLog.push(record);
      return { ...record, content: hitInside.content };
    }
    const result = await rawChat(body);
    const ms = Date.now() - started;
    writeCache(key, result);
    const record: CallRecord = {
      tag,
      modelRequested: NEXUS_AUTO_MODEL,
      modelServed: result.modelServed,
      promptTokens: result.promptTokens,
      completionTokens: result.completionTokens,
      totalTokens: result.totalTokens,
      ms,
      ttftMs: null,
      cost: result.cost,
      finishReason: result.finishReason,
      cached: false,
    };
    callLog.push(record);
    return { ...record, content: result.content };
  });
}

// ---------------------------------------------------------------------------
// JSON extraction
// ---------------------------------------------------------------------------
export function extractJson<T = unknown>(content: string): T {
  const trimmed = content.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as T;
  } catch {
    // Try the first JSON array or object in the text.
    const firstArray = candidate.indexOf("[");
    const firstObject = candidate.indexOf("{");
    const starts = [firstArray, firstObject].filter((i) => i >= 0);
    if (starts.length === 0) throw new Error("No JSON found in model output");
    const start = Math.min(...starts);
    const open = candidate[start];
    const close = open === "[" ? "]" : "}";
    const end = candidate.lastIndexOf(close);
    if (end <= start) throw new Error("Incomplete JSON in model output");
    return JSON.parse(candidate.slice(start, end + 1)) as T;
  }
}

export async function chatJson<T = unknown>(
  opts: ChatOptions,
): Promise<CallRecord & { content: string; data: T }> {
  let lastRes: (CallRecord & { content: string }) | null = null;
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const maxTokens =
      attempt === 0
        ? opts.maxTokens
        : Math.max((opts.maxTokens ?? 300) * 2 ** attempt, 2400 * attempt);
    const res = await chat({
      ...opts,
      maxTokens,
      tag: attempt === 0 ? opts.tag : `${opts.tag ?? "call"}:retry-json-${attempt}`,
    });
    lastRes = res;
    try {
      return { ...res, data: extractJson<T>(res.content) };
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(
    `Could not parse JSON from response (tag=${opts.tag}, model=${lastRes?.modelServed}, finish=${lastRes?.finishReason}, contentLen=${lastRes?.content.length}): ${lastRes?.content.slice(0, 200)} (${lastErr instanceof Error ? lastErr.message : String(lastErr)})`,
  );
}

// ---------------------------------------------------------------------------
// Usage Savings API (actual cost)
// ---------------------------------------------------------------------------
export interface UsageSavingsModelRow {
  model: string;
  costUsd: number | null;
  inputTokens: number;
  outputTokens: number;
}

export interface UsageSavingsSnapshot {
  ok: boolean;
  error: string | null;
  accountFound: boolean;
  range: { start: string; end: string };
  totalCostUsd: number | null;
  byModel: UsageSavingsModelRow[];
  rawTotalSize: number | null;
}

interface ProtoDate {
  year: number;
  month: number;
  day: number;
}

function protoDate(d: Date): ProtoDate {
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function moneyToUsd(m: { units?: string | number; nanos?: number } | undefined): number | null {
  if (!m) return null;
  const units = Number(m.units ?? 0);
  const nanos = Number(m.nanos ?? 0);
  if (!Number.isFinite(units) || !Number.isFinite(nanos)) return null;
  return units + nanos / 1e9;
}

let accountNameCache: string | null | undefined;

export async function discoverAccountName(): Promise<string | null> {
  if (accountNameCache !== undefined) return accountNameCache;
  try {
    const res = await fetch(`${API_BASE}/accounts`, {
      headers: { Authorization: `Bearer ${apiKey()}` },
    });
    if (!res.ok) {
      accountNameCache = null;
      return null;
    }
    const json = (await res.json()) as { accounts?: { name?: string }[] };
    const name = json.accounts?.[0]?.name ?? null;
    accountNameCache = name;
    return name;
  } catch {
    accountNameCache = null;
    return null;
  }
}

export async function queryUsageSavings(
  startDate: Date,
  endDate: Date,
): Promise<UsageSavingsSnapshot> {
  const accountName = await discoverAccountName();
  const range = { start: isoDay(startDate), end: isoDay(endDate) };
  if (!accountName) {
    return {
      ok: false,
      error: "account id not found",
      accountFound: false,
      range,
      totalCostUsd: null,
      byModel: [],
      rawTotalSize: null,
    };
  }
  try {
    const res = await fetch(`${API_BASE}/${accountName}/usageSavings:query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: protoDate(startDate),
        endDate: protoDate(endDate),
        groupBy: ["MODEL"],
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      return {
        ok: false,
        error: `usageSavings query failed: HTTP ${res.status} ${text.slice(0, 200)}`,
        accountFound: true,
        range,
        totalCostUsd: null,
        byModel: [],
        rawTotalSize: null,
      };
    }
    const json = (await res.json()) as {
      total?: { actualTotalCost?: { units?: string; nanos?: number } };
      usageSavings?: {
        actualTotalCost?: { units?: string; nanos?: number };
        inputTokens?: string;
        outputTokens?: string;
        dimensions?: { model?: string };
      }[];
      totalSize?: number;
    };
    const byModel: UsageSavingsModelRow[] = (json.usageSavings ?? []).map((row) => ({
      model: row.dimensions?.model ?? "",
      costUsd: moneyToUsd(row.actualTotalCost),
      inputTokens: Number(row.inputTokens ?? 0),
      outputTokens: Number(row.outputTokens ?? 0),
    }));
    return {
      ok: true,
      error: null,
      accountFound: true,
      range,
      totalCostUsd: moneyToUsd(json.total?.actualTotalCost),
      byModel,
      rawTotalSize: json.totalSize ?? null,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      accountFound: true,
      range,
      totalCostUsd: null,
      byModel: [],
      rawTotalSize: null,
    };
  }
}

// A wide range around a run, to be robust to timezone day boundaries.
export function usageRangeAround(startMs: number, endMs: number): { start: Date; end: Date } {
  const start = new Date(startMs - 24 * 3600 * 1000);
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(endMs + 48 * 3600 * 1000);
  end.setUTCHours(0, 0, 0, 0);
  return { start, end };
}

export function sumCallTokens(records: CallRecord[]): {
  calls: number;
  cachedCalls: number;
  uncachedCalls: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costSum: number | null;
  servedCounts: Record<string, number>;
} {
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let costSum = 0;
  let anyCost = false;
  let cachedCalls = 0;
  let uncachedCalls = 0;
  const servedCounts: Record<string, number> = {};
  for (const r of records) {
    promptTokens += r.promptTokens;
    completionTokens += r.completionTokens;
    totalTokens += r.totalTokens;
    if (r.cost !== null) {
      costSum += r.cost;
      anyCost = true;
    }
    if (r.cached) cachedCalls++;
    else uncachedCalls++;
    servedCounts[r.modelServed] = (servedCounts[r.modelServed] ?? 0) + 1;
  }
  return {
    calls: records.length,
    cachedCalls,
    uncachedCalls,
    promptTokens,
    completionTokens,
    totalTokens,
    costSum: anyCost ? costSum : null,
    servedCounts,
  };
}
