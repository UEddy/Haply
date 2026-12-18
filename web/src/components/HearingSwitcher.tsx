import type { ReplayIndexEntry } from "../types";

export const HELD_OUT_NOTE = "Held-out hearing, not used in tuning";

export function orderedReplayEntries(entries: ReplayIndexEntry[]): ReplayIndexEntry[] {
  const demo = entries.filter((e) => !e.heldOut);
  const heldOut = entries.filter((e) => e.heldOut);
  return [...demo, ...heldOut];
}

export function defaultReplayId(entries: ReplayIndexEntry[]): string {
  const ordered = orderedReplayEntries(entries);
  return ordered[0]?.id ?? "";
}

interface HearingSwitcherProps {
  entries: ReplayIndexEntry[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function HearingSwitcher({ entries, selectedId, onSelect }: HearingSwitcherProps) {
  const ordered = orderedReplayEntries(entries);
  return (
    <div className="hearing-switcher" role="group" aria-label="Hearing">
      {ordered.map((entry) => {
        const active = entry.id === selectedId;
        return (
          <button
            key={entry.id}
            type="button"
            className={active ? "hearing-option is-active" : "hearing-option"}
            aria-pressed={active}
            onClick={() => onSelect(entry.id)}
          >
            <span className="hearing-option-label">{entry.label}</span>
            {entry.heldOut ? (
              <span className="hearing-option-note mono">{HELD_OUT_NOTE}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
