# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v14 — Exact 2-Axle Grounding & Spline-Hugging Banked Headlights)
Live play link: **https://hanip-pro.github.io/Game_Racing_V2/**
Repository: **https://github.com/HANIP-pro/Game_Racing_V2**

Fixed in v14:
- **High-Speed Uphill Sink & Downhill Float Fix (`src/main.js`, `src/aiRacers.js`):** Removed lagging `smoothY` exponential filter that trailed behind rapid vertical road speeds (`v_y / 18 ≈ 0.65 m` at `350 km/h` on steep mountain grades). Replaced with **exact 2-axle front+rear grounded height & pitch** (`Math.max(near.py, 0.5 * (rearNear.py + frontNear.py))` and `-Math.atan2(frontNear.py - rearNear.py, 2.8)`) for both player and all 4 AI opponents — tires stay 100% glued to tarmac at `315–450 km/h` uphill and downhill.
- **Spline-Hugging Curved/Banked Night Headlights (`src/carCatalog.js`, `src/main.js`):** Replaced rigid flat 66 m light plane (which clipped half-under banked turns & climbs) with **6 overlapping spline-hugging light slices** that contour to every curve, hill, and banking angle along the track directly ahead of the car, paired with a wide `SpotLight` (`220 m`, `angle: 0.94 rad`) and lifted volumetric cones (`y = 0.72`, `rot.x = 0.015`).

## Verification
- `ui_audit.py --strict --json`: **`{"passed": true, "issues": []}`**.
- Playwright WebGL QA (`1280×720`, `315 km/j` on `S2 • Gunung` **`▲7%` steep uphill** & **`▼6%` steep downhill banked curve** at night): zero sinking, zero floating, headlights cleanly curve along both lanes of the banked tarmac, **`0` console errors**.
- Pushed to `main` (GitHub Pages live).
