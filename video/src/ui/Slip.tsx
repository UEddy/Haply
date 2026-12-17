import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, mono, serif } from "../theme";
import { DEMO, fmtDate } from "../data";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const PageTag: React.FC<{ page: number }> = ({ page }) => (
  <span style={{ fontFamily: mono, fontSize: 20, border: `1px solid ${C.paperDim}`, padding: "2px 8px", color: C.ink }}>
    p. {page}
  </span>
);

// The paper slip: the one shape that recurs through the whole video.
// `start` is the frame it begins to slide in; the stamp lands after the quote.
export const Slip: React.FC<{ start?: number; width?: number; showFollowUp?: boolean }> = ({
  start = 0,
  width = 760,
  showFollowUp = false,
}) => {
  const f = useCurrentFrame() - start;
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const card = DEMO;
  return (
    <div
      style={{
        width,
        background: C.paper,
        color: C.ink,
        borderTop: `8px solid ${C.vermilion}`,
        padding: "34px 40px 36px",
        boxShadow: "0 40px 80px rgba(0,0,0,0.45)",
        translate: interpolate(f, [0, 18], ["0px 140px", "0px 0px"], { ...clamp, easing: ease }),
        opacity: interpolate(f, [0, 10], [0, 1], clamp),
      }}
    >
      <div
        style={{
          display: "inline-block",
          fontFamily: mono,
          fontSize: 22,
          letterSpacing: 2,
          color: C.vermilion,
          border: `2px solid ${C.vermilion}`,
          padding: "4px 12px",
          scale: interpolate(f, [26, 32], [1.6, 1], { ...clamp, easing: Easing.bezier(0.3, 1.4, 0.5, 1) }),
          opacity: interpolate(f, [26, 28], [0, 1], clamp),
        }}
      >
        POSITION CHANGED
      </div>
      <div style={{ marginTop: 26, fontFamily: mono, fontSize: 22, color: C.ink }}>
        {fmtDate(card.prior.date)} <span style={{ color: C.muted }}>/ {card.prior.committee} /</span>{" "}
        <PageTag page={card.prior.page} />
      </div>
      <div
        style={{
          fontFamily: serif,
          fontSize: 44,
          lineHeight: 1.25,
          marginTop: 16,
          opacity: interpolate(f, [8, 20], [0, 1], clamp),
        }}
      >
        {card.prior.text}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 16, margin: "28px 0 18px" }}>
        <div style={{ flex: 1, height: 1, background: C.paperDim }} />
        <div style={{ fontFamily: mono, fontSize: 18, letterSpacing: 2, color: C.muted }}>THIS HEARING</div>
        <div style={{ flex: 1, height: 1, background: C.paperDim }} />
      </div>
      <div style={{ fontFamily: mono, fontSize: 22 }}>
        {fmtDate(card.current.date)} <span style={{ color: C.muted }}>/ {card.current.committee} /</span>{" "}
        <PageTag page={card.current.page} />
      </div>
      <div style={{ fontFamily: serif, fontSize: 34, lineHeight: 1.3, marginTop: 14 }}>{card.current.text}</div>
      {showFollowUp ? (
        <div
          style={{
            marginTop: 26,
            paddingTop: 20,
            borderTop: `1px solid ${C.paperDim}`,
            fontFamily: mono,
            fontSize: 18,
            letterSpacing: 2,
            color: C.muted,
          }}
        >
          DRAFTED FOLLOW-UP
        </div>
      ) : null}
    </div>
  );
};
