# MARIMBA THERMOPILE

A mallet-pitch, thermopile harvest-driven 2D simulation game set inside bronze percussion amphitheaters. Position charged thermopile nodes along metallic marimba rails to harvest thermal energy from cooling embers and power the bronze auxiliary door—while keeping identical charges off the same rail and evading off-beat acoustic dampeners.

## Game Overview

In **MARIMBA THERMOPILE**, you operate an acoustic-thermal energy network built across suspended metallic percussion rails above glowing ember hearths:

- Each thermopile node acts as a heat-harvesting junction with either a positive **Anode (`+`)** or negative **Cathode (`−`)** charge.
- Placing nodes over rising ember plumes heats them (`24°C` ambient up to `260°C`), driving thermal energy (`TH`) across the rails into the **Auxiliary Door**.
- Pairing opposite charges (`+` and `−`) on the same rail activates harmonic thermocouple synergy (`ΔT` gradient multiplier) for faster energy delivery.
- Allowing two identically charged nodes (`+`/`+` or `−`/`−`) onto the same horizontal rail causes a **Charge-Contact Short**, halting harvesting on that rail and draining system **Stability**.

## Key Features

- **Five Complete Playable Chambers**: Dynamically generated selection across **Introductory Amphitheater** (`100 TH`), **Advanced Percussion Amphitheater** (`180 TH`) with drifting hearths and `76 BPM` off-beat dampeners, **Harmonic Ember Gallery** (`230 TH`) with `5` migrating hearths and `84 BPM` staggered dampeners, **Resonance Storm Foundry** (`280 TH`) with thermal vent pulses and `92 BPM` alternating lanes, and **Grand Thermopile Crucible** (`340 TH`) with `6` migrating hearths, `100 BPM` overlapping dampener waves, and timed thermal surge cycles.
- **Dynamic Amphitheater Visuals & Cinematics**: Pre-baked bronze architecture, glowing brazier bounce lighting, heat shimmer ribbons, resonant harmonic rails, smooth auxiliary door unsealing/parting animations, opening intro sequence (with `Skip Intro`), state crossfade curtains, and pooled particle effects.
- **Interactive Achievements & Rewards**: `12` milestone achievements across **Bronze**, **Silver**, **Gold**, and **Special** tiers (covering mastery mechanics plus clearing Levels 01–05 and earning all five chambers cleanly) with conductor rank progression, animated unlock toasts, collection filtering (`All`, `Unlocked`, `Locked`), synthesized chimes, and backward-compatible `localStorage` persistence.
- **Player Statistics & Analytics**: Dynamic per-level performance bars across all `5` chambers (`Level 01`–`Level 05`), total games played, playtime, win/loss ratio, best score and performance grade, harvesting rate, synergy & stability efficiency charts, recent run history (`Chamber 01`–`Chamber 05`), `localStorage` persistence compatible with prior Level 01/02 records, and two-step reset confirmation.
- **Advanced Settings & Accessibility**: Persistent preferences (`localStorage`) accessible from the Main Menu, Pause overlay, Completion overlay, or keyboard (`O`) featuring Master & SFX volume sliders, Sound and Ambient Harmonic Bed toggles, Visual Effects Quality (`High` / `Balanced` / `Low`), Screen Shake & Animation Intensity (plus OS `prefers-reduced-motion` enforcement), High-Contrast mode, Larger HUD Text, Touch & Drag Assist hitboxes, and Bottom Control Bar toggle.
- **Cross-Device Optimization**: Pointer Events drag/tap across mouse and touch, `devicePixelRatio` scaling (`1–3x`), responsive portrait/landscape and narrow-phone layouts with `100dvh` / `overscroll-behavior` isolation, cached rail/door/architecture Canvas gradients, orientation/resize `rAF` coalescing, cached pointer coordinates, zero idle loop work when browser tabs are hidden, and full listener cleanup.

## Gameplay Objectives

1. **Harvest Heat Gradients**: Position thermopile nodes above active cooling ember hearths before all hearth heat cools or is consumed.
2. **Enforce Rail Polarity Rules**: Never allow two identical charges to occupy the same rail simultaneously. Separate conflicting nodes or flip polarity with `Space` / **Flip Charge**.
3. **Maintain System Stability**: Rail shorts and dampener clamp hits drain stability (`0–100%`). When the network is safe, stability gradually recovers. If stability reaches `0%` or total remaining ember heat drops to `0` before the goal, the chamber collapses.
4. **Power & Open the Auxiliary Door**: Deliver `100 TH` in Level 01, `180 TH` in Level 02, `230 TH` in Level 03, `280 TH` in Level 04, or `340 TH` in Level 05. At `75%` charge the deadbolts unlatch; at `100%` the bronze vault door unseals and opens.

## Level Details

### Level 01 — Introductory Amphitheater
- **Rails & Slots**: `1` horizontal metallic rail (`9` column slots `P1–P9`)
- **Nodes**: `2` independently controllable nodes (`1 +` and `1 −`)
- **Ember Sources**: `3` stationary cooling hearths (`65 TH` each, `195 TH` total potential)
- **Auxiliary Door Target**: `100 TH`
- **Hazards**: No active acoustic dampeners — designed for learning heat gradients, polarity switching, rail restrictions, and door activation.

### Level 02 — Advanced Percussion Amphitheater
- **Rails & Slots**: `5` horizontal metallic rails (`9` columns each, `45` total rail stations)
- **Nodes**: `6` independently controllable nodes (`3 +` and `3 −`)
- **Ember Sources**: `4` horizontally drifting cooling hearths (`75 TH` each, `300 TH` total potential)
- **Auxiliary Door Target**: `180 TH`
- **Hazards**: Active **76 BPM off-beat acoustic dampeners** on a visible 4-beat timing bar (`TELEGRAPH` -> `CLAMPED` -> `RELEASE`). Clamped nodes are muted (`0 TH` harvested) and drain stability until repositioned.

### Level 03 — Harmonic Ember Gallery
- **Rails & Slots**: `5` horizontal metallic rails (`9` columns each, `45` total rail stations) in a vaulted bronze gallery hall
- **Nodes**: `6` independently controllable nodes (`3 +` and `3 −`)
- **Ember Sources**: `5` migrating cooling hearths (`70 TH` each, `350 TH` total potential) using coordinated slow glides and periodic interval-reversing sweeps
- **Auxiliary Door Target**: `230 TH`
- **Hazards**: Active **84 BPM staggered acoustic dampeners** (`Group A` and off-beat `Group B` telegraphing and clamping across staggered phases on the measure track).

### Level 04 — Resonance Storm Foundry
- **Rails & Slots**: `5` horizontal metallic rails (`9` columns each, `45` total rail stations) inside an industrial storm-forge foundry
- **Nodes**: `6` independently controllable nodes (`3 +` and `3 −`)
- **Ember Sources**: `5` migrating cooling hearths (`80 TH` each, `400 TH` total potential)
- **Auxiliary Door Target**: `280 TH`
- **Hazards**:
  - **Thermal Vent Pulses** cycling across selected rail/column zones (`WARN` -> `ACTIVE` -> `RECOVER`), reducing harvest efficiency to `32%` inside active vent columns until nodes reposition or the vent recovers
  - **92 BPM Alternating Dampener Lanes**, alternating warning and clamp states between even (`R1/R3/R5`) and odd (`R2/R4`) rails across each cycle

### Level 05 — Grand Thermopile Crucible (Finale)
- **Rails & Slots**: `5` horizontal metallic rails (`9` columns each, `45` total rail stations) framing a central glowing thermal furnace
- **Nodes**: `6` independently controllable nodes (`3 +` and `3 −`)
- **Ember Sources**: `6` migrating cooling hearths (`80 TH` each, `480 TH` total potential) mixing slow glides, interval reversals, and counter-harmonic sweeps
- **Auxiliary Door Target**: `340 TH` (progressive bronze unlock sequence & final vault victory)
- **Hazards & Dynamics**:
  - **Thermal Surge Cycles** cycling through `CALM` (`1.0x`), `CHARGING` (`+15%`), `OVERDRIVE` (`+50%`), and `THERMAL DIP` (`-30%`) harvesting efficiency multipliers
  - **100 BPM Overlapping Dampener Waves** (`Wave I` and overlapping `Wave II`) requiring sharp anticipation while leaving safe rail slots reachable

## Controls

| Input | Action |
| :--- | :--- |
| **Mouse Drag / Touch Drag** | Drag a thermopile node onto any rail and snap smoothly to the nearest slot |
| **Click / Tap Rail Slot** | Move the currently selected node to the clicked rail and column slot |
| **Node Status Chips (Top / Bottom Strip)** | Select any node (`#1`–`#6`) directly via pointer or keyboard |
| `Tab` / `Shift+Tab` or `1`–`6` | Cycle or jump directly to a thermopile node |
| `W` `A` `S` `D` or `Arrow Keys` | Move the selected node across rails and column slots |
| `Space` (or **Flip Charge** button) | Invert the selected node's polarity (`+` / `−`) |
| `P` or `Esc` (or **Pause** button) | Pause / Resume simulation |
| `R` (or **Restart** button) | Instant restart of the current level |
| `H` (or **Rules** button) | Open / Close the Operator Manual (auto-pauses active play) |
| `O` (or **Settings** buttons) | Open / Close Settings & Accessibility across any game state |
| `M` (or **Sound** button) | Mute / Unmute all procedural Web Audio output |

## Technologies Used

- **HTML5** ([`index.html`](index.html)) — Semantic container, accessible HUD telemetry bars (`role="progressbar"`), ARIA live region announcer (`#sr-announcer`), menus, and modal dialogs (`role="dialog"`)
- **CSS3** ([`style.css`](style.css)) — Responsive dark bronze, copper, ember, and gold UI styling across desktop, laptop, tablet, and mobile viewports, high-contrast/large-text/touch-assist themes, `-webkit-backdrop-filter` compatibility, and `prefers-reduced-motion` support
- **Vanilla JavaScript** ([`game.js`](game.js)) — Delta-time simulation engine (`requestAnimationFrame` with large-`dt` frame clamping, hidden-tab suspend, and clean `unload` teardown), validated state machine (`MENU`, `PLAYING`, `PAUSED`, `WIN`, `LOSE`), Pointer Events input, cached offscreen sprite rendering, `localStorage` persistence, and particle object pools
- **HTML5 Canvas API** — Programmatic 2D rendering scaled with clamped `devicePixelRatio` around a `1280×720` logical world
- **Web Audio API** — Procedurally synthesized pentatonic marimba chimes, ambient harmonic bed, polarity flips, energy pulses, 76 BPM dampener ticks/clamps, short-circuit warnings, achievement chimes, and victory/defeat chords (gracefully skipped if unsupported)

Zero external frameworks, build tools, package dependencies, or network assets are required.

## Project Structure

```text
MARIMBA THERMOPILE/
├── index.html   # Game markup, HUD, level selection, instructions, awards, analytics, settings, and overlays
├── style.css    # Responsive bronze-amber styling, z-index modal layering, accessibility themes, and media queries
├── game.js      # Canvas 2D engine, thermal simulation, achievements, analytics, settings, input, and Web Audio synth
└── README.md    # Documentation, controls, and verification summary
```

## Instructions to Run

### Option 1: Direct Open (`file://`)
1. Download or clone the repository.
2. Open `index.html` directly in Chrome, Edge, Firefox, or Safari.

All styling, rendering, and synthesized audio run from local relative files with zero external network calls.

### Option 2: Local Static Server (Recommended)
Run any static HTTP server from the repository root:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Testing Information

Automated verification was run with Node.js (`v24.18.0`) syntax validation (`node --check game.js`) and **30 headless VM DOM/Canvas/Web Audio verification suites** plus static HTML/CSS/JS ID and local HTTP serving checks covering:

- Full HTML/JS DOM wiring audit (`136` HTML IDs, `124` JS `getElementById` calls, `0` missing DOM elements, `0` CSS brace imbalances) and complete end-to-end Level 01 (`100 TH`), Level 02 (`180 TH`), Level 03 (`230 TH`), Level 04 (`280 TH`), and Level 05 (`340 TH`) playthroughs, human-paced campaign balancing (`27%`–`46%` spare ember heat reserve across Levels 01–05), pauses, restarts, short collapses, and ember exhaustion defeats
- Six-node / five-rail positioning, slot collision checks, symmetric directional hopping, touch dragging, and mid-drag polarity flipping
- Charge-contact shorts, opposite-charge synergy, ember heat conservation, synchronized & counter-harmonic ember migration, thermal vent pulse harvest reduction/recovery, thermal surge cycles, `76 BPM` Level 02 dampeners (`30 / 60 / 120` FPS), `84 BPM` staggered Level 03 dampeners, `92 BPM` alternating Level 04 dampeners, and `100 BPM` overlapping Level 05 waves
- Achievements (`12/12` across Levels 01–05 + Grand Chambers Master), dynamic 5-level player statistics/analytics (`localStorage` backward-compatible persistence & reset), dynamic level selection cards & sequential `01 → 02 → 03 → 04 → 05` progression bounds, cinematics/door celebration, settings & accessibility (`localStorage`, high contrast, touch assist, OS reduced-motion), multi-device optimization (`7` form factors, `0` idle hidden-tab `rAF`, `0` pointermove layout reads, `unload` listener cleanup), Web Audio polyphony/volume routing, and viewport layout across `8` resolutions

Because headless Node verification runs without an interactive GPU/audio window (and Chrome DevTools remote debugging was unavailable in the final QA session), hardware audio output and live browser rendering should be opened directly via `index.html` or a local static server for final human visual/audio inspection.
