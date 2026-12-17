import type { HearingRow, Position, ReplayData } from "./types";

export interface AppData {
  replay: ReplayData;
  hearings: HearingRow[];
  positions: Position[];
}

async function getJson<T>(name: string): Promise<T> {
  const base = import.meta.env.BASE_URL;
  const url = `${base}data/${name}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url}`);
  return (await res.json()) as T;
}

export async function loadAppData(): Promise<AppData> {
  const [replay, hearings, positions] = await Promise.all([
    getJson<ReplayData>("replay.json"),
    getJson<HearingRow[]>("hearings.json"),
    getJson<Position[]>("positions.json"),
  ]);
  return { replay, hearings, positions };
}
