# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v5 — Smooth Physics, Tighter 30 km Complex Circuit & Dense World)
- **Fixed car stutter & bounce bug:**
  - Fully interpolated `tx, ty, tz, rx, rz, banking, gradePct` inside `computeProjection()` and `sampleAtTime()` in `src/trackData.js`.
  - Double-pass Gaussian-like elevation smoothing + smoothed `ty` & `banking`.
  - Fixed `120 Hz` (`1/120 s`) physics accumulator, damped `smoothY`/`smoothPitch`/`smoothRoll`, exponential camera smoothing (`1 - Math.exp(-k * dt)`), and smooth barrier wall-slide (replacing harsh per-frame `0.82x` stutter) in `src/main.js`.
  - Verified monotonic Drive acceleration ramp `[3, 6, 8, 11, 14, 17]` km/h with zero dips or hops.
- **Tighter, more complex realistic layout (`src/trackData.js`):**
  - 40 control points with extra chicanes, S-curves, switchbacks & infield loops.
  - **`30.03 km`** (down ~43% from 52.85 km), **`10:00 (600 s)`** @ `350 km/h` max (**`180 km/h`** avg Nürburgring pace), elevation **`12–376 m`**, **`0` self-intersections**.
- **Dense textured environment & ornaments (`src/sceneBuilder.js`):**
  - Expanded outer terrain skirt (`+6400 m` padding) with FBM normal-mapped strata.
  - **`1,150` multi-tier pines** + **`360` broadleaf oaks** + **`160` splayed palms** + **`2,400` grass/shrub tufts** + **`420` grounded FBM rock mounds** (sheer cliffs excluded, zero floating rocks!).
  - Ornaments: **2 overhead pedestrian footbridges**, **digital LED lap scoreboard**, **marshal safety huts**, **red/white tire barrier stacks**, **spectator canopy tents**, and **6 floating coastal sailboats**.

## Verification
- Playwright WebGL QA (`1280×720` Drive, Orbit, Mountain, Forest, Beach): **`0` console errors, `0` failed requests**.
- Local run: `python serve.py 8080` → `http://127.0.0.1:8080/`.
