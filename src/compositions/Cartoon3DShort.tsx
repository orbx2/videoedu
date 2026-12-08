import React, { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { KaraokeCaptions } from "../components/KaraokeCaptions";
import { ToonWorld } from "../three/world3d";
import { TIMELINE, stateAt, type TimelineScene } from "../three/timeline";

const SceneOverlay: React.FC<{ t: TimelineScene }> = ({ t }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const badge = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const flash =
    t.index === 1 && frame < 4 ? [1, 0.75, 0.45, 0.2][frame] : 0;

  return (
    <AbsoluteFill>
      <Audio src={staticFile(t.caption.audioFile)} />

      {t.index > 0 ? (
        <Sequence from={0} durationInFrames={15}>
          <Audio src={staticFile("audio/fx/whoosh.wav")} volume={0.26} />
        </Sequence>
      ) : (
        <Sequence from={2} durationInFrames={12}>
          <Audio src={staticFile("audio/fx/pop.wav")} volume={0.28} />
        </Sequence>
      )}

      {t.beats.map((b, i) =>
        b.sfx ? (
          <Sequence key={`${t.scene.id}-sfx-${i}`} from={Math.max(0, b.startFrame)} durationInFrames={20}>
            <Audio src={staticFile(`audio/fx/${b.sfx}.wav`)} volume={0.32} />
          </Sequence>
        ) : null
      )}

      <div
        style={{
          position: "absolute",
          top: 96,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          transform: `translateY(${(1 - badge) * -28}px) scale(${0.88 + 0.12 * badge})`,
          opacity: badge,
        }}
      >
        <div
          style={{
            backgroundColor: t.scene.accent,
            color: "#FFFFFF",
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 34,
            fontWeight: 900,
            letterSpacing: 1.5,
            padding: "14px 36px",
            borderRadius: 999,
            border: "5px solid #241726",
            boxShadow: "6px 6px 0px #241726",
          }}
        >
          {t.scene.badge}
        </div>
      </div>

      <KaraokeCaptions words={t.caption.words} fallbackText={t.scene.narration} />

      {flash > 0 ? <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} /> : null}
    </AbsoluteFill>
  );
};

export const Cartoon3DShort: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<{ renderer: THREE.WebGLRenderer; world: ToonWorld } | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!ctxRef.current) {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      ctxRef.current = { renderer, world: new ToonWorld() };
    }
    const { renderer, world } = ctxRef.current;
    world.update(stateAt(frame));
    renderer.render(world.scene, world.camera);
  }, [frame, width, height]);

  useEffect(
    () => () => {
      ctxRef.current?.world.dispose();
      ctxRef.current?.renderer.dispose();
      ctxRef.current = null;
    },
    []
  );

  const progress = Math.min(1, frame / Math.max(1, TIMELINE.total));

  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />

      <div
        style={{
          position: "absolute",
          top: 44,
          left: 56,
          right: 56,
          height: 10,
          borderRadius: 999,
          backgroundColor: "rgba(36,23,38,0.2)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            backgroundColor: "#FFFFFF",
            borderRadius: 999,
          }}
        />
      </div>

      <Audio src={staticFile("audio/fx/bgm.wav")} loop volume={0.14} />

      {TIMELINE.scenes.map((t) => (
        <Sequence key={t.scene.id} from={t.startFrame} durationInFrames={t.frames}>
          <SceneOverlay t={t} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
