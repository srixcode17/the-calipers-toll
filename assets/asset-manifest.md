# Asset Manifest — The Caliper's Toll

This manifest documents all downloaded assets currently present in `assets/`, their sources, license status, and integration into the game.

## Integrated Assets

| Pack / Asset | Relative Path(s) | Creator / Source | Intended Usage | Level | License & Attribution | Integrated |
|---|---|---|---|---|---|---|
| Dark Forest Parallax (7 layers) | `assets/backgrounds/mossy-workshop/dark_forest/sky_7.png`, `the third forest_6.png`, `fireflies_5.png`, `the second forest_4.png`, `the ruins_3.png`, `the first forest_2.png`, `dark grasst_1.png` | Unknown (no README/license in folder; likely itch.io `dark_forest` pack) | Multi-layer nearest-neighbour (`320×180`) parallax backdrop for *The Mossy Workshop* | Level 1 | **Unverified** — no local license/README file found; verify creator terms before public redistribution | Yes |
| Steampunk BG (`1.jpeg`) | `assets/backgrounds/soot-foundry/Steampunk BG/1.jpeg` | Unknown (no README/license in folder; likely Steampunk Backgrounds pack) | Painted (`2688×1536`) industrial backdrop rendered via `drawCoverImage` for *The Soot Foundry* | Level 2 | **Unverified** — no local license/README file found; verify creator terms before public redistribution | Yes |
| Kenney Physics Assets (Metal/Wood/Glass props) | `assets/props/PNG/Metal elements/elementMetal011.png`, `assets/props/PNG/Wood elements/elementWood011.png`, `assets/props/PNG/Other/coinGold.png` (optional decorative accents) | Kenney Vleugels (`www.kenney.nl`) | Optional decorative workshop/foundry props & brass accents (with procedural Canvas fallbacks) | Level 1 & 2 | **CC0 1.0** (`assets/props/license.txt`) — Public Domain, credit optional | Yes (optional accents) |
| Kenney Pixel Platformer: Industrial Expansion | `assets/tilesets/Tiles/tile_0057.png`..`tile_0060.png` (gears/pipes) | Kenney (`www.kenney.nl`) | Optional industrial tile accents | Level 2 | **CC0 1.0** (`assets/tilesets/License.txt`) — Public Domain, credit optional | Yes (optional accents) |

## Present in `assets/` (Not Directly Loaded at Runtime)

| Pack / Folder | Relative Path | Creator / Source | Notes | License & Attribution | Integrated |
|---|---|---|---|---|---|
| Dark Forest composite | `assets/backgrounds/mossy-workshop/dark_forest/layer.png` | Unknown | Composite preview of the 7 parallax layers | **Unverified** | No |
| Steampunk BG (`2.jpeg`–`56.jpeg`) | `assets/backgrounds/soot-foundry/Steampunk BG/2.jpeg`..`56.jpeg` | Unknown | Remaining 55 high-res (`2688×1536`) backdrops; omitted from preload to keep startup fast | **Unverified** | No |
| Kenney Physics Assets (remaining sprites/sheets/vectors) | `assets/props/PNG/*`, `assets/props/Spritesheet/*`, `assets/props/Vector/*` | Kenney (`www.kenney.nl`) | Unused shapes/sprites | **CC0 1.0** (`assets/props/license.txt`) | No |
| Kenney Industrial Expansion (remaining tiles/vectors/Construct 3) | `assets/tilesets/Tiles/*`, `assets/tilesets/Tilemap/*`, `assets/tilesets/vector/*`, `assets/tilesets/Construct 3/*` | Kenney (`www.kenney.nl`) | Unused tiles & source vectors | **CC0 1.0** (`assets/tilesets/License.txt`) | No |
| Sci-Fi / Robot Tileset props | `assets/tilesets/png/*` (`Barrel (1).png`, `Saw.png`, `Switch (1).png`, etc.) | GameArt2D (inferred from filenames) | Not needed for brass/copper workshop aesthetic | **Unverified** (no local license file in `assets/tilesets/png/`) | No |
