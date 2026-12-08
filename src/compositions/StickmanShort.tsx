import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Series,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BakerDiagram } from "../components/BakerDiagram";
import { KaraokeCaptions } from "../components/KaraokeCaptions";
import { PaperBackground } from "../components/PaperBackground";
import { SceneIllustration } from "../components/SceneIllustration";
import { Stickman } from "../components/Stickman";
import {
  CAPTIONS,
  STORY_CONFIG,
  type SceneCaption,
  type SceneConfig,
} from "../data/story";

interface SceneViewProps {
  scene: SceneConfig;
  caption: SceneCaption;
  sceneIndex: number;
  totalScenes: number;
}

const SceneView: React.FC<SceneViewProps> = ({
  scene,
  caption,
  sceneIndex,
  totalScenes,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const currentMs = (frame / fps) * 1000;
  const isSpeaking = caption.words.some(
    (w) => currentMs >= w.startMs - 30 && currentMs <= w.endMs + 40
  );

  const badgeEntrance = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  const stageEntrance = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  const kenBurnsScale = interpolate(
    frame,
    [0, Math.max(1, durationInFrames)],
    [0.98, 1.06],
    { extrapolateRight: "clamp" }
  );

  const overallProgress =
    (sceneIndex + frame / Math.max(1, durationInFrames)) /
    Math.max(1, totalScenes);

  const hasAudio = caption.words.length > 0 || Boolean(CAPTIONS.generatedAt);

  return (
    <AbsoluteFill>
      <PaperBackground progress={overallProgress} accentColor={scene.accent} />

      {hasAudio ? <Audio src={staticFile(caption.audioFile)} /> : null}

      {/* Top Badge Pill */}
      <div
        style={{
          position: "absolute",
          top: 110,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          transform: `translateY(${(1 - badgeEntrance) * -28}px) scale(${
            0.88 + 0.12 * badgeEntrance
          })`,
          opacity: badgeEntrance,
        }}
      >
        <div
          style={{
            backgroundColor: scene.accent,
            color: "#FFFFFF",
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 34,
            fontWeight: 900,
            letterSpacing: 1.5,
            padding: "14px 36px",
            borderRadius: 999,
            border: "5px solid #18181B",
            boxShadow: "6px 6px 0px #18181B",
          }}
        >
          {scene.badge}
        </div>
      </div>

      {/* Upper-mid Visual Stage (Doodle Illustration or Diagram) */}
      <div
        style={{
          position: "absolute",
          top: 250,
          left: 56,
          right: 56,
          height: 540,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          transform: `scale(${0.86 + 0.14 * stageEntrance})`,
          opacity: stageEntrance,
        }}
      >
        {scene.diagram === "baker-paradox" ? (
          <BakerDiagram />
        ) : scene.image ? (
          <div
            style={{
              width: 680,
              height: 500,
              borderRadius: 32,
              border: "5px solid #18181B",
              backgroundColor: "#FFFFFF",
              boxShadow: `10px 10px 0px ${scene.accent}`,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              overflow: "hidden",
              padding: 24,
            }}
          >
            <Img
              src={staticFile(scene.image)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                mixBlendMode: "multiply",
                transform: `scale(${kenBurnsScale})`,
              }}
            />
          </div>
        ) : scene.illustration ? (
          <div
            style={{
              width: 680,
              height: 500,
              borderRadius: 32,
              border: "5px solid #18181B",
              backgroundColor: "#FFFFFF",
              boxShadow: `10px 10px 0px ${scene.accent}`,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              overflow: "hidden",
              padding: 24,
            }}
          >
            <div style={{ width: "100%", height: "100%", transform: `scale(${kenBurnsScale})` }}>
              <SceneIllustration
                type={scene.illustration}
                accentColor={scene.accent}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Lower-mid Animated Stickman */}
      <div
        style={{
          position: "absolute",
          top: 830,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Stickman
          pose={scene.pose}
          isSpeaking={isSpeaking}
          accentColor={scene.accent}
        />
      </div>

      {/* Safe-Zone Karaoke Captions */}
      <KaraokeCaptions
        words={caption.words}
        fallbackText={scene.narration}
      />
    </AbsoluteFill>
  );
};

export const StickmanShort: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill>
      <Series>
        {STORY_CONFIG.scenes.map((scene, index) => {
          const caption = CAPTIONS.scenes.find((c) => c.id === scene.id) ?? {
            id: scene.id,
            audioFile: `audio/scene-${scene.id}.mp3`,
            durationMs: 4500,
            words: [],
          };
          const frames = Math.max(
            45,
            Math.ceil((caption.durationMs / 1000) * fps)
          );

          return (
            <Series.Sequence key={scene.id} durationInFrames={frames}>
              <SceneView
                scene={scene}
                caption={caption}
                sceneIndex={index}
                totalScenes={STORY_CONFIG.scenes.length}
              />
            </Series.Sequence>
          );
        })}
      </Series>
    </AbsoluteFill>
  );
};
