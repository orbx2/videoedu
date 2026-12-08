# Audio FX & Ambience Assets

Generated automatically via `npm.cmd run fx` (`scripts/generate-audio-fx.mjs`).

To replace any synthesized cue with real foley/ambience recordings (for example from Pixabay Audio or Freesound CC0), drop a `.wav` file with the exact same filename in this folder and run `node scripts/generate-audio-fx.mjs --keep-custom` when regenerating missing files:

- **One-shot SFX:** `pop.wav`, `ding.wav`, `uhoh.wav`, `whoosh.wav`, `boom.wav`, `thunder.wav`, `paper.wav`
- **Scene Ambience Loops:** `amb-tarmac.wav`, `amb-cabin.wav`, `amb-storm.wav`, `amb-river.wav`
- **Background Music Loop:** `bgm.wav`
