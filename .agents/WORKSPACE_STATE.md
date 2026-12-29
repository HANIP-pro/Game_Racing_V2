# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v10 — Puddles/Snow Drifts, Slippery Physics, Progressive Brakes, 3x Extreme AI, Long-Range Night Headlights & Analog Gauge)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Added in v10:
- **Rain Puddles & Sculpted Snow Drifts (`src/sceneBuilder.js`):** 260 instanced track-hugging puddles (`MeshPhysicalMaterial` reflective alpha mask in Rain) & sculpted white snow drift mounds (Snow) with `frustumCulled = false`, scaled directly by Graphics preset (`Rendah`: 32% basic mat, `Sedang`: 68%, `Tinggi`: 100%).
- **Slippery Wet/Snow Grip & Extra Splash (`src/main.js`, `src/particles.js`):** Noticeably lower grip + gentle lateral drift/oversteer momentum in Rain & Snow, amplified when hitting a puddle or snow drift (with extra water/snow spray!).
- **Less Sensitive Progressive Braking (`src/main.js`):** Smooth ramp (`brakeHold`) with realistic stopping distances (`14.2 m/s²` dry, softer in rain/snow, gentler handbrake).
- **Smarter AI & 3x Harder Extreme (`src/aiRacers.js`):** Added anti-stall launch boost, wall-slide tangent re-alignment (fixes barrier sticking!), smart lane-change overtaking when blocked ahead, and upgraded `Ekstrem` (`basePace: 1.38`, `cornerMul: 1.52`, `maxKmh: 432` / `nosMaxKmh: 495`, `accel: 38 m/s²`, aggressive NOS bursts, zero slowing down).
- **Long-Range Night Headlights (`src/carCatalog.js`, `src/main.js`):** Extended volumetric cones (`62 m`) + real high-beam `THREE.SpotLight` (`distance: 195 m`, `intensity: 58` at night).
- **Analog-Digital SVG Speedometer Gauge (`index.html`, `styles.css`, `src/main.js`):** 240° glowing arc gauge with outer-rim sweeping pointer needle (never blocks digital speed readout!), live `G1–G7`, `AT/MT`, `SHIFT ↑`, and cyan NOS overdrive glow.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`1280×720` Night+Rain+Extreme+High, Noon+Snow+Extreme; mobile `375×812` Manual+Snow+Gauge): **`0` errors**.
- Pushed to `main` (GitHub Pages live).
