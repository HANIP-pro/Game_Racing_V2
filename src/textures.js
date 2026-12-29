// =============================================================================
// Procedural Multi-Octave FBM Noise, Normal Maps, PBR Roughness/Metalness,
// Contact AO & Emissive CanvasTexture Generator (Zero external images / CDN)
// =============================================================================
import * as THREE from 'three';

function hash2(ix, iy, period, seed) {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  let n = x * 374761393 + y * 668265263 + seed * 1442695041;
  n = (n ^ (n >> 13)) * 1274126177;
  return ((n ^ (n >> 16)) >>> 0) / 4294967296;
}

function tileableValueNoise(x, y, freq, seed) {
  const fx = x * freq;
  const fy = y * freq;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = fx - ix;
  const ty = fy - iy;
  const ux = tx * tx * (3 - 2 * tx);
  const uy = ty * ty * (3 - 2 * ty);
  const a = hash2(ix, iy, freq, seed);
  const b = hash2(ix + 1, iy, freq, seed);
  const c = hash2(ix, iy + 1, freq, seed);
  const d = hash2(ix + 1, iy + 1, freq, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function tileableFBM(u, v, baseFreq = 8, octaves = 4, seed = 1) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let freq = baseFreq;
  for (let o = 0; o < octaves; o++) {
    sum += tileableValueNoise(u, v, freq, seed + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

// Convert a tileable scalar height array [0..1] into a tangent-space normal DataTexture
function heightToNormalTexture(height, size, strength = 2.6, repeatX = 1, repeatY = 1) {
  const data = new Uint8Array(size * size * 4);
  const get = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = get(x - 1, y);
      const hR = get(x + 1, y);
      const hD = get(x, y - 1);
      const hU = get(x, y + 1);
      let nx = (hL - hR) * strength;
      let ny = (hD - hU) * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function makeCanvasDataTexture(data, size, isSRGB = false, repeatX = 1, repeatY = 1) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// =============================================================================
// 1. Asphalt PBR Bundle (Albedo + AO seams + Cracks + Normal + Wet Roughness)
// =============================================================================
export function createAsphaltPBR() {
  const size = 256;
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const coarse = tileableFBM(u, v, 8, 4, 11);
      const grain = tileableFBM(u, v, 32, 3, 29);
      const wetPatch = tileableFBM(u, v, 4, 3, 73);

      // Subtle depressed tire tracks along racing lanes (u ~ 0.32 and 0.68)
      const tireL = Math.exp(-(((u - 0.31) / 0.085) ** 2));
      const tireR = Math.exp(-(((u - 0.69) / 0.085) ** 2));
      const tireGroove = Math.max(tireL, tireR);

      // Fine hairline cracks via ridged noise
      const ridge = 1.0 - Math.abs(tileableFBM(u, v, 6, 3, 97) * 2.0 - 1.0);
      const crack = ridge > 0.935 ? (ridge - 0.935) / 0.065 : 0.0;

      // Wet sheen patch in outer depressions (creates stunning specular reflections!)
      const isWet = wetPatch > 0.61 ? Math.min(1, (wetPatch - 0.61) / 0.14) : 0.0;

      // Edge AO darkening near kerbs/guardrail seam
      const edgeAO = 1.0 - Math.pow(Math.abs(u - 0.5) * 2.0, 4.0) * 0.38;

      let base = 54 + coarse * 26 + grain * 20;
      base -= tireGroove * 14;       // rubber darkening
      base -= crack * 26;            // dark hairline crack
      base *= edgeAO;                // baked seam AO
      base *= 1.0 - isWet * 0.30;    // wet asphalt looks deeper/darker

      // Crisp white edge lines & dashed center line
      let r = base, g = base + 2, b = base + 6;
      const inEdgeLine = (u > 0.03 && u < 0.056) || (u > 0.944 && u < 0.97);
      const inCenterDash = Math.abs(u - 0.5) < 0.011 && (v % 0.5) < 0.22;
      if (inEdgeLine) {
        r = 236; g = 240; b = 244;
      } else if (inCenterDash) {
        r = 212; g = 218; b = 226;
      }

      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(0, Math.min(255, Math.round(r)));
      albedo[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      albedo[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      albedo[idx + 3] = 255;

      // Roughness: dry matte (~0.88), rubber groove (~0.62), wet puddles (~0.14!)
      let roughVal = 0.88 - tireGroove * 0.22 - isWet * 0.72 + (grain - 0.5) * 0.10;
      if (inEdgeLine) roughVal = 0.55;
      roughVal = Math.max(0.11, Math.min(0.98, roughVal));
      const rv = Math.round(roughVal * 255);
      rough[idx] = rv;
      rough[idx + 1] = rv;
      rough[idx + 2] = rv;
      rough[idx + 3] = 255;

      height[y * size + x] =
        0.55 + (grain - 0.5) * 0.34 + (coarse - 0.5) * 0.16 - tireGroove * 0.22 - crack * 0.55;
    }
  }

  const map = makeCanvasDataTexture(albedo, size, true, 1, 1);
  map.wrapS = THREE.ClampToEdgeWrapping;
  const roughnessMap = makeCanvasDataTexture(rough, size, false, 1, 1);
  roughnessMap.wrapS = THREE.ClampToEdgeWrapping;
  const normalMap = heightToNormalTexture(height, size, 3.2, 1, 1);
  normalMap.wrapS = THREE.ClampToEdgeWrapping;

  return { map, roughnessMap, normalMap };
}

// =============================================================================
// 2. Terrain FBM Detail Bundle (Albedo grain + Normal relief + Roughness)
// =============================================================================
export function createTerrainPBR() {
  const size = 256;
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const f1 = tileableFBM(u, v, 8, 4, 21);
      const f2 = tileableFBM(u, v, 24, 3, 53);
      // High-key neutral tint so vertexColors keep full biome saturation!
      const shade = 192 + f1 * 38 + (f2 - 0.5) * 32;
      const warm = (f1 - 0.5) * 14;
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(0, Math.min(255, Math.round(shade + warm)));
      albedo[idx + 1] = Math.max(0, Math.min(255, Math.round(shade + 4)));
      albedo[idx + 2] = Math.max(0, Math.min(255, Math.round(shade - warm * 0.6)));
      albedo[idx + 3] = 255;

      const rv = Math.round(Math.max(0.55, Math.min(0.98, 0.86 + (f2 - 0.5) * 0.24)) * 255);
      rough[idx] = rv; rough[idx + 1] = rv; rough[idx + 2] = rv; rough[idx + 3] = 255;
      height[y * size + x] = f1 * 0.6 + f2 * 0.4;
    }
  }

  return {
    map: makeCanvasDataTexture(albedo, size, true, 48, 48),
    roughnessMap: makeCanvasDataTexture(rough, size, false, 48, 48),
    normalMap: heightToNormalTexture(height, size, 2.2, 48, 48),
  };
}

// =============================================================================
// 3. Gravel Shoulder PBR Bundle
// =============================================================================
export function createShoulderPBR() {
  const size = 128;
  const albedo = new Uint8Array(size * size * 4);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const pebble = tileableFBM(u, v, 16, 3, 67);
      const base = 112 + (pebble - 0.5) * 68;
      const idx = (y * size + x) * 4;
      albedo[idx] = Math.max(0, Math.min(255, Math.round(base + 14)));
      albedo[idx + 1] = Math.max(0, Math.min(255, Math.round(base + 6)));
      albedo[idx + 2] = Math.max(0, Math.min(255, Math.round(base - 14)));
      albedo[idx + 3] = 255;
      height[y * size + x] = pebble;
    }
  }
  return {
    map: makeCanvasDataTexture(albedo, size, true, 2, 1),
    normalMap: heightToNormalTexture(height, size, 3.0, 2, 1),
  };
}

// =============================================================================
// 4. Soft Radial Ambient Occlusion Contact Shadow Texture
// =============================================================================
export function createContactAOTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// 5. Corrugated Metal Guardrail Normal Map
// =============================================================================
export function createGuardrailNormalMap() {
  const size = 64;
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    // Classic W-beam corrugated highway guardrail profile
    const wave = Math.sin(v * Math.PI * 4) * 0.5 + 0.5;
    for (let x = 0; x < size; x++) {
      height[y * size + x] = wave;
    }
  }
  return heightToNormalTexture(height, size, 4.0, 120, 1);
}

// =============================================================================
// 6. Emissive Sponsor / Neon Board Texture
// =============================================================================
export function createSponsorTexture(label, accentHex = '#ef4444') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 24, 18, 80);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 266, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
