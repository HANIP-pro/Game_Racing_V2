// =============================================================================
// Procedural 3D Multi-Biome Circuit World Builder (AAA Visual Upgrade)
// - HDRI-style Golden Hour atmospheric scattering sky + animated billowy clouds
// - PMREMGenerator sky environment map for metallic car, glass, water & wet road
// - Multi-octave FBM textures, Sobel normal maps, PBR roughness/metalness
// - Baked Contact AO under trees, palms, boulders, car & track edges
// - Multi-tier pine trees, curved palms, sculpted FBM rocks, detailed pit/tower
// - W-beam corrugated guardrails + steel H-posts + arched volumetric lamp poles
// - Vertex-shader cloth simulation on flags, sponsor banners & pit awnings
// - Animated sunset-reflective ocean shader
// =============================================================================
import * as THREE from 'three';
import { ROAD_WIDTH, BARRIER_OFFSET } from './trackData.js';
import {
  createAsphaltPBR,
  createTerrainPBR,
  createShoulderPBR,
  createContactAOTexture,
  createGuardrailNormalMap,
  createSponsorTexture,
  tileableFBM,
} from './textures.js';
import {
  createSpruceBranchTexture,
  createLeafClusterTexture,
  createSpruceGeometries,
  createBroadleafGeometries,
  createGrassClumpGeometry,
  createFoliageMaterial,
  createGrassBladeMaterial,
  createStratifiedBoulderGeo,
} from './vegetation.js';

function createCheckeredTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 64; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = ((x / 16 + y / 16) % 2 === 0) ? '#f8fafc' : '#111827';
      ctx.fillRect(x, y, 16, 16);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSectorBannerTexture(code, name, color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090f1d';
  ctx.fillRect(0, 0, 512, 112);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(0, 94, 512, 18);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${code} • ${name.toUpperCase()}`, 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBoardTexture(text) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 50px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =============================================================================
// 1. Procedural Dynamic Atmospheric Scattering Sky + Stars + FBM Clouds
// =============================================================================
const SUN_DIR = new THREE.Vector3(-0.66, 0.24, 0.71).normalize();

const TIME_PRESETS = {
  morning: {
    sunDir: new THREE.Vector3(0.76, 0.26, 0.59).normalize(),
    zenith: 0x1d4f8c, midSky: 0x6ea4d6, horizon: 0xf7cbb0,
    sunColor: 0xffe4b8, sunInt: 2.35, sunGlow: 0xffd09a,
    hemiSky: 0xcbe4ff, hemiGround: 0x5c5b49, hemiInt: 1.05,
    fillColor: 0x99c6ff, fillInt: 0.72,
    cloudShadow: 0x62708a, cloudRim: 0xfff0dc,
    fogColor: 0xe6cbb8, fogDensity: 0.00032, nightMix: 0.0,
    exposure: 1.08,
  },
  noon: {
    sunDir: new THREE.Vector3(0.24, 0.86, 0.44).normalize(),
    zenith: 0x1452a3, midSky: 0x5ca4e8, horizon: 0xcbe6fb,
    sunColor: 0xffffff, sunInt: 2.85, sunGlow: 0xfff6dc,
    hemiSky: 0xdff1ff, hemiGround: 0x6e6a55, hemiInt: 1.25,
    fillColor: 0xb7d8ff, fillInt: 0.85,
    cloudShadow: 0x8ea4be, cloudRim: 0xffffff,
    fogColor: 0xc4ddf0, fogDensity: 0.00017, nightMix: 0.0,
    exposure: 1.06,
  },
  sunset: {
    sunDir: new THREE.Vector3(-0.66, 0.24, 0.71).normalize(),
    zenith: 0x173875, midSky: 0x528ac7, horizon: 0xf5ab70,
    sunColor: 0xffdca6, sunInt: 2.55, sunGlow: 0xffa352,
    hemiSky: 0xaad6ff, hemiGround: 0x5c5342, hemiInt: 1.05,
    fillColor: 0x88b8ff, fillInt: 0.72,
    cloudShadow: 0x5c6685, cloudRim: 0xffe0bd,
    fogColor: 0xd8a882, fogDensity: 0.00024, nightMix: 0.0,
    exposure: 1.06,
  },
  night: {
    sunDir: new THREE.Vector3(-0.48, 0.42, -0.76).normalize(),
    zenith: 0x050c1f, midSky: 0x0f2247, horizon: 0x243e66,
    sunColor: 0xbcd8ff, sunInt: 1.32, sunGlow: 0x8cc0ff,
    hemiSky: 0x4b74b5, hemiGround: 0x1f2d45, hemiInt: 1.18,
    fillColor: 0x4672b0, fillInt: 0.85,
    cloudShadow: 0x14223d, cloudRim: 0x486d9e,
    fogColor: 0x1a2e4d, fogDensity: 0.00028, nightMix: 1.0,
    exposure: 1.34,
  },
};

function buildSkyDome(timeUniform, envUniforms = null) {
  const skyGeo = new THREE.SphereGeometry(14500, 40, 24);
  const uniforms = envUniforms || {
    uTime: timeUniform,
    uSunDir: { value: SUN_DIR.clone() },
    uZenith: { value: new THREE.Color(TIME_PRESETS.sunset.zenith) },
    uMidSky: { value: new THREE.Color(TIME_PRESETS.sunset.midSky) },
    uHorizon: { value: new THREE.Color(TIME_PRESETS.sunset.horizon) },
    uSunGlow: { value: new THREE.Color(TIME_PRESETS.sunset.sunGlow) },
    uCloudShadow: { value: new THREE.Color(TIME_PRESETS.sunset.cloudShadow) },
    uCloudRim: { value: new THREE.Color(TIME_PRESETS.sunset.cloudRim) },
    uNightMix: { value: 0.0 },
    uOvercast: { value: 0.0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uSunGlow;
      uniform vec3 uCloudShadow;
      uniform vec3 uCloudRim;
      uniform float uNightMix;
      uniform float uOvercast;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);

        vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, h));
        col = mix(col, uZenith, smoothstep(0.18, 0.82, h));

        // Sun / Moon Mie scattering glow & disc (dimmed during heavy overcast/fog)
        float vis = 1.0 - uOvercast * 0.72;
        float sunAmt = max(dot(d, uSunDir), 0.0);
        col += uSunGlow * pow(sunAmt, 10.0) * (0.48 * (1.0 - 0.55 * uNightMix)) * vis;
        col += mix(vec3(1.0, 0.90, 0.68), vec3(0.76, 0.88, 1.0), uNightMix) * pow(sunAmt, 42.0) * 0.62 * vis;
        col += mix(vec3(1.0, 0.96, 0.88), vec3(0.88, 0.94, 1.0), uNightMix) * pow(sunAmt, mix(480.0, 820.0, uNightMix)) * 1.9 * vis;

        // Subtle procedural twinkling stars at night
        if (uNightMix > 0.05 && d.y > 0.06) {
          vec2 sg = floor(d.xz / (d.y + 0.35) * 180.0);
          float sh = hash(sg);
          if (sh > 0.992) {
            float tw = 0.65 + 0.35 * sin(uTime * 3.0 + sh * 900.0);
            col += vec3(0.88, 0.94, 1.0) * tw * uNightMix * smoothstep(0.06, 0.28, d.y) * (1.0 - uOvercast * 0.85);
          }
        }

        // Layered billowy FBM clouds drifting gently in wind
        if (d.y > 0.025) {
          vec2 cuv = d.xz / (d.y + 0.16) * 1.35;
          float c1 = fbm(cuv + vec2(uTime * 0.006, uTime * 0.003));
          float c2 = fbm(cuv * 2.1 - vec2(uTime * 0.004, 0.0));
          float density = smoothstep(mix(0.46, 0.24, uOvercast), 0.78, c1 * 0.72 + c2 * 0.36);
          float horizonFade = smoothstep(0.025, 0.18, d.y);
          vec3 cloudCol = mix(uCloudShadow, uCloudRim, smoothstep(0.35, 0.85, c2 + sunAmt * 0.35));
          col = mix(col, cloudCol, density * horizonFade * mix(0.76, 0.92, uOvercast));
        }

        // Weather overcast haze tint
        vec3 hazeCol = mix(uHorizon, vec3(0.70, 0.75, 0.82), 0.55 * (1.0 - uNightMix));
        col = mix(col, hazeCol, uOvercast * 0.42);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

// Animated Reflective Ocean Shader (sunset sky reflection + sun glitter path!)
function buildOcean(timeUniform) {
  const geo = new THREE.PlaneGeometry(24000, 24000, 1, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: timeUniform,
      uSunDir: { value: SUN_DIR },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec2 p = vWorldPos.xz * 0.015;
        float w1 = sin(p.x * 1.4 + uTime * 1.2) * cos(p.y * 1.1 - uTime * 0.8);
        float w2 = sin(p.x * 2.8 - p.y * 2.3 + uTime * 1.8) * 0.5;
        vec3 N = normalize(vec3((w1 + w2) * 0.045, 1.0, (w1 - w2) * 0.045));

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 deepWater = vec3(0.02, 0.24, 0.38);
        vec3 skyRefl = mix(vec3(0.95, 0.68, 0.45), vec3(0.28, 0.54, 0.80), clamp(reflect(-V, N).y * 2.2, 0.0, 1.0));
        vec3 col = mix(deepWater, skyRefl, clamp(0.18 + fresnel * 0.82, 0.0, 1.0));

        // Glowing sunset specular glitter path across the ocean!
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 180.0);
        col += vec3(1.0, 0.86, 0.62) * spec * 1.5;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.0;
  return mesh;
}

// Lightweight vertex-shader cloth wave material (flags, banners, pit awnings)
function createClothMaterial(map, timeUniform, tint = 0xffffff, windAmp = 0.45) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: map },
      uTime: timeUniform,
      uTint: { value: new THREE.Color(tint) },
      uAmp: { value: windAmp },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uAmp;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float pinned = uv.x; // pin left edge at flag pole / mount
        float wave = sin(uv.x * 7.0 - uTime * 5.2 + uv.y * 2.5) * uAmp * pinned;
        float ripple = cos(uv.x * 13.0 - uTime * 7.4) * (uAmp * 0.25) * pinned;
        pos.z += wave + ripple;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        gl_FragColor = vec4(tex.rgb * uTint, 1.0);
      }
    `,
  });
}

function createFlagTexture(variant = 'rainbow') {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  if (variant === 'rainbow') {
    // Festive diagonal motorsport stripes (cyan / magenta / lime / amber — zero national flag resemblance!)
    const cols = ['#00e0ff', '#ec4899', '#84cc16', '#f59e0b', '#8b5cf6'];
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 128, 64);
    const sw = 30;
    for (let i = -2; i < 7; i++) {
      ctx.fillStyle = cols[((i % cols.length) + cols.length) % cols.length];
      ctx.beginPath();
      ctx.moveTo(i * sw, 64);
      ctx.lineTo(i * sw + sw, 64);
      ctx.lineTo(i * sw + sw + 28, 0);
      ctx.lineTo(i * sw + 28, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Vibrant neon-accent racing checkered pennant
    const cols = ['#a855f7', '#14b8a6', '#facc15', '#38bdf8'];
    for (let y = 0; y < 64; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        const alt = ((x / 16 + y / 16) % 2) === 0;
        ctx.fillStyle = alt ? '#0f172a' : cols[((x / 16) + (y / 16) * 2) % cols.length];
        ctx.fillRect(x, y, 16, 16);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStreetlightCone(height = 11.5) {
  const geo = new THREE.ConeGeometry(6.8, height, 12, 1, true);
  geo.translate(0, -height * 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(0xffdfa6) },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormV;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vView = -mv.xyz;
        vNormV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormV;
      varying vec3 vView;
      void main() {
        float fres = pow(abs(dot(vNormV, normalize(vView))), 1.4);
        float vertical = smoothstep(0.0, 0.9, vUv.y);
        gl_FragColor = vec4(uColor, fres * vertical * 0.095);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

// Helper: FBM-perturbed sculpted boulder geometry
function createSculptedBoulderGeo() {
  const geo = new THREE.IcosahedronGeometry(6.5, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = tileableFBM((x + 12) * 0.08, (z + 12) * 0.08, 4, 3, 41);
    const disp = 0.72 + n * 0.55;
    pos.setXYZ(i, x * disp, y * (0.68 + n * 0.35), z * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

function getEdgePoint(s, offset) {
  return {
    x: s.x + s.rx * offset,
    y: s.y + offset * Math.tan(s.banking),
    z: s.z + s.rz * offset,
  };
}

function buildRibbonGeometry(samples, leftOffset, rightOffset, yOffset, uTileScale, vDistScale, colorFn = null) {
  const M = samples.length;
  const positions = new Float32Array((M + 1) * 2 * 3);
  const uvs = new Float32Array((M + 1) * 2 * 2);
  const colors = colorFn ? new Float32Array((M + 1) * 2 * 3) : null;
  const indices = new Uint32Array(M * 6);

  let cumD = 0;
  for (let i = 0; i <= M; i++) {
    const s = samples[i % M];
    if (i > 0) {
      const p = samples[i - 1];
      cumD += Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z);
    }
    const L = getEdgePoint(s, leftOffset);
    const R = getEdgePoint(s, rightOffset);
    const vi = i * 2;
    positions[vi * 3] = L.x; positions[vi * 3 + 1] = L.y + yOffset; positions[vi * 3 + 2] = L.z;
    positions[(vi + 1) * 3] = R.x; positions[(vi + 1) * 3 + 1] = R.y + yOffset; positions[(vi + 1) * 3 + 2] = R.z;

    const vCoord = cumD / vDistScale;
    uvs[vi * 2] = 0; uvs[vi * 2 + 1] = vCoord;
    uvs[(vi + 1) * 2] = uTileScale; uvs[(vi + 1) * 2 + 1] = vCoord;

    if (colors) {
      const c = colorFn(s, i % M);
      colors[vi * 3] = c.r; colors[vi * 3 + 1] = c.g; colors[vi * 3 + 2] = c.b;
      colors[(vi + 1) * 3] = c.r; colors[(vi + 1) * 3 + 1] = c.g; colors[(vi + 1) * 3 + 2] = c.b;
    }

    if (i < M) {
      const a = vi, b = vi + 1, c = vi + 2, d = vi + 3, ii = i * 6;
      // CCW winding from above so normals point +Y UP (enables FrontSide culling!)
      indices[ii] = a; indices[ii + 1] = b; indices[ii + 2] = c;
      indices[ii + 3] = b; indices[ii + 4] = d; indices[ii + 5] = c;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

function buildWallGeometry(samples, offset, height, yBase = -0.5, colorFn = null) {
  const M = samples.length;
  const positions = new Float32Array((M + 1) * 2 * 3);
  const uvs = new Float32Array((M + 1) * 2 * 2);
  const colors = colorFn ? new Float32Array((M + 1) * 2 * 3) : null;
  const indices = new Uint32Array(M * 6);

  for (let i = 0; i <= M; i++) {
    const s = samples[i % M];
    const p = getEdgePoint(s, offset);
    const vi = i * 2;
    positions[vi * 3] = p.x; positions[vi * 3 + 1] = p.y + yBase; positions[vi * 3 + 2] = p.z;
    positions[(vi + 1) * 3] = p.x; positions[(vi + 1) * 3 + 1] = p.y + height; positions[(vi + 1) * 3 + 2] = p.z;
    uvs[vi * 2] = i / M; uvs[vi * 2 + 1] = 0;
    uvs[(vi + 1) * 2] = i / M; uvs[(vi + 1) * 2 + 1] = 1;

    if (colors) {
      const col = colorFn(s, i % M);
      colors[vi * 3] = col.r; colors[vi * 3 + 1] = col.g; colors[vi * 3 + 2] = col.b;
      colors[(vi + 1) * 3] = col.r; colors[(vi + 1) * 3 + 1] = col.g; colors[(vi + 1) * 3 + 2] = col.b;
    }

    if (i < M) {
      const a = vi, b = vi + 1, c = vi + 2, d = vi + 3, ii = i * 6;
      indices[ii] = a; indices[ii + 1] = b; indices[ii + 2] = c;
      indices[ii + 3] = b; indices[ii + 4] = d; indices[ii + 5] = c;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

function buildOverheadArch(sample, labelCode, labelName, colorHex, spanWidth) {
  const group = new THREE.Group();
  group.position.set(sample.x, sample.y, sample.z);
  group.rotation.y = Math.atan2(sample.tx, sample.tz);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.32 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 2.2,
  });

  const half = spanWidth * 0.5;
  const h = 11.5;
  const pillarGeo = new THREE.BoxGeometry(1.7, h + 1.8, 1.9);
  const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
  leftPillar.position.set(-half, h * 0.5 - 0.9, 0);
  leftPillar.castShadow = true;
  const rightPillar = leftPillar.clone();
  rightPillar.position.x = half;
  group.add(leftPillar, rightPillar);

  const bannerTex = createSectorBannerTexture(labelCode, labelName, colorHex);
  const beamMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    emissiveMap: bannerTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.85,
    roughness: 0.35,
  });
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(spanWidth + 2.6, 3.2, 1.6),
    [pillarMat, pillarMat, pillarMat, pillarMat, beamMat, beamMat]
  );
  beam.position.set(0, h - 0.6, 0);
  beam.castShadow = true;
  group.add(beam);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 3.0, 0.36, 1.85), accentMat);
  strip.position.set(0, h + 1.1, 0);
  group.add(strip);
  return group;
}

function buildGrandstand(length, rows = 6, colorHex = 0x334155) {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65, metalness: 0.22 });
  const foundMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88, metalness: 0.08 });
  const seatColors = [0xef4444, 0x3b82f6, 0xf8fafc, 0xf59e0b];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.32 });

  // Deep concrete foundation skirt so stands never float on slopes
  const deckDepth = rows * 2.5 + 3.6;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(length + 1.2, 20.0, deckDepth), foundMat);
  plinth.position.set(0, -9.2, -rows * 1.2 - 0.6);
  plinth.receiveShadow = true;
  group.add(plinth);

  for (let r = 0; r < rows; r++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(length, 1.6, 2.8),
      new THREE.MeshStandardMaterial({ color: seatColors[r % seatColors.length], roughness: 0.7 })
    );
    step.position.set(0, 1.2 + r * 1.45, -r * 2.4);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(length, rows * 1.5 + 3.2, 1.2), baseMat);
  backWall.position.set(0, (rows * 1.5 + 2.2) * 0.5, -rows * 2.4 - 0.8);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 4, 0.85, rows * 2.5 + 6), roofMat);
  roof.position.set(0, rows * 1.5 + 3.9, -rows * 1.1);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  group.add(backWall, roof);

  // Support truss columns
  for (let x = -length * 0.46; x <= length * 0.46; x += length / 5) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, rows * 1.5 + 4.2, 6), baseMat);
    col.position.set(x, (rows * 1.5 + 4.2) * 0.5, -rows * 2.3);
    group.add(col);
  }
  return group;
}

function buildPitComplex(sample, timeUniform) {
  const group = new THREE.Group();
  // Push far outside left guardrail (local +X points toward -right; garage spans [-24, -4] so -52 keeps every wall/roof >= 8m outside BARRIER_OFFSET=18m!)
  group.position.set(sample.x - sample.rx * 52, sample.y, sample.z - sample.rz * 52);
  group.rotation.y = Math.atan2(sample.tx, sample.tz);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.28 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.55,
    metalness: 0.85, roughness: 0.08, clearcoat: 1.0,
  });

  const garage = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 194), bodyMat);
  garage.position.set(-14, 6, 0);
  garage.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(24, 1.2, 198), roofMat);
  roof.position.set(-14, 12.6, 0);
  const suite = new THREE.Mesh(new THREE.BoxGeometry(16, 4.6, 162), glassMat);
  suite.position.set(-13, 15.2, 0);
  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(19, 1.0, 168), roofMat);
  topDeck.position.set(-13, 17.9, 0);
  group.add(garage, roof, suite, topDeck);

  // Rooftop HVAC units for architectural realism
  const hvacMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 });
  for (let z = -60; z <= 60; z += 30) {
    const unit = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 6.5), hvacMat);
    unit.position.set(-14, 19.4, z);
    group.add(unit);
  }

  // Animated waving pit awning canopies (cloth shader!)
  const awningTex = createSponsorTexture('APEXIA GP', '#3b82f6');
  const awningMat = createClothMaterial(awningTex, timeUniform, 0xffffff, 0.22);
  for (let z = -72; z <= 72; z += 36) {
    const awning = new THREE.Mesh(new THREE.PlaneGeometry(8, 28, 6, 2), awningMat);
    awning.rotation.x = -Math.PI / 2 + 0.14;
    awning.position.set(-0.5, 6.2, z);
    group.add(awning);
  }

  // Race Control Tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(14, 34, 14), bodyMat);
  tower.position.set(-16, 17, 62);
  tower.castShadow = true;
  const towerTop = new THREE.Mesh(new THREE.BoxGeometry(19, 6.5, 19), glassMat);
  towerTop.position.set(-16, 36.5, 62);
  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(21, 1.2, 21), roofMat);
  towerCap.position.set(-16, 40.3, 62);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 16, 6), roofMat);
  antenna.position.set(-16, 48.5, 62);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.85, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2a3c })
  );
  beacon.position.set(-16, 56.8, 62);
  group.add(tower, towerTop, towerCap, antenna, beacon);

  // Illuminated garage bays
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xffe4b5, emissiveIntensity: 0.45 });
  for (let z = -78; z <= 78; z += 18) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 11), doorMat);
    door.position.set(-3.8, 2.6, z);
    group.add(door);
  }
  return group;
}

function buildLighthouse(sample) {
  const group = new THREE.Group();
  const offset = -(BARRIER_OFFSET + 46);
  group.position.set(sample.x + sample.rx * offset, 1.5, sample.z + sample.rz * offset);
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfef08a, emissiveIntensity: 3.5 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 11, 14, 12), new THREE.MeshStandardMaterial({ color: 0x64748b }));
  base.position.y = 7;
  const s1 = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 8.2, 14, 12), whiteMat);
  s1.position.y = 21;
  const s2 = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.8, 12, 12), redMat);
  s2.position.y = 34;
  const s3 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.6, 12, 12), whiteMat);
  s3.position.y = 46;
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 6.5, 12), lampMat);
  lamp.position.y = 55;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(5.5, 7, 12), redMat);
  cap.position.y = 61.5;
  group.add(base, s1, s2, s3, lamp, cap);
  return group;
}

function distToRiverPts(riverPts, x, z) {
  if (!riverPts || riverPts.length === 0) return Infinity;
  let best = Infinity;
  for (let i = 0; i < riverPts.length; i += 2) {
    const dx = x - riverPts[i].x;
    const dz = z - riverPts[i].z;
    const d2 = dx * dx + dz * dz;
    if (d2 < best) best = d2;
  }
  return Math.sqrt(best);
}

function buildRiverMesh(riverPts, riverWaterY, timeUniform) {
  const rPos = [], rUv = [], rIdx = [];
  for (let i = 0; i < riverPts.length; i++) {
    const p = riverPts[i];
    const next = riverPts[Math.min(riverPts.length - 1, i + 1)];
    const prev = riverPts[Math.max(0, i - 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const l = Math.hypot(dx, dz) || 1;
    const rx = -dz / l;
    const rz = dx / l;
    const u = i / Math.max(1, riverPts.length - 1);
    const taper = Math.sin(Math.min(1, u * 4.0) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - u) * 3.2) * Math.PI * 0.5);
    const halfW = 26 + taper * 54 + Math.sin(i * 0.28) * 11;
    const wy = riverWaterY - u * 5.2;
    rPos.push(p.x - rx * halfW, wy, p.z - rz * halfW);
    rPos.push(p.x + rx * halfW, wy, p.z + rz * halfW);
    rUv.push(0, u * 24, 1, u * 24);
    if (i < riverPts.length - 1) {
      const k = i * 2;
      rIdx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(rUv, 2));
  geo.setIndex(rIdx);
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: timeUniform,
      uSunDir: { value: SUN_DIR },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vWPos;
      void main() {
        float flow = vUv.y - uTime * 1.15;
        float w1 = sin(flow * 9.0 + vUv.x * 8.0);
        float w2 = cos(flow * 15.0 - vUv.x * 11.0);
        float foam = smoothstep(0.68, 0.98, abs(vUv.x - 0.5) * 2.0 + 0.14 * w1);
        vec3 deep = vec3(0.03, 0.34, 0.44);
        vec3 shallow = vec3(0.09, 0.62, 0.68);
        vec3 col = mix(deep, shallow, 0.45 + 0.25 * w2 + 0.3 * (1.0 - abs(vUv.x - 0.5) * 2.0));
        col = mix(col, vec3(0.84, 0.96, 0.98), foam * 0.48);
        float spec = pow(max(0.0, 0.5 + 0.5 * sin(flow * 22.0 + w1 * 2.0)), 14.0);
        col += vec3(0.95, 0.98, 1.0) * spec * 0.32;
        float bankAlpha = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.90, vUv.x);
        gl_FragColor = vec4(col, 0.88 * max(0.35, bankAlpha));
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function buildSwampWater(bounds, swampWaterY, timeUniform) {
  const w = bounds.width * 0.42 + 400;
  const d = bounds.depth * 0.94 + 300;
  const geo = new THREE.PlaneGeometry(w, d, 1, 1);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: timeUniform },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWPos;
      void main() {
        vec2 p = vWPos.xz * 0.032;
        float r1 = sin(p.x * 1.4 + uTime * 0.4) * cos(p.y * 1.2 - uTime * 0.3);
        float r2 = sin((p.x + p.y) * 2.3 - uTime * 0.5);
        float algae = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(vWPos.x * 0.011 + r1 * 1.6) * cos(vWPos.z * 0.012));
        vec3 murky = vec3(0.14, 0.21, 0.11);
        vec3 moss = vec3(0.25, 0.33, 0.15);
        vec3 col = mix(murky, moss, algae * 0.65);
        col += vec3(0.05, 0.07, 0.06) * max(0.0, r1 * 0.5 + r2 * 0.5);
        float ex = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
        float ey = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        gl_FragColor = vec4(col, 0.82 * ex * ey);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(bounds.minX + bounds.width * 0.16, swampWaterY, (bounds.minZ + bounds.maxZ) * 0.5);
  return mesh;
}

function buildRiverBridge(track, centerIdx) {
  const grp = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78, metalness: 0.2 });
  const archMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.36, metalness: 0.62 });
  const pierMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88, metalness: 0.12 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.4, metalness: 0.65 });

  // Sample exact road spline so curved river bridges NEVER cut into the asphalt, kerbs, or guardrails!
  const halfSpan = 4;
  const N = track.count;
  const pts = [];
  for (let k = -halfSpan; k <= halfSpan; k++) {
    pts.push(track.samples[((centerIdx + k) % N + N) % N]);
  }

  const archOffset = BARRIER_OFFSET + 5.6; // cleanly outside guardrails, shoulders & curves!
  const deckWidth = BARRIER_OFFSET * 2 + 11.4;
  const archPeak = 28.0;

  // Segmented under-deck girder following EVERY curve & grade strictly BELOW road asphalt
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dy, dz) + 1.2;
    const segHoriz = Math.hypot(dx, dz) || 1;
    const girder = new THREE.Mesh(new THREE.BoxGeometry(deckWidth, 2.6, segLen), deckMat);
    girder.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - 3.9, (a.z + b.z) * 0.5);
    girder.rotation.order = 'YXZ';
    girder.rotation.y = Math.atan2(dx, dz);
    girder.rotation.x = -Math.atan2(dy, segHoriz);
    grp.add(girder);
  }

  // Twin spline-hugging parabolic arches strictly outside BOTH guardrails
  const leftArchPts = [];
  const rightArchPts = [];
  for (let i = 0; i < pts.length; i++) {
    const s = pts[i];
    const t = i / (pts.length - 1);
    const archH = Math.sin(t * Math.PI) * archPeak;
    const baseL = getEdgePoint(s, -archOffset);
    const baseR = getEdgePoint(s, archOffset);
    leftArchPts.push(new THREE.Vector3(baseL.x, baseL.y - 1.2 + archH, baseL.z));
    rightArchPts.push(new THREE.Vector3(baseR.x, baseR.y - 1.2 + archH, baseR.z));

    // Vertical suspender cables strictly outside guardrail (skip ends)
    if (i > 0 && i < pts.length - 1 && archH > 3.0) {
      for (const [bp, sideSign] of [[baseL, -1], [baseR, 1]]) {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, archH + 2.8, 6), cableMat);
        cable.position.set(bp.x, bp.y - 2.6 + (archH + 2.8) * 0.5, bp.z);
        grp.add(cable);
      }
      // Subtle concrete abutment block under cable base outside guardrail
      if (i === 2 || i === 4 || i === 6) {
        const lp = leftArchPts[i];
        const rp = rightArchPts[i];
        const span = lp.distanceTo(rp);
        const brace = new THREE.Mesh(new THREE.BoxGeometry(span, 1.15, 1.45), archMat);
        brace.position.set((lp.x + rp.x) * 0.5, (lp.y + rp.y) * 0.5, (lp.z + rp.z) * 0.5);
        brace.rotation.y = Math.atan2(s.tx, s.tz);
        grp.add(brace);
      }
    }
  }

  grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftArchPts), 28, 1.55, 8, false), archMat));
  grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightArchPts), 28, 1.55, 8, false), archMat));

  // Grounded stone piers strictly beneath the bridge deck at both banks
  for (const s of [pts[0], pts[pts.length - 1]]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(deckWidth + 0.8, 42, 10), pierMat);
    pier.position.set(s.x, s.y - 25.0, s.z);
    pier.rotation.y = Math.atan2(s.tx, s.tz);
    grp.add(pier);
  }

  return grp;
}

function buildGroundedPitComplex(sample, timeUniform) {
  // Grounded Start/Finish Pit Complex for Map 2:
  // Positioned cleanly 46m LEFT of centerline; since local +X points toward -right (AWAY from road
  // when rotated by atan2(tx, tz)), EVERY building edge stays >= 14m outside the guardrail!
  const group = new THREE.Group();
  group.position.set(sample.x - sample.rx * 46, sample.y, sample.z - sample.rz * 46);
  group.rotation.y = Math.atan2(sample.tx, sample.tz);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.38 });
  const foundMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.90, metalness: 0.08 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.5,
    metalness: 0.85, roughness: 0.08, clearcoat: 1.0,
  });

  // Deep solid concrete foundation plinth extending 28m below grade so zero end ever floats!
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(24, 28, 122), foundMat);
  plinth.position.set(12, -13.6, 0);
  plinth.receiveShadow = true;
  group.add(plinth);

  const garage = new THREE.Mesh(new THREE.BoxGeometry(20, 11, 116), bodyMat);
  garage.position.set(12, 5.5, 0);
  garage.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(23, 1.1, 120), roofMat);
  roof.position.set(12, 11.5, 0);
  const suite = new THREE.Mesh(new THREE.BoxGeometry(15, 4.4, 96), glassMat);
  suite.position.set(12, 14.2, 0);
  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 102), roofMat);
  topDeck.position.set(12, 16.8, 0);
  group.add(garage, roof, suite, topDeck);

  // Subtle awning facing road, still safely > 10m outside guardrail
  const awningTex = createSponsorTexture('SYLVA GP', '#a3e635');
  const awningMat = createClothMaterial(awningTex, timeUniform, 0xffffff, 0.18);
  for (let z = -36; z <= 36; z += 36) {
    const awning = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 22, 4, 2), awningMat);
    awning.rotation.x = -Math.PI / 2 + 0.14;
    awning.position.set(-0.2, 5.8, z);
    group.add(awning);
  }

  // Grounded Race Control Tower on the outer side
  const tower = new THREE.Mesh(new THREE.BoxGeometry(13, 32, 13), bodyMat);
  tower.position.set(13, 16, 36);
  tower.castShadow = true;
  const towerTop = new THREE.Mesh(new THREE.BoxGeometry(17, 6.0, 17), glassMat);
  towerTop.position.set(13, 34.5, 36);
  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(19, 1.1, 19), roofMat);
  towerCap.position.set(13, 38.0, 36);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 14, 6), roofMat);
  antenna.position.set(13, 45.2, 36);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2a3c })
  );
  beacon.position.set(13, 52.6, 36);
  group.add(tower, towerTop, towerCap, antenna, beacon);

  // Illuminated garage bays facing the road
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xffe4b5, emissiveIntensity: 0.45 });
  for (let z = -42; z <= 42; z += 16.8) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, 10), doorMat);
    door.position.set(1.9, 2.4, z);
    group.add(door);
  }
  return group;
}

function createHeightField(track) {
  const b = track.bounds;
  if (track.isValleyMap) {
    const swampY = track.swampWaterY ?? 5.4;
    const riverPts = track.riverPoints || [];
    const swampRightX = b.minX + b.width * 0.30;
    const centerX = (b.minX + b.maxX) * 0.5;
    const centerZ = (b.minZ + b.maxZ) * 0.5;
    return function evalTerrain(vx, vz) {
      const near = track.findNearest(vx, vz);
      const d = near.absDist;
      const blend = Math.max(0, Math.min(1, (d - (BARRIER_OFFSET + 14)) / 260));
      const smooth = blend * blend * (3 - 2 * blend);

      // Gentle rolling hills noise (low-frequency, zero sharp ridges or facets!)
      const macro =
        Math.sin(vx * 0.00105) * Math.cos(vz * 0.00118) * 34 +
        Math.sin(vx * 0.00215 + vz * 0.00195) * 14 +
        Math.cos((vx - vz) * 0.00085) * 18;

      // Broad, smooth alpine massifs behind S2 Gunung Garuda (no pointy spikes!)
      const pk1 = Math.exp(-(((vx - (b.maxX + 240)) / 1380) ** 2 + ((vz - (b.minZ + 80)) / 1320) ** 2)) * 215;
      const pk2 = Math.exp(-(((vx - (b.maxX - 860)) / 1280) ** 2 + ((vz - (b.minZ - 320)) / 1220) ** 2)) * 180;
      const pk3 = Math.exp(-(((vx - (b.maxX + 180)) / 1180) ** 2 + ((vz - (b.minZ + 1420)) / 1160) ** 2)) * 125;
      const mountainMass = (pk1 + pk2 + pk3) * smooth;

      // Smooth oval swamp basin on the west side (no sharp left rectangle edge!)
      const swampRight = Math.max(0, Math.min(1, (swampRightX - vx) / 560));
      const swampLeft = Math.max(0, Math.min(1, (vx - (b.minX - 650)) / 620));
      const swampZ = Math.max(0, Math.min(1, (b.depth * 0.56 - Math.abs(vz - centerZ)) / 520));
      const swampBlend = swampRight * swampLeft * swampZ;

      // Smooth distance-to-center soft falloff for outer horizon ring
      const edgeR = Math.hypot((vx - centerX) / (b.width * 0.72 + 1200), (vz - centerZ) / (b.depth * 0.72 + 1200));
      const edgeSoft = Math.max(0, Math.min(1, (edgeR - 0.85) / 0.55));

      let y = (near.py - 1.65) * (1 - smooth) + (near.py - 10.0 + macro) * smooth + mountainMass;

      // Softly carve winding river channel in S4 valley
      const dRiv = distToRiverPts(riverPts, vx, vz);
      if (dRiv < 175) {
        const rf = Math.max(0, 1 - dRiv / 175);
        const carve = rf * rf * (3 - 2 * rf);
        y = THREE.MathUtils.lerp(y, 1.8, carve * 0.86);
      }

      // Gently depress lowland swamp basin around peat islets
      if (swampBlend > 0.01) {
        const peatTarget = swampY - 3.0 + Math.sin(vx * 0.008) * Math.cos(vz * 0.0075) * 4.2;
        const carve = Math.min(1, smooth * swampBlend * 0.90);
        y = THREE.MathUtils.lerp(y, peatTarget, carve);
      } else if (d > 170 && dRiv >= 175) {
        y = Math.max(12.0, y);
      }

      // Gently roll outer perimeter down to meadow horizon instead of cliff edge
      if (edgeSoft > 0) {
        y = THREE.MathUtils.lerp(y, 14.0 + macro * 0.45, edgeSoft * edgeSoft);
      }

      return { y, near, oceanBlend: 0, swampBlend, dRiv };
    };
  }

  const coastEdgeX = b.minX + 180;
  return function evalTerrain(vx, vz) {
    const near = track.findNearest(vx, vz);
    const d = near.absDist;
    const blend = Math.max(0, Math.min(1, (d - (BARRIER_OFFSET + 8)) / 260));
    const smooth = blend * blend * (3 - 2 * blend);

    const macro =
      Math.sin(vx * 0.00085) * Math.cos(vz * 0.00095) * 58 +
      Math.sin(vx * 0.0021 + vz * 0.0017) * 24;

    const pk1 = Math.exp(-(((vx - (b.maxX + 360)) / 1350) ** 2 + ((vz - (b.minZ - 140)) / 1350) ** 2)) * 410;
    const pk2 = Math.exp(-(((vx - (b.maxX - 420)) / 1100) ** 2 + ((vz - (b.minZ - 580)) / 1100) ** 2)) * 340;
    const pk3 = Math.exp(-(((vx - (b.minX + b.width * 0.58)) / 920) ** 2 + ((vz - (b.minZ - 520)) / 900) ** 2)) * 270;
    const mountainMass = (pk1 + pk2 + pk3) * smooth;

    const coastDelta = vx - (coastEdgeX + 260 + Math.sin(vz * 0.00095) * 180);
    const seaFactor = coastDelta < 0 ? Math.min(1, -coastDelta / 480) : 0;
    const swDist = Math.max(0, (vz - (b.maxZ + 120)) / 580);
    const swCoast = vx < b.minX + b.width * 0.30 ? Math.min(1, swDist) : 0;
    const oceanBlend = Math.max(seaFactor, swCoast);

    let y = (near.py - 1.1) * (1 - smooth) + (near.py - 4.0 + macro) * smooth + mountainMass;
    if (oceanBlend > 0.08 && d > BARRIER_OFFSET + 14) {
      const beachTarget = -24 * oceanBlend;
      const carve = Math.min(1, smooth * (0.55 + 0.45 * oceanBlend));
      y = THREE.MathUtils.lerp(y, beachTarget, carve);
    } else if (d > 150) {
      y = Math.max(15.5, y);
    }
    if (d < 155) {
      y = Math.min(y, near.py - 1.45);
    }
    return { y, near, oceanBlend, swampBlend: 0, dRiv: Infinity };
  };
}

export function buildCircuitWorld(scene, renderer, track) {
  const world = new THREE.Group();
  world.name = 'ApexiaCircuitWorld';
  scene.add(world);

  const timeUniform = { value: 0 };
  const b = track.bounds;
  const evalTerrain = createHeightField(track);

  // 1. Dynamic Atmospheric Sky + Layered Billowy Clouds + PMREM Env Map!
  const skyUniforms = {
    uTime: timeUniform,
    uSunDir: { value: SUN_DIR.clone() },
    uZenith: { value: new THREE.Color(TIME_PRESETS.sunset.zenith) },
    uMidSky: { value: new THREE.Color(TIME_PRESETS.sunset.midSky) },
    uHorizon: { value: new THREE.Color(TIME_PRESETS.sunset.horizon) },
    uSunGlow: { value: new THREE.Color(TIME_PRESETS.sunset.sunGlow) },
    uCloudShadow: { value: new THREE.Color(TIME_PRESETS.sunset.cloudShadow) },
    uCloudRim: { value: new THREE.Color(TIME_PRESETS.sunset.cloudRim) },
    uNightMix: { value: 0.0 },
    uOvercast: { value: 0.0 },
  };
  const activeSunDir = SUN_DIR.clone();
  const skyDome = buildSkyDome(timeUniform, skyUniforms);
  world.add(skyDome);

  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.add(buildSkyDome({ value: 0 }));
    const envRT = pmrem.fromScene(envScene, 0.02);
    scene.environment = envRT.texture;
    pmrem.dispose();
  } catch {
    // Gracefully skip PMREM on software contexts that reject fromScene
  }

  // 2. Warm Golden-Hour Lighting + Dynamic Car-Following Soft Shadow Sun
  const hemi = new THREE.HemisphereLight(0xaad6ff, 0x5c5342, 1.05);
  world.add(hemi);

  const sun = new THREE.DirectionalLight(0xffdca6, 2.55);
  sun.position.set(SUN_DIR.x * 400, SUN_DIR.y * 400 + 220, SUN_DIR.z * 400);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 950;
  const sc = 135; // tight high-res frustum following the player car!
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0005;
  world.add(sun);
  world.add(sun.target);

  const fillLight = new THREE.DirectionalLight(0x88b8ff, 0.72);
  fillLight.position.set(2200, 1200, -1800);
  world.add(fillLight);

  // 3. FBM Procedural PBR Bundles
  const asphaltPBR = createAsphaltPBR();
  const terrainPBR = createTerrainPBR();
  const shoulderPBR = createShoulderPBR();
  const guardrailNorm = createGuardrailNormalMap();
  const contactAOTex = createContactAOTexture();
  const aoDiscMat = new THREE.MeshBasicMaterial({
    map: contactAOTex, transparent: true, depthWrite: false, opacity: 0.78,
  });

  // 4. Sculpted Multi-Biome Terrain (higher density + Gaussian smoothing for Map 2 = zero spikes/cuts!)
  const terrainW = Math.max(b.width, b.depth) + (track.isValleyMap ? 3200 : 6400);
  const tSegs = track.isValleyMap ? 224 : 160;
  const tStride = tSegs + 1;
  const tHalf = terrainW * 0.5;
  const tCell = terrainW / tSegs;
  const tGeo = new THREE.PlaneGeometry(terrainW, terrainW, tSegs, tSegs);
  tGeo.rotateX(-Math.PI / 2);

  const posAttr = tGeo.attributes.position;
  const gridY = new Float32Array(tStride * tStride);
  const gridNear = track.isValleyMap ? new Array(tStride * tStride) : null;
  const gridMeta = track.isValleyMap ? new Array(tStride * tStride) : null;
  const vColors = new Float32Array(posAttr.count * 3);
  const cSeabed = new THREE.Color(0x0d5e72);
  const cSand = new THREE.Color(0xdfc792);
  const cGrassLow = new THREE.Color(0x3f7c33);
  const cMeadowBright = new THREE.Color(0x5c9e3f);
  const cMeadowWarm = new THREE.Color(0x6d9941);
  const cForest = new THREE.Color(0x2f5e31);
  const cAlpine = new THREE.Color(0x6a7567);
  const cRock = new THREE.Color(0x68707c);
  const cSnow = new THREE.Color(0xeef4fa);
  const cHillGold = new THREE.Color(0x7c9839);
  const cRiverBank = new THREE.Color(0x5b6c61);
  const cSwampMud = new THREE.Color(0x2e3c20);
  const cSwampMoss = new THREE.Color(0x45582b);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const meta = evalTerrain(vx, vz);
    const ix = Math.max(0, Math.min(tSegs, Math.round((vx + tHalf) / tCell)));
    const iz = Math.max(0, Math.min(tSegs, Math.round((vz + tHalf) / tCell)));
    const gIdx = iz * tStride + ix;
    gridY[gIdx] = meta.y;
    if (gridNear) {
      gridNear[gIdx] = meta.near;
      gridMeta[gIdx] = meta;
    } else {
      posAttr.setY(i, meta.y);
    }
  }

  // Multi-pass Gaussian blur on Map 2 terrain removes ALL Voronoi switchback cliffs & spiky shards!
  if (track.isValleyMap) {
    const blurBuf = new Float32Array(gridY.length);
    for (let pass = 0; pass < 4; pass++) {
      for (let iz = 0; iz < tStride; iz++) {
        for (let ix = 0; ix < tStride; ix++) {
          let sum = 0, wSum = 0;
          for (let dz = -1; dz <= 1; dz++) {
            const nz = iz + dz;
            if (nz < 0 || nz >= tStride) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const nx = ix + dx;
              if (nx < 0 || nx >= tStride) continue;
              const w = (dx === 0 ? 2 : 1) * (dz === 0 ? 2 : 1);
              sum += gridY[nz * tStride + nx] * w;
              wSum += w;
            }
          }
          blurBuf[iz * tStride + ix] = sum / wSum;
        }
      }
      gridY.set(blurBuf);
    }

    // Cosine-feathered road clearance pass: zero mountain/foothill EVER enters road, shoulders, or barriers!
    for (let gIdx = 0; gIdx < gridY.length; gIdx++) {
      const near = gridNear[gIdx];
      const meta = gridMeta[gIdx];
      if (!near || !meta) continue;
      const d = near.absDist;
      const maxRoadY = near.py - 1.75;
      if (d < BARRIER_OFFSET + 32) {
        if (gridY[gIdx] > maxRoadY) gridY[gIdx] = maxRoadY;
      } else if (d < BARRIER_OFFSET + 125) {
        const t = (d - (BARRIER_OFFSET + 32)) / 93;
        const s = t * t * (3 - 2 * t);
        const cap = maxRoadY + (gridY[gIdx] - maxRoadY) * s;
        if (gridY[gIdx] > cap) gridY[gIdx] = cap;
      }
      // Keep river channel submerged under water ribbon
      if (meta.dRiv < 95 && d > BARRIER_OFFSET + 20) {
        gridY[gIdx] = Math.min(gridY[gIdx], 2.5);
      }
    }

    // Write smoothed heights back into geometry
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const ix = Math.max(0, Math.min(tSegs, Math.round((vx + tHalf) / tCell)));
      const iz = Math.max(0, Math.min(tSegs, Math.round((vz + tHalf) / tCell)));
      posAttr.setY(i, gridY[iz * tStride + ix]);
    }
  }

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const ix = Math.max(0, Math.min(tSegs, Math.round((vx + tHalf) / tCell)));
    const iz = Math.max(0, Math.min(tSegs, Math.round((vz + tHalf) / tCell)));
    const gIdx = iz * tStride + ix;
    const y = gridY[gIdx];
    const meta = gridMeta ? gridMeta[gIdx] : evalTerrain(vx, vz);
    const { oceanBlend, swampBlend, dRiv } = meta;

    const mNoise = tileableFBM((vx + 5000) * 0.00018, (vz + 5000) * 0.00018, 6, 3, 131);
    const mFine = tileableFBM((vx + 5000) * 0.00065, (vz + 5000) * 0.00065, 8, 2, 211);

    if (track.isValleyMap && swampBlend > 0.25 && y < 28) {
      const st = Math.max(0, Math.min(1, (y - 1) / 16));
      tmpCol.lerpColors(cSwampMud, cSwampMoss, st);
    } else if (track.isValleyMap && dRiv < 145 && y < 44) {
      const rt = Math.max(0, Math.min(1, (dRiv - 40) / 105));
      tmpCol.lerpColors(cRiverBank, cGrassLow, rt);
    } else if (track.isValleyMap && y < 185) {
      const elevT = Math.max(0, Math.min(1, (y - 12) / 173));
      tmpCol.lerpColors(cHillGold, cMeadowBright, Math.max(0, Math.min(1, mNoise * 1.1)));
      if (mFine > 0.55) tmpCol.lerp(cForest, (mFine - 0.55) * 1.3);
      tmpCol.lerp(cForest, elevT * 0.62);
    } else if (!track.isValleyMap && y < -2.0) {
      tmpCol.copy(cSeabed);
    } else if (!track.isValleyMap && (y < 14.5 || (oceanBlend > 0.35 && y < 24))) {
      const t = Math.max(0, Math.min(1, (y + 2) / 16.5));
      tmpCol.lerpColors(cSand, cGrassLow, Math.max(0, t - 0.52) * 2.1);
    } else if (y < 165) {
      const elevT = (y - 14.5) / 150.5;
      tmpCol.lerpColors(cGrassLow, cMeadowBright, Math.max(0, Math.min(1, mNoise * 1.15 - 0.1)));
      if (mFine > 0.56) {
        tmpCol.lerp(cMeadowWarm, (mFine - 0.56) * 1.1);
      }
      tmpCol.lerp(cForest, elevT * 0.55);
    } else if (y < 305) {
      tmpCol.lerpColors(cForest, cAlpine, (y - 165) / 140);
      if (mNoise > 0.5) tmpCol.lerp(cGrassLow, (mNoise - 0.5) * 0.45);
    } else if (y < 430) {
      tmpCol.lerpColors(cAlpine, cRock, (y - 305) / 125);
    } else {
      tmpCol.lerpColors(cRock, cSnow, Math.min(1, (y - 430) / 110));
    }
    vColors[i * 3] = tmpCol.r; vColors[i * 3 + 1] = tmpCol.g; vColors[i * 3 + 2] = tmpCol.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
  tGeo.computeVertexNormals();

  // Exact triangle-interpolated height on the rendered terrain mesh (prevents ridge-crest floating!)
  const sampleMeshY = (vx, vz) => {
    const fx = Math.max(0, Math.min(tSegs - 0.0001, (vx + tHalf) / tCell));
    const fz = Math.max(0, Math.min(tSegs - 0.0001, (vz + tHalf) / tCell));
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    const y00 = gridY[iz * tStride + ix];
    const y10 = gridY[iz * tStride + ix + 1];
    const y01 = gridY[(iz + 1) * tStride + ix];
    const y11 = gridY[(iz + 1) * tStride + ix + 1];
    if (tx + tz <= 1.0) {
      return y00 + (y10 - y00) * tx + (y01 - y00) * tz;
    }
    return y11 + (y01 - y11) * (1 - tx) + (y10 - y11) * (1 - tz);
  };

  const terrain = new THREE.Mesh(
    tGeo,
    new THREE.MeshStandardMaterial({
      map: terrainPBR.map,
      normalMap: terrainPBR.normalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: terrainPBR.roughnessMap,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.01,
    })
  );
  terrain.receiveShadow = true;
  world.add(terrain);

  // 5. Water System: Animated Ocean (Map 1) OR River + Swamp Marsh + Bridges + Boardwalk (Map 2)
  if (track.isValleyMap) {
    if (track.riverPoints && track.riverPoints.length > 1) {
      world.add(buildRiverMesh(track.riverPoints, track.riverWaterY, timeUniform));
    }
    world.add(buildSwampWater(b, track.swampWaterY, timeUniform));
    // 3 Curved Spline-Hugging River Bridges crossing S4 Lembah Sungai (zero road/guardrail clipping!)
    for (const pt of (track.bridgePts || [])) {
      const bIdx = Math.min(track.count - 1, pt * track.samplesPerSeg);
      if (track.samples[bIdx]) world.add(buildRiverBridge(track, bIdx));
    }
    // Raised Swamp Boardwalk Causeway Pilings flanking low-lying swamp sections!
    const pilingGeo = new THREE.CylinderGeometry(0.95, 1.15, 18, 7);
    const pilingMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.94 });
    const beamGeo = new THREE.BoxGeometry(2.0, 1.1, 14);
    const pilingPts = [];
    for (let i = 0; i < track.count; i += 3) {
      const s = track.samples[i];
      if (s.biome !== 'swamp' || s.y > 22) continue;
      for (const side of [-1, 1]) pilingPts.push({ s, side });
    }
    if (pilingPts.length > 0) {
      const pInst = new THREE.InstancedMesh(pilingGeo, pilingMat, pilingPts.length);
      const bInst = new THREE.InstancedMesh(beamGeo, pilingMat, pilingPts.length);
      const pd = new THREE.Object3D();
      pilingPts.forEach(({ s, side }, idx) => {
        const off = BARRIER_OFFSET - 0.2;
        const px = s.x + s.rx * off * side;
        const pz = s.z + s.rz * off * side;
        pd.position.set(px, s.y - 8.5, pz);
        pd.rotation.set(0, 0, 0);
        pd.scale.set(1, 1, 1);
        pd.updateMatrix();
        pInst.setMatrixAt(idx, pd.matrix);

        pd.position.set(px, s.y - 1.2, pz);
        pd.rotation.set(0, Math.atan2(s.tx, s.tz), 0);
        pd.updateMatrix();
        bInst.setMatrixAt(idx, pd.matrix);
      });
      world.add(pInst, bInst);
    }
  } else {
    world.add(buildOcean(timeUniform));
  }

  // 6. Gravel Shoulders (Normal-Mapped!) + Stone Retaining Embankment Skirts
  const shoulderMat = new THREE.MeshStandardMaterial({
    map: shoulderPBR.map,
    normalMap: shoulderPBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.96,
    metalness: 0.02,
    side: THREE.FrontSide,
  });
  const halfRoad = ROAD_WIDTH * 0.5;
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, -BARRIER_OFFSET - 0.5, -halfRoad + 0.2, -0.06, 2, 16), shoulderMat));
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, halfRoad - 0.2, BARRIER_OFFSET + 0.5, -0.06, 2, 16), shoulderMat));

  const cStone = new THREE.Color(0x64748b);
  const skirtMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, -BARRIER_OFFSET - 0.4, 0.1, -36, () => cStone), skirtMat));
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, BARRIER_OFFSET + 0.4, 0.1, -36, () => cStone), skirtMat));

  // 7. PBR Asphalt Road Ribbon (FBM Albedo + Normal Map + Wet/Dry Roughness Map + AO seams!)
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltPBR.map,
    normalMap: asphaltPBR.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: asphaltPBR.roughnessMap,
    roughness: 1.0, // driven directly by roughnessMap (matte dry 0.88 vs glossy wet 0.14!)
    metalness: 0.05,
    envMapIntensity: 1.5,
    side: THREE.FrontSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const roadMesh = new THREE.Mesh(buildRibbonGeometry(track.samples, -halfRoad, halfRoad, 0.02, 1, 26), roadMat);
  roadMesh.receiveShadow = true;
  world.add(roadMesh);

  // 8. Red/White FIA Curbs (Kerbs)
  const kerbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: THREE.FrontSide });
  const cRed = new THREE.Color(0xdc2626);
  const cWhite = new THREE.Color(0xf8fafc);
  const kerbColor = (s, idx) => {
    if (s.curvAbs <= 0.0022) return (idx % 2 === 0) ? cWhite : new THREE.Color(0x94a3b8);
    return (idx % 2 === 0) ? cRed : cWhite;
  };
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, -halfRoad - 1.5, -halfRoad + 0.1, 0.08, 1, 6, kerbColor), kerbMat));
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, halfRoad - 0.1, halfRoad + 1.5, 0.08, 1, 6, kerbColor), kerbMat));

  // 9. Corrugated W-Beam Guardrails + Instanced Steel H-Posts!
  const sectorColors = track.sectors.map((s) => new THREE.Color(s.color));
  const cGreyBarrier = new THREE.Color(0xd1d5db);
  const barrierColor = (s, idx) => {
    if (s.curvAbs > 0.0038) return (idx % 2 === 0) ? cRed : cWhite;
    if (idx % 12 === 0) return sectorColors[s.sector];
    return cGreyBarrier;
  };
  const wallMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: guardrailNorm,
    normalScale: new THREE.Vector2(1.4, 1.4),
    metalness: 0.62,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, -BARRIER_OFFSET, 1.55, -1.2, barrierColor), wallMat));
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, BARRIER_OFFSET, 1.55, -1.2, barrierColor), wallMat));

  // Instanced guardrail steel H-posts along the whole circuit
  const dummy = new THREE.Object3D();
  const postStep = 3;
  const postCount = Math.ceil(track.count / postStep) * 2;
  const postGeo = new THREE.BoxGeometry(0.32, 2.2, 0.36);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.38 });
  const postsInst = new THREE.InstancedMesh(postGeo, postMat, postCount);
  let pIdx = 0;
  for (let i = 0; i < track.count; i += postStep) {
    const s = track.samples[i];
    for (const side of [-1, 1]) {
      const ep = getEdgePoint(s, (BARRIER_OFFSET + 0.35) * side);
      dummy.position.set(ep.x, ep.y + 0.65, ep.z);
      dummy.rotation.set(0, Math.atan2(s.tx, s.tz), 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      postsInst.setMatrixAt(pIdx++, dummy.matrix);
    }
  }
  postsInst.count = pIdx;
  world.add(postsInst);

  // 10. Start/Finish Checkered Line & Overhead Arch (EXACT SAME sample & heading!)
  const sfSample = track.samples[0];
  const sfGroup = new THREE.Group();
  sfGroup.position.set(sfSample.x, sfSample.y, sfSample.z);
  sfGroup.rotation.y = Math.atan2(sfSample.tx, sfSample.tz);
  const sfStripe = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_WIDTH, 4.2),
    new THREE.MeshStandardMaterial({ map: createCheckeredTexture(), roughness: 0.86, metalness: 0.04, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  sfStripe.rotation.x = -Math.PI / 2;
  sfStripe.position.y = 0.09;
  sfGroup.add(sfStripe);
  world.add(sfGroup);

  // 11. Emissive Sector Overhead Arches (keep S4 arch clear of Bridge #1 on Map 2!)
  track.sectors.forEach((sec) => {
    let archIdx = sec.id === 0 ? 0 : sec.i0;
    if (track.isValleyMap && sec.id === 3) archIdx = Math.max(0, sec.i0 - 6);
    const s = track.samples[archIdx];
    const label = sec.id === 0 ? 'START / FINISH' : sec.name;
    world.add(buildOverheadArch(s, sec.code, label, sec.color, ROAD_WIDTH + 9));
  });

  // 12. Circuit Landmarks (Map 2: Start/Finish ONLY, grounded solid with deep foundations!)
  world.add(track.isValleyMap
    ? buildGroundedPitComplex(track.samples[8], timeUniform)
    : buildPitComplex(track.samples[8], timeUniform));

  const standZones = [];
  const placeStand = (sampleIdx, side, offsetExtra, length, rows, colorHex) => {
    const s = track.samples[((sampleIdx % track.count) + track.count) % track.count];
    const dist = BARRIER_OFFSET + offsetExtra;
    const gx = s.x + s.rx * dist * side;
    const gz = s.z + s.rz * dist * side;
    const baseY = track.isValleyMap ? Math.min(s.y, sampleMeshY(gx, gz)) + 0.2 : s.y;
    const stand = buildGrandstand(length, rows, colorHex);
    stand.position.set(gx, baseY, gz);
    stand.rotation.y = Math.atan2(s.tx, s.tz) + (side === 1 ? Math.PI / 2 : -Math.PI / 2);
    world.add(stand);
    standZones.push({ x: gx, z: gz, r: length * 0.56 + 16 });
  };

  if (track.isValleyMap) {
    // ONLY 2 grounded grandstands at Start/Finish (outer sectors stay wild: trees, rocks & tire barriers!)
    placeStand(8, 1, 32, 118, 6, 0x1e293b);
    placeStand(28, 1, 32, 86, 5, 0x365314);
  } else {
    // Start/Finish & S1 Forest Arena
    placeStand(10, 1, 28, 160, 7, 0x1e293b);
    placeStand(46, 1, 26, 118, 6, 0x334155);
    placeStand(82, -1, 24, 108, 5, 0x0f172a);
    placeStand(track.landmarks[1].sampleIndex, 1, 34, 112, 6, 0x1d4ed8);
    placeStand(track.landmarks[1].sampleIndex + 26, -1, 28, 92, 5, 0x1e3a8a);
    // S2 Mountain Pass & Hub Overlooks
    placeStand(track.landmarks[2].sampleIndex, 1, 28, 92, 5, 0x14532d);
    placeStand(track.landmarks[3].sampleIndex, -1, 28, 96, 5, 0x166534);
    // S3 Valley Hairpin (pushed back so roof stays clear of guardrail!)
    placeStand(track.landmarks[4].sampleIndex, 1, 38, 120, 6, 0xb45309);
    // S4 Coastal Beachfront (inland grassy side facing the ocean!)
    placeStand(track.landmarks[5].sampleIndex, -1, 26, 104, 5, 0x0e7490);
    // S5 Seaside Final Straight
    placeStand(track.landmarks[7].sampleIndex, 1, 28, 126, 6, 0x991b1b);
  }

  const inStandZone = (px, pz) => {
    for (let i = 0; i < standZones.length; i++) {
      const z = standZones[i];
      if ((px - z.x) ** 2 + (pz - z.z) ** 2 < z.r * z.r) return true;
    }
    return false;
  };

  if (!track.isValleyMap) {
    world.add(buildLighthouse(track.samples[track.landmarks[6].sampleIndex]));
  }

  // 13. Animated Colorful Racing Flags (diagonal rainbow & neon checkered — zero national flags!)
  const flagTexA = createFlagTexture('rainbow');
  const flagTexB = createFlagTexture('checker');
  const flagMatA = createClothMaterial(flagTexA, timeUniform, 0xffffff, 0.55);
  const flagMatB = createClothMaterial(flagTexB, timeUniform, 0xffffff, 0.55);
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.3 });
  const flagGeo = new THREE.PlaneGeometry(4.8, 2.8, 8, 2);
  flagGeo.translate(2.4, 0, 0);

  for (let i = 0; i < 16; i++) {
    const s = track.samples[(i * 7 + 4) % track.count];
    const side = i % 2 === 0 ? 1 : -1;
    const fx = s.x + s.rx * (BARRIER_OFFSET + 4.5) * side;
    const fz = s.z + s.rz * (BARRIER_OFFSET + 4.5) * side;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 12, 6), flagPoleMat);
    pole.position.set(fx, s.y + 6, fz);
    const flag = new THREE.Mesh(flagGeo, i % 2 === 0 ? flagMatA : flagMatB);
    flag.position.set(fx, s.y + 10.6, fz);
    flag.rotation.y = Math.atan2(s.tx, s.tz) + 0.6;
    world.add(pole, flag);
  }

  // Emissive Sponsor/Neon Boards at key corners & Start/Finish
  const sponsorLabels = track.isValleyMap
    ? [
        { text: 'SYLVA RIDGE', color: '#a3e635' },
        { text: 'GUNUNG GARUDA', color: '#38bdf8' },
        { text: 'HUTAN RIMBA', color: '#22c55e' },
        { text: 'LEMBAH SUNGAI', color: '#06b6d4' },
        { text: 'RAWA BERKABUT', color: '#a3a835' },
      ]
    : [
        { text: 'APEXIA GRAND', color: '#ef4444' },
        { text: 'TURBO 350', color: '#3b82f6' },
        { text: 'ALPINE PASS', color: '#22c55e' },
        { text: 'COASTAL GT', color: '#06b6d4' },
      ];
  const sponsorMats = sponsorLabels.map((sp) => {
    const tex = createSponsorTexture(sp.text, sp.color);
    return new THREE.MeshStandardMaterial({
      map: tex, emissiveMap: tex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.25, side: THREE.DoubleSide,
    });
  });
  const boardLegMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.65, roughness: 0.42 });
  const sponsorStep = track.isValleyMap ? 180 : 48;
  for (let i = 0; i < track.count; i += sponsorStep) {
    if (track.isValleyMap && i > 60 && i < track.count - 30) continue; // Keep Start/Finish clean, wilderness outside!
    const s = track.samples[i];
    const side = (i / sponsorStep) % 2 === 0 ? -1 : 1;
    const bx = s.x + s.rx * (BARRIER_OFFSET + 3.2) * side;
    const bz = s.z + s.rz * (BARRIER_OFFSET + 3.2) * side;
    const yaw = Math.atan2(s.tx, s.tz) + (side === 1 ? -Math.PI / 2 : Math.PI / 2);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), sponsorMats[(i / sponsorStep) % sponsorMats.length | 0]);
    board.position.set(bx, s.y + 3.4, bz);
    board.rotation.y = yaw;
    world.add(board);
    // Grounded twin steel support legs extending deep below terrain
    for (const lo of [-5.2, 5.2]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 12, 0.42), boardLegMat);
      leg.position.set(bx + s.tx * lo, s.y - 1.2, bz + s.tz * lo);
      world.add(leg);
    }
  }

  // Braking Distance Boards (300/200/100) — grounded with steel posts!
  const boardMats = {
    300: new THREE.MeshBasicMaterial({ map: createBoardTexture('300'), side: THREE.DoubleSide }),
    200: new THREE.MeshBasicMaterial({ map: createBoardTexture('200'), side: THREE.DoubleSide }),
    100: new THREE.MeshBasicMaterial({ map: createBoardTexture('100'), side: THREE.DoubleSide }),
  };
  const boardGeo = new THREE.PlaneGeometry(3.8, 3.8);
  const brakingIndices = [
    Math.floor(track.sectors[0].i0 + 62),
    track.landmarks[2].sampleIndex - 14,
    track.landmarks[4].sampleIndex - 18,
  ];
  for (const bi of brakingIndices) {
    const safeIdx = ((bi % track.count) + track.count) % track.count;
    [300, 200, 100].forEach((lbl, k) => {
      const idx = (safeIdx - (2 - k) * 9 + track.count) % track.count;
      const s = track.samples[idx];
      const bx = s.x - s.rx * (BARRIER_OFFSET + 3.2);
      const bz = s.z - s.rz * (BARRIER_OFFSET + 3.2);
      const board = new THREE.Mesh(boardGeo, boardMats[lbl]);
      board.position.set(bx, s.y + 3.0, bz);
      board.rotation.y = Math.atan2(s.tx, s.tz) + Math.PI;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.5, 0.32), boardLegMat);
      leg.position.set(bx, s.y - 1.2, bz);
      world.add(board, leg);
    });
  }

  // 14. Detailed Arched Streetlights + Additive Volumetric Light Cones!
  const poleGeo = new THREE.CylinderGeometry(0.18, 0.28, 12, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.72, roughness: 0.35 });
  const poleArmGeo = new THREE.BoxGeometry(3.8, 0.35, 0.45);
  const poleLampGeo = new THREE.BoxGeometry(2.2, 0.36, 0.72);
  const poleLampMat = new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd27a, emissiveIntensity: 3.5 });

  const poleCoords = [];
  for (let i = 0; i < track.count; i += 14) {
    const s = track.samples[i];
    if (s.sector === 0 && i < 110) poleCoords.push({ s, side: -1 });
    if (s.sector === 4) poleCoords.push({ s, side: 1 });
  }
  const polesInst = new THREE.InstancedMesh(poleGeo, poleMat, poleCoords.length);
  const armsInst = new THREE.InstancedMesh(poleArmGeo, poleMat, poleCoords.length);
  const lampsInst = new THREE.InstancedMesh(poleLampGeo, poleLampMat, poleCoords.length);
  poleCoords.forEach((p, idx) => {
    const ox = p.s.rx * (BARRIER_OFFSET + 2.0) * p.side;
    const oz = p.s.rz * (BARRIER_OFFSET + 2.0) * p.side;
    const yaw = Math.atan2(p.s.tx, p.s.tz);
    dummy.position.set(p.s.x + ox, p.s.y + 5.5, p.s.z + oz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    polesInst.setMatrixAt(idx, dummy.matrix);

    const lx = p.s.x + ox - p.s.rx * 1.9 * p.side;
    const lz = p.s.z + oz - p.s.rz * 1.9 * p.side;
    dummy.position.set(lx, p.s.y + 11.4, lz);
    dummy.updateMatrix();
    armsInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx - p.s.rx * 0.7 * p.side, p.s.y + 11.15, lz - p.s.rz * 0.7 * p.side);
    dummy.updateMatrix();
    lampsInst.setMatrixAt(idx, dummy.matrix);

    // Lightweight volumetric glow cone downward onto tarmac
    const cone = createStreetlightCone(11.2);
    cone.position.set(lx - p.s.rx * 0.7 * p.side, p.s.y + 11.1, lz - p.s.rz * 0.7 * p.side);
    world.add(cone);
  });
  world.add(polesInst, armsInst, lampsInst);

  // 15. Deterministic PRNG
  let seed = 884217;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 16. Detailed Lacy Multi-Whorl Nordic Spruce Trees (alpha-masked feathery boughs — zero cones!)
  const { trunkGeo: spruceTrunkGeo, foliageGeo: spruceFolGeo } = createSpruceGeometries();
  const spruceTexGreen = createSpruceBranchTexture(false);
  const spruceTexSnow = createSpruceBranchTexture(true);
  const aoGeo = new THREE.PlaneGeometry(14.0, 14.0);
  aoGeo.rotateX(-Math.PI / 2);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x453020, roughness: 0.94 });
  const spruceGreenMat = createFoliageMaterial(spruceTexGreen, timeUniform, SUN_DIR, 0x9ec964);
  const spruceSnowMat = createFoliageMaterial(spruceTexSnow, timeUniform, SUN_DIR, 0xd8e8f5);

  const MAX_TREES = 1720;
  const MAX_SNOW_TREES = 560;
  const trunkInst = new THREE.InstancedMesh(spruceTrunkGeo, barkMat, MAX_TREES);
  const folInst = new THREE.InstancedMesh(spruceFolGeo, spruceGreenMat, MAX_TREES);
  const snowTrunkInst = new THREE.InstancedMesh(spruceTrunkGeo, barkMat, MAX_SNOW_TREES);
  const snowFolInst = new THREE.InstancedMesh(spruceFolGeo, spruceSnowMat, MAX_SNOW_TREES);
  const treeAoInst = new THREE.InstancedMesh(aoGeo, aoDiscMat, MAX_TREES + MAX_SNOW_TREES);
  folInst.castShadow = true;
  snowFolInst.castShadow = true;

  const placedTrees = [];
  let treesPlaced = 0;
  let snowPlaced = 0;
  let attempts = 0;
  const cVar = new THREE.Color();
  while ((treesPlaced < MAX_TREES || snowPlaced < MAX_SNOW_TREES) && attempts < 64000) {
    attempts++;
    let tx, tz;
    if ((treesPlaced + snowPlaced) < 1300) {
      const s = track.samples[(rand() * track.count) | 0];
      if (s.biome === 'coast' && rand() < 0.65) continue;
      if (s.biome === 'swamp' && rand() < 0.85) continue;
      const side = rand() < 0.5 ? -1 : 1;
      const off = BARRIER_OFFSET + 13 + rand() * 175;
      tx = s.x + s.rx * off * side;
      tz = s.z + s.rz * off * side;
    } else {
      tx = b.minX - 750 + rand() * (b.width + 2100);
      tz = b.minZ - 750 + rand() * (b.depth + 1900);
    }
    const { near, dRiv } = evalTerrain(tx, tz);
    if (track.isValleyMap && dRiv < 92) continue;
    const y = sampleMeshY(tx, tz);
    if (y < 16 || y > 385) continue;
    const minTreeClear = track.isValleyMap ? (BARRIER_OFFSET + 18) : (BARRIER_OFFSET + 12);
    if (near.absDist < minTreeClear) continue;
    if (near.index < 90 && near.absDist < 84) continue;
    if (inStandZone(tx, tz)) continue;

    const isSnow = y > 185;
    if (isSnow && snowPlaced >= MAX_SNOW_TREES) continue;
    if (!isSnow && treesPlaced >= MAX_TREES) continue;

    const sc = 0.78 + rand() * 1.15;
    const yaw = rand() * Math.PI * 2;
    dummy.position.set(tx, y - 0.65, tz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sc, sc * (0.9 + rand() * 0.25), sc);
    dummy.updateMatrix();

    if (isSnow) {
      snowTrunkInst.setMatrixAt(snowPlaced, dummy.matrix);
      snowFolInst.setMatrixAt(snowPlaced, dummy.matrix);
      snowPlaced++;
    } else {
      trunkInst.setMatrixAt(treesPlaced, dummy.matrix);
      folInst.setMatrixAt(treesPlaced, dummy.matrix);
      treesPlaced++;
    }
    placedTrees.push({ x: tx, z: tz, y });

    dummy.position.set(tx, y + 0.15, tz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sc * 0.95, 1, sc * 0.95);
    dummy.updateMatrix();
    treeAoInst.setMatrixAt(treesPlaced + snowPlaced - 1, dummy.matrix);
  }
  // Spatial 4x4 chunk splitter so Three.js frustum-culls trees & grass outside camera / shadow frustum!
  const _chMat = new THREE.Matrix4();
  const _chPos = new THREE.Vector3();
  const _chCol = new THREE.Color();
  function addChunkedInstanced(srcInst, geo, mat, castShadow = false, grid = 4) {
    if (!srcInst || srcInst.count === 0) return;
    const minX = b.minX - 800;
    const minZ = b.minZ - 800;
    const spanX = Math.max(1, b.width + 2200);
    const spanZ = Math.max(1, b.depth + 2000);
    const buckets = new Map();
    const hasColors = Boolean(srcInst.instanceColor);
    for (let i = 0; i < srcInst.count; i++) {
      srcInst.getMatrixAt(i, _chMat);
      _chPos.setFromMatrixPosition(_chMat);
      const gx = Math.max(0, Math.min(grid - 1, Math.floor(((_chPos.x - minX) / spanX) * grid)));
      const gz = Math.max(0, Math.min(grid - 1, Math.floor(((_chPos.z - minZ) / spanZ) * grid)));
      const key = gx * grid + gz;
      let arr = buckets.get(key);
      if (!arr) { arr = []; buckets.set(key, arr); }
      const entry = { m: _chMat.clone() };
      if (hasColors) {
        srcInst.getColorAt(i, _chCol);
        entry.c = _chCol.clone();
      }
      arr.push(entry);
    }
    for (const arr of buckets.values()) {
      const mesh = new THREE.InstancedMesh(geo, mat, arr.length);
      for (let i = 0; i < arr.length; i++) {
        mesh.setMatrixAt(i, arr[i].m);
        if (hasColors && arr[i].c) mesh.setColorAt(i, arr[i].c);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (hasColors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.castShadow = castShadow;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      world.add(mesh);
    }
    srcInst.dispose();
  }

  trunkInst.count = treesPlaced;
  folInst.count = treesPlaced;
  snowTrunkInst.count = snowPlaced;
  snowFolInst.count = snowPlaced;
  treeAoInst.count = treesPlaced + snowPlaced;
  addChunkedInstanced(trunkInst, spruceTrunkGeo, barkMat, false, 4);
  addChunkedInstanced(folInst, spruceFolGeo, spruceGreenMat, true, 4);
  addChunkedInstanced(snowTrunkInst, spruceTrunkGeo, barkMat, false, 4);
  addChunkedInstanced(snowFolInst, spruceFolGeo, spruceSnowMat, true, 4);
  addChunkedInstanced(treeAoInst, aoGeo, aoDiscMat, false, 4);

  // 16b. Detailed Broadleaf Oak Trees (2x denser: forked trunk + 14 lacy alpha-masked leaf cards!)
  const { trunkGeo: oakTrunkGeo, foliageGeo: oakFolGeo } = createBroadleafGeometries();
  const oakTex = createLeafClusterTexture();
  const oakFolMat = createFoliageMaterial(oakTex, timeUniform, SUN_DIR, 0xb8dc66);
  const MAX_OAKS = 640;
  const oakTrunkInst = new THREE.InstancedMesh(oakTrunkGeo, barkMat, MAX_OAKS);
  const oakFolInst = new THREE.InstancedMesh(oakFolGeo, oakFolMat, MAX_OAKS);
  oakFolInst.castShadow = true;

  let oaksPlaced = 0;
  attempts = 0;
  while (oaksPlaced < MAX_OAKS && attempts < 22000) {
    attempts++;
    let ox, oz;
    if (oaksPlaced < 440) {
      const s = track.samples[(rand() * track.count) | 0];
      if (s.biome === 'mountain') continue;
      const side = rand() < 0.5 ? -1 : 1;
      const off = BARRIER_OFFSET + 16 + rand() * 215;
      ox = s.x + s.rx * off * side;
      oz = s.z + s.rz * off * side;
    } else {
      ox = b.minX - 500 + rand() * (b.width + 1500);
      oz = b.minZ - 500 + rand() * (b.depth + 1300);
    }
    const { near, dRiv } = evalTerrain(ox, oz);
    if (track.isValleyMap && dRiv < 92) continue;
    const y = sampleMeshY(ox, oz);
    const minOakClear = track.isValleyMap ? (BARRIER_OFFSET + 19) : (BARRIER_OFFSET + 14);
    if (y < 15.5 || y > 188 || near.absDist < minOakClear) continue;
    if (near.index < 90 && near.absDist < 84) continue;
    if (inStandZone(ox, oz)) continue;
    const sc = 0.78 + rand() * 1.1;
    dummy.position.set(ox, y - 0.65, oz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    oakTrunkInst.setMatrixAt(oaksPlaced, dummy.matrix);
    oakFolInst.setMatrixAt(oaksPlaced, dummy.matrix);
    placedTrees.push({ x: ox, z: oz, y });
    oaksPlaced++;
  }
  oakTrunkInst.count = oaksPlaced;
  oakFolInst.count = oaksPlaced;
  addChunkedInstanced(oakTrunkInst, oakTrunkGeo, barkMat, false, 4);
  addChunkedInstanced(oakFolInst, oakFolGeo, oakFolMat, true, 4);

  // 16c. True Procedural Geometry Grass (3x denser: 10,800 curved clumps = 64,800 wind-swaying 3D blades!)
  // Surrounds track shoulders, rings every tree grove, and blankets open meadows!
  const MAX_GRASS = 10800;
  const grassGeo = createGrassClumpGeometry();
  const grassMat = createGrassBladeMaterial(timeUniform);
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, MAX_GRASS);
  let tuftsPlaced = 0;
  attempts = 0;
  const placeGrassClump = (gx, gz, largeMeadow = false) => {
    const { near, dRiv } = evalTerrain(gx, gz);
    if (track.isValleyMap && dRiv < 88) return false;
    const y = sampleMeshY(gx, gz);
    if (y < 14 || y > 240 || near.absDist < BARRIER_OFFSET + 1.8) return false;
    const baseSc = largeMeadow ? (1.2 + rand() * 1.75) : (0.85 + rand() * 1.35);
    dummy.position.set(gx, y - 0.18, gz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(
      baseSc * (0.9 + rand() * 0.5),
      baseSc * (0.85 + rand() * 0.55),
      baseSc * (0.9 + rand() * 0.5)
    );
    dummy.updateMatrix();
    grassInst.setMatrixAt(tuftsPlaced, dummy.matrix);
    cVar.setHSL(0.21 + rand() * 0.09, 0.28 + rand() * 0.20, 0.72 + rand() * 0.28);
    grassInst.setColorAt(tuftsPlaced, cVar);
    tuftsPlaced++;
    return true;
  };

  // Ring grass lushly around placed trees so every tree sits inside dense meadow!
  for (let i = 0; i < placedTrees.length && tuftsPlaced < 3400; i++) {
    const t = placedTrees[i];
    if (t.y > 230) continue;
    const perTree = 1 + (i % 2);
    for (let k = 0; k < perTree && tuftsPlaced < 3400; k++) {
      const a = rand() * Math.PI * 2;
      const r = 3.5 + rand() * 16;
      placeGrassClump(t.x + Math.cos(a) * r, t.z + Math.sin(a) * r, false);
    }
  }

  // Dense trackside meadow verges + sweeping open-field grasslands
  while (tuftsPlaced < MAX_GRASS && attempts < 42000) {
    attempts++;
    if (tuftsPlaced < 7600) {
      const s = track.samples[(rand() * track.count) | 0];
      const side = rand() < 0.5 ? -1 : 1;
      const off = BARRIER_OFFSET + 2.0 + Math.pow(rand(), 0.78) * 145;
      placeGrassClump(s.x + s.rx * off * side, s.z + s.rz * off * side, off > 55);
    } else {
      const gx = b.minX - 450 + rand() * (b.width + 1300);
      const gz = b.minZ - 450 + rand() * (b.depth + 1300);
      placeGrassClump(gx, gz, true);
    }
  }
  grassInst.count = tuftsPlaced;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  addChunkedInstanced(grassInst, grassGeo, grassMat, false, 5);

  // 17. Coastal Palm Trees (Map 1) OR Swamp Cypress / Marsh Trees (Map 2)
  let palmsPlaced = 0;
  if (!track.isValleyMap) {
    const MAX_PALMS = 320;
    const pTrunkGeo = new THREE.CylinderGeometry(0.38, 0.72, 13.5, 6);
    const pFrondGeo = new THREE.ConeGeometry(1.7, 9.2, 4);
    pFrondGeo.scale(1.0, 1.0, 0.35);
    const pTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8b6b4a, roughness: 0.9 });
    const pTopMat = new THREE.MeshStandardMaterial({ color: 0x3f9c42, roughness: 0.72 });
    const pTrunkInst = new THREE.InstancedMesh(pTrunkGeo, pTrunkMat, MAX_PALMS);
    const pFrondInst = new THREE.InstancedMesh(pFrondGeo, pTopMat, MAX_PALMS * 5);
    const palmAoInst = new THREE.InstancedMesh(aoGeo, aoDiscMat, MAX_PALMS);

    attempts = 0;
    while (palmsPlaced < MAX_PALMS && attempts < 14000) {
      attempts++;
      const sIdx = track.sectors[3].i0 + ((rand() * (track.sectors[4].i1 - track.sectors[3].i0)) | 0);
      const s = track.samples[Math.min(track.count - 1, sIdx)];
      const side = rand() < 0.72 ? -1 : 1;
      const off = BARRIER_OFFSET + 14 + rand() * 165;
      const px = s.x + s.rx * off * side + (rand() - 0.5) * 55;
      const pz = s.z + s.rz * off * side + (rand() - 0.5) * 55;
      const { near } = evalTerrain(px, pz);
      const y = sampleMeshY(px, pz);
      if (y < 0.8 || y > 30) continue;
      if (near.absDist < BARRIER_OFFSET + 13) continue;
      if (inStandZone(px, pz)) continue;

      const sc = 0.85 + rand() * 0.65;
      const tilt = (rand() - 0.5) * 0.22;
      dummy.position.set(px, y + 6.2 * sc, pz);
      dummy.rotation.set(tilt, rand() * Math.PI * 2, tilt * 0.6);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(palmsPlaced, dummy.matrix);

      const topX = px + tilt * 6.8 * sc;
      const topY = y + 12.6 * sc;
      const topZ = pz + tilt * 6.8 * sc;
      const baseYaw = rand() * Math.PI * 2;
      for (let f = 0; f < 5; f++) {
        const ang = baseYaw + (f / 5) * Math.PI * 2;
        dummy.position.set(topX + Math.cos(ang) * 3.2 * sc, topY - 0.6 * sc, topZ + Math.sin(ang) * 3.2 * sc);
        dummy.rotation.order = 'YXZ';
        dummy.rotation.set(1.18, -ang + Math.PI * 0.5, 0);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        pFrondInst.setMatrixAt(palmsPlaced * 5 + f, dummy.matrix);
      }

      dummy.position.set(px, y + 0.15, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sc * 0.8, 1, sc * 0.8);
      dummy.updateMatrix();
      palmAoInst.setMatrixAt(palmsPlaced, dummy.matrix);
      palmsPlaced++;
    }
    pTrunkInst.count = palmsPlaced;
    pFrondInst.count = palmsPlaced * 5;
    palmAoInst.count = palmsPlaced;
    world.add(pTrunkInst, pFrondInst, palmAoInst);
  } else {
    // Swamp Cypress / Marsh trees using feathery alpha-masked broadleaf & spruce rigs (zero lollipop blobs!)
    const MAX_CYPRESS = 380;
    const cypFolMat = createFoliageMaterial(oakTex, timeUniform, SUN_DIR, 0x73853a);
    const cypTrunkInst = new THREE.InstancedMesh(oakTrunkGeo, barkMat, MAX_CYPRESS);
    const cypFolInst = new THREE.InstancedMesh(oakFolGeo, cypFolMat, MAX_CYPRESS);
    let cypPlaced = 0;
    const swampSec = track.sectors[4];
    attempts = 0;
    while (cypPlaced < MAX_CYPRESS && attempts < 14000) {
      attempts++;
      const sIdx = swampSec.i0 + ((rand() * (swampSec.i1 - swampSec.i0)) | 0);
      const s = track.samples[Math.min(track.count - 1, sIdx)];
      const side = rand() < 0.5 ? -1 : 1;
      const off = BARRIER_OFFSET + 16 + rand() * 220;
      const cx = s.x + s.rx * off * side + (rand() - 0.5) * 60;
      const cz = s.z + s.rz * off * side + (rand() - 0.5) * 60;
      const { near } = evalTerrain(cx, cz);
      if (near.absDist < BARRIER_OFFSET + 14) continue;
      if (inStandZone(cx, cz)) continue;
      const wy = Math.max(track.swampWaterY - 0.9, sampleMeshY(cx, cz));
      if (wy > 28) continue;
      const sc = 0.88 + rand() * 1.15;
      dummy.position.set(cx, wy - 0.8, cz);
      dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
      dummy.scale.set(sc * 0.95, sc * (0.95 + rand() * 0.35), sc * 0.95);
      dummy.updateMatrix();
      cypTrunkInst.setMatrixAt(cypPlaced, dummy.matrix);
      cypFolInst.setMatrixAt(cypPlaced, dummy.matrix);
      cypPlaced++;
    }
    cypTrunkInst.count = cypPlaced;
    cypFolInst.count = cypPlaced;
    world.add(cypTrunkInst, cypFolInst);
    palmsPlaced = cypPlaced;
  }

  // 18. Stratified Angular Granite Boulders (Map 2: denser, deeply embedded, strict radius clearance!)
  const MAX_ROCKS = track.isValleyMap ? 680 : 420;
  const rockGeo = createStratifiedBoulderGeo();
  const rockMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    normalMap: terrainPBR.normalMap,
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.94,
    metalness: 0.04,
  });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, MAX_ROCKS);
  let rocksPlaced = 0;
  attempts = 0;
  while (rocksPlaced < MAX_ROCKS && attempts < 18000) {
    attempts++;
    let rx, rz;
    if (track.isValleyMap && rocksPlaced < 420) {
      const s = track.samples[(rand() * track.count) | 0];
      const side = rand() < 0.5 ? -1 : 1;
      const off = BARRIER_OFFSET + 36 + rand() * 145;
      rx = s.x + s.rx * off * side + (rand() - 0.5) * 35;
      rz = s.z + s.rz * off * side + (rand() - 0.5) * 35;
    } else {
      rx = b.minX - 500 + rand() * (b.width + 1800);
      rz = b.minZ - 650 + rand() * (b.depth + 1400);
    }
    const { near, dRiv } = evalTerrain(rx, rz);
    if (track.isValleyMap && dRiv < 96) continue;
    const y = sampleMeshY(rx, rz);
    if (y < 14) continue;
    const isMound = y < 140;
    const sc = isMound ? (1.0 + rand() * 1.6) : (1.1 + rand() * 2.1);
    const minRockClear = track.isValleyMap ? (BARRIER_OFFSET + 26 + sc * 12) : (BARRIER_OFFSET + 20);
    if (near.absDist < minRockClear) continue;
    if (near.index < 90 && near.absDist < 90) continue;
    if (inStandZone(rx, rz)) continue;
    // Skip sheer slopes so boulders never hang off cliffs
    const slopeCheck = Math.max(
      Math.abs(y - sampleMeshY(rx + 28, rz)),
      Math.abs(y - sampleMeshY(rx, rz + 28))
    );
    if (slopeCheck > (track.isValleyMap ? 14 : 20)) continue;
    dummy.position.set(rx, y - sc * (track.isValleyMap ? 3.2 : 2.4), rz);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(sc * (1.1 + rand() * 0.7), sc * (isMound ? 0.52 : 0.72), sc * (1.1 + rand() * 0.7));
    dummy.updateMatrix();
    rockInst.setMatrixAt(rocksPlaced, dummy.matrix);
    rocksPlaced++;
  }
  rockInst.count = rocksPlaced;
  world.add(rockInst);

  // 18b. Circuit Ornaments:
  // Map 2: NO floating huts/tents/footbridges outside Start/Finish — replaced by grounded tire stacks!
  if (!track.isValleyMap) {
    // Overhead pedestrian footbridges crossing S1 & S3 connecting infield islands
    for (const bIdx of [track.sectors[0].i0 + 180, track.sectors[2].i0 + 110]) {
      const bs = track.samples[bIdx % track.count];
      const bridge = new THREE.Group();
      bridge.position.set(bs.x, bs.y, bs.z);
      bridge.rotation.y = Math.atan2(bs.tx, bs.tz);
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.35 });
      const glassM = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, roughness: 0.1 });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 18, 1.4, 6.2), steelMat);
      deck.position.y = 10.5;
      const glassWall = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 18, 3.0, 5.4), glassM);
      glassWall.position.y = 12.6;
      const roofB = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 19, 0.7, 7.0), steelMat);
      roofB.position.y = 14.3;
      for (const sx of [-(ROAD_WIDTH * 0.5 + 8), ROAD_WIDTH * 0.5 + 8]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.4, 14.5, 4.8), steelMat);
        leg.position.set(sx, 7.2, 0);
        bridge.add(leg);
      }
      bridge.add(deck, glassWall, roofB);
      world.add(bridge);
    }
  }

  // Digital LED Lap Scoreboard Tower beside Start/Finish (deep grounded pole!)
  const scoreS = track.samples[6];
  const scoreOff = track.isValleyMap ? 38 : 32;
  const scoreGroup = new THREE.Group();
  scoreGroup.position.set(scoreS.x + scoreS.rx * scoreOff, scoreS.y, scoreS.z + scoreS.rz * scoreOff);
  scoreGroup.rotation.y = Math.atan2(scoreS.tx, scoreS.tz) + Math.PI / 2;
  const sPoleH = track.isValleyMap ? 44 : 26;
  const sPole = new THREE.Mesh(new THREE.BoxGeometry(3.2, sPoleH, 3.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7 }));
  sPole.position.y = track.isValleyMap ? 4 : 13;
  const sTex = createSponsorTexture('LAP 1 • 350 KM/J', '#ef4444');
  const sPanel = new THREE.Mesh(
    new THREE.BoxGeometry(24, 10, 1.4),
    new THREE.MeshStandardMaterial({ map: sTex, emissiveMap: sTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 1.4 })
  );
  sPanel.position.y = 26;
  scoreGroup.add(sPole, sPanel);
  world.add(scoreGroup);

  // Tire Barrier Stacks flush along guardrail on sharp bends (+ Marshal Huts only on Map 1)
  const hutMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const hutRoofMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92 });
  const tireRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.85 });
  const tireGeo = new THREE.CylinderGeometry(1.05, 1.05, 1.7, 10);

  if (track.isValleyMap) {
    // Rich instanced red/black tire barrier stacks tucked cleanly along outside guardrails of sharp curves!
    const tireTransforms = [];
    const tireColors = [];
    for (let i = 14; i < track.count - 14; i += 24) {
      const s = track.samples[i];
      if (s.curvAbs <= 0.0028) continue;
      const side = s.curvSigned >= 0 ? -1 : 1;
      for (let t = 0; t < 5; t++) {
        const idx = (i + (t - 2) * 2 + track.count) % track.count;
        const ts = track.samples[idx];
        const ep = getEdgePoint(ts, (BARRIER_OFFSET - 1.35) * side);
        tireTransforms.push([ep.x, ep.y + 0.82, ep.z]);
        tireColors.push(t % 2 === 0 ? 0 : 1);
      }
    }
    if (tireTransforms.length > 0) {
      const tireInst = new THREE.InstancedMesh(tireGeo, new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.05 }), tireTransforms.length);
      const tcBlack = new THREE.Color(0x18181b);
      const tcRed = new THREE.Color(0xdc2626);
      tireTransforms.forEach(([x, y, z], idx) => {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tireInst.setMatrixAt(idx, dummy.matrix);
        tireInst.setColorAt(idx, tireColors[idx] === 0 ? tcBlack : tcRed);
      });
      if (tireInst.instanceColor) tireInst.instanceColor.needsUpdate = true;
      world.add(tireInst);
    }
  } else {
    for (let i = 20; i < track.count; i += 65) {
      const s = track.samples[i];
      const side = (i / 65) % 2 === 0 ? 1 : -1;
      const hx = s.x + s.rx * (BARRIER_OFFSET + 8.5) * side;
      const hz = s.z + s.rz * (BARRIER_OFFSET + 8.5) * side;
      const hut = new THREE.Group();
      hut.position.set(hx, s.y, hz);
      hut.rotation.y = Math.atan2(s.tx, s.tz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.4, 4.2), hutMat);
      body.position.y = 1.7;
      const hRoof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.5, 5.0), hutRoofMat);
      hRoof.position.y = 3.6;
      hut.add(body, hRoof);
      world.add(hut);

      if (s.curvAbs > 0.0025) {
        for (let t = 0; t < 4; t++) {
          const tire = new THREE.Mesh(tireGeo, t % 2 === 0 ? tireMat : tireRedMat);
          tire.position.set(
            s.x + s.rx * (BARRIER_OFFSET - 1.4) * side + s.tx * (t * 2.3 - 3.5),
            s.y + 0.9,
            s.z + s.rz * (BARRIER_OFFSET - 1.4) * side + s.tz * (t * 2.3 - 3.5)
          );
          world.add(tire);
        }
      }
    }

    // Spectator Canopy Tents on the opposite side of Inner Arena (S1) & Valley Hairpin (S3)
    const tentColors = [0x3b82f6, 0xef4444, 0xf59e0b, 0x10b981, 0xf8fafc];
    for (const lmIdx of [1, 4]) {
      const ls = track.samples[track.landmarks[lmIdx].sampleIndex];
      for (let k = 0; k < 5; k++) {
        const ox = ls.x - ls.rx * (BARRIER_OFFSET + 18 + k * 6) + ls.tx * ((k - 2) * 18);
        const oz = ls.z - ls.rz * (BARRIER_OFFSET + 18 + k * 6) + ls.tz * ((k - 2) * 18);
        if (inStandZone(ox, oz)) continue;
        const ty = sampleMeshY(ox, oz);
        if (ty < 12) continue;
        const tent = new THREE.Mesh(
          new THREE.ConeGeometry(5.5, 5.2, 4),
          new THREE.MeshStandardMaterial({ color: tentColors[k % tentColors.length], roughness: 0.7 })
        );
        tent.position.set(ox, ty + 2.4, oz);
        tent.rotation.y = Math.PI / 4 + k * 0.2;
        world.add(tent);
      }
    }
  }

  // Coastal Sailboats floating in the Ocean beside S4 Golden Beach (Map 1 only!)
  const boats = [];
  if (!track.isValleyMap) {
    for (let i = 0; i < 6; i++) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.2, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
      hull.position.y = 1.0;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 18, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      mast.position.y = 10;
      const sail = new THREE.Mesh(new THREE.ConeGeometry(6.2, 14, 3), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3e0, emissiveIntensity: 0.12, side: THREE.DoubleSide }));
      sail.position.set(0, 10.5, 1.5);
      sail.scale.set(0.12, 1, 1);
      boat.add(hull, mast, sail);
      boat.position.set(b.minX - 240 - i * 190, 0.2, b.minZ + 380 + i * 360);
      boat.rotation.y = 0.2 + i * 0.35;
      world.add(boat);
      boats.push(boat);
    }
  }

  // 18c. Weather Surface Hazards: Rain Puddles & Snow Drifts (scaled by graphics setting!)
  function createPuddleTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    const drawBlob = (x, y, rx, ry, rot) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
      grad.addColorStop(0, 'rgba(205, 228, 255, 0.88)');
      grad.addColorStop(0.65, 'rgba(130, 170, 215, 0.70)');
      grad.addColorStop(1, 'rgba(100, 140, 190, 0)');
      ctx.scale(1, ry / rx);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawBlob(128, 128, 92, 68, 0.35);
    drawBlob(86, 114, 52, 38, -0.4);
    drawBlob(174, 142, 48, 36, 0.8);
    drawBlob(120, 168, 42, 28, 0.1);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSnowDriftTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    const drawMound = (x, y, rx, ry, a) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
      grad.addColorStop(0, `rgba(248, 252, 255, ${a})`);
      grad.addColorStop(0.6, `rgba(222, 236, 250, ${a * 0.82})`);
      grad.addColorStop(1, 'rgba(205, 224, 244, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawMound(128, 128, 98, 62, 0.94);
    drawMound(82, 134, 56, 40, 0.86);
    drawMound(178, 120, 58, 42, 0.88);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const MAX_HAZARDS = 260;
  const hazardMeta = [];
  const puddleGeo = new THREE.PlaneGeometry(1, 1);
  puddleGeo.rotateX(-Math.PI / 2);
  const puddleMatHigh = new THREE.MeshPhysicalMaterial({
    map: createPuddleTexture(),
    color: 0x6ea8dc,
    metalness: 0.92,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const puddleMatLow = new THREE.MeshBasicMaterial({
    map: createPuddleTexture(),
    color: 0x5c8ab8,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });

  // Slightly raised sculpted snow drift geometry so it reads like real accumulated snow!
  const snowDriftGeo = new THREE.PlaneGeometry(1, 1, 6, 4);
  snowDriftGeo.rotateX(-Math.PI / 2);
  {
    const sp = snowDriftGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i);
      const z = sp.getZ(i);
      const r = Math.min(1, Math.hypot(x * 2, z * 2));
      const bump = Math.max(0, Math.cos(r * Math.PI * 0.5)) * 0.14;
      sp.setY(i, bump);
    }
    snowDriftGeo.computeVertexNormals();
  }
  const snowDriftTex = createSnowDriftTexture();
  const snowDriftMatHigh = new THREE.MeshStandardMaterial({
    map: snowDriftTex,
    color: 0xf1f7ff,
    roughness: 0.88,
    metalness: 0.02,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const snowDriftMatLow = new THREE.MeshBasicMaterial({
    map: snowDriftTex,
    color: 0xe6f0fb,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });

  const puddleInst = new THREE.InstancedMesh(puddleGeo, puddleMatHigh, MAX_HAZARDS);
  const snowDriftInst = new THREE.InstancedMesh(snowDriftGeo, snowDriftMatHigh, MAX_HAZARDS);
  puddleInst.frustumCulled = false; // Prevent culling 30km track-wide instances!
  snowDriftInst.frustumCulled = false;
  puddleInst.visible = false;
  snowDriftInst.visible = false;

  const hStep = Math.max(2, Math.floor(track.count / MAX_HAZARDS));
  let hPlaced = 0;
  for (let i = 1; i < track.count && hPlaced < MAX_HAZARDS; i += hStep) {
    const s = track.samples[i];
    const side = (hPlaced % 3 === 0) ? 0 : (hPlaced % 2 === 0 ? 1 : -1);
    const lat = side === 0
      ? (rand() - 0.5) * 6.0
      : side * (ROAD_WIDTH * 0.24 + rand() * (ROAD_WIDTH * 0.20));
    const px = s.x + s.rx * lat;
    const pz = s.z + s.rz * lat;
    const py = s.y + lat * Math.tan(s.banking) + 0.12;
    const w = 5.4 + rand() * 6.8;
    const l = 9.0 + rand() * 14.0;
    const yaw = Math.atan2(s.tx, s.tz) + (rand() - 0.5) * 0.35;

    dummy.position.set(px, py, pz);
    dummy.rotation.set(-Math.asin(Math.max(-0.3, Math.min(0.3, s.ty))), yaw, s.banking * 0.8);
    dummy.scale.set(w, 1, l);
    dummy.updateMatrix();
    puddleInst.setMatrixAt(hPlaced, dummy.matrix);

    // Snow drifts slightly thicker & clearly visible against dark asphalt
    dummy.scale.set(w * 1.25, 1.4 + rand() * 0.9, l * 1.18);
    dummy.position.y = py + 0.04;
    dummy.updateMatrix();
    snowDriftInst.setMatrixAt(hPlaced, dummy.matrix);

    hazardMeta.push({ x: px, z: pz, r: Math.max(w, l) * 0.44 });
    hPlaced++;
  }
  puddleInst.count = hPlaced;
  snowDriftInst.count = hPlaced;
  puddleInst.instanceMatrix.needsUpdate = true;
  snowDriftInst.instanceMatrix.needsUpdate = true;
  world.add(puddleInst, snowDriftInst);

  let activeWeatherName = 'clear';
  let activeGfxLevel = 'med';
  let activeFogObj = null;
  let targetTimeKey = 'sunset';
  let smoothRain = 0, smoothSnow = 0, smoothFog = 0;
  let targetRain = 0, targetSnow = 0, targetFog = 0;
  const targetFogColor = new THREE.Color(TIME_PRESETS.sunset.fogColor);
  let targetFogDensity = TIME_PRESETS.sunset.fogDensity;
  let targetOvercast = 0;
  let targetSunInt = TIME_PRESETS.sunset.sunInt;
  let targetHemiInt = TIME_PRESETS.sunset.hemiInt;
  let targetExposure = TIME_PRESETS.sunset.exposure;

  let lastHazRain = -1;
  let lastHazSnow = -1;
  function updateHazardVisuals() {
    const isLow = activeGfxLevel === 'low';
    const isMed = activeGfxLevel === 'med';
    const count = isLow ? Math.floor(hPlaced * 0.32) : isMed ? Math.floor(hPlaced * 0.68) : hPlaced;

    puddleInst.visible = smoothRain > 0.02;
    puddleInst.count = count;
    puddleInst.material = isLow ? puddleMatLow : puddleMatHigh;
    puddleMatHigh.opacity = 0.78 * smoothRain;
    puddleMatLow.opacity = 0.56 * smoothRain;

    snowDriftInst.visible = smoothSnow > 0.02;
    snowDriftInst.count = count;
    snowDriftInst.material = isLow ? snowDriftMatLow : snowDriftMatHigh;
    snowDriftMatHigh.opacity = 0.92 * smoothSnow;
    snowDriftMatLow.opacity = 0.82 * smoothSnow;
    lastHazRain = smoothRain;
    lastHazSnow = smoothSnow;
  }

  const TIME_CYCLE = ['morning', 'noon', 'sunset', 'night'];
  let dynamicTimeEnabled = false;
  let dynamicTimePhase = 2.0; // starts at sunset when toggled on
  const _cA = new THREE.Color();
  const _cB = new THREE.Color();
  const _dA = new THREE.Vector3();
  const _dB = new THREE.Vector3();
  const lerpHex = (target, hexA, hexB, t) => {
    _cA.setHex(hexA); _cB.setHex(hexB);
    target.lerpColors(_cA, _cB, t);
  };
  function applyInterpolatedTime(phase, fogObj) {
    const p = ((phase % 4) + 4) % 4;
    const iA = Math.floor(p) % 4;
    const iB = (iA + 1) % 4;
    const rawT = p - Math.floor(p);
    const t = rawT * rawT * (3 - 2 * rawT); // smoothstep ease
    const A = TIME_PRESETS[TIME_CYCLE[iA]];
    const B = TIME_PRESETS[TIME_CYCLE[iB]];

    _dA.copy(A.sunDir); _dB.copy(B.sunDir);
    activeSunDir.lerpVectors(_dA, _dB, t).normalize();
    skyUniforms.uSunDir.value.copy(activeSunDir);
    lerpHex(skyUniforms.uZenith.value, A.zenith, B.zenith, t);
    lerpHex(skyUniforms.uMidSky.value, A.midSky, B.midSky, t);
    lerpHex(skyUniforms.uHorizon.value, A.horizon, B.horizon, t);
    lerpHex(skyUniforms.uSunGlow.value, A.sunGlow, B.sunGlow, t);
    lerpHex(skyUniforms.uCloudShadow.value, A.cloudShadow, B.cloudShadow, t);
    lerpHex(skyUniforms.uCloudRim.value, A.cloudRim, B.cloudRim, t);
    const nightMix = A.nightMix + (B.nightMix - A.nightMix) * t;
    skyUniforms.uNightMix.value = nightMix;

    const isRain = activeWeatherName === 'rain';
    const isSnow = activeWeatherName === 'snow';
    const isFog = activeWeatherName === 'fog';
    const sunDim = isFog ? 0.35 : isRain ? 0.48 : isSnow ? 0.62 : 1.0;

    lerpHex(sun.color, A.sunColor, B.sunColor, t);
    targetSunInt = (A.sunInt + (B.sunInt - A.sunInt) * t) * sunDim;
    lerpHex(hemi.color, A.hemiSky, B.hemiSky, t);
    lerpHex(hemi.groundColor, A.hemiGround, B.hemiGround, t);
    targetHemiInt = (A.hemiInt + (B.hemiInt - A.hemiInt) * t) * (isFog ? 0.92 : isRain ? 0.78 : isSnow ? 1.05 : 1.0);
    lerpHex(fillLight.color, A.fillColor, B.fillColor, t);
    fillLight.intensity = A.fillInt + (B.fillInt - A.fillInt) * t;
    targetExposure = (A.exposure + (B.exposure - A.exposure) * t) * (isRain ? 0.92 : isFog ? 0.96 : 1.0);

    lerpHex(targetFogColor, A.fogColor, B.fogColor, t);
    if (isFog) targetFogColor.lerp(new THREE.Color(nightMix > 0.5 ? 0x243145 : 0xcbd5e1), 0.72);
    else if (isSnow) targetFogColor.lerp(new THREE.Color(nightMix > 0.5 ? 0x2a3b55 : 0xe2e8f0), 0.65);
    else if (isRain) targetFogColor.lerp(new THREE.Color(nightMix > 0.5 ? 0x101c2e : 0x7b8ea6), 0.55);
    targetFogDensity = isFog ? 0.0042 : isSnow ? 0.0016 : isRain ? 0.0011 : (A.fogDensity + (B.fogDensity - A.fogDensity) * t);

    sun.intensity = targetSunInt;
    hemi.intensity = targetHemiInt;
    renderer.toneMappingExposure = targetExposure;
    if (scene.background && scene.background.isColor) scene.background.copy(targetFogColor);
    const fObj = fogObj || activeFogObj;
    if (fObj) {
      fObj.color.copy(targetFogColor);
      fObj.density += (targetFogDensity - fObj.density) * 0.08;
    }
  }

  // 19. Bold Colored Sector Ribbon Overlay visible in Orbit Overview
  const haloGroup = new THREE.Group();
  const haloRibbon = new THREE.Mesh(
    buildRibbonGeometry(track.samples, -44, 44, 18, 1, 100, (s) => sectorColors[s.sector]),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94, side: THREE.DoubleSide })
  );
  haloGroup.add(haloRibbon);
  haloGroup.visible = false;
  world.add(haloGroup);

  // Freeze world matrices on all static meshes/groups so Three.js skips redundant per-frame updates!
  const dynamicSet = new Set([sun, sun.target, haloGroup, ...boats]);
  world.traverse((obj) => {
    if (dynamicSet.has(obj) || obj.isLight) return;
    if (obj.parent && dynamicSet.has(obj.parent)) return;
    if (obj.isMesh || obj.isInstancedMesh) {
      obj.matrixAutoUpdate = false;
      obj.updateMatrix();
    }
  });

  return {
    world,
    sun,
    haloLine: haloGroup,
    treeCount: treesPlaced + snowPlaced + oaksPlaced,
    spruceCount: treesPlaced,
    snowSpruceCount: snowPlaced,
    oakCount: oaksPlaced,
    grassCount: tuftsPlaced,
    palmCount: palmsPlaced,
    rockCount: rocksPlaced,
    grandstandCount: standZones.length,
    setGraphics(level = 'med') {
      activeGfxLevel = level;
      updateHazardVisuals();
    },
    setDynamicTime(enabled, startKey = null) {
      dynamicTimeEnabled = Boolean(enabled);
      if (startKey && TIME_CYCLE.includes(startKey)) {
        dynamicTimePhase = TIME_CYCLE.indexOf(startKey);
      }
    },
    getDynamicTimeInfo() {
      const p = ((dynamicTimePhase % 4) + 4) % 4;
      return {
        phase: p,
        nightMix: skyUniforms.uNightMix.value,
        activeKey: TIME_CYCLE[Math.floor((p + 0.5) % 4)],
      };
    },
    isOnRoadHazard(x, z) {
      if (activeWeatherName !== 'rain' && activeWeatherName !== 'snow') return false;
      const limit = Math.min(puddleInst.count, hazardMeta.length);
      for (let i = 0; i < limit; i++) {
        const h = hazardMeta[i];
        const dx = x - h.x;
        const dz = z - h.z;
        if (dx * dx + dz * dz < h.r * h.r) return true;
      }
      return false;
    },
    setEnvironment(timeOfDay = 'sunset', weather = 'clear', fogObj = null, smooth = false) {
      activeWeatherName = weather;
      activeFogObj = fogObj || activeFogObj;
      targetTimeKey = timeOfDay;
      const tp = TIME_PRESETS[timeOfDay] || TIME_PRESETS.sunset;
      activeSunDir.copy(tp.sunDir);
      skyUniforms.uSunDir.value.copy(tp.sunDir);
      skyUniforms.uZenith.value.setHex(tp.zenith);
      skyUniforms.uMidSky.value.setHex(tp.midSky);
      skyUniforms.uHorizon.value.setHex(tp.horizon);
      skyUniforms.uSunGlow.value.setHex(tp.sunGlow);
      skyUniforms.uCloudShadow.value.setHex(tp.cloudShadow);
      skyUniforms.uCloudRim.value.setHex(tp.cloudRim);
      skyUniforms.uNightMix.value = tp.nightMix;

      const isRain = weather === 'rain';
      const isSnow = weather === 'snow';
      const isFog = weather === 'fog';
      targetRain = isRain ? 1 : 0;
      targetSnow = isSnow ? 1 : 0;
      targetFog = isFog ? 1 : 0;
      targetOvercast = isFog ? 0.92 : isRain ? 0.72 : isSnow ? 0.65 : 0.0;

      const sunDim = isFog ? 0.35 : isRain ? 0.48 : isSnow ? 0.62 : 1.0;
      sun.color.setHex(tp.sunColor);
      targetSunInt = tp.sunInt * sunDim;
      hemi.color.setHex(tp.hemiSky);
      hemi.groundColor.setHex(tp.hemiGround);
      targetHemiInt = tp.hemiInt * (isFog ? 0.92 : isRain ? 0.78 : isSnow ? 1.05 : 1.0);
      fillLight.color.setHex(tp.fillColor);
      fillLight.intensity = tp.fillInt;
      targetExposure = tp.exposure * (isRain ? 0.92 : isFog ? 0.96 : 1.0);

      targetFogColor.setHex(tp.fogColor);
      if (isFog) targetFogColor.lerp(new THREE.Color(tp.nightMix > 0.5 ? 0x243145 : 0xcbd5e1), 0.72);
      else if (isSnow) targetFogColor.lerp(new THREE.Color(tp.nightMix > 0.5 ? 0x2a3b55 : 0xe2e8f0), 0.65);
      else if (isRain) targetFogColor.lerp(new THREE.Color(tp.nightMix > 0.5 ? 0x101c2e : 0x7b8ea6), 0.55);
      targetFogDensity = isFog ? 0.0042 : isSnow ? 0.0016 : isRain ? 0.0011 : tp.fogDensity;

      if (!smooth) {
        smoothRain = targetRain;
        smoothSnow = targetSnow;
        smoothFog = targetFog;
        skyUniforms.uOvercast.value = targetOvercast;
        sun.intensity = targetSunInt;
        hemi.intensity = targetHemiInt;
        renderer.toneMappingExposure = targetExposure;
        scene.background = targetFogColor.clone();
        if (activeFogObj) {
          activeFogObj.color.copy(targetFogColor);
          activeFogObj.density = targetFogDensity;
        }
        updateHazardVisuals();
      }
    },
    update(dt, carPos) {
      timeUniform.value += dt;
      // Smooth continuous dynamic day/night cycle (~160s full loop)
      if (dynamicTimeEnabled) {
        dynamicTimePhase = (dynamicTimePhase + dt * 0.025) % 4.0;
        applyInterpolatedTime(dynamicTimePhase, activeFogObj);
      }
      // Silky-smooth continuous weather transition (fog, overcast, rain puddles, snow drifts!)
      const wLerp = 1 - Math.exp(-0.55 * dt);
      smoothRain += (targetRain - smoothRain) * wLerp;
      smoothSnow += (targetSnow - smoothSnow) * wLerp;
      smoothFog += (targetFog - smoothFog) * wLerp;
      skyUniforms.uOvercast.value += (targetOvercast - skyUniforms.uOvercast.value) * wLerp;
      sun.intensity += (targetSunInt - sun.intensity) * wLerp;
      hemi.intensity += (targetHemiInt - hemi.intensity) * wLerp;
      renderer.toneMappingExposure += (targetExposure - renderer.toneMappingExposure) * wLerp;
      if (scene.background && scene.background.isColor) {
        scene.background.lerp(targetFogColor, wLerp);
      }
      if (activeFogObj) {
        activeFogObj.color.lerp(targetFogColor, wLerp);
        activeFogObj.density += (targetFogDensity - activeFogObj.density) * wLerp;
      }
      if (Math.abs(smoothRain - lastHazRain) > 0.004 || Math.abs(smoothSnow - lastHazSnow) > 0.004) {
        updateHazardVisuals();
      }
      // Gentle bobbing motion for coastal sailboats
      for (let i = 0; i < boats.length; i++) {
        boats[i].rotation.z = Math.sin(timeUniform.value * 1.1 + i) * 0.06;
        boats[i].position.y = 0.2 + Math.sin(timeUniform.value * 1.6 + i * 1.3) * 0.25;
      }
      // Dynamically follow player car with texel-snapped directional shadow frustum!
      if (carPos) {
        const snap = 2.0;
        const sx = Math.round(carPos.x / snap) * snap;
        const sz = Math.round(carPos.z / snap) * snap;
        sun.target.position.set(sx, carPos.y, sz);
        sun.position.set(sx + activeSunDir.x * 360, carPos.y + activeSunDir.y * 360 + 140, sz + activeSunDir.z * 360);
      }
    },
    dispose() {
      asphaltPBR.map.dispose();
      terrainPBR.map.dispose();
      shoulderPBR.map.dispose();
    },
  };
}
