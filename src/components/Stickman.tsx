import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { StickmanPose } from "../data/story";

interface StickmanProps {
  pose: StickmanPose;
  isSpeaking: boolean;
  accentColor: string;
}

export const Stickman: React.FC<StickmanProps> = ({
  pose,
  isSpeaking,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrance = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 140 },
  });

  // Lightweight deterministic 4-frame hand-drawn "boil" (zero heavy SVG filters)
  const boilStep = Math.floor(frame / 4) % 3;
  const boilX = boilStep === 0 ? -1.2 : boilStep === 1 ? 1.1 : 0;
  const boilY = boilStep === 0 ? 0.9 : boilStep === 1 ? -1.0 : 0.4;
  const boilRot = boilStep === 0 ? -0.45 : boilStep === 1 ? 0.45 : 0;

  // Breathing bob
  const bobY = Math.sin(frame / 9) * 5;

  // Blink every ~90 frames
  const blinkPhase = frame % 92;
  const isBlinking = blinkPhase >= 86 && blinkPhase <= 90;

  // Speaking mouth animation
  const mouthOpen = isSpeaking ? (Math.sin(frame * 0.95) + 1) * 0.5 : 0;

  const scale = 0.85 + 0.15 * entrance;
  const ink = "#18181B";

  const renderFace = () => {
    const eyeRy = isBlinking ? 1.5 : pose === "shocked" ? 8 : 6;
    const eyeRx = pose === "shocked" ? 7 : 5.5;

    return (
      <g>
        {/* Eyebrows */}
        {pose === "shocked" && (
          <>
            <path d="M 134 78 Q 144 68 153 76" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M 167 76 Q 176 68 186 78" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
          </>
        )}
        {pose === "confused" && (
          <>
            <path d="M 134 83 Q 144 74 153 81" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M 168 85 L 185 80" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
          </>
        )}
        {pose === "thinking" && (
          <>
            <path d="M 135 84 L 152 84" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d="M 168 80 Q 178 73 186 80" stroke={ink} strokeWidth={5} fill="none" strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        <ellipse cx={145} cy={95} rx={eyeRx} ry={eyeRy} fill={ink} />
        <ellipse cx={175} cy={95} rx={eyeRx} ry={eyeRy} fill={ink} />

        {/* Mouth */}
        {pose === "shocked" ? (
          <ellipse
            cx={160}
            cy={121}
            rx={11}
            ry={11 + mouthOpen * 5}
            fill={ink}
          />
        ) : pose === "happy" || pose === "waving" ? (
          isSpeaking ? (
            <path
              d={`M 142 115 Q 160 ${128 + mouthOpen * 14} 178 115 Z`}
              fill={ink}
              stroke={ink}
              strokeWidth={4}
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M 142 115 Q 160 132 178 115"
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
            rx={isSpeaking ? 9 : 11}
            ry={isSpeaking ? 3.5 + mouthOpen * 7 : 2.5}
            fill={ink}
          />
        )}
      </g>
    );
  };

  const renderArms = () => {
    const waveOffset = Math.sin(frame / 4) * 14;
    switch (pose) {
      case "shocked":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 160 175 L 116 148 L 115 110" />
            <path d="M 160 175 L 204 148 L 205 110" />
          </g>
        );
      case "confused":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 160 175 L 115 190 L 105 155" />
            <path d="M 160 175 L 205 140 L 185 75" />
          </g>
        );
      case "thinking":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 160 175 L 122 215 L 148 228" />
            <path d="M 160 175 L 202 185 L 175 135" />
          </g>
        );
      case "pointing":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 160 175 L 118 220 L 128 248" />
            <path d="M 160 175 L 222 145 L 258 122" />
          </g>
        );
      case "waving":
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 160 175 L 118 222 L 110 250" />
            <path d={`M 160 175 L 210 145 L ${238 + waveOffset} 95`} />
          </g>
        );
      case "happy":
      default:
        return (
          <g stroke={ink} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 160 175 L 108 135 L 96 95" />
            <path d="M 160 175 L 212 135 L 224 95" />
          </g>
        );
    }
  };

  const renderComicCue = () => {
    const floatY = Math.sin(frame / 7) * 6;
    if (pose === "shocked") {
      return (
        <text
          x="232"
          y={72 + floatY}
          fontSize="44"
          fontWeight="900"
          fill={accentColor}
          fontFamily="sans-serif"
        >
          ?!
        </text>
      );
    }
    if (pose === "confused") {
      return (
        <text
          x="232"
          y={70 + floatY}
          fontSize="46"
          fontWeight="900"
          fill={accentColor}
          fontFamily="sans-serif"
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
          <circle cx="32" cy="-10" r="15" fill={accentColor} opacity={0.25} />
          <text x="23" y="-3" fontSize="22" fontWeight="900" fill={accentColor} fontFamily="sans-serif">
            !
          </text>
        </g>
      );
    }
    if (pose === "happy") {
      return (
        <g transform={`translate(230, ${52 + floatY})`} stroke={accentColor} strokeWidth={5} strokeLinecap="round">
          <line x1="0" y1="-12" x2="0" y2="12" />
          <line x1="-12" y1="0" x2="12" y2="0" />
          <line x1="-8" y1="-8" x2="8" y2="8" />
          <line x1="8" y1="-8" x2="-8" y2="8" />
        </g>
      );
    }
    return null;
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        transform: `translate(${boilX}px, ${bobY + boilY}px) scale(${scale}) rotate(${boilRot}deg)`,
      }}
    >
      <svg width="320" height="390" viewBox="0 0 320 390">
        {/* Ground shadow */}
        <ellipse
          cx="160"
          cy="362"
          rx="66"
          ry="12"
          fill="rgba(24,24,27,0.12)"
        />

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
        <path
          d="M 160 265 L 125 352"
          stroke={ink}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <path
          d="M 160 265 L 195 352"
          stroke={ink}
          strokeWidth={9}
          strokeLinecap="round"
        />

        {renderComicCue()}
      </svg>
    </div>
  );
};
