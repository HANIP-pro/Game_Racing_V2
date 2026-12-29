# WORKSPACE_STATE.md — Apexia Grand Endurance 3D

## Current Status (v4 — 15-Point Procedural Graphics Upgrade)
All 15 requested procedural rendering upgrades implemented 100% locally (zero CDN, GitHub Pages `legacy` ready):
1. **Procedural Geometry:** 3-tier pine trees, curved multi-frond coastal palms, FBM-sculpted granite boulders, W-beam guardrails + steel H-posts, arched cantilevered streetlight poles, detailed pit complex (HVAC, glowing bays, control tower w/ antenna & beacon), truss grandstands, retaining embankments.
2. **Multi-Octave FBM Noise (`src/textures.js`):** tileable FBM albedo/detail maps for asphalt, terrain, gravel shoulders.
3. **Procedural Normal Maps:** Sobel tangent-space normal maps for asphalt pores/tire grooves/cracks, terrain relief, gravel pebbles, and corrugated W-beam guardrails.
4. **PBR Roughness & Metalness Maps:** `MeshPhysicalMaterial` clearcoat metallic car paint & reflective glass, matte tires & dry asphalt (`0.88`), glossy wet-asphalt sheen patches (`0.14`).
5. **Baked Contact AO:** soft radial AO shadow discs under car, all 4 wheels, every tree, every palm, and track-edge seam darkening.
6. **Emissive Maps:** headlights, reactive HDR brake bar & rear fog light, dashboard RPM indicator strip, glowing sector arches, sponsor/neon boards, streetlamp heads, lighthouse beacon.
7. **HDRI-Style Sky + Fog:** golden-hour Rayleigh/Mie atmospheric scattering sky dome baked via `PMREMGenerator` into `scene.environment` + warm `FogExp2` distance haze.
8. **Dynamic Car-Following Soft Shadows:** `PCFSoftShadowMap` (`2048x2048`) texel-snapped frustum following the player car across all 52.85 km.
9. **Volumetric Light Cones:** custom additive Fresnel GLSL cones on dual car headlights and pit/seaside streetlights.
10. **Layered Billowy Clouds:** animated FBM cloud layer drifting across the golden-hour sky dome with sunset rim lighting.
11. **Reflective Water & Wet Road:** animated sunset-reflective ocean shader with specular glitter path + wet-sheen low-roughness asphalt patches via PMREM env reflections.
12. **GPU Particle System (`src/particles.js`):** tire smoke, biome wheel spray (dust/snow/coastal water), guardrail scrape sparks, and toggleable `Hujan` rain streaks.
13. **Cloth Simulation:** vertex-shader wind waves on racing flags, pit lane awnings, and banners.
14. **Speed-Based Radial Motion Blur (`src/postfx.js`):** edge radial blur ramping smoothly toward `350 km/h`.
15. **ACES Filmic + Selective Bloom + Color Grading (`src/postfx.js`):** `UnrealBloomPass` (threshold `1.06`, strength `0.22`) + warm-highlight/cool-shadow grading & vignette + `OutputPass`.

## Verification
- `ui_audit.py --strict --json`: **passed (`0` issues)**
- Playwright WebGL QA (`1280×720` Drive, Orbit, Mountain, Forest, Beach+Rain, & `375×812` Mobile): **`0` console errors, `0` failed requests**
- Track metrics: `52.85 km`, `10:00 (600 s)` @ `350 km/h` max, `9–417 m` elevation, `9.5%` max grade, `0` self-intersections, `820` trees, `160` palms, `190` boulders.

## Run Locally
`python serve.py 8080` → `http://127.0.0.1:8080/`
