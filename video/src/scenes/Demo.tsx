import React from "react";
import { Video } from "@remotion/media";
import { AbsoluteFill, staticFile } from "remotion";
import { C, mono, s } from "../theme";

export const DEMO_LEN = s(45);

// A screen recording of the real Haply web app (web/dist) replaying the Nov 30, 2021 hearing.
export const Demo: React.FC<{ recording: string | null }> = ({ recording }) => (
  <AbsoluteFill style={{ background: C.ink, padding: 60 }}>
    {recording ? (
      <Video src={staticFile(recording)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    ) : (
      <div style={{ fontFamily: mono, color: C.muted, fontSize: 28 }}>App recording goes here</div>
    )}
  </AbsoluteFill>
);
