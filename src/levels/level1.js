export const LEVEL_1 = {
  id: 1,
  name: "Level 1: The Mossy Workshop",
  subtitle: "Two-Node Caliper • ±8 px Tolerance • Safe Beam Demo",
  caliperNodes: 2,
  tolerance: 8,
  quota: 8,
  spawnInterval: 0.65,
  activeDampeners: false,
  beamGravity: 150,
  crystalCanBreak: false,
  crystalDrainRate: 6,
  initialCrystalOffset: 18,
  introLines: [
    "• Caliper & Sorting: Adjust the two-node vernier jaws (W/S, Up/Down, or Mouse Drag) to match each part's width within ±8 px, then sort into 2 categories (Click chute or press 1 / 2).",
    "• Balance Beam Demo: Practice centering the crystal payload with A/D (Left/Right) or Mouse Drag. Crystal breakage is disabled in this workshop.",
    "• Acoustic Dampeners: INACTIVE in Level 1—no off-beat mallet hazards yet.",
    "• Goal: Sort 8 parts accurately while keeping Workshop Integrity above 0%."
  ],
  tutorialSteps: [
    "1. W/S (or drag jaws) to match part width within ±8 px.",
    "2. Click matching Chute (or 1 / 2) to sort.",
    "3. Practice A/D (or drag beam) to center the crystal safely."
  ],
  categories: [
    {
      id: "narrow",
      label: "Narrow Pin",
      rangeText: "48–74 px",
      color: "#5C9EAD",
      widths: [52, 60, 68]
    },
    {
      id: "wide",
      label: "Wide Gear",
      rangeText: "110–148 px",
      color: "#C8963E",
      widths: [116, 128, 142]
    }
  ]
};
