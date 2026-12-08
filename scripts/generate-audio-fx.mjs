import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const FX_DIR = path.join(ROOT_DIR, "public", "audio", "fx");
const SAMPLE_RATE = 24000;

function writeWav(filePath, samples) {
  const numSamples = samples.length;
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  // RIFF header
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);

  // fmt chunk
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20); // Mono
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);

  // data chunk
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  fs.writeFileSync(filePath, buffer);
}

function normalize(samples, peak = 0.75) {
  let max = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > max) max = a;
  }
  if (max < 1e-6) return samples;
  const scale = peak / max;
  for (let i = 0; i < samples.length; i++) {
    samples[i] *= scale;
  }
  return samples;
}

function triangle(phase) {
  const p = phase - Math.floor(phase);
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
}

function generateBgm() {
  const durationSec = 8.0; // 120 BPM = 4 bars of 2.0s each, seamless loop
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);

  // Cheerful marimba/kalimba arpeggio progression: C -> Am -> F -> G
  const chords = [
    [261.63, 329.63, 392.0, 523.25], // C4, E4, G4, C5
    [220.0, 261.63, 329.63, 440.0], // A3, C4, E4, A4
    [174.61, 220.0, 261.63, 349.23], // F3, A3, C4, F4
    [196.0, 246.94, 293.66, 392.0], // G3, B3, D4, G4
  ];
  const bassNotes = [130.81, 110.0, 87.31, 98.0];

  const stepSec = 0.25; // 8th-note at 120 BPM (32 steps total)
  const totalSteps = 32;
  const arpPattern = [0, 1, 2, 3, 2, 1, 2, 3];

  for (let step = 0; step < totalSteps; step++) {
    const chordIdx = Math.floor(step / 8);
    const noteIdx = arpPattern[step % 8];
    const freq = chords[chordIdx][noteIdx];
    const startSample = Math.round(step * stepSec * SAMPLE_RATE);
    const noteLen = Math.round(0.32 * SAMPLE_RATE);

    for (let j = 0; j < noteLen; j++) {
      const idx = (startSample + j) % totalSamples;
      const t = j / SAMPLE_RATE;
      const env = Math.min(1, t / 0.008) * Math.exp(-t * 10.5);
      const tone =
        0.72 * Math.sin(2 * Math.PI * freq * t) +
        0.28 * triangle(freq * t);
      samples[idx] += tone * env * 0.35;
    }

    // Soft warm bass on beats 1 and 5 of each bar
    if (step % 4 === 0) {
      const bassFreq = bassNotes[chordIdx];
      const bassLen = Math.round(0.65 * SAMPLE_RATE);
      for (let j = 0; j < bassLen; j++) {
        const idx = (startSample + j) % totalSamples;
        const t = j / SAMPLE_RATE;
        const env = Math.min(1, t / 0.015) * Math.exp(-t * 4.2);
        samples[idx] += Math.sin(2 * Math.PI * bassFreq * t) * env * 0.26;
      }
    }

    // Gentle woodblock/shaker tick on off-beats
    if (step % 2 === 1) {
      const tickLen = Math.round(0.035 * SAMPLE_RATE);
      for (let j = 0; j < tickLen; j++) {
        const idx = (startSample + j) % totalSamples;
        const t = j / SAMPLE_RATE;
        const env = Math.exp(-t * 110);
        const tick = Math.sin(2 * Math.PI * 1450 * t) * 0.5 + (Math.random() * 2 - 1) * 0.25;
        samples[idx] += tick * env * 0.08;
      }
    }
  }

  return normalize(samples, 0.45);
}

function generateWhoosh() {
  const durationSec = 0.26;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  let lp = 0;
  let hpPrev = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const norm = i / totalSamples;
    const env = Math.sin(Math.PI * norm) ** 1.4;
    const cutoff = 0.05 + 0.32 * Math.sin(Math.PI * norm);
    const noise = Math.random() * 2 - 1;
    lp += cutoff * (noise - lp);
    const bp = lp - hpPrev * 0.72;
    hpPrev = lp;
    const airSweep = Math.sin(2 * Math.PI * (180 + norm * 320) * t) * 0.15;
    samples[i] = (bp * 1.4 + airSweep) * env;
  }

  return normalize(samples, 0.65);
}

function generatePop() {
  const durationSec = 0.13;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  let phase = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const norm = i / totalSamples;
    const freq = 280 + 440 * Math.pow(norm, 0.65);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env = Math.min(1, t / 0.004) * Math.exp(-t * 34);
    samples[i] = Math.sin(phase) * env;
  }

  return normalize(samples, 0.8);
}

function generateDing() {
  const durationSec = 0.45;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.005);
    const f1 = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 7.5);
    const f2 = Math.sin(2 * Math.PI * 1320 * t) * Math.exp(-t * 10.5) * 0.5;
    const f3 = Math.sin(2 * Math.PI * 1760 * t) * Math.exp(-t * 14.0) * 0.25;
    samples[i] = attack * (f1 + f2 + f3);
  }

  return normalize(samples, 0.75);
}

function generateUhoh() {
  const durationSec = 0.32;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  let phase = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    // Two-step comic downward pitch slide: ~460 Hz then ~300 Hz
    const isSecond = t >= 0.14;
    const localT = isSecond ? t - 0.14 : t;
    const baseFreq = isSecond ? 340 - localT * 320 : 480 - localT * 280;
    const freq = Math.max(180, baseFreq);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const env =
      Math.min(1, localT / 0.008) *
      Math.exp(-localT * (isSecond ? 11 : 13)) *
      (isSecond ? 1.0 : 0.85);
    samples[i] = (0.75 * Math.sin(phase) + 0.25 * triangle((phase / (2 * Math.PI)))) * env;
  }

  return normalize(samples, 0.75);
}

/** Deterministic PRNG so generated ambience/SFX stays reproducible across runs. */
function makeRng(seed = 1971) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 4294967296) * 2 - 1;
  };
}

/** Apply a short fade-in/out crossfade across loop edges for seamless looping. */
function makeSeamlessLoop(samples, fadeSec = 0.25) {
  const fadeSamples = Math.min(Math.floor(samples.length / 4), Math.round(fadeSec * SAMPLE_RATE));
  for (let i = 0; i < fadeSamples; i++) {
    const k = i / fadeSamples;
    const tailIdx = samples.length - fadeSamples + i;
    const a = samples[i];
    const b = samples[tailIdx];
    samples[i] = a * k + b * (1 - k);
    samples[tailIdx] = b * k + a * (1 - k);
  }
  return samples;
}

function generateBoom() {
  const durationSec = 0.75;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const rng = makeRng(101);
  let phase = 0;
  let lp = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 38 + 72 * Math.exp(-t * 14);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const subEnv = Math.min(1, t / 0.008) * Math.exp(-t * 5.2);
    const punch = Math.sin(phase) * subEnv;
    const n = rng();
    lp += 0.09 * (n - lp);
    const hitNoise = lp * Math.exp(-t * 18) * 0.55;
    samples[i] = punch + hitNoise;
  }

  return normalize(samples, 0.85);
}

function generateThunder() {
  const durationSec = 1.4;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const rng = makeRng(202);
  let lp1 = 0;
  let lp2 = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const n = rng();
    // Initial lightning crack + rolling low-passed rumble with secondary peaks
    const crackEnv = Math.exp(-t * 28);
    const rumbleEnv =
      Math.min(1, t / 0.04) *
      Math.exp(-t * 2.1) *
      (0.75 + 0.25 * Math.sin(2 * Math.PI * 3.4 * t) + 0.15 * Math.sin(2 * Math.PI * 7.1 * t));
    lp1 += 0.045 * (n - lp1);
    lp2 += 0.025 * (lp1 - lp2);
    samples[i] = n * crackEnv * 0.55 + lp2 * rumbleEnv * 3.8;
  }

  return normalize(samples, 0.85);
}

function generatePaper() {
  const durationSec = 0.28;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const rng = makeRng(303);
  let prev = 0;
  let lp = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const norm = i / totalSamples;
    const env =
      Math.sin(Math.PI * norm) ** 0.8 *
      (0.65 + 0.35 * Math.sin(2 * Math.PI * 22 * t));
    const n = rng();
    const hp = n - prev * 0.82;
    prev = n;
    lp += 0.42 * (hp - lp);
    samples[i] = lp * env;
  }

  return normalize(samples, 0.72);
}

function generateAmbTarmac() {
  const durationSec = 6.0;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const rng = makeRng(404);
  let lp = 0;
  let windLp = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const n = rng();
    lp += 0.03 * (n - lp);
    const windMod = 0.65 + 0.35 * Math.sin((2 * Math.PI * 2 * t) / durationSec);
    windLp += 0.08 * (n - windLp);
    const turbine =
      Math.sin(2 * Math.PI * 92 * t) * 0.12 +
      Math.sin(2 * Math.PI * 138 * t) * 0.06;
    samples[i] = lp * 2.4 + windLp * 0.8 * windMod + turbine;
  }

  return normalize(makeSeamlessLoop(samples), 0.38);
}

function generateAmbCabin() {
  const durationSec = 6.0;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const rng = makeRng(505);
  let lp1 = 0;
  let lp2 = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const n = rng();
    lp1 += 0.05 * (n - lp1);
    lp2 += 0.04 * (lp1 - lp2);
    const drone =
      Math.sin(2 * Math.PI * 115 * t) * 0.14 +
      Math.sin(2 * Math.PI * 172.5 * t) * 0.05;
    samples[i] = lp2 * 3.0 + drone;
  }

  return normalize(makeSeamlessLoop(samples), 0.34);
}

function generateAmbStorm() {
  const durationSec = 6.0;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const rng = makeRng(606);
  let rainLp = 0;
  let windLp = 0;
  let windPrev = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const n = rng();
    rainLp += 0.32 * (n - rainLp);
    const gust = 0.6 + 0.4 * Math.sin((2 * Math.PI * 3 * t) / durationSec);
    windLp += 0.025 * (n - windLp);
    const windSwirl = windLp - windPrev * 0.85;
    windPrev = windLp;
    samples[i] = rainLp * 0.75 + windSwirl * 3.2 * gust;
  }

  return normalize(makeSeamlessLoop(samples), 0.42);
}

function generateAmbRiver() {
  const durationSec = 6.0;
  const totalSamples = Math.round(SAMPLE_RATE * durationSec);
  const samples = new Float32Array(totalSamples);
  const rng = makeRng(707);
  let lp = 0;
  let prev = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / SAMPLE_RATE;
    const n = rng();
    const ripple =
      0.7 +
      0.18 * Math.sin(2 * Math.PI * 1.5 * t) +
      0.12 * Math.sin(2 * Math.PI * 3.7 * t);
    const hp = n - prev * 0.55;
    prev = n;
    lp += 0.16 * (hp - lp);
    samples[i] = lp * ripple * 1.4;
  }

  return normalize(makeSeamlessLoop(samples), 0.34);
}

function main() {
  const keepCustom = process.argv.includes("--keep-custom");
  fs.mkdirSync(FX_DIR, { recursive: true });

  const outputs = [
    ["bgm.wav", generateBgm()],
    ["whoosh.wav", generateWhoosh()],
    ["pop.wav", generatePop()],
    ["ding.wav", generateDing()],
    ["uhoh.wav", generateUhoh()],
    ["boom.wav", generateBoom()],
    ["thunder.wav", generateThunder()],
    ["paper.wav", generatePaper()],
    ["amb-tarmac.wav", generateAmbTarmac()],
    ["amb-cabin.wav", generateAmbCabin()],
    ["amb-storm.wav", generateAmbStorm()],
    ["amb-river.wav", generateAmbRiver()],
  ];

  for (const [name, data] of outputs) {
    const outPath = path.join(FX_DIR, name);
    if (keepCustom && fs.existsSync(outPath)) {
      console.log(`Kept existing ${name}`);
      continue;
    }
    writeWav(outPath, data);
    const bytes = fs.statSync(outPath).size;
    console.log(`Generated ${name} (${bytes} bytes)`);
  }
}

main();
