# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v12 — AI Tarmac Recovery, Dynamic Biome Weather Mode & Frameless Gauge HUD)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Added/fixed in v12:
- **AI Off-Road / Shoulder Recovery (`src/aiRacers.js`):** Adaptive shorter corner lookahead so AI follows tarmac curve instead of cutting dirt chords, strict asphalt lane bounds (`ROAD_WIDTH * 0.5 - 3.2`), active lateral pull-back & tangent re-alignment whenever `near.absDist > ROAD_WIDTH * 0.5 - 1.2`, and hard off-road clamp (`ROAD_WIDTH * 0.5 + 1.0`).
- **Menu-Only Dynamic Biome Weather (`Dinamis`) (`index.html`, `src/main.js`, `styles.css`):** New 5th option `Dinamis` in Main Menu automatically switches weather by region: **Start approaching forest → `Cerah`**, **Forest entry → `Berkabut`**, **Deep forest → `Hujan`**, **Mountains → `Bersalju`**, **Beach/Coast → `Cerah`**. Locks the HUD weather button (`Auto: ...`, dashed border) during gameplay; picking any fixed weather keeps manual in-game switching unlocked.
- **Frameless Speedometer Gauge + Relocated Race Stats (`index.html`, `styles.css`):** Removed outer box/border/backdrop from `.telemetry-wrap` leaving pure floating 240° Gauge + NOS/Turbo bar with crisp drop-shadows. Relocated `Waktu / Jarak / Lap` into a sleek compact strip beside the minimap (desktop) and cleanly below the minimap (mobile).

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright QA (`1280×720` menu + dynamic start/forest/deep-forest/mountain/beach transitions + frameless gauge; mobile `375×812` frameless layout): **`clear → fog → rain → snow → clear`, `0` errors, `0` overlaps**.
- Pushed to `main` (GitHub Pages live).
