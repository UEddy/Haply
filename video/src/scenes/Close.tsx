import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, mono, serif, s } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const CLOSE_LEN = s(6);

export const Close: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.ink, alignItems: "center", justifyContent: "center", color: C.paper }}>
      <div style={{ fontFamily: serif, fontSize: 150, opacity: interpolate(f, [0, 10], [0, 1], clamp) }}>Haply</div>
      <div style={{ width: interpolate(f, [8, 24], [0, 420], clamp), height: 8, background: C.vermilion, marginTop: 10 }} />
      <div style={{ position: "absolute", bottom: 90, fontFamily: mono, fontSize: 20, color: C.muted, textAlign: "center", lineHeight: 1.7 }}>
        Transcripts: U.S. Government Publishing Office, govinfo.gov
        <br />
        Video: U.S. Senate Committee on Banking, Housing, and Urban Affairs
      </div>
    </AbsoluteFill>
  );
};
