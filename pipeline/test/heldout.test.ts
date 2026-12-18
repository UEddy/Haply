import { describe, expect, it } from "vitest";
import { heldoutCaught } from "../src/eval";

const priors = [
  { sentenceId: "p1-s1", sentenceIds: ["p1-s1", "p1-s1b"] },
  { sentenceId: "p2-s1", sentenceIds: ["p2-s1"] },
];

describe("heldoutCaught", () => {
  it("counts a Position changed card whose prior is an accepted prior sentenceId", () => {
    expect(
      heldoutCaught({ label: "Position changed", prior: { sentenceId: "p1-s1" } }, priors),
    ).toBe(true);
  });

  it("counts a Position changed card whose prior is one of an accepted prior's sentenceIds", () => {
    expect(
      heldoutCaught({ label: "Position changed", prior: { sentenceId: "p1-s1b" } }, priors),
    ).toBe(true);
  });

  it("does not count a Position changed card against a prior not in the accepted list", () => {
    expect(
      heldoutCaught({ label: "Position changed", prior: { sentenceId: "other-s1" } }, priors),
    ).toBe(false);
  });

  it("does not count a non Position changed card even against an accepted prior", () => {
    expect(
      heldoutCaught(
        { label: "Consistent with the record", prior: { sentenceId: "p1-s1" } },
        priors,
      ),
    ).toBe(false);
  });

  it("does not count a missing card or a card with no prior sentenceId", () => {
    expect(heldoutCaught(null, priors)).toBe(false);
    expect(heldoutCaught(undefined, priors)).toBe(false);
    expect(heldoutCaught({ label: "Position changed", prior: { sentenceId: null } }, priors)).toBe(
      false,
    );
    expect(heldoutCaught({ label: "Position changed", prior: null }, priors)).toBe(false);
  });
});
