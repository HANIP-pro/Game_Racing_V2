# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v18 — Outer Map Picker, Full Settings Persistence, Map 1 Start Fix & Dynamic Time of Day)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Push Preferences:
- **General changes (non-Map-2):** Auto-commit and auto-push to `origin master:main` without waiting to be asked.
- **Map 2 (`sylva_ridge` / `src/map2Data.js` / Map 2 bridge fixes in `src/sceneBuilder.js`) changes:** Do NOT auto-push; wait until the user explicitly asks to push Map 2 updates.

Pushed in v18 (`origin/main`):
- **Map Picker Outside Settings (`index.html`, `styles.css`):** Moved `#map-group` / `#map-pills` onto the landing menu dock right above the Garage strip (`SIRKUIT` pills).
- **Full Settings Persistence Across Map Switch (`src/main.js`):** Saved `carId`, `raceMode`, `transmission`, `difficulty`, `timeOfDay`, `timeMode`, `weather`, `weatherMode`, and `graphics` in `localStorage` and hydrated all pills on load so changing maps never resets any preference.
- **Map 1 Start Pit Complex Clearance Fix (`src/sceneBuilder.js`):** Shifted `buildPitComplex` from `-sample.rx * 34` to `-sample.rx * 52` so the entire pit garage, roof, awnings, and control tower stay cleanly >= 8 m outside the left guardrail (`v13_m1_start_fixed.png`).
- **Dynamic Time of Day (`Dinamis`) (`index.html`, `src/sceneBuilder.js`, `src/main.js`):** Added `Dinamis` option to `#time-pills` with silky-smooth continuous day/night cycle (~160 s full `morning → noon → sunset → night → morning` loop interpolating sun arc, sky colors, stars, fog, exposure, lights, and headlights). Locked HUD button shows `Auto: Pagi/Siang/Sore/Malam`. Cache-buster bumped to `?v=18`.

Pending LOCAL (NOT pushed yet — waiting for user go-ahead on Map 2):
- **Map 2 Curved River Bridges Fix (`src/sceneBuilder.js`):** Spline-following `buildRiverBridge(track, centerIdx)` (`archOffset = BARRIER_OFFSET + 5.6` outside both guardrails, under-deck girders strictly below asphalt, grounded end piers, `S4` arch clear of Bridge #1). Verified in `v13_m2_b3_heli.png` (`ERRORS: 0 []`).

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`qa_v13.js`): **`ERRORS: 0 []`**, `PERSISTED` verified 100% across Map 1 → Map 2 switch.
