import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { WordTiming } from "../data/story";

interface KaraokeCaptionsProps {
  words: WordTiming[];
  fallbackText: string;
}

interface WordChunk {
  words: WordTiming[];
  startMs: number;
  endMs: number;
}

function buildChunks(words: WordTiming[], chunkSize = 4): WordChunk[] {
  const chunks: WordChunk[] = [];
  for (let i = 0; i < words.length; i += chunkSize) {
    const slice = words.slice(i, i + chunkSize);
    if (slice.length > 0) {
      chunks.push({
        words: slice,
        startMs: slice[0].startMs,
        endMs: slice[slice.length - 1].endMs,
      });
    }
  }
  return chunks;
}

export const KaraokeCaptions: React.FC<KaraokeCaptionsProps> = ({
  words,
  fallbackText,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentMs = (frame / fps) * 1000;

  if (!words || words.length === 0) {
    return (
      <div
        style={{
          position: "absolute",
          bottom: 220,
          left: 0,
          right: 0,
          padding: "0 56px",
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: 46,
          fontWeight: 900,
          color: "#18181B",
          lineHeight: 1.3,
          textShadow: "0 4px 0 #FFFFFF, 0 -4px 0 #FFFFFF, 4px 0 0 #FFFFFF, -4px 0 0 #FFFFFF",
        }}
      >
        {fallbackText}
      </div>
    );
  }

  const chunks = buildChunks(words, 4);
  const activeChunk =
    chunks.find(
      (chunk, idx) =>
        currentMs >= chunk.startMs - 80 &&
        (idx === chunks.length - 1 || currentMs < chunks[idx + 1].startMs - 80)
    ) ?? chunks[0];

  return (
    <div
      style={{
        position: "absolute",
        bottom: 220,
        left: 0,
        right: 0,
        padding: "0 56px",
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignItems: "center",
        gap: "12px 16px",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {activeChunk.words.map((word, index) => {
        const isActive =
          currentMs >= word.startMs - 40 && currentMs <= word.endMs + 90;
        const isSpoken = currentMs > word.endMs + 90;

        return (
          <span
            key={`${word.startMs}-${index}`}
            style={{
              display: "inline-block",
              padding: "6px 16px",
              borderRadius: 16,
              fontSize: 52,
              fontWeight: 900,
              lineHeight: 1.2,
              backgroundColor: isActive ? "#FACC15" : "rgba(255,255,255,0.88)",
              color: isActive ? "#18181B" : isSpoken ? "#18181B" : "#3F3F46",
              border: isActive
                ? "4px solid #18181B"
                : "3px solid rgba(24,24,27,0.12)",
              boxShadow: isActive ? "4px 4px 0px #18181B" : "none",
              transform: isActive ? "scale(1.12)" : "scale(1)",
            }}
          >
            {word.text}
          </span>
        );
      })}
    </div>
  );
};
