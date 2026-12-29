# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v9 — Checkpoint Fix, Wrong-Way, Fullscreen, Graphics Presets & Ergonomic Mobile Controls)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Added/fixed in v9:
- **Checkpoint & Instant/Reverse Finish Bug Fix (`src/aiRacers.js`, `src/main.js`):** Placed AI starting grid strictly ahead of Start/Finish (`trackDist > 0`), added sequential monotonic checkpoints (`25% / 50% / 75%`), treated reversing behind Start as negative progress (`near.trackDist - T`), required minimum race clock before finish triggers, synced Sprint distance label dynamically (`SPRINT_KM`), and fixed finish modal category/time/remaining-distance formatting.
- **Wrong-Way Indicator (`#wrong-way`):** Detects driving opposite track tangent (`dot < -0.35`) and displays flashing `↺ SALAH ARAH!` alert.
- **Fullscreen Toggle (`Layar Penuh` / `F`):** Added in Main Menu, HUD top bar, and Pause modal with `fullscreenchange` label sync.
- **Graphics Quality Presets (`Rendah / Sedang / Tinggi`) & Optimizations:** Saved in `localStorage`, disables shadows/postfx and throttles minimap on `Rendah`, skips redundant `camera.updateProjectionMatrix()` calls when FOV is steady.
- **Ergonomic Mobile Touch Controls (`375×812`):** Redesign matching Asphalt/Real Racing ergonomics — large `◀` `▶` bottom-left with stacked `G+`/`G-` above, tall `GAS` + `REM` pedals bottom-right with circular glowing `⚡ NOS` hovering above, speedometer moved to top-right leaving center road unobstructed.

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright QA (`1280×720` menu, reverse-over-start test staying `racing` at `-26 m`, wrong-way alert, low graphics; mobile `375×812` ergonomic manual layout): **`0` errors**.
- Pushed to `main` (GitHub Pages `legacy` live).
