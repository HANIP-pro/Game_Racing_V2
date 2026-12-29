# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status
- Completed interactive 3D circuit built with local vendored **Three.js ESM** (zero external CDN, ready for offline & GitHub Pages `legacy` deploy).
- Track layout matches the approved **v2 Infield-Weaving Grand Circuit** (`0` self-intersections, 5 color-coded sectors S1–S5).
- Physics-calibrated lap time: **10:00 (600 s)** at **350 km/h** top speed (**52.63 km** total track length, **316 km/h** average sweeping speed).
- Verified with `ui_audit.py --strict --json` (passed, 0 issues) and Playwright WebGL screenshots (`1280x720` Drive, Orbit 3D, Autopilot S3, and `375x812` Mobile) with `0` console errors and `0` failed requests.

## Key Files
- `index.html` — App shell, importmap (`./vendor/three/`), glass HUD, touch controls, fallback canvas.
- `styles.css` — Responsive dark motorsport UI (`1280x720` & `375x812`).
- `favicon.svg` — Local SVG favicon (`ui_audit.py --strict` compliant).
- `src/trackData.js` — Single source of truth spline (34 control points, Catmull-Rom, elevation 12–176 m, banking, physics speed profile, spatial hash lookup).
- `src/sceneBuilder.js` — Procedural road ribbon, gravel shoulders, red/white FIA kerbs, safety barriers, sculpted terrain, west lake, pit complex, control tower, grandstands, S1–S5 overhead arches, alpine summit tower, central monument, braking boards, light poles, and 1,100 instanced pine trees.
- `src/carBuilder.js` — Low-poly GT/Hypercar prototype with steering front pivots, spinning wheels, and reactive brake light bar.
- `src/main.js` — Drive (`WASD`/Arrows/Touch/Gamepad), Autopilot, Orbit 3D Overview, Chase/Hood/Heli cameras, minimap teleport, and Canvas 2D fallback.
- `serve.py` — Threaded HTTP/1.1 local static server for Windows ES modules (`python serve.py 8080`).

## Next Possible Iterations
- Add engine & tire-screech WebAudio synthesizer (paired with `SONIC`).
- Add AI rival cars / ghost lap replay & localStorage best-lap leaderboard.
- Add push/deploy setup for GitHub Pages (`legacy` branch `main` / `/`).
