# G1421: Marimba Thermopile

A mallet-pitch, thermopile harvest-driven 2D simulation game set inside bronze percussion amphitheaters. Position charged thermopile nodes along metallic marimba rails to harvest thermal energy from cooling embers and power the bronze auxiliary door—while keeping identical charges off the same rail and evading off-beat acoustic dampeners.

## Genre

2D Acoustic-Thermal Network Simulation / Strategy Puzzle

## Technologies Used

- **HTML5** (`index.html`) — Semantic game container, HUD, modals, and Canvas element
- **CSS3** (`style.css`) — Responsive dark bronze, copper, ember, and gold interface styling
- **Vanilla JavaScript** (`game.js`) — Delta-time simulation engine, state management, input handling, and synthesized percussion audio
- **HTML5 Canvas API** — Programmatic 2D rendering of the amphitheater, resonator pipes, rails, embers, particles, dampeners, and auxiliary door
- **Web Audio API** — Procedurally generated marimba chimes, polarity switches, dampener ticks, and victory/warning tones

## Gameplay Objectives

1. **Harvest Heat Gradients**: Position thermopile nodes over glowing cooling ember hearths to collect thermal energy (`TH`) before the embers cool completely. Pairing a positive (`+`) anode and negative (`−`) cathode on the same rail boosts energy transfer via the temperature gradient (`ΔT`).
2. **Respect Charge-Contact Restrictions**: Never allow two identically charged nodes (`+` with `+`, or `−` with `−`) to occupy the same horizontal rail simultaneously, or a thermal short drains system stability and halts harvesting on that rail.
3. **Power the Auxiliary Door**: Deliver the chamber's required thermal energy (`100 TH` in Level 1, `180 TH` in Level 2) to unseal the auxiliary door before stability collapses or ember heat is exhausted.

## Controls

| Input | Action |
| :--- | :--- |
| **Mouse Drag / Click** | Drag and snap thermopile nodes onto permitted rail positions, or click a rail slot to move the selected node |
| **Node Status Chips (Click)** | Select any node directly from the top status strip |
| `Tab` or `1`–`6` | Cycle or select a specific thermopile node |
| `W` `A` `S` `D` / `Arrow Keys` | Reposition the selected node across rails and columns |
| `Space` | Flip the selected node's charge polarity (`+` / `−`) |
| `P` or `Esc` | Pause / Resume simulation |
| `R` | Instant restart of the current level |
| `M` | Mute / Unmute sound effects |
| `H` | Open / Close the How to Play manual |

## Level Descriptions

### Level 01 — Introductory Amphitheater
- **Layout**: 1 metallic thermopile rail, 2 independently controllable thermopile nodes (`+` and `−`), 3 finite cooling ember sources, and 1 auxiliary door (`100 TH` requirement).
- **Focus**: Learn heat-gradient harvesting, ember heat management, charge-contact restrictions, and door activation with **no active acoustic dampeners**.

### Level 02 — Advanced Percussion Amphitheater
- **Layout**: 5 metallic thermopile rails, 6 thermopile nodes (`3 +` and `3 −`), 4 drifting cooling ember sources, and a higher `180 TH` auxiliary door requirement.
- **Focus**: Manage a multi-node network under **off-beat acoustic dampeners** (`76 BPM` 4-beat timing bar). Watch telegraph brackets and relocate threatened nodes rapidly before the clamp strikes, without placing identical charges on any rail.

## Instructions to Run the Game

Because the game uses zero external frameworks or build steps, you can run it directly in any modern browser:

### Option 1: Direct Open
Open `index.html` in Chrome, Edge, Firefox, or Safari.

### Option 2: Local Static Server (Recommended)
Run a local HTTP server from the project root:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Project Structure

```text
MARIMBA THERMOPILE/
├── index.html   # Game layout, HUD, menus, and modals
├── style.css    # Responsive dark bronze & ember UI styling
├── game.js      # Canvas 2D engine, simulation, input, and Web Audio SFX
└── README.md    # Project documentation
```

## Screenshots

> Add gameplay screenshots to your repository (for example, under a `docs/` folder after capturing from your browser) and reference them here:
>
> - Main Menu & Animated Amphitheater
> - Level 1: Introductory Amphitheater (Single-Rail Heat Gradient)
> - Level 2: Advanced Percussion Amphitheater (Multi-Rail & Off-Beat Dampeners)
