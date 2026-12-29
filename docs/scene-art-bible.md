# Solstice — Living Task Art Bible & 12-Scene Specification

> **Pipeline Manifest:** [`/home/antigravity/pipeline/scenes.json`](file:///home/antigravity/pipeline/scenes.json)  
> **App Integration Targets:** [`src/types/routine.ts`](file:///home/antigravity/src/types/routine.ts) (`HabitIconKey`), [`src/data/defaultRoutines.ts`](file:///home/antigravity/src/data/defaultRoutines.ts), [`src/theme/tokens.ts`](file:///home/antigravity/src/theme/tokens.ts)  
> **Render Format:** `540 × 960` (9:16 portrait), `24 fps`, `8.0 s` (`192` frames), seamless `frame 191 → frame 0` loop.

---

## 1. Aesthetic DNA: Warm Editorial Gouache-Meets-Classical Oil

Solstice's Living Task Art transforms daily habits into calm, restorative painted sanctuaries. Every plate bridges two disciplines:

1. **Circadian Editorial Serenity (*Fabulous* DNA):** Generous breathing room, luminous dawn/midday/twilight atmospheres, tactile Mediterranean and Nordic architectural calm, and zero visual hurry.
2. **Museum-Grade Classical Craft (*Daily Animated Devotional* DNA):** Tactile matte gouache underpainting layered with translucent Old Master oil glazes on fine-tooth Belgian linen canvas; authentic OKLCH pigment harmony (never muddy RGB linear greys); understated Vermeer/Rembrandt chiaroscuro warmth; and contemplative, loop-seamless 2.5D atmospheric motion.

### Brushwork & Surface Discipline
- **Skies & Plaster Walls:** Feathered wet-on-wet multi-pass scumbling with whisper-soft tonal transitions. Zero hard vector gradients, zero paper-cutout cloud edges.
- **Stone, Timber & Ceramics:** Broken dry-brush strokes capturing warm limestone pores, cedar/oak/walnut grain, and hand-thrown matte stoneware tactility.
- **Foliage & Drapery:** Asymmetric, organic silhouettes rooted cleanly to branches or architectural mounts—never mirrored twins, never detached floating leaves.
- **Finishing Weave:** Stationary fine Belgian linen canvas weave + subtle micro-halation around primary light sources (`lightPos`) so every frame feels painted rather than rendered.

---

## 2. Non-Negotiable Visual, Compositional & Physics Invariants

Every generated base plate (`colorCanvas`) and animated render (`192` frames) MUST pass all five invariants before shipping:

### Invariant 1 — Calm Center Typography Corridor (`y = 22%..72%`)
Solstice's `GuidedRitualScreen` floats the habit title, cue copy, and frosted breathing timer cleanly across the vertical middle half (`y = 22%..72%`, `x = 12%..88%`).
- **Low-Contrast Negative Space:** The center corridor must contain ONLY calm painterly sky, misty valley air, hand-troweled plaster wall, soft out-of-focus courtyard stone, or rain-misty twilight glass.
- **Zero Focal Collisions:** No carafes, candles, lamps, tree crowns, crescent moons, railings, or high-contrast horizon breaks may intrude into `y = 22%..72%`.
- **WCAG AA+ Contrast Budget:**
  - **Morning (`Warm Dawn`):** Corridor relative luminance `>= 0.78` so Espresso Ink (`#2E1F27`) achieves `>= 10:1` contrast (and secondary `#583A44` achieves `>= 6.5:1`).
  - **Afternoon (`Sunlit Meadow`):** Corridor relative luminance `>= 0.78` so Deep Pine Ink (`#1C3129`) achieves `>= 10:1` contrast (and secondary `#355347` achieves `>= 6.5:1`).
  - **Evening (`Velvet Twilight`):** Corridor relative luminance `<= 0.12` so Moonlight Ivory (`#F5F1E8`) achieves `>= 11:1` contrast (and secondary `#CFCBE0` achieves `>= 8:1`).
- **Three-Tier Scrim System:** Every scene defines `scrimTop` (header controls), `scrimBottom` (CTA & progress controls), and `scrimColor` (subtle central veil tint) calibrated to its circadian world.

```
y = 0.00 ┌──────────────────────────────────────────┐
         │  UPPER CROWN (0%..22%)                   │ ← Arch soffit, sun halo, crescent moon,
         │  Header controls + scrimTop              │   or top-edge olive boughs
y = 0.22 ├──────────────────────────────────────────┤
         │                                          │
         │  CALM CENTER TYPOGRAPHY CORRIDOR         │ ← Uncluttered sky / plaster / mist / dusk glass
         │  (22%..72% height)                       │   Frosted breathing timer & Georgia serif copy
         │  Zero high-contrast edges or anchors     │   WCAG AA+ / AAA guaranteed
         │                                          │
y = 0.72 ├──────────────────────────────────────────┤
         │  GROUNDED FOCAL ANCHOR (68%..100%)       │ ← Carafe, teacup, walnut desk, candle, book,
         │  Still life / water basin / terrace rail │   balcony rail, water reflections + scrimBottom
y = 1.00 └──────────────────────────────────────────┘
```

### Invariant 2 — Grounded Focal Anchors (`y > 68%` or Outer Frame Margins)
- All tangible subjects (stoneware carafe, teacup, open journal, brass candle holder, reading lamp, stone water basin, limestone terrace balustrade, cypress trunks, harbor parapet) rest solidly on physical surfaces in the lower third (`y > 68%`) or frame margins (`x < 18%`, `x > 82%`, `y < 20%`).
- Every resting object casts a physically anchored contact shadow aligned opposite `lightPos`.
- Branches entering from top or side margins (`leaf`, `walk`, `stretch`) must clearly originate from solid limbs or architectural mounts just off-frame—never floating detached mid-air.

### Invariant 3 — Unified Prevailing Breeze (`breezeDir: +1 | -1`)
- Each scene declares a single signed wind vector: `breezeDir: +1` (gentle left-to-right) or `breezeDir: -1` (gentle right-to-left).
- Painted elements (sheer curtain billow, valley mist ribbons, rising tea steam curl, olive bough lean, slanted rain streaks) AND procedural shader/particle motions MUST share that exact sign so nothing blows against the wind.

### Invariant 4 — Authentic OKLCH Pigment Mixing (5 Tonal Registers)
- All color ramps, atmospheric fog blending, and evening amber-to-indigo halation are mixed in **OKLCH** space (`culori`), never raw RGB hex interpolation.
- Every scene palette defines 5 canonical tonal registers:
  - `shadow` — Deep grounded umber / pine / midnight shadow anchor.
  - `mid` — Muted architectural, botanical, or dusk middle tone.
  - `mist` — Luminous atmospheric transition haze.
  - `light` — Warm focal light source / highlight pigment.
  - `sky` — Primary corridor sky / wall ambient bounce tone.

### Invariant 5 — Seamless 8-Second Loop & SwiftShader-Safe 2.5D Shader Budget
- **Closed Circular Phase:** All camera breathing, parallax drift, particle advection, water ripples, and candle flicker sample closed circular phase `cycle = (frame / 192) * 2π` using deterministic `@remotion/noise` seeds—never `Math.random()`. Frame `191` transitions imperceptibly into frame `0`.
- **Parallax Bounds:** `parallaxAmp` stays strictly within `0.014..0.018` (`<= 0.020`), overscanned by `1.045×` and UV-clamped to `[0.005, 0.995]`.
- **Paired RGB Aux Map (`auxMapCanvas`):**
  - `R` channel: Smoothly blurred (`14px`) 2.5D depth (`0.0` far sky → `0.38` distant hills → `0.60` midground → `0.94` grounded foreground still life).
  - `G` channel: Water surface mask (`1.0` inside `waterYRange` on `hasWater: true` scenes, `0.0` elsewhere).
  - `B` channel: Warm emissive / caustic core mask (`1.0` at candle flame, reading lamp shade, sun/moon core, or caustic pool).
- **Performance Guardrail:** Fragment shader uses `<= 3` texture fetches per pixel (analytic radial chiaroscuro relighting + depth-weighted foreground bounce, zero multi-tap Kuwahara loops).

---

## 3. Circadian World Palettes

Solstice's 12 scenes divide evenly into 3 four-scene circadian worlds aligned directly with [`src/theme/tokens.ts`](file:///home/antigravity/src/theme/tokens.ts):

| Period | World Name | Anchor Swatches | Corridor Tone | Overlaid Text Ink |
| :--- | :--- | :--- | :--- | :--- |
| **Morning** (4 scenes) | **Warm Dawn** | Apricot `#FDE8D7` · Rose Terracotta `#E89A7B` · Sunlit Linen `#FFF6EB` · Deep Umber `#3B2621` | Pale apricot & sunlit linen plaster/sky | Dark Espresso `#2E1F27` |
| **Afternoon** (4 scenes) | **Sunlit Meadow** | Cerulean `#C9E5F5` · Eucalyptus Sage `#5F8D77` · Warm Sand `#F5EBD8` · Pine Shadow `#22382E` | Airy cerulean sky & pale warm limestone | Deep Pine `#1C3129` |
| **Evening** (4 scenes) | **Velvet Twilight** | Prussian Indigo `#131830` · Plum Dusk `#2D264A` · Candlelit Amber `#F2B866` · Moonlight Ivory `#F5F1E8` | Velvet Prussian indigo & plum dusk | Moonlight Ivory `#F5F1E8` |

---

## 4. Atmospheric Particle & Water Motion Grammar

Only the 7 canonical particle archetypes defined in `scenes.json` are permitted. Every particle layer keeps low opacity (`0.34..0.62`) and smooth closed-loop advection aligned to `breezeDir`:

| Type | Visual Behavior | Loop Mechanics | Assigned Scenes |
| :--- | :--- | :--- | :--- |
| `dust` | Soft bokeh micro-specks glowing briefly as they drift across sunbeams or candle thermal updrafts. | Gentle sinusoidal drift along `breezeDir` + slow vertical buoyancy; opacity breathes on `sin(cycle + seed)`. | `water`, `sun`, `journal` |
| `mist` | Broad, feathered translucent haze ribbons gliding slowly across terrace arches or valley folds. | Horizontal seamless wrap along `breezeDir` with subtle vertical noise undulation; heavily feathered edges. | `stretch`, `breath` |
| `steam` | Delicate curling wisps rising organically from the ceramic teacup rim and dissolving before `y = 0.58`. | Upward buoyancy bent softly toward `breezeDir` via 2-octave `@remotion/noise`; fades smoothly before corridor center. | `tea` |
| `pollen` | Airy sunlit botanical flecks bobbing effortlessly across warm Mediterranean breezes. | Smooth horizontal breeze travel (`breezeDir`) with lazy harmonic bobbing; golden highlight twinkle. | `walk`, `leaf` |
| `rain` | Whisper-fine translucent twilight raindrops & faint glass streaks gliding across the evening window. | Seamless wrap angled by `breezeDir * 8 deg`; soft blue-silver highlights (`opacity <= 0.34`) so text never flickers. | `book` |
| `fireflies` | Warm amber-gold luminous lanterns drifting lazily near lower-third terrace foliage (`y = 0.68..0.94`). | Slow Lissajous orbits along `breezeDir`; staggered soft warm-glow pulse cycles; kept strictly below center text. | `music` |
| `ripple` | Expanding elliptical water caustics & delicate light glints across still stone basins or harbor water. | Constrained strictly inside `waterYRange` (`G` aux mask > `0.02`); radial ring expansion + UV wave refraction. | `sparkle`, `moon` |

---

## 5. Complete 12-Scene Production Dossiers

### Morning — *Warm Dawn*

#### 1. `water` — **Sunlit Carafe** (*Drink a glass of water*)
- **Archetype & Mood:** First-light hydration stillness on a warm terracotta windowsill.
- **Composition Zones:**
  - *Upper (`0..22%`):* Warm pale apricot limewash illuminated by diagonal dawn sunlight entering from upper-right (`lightPos: [0.80, 0.20]`).
  - *Corridor (`22..72%`):* Uncluttered, velvety sunlit linen (`#FFF6EB`) and apricot (`#FDE8D7`) plaster wall with whisper-soft diagonal light falloff.
  - *Grounded Anchor (`73..100%`):* Weathered terracotta-and-limestone windowsill holding a hand-thrown matte cream stoneware carafe (lower-left) and a clear blown glass half-filled with crystal water (lower-right), casting amber-gold caustic light pools across the sill.
- **Palette:** Shadow `#3B2621` · Mid `#C9856A` · Mist `#F7DFCD` · Light `#FFF6EB` · Sky `#FDE8D7`
- **Motion & Shader:** `parallaxAmp: 0.015`, `breezeDir: +1`, `hasWater: true` (`waterYRange: [0.73, 0.94]` for subtle glass water meniscus + caustic refraction shimmer), `lightIntensity: 0.28`, `lightFlicker: 0.06`.
- **Particles:** `dust` (`count: 26`, `speed: 0.20`, `opacity: 0.44`) — golden window motes drifting gently left-to-right.
- **Scrims:** Top `rgba(255,248,240,0.20)` · Bottom `rgba(59,38,33,0.24)` · Veil `rgba(255,246,235,0.10)`.

#### 2. `stretch` — **Dawn Terrace Arch** (*Gentle wake-up stretch*)
- **Archetype & Mood:** Opening the chest to a breezy Mediterranean sunrise through an open limestone arch.
- **Composition Zones:**
  - *Upper (`0..18%`):* Warm honey-limestone arch crown hugging only the top and outer frame edges.
  - *Corridor (`22..72%`):* Wide-open, cloudless rose-gold and pale apricot sunrise sky (`#FDE8D7 → #FFF5E7`) with soft upper-right dawn radiance (`lightPos: [0.72, 0.26]`).
  - *Grounded Anchor (`76..100%` + left jamb):* Carved limestone terrace balustrade along the lower fifth; translucent ivory linen curtain anchored at the top-left arch jamb billowing gently left-to-right (`breezeDir: +1`) while staying near the left margin.
- **Palette:** Shadow `#4A312C` · Mid `#D89378` · Mist `#FADFC9` · Light `#FFF5E7` · Sky `#FDE8D7`
- **Motion & Shader:** `parallaxAmp: 0.017` (arch frame foreground vs distant sky depth), `breezeDir: +1`, `hasWater: false`, `lightIntensity: 0.30`, `lightFlicker: 0.04`.
- **Particles:** `mist` (`count: 18`, `speed: 0.16`, `opacity: 0.34`) — luminous morning air wisps gliding past the archway.
- **Scrims:** Top `rgba(253,232,215,0.18)` · Bottom `rgba(59,38,33,0.22)` · Veil `rgba(255,246,235,0.10)`.

#### 3. `breath` — **Rose-Gold Valley** (*Three quiet breaths*)
- **Archetype & Mood:** Expansive atmospheric breathing across misty rose-terracotta alpine ridges at first light.
- **Composition Zones:**
  - *Upper (`0..22%`):* Soft diffused rising sun halo centered near `lightPos: [0.50, 0.19]` warming the dawn crown.
  - *Corridor (`22..72%`):* Serene, vast apricot-and-linen morning atmosphere with soft wet-on-wet atmospheric perspective and zero hard silhouettes.
  - *Grounded Anchor (`69..100%`):* Three gently staggered rolling alpine ridges (`#E89A7B` distant → `#C98272` mid → `#462E2B` foreground slope) threaded with slow pearlescent valley mist ribbons drifting left-to-right.
- **Palette:** Shadow `#462E2B` · Mid `#C98272` · Mist `#F6D7C3` · Light `#FFF7EB` · Sky `#FDE8D7`
- **Motion & Shader:** `parallaxAmp: 0.018` (richest multi-ridge depth separation), `breezeDir: +1`, `hasWater: false`, `lightIntensity: 0.32`, `lightFlicker: 0.03`.
- **Particles:** `mist` (`count: 22`, `speed: 0.14`, `opacity: 0.38`) — slow undulating valley fog ribbons sliding between hills.
- **Scrims:** Top `rgba(253,232,215,0.16)` · Bottom `rgba(59,38,33,0.26)` · Veil `rgba(255,246,235,0.08)`.

#### 4. `sun` — **Morning Oak Table** (*Set one gentle intention*)
- **Archetype & Mood:** Quiet clarity at a sun-warmed oak table before the day begins.
- **Composition Zones:**
  - *Upper (`0..22%`):* Warm sunlit plaster corner catching soft diagonal dawn shafts from upper-right (`lightPos: [0.82, 0.22]`).
  - *Corridor (`22..72%`):* Calm hand-troweled sunlit linen plaster wall (`#FFF6EB`) bathed in gentle diagonal morning light and soft tonal warmth.
  - *Grounded Anchor (`73..100%`):* Solid pale oak tabletop holding a minimalist matte terracotta stoneware bowl (lower-left) and a freshly cut silvery-sage eucalyptus sprig resting flat beside it with anchored umber shadows.
- **Palette:** Shadow `#3B2621` · Mid `#C88A65` · Mist `#F5DFC9` · Light `#FFF6EB` · Sky `#FDE8D7`
- **Motion & Shader:** `parallaxAmp: 0.014` (intimate tabletop stillness), `breezeDir: +1`, `hasWater: false`, `lightIntensity: 0.31`, `lightFlicker: 0.05`.
- **Particles:** `dust` (`count: 24`, `speed: 0.18`, `opacity: 0.42`) — warm dust motes suspended in diagonal dawn shafts.
- **Scrims:** Top `rgba(255,246,235,0.18)` · Bottom `rgba(59,38,33,0.24)` · Veil `rgba(255,246,235,0.10)`.

---

### Afternoon — *Sunlit Meadow*

#### 5. `walk` — **Cypress Garden Path** (*Step into natural light*)
- **Archetype & Mood:** Stepping outdoors into crisp cerulean clarity along a sunlit Mediterranean botanical garden trail.
- **Composition Zones:**
  - *Upper (`0..22%`):* Luminous clear afternoon cerulean sky (`#C9E5F5`) with high midday sun warmth near `lightPos: [0.66, 0.18]`.
  - *Corridor (`22..72%`):* Wide-open airy cerulean sky softening into pale misty eucalyptus-sage and warm-sand distant rolling hills; cypress and olive trees stay strictly anchored along outer `x < 16%` and `x > 84%` margins.
  - *Grounded Anchor (`70..100%`):* Sun-dappled warm-sand crushed limestone footpath curving peacefully into the foreground, bordered by rooted rosemary, lavender tufts, and pine-green leaf shadows.
- **Palette:** Shadow `#22382E` · Mid `#5F8D77` · Mist `#E4F0E8` · Light `#F5EBD8` · Sky `#C9E5F5`
- **Motion & Shader:** `parallaxAmp: 0.017`, `breezeDir: +1`, `hasWater: false`, `lightIntensity: 0.26`, `lightFlicker: 0.04`.
- **Particles:** `pollen` (`count: 28`, `speed: 0.24`, `opacity: 0.46`) — sunlit golden meadow pollen drifting gently left-to-right.
- **Scrims:** Top `rgba(201,229,245,0.18)` · Bottom `rgba(34,56,46,0.26)` · Veil `rgba(245,235,216,0.08)`.

#### 6. `tea` — **Steaming Cedar Cup** (*Refill water or warm tea*)
- **Archetype & Mood:** Unhurried midday warmth held between both palms.
- **Composition Zones:**
  - *Upper (`0..22%`):* Soft sunlit warm-sand garden light entering gently from upper-left (`lightPos: [0.24, 0.24]`).
  - *Corridor (`22..72%`):* Serene out-of-focus wash of warm sunlit plaster (`#F5EBD8`), pale cerulean sky bounce (`#D7EBF5`), and dreamy eucalyptus garden haze—effortlessly readable behind dark pine ink.
  - *Grounded Anchor (`73..100%`):* Weathered honey-cedar garden tabletop holding a handcrafted speckled cream stoneware teacup on an organic saucer, filled with golden herbal infusion and delicate rising steam wisps curling gently rightward (`breezeDir: +1`).
- **Palette:** Shadow `#22382E` · Mid `#6E8F7B` · Mist `#ECE8DC` · Light `#F5EBD8` · Sky `#D7EBF5`
- **Motion & Shader:** `parallaxAmp: 0.014`, `breezeDir: +1`, `hasWater: false`, `lightIntensity: 0.27`, `lightFlicker: 0.05`.
- **Particles:** `steam` (`count: 20`, `speed: 0.22`, `opacity: 0.36`) — organic curling warm tea vapor rising from cup rim and dissolving smoothly below center text.
- **Scrims:** Top `rgba(245,235,216,0.18)` · Bottom `rgba(34,56,46,0.24)` · Veil `rgba(245,235,216,0.10)`.

#### 7. `leaf` — **Courtyard Olive Boughs** (*Unclench jaw & shoulders*)
- **Archetype & Mood:** Exhaling tension beneath breezy sunlit olive branches in a quiet stone courtyard.
- **Composition Zones:**
  - *Upper (`0..20%`):* Grounded olive and silvery eucalyptus boughs arching softly from the top and upper-right margins, leaning gently right-to-left (`breezeDir: -1`) beneath high upper-right sun (`lightPos: [0.76, 0.16]`).
  - *Corridor (`22..72%`):* Breathable, wide-open pale cerulean afternoon sky (`#C9E5F5`) melting smoothly into sun-bleached warm-sand stone haze (`#F5EBD8`).
  - *Grounded Anchor (`78..100%`):* Solid warm-sand limestone courtyard parapet wall dappled with soft, grounded botanical shadows.
- **Palette:** Shadow `#22382E` · Mid `#5F8D77` · Mist `#E6EFEA` · Light `#F5EBD8` · Sky `#C9E5F5`
- **Motion & Shader:** `parallaxAmp: 0.016`, `breezeDir: -1`, `hasWater: false`, `lightIntensity: 0.26`, `lightFlicker: 0.05`.
- **Particles:** `pollen` (`count: 24`, `speed: 0.20`, `opacity: 0.40`) — floating courtyard pollen drifting right-to-left beneath the canopy.
- **Scrims:** Top `rgba(201,229,245,0.16)` · Bottom `rgba(34,56,46,0.22)` · Veil `rgba(230,239,234,0.08)`.

#### 8. `sparkle` — **Still Limestone Basin** (*Screen-free mindful pause*)
- **Archetype & Mood:** Quiet mental clarity reflected in a sunlit courtyard water basin.
- **Composition Zones:**
  - *Upper (`0..22%`):* Clear afternoon skylight filtering down from upper-right (`lightPos: [0.74, 0.22]`).
  - *Corridor (`22..72%`):* Tranquil, low-contrast textured pale limestone courtyard wall washed with airy cerulean sky reflection and soft gouache plaster warmth.
  - *Grounded Anchor (`72..100%`):* Hand-carved pale-sand limestone courtyard water basin filled with mirror-still cerulean-and-gold reflecting water (`waterYRange: [0.73, 0.95]`), grounded pine shadow beneath the base, and a single eucalyptus leaf resting on the dry stone rim at lower-right.
- **Palette:** Shadow `#22382E` · Mid `#628E7B` · Mist `#E2EDF1` · Light `#F5EBD8` · Sky `#C9E5F5`
- **Motion & Shader:** `parallaxAmp: 0.015`, `breezeDir: +1`, `hasWater: true` (`waterYRange: [0.73, 0.95]` with gentle specular glints and concentric wave refraction), `lightIntensity: 0.28`, `lightFlicker: 0.07`.
- **Particles:** `ripple` (`count: 14`, `speed: 0.18`, `opacity: 0.42`) — delicate expanding concentric rings and golden sunlit glints strictly within the water basin.
- **Scrims:** Top `rgba(201,229,245,0.16)` · Bottom `rgba(34,56,46,0.24)` · Veil `rgba(245,235,216,0.08)`.

---

### Evening — *Velvet Twilight*

#### 9. `moon` — **Crescent Harbor Rail** (*Digital sunset*)
- **Archetype & Mood:** Stepping away from glowing screens to watch moonlight settle over still twilight water.
- **Composition Zones:**
  - *Upper (`0..20%`):* Slender luminous moonlight-ivory crescent moon (`#F5F1E8`) tucked cleanly in the upper-right sky (`lightPos: [0.76, 0.15]`) with a soft translucent nocturne halo.
  - *Corridor (`22..72%`):* Deep, velvet-smooth Prussian indigo (`#131830`) and plum-dusk (`#2D264A`) evening sky dusted with whisper-faint pinprick stars—deeply calm and high-contrast beneath ivory text.
  - *Grounded Anchor (`70..100%`):* Calm dark twilight water (`waterYRange: [0.70, 0.92]`) catching vertical reflected silver-ivory moon-caustic ribbons directly behind a grounded carved indigo-slate stone balcony rail across the bottom foreground (`y > 82%`).
- **Palette:** Shadow `#0D1124` · Mid `#2D264A` · Mist `#3C355E` · Light `#F5F1E8` · Sky `#131830`
- **Motion & Shader:** `parallaxAmp: 0.017`, `breezeDir: +1`, `hasWater: true` (`waterYRange: [0.70, 0.92]` with UV-mirrored moon-caustic shimmer), `lightIntensity: 0.34`, `lightFlicker: 0.04`.
- **Particles:** `ripple` (`count: 16`, `speed: 0.16`, `opacity: 0.38`) — slow silver-ivory caustic ripples gliding left-to-right across the dark water.
- **Scrims:** Top `rgba(13,17,36,0.22)` · Bottom `rgba(13,17,36,0.34)` · Veil `rgba(19,24,48,0.12)`.

#### 10. `journal` — **Candlelit Walnut Desk** (*Note one small gratitude*)
- **Archetype & Mood:** Intimate Old Master chiaroscuro warmth for naming one quiet gratitude before sleep.
- **Composition Zones:**
  - *Upper (`0..22%`):* Deep velvety twilight Prussian indigo interior wall shadow.
  - *Corridor (`22..72%`):* Calm, uncluttered dusk-blue and plum-shadowed plaster wall and quiet evening window void, kissed only at the lower boundary by fading radial warmth.
  - *Grounded Anchor (`74..100%`):* Solid polished dark walnut desk holding an open cream linen notebook (strictly blank pages—zero handwriting/text) on the lower-left and a glowing beeswax taper candle in an aged brass chamberstick at `lightPos: [0.74, 0.78]` radiating candlelit amber (`#F2B866`) across the desk surface.
- **Palette:** Shadow `#101326` · Mid `#2D264A` · Mist `#3B3154` · Light `#F2B866` · Sky `#181E38`
- **Motion & Shader:** `parallaxAmp: 0.014`, `breezeDir: +1`, `hasWater: false`, `lightIntensity: 0.42`, `lightFlicker: 0.22` (layered low + medium `@remotion/noise` organic candle flicker illuminating desk depth mask).
- **Particles:** `dust` (`count: 22`, `speed: 0.15`, `opacity: 0.45`) — warm amber-lit dust motes rising softly in the candle's gentle thermal draft.
- **Scrims:** Top `rgba(16,19,38,0.24)` · Bottom `rgba(16,19,38,0.32)` · Veil `rgba(19,24,48,0.14)`.

#### 11. `book` — **Rain-Misty Reading Nook** (*Quiet reading or soft music*)
- **Archetype & Mood:** Sheltered warm lamplight beside a rain-streaked indigo twilight window.
- **Composition Zones:**
  - *Upper (`0..22%`):* Deep rain-misty Prussian twilight sky seen through tall, minimalist dark timber framing hugging only the extreme outer margins.
  - *Corridor (`22..72%`):* Uninterrupted rain-veiled twilight windowpane filled with deep, low-contrast Prussian indigo (`#131830`) and plum-dusk (`#2D264A`) evening mist—serene and crisp behind ivory typography.
  - *Grounded Anchor (`74..100%`):* Cushioned timber window-seat nook holding an open linen-bound book (blank warm cream pages, zero text) beside a folded dark-plum wool throw, illuminated from the lower-left (`lightPos: [0.22, 0.76]`) by a grounded shaded brass reading lamp casting warm candlelit amber (`#F2B866`).
- **Palette:** Shadow `#0F1327` · Mid `#2D264A` · Mist `#38355C` · Light `#F2B866` · Sky `#131830`
- **Motion & Shader:** `parallaxAmp: 0.015`, `breezeDir: -1`, `hasWater: false`, `lightIntensity: 0.38`, `lightFlicker: 0.08`.
- **Particles:** `rain` (`count: 38`, `speed: 0.48`, `opacity: 0.34`) — soft, peaceful twilight rain droplets and misty streaks slanting right-to-left across the glass.
- **Scrims:** Top `rgba(15,19,39,0.22)` · Bottom `rgba(15,19,39,0.34)` · Veil `rgba(19,24,48,0.14)`.

#### 12. `music` — **Starlit Harbor Terrace** (*Calm music / Sound bath*)
- **Archetype & Mood:** Deep acoustic stillness above a mirror-calm coastal cove dotted with slow golden fireflies.
- **Composition Zones:**
  - *Upper (`0..22%`):* Deep starlit Prussian night sky dotted with delicate moonlight-ivory (`#F5F1E8`) pinprick stars.
  - *Corridor (`22..72%`):* Expansive, hushed velvet Prussian indigo (`#131830`) and plum-dusk (`#2D264A`) sky void—effortlessly tranquil and uncluttered.
  - *Grounded Anchor (`70..100%`):* Mirror-calm dark harbor cove (`waterYRange: [0.70, 0.96]`) reflecting two tiny distant amber village lanterns on a low shadowed headland (`lightPos: [0.26, 0.74]`), framed in the bottom foreground (`y > 82%`) by a grounded weathered stone terrace parapet and wild coastal grasses with drifting amber fireflies.
- **Palette:** Shadow `#0C1022` · Mid `#282447` · Mist `#3A345E` · Light `#F2B866` · Sky `#131830`
- **Motion & Shader:** `parallaxAmp: 0.018`, `breezeDir: +1`, `hasWater: true` (`waterYRange: [0.70, 0.96]` with faint vertical golden lantern reflections), `lightIntensity: 0.35`, `lightFlicker: 0.14`.
- **Particles:** `fireflies` (`count: 20`, `speed: 0.16`, `opacity: 0.62`) — warm amber-gold fireflies floating languidly left-to-right above the foreground stone terrace.
- **Scrims:** Top `rgba(12,16,34,0.22)` · Bottom `rgba(12,16,34,0.34)` · Veil `rgba(19,24,48,0.12)`.

---

## 6. Master Image Generation Prompt Contract

Every `imagePrompt` in [`/home/antigravity/pipeline/scenes.json`](file:///home/antigravity/pipeline/scenes.json) enforces a strict 5-part prompt structure so all 12 plates read as a single cohesive museum collection:

1. **Format & Medium Header:** `Vertical 9:16 editorial gouache and classical European oil painting on fine-tooth Belgian linen canvas`
2. **Grounded Foreground Anchor (`y > 68%`):** Tactile still-life or architectural subject firmly anchored on sill, tabletop, path, basin, rail, or terrace with realistic contact shadows.
3. **Calm Center Corridor (`y = 22%..72%`):** Explicit negative-space instruction specifying uncluttered low-contrast plaster, sky, mist, limestone, or twilight glass with exact circadian hex cues.
4. **Directional Light & Breeze Alignment:** Explicit light origin matching `lightPos` and directional wind cues matching `breezeDir`.
5. **Hard Negative Guardrails:** `Strictly no text, no letters, no numbers, no people, no hands, no UI elements, no borders, no floating objects, no photographic CGI look.`

---

## 7. Visual & Motion QA Sign-Off Protocol

Before any rendered scene MP4/WebM/plate is accepted into Solstice's bundle, run the **4-Frame Inspection Check** (`f=0`, `f=48`, `f=96`, `f=191`):

- [ ] **Typography Corridor Audit (`y = 22%..72%`):** Overlay Solstice's Georgia `displayHero`, `bodyRegular`, and frosted breathing timer; confirm WCAG AA+ contrast (`>= 4.5:1` body, `>= 7:1` headline) with zero colliding shapes or bright flares.
- [ ] **Grounded Anchor Check:** Confirm every carafe, teacup, candle, book, basin, trunk, curtain mount, and terrace stone rests firmly with contact shadows—zero floating geometry.
- [ ] **Prevailing Breeze Consistency:** Scrub `f=0 → f=191` and verify painted drapery/steam/boughs, particle advection, and water ripples move along the exact `breezeDir` sign.
- [ ] **Optical Reflection Alignment (`water`, `sparkle`, `moon`, `music`):** Verify water reflections stay locked inside `waterYRange` (`G` aux mask) with zero lateral sliding during parallax breathing.
- [ ] **Loop Seam Continuity (`f=191` vs `f=0`):** Side-by-side diff of `frame 191` and `frame 0` shows zero parallax snap, zero particle teleport, and zero light-flicker discontinuity.
- [ ] **Clean Plate Integrity:** Zero stray AI-generated letters, signatures, book text, hands, silhouettes, or inner vignette frames.
