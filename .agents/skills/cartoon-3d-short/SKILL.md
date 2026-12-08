---
name: cartoon-3d-short
description: Create or upgrade vertical 3D toon educational Shorts (1080x1920, 30 fps) in videoedu using plain Three.js + Remotion + Indonesian Edge-TTS ("2D bean-head characters in an outlined 3D toon world"). Activate when the user asks to make a new 3D cartoon/stickman Shorts episode, refine 3D scenes/lighting/acting, or run visual QA on Cartoon3DShort.
---

# Cartoon 3D Short (`videoedu` Edition)

> Adapted for Antigravity & `videoedu` from [`fahniazz/claude-shorts-skills`](https://github.com/fahniazz/claude-shorts-skills) (MIT) and [`mromidev/claude-animated-shorts`](https://github.com/mromidev/claude-animated-shorts).
> Tailored for Node.js-only Windows office laptops (no Python, no `@react-three/fiber`, no heavy local MP4 renders).

---

## Hard Rules (Non-Negotiable)

1. **Office Laptop Safety:**
   - **ALWAYS** use `npm.cmd` and `npx.cmd` in Windows PowerShell (`npm.ps1` is blocked).
   - **NEVER** run full HD MP4 renders locally. Verify locally only with `npx.cmd tsc --noEmit` and single-frame stills (`--gl=angle`).
   - Full MP4 renders run in the cloud: **GitHub Actions** (free 2D) or **Vast.ai** (`bash scripts/vast-render.sh`, default `--gl=angle-egl`, fallback `--gl=swangle`).
2. **Rendering Stack:**
   - Use **plain `three`** on a `<canvas>` (`src/compositions/Cartoon3DShort.tsx`), synced deterministically to `useCurrentFrame()`. Never install `@react-three/fiber` (React 19 peer conflict).
3. **Nobody Is Ever Frozen:**
   - Every visible character—including background extras—must breathe, blink, gesture, or sway continuously, staggered out of sync.
4. **Shorts Safe Zone (`1080×1920`):**
   - Keep character heads and key props clear of **top 8%**, **right 16%**, **bottom 25%**, and **left 4%** (where YouTube/TikTok/Reels UI and karaoke captions sit).
5. **Camera & Sync:**
   - No static camera holds `>= 4` frames; every hold must creep (`0.15–0.35%/frame` push-in).
   - Visual reactions and pose beats must land **0–3 frames before** their spoken trigger word.

---

## Modular References (Read On Demand)

- **Camera, Framing & Readability Traps:** `references/camera-and-framing.md`
- **Visual QA Rubric (Still-Frame Scoring):** `references/review-rubric.md`
- **Project History & Troubleshooting:** `PROJECT_TRAIL.md`

---

## Episode Production Pipeline

### Step 1: Topic, Facts & Script Formula
Write snappy spoken Indonesian (default voice `id-ID-ArdiNeural`, rate `+6%`) following the 5-part viral Shorts arc:
1. **Hook Paradox (Sentence 1, no intro/logo):** State a surprising contradiction or relatable failure right at frame 0 (`~10–16` words).
2. **Concrete Setting:** Ground the viewer immediately with everyday context or numbers.
3. **Escalation (2–4 Beats):** Raise tension or confusion; shift pose/camera every `1.5–3.0` seconds.
4. **Analogy Pivot:** Explain the real mechanism using an everyday visual comparison (e.g., *Tukang Roti vs Pak Roti*).
5. **Snappy Payoff:** Short, memorable takeaway or twist ending on the final phrase.

Update `src/data/story-script.json` with `title`, `badge`, `accent`, `pose`, `narration`, and `beats` (`atRatio`, `pose`, `cameraZoom`, `sfx`).

### Step 2: Voiceover, Captions & Audio FX
1. Generate per-scene Indonesian MP3s and word timings:
   ```powershell
   npm.cmd run tts
   ```
   - Uses `scripts/generate-tts.mjs` with automatic 3× retries and character/punctuation-weighted karaoke timings (`--retime` recomputes timings offline without network calls).
2. Ensure procedural BGM & SFX exist in `public/audio/fx/` (`bgm.wav`, `whoosh.wav`, `pop.wav`, `ding.wav`, `uhoh.wav`):
   ```powershell
   npm.cmd run fx
   ```

### Step 3: 2D "Bean-Head" Character Acting (`src/three/beanToon.ts`)
Maintain the signature `mromidev` / `fahniazz` proportions on the `600×1000` canvas:
- **Head:** Asymmetric superellipse (`H/W = 0.94`, `egg = -0.12`, `n_top = 1.75`, `n_bot = 2.3`, `+8%` bulge & feature shift toward `facing`), soft lavender crescent shadow (`no blush`, `no eye catchlights`).
- **Ink Outline:** Dark plum `#241726` variable-width outline (~3× heavier on bottom/shadow side).
- **Body (`3.5 HH`):** Bean-shaped torso with soft gradient shadow, thin single-stroke limbs, ink-dot hands, short stroke feet, optional hats (`hair`, `cap`, `chef`).
- **Default Expression:** Lidded deadpan (`deadpan` / `explaining` / `confused`), switching sharply to `shocked` (wide touching eyes + sweat drop) or `happy` (mini-jumps + sparkles) on beat cues.

### Step 4: 3D Toon World & Camera (`src/three/world3d.ts`, `src/three/timeline.ts`)
- Give each scene its own 3D zone along X (`ZONE_DX = 40`) with dark ink outlines (`0x1A1423`), matching horizon fog, and lighting preset:
  - **Day:** `#5E93D9` top → `#D2E4F5` horizon, warm key + cool shade.
  - **Mind:** `#6A62C4` top → `#CBC6F2` horizon, cool lavender tint.
  - **Golden:** `#6B5B8E` top → `#FFC47C` horizon, backlit warm sun + violet-blue shade.
- Choreograph `CAMS` with `smootherstep` glides, creeping push-ins, `4–5°` dutch tilts on dramatic beats, and a 4-frame white flash after the hook.
- Keep `THREE.PCFShadowMap` (or note benign `PCFSoftShadowMap` deprecation).

### Step 5: Local Still QA (Office-Laptop Safe)
1. Type-check:
   ```powershell
   npx.cmd tsc --noEmit
   ```
2. Render 2–4 key stills (hook, mid-scene beat, payoff) using ANGLE:
   ```powershell
   npx.cmd remotion still Cartoon3DShort out/qa-hook.png --frame=20 --gl=angle
   npx.cmd remotion still Cartoon3DShort out/qa-shock.png --frame=95 --gl=angle
   ```
3. Inspect the PNGs directly and score against `references/review-rubric.md` (target `>= 8.5` across all 7 categories; run 1 focused fix round for anything below `8.5`).

### Step 6: Cloud Render & Delivery
1. Commit and push to GitHub:
   ```powershell
   git add .
   git commit -m "New episode: <topic>"
   git push
   ```
2. **2D (`StickmanShort`):** Download `stickman-short-mp4` from GitHub Actions Artifacts.
3. **3D (`Cartoon3DShort` on Vast.ai):** On an Ubuntu/PyTorch NVIDIA instance:
   ```bash
   git pull   # or git clone https://github.com/orbx2/videoedu.git && cd videoedu
   bash scripts/vast-render.sh
   ```
   - Download `out/cartoon-3d.mp4` from Jupyter, then **Destroy** the Vast.ai instance immediately.
