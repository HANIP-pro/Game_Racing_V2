// =============================================================================
// Procedural 3D Circuit World Builder (Zero external GLB / Zero CDN)
// Road ribbon, FIA kerbs, safety barriers, sculpted terrain, lake, pit complex,
// sector arches, grandstands, alpine summit tower, central hub, & instanced trees
// =============================================================================
import * as THREE from 'three';
import { ROAD_WIDTH, SHOULDER_WIDTH, BARRIER_OFFSET } from './trackData.js';

function createAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Dark weathered tarmac base
  ctx.fillStyle = '#252932';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt aggregate noise
  for (let i = 0; i < 12000; i++) {
    const x = (Math.random() * 512) | 0;
    const y = (Math.random() * 512) | 0;
    const v = 28 + ((Math.random() * 26) | 0);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Rubber racing line darkening near center
  const rg = ctx.createLinearGradient(0, 0, 512, 0);
  rg.addColorStop(0.0, 'rgba(0,0,0,0.22)');
  rg.addColorStop(0.2, 'rgba(0,0,0,0.0)');
  rg.addColorStop(0.45, 'rgba(10,12,16,0.28)');
  rg.addColorStop(0.55, 'rgba(10,12,16,0.28)');
  rg.addColorStop(0.8, 'rgba(0,0,0,0.0)');
  rg.addColorStop(1.0, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp white track edge lines
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(14, 0, 12, 512);
  ctx.fillRect(512 - 26, 0, 12, 512);

  // Subtle dashed center guideline
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  for (let y = 0; y < 512; y += 96) {
    ctx.fillRect(252, y, 8, 44);
  }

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
  ctx.fillStyle = '#6f6a59'; // warm gravel / runoff sand
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const x = (Math.random() * 256) | 0;
    const y = (Math.random() * 256) | 0;
    const shade = 88 + ((Math.random() * 44) | 0);
    ctx.fillStyle = `rgb(${shade + 8},${shade + 2},${shade - 10})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrassTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  // High-key neutral noise so vertexColors drive lush sunlit emerald & alpine tones cleanly
  ctx.fillStyle = '#dce4d4';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 10000; i++) {
    const x = (Math.random() * 512) | 0;
    const y = (Math.random() * 512) | 0;
    const v = 195 + ((Math.random() * 50) | 0);
    ctx.fillStyle = `rgb(${v - 6},${v + 4},${v - 14})`;
    ctx.fillRect(x, y, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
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
  ctx.font = 'bold 46px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${code} • ${name.toUpperCase()}`, 256, 56);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBoardTexture(text, bg = '#f8fafc', fg = '#0f172a') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);
  ctx.fillStyle = fg;
  ctx.font = 'bold 50px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSkyDome() {
  const skyGeo = new THREE.SphereGeometry(9500, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1f4e8c) },
      midColor: { value: new THREE.Color(0x6ea8d8) },
      horizonColor: { value: new THREE.Color(0xf3d7b3) },
      sunDir: { value: new THREE.Vector3(0.58, 0.34, -0.74).normalize() },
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
        col += vec3(1.0, 0.86, 0.62) * pow(sunAmt, 36.0) * 0.65;
        col += vec3(1.0, 0.96, 0.88) * pow(sunAmt, 420.0) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

// Helper to orient a ribbon segment point left/right with banking
function getEdgePoint(s, offset) {
  const bankY = offset * Math.tan(s.banking);
  return {
    x: s.x + s.rx * offset,
    y: s.y + bankY,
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

    positions[vi * 3] = L.x;
    positions[vi * 3 + 1] = L.y + yOffset;
    positions[vi * 3 + 2] = L.z;

    positions[(vi + 1) * 3] = R.x;
    positions[(vi + 1) * 3 + 1] = R.y + yOffset;
    positions[(vi + 1) * 3 + 2] = R.z;

    const vCoord = cumD / vDistScale;
    uvs[vi * 2] = 0;
    uvs[vi * 2 + 1] = vCoord;
    uvs[(vi + 1) * 2] = uTileScale;
    uvs[(vi + 1) * 2 + 1] = vCoord;

    if (colors) {
      const c = colorFn(s, i % M);
      colors[vi * 3] = c.r;
      colors[vi * 3 + 1] = c.g;
      colors[vi * 3 + 2] = c.b;
      colors[(vi + 1) * 3] = c.r;
      colors[(vi + 1) * 3 + 1] = c.g;
      colors[(vi + 1) * 3 + 2] = c.b;
    }

    if (i < M) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      const ii = i * 6;
      indices[ii] = a;
      indices[ii + 1] = c;
      indices[ii + 2] = b;
      indices[ii + 3] = b;
      indices[ii + 4] = c;
      indices[ii + 5] = d;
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

function buildWallGeometry(samples, offset, height, thickness = 0.7, yBase = -0.5, colorFn = null) {
  const M = samples.length;
  const positions = new Float32Array((M + 1) * 2 * 3);
  const colors = colorFn ? new Float32Array((M + 1) * 2 * 3) : null;
  const indices = new Uint32Array(M * 6);

  for (let i = 0; i <= M; i++) {
    const s = samples[i % M];
    const p = getEdgePoint(s, offset);
    const vi = i * 2;
    positions[vi * 3] = p.x;
    positions[vi * 3 + 1] = p.y + yBase;
    positions[vi * 3 + 2] = p.z;
    positions[(vi + 1) * 3] = p.x;
    positions[(vi + 1) * 3 + 1] = p.y + height;
    positions[(vi + 1) * 3 + 2] = p.z;

    if (colors) {
      const col = colorFn(s, i % M);
      colors[vi * 3] = col.r;
      colors[vi * 3 + 1] = col.g;
      colors[vi * 3 + 2] = col.b;
      colors[(vi + 1) * 3] = col.r;
      colors[(vi + 1) * 3 + 1] = col.g;
      colors[(vi + 1) * 3 + 2] = col.b;
    }

    if (i < M) {
      const a = vi, b = vi + 1, c = vi + 2, d = vi + 3;
      const ii = i * 6;
      indices[ii] = a;
      indices[ii + 1] = b;
      indices[ii + 2] = c;
      indices[ii + 3] = b;
      indices[ii + 4] = d;
      indices[ii + 5] = c;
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
  const yBase = sample.y;
  group.position.set(sample.x, yBase, sample.z);
  const yaw = Math.atan2(sample.tx, sample.tz);
  group.rotation.y = yaw;

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    emissive: new THREE.Color(colorHex),
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  const half = spanWidth * 0.5;
  const h = 11.5;
  const pillarGeo = new THREE.BoxGeometry(1.6, h, 1.8);
  const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
  leftPillar.position.set(-half, h * 0.5 - 0.5, 0);
  leftPillar.castShadow = true;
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
  beam.castShadow = true;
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
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(length, rows * 1.5 + 3.2, 1.2), baseMat);
  backWall.position.set(0, (rows * 1.5 + 2.2) * 0.5, -rows * 2.4 - 0.8);
  backWall.castShadow = true;
  group.add(backWall);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 3, 0.8, rows * 2.5 + 5), roofMat);
  roof.position.set(0, rows * 1.5 + 3.8, -rows * 1.15);
  roof.rotation.x = 0.08;
  roof.castShadow = true;
  group.add(roof);

  return group;
}

function buildPitComplex(sample) {
  const group = new THREE.Group();
  group.position.set(sample.x - sample.rx * 34, sample.y, sample.z - sample.rz * 34);
  group.rotation.y = Math.atan2(sample.tx, sample.tz);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.35 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.25,
    metalness: 0.75,
    roughness: 0.15,
  });

  // Main long garage building
  const garage = new THREE.Mesh(new THREE.BoxGeometry(20, 12, 190), bodyMat);
  garage.position.set(-14, 6, 0);
  garage.castShadow = true;
  garage.receiveShadow = true;
  group.add(garage);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(23, 1.2, 194), roofMat);
  roof.position.set(-14, 12.6, 0);
  group.add(roof);

  // Upper glass hospitality suite
  const suite = new THREE.Mesh(new THREE.BoxGeometry(16, 4.5, 160), glassMat);
  suite.position.set(-13, 15.2, 0);
  group.add(suite);

  const topDeck = new THREE.Mesh(new THREE.BoxGeometry(18, 0.9, 164), roofMat);
  topDeck.position.set(-13, 17.8, 0);
  group.add(topDeck);

  // Race Control Tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(14, 34, 14), bodyMat);
  tower.position.set(-16, 17, 58);
  tower.castShadow = true;
  group.add(tower);

  const towerTop = new THREE.Mesh(new THREE.BoxGeometry(18, 6.5, 18), glassMat);
  towerTop.position.set(-16, 36.5, 58);
  group.add(towerTop);

  const towerCap = new THREE.Mesh(new THREE.BoxGeometry(20, 1.1, 20), roofMat);
  towerCap.position.set(-16, 40.2, 58);
  group.add(towerCap);

  // Glowing garage bay doors facing track
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x334155, emissiveIntensity: 0.4 });
  for (let z = -78; z <= 78; z += 18) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 11), doorMat);
    door.position.set(-3.8, 2.6, z);
    group.add(door);
  }
  return group;
}

function buildSummitTower(sample) {
  const group = new THREE.Group();
  const offset = BARRIER_OFFSET + 26;
  group.position.set(sample.x + sample.rx * offset, sample.y, sample.z + sample.rz * offset);
  const concrete = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 });
  const accent = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.5 });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.2, 42, 8), concrete);
  shaft.position.y = 21;
  shaft.castShadow = true;
  group.add(shaft);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 9.0, 5.5, 12), concrete);
  deck.position.y = 42;
  deck.castShadow = true;
  group.add(deck);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(12.2, 12.2, 1.4, 12), accent);
  ring.position.y = 43.2;
  group.add(ring);

  return group;
}

function buildCentralMonument(x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 34, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })
  );
  plinth.position.y = 4;
  group.add(plinth);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(20, 2.4, 12, 32),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.25 })
  );
  ring.position.y = 28;
  group.add(ring);

  const needle = new THREE.Mesh(
    new THREE.ConeGeometry(4.5, 58, 6),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.25 })
  );
  needle.position.y = 33;
  needle.castShadow = true;
  group.add(needle);

  return group;
}

export function buildCircuitWorld(scene, track) {
  const world = new THREE.Group();
  world.name = 'ApexiaCircuitWorld';
  scene.add(world);

  // Sky Dome
  world.add(buildSkyDome());

  // 1. Lighting (Warm crisp motorsport afternoon + cool sky fill)
  const hemi = new THREE.HemisphereLight(0xc2e2ff, 0x4f6d3f, 1.15);
  world.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d6, 2.25);
  sun.position.set(1600, 1450, -1400);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 200;
  sun.shadow.camera.far = 7500;
  const sc = 2800;
  sun.shadow.camera.left = -sc;
  sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc;
  sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0005;
  world.add(sun);

  const fillLight = new THREE.DirectionalLight(0x9ec5ff, 0.65);
  fillLight.position.set(-1400, 900, 1600);
  world.add(fillLight);

  // 2. Sculpted Seamless Terrain (guaranteed below road near corridor!)
  const b = track.bounds;
  const terrainW = Math.max(b.width, b.depth) + 3600;
  const terrainD = terrainW;
  const segs = 128;
  const tGeo = new THREE.PlaneGeometry(terrainW, terrainD, segs, segs);
  tGeo.rotateX(-Math.PI / 2);

  const posAttr = tGeo.attributes.position;
  const vColors = new Float32Array(posAttr.count * 3);
  const cGrassLow = new THREE.Color(0x3a6436);
  const cGrassMid = new THREE.Color(0x4c7342);
  const cAlpine = new THREE.Color(0x6b7768);
  const cPeak = new THREE.Color(0x8e9699);
  const cSand = new THREE.Color(0x9b8f71);
  const tmpCol = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);

    const near = track.findNearest(vx, vz);
    const d = near.absDist;

    // Rolling macro terrain noise
    const wave =
      Math.sin(vx * 0.0011) * Math.cos(vz * 0.0012) * 32 +
      Math.sin(vx * 0.0029 + vz * 0.0023) * 14;

    // West lake basin depression (near S4 western side)
    const lakeDx = (vx - (b.minX - 240)) / 780;
    const lakeDz = (vz - (b.minZ + b.depth * 0.45)) / 1080;
    const lakeFactor = Math.exp(-(lakeDx * lakeDx + lakeDz * lakeDz));

    // Blend smoothly from track elevation down slightly under road bed
    const blend = Math.max(0, Math.min(1, (d - (BARRIER_OFFSET + 6)) / 240));
    const smooth = blend * blend * (3 - 2 * blend);

    let y = (near.py - 0.85) * (1 - smooth) + (near.py - 3.5 + wave) * smooth;

    // Extra dramatic alpine ridge behind S2 east-north corner
    const ridgeDx = (vx - (b.maxX + 120)) / 1100;
    const ridgeDz = (vz - (b.minZ + 120)) / 1100;
    const ridgeBoost = Math.exp(-(ridgeDx * ridgeDx + ridgeDz * ridgeDz)) * 165 * smooth;
    y += ridgeBoost;

    // Carve lake basin cleanly
    if (lakeFactor > 0.05 && d > BARRIER_OFFSET + 16) {
      y = THREE.MathUtils.lerp(y, 2.0, lakeFactor * 0.9);
    }

    posAttr.setY(i, y);

    // Vertex color by height & shoreline (keep sand strictly inside lake basin!)
    if (lakeFactor > 0.25 && y < 11.5) {
      tmpCol.copy(cSand);
    } else if (y < 75) {
      tmpCol.lerpColors(cGrassLow, cGrassMid, Math.max(0, (y - 6.0) / 69.0));
    } else if (y < 185) {
      tmpCol.lerpColors(cGrassMid, cAlpine, (y - 75) / 110);
    } else {
      tmpCol.lerpColors(cAlpine, cPeak, Math.min(1, (y - 185) / 110));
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
      map: createGrassTexture(),
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.02,
    })
  );
  terrain.receiveShadow = true;
  world.add(terrain);

  // 3. West Lakeside Water Plane (beside S4)
  const lake = new THREE.Mesh(
    new THREE.CircleGeometry(1550, 48),
    new THREE.MeshStandardMaterial({
      color: 0x0e7490,
      metalness: 0.78,
      roughness: 0.14,
      transparent: true,
      opacity: 0.88,
    })
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(b.minX - 240, 7.2, b.minZ + b.depth * 0.45);
  world.add(lake);

  // 4. Runoff Gravel Shoulders (left & right)
  const shoulderTex = createShoulderTexture();
  const shoulderMat = new THREE.MeshStandardMaterial({
    map: shoulderTex,
    roughness: 0.96,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const halfRoad = ROAD_WIDTH * 0.5;
  world.add(new THREE.Mesh(
    buildRibbonGeometry(track.samples, -BARRIER_OFFSET - 0.5, -halfRoad + 0.2, -0.06, 2, 16),
    shoulderMat
  ));
  world.add(new THREE.Mesh(
    buildRibbonGeometry(track.samples, halfRoad - 0.2, BARRIER_OFFSET + 0.5, -0.06, 2, 16),
    shoulderMat
  ));

  // 5. Main Asphalt Road Ribbon
  const asphaltTex = createAsphaltTexture();
  const roadMesh = new THREE.Mesh(
    buildRibbonGeometry(track.samples, -halfRoad, halfRoad, 0.02, 1, 24),
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  roadMesh.receiveShadow = true;
  world.add(roadMesh);

  // 6. Red/White FIA Curbs (Kerbs) on corner edges
  const kerbMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const cRed = new THREE.Color(0xdc2626);
  const cWhite = new THREE.Color(0xf8fafc);
  const kerbColor = (sideSign) => (s, idx) => {
    const isCorner = s.curvAbs > 0.0022;
    if (!isCorner) return (idx % 2 === 0) ? cWhite : new THREE.Color(0x94a3b8);
    // Highlight inside/outside apexes crisply in red/white
    return (idx % 2 === 0) ? cRed : cWhite;
  };
  world.add(new THREE.Mesh(
    buildRibbonGeometry(track.samples, -halfRoad - 1.5, -halfRoad + 0.1, 0.06, 1, 6, kerbColor(-1)),
    kerbMat
  ));
  world.add(new THREE.Mesh(
    buildRibbonGeometry(track.samples, halfRoad - 0.1, halfRoad + 1.5, 0.06, 1, 6, kerbColor(1)),
    kerbMat
  ));

  // 7. Continuous Safety Guardrails / Tecpro Barriers (colored accents on sectors)
  const sectorColors = track.sectors.map((s) => new THREE.Color(s.color));
  const cGreyBarrier = new THREE.Color(0xcbd5e1);
  const barrierColor = (s, idx) => {
    if (s.curvAbs > 0.0038) return (idx % 2 === 0) ? cRed : cWhite;
    if (idx % 12 === 0) return sectorColors[s.sector];
    return cGreyBarrier;
  };
  const wallMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.45,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, -BARRIER_OFFSET, 1.55, 0.6, -1.2, barrierColor), wallMat));
  world.add(new THREE.Mesh(buildWallGeometry(track.samples, BARRIER_OFFSET, 1.55, 0.6, -1.2, barrierColor), wallMat));

  // 8. Start/Finish Line Stripe on Asphalt
  const sfSample = track.samples[0];
  const sfStripe = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_WIDTH, 4.2),
    new THREE.MeshBasicMaterial({ map: createCheckeredTexture(), polygonOffset: true, polygonOffsetFactor: -2 })
  );
  sfStripe.rotation.x = -Math.PI / 2;
  sfStripe.rotation.z = -Math.atan2(sfSample.tx, sfSample.tz);
  sfStripe.position.set(sfSample.x, sfSample.y + 0.08, sfSample.z);
  world.add(sfStripe);

  // 9. Sector Overhead Arches (S1..S5 color-coded!)
  // Place S1 Start/Finish gantry slightly ahead of spawn so opening frame looks cinematic!
  track.sectors.forEach((sec) => {
    const archIdx = sec.id === 0 ? 3 : sec.i0;
    const s = track.samples[archIdx];
    const label = sec.id === 0 ? 'START / FINISH' : sec.name;
    const arch = buildOverheadArch(s, sec.code, label, sec.color, ROAD_WIDTH + 9);
    world.add(arch);
  });

  // 10. Pit Complex & Grandstands
  world.add(buildPitComplex(track.samples[8]));

  // Main Grandstand opposite Pit Building on Start/Finish straight
  const mainStand = buildGrandstand(160, 7, 0x1e293b);
  const sSF = track.samples[10];
  mainStand.position.set(sSF.x + sSF.rx * 48, sSF.y, sSF.z + sSF.rz * 48);
  mainStand.rotation.y = Math.atan2(sSF.tx, sSF.tz) + Math.PI / 2;
  world.add(mainStand);

  // Inner Arena Grandstand (S1 infield!)
  const arenaSample = track.samples[track.landmarks[1].sampleIndex];
  const arenaStand = buildGrandstand(95, 5, 0x1d4ed8);
  arenaStand.position.set(arenaSample.x + arenaSample.rx * 38, arenaSample.y, arenaSample.z + arenaSample.rz * 38);
  arenaStand.rotation.y = Math.atan2(arenaSample.tx, arenaSample.tz) + Math.PI / 2;
  world.add(arenaStand);

  // Alpine Summit Lookout Tower (S2 peak!)
  world.add(buildSummitTower(track.samples[track.landmarks[2].sampleIndex]));

  // Central Hub Monument in the heart of the circuit
  world.add(buildCentralMonument(-80, 62, -260));

  // 11. Braking Distance Boards (300 / 200 / 100) before sharp corners
  const boardMats = {
    300: new THREE.MeshBasicMaterial({ map: createBoardTexture('300'), side: THREE.DoubleSide }),
    200: new THREE.MeshBasicMaterial({ map: createBoardTexture('200'), side: THREE.DoubleSide }),
    100: new THREE.MeshBasicMaterial({ map: createBoardTexture('100'), side: THREE.DoubleSide }),
  };
  const boardGeo = new THREE.PlaneGeometry(3.8, 3.8);
  const brakingIndices = [
    Math.floor(track.sectors[0].i0 + 62),  // approaching T1
    track.landmarks[2].sampleIndex - 14,   // Alpine peak hairpin
    track.landmarks[4].sampleIndex - 18,   // Deep Canyon Hairpin
  ];
  for (const bi of brakingIndices) {
    const safeIdx = ((bi % track.count) + track.count) % track.count;
    [300, 200, 100].forEach((distLabel, k) => {
      const idx = (safeIdx - (2 - k) * 9 + track.count) % track.count;
      const s = track.samples[idx];
      const board = new THREE.Mesh(boardGeo, boardMats[distLabel]);
      board.position.set(s.x - s.rx * (BARRIER_OFFSET + 3.2), s.y + 3.0, s.z - s.rz * (BARRIER_OFFSET + 3.2));
      board.rotation.y = Math.atan2(s.tx, s.tz) + Math.PI;
      world.add(board);
    });
  }

  // 12. Instanced Light Poles along Pit Straight (S1) & Thunder Straight (S5)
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

  // 13. Instanced Pine Trees (infield islands & surrounding hills — strictly outside corridor!)
  const MAX_TREES = 1100;
  const trunkGeo = new THREE.CylinderGeometry(0.65, 1.0, 6.5, 5);
  const crownGeo = new THREE.ConeGeometry(5.6, 15.5, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3621, roughness: 0.9 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x2a5c30, roughness: 0.85 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, MAX_TREES);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, MAX_TREES);

  // Deterministic PRNG for reproducible layout
  let seed = 421337;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let placed = 0;
  let attempts = 0;
  const colorVar = new THREE.Color();
  const lakeCx = b.minX - 240;
  const lakeCz = b.minZ + b.depth * 0.45;

  while (placed < MAX_TREES && attempts < 9000) {
    attempts++;
    const tx = b.minX - 1100 + rand() * (b.width + 2200);
    const tz = b.minZ - 1100 + rand() * (b.depth + 2200);

    // Keep out of lake
    if (Math.hypot(tx - lakeCx, tz - lakeCz) < 1180) continue;

    // Keep clear of ALL track corridors & pit complex
    const near = track.findNearest(tx, tz);
    if (near.absDist < BARRIER_OFFSET + 26) continue;
    if (near.index < 90 && near.absDist < 85) continue;

    // Estimate ground height using same formula (simplified for placement)
    const wave =
      Math.sin(tx * 0.0011) * Math.cos(tz * 0.0012) * 32 +
      Math.sin(tx * 0.0029 + tz * 0.0023) * 14;
    const blend = Math.max(0, Math.min(1, (near.absDist - (BARRIER_OFFSET + 6)) / 240));
    const smooth = blend * blend * (3 - 2 * blend);
    const ridgeDx = (tx - (b.maxX + 120)) / 1100;
    const ridgeDz = (tz - (b.minZ + 120)) / 1100;
    const ridgeBoost = Math.exp(-(ridgeDx * ridgeDx + ridgeDz * ridgeDz)) * 165 * smooth;
    const ty = (near.py - 0.85) * (1 - smooth) + (near.py - 3.5 + wave) * smooth + ridgeBoost;

    if (ty < 10.5 || ty > 230) continue;

    const sc = 0.85 + rand() * 1.15;
    dummy.position.set(tx, ty + 3.0 * sc, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(placed, dummy.matrix);

    dummy.position.set(tx, ty + 11.2 * sc, tz);
    dummy.scale.set(sc * (0.9 + rand() * 0.25), sc * (0.9 + rand() * 0.3), sc * (0.9 + rand() * 0.25));
    dummy.updateMatrix();
    crownInst.setMatrixAt(placed, dummy.matrix);

    colorVar.setHSL(0.28 + rand() * 0.07, 0.36 + rand() * 0.14, 0.22 + rand() * 0.10);
    crownInst.setColorAt(placed, colorVar);
    placed++;
  }
  trunkInst.count = placed;
  crownInst.count = placed;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  world.add(trunkInst, crownInst);

  // 14. Bold Colored Sector Ribbon Overlay visible in High Orbit Overview
  const haloGroup = new THREE.Group();
  const haloMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });
  const haloCol = (s) => sectorColors[s.sector];
  const haloRibbon = new THREE.Mesh(
    buildRibbonGeometry(track.samples, -38, 38, 12, 1, 100, haloCol),
    haloMat
  );
  haloGroup.add(haloRibbon);
  haloGroup.visible = false; // toggled automatically in Orbit Overview!
  world.add(haloGroup);

  return {
    world,
    haloLine: haloGroup,
    treeCount: placed,
    dispose() {
      asphaltTex.dispose();
      shoulderTex.dispose();
    },
  };
}
