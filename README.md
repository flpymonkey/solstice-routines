# Solstice — Calm Daily Routines (Expo iOS + Web)

**Solstice** is a serene, uncluttered daily routines app for **iOS and Web** built with **Expo SDK 52**, combining **Fabulous**-inspired circadian atmosphere, **Duolingo**-inspired tactile micro-interactions (reimagined calmly), bespoke acoustic soundscapes, and **12 living 2.5D painterly task animations** crafted with a museum-grade gouache-meets-oil pipeline.

---

## Highlights

- **Time-of-Day First Simplicity:** Opens automatically to your local time of day (**Morning**, **Afternoon**, or **Evening**) with a warm editorial greeting and zero top-bar clutter; a quiet inline footer switcher lets you peek at other times of day anytime.
- **Living Painterly Task Backgrounds (12 Scenes):** Every default task (and every custom task via its chosen icon) has its own seamless 8-second 2.5D animated painting — full-screen in **Guided Ritual Focus Mode** with smooth cross-fades, plus subtle cropped painterly peeks on Today habit cards.
- **Guided Ritual Focus Mode:** Step calmly through each habit with a 4s-inhale / 6s-exhale `BreathingLotusOrb`, live countdown timer, `+1 min`, gentle skip, and a `BotanicalBloom` celebration with 1-tap mood & reflection check-in.
- **Customizable Routines:** Add, edit, reorder, and delete steps (with Undo) across Morning, Afternoon, and Evening, browse 1-tap Quick-Add inspirations, and preview each icon's matching living artwork.
- **Organic Soundscapes & Chimes:** Zero-network pure Web Audio API synthesizer with warm wooden-room reverb on Web + bundled `.wav` assets via `expo-av` on native iOS (`Dawn Chorus`, `Sunlit Meadow`, `Velvet Twilight`, plus 6 tactile chimes).
- **Cloud Sync (Optional, Zero Login Wall):** Use immediately with no login gate; sign in with Google anytime to sync custom routines and daily check-ins across devices.

---

## Quick Start

```bash
# Install dependencies (bun or npm)
bun install

# Run Expo (iOS Simulator / Expo Go / Web)
npm run expo:start
npm run ios
npm run web

# Typecheck & export production Web bundle
npm run typecheck
npm run build

# Run zero-dependency production static server (supports HTTP Range for Safari video)
npm start
```

---

## Living 2.5D Task Art Pipeline (`pipeline/`)

All 12 seamless looping task animations (`540×960`, 24fps, 8.0s / 192 frames, `~280–390 KB` H.264 MP4 + `~25 KB` WebP poster) are generated and verified by the self-contained studio in [`pipeline/`](./pipeline/README.md):

1. **Painterly Base Plates** (`pipeline/plates/<key>.png`) — 9:16 gouache-meets-oil artworks art-directed with calm center typography corridors (`docs/scene-art-bible.md`).
2. **Paired RGB Aux Maps** (`pipeline/bake_aux_maps.py`) — R = smooth 2.5D depth, G = feathered water/motion mask, B = warm chiaroscuro emissive glow mask.
3. **2.5D Painterly Shader Renderer** (`pipeline/render_scene.py` + Remotion/Three.js companion in `pipeline/remotion/`) — closed-circle seamless breathing zoom, 2.5D bilinear parallax, 2-octave periodic water caustics, organic chiaroscuro flicker, 7 deterministic zero-teleport particle systems (`dust`, `pollen`, `mist`, `steam`, `fireflies`, `rain`, `ripple`), and subtle Belgian linen weave.
4. **Automated Loop-Seam & Continuity QA Gate** (`pipeline/qa_gate.py`) — verifies exact codec/dimensions, `+faststart`, zero animation jumps/black/frozen frames, and seamless `f191 → f000` loop continuity (`docs/scene-qa-report.md`).

```bash
# Rebuild all 12 living scenes + posters + QA gate + sync to public/scenes/
npm run scenes:build

# Run automated motion & loop-seam QA only
npm run scenes:qa
```
