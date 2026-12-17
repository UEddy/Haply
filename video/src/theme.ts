import { loadFont as loadSerif } from "@remotion/google-fonts/SourceSerif4";
import { loadFont as loadMono } from "@remotion/google-fonts/IBMPlexMono";
import { loadFont as loadSans } from "@remotion/google-fonts/InterTight";

// Same palette and type as the Haply web app, so the video and the product read as one thing.
export const C = {
  ink: "#0E1116",
  ink2: "#171B22",
  paper: "#EFE8DA",
  paperDim: "#D9D0BE",
  vermilion: "#E5482F",
  sage: "#5E7F62",
  muted: "#8A8F98",
};

export const serif = loadSerif("normal", { weights: ["400", "600"], subsets: ["latin"] }).fontFamily;
export const mono = loadMono("normal", { weights: ["400", "500"], subsets: ["latin"] }).fontFamily;
export const sans = loadSans("normal", { weights: ["400", "500", "600"], subsets: ["latin"] }).fontFamily;

export const FPS = 30;
export const s = (seconds: number) => Math.round(seconds * FPS);
