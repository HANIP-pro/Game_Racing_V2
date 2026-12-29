# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v17 — Clean Menu Redesign, Frameless 4-Mode Minimap, Gradual Off-Road & Local Map 2 Bridge Fix)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Push Preferences:
- **General changes (non-Map-2):** Auto-commit and auto-push to `origin master:main` without waiting to be asked.
- **Map 2 (`sylva_ridge` / `src/map2Data.js` / Map 2 bridge fixes in `src/sceneBuilder.js`) changes:** Do NOT auto-push; wait until the user explicitly asks to push Map 2 updates.

Pushed in v17 (`origin/main`):
- **Gradual Off-Road / Dirt Deceleration (`src/main.js`):** Replaced abrupt `0.85 * dt` grass speed drop with smooth progressive `offRoadTime` ramp (0→1 over ~1.8s) scaled by dirt depth (`offDepth`), gently slowing the car instead of slamming speed down.
- **Frameless 4-Mode Minimap (`index.html`, `styles.css`, `src/main.js`):** Removed outer box/border/card background around minimap; added dual-pass dark halo + bright sector stroke for sharp legibility day & night. Added 4 modes (`Full`, `Ikuti` heading-up radar, `Zoom` heading-up close-up, `Sembunyi` with floating `🗺 Peta` pill) toggled via button or `V`/`Tab`, persisted in `localStorage.apexia_minimap`. Also fixed full-map player arrow rotation sign (`-state.yaw + Math.PI`).
- **Clean Main Menu Redesign (`index.html`, `styles.css`, `src/main.js`):** Uncluttered Forza/Asphalt-style landing screen showing the live 3D car hero unobstructed in center, compact bottom garage strip + quick summary chip + `⚙ Setelan` + `MULAI` CTA. All detailed settings (`Peta`, `Mode`, `Transmisi`, `AI`, `Waktu`, `Cuaca`, `Grafis`, `Stat Mobil`, `Showroom 3D`, `Preview Peta`, `Kontrol`) live cleanly inside the collapsible `#menu-setup-drawer`. Cache-buster bumped to `?v=17`.

Pending LOCAL (NOT pushed yet — waiting for user go-ahead on Map 2):
- **Map 2 Curved River Bridges Fix (`src/sceneBuilder.js`):** Rebuilt `buildRiverBridge(track, centerIdx)` as spline-following curved bridges (`CatmullRomCurve3` + `TubeGeometry`, `archOffset = BARRIER_OFFSET + 4.8` outside both guardrails, segmented under-deck girders at `y - 3.9`, grounded end piers, `S4` arch shifted 6 samples ahead of Bridge #1). Verified zero road/shoulder/barrier clipping in `v12_bridge_b1/b2/b3.png`.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`qa_v12.js`, `qa_drawer.js`): **`ERRORS: 0 []`** across desktop `1280×720`, mobile `375×812`, all 4 minimap modes, settings drawer, and all 3 Map 2 bridges.
