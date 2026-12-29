# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v8 — Time of Day, 4 Weathers, Manual/Matic Transmission, Extensible Catalog & GitHub Pages)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Added in v8:
- **4 Time-of-Day presets (`src/sceneBuilder.js`):** `Pagi` (`morning`), `Siang` (`noon`), `Sore` (`sunset`), `Malam` (`night` — starry sky, moon disc, moonlit visibility boost & brighter car headlights).
- **4 Weather systems (`src/particles.js`, `src/sceneBuilder.js`):** `Cerah` (`clear`), `Hujan` (`rain` — rain streaks + wet spray), `Bersalju` (`snow` — 3D drifting snowflakes + snow spray + reduced grip), `Berkabut` (`fog` — dense atmospheric fog).
- **Manual & Automatic (Matic) Transmission (`src/main.js`, `index.html`, `styles.css`):** Toggle `Otomatis (Matic)` vs `Manual 7-speed` (`Q`/`E` or `[`/`]`, mobile `G-`/`G+`, Gamepad `LB`/`RB`, `G` quick toggle) with real gear speed limits, RPM bar, torque curves, engine braking, and redline `SHIFT ↑` warning.
- **Extensible Car & Map Manifest (`assets/catalog.json`, `src/carCatalog.js`, `src/mapCatalog.js`, `src/trackData.js`):** Single JSON manifest auto-populates cars & maps in the Main Menu and AI opponent pool (`README.md` documents how to add new cars/maps).

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`1280×720` menu, Night+Fog+Manual, Noon+Snow, Morning+Rain, mobile `375×812` Night+Snow+Manual): **`0` console errors, `0` failed requests**.
- GitHub Pages deployed on `main` / `/` (`build_type: "legacy"`).
