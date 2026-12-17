import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, mono, serif, s } from "../theme";
import { DEMO } from "../data";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const FAVORITE_LEN = s(15);

// Placeholder for Eddy's pick. The default shows the served-model field from the demo card's own call.
export const Favorite: React.FC = () => {
  const f = useCurrentFrame();
  const line = `"model": "${DEMO.model}"`;
  const typed = Math.floor(interpolate(f, [s(2), s(6)], [0, line.length], clamp));
  return (
    <AbsoluteFill style={{ background: C.paper, color: C.ink, padding: "200px 160px" }}>
      <div style={{ fontFamily: serif, fontSize: 64 }}>My favorite feature about Fireworks Nexus is...</div>
      <div style={{ fontFamily: mono, fontSize: 40, marginTop: 90, color: C.vermilion }}>{line.slice(0, typed)}</div>
      <div style={{ fontFamily: mono, fontSize: 22, marginTop: 24, color: C.muted, opacity: interpolate(f, [s(7), s(8)], [0, 1], clamp) }}>
        THE CALL THAT MADE THE DEMO CARD
      </div>
    </AbsoluteFill>
  );
};
