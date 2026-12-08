# videoedu — Project Instructions

Indonesian vertical educational Shorts/Reels (`1080×1920`, `30 fps`) built with **Remotion**, **TypeScript**, **Three.js**, and **Node.js `msedge-tts`**.
- **Repository:** `https://github.com/orbx2/videoedu`
- **Full History & Troubleshooting:** See `PROJECT_TRAIL.md` for iteration audit trail, architecture notes, and backlog.

---

## Compositions (`src/Root.tsx`)

1. **`StickmanShort`** (`src/compositions/StickmanShort.tsx`)
   - 2D dynamic animated SVG stickman (`src/components/Stickman.tsx`) with multi-beat expressions, hand-drawn SVG doodles (`src/components/SceneIllustration.tsx`, `src/components/BakerDiagram.tsx`), optional `public/images/*.png` support (`mixBlendMode: "multiply"`), karaoke captions (`src/components/KaraokeCaptions.tsx`), and procedural BGM/SFX (`public/audio/fx/`).
2. **`Cartoon3DShort`** (`src/compositions/Cartoon3DShort.tsx`)
   - Full 3D toon world using **plain `three`** on a `<canvas>` (avoid `@react-three/fiber` due to React 19 peer conflicts).
   - 2D "bean-head" billboard characters (`src/three/beanToon.ts`: asymmetric superellipse head, variable-width `#241726` plum ink outline, bean torso, ink-dot hands) inside 4 outlined 3D toon zones with gliding `smootherstep` camera (`src/three/world3d.ts`, `src/three/timeline.ts`).

---

## Environment & Hardware Rules (CRITICAL)

- **Windows PowerShell ExecutionPolicy:** `npm.ps1` / `npx.ps1` are blocked locally → **ALWAYS use `npm.cmd` and `npx.cmd`** in Windows PowerShell commands.
- **Office Laptop (No GPU):** **NEVER** run full HD MP4 renders locally. Verify locally only with:
  - `npx.cmd tsc --noEmit`
  - Single-frame stills: `npx.cmd remotion still StickmanShort out/preview.png --frame=90` or `npx.cmd remotion still Cartoon3DShort out/preview-3d.png --frame=95 --gl=angle`
- **Cloud Rendering:**
  - **2D (`StickmanShort`):** Free via GitHub Actions (`.github/workflows/render.yml`), triggered automatically on `src/data/story-script.json` pushes or manually via `workflow_dispatch`.
  - **3D (`Cartoon3DShort`):** Vast.ai GPU (`bash scripts/vast-render.sh`), which defaults to `--gl=angle-egl` (proven working on Vast.ai PyTorch containers; `--gl=egl` fails there with `GL_VENDOR = Disabled`, and `--gl=swangle` is the universal CPU fallback).

---

## Episode Production Workflow

1. Edit `src/data/story-script.json` (single source of truth for `title`, `voice`, `rate`, `scenes`, `beats`, `pose`, `accent`, `badge`, `narration`).
2. Generate Indonesian voiceover & word timings:
   ```powershell
   npm.cmd run tts
   ```
   - Outputs per-scene MP3s (`public/audio/scene-*.mp3`) and `src/data/captions.json`.
   - Use `node scripts/generate-tts.mjs --retime` to recompute karaoke timings offline from existing MP3s.
3. If `public/audio/fx/` WAVs are missing, run `npm.cmd run fx` (`scripts/generate-audio-fx.mjs`).
4. Verify with `npx.cmd tsc --noEmit` + 1-frame still, then `git add .`, `git commit`, and `git push`.

---

## Known Quirks

- `msedge-tts` does not emit `WordBoundary` metadata for `id-ID-ArdiNeural` and occasionally closes sockets early; `scripts/generate-tts.mjs` already handles this with 3× retries and length/punctuation-weighted fallback timing.
- Three.js logs a benign deprecation warning for `THREE.PCFSoftShadowMap` (prefer `THREE.PCFShadowMap` in future edits).

---

## Style References (3D Toon & Script)

- **Primary Reference:** `https://github.com/mromidev/claude-animated-shorts` (`references/STYLE_BIBLE.md`, `references/reports/characters.md`)
  - **Characters (2D Bean-Head Billboards):** Asymmetric superellipse head (`H/W = 0.94`, `egg = -0.12`, crown `n = 1.75`, jaw `n = 2.3`, `+8%` bulge & feature shift toward facing side), variable-width dark plum ink `#241726` (~3× heavier on bottom/shadow side), soft crescent head shading, no blush/catchlights, `3.5 HH` proportions (bean torso with soft gradient + thin `0.055 W` stick limbs + ink-dot hands + short stroke feet), lidded deadpan default expression.
  - **3D World & Lighting:** Painted 3D toon environments with crisp dark ink outlines (`#1A1423`), saturated skies + matching horizon fog, Day (`#5E93D9 → #D2E4F5`, warm key + cool shade) and Golden (`#6B5B8E → #FFC47C`, backlit warm sun + violet-blue shade) lighting presets.
  - **Camera & Pacing:** Almost no static holds — `smootherstep` glides, gentle hold push-ins (`0.15–0.35%/frame`), `4–5°` dutch tilts on dramatic beats, 4-frame white flash after hook.
  - **Script Formula:** Hook paradox in sentence 1 (no intro/logo) → concrete setting → 2–4 escalating beats → everyday analogy pivot → snappy payoff.
- **Secondary Reference:** `https://github.com/fahniazz/claude-shorts-skills` (`skills/cartoon-3d-short/` — MIT, `bible/`, `presets/`, `gold/`, `templates/` for advanced 3D toon Shorts workflows).
- **Workspace Skill (Adapted):** `.agents/skills/cartoon-3d-short/SKILL.md` (use this skill whenever creating a new 3D Shorts episode, tuning `Cartoon3DShort` acting/cameras, or running still-frame QA).
