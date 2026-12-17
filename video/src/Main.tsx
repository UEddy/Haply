import React from "react";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { ColdOpen, COLD_LEN } from "./scenes/ColdOpen";
import { Problem, PROBLEM_LEN } from "./scenes/Problem";
import { Built, BUILT_LEN } from "./scenes/Built";
import { Nexus, NEXUS_LEN } from "./scenes/Nexus";
import { Demo, DEMO_LEN } from "./scenes/Demo";
import { Favorite, FAVORITE_LEN } from "./scenes/Favorite";
import { Close, CLOSE_LEN } from "./scenes/Close";
import { fact } from "./facts";

export type MainProps = {
  draft: boolean;
  clip: string | null;
  clipStart: number;
  recording: string | null;
  codingModels: { model: string; messages: number }[];
};

const T = 12;
export const MAIN_LEN = COLD_LEN + PROBLEM_LEN + BUILT_LEN + NEXUS_LEN + DEMO_LEN + FAVORITE_LEN + CLOSE_LEN - 6 * T;

export const Main: React.FC<MainProps> = ({ draft, clip, clipStart, recording, codingModels }) => {
  const t = <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: T })} />;
  return (
    <TransitionSeries>
      <TransitionSeries.Sequence name="Cold open" durationInFrames={COLD_LEN}>
        <ColdOpen clip={clip} clipStart={clipStart} />
      </TransitionSeries.Sequence>
      {t}
      <TransitionSeries.Sequence name="Problem" durationInFrames={PROBLEM_LEN}>
        <Problem />
      </TransitionSeries.Sequence>
      {t}
      <TransitionSeries.Sequence name="What I built" durationInFrames={BUILT_LEN}>
        <Built />
      </TransitionSeries.Sequence>
      {t}
      <TransitionSeries.Sequence name="Nexus" durationInFrames={NEXUS_LEN}>
        <Nexus
          codingModels={codingModels}
          escalation={fact("escalationRate", draft)}
          costPerHour={fact("costPerHearingHour", draft)}
        />
      </TransitionSeries.Sequence>
      {t}
      <TransitionSeries.Sequence name="Demo" durationInFrames={DEMO_LEN}>
        <Demo recording={recording} />
      </TransitionSeries.Sequence>
      {t}
      <TransitionSeries.Sequence name="Favorite feature" durationInFrames={FAVORITE_LEN}>
        <Favorite />
      </TransitionSeries.Sequence>
      {t}
      <TransitionSeries.Sequence name="Close" durationInFrames={CLOSE_LEN}>
        <Close />
      </TransitionSeries.Sequence>
    </TransitionSeries>
  );
};
