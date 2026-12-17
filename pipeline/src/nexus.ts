import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const MODELS_PATH = resolve(root, "data/nexus-models.json");

const INFERENCE_BASE = "https://api.fireworks.ai/inference/v1";
const API_BASE = "https://api.fireworks.ai/v1";

export type ModelKind = "fast" | "strong" | "auto";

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
  fallbackFrom: string | null;
}

export const callLog: CallRecord[] = [];

export function resetCallLog(): void {
  callLog.length = 0;
}

function apiKey(): string {
  const key = process.env.FIREWORKS_API_KEY;
  if (!key) throw new Error("FIREWORKS_API_KEY is not set");
  return key;
}

// ---------------------------------------------------------------------------
// Concurrency limit (4 in-flight requests)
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

const limiter = new Semaphore(4);

// ---------------------------------------------------------------------------
// Model list and selection
// ---------------------------------------------------------------------------
let cachedModelIds: string[] | null = null;

export function refreshModels(): string[] {
  return cachedModelIds ?? loadModelsFromFile();
}

function loadModelsFromFile(): string[] {
  if (!existsSync(MODELS_PATH)) {
    throw new Error(
      `Model list missing at ${MODELS_PATH}; run positions or refreshModelsFromApi first`,
    );
  }
  const ids = JSON.parse(readFileSync(MODELS_PATH, "utf8")) as string[];
  cachedModelIds = ids;
  return ids;
}

export async function fetchAndSaveModels(): Promise<string[]> {
  const res = await fetch(`${INFERENCE_BASE}/models`, {
    headers: { Authorization: `Bearer ${apiKey()}` },
  });
  if (!res.ok) {
    throw new Error(`GET /models failed with status ${res.status}`);
  }
  const json = (await res.json()) as { data?: { id?: string }[] };
  const ids = (json.data ?? [])
    .map((m) => m.id)
    .filter((id): id is string => typeof id === "string" && id.length > 0);
  mkdirSync(dirname(MODELS_PATH), { recursive: true });
  writeFileSync(MODELS_PATH, JSON.stringify(ids, null, 2) + "\n");
  cachedModelIds = ids;
  return ids;
}

export interface ModelSelection {
  fast: string;
  strong: string;
  availableIds: string[];
}

export function selectModels(ids: string[]): ModelSelection {
  const pick = (preferred: string[], fallbackIncludes: string[]): string => {
    for (const id of preferred) {
      if (ids.includes(id)) return id;
    }
    for (const needle of fallbackIncludes) {
      const found = ids.find((id) => id.includes(needle));
      if (found) return found;
    }
    throw new Error(`No suitable model found for ${preferred.join(", ")}`);
  };
  const fast = pick(
    [
      "accounts/fireworks/models/deepseek-v4p1-flash",
      "accounts/fireworks/models/glm-5p3-flash",
    ],
    ["deepseek-v4p1-flash", "glm-5p3-flash", "flash"],
  );
  const strong = pick(
    ["accounts/fireworks/models/kimi-k3", "accounts/fireworks/models/glm-5p3"],
    ["kimi-k3", "glm-5p3"],
  );
  return { fast, strong, availableIds: ids };
}

export function getModelSelection(): ModelSelection {
  const ids = cachedModelIds ?? loadModelsFromFile();
  return selectModels(ids);
}

// Some Nexus plans only allow the router aliases. When a direct model id is
// refused with 403, fall back to an allowed alias and record both.
const FALLBACK_ALIAS: Record<Exclude<ModelKind, "auto">, string> = {
  fast: "nexus",
  strong: "firerouter",
};

const resolvedModel: Partial<Record<ModelKind, { requested: string; actual: string }>> = {};

function requestedModelFor(kind: ModelKind): string {
  if (kind === "auto") return "auto";
  const sel = getModelSelection();
  return kind === "fast" ? sel.fast : sel.strong;
}

// ---------------------------------------------------------------------------
// Chat completions
// ---------------------------------------------------------------------------
export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  kind: ModelKind;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
  tag?: string;
  json?: boolean;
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

function isModelNotIncluded(err: HttpStatusError): boolean {
  return err.status === 403 && /not included|Nexus plan/i.test(err.bodyText);
}

async function rawChat(
  model: string,
  opts: ChatOptions,
): Promise<RawChatResult> {
  const body: Record<string, unknown> = {
    model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0,
  };
  if (opts.maxTokens !== undefined) body.max_tokens = opts.maxTokens;
  if (opts.json) body.response_format = { type: "json_object" };

  const maxAttempts = 5;
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const started = Date.now();
      const res = await fetch(`${INFERENCE_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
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
      const ms = Date.now() - started;
      const choice = json.choices?.[0];
      const content = choice?.message?.content ?? "";
      return {
        content,
        modelServed: json.model ?? model,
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
      if (err instanceof HttpStatusError) throw err;
      if (attempt < maxAttempts - 1) {
        await sleep(Math.min(8000, 500 * 2 ** attempt) + Math.floor(Math.random() * 200));
        continue;
      }
      throw err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("chat completion failed");
}

export async function chat(opts: ChatOptions): Promise<CallRecord & { content: string }> {
  const tag = opts.tag ?? "call";
  const requested = resolvedModel[opts.kind]?.requested ?? requestedModelFor(opts.kind);
  const started = Date.now();
  return limiter.run(async () => {
    let actual = resolvedModel[opts.kind]?.actual ?? requested;
    let fallbackFrom: string | null = null;
    let result: RawChatResult;
    try {
      result = await rawChat(actual, opts);
    } catch (err) {
      if (
        opts.kind !== "auto" &&
        err instanceof HttpStatusError &&
        isModelNotIncluded(err) &&
        actual === requested
      ) {
        const alias = FALLBACK_ALIAS[opts.kind];
        resolvedModel[opts.kind] = { requested, actual: alias };
        fallbackFrom = requested;
        actual = alias;
        result = await rawChat(actual, opts);
      } else {
        throw err;
      }
    }
    if (opts.kind !== "auto" && !resolvedModel[opts.kind]) {
      resolvedModel[opts.kind] = { requested, actual };
    }
    const ms = Date.now() - started;
    const record: CallRecord = {
      tag,
      modelRequested: requested,
      modelServed: result.modelServed,
      promptTokens: result.promptTokens,
      completionTokens: result.completionTokens,
      totalTokens: result.totalTokens,
      ms,
      ttftMs: null,
      cost: result.cost,
      finishReason: result.finishReason,
      fallbackFrom,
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
    `Could not parse JSON from ${opts.kind} response (tag=${opts.tag}, model=${lastRes?.modelServed}, finish=${lastRes?.finishReason}, contentLen=${lastRes?.content.length}): ${lastRes?.content.slice(0, 200)} (${lastErr instanceof Error ? lastErr.message : String(lastErr)})`,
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
  const servedCounts: Record<string, number> = {};
  for (const r of records) {
    promptTokens += r.promptTokens;
    completionTokens += r.completionTokens;
    totalTokens += r.totalTokens;
    if (r.cost !== null) {
      costSum += r.cost;
      anyCost = true;
    }
    servedCounts[r.modelServed] = (servedCounts[r.modelServed] ?? 0) + 1;
  }
  return {
    calls: records.length,
    promptTokens,
    completionTokens,
    totalTokens,
    costSum: anyCost ? costSum : null,
    servedCounts,
  };
}

export function resolveModelInfo(): Record<string, { requested: string; actual: string | null }> {
  const out: Record<string, { requested: string; actual: string | null }> = {};
  for (const kind of ["fast", "strong", "auto"] as ModelKind[]) {
    const resolved = resolvedModel[kind];
    out[kind] = {
      requested: resolved?.requested ?? requestedModelFor(kind),
      actual: kind === "auto" ? "auto" : (resolved?.actual ?? null),
    };
  }
  return out;
}
