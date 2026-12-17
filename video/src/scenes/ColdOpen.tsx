import React from "react";
import { Video } from "@remotion/media";
import { AbsoluteFill, staticFile } from "remotion";
import { C, mono, s } from "../theme";
import { Slip } from "../ui/Slip";

export const COLD_LEN = s(10);

// The first 10 seconds: Powell, in the Senate's own footage, retires the word; the slip lands beside him.
// clipStart is where "retire that word" begins inside the clip (seconds), found from the transcription run.
export const ColdOpen: React.FC<{ clip: string | null; clipStart: number }> = ({ clip, clipStart }) => (
  <AbsoluteFill style={{ background: C.ink }}>
    <div style={{ position: "absolute", left: 80, top: 150, width: 960, height: 540, background: "#000" }}>
      {clip ? (
        <Video src={staticFile(clip)} style={{ width: 960, height: 540, objectFit: "cover" }} />
      ) : (
        <div style={{ fontFamily: mono, color: C.muted, fontSize: 24, padding: 40 }}>Senate clip goes here</div>
      )}
    </div>
    <div style={{ position: "absolute", left: 80, top: 712, fontFamily: mono, fontSize: 18, color: C.muted }}>
      Video: U.S. Senate Committee on Banking, Housing, and Urban Affairs. Nov 30, 2021.
    </div>
    <div style={{ position: "absolute", right: 80, top: 110 }}>
      <Slip start={s(clipStart + 2.5)} width={720} />
    </div>
  </AbsoluteFill>
);
