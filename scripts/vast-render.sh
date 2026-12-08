#!/usr/bin/env bash
# Render Cartoon3DShort on a Vast.ai GPU instance (Ubuntu + NVIDIA).
# Usage:  git clone <repo-url> videoedu && cd videoedu && bash scripts/vast-render.sh
set -euo pipefail

COMPOSITION="${COMPOSITION:-Cartoon3DShort}"
OUT="${OUT:-out/cartoon-3d.mp4}"
CONCURRENCY="${CONCURRENCY:-4}"
GL="${GL:-angle-egl}"

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  echo ">> Installing Node 22..."
  apt-get update -y
  apt-get install -y curl ca-certificates gnupg
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

echo ">> Installing Chromium/EGL libraries + ffmpeg..."
apt-get update -y
ASOUND=libasound2t64
apt-cache show libasound2t64 >/dev/null 2>&1 || ASOUND=libasound2
apt-get install -y \
  libnss3 libgbm1 libatk-bridge2.0-0 libatk1.0-0 libxkbcommon0 libxdamage1 \
  libxcomposite1 libxrandr2 libxfixes3 libpango-1.0-0 libcairo2 libcups2 \
  libdrm2 "$ASOUND" libegl1 libgl1 libglvnd0 ffmpeg

echo ">> Installing npm dependencies..."
npm ci

if [ ! -f public/audio/fx/bgm.wav ]; then
  echo ">> Generating BGM + SFX..."
  npm run fx
fi
if [ ! -f public/audio/scene-hook.mp3 ]; then
  echo ">> Generating voiceover (Edge-TTS)..."
  npm run tts
fi

mkdir -p out
echo ">> Rendering $COMPOSITION with --gl=$GL (concurrency $CONCURRENCY)..."
npx remotion render "$COMPOSITION" "$OUT" --codec=h264 --crf=18 --gl="$GL" --concurrency="$CONCURRENCY"

echo ">> Done: $OUT"
ls -lh "$OUT"
