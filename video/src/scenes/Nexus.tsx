import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, mono, sans, serif, s } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const NEXUS_LEN = s(30);

export type NexusProps = {
  // Served models and message counts, totalled from the "Models chosen by Nexus Auto" tables in .agent/runs/.
  codingModels: { model: string; messages: number }[];
  escalation: string; // from data/evals/report.md
  costPerHour: string; // from data/evals/report.md
};

const Box: React.FC<{ title: string; sub: string; at: number; accent?: boolean }> = ({ title, sub, at, accent }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        border: `2px solid ${accent ? C.vermilion : "rgba(239,232,218,0.35)"}`,
        padding: "26px 30px",
        width: 420,
        opacity: interpolate(f, [at, at + 8], [0, 1], clamp),
        translate: interpolate(f, [at, at + 12], ["0px 30px", "0px 0px"], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) }),
      }}
    >
      <div style={{ fontFamily: sans, fontSize: 40, fontWeight: 600, color: C.paper }}>{title}</div>
      <div style={{ fontFamily: mono, fontSize: 22, color: accent ? C.vermilion : C.muted, marginTop: 10 }}>{sub}</div>
    </div>
  );
};

const Arrow: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ width: 90, height: 3, background: C.paper, scale: `${interpolate(f, [at, at + 8], [0, 1], clamp)} 1`, transformOrigin: "left" }} />
  );
};

// How Nexus was used: the coding agent (top row) and Haply at runtime (bottom row), both on model `auto`.
export const Nexus: React.FC<NexusProps> = ({ codingModels, escalation, costPerHour }) => {
  const f = useCurrentFrame();
  const total = codingModels.reduce((a, b) => a + b.messages, 0);
  return (
    <AbsoluteFill style={{ background: C.ink, padding: "110px 140px", color: C.paper }}>
      <div style={{ fontFamily: mono, fontSize: 22, letterSpacing: 3, color: C.muted }}>BUILT WITH</div>
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 24 }}>
        <Box title="Claude Code" sub="on GitHub Actions" at={s(1)} />
        <Arrow at={s(2)} />
        <Box title="Fireworks Nexus" sub='model: "auto"' at={s(2.5)} accent />
        <Arrow at={s(3.5)} />
        <div style={{ opacity: interpolate(f, [s(4), s(5)], [0, 1], clamp) }}>
          {codingModels.map((m) => (
            <div key={m.model} style={{ fontFamily: mono, fontSize: 24, marginBottom: 14 }}>
              <span style={{ color: C.paper }}>{m.model}</span>{" "}
              <span style={{ color: C.muted }}>{Math.round((m.messages / total) * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ fontFamily: mono, fontSize: 22, letterSpacing: 3, color: C.muted, marginTop: 110 }}>AT RUNTIME</div>
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 24 }}>
        <Box title="Every sentence" sub="screened on auto" at={s(12)} />
        <Arrow at={s(13)} />
        <Box title="Likely positions" sub={`${escalation} escalate`} at={s(13.5)} accent />
        <Arrow at={s(14.5)} />
        <Box title="Card or no card" sub="verbatim gate" at={s(15)} />
      </div>
      <div
        style={{
          fontFamily: serif,
          fontSize: 52,
          marginTop: 80,
          opacity: interpolate(f, [s(20), s(21)], [0, 1], clamp),
        }}
      >
        {costPerHour} per hour of hearing video
      </div>
    </AbsoluteFill>
  );
};
