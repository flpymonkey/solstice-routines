# Solstice — UX, Visual Art Direction & Product Research Specification

> **Product:** Solstice (Expo — iOS & Web)  
> **Core Promise:** Effortless, serene daily rhythms across **Morning**, **Afternoon**, and **Evening** — pairing *Fabulous*-caliber painterly calm with *Duolingo*-inspired tactile delight, stripped of streaks anxiety and visual clutter.  
> **Target Audience:** Builders, creatives, and anyone seeking grounded daily structure without productivity-app stress.

---

## 1. Competitive Synthesis & Design Principles

Solstice intentionally blends proven behavioral mechanics from five category leaders, keeping only what reinforces **serenity, clarity, and gentle momentum**:

| Inspiration | What We Adopt | What We Deliberately Leave Behind |
| :--- | :--- | :--- |
| **Fabulous** | Painterly layered-horizon vector art; circadian color storytelling; frosted translucent glass cards over living landscapes; warm editorial serif microcopy; time-matched ambient soundscapes; single primary action per screen. | Long multi-week locked "journeys", dense coaching text walls, paywall friction before first ritual. |
| **Duolingo** | Immediate multi-sensory reward on every tap (crisp bounce + warm harmonic chime + subtle haptic); unmistakable goal-gradient progress bar/arc; joyful ritual completion celebration; satisfying micro-momentum. | Loud neon confetti, guilt-inducing owl reminders, harsh red streak-loss resets, competitive leaderboards. |
| **Routinery** | One-step-at-a-time timed Guided Ritual Player; frictionless `+1 min` extension, pause, and gentle skip; lightweight end-of-ritual mood check-in. | Clinical stopwatch aesthetic, dense calendar grids, utilitarian dark-gray UI. |
| **Headspace** | Breathing celestial orb animation; generous whitespace (≥35% negative space); soft organic radii; warm, approachable emotional tone. | Deep nested content libraries and subscription catalogs. |
| **Finch & Structured** | Compassionate self-care framing; circadian timeline clarity across Morning / Afternoon / Evening; tiny visual blooms as quiet rewards. | Gamified virtual currency stores or cluttered hourly schedule blocks. |

### Five Non-Negotiable UX Laws for Solstice
1. **One Horizon, One Focus:** Every screen presents a single obvious primary action. Never compete for attention with badges, upsells, or secondary dashboards.
2. **Circadian Calm by Default:** The app automatically wakes in the user's current time-of-day world (`05:00–11:59` Morning, `12:00–17:59` Afternoon, `18:00–04:59` Evening) while letting them glide effortlessly between all three.
3. **Tactile Serenity (The "Calm Duolingo" Principle):** Every tap responds within `16ms` with soft spring physics, an acoustic pentatonic note (never harsh clicks), and delicate iOS haptics.
4. **Zero-Guilt Momentum:** Replace brittle streaks with **Rhythm Days** — a glowing 7-day lantern constellation and cumulative total rituals. Missing a day leaves an unlit lantern with zero penalty, zero red alerts, and a warm welcome back.
5. **15-Second Customization:** Users can add, edit duration, reorder, or remove any Morning, Afternoon, or Evening habit in two taps without ever leaving the Today context.

---

## 2. Exact Circadian Palette Tokens

All foreground/background text pairings below are designed to meet or exceed **WCAG 2.1 AA (≥4.5:1)** for body/muted copy and **AAA (≥7:1)** for primary editorial copy. Evening uses rich twilight indigo rather than harsh `#000000`.

### 2.1 Morning — *Warm Dawn* (`05:00 – 11:59`)
*Mood: First apricot sunlight over terracotta hills, warm parchment, crisp clarity.*

| Token | Value | Usage / Contrast Note |
| :--- | :--- | :--- |
| `skyTop` | `#FDE8D7` | Upper dawn zenith |
| `skyMid` | `#F9CEB0` | Soft peach mid-sky |
| `skyHorizon` | `#F4B38E` | Warm rose-gold horizon glow |
| `orbCore` | `#FFF9EC` | Rising sun disk |
| `orbHalo` | `rgba(255, 224, 178, 0.58)` | Radial sunrise luminescence |
| `cloudFill` | `rgba(255, 250, 245, 0.72)` | Translucent drifting morning clouds |
| `hillFar` | `#E3A48F` | Distant dusty-rose ridge |
| `hillMid` | `#C77F73` | Warm terracotta hillside |
| `hillNear` | `#8C5157` | Grounding plum-earth foreground |
| `botanicalAccent` | `#6F3D44` | Delicate foreground fern/reed silhouettes |
| `bgCanvas` | `#FFF9F3` | Main screen warm ivory background |
| `surfaceCard` | `#FFFFFF` | Habit cards & elevated surfaces |
| `surfaceCardSubtle` | `#FDF2E9` | Secondary pills & inactive tracks |
| `surfaceGlass` | `rgba(255, 249, 243, 0.74)` | Guided mode frosted glass (`blur(20px)`) |
| `borderSubtle` | `rgba(140, 81, 87, 0.12)` | Hairline card/glass stroke |
| `textPrimary` | `#2E1F27` | Deep espresso plum (~14.5:1 on `#FFF9F3`) |
| `textSecondary` | `#664E56` | Warm muted plum (~6.8:1 on `#FFF9F3`) |
| `textMuted` | `#786068` | Metadata & duration tags (~5.1:1 on `#FFF9F3`) |
| `accentPrimary` | `#B94E35` | Terracotta sunrise CTA (`#FFFDFB` text = ~5.5:1) |
| `accentSoft` | `#FCE7DD` | Active chip / icon badge fill |
| `accentGlow` | `rgba(185, 78, 53, 0.22)` | Soft ambient button shadow & active ring |
| `successBloom` | `#3D7A5E` | Completed check orb & botanical bloom (`#FFFFFF` = ~5.0:1) |
| `successSoft` | `#E4F2EB` | Completed row subtle tint |
| `progressTrack` | `rgba(185, 78, 53, 0.15)` | Goal-gradient ring background |
| `progressFill` | `#C96244` | Goal-gradient ring active arc |

### 2.2 Afternoon — *Sunlit Meadow* (`12:00 – 17:59`)
*Mood: Airy cerulean sky, sunlit eucalyptus and sage hills, grounded focus.*

| Token | Value | Usage / Contrast Note |
| :--- | :--- | :--- |
| `skyTop` | `#CFE7F7` | Clear airy afternoon sky |
| `skyMid` | `#E5F2EC` | Sunlit botanical mist |
| `skyHorizon` | `#F8EED8` | Soft warm midday horizon |
| `orbCore` | `#FFFDF0` | High bright sun |
| `orbHalo` | `rgba(255, 238, 186, 0.65)` | Warm sunlit halo |
| `cloudFill` | `rgba(255, 255, 255, 0.80)` | Crisp soft cumulus clouds |
| `hillFar` | `#A2C7B5` | Pale eucalyptus ridge |
| `hillMid` | `#75A38D` | Sunlit sage meadow slope |
| `hillNear` | `#46705E` | Deep botanical pine foreground |
| `botanicalAccent` | `#325546` | Foreground leaf & grass silhouettes |
| `bgCanvas` | `#F5F9F6` | Airy sunlit linen canvas |
| `surfaceCard` | `#FFFFFF` | Habit cards & modals |
| `surfaceCardSubtle` | `#EAF2EC` | Secondary pill & inactive track |
| `surfaceGlass` | `rgba(245, 249, 246, 0.76)` | Guided mode frosted glass (`blur(20px)`) |
| `borderSubtle` | `rgba(46, 85, 68, 0.11)` | Hairline card/glass stroke |
| `textPrimary` | `#1C3129` | Deep forest ink (~14.1:1 on `#F5F9F6`) |
| `textSecondary` | `#476257` | Calm moss (~6.3:1 on `#F5F9F6`) |
| `textMuted` | `#5D776C` | Metadata & duration tags (~4.7:1 on `#F5F9F6`) |
| `accentPrimary` | `#2E6E56` | Botanical emerald CTA (`#FFFFFF` text = ~5.9:1) |
| `accentSoft` | `#E0F0E9` | Active chip / icon badge fill |
| `accentGlow` | `rgba(46, 110, 86, 0.20)` | Soft ambient button shadow |
| `successBloom` | `#2E6E56` | Completed check orb |
| `successSoft` | `#E2F2EA` | Completed row subtle tint |
| `accentWarm` | `#D4943A` | Sunlit ochre highlight for celebration blooms |
| `progressTrack` | `rgba(46, 110, 86, 0.14)` | Goal-gradient ring background |
| `progressFill` | `#347A60` | Goal-gradient ring active arc |

### 2.3 Evening — *Velvet Twilight* (`18:00 – 04:59`)
*Mood: Deep indigo dusk, pearl moonlight, warm golden lanterns, nervous-system decompression.*

| Token | Value | Usage / Contrast Note |
| :--- | :--- | :--- |
| `skyTop` | `#12172E` | Midnight twilight zenith |
| `skyMid` | `#23294D` | Deep sapphire dusk |
| `skyHorizon` | `#483C69` | Velvet plum-lavender horizon |
| `orbCore` | `#FAF3DF` | Warm pearl crescent moon |
| `orbHalo` | `rgba(232, 217, 178, 0.26)` | Soft moonlight aura |
| `cloudFill` | `rgba(182, 174, 219, 0.18)` | Ethereal twilight cloud wisps |
| `starFill` | `rgba(250, 243, 223, 0.75)` | 6–8 softly twinkling dusk stars |
| `hillFar` | `#363259` | Dusk violet ridge |
| `hillMid` | `#252344` | Deep twilight slope |
| `hillNear` | `#16162E` | Velvet indigo foreground |
| `botanicalAccent` | `#0F1024` | Night silhouette branches & reeds |
| `bgCanvas` | `#131629` | Serene deep indigo canvas |
| `surfaceCard` | `#1D213B` | Habit cards |
| `surfaceCardSubtle` | `#262B4A` | Secondary pills & inactive tracks |
| `surfaceGlass` | `rgba(26, 30, 54, 0.70)` | Guided mode frosted glass (`blur(24px)`) |
| `borderSubtle` | `rgba(235, 228, 250, 0.12)` | Subtle moonlight rim stroke |
| `textPrimary` | `#F5F1E8` | Warm moonlight ivory (~14.2:1 on `#131629`) |
| `textSecondary` | `#B9B5CE` | Soft lavender-gray (~7.5:1 on `#1D213B`) |
| `textMuted` | `#948FAA` | Metadata & duration tags (~5.0:1 on `#1D213B`) |
| `accentPrimary` | `#E4B974` | Warm lantern gold CTA (`#1A1626` text = ~10.4:1) |
| `accentSoft` | `rgba(228, 185, 116, 0.16)` | Active chip / icon badge fill |
| `accentGlow` | `rgba(228, 185, 116, 0.26)` | Lantern luminescence shadow |
| `successBloom` | `#8CC5A8` | Moonlit sage check orb (`#13221B` check = ~9.2:1) |
| `successSoft` | `rgba(140, 197, 168, 0.14)` | Completed row subtle tint |
| `progressTrack` | `rgba(228, 185, 116, 0.16)` | Goal-gradient ring background |
| `progressFill` | `#E4B974` | Goal-gradient ring active arc |

---

## 3. Typography, Spacing & Surface System

### 3.1 Font Pairing
- **Editorial Serif (Headers, Ritual Titles, Celebrations):** `Fraunces` (via `@expo-google-fonts/fraunces`, weights `500 Medium` & `600 SemiBold`, italic accents for poetic moments). Fallback: `Georgia`, `New York`, `serif`.
- **Humanist Sans (UI, Habit Rows, Controls, Timers):** `Plus Jakarta Sans` (via `@expo-google-fonts/plus-jakarta-sans`, weights `400`, `500`, `600`, `700`). Fallback: `SF Pro Text`, `system-ui`, `sans-serif`.
- **Numeric Rule:** All countdown timers and duration pills MUST apply `fontVariant: ['tabular-nums']` so digits never jitter horizontally while counting down.

### 3.2 Typographic Scale

| Role | Family | Size / Line-Height | Weight | Tracking | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `displayHero` | Fraunces | `32px / 38px` | 600 | `-0.4px` | Horizon greeting, Celebration headline |
| `displayTimer` | Plus Jakarta Sans | `46px / 52px` | 500 | `-1.0px` | Guided Ritual countdown (`tabular-nums`) |
| `titleLarge` | Fraunces | `24px / 30px` | 600 | `-0.2px` | Active step title in Guided Mode, Sheet headers |
| `titleMedium` | Fraunces | `20px / 26px` | 500 | `-0.1px` | Routine hero card title ("Morning Sanctuary") |
| `bodyStrong` | Plus Jakarta Sans | `16px / 22px` | 600 | `0px` | Habit step title, Primary CTA button label |
| `bodyRegular` | Plus Jakarta Sans | `15px / 22px` | 400 | `0px` | Calm intention cues, reflection prompts |
| `labelMedium` | Plus Jakarta Sans | `13px / 18px` | 600 | `+0.2px` | Segmented switcher tabs, secondary pills |
| `caption` | Plus Jakarta Sans | `12px / 16px` | 500 | `+0.3px` | Duration tags (`3 min`), Rhythm day labels |

### 3.3 Spatial Rhythm, Radii & Cross-Platform Layout
- **Spacing Grid (`4pt` base):** `xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `2xl: 32`, `3xl: 44`.
- **Screen Horizontal Padding:** `20px` on mobile (`< 640px`), `24px` inside cards/modals.
- **Corner Radii:**
  - Hero / Glass Focus Card: `28px`
  - Habit Step Card & Bottom Sheets: `22px`
  - Primary / Secondary Buttons & Switcher Pills: `999px` (full capsule)
  - Icon Badges: `14px` squircle
- **Touch Targets:** Minimum `48×48px` hit area on every interactive control (checkbox orb, `+1 min`, skip, reorder arrows, close `×`) via `hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}`.
- **Shadows (Soft Ambient, Never Muddy Black):**
  - Cards (Light themes): `0 8px 24px rgba(46, 31, 39, 0.06)` (Morning) / `rgba(28, 49, 41, 0.06)` (Afternoon).
  - Cards (Evening): `0 1px 0 rgba(255, 255, 255, 0.05) inset`, `0 12px 28px rgba(7, 9, 20, 0.35)`.
- **Web Responsive Framing:** On viewports `>= 720px`, render a full-bleed subtle circadian sky gradient backdrop behind a centered, calm app canvas (`maxWidth: 460px`, `minHeight: 100vh`, subtle vertical border & ambient glow) so desktop Web feels like an intentional serene sanctuary rather than a stretched dashboard.

---

## 4. Painterly Horizon Illustration Spec (`react-native-svg`)

To deliver a *Fabulous*-inspired editorial aesthetic with crisp performance on both iOS and Web (and zero raster blur), the **Circadian Horizon** is rendered as a 7-layer vector scene with smooth animated transitions between Morning, Afternoon, and Evening:

1. **Layer 0 — Sky Gradient:** Full-bleed SVG `<LinearGradient>` (`skyTop` → `skyMid` → `skyHorizon`).
2. **Layer 1 — Celestial Orb & Atmosphere:**
   - *Morning:* Large warm rising sun tucked partially behind the far-left horizon (`cx="26%" cy="58%"`) with soft concentric radial glow (`orbHalo`).
   - *Afternoon:* High bright sun (`cx="74%" cy="28%"`) with warm golden aura.
   - *Evening:* Sculpted crescent moon (`cx="76%" cy="30%"`) + 7 subtle twinkling stars (`opacity` breathing between `0.3` and `0.85` on staggered 4–7s loops).
3. **Layer 2 — Drifting Clouds:** 2–3 layered pill/bezier cloud clusters in `cloudFill` gliding horizontally on slow 28s–42s continuous ease-in-out sway (`±14px`).
4. **Layer 3 — Far Ridge (`hillFar`):** Gentle sinusoidal cubic Bézier mountain contour across the mid-lower third.
5. **Layer 4 — Mid Rolling Hills (`hillMid`):** Overlapping opposing curve creating depth parallax.
6. **Layer 5 — Foreground Slope (`hillNear`) & Botanical Motifs:** Soft foreground hill framing the bottom edge with 2–3 delicate curved botanical stems/leaves (`botanicalAccent`) gently swaying (`±2°` rotation over 6s).
7. **Layer 6 — Progress-Responsive Luminance (Subtle Alive Touch):** As the user completes habits in the active routine (`0% → 100%`), the celestial orb subtly rises `12px` higher and increases halo opacity by `+15%`, rewarding progress organically inside the artwork itself.

---

## 5. Information Architecture & Screen Choreography

Solstice intentionally avoids a cluttered 5-tab navigation bar. The entire app revolves around **1 Primary Horizon Screen** and **3 Focused Contextual Surfaces**:

```
┌──────────────────────────────────────────────┐
│           TODAY HORIZON SCREEN               │
│  [Circadian Art + Greeting + Sound + Rhythm] │
│  [ Morning  |  Afternoon  |  Evening ]       │
│  [ Routine Hero Card + Progress Arc + CTA ]  │
│  [ Breathable Habit Cards + Quick Check ]    │
│  [ + Customize Routine ]                     │
└───────┬──────────────────┬───────────────────┘
        │                  │
        ▼                  ├──► CUSTOMIZE ROUTINE SHEET
  GUIDED RITUAL            │    (Reorder, Edit, Duration,
   FOCUS MODE              │     Curated Library, Custom Add)
  (Full-screen living art  │
   + Frosted Glass Player  ├──► AMBIENT SOUNDSCAPE SHEET
   + Breathing Timer Ring  │    (Time-matched Audio + Volume)
   + Celebration Bloom     │
   + 1-Tap Mood Check-in)  └──► GENTLE RHYTHM SHEET
                                (7-Day Lantern Constellation,
                                 Rhythm Days, Mindful Minutes)
```

### 5.1 Screen 1: Today Horizon (Home)
- **Top Floating Utility Row (transparent over sky):**
  - Left: Subtle date pill (`Tuesday · Dec 29`) in high-contrast translucent chip.
  - Right: Two calm circular frosted pills (`40×40px`):
    1. **Ambient Sound Pill:** Subtle wave icon; animates gently when audio is active.
    2. **Rhythm Lantern Pill:** Displays `✦ 5` (current Rhythm Days) — opens the Gentle Rhythm Sheet.
- **Horizon Greeting Block (over sky/hills):**
  - Editorial serif greeting (`displayHero`): *"Your morning begins softly."*
  - Subtle 1-line subtitle: *"4 gentle steps · 12 min"*.
- **Circadian Switcher (Floating Capsule overlapping horizon-to-canvas seam):**
  - Three equal segments: `Morning` (sun-horizon icon) · `Afternoon` (sun icon) · `Evening` (crescent icon).
  - Sliding pill indicator (`spring: damping 20, stiffness 220`).
  - Switching smoothly cross-fades the theme palette, horizon illustration, and active habit list over `450ms`.
- **Hero Progress & Primary CTA Card:**
  - Compact horizontal layout inside a warm elevated card:
    - Left: **Goal-Gradient Celestial Ring** (`56×56px`) showing completed fraction (`2/4`) with smooth animated stroke dashoffset.
    - Middle: Routine name (*Morning Sanctuary*) + dynamic status (*"2 steps left · ~6 min"* or *"Complete · Beautifully paced"*).
    - Bottom/Full-width inside card: **Single Primary CTA** (`Begin Morning Ritual` / `Continue Ritual` / `Replay Gently`).
- **Habit Step Stack:**
  - Clean rounded cards (`surfaceCard`, `padding: 14px 16px`, `gap: 10px`).
  - Layout: Soft tinted icon squircle (`40×40px`) → Habit Title + subtle `3 min` & short intention snippet → Tactile circular check orb (`28×28px`, `48×48px` hit target) on the right.
  - Tapping the orb toggles completion immediately with Duolingo-grade crisp delight (spring pop + chime + ring advance). Tapping the card body jumps directly to that step in Guided Mode (or quick-opens edit when in customize mode).
- **Footer Affordance:**
  - Centered soft ghost pill below the list: `✎ Customize Morning` — zero visual clutter, always 1 tap away.

### 5.2 Surface 2: Guided Ritual Focus Mode (Full-Screen Translucent Overlay)
- **Transition In:** Smooth `400ms` cross-fade + gentle scale-up (`0.96 → 1.0`). The Today Horizon expands seamlessly to fill 100% of the viewport behind a luminous frosted glass workspace.
- **Top Minimal Bar:**
  - Left: Frosted `×` Exit button (saves completed steps gracefully, never loses progress).
  - Center: **Goal-Gradient Dewdrop Step Bar** — pill segments representing each habit; active step softly pulses; completed steps glow with `progressFill`.
  - Right: Audio quick-toggle pill (mute/unmute ambient soundscape).
- **Center Frosted Glass Focus Card (`surfaceGlass`, `borderRadius: 28`, `border: 1px borderSubtle`):**
  - Step badge (`Step 2 of 4 · Morning`).
  - **Breathing Celestial Timer Ring (`210×210px`):**
    - Outer subtle track (`progressTrack`), smooth sweeping progress arc (`progressFill`) with glowing leading dot.
    - Inner translucent breathing halo gently oscillating (`scale 0.88 ↔ 1.04`, 4s inhale / 4s exhale) to anchor the user's nervous system.
    - Center: Step icon + large `tabular-nums` countdown (`02:45`) + subtle `"Remaining"` caption.
  - Editorial Serif Step Title (`Drink a full glass of water`).
  - Warm 1-line intention cue (`Feel the cool clarity wake your body slowly.`).
- **Bottom Tactile Action Dock:**
  - Secondary row (3 airy translucent pills): `Pause / Resume` · `+1 min` · `Skip gently`.
  - Primary CTA capsule: `Done — Next Step` (or `Finish Ritual` on final step).
- **Zero-Timer-Anxiety Behavior:** When countdown reaches `00:00`, play a single soft Tibetan bowl / harp harmonic chime, gently pulse the ring, display `"Ready whenever you are"`, and let the user tap `Next Step` (or optionally auto-advance after a calm 3s breathing beat if user enables auto-advance). Never sound an alarm buzzer!
- **End-of-Ritual Celebration & 1-Tap Mood Check-in:**
  - Glass card softens into a **Golden Botanical Bloom**: 8 layered translucent petals unfurl radially (`750ms` spring) with 12 slow-rising warm firefly motes (`1.8s` float).
  - Soft 4-note ascending pentatonic harp arpeggio plays.
  - Headline in Fraunces serif: *"Your morning is set in light."*
  - Rhythm Lantern softly illuminates (`✦ Day 6 · Morning complete`).
  - Optional 1-tap mood pills: `Grounded` · `Clear` · `Soft` · `Energized` (tapping highlights gently and stores today's reflection).
  - Primary button: `Return to Today`.

### 5.3 Surface 3: Customize Routine Drawer / Modal
- Opens smoothly over Today (`90%` height rounded sheet on mobile, `480px` centered glass modal on desktop).
- **Top Segmented Tabs:** `Morning` · `Afternoon` · `Evening` (allows seamless editing of all three routines in one sitting).
- **Active Habit List:**
  - Each row shows: Icon badge, Title, Duration pill (`3 min` — tappable to cycle or pick `1, 2, 3, 5, 10, 15, 20 min`), Reorder `↑ / ↓` buttons (accessible across touch & mouse), Edit icon, and subtle Remove `×` (triggers a calm undo toast: `"Removed 'Journal 3 lines' · Undo"`).
- **Inline Edit / Create Composer:**
  - Habit Name input, Calm Intention Cue (optional 1-liner), Duration selector pills (`1m` `2m` `3m` `5m` `10m` `15m` `20m`), Curated Icon Grid (16 serene botanical/wellness icons: water drop, sun, breath/wind, journal, cup/tea, stretch, walk, book, lotus, candle, moon, sparkle, heart, leaf, music, feather).
- **Curated Inspiration Shelf ("Add a gentle habit"):**
  - Horizontal category filter chips (`All`, `Body`, `Mind`, `Nourish`, `Unwind`) + 1-tap `+ Add` cards so users build a deeply personal routine in seconds.

### 5.4 Surface 4: Ambient Soundscape & Gentle Rhythm Sheets
Keeping these as two ultra-clean, single-purpose bottom sheets prevents settings clutter:
- **Ambient Soundscape Sheet:**
  - Curated procedural soundscape cards (synthesized cleanly via Web Audio API on Web and gentle looping audio/WebView synth on iOS so it works offline with zero broken links):
    1. *Dawn Chorus & Warm Pad* (Morning default)
    2. *Sunlit Breeze & Soft Rain* (Afternoon default)
    3. *Velvet Night & Distant Crickets* (Evening default)
    4. *Warm Pink Noise* (Deep focus)
    5. *Pure Silence*
  - Tactile volume slider + `"Match sound to time of day"` & `"Play during Guided Ritual"` toggles.
- **Gentle Rhythm Sheet:**
  - **7-Day Lantern Constellation:** Mon–Sun columns, each displaying 3 delicate vertical dots/orbs (Morning dawn dot, Afternoon sage dot, Evening lantern gold dot) that light up softly when completed.
  - **Stat Trio (Zero Pressure):** `Rhythm Days` (total days with ≥1 step completed in the last 30 days or gentle streak), `Rituals Completed`, `Mindful Minutes`.
  - **Compassionate Philosophy Note:** *"Consistency blooms from kindness, never pressure. Pause whenever you need — your rhythm is always here."*

---

## 6. Micro-Interaction & Sound Choreography Matrix

Every auditory cue uses **warm, low-pass filtered acoustic timbres** (felt piano, harp pluck, wooden marimba, soft singing bowl) tuned to a **C Major / D Major Pentatonic scale** (`C4, D4, E4, G4, A4, C5, D5, E5`) so consecutive taps always sound musically harmonious. Target loudness: `-18 LUFS` (soothing, never startling).

| User Action | Visual Motion Spec | Sound Cue (Pentatonic / Acoustic) | Haptic (`expo-haptics`, iOS) |
| :--- | :--- | :--- | :--- |
| **Switch Morning / Afternoon / Evening** | Sliding pill (`spring: d:20, st:220`); sky/hills/palette cross-fade (`450ms ease-in-out`); celestial orb arcs into new position (`550ms`). | Soft airy breath-chime: single warm muted harp pluck (`C4` Morning, `E4` Afternoon, `A3` Evening, `decay: 450ms`). | `selectionAsync()` |
| **Quick-Check Habit on Today** | Check orb scales `1 → 0.85 → 1.18 → 1.0` (`spring: d:12, st:300`); radial ripple ring expands & fades (`380ms`); card tint warms; Hero Progress Ring smoothly sweeps forward (`420ms`). | Crisp wooden marimba / kalimba two-note rise (`G4 → C5`, `45ms` apart, gentle warm decay). Pitch rises gently by one scale step with each consecutive habit checked! | `impactAsync(Light)` |
| **Uncheck Habit** | Check orb softly shrinks back to outline (`220ms ease-out`); Hero Ring glides backward. | Single low soft muted wood tap (`D4`, low volume `-24dB`). | `selectionAsync()` |
| **Tap "Begin Ritual"** | Horizon smoothly expands to full-bleed (`400ms`); Frosted Glass Focus Card rises `18px` and fades in (`380ms cubic-bezier(0.22, 1, 0.36, 1)`). | Soft warm harmonic swell (`C4 + G4` fifth, `600ms` soft attack/decay). | `impactAsync(Medium)` |
| **Guided Timer Breathing Loop** | Inner halo breathes continuously (`scale 0.88 ↔ 1.04`, `opacity 0.22 ↔ 0.44`, 8s seamless sinusoidal cycle). | Ambient soundscape continues smoothly underneath (`-22 LUFS`). | None |
| **Tap `+1 min` Extension** | Countdown number gently pops (`scale 1 → 1.08 → 1`, `220ms`); floating `"+1m"` toast drifts upward & fades. | Single soft water-droplet harmonic (`E5`, soft low-pass). | `selectionAsync()` |
| **Timer Reaches `00:00`** | Timer ring pulses gently twice (`scale 1 → 1.03 → 1`); CTA subtly shimmers with `accentGlow`. | Warm Tibetan singing bowl / felt bell (`G4`, `1.8s` natural decay — never an alarm!). | `notificationAsync(Success)` |
| **Complete Step in Guided Mode** | Dewdrop bead fills with soft bloom (`350ms`); current step cross-fades left (`260ms`) while next step glides in softly from right (`340ms`). | Uplifting 2-note harp chime (`E4 → A4` or `G4 → C5`, ascending subtly as user nears the end of the ritual). | `impactAsync(Light)` |
| **Skip Step Gently** | Current step fades downward gently (`240ms`), next step fades in cleanly. Zero negative shake or red flash. | Ultra-soft brushed air / low felt note (`D4`, `-24dB`). | `selectionAsync()` |
| **Final Ritual Completion** | **Signature Golden Botanical Bloom:** 8 translucent petals unfurl (`750ms spring`), 12 golden firefly motes drift upward (`1800ms`), Rhythm Lantern lights with warm halo. | Serene 4-note ascending pentatonic harp arpeggio (`C4 → E4 → G4 → C5 → E5`, `110ms` stagger, `2.2s` shimmering decay). | `notificationAsync(Success)` |
| **Tap Mood Reflection Pill** | Pill fills with `accentSoft`, subtle scale bounce (`1 → 1.06 → 1`), warm confirmation whisper fades in (`"Noted with care."`). | Single warm felt-piano note (`A4`, `500ms`). | `selectionAsync()` |
| **Reorder / Add Habit in Customize** | Row shifts smoothly (`LayoutAnimation` / Reanimated spring `d:22, st:240`); newly added row softly highlights for `600ms`. | Soft wooden click-tick (`G4` short pluck, `90ms`). | `impactAsync(Light)` |

---

## 7. Copywriting Voice Guide & Default Seeded Routines

### 7.1 Editorial Voice Pillars
- **Warm & Human:** Speak like a thoughtful friend handing you tea, never a corporate productivity coach.
- **Sensory & Grounded:** Reference light, breath, stillness, warmth, and pace.
- **Brief:** Headings ≤ 6 words; habit intention cues ≤ 10 words.

| Say This (Solstice Voice) | Avoid This (Stressful / Generic) |
| :--- | :--- |
| *"Your morning begins softly."* | *"Crush your morning goals!"* |
| *"Take a quiet breath."* | *"Complete meditation task."* |
| *"Skip gently"* | *"Abandon / Fail step"* |
| *"Your rhythm waits softly — ready whenever you are."* | *"Oh no! You lost your 5-day streak!"* |
| *"3 gentle steps · 8 min"* | *"3 pending tasks remaining"* |
| *"Your evening is settled in stillness."* | *"100% Daily Target Achieved!"* |

### 7.2 Rotating Greeting Copy Bank
- **Morning:**
  1. *"Your morning begins softly."*
  2. *"First light, unhurried pace."*
  3. *"A gentle start shapes the day."*
  4. *"Breathe in the quiet morning."*
- **Afternoon:**
  1. *"Pause in the warm midday light."*
  2. *"A quiet reset for your afternoon."*
  3. *"Step away, breathe, return clear."*
  4. *"Soften your shoulders. Re-center."*
- **Evening:**
  1. *"Let the day soften into dusk."*
  2. *"Unwind slowly beneath twilight."*
  3. *"Set down what today carried."*
  4. *"A quiet harbor before sleep."*

### 7.3 Ritual Completion & Empty-State Microcopy
- **Completions:**
  - *Morning:* `"Your morning is set in light."` / Sub: `"Carry this calm forward into your day."`
  - *Afternoon:* `"Clarity restored."` / Sub: `"You gave yourself a breath in the middle of it all."`
  - *Evening:* `"Rest comes gently tonight."` / Sub: `"Everything left can wait until tomorrow's light."`
- **Empty Routine State (if user removes all habits):**
  - Title: `"An open horizon."`
  - Body: `"Add one tiny step — even a single quiet minute builds a rhythm."`
  - CTA: `"Add your first habit"`
- **Returning After Missed Days (Gentle Rhythm Sheet):**
  - `"Welcome back. A calm rhythm bends like water — pick up right here with one small breath."`

### 7.4 Default First-Launch Routines (Curated for Immediate Magic)
Ship these thoughtful defaults so a brand-new user experiences Solstice's soul within 5 seconds:

1. **Morning Sanctuary (4 steps · 12 min)**
   - `Hydrate slowly` · `2 min` · Icon: `droplet` · Cue: *"Drink a cool glass of water and feel yourself wake."*
   - `Open light & stretch` · `3 min` · Icon: `sun` · Cue: *"Step near a window and lengthen your spine gently."*
   - `Quiet breath` · `4 min` · Icon: `wind` · Cue: *"Inhale for four, exhale softly — nowhere else to be."*
   - `Set one clear intention` · `3 min` · Icon: `feather` · Cue: *"Choose the one thing that would make today feel meaningful."*

2. **Afternoon Reset (3 steps · 8 min)**
   - `Step away from screens` · `2 min` · Icon: `eye` / `leaf` · Cue: *"Look toward the farthest horizon and soften your gaze."*
   - `Tea or fresh water` · `3 min` · Icon: `coffee` / `cup` · Cue: *"Pause to nourish yourself without rushing."*
   - `Unclench & breathe` · `3 min` · Icon: `sparkles` / `wind` · Cue: *"Drop your shoulders, unclench your jaw, reset your focus."*

3. **Evening Unwind (4 steps · 15 min)**
   - `Dim the lights & tidy` · `3 min` · Icon: `lamp` / `moon` · Cue: *"Clear one small surface to gift tomorrow a peaceful start."*
   - `Put screens to rest` · `2 min` · Icon: `moon` · Cue: *"Let the outside world quiet down for the night."*
   - `Three quiet gratitudes` · `5 min` · Icon: `book` / `heart` · Cue: *"Notice three small moments of warmth from today."*
   - `Slow reading or stillness` · `5 min` · Icon: `feather` / `book-open` · Cue: *"Let your thoughts drift gently toward rest."*

---

## 8. Wave 2 Optimization Backlog (Post-v1 Signature Craft)

Once v1 ships cleanly with rock-solid Morning/Afternoon/Evening customization, Guided Focus Mode, Circadian Horizons, Tactile Micro-Interactions, and Ambient Soundscapes, prioritize these high-leverage craft upgrades:

### Priority P0 — Signature Delight & Living Art
1. **Dynamic Progress-Driven Horizon Art:** Tie the SVG horizon directly to live routine completion — in Morning, each completed habit raises the sun higher and warms the clouds; in Afternoon, dappled sunlight rays gently appear; in Evening, warm golden fireflies and hillside lanterns illuminate one by one.
2. **Multi-Layer Ambient Sound Mixer:** Upgrade from single presets to a 3-channel tactile mixer (e.g., *Rain + Felt Piano Drone + Soft Wind*) with independent organic sliders and smooth 2-second crossfades when switching times of day.
3. **Interactive Botanical Bloom Archive:** Every completed ritual plants a subtle stylized wildflower or lights a star on a serene personal "Solstice Horizon" mural users can revisit in the Rhythm Sheet.

### Priority P1 — Effortless Personalization & Flow
4. **Custom Breathing Cadence Overlay:** For habits tagged with `breath` or `meditate`, allow toggling between `4-4 Coherent`, `4-7-8 Unwind`, and `4-4-4-4 Box` breathing cues inside the Guided Timer orb.
5. **Tactile Drag-and-Drop Reordering:** Upgrade reorder controls in the Customize Sheet with Reanimated gesture drag-and-drop (subtle elevation lift + light haptic detent per slot) while preserving accessible `↑ / ↓` buttons.
6. **Gentle Local Reminders (iOS):** Optional time-of-day invitations using Solstice's warm voice (*"First light is here whenever you're ready for 12 quiet minutes."*) with automatic quiet-hour respect.

### Priority P2 — Platform Ecosystem & Depth
7. **iOS Home & Lock Screen Widgets:** Display the live Circadian Horizon art, current routine progress arc, and 1-tap launch straight into Guided Ritual Focus Mode.
8. **Apple Health Mindful Minutes Sync:** Automatically log completed breath/stillness steps to HealthKit (opt-in).
9. **Weekly Rhythm Postcard:** Generate a minimalist illustrated weekly reflection card users can save or share privately.
