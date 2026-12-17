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
  queueMs: number;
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
  constructor(private max: number) {}
  setMax(max: number): void {
    this.max = max;
  }
  async acquire(): Promise<number> {
    const requestedAt = performance.now();
    if (this.active < this.max) {
      this.active++;
      return 0;
    }
    await new Promise<void>((res) => this.queue.push(res));
    this.active++;
    return performance.now() - requestedAt;
  }
  release(): void {
    this.active--;
    const next = this.queue.shift();
    if (next) next();
  }
  async run<T>(fn: (queueMs: number) => Promise<T>): Promise<T> {
    const queueMs = await this.acquire();
    try {
      return await fn(queueMs);
    } finally {
      this.release();
    }
  }
}

const limiter = new Semaphore(8);

export function setConcurrency(max: number): void {
  if (!Number.isInteger(max) || max < 1) {
    throw new Error(`Invalid concurrency: ${max}`);
  }
  limiter.setMax(max);
}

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
  reasoningEffort?: "low" | "medium" | "high";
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

export function buildRequestBody(opts: ChatOptions): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: NEXUS_AUTO_MODEL,
    messages: opts.messages,
    temperature: opts.temperature ?? 0,
  };
  if (opts.maxTokens !== undefined) body.max_tokens = opts.maxTokens;
  if (opts.json) body.response_format = { type: "json_object" };
  if (opts.reasoningEffort !== undefined) body.reasoning_effort = opts.reasoningEffort;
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

interface RawChatWithTtft {
  result: RawChatResult;
  ttftMs: number | null;
}

interface StreamUsage {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  cost?: number;
}

async function parseStream(
  res: Response,
  startedPerf: number,
): Promise<RawChatWithTtft> {
  const reader = res.body?.getReader();
  if (!reader) throw new Error("Streaming response had no body");
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let ttftMs: number | null = null;
  let modelServed: string | null = null;
  let finishReason: string | null = null;
  let usage: StreamUsage | undefined;
  const handleLine = (line: string): void => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    const payload = trimmed.slice(5).trim();
    if (payload === "" || payload === "[DONE]") return;
    let chunk: {
      model?: string;
      choices?: {
        delta?: {
          content?: string | null;
          reasoning_content?: string | null;
          reasoning?: string | null;
        };
        finish_reason?: string | null;
      }[];
      usage?: StreamUsage | null;
    };
    try {
      chunk = JSON.parse(payload) as typeof chunk;
    } catch {
      return;
    }
    if (typeof chunk.model === "string" && chunk.model.length > 0) {
      modelServed = chunk.model;
    }
    const choice = chunk.choices?.[0];
    const delta = choice?.delta;
    if (delta) {
      const hasContent = typeof delta.content === "string" && delta.content.length > 0;
      const hasReasoning =
        (typeof delta.reasoning_content === "string" && delta.reasoning_content.length > 0) ||
        (typeof delta.reasoning === "string" && delta.reasoning.length > 0);
      if ((hasContent || hasReasoning) && ttftMs === null) {
        ttftMs = Math.round(performance.now() - startedPerf);
      }
      if (typeof delta.content === "string") content += delta.content;
    }
    if (typeof choice?.finish_reason === "string") finishReason = choice.finish_reason;
    if (chunk.usage && typeof chunk.usage === "object") usage = chunk.usage;
  };
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl = buffer.indexOf("\n");
    while (nl >= 0) {
      handleLine(buffer.slice(0, nl));
      buffer = buffer.slice(nl + 1);
      nl = buffer.indexOf("\n");
    }
  }
  buffer += decoder.decode();
  if (buffer.trim().length > 0) handleLine(buffer);
  return {
    result: {
      content,
      modelServed: modelServed ?? NEXUS_AUTO_MODEL,
      promptTokens: usage?.prompt_tokens ?? 0,
      completionTokens: usage?.completion_tokens ?? 0,
      totalTokens:
        usage?.total_tokens ??
        (usage?.prompt_tokens ?? 0) + (usage?.completion_tokens ?? 0),
      cost: typeof usage?.cost === "number" ? usage.cost : null,
      finishReason,
    },
    ttftMs,
  };
}

async function rawChat(body: Record<string, unknown>): Promise<RawChatWithTtft> {
  if (usageCapHit) throw new UsageCapError(402, "usage cap already reached");
  const maxAttempts = 5;
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const startedPerf = performance.now();
      const res = await fetch(`${INFERENCE_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...body,
          stream: true,
          stream_options: { include_usage: true },
        }),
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
      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        const json = (await res.json()) as {
          model?: string;
          choices?: {
            message?: { content?: string | null };
            finish_reason?: string | null;
          }[];
          usage?: StreamUsage;
        };
        const choice = json.choices?.[0];
        const content = choice?.message?.content ?? "";
        return {
          result: {
            content,
            modelServed: json.model ?? NEXUS_AUTO_MODEL,
            promptTokens: json.usage?.prompt_tokens ?? 0,
            completionTokens: json.usage?.completion_tokens ?? 0,
            totalTokens:
              json.usage?.total_tokens ??
              (json.usage?.prompt_tokens ?? 0) + (json.usage?.completion_tokens ?? 0),
            cost: typeof json.usage?.cost === "number" ? json.usage.cost : null,
            finishReason: choice?.finish_reason ?? null,
          },
          ttftMs: null,
        };
      }
      return await parseStream(res, startedPerf);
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
    queueMs: 0,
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
  return limiter.run(async (queueMs) => {
    const hitInside = fresh ? null : readCache(key);
    if (hitInside) {
      const record = cachedRecord(tag, hitInside);
      callLog.push(record);
      return { ...record, content: hitInside.content };
    }
    const started = Date.now();
    const { result, ttftMs } = await rawChat(body);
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
      queueMs,
      ttftMs,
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

export class ChatJsonError extends Error {
  constructor(
    message: string,
    public readonly attempts: CallRecord[],
  ) {
    super(message);
    this.name = "ChatJsonError";
  }
}

export async function chatJson<T = unknown>(
  opts: ChatOptions,
): Promise<CallRecord & { content: string; data: T; attempts: CallRecord[] }> {
  let lastRes: (CallRecord & { content: string }) | null = null;
  let lastErr: unknown = null;
  const attempts: CallRecord[] = [];
  for (let attempt = 0; attempt < 4; attempt++) {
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
    const { content: _content, ...record } = res;
    attempts.push(record);
    try {
      return { ...res, data: extractJson<T>(res.content), attempts };
    } catch (err) {
      lastErr = err;
    }
  }
  throw new ChatJsonError(
    `Could not parse JSON from response (tag=${opts.tag}, model=${lastRes?.modelServed}, finish=${lastRes?.finishReason}, contentLen=${lastRes?.content.length}): ${lastRes?.content.slice(0, 200)} (${lastErr instanceof Error ? lastErr.message : String(lastErr)})`,
    attempts,
  );
}

// ---------------------------------------------------------------------------
// Usage Savings API (actual cost, baseline cost and estimated savings)
// ---------------------------------------------------------------------------
export interface MoneyValue {
  units: number | null;
  nanos: number | null;
  currencyCode: string | null;
  usd: number | null;
}

export interface UsageSavingsModelRow {
  model: string;
  costUsd: number | null;
  actualTotalCost: MoneyValue | null;
  baselineCost: MoneyValue | null;
  estimatedSavings: MoneyValue | null;
  estimatedSavingsFraction: number | null;
  cacheHitRateFraction: number | null;
  inputTokens: number;
  cacheReadInputTokens: number;
  cacheWriteInputTokens: number;
  outputTokens: number;
}

export interface UsageSavingsTotal {
  costUsd: number | null;
  actualTotalCost: MoneyValue | null;
  baselineCost: MoneyValue | null;
  estimatedSavings: MoneyValue | null;
  estimatedSavingsFraction: number | null;
  cacheHitRateFraction: number | null;
  inputTokens: number;
  cacheReadInputTokens: number;
  cacheWriteInputTokens: number;
  outputTokens: number;
}

export interface UsageSavingsSnapshot {
  ok: boolean;
  error: string | null;
  accountFound: boolean;
  range: { start: string; end: string };
  totalCostUsd: number | null;
  total: UsageSavingsTotal | null;
  byModel: UsageSavingsModelRow[];
  rawTotalSize: number | null;
  basis: unknown;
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

interface RawMoney {
  units?: string | number;
  nanos?: number | string;
  currencyCode?: string;
}

function parseMoney(m: RawMoney | undefined | null): MoneyValue | null {
  if (!m || typeof m !== "object") return null;
  const unitsRaw = m.units ?? null;
  const nanosRaw = m.nanos ?? null;
  const units = unitsRaw === null ? null : Number(unitsRaw);
  const nanos = nanosRaw === null ? null : Number(nanosRaw);
  const currencyCode = typeof m.currencyCode === "string" ? m.currencyCode : null;
  const usd =
    units !== null && nanos !== null && Number.isFinite(units) && Number.isFinite(nanos)
      ? units + nanos / 1e9
      : null;
  return {
    units: units !== null && Number.isFinite(units) ? units : null,
    nanos: nanos !== null && Number.isFinite(nanos) ? nanos : null,
    currencyCode,
    usd,
  };
}

function moneyToUsd(m: RawMoney | undefined | null): number | null {
  return parseMoney(m)?.usd ?? null;
}

function numOrNull(v: unknown): number | null {
  if (v === undefined || v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function numOrZero(v: unknown): number {
  const n = numOrNull(v);
  return n ?? 0;
}

interface RawUsageSavingsFields {
  actualTotalCost?: RawMoney;
  baselineCost?: RawMoney;
  estimatedSavings?: RawMoney;
  estimatedSavingsFraction?: number | string;
  cacheHitRateFraction?: number | string;
  inputTokens?: string | number;
  cacheReadInputTokens?: string | number;
  cacheWriteInputTokens?: string | number;
  outputTokens?: string | number;
}

function parseSavingsFields(row: RawUsageSavingsFields | undefined): UsageSavingsTotal {
  const actualTotalCost = parseMoney(row?.actualTotalCost);
  return {
    costUsd: actualTotalCost?.usd ?? null,
    actualTotalCost,
    baselineCost: parseMoney(row?.baselineCost),
    estimatedSavings: parseMoney(row?.estimatedSavings),
    estimatedSavingsFraction: numOrNull(row?.estimatedSavingsFraction),
    cacheHitRateFraction: numOrNull(row?.cacheHitRateFraction),
    inputTokens: numOrZero(row?.inputTokens),
    cacheReadInputTokens: numOrZero(row?.cacheReadInputTokens),
    cacheWriteInputTokens: numOrZero(row?.cacheWriteInputTokens),
    outputTokens: numOrZero(row?.outputTokens),
  };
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

function failedSnapshot(
  range: { start: string; end: string },
  accountFound: boolean,
  error: string,
): UsageSavingsSnapshot {
  return {
    ok: false,
    error,
    accountFound,
    range,
    totalCostUsd: null,
    total: null,
    byModel: [],
    rawTotalSize: null,
    basis: null,
  };
}

export async function queryUsageSavings(
  startDate: Date,
  endDate: Date,
  opts?: { groupBy?: string[]; timeDimension?: string; scope?: string },
): Promise<UsageSavingsSnapshot> {
  const accountName = await discoverAccountName();
  const range = { start: isoDay(startDate), end: isoDay(endDate) };
  if (!accountName) {
    return failedSnapshot(range, false, "account id not found");
  }
  try {
    // endDate is exclusive: it must be the day after the last day in range.
    const res = await fetch(`${API_BASE}/${accountName}/usageSavings:query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        startDate: protoDate(startDate),
        endDate: protoDate(endDate),
        scope: opts?.scope ?? "ACCOUNT",
        groupBy: opts?.groupBy ?? ["MODEL"],
        timeDimension: opts?.timeDimension ?? "DAY",
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      return failedSnapshot(
        range,
        true,
        `usageSavings query failed: HTTP ${res.status} ${text.slice(0, 200)}`,
      );
    }
    const json = (await res.json()) as {
      total?: RawUsageSavingsFields;
      usageSavings?: (RawUsageSavingsFields & { dimensions?: { model?: string } })[];
      totalSize?: number;
      basis?: unknown;
    };
    const byModel: UsageSavingsModelRow[] = (json.usageSavings ?? []).map((row) => {
      const fields = parseSavingsFields(row);
      return {
        model: row.dimensions?.model ?? "",
        ...fields,
      };
    });
    const total = json.total ? parseSavingsFields(json.total) : null;
    return {
      ok: true,
      error: null,
      accountFound: true,
      range,
      totalCostUsd: total?.actualTotalCost?.usd ?? null,
      total,
      byModel,
      rawTotalSize: json.totalSize ?? null,
      basis: json.basis ?? null,
    };
  } catch (err) {
    return failedSnapshot(range, true, err instanceof Error ? err.message : String(err));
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
  let missingCost = false;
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
    } else {
      missingCost = true;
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
    costSum: anyCost && !missingCost ? costSum : null,
    servedCounts,
  };
}
