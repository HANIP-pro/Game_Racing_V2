// =============================================================================
// Apexia Grand Endurance 3D — Main Entry Point
// Supports Drive (350 km/h), Autopilot (~10:00 physics pace), & Orbit Overview.
// Unified Keyboard + Touch + Gamepad input, live minimap, & Canvas 2D fallback.
// =============================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/controls/OrbitControls';
import {
  buildTrackData,
  BIOME_LABELS,
  ROAD_WIDTH,
  BARRIER_OFFSET,
  MAX_SPEED_MS,
} from './trackData.js';
import { buildCircuitWorld } from './sceneBuilder.js';
import { createCarModel } from './carBuilder.js';
import { createParticleSystem } from './particles.js';
import { createPostFX } from './postfx.js';

const track = buildTrackData(32);

// DOM refs
const viewport = document.getElementById('viewport');
const fallbackCanvas = document.getElementById('fallback-canvas');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const toastEl = document.getElementById('toast');

const hudMeta = document.getElementById('hud-meta');
const hudSector = document.getElementById('hud-sector');
const hudElev = document.getElementById('hud-elev');
const hudSpeed = document.getElementById('hud-speed');
const hudGear = document.getElementById('hud-gear');
const hudSpeedFill = document.getElementById('hud-speed-fill');
const hudTime = document.getElementById('hud-time');
const hudDist = document.getElementById('hud-dist');
const hudLap = document.getElementById('hud-lap');

const btnDrive = document.getElementById('mode-drive');
const btnAuto = document.getElementById('mode-auto');
const btnOrbit = document.getElementById('mode-orbit');
const btnChase = document.getElementById('cam-chase');
const btnHood = document.getElementById('cam-hood');
const btnHeli = document.getElementById('cam-heli');
const btnRain = document.getElementById('btn-rain');
const btnReset = document.getElementById('btn-reset');

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function speedToGear(kmh) {
  if (kmh < 72) return 'G1';
  if (kmh < 118) return 'G2';
  if (kmh < 166) return 'G3';
  if (kmh < 214) return 'G4';
  if (kmh < 262) return 'G5';
  if (kmh < 308) return 'G6';
  return 'G7';
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

hudMeta.textContent = `${track.totalKm.toFixed(1)} km • Est. ${fmtTime(track.totalTime)} @ 350 km/j • ${track.intersections === 0 ? '0 silangan' : `${track.intersections} silangan`}`;

// Build sector jump pills
const sectorPillsEl = document.getElementById('sector-pills');
track.sectors.forEach((sec) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sector-pill';
  btn.textContent = sec.code;
  btn.style.borderColor = sec.color;
  btn.title = `${sec.code}: ${sec.name}`;
  btn.addEventListener('click', () => teleportToSample(sec.i0));
  sectorPillsEl.appendChild(btn);
});

// =============================================================================
// 1. Canvas 2D Fallback (never ships a blank screen if WebGL is unavailable)
// =============================================================================
function startFallback2D() {
  viewport.style.display = 'none';
  fallbackCanvas.style.display = 'block';
  showToast('WebGL tidak tersedia — menampilkan peta 2D fallback');
  const ctx = fallbackCanvas.getContext('2d');
  let simT = 0;
  let last = performance.now();

  function draw() {
    const w = fallbackCanvas.clientWidth || window.innerWidth;
    const h = fallbackCanvas.clientHeight || window.innerHeight;
    fallbackCanvas.width = w;
    fallbackCanvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, w, h);

    const pad = 48;
    const scaleX = (w - pad * 2) / track.bounds.width;
    const scaleZ = (h - pad * 2) / track.bounds.depth;
    const s = Math.min(scaleX, scaleZ);
    const ox = w * 0.5 - ((track.bounds.minX + track.bounds.maxX) * 0.5) * s;
    const oz = h * 0.5 - ((track.bounds.minZ + track.bounds.maxZ) * 0.5) * s;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < track.count; i++) {
      const a = track.samples[i];
      const b = track.samples[(i + 1) % track.count];
      ctx.beginPath();
      ctx.moveTo(ox + a.x * s, oz + a.z * s);
      ctx.lineTo(ox + b.x * s, oz + b.z * s);
      ctx.strokeStyle = track.sectors[a.sector].color;
      ctx.lineWidth = 6;
      ctx.stroke();
    }

    const st = track.sampleAtTime(simT);
    ctx.beginPath();
    ctx.arc(ox + st.x * s, oz + st.z * s, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    hudSpeed.textContent = Math.round(st.speedKmh);
    hudTime.textContent = fmtTime(st.time);
    hudDist.textContent = `${(st.dist / 1000).toFixed(1)} km`;
  }

  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    simT = (simT + dt * 20) % track.totalTime;
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

// =============================================================================
// 2. Three.js Renderer, Scene & World
// =============================================================================
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas: viewport,
    antialias: true,
    powerPreference: 'high-performance',
  });
} catch {
  startFallback2D();
  throw new Error('WebGL unavailable, switched to 2D fallback.');
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdca878);
const driveFog = new THREE.FogExp2(0xd8a882, 0.00024); // warm golden-hour distance haze
scene.fog = driveFog;

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.8, 19000);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.06;
orbit.maxPolarAngle = Math.PI * 0.485;
orbit.minDistance = 80;
orbit.maxDistance = 12000;
orbit.enabled = false;

const worldBundle = buildCircuitWorld(scene, renderer, track);
const carModel = createCarModel();
scene.add(carModel.root);
const particles = createParticleSystem(scene);
let postfx = null;
try {
  postfx = createPostFX(renderer, scene, camera);
} catch {
  postfx = null;
}

// WebGL context loss guard
viewport.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  showToast('Konteks WebGL terputus — beralih ke fallback');
  startFallback2D();
});

// =============================================================================
// 3. State, Modes & Unified Input (Keyboard + Touch + Gamepad)
// =============================================================================
let mode = 'drive';        // 'drive' | 'auto' | 'orbit'
let camMode = 'chase';     // 'chase' | 'hood' | 'heli'

const state = {
  x: track.samples[0].x,
  y: track.samples[0].y,
  smoothY: track.samples[0].y,
  smoothPitch: 0,
  smoothRoll: 0,
  z: track.samples[0].z,
  yaw: Math.atan2(track.samples[0].tx, track.samples[0].tz),
  speed: 0,                // m/s
  steer: 0,
  wheelSpin: 0,
  sampleIdx: 0,
  autoTime: 0,
  lapTime: 0,
  lap: 1,
  lastTrackDist: 0,
  lastSector: 0,
  biome: 'coast',
  braking: false,
  onGrass: false,
  sparkCooldown: 0,
};

const input = {
  gas: false,
  brake: false,
  left: false,
  right: false,
  handbrake: false,
};

const keyMap = {
  KeyW: 'gas', ArrowUp: 'gas',
  KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'handbrake',
};

window.addEventListener('keydown', (e) => {
  if (keyMap[e.code]) {
    input[keyMap[e.code]] = true;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  } else if (e.code === 'KeyR') {
    resetCar();
  } else if (e.code === 'KeyC') {
    const order = ['chase', 'hood', 'heli'];
    setCameraMode(order[(order.indexOf(camMode) + 1) % order.length]);
  } else if (e.code === 'KeyM') {
    const order = ['drive', 'auto', 'orbit'];
    setMode(order[(order.indexOf(mode) + 1) % order.length]);
  }
});

window.addEventListener('keyup', (e) => {
  if (keyMap[e.code]) input[keyMap[e.code]] = false;
});

function bindTouchBtn(id, field) {
  const el = document.getElementById(id);
  if (!el) return;
  const set = (v, ev) => {
    if (ev) ev.preventDefault();
    input[field] = v;
    el.classList.toggle('pressed', v);
  };
  el.addEventListener('pointerdown', (e) => set(true, e));
  el.addEventListener('pointerup', (e) => set(false, e));
  el.addEventListener('pointercancel', (e) => set(false, e));
  el.addEventListener('pointerleave', () => set(false));
}
bindTouchBtn('touch-left', 'left');
bindTouchBtn('touch-right', 'right');
bindTouchBtn('touch-gas', 'gas');
bindTouchBtn('touch-brake', 'brake');

function readGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = pads && pads[0];
  if (!gp) return null;
  const steer = Math.abs(gp.axes[0]) > 0.08 ? -gp.axes[0] : 0;
  const gas = gp.buttons[7] ? gp.buttons[7].value : 0;
  const brake = gp.buttons[6] ? gp.buttons[6].value : 0;
  return { steer, gas, brake, handbrake: Boolean(gp.buttons[0]?.pressed) };
}

function setMode(next) {
  mode = next;
  btnDrive.classList.toggle('active', mode === 'drive');
  btnAuto.classList.toggle('active', mode === 'auto');
  btnOrbit.classList.toggle('active', mode === 'orbit');
  orbit.enabled = mode === 'orbit';
  worldBundle.haloLine.visible = mode === 'orbit';

  if (mode === 'orbit') {
    scene.fog = null;
    camera.near = 60; // Razor-sharp depth buffer precision from high altitude!
    camera.updateProjectionMatrix();
    const cx = (track.bounds.minX + track.bounds.maxX) * 0.5;
    const cz = (track.bounds.minZ + track.bounds.maxZ) * 0.5;
    orbit.target.set(cx, 120, cz + 200);
    camera.position.set(cx - 800, 6800, cz + 7200);
    orbit.update();
    showToast('Orbit 3D — Gunung (Timur), Hutan (Tengah), Pantai (Barat)');
  } else {
    scene.fog = driveFog;
    camera.near = 0.8;
    camera.updateProjectionMatrix();
    if (mode === 'auto') {
      state.autoTime = track.cumTime[state.sampleIdx] || 0;
      showToast('Autopilot — Simulasi lap ~10:00 @ maks 350 km/j');
    } else {
      showToast('Drive Mode — Gunakan WASD / Panah');
    }
  }
}

function setCameraMode(next) {
  camMode = next;
  btnChase.classList.toggle('active', camMode === 'chase');
  btnHood.classList.toggle('active', camMode === 'hood');
  btnHeli.classList.toggle('active', camMode === 'heli');
  if (mode === 'orbit') setMode('drive');
}

function teleportToSample(idx) {
  const safe = ((idx % track.count) + track.count) % track.count;
  const s = track.samples[safe];
  state.x = s.x;
  state.y = s.y;
  state.smoothY = s.y;
  state.smoothPitch = -Math.asin(Math.max(-0.35, Math.min(0.35, s.ty)));
  state.smoothRoll = s.banking * 0.7;
  state.z = s.z;
  state.yaw = Math.atan2(s.tx, s.tz);
  state.speed = mode === 'auto' ? s.speedMs : 0;
  state.sampleIdx = safe;
  state.autoTime = track.cumTime[safe];
  state.lastTrackDist = s.dist;
  state.lastSector = s.sector;
  snapCameraBehindCar();
  showToast(`${track.sectors[s.sector].code} • ${track.sectors[s.sector].name}`);
}

function resetCar() {
  state.lapTime = 0;
  state.lap = 1;
  teleportToSample(0);
  showToast('Reset ke Start / Finish');
}

btnDrive.addEventListener('click', () => setMode('drive'));
btnAuto.addEventListener('click', () => setMode('auto'));
btnOrbit.addEventListener('click', () => setMode('orbit'));
btnChase.addEventListener('click', () => setCameraMode('chase'));
btnHood.addEventListener('click', () => setCameraMode('hood'));
btnHeli.addEventListener('click', () => setCameraMode('heli'));
btnRain.addEventListener('click', () => {
  const next = !particles.isRain();
  particles.setRain(next);
  btnRain.classList.toggle('active', next);
  showToast(next ? 'Cuaca: Hujan & semprotan air aktif' : 'Cuaca: Golden Hour cerah');
});
btnReset.addEventListener('click', resetCar);

// Click minimap to teleport!
minimapCanvas.addEventListener('click', (e) => {
  const rect = minimapCanvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const { ox, oz, s } = getMinimapTransform(rect.width, rect.height);
  const wx = (mx - ox) / s;
  const wz = (my - oz) / s;
  const near = track.findNearest(wx, wz);
  teleportToSample(near.index);
});

// =============================================================================
// 4. Camera Helper
// =============================================================================
const smoothCamPos = new THREE.Vector3();
const smoothLookAt = new THREE.Vector3();

function snapCameraBehindCar() {
  const fwdX = Math.sin(state.yaw);
  const fwdZ = Math.cos(state.yaw);
  smoothCamPos.set(state.x - fwdX * 11.5, state.y + 4.4, state.z - fwdZ * 11.5);
  smoothLookAt.set(state.x + fwdX * 14, state.y + 1.5, state.z + fwdZ * 14);
  if (mode !== 'orbit') {
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  }
}

snapCameraBehindCar();

// =============================================================================
// 5. Physics & Autopilot Step
// =============================================================================
function stepDrive(dt) {
  const gp = readGamepad();
  const throttle = Math.max(input.gas ? 1 : 0, gp ? gp.gas : 0);
  const brake = Math.max(input.brake ? 1 : 0, gp ? gp.brake : 0);
  const handbrake = input.handbrake || (gp ? gp.handbrake : false);
  const steerInput = gp && Math.abs(gp.steer) > 0.08
    ? gp.steer
    : ((input.left ? 1 : 0) - (input.right ? 1 : 0));

  state.braking = brake > 0.1 || handbrake;

  // Smooth steering
  const targetSteer = steerInput * Math.max(0.32, 1.0 - (Math.abs(state.speed) / MAX_SPEED_MS) * 0.62);
  state.steer += (targetSteer - state.steer) * Math.min(1, dt * 10);

  // Longitudinal dynamics (0 -> 350 km/h)
  const sr = Math.abs(state.speed) / MAX_SPEED_MS;
  const accel = 15.5 * Math.max(0.28, 1 - 0.68 * sr * sr); // strong supercar pull up to 350 km/h!
  if (throttle > 0) {
    state.speed += accel * throttle * dt;
  } else {
    // Aerodynamic drag + rolling resistance
    const drag = (0.28 + sr * sr * 4.5);
    state.speed -= Math.sign(state.speed) * Math.min(Math.abs(state.speed), drag * dt);
  }

  if (brake > 0) {
    if (state.speed > 1.0) {
      state.speed -= 28.0 * brake * dt;
    } else {
      state.speed -= 12.0 * brake * dt; // reverse
    }
  }
  if (handbrake) {
    state.speed *= Math.max(0, 1 - 2.6 * dt);
  }

  // Off-track grass slowdown
  if (state.onGrass) {
    state.speed *= Math.max(0, 1 - 0.85 * dt);
  }

  state.speed = Math.max(-22, Math.min(MAX_SPEED_MS, state.speed));

  // Turn rate scales cleanly with speed
  const speedFactor = Math.min(1, Math.abs(state.speed) / 14);
  const turnSign = state.speed >= -0.2 ? 1 : -1;
  const turnRate = state.steer * 1.65 * speedFactor * turnSign * (handbrake ? 1.35 : 1.0);
  state.yaw += turnRate * dt;

  // Move car
  state.x += Math.sin(state.yaw) * state.speed * dt;
  state.z += Math.cos(state.yaw) * state.speed * dt;

  // Project back onto track corridor + barrier collision
  const near = track.findNearest(state.x, state.z, state.sampleIdx);
  state.sampleIdx = near.index;
  state.y = near.py;
  state.onGrass = near.absDist > ROAD_WIDTH * 0.5 + 0.8;

  const maxLat = BARRIER_OFFSET - 1.5;
  state.sparkCooldown = Math.max(0, state.sparkCooldown - dt);
  if (near.absDist > maxLat) {
    const sign = near.lateral >= 0 ? 1 : -1;
    // Clamp gently onto barrier plane (no harsh bounce!)
    state.x = near.px + near.rx * maxLat * sign;
    state.z = near.pz + near.rz * maxLat * sign;

    // Smooth wall-slide deflection instead of per-frame stuttering speed *= 0.82
    const wallYaw = Math.atan2(near.tx, near.tz);
    const diff = Math.atan2(Math.sin(wallYaw - state.yaw), Math.cos(wallYaw - state.yaw));
    const grazeFactor = Math.abs(Math.sin(diff));
    state.yaw += diff * Math.min(1, dt * 11.0);
    // Light friction drag only proportional to impact angle
    state.speed *= Math.max(0.75, 1.0 - (0.35 + grazeFactor * 2.2) * dt);

    if (Math.abs(state.speed) > 10 && state.sparkCooldown <= 0) {
      particles.emitSparks(state.x + near.rx * 1.1 * sign, state.y, state.z + near.rz * 1.1 * sign, -near.rx * sign, -near.rz * sign, 10);
      state.sparkCooldown = 0.08;
    }
  }
  state.biome = near.biome || track.sectors[near.sector].biome;

  // Lap & sector detection
  if (state.lastTrackDist > track.totalMeters * 0.85 && near.trackDist < track.totalMeters * 0.15) {
    showToast(`Lap ${state.lap} selesai — ${fmtTime(state.lapTime)}`);
    state.lap += 1;
    state.lapTime = 0;
  } else if (near.sector !== state.lastSector) {
    showToast(`${track.sectors[near.sector].code} • ${track.sectors[near.sector].name}`);
  }
  state.lastTrackDist = near.trackDist;
  state.lastSector = near.sector;

  if (Math.abs(state.speed) > 0.5 || state.lapTime > 0) {
    state.lapTime += dt;
  }

  return near;
}

function stepAutopilot(dt) {
  state.autoTime += dt;
  if (state.autoTime >= track.totalTime) {
    state.autoTime -= track.totalTime;
    state.lap += 1;
    state.lapTime = 0;
    showToast(`Autopilot Lap ${state.lap - 1} selesai!`);
  }
  const st = track.sampleAtTime(state.autoTime);
  const prevSpeed = state.speed;
  state.x = st.x;
  state.y = st.y;
  state.z = st.z;
  state.yaw = Math.atan2(st.tx, st.tz);
  state.speed = st.speedMs;
  state.braking = st.speedMs < prevSpeed - 0.15;
  state.sampleIdx = st.index;
  state.lapTime = st.time;
  state.onGrass = false;
  state.biome = st.biome || track.sectors[st.sector].biome;
  state.steer = Math.max(-0.45, Math.min(0.45, (track.samples[st.index].curvSigned) * 38));

  return {
    index: st.index,
    px: st.x,
    py: st.y,
    pz: st.z,
    tx: st.tx,
    ty: st.ty,
    tz: st.tz,
    banking: st.banking,
    sector: st.sector,
    biome: st.biome,
    gradePct: st.gradePct,
    trackDist: st.dist,
  };
}

// =============================================================================
// 6. Minimap Renderer
// =============================================================================
function getMinimapTransform(w, h) {
  const pad = 10;
  const s = Math.min((w - pad * 2) / track.bounds.width, (h - pad * 2) / track.bounds.depth);
  const ox = w * 0.5 - ((track.bounds.minX + track.bounds.maxX) * 0.5) * s;
  const oz = h * 0.5 - ((track.bounds.minZ + track.bounds.maxZ) * 0.5) * s;
  return { ox, oz, s };
}

function drawMinimap() {
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const ctx = minimapCtx;
  ctx.clearRect(0, 0, w, h);

  const { ox, oz, s } = getMinimapTransform(w, h);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Dark backing
  ctx.beginPath();
  for (let i = 0; i < track.count; i += 2) {
    const pt = track.samples[i];
    const x = ox + pt.x * s, y = oz + pt.z * s;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 6.5;
  ctx.stroke();

  // Sector colors
  for (let i = 0; i < track.count; i += 2) {
    const a = track.samples[i];
    const b = track.samples[(i + 2) % track.count];
    ctx.beginPath();
    ctx.moveTo(ox + a.x * s, oz + a.z * s);
    ctx.lineTo(ox + b.x * s, oz + b.z * s);
    ctx.strokeStyle = track.sectors[a.sector].color;
    ctx.lineWidth = 2.8;
    ctx.stroke();
  }

  // Start/finish marker
  const sf = track.samples[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + sf.x * s - 2, oz + sf.z * s - 4, 4, 8);

  // Car arrow
  const cx = ox + state.x * s;
  const cy = oz + state.z * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(state.yaw);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.lineTo(-4, -4);
  ctx.lineTo(4, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// =============================================================================
// 7. Main Render Loop
// =============================================================================
let lastTs = performance.now();
let physAccum = 0;
const FIXED_DT = 1 / 120; // silky rock-solid 120 Hz physics eliminates all stutter/bounce!
let lastNear = track.findNearest(state.x, state.z, 0);
const carTargetPos = new THREE.Vector3();
const carLookTarget = new THREE.Vector3();

function updateHUD(near) {
  const kmh = Math.round(Math.abs(state.speed) * 3.6);
  hudSpeed.textContent = kmh;
  hudGear.textContent = speedToGear(kmh);
  hudSpeedFill.style.width = `${Math.min(100, (kmh / 350) * 100).toFixed(1)}%`;
  hudTime.textContent = fmtTime(state.lapTime);
  hudDist.textContent = `${(near.trackDist / 1000).toFixed(1)} km`;
  hudLap.textContent = String(state.lap);
  const sec = track.sectors[near.sector];
  const biomeTag = BIOME_LABELS[near.biome || sec.biome] || '';
  hudSector.textContent = `${sec.code} • ${biomeTag}`;
  hudSector.style.color = sec.color;
  const gVal = Math.round(near.gradePct || 0);
  const gStr = Math.abs(gVal) >= 1 ? ` ${gVal > 0 ? '▲' : '▼'}${Math.abs(gVal)}%` : '';
  hudElev.textContent = `${Math.round(state.y)} m${gStr}`;
}

function animate(now) {
  const frameDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
  lastTs = now;

  let near = lastNear;
  if (mode === 'auto' || mode === 'drive') {
    physAccum += frameDt;
    let steps = 0;
    while (physAccum >= FIXED_DT && steps < 8) {
      near = mode === 'auto' ? stepAutopilot(FIXED_DT) : stepDrive(FIXED_DT);
      physAccum -= FIXED_DT;
      steps++;
    }
    if (steps === 0) near = mode === 'auto' ? stepAutopilot(frameDt) : stepDrive(frameDt);
    lastNear = near;
  } else {
    near = track.findNearest(state.x, state.z, state.sampleIdx);
    lastNear = near;
    orbit.update();
  }

  // Smoothly damp suspension height, pitch & banking (zero discrete popping!)
  const speedNorm = Math.min(1, Math.abs(state.speed) / MAX_SPEED_MS);
  const targetPitch = -Math.asin(Math.max(-0.35, Math.min(0.35, near.ty || 0)));
  const targetRoll = (near.banking || 0) * 0.7;
  const suspDamp = 1 - Math.exp(-18 * frameDt);
  state.smoothY += (state.y - state.smoothY) * suspDamp;
  state.smoothPitch += (targetPitch - state.smoothPitch) * suspDamp;
  state.smoothRoll += (targetRoll - state.smoothRoll) * suspDamp;

  state.wheelSpin += (state.speed * frameDt) / 0.36;
  carModel.root.position.set(state.x, state.smoothY + 0.04, state.z);
  carModel.root.rotation.order = 'YXZ';
  carModel.root.rotation.set(state.smoothPitch, state.yaw, state.smoothRoll);
  carModel.setSteerAndSpin(state.steer * 0.55, state.wheelSpin, state.braking, speedNorm);

  // Update animated world (clouds, ocean waves, cloth flags/awnings, car-following shadow map)
  worldBundle.update(frameDt, mode === 'orbit' ? null : state);

  // Update GPU particles (smoke, biome spray, sparks, rain)
  particles.update(frameDt, state, camera);

  // Dynamic camera with frame-rate-independent exponential smoothing!
  if (mode !== 'orbit') {
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);

    if (camMode === 'chase') {
      const isPortrait = window.innerHeight > window.innerWidth;
      const dist = (isPortrait ? 13.5 : 10.6) + speedNorm * 2.2;
      const camH = (isPortrait ? 5.2 : 4.2) + speedNorm * 0.35 - (near.ty || 0) * 5.2;
      carTargetPos.set(state.x - fwdX * dist, state.smoothY + camH, state.z - fwdZ * dist);
      carLookTarget.set(state.x + fwdX * 18, state.smoothY + (isPortrait ? 1.0 : 1.5) + (near.ty || 0) * 14, state.z + fwdZ * 18);
      camera.fov = THREE.MathUtils.lerp(camera.fov, (isPortrait ? 66 : 60) + speedNorm * 14, 1 - Math.exp(-6 * frameDt));
    } else if (camMode === 'hood') {
      carTargetPos.set(state.x + fwdX * 0.65, state.smoothY + 1.58, state.z + fwdZ * 0.65);
      carLookTarget.set(state.x + fwdX * 42, state.smoothY + 1.35 + (near.ty || 0) * 28, state.z + fwdZ * 42);
      camera.fov = THREE.MathUtils.lerp(camera.fov, 68 + speedNorm * 12, 1 - Math.exp(-6 * frameDt));
    } else {
      carTargetPos.set(state.x - fwdX * 34, state.smoothY + 28, state.z - fwdZ * 34);
      carLookTarget.set(state.x + fwdX * 12, state.smoothY + 1, state.z + fwdZ * 12);
      camera.fov = THREE.MathUtils.lerp(camera.fov, 56, 1 - Math.exp(-5 * frameDt));
    }
    camera.updateProjectionMatrix();

    const lerpRate = camMode === 'hood' ? 1 : (1 - Math.exp(-12 * frameDt));
    smoothCamPos.lerp(carTargetPos, lerpRate);
    smoothLookAt.lerp(carLookTarget, lerpRate);
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  }

  updateHUD(near);
  drawMinimap();
  if (postfx && mode !== 'orbit') {
    postfx.setSpeedNorm(speedNorm);
    postfx.render();
  } else {
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (postfx) postfx.setSize(window.innerWidth, window.innerHeight);
});

// Read-only test & inspection hook for QA
window.__CIRCUIT__ = {
  getStats: () => ({
    totalKm: Number(track.totalKm.toFixed(2)),
    estLapSec: Math.round(track.totalTime),
    avgSpeedKmh: Math.round(track.avgSpeedKmh),
    minElevM: Math.round(track.bounds.minY),
    maxElevM: Math.round(track.bounds.maxY),
    maxGradePct: Number(track.maxGradePct.toFixed(1)),
    intersections: track.intersections,
    trees: worldBundle.treeCount,
    palms: worldBundle.palmCount,
    rocks: worldBundle.rockCount,
    mode,
    camMode,
    speedKmh: Math.round(Math.abs(state.speed) * 3.6),
    sector: track.sectors[state.lastSector].code,
  }),
  setMode,
  setCameraMode,
  teleportToSample,
  setAutoTime: (t) => {
    state.autoTime = t;
  },
  setRain: (enabled) => {
    particles.setRain(enabled);
    btnRain.classList.toggle('active', Boolean(enabled));
  },
};

setMode('drive');
showToast('Siap balap! Tekan WASD / Panah atau pilih Autopilot / Orbit 3D');
requestAnimationFrame(animate);
