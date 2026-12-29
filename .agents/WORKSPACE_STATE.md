# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v13 — Wide Glare-Free Night Headlights, Smooth Dynamic Weather, MP Locks & Exact Start/Finish Alignment)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Added/fixed in v13:
- **Aligned Start/Finish Line & Gantry Arch (`src/sceneBuilder.js`):** Moved `S1 • START / FINISH` arch from `samples[3]` to `samples[0]` and placed the checkered line inside a matching rotated `THREE.Group()` (`Math.atan2(tx, tz)`) so the line and pillars align exactly.
- **Wide, Bright, Glare-Free Night Headlights (`src/carCatalog.js`, `src/main.js`):** Upgraded dual volumetric beams (`78 m × 11.5 m`, outward automotive spread `±0.085 rad`), tuned wide `SpotLight` (`distance: 190 m`, `angle: 0.86 rad`, `decay: 0.72`, `intensity: 24` at night), and added a soft asphalt illumination pool (`26 m × 66 m` additive texture) that lights up every lane clearly even on `Rendah` graphics with zero blinding bloom glare.
- **Smooth Gradual Weather Transitions (`src/particles.js`, `src/sceneBuilder.js`, `src/main.js`):** Continuous `rainLevel`, `snowLevel`, and `fog` density ramps (`setDrawRange` for drizzle→downpour & flurries→heavy snow, smooth puddle/snow opacity fade, smooth sky overcast & fog density lerp) when crossing biomes in `Dinamis` mode.
- **Multiplayer Time & Weather Locks (`src/main.js`):** In Mabar mode, only the **Host** can change `Waktu` & `Cuaca` inside the lobby before starting; during an active MP race, both `Waktu` & `Cuaca` are locked for Host and Guests.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`1280×720` Start/Finish alignment, crisp glare-free wide night headlights, night rain smooth drizzle ramp): **`0` console errors**.
- Pushed to `main` (GitHub Pages live).
