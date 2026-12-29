// =============================================================================
// Procedural 3D Multi-Biome Circuit World Builder (Zero external GLB / Zero CDN)
// Biomes:
//   1. Mountain Pass (S2) — steep climbs up to ~420 m, rocky peaks & snow caps
//   2. Sparse Woodland Forest (S1 & S3) — airy sunlit groves, rocks, meadows
//   3. Coastal Beachfront (S4 & S5) — golden sand beach, turquoise ocean, palms,
//      coastal lighthouse & retaining viaduct pillars
// =============================================================================
import * as THREE from 'three';
import { ROAD_WIDTH, BARRIER_OFFSET } from './trackData.js';

function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#252a33';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const x = (Math.random() * 512) | 0;
    const y = (Math.random() * 512) | 0;
    const v = 28 + ((Math.random() * 26) | 0);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const rg = ctx.createLinearGradient(0, 0, 512, 0);
  rg.addColorStop(0.0, 'rgba(0,0,0,0.22)');
  rg.addColorStop(0.2, 'rgba(0,0,0,0.0)');
  rg.addColorStop(0.45, 'rgba(10,12,16,0.28)');
  rg.addColorStop(0.55, 'rgba(10,12,16,0.28)');
  rg.addColorStop(0.8, 'rgba(0,0,0,0.0)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(14, 0, 12, 512);
  ctx.fillRect(512 - 26, 0, 12, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  for (let y = 0; y < 512; y += 96) ctx.fillRect(252, y, 8, 44);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createShoulderTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b836f';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const x = (Math.random() * 256) | 0;
    const y = (Math.random() * 256) | 0;
    const shade = 104 + ((Math.random() * 44) | 0);
    ctx.fillStyle = `rgb(${shade + 8},${shade + 2},${shade - 10})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTerrainNoiseTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // High-key neutral noise so vertexColors drive biome colors accurately
  ctx.fillStyle = '#e6ece4';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 12000; i++) {
    const x = (Math.random() * 512) | 0;
    const y = (Math.random() * 512) | 0;
    const v = 200 + ((Math.random() * 48) | 0);
    ctx.fillStyle = `rgb(${v},${v + 2},${v - 4})`;
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(44, 44);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  const sq = 16;
  for (let y = 0; y < 64; y += sq) {
    for (let x = 0; x < 256; x += sq) {
      ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#ffffff' : '#111827';
      ctx.fillRect(x, y, sq, sq);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSectorBannerTexture(code, name, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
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
  c.width = 128;
  c.height = 128;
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

function buildSkyDome() {
  const skyGeo = new THREE.SphereGeometry(14000, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1a56a0) },
      midColor: { value: new THREE.Color(0x74b5e6) },
      horizonColor: { value: new THREE.Color(0xf6dec0) },
      sunDir: { value: new THREE.Vector3(-0.62, 0.30, 0.72).normalize() }, // coastal sunset sun!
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
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.22, 0.85, h));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += vec3(1.0, 0.88, 0.65) * pow(sunAmt, 32.0) * 0.65;
        col += vec3(1.0, 0.96, 0.88) * pow(sunAmt, 420.0) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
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
      indices[ii] = a; indices[ii + 1] = c; indices[ii + 2] = b;
      indices[ii + 3] = b; indices[ii + 4] = c; indices[ii + 5] = d;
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
  const colors = colorFn ? new Float32Array((M + 1) * 2 * 3) : null;
  const indices = new Uint32Array(M * 6);

  for (let i = 0; i <= M; i++) {
    const s = samples[i % M];
    const p = getEdgePoint(s, offset);
    const vi = i * 2;
    positions[vi * 3] = p.x; positions[vi * 3 + 1] = p.y + yBase; positions[vi * 3 + 2] = p.z;
    positions[(vi + 1) * 3] = p.x; positions[(vi + 1) * 3 + 1] = p.y + height; positions[(vi + 1) * 3 + 2] = p.z;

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
  if (colors) geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  return geo;
}

function buildOverheadArch(sample, labelCode, labelName, colorHex, spanWidth) {
  const group = new THREE.Group();
  group.position.set(sample.x, sample.y, sample.z);
  group.rotation.y = Math.atan2(sample.tx, sample.tz);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.45,
  });

  const half = spanWidth * 0.5;
  const h = 11.5;
  const pillarGeo = new THREE.BoxGeometry(1.6, h + 1.5, 1.8);
  const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
  leftPillar.position.set(-half, h * 0.5 - 0.8, 0);
  const rightPillar = leftPillar.clone();
  rightPillar.position.x = half;
  group.add(leftPillar, rightPillar);

  const bannerTex = createSectorBannerTexture(labelCode, labelName, colorHex);
  const beamMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.35, metalness: 0.2 });
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(spanWidth + 2.4, 3.1, 1.5),
    [pillarMat, pillarMat, pillarMat, pillarMat, beamMat, beamMat]
  );
  beam.position.set(0, h - 0.6, 0);
  group.add(beam);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 2.8, 0.32, 1.7), accentMat);
  strip.position.set(0, h + 1.05, 0);
  group.add(strip);
  return group;
}

function buildGrandstand(length, rows = 6, colorHex = 0x334155) {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.65, metalness: 0.2 });
  const seatColors = [0xef4444, 0x3b82f6, 0xf8fafc, 0xf59e0b];
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.35, roughness: 0.35 });
  for (let r = 0; r < rows; r++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(length, 1.6, 2.8),
      new THREE.MeshStandardMaterial({ color: seatColors[r % seatColors.length], roughness: 0.7 })
    );
    step.position.set(0, 1.2 + r * 1.45, -r * 2.4);
    group.add(step);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(length, rows * 1.5 + 3.2, 1.2), baseMat);
  backWall.position.set(0, (rows * 1.5 + 2.2) * 0.5, -rows * 2.4 - 0.8);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 3, 0.8, rows * 2.5 + 5), roofMat);
  roof.position.set(0, rows * 1.5 + 3.8, -rows * 1.15);
  roof.rotation.x = 0.08;
  group.add(backWall, roof);
  return group;
}

function buildPitComplex(sample) {
  const group = new THREE.Group();
  group.position.set(sample.x - sample.rx * 34, sample.y, sample.z - sample.rz * 34);
  group.rotation.y = Math.atan2(sample.tx, sample.tz);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.28, metalness: 0.75, roughness: 0.15,
  });

  const garage = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 190), bodyMat);
  garage.position.set(-14, 6, 0);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(23, 1.2, 194), roofMat);
  roof.position.set(-14, 12.6, 0);
  const suite = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 160), glassMat);
  suite.position.set(-13, 15.2, 0);
  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 164), roofMat);
  topDeck.position.set(-13, 17.8, 0);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(14, 34, 14), bodyMat);
  tower.position.set(-16, 17, 58);
  const towerTop = new THREE.Mesh(new THREE.BoxGeometry(18, 6.5, 18), glassMat);
  towerTop.position.set(-16, 36.5, 58);
  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(20, 1.1, 20), roofMat);
  towerCap.position.set(-16, 40.2, 58);
  group.add(garage, roof, suite, topDeck, tower, towerTop, towerCap);

  const doorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x334155, emissiveIntensity: 0.4 });
  for (let z = -78; z <= 78; z += 18) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 11), doorMat);
    door.position.set(-3.8, 2.6, z);
    group.add(door);
  }
  return group;
}

function buildLighthouse(sample) {
  const group = new THREE.Group();
  const offset = -(BARRIER_OFFSET + 46); // ocean side
  group.position.set(sample.x + sample.rx * offset, 1.5, sample.z + sample.rz * offset);
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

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

function buildSummitTower(sample) {
  const group = new THREE.Group();
  const offset = BARRIER_OFFSET + 28;
  group.position.set(sample.x + sample.rx * offset, sample.y, sample.z + sample.rz * offset);
  const concrete = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.5 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 7.2, 54, 8), concrete);
  shaft.position.y = 24;
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 10.5, 6.5, 12), concrete);
  deck.position.y = 51;
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(14.2, 14.2, 1.8, 12), accent);
  ring.position.y = 52.5;
  group.add(shaft, deck, ring);
  return group;
}

function buildCentralMonument(x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 36, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
  );
  plinth.position.y = 6;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(22, 2.6, 12, 32),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.25 })
  );
  ring.position.y = 34;
  const needle = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 66, 6),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.25 })
  );
  needle.position.y = 40;
  group.add(plinth, ring, needle);
  return group;
}

// Shared terrain height evaluator so terrain mesh, trees, palms & boulders sit PERFECTLY grounded!
function createHeightField(track) {
  const b = track.bounds;
  // Ocean shoreline runs naturally along the western edge of S4 & southwest S5
  const coastEdgeX = b.minX + 180;

  return function evalTerrain(vx, vz) {
    const near = track.findNearest(vx, vz);
    const d = near.absDist;

    // Smooth corridor blend: exact track elevation under road, sculpted hills outside
    const blend = Math.max(0, Math.min(1, (d - (BARRIER_OFFSET + 8)) / 260));
    const smooth = blend * blend * (3 - 2 * blend);

    // Organic mountain & rolling hill waves
    const macro =
      Math.sin(vx * 0.00085) * Math.cos(vz * 0.00095) * 58 +
      Math.sin(vx * 0.0021 + vz * 0.0017) * 24;

    // Dramatic alpine mountain range behind NE / E (near S2 Eagle Summit 420m!)
    const pk1 = Math.exp(-(((vx - (b.maxX + 360)) / 1350) ** 2 + ((vz - (b.minZ - 140)) / 1350) ** 2)) * 410;
    const pk2 = Math.exp(-(((vx - (b.maxX - 420)) / 1100) ** 2 + ((vz - (b.minZ - 580)) / 1100) ** 2)) * 340;
    const pk3 = Math.exp(-(((vx - (b.minX + b.width * 0.58)) / 920) ** 2 + ((vz - (b.minZ - 520)) / 900) ** 2)) * 270;
    const mountainMass = (pk1 + pk2 + pk3) * smooth;

    // Gently lower terrain into the Ocean closer to the western edge of S4 & SW S5!
    const coastDelta = vx - (coastEdgeX + 260 + Math.sin(vz * 0.00095) * 180);
    const seaFactor = coastDelta < 0 ? Math.min(1, -coastDelta / 480) : 0;
    // Also wrap ocean gently along the southwest bottom-left beach
    const swDist = Math.max(0, (vz - (b.maxZ + 120)) / 580);
    const swCoast = vx < b.minX + b.width * 0.30 ? Math.min(1, swDist) : 0;
    const oceanBlend = Math.max(seaFactor, swCoast);

    let y = (near.py - 1.1) * (1 - smooth) + (near.py - 4.0 + macro) * smooth + mountainMass;

    // Carve smooth sandy beach sloping below sea level (y = 0) ONLY along W/SW coast!
    if (oceanBlend > 0.08 && d > BARRIER_OFFSET + 14) {
      const beachTarget = -24 * oceanBlend;
      const carve = Math.min(1, smooth * (0.55 + 0.45 * oceanBlend));
      y = THREE.MathUtils.lerp(y, beachTarget, carve);
    } else if (d > 150) {
      // Keep distant inland meadow safely above sea level
      y = Math.max(15.5, y);
    }

    // Mathematical anti-clipping guarantee: terrain vertices within 1.5 grid cells
    // of the road ALWAYS stay strictly below the asphalt deck!
    if (d < 155) {
      y = Math.min(y, near.py - 1.45);
    }

    return { y, near, oceanBlend };
  };
}

export function buildCircuitWorld(scene, track) {
  const world = new THREE.Group();
  world.name = 'ApexiaCircuitWorld';
  scene.add(world);

  const b = track.bounds;
  const evalTerrain = createHeightField(track);

  // Sky Dome
  world.add(buildSkyDome());

  // 1. Lighting (Warm golden sun illuminating mountain faces & beach!)
  const hemi = new THREE.HemisphereLight(0xc2e4ff, 0x526b40, 1.2);
  world.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 2.25);
  sun.position.set(-2200, 1850, 2100);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 200;
  sun.shadow.camera.far = 9500;
  const sc = 3600;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0005;
  world.add(sun);

  const fillLight = new THREE.DirectionalLight(0x9ec9ff, 0.7);
  fillLight.position.set(2400, 1100, -1800);
  world.add(fillLight);

  // 2. Sculpted Multi-Biome Terrain (160x160 for crisp cliffs & smooth beaches)
  const terrainW = Math.max(b.width, b.depth) + 4800;
  const tGeo = new THREE.PlaneGeometry(terrainW, terrainW, 160, 160);
  tGeo.rotateX(-Math.PI / 2);

  const posAttr = tGeo.attributes.position;
  const vColors = new Float32Array(posAttr.count * 3);
  const cSeabed = new THREE.Color(0x0d5e72);
  const cSand = new THREE.Color(0xdfcb9a);     // golden coastal beach
  const cGrassLow = new THREE.Color(0x3f7539); // sunlit meadow
  const cForest = new THREE.Color(0x336034);   // woodland turf
  const cAlpine = new THREE.Color(0x6d7569);   // mountain slope
  const cRock = new THREE.Color(0x6b7280);     // granite cliffs
  const cSnow = new THREE.Color(0xedf2f7);     // snow-dusted peaks
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const { y, oceanBlend } = evalTerrain(vx, vz);
    posAttr.setY(i, y);

    if (y < -2.0) {
      tmpCol.copy(cSeabed);
    } else if (y < 14.5 || oceanBlend > 0.35 && y < 24) {
      const t = Math.max(0, Math.min(1, (y + 2) / 16.5));
      tmpCol.lerpColors(cSand, cGrassLow, Math.max(0, t - 0.55) * 2.2);
    } else if (y < 150) {
      tmpCol.lerpColors(cGrassLow, cForest, (y - 14.5) / 135.5);
    } else if (y < 290) {
      tmpCol.lerpColors(cForest, cAlpine, (y - 150) / 140);
    } else if (y < 465) {
      tmpCol.lerpColors(cAlpine, cRock, (y - 290) / 175);
    } else {
      tmpCol.lerpColors(cRock, cSnow, Math.min(1, (y - 465) / 120));
    }

    vColors[i * 3] = tmpCol.r;
    vColors[i * 3 + 1] = tmpCol.g;
    vColors[i * 3 + 2] = tmpCol.b;
  }
  tGeo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));
  tGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    tGeo,
    new THREE.MeshStandardMaterial({
      map: createTerrainNoiseTexture(),
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
    })
  );
  terrain.receiveShadow = true;
  world.add(terrain);

  // 3. Expansive Coastal Ocean Plane (opaque + y=0 for razor-clean depth sorting!)
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(24000, 24000),
    new THREE.MeshStandardMaterial({
      color: 0x0a84a8,
      metalness: 0.65,
      roughness: 0.18,
    })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = 0.0;
  world.add(ocean);

  // 4. Runoff Shoulders + Stone Retaining Embankment Skirts (for steep mountains & oceanfront!)
  const shoulderTex = createShoulderTexture();
  const shoulderMat = new THREE.MeshStandardMaterial({
    map: shoulderTex, roughness: 0.96, metalness: 0.02, side: THREE.DoubleSide,
  });
  const halfRoad = ROAD_WIDTH * 0.5;
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, -BARRIER_OFFSET - 0.5, -halfRoad + 0.2, -0.06, 2, 16), shoulderMat));
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, halfRoad - 0.2, BARRIER_OFFSET + 0.5, -0.06, 2, 16), shoulderMat));

  // Retaining walls dropping smoothly underneath edges on mountains/coast so road never floats!
  const cStone = new THREE.Color(0x64748b);
  const skirtMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, -BARRIER_OFFSET - 0.4, 0.1, -36, () => cStone), skirtMat));
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, BARRIER_OFFSET + 0.4, 0.1, -36, () => cStone), skirtMat));

  // 5. Main Asphalt Road Ribbon
  const asphaltTex = createAsphaltTexture();
  const roadMesh = new THREE.Mesh(
    buildRibbonGeometry(track.samples, -halfRoad, halfRoad, 0.02, 1, 24),
    new THREE.MeshStandardMaterial({
      map: asphaltTex, roughness: 0.82, metalness: 0.08, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -1,
    })
  );
  roadMesh.receiveShadow = true;
  world.add(roadMesh);

  // 6. Red/White FIA Curbs (Kerbs)
  const kerbMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
  const cRed = new THREE.Color(0xdc2626);
  const cWhite = new THREE.Color(0xf8fafc);
  const kerbColor = (s, idx) => {
    if (s.curvAbs <= 0.0022) return (idx % 2 === 0) ? cWhite : new THREE.Color(0x94a3b8);
    return (idx % 2 === 0) ? cRed : cWhite;
  };
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, -halfRoad - 1.5, -halfRoad + 0.1, 0.06, 1, 6, kerbColor), kerbMat));
  world.add(new THREE.Mesh(buildRibbonGeometry(track.samples, halfRoad - 0.1, halfRoad + 1.5, 0.06, 1, 6, kerbColor), kerbMat));

  // 7. Continuous Safety Guardrails (sector-accented)
  const sectorColors = track.sectors.map((s) => new THREE.Color(s.color));
  const cGreyBarrier = new THREE.Color(0xcbd5e1);
  const barrierColor = (s, idx) => {
    if (s.curvAbs > 0.0038) return (idx % 2 === 0) ? cRed : cWhite;
    if (idx % 12 === 0) return sectorColors[s.sector];
    return cGreyBarrier;
  };
  const wallMat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.45, roughness: 0.48, side: THREE.DoubleSide });
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, -BARRIER_OFFSET, 1.55, -1.2, barrierColor), wallMat));
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, BARRIER_OFFSET, 1.55, -1.2, barrierColor), wallMat));

  // 8. Start/Finish Checkered Line
  const sfSample = track.samples[0];
  const sfStripe = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_WIDTH, 4.2),
    new THREE.MeshBasicMaterial({ map: createCheckeredTexture(), polygonOffset: true, polygonOffsetFactor: -2 })
  );
  sfStripe.rotation.x = -Math.PI / 2;
  sfStripe.rotation.z = -Math.atan2(sfSample.tx, sfSample.tz);
  sfStripe.position.set(sfSample.x, sfSample.y + 0.08, sfSample.z);
  world.add(sfStripe);

  // 9. Overhead Sector Arches (S1 slightly ahead of spawn for heroic opening shot!)
  track.sectors.forEach((sec) => {
    const s = track.samples[sec.id === 0 ? 3 : sec.i0];
    const label = sec.id === 0 ? 'START / FINISH' : sec.name;
    world.add(buildOverheadArch(s, sec.code, label, sec.color, ROAD_WIDTH + 9));
  });

  // 10. Biome Landmarks
  world.add(buildPitComplex(track.samples[8]));

  const mainStand = buildGrandstand(160, 7, 0x1e293b);
  const sSF = track.samples[10];
  mainStand.position.set(sSF.x + sSF.rx * 48, sSF.y, sSF.z + sSF.rz * 48);
  mainStand.rotation.y = Math.atan2(sSF.tx, sSF.tz) + Math.PI / 2;
  world.add(mainStand);

  const arenaSample = track.samples[track.landmarks[1].sampleIndex];
  const arenaStand = buildGrandstand(95, 5, 0x1d4ed8);
  arenaStand.position.set(arenaSample.x + arenaSample.rx * 38, arenaSample.y, arenaSample.z + arenaSample.rz * 38);
  arenaStand.rotation.y = Math.atan2(arenaSample.tx, arenaSample.tz) + Math.PI / 2;
  world.add(arenaStand);

  // Eagle Summit Tower (420m Peak in S2!)
  world.add(buildSummitTower(track.samples[track.landmarks[2].sampleIndex]));

  // Central Hub Monument
  const hubPos = evalTerrain(-80, -260);
  world.add(buildCentralMonument(-80, hubPos.y, -260));

  // Coastal Lighthouse beside S4 Beach Bend!
  world.add(buildLighthouse(track.samples[track.landmarks[6].sampleIndex]));

  // Braking Distance Boards (300/200/100)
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
      const board = new THREE.Mesh(boardGeo, boardMats[lbl]);
      board.position.set(s.x - s.rx * (BARRIER_OFFSET + 3.2), s.y + 3.0, s.z - s.rz * (BARRIER_OFFSET + 3.2));
      board.rotation.y = Math.atan2(s.tx, s.tz) + Math.PI;
      world.add(board);
    });
  }

  // 11. Light Poles on Pit Straight (S1) & Seaside Straight (S5)
  const poleGeo = new THREE.CylinderGeometry(0.18, 0.28, 12, 6);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
  const poleLampGeo = new THREE.BoxGeometry(2.6, 0.45, 0.85);
  const poleLampMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const poleCoords = [];
  for (let i = 0; i < track.count; i += 14) {
    const s = track.samples[i];
    if (s.sector === 0 && i < 110) poleCoords.push({ s, side: -1 });
    if (s.sector === 4) poleCoords.push({ s, side: 1 });
  }
  const polesInst = new THREE.InstancedMesh(poleGeo, poleMat, poleCoords.length);
  const lampsInst = new THREE.InstancedMesh(poleLampGeo, poleLampMat, poleCoords.length);
  const dummy = new THREE.Object3D();
  poleCoords.forEach((p, idx) => {
    const ox = p.s.rx * (BARRIER_OFFSET + 2.0) * p.side;
    const oz = p.s.rz * (BARRIER_OFFSET + 2.0) * p.side;
    dummy.position.set(p.s.x + ox, p.s.y + 5.5, p.s.z + oz);
    dummy.rotation.set(0, Math.atan2(p.s.tx, p.s.tz), 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    polesInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(p.s.x + ox - p.s.rx * 1.2 * p.side, p.s.y + 11.4, p.s.z + oz - p.s.rz * 1.2 * p.side);
    dummy.updateMatrix();
    lampsInst.setMatrixAt(idx, dummy.matrix);
  });
  world.add(polesInst, lampsInst);

  // 12. Deterministic PRNG
  let seed = 884217;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 13. Sparse Airy Woodland Forest (groves visible along the road, NOT overly dense!)
  const MAX_TREES = 920;
  const trunkGeo = new THREE.CylinderGeometry(0.65, 1.0, 7.5, 5);
  const crownGeo = new THREE.ConeGeometry(6.8, 17.5, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x563d28, roughness: 0.9 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x3a703b, roughness: 0.85 });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, MAX_TREES);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, MAX_TREES);

  let treesPlaced = 0;
  let attempts = 0;
  const cVar = new THREE.Color();
  while (treesPlaced < MAX_TREES && attempts < 14000) {
    attempts++;
    // Mix corridor-adjacent scenic groves (first 520) with wider rolling hills
    let tx, tz;
    if (treesPlaced < 520) {
      const s = track.samples[(rand() * track.count) | 0];
      if (s.biome !== 'forest') continue;
      const side = rand() < 0.5 ? -1 : 1;
      const off = BARRIER_OFFSET + 16 + rand() * 145;
      tx = s.x + s.rx * off * side;
      tz = s.z + s.rz * off * side;
    } else {
      tx = b.minX - 200 + rand() * (b.width + 1100);
      tz = b.minZ - 300 + rand() * (b.depth + 800);
    }
    const { y, near } = evalTerrain(tx, tz);
    if (y < 20 || y > 265) continue;
    if (near.absDist < BARRIER_OFFSET + 15) continue;
    if (near.index < 90 && near.absDist < 88) continue;
    // Gentle airy gap pattern so forest feels sunlit & open, not crowded
    if (treesPlaced >= 520 && Math.sin(tx * 0.0024) * Math.cos(tz * 0.0022) < -0.25) continue;

    const sc = 0.85 + rand() * 1.15;
    dummy.position.set(tx, y + 3.2 * sc, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(treesPlaced, dummy.matrix);

    dummy.position.set(tx, y + 12.2 * sc, tz);
    dummy.scale.set(sc * (0.9 + rand() * 0.25), sc * (0.85 + rand() * 0.35), sc * (0.9 + rand() * 0.25));
    dummy.updateMatrix();
    crownInst.setMatrixAt(treesPlaced, dummy.matrix);

    cVar.setHSL(0.25 + rand() * 0.08, 0.34 + rand() * 0.14, 0.24 + rand() * 0.12);
    crownInst.setColorAt(treesPlaced, cVar);
    treesPlaced++;
  }
  trunkInst.count = treesPlaced;
  crownInst.count = treesPlaced;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  world.add(trunkInst, crownInst);

  // 14. Coastal Palm Trees along Golden Beach (splayed multi-frond crowns!)
  const MAX_PALMS = 160;
  const pTrunkGeo = new THREE.CylinderGeometry(0.38, 0.72, 13.5, 6);
  const pFrondGeo = new THREE.ConeGeometry(1.7, 9.2, 4);
  pFrondGeo.scale(1.0, 1.0, 0.35);
  const pTrunkMat = new THREE.MeshStandardMaterial({ color: 0x8b6b4a, roughness: 0.9 });
  const pTopMat = new THREE.MeshStandardMaterial({ color: 0x3f9c42, roughness: 0.72 });
  const pTrunkInst = new THREE.InstancedMesh(pTrunkGeo, pTrunkMat, MAX_PALMS);
  const pFrondInst = new THREE.InstancedMesh(pFrondGeo, pTopMat, MAX_PALMS * 5);

  let palmsPlaced = 0;
  attempts = 0;
  while (palmsPlaced < MAX_PALMS && attempts < 6000) {
    attempts++;
    const sIdx = track.sectors[3].i0 + ((rand() * (track.sectors[4].i1 - track.sectors[3].i0)) | 0);
    const s = track.samples[Math.min(track.count - 1, sIdx)];
    const side = rand() < 0.72 ? -1 : 1; // mostly along seaside!
    const off = BARRIER_OFFSET + 14 + rand() * 140;
    const px = s.x + s.rx * off * side + (rand() - 0.5) * 45;
    const pz = s.z + s.rz * off * side + (rand() - 0.5) * 45;
    const { y, near } = evalTerrain(px, pz);
    if (y < 0.8 || y > 28) continue;
    if (near.absDist < BARRIER_OFFSET + 13) continue;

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
    palmsPlaced++;
  }
  pTrunkInst.count = palmsPlaced;
  pFrondInst.count = palmsPlaced * 5;
  world.add(pTrunkInst, pFrondInst);

  // 15. Mountain Boulders / Rock Outcrops (grounded firmly into slopes!)
  const MAX_ROCKS = 190;
  const rockGeo = new THREE.DodecahedronGeometry(6.5, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.96, metalness: 0.04 });
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, MAX_ROCKS);
  let rocksPlaced = 0;
  attempts = 0;
  while (rocksPlaced < MAX_ROCKS && attempts < 4500) {
    attempts++;
    const rx = b.minX + rand() * (b.width + 1300);
    const rz = b.minZ - 650 + rand() * (b.depth + 800);
    const { y, near } = evalTerrain(rx, rz);
    if (y < 140) continue;
    if (near.absDist < BARRIER_OFFSET + 26) continue;
    const sc = 0.8 + rand() * 2.1;
    // Sink slightly into terrain so rocks never appear floating on steep peaks!
    dummy.position.set(rx, y - sc * 1.4, rz);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(sc * (0.9 + rand() * 0.6), sc * 0.85, sc * (0.9 + rand() * 0.6));
    dummy.updateMatrix();
    rockInst.setMatrixAt(rocksPlaced, dummy.matrix);
    rocksPlaced++;
  }
  rockInst.count = rocksPlaced;
  world.add(rockInst);

  // 16. Bold Colored Sector Ribbon Overlay visible in High Orbit Overview
  const haloGroup = new THREE.Group();
  const haloRibbon = new THREE.Mesh(
    buildRibbonGeometry(track.samples, -44, 44, 18, 1, 100, (s) => sectorColors[s.sector]),
    new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94, side: THREE.DoubleSide })
  );
  haloGroup.add(haloRibbon);
  haloGroup.visible = false;
  world.add(haloGroup);

  return {
    world,
    haloLine: haloGroup,
    treeCount: treesPlaced,
    palmCount: palmsPlaced,
    rockCount: rocksPlaced,
    dispose() {
      asphaltTex.dispose();
      shoulderTex.dispose();
    },
  };
}
