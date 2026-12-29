# Solstice — Wave 2 Comparative UX & Delight Critique

> **Scope:** Code-grounded audit of `TodayScreen.tsx`, `GuidedRitualScreen.tsx`, `CustomizeRoutineModal.tsx`, `SoundscapeSheet.tsx`, `RhythmSheet.tsx`, and `qa-report-round-1.md`.  
> **Benchmark Leaders:** **Fabulous** (editorial calm & living art), **Duolingo** (tactile feedback & goal-gradient delight without stress), **Routinery** (effortless timed step flow), **Headspace** (uncluttered breath pacing & warmth).  
> **Target Implementer:** `ui-craftsman` (Wave 2B) — surgical, low-clutter upgrades with zero feature bloat.

---

## 1. Benchmark Scorecard (Current v1 vs. Best-in-Class)

| Dimension | Benchmark | Current Solstice v1 State | Highest-Leverage Gap |
| :--- | :--- | :--- | :--- |
| **Atmospheric Presence** | *Fabulous* | Crisp 7-layer SVG horizon on mobile (`390px`), strong circadian tokens. | On `1280×800` desktop, `CircadianHorizon` is trapped inside a `480px` bordered strip over a flat gradient (`TodayScreen.tsx:656–680`). |
| **Breath & Ritual Flow** | *Headspace × Routinery* | Clean frosted card, 200px timer ring, `+1 min`, pause, skip, and Botanical Bloom. | `isInhale` flips abruptly every 4s without fade; steps swap instantly with no cross-fade; no `"Up next"` preview; period completion isn't saved if user closes celebration via `×`. |
| **Customization Friction** | *Routinery × Structured* | Rich editing (reorder, templates, icons, undo toast). | `"ROUTINE DETAILS"` (4 form blocks) sits *above* `"YOUR STEPS"`, forcing scroll on mobile; Quick-Add / reorder / undo lack tactile sound & press feedback; subtitle input is single-line. |
| **Sheet Ergonomics** | *Headspace × Fabulous* | Focused Soundscape & Rhythm sheets with 7-day Lantern Constellation. | Bottom chips/cards clip near sticky `Done`/`Close` footers (no hairline divider, tight `16px` scroll padding); mobile drag handle appears on desktop; system `<Switch>` & identical `WaveIcon` dilute craft. |
| **Emotional Microcopy & Feedback** | *Fabulous × Duolingo* | Calm tone, zero broken-streak guilt, warm SFX palette exists. | Generic greetings (`"Good morning"`) & clinical completion title (`"Morning ritual complete"`); acoustic cues missing on Customize quick-add, reorder, undo, and Rhythm horizon jump. |

---

## 2. Top 5 Surgical UX Upgrades for Wave 2B (`ui-craftsman`)

### Upgrade 1 — Full-Bleed Circadian Desktop Sanctuary & Today Goal-Gradient Polish
**File:** `src/screens/TodayScreen.tsx`  
**Inspired by:** *Fabulous* (immersive world) + *Duolingo* (effortless goal-gradient clarity)

- **What to change:**
  1. **Full-Bleed Desktop Backdrop (`lines 656–680`):** Replace the flat `LinearGradient` behind `webSanctuaryOuter` with a full-bleed `CircadianHorizon` (`variant="backdrop"`, `progress={periodProgress}`) spanning 100% of the `1280×800` viewport, softened by a subtle translucent scrim (`rgba` tinted to `bgCanvas` at `0.18–0.24`) so the centered `480px` sanctuary column floats organically inside the living sky rather than sitting in a phone box. Soften column side borders and add gentle top/bottom breathing room on desktop (`marginVertical: 16`, `borderRadius: 28`) or seamless full-height glass framing.
  2. **3-Horizon Daily Rhythm Strip:** Integrate the delicate `DailyRhythmBar` (Morning · Afternoon · Evening day-arc progress indicator from `style-architect`) cleanly inside the Hero Summary Card or directly above `TimePeriodTabs` so users see their whole circadian day at a glance without opening a modal.
  3. **Poetic Greetings & Period-Aware CTA (`lines 32–36, 163–168`):**
     - Replace flat `"Good morning"` / `"Good afternoon"` / `"Good evening"` with warm editorial lines:
       - Morning: `"Your morning begins softly"`
       - Afternoon: `"A quiet midday reset"`
       - Evening: `"Let the day soften"`
     - Make primary CTA period-aware: `"Begin Morning Ritual"` / `"Continue Morning"` / `"Replay Gently"`.

---

### Upgrade 2 — Guided Ritual Breath Pacing, Smooth Step Cross-Fades & Guaranteed Celebration Save
**File:** `src/screens/GuidedRitualScreen.tsx`  
**Inspired by:** *Headspace* (living breath cue) + *Routinery* (zero-anxiety transitions) + *Duolingo* (joyful completion)

- **What to change:**
  1. **Smooth Breath-Phase & Step Cross-Fades (`lines 169–215, 546–632`):**
     - Animate the `"Inhale gently..."` / `"Exhale softly..."` cue with a soft `Animated.timing` opacity wave (`0.45 ↔ 1.0`) synchronized to the 4s breath phase so it feels meditative instead of blinking.
     - Animate step transitions inside the glass focus card (`opacity 0 → 1` + `translateY 10 → 0` over `280ms` on `stepIndex` change) so moving to the next habit glides calmly like turning a page.
     - Add a fleeting floating `"+1 min added"` micro-pill above the timer (`1100ms` fade-up) when tapping `+1 min` (`handleAddMinute`) for crisp *Duolingo*-style confirmation.
  2. **Whisper `"Up next"` Preview (`line 711`):** When `!isLastStep`, show a single low-contrast caption line below the secondary dock (`Up next · ${habits[stepIndex + 1].title} (${habits[stepIndex + 1].durationMinutes}m)`) — *Routinery*'s best cognitive-calm pattern.
  3. **Celebration Craft & Persistence Safety (`lines 34–44, 267–292`):**
     - Upgrade headlines to editorial warmth: `"Your morning is set in light"`, `"Clarity gently restored"`, `"Rest comes softly tonight"`.
     - Persist period completion as soon as celebration triggers (not solely on `"Return to Today"`), and update `selectedMood`/`reflection` when returning or tapping `×`, so closing via `×` never drops a completed ritual.

---

### Upgrade 3 — Steps-First Hierarchy, Tactile One-Tap Quick-Add & Ergonomic Customize Flow
**File:** `src/screens/CustomizeRoutineModal.tsx`  
**Inspired by:** *Routinery* (fast list curation) + *Duolingo* (tactile delight on every tap)

- **What to change:**
  1. **Reorder Sections for 15-Second Editing (`lines 325–641`):** Move **`YOUR STEPS`** and **`QUICK-ADD INSPIRATIONS`** *above* **`ROUTINE DETAILS`** (make Routine Details a neat collapsible or secondary card below steps/inspirations). Users opening Customize almost always want to tweak, reorder, or add a habit immediately without scrolling past 4 metadata fields on 390px mobile.
  2. **One-Tap Quick-Add Delight (`lines 204–219, 581–641`):**
     - Trigger `soundEngine.playSfx('habit_complete')` on quick-add and custom step creation, and `soundEngine.playSfx('tap_wood')` on reorder, delete, undo, reminder/ambient selection, and icon taps.
     - Add subtle press scale feedback (`transform: [{ scale: pressed ? 0.97 : 1 }]`) and show a calm `"In routine"` pill when a template title already exists in the active period (still tappable if user wants another).
  3. **QA Ergonomics (`lines 296, 381`):**
     - Add `accessibilityRole="button"` and `accessibilityLabel="Undo remove step"` to the Undo pill.
     - Make the `Intention Subtitle` `TextInput` `multiline` with `minHeight: 68` and `textAlignVertical="top"` so longer intentions never scroll awkwardly out of a single line.

---

### Upgrade 4 — Zero-Clipping Sheet Architecture, Desktop Centered Modals & Bespoke Controls
**Files:** `src/screens/SoundscapeSheet.tsx`, `src/screens/RhythmSheet.tsx`  
**Inspired by:** *Headspace* (generous breathing room) + *Fabulous* (bespoke visual coherence)

- **What to change:**
  1. **Zero-Clipping Sticky Footer Pattern (Both Sheets):**
     - Add `style={{ flexShrink: 1 }}` on the inner `<ScrollView>` and increase `scrollContent.paddingBottom` from `spacing.lg` (`16px`) to `spacing.xxl` (`32px`) so bottom chime preview chips (`SoundscapeSheet`) and sync actions (`RhythmSheet`) never clip behind `Done` / `Close`.
     - Add a delicate hairline divider (`borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle, backgroundColor: theme.colors.bgCanvas`) on `.footer` so scroll boundaries look intentional and crisp.
  2. **Desktop Modal Presentation (Both Sheets):**
     - When `width >= 600`, center the modal vertically (`justifyContent: 'center'` on `overlay`) and hide the mobile drag handle (`handleRow`) so desktop dialogs feel native rather than stretched mobile bottom sheets.
  3. **Bespoke Controls & Zero-Guilt Warmth:**
     - In `SoundscapeSheet.tsx`: replace RN Web's default `<Switch>` (`line 440`) with `CalmSwitch` from `style-architect`, and replace the repeated `WaveIcon` (`line 293`) with distinct `AmbientIcon` SVGs (`morning`, `afternoon`, `evening`, `off`).
     - In `RhythmSheet.tsx`: play `soundEngine.playSfx('tap_wood')` when tapping any of Today's Three Horizon rings (`handleJumpPeriod`), and add a quiet 1-line compassionate note inside the 7-day card: *"Missed a day? Your rhythm waits softly — never resets to zero."*

---

### Upgrade 5 — Cross-Screen Tactile Micro-Interaction & Copy Cohesion Pass
**Files:** `TodayScreen.tsx`, `GuidedRitualScreen.tsx`, `CustomizeRoutineModal.tsx`, `SoundscapeSheet.tsx`, `RhythmSheet.tsx`  
**Inspired by:** *Duolingo* (consistent tactile responsiveness) + *Fabulous* (serene restraint)

- **What to change:**
  1. **Consistent Press Physics:** Ensure secondary pills (`Pause`, `+1 min`, `Skip gently`, Quick-Add cards, Horizon rings, Mood chips) share a subtle tactile press response (`scale: 0.97` + `opacity: 0.88`) rather than abrupt opacity-only flashes.
  2. **Complete Acoustic Mapping:** Verify every interactive decision maps to the warm pentatonic SFX palette (`tap_wood` for navigation/toggles, `habit_complete` for step check-off & quick-add, `step_transition` for guided advance, `ritual_start` for entering Focus Mode, `ritual_complete` for Golden Botanical Bloom) with zero silent dead-spots.
  3. **Zero-Clutter Guardrail:** Do **not** add new tabs, badges, streak counters, or modal layers — every upgrade above sharpens existing surfaces while preserving ≥35% open whitespace.

---

## 3. Recommended Wave 2B Implementation Order

1. **Zero-clipping sheets + desktop modal centering + `CalmSwitch` / `AmbientIcon`** (`SoundscapeSheet.tsx`, `RhythmSheet.tsx`) — resolves QA P1 #5 & P2 #7 immediately.
2. **Full-bleed desktop `CircadianHorizon` + `DailyRhythmBar` + poetic microcopy** (`TodayScreen.tsx`) — resolves QA P1 #4 & elevates first impression on desktop and mobile.
3. **Steps-first Customize layout + Quick-Add tactile feedback + multiline subtitle & Undo a11y** (`CustomizeRoutineModal.tsx`) — resolves QA P2 #7 and halves time-to-customize.
4. **Guided Ritual smooth step cross-fades, breath opacity wave, `"+1m"` toast, `"Up next"` whisper & guaranteed celebration save** (`GuidedRitualScreen.tsx`) — completes the signature *Fabulous × Headspace × Duolingo* ritual loop.
