# Visual QA Rubric (`Cartoon3DShort` Still & Clip Review)

> Adapted from `fahniazz/claude-shorts-skills/skills/cartoon-3d-short/presets/REVIEW_RUBRIC.md` for local still-frame verification on office laptops.

## Scoring Categories (0–10, one decimal)

| # | Category | What 10/10 Looks Like |
|---|---|---|
| 1 | **Camera & Pacing** | Smooth `smootherstep` glides, creeping holds (never frozen), intentional cuts and dutch tilts without clipping through walls or floors. |
| 2 | **Cast Alive** | Every character (hero + background extras) idles, blinks, bobs, and reacts staggered out of sync. |
| 3 | **Hero Acting** | Expressive poses (`waving`, `shocked`, `explaining`, `confused`, `pointing`, `happy`), readable at phone size, face never blocked by hands/props. |
| 4 | **Word-Sync** | Visuals match the active narration beat; reactions land on or 0–3 frames before key words; no spoilers ahead of voice. |
| 5 | **Framing & Safe Zone** | No character or key prop unintentionally cut by frame edges; heads and props clear top 8%, right 16%, bottom 25%, left 4% (away from badge & captions). |
| 6 | **Look & Lighting** | Saturated toon palette, crisp plum/dark ink outlines, lit faces (not blown-out white or crushed black), sky + matching fog, feet planted on ground. |
| 7 | **Hook Strength** | Frame 0–30 immediately grabs attention with clear action, bright framing, and curiosity. |

## Pass Standard & Fix Loop
- **Pass bar:** Every category `>= 8.5`. Any open issue in **Framing & Safe Zone** or **Word-Sync** is an automatic fail until fixed.
- **Lightweight New-Episode Rule (Token & Time Efficient):**
  1. Render 3–4 key stills (hook start, hook shock beat, mid-episode explanation, golden payoff).
  2. Inspect all rendered PNGs directly.
  3. If any category scores `< 8.5`, apply one targeted pass fixing the worst issues (naming exact file, frame/beat, and change), re-render only the affected stills, and verify.
