# MARIMBA THERMOPILE

A mallet-pitch, thermopile harvest-driven 2D simulation game set inside bronze percussion amphitheaters. Position charged thermopile nodes along metallic marimba rails to harvest thermal energy from cooling embers and power the bronze auxiliary door—while keeping identical charges off the same rail and evading off-beat acoustic dampeners.

## Game Overview

In **MARIMBA THERMOPILE**, you operate an acoustic-thermal energy network built across suspended metallic percussion rails above glowing ember hearths:

- Each thermopile node acts as a heat-harvesting junction with either a positive **Anode (`+`)** or negative **Cathode (`−`)** charge.
- Placing nodes over rising ember plumes heats them (`24°C` ambient up to `260°C`), driving thermal energy (`TH`) across the rails into the **Auxiliary Door**.
- Pairing opposite charges (`+` and `−`) on the same rail activates harmonic thermocouple synergy (`ΔT` gradient multiplier) for faster energy delivery.
- Allowing two identically charged nodes (`+`/`+` or `−`/`−`) onto the same horizontal rail causes a **Charge-Contact Short**, halting harvesting on that rail and draining system **Stability**.

## Gameplay Objectives

1. **Harvest Heat Gradients**: Position thermopile nodes above active cooling ember hearths before all hearth heat cools or is consumed.
2. **Enforce Rail Polarity Rules**: Never allow two identical charges to occupy the same rail simultaneously. Separate conflicting nodes or flip polarity with `Space` / **Flip Charge**.
3. **Maintain System Stability**: Rail shorts and dampener clamp hits drain stability (`0–100%`). When the network is safe, stability gradually recovers. If stability reaches `0%` or total remaining ember heat drops to `0` before the goal, the chamber collapses.
4. **Power & Open the Auxiliary Door**: Deliver `100 TH` in Level 01 or `180 TH` in Level 02. At `75%` charge the deadbolts unlatch; at `100%` the bronze vault door unseals and opens.

## Level Details

### Level 01 — Introductory Amphitheater
- **Rails & Slots**: `1` horizontal metallic rail (`9` column slots `P1–P9`)
- **Nodes**: `2` independently controllable nodes (`1 +` and `1 −`)
- **Ember Sources**: `3` stationary cooling hearths (`65 TH` each, `195 TH` total potential)
- **Auxiliary Door Target**: `100 TH`
- **Hazards**: No active acoustic dampeners — designed for learning heat gradients, polarity switching, rail restrictions, and door activation

### Level 02 — Advanced Percussion Amphitheater
- **Rails & Slots**: `5` horizontal metallic rails (`9` columns each, `45` total rail stations)
- **Nodes**: `6` independently controllable nodes (`3 +` and `3 −`)
- **Ember Sources**: `4` horizontally drifting cooling hearths (`75 TH` each, `300 TH` total potential)
- **Auxiliary Door Target**: `180 TH`
- **Hazards**: Active **76 BPM off-beat acoustic dampeners** on a visible 4-beat timing bar (`TELEGRAPH` -> `CLAMPED` -> `RELEASE`). Clamped nodes are muted (`0 TH` harvested) and drain stability until repositioned.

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
| `M` (or **Sound** button) | Mute / Unmute procedural Web Audio sound effects |

## Technologies Used

- **HTML5** ([`index.html`](index.html)) — Semantic container, accessible HUD telemetry bars (`role="progressbar"`), ARIA live region announcer (`#sr-announcer`), menus, and dialogs
- **CSS3** ([`style.css`](style.css)) — Responsive dark bronze, copper, ember, and gold styling across desktop, tablet, and mobile viewports, with `-webkit-backdrop-filter` compatibility and `prefers-reduced-motion` support
- **Vanilla JavaScript** ([`game.js`](game.js)) — Delta-time simulation engine (`requestAnimationFrame` with large-`dt` frame clamping and hidden-tab auto-pause), validated state machine (`MENU`, `PLAYING`, `PAUSED`, `WIN`, `LOSE`), Pointer Events input, and particle object pools
- **HTML5 Canvas API** — Programmatic 2D rendering scaled with `devicePixelRatio` around a `1280×720` logical world with cached static amphitheater geometry
- **Web Audio API** — Procedurally synthesized pentatonic marimba chimes, polarity flips, energy pulses, 76 BPM dampener ticks/clamps, short-circuit buzzes, and victory/defeat tones (gracefully disabled if unsupported)

Zero external frameworks, build steps, package dependencies, or network assets are required.

## Project Structure

```text
MARIMBA THERMOPILE/
├── index.html   # Game markup, HUD, level selection, instructions, and overlays
├── style.css    # Responsive visual styling, focus indicators, and media queries
├── game.js      # Canvas 2D engine, thermal simulation, input, and Web Audio synth
└── README.md    # Documentation and run instructions
```

## Instructions to Run

### Option 1: Direct Open (`file://`)
1. Download or clone the repository.
2. Open `index.html` directly in Chrome, Edge, Firefox, or Safari.

All styling, rendering, and synthesized audio load from local relative files with zero external HTTP calls.

### Option 2: Local Static Server (Recommended)
Run any static HTTP server from the repository root:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Testing Information

Automated verification checks were run via Node.js (`v24.18.0`) syntax validation (`node --check game.js`), a local static HTTP fetch check serving `index.html`, `style.css`, and `game.js`, and 19 headless VM simulation & DOM/Canvas/Web Audio verification scripts covering:

- Full Level 01 & Level 02 playthroughs (`100 TH` and `180 TH` victories, stability collapse, and ember exhaustion defeats)
- Six-node / five-rail positioning, slot collision prevention, symmetric directional hopping, and mid-drag polarity flipping
- Charge-contact short detection, opposite-charge synergy, ember heat conservation, and `76 BPM` dampener cycles across `30 / 60 / 120` FPS
- Game state transitions, keyboard & mouse/touch Pointer Events, responsive sizing across 8 desktop/tablet/mobile viewports, ARIA semantics, Web Audio throttling, particle pools, and visibility-change/sleep frame clamping

Because shell verification runs headless without a live GPU/browser window attached, interactive desktop/mobile browser rendering and hardware audio should also be sanity-checked directly by opening `index.html` or serving via `python -m http.server`.
