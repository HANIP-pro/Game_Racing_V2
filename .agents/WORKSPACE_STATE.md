# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v20 — Zero-Visual-Loss GPU Optimizations Live)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Push Preferences:
- **General changes (non-Map-2):** Auto-commit and auto-push to `origin master:main` without waiting to be asked.
- **Map 2 (`sylva_ridge` / `src/map2Data.js` / Map 2 bridge fixes) changes:** Do NOT auto-push; wait until the user explicitly asks to push Map 2 updates.

Applied in v20:
- **Half-Resolution `UnrealBloomPass` (`src/postfx.js`):** Renders bloom at 0.5× viewport size (~75% less bloom GPU fill-rate, identical soft glow).
- **Dirty-Flag Particle Uploads (`src/particles.js`):** Skips 4 per-frame GPU buffer uploads (`position`, `aColor`, `aSize`, `aAlpha`) when no smoke/sparks are alive.
- **Correct CCW Winding + `FrontSide` Road/Shoulders/Kerbs (`src/sceneBuilder.js`):** Fixed `buildRibbonGeometry` triangle winding so normals point `+Y` UP and switched road, shoulders, and kerbs from `DoubleSide` to `FrontSide`.
- **Spatial Chunking + Frustum Culling (`src/sceneBuilder.js`):** Split spruce trees (1,720), snow pines (560), oaks (640), and grass (10,800 clumps) into 4×4 / 5×5 spatial `InstancedMesh` chunks with exact `computeBoundingSphere()` so off-screen & out-of-shadow chunks are automatically culled.
- **Static Matrix Freeze & Hazard Throttle (`src/sceneBuilder.js`):** Set `matrixAutoUpdate = false` on all static meshes/instanced meshes and throttled `updateHazardVisuals()` to run only on meaningful rain/snow changes (`> 0.004`).
- **Renderer Cleanup (`src/main.js`):** Switched deprecated `PCFSoftShadowMap` → `PCFShadowMap` (`0` warnings) and enabled default canvas `antialias` only when PostFX is off (`low` preset). Cache-buster bumped to `?v=20`.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`qa_v14_opt.js`): **`PCF_WARNINGS: 0 ERRORS: 0 []`**, visual parity verified across Map 1 day/night and Map 2 river bridge.
