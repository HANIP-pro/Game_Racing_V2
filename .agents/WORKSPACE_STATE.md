# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v19 — Map 2 Curved Bridges Live on GitHub Pages)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Push Preferences:
- **General changes (non-Map-2):** Auto-commit and auto-push to `origin master:main` without waiting to be asked.
- **Map 2 (`sylva_ridge` / `src/map2Data.js` / Map 2 bridge fixes) changes:** Do NOT auto-push; wait until the user explicitly asks to push Map 2 updates.

Live on `origin/main`:
- **Map 2 Curved River Bridges Fix (`src/sceneBuilder.js`):** Spline-following `buildRiverBridge(track, centerIdx)` (`archOffset = BARRIER_OFFSET + 5.6` outside both guardrails, under-deck girders strictly below asphalt, grounded end piers, `S4` arch shifted clear of Bridge #1). Cache-buster bumped to `?v=19`.
- **Map 1 Start Pit Complex Clearance Fix (`src/sceneBuilder.js`):** `-sample.rx * 52` (>= 8 m clear of left guardrail).
- **Outer Map Picker + Full Settings Persistence (`index.html`, `styles.css`, `src/main.js`):** All settings persist via `localStorage` across map switches.
- **Dynamic Time of Day (`Dinamis`):** Smooth continuous ~160 s `morning → noon → sunset → night → morning` cycle with gradual headlights.
- **Frameless 4-Mode Minimap (`Full`, `Ikuti`, `Zoom`, `Sembunyi`)**, **Clean Menu Redesign**, and **Gradual Off-Road Deceleration**.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`qa_v13.js`): **`ERRORS: 0 []`**, verified zero bridge clipping (`v13_m2_b3_heli.png`), Map 1 start clearance (`v13_m1_start_fixed.png`), and 100% settings persistence.
