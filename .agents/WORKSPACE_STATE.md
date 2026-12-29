# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v6 — Reel-Matched Procedural Foliage, 3D Grass & Stratified Rocks)
Studied reference reel (`holcdenis` / `DhbFapateJF`) via temporary keyframes (video deleted immediately after extraction) and upgraded all vegetation & rocks in **`src/vegetation.js`**:
- **Nordic Spruce Trees (`860` green + `280` snow-dusted alpine):** replaced solid green cones with tall tapering dark bark trunks + **8 whorls of drooping feathery alpha-masked bough cards** (`alphaTest: 0.28`, `DoubleSide`, custom needle-tuft CanvasTexture) with wind sway & golden-hour subsurface backlight glow.
- **Broadleaf Oak Trees (`320`):** forked multi-branch trunks + **14 layered alpha-masked leaf cluster cards** with organic sky gaps.
- **Procedural Geometry Grass (`3,600` clumps = `21,600` real 3D blades):** curved, arched, tapered multi-blade `BufferGeometry` clumps with dark-root AO → sunlit tip vertex colors + animated vertex-shader wind sway (`uTime`).
- **Stratified Granite Boulders (`420`):** angular ridged FBM rock faces with baked dark mossy/AO underside → slate granite → light dust/snow cap on upward normals (`normal.y`).

## Verification
- Playwright WebGL QA (`1280×720` Drive, Forest S3, Mountain S2, Beach S4): **`0` console errors, `0` failed requests**.
- Track metrics: `30.03 km`, `10:00 (600 s)` @ `350 km/h` max, `180 km/h` avg, `12–376 m` elevation, `0` self-intersections, silky `120 Hz` physics.
- Run locally: `python serve.py 8080` → `http://127.0.0.1:8080/`.
