# Solstice & Selah — Multi-Skin Daily Routines Platform

An Expo SDK 52 (iOS + Web) daily routines architecture with a **shared core engine** and swappable **Brand Packs (`brands/<flavor>/`)**, powered by a repeatable 2.5D painterly animation pipeline, zero-network Web Audio soundscapes, and multi-app Firestore cloud sync.

## Included App Skins

| Flavor | App Name | Theme & Focus | Live Build Command |
|---|---|---|---|
| `solstice` | **Solstice** | Secular, unhurried circadian routines (warm sunrise peach, sage, twilight indigo) | `npm run build:solstice` |
| `selah` | **Selah** | Christian devotional routines with rotating daily & per-practice Bible verses (parchment gold, olive, candlelit vespers) + 4 bespoke Christian 2.5D paintings | `npm run build:selah` |

## Architecture Overview

- **`src/`** — 100% shared app engine: screens, motion primitives, circadian horizon art, audio DSP (`src/audio/`), state (`src/state/RoutineContext.tsx`), multi-app isolated Firestore sync (`src/firebase/client.ts`), and `BrandProvider` (`src/brand/`).
- **`brands/<flavor>/`** — Self-contained brand pack resolved at build time via the `@brand` alias in `metro.config.js` and `app.config.js`:
  - `app-meta.json` — App name, slug, iOS bundle ID, Android package, theme color, SVG favicon.
  - `themes.ts` — Morning, Afternoon/Midday, and Evening circadian palettes.
  - `scenes.ts` & `sceneMedia.{ts,web.ts,native.ts}` — Maps 12 curated scene slots (reusing shared nature loops from `assets/scenes/` and/or overriding with bespoke loops in `brands/<flavor>/scenes/`).
  - `verses.ts` *(optional)* — Offline-first scripture library when `features.scripture` is enabled.
  - `index.ts` — Exports typed `brandConfig: BrandConfig`.
- **`pipeline/`** — Multi-brand 2.5D depth/normal/motion rendering and automated loop QA (`python3 pipeline/build_scenes.py --brand <flavor> --workers 4`).

## Adding a New Skin

1. Duplicate `brands/solstice/` to `brands/<your-flavor>/`.
2. Update `app-meta.json`, palettes, copy, default routines, and optional feature flags in `index.ts`.
3. Optionally paint bespoke plates in `pipeline/brands/<your-flavor>/plates/`, define `pipeline/brands/<your-flavor>/scenes.json`, and run `python3 pipeline/build_scenes.py --brand <your-flavor> --workers 4`.
4. Build and preview:
   ```bash
   npm run build:flavor -- <your-flavor>
   APP_FLAVOR=<your-flavor> npm start
   ```
   Or launch in Expo iOS/Web:
   ```bash
   APP_FLAVOR=<your-flavor> npx expo start --ios
   ```
