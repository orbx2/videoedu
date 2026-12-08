import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { StickmanPose } from "../data/story";

interface StickmanProps {
  pose: StickmanPose;
  isSpeaking: boolean;
  accentColor: string;
  beatFrame?: number;
}

export const Stickman: React.FC<StickmanProps> = ({
  pose,
  isSpeaking,
  accentColor,
  beatFrame = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrance = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 160 },
  });

  // Squash-and-stretch pop whenever a new beat/pose triggers
  const beatSpring = spring({
    frame: Math.max(0, beatFrame),
    fps,
    config: { damping: 10, stiffness: 220 },
  });
  const beatImpulse = Math.sin(Math.min(1, beatFrame / 10) * Math.PI);
  const scaleX = (0.85 + 0.15 * entrance) * (1 + beatImpulse * 0.11);
  const scaleY = (0.85 + 0.15 * entrance) * (1 - beatImpulse * 0.08);
  const beatHopY = -Math.sin(Math.min(1, beatFrame / 10) * Math.PI) * 14;

  // Lightweight deterministic 4-frame hand-drawn "boil"
  const boilStep = Math.floor(frame / 4) % 3;
  const boilX = boilStep === 0 ? -1.2 : boilStep === 1 ? 1.1 : 0;
  const boilY = boilStep === 0 ? 0.9 : boilStep === 1 ? -1.0 : 0.4;
  const boilRot = boilStep === 0 ? -0.45 : boilStep === 1 ? 0.45 : 0;

  // Happy celebratory mini-jumps
  const jumpWave = pose === "happy" ? Math.abs(Math.sin(frame / 5.5)) : 0;
  const jumpY = pose === "happy" ? -jumpWave * 24 : 0;

  // Breathing & speech bob
  const bobY = Math.sin(frame / 8) * 4 + (isSpeaking ? Math.sin(frame * 0.85) * 2.5 : 0);

  // Shiver on shocked pose
  const shiverX = pose === "shocked" ? Math.sin(frame * 2.2) * 2.5 : 0;

  // Head tilt & speaking nod
  const speakNod = isSpeaking ? Math.sin(frame * 0.7) * 3.2 : 0;
  const headTiltDeg =
    pose === "confused"
      ? 8 + Math.sin(frame / 9) * 2.5
      : pose === "thinking"
      ? -5 + speakNod * 0.5
      : pose === "shocked"
      ? Math.sin(frame * 1.9) * 3
      : speakNod;
  const headBobY = isSpeaking ? Math.abs(Math.sin(frame * 0.75)) * -3 : 0;

  // Blink every ~92 frames
  const blinkPhase = frame % 92;
  const isBlinking = blinkPhase >= 86 && blinkPhase <= 90;

  // Speaking mouth animation
  const mouthOpen = isSpeaking ? (Math.sin(frame * 0.95) + 1) * 0.5 : 0;

  const ink = "#18181B";

  // Eye gaze offset (glance upward toward visual card on pointing/thinking)
  const pupilDx = pose === "pointing" ? 2.5 : pose === "confused" ? -1.5 : 0;
  const pupilDy = pose === "pointing" || pose === "thinking" ? -2.8 : 0;

  const renderFace = () => {
    const eyeRy = isBlinking ? 1.5 : pose === "shocked" ? 8.5 : 6;
    const eyeRx = pose === "shocked" ? 7.5 : 5.5;

    return (
      <g>
        {/* Eyebrows */}
        {pose === "shocked" && (
          <>
            <path d="M 133 76 Q 144 65 154 74" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M 166 74 Q 176 65 187 76" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
          </>
        )}
        {pose === "confused" && (
          <>
            <path d="M 134 83 Q 144 73 153 81" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M 168 85 L 186 80" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
          </>
        )}
        {pose === "thinking" && (
          <>
            <path d="M 135 84 L 152 84" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M 168 79 Q 178 72 186 79" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
          </>
        )}
        {(pose === "explaining" || pose === "pointing" || pose === "waving") && (
          <>
            <path d="M 135 81 Q 144 75 153 80" stroke={ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />
            <path d="M 167 80 Q 176 75 185 81" stroke={ink} strokeWidth={4.5} fill="none" strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        {pose === "happy" && !isBlinking ? (
          <>
            <path d="M 136 96 Q 145 84 154 96" stroke={ink} strokeWidth={5.5} fill="none" strokeLinecap="round" />
            <path d="M 166 96 Q 175 84 184 96" stroke={ink} strokeWidth={5.5} fill="none" strokeLinecap="round" />
          </>
        ) : pose === "shocked" && !isBlinking ? (
          <>
            <circle cx={145} cy={95} r={9.5} fill="#FFFFFF" stroke={ink} strokeWidth={4} />
            <circle cx={175} cy={95} r={9.5} fill="#FFFFFF" stroke={ink} strokeWidth={4} />
            <circle cx={145 + Math.sin(frame * 1.6) * 1.5} cy={95} r={3.5} fill={ink} />
            <circle cx={175 + Math.cos(frame * 1.6) * 1.5} cy={95} r={3.5} fill={ink} />
          </>
        ) : (
          <>
            <ellipse cx={145 + pupilDx} cy={95 + pupilDy} rx={eyeRx} ry={eyeRy} fill={ink} />
            <ellipse cx={175 + pupilDx} cy={95 + pupilDy} rx={eyeRx} ry={eyeRy} fill={ink} />
          </>
        )}

        {/* Mouth */}
        {pose === "shocked" ? (
          <ellipse
            cx={160}
            cy={122}
            rx={11.5}
            ry={11 + mouthOpen * 5.5}
            fill={ink}
          />
        ) : pose === "happy" || pose === "waving" ? (
          isSpeaking ? (
            <path
              d={`M 141 114 Q 160 ${128 + mouthOpen * 15} 179 114 Z`}
              fill={ink}
              stroke={ink}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M 141 114 Q 160 132 179 114"
              stroke={ink}
              strokeWidth={6}
              fill="none"
              strokeLinecap="round"
            />
          )
        ) : pose === "confused" ? (
          isSpeaking ? (
            <ellipse cx={160} cy={121} rx={9} ry={4 + mouthOpen * 6} fill={ink} />
          ) : (
            <path
              d="M 145 122 Q 153 116 160 122 T 175 120"
              stroke={ink}
              strokeWidth={5.5}
              fill="none"
              strokeLinecap="round"
            />
          )
        ) : (
          <ellipse
            cx={160}
            cy={120}
            rx={isSpeaking ? 9.5 : 11}
            ry={isSpeaking ? 3.5 + mouthOpen * 7.5 : 2.5}
            fill={ink}
          />
        )}
      </g>
    );
  };

  const renderArms = () => {
    const waveOffset = Math.sin(frame / 3.2) * 18;
    const explainL = isSpeaking ? Math.sin(frame / 3.8) * 18 : Math.sin(frame / 9) * 5;
    const explainR = isSpeaking ? Math.cos(frame / 3.8) * 18 : Math.cos(frame / 9) * 5;
    const scratchOffset = Math.sin(frame / 2.8) * 7;
    const pointBounce = Math.sin(frame / 4.5) * 8;

    switch (pose) {
      case "shocked":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Both hands pressed to cheeks */}
            <path d="M 160 175 L 114 150 L 122 112" />
            <path d="M 160 175 L 206 150 L 198 112" />
          </g>
        );
      case "confused":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Left hand out questioning */}
            <path d="M 160 175 L 112 192 L 96 158" />
            {/* Right hand scratching top-right of head */}
            <path d={`M 160 175 L 208 138 L ${188 + scratchOffset} 70`} />
          </g>
        );
      case "thinking":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 160 175 L 120 212 L 146 226" />
            <path d={`M 160 175 L 202 184 L 173 ${134 + Math.sin(frame / 6) * 4}`} />
          </g>
        );
      case "pointing":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Left arm gestures while speaking */}
            <path d={`M 160 175 L 115 205 L ${98} ${188 + explainL * 0.6}`} />
            {/* Right arm points up toward illustration card */}
            <path d={`M 160 175 L 222 132 L 246 ${74 + pointBounce}`} />
          </g>
        );
      case "explaining":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={`M 160 175 L 114 198 L 88 ${164 + explainL}`} />
            <path d={`M 160 175 L 206 198 L 232 ${164 + explainR}`} />
          </g>
        );
      case "waving":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Left hand on hip */}
            <path d="M 160 175 L 122 208 L 154 236" />
            {/* Enthusiastic waving right arm */}
            <path d={`M 160 175 L 212 142 L ${242 + waveOffset} ${88 - Math.abs(waveOffset) * 0.3}`} />
          </g>
        );
      case "happy":
      default:
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={`M 160 175 L 106 130 L 92 ${82 - jumpWave * 16}`} />
            <path d={`M 160 175 L 214 130 L 228 ${82 - jumpWave * 16}`} />
          </g>
        );
    }
  };

  const renderLegs = () => {
    if (pose === "happy") {
      const kneeBend = jumpWave * 14;
      return (
        <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M 160 265 L ${132 - kneeBend * 0.5} ${312 - kneeBend} L 122 ${350 - jumpWave * 10}`} />
          <path d={`M 160 265 L ${188 + kneeBend * 0.5} ${312 - kneeBend} L 198 ${350 - jumpWave * 10}`} />
        </g>
      );
    }
    return (
      <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M 160 265 L 125 352" />
        <path d="M 160 265 L 195 352" />
      </g>
    );
  };

  const renderComicCue = () => {
    const floatY = Math.sin(frame / 6) * 7;
    if (pose === "shocked") {
      // Animated sweat drop sliding down
      const sweatLoop = (frame % 24) / 24;
      const sweatY = 76 + sweatLoop * 34;
      const sweatOpacity = 1 - sweatLoop * 0.8;
      return (
        <g>
          <text
            x="232"
            y={72 + floatY}
            fontSize="48"
            fontWeight="900"
            fill={accentColor}
            fontFamily="sans-serif"
          >
            ?!
          </text>
          <path
            d={`M 98 ${sweatY} C 92 ${sweatY + 12}, 92 ${sweatY + 20}, 98 ${sweatY + 20} C 104 ${sweatY + 20}, 104 ${sweatY + 12}, 98 ${sweatY} Z`}
            fill="#38BDF8"
            stroke={ink}
            strokeWidth={3}
            opacity={sweatOpacity}
          />
        </g>
      );
    }
    if (pose === "confused") {
      const tilt = Math.sin(frame / 7) * 10;
      return (
        <text
          x="232"
          y={72 + floatY}
          fontSize="48"
          fontWeight="900"
          fill={accentColor}
          fontFamily="sans-serif"
          transform={`rotate(${tilt}, 244, ${58 + floatY})`}
        >
          ?
        </text>
      );
    }
    if (pose === "thinking") {
      return (
        <g transform={`translate(228, ${48 + floatY})`}>
          <circle cx="0" cy="24" r="5" fill={accentColor} />
          <circle cx="12" cy="10" r="8" fill={accentColor} />
          <circle cx="32" cy="-10" r="16" fill={accentColor} opacity={0.25} />
          <text x="23" y="-3" fontSize="24" fontWeight="900" fill={accentColor} fontFamily="sans-serif">
            !
          </text>
        </g>
      );
    }
    if (pose === "happy") {
      const sparkleScale = 0.8 + Math.abs(Math.sin(frame / 4)) * 0.45;
      return (
        <g>
          <g transform={`translate(236, ${50 + floatY}) scale(${sparkleScale})`} stroke={accentColor} strokeWidth={5} strokeLinecap="round">
            <line x1="0" y1="-12" x2="0" y2="12" />
            <line x1="-12" y1="0" x2="12" y2="0" />
            <line x1="-8" y1="-8" x2="8" y2="8" />
            <line x1="8" y1="-8" x2="-8" y2="8" />
          </g>
          <g transform={`translate(76, ${68 - floatY}) scale(${sparkleScale * 0.8})`} stroke={accentColor} strokeWidth={5} strokeLinecap="round">
            <line x1="0" y1="-10" x2="0" y2="10" />
            <line x1="-10" y1="0" x2="10" y2="0" />
          </g>
        </g>
      );
    }
    if (pose === "waving") {
      return (
        <g stroke={accentColor} strokeWidth={4.5} strokeLinecap="round" opacity={0.9}>
          <path d={`M 264 ${70 + floatY * 0.5} Q 274 ${82 + floatY * 0.5} 266 ${94 + floatY * 0.5}`} fill="none" />
          <path d={`M 276 ${64 + floatY * 0.5} Q 288 ${82 + floatY * 0.5} 278 ${100 + floatY * 0.5}`} fill="none" />
        </g>
      );
    }
    return null;
  };

  const shadowScale = pose === "happy" ? 1 - jumpWave * 0.3 : 1;
  const totalTranslateY = bobY + boilY + beatHopY + jumpY;

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        transformOrigin: "50% 92%",
        transform: `translate(${boilX + shiverX}px, ${totalTranslateY}px) scale(${scaleX * (0.94 + 0.06 * beatSpring)}, ${scaleY * (0.94 + 0.06 * beatSpring)}) rotate(${boilRot}deg)`,
      }}
    >
      <svg width="340" height="390" viewBox="0 0 320 390">
        {/* Ground shadow (stays near floor and shrinks during jumps) */}
        <ellipse
          cx="160"
          cy={364 - jumpY}
          rx={66 * shadowScale}
          ry={12 * shadowScale}
          fill="rgba(24,24,27,0.13)"
        />

        {/* Dynamic Head Group */}
        <g transform={`translate(0, ${headBobY}) rotate(${headTiltDeg}, 160, 148)`}>
          {/* Accent halo behind head */}
          <circle cx="160" cy="102" r="64" fill={accentColor} opacity={0.14} />

          {/* Head */}
          <circle
            cx="160"
            cy="102"
            r="48"
            fill="#FFFFFF"
            stroke={ink}
            strokeWidth={9}
          />

          {renderFace()}
          {renderComicCue()}
        </g>

        {/* Torso */}
        <path
          d="M 160 150 L 160 265"
          stroke={ink}
          strokeWidth={9}
          strokeLinecap="round"
        />

        {/* Arms */}
        {renderArms()}

        {/* Legs */}
        {renderLegs()}
      </svg>
    </div>
  );
};
