# Camera, Framing & Readability Rules

> Adapted from `fahniazz/claude-shorts-skills/skills/cartoon-3d-short/bible/camera.md`.

## 1. 9:16 Vertical Framing & Safe Zone
- **Safe Zone:** Keep character heads, eyes, and hero props inside:
  - Top margin: clear of top **8%** (progress bar + top badge pill)
  - Right margin: clear of right **16%** (Shorts Like/Comment/Share buttons)
  - Bottom margin: clear of bottom **25%** (channel title + karaoke captions)
  - Left margin: clear of left **4%**
- Never let a prop, speech bubble, glow, or hand cover a speaking character's face.

## 2. Camera Grammar
- **Hard cuts:** Use only for big zone/location jumps (`sceneIndex` changes).
- **Glides:** Use `smootherstep` interpolation across `18–40` frames inside a zone.
- **Creeping holds:** Every hold must push in gently (`0.15–0.35%/frame`, up to `0.6%/frame` on punch words). Never leave a camera completely static for `>= 4` frames.
- **Dutch tilts:** Use `3.5–5°` camera roll on shock, confusion, or dramatic impact beats.
- **White flash:** Use a 4-frame decaying white flash (`1 -> 0.75 -> 0.45 -> 0.2`) right after the hook ends.

## 3. Character-to-Camera Timing
- Visual reactions (pose switch, sweat drop, bubble pop, camera punch) land **0–3 frames before** the matching spoken word.
- Keep character tilt/lean moderate (`<= 14°`) in close-ups so the head never clips the side edge.

## 4. Common Readability Traps (Avoid These)
- **Foreground props `< 2m` from lens:** Turn into giant cut-off blobs at frame edges—always inspect stills after moving `CAMS`.
- **Oversized comic bubbles:** Keep `createComicBubble` world scale around `0.85–1.1` so bubbles frame above heads without colliding with the top badge pill.
- **Flat dark/blown-out surfaces:** Check lighting intensity (`hemiI * 1.45`, `sunI * 1.6`) so ground planes don't blow out to pure white or crush shadows to black.
- **Unlit readable props:** Signs or name tags angled away from the sun can turn muddy grey—orient them toward the camera/key light or use clean contrasting slabs.
- **Static background extras:** Even secondary characters must bob, blink, or alternate talking (`Math.floor(f / 22) % 2`).
