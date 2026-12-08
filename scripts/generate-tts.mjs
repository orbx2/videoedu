import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const SCRIPT_PATH = path.join(ROOT_DIR, "src", "data", "story-script.json");
const CAPTIONS_PATH = path.join(ROOT_DIR, "src", "data", "captions.json");
const AUDIO_DIR = path.join(ROOT_DIR, "public", "audio");

function extractWordBoundaries(rawMeta) {
  const events = [];

  const handleItem = (item) => {
    if (!item || typeof item !== "object") return;
    if (item.type === "WordBoundary" && item.text !== undefined) {
      const startMs = Math.round(Number(item.offset ?? 0) / 10000);
      const durMs = Math.round(Number(item.duration ?? 0) / 10000);
      events.push({
        text: String(item.text).trim(),
        startMs,
        endMs: startMs + Math.max(120, durMs),
      });
      return;
    }
    if (Array.isArray(item.Metadata)) {
      for (const entry of item.Metadata) {
        if (entry?.Type === "WordBoundary" && entry?.Data) {
          const startMs = Math.round(Number(entry.Data.Offset ?? 0) / 10000);
          const durMs = Math.round(Number(entry.Data.Duration ?? 0) / 10000);
          const text = String(entry.Data.text?.Text ?? entry.Data.Text ?? "").trim();
          if (text) {
            events.push({
              text,
              startMs,
              endMs: startMs + Math.max(120, durMs),
            });
          }
        }
      }
    }
  };

  if (Buffer.isBuffer(rawMeta)) {
    const str = rawMeta.toString("utf8").trim();
    if (!str) return events;
    for (const line of str.split(/\r?\n/)) {
      try {
        handleItem(JSON.parse(line));
      } catch {
        // ignore partial non-JSON chunks
      }
    }
  } else {
    handleItem(rawMeta);
  }

  return events;
}

function buildFallbackWords(narration, durationMs) {
  const tokens = narration.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const startOffset = 120;
  const endMargin = 320;
  const usableMs = Math.max(800, durationMs - startOffset - endMargin);

  const weights = tokens.map((token) => {
    const cleanLen = token.replace(/[^\p{L}\p{N}]/gu, "").length;
    const punctPause = /[.!?]$/.test(token) ? 6 : /[,;:]$/.test(token) ? 3 : 0;
    return Math.max(2, cleanLen) + punctPause;
  });
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  let cursor = startOffset;
  return tokens.map((text, idx) => {
    const span = (weights[idx] / totalWeight) * usableMs;
    const startMs = Math.round(cursor);
    cursor += span;
    const endMs = Math.round(cursor);
    return {
      text,
      startMs,
      endMs: Math.max(startMs + 100, endMs),
    };
  });
}

async function synthesizeSceneOnce(scene, voice, rate) {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, {
      wordBoundaryEnabled: true,
    });

    const outFileName = `scene-${scene.id}.mp3`;
    const outPath = path.join(AUDIO_DIR, outFileName);
    const { audioStream, metadataStream } = tts.toStream(scene.narration, {
      rate,
    });

    const audioChunks = [];
    const words = [];

    await new Promise((resolve, reject) => {
      let audioDone = false;
      let metaDone = metadataStream ? false : true;

      const tryFinish = () => {
        if (audioDone && metaDone) resolve();
      };

      audioStream.on("data", (chunk) => {
        audioChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on("error", reject);
      audioStream.on("end", () => {
        audioDone = true;
        tryFinish();
      });
      audioStream.on("close", () => {
        audioDone = true;
        tryFinish();
      });

      if (metadataStream) {
        metadataStream.on("data", (meta) => {
          const extracted = extractWordBoundaries(meta);
          for (const w of extracted) {
            if (w.text) words.push(w);
          }
        });
        metadataStream.on("error", reject);
        metadataStream.on("end", () => {
          metaDone = true;
          tryFinish();
        });
        metadataStream.on("close", () => {
          metaDone = true;
          tryFinish();
        });
      }
    });

    const audioBuffer = Buffer.concat(audioChunks);
    fs.writeFileSync(outPath, audioBuffer);

    // Estimate duration from word boundaries or MP3 bitrate (48 kbps = 6000 bytes/sec)
    const estAudioMs = Math.round((audioBuffer.length / 6000) * 1000);
    const lastWordEnd = words.length > 0 ? words[words.length - 1].endMs : 0;
    const durationMs = Math.max(estAudioMs + 350, lastWordEnd + 450, 2000);

    const finalWords =
      words.length > 0 ? words : buildFallbackWords(scene.narration, durationMs);

    return {
      id: scene.id,
      audioFile: `audio/${outFileName}`,
      durationMs,
      words: finalWords,
    };
  } finally {
    try {
      tts.close();
    } catch {
      // ignore close errors
    }
  }
}

async function synthesizeScene(scene, voice, rate) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await synthesizeSceneOnce(scene, voice, rate);
    } catch (err) {
      lastError = err;
      console.warn(
        `  Attempt ${attempt} failed for "${scene.id}": ${err.message}`
      );
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
      }
    }
  }
  throw lastError;
}

async function main() {
  const isRetimeOnly = process.argv.includes("--retime");
  const script = JSON.parse(fs.readFileSync(SCRIPT_PATH, "utf8"));
  fs.mkdirSync(AUDIO_DIR, { recursive: true });

  const existingCaptions = fs.existsSync(CAPTIONS_PATH)
    ? JSON.parse(fs.readFileSync(CAPTIONS_PATH, "utf8"))
    : null;

  const scenes = [];
  for (const scene of script.scenes) {
    const outFileName = `scene-${scene.id}.mp3`;
    const outPath = path.join(AUDIO_DIR, outFileName);

    if (isRetimeOnly && fs.existsSync(outPath)) {
      const prev = existingCaptions?.scenes?.find((s) => s.id === scene.id);
      const bytes = fs.statSync(outPath).size;
      const estAudioMs = Math.round((bytes / 6000) * 1000);
      const durationMs = prev?.durationMs ?? Math.max(estAudioMs + 350, 2000);
      const words = buildFallbackWords(scene.narration, durationMs);
      console.log(`Retimed "${scene.id}" offline (${durationMs} ms, ${words.length} words)`);
      scenes.push({
        id: scene.id,
        audioFile: `audio/${outFileName}`,
        durationMs,
        words,
      });
      continue;
    }

    console.log(`Generating TTS for scene "${scene.id}"...`);
    const result = await synthesizeScene(
      scene,
      script.voice || "id-ID-ArdiNeural",
      script.rate || "+0%"
    );
    console.log(
      `  -> ${result.audioFile} (${result.durationMs} ms, ${result.words.length} words)`
    );
    scenes.push(result);
  }

  const totalDurationMs = scenes.reduce((sum, s) => sum + s.durationMs, 0);
  const output = {
    generatedAt: new Date().toISOString(),
    voice: script.voice || "id-ID-ArdiNeural",
    totalDurationMs,
    scenes,
  };

  fs.writeFileSync(CAPTIONS_PATH, JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log(`Saved captions to ${CAPTIONS_PATH} (total ${totalDurationMs} ms)`);
}

main().catch((err) => {
  console.error("TTS generation failed:", err);
  process.exit(1);
});
