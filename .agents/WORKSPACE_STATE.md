# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v7 — Full Local Web Racing Game: 5 GLB Cars, NOS/Turbo, 4 AI Opponents & Live 3D Menu)
Upgraded the existing circuit and showroom GLB assets into a complete locally playable racing game:
- **Existing Assets Integrated (`src/carCatalog.js`):** All 5 watertight racing GLBs (`valkyrie_x.glb`, `rosso_veloce.glb`, `apex_09.glb`, `solaris_lmp.glb`, `aerovolt_4wd.glb`) loaded via local `GLTFLoader` with golden-hour PBR clearcoat/glass upgrades, re-centered wheel pivots (wobble-free spin + front steering + stationary calipers), contact AO, volumetric headlights, and dual NOS exhaust flame cones (fallback to `carBuilder.js` on load error).
- **Live 3D Main Menu, Pause & Podium Results (`index.html`, `styles.css`, `src/main.js`):** Animated orbiting grid camera showing the chosen GLB car live behind glassmorphic car picker + stat bars, race modes (`Sprint 6 km`, `1 Lap 30 km`, `Free Drive`), AI difficulty (`Santai`, `Pro`, `Ekstrem`), weather toggle (`Golden Hour`, `Hujan`), Controls modal, Pause modal (`ESC`/`P`), Finish leaderboard, and link to `showroom.html`.
- **NOS / Turbo System (`src/main.js`, `src/postfx.js`, `src/audio.js`):** Hold `Shift` / `N` / `E` (or mobile `NOS` button / Gamepad `A`/`X`/`RB`) for boost up to `440–452 km/h`, dual cyan exhaust flames, dynamic rear light, FOV kick, radial cyan motion-blur shader, slipstream drafting recharge (`SLIPSTREAM • +NOS`), drift recharge, and synthesized Web Audio turbo roar + turbine whistle + RPM engine + countdown beeps + impact SFX.
- **4 AI Opponent Racers (`src/aiRacers.js`):** Strictly opponent cars (no player Autopilot mode!). Dynamic lane offsets, overtaking weaves, difficulty scaling + subtle rubber-banding, AI NOS bursts on straights, smooth AI↔AI & Player↔AI collision separation with sparks, floating position tags, and live standings/minimap dots.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`1280×720` menu, car switch, countdown, race+NOS, pause; mobile `375×812` menu & race): **`0` console errors, `0` failed requests**.
- Visual inspection verified unobstructed hero car framing on desktop menu, crisp readable car names on mobile menu, zero HUD overlap on mobile race, live 5-car pack with AI tags, sparks, and cyan NOS flames.
- Run locally: `python serve.py 8080` → `http://127.0.0.1:8080/` (Showroom: `http://127.0.0.1:8080/showroom.html`).
