import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, mono, serif, s } from "../theme";
import { DEMO } from "../data";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const BUILT_LEN = s(25);

const LABELS: [string, string][] = [
  ["CONSISTENT WITH THE RECORD", C.sage],
  ["POSITION CHANGED", C.vermilion],
  ["NO PRIOR STATEMENT", C.muted],
];

// THE SHIFT: what Haply is, said as three stamps and one rule (word for word or nothing).
export const Built: React.FC = () => {
  const f = useCurrentFrame();
  const quote = DEMO.prior.text;
  const typed = Math.floor(interpolate(f, [s(12), s(19)], [0, quote.length], clamp));
  const match = interpolate(f, [s(19.5), s(20.5)], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: C.paper, color: C.ink, padding: "120px 160px" }}>
      <div style={{ fontFamily: serif, fontSize: 96, lineHeight: 1.05 }}>Haply</div>
      <div style={{ fontFamily: serif, fontSize: 44, marginTop: 18, color: "#3A3F47" }}>
        Their own sworn words, while they testify.
      </div>
      <div style={{ display: "flex", gap: 36, marginTop: 70 }}>
        {LABELS.map(([t, col], i) => {
          const at = s(3) + i * 12;
          return (
            <div
              key={t}
              style={{
                fontFamily: mono,
                fontSize: 26,
                letterSpacing: 2,
                color: col,
                border: `3px solid ${col}`,
                padding: "10px 18px",
                scale: interpolate(f, [at, at + 7], [1.7, 1], { ...clamp, easing: Easing.bezier(0.3, 1.4, 0.5, 1) }),
                opacity: interpolate(f, [at, at + 2], [0, 1], clamp),
              }}
            >
              {t}
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 90, opacity: interpolate(f, [s(11), s(12)], [0, 1], clamp) }}>
        <div style={{ fontFamily: mono, fontSize: 22, letterSpacing: 3, color: C.muted }}>
          GOVINFO TRANSCRIPT, {DEMO.prior.shrg ? `S. HRG. ${DEMO.prior.shrg}` : ""}, P. {DEMO.prior.page}
        </div>
        <div style={{ fontFamily: serif, fontSize: 46, marginTop: 14 }}>{quote}</div>
        <div style={{ fontFamily: mono, fontSize: 22, letterSpacing: 3, color: C.muted, marginTop: 34 }}>CARD</div>
        <div
          style={{
            fontFamily: serif,
            fontSize: 46,
            marginTop: 14,
            minHeight: 60,
            backgroundImage: `linear-gradient(${C.sage}, ${C.sage})`,
            backgroundSize: `${match * 100}% 5px`,
            backgroundPosition: "0 100%",
            backgroundRepeat: "no-repeat",
          }}
        >
          {quote.slice(0, typed)}
        </div>
        <div
          style={{
            fontFamily: mono,
            fontSize: 26,
            marginTop: 30,
            color: C.sage,
            opacity: match,
          }}
        >
          WORD FOR WORD, OR NO CARD
        </div>
      </div>
    </AbsoluteFill>
  );
};
