import React from "react";
import { useCurrentFrame } from "remotion";

export type IllustrationType = "party" | "brain" | "hook";

interface SceneIllustrationProps {
  type: IllustrationType;
  accentColor: string;
}

export const SceneIllustration: React.FC<SceneIllustrationProps> = ({
  type,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const ink = "#18181B";
  const floatA = Math.sin(frame / 8) * 6;
  const floatB = Math.cos(frame / 7) * 5;

  if (type === "party") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 560 360">
        {/* Soft accent backdrop blob */}
        <ellipse cx="280" cy="200" rx="220" ry="125" fill={accentColor} opacity={0.1} />

        {/* Left person silhouette/stick */}
        <g stroke={ink} strokeWidth="8" fill="#FFFFFF" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="135" cy="175" r="34" />
          <path d="M 92 295 C 92 235, 178 235, 178 295" />
          <circle cx="147" cy="172" r="4" fill={ink} />
        </g>

        {/* Center person looking confused */}
        <g stroke={ink} strokeWidth="8" fill="#FFFFFF" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="280" cy="185" r="38" />
          <path d="M 232 308 C 232 242, 328 242, 328 308" />
          <circle cx="268" cy="182" r="4.5" fill={ink} />
          <circle cx="292" cy="182" r="4.5" fill={ink} />
          <path d="M 270 202 Q 280 197 290 202" fill="none" strokeWidth="5" />
        </g>

        {/* Right person */}
        <g stroke={ink} strokeWidth="8" fill="#FFFFFF" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="425" cy="175" r="34" />
          <path d="M 382 295 C 382 235, 468 235, 468 295" />
          <circle cx="413" cy="172" r="4" fill={ink} />
        </g>

        {/* Floating speech bubbles */}
        <g transform={`translate(0, ${floatA})`}>
          <rect x="85" y="54" width="110" height="58" rx="22" fill="#FFFFFF" stroke={ink} strokeWidth="6" />
          <path d="M 130 112 L 122 132 L 152 112" fill="#FFFFFF" stroke={ink} strokeWidth="6" strokeLinejoin="round" />
          <circle cx="118" cy="83" r="5" fill={ink} />
          <circle cx="140" cy="83" r="5" fill={ink} />
          <circle cx="162" cy="83" r="5" fill={ink} />
        </g>

        <g transform={`translate(0, ${-floatA * 0.8})`}>
          <rect x="365" y="52" width="110" height="58" rx="22" fill="#FFFFFF" stroke={ink} strokeWidth="6" />
          <path d="M 415 110 L 428 130 L 438 110" fill="#FFFFFF" stroke={ink} strokeWidth="6" strokeLinejoin="round" />
          <line x1="392" y1="76" x2="448" y2="76" stroke={ink} strokeWidth="6" strokeLinecap="round" />
          <line x1="392" y1="92" x2="430" y2="92" stroke={ink} strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Floating question mark above center */}
        <text
          x="266"
          y={114 + floatB}
          fontSize="66"
          fontWeight="900"
          fill={accentColor}
          fontFamily="system-ui, sans-serif"
        >
          ?
        </text>
      </svg>
    );
  }

  if (type === "brain") {
    return (
      <svg width="100%" height="100%" viewBox="0 0 560 360">
        <ellipse cx="280" cy="190" rx="215" ry="125" fill={accentColor} opacity={0.1} />

        {/* Cute Cartoon Brain on Left */}
        <g transform={`translate(105, ${105 + floatA * 0.5})`}>
          <path
            d="M 48 135 C 15 135, 0 102, 18 75 C 8 42, 38 14, 72 22 C 92 4, 128 8, 140 32 C 172 30, 190 64, 174 92 C 186 118, 162 142, 134 136 Z"
            fill="#FDE68A"
            stroke={ink}
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path d="M 60 55 Q 82 44 96 62" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M 105 84 Q 126 70 144 88" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M 48 96 Q 68 110 86 96" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          {/* Cute eyes */}
          <circle cx="72" cy="82" r="5" fill={ink} />
          <circle cx="114" cy="82" r="5" fill={ink} />
        </g>

        {/* Open Filing Cabinet on Right */}
        <g transform="translate(320, 95)">
          <rect x="20" y="20" width="140" height="190" rx="14" fill="#E4E4E7" stroke={ink} strokeWidth="7" />
          {/* Top closed drawer */}
          <rect x="34" y="36" width="112" height="58" rx="8" fill="#FFFFFF" stroke={ink} strokeWidth="5" />
          <line x1="74" y1="65" x2="106" y2="65" stroke={ink} strokeWidth="6" strokeLinecap="round" />

          {/* Bottom open drawer */}
          <rect x="12" y="114" width="136" height="68" rx="8" fill="#FFFFFF" stroke={ink} strokeWidth="6" />
          <line x1="62" y1="148" x2="98" y2="148" stroke={ink} strokeWidth="6" strokeLinecap="round" />
        </g>

        {/* Flying blank sticky notes */}
        <g transform={`translate(345, ${48 + floatB}) rotate(-14)`}>
          <rect x="0" y="0" width="46" height="46" rx="6" fill="#FEF08A" stroke={ink} strokeWidth="5" />
          <line x1="10" y1="18" x2="36" y2="18" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <line x1="10" y1="30" x2="28" y2="30" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        </g>
        <g transform={`translate(450, ${75 - floatA}) rotate(18)`}>
          <rect x="0" y="0" width="42" height="42" rx="6" fill="#BFDBFE" stroke={ink} strokeWidth="5" />
          <line x1="10" y1="16" x2="32" y2="16" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <line x1="10" y1="27" x2="26" y2="27" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // "hook"
  return (
    <svg width="100%" height="100%" viewBox="0 0 560 360">
      <ellipse cx="280" cy="190" rx="220" ry="125" fill={accentColor} opacity={0.1} />

      {/* Glowing Lightbulb on Top Center */}
      <g transform={`translate(280, ${92 + floatA * 0.5})`}>
        <circle cx="0" cy="0" r="56" fill="#FEF08A" opacity={0.65} />
        <path
          d="M -30 -8 C -30 -40, 30 -40, 30 -8 C 30 12, 16 20, 14 36 L -14 36 C -16 20, -30 12, -30 -8 Z"
          fill="#FDE047"
          stroke={ink}
          strokeWidth="6"
          strokeLinejoin="round"
        />
        <rect x="-13" y="38" width="26" height="10" rx="4" fill="#D4D4D8" stroke={ink} strokeWidth="5" />
        <line x1="-10" y1="54" x2="10" y2="54" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        {/* Rays */}
        <line x1="0" y1="-54" x2="0" y2="-68" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
        <line x1="-46" y1="-34" x2="-58" y2="-44" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
        <line x1="46" y1="-34" x2="58" y2="-44" stroke={accentColor} strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* Dashed Curved Connectors */}
      <path
        d="M 225 130 Q 150 155 135 205"
        fill="none"
        stroke={ink}
        strokeWidth="5"
        strokeDasharray="10 10"
        strokeLinecap="round"
      />
      <path
        d="M 335 130 Q 410 155 425 205"
        fill="none"
        stroke={ink}
        strokeWidth="5"
        strokeDasharray="10 10"
        strokeLinecap="round"
      />

      {/* Name Badge Icon on Bottom Left */}
      <g transform={`translate(62, ${212 + floatB * 0.6})`}>
        <rect x="0" y="0" width="146" height="96" rx="16" fill="#FFFFFF" stroke={ink} strokeWidth="6" />
        <rect x="0" y="0" width="146" height="28" rx="10" fill={accentColor} stroke={ink} strokeWidth="6" />
        <line x1="26" y1="56" x2="120" y2="56" stroke={ink} strokeWidth="6" strokeLinecap="round" />
        <line x1="26" y1="74" x2="92" y2="74" stroke="#A1A1AA" strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* Smiling Face Icon on Bottom Right */}
      <g transform={`translate(425, ${260 - floatB * 0.6})`}>
        <circle cx="0" cy="0" r="48" fill="#DCFCE7" stroke={ink} strokeWidth="6" />
        <circle cx="-16" cy="-10" r="5" fill={ink} />
        <circle cx="16" cy="-10" r="5" fill={ink} />
        <path d="M -20 10 Q 0 30 20 10" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      </g>
    </svg>
  );
};
