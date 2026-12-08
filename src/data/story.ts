import scriptData from "./story-script.json";
import captionsData from "./captions.json";

export type StickmanPose =
  | "shocked"
  | "confused"
  | "thinking"
  | "happy"
  | "pointing"
  | "waving";

export type IllustrationType = "party" | "brain" | "hook";

export interface SceneConfig {
  id: string;
  badge: string;
  pose: StickmanPose;
  image?: string;
  illustration?: IllustrationType;
  diagram?: "baker-paradox";
  accent: string;
  narration: string;
}

export interface WordTiming {
  text: string;
  startMs: number;
  endMs: number;
}

export interface SceneCaption {
  id: string;
  audioFile: string;
  durationMs: number;
  words: WordTiming[];
}

export interface CaptionsFile {
  generatedAt: string;
  voice: string;
  totalDurationMs: number;
  scenes: SceneCaption[];
}

export const STORY_CONFIG = {
  title: scriptData.title,
  voice: scriptData.voice,
  rate: scriptData.rate,
  fps: scriptData.fps,
  width: scriptData.width,
  height: scriptData.height,
  scenes: scriptData.scenes as SceneConfig[],
};

export const CAPTIONS = captionsData as CaptionsFile;
