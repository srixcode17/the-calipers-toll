export const LEVEL_2 = {
  id: 2,
  name: "Level 2: The Soot Foundry",
  subtitle: "Multi-Node Caliper • ±4 px • Crystal & Off-Beat Dampeners",
  caliperNodes: 4,
  tolerance: 4,
  quota: 12,
  spawnInterval: 0.45,
  activeDampeners: true,
  beamGravity: 460,
  crystalCanBreak: true,
  crystalDrainRate: 15,
  initialCrystalOffset: 0,
  introLines: [
    "• Precision Sorting: Multi-node caliper with tight ±4 px tolerance across 3 categories (Click chute or press 1 / 2 / 3).",
    "• Fragile Crystal Payload: Keep the crystal inside the green safe-center zone using A/D (Left/Right) or Mouse Drag. Excessive tilt drains stability and shatters it!",
    "• Off-Beat Acoustic Dampeners: ACTIVE! Watch the top-right pendulum & bar—press SPACE inside the green window to dampen strikes (mistiming penalizes integrity).",
    "• Goal: Sort 12 parts without losing Workshop Integrity or shattering the crystal."
  ],
  tutorialSteps: [
    "1. Match 3 categories within ±4 px.",
    "2. Keep crystal centered with A/D (excessive tilt shatters it!).",
    "3. Press SPACE inside the green off-beat window to dampen mallet strikes."
  ],
  categories: [
    {
      id: "fine",
      label: "Fine Reed",
      rangeText: "44–64 px",
      color: "#5C9EAD",
      widths: [46, 54, 62]
    },
    {
      id: "medium",
      label: "Medium Cog",
      rangeText: "88–112 px",
      color: "#D99B52",
      widths: [90, 100, 110]
    },
    {
      id: "heavy",
      label: "Heavy Flange",
      rangeText: "140–176 px",
      color: "#B5653B",
      widths: [144, 158, 172]
    }
  ]
};
