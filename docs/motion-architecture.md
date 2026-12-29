# Solstice — Motion, Animation & Living UI Architecture

> **Target Runtime:** Expo SDK 52 (`expo ~52.0.0`, `react-native 0.76.5`, `react 18.3.1`, `react-native-web ~0.19.13`, `react-native-svg 15.8.0`, `expo-haptics ~14.0.0`, `newArchEnabled: true`, Metro single-bundle Web output).  
> **Aesthetic North Star:** **Duolingo's tactile joy & physical responsiveness** × **Fabulous & Headspace's serene, painterly calm** — 60fps on both iOS and Web with zero bundler regressions.  
> **Audience:** `style-architect` (Motion Foundation & Living SVG Art) and `ui-craftsman` (Component & Screen Choreography).

---

## Codebase Audit & Platform Baseline

Before selecting tools, we verified the live workspace configuration:

| Check | Current Workspace State | Implication for Motion Architecture |
| :--- | :--- | :--- |
| **Expo & RN Version** | `expo ~52.0.0`, `react-native 0.76.5`, `newArchEnabled: true` (`app.json`) | Full Fabric / New Architecture support on native; Metro serves Web (`web.bundler: "metro"`, `output: "single"`). |
| **Babel Pipeline** | `babel.config.js` contains only `presets: ['babel-preset-expo']` | Zero worklet Babel plugins installed today; Web export (`npx expo export --platform web`) builds cleanly and fast with zero Reanimated/WASM overhead. |
| **Installed Motion-Capable Libs** | `react-native` (`Animated`, `Easing`, `AccessibilityInfo`), `react-native-svg 15.8.0`, `expo-haptics ~14.0.0`, `expo-linear-gradient ~14.0.1` | Everything required for rich spring physics, animated SVG paths/particles, tactile 3D button physics, and haptic-audio sync is **already installed**. |
| **Existing Motion Conventions** | `CircadianHorizon.tsx`, `BotanicalBloom.tsx`, `CalmButton.tsx`, `HabitCard.tsx`, `RitualProgressRing.tsx`, `TimePeriodTabs.tsx` | All use `const USE_NATIVE_DRIVER = Platform.OS !== 'web';` with `Animated` and unique `useId()` SVG defs so Web DOM gradients never collide. |
| **Audio Sync Engine** | `src/audio/soundEngine.ts` (`tap_wood`, `habit_complete`, `ritual_start`, `step_transition`, `ritual_complete`, `gentle_undo`) | Visual motion cues can fire in lockstep (`0ms` offset) with the warm pentatonic acoustic SFX and iOS haptics. |

---

## 1. UI/UX Animation & Design Tooling Evaluation Matrix (Expo SDK 52: iOS + Web)

| Tool / Library | How It Works & Best Use Case | Expo SDK 52 iOS Compatibility | Expo Web (`react-native-web` + Metro) Parity | Bundle / Build Impact | Verdict for Solstice |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **React Native `Animated` + `react-native-svg` (Built-in)** | Native-driver spring/timing choreography for transforms & opacity + animated SVG stroke/particles. Supports physics springs (`stiffness`, `damping`, `mass`). | **100% Native** (Expo Go + EAS). Runs on UI thread for transforms/opacity (`useNativeDriver: true`). | **100% Parity** (`useNativeDriver: false` maps cleanly to browser rAF/CSS transforms). Zero Metro/Babel fragility. | **0 KB added** (already installed). | **Tier 1 Core (Adopt Immediately)** — fastest, safest path to 60fps living UI across iOS & Web. |
| **React Native Reanimated (v3 `~3.16.x` / v4)** | UI-thread JS worklets, shared values, layout animations (`entering`/`exiting`/`layout`), scroll-linked interpolation, and v4 CSS-style transitions/animations (RN 0.76+ New Arch). | **Excellent** (`~3.16.1` bundled in Expo Go SDK 52; v4 requires custom dev build + New Arch). | **Good, with caveats**: requires `react-native-reanimated/plugin` last in `babel.config.js`; layout animations & worklet globals occasionally clash with Metro web static export (`output: "single"`) if misconfigured. | **+~120–180 KB gzipped** on Web + Babel transform overhead. | **Tier 2 Native Upgrade** — add when introducing gesture-driven swipe cards or Reanimated layout reordering. |
| **Moti (`moti`)** | Framer-Motion-like declarative wrapper (`<MotiView from={{...}} animate={{...}} transition={{...}} />`) built on top of Reanimated. Great for rapid state transitions & exit animations. | **Good** (Expo Go compatible via Reanimated v3, though v4 support trails Reanimated releases). | **Moderate risk**: depends on Reanimated web shim + `framer-motion` / `moti` version lock; occasional TS & Metro web resolution quirks with SDK 52. | **+~40 KB** on top of Reanimated. | **Skip for now** — Solstice's custom `StaggeredEntrance` & `CrossFadeView` give cleaner control with zero dependency risk. |
| **Rive (`rive-react-native` / `@rive-app/react-canvas`)** | **How Duolingo powers Duo, character reactions, streak flames & 3D micro-interactions.** Interactive vector **State Machines** (inputs like `isCelebrating`, `breathPhase`, `progress 0–100`) packed into tiny `15–60 KB` `.riv` binaries. | **Custom Dev Client / EAS only** — native C++ renderer is **not** included in Expo Go. | **Requires dual-package platform split**: `.native.tsx` (`rive-react-native`) + `.web.tsx` (`@rive-app/react-canvas` + WASM runtime). | **~180–250 KB** (Web WASM runtime) + tiny `.riv` assets. | **Tier 2 Signature Upgrade** — ideal if Solstice later adds an expressive interactive sun/botanical spirit mascot in custom EAS builds. |
| **Lottie (`lottie-react-native` / `@lottiefiles/dotlottie-react`)** | Timeline-based vector keyframe animations exported from After Effects / LottieFiles (`.json` or compressed `.lottie`). Great for one-shot celebration stickers. | **Expo Go compatible** (`lottie-react-native` v7 is bundled in Expo SDK 52). | **Requires platform split**: `lottie-react-native` web support needs `@dotlottie/react-player` or `lottie-web`; passive timelines cannot dynamically theme to Solstice's 3 circadian palettes without layer color overrides. | **~60–140 KB** runtime + `10–80 KB` per animation JSON. | **Not needed for core UI** — dynamic circadian color-reactive SVG choreography (`BotanicalBloom`, `SparkleBurst`, `BreathingLotusOrb`) matches Solstice's painterly tokens far better than static JSON. |
| **React Native Skia (`@shopify/react-native-skia`)** | Full GPU-accelerated 2D canvas, GLSL/SkSL shaders, custom blur/glows, fluid water caustics, and hundreds of 60fps particles. | **Expo Go (limited) / Custom Dev Build recommended** for full SDK 52 New Arch stability. | **Heavy on Web**: requires loading `canvaskit.wasm` (~3–7 MB) asynchronously before first canvas paint (`LoadSkiaWeb`), hurting instant web load. | **+3–7 MB WASM** on Web. | **Overkill for v1/v2** — reserve only for future optional shader-driven sky/water effects in native builds. |
| **React Native Gesture Handler (`react-native-gesture-handler`)** | Native-driven pan, swipe, pinch, and fling gestures (e.g., swipe-to-complete habit, interactive spring-dismiss sheets). | **100% Expo Go + EAS** (`~2.20.2` in SDK 52). Requires `<GestureHandlerRootView>` at root. | **Good** (pointer events shim), pairs best with Reanimated for 60fps gesture-driven translation. | **+~50 KB** on Web. | **Tier 2 Pair with Reanimated** — pair together when adding swipeable cards and draggable bottom sheets. |

### Recommended Design-to-Code Motion Workflow

For designing *Duolingo × Fabulous* motion specs before coding:
1. **Figma (Design Tokens + Smart Animate):** Prototype screen transitions, circadian cross-fades, and spacing rhythm alongside `src/theme/tokens.ts`.
2. **Spring Physics Prototyping (Framer / Origami Studio / Apple Spring Calculator):** Dial in exact `stiffness`, `damping`, and `mass` values once, then export directly into `src/theme/motion.ts` (since React Native `Animated.spring` and Reanimated `withSpring` both accept `{ stiffness, damping, mass }`!).
3. **Micro-Asset Authoring (Jitter / Rive Editor):** Use **Jitter** for fast motion-curve timing studies and **Rive Editor** if/when Solstice introduces a Tier 2 interactive companion mascot with state-machine inputs (`idle`, `breathing`, `encouraging`, `celebrating`).

---

## 2. Pragmatic 2-Tier Production Motion Stack for Solstice

### Tier 1 — Immediate Production Stack (Build Now · Zero New Dependencies · 100% iOS + Web Parity)

Build a cohesive, reusable **Solstice Motion System** using existing dependencies (`react-native` `Animated`, `react-native-svg`, `expo-haptics`, `soundEngine`):

1. **`src/theme/motion.ts`** — Single source of truth for:
   - Physics-based spring tokens (`springGentle`, `springTactile`, `springBloom`, `springSnappy`, `springSheet`) using `{ stiffness, damping, mass }` so every component shares one physical "material feel" and migrates 1:1 to Reanimated later.
   - Easing curves (`easeCalm`, `easeOrganic`, `easeBreath`) and duration constants (`instant`, `fast`, `normal`, `slow`, `breathInhale`, `breathExhale`).
   - `USE_NATIVE_DRIVER = Platform.OS !== 'web'` helper.
   - `useReducedMotion()` cross-platform hook (iOS `AccessibilityInfo.isReduceMotionEnabled()` + Web `matchMedia('(prefers-reduced-motion: reduce)')`).
   - `triggerHaptic(kind: 'tap' | 'check' | 'celebrate' | 'soft')` safe wrapper over `expo-haptics` (no-op on Web, isolated `try/catch` on iOS).
2. **`src/components/motion/`** — Composable motion primitives:
   - `StaggeredEntrance.tsx` — glides cards/rows up softly (`translateY` + `opacity` + subtle `scale`) with configurable `index`, `staggerMs` (`55ms`), and `triggerKey` (replays cleanly when switching Morning/Afternoon/Evening!).
   - `SparkleBurst.tsx` — deterministic 8-particle golden & sage botanical burst + radial shimmer ring triggered when `active` flips `false → true`.
   - `AmbientMotes.tsx` — serene upward-drifting glowing light motes (fireflies/pollen) with gentle horizontal sinusoidal sway for Celebration screens and Evening horizons.
   - `CrossFadeView.tsx` — smooth `opacity` + `translateY` page-turn transition keyed by `transitionKey` (for Guided Ritual step changes and Hero Greeting period switches).
3. **`src/components/art/BreathingLotusOrb.tsx`** — Fabulous × Headspace living companion lotus halo for Guided Ritual Mode.
4. **Living Upgrades to Existing Components** — `CalmButton`, `HabitCard`, `RitualProgressRing`, `CircadianHorizon`, `BotanicalBloom`, `TimePeriodTabs`, `TodayScreen`, `GuidedRitualScreen`, and sheets.

### Tier 2 — Future Native Enhancement Path (Custom EAS iOS Binary)

When Solstice graduates from Expo Go + single-bundle Web to custom EAS native builds:
- **Reanimated + Gesture Handler Upgrade:**
  ```bash
  npx expo install react-native-reanimated react-native-gesture-handler
  ```
  Add `'react-native-reanimated/plugin'` as the **last** item in `babel.config.js` and wrap `App.tsx` in `<GestureHandlerRootView style={{ flex: 1 }}>`. Because `src/theme/motion.ts` already uses `{ stiffness, damping, mass }`, swapping internal spring calls to `withSpring(val, MOTION.springTactile)` requires zero visual re-tuning. Enables swipe-to-complete on `HabitCard`, drag-to-reorder in `CustomizeRoutineModal`, and rubber-band gesture dismiss on `SoundscapeSheet` / `RhythmSheet`.
- **Rive Living Companion (Platform-Split Pattern):**
  Create `src/components/art/SolsticeCompanion.native.tsx` (`rive-react-native`) and `src/components/art/SolsticeCompanion.web.tsx` (`@rive-app/react-canvas`) backed by a single `assets/rive/solstice_lotus.riv` state machine with inputs `period (0|1|2)`, `progress (0..100)`, `isInhale (bool)`, and `celebrate (trigger)`.

---

## 3. Living Motion Choreography Specs (Duolingo Tactility × Fabulous Serenity)

### 3.0 Master Physics & Timing Tokens (`src/theme/motion.ts`)

All springs use the standard mass-spring-damper model (`stiffness`, `damping`, `mass`), supported identically by `Animated.spring` today and Reanimated tomorrow:

| Preset Name | `stiffness` | `damping` | `mass` | Feel & Visual Character | Primary Uses |
| :--- | :---: | :---: | :---: | :--- | :--- |
| **`springTactile`** | `360` | `24` | `0.85` | Crisp, immediate physical press/release with zero wobble | `CalmButton` 3D press, pill taps, mood chips, tab icons |
| **`springGentle`** | `180` | `22` | `1.0` | Unhurried, silky glide with calm deceleration | `StaggeredEntrance`, sheet entry, hero cross-fade |
| **`springBloom`** | `220` | `14` | `0.95` | Joyful micro-overshoot (~6–8%) that settles softly | Check-off orb pop, `RitualProgressRing` jump, `BotanicalBloom` unfurl |
| **`springSnappy`** | `260` | `24` | `0.9` | Confident, clean lateral slide without sluggishness | `TimePeriodTabs` active pill, dewdrop indicator width |

| Duration Token | Value | Use Case |
| :--- | :---: | :--- |
| `staggerStep` | `55 ms` | Delay between adjacent `HabitCard` entrances (capped at `330 ms` max) |
| `checkDraw` | `240 ms` | SVG checkmark stroke-draw (`Easing.out(Easing.cubic)`) |
| `rippleExpand` | `440 ms` | Radial shimmer ring expansion around check orb |
| `sparkleFlight` | `580 ms` | Outward drift & fade of 8 botanical sparkle motes |
| `periodCrossfade` | `280 ms` | Hero greeting & Guided step cross-dissolve |
| `breathInhale` | `4000 ms` | Organic inhale expansion (`Easing.inOut(Easing.sin)`) |
| `breathExhale` | `6000 ms` | Longer parasympathetic exhale release (`Easing.inOut(Easing.sin)`) — *4-6 calm breath* |
| `reducedFade` | `140 ms` | Crisp fallback opacity fade when Reduced Motion is enabled |

---

### 3.1 Tactile 3D Pill Buttons ("Calm Duolingo" Depth — `CalmButton.tsx`)

Duolingo's signature buttons feel irresistible because they behave like physical keys with a darker bottom plinth. For Solstice, we soften the lip from Duolingo's chunky `4–5px` toy-plastic edge to a refined **`3px` organic ceramic lip** that harmonizes with the painterly circadian palette.

- **Bottom Plinth Color Tokens (per period, for `variant="primary"`):**
  - Morning (`#B94E35`): plinth `#8C3623`
  - Afternoon (`#2E6E56`): plinth `#1F503E`
  - Evening (`#E4B974`): plinth `#B68B46`
  - `variant="secondary"` / `variant="glass"`: `borderBottomWidth: 2`, `borderBottomColor: theme.colors.borderStrong`.
- **Implementation Pattern (Zero Layout Shift):**
  - Render an outer wrapper (`paddingBottom: 3`, `backgroundColor: plinthColor`, `borderRadius: radii.pill`) or animate the inner button surface `translateY` from `0 → 2.5px` while scaling `1 → 0.985` on press! Using a **dual-layer plinth** (static bottom base + animated top cap moving `translateY: 0 → 2.5` via `useNativeDriver: USE_NATIVE_DRIVER`) avoids animating `borderBottomWidth` (which would force layout reflow on every frame!) and runs at a locked 60fps on iOS & Web.
- **Choreography:**
  - `onPressIn`: `translateY: 0 → 2.5`, `scale: 1 → 0.985` (`springTactile`), `triggerHaptic('tap')`.
  - `onPressOut`: `translateY → 0`, `scale → 1` (`springTactile`).
  - `Reduced Motion`: instant `opacity: 0.88`, no translation/scale.

---

### 3.2 Tactile Habit Check-Off Joy Burst (`HabitCard.tsx` + `SparkleBurst.tsx`)

Checking off a habit is Solstice's core daily micro-ritual. When `completed` transitions `false → true`, four synchronized layers fire within `600ms`:

```
t = 0ms     [Audio + Haptic]  habit_complete chime + Haptics.ImpactFeedbackStyle.Medium
t = 0ms     [Card Breath]     cardScale 1.0 → 1.014 → 1.0 (springGentle), translateY 0 → -2 → 0
t = 0ms     [Check Orb Pop]   checkScale 0.76 → 1.08 → 1.0 (springBloom)
t = 0ms     [Shimmer Ring]    rippleScale 0.82 → 1.95, opacity 0.62 → 0 (440ms, cubic-out)
t = 25ms    [Check Stroke]    SVG Path strokeDashoffset 18 → 0 (240ms, cubic-out)
t = 35ms    [SparkleBurst]    8 botanical motes radiate 22–38px outward, rotate ±25°, fade (580ms)
```

- **Animated SVG Checkmark Stroke-Draw:**
  - Path `d="M4.2 9.4L7.4 12.6L14 5.8"` has total arc length `≈ 14.5` (use `CHECK_PATH_LENGTH = 16` for safe rounding).
  - Animate a `checkProgress` `Animated.Value(0 → 1)` over `240ms` (`useNativeDriver: false`) and feed `strokeDashoffset={16 * (1 - progress)}` (using either `Animated.createAnimatedComponent(Path)` or the battle-tested `addListener` pattern already proven in `RitualProgressRing.tsx` for 100% Web + iOS determinism).
- **`SparkleBurst` Particle Design (8 Organic Motes):**
  - 4 warm golden 4-point star sparkles (`theme.colors.accentWarm` / `#F2C679`) at `0°, 90°, 180°, 270°` (radius `30–36px`) + 4 tiny sage botanical droplets (`theme.colors.successBloom`) at `45°, 135°, 225°, 315°` (radius `22–28px`).
  - Each mote animates on a single shared `burstProgress` `Animated.Value(0 → 1)` using `interpolate` for `translateX`, `translateY`, `scale` (`0 → 1.15 → 0.3`), and `opacity` (`0 → 1 → 0`), running on `USE_NATIVE_DRIVER`! Using **1 shared `Animated.Value`** for all 8 motes keeps memory and native-driver overhead negligible.
- **Critical Layout Pitfall Guardrail (`HabitCard.tsx:473`):**
  - `cardShell` currently has `overflow: 'hidden'`, which will **clip** `SparkleBurst` particles extending beyond the right/top edges of the check area!
  - **Fix:** Remove `overflow: 'hidden'` from `cardShell` (border-radius clips nicely on background & edit footer with `borderBottomLeftRadius`/`borderBottomRightRadius`), OR render `<SparkleBurst>` inside a sibling `pointerEvents="none"` overlay anchored to the check orb position outside `cardShell`.

---

### 3.3 Staggered Horizon Cascade (`StaggeredEntrance.tsx` + `TodayScreen.tsx`)

Switching between **Morning**, **Afternoon**, and **Evening** should feel like turning an illustrated page in *Fabulous*:

- **Habit Card Cascade:**
  - Wrap each `<HabitCard>` in `<StaggeredEntrance index={index} triggerKey={activePeriod}>`.
  - Starting pose: `opacity: 0`, `translateY: 14`, `scale: 0.985`.
  - Delay: `Math.min(index * 55, 330)` ms.
  - Motion: `Animated.parallel` with `Animated.spring(translateY → 0, springGentle)`, `Animated.spring(scale → 1, springGentle)`, and `Animated.timing(opacity → 1, 280ms, cubic-out)`.
- **Hero Greeting & Summary Microcopy Cross-Fade:**
  - Wrap the greeting block (`displayHero`, subtitle, reminder chip) in `<CrossFadeView transitionKey={activePeriod} offsetY={8} duration={260}>` so copy glides gently as the sky shifts.
- **TimePeriodTabs Micro-Bounce:**
  - When a tab becomes active, its `PeriodMiniIcon` performs a tiny `scale: 0.86 → 1.12 → 1` (`springBloom`) pop while the frosted pill slides across (`springSnappy`).

---

### 3.4 Living Circadian Sky (`CircadianHorizon.tsx`)

Upgrade the existing 3 loops in `CircadianHorizon.tsx` into a multi-layered, living painterly world while keeping total `Animated.Value` count lean (≤ 6 loops per instance, all `USE_NATIVE_DRIVER`):

| Layer / Element | Period(s) | Motion Choreography | Loop Period & Easing |
| :--- | :--- | :--- | :--- |
| **Far Wispy Clouds** | All | Gentle horizontal drift `translateX: -10 → +10` | `22,000 ms` `inOut(sin)` |
| **Near Fuller Clouds (Parallax)** | All | Independent faster drift `translateX: +16 → -16` (counter-phase for parallax depth) | `14,500 ms` `inOut(sin)` |
| **Sun Halo & Filament Rays** | Morning, Afternoon | Soft breathing halo (`opacity: 0.55 ↔ 0.95`, `scale: 0.96 ↔ 1.05`) + delicate 8-ray sunburst rotating continuously (`0deg → 360deg`, `opacity: 0.16`) | Halo `4,600 ms` `inOut(sin)`; Rays `58,000 ms` `linear` |
| **Distant Dawn Birds** | Morning | Subtle soaring glide (`translateX: -8 → +10`, `translateY: 0 → -3 → 0`) | `11,000 ms` `inOut(sin)` |
| **Sunlit River Shimmer** | Afternoon | 3 translucent light glints along the winding river oscillating in 2 staggered phases (`opacity: 0.12 ↔ 0.72`) | `3,400 ms` & `4,600 ms` `inOut(sin)` |
| **Botanical Fern Breeze** | Morning, Afternoon | Foreground left/right reed clusters softly swaying (`rotate: -1.8deg ↔ +2.2deg`, tiny `translateX: ±1.5px`) | `5,400 ms` `inOut(sin)` |
| **Phased Star Clusters** | Evening | Split 4-point twinkling stars into **Cluster A** (`3,000 ms`) & **Cluster B** (`4,300 ms`, shifted phase) so the night sky shimmers organically instead of blinking in unison | `3,000 ms` / `4,300 ms` `inOut(sin)` |
| **Drifting Valley Fireflies** | Evening | 4 warm golden lantern/firefly pairs floating gently (`translateY: 0 → -7 → 0`, `translateX: -3 → +3`, `opacity: 0.28 ↔ 0.96`), brightness boosted by `progress` | `4,800 ms` & `6,200 ms` `inOut(sin)` |
| **Progress-Reactive Celestial Lift** | All | Smoothly animate `orbLift` (`0 → -14px`) via `Animated.spring(progressAnim, springGentle)` whenever daily `progress` changes instead of snapping abruptly | Driven by `progress` prop (`0..1`) |

---

### 3.5 Interactive Living Companion: `BreathingLotusOrb` (`GuidedRitualScreen.tsx`)

Transform Guided Ritual Mode from a static timer into a **Fabulous × Headspace meditative centerpiece**:

- **Visual Composition:**
  - Centered directly behind/inside the `200px` `RitualProgressRing` (sized `228px` so soft translucent outer petals breathe gracefully past the ring edge!).
  - **Layer A (Outer Halo Mist):** Radial circadian glow (`orbHalo`) expanding `scale: 0.88 → 1.12`, `opacity: 0.20 → 0.44`.
  - **Layer B (8 Outer Translucent Lotus Petals):** Soft sage/dawn-tinted petals expanding `scale: 0.82 → 1.06` and gently rotating `0deg → 10deg` on inhale, settling back on exhale.
  - **Layer C (6 Inner Warm Golden Petals):** Slightly lagged organic response (interpolated curve `inputRange: [0, 0.2, 1]` → `outputRange: [0.78, 0.84, 1.02]`) so the flower feels alive rather than rigid.
  - **Layer D (Orbiting Dewdrop Progress Dot):** The luminous leading tip on `RitualProgressRing` gains a subtle soft pulse (`scale: 0.9 ↔ 1.25` on a `2.2s` loop) while actively timing.
- **Parasympathetic 4s Inhale / 6s Exhale Cadence:**
  - Default `inhaleMs = 4000`, `exhaleMs = 6000` (10s full breath cycle — clinically proven to activate calm parasympathetic tone, vs abrupt 4s/4s timer ticks).
  - Expose an `onPhaseChange?: (phase: 'inhale' | 'exhale') => void` callback (or drive both `BreathingLotusOrb` and the text cue from one synchronized breath controller!) so `"Inhale gently..."` and `"Exhale softly..."` cross-dissolve (`opacity: 0.42 ↔ 1.0`, `translateY: 2 ↔ 0`) in **exact lockstep** with the expanding/contracting petals.
  - When `paused === true`, smoothly pause and ease petals to a neutral `0.90` resting scale (`450ms`).
- **Step Transitions & `+1 min` Feedback:**
  - Wrap the step icon, title, and cue in `<CrossFadeView transitionKey={currentHabit.id} offsetY={12} duration={300}>`.
  - Animate the top **dewdrop step progress pills** cleanly on step advance.
  - Tapping `+1 min` spawns a gentle floating `"+1 min added"` golden micro-pill above the timer (`translateY: 6 → -10`, `opacity: 0 → 1 → 0`, `1100ms`).

---

### 3.6 Goal-Gradient Progress Ring Overshoot & Celebration Bloom

- **`RitualProgressRing.tsx` Spring Overshoot:**
  - Add optional `springOnChange?: boolean` prop (default `false` for continuous 1s timer ticks; set `true` on `TodayScreen` Hero Summary ring and `RhythmSheet` horizon rings).
  - When `springOnChange` is `true`, drive `animatedValue` with `Animated.spring(animatedValue, { toValue: targetProgress, ...MOTION.springBloom, useNativeDriver: false })`, clamping rendered arc to `[0, 1]` while allowing a subtle `scale: 1 → 1.05 → 1` micro-pop on the whole ring when `progress` increases — and a celebratory golden `SparkleBurst` when `progress` reaches `1.0`!
- **`BotanicalBloom.tsx` + `AmbientMotes.tsx` on Routine Complete:**
  - Upgrade `BotanicalBloom` entrance to a **3-beat staggered unfurl**:
    1. `0ms`: Warm radial halo swells (`scale: 0.6 → 1.0`, `opacity: 0 → 1`).
    2. `40ms`: Outer 8 sage petals spring open (`scale: 0.52 → 1.0`, `springBloom`).
    3. `130ms`: Inner 8 golden crown petals & luminous seed core bloom (`scale: 0.48 → 1.0`, `springBloom`) with a subtle counter-rotation settle (`-14deg → 0deg`).
  - Place `<AmbientMotes count={10} period={period} />` behind the celebration glass card — 10 warm golden & sage dust motes gently rising (`translateY: +40 → -60`, sinusoidal `translateX: ±12px`, `opacity: 0 → 0.78 → 0`) on staggered `5–9s` loops so the celebration feels truly magical and serene.

---

### 3.7 Smooth Modal/Sheet Spring Transitions

For `SoundscapeSheet.tsx`, `RhythmSheet.tsx`, and `CustomizeRoutineModal.tsx`:
- Keep React Native `<Modal animationType="none" transparent>` (or pair with `animationType="fade"` on the backdrop) and animate the sheet container itself on `visible`:
  - **Mobile (`width < 600`):** Backdrop fades `0 → 1` (`220ms`) while sheet glides up `translateY: 42 → 0` + `opacity: 0 → 1` (`springGentle`).
  - **Desktop (`width >= 600`):** Centered dialog scales softly `scale: 0.94 → 1` + `translateY: 12 → 0` + `opacity: 0 → 1` (`springGentle`).
- Avoid animating unmount delays that risk stale Modal focus traps on Web; instant or fast `160ms` close keeps modal dismissal snappy and accessible.

---

### 3.8 Accessibility & Reduced Motion Guardrails

Every motion primitive **must** respect `useReducedMotion()`:

| Animation Type | Standard Motion | Reduced Motion (`prefers-reduced-motion: reduce` / iOS Reduce Motion) |
| :--- | :--- | :--- |
| **Ambient Loops** (`CircadianHorizon`, `AmbientMotes`, `BotanicalBloom` spin) | Continuous gentle sinusoidal loops | **Paused / static** at serene resting keyframe (`0` drift, static stars & bloom) |
| **Staggered Cascades & Cross-Fades** | Spring `translateY` + `scale` + `55ms` stagger | Simple `140ms` `opacity` fade (`0` translation, `0` stagger) |
| **Check-Off & Button Press** | `SparkleBurst` + 3D lip depression + bounce | Crisp color/opacity transition + subtle checkmark fade (no flying particles or bounce) |
| **Breathing Guide (`BreathingLotusOrb`)** | Expanding/contracting petals (`4s/6s`) | Gentle static lotus with soft opacity tint pulse (`0.25 ↔ 0.45`) + clear text cue |

---

## 4. Concrete Implementation Blueprint for the Next Swarm Wave

### Ownership Split

- **`style-architect` (Foundation & Living Art):**
  1. `src/theme/motion.ts` + export from `src/theme/index.ts`
  2. `src/components/motion/StaggeredEntrance.tsx`
  3. `src/components/motion/SparkleBurst.tsx`
  4. `src/components/motion/AmbientMotes.tsx`
  5. `src/components/motion/CrossFadeView.tsx` + `src/components/motion/index.ts`
  6. `src/components/art/BreathingLotusOrb.tsx` + export from `src/components/art/index.ts`
  7. Upgrade `src/components/art/CircadianHorizon.tsx` & `src/components/art/BotanicalBloom.tsx`
- **`ui-craftsman` (Component Tactility & Screen Wiring):**
  8. Upgrade `src/components/ui/CalmButton.tsx` (Calm Duolingo 3D tactile plinth)
  9. Upgrade `src/components/ui/HabitCard.tsx` (SVG stroke-draw checkmark + `SparkleBurst` + card elevation spring + overflow fix)
  10. Upgrade `src/components/ui/RitualProgressRing.tsx` (`springOnChange` overshoot + glow tip pulse)
  11. Upgrade `src/components/ui/TimePeriodTabs.tsx` (active icon micro-bounce + reduced motion)
  12. Wire cascades, cross-fades, `BreathingLotusOrb`, `AmbientMotes`, and spring sheets into `TodayScreen.tsx`, `GuidedRitualScreen.tsx`, `SoundscapeSheet.tsx`, `RhythmSheet.tsx`, and `CustomizeRoutineModal.tsx`.

---

### File-by-File API & Implementation Contracts

#### 1. `src/theme/motion.ts` *(New — `style-architect`)*
```ts
export interface SpringSpec {
  stiffness: number;
  damping: number;
  mass: number;
}

export const USE_NATIVE_DRIVER: boolean; // Platform.OS !== 'web'

export const MOTION = {
  springs: {
    tactile: { stiffness: 360, damping: 24, mass: 0.85 },
    gentle:  { stiffness: 180, damping: 22, mass: 1.0 },
    bloom:   { stiffness: 220, damping: 14, mass: 0.95 },
    snappy:  { stiffness: 260, damping: 24, mass: 0.9 },
  },
  durations: {
    staggerStep: 55,
    staggerMax: 330,
    checkDraw: 240,
    rippleExpand: 440,
    sparkleFlight: 580,
    periodCrossfade: 280,
    breathInhale: 4000,
    breathExhale: 6000,
    reducedFade: 140,
  },
  easing: {
    calm: Easing.out(Easing.cubic),
    organic: Easing.inOut(Easing.sin),
    decelerate: Easing.out(Easing.quad),
  },
} as const;

export function useReducedMotion(): boolean;
export function triggerHaptic(kind: 'tap' | 'check' | 'celebrate' | 'soft'): void;
```
- **Web `useReducedMotion` detail:** Initialize safely with `Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches`, subscribe to `change` listener on Web and `AccessibilityInfo.addEventListener('reduceMotionChanged', ...)` on Native.

#### 2. `src/components/motion/StaggeredEntrance.tsx` *(New — `style-architect`)*
```ts
export interface StaggeredEntranceProps {
  index?: number;
  staggerMs?: number;       // default 55
  maxDelayMs?: number;      // default 330
  offsetY?: number;         // default 14
  triggerKey?: string | number; // replays entrance when changed (e.g. activePeriod)
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}
```
- Uses `USE_NATIVE_DRIVER` for `opacity`, `translateY`, and `scale` (`0.985 → 1`). Cleans up animations on unmount/re-trigger.

#### 3. `src/components/motion/SparkleBurst.tsx` *(New — `style-architect`)*
```ts
export interface SparkleBurstProps {
  /** Incrementing trigger counter or boolean edge (false -> true fires burst) */
  trigger: number | boolean;
  /** Diameter of burst canvas centered over target (default 84) */
  size?: number;
  /** Primary & secondary botanical particle colors (defaults to theme accentWarm + successBloom) */
  primaryColor?: string;
  secondaryColor?: string;
  style?: StyleProp<ViewStyle>;
}
```
- Renders `pointerEvents="none"` centered overlay with 8 pre-computed polar vectors (`cos(θ)`, `sin(θ)`) driven by 1 `Animated.Value(0 → 1)` (`duration: 580ms`, `USE_NATIVE_DRIVER`). Zero React re-renders during flight!

#### 4. `src/components/motion/AmbientMotes.tsx` *(New — `style-architect`)*
```ts
export interface AmbientMotesProps {
  period?: TimePeriod;
  count?: number;           // default 10 (capped <= 14 for 60fps mobile budget)
  intensity?: number;       // 0..1 opacity multiplier (default 0.85)
  active?: boolean;         // pauses cleanly when modal hidden or reduced motion enabled
  style?: StyleProp<ViewStyle>;
}
```
- Deterministic seed positions (no `Math.random()` inside render so SSR/Web hydration and re-renders never jump). Each mote drifts gently upward and loops smoothly using `opacity` fade-in/fade-out at boundaries (`0 → 0.15 → 0.85 → 1.0`) so loop resets are 100% invisible!

#### 5. `src/components/motion/CrossFadeView.tsx` *(New — `style-architect`)*
```ts
export interface CrossFadeViewProps {
  transitionKey: string | number;
  offsetY?: number;         // default 10
  duration?: number;        // default 280
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}
```

#### 6. `src/components/art/BreathingLotusOrb.tsx` *(New — `style-architect`)*
```ts
export interface BreathingLotusOrbProps {
  size?: number;            // default 228 (frames 200px RitualProgressRing)
  period?: TimePeriod;
  active?: boolean;         // false when paused
  inhaleMs?: number;        // default 4000
  exhaleMs?: number;        // default 6000
  onPhaseChange?: (phase: 'inhale' | 'exhale') => void;
  style?: StyleProp<ViewStyle>;
}
```
- Uses unique `useId()` SVG gradient IDs, 3 `Animated.View` layers (halo mist, 8 outer petals, 6 inner petals) driven by a single `breathProgress` `Animated.Value` (`0 → 1` over `inhaleMs`, `1 → 0` over `exhaleMs`), calling `onPhaseChange` precisely at phase inflections.

#### 7. Upgrades to Existing Components (`style-architect` & `ui-craftsman`)

| File | Exact Motion Upgrade | Key Implementation Guardrail |
| :--- | :--- | :--- |
| **`src/components/art/CircadianHorizon.tsx`** | Add counter-phase near/far parallax clouds, Morning slow-rotating sun rays + gliding birds, Afternoon shimmering river glints + swaying foreground ferns, Evening 2-cluster phased twinkling stars + drifting glowing valley fireflies, and animated `progress` celestial lift. | Respect `useReducedMotion()`. Keep all `Animated.View` transforms on `USE_NATIVE_DRIVER`. Scope all new `<Defs>` IDs with `${period}-${uid}`. |
| **`src/components/art/BotanicalBloom.tsx`** | Upgrade to 3-beat staggered unfurl (halo `0ms` → outer sage petals `40ms` → inner golden crown `130ms` with `-14° → 0°` bloom twist) + respect `useReducedMotion()`. | Preserve existing `BotanicalBloomProps` backwards compatibility. |
| **`src/components/ui/CalmButton.tsx`** | Add Calm Duolingo 3D bottom lip (`3px` circadian-matched darker plinth on `primary`, `2px` border lip on `secondary`/`glass`) using static outer plinth + `Animated.View` top cap translating `0 → 2.5px` (`springTactile`) + `triggerHaptic('tap')`. | Never animate `borderBottomWidth` (causes layout reflow); animate `translateY` + `scale` on the cap layer instead! |
| **`src/components/ui/HabitCard.tsx`** | Add animated SVG checkmark stroke-draw (`240ms`), `<SparkleBurst>` 8-mote celebration over check orb, enhanced dual shimmer ring, gentle card elevation breath (`scale: 1 → 1.014 → 1`, `translateY: 0 → -2 → 0`), and `triggerHaptic('check')`. | Remove clipping trap on `cardShell` (`overflow: 'visible'`) or render `SparkleBurst` outside clipped container so sparkles escape freely. |
| **`src/components/ui/RitualProgressRing.tsx`** | Add `springOnChange?: boolean` prop (`springBloom` overshoot + subtle whole-ring `1.04` pop when progress rises) + gentle pulse on the leading glow dot. | Keep `springOnChange={false}` default so 1s countdown ticks in `GuidedRitualScreen` stay silky linear/cubic without bouncing every second. |
| **`src/components/ui/TimePeriodTabs.tsx`** | Upgrade pill spring to `MOTION.springs.snappy`, add micro-bounce on newly active `PeriodMiniIcon`, and fire `triggerHaptic('soft')` on tab switch. | Respect `useReducedMotion()`. |
| **`src/screens/TodayScreen.tsx`** | Wrap each `HabitCard` in `<StaggeredEntrance index={index} triggerKey={activePeriod}>`, wrap greeting block in `<CrossFadeView transitionKey={activePeriod}>`, set `springOnChange` on summary `RitualProgressRing`, and trigger a subtle golden `SparkleBurst` over the ring when `completedCount === totalCount && totalCount > 0`. | Key `StaggeredEntrance` cleanly so toggling a habit check-off does **not** re-run the list entrance cascade (only `activePeriod` changes re-trigger!). |
| **`src/screens/GuidedRitualScreen.tsx`** | Mount `<BreathingLotusOrb>` behind the `200px` `RitualProgressRing` with `onPhaseChange` driving a smoothly cross-fading `"Inhale gently..."` / `"Exhale softly..."` label; wrap step details in `<CrossFadeView transitionKey={currentHabit.id}>`; add floating `"+1 min added"` pill; add `<AmbientMotes>` behind the Celebration card & `triggerHaptic('celebrate')`. | Pause `BreathingLotusOrb` and `AmbientMotes` whenever `!visible` or `isPaused` so zero background loops run when modal is closed! |
| **`SoundscapeSheet.tsx` / `RhythmSheet.tsx` / `CustomizeRoutineModal.tsx`** | Animate sheet entry with `springGentle` (`translateY: 42 → 0` on mobile; `scale: 0.94 → 1` on desktop `>= 600px`) and tactile press scale (`0.97`) on soundscape cards, chime preview pills, and quick-add inspirations. | Always respect `useReducedMotion()` and ensure `Modal` unmounts cleanly without trapping Web keyboard focus. |

---

## 5. Performance & QA Verification Checklist (iOS + Web)

Before marking the motion wave complete, verify:
1. **Zero Console Warnings / Web Bundler Regressions:** `npx tsc --noEmit` and `npx expo export --platform web` succeed cleanly with zero warnings about `useNativeDriver`, duplicate SVG gradient IDs, or missing worklet globals.
2. **60fps Transform-Only Rule:** Every looping or gesture/press animation mutates only `transform` (`translateX`, `translateY`, `scale`, `rotate`) and `opacity` — never `width`, `height`, `top`, `left`, or `borderWidth` per frame (except `RitualProgressRing` / `CheckGlyph` SVG `strokeDashoffset` which are short finite transitions).
3. **Zero Idle Leak:** Every `Animated.loop` and interval in `CircadianHorizon`, `BreathingLotusOrb`, `BotanicalBloom`, and `AmbientMotes` calls `.stop()` in its `useEffect` cleanup and pauses when modals are closed (`visible === false`).
4. **No Sparkle Clipping:** Tapping the check circle on the top, middle, and bottom `HabitCard` shows all 8 `SparkleBurst` motes radiating cleanly past the check orb without rectangular clipping.
5. **No Cascade Flicker on Check-Off:** Checking off a habit inside Morning does **not** re-trigger `StaggeredEntrance` on the list; switching Morning → Afternoon → Evening smoothly cascades cards every time.
6. **Reduced Motion Pass:** Enabling `prefers-reduced-motion: reduce` in browser DevTools pauses ambient loops, disables sparkles/springs, and falls back to crisp `140ms` fades.
