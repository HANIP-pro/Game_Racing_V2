// =============================================================================
// Car Catalog & GLB Racing Loader
// Loads all 5 watertight racing GLBs from assets/models/, upgrades PBR shaders
// for golden-hour sunlight, re-centers wheel pivots for wobble-free spin &
// steering, adds volumetric headlights, contact AO, and dual NOS turbo flames.
// Falls back cleanly to procedural carBuilder.js if a GLB fails to load.
// =============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/GLTFLoader.js';
import { createContactAOTexture } from './textures.js';
import { createCarModel } from './carBuilder.js';

export const DEFAULT_CARS = [
  {
    id: 'valkyrie_x',
    name: 'Valkyrie-X',
    tag: 'Hypercar Wedge',
    model: './assets/models/valkyrie_x.glb',
    accent: '#94f514',
    maxSpeedKmh: 355,
    nosSpeedKmh: 445,
    accelMul: 1.04,
    gripMul: 1.03,
    nosMul: 1.0,
    stats: { speed: 92, accel: 94, handling: 90, nos: 88 },
    exhaustZ: -2.42,
    exhaustX: 0.44,
    exhaustY: 0.48,
  },
  {
    id: 'rosso_veloce',
    name: 'Rosso-Veloce',
    tag: 'Aero-Track GT',
    model: './assets/models/rosso_veloce.glb',
    accent: '#ff3040',
    maxSpeedKmh: 352,
    nosSpeedKmh: 442,
    accelMul: 1.02,
    gripMul: 1.05,
    nosMul: 1.02,
    stats: { speed: 90, accel: 92, handling: 95, nos: 90 },
    exhaustZ: -2.38,
    exhaustX: 0.42,
    exhaustY: 0.46,
  },
  {
    id: 'apex_09',
    name: 'Apex-09',
    tag: 'Cyber Formula 1',
    model: './assets/models/apex_09.glb',
    accent: '#dc38ff',
    maxSpeedKmh: 348,
    nosSpeedKmh: 440,
    accelMul: 1.08,
    gripMul: 1.12,
    nosMul: 0.96,
    stats: { speed: 88, accel: 98, handling: 99, nos: 84 },
    exhaustZ: -2.44,
    exhaustX: 0.16,
    exhaustY: 0.44,
  },
  {
    id: 'solaris_lmp',
    name: 'Solaris-LMP',
    tag: 'Le Mans Hyper',
    model: './assets/models/solaris_lmp.glb',
    accent: '#ff6b0d',
    maxSpeedKmh: 360,
    nosSpeedKmh: 452,
    accelMul: 1.0,
    gripMul: 1.0,
    nosMul: 1.08,
    stats: { speed: 97, accel: 89, handling: 88, nos: 96 },
    exhaustZ: -2.45,
    exhaustX: 0.36,
    exhaustY: 0.45,
  },
  {
    id: 'aerovolt_4wd',
    name: 'AeroVolt-4WD',
    tag: 'Mini 4WD Hyper',
    model: './assets/models/aerovolt_4wd.glb',
    accent: '#00e0ff',
    maxSpeedKmh: 345,
    nosSpeedKmh: 448,
    accelMul: 1.06,
    gripMul: 1.06,
    nosMul: 1.12,
    stats: { speed: 87, accel: 96, handling: 94, nos: 100 },
    exhaustZ: -2.40,
    exhaustX: 0.46,
    exhaustY: 0.50,
  },
];

export let CARS = [...DEFAULT_CARS];

export function getCarMeta(id) {
  return CARS.find((c) => c.id === id) || CARS[0];
}

export async function loadCarCatalog() {
  try {
    const res = await fetch(`./assets/catalog.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return CARS;
    const data = await res.json();
    if (Array.isArray(data.cars) && data.cars.length > 0) {
      CARS = data.cars.map((c) => ({
        accent: '#00e0ff',
        maxSpeedKmh: 350,
        nosSpeedKmh: 445,
        accelMul: 1.0,
        gripMul: 1.0,
        nosMul: 1.0,
        stats: { speed: 90, accel: 90, handling: 90, nos: 90 },
        exhaustZ: -2.40,
        exhaustX: 0.40,
        exhaustY: 0.46,
        ...c,
        model: c.model || `./assets/models/${c.id}.glb`,
      }));
    }
  } catch {
    CARS = [...DEFAULT_CARS];
  }
  return CARS;
}

const loader = new GLTFLoader();
let sharedAoTex = null;
function getAoTex() {
  if (!sharedAoTex) sharedAoTex = createContactAOTexture();
  return sharedAoTex;
}

function createVolumetricBeam(length = 22, radius = 2.4, colorHex = 0xfff1cc, opacity = 0.055) {
  const geo = new THREE.ConeGeometry(radius, length, 14, 1, true);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, length * 0.5);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(abs(dot(vNormalV, viewDir)), 1.6);
        float fadeLen = smoothstep(0.0, 0.9, vUv.y);
        gl_FragColor = vec4(uColor, fresnel * fadeLen * uOpacity);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function createNosFlameCone() {
  const group = new THREE.Group();
  const outerGeo = new THREE.ConeGeometry(0.24, 2.35, 12, 1, true);
  outerGeo.rotateX(Math.PI / 2);
  outerGeo.translate(0, 0, -1.175);

  const innerGeo = new THREE.ConeGeometry(0.11, 1.55, 10, 1, true);
  innerGeo.rotateX(Math.PI / 2);
  innerGeo.translate(0, 0, -0.775);

  const mkMat = (c1, c2, alpha) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color(c1) },
        uColorB: { value: new THREE.Color(c2) },
        uAlpha: { value: alpha },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uAlpha;
        varying vec2 vUv;
        void main() {
          float tip = smoothstep(0.0, 0.85, vUv.y);
          vec3 col = mix(uColorB, uColorA, tip);
          gl_FragColor = vec4(col, tip * uAlpha);
        }
      `,
    });

  const outer = new THREE.Mesh(outerGeo, mkMat(0x00e5ff, 0x2563eb, 0.88));
  const inner = new THREE.Mesh(innerGeo, mkMat(0xffffff, 0x7dd3fc, 0.95));
  group.add(outer, inner);
  group.visible = false;
  return group;
}

function upgradeMaterialPBR(mesh, isPlayer) {
  const src = mesh.material;
  if (!src) return src;
  const n = (src.name || '').toLowerCase();

  if (n.startsWith('paint_')) {
    const isLight = n.includes('white') || n.includes('silver');
    return new THREE.MeshPhysicalMaterial({
      name: src.name,
      color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
      metalness: isLight ? 0.56 : 0.72,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      reflectivity: 1.0,
      envMapIntensity: 1.35,
    });
  }

  if (n.includes('glass')) {
    mesh.castShadow = false;
    mesh.renderOrder = 4;
    return new THREE.MeshPhysicalMaterial({
      name: src.name,
      color: src.color ? src.color.clone() : new THREE.Color(0x0d1526),
      metalness: 0.28,
      roughness: 0.04,
      ior: 1.52,
      reflectivity: 0.96,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: isPlayer ? 0.42 : 0.62,
      depthWrite: false,
      envMapIntensity: 2.2,
    });
  }

  if (n.includes('tire')) {
    return new THREE.MeshStandardMaterial({
      name: src.name,
      color: src.color ? src.color.clone() : new THREE.Color(0x161616),
      metalness: 0.04,
      roughness: 0.91,
      envMapIntensity: 0.45,
    });
  }

  if (
    n.includes('rim') ||
    n.includes('bronze') ||
    n.includes('exhaust') ||
    n.includes('roller') ||
    n.includes('anodized') ||
    n.includes('disc')
  ) {
    return new THREE.MeshPhysicalMaterial({
      name: src.name,
      color: src.color ? src.color.clone() : new THREE.Color(0xdbeafe),
      metalness: 0.94,
      roughness: n.includes('disc') ? 0.28 : 0.16,
      clearcoat: 0.35,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.5,
    });
  }

  if (n.includes('trim_') || n.includes('panel_gap')) {
    const isGap = n.includes('panel_gap') || n.includes('matte');
    return new THREE.MeshStandardMaterial({
      name: src.name,
      color: src.color ? src.color.clone() : new THREE.Color(0x1a1f2a),
      metalness: isGap ? 0.08 : 0.26,
      roughness: isGap ? 0.78 : 0.62,
      envMapIntensity: 0.65,
    });
  }

  if (n.includes('interior_')) {
    return new THREE.MeshStandardMaterial({
      name: src.name,
      color: src.color ? src.color.clone() : new THREE.Color(0x1e2430),
      metalness: n.includes('dash') ? 0.12 : 0.04,
      roughness: n.includes('dash') ? 0.68 : 0.86,
      envMapIntensity: 0.55,
    });
  }

  if (
    n.includes('headlight') ||
    n.includes('blade_drl') ||
    n.includes('emissive_') ||
    n.includes('brake') ||
    n.includes('rain')
  ) {
    const cloned = src.clone();
    if (n.includes('emissive_cluster')) {
      cloned.emissiveIntensity = 1.45;
    } else if (n.includes('brake') || n.includes('rain')) {
      cloned.emissiveIntensity = 1.15;
    } else {
      cloned.emissiveIntensity = 2.1;
    }
    return cloned;
  }

  return src;
}

/**
 * Re-centers each wheel group around its actual tire bounding-box hub in car space
 * so spinning around local X never wobbles or orbits the car origin.
 */
function buildCleanWheelRig(modelRoot) {
  const wheelNames = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'];
  const frontPivots = [];
  const spinGroups = [];
  let tireRadius = 0.36;

  modelRoot.updateMatrixWorld(true);
  const rootInv = modelRoot.matrixWorld.clone().invert();

  for (const wName of wheelNames) {
    const orig = modelRoot.getObjectByName(wName);
    if (!orig) continue;

    // Collect all mesh descendants and determine exact tire hub in modelRoot space
    const meshes = [];
    orig.traverse((obj) => {
      if (obj.isMesh) meshes.push(obj);
    });
    if (meshes.length === 0) continue;

    const tireMesh = meshes.find((m) => m.name.endsWith('_t')) || meshes[0];
    const tireBox = new THREE.Box3();
    const posAttr = tireMesh.geometry.attributes.position;
    const mToRoot = rootInv.clone().multiply(tireMesh.matrixWorld);
    const vTmp = new THREE.Vector3();
    for (let i = 0; i < posAttr.count; i++) {
      vTmp.fromBufferAttribute(posAttr, i).applyMatrix4(mToRoot);
      tireBox.expandByPoint(vTmp);
    }
    const hub = new THREE.Vector3();
    tireBox.getCenter(hub);
    const size = new THREE.Vector3();
    tireBox.getSize(size);
    if (size.y > 0.2 && size.y < 1.5) tireRadius = size.y * 0.5;

    const pivot = new THREE.Group();
    pivot.name = `${wName}_pivot`;
    pivot.position.copy(hub);

    const spin = new THREE.Group();
    spin.name = `${wName}_spin`;
    pivot.add(spin);

    const pivotInvMat = new THREE.Matrix4().makeTranslation(-hub.x, -hub.y, -hub.z);

    for (const m of meshes) {
      const matToRoot = rootInv.clone().multiply(m.matrixWorld);
      const baked = pivotInvMat.clone().multiply(matToRoot);
      const newGeo = m.geometry.clone();
      newGeo.applyMatrix4(baked);
      newGeo.computeVertexNormals();
      const newMesh = new THREE.Mesh(newGeo, m.material);
      newMesh.name = m.name;
      newMesh.castShadow = true;
      newMesh.receiveShadow = true;

      // Keep brake calipers (_c) non-spinning inside steering pivot
      if (m.name.endsWith('_c')) {
        pivot.add(newMesh);
      } else {
        spin.add(newMesh);
      }
    }

    if (orig.parent) {
      orig.parent.add(pivot);
      orig.parent.remove(orig);
    }

    if (wName === 'wheel_fl' || wName === 'wheel_fr') {
      frontPivots.push(pivot);
    }
    spinGroups.push(spin);
  }

  return { frontPivots, spinGroups, tireRadius };
}

function attachSharedEffects(wrapper, meta, isPlayer) {
  // Baked soft contact AO shadow beneath chassis
  const aoMat = new THREE.MeshBasicMaterial({
    map: getAoTex(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const chassisAo = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6.2), aoMat);
  chassisAo.rotation.x = -Math.PI / 2;
  chassisAo.position.y = 0.03;
  wrapper.add(chassisAo);

function createRoadLightPool() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  const grad = ctx.createRadialGradient(128, 224, 10, 128, 128, 148);
  grad.addColorStop(0, 'rgba(255, 250, 232, 0.92)');
  grad.addColorStop(0.45, 'rgba(232, 244, 255, 0.42)');
  grad.addColorStop(0.78, 'rgba(210, 230, 255, 0.14)');
  grad.addColorStop(1, 'rgba(200, 225, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(26, 66);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, 34);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.18, 2.0);
  return mesh;
}

  // Volumetric headlight cones + WIDE long-range high-beam SpotLight + asphalt glow pool (player only)
  const beams = [];
  let headSpot = null;
  let roadLightPool = null;
  if (isPlayer) {
    for (const sx of [-0.78, 0.78]) {
      const beam = createVolumetricBeam(78, 11.5, 0xf8fbff, 0.05);
      beam.position.set(sx, 0.64, 2.52);
      beam.rotation.x = 0.045;
      beam.rotation.y = sx > 0 ? 0.085 : -0.085; // wide dual automotive spread!
      wrapper.add(beam);
      beams.push(beam);
    }
    headSpot = new THREE.SpotLight(0xfff6e0, 0, 190, 0.86, 0.58, 0.72);
    headSpot.position.set(0, 1.32, 2.5);
    const spotTarget = new THREE.Object3D();
    spotTarget.position.set(0, -1.6, 68);
    wrapper.add(spotTarget);
    headSpot.target = spotTarget;
    wrapper.add(headSpot);

    roadLightPool = createRoadLightPool();
    wrapper.add(roadLightPool);
  }

  // Dual NOS / Turbo exhaust flame cones
  const nosFlames = [];
  for (const sx of [-meta.exhaustX, meta.exhaustX]) {
    const flame = createNosFlameCone();
    flame.position.set(sx, meta.exhaustY, meta.exhaustZ);
    wrapper.add(flame);
    nosFlames.push(flame);
  }

  // Dynamic rear cyan NOS glow light (player only to keep GPU light count crisp)
  let nosLight = null;
  if (isPlayer) {
    nosLight = new THREE.PointLight(0x00d9ff, 0, 12);
    nosLight.position.set(0, 0.65, meta.exhaustZ - 1.1);
    wrapper.add(nosLight);
  }

  return { beams, headSpot, roadLightPool, nosFlames, nosLight };
}

export function loadGlbCar(carId, { isPlayer = true } = {}) {
  const meta = getCarMeta(carId);
  const rawUrl = meta.model || `./assets/models/${meta.id}.glb`;
  const modelUrl = rawUrl.includes('?') ? rawUrl : `${rawUrl}?v=23`;
  return loader
    .loadAsync(modelUrl)
    .then((gltf) => {
      const wrapper = new THREE.Group();
      wrapper.name = `Car_${meta.id}`;
      const modelRoot = gltf.scene;

      // Ground cleanly at y = 0 and center horizontally on X
      const box = new THREE.Box3().setFromObject(modelRoot);
      const centerX = (box.min.x + box.max.x) * 0.5;
      modelRoot.position.y = -box.min.y;
      if (Math.abs(centerX) > 0.01 && Math.abs(centerX) < 0.25) {
        modelRoot.position.x = -centerX;
      }

      const brakeMats = [];
      const glassMats = [];
      modelRoot.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          obj.material = upgradeMaterialPBR(obj, isPlayer);
          const mn = (obj.material && obj.material.name || '').toLowerCase();
          if (mn.includes('brake') || mn.includes('rain')) {
            brakeMats.push(obj.material);
          }
          if (mn.includes('glass')) {
            glassMats.push({ mat: obj.material, baseOpacity: obj.material.opacity });
          }
        }
      });

      // Extract exact interior cockpit camera eye position & steering wheel node from Blender GLB
      modelRoot.updateMatrixWorld(true);
      const cockpitCamNode = modelRoot.getObjectByName('cockpit_cam');
      const cockpitOffset = new THREE.Vector3(0, 1.24, -0.11);
      if (cockpitCamNode) {
        cockpitCamNode.getWorldPosition(cockpitOffset);
      } else {
        const seatNode = modelRoot.getObjectByName('seat_l_head') || modelRoot.getObjectByName('seat_head');
        if (seatNode) {
          seatNode.getWorldPosition(cockpitOffset);
          cockpitOffset.y += 0.07;
          cockpitOffset.z += 0.24;
        }
      }

      const steerWheel = modelRoot.getObjectByName('steer_wheel') || null;
      const steerWheelBaseRotZ = steerWheel ? steerWheel.rotation.z : 0;

      const { frontPivots, spinGroups, tireRadius } = buildCleanWheelRig(modelRoot);
      wrapper.add(modelRoot);

      const { beams, headSpot, roadLightPool, nosFlames, nosLight } = attachSharedEffects(wrapper, meta, isPlayer);

      return {
        meta,
        root: wrapper,
        tireRadius,
        frontPivots,
        wheelMeshes: spinGroups,
        brakeMats,
        glassMats,
        cockpitOffset,
        steerWheel,
        beams,
        headSpot,
        roadLightPool,
        nosFlames,
        nosLight,
        isGlb: true,
        setCockpitMode(inCockpit) {
          for (const g of glassMats) {
            g.mat.opacity = inCockpit ? Math.min(g.baseOpacity, 0.14) : g.baseOpacity;
          }
        },
        setState(steerAngle, wheelSpinAngle, braking, _speedNorm = 0, nosActive = false, time = 0) {
          for (const p of frontPivots) p.rotation.y = steerAngle;
          for (const w of spinGroups) w.rotation.x = wheelSpinAngle;
          if (steerWheel) steerWheel.rotation.z = steerWheelBaseRotZ - steerAngle * 1.9;
          const bIntensity = braking ? 5.2 : 1.1;
          for (const m of brakeMats) m.emissiveIntensity = bIntensity;
          const flicker = 0.85 + Math.sin(time * 58) * 0.15 + Math.cos(time * 93) * 0.12;
          for (const f of nosFlames) {
            f.visible = nosActive;
            if (nosActive) {
              f.scale.set(0.95 + flicker * 0.12, 0.95 + flicker * 0.12, 0.72 + flicker * 0.65);
            }
          }
          if (nosLight) {
            nosLight.intensity = nosActive ? 5.5 + flicker * 3.0 : 0;
          }
        },
        setSteerAndSpin(steerAngle, wheelSpinAngle, braking, speedNorm = 0) {
          this.setState(steerAngle, wheelSpinAngle, braking, speedNorm, false, 0);
        },
      };
    })
    .catch((err) => {
      console.warn(`Fallback ke procedural car untuk ${meta.id}:`, err);
      const proc = createCarModel();
      const { nosFlames, nosLight } = attachSharedEffects(proc.root, meta, isPlayer);
      return {
        meta,
        ...proc,
        tireRadius: 0.36,
        cockpitOffset: new THREE.Vector3(0, 1.24, -0.10),
        setCockpitMode() {},
        nosFlames,
        nosLight,
        isGlb: false,
        setState(steerAngle, wheelSpinAngle, braking, speedNorm = 0, nosActive = false, time = 0) {
          proc.setSteerAndSpin(steerAngle, wheelSpinAngle, braking, speedNorm);
          const flicker = 0.85 + Math.sin(time * 58) * 0.15;
          for (const f of nosFlames) {
            f.visible = nosActive;
            if (nosActive) f.scale.set(1, 1, 0.75 + flicker * 0.6);
          }
          if (nosLight) nosLight.intensity = nosActive ? 5.5 : 0;
        },
      };
    });
}
