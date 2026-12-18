import { beforeEach, describe, expect, it, vi } from "vitest";

const { execFileSyncMock } = vi.hoisted(() => ({ execFileSyncMock: vi.fn() }));

vi.mock("node:child_process", () => ({ execFileSync: execFileSyncMock }));

import {
  COMPARISON_BASELINES,
  loadComparisonBaselines,
  RESULTS_REL_PATH,
} from "../src/eval";

describe("comparison baselines", () => {
  beforeEach(() => {
    execFileSyncMock.mockReset();
  });

  it("names the commits for the comparison columns", () => {
    expect(COMPARISON_BASELINES).toEqual([
      { task: "005e", commit: "260fc67" },
      { task: "006b", commit: "e665118" },
    ]);
  });

  it("reads each baseline from its named commit", () => {
    const bodies: Record<string, string> = {
      [`260fc67:${RESULTS_REL_PATH}`]: JSON.stringify({ task: "005e", catchRate: { caught: 2, total: 4 } }),
      [`e665118:${RESULTS_REL_PATH}`]: JSON.stringify({ task: "006b", catchRate: { caught: 2, total: 4 } }),
    };
    execFileSyncMock.mockImplementation((_cmd: string, args: string[]) => {
      const body = bodies[args[1]];
      if (body === undefined) throw new Error(`unexpected git read: ${args.join(" ")}`);
      return body;
    });

    const baselines = loadComparisonBaselines();

    expect(execFileSyncMock.mock.calls.map((c) => c[1])).toEqual([
      ["show", `260fc67:${RESULTS_REL_PATH}`],
      ["show", `e665118:${RESULTS_REL_PATH}`],
    ]);
    expect((baselines["005e"] as { task?: string } | null)?.task).toBe("005e");
    expect((baselines["006b"] as { task?: string } | null)?.task).toBe("006b");
  });

  it("does not fall back to HEAD or the working tree when a commit read fails", () => {
    execFileSyncMock.mockImplementation(() => {
      throw new Error("unknown revision");
    });

    const baselines = loadComparisonBaselines();

    expect(baselines).toEqual({ "005e": null, "006b": null });
    expect(execFileSyncMock.mock.calls.every((c) => c[1][0] === "show")).toBe(true);
    expect(
      execFileSyncMock.mock.calls.some((c) => String(c[1][1]).startsWith("HEAD:")),
    ).toBe(false);
  });
});
