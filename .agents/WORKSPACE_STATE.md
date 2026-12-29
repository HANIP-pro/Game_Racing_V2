# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v8 — Natural Dense Meadow, 2× Trees, 3× Grass & Expanded Grandstands)
Removed all ancient/historical monuments and modern skyline buildings (`src/monuments.js`, `buildCentralMonument`, `buildSummitTower`) in favor of a natural, lush, spectator-packed endurance circuit:
- **Removed Buildings:** Deleted `src/monuments.js` and removed central monument / summit tower (retained core circuit structures: pit garage & race control tower, coastal lighthouse, footbridges, scoreboard, marshal huts, canopy tents, and sailboats).
- **Spectator Grandstands (`10` total, up from `2`):** Added deep concrete foundation skirts and distributed grandstands across S1–S5 (`Start/Finish`, `Pit Straight`, `T1 Chicane`, `Forest Arena ×2`, `Eagle Summit`, `Hub Overlook`, `Valley Hairpin`, `Golden Beach` inland side facing ocean, and `Seaside Final Straight`). Excluded trees/rocks/tents from grandstand footprints (`standZones`).
- **2× Trees (`2,920` trees + `320` palms):** `1,720` green Nordic spruces, `560` snow-dusted alpine spruces, `640` forked broadleaf oaks, and `320` coastal palms.
- **3× Procedural 3D Grass (`10,800` clumps = `64,800` curved blades):** Ringed lushly around placed trees, densely lining track verges, and carpeting open meadows/hills with wind-sway vertex animation.
- **Lush Meadow Grass Terrain Texture (`src/textures.js`):** Upgraded `createTerrainPBR()` to a crisp `512×512` tileable procedural turf + 6,400 painted grass blades + normal/roughness bundle (`repeat: 180×180`), layered with multi-scale FBM meadow vertex colors so open areas without 3D blades read as textured grasslands.
- **Exact Terrain Grounding (`sampleMeshY`):** Added barycentric triangle-height interpolation matching Three.js's rendered `tGeo` triangles so trees, oaks, palms, grass, boulders, and canopy tents never float on steep ridge crests.

## Verification
- Playwright WebGL QA (`1280×720` Orbit 3D, S1 Start/Finish, S1 Arena, S2 Summit, S3 Valley Hairpin, S4 Coastal Beach): **`0` console errors, `0` failed requests**.
- Confirmed exact live counts via `window.__CIRCUIT__.getStats()`: `trees: 2920`, `spruce: 1720`, `snowSpruce: 560`, `oaks: 640`, `grass: 10800`, `palms: 320`, `rocks: 420`, `grandstands: 10`.
- Hill stair-step bug fix remains intact (`segDistSq` + `projectBestAround` + `state.smoothY = state.y`, commit `9884de4`).
- Run locally: `python serve.py 8080` → `http://127.0.0.1:8080/`.
