// =============================================================================
// Map 2: Sylva Ridge & Mire (~31.5 km Technical Multi-Biome Circuit)
// 5 Biomes: Bukit (hill), Gunung (mountain), Hutan (forest), Sungai (river),
//           and Rawa-rawa (swamp) with 3 arched river bridges & raised boardwalk.
// =============================================================================

export const MAP2_CONTROL_POINTS = [
  // === S1: BUKIT KENCANA (Rolling Terraced Hills — blind crests & dips) ===
  { x: 0.37, y: 0.90, e: 44,  biome: 'hill' },     // 0: Start/Finish
  { x: 0.50, y: 0.90, e: 88,  biome: 'hill' },     // 1: Hill Launch Crest
  { x: 0.61, y: 0.92, e: 38,  biome: 'hill' },     // 2: Dip Sweeping Right
  { x: 0.72, y: 0.87, e: 120, biome: 'hill' },     // 3: East Hill Ascent
  { x: 0.81, y: 0.92, e: 60,  biome: 'hill' },     // 4: Outer Saddle Dip
  { x: 0.91, y: 0.86, e: 148, biome: 'hill' },     // 5: Crest Hairpin Entry
  { x: 0.92, y: 0.76, e: 88,  biome: 'hill' },     // 6: Terrace Plunge
  { x: 0.81, y: 0.74, e: 160, biome: 'hill' },     // 7: Blind Hill S1
  { x: 0.75, y: 0.81, e: 88,  biome: 'hill' },     // 8: Valley Saddle
  { x: 0.70, y: 0.71, e: 166, biome: 'hill' },     // 9: Twin Knoll Crest
  { x: 0.83, y: 0.66, e: 122, biome: 'hill' },     // 10: High Meadow Sweep
  { x: 0.92, y: 0.63, e: 184, biome: 'hill' },     // 11: Foothill Gate

  // === S2: GUNUNG GARUDA (Alpine Mountain Pass — stacked switchbacks to 456m) ===
  { x: 0.93, y: 0.52, e: 246, biome: 'mountain' }, // 12: Cliff Ascent
  { x: 0.81, y: 0.50, e: 298, biome: 'mountain' }, // 13: Switchback 1 Left
  { x: 0.92, y: 0.40, e: 348, biome: 'mountain' }, // 14: Switchback 2 Right
  { x: 0.80, y: 0.35, e: 392, biome: 'mountain' }, // 15: Switchback 3 Left
  { x: 0.92, y: 0.26, e: 432, biome: 'mountain' }, // 16: High Ridge Ledge
  { x: 0.85, y: 0.13, e: 458, biome: 'mountain' }, // 17: Puncak Garuda 458m!
  { x: 0.73, y: 0.10, e: 404, biome: 'mountain' }, // 18: Summit Crest Drop
  { x: 0.72, y: 0.24, e: 332, biome: 'mountain' }, // 19: Alpine Switchback Dive
  { x: 0.62, y: 0.27, e: 374, biome: 'mountain' }, // 20: Upper Spur Climb
  { x: 0.64, y: 0.12, e: 412, biome: 'mountain' }, // 21: North Peak Hairpin
  { x: 0.53, y: 0.10, e: 336, biome: 'mountain' }, // 22: West Ridge Plunge
  { x: 0.52, y: 0.24, e: 262, biome: 'mountain' }, // 23: Switchback Descent
  { x: 0.43, y: 0.16, e: 204, biome: 'mountain' }, // 24: Alpine Exit Gate

  // === S3: HUTAN RIMBA (Dense Forest — canopy esses & deep ravines) ===
  { x: 0.37, y: 0.26, e: 144, biome: 'forest' },   // 25: Canopy Dive
  { x: 0.46, y: 0.35, e: 94,  biome: 'forest' },   // 26: Pine S-Bend 1
  { x: 0.39, y: 0.44, e: 170, biome: 'forest' },   // 27: Timber Ridge Climb
  { x: 0.52, y: 0.40, e: 112, biome: 'forest' },   // 28: Ravine Plunge
  { x: 0.63, y: 0.41, e: 184, biome: 'forest' },   // 29: Cedar Crest
  { x: 0.70, y: 0.50, e: 108, biome: 'forest' },   // 30: Deep Forest Drop
  { x: 0.59, y: 0.54, e: 158, biome: 'forest' },   // 31: Mossy Hairpin
  { x: 0.50, y: 0.49, e: 88,  biome: 'forest' },   // 32: Creek Chute
  { x: 0.44, y: 0.59, e: 48,  biome: 'forest' },   // 33: Riverbank Descent

  // === S4: LEMBAH SUNGAI (River Valley — sweeping riverside & 3 arched bridges) ===
  { x: 0.56, y: 0.62, e: 34,  biome: 'river' },    // 34: Jembatan #1
  { x: 0.64, y: 0.68, e: 22,  biome: 'river' },    // 35: East River Bank
  { x: 0.55, y: 0.74, e: 34,  biome: 'river' },    // 36: Jembatan #2
  { x: 0.50, y: 0.82, e: 20,  biome: 'river' },    // 37: Boulder Bank Sweep
  { x: 0.39, y: 0.80, e: 34,  biome: 'river' },    // 38: Jembatan #3
  { x: 0.35, y: 0.68, e: 22,  biome: 'river' },    // 39: River Bend Hairpin
  { x: 0.28, y: 0.77, e: 18,  biome: 'river' },    // 40: Delta Outflow
  { x: 0.24, y: 0.66, e: 15,  biome: 'river' },    // 41: River Mouth Curve

  // === S5: RAWA BERKABUT (Swamp / Marsh — raised boardwalk causeway chicanes) ===
  { x: 0.29, y: 0.53, e: 10,  biome: 'swamp' },    // 42: Boardwalk S1
  { x: 0.20, y: 0.41, e: 9,   biome: 'swamp' },    // 43: Mangrove Loop
  { x: 0.29, y: 0.29, e: 13,  biome: 'swamp' },    // 44: North Mire Bend
  { x: 0.26, y: 0.14, e: 10,  biome: 'swamp' },    // 45: Cypress Corner
  { x: 0.12, y: 0.15, e: 9,   biome: 'swamp' },    // 46: Misty Basin Sweep
  { x: 0.14, y: 0.29, e: 13,  biome: 'swamp' },    // 47: Causeway Chicane 1
  { x: 0.08, y: 0.42, e: 9,   biome: 'swamp' },    // 48: Outer Marsh Hairpin
  { x: 0.14, y: 0.54, e: 13,  biome: 'swamp' },    // 49: Causeway Chicane 2
  { x: 0.09, y: 0.67, e: 9,   biome: 'swamp' },    // 50: Foggy Lagoon Curve
  { x: 0.17, y: 0.77, e: 14,  biome: 'swamp' },    // 51: Bog Exit Sweep
  { x: 0.12, y: 0.86, e: 24,  biome: 'swamp' },    // 52: Foothill Climb Out
  { x: 0.24, y: 0.90, e: 36,  biome: 'hill' },     // 53: Final S/F Approach
];

export const MAP2_SECTORS = [
  { id: 0, code: 'S1', name: 'Bukit Kencana',  biome: 'hill',     color: '#a3e635', startPt: 0,  endPt: 12 },
  { id: 1, code: 'S2', name: 'Gunung Garuda',  biome: 'mountain', color: '#e2e8f0', startPt: 12, endPt: 25 },
  { id: 2, code: 'S3', name: 'Hutan Rimba',    biome: 'forest',   color: '#22c55e', startPt: 25, endPt: 34 },
  { id: 3, code: 'S4', name: 'Lembah Sungai',  biome: 'river',    color: '#06b6d4', startPt: 34, endPt: 42 },
  { id: 4, code: 'S5', name: 'Rawa Berkabut',  biome: 'swamp',    color: '#a3a835', startPt: 42, endPt: 54 },
];

export const MAP2_LANDMARKS = [
  { pt: 0,  label: 'Start / Finish',    kind: 'sf' },
  { pt: 7,  label: 'Tanjakan Bukit',    kind: 'arena' },
  { pt: 17, label: 'Puncak Garuda 456m', kind: 'summit' },
  { pt: 29, label: 'Hutan Rimba',       kind: 'hub' },
  { pt: 34, label: 'Jembatan #1',       kind: 'bridge' },
  { pt: 36, label: 'Jembatan #2',       kind: 'bridge' },
  { pt: 38, label: 'Jembatan #3',       kind: 'bridge' },
  { pt: 48, label: 'Rawa Berkabut',     kind: 'swamp' },
];

// Normalized 0..1 centerline of the winding valley river flowing beneath Bridges #1, #2, #3
export const MAP2_RIVER_CTRL = [
  { x: 0.67, y: 0.54 },
  { x: 0.565, y: 0.62 }, // Bridge #1
  { x: 0.49, y: 0.68 },
  { x: 0.555, y: 0.74 }, // Bridge #2
  { x: 0.46, y: 0.76 },
  { x: 0.39, y: 0.80 },  // Bridge #3
  { x: 0.32, y: 0.82 },
  { x: 0.255, y: 0.75 },
];

export const MAP2_BRIDGE_PTS = [34, 36, 38];

export const MAP2_CONFIG = {
  id: 'sylva_ridge',
  name: 'Sylva Ridge & Mire',
  tag: '31.5 km • Bukit, Gunung, Hutan, Sungai & Rawa',
  defaultTime: 'sunset',
  defaultWeather: 'clear',
  sprintLabel: 'Sprint 6 km',
  controlPoints: MAP2_CONTROL_POINTS,
  sectors: MAP2_SECTORS,
  landmarks: MAP2_LANDMARKS,
  targetMeters: 31500,
  elevSmoothHalf: 8,
  elevSmoothPass: 2,
  isValleyMap: true,
  riverCtrl: MAP2_RIVER_CTRL,
  bridgePts: MAP2_BRIDGE_PTS,
  riverWaterY: 11.2,
  swampWaterY: 5.4,
};
