# Solstice — QA Round 1 Report & Swarm Fix Directives

## Build Tested
- URL: `http://localhost:8080`
- Viewports: Mobile iOS (`390×844`) and Desktop Web (`1280×800`)
- Functional Flows Passed: 8/8 core journeys functional (Morning/Afternoon/Evening switching, habit check-off + progress ring update, Customize add/reorder/delete/undo/persist, Soundscape sheet, Rhythm sheet, Guided Ritual Mode timer/+1m/pause/resume/complete, Botanical Bloom celebration + mood & reflection persistence).

## Prioritized Swarm Fix Directives

### P0 — Critical Fixes
1. **Zero-Network Web Audio Synthesis (`sound-designer`)**: Eliminate browser sandbox 403s on `.wav` fetches by using pure Web Audio API DSP synthesis on Web (0ms latency, zero network requests) while preserving bundled `.wav` playback via `expo-av` on native iOS/Android. Add `/favicon.ico` SVG response in `server.js`.
2. **Customize Step Title Truncation on 390px Mobile (`style-architect`)**: Move `HabitCard` edit controls (`↑`, `↓`, `Edit`, `Remove`) onto a clean bottom action bar inside the card so habit titles never squeeze down to 3 characters.

### P1 — Visual & Layout Polish
3. **Today Habit Title Wrapping on Mobile (`style-architect`)**: Allow `HabitCard` titles to wrap cleanly up to 2 lines and reflow the duration pill so full titles are always legible on 390px viewports.
4. **Full-Bleed Circadian Sky Backdrop on Desktop (`ui-craftsman`)**: Extend the circadian horizon sky & rolling hills 100% full-bleed across `1280×800` desktop while keeping the interactive sanctuary column centered cleanly.
5. **Sheet Scroll Padding & Clipping Fix (`ui-craftsman`)**: Ensure `RhythmSheet` and `SoundscapeSheet` scroll containers have generous bottom clearance and a soft hairline divider above sticky footers so no buttons or chime chips clip behind `Close`/`Done`.

### P2 — Art Direction, Contrast & Delight
6. **Hero Subtitle Contrast & Evening Crescent Placement (`style-architect`)**: Lower hero mid-hill curves / add gentle sky scrim for crisp subtitle legibility in Morning & Afternoon; shift Evening crescent moon left of top-right pills.
7. **Custom Solstice Toggle & Distinct Ambient Icons (`style-architect` + `ui-craftsman`)**: Replace system RN Web `Switch` with custom `CalmSwitch` matching circadian tokens; add bespoke `AmbientIcon` SVGs for Dawn Chorus, Sunlit Meadow, Velvet Twilight, and Silence; hide sheet drag handle on desktop centered modals; make `Intention Subtitle` input multiline in `CustomizeRoutineModal`; add semantic button role to Undo banner.
8. **Wave 2 Signature Delight (`style-architect` + `ui-craftsman`)**: Add delicate 3-horizon `DailyRhythmBar` (sun/meadow/moon day progress arc) and soothing breath-phase visual pulse + subtle celebration light motes.
