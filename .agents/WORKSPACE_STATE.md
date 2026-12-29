# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v3 — Multi-Biome Elevation Overhaul)
- Up & down steep realistic elevation: **9 m** (coastal beach) up to **417 m** (Eagle Summit mountain pass), **max grade 9.5%**.
- **3 Distinct Biomes** on the approved infield-weaving circuit (`0` self-intersections):
  1. **Mountain Pass (S2):** snow-capped backdrop peaks, rocky outcrops (`190` boulders), summit lookout tower, stone embankment skirts.
  2. **Sparse Woodland Forest (S1 & S3):** airy sunlit groves (`920` pine trees with open sightlines, explicitly not dense).
  3. **Coastal Beachfront (S4 & S5):** opaque turquoise ocean (`y = 0`), golden sand beach, `160` splayed multi-frond coastal palm trees, red/white lighthouse.
- Physics-calibrated lap time: **10:00 (600 s)** at **350 km/h** max (`52.85 km`, `317 km/h` avg sweeping speed).
- Zero Z-fighting in Orbit 3D (`camera.near = 60` in orbit mode) and mathematical anti-clipping guarantee (`d < 155 => y <= near.py - 1.45`).
- Verified via Playwright WebGL (`0` console errors, `0` failed requests) across Orbit 3D, Mountain S2, Forest S3, and Beach S4.

## Key Files
- `index.html`, `styles.css`, `favicon.svg`, `serve.py`
- `src/trackData.js` — Single source of truth spline with elevation, biomes, grade %, banking, and spatial hash.
- `src/sceneBuilder.js` — Multi-biome procedural 3D world builder + anti-clipping heightfield.
- `src/carBuilder.js` — Low-poly GT/Hypercar prototype.
- `src/main.js` — Drive (`WASD`/Arrows/Touch/Gamepad), Autopilot, Orbit 3D Overview, minimap teleport, slope-aware chase camera, Canvas 2D fallback.

## Next Possible Iterations
- WebAudio engine + wind + curb-rumble SFX (`SONIC`).
- AI rival cars / ghost lap & localStorage best-lap leaderboard.
- GitHub Pages deploy (`legacy` branch `main` / `/`).
