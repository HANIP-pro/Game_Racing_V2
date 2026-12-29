# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v7 — Historical & Ancient World Landmarks)
Added **`src/monuments.js`** placing grounded, clearance-validated procedural world landmarks across open infield islands, meadows, coastal hills, and outer ridges (`0` road overlaps, `0` console errors):
- **Ancient Egypt (2 complexes):** Great Pyramid of Giza + companion pyramids with gold capstones, Sphinx, twin obelisks, desert sandstone base (`clearance >= 240 m`).
- **Ancient Rome:** Giant multi-tier **Colosseum** (3 stacked arcades + dark arch windows + broken attic rim), **2 multi-arch Aqueducts**, and **Triumphal Arch**.
- **Ancient Greece (2 complexes):** **Parthenon** Doric marble column temple + **semicircular Amphitheater**.
- **Medieval Europe:** **2 Gothic Castles** (curtain walls, 4 corner round towers w/ conical roofs, central keep + banner), **2 terracotta-roof Villages** w/ church steeples, and **2 animated spinning Windmills**.
- **World Icons & Outer Fill:** **2 five-tier Japanese Pagodas**, **Stonehenge Megalithic Circle**, **2 Modern Glass Skyline trios**, and **10 outer-ring medieval Watchtowers**.

## Verification
- Playwright WebGL QA (`1280×720` Orbit 3D, Drive S1, Valley S3, Coastal S4): **`0` console errors, `0` failed requests**.
- Hill stair-step bug fixed (`segDistSq` + `projectBestAround` continuous projection + `state.smoothY = state.y`, commit `9884de4`).
- Run locally: `python serve.py 8080` → `http://127.0.0.1:8080/`.
