# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v16 — Cache-Busted 00520dd Headlights + Map 2 Sylva Ridge & Mire Live)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Push Preferences:
- **General changes (non-Map-2):** Auto-commit and auto-push to `origin master:main` without waiting to be asked.
- **Map 2 (`sylva_ridge` / `src/map2Data.js`) changes:** Do NOT auto-push; wait until the user explicitly asks to push Map 2 updates.

Changes in v16:
- **Map 2 (`Sylva Ridge & Mire`, commit `c76e049`):** 31.5 km circuit with 5 biomes (Hills, Mountain, Forest, River, Swamp) and 3 river bridges pushed to `origin/main`.
- **Headlights Confirmed `00520dd` + ES Module Cache-Bust (`?v=16`):** Confirmed `roadLightSlices` (the 6 circles) are 100% gone in `src/carCatalog.js`, `src/main.js`, and `src/sceneBuilder.js`. Added `?v=16` query params to `index.html` and `src/main.js` core imports so browsers immediately drop stale cached `0d9c729` modules without requiring `Ctrl+Shift+R`.
- **Kept Exact 2-Axle High-Speed Road Grounding (`src/main.js`, `src/aiRacers.js`):** Tires stay glued uphill/downhill at 315–450 km/h.

## Visual QA Notes
- `v11_map1_night.png` & `v11_map2_night.png`: `ERRORS: 0 []`, clean `00520dd` headlights with zero 4–5 floating circles.
- Note for future Map 2 polish: in `v11_map2_night.png`, the Start pit garage block on the left side appears elevated above the sloped hill at `S1 • Bukit` — left untouched per user request until next Map 2 edit session.
