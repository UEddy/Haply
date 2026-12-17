export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function formatMs(ms: number): string {
  return `${ms.toLocaleString("en-US")} ms`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatPercent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

export function speakerLabelWithPeriod(label: string): string {
  const trimmed = label.trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

export function sentenceIdsOf(p: { sentenceId: string; sentenceIds?: string[] }): string[] {
  return p.sentenceIds && p.sentenceIds.length > 0 ? p.sentenceIds : [p.sentenceId];
}
