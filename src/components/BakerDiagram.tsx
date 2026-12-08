import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

export const BakerDiagram: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardLeft = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 14, stiffness: 130 },
  });

  const cardRight = spring({
    frame: Math.max(0, frame - 22),
    fps,
    config: { damping: 14, stiffness: 130 },
  });

  return (
    <div
      style={{
        display: "flex",
        gap: 28,
        width: "100%",
        maxWidth: 920,
        justifyContent: "center",
        alignItems: "stretch",
      }}
    >
      {/* Left Card: Profesi */}
      <div
        style={{
          flex: 1,
          backgroundColor: "#FFFFFF",
          border: "5px solid #18181B",
          borderRadius: 28,
          padding: "28px 24px",
          boxShadow: "8px 8px 0px #10B981",
          transform: `scale(${0.8 + 0.2 * cardLeft})`,
          opacity: cardLeft,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 14,
        }}
      >
        <div
          style={{
            backgroundColor: "#DCFCE7",
            color: "#166534",
            fontWeight: 900,
            fontSize: 22,
            padding: "6px 18px",
            borderRadius: 999,
            border: "3px solid #166534",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          MUDAH DIINGAT
        </div>

        {/* Simple bread & chef hat SVG */}
        <svg width="130" height="110" viewBox="0 0 130 110">
          <path
            d="M 28 52 C 18 35, 34 18, 52 24 C 58 10, 74 10, 80 24 C 98 18, 114 35, 102 52 Z"
            fill="#FEF3C7"
            stroke="#18181B"
            strokeWidth="6"
            strokeLinejoin="round"
          />
          <rect
            x="32"
            y="52"
            width="66"
            height="18"
            rx="4"
            fill="#FFFFFF"
            stroke="#18181B"
            strokeWidth="6"
          />
          <ellipse
            cx="65"
            cy="92"
            rx="40"
            ry="13"
            fill="#F59E0B"
            stroke="#18181B"
            strokeWidth="6"
          />
        </svg>

        <div
          style={{
            fontSize: 34,
            fontWeight: 900,
            color: "#18181B",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          "Tukang Roti"
        </div>
        <div
          style={{
            fontSize: 24,
            fontWeight: 600,
            color: "#3F3F46",
            fontFamily: "system-ui, sans-serif",
            lineHeight: 1.3,
          }}
        >
          Otak langsung kebayang roti, aroma & topinya
        </div>
      </div>

      {/* Right Card: Nama */}
      <div
        style={{
          flex: 1,
          backgroundColor: "#FFFFFF",
          border: "5px solid #18181B",
          borderRadius: 28,
          padding: "28px 24px",
          boxShadow: "8px 8px 0px #EF4444",
          transform: `scale(${0.8 + 0.2 * cardRight})`,
          opacity: cardRight,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          gap: 14,
        }}
      >
        <div
          style={{
            backgroundColor: "#FEE2E2",
            color: "#991B1B",
            fontWeight: 900,
            fontSize: 22,
            padding: "6px 18px",
            borderRadius: 999,
            border: "3px solid #991B1B",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          SUSAH DIINGAT
        </div>

        {/* Plain empty name tag SVG */}
        <svg width="130" height="110" viewBox="0 0 130 110">
          <rect
            x="18"
            y="24"
            width="94"
            height="64"
            rx="12"
            fill="#F4F4F5"
            stroke="#18181B"
            strokeWidth="6"
          />
          <rect x="18" y="24" width="94" height="20" rx="6" fill="#EF4444" stroke="#18181B" strokeWidth="6" />
          <line x1="36" y1="64" x2="94" y2="64" stroke="#A1A1AA" strokeWidth="6" strokeLinecap="round" strokeDasharray="8 8" />
        </svg>

        <div
          style={{
            fontSize: 34,
            fontWeight: 900,
            color: "#18181B",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          "Pak Roti"
        </div>
        <div
          style={{
            fontSize: 24,
            fontWeight: 600,
            color: "#3F3F46",
            fontFamily: "system-ui, sans-serif",
            lineHeight: 1.3,
          }}
        >
          Cuma label kata acak tanpa gambaran visual
        </div>
      </div>
    </div>
  );
};
