// =============================================================================
// Procedural Realism Vegetation & Stratified Rock Kit (Zero GLB / Zero CDN)
// Inspired by Nordic spruce alpha-masked bough cards, layered angular boulders,
// and curved wind-swaying procedural grass blade clumps.
// Renders thousands of lacy, sunlit, non-cone trees in minimal draw calls!
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/utils/BufferGeometryUtils.js';
import { tileableFBM } from './textures.js';

// =============================================================================
// 1. Feathery Alpha-Masked Spruce Bough Texture (lacy sky-filtering silhouette)
// =============================================================================
export function createSpruceBranchTexture(snowDusted = false) {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Deterministic PRNG
  let seed = snowDusted ? 99213 : 33417;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Central woody branch stem (bottom center y=248 -> tip y=14)
  ctx.strokeStyle = '#3b2b1f';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h - 6);
  ctx.quadraticCurveTo(w * 0.49, h * 0.52, w * 0.5, 16);
  ctx.stroke();

  // Draw dense radiating lateral twigs & individual feathery pine needles
  const rows = 26;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1); // 0 = trunk base, 1 = branch tip
    const py = (h - 18) * (1 - t) + 18;
    const span = (1.0 - t * 0.82) * (w * 0.46) * (0.85 + rand() * 0.25);

    for (const side of [-1, 1]) {
      const tipX = w * 0.5 + side * span;
      const tipY = py - span * (0.28 + rand() * 0.14);

      // Lateral twig
      ctx.strokeStyle = '#33251a';
      ctx.lineWidth = Math.max(1.5, 3.2 * (1 - t * 0.55));
      ctx.beginPath();
      ctx.moveTo(w * 0.5, py);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Richer feathery needle tufts along each lateral twig (still lacy edges!)
      const needles = Math.max(10, Math.round(28 * (1 - t * 0.45)));
      for (let n = 0; n < needles; n++) {
        const nt = n / needles;
        const bx = w * 0.5 + (tipX - w * 0.5) * nt;
        const by = py + (tipY - py) * nt;
        const nLen = (16 + rand() * 19) * (1 - t * 0.30);

        for (const s2 of [-1, 1]) {
          const ang = Math.atan2(tipY - py, tipX - w * 0.5) + s2 * (0.50 + rand() * 0.48);
          const nx = bx + Math.cos(ang) * nLen;
          const ny = by + Math.sin(ang) * nLen;

          // Darker AO near trunk, vibrant emerald/olive at sunlit tips
          const shade = 0.55 + 0.55 * Math.max(nt, t * 0.7);
          const R = Math.round((38 + rand() * 22) * shade);
          const G = Math.round((88 + rand() * 44) * shade);
          const B = Math.round((42 + rand() * 20) * shade);
          ctx.strokeStyle = `rgb(${R},${G},${B})`;
          ctx.lineWidth = 3.2 + rand() * 2.0;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(nx, ny);
          ctx.stroke();

          // Optional crisp snow dusting on upper-facing mountain spruce needles!
          if (snowDusted && rand() < 0.48 * (0.3 + nt * 0.7)) {
            ctx.strokeStyle = `rgba(232,240,248,${0.72 + rand() * 0.25})`;
            ctx.lineWidth = 2.4 + rand() * 1.5;
            ctx.beginPath();
            ctx.moveTo(bx, by - 1.2);
            ctx.lineTo(bx + (nx - bx) * 0.76, by + (ny - by) * 0.76 - 1.2);
            ctx.stroke();
          }
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// =============================================================================
// 2. Lacy Broadleaf Oak Bough Texture
// =============================================================================
export function createLeafClusterTexture() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, s, s);

  let seed = 77109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Thin forked twigs inside canopy
  ctx.strokeStyle = '#3b2d20';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(s * 0.5, s * 0.92);
  ctx.lineTo(s * 0.5, s * 0.36);
  ctx.moveTo(s * 0.5, s * 0.66);
  ctx.lineTo(s * 0.24, s * 0.34);
  ctx.moveTo(s * 0.5, s * 0.62);
  ctx.lineTo(s * 0.78, s * 0.32);
  ctx.stroke();

  // Organic layered leaf silhouettes with sky gaps
  for (let i = 0; i < 85; i++) {
    const a = rand() * Math.PI * 2;
    const rad = Math.pow(rand(), 0.62) * (s * 0.39);
    const lx = s * 0.5 + Math.cos(a) * rad;
    const ly = s * 0.48 + Math.sin(a) * rad * 0.92;
    const rx = 10 + rand() * 13;
    const ry = 6 + rand() * 9;
    const rot = rand() * Math.PI;
    const sunLift = Math.max(0, 1 - ly / s);
    const R = Math.round(42 + sunLift * 46 + rand() * 18);
    const G = Math.round(82 + sunLift * 54 + rand() * 24);
    const B = Math.round(30 + sunLift * 20 + rand() * 14);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${R},${G},${B})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// =============================================================================
// 3. Detailed Multi-Whorl Nordic Spruce Tree Geometry (Trunk + ~46 Bough Cards)
// =============================================================================
export function createSpruceGeometries() {
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.72, 22.0, 6);
  trunkGeo.translate(0, 10.6, 0);

  const cards = [];
  const tiers = [
    { y: 4.0,  len: 8.4, wid: 7.4, count: 6, droop: 1.08 },
    { y: 6.4,  len: 7.8, wid: 6.8, count: 6, droop: 1.04 },
    { y: 8.8,  len: 7.0, wid: 6.2, count: 6, droop: 0.98 },
    { y: 11.2, len: 6.2, wid: 5.5, count: 6, droop: 0.94 },
    { y: 13.4, len: 5.2, wid: 4.8, count: 5, droop: 0.88 },
    { y: 15.6, len: 4.4, wid: 4.0, count: 5, droop: 0.82 },
    { y: 17.8, len: 3.4, wid: 3.2, count: 4, droop: 0.74 },
    { y: 19.8, len: 2.4, wid: 2.4, count: 4, droop: 0.60 },
  ];

  let angleSeed = 0;
  for (const tier of tiers) {
    angleSeed += 0.42;
    for (let k = 0; k < tier.count; k++) {
      const yaw = angleSeed + (k / tier.count) * Math.PI * 2 + Math.sin(k * 2.1 + tier.y) * 0.14;
      const g = new THREE.PlaneGeometry(tier.wid, tier.len, 1, 2);
      // Pivot at trunk base of branch (bottom center) + gentle downward curve along tip!
      g.translate(0, tier.len * 0.48, 0);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const py = pos.getY(i);
        const norm = py / tier.len;
        // Subtle natural droop bow on outer needle tips
        pos.setZ(i, pos.getZ(i) + norm * norm * 0.75);
      }
      g.rotateX(tier.droop);
      g.rotateY(yaw);
      g.translate(0, tier.y, 0);
      g.computeVertexNormals();
      cards.push(g);
    }
  }

  // Crown spire tip crossed cards
  for (let c = 0; c < 2; c++) {
    const g = new THREE.PlaneGeometry(1.5, 3.0, 1, 1);
    g.translate(0, 1.4, 0);
    g.rotateY(c * Math.PI * 0.5);
    g.translate(0, 20.8, 0);
    g.computeVertexNormals();
    cards.push(g);
  }

  const foliageGeo = mergeGeometries(cards, false);
  cards.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

// =============================================================================
// 4. Detailed Broadleaf Oak Geometry (Forked Trunk + 14 Layered Leaf Cards)
// =============================================================================
export function createBroadleafGeometries() {
  const parts = [];
  const mainTrunk = new THREE.CylinderGeometry(0.32, 0.78, 7.6, 6);
  mainTrunk.translate(0, 3.6, 0);
  parts.push(mainTrunk);

  const b1 = new THREE.CylinderGeometry(0.16, 0.28, 4.8, 5);
  b1.translate(0, 2.2, 0); b1.rotateZ(0.55); b1.rotateY(0.4); b1.translate(0, 5.2, 0);
  parts.push(b1);

  const b2 = new THREE.CylinderGeometry(0.16, 0.28, 4.6, 5);
  b2.translate(0, 2.1, 0); b2.rotateZ(-0.58); b2.rotateY(2.2); b2.translate(0, 5.0, 0);
  parts.push(b2);

  const b3 = new THREE.CylinderGeometry(0.15, 0.26, 4.4, 5);
  b3.translate(0, 2.0, 0); b3.rotateZ(0.52); b3.rotateY(4.3); b3.translate(0, 5.4, 0);
  parts.push(b3);

  const trunkGeo = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());

  const cards = [];
  const clusterOffsets = [
    [0, 9.2, 0, 7.6],
    [2.8, 8.2, 1.2, 6.2],
    [-2.7, 8.0, 1.4, 6.4],
    [0.8, 8.4, -2.8, 6.2],
    [-1.4, 8.6, 2.6, 5.8],
    [2.0, 10.6, -1.0, 5.6],
    [-1.8, 10.8, -0.8, 5.8],
  ];
  for (const [cx, cy, cz, sz] of clusterOffsets) {
    for (let k = 0; k < 2; k++) {
      const g = new THREE.PlaneGeometry(sz, sz * 0.88, 1, 1);
      g.rotateX((k === 0 ? 0.22 : -0.18));
      g.rotateY(k * Math.PI * 0.5 + cx * 0.4 + cz * 0.3);
      g.translate(cx, cy, cz);
      g.computeVertexNormals();
      cards.push(g);
    }
  }
  const foliageGeo = mergeGeometries(cards, false);
  cards.forEach((g) => g.dispose());
  return { trunkGeo, foliageGeo };
}

// =============================================================================
// 5. Procedural Multi-Blade Curved Grass Clump Geometry (Real 3D blades!)
// =============================================================================
export function createGrassClumpGeometry() {
  const blades = [];
  const bladeCount = 6;
  const segs = 3;

  for (let b = 0; b < bladeCount; b++) {
    const yaw = (b / bladeCount) * Math.PI * 2 + Math.sin(b * 3.7) * 0.35;
    const h = 2.0 + (b % 3) * 0.55;
    const w = 0.28 + (b % 2) * 0.08;
    const bend = 0.72 + (b % 3) * 0.34;
    const rootR = 0.25 + (b % 2) * 0.28;

    const positions = [];
    const colors = [];
    const indices = [];
    const rootCol = new THREE.Color(0x1f3d1c); // dark AO base
    const tipCol = new THREE.Color(0x88b84c);  // warm sunlit tip
    const tmp = new THREE.Color();

    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const bw = w * (1 - t * 0.92); // taper smoothly to sharp tip
      const py = h * t;
      const pz = bend * t * t;
      tmp.lerpColors(rootCol, tipCol, t);

      if (s < segs) {
        positions.push(-bw * 0.5, py, pz, bw * 0.5, py, pz);
        colors.push(tmp.r, tmp.g, tmp.b, tmp.r, tmp.g, tmp.b);
      } else {
        positions.push(0, py, pz);
        colors.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (let s = 0; s < segs - 1; s++) {
      const i = s * 2;
      indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
    }
    const last = (segs - 1) * 2;
    indices.push(last, last + 1, last + 2);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.rotateY(yaw);
    g.translate(Math.sin(yaw) * rootR, 0, Math.cos(yaw) * rootR);
    g.computeVertexNormals();
    blades.push(g);
  }

  const clump = mergeGeometries(blades, false);
  blades.forEach((g) => g.dispose());
  return clump;
}

// Foliage Material with AlphaTest + Golden-Hour Subsurface Backlight + Gentle Wind Sway!
export function createFoliageMaterial(map, timeUniform, sunDir, sssTint = 0xa8cf68) {
  const mat = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.28,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uSunDir = { value: sunDir };
    shader.uniforms.uSssTint = { value: new THREE.Color(sssTint) };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float swayAmt = clamp((position.y - 3.0) * 0.018, 0.0, 0.42);
         transformed.x += sin(uTime * 1.45 + position.y * 0.4 + position.z * 0.35) * swayAmt;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uSunDir;
         uniform vec3 uSssTint;`
      )
      .replace(
        '#include <dithering_fragment>',
        `// Subtle backlit subsurface translucency when sun shines through foliage
         float sss = pow(max(dot(normalize(-vViewPosition), uSunDir), 0.0), 3.0) * 0.22;
         gl_FragColor.rgb += uSssTint * sss;
         #include <dithering_fragment>`
      );
  };
  return mat;
}

// Wind-swaying vertex-colored procedural grass blade material
export function createGrassBladeMaterial(timeUniform) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.0,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float gFlex = clamp(position.y / 2.2, 0.0, 1.0);
         #ifdef USE_INSTANCING
           float phase = instanceMatrix[3][0] * 0.08 + instanceMatrix[3][2] * 0.08;
         #else
           float phase = 0.0;
         #endif
         transformed.x += sin(uTime * 2.1 + phase) * 0.34 * gFlex * gFlex;
         transformed.z += cos(uTime * 1.7 + phase * 1.3) * 0.18 * gFlex * gFlex;`
      );
  };
  return mat;
}

// =============================================================================
// 6. Angular Stratified Granite Boulder Geometry (dark moss AO -> rock -> snow/dust cap!)
// =============================================================================
export function createStratifiedBoulderGeo() {
  const geo = new THREE.IcosahedronGeometry(6.5, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n1 = tileableFBM((x + 15) * 0.075, (z + 15) * 0.075, 4, 3, 41);
    const ridge = 1.0 - Math.abs(tileableFBM((x + 7) * 0.12, (y + 11) * 0.12, 4, 2, 83) * 2.0 - 1.0);
    // Flatten underside slightly + angular stratified rock ledges
    const strata = Math.sin(y * 0.65) * 0.07;
    const disp = 0.70 + n1 * 0.42 + ridge * 0.24 + strata;
    let ny = y * (0.62 + n1 * 0.28);
    if (ny < -2.6) ny *= 0.55;
    pos.setXYZ(i, x * disp * 1.15, ny, z * disp);
  }
  geo.computeVertexNormals();

  // Bake vertex colors: dark mossy/AO base -> slate granite -> light dust/snow cap on top faces
  const norms = geo.attributes.normal;
  const cols = new Float32Array(pos.count * 3);
  const cBase = new THREE.Color(0x2d3238);
  const cRock = new THREE.Color(0x646b75);
  const cTop = new THREE.Color(0x9aa3ad);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const up = norms.getY(i);
    const h = Math.max(0, Math.min(1, (pos.getY(i) + 3.5) / 8.5));
    if (up < 0.25) {
      tmp.lerpColors(cBase, cRock, Math.max(0, h * 0.85));
    } else if (up < 0.68) {
      tmp.lerpColors(cRock, cTop, (up - 0.25) / 0.43 * 0.65);
    } else {
      tmp.lerpColors(cRock, cTop, Math.min(1, 0.55 + (up - 0.68) * 1.4));
    }
    cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}
