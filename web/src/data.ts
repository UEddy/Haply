import type { HearingRow, Position, ReplayData, ReplayIndexEntry } from "./types";

export interface AppData {
  replayIndex: ReplayIndexEntry[];
  replays: Record<string, ReplayData>;
  hearings: HearingRow[];
  positions: Position[];
  defaultReplayId: string;
}

async function getJson<T>(name: string): Promise<T> {
  const base = import.meta.env.BASE_URL;
  const url = `${base}data/${name}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url}`);
  return (await res.json()) as T;
}

export async function loadReplayFile(file: string): Promise<ReplayData> {
  return getJson<ReplayData>(file);
}

export async function loadAppData(): Promise<AppData> {
  const [replayIndex, demo, hearings, positions] = await Promise.all([
    getJson<ReplayIndexEntry[]>("replays.json"),
    getJson<ReplayData>("replay.json"),
    getJson<HearingRow[]>("hearings.json"),
    getJson<Position[]>("positions.json"),
  ]);
  const demoEntry = replayIndex.find((e) => !e.heldOut) ?? replayIndex[0];
  const replays: Record<string, ReplayData> = {};
  if (demoEntry) replays[demoEntry.id] = demo;
  return {
    replayIndex,
    replays,
    hearings,
    positions,
    defaultReplayId: demoEntry?.id ?? "",
  };
}
