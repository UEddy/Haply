import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  HELD_OUT_NOTE,
  HearingSwitcher,
  defaultReplayId,
  orderedReplayEntries,
} from "../src/components/HearingSwitcher";
import type { ReplayData, ReplayIndexEntry } from "../src/types";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const dataDir = resolve(root, "web/public/data");

const entries = JSON.parse(
  readFileSync(resolve(dataDir, "replays.json"), "utf8"),
) as ReplayIndexEntry[];

describe("hearing switcher", () => {
  it("lists the demo replay first and marks every held-out hearing after it", () => {
    expect(entries.length).toBe(4);
    expect(entries[0].heldOut).toBe(false);
    expect(entries[0].file).toBe("replay.json");
    expect(entries.slice(1).every((e) => e.heldOut)).toBe(true);
    for (const entry of entries.slice(1)) {
      expect(entry.note).toBe(HELD_OUT_NOTE);
      expect(HELD_OUT_NOTE).toBe("Held-out hearing, not used in tuning");
    }
    expect(defaultReplayId(entries)).toBe(entries[0].id);
    const heldOutIds = entries.filter((e) => e.heldOut).map((e) => e.id);
    expect(
      orderedReplayEntries([entries[1], entries[0], ...entries.slice(2)]).map((e) => e.id),
    ).toEqual([entries[0].id, ...heldOutIds]);
  });

  it("exports each hearing to its own file with the right clock", () => {
    for (const entry of entries) {
      const file = resolve(dataDir, entry.file);
      expect(existsSync(file), entry.file).toBe(true);
      const replay = JSON.parse(readFileSync(file, "utf8")) as ReplayData;
      expect(replay.hearing.packageId).toBe(entry.packageId);
      expect(replay.events.length).toBeGreaterThan(0);
      expect(replay.transcript.length).toBeGreaterThan(0);
      expect(replay.cards.length).toBeGreaterThan(0);
      if (entry.heldOut) {
        expect(replay.hearing.clock).toBe("simulated-150wpm");
      } else {
        expect(replay.hearing.clock).toBe("video-length");
      }
    }
  });

  it("renders every hearing, keeps the demo default and marks held-out options", () => {
    const demoId = entries[0].id;
    const html = renderToStaticMarkup(
      createElement(HearingSwitcher, {
        entries,
        selectedId: demoId,
        onSelect: () => {},
      }),
    );
    const optionLabels = [...html.matchAll(/class="hearing-option-label">([^<]+)</g)].map(
      (m) => m[1],
    );
    expect(optionLabels).toEqual(entries.map((e) => e.label));
    expect(html.split(HELD_OUT_NOTE).length - 1).toBe(3);
    expect(html.match(/aria-pressed="true"/g)?.length).toBe(1);
    const demoIndex = html.indexOf(entries[0].label);
    const firstHeldOutIndex = html.indexOf(entries[1].label);
    expect(demoIndex).toBeGreaterThan(-1);
    expect(firstHeldOutIndex).toBeGreaterThan(demoIndex);
    const activeMatch = html.match(/class="hearing-option is-active"[^>]*aria-pressed="true"/);
    expect(activeMatch).not.toBeNull();

    const heldHtml = renderToStaticMarkup(
      createElement(HearingSwitcher, {
        entries,
        selectedId: entries[1].id,
        onSelect: () => {},
      }),
    );
    expect(heldHtml.match(/class="hearing-option is-active"/g)?.length).toBe(1);
    const activeButton =
      heldHtml.match(/<button[^>]*class="hearing-option is-active"[^>]*>[\s\S]*?<\/button>/)?.[0] ?? "";
    expect(activeButton).toContain(entries[1].label);
    expect(activeButton).toContain(HELD_OUT_NOTE);
  });
});
