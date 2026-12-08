import React, { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { VignetteShader } from "three/examples/jsm/shaders/VignetteShader.js";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  continueRender,
  delayRender,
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

      {t.scene.ambience ? (
        <Audio
          src={staticFile(t.scene.ambience)}
          loop
          volume={t.scene.ambienceVolume ?? 0.16}
        />
      ) : null}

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
          <Sequence key={`${t.scene.id}-sfx-${i}`} from={Math.max(0, b.startFrame)} durationInFrames={45}>
            <Audio src={staticFile(`audio/fx/${b.sfx}.wav`)} volume={0.38} />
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
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const ctxRef = useRef<{
    renderer: THREE.WebGLRenderer;
    composer: EffectComposer;
    world: ToonWorld;
  } | null>(null);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!ctxRef.current) {
      const handle = delayRender("Loading 3D toon models");
      const renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        preserveDrawingBuffer: true,
      });
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.94;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const world = new ToonWorld();
      const composer = new EffectComposer(renderer);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(world.scene, world.camera));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.18, 0.35, 1.05));
      const vignettePass = new ShaderPass(VignetteShader);
      vignettePass.uniforms["offset"].value = 1.12;
      vignettePass.uniforms["darkness"].value = 0.72;
      composer.addPass(vignettePass);
      composer.addPass(new OutputPass());

      ctxRef.current = { renderer, composer, world };
      world.ready.finally(() => {
        if (ctxRef.current) {
          ctxRef.current.world.update(stateAt(frameRef.current));
          ctxRef.current.composer.render();
        }
        continueRender(handle);
      });
    }
    const { composer, world } = ctxRef.current;
    world.update(stateAt(frame));
    composer.render();
  }, [frame, width, height]);

  useEffect(
    () => () => {
      ctxRef.current?.world.dispose();
      ctxRef.current?.composer.dispose();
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

      <Audio src={staticFile("audio/fx/bgm.wav")} loop volume={0.1} />

      {TIMELINE.scenes.map((t) => (
        <Sequence key={t.scene.id} from={t.startFrame} durationInFrames={t.frames}>
          <SceneOverlay t={t} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
