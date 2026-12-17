import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, mono, serif, s } from "../theme";
import { JUL15_LINES, JUL15_TARGET } from "../data";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const PROBLEM_LEN = s(25);

// BEFORE: the questioner's view. Pages of real transcript scroll past faster than anyone can read,
// the page counter climbs, and only at the end does one line light up.
export const Problem: React.FC = () => {
  const f = useCurrentFrame();
  const lines = JUL15_LINES;
  const targetIdx = lines.findIndex((l) => l.id === JUL15_TARGET.id);
  const lineH = 64;
  const scrollEnd = s(17);
  const offset = interpolate(f, [0, scrollEnd], [0, targetIdx * lineH - 420], {
    ...clamp,
    easing: Easing.bezier(0.55, 0, 0.2, 1),
  });
  const visibleIdx = Math.min(lines.length - 1, Math.max(0, Math.round((offset + 420) / lineH)));
  const page = lines[visibleIdx]?.page ?? 1;
  const found = interpolate(f, [scrollEnd, scrollEnd + 12], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 160, top: 0, width: 1180, translate: `0px ${-offset + 90}px` }}>
        {lines.map((l) => {
          const isTarget = l.id === JUL15_TARGET.id;
          return (
            <div
              key={l.id}
              style={{
                height: lineH,
                display: "flex",
                alignItems: "center",
                gap: 28,
                fontFamily: serif,
                fontSize: 30,
                color: isTarget ? C.paper : "rgba(239,232,218,0.32)",
                opacity: isTarget ? 1 : 1 - found * 0.75,
              }}
            >
              <span style={{ fontFamily: mono, fontSize: 16, width: 70, color: C.muted }}>p. {l.page}</span>
              <span
                style={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  backgroundImage: isTarget ? `linear-gradient(${C.vermilion}, ${C.vermilion})` : undefined,
                  backgroundSize: isTarget ? `${found * 100}% 6px` : undefined,
                  backgroundPosition: "0 100%",
                  backgroundRepeat: "no-repeat",
                  paddingBottom: 6,
                }}
              >
                {l.text}
              </span>
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          right: 120,
          top: 120,
          textAlign: "right",
          fontFamily: mono,
          color: C.paper,
        }}
      >
        <div style={{ fontSize: 20, letterSpacing: 3, color: C.muted }}>JUL 15, 2021 / SENATE BANKING</div>
        <div style={{ fontSize: 140, lineHeight: 1, marginTop: 12, color: found > 0 ? C.vermilion : C.paper }}>
          p. {page}
        </div>
      </div>
    </AbsoluteFill>
  );
};
