import React from "react";

interface PaperBackgroundProps {
  progress: number;
  accentColor: string;
}

export const PaperBackground: React.FC<PaperBackgroundProps> = ({
  progress,
  accentColor,
}) => {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundColor: "#FAF8F2",
        backgroundImage:
          "radial-gradient(#D6D1C4 2px, transparent 2px)",
        backgroundSize: "36px 36px",
        overflow: "hidden",
      }}
    >
      {/* Soft top/bottom paper vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 45%, rgba(250,248,242,0) 55%, rgba(214,209,196,0.38) 100%)",
          pointerEvents: "none",
        }}
      />

      {/* Sleek top progress bar */}
      <div
        style={{
          position: "absolute",
          top: 44,
          left: 56,
          right: 56,
          height: 10,
          borderRadius: 999,
          backgroundColor: "rgba(24,24,27,0.12)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.min(100, Math.max(0, progress * 100))}%`,
            height: "100%",
            backgroundColor: accentColor,
            borderRadius: 999,
          }}
        />
      </div>
    </div>
  );
};
