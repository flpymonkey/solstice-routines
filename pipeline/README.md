# Solstice 2.5D Living Painterly Animation Studio

Repeatable, deterministic pipeline that transforms classical oil-painted plates (`pipeline/plates/<key>.png`) into museum-grade, seamless 8-second looping 2.5D videos (`assets/scenes/<key>.mp4` + `.webp`) for the Solstice app — with an optional Remotion + Three.js GLSL Studio companion for interactive previews and `1080×1920` Reels/Shorts exports.

---

## Folder Layout

```text
pipeline/
├── scenes.json            # Single source of truth for scene lighting, water, parallax & particles
├── plates/                # Source painted plates (<key>.png)
├── aux_maps/              # Auto-baked 540x960 RGB aux maps (R=depth, G=water, B=warm glow)
├── stills/                # 4 QA audit PNGs per scene (f000, f064, f128, f191)
├── bake_aux_maps.py       # Step 1: Center-crop plate & bake paired RGB auxiliary map
├── render_scene.py        # Step 2: Vectorized 2.5D shader + particle renderer -> MP4 + WebP
├── qa_gate.py             # Step 3: Automated reels-motion-reviewer QA gate -> docs/scene-qa-report.md
├── build_scenes.py        # One-command parallel CLI orchestrator (Step 1 -> 2 -> 3)
└── remotion/              # Optional Remotion + @remotion/three SwiftShader-safe GLSL Studio
    ├── package.json
    ├── remotion.config.ts
    └── src/
        ├── PainterlyShaderScene.tsx
        ├── Root.tsx
        └── index.ts

assets/scenes/             # Production app outputs (<key>.mp4 + <key>.webp)
docs/scene-qa-report.md    # Auto-generated QA verification report
```

---

## Quick Start (One-Command Build)

Build all scenes (bake aux maps → parallel 4-worker render → automated QA gate):

```bash
python3 pipeline/build_scenes.py
# Or via npm script (when wired in package.json):
npm run scenes:build
```

Build a subset of scenes while iterating:

```bash
python3 pipeline/build_scenes.py --only water,stretch --workers 4
```

Run individual pipeline stages:

```bash
python3 pipeline/bake_aux_maps.py --only water
python3 pipeline/render_scene.py --only water --crf 23
python3 pipeline/qa_gate.py --only water
```

---

## How to Add a New Living Habit Scene

1. **Drop the painted plate** into `pipeline/plates/<new_key>.png` (9:16 portrait or larger; automatically center-cropped and Lanczos-resized to `540×960`).
2. **Add an entry to `pipeline/scenes.json`** under `"scenes"`:
   ```json
   {
     "key": "tea",
     "period": "afternoon",
     "title": "Afternoon Tea",
     "defaultHabitTitle": "Brew herbal tea",
     "parallaxAmp": 0.014,
     "breezeDir": 1,
     "hasWater": false,
     "waterYRange": [0.65, 0.92],
     "lightPos": [0.62, 0.34],
     "lightColor": [1.0, 0.85, 0.62],
     "lightIntensity": 0.42,
     "lightFlicker": 0.12,
     "particles": {
       "type": "steam",
       "count": 18,
       "color": [0.98, 0.94, 0.88],
       "speed": 0.8,
       "opacity": 0.38
     }
   }
   ```
   Supported particle `type` values: `dust`, `pollen`, `mist`, `steam`, `fireflies`, `rain`, `ripple`.
3. **Build & verify** in one command:
   ```bash
   python3 pipeline/build_scenes.py --only tea
   ```
   Outputs `assets/scenes/tea.mp4`, `assets/scenes/tea.webp`, and 4 audit stills in `pipeline/stills/tea/`.

---

## Shader & Motion Invariants

- **Exact Seamless Auto-Loop (`192` frames @ `24 fps` = `8.0s`):** Every camera zoom (`1.045 + 0.012 * (0.5 - 0.5*cos(cycle))`), 2.5D parallax offset, water wave, chiaroscuro harmonic flicker, and particle lifecycle uses `progress = frame / 192` and `cycle = progress * 2π` with integer harmonic counts and bell alpha `sin(π * life)^1.35` so `f=191` transitions into `f=0` with zero jump or teleport.
- **RGB Auxiliary Map Contract (`aux_maps/<key>_aux.png`):**
  - **R (Depth):** Smoothly blurred (`r=18`) vertical perspective gradient + foreground contrast relief (`0.04..0.96`).
  - **G (Water Mask):** Cosine-feathered reflective region over `waterYRange` (`0` when `hasWater` is `false`).
  - **B (Warm Glow Mask):** Radial aura around `lightPos` blended with warm highlight detection for chiaroscuro halation.
- **QA Gate (`pipeline/qa_gate.py`):** Verifies exact `540×960`, `24 fps`, `192` frames, `yuv420p`, `+faststart` (`moov` before `mdat`), `< 900 KB` MP4, matching `.webp` poster, `END_LOOP_SEAM < 2.2` (4×4 perceptual `< 1.5`), zero `ANIMATION_JUMPS`, zero `BLACK_FRAMES`, zero `FROZEN_SPANS`, and calm typography corridor (`y = 22%..72%`).

---

## Interactive Remotion + Three.js GLSL Studio (Optional)

To preview scenes live in a browser or export `1080×1920` social Reels/Shorts using the SwiftShader-safe `@remotion/three` GLSL shader (`0.5x` internal `ThreeCanvas` scaled `2x`, `<= 3` texture fetches/pixel, closed-circle `@remotion/noise`, `culori` OKLCH harmonies, and `@remotion/paths` gold-leaf flourishes):

```bash
cd pipeline/remotion
npm install
npx remotion studio src/index.ts
```

Render an HD social Reel directly from the CLI:

```bash
npx remotion render src/index.ts <key>-reel out/<key>-reel.mp4 --gl=swiftshader
```
