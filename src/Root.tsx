import React from "react";
import { Composition } from "remotion";
import { Cartoon3DShort } from "./compositions/Cartoon3DShort";
import { StickmanShort } from "./compositions/StickmanShort";
import { CAPTIONS, STORY_CONFIG } from "./data/story";

const totalFrames = Math.max(
  150,
  CAPTIONS.scenes.reduce(
    (sum, s) =>
      sum + Math.max(45, Math.ceil((s.durationMs / 1000) * STORY_CONFIG.fps)),
    0
  )
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StickmanShort"
        component={StickmanShort}
        durationInFrames={totalFrames}
        fps={STORY_CONFIG.fps}
        width={STORY_CONFIG.width}
        height={STORY_CONFIG.height}
      />
      <Composition
        id="Cartoon3DShort"
        component={Cartoon3DShort}
        durationInFrames={totalFrames}
        fps={STORY_CONFIG.fps}
        width={STORY_CONFIG.width}
        height={STORY_CONFIG.height}
      />
    </>
  );
};
