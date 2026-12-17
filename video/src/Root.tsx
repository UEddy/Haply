import React from "react";
import { Composition, Folder } from "remotion";
import { Main, MAIN_LEN, MainProps } from "./Main";
import { ColdOpen, COLD_LEN } from "./scenes/ColdOpen";
import { Problem, PROBLEM_LEN } from "./scenes/Problem";
import { Built, BUILT_LEN } from "./scenes/Built";
import { Nexus, NEXUS_LEN } from "./scenes/Nexus";
import { Demo, DEMO_LEN } from "./scenes/Demo";
import { Favorite, FAVORITE_LEN } from "./scenes/Favorite";
import { Close, CLOSE_LEN } from "./scenes/Close";
import { FPS } from "./theme";

const size = { width: 1920, height: 1080, fps: FPS };

// Totals from the "Models chosen by Nexus Auto" tables in .agent/runs/ (recount before the final render).
const codingModels = [
  { model: "deepseek-v4p1-flash-1214-ultrafast", messages: 1019 },
  { model: "glm-5p3", messages: 23 },
];

// cold.mp4 is cut at render time by .github/workflows/video.yml; "I think it's probably" starts 0.46 s in.
const mainDefaults: MainProps = { draft: true, clip: "clips/cold.mp4", clipStart: 0.46, recording: "app/demo.mp4", codingModels };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Haply" component={Main} durationInFrames={MAIN_LEN} defaultProps={mainDefaults} {...size} />
    <Folder name="Scenes">
      <Composition id="ColdOpen" component={ColdOpen} durationInFrames={COLD_LEN} defaultProps={{ clip: "clips/cold.mp4", clipStart: 0.46 }} {...size} />
      <Composition id="Problem" component={Problem} durationInFrames={PROBLEM_LEN} {...size} />
      <Composition id="Built" component={Built} durationInFrames={BUILT_LEN} {...size} />
      <Composition
        id="Nexus"
        component={Nexus}
        durationInFrames={NEXUS_LEN}
        defaultProps={{ codingModels, escalation: "[pending]", costPerHour: "[pending]" }}
        {...size}
      />
      <Composition id="Demo" component={Demo} durationInFrames={DEMO_LEN} defaultProps={{ recording: "app/demo.mp4" }} {...size} />
      <Composition id="Favorite" component={Favorite} durationInFrames={FAVORITE_LEN} {...size} />
      <Composition id="Close" component={Close} durationInFrames={CLOSE_LEN} {...size} />
    </Folder>
  </>
);
