# The Caliper's Toll

A handcrafted 2D single-screen precision, physics, and rhythm game built with **HTML5 Canvas 2D**, **Vanilla JavaScript (ES Modules)**, and **CSS**. Zero external engines or bundlers—ready for static hosting and GitHub Pages.

---

## Game Overview & Mechanics

Operate mechanical vernier calipers inside mysterious percussion amphitheaters:
1. **Measure & Sort:** Adjust the caliper jaws (`W`/`S`, `Up`/`Down`, hold `Shift` for fine-tuning, mouse wheel, or mouse drag) to match incoming part widths within the level's pixel tolerance, then route each part to its matching output chute (click or `1`/`2`/`3` or Numpad). Consecutive accurate sorts build your streak and score, with bonus points for exact matches.
2. **Crystal & Tilting Beam:** Keep the fragile crystal payload centered inside the safe-center zone on the tilting balance beam (`A`/`D`, `Left`/`Right`, or mouse drag). Excessive tilt drains crystal stability and risks shattering it.
3. **Off-Beat Acoustic Dampeners:** In Level 2, watch the top-right pendulum metronome and timeline. Press `Space` inside the green safe stabilizer window to dampen off-beat mallet strikes. Mistimed presses penalize Workshop Integrity and jostle the beam.
4. **The Caliper Collector:** An eccentric hooded feline-like collector watches from the bottom-left with a wooden signboard, reacting to your measurements, crystal danger, and dampener timing.

---

## Levels

### Level 1 — *The Mossy Workshop* (Easy)
- **Caliper:** Two-node vernier caliper
- **Categories:** 2 (`Narrow Pin`, `Wide Gear`)
- **Tolerance:** `±8 px`
- **Quota:** `8` parts
- **Beam & Dampeners:** Gentle introductory balance beam (crystal breakage disabled); acoustic dampeners inactive.

### Level 2 — *The Soot Foundry* (Medium)
- **Caliper:** Multi-node (4-node) vernier caliper
- **Categories:** 3 (`Fine Reed`, `Medium Cog`, `Heavy Flange`)
- **Tolerance:** `±4 px`
- **Quota:** `12` parts
- **Beam & Dampeners:** Active fragile crystal payload (can shatter at `0%` stability) and active off-beat acoustic dampener hazards.

---

## Controls

| Input | Action |
|---|---|
| `W` / `ArrowUp` | Increase caliper jaw gap (hold `Shift` for fine-tuning) |
| `S` / `ArrowDown` | Decrease caliper jaw gap (hold `Shift` for fine-tuning) |
| **Mouse Wheel** | Nudge caliper jaw gap |
| `A` / `ArrowLeft` | Tilt balance beam left |
| `D` / `ArrowRight` | Tilt balance beam right |
| **Mouse Drag** | Drag caliper jaw handles or balance beam ends |
| **Left Click Chute** (or `1`/`2`/`3` / `Numpad1-3`) | Sort active part into selected output chute |
| `Space` | Activate acoustic stabilizer (timed to green off-beat window) |
| `M` (or click `[M] SOUND` button) | Mute / unmute Web Audio |
| `R` | Instant restart current level |
| `ESC` / `P` | Pause / Resume |
| `Enter` / Click | Advance through menus & level intros |

---

## Running Locally

Because the game uses ES modules (`type="module"`), serve it over HTTP rather than `file://`:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080/` in a desktop browser.

### Running Tests

Run the unit and integration test suite with Node.js (v20+):

```bash
node --test
```

---

## GitHub Pages Deployment

1. Push the repository to GitHub (ensuring `index.html`, `styles/`, `src/`, and `assets/` are at the repository root).
2. In **Settings → Pages**, set **Source** to `Deploy from a branch` and select your main branch (`/` root).
3. All asset and module paths are relative and case-exact for Linux/GitHub Pages hosting.

---

## Project Structure

```text
the-calipers-toll/
├── index.html
├── README.md
├── styles/
│   └── style.css
├── src/
│   ├── main.js                 # Fixed-timestep 60 Hz loop, DPR resize, audio unlock
│   ├── game.js                 # Game state machine & system coordination
│   ├── config.js               # Virtual resolution, physics, rhythm & palette constants
│   ├── audio/
│   │   └── audioManager.js     # Web Audio API synthesizer, compressor & mute toggle
│   ├── entities/
│   │   ├── part.js             # Incoming part entity
│   │   └── collector.js        # Hooded feline Caliper Collector character
│   ├── levels/
│   │   ├── level1.js           # Level 1: The Mossy Workshop
│   │   └── level2.js           # Level 2: The Soot Foundry
│   ├── rendering/
│   │   ├── assets.js           # Non-blocking image loader & drawCoverImage helper
│   │   ├── background.js       # Layered parallax/cover backgrounds, gears & motes
│   │   ├── drawUtils.js        # Shared brass plate & text-wrapping helpers
│   │   ├── effects.js          # Pooled particles, trauma shake, flash & hit-stop
│   │   ├── hudRenderer.js      # Top HUD, rhythm meter, readout & controls bar
│   │   ├── overlayRenderer.js  # Title screen, level intro, pause & end overlays
│   │   ├── renderer.js         # Main Canvas 2D renderer facade
│   │   └── workshopRenderer.js # Inspection bay, caliper, chutes & balance beam
│   ├── systems/
│   │   ├── input.js            # Keyboard & mouse input manager
│   │   ├── caliper.js          # Vernier caliper jaws & tolerance evaluation
│   │   ├── sorting.js          # Chute validation & feedback
│   │   ├── balance.js          # Tilting beam & crystal stability physics
│   │   └── rhythm.js           # Pendulum phase & off-beat dampener window
│   └── ui/
│       └── dialogue.js         # Wooden signboard & contextual dialogue pools
├── tests/
│   └── game.test.mjs           # Node test suite for systems & state transitions
└── assets/
    ├── asset-manifest.md       # Complete inventory, paths & license notes
    ├── backgrounds/
    ├── props/
    └── tilesets/
```

---

## Audio & Asset Credits / License Notes

- **Audio:** Procedural Web Audio API synthesis (no external audio files required; mute via `M` or the bottom-right HUD button).
- **Kenney Physics Assets** & **Kenney Pixel Platformer: Industrial Expansion:** Created by Kenney (`www.kenney.nl`), **CC0 1.0** (Public Domain).
- **Downloaded Background Packs (`dark_forest` & `Steampunk BG`):** Integrated from `assets/backgrounds/`; no local license/README files were included in those subfolders, so verify creator attribution/terms before public redistribution (see [assets/asset-manifest.md](assets/asset-manifest.md)).
