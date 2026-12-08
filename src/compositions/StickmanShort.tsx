import React from "react";
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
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
  type SceneBeat,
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

  // Resolve multi-beat choreography for this scene
  const beats: SceneBeat[] =
    scene.beats && scene.beats.length > 0
      ? scene.beats
      : [{ atRatio: 0, pose: scene.pose, cameraZoom: 1.0 }];

  const resolvedBeats = beats.map((b) => ({
    ...b,
    startFrame: Math.round(b.atRatio * Math.max(1, durationInFrames)),
  }));

  let activeBeatIdx = 0;
  for (let i = 0; i < resolvedBeats.length; i++) {
    if (frame >= resolvedBeats[i].startFrame) {
      activeBeatIdx = i;
    }
  }
  const activeBeat = resolvedBeats[activeBeatIdx];
  const prevBeat = resolvedBeats[Math.max(0, activeBeatIdx - 1)];
  const beatFrame = Math.max(0, frame - activeBeat.startFrame);

  // Snappy entrance slide/pop for first 6 frames
  const entrySpring = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 210 },
  });
  const entryTranslateY = sceneIndex === 0 ? 0 : (1 - entrySpring) * 48;

  // Smooth spring camera punch-zoom toward activeBeat.cameraZoom
  const zoomSpring = spring({
    frame: beatFrame,
    fps,
    config: { damping: 14, stiffness: 130 },
  });
  const fromZoom = activeBeatIdx === 0 ? 1.0 : prevBeat.cameraZoom ?? 1.0;
  const toZoom = activeBeat.cameraZoom ?? 1.0;
  const cameraScale = fromZoom + (toZoom - fromZoom) * zoomSpring;

  const badgeEntrance = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  const stageEntrance = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 15, stiffness: 140 },
  });

  // Subtle card bounce whenever a beat triggers
  const beatCardBounce =
    activeBeatIdx > 0
      ? Math.sin(Math.min(1, beatFrame / 10) * Math.PI) * 0.03
      : 0;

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

      {/* Transition SFX */}
      {sceneIndex > 0 ? (
        <Sequence from={0} durationInFrames={15}>
          <Audio src={staticFile("audio/fx/whoosh.wav")} volume={0.26} />
        </Sequence>
      ) : (
        <Sequence from={2} durationInFrames={12}>
          <Audio src={staticFile("audio/fx/pop.wav")} volume={0.28} />
        </Sequence>
      )}

      {/* Per-beat SFX cues */}
      {resolvedBeats.map((b, idx) =>
        b.sfx ? (
          <Sequence
            key={`${scene.id}-beat-${idx}`}
            from={Math.max(0, b.startFrame)}
            durationInFrames={20}
          >
            <Audio src={staticFile(`audio/fx/${b.sfx}.wav`)} volume={0.32} />
          </Sequence>
        ) : null
      )}

      {/* Top Badge Pill (stays steady below progress bar during camera zoom) */}
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 0,
          right: 0,
          zIndex: 10,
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

      {/* Camera Layer: Snappy entrance + punch-zoom on visual stage & stickman */}
      <AbsoluteFill
        style={{
          transformOrigin: "50% 50%",
          transform: `translateY(${entryTranslateY}px) scale(${cameraScale})`,
        }}
      >
        {/* Upper-mid Visual Stage (Doodle Illustration or Diagram) */}
        <div
          style={{
            position: "absolute",
            top: 268,
            left: 56,
            right: 56,
            height: 510,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            transform: `scale(${0.86 + 0.14 * stageEntrance + beatCardBounce})`,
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
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  transform: `scale(${kenBurnsScale})`,
                }}
              >
                <SceneIllustration
                  type={scene.illustration}
                  accentColor={scene.accent}
                />
              </div>
            </div>
          ) : null}
        </div>

        {/* Lower-mid Dynamic Stickman Puppet */}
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
            pose={activeBeat.pose}
            isSpeaking={isSpeaking}
            accentColor={scene.accent}
            beatFrame={beatFrame}
          />
        </div>
      </AbsoluteFill>

      {/* Safe-Zone Karaoke Captions (stay steady outside camera zoom) */}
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
      {/* Looping procedural lo-fi marimba BGM softly underneath */}
      <Audio src={staticFile("audio/fx/bgm.wav")} loop volume={0.13} />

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
