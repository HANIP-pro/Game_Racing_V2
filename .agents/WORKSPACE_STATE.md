# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v21 — Per-Car Engine Voices & Colorful Non-National Flags Live)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Push Preferences:
- **General changes (non-Map-2):** Auto-commit and auto-push to `origin master:main` without waiting to be asked.
- **Map 2 (`sylva_ridge` / `src/map2Data.js` / Map 2 bridge fixes) changes:** Do NOT auto-push; wait until the user explicitly asks to push Map 2 updates.

Applied in v21:
- **Unique 3-Oscillator Engine Voice Per Car (`src/audio.js`, `src/main.js`):** Added `ENGINE_PROFILES` driving distinct waveforms, harmonics, filter cutoffs/Q, pitch spans, and turbo/hybrid/EV whine for all 5 cars (`valkyrie_x`: Twin-Turbo V8, `rosso_veloce`: Flat-Plane V10, `apex_09`: High-Rev F1, `solaris_lmp`: Endurance V12 Hybrid, `aerovolt_4wd`: Electric Hyper-Turbine). Synced via `sound.setCarProfile(id)` and real `state.rpm`.
- **Colorful Non-National Racing Flags (`src/sceneBuilder.js`):** Replaced the 2-stripe Red/White and Blue/Yellow flags on both Map 1 and Map 2 with vibrant diagonal rainbow motorsport stripes (cyan/magenta/lime/amber/violet) and neon checkered racing pennants. Cache-buster bumped to `?v=21`.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`qa_v15_polish.js`): **`ERRORS: 0 []`**, all 5 `ENGINE_PROFILES` confirmed distinct, colorful flags verified visually on both Map 1 (`v15_m1_flags.png`) and Map 2 (`v15_m2_flags.png`).
