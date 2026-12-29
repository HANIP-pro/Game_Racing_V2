# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v15 — Restored 00520dd Headlights + Kept 2-Axle High-Speed Grounding)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Preferences:
- **AUTO-PUSH ALWAYS:** Every change made to this repository MUST be committed and pushed to `origin master:main` automatically without waiting for the user to ask.

Changes in v15:
- **Headlights Reverted to `00520dd` (`src/carCatalog.js`, `src/main.js`, `src/sceneBuilder.js`):** Restored the original `createRoadLightPool()` (`PlaneGeometry(26, 66)` attached to car wrapper) + wide `SpotLight` (`190 m`, `angle: 0.86 rad`, `intensity: 24`) + dual volumetric cones (`78 m`, `r = 11.5`, `rot.x = 0.045`, `opacity: 0.11`). Removed `roadLightSlices` and `attachHeadlightShader`.
- **Kept Exact 2-Axle High-Speed Road Grounding (`src/main.js`, `src/aiRacers.js`):** Retained `rearNear` + `frontNear` exact grounding & pitch (`-Math.atan2(frontNear.py - rearNear.py, 2.8)`) so cars stay glued to tarmac uphill/downhill at high speeds.

## Verification
- `git diff 00520dd -- src/carCatalog.js src/sceneBuilder.js`: empty (exact match).
- `ui_audit.py --strict --json`: pending verification.
- Playwright WebGL QA (`qa_v9.js`): pending verification.
