// =============================================================================
// Apexia Grand Endurance 3D — Full Racing Game Entry Point
// - All 5 GLB cars from assets/models/ (1 player + 4 AI rivals on grid!)
// - Live 3D golden-hour menu + car picker + Sprint / 1-Lap / Free Drive
// - NOS / Turbo boost (Shift/N/Touch) with dual flames, FOV kick, shader & SFX
// - Smooth AI opponents with difficulty scaling, NOS bursts & slipstream
// - Unified Keyboard + Touch + Gamepad, Pause, Finish Podium & 2D Fallback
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
import { CARS, getCarMeta, loadGlbCar } from './carCatalog.js';
import { createAiController, DIFFICULTY_CFG } from './aiRacers.js';
import { createSoundEngine } from './audio.js';
import { createParticleSystem } from './particles.js';
import { createPostFX } from './postfx.js';

const track = buildTrackData(32);
const sound = createSoundEngine();
const aiCtrl = createAiController(track);

// Sprint target = end of Sector 1 (~6 km)
const SPRINT_DISTANCE = track.samples[track.sectors[0].i1]?.dist || 6000;

// DOM refs
const viewport = document.getElementById('viewport');
const fallbackCanvas = document.getElementById('fallback-canvas');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const aiLabelsEl = document.getElementById('ai-labels');
const loadingPill = document.getElementById('loading-pill');

const hudEl = document.getElementById('hud');
const toastEl = document.getElementById('toast');
const draftPill = document.getElementById('draft-pill');
const touchControlsEl = document.getElementById('touch-controls');

const hudPosCard = document.getElementById('pos-card');
const hudPosBadge = document.getElementById('hud-pos-badge');
const hudPos = document.getElementById('hud-pos');
const hudCarName = document.getElementById('hud-car-name');
const hudMeta = document.getElementById('hud-meta');
const hudStandings = document.getElementById('hud-standings');
const hudSector = document.getElementById('hud-sector');
const hudElev = document.getElementById('hud-elev');
const hudSpeed = document.getElementById('hud-speed');
const hudGear = document.getElementById('hud-gear');
const hudSpeedFill = document.getElementById('hud-speed-fill');
const hudNosPct = document.getElementById('hud-nos-pct');
const hudNosFill = document.getElementById('hud-nos-fill');
const telemetryPanel = document.getElementById('telemetry-panel');
const hudTime = document.getElementById('hud-time');
const hudDist = document.getElementById('hud-dist');
const hudLap = document.getElementById('hud-lap');

const btnOrbit = document.getElementById('mode-orbit');
const btnChase = document.getElementById('cam-chase');
const btnHood = document.getElementById('cam-hood');
const btnHeli = document.getElementById('cam-heli');
const btnAudio = document.getElementById('btn-audio');
const btnRain = document.getElementById('btn-rain');
const btnReset = document.getElementById('btn-reset');
const btnPause = document.getElementById('btn-pause');

// Menu / Modals / Countdown
const menuOverlay = document.getElementById('menu-overlay');
const menuCarGrid = document.getElementById('menu-car-grid');
const menuCarTag = document.getElementById('menu-car-tag');
const menuTrackInfo = document.getElementById('menu-track-info');
const statSpeed = document.getElementById('stat-speed');
const statAccel = document.getElementById('stat-accel');
const statHandling = document.getElementById('stat-handling');
const statNos = document.getElementById('stat-nos');
const startSubLabel = document.getElementById('start-sub-label');
const diffGroup = document.getElementById('diff-group');
const btnStartRace = document.getElementById('btn-start-race');

const controlsModal = document.getElementById('controls-modal');
const pauseModal = document.getElementById('pause-modal');
const finishModal = document.getElementById('finish-modal');
const countdownEl = document.getElementById('countdown');
const countdownText = document.getElementById('countdown-text');
const cdLights = [
  document.getElementById('cd-l1'),
  document.getElementById('cd-l2'),
  document.getElementById('cd-l3'),
];

function fmtTime(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function fmtTimeMs(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  const d = Math.floor((s * 10) % 10);
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}.${d}`;
}

function speedToGear(kmh) {
  if (kmh < 72) return 'G1';
  if (kmh < 118) return 'G2';
  if (kmh < 166) return 'G3';
  if (kmh < 214) return 'G4';
  if (kmh < 262) return 'G5';
  if (kmh < 308) return 'G6';
  if (kmh < 358) return 'G7';
  return 'G8+';
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

menuTrackInfo.textContent = `${track.totalKm.toFixed(1)} km sirkuit multi-biome • 5 mobil 3D GLB • NOS Turbo • 4 Lawan AI`;

// Build sector jump pills
const sectorPillsEl = document.getElementById('sector-pills');
track.sectors.forEach((sec) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sector-pill';
  btn.textContent = sec.code;
  btn.style.borderColor = sec.color;
  btn.title = `${sec.code}: ${sec.name}`;
  btn.addEventListener('click', () => {
    if (gameConfig.raceMode !== 'free' && appPhase === 'racing') {
      showToast('Teleportasi aktif di mode Free Drive');
      return;
    }
    teleportToSample(sec.i0);
  });
  sectorPillsEl.appendChild(btn);
});

// =============================================================================
// 1. Canvas 2D Fallback
// =============================================================================
function startFallback2D() {
  viewport.style.display = 'none';
  fallbackCanvas.style.display = 'block';
  menuOverlay.classList.add('hidden');
  hudEl.classList.remove('hidden');
  loadingPill.classList.add('done');
  showToast('WebGL tidak tersedia — menampilkan peta 2D fallback');
  const ctx = fallbackCanvas.getContext('2d');
  let simT = 0;
  let last = performance.now();

  function draw() {
    const w = fallbackCanvas.clientWidth || window.innerWidth;
    const h = fallbackCanvas.clientHeight || window.innerHeight;
    fallbackCanvas.width = w;
    fallbackCanvas.height = h;
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, w, h);

    const pad = 48;
    const s = Math.min((w - pad * 2) / track.bounds.width, (h - pad * 2) / track.bounds.depth);
    const ox = w * 0.5 - ((track.bounds.minX + track.bounds.maxX) * 0.5) * s;
    const oz = h * 0.5 - ((track.bounds.minZ + track.bounds.maxZ) * 0.5) * s;

    ctx.lineCap = 'round';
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
const driveFog = new THREE.FogExp2(0xd8a882, 0.00024);
scene.fog = driveFog;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.8, 19000);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.06;
orbit.maxPolarAngle = Math.PI * 0.485;
orbit.minDistance = 80;
orbit.maxDistance = 12000;
orbit.enabled = false;

const worldBundle = buildCircuitWorld(scene, renderer, track);
const particles = createParticleSystem(scene);
let postfx = null;
try {
  postfx = createPostFX(renderer, scene, camera);
} catch {
  postfx = null;
}

viewport.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  startFallback2D();
});

// =============================================================================
// 3. Game Config, Phases & Car Pool
// =============================================================================
const gameConfig = {
  carId: 'valkyrie_x',
  raceMode: 'sprint',   // 'sprint' | 'race1' | 'free'
  difficulty: 'pro',    // 'easy' | 'pro' | 'extreme'
  weather: 'clear',     // 'clear' | 'rain'
};

let appPhase = 'menu';     // 'menu' | 'countdown' | 'racing' | 'paused' | 'finished' | 'orbit_preview'
let mode = 'drive';        // 'drive' | 'auto' | 'orbit'
let camMode = 'chase';     // 'chase' | 'hood' | 'heli'

const carPool = new Map(); // id -> loaded car bundle
let playerCar = null;
let carsLoaded = false;

// Floating AI tag DOM nodes
const aiTagNodes = new Map();

function buildCarSelectionUI() {
  menuCarGrid.innerHTML = '';
  for (const c of CARS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'car-card';
    btn.dataset.id = c.id;
    btn.style.setProperty('--card-accent', c.accent);
    btn.innerHTML = `<span class="cc-name"><span class="cc-dot" style="background:${c.accent}"></span>${c.name}</span><span class="cc-tag">${c.tag}</span>`;
    btn.addEventListener('click', () => {
      sound.unlock();
      selectPlayerCar(c.id);
    });
    menuCarGrid.appendChild(btn);
  }
  updateMenuCarUI();
}

function updateMenuCarUI() {
  const meta = getCarMeta(gameConfig.carId);
  document.documentElement.style.setProperty('--car-accent', meta.accent);
  menuCarTag.textContent = meta.tag;
  statSpeed.style.width = `${meta.stats.speed}%`;
  statAccel.style.width = `${meta.stats.accel}%`;
  statHandling.style.width = `${meta.stats.handling}%`;
  statNos.style.width = `${meta.stats.nos}%`;
  hudCarName.textContent = meta.name;

  for (const el of menuCarGrid.querySelectorAll('.car-card')) {
    el.classList.toggle('active', el.dataset.id === meta.id);
  }

  const modeLabel =
    gameConfig.raceMode === 'sprint' ? 'Sprint 6 km • vs 4 AI' :
    gameConfig.raceMode === 'race1' ? '1 Lap (30 km) • vs 4 AI' :
    'Free Drive • Jelajah Bebas';
  startSubLabel.textContent = modeLabel;
  diffGroup.style.opacity = gameConfig.raceMode === 'free' ? '0.45' : '1';
}

function setupGridModels() {
  if (!carsLoaded) return;
  const meta = getCarMeta(gameConfig.carId);
  const nextPlayer = carPool.get(meta.id);
  if (!nextPlayer) return;

  // Hide all models first, then attach player + 4 AI rivals
  for (const bundle of carPool.values()) {
    scene.remove(bundle.root);
    bundle.root.visible = false;
    if (bundle.beams) bundle.beams.forEach((b) => (b.visible = false));
    if (bundle.nosLight) bundle.nosLight.visible = false;
  }

  playerCar = nextPlayer;
  playerCar.root.visible = true;
  if (playerCar.beams) playerCar.beams.forEach((b) => (b.visible = true));
  if (playerCar.nosLight) playerCar.nosLight.visible = true;
  scene.add(playerCar.root);

  const rivals = [];
  for (const c of CARS) {
    if (c.id === meta.id) continue;
    const b = carPool.get(c.id);
    if (b) {
      scene.add(b.root);
      rivals.push(b);
    }
  }

  aiCtrl.initGrid(rivals, meta, gameConfig.difficulty);
  aiCtrl.setVisible(gameConfig.raceMode !== 'free' || appPhase === 'menu');

  // Rebuild floating AI tags
  aiLabelsEl.innerHTML = '';
  aiTagNodes.clear();
  for (const r of aiCtrl.racers) {
    const tag = document.createElement('div');
    tag.className = 'ai-tag';
    tag.innerHTML = `<span class="ai-dot" style="background:${r.accent}"></span><span>${r.name}</span>`;
    tag.style.display = 'none';
    aiLabelsEl.appendChild(tag);
    aiTagNodes.set(r.id, tag);
  }

  placePlayerAtStart();
}

function selectPlayerCar(id) {
  gameConfig.carId = id;
  updateMenuCarUI();
  setupGridModels();
}

async function preloadAllCars() {
  const results = await Promise.all(
    CARS.map((c) => loadGlbCar(c.id, { isPlayer: true }))
  );
  results.forEach((bundle, i) => {
    carPool.set(CARS[i].id, bundle);
  });
  carsLoaded = true;
  setupGridModels();
  loadingPill.classList.add('done');
}

// =============================================================================
// 4. Player State & Unified Input (Keyboard + Touch + Gamepad)
// =============================================================================
const state = {
  x: track.samples[0].x,
  y: track.samples[0].y,
  smoothY: track.samples[0].y,
  smoothPitch: 0,
  smoothRoll: 0,
  z: track.samples[0].z,
  yaw: Math.atan2(track.samples[0].tx, track.samples[0].tz),
  speed: 0,
  steer: 0,
  wheelSpin: 0,
  sampleIdx: 0,
  lapTime: 0,
  raceClock: 0,
  lap: 1,
  lastTrackDist: 0,
  totalProgress: 0,
  lastSector: 0,
  biome: 'coast',
  braking: false,
  onGrass: false,
  sparkCooldown: 0,
  nos: 100,
  nosActive: false,
  nosAmount: 0,
  drafting: false,
  topSpeedKmh: 0,
  finished: false,
  finishTime: 0,
};

const input = {
  gas: false,
  brake: false,
  left: false,
  right: false,
  handbrake: false,
  nos: false,
};

const keyMap = {
  KeyW: 'gas', ArrowUp: 'gas',
  KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'handbrake',
  ShiftLeft: 'nos', ShiftRight: 'nos',
  KeyN: 'nos', KeyE: 'nos',
};

window.addEventListener('keydown', (e) => {
  sound.unlock();
  if (keyMap[e.code]) {
    input[keyMap[e.code]] = true;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!controlsModal.classList.contains('hidden')) {
      controlsModal.classList.add('hidden');
      return;
    }
    if (appPhase === 'racing' || appPhase === 'countdown') pauseGame();
    else if (appPhase === 'paused') resumeGame();
    else if (appPhase === 'orbit_preview') showMainMenu();
  } else if (e.code === 'KeyR' && (appPhase === 'racing' || appPhase === 'finished')) {
    startRace();
  } else if (e.code === 'KeyC' && appPhase === 'racing') {
    const order = ['chase', 'hood', 'heli'];
    setCameraMode(order[(order.indexOf(camMode) + 1) % order.length]);
  } else if (e.code === 'KeyM' && appPhase === 'racing') {
    setMode(mode === 'orbit' ? 'drive' : 'orbit');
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
    sound.unlock();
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
bindTouchBtn('touch-nos', 'nos');

function readGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = pads && pads[0];
  if (!gp) return null;
  const steer = Math.abs(gp.axes[0]) > 0.08 ? -gp.axes[0] : 0;
  const gas = gp.buttons[7] ? gp.buttons[7].value : 0;
  const brake = gp.buttons[6] ? gp.buttons[6].value : 0;
  const nos = Boolean(gp.buttons[0]?.pressed || gp.buttons[2]?.pressed || gp.buttons[5]?.pressed);
  return { steer, gas, brake, handbrake: Boolean(gp.buttons[1]?.pressed), nos };
}

// =============================================================================
// 5. Phase Transitions (Menu / Countdown / Race / Pause / Finish / Orbit)
// =============================================================================
let countdownTimer = null;

function clearCountdown() {
  if (countdownTimer) {
    clearTimeout(countdownTimer);
    countdownTimer = null;
  }
  countdownEl.classList.add('hidden');
  cdLights.forEach((l) => l.classList.remove('red', 'green'));
}

function getFinishProgress() {
  if (gameConfig.raceMode === 'sprint') return SPRINT_DISTANCE;
  if (gameConfig.raceMode === 'race1') return track.totalMeters;
  return 0; // free drive never finishes
}

function placePlayerAtStart() {
  const s = track.samples[0];
  state.x = s.x;
  state.y = s.y;
  state.smoothY = s.y;
  state.smoothPitch = -Math.asin(Math.max(-0.35, Math.min(0.35, s.ty)));
  state.smoothRoll = s.banking * 0.7;
  state.z = s.z;
  state.yaw = Math.atan2(s.tx, s.tz);
  state.speed = 0;
  state.steer = 0;
  state.sampleIdx = 0;
  state.lapTime = 0;
  state.raceClock = 0;
  state.lap = 1;
  state.lastTrackDist = 0;
  state.totalProgress = 0;
  state.lastSector = 0;
  state.biome = s.biome;
  state.braking = false;
  state.onGrass = false;
  state.nos = 100;
  state.nosActive = false;
  state.nosAmount = 0;
  state.drafting = false;
  state.topSpeedKmh = 0;
  state.finished = false;
  state.finishTime = 0;

  if (playerCar) {
    playerCar.root.position.set(state.x, state.smoothY + 0.04, state.z);
    playerCar.root.rotation.order = 'YXZ';
    playerCar.root.rotation.set(state.smoothPitch, state.yaw, state.smoothRoll);
    playerCar.setState(0, state.wheelSpin, false, 0, false, 0);
  }
}

function applyWeather(weather) {
  gameConfig.weather = weather;
  const rainOn = weather === 'rain';
  particles.setRain(rainOn);
  btnRain.classList.toggle('active', rainOn);
  document.querySelectorAll('#weather-pills .pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.weather === weather);
  });
}

function showMainMenu() {
  clearCountdown();
  appPhase = 'menu';
  mode = 'drive';
  orbit.enabled = false;
  worldBundle.haloLine.visible = false;
  scene.fog = driveFog;
  camera.near = 0.8;
  camera.updateProjectionMatrix();

  menuOverlay.classList.remove('hidden');
  hudEl.classList.add('hidden');
  pauseModal.classList.add('hidden');
  finishModal.classList.add('hidden');
  touchControlsEl.classList.add('hidden');
  draftPill.classList.remove('show');
  aiTagNodes.forEach((n) => (n.style.display = 'none'));

  setupGridModels();
  updateMenuCarUI();
}

function openOrbitPreview() {
  clearCountdown();
  appPhase = 'orbit_preview';
  menuOverlay.classList.add('hidden');
  pauseModal.classList.add('hidden');
  finishModal.classList.add('hidden');
  hudEl.classList.remove('hidden');
  touchControlsEl.classList.add('hidden');
  setMode('orbit');
}

function startRace() {
  sound.unlock();
  clearCountdown();
  menuOverlay.classList.add('hidden');
  pauseModal.classList.add('hidden');
  finishModal.classList.add('hidden');
  hudEl.classList.remove('hidden');
  touchControlsEl.classList.remove('hidden');

  mode = 'drive';
  camMode = 'chase';
  btnOrbit.classList.remove('active');
  btnChase.classList.add('active');
  btnHood.classList.remove('active');
  btnHeli.classList.remove('active');
  orbit.enabled = false;
  worldBundle.haloLine.visible = false;
  scene.fog = driveFog;
  camera.near = 0.8;
  camera.updateProjectionMatrix();

  setupGridModels();
  aiCtrl.setVisible(gameConfig.raceMode !== 'free');
  snapCameraBehindCar();

  const meta = getCarMeta(gameConfig.carId);
  hudMeta.textContent =
    gameConfig.raceMode === 'sprint' ? 'Sprint Sektor 1 • 6 km vs 4 AI' :
    gameConfig.raceMode === 'race1' ? `1 Lap • ${track.totalKm.toFixed(1)} km vs 4 AI` :
    `Free Drive • ${track.totalKm.toFixed(1)} km`;
  hudPosBadge.classList.toggle('hidden', gameConfig.raceMode === 'free');
  hudStandings.classList.toggle('hidden', gameConfig.raceMode === 'free');
  hudCarName.textContent = meta.name;
  standingsTick = 5; // refresh standings chip immediately on frame 1 of race!

  if (gameConfig.raceMode === 'free') {
    appPhase = 'racing';
    showToast('Free Drive — Tekan SHIFT untuk NOS Turbo!');
    return;
  }

  // Animated 3-2-1-GO countdown
  appPhase = 'countdown';
  countdownEl.classList.remove('hidden');
  let step = 3;

  const tickCountdown = () => {
    if (appPhase !== 'countdown') return;
    if (step > 0) {
      countdownText.textContent = String(step);
      countdownText.classList.remove('go');
      cdLights.forEach((l, i) => {
        l.classList.toggle('red', i < 4 - step);
        l.classList.remove('green');
      });
      sound.playCountdown(step);
      step -= 1;
      countdownTimer = setTimeout(tickCountdown, 850);
    } else {
      countdownText.textContent = 'GO!';
      countdownText.classList.add('go');
      cdLights.forEach((l) => {
        l.classList.remove('red');
        l.classList.add('green');
      });
      sound.playCountdown('GO');
      appPhase = 'racing';
      showToast('GAS! Tahan SHIFT untuk NOS Turbo!');
      countdownTimer = setTimeout(() => {
        countdownEl.classList.add('hidden');
      }, 750);
    }
  };
  tickCountdown();
}

function pauseGame() {
  if (appPhase === 'menu' || appPhase === 'finished') return;
  clearCountdown();
  appPhase = 'paused';
  pauseModal.classList.remove('hidden');
  draftPill.classList.remove('show');
}

function resumeGame() {
  if (appPhase !== 'paused') return;
  pauseModal.classList.add('hidden');
  appPhase = 'racing';
}

function finishRace() {
  if (state.finished) return;
  state.finished = true;
  state.finishTime = state.raceClock;
  appPhase = 'finished';

  const meta = getCarMeta(gameConfig.carId);
  const standings = aiCtrl.getStandings(meta, state.totalProgress, true, state.finishTime);
  const myRank = standings.findIndex((s) => s.isPlayer) + 1;

  document.getElementById('finish-kicker').textContent =
    gameConfig.raceMode === 'sprint' ? 'SPRINT 6 KM SELESAI' : 'BALAP 1 LAP SELESAI';
  document.getElementById('finish-title').textContent =
    myRank === 1 ? 'JUARA! POSISI 1' : `POSISI ${myRank} / 5`;
  document.getElementById('finish-time').textContent = fmtTimeMs(state.finishTime);
  document.getElementById('finish-topspeed').textContent = `${Math.round(state.topSpeedKmh)} km/j`;
  document.getElementById('finish-diff').textContent = (DIFFICULTY_CFG[gameConfig.difficulty] || DIFFICULTY_CFG.pro).label;

  const tableEl = document.getElementById('finish-table');
  tableEl.innerHTML = '';
  standings.forEach((row, idx) => {
    const gap = row.finished
      ? (idx === 0 ? fmtTimeMs(row.finishTime) : `+${(row.finishTime - standings[0].finishTime).toFixed(1)} dtk`)
      : `${Math.max(0, (getFinishProgress() - row.progress) / 1000).toFixed(2)} km`;
    const div = document.createElement('div');
    div.className = `ft-row${row.isPlayer ? ' me' : ''}`;
    div.innerHTML = `<span>#${idx + 1}</span><span class="ft-name"><span class="st-dot" style="background:${row.accent}"></span>${row.name}${row.isPlayer ? ' (Kamu)' : ''}</span><span>${gap}</span>`;
    tableEl.appendChild(div);
  });

  finishModal.classList.remove('hidden');
  touchControlsEl.classList.add('hidden');
  sound.playFinish(myRank === 1);
}

function setMode(next) {
  mode = next === 'orbit' ? 'orbit' : 'drive';
  btnOrbit.classList.toggle('active', mode === 'orbit');
  orbit.enabled = mode === 'orbit';
  worldBundle.haloLine.visible = mode === 'orbit';

  if (mode === 'orbit') {
    scene.fog = null;
    camera.near = 60;
    camera.updateProjectionMatrix();
    const cx = (track.bounds.minX + track.bounds.maxX) * 0.5;
    const cz = (track.bounds.minZ + track.bounds.maxZ) * 0.5;
    orbit.target.set(cx, 120, cz + 200);
    camera.position.set(cx - 800, 6800, cz + 7200);
    orbit.update();
    aiTagNodes.forEach((n) => (n.style.display = 'none'));
    showToast('Orbit 3D — Gunung (Timur), Hutan (Tengah), Pantai (Barat)');
  } else {
    scene.fog = driveFog;
    camera.near = 0.8;
    camera.updateProjectionMatrix();
    showToast('Drive Mode — WASD / Panah • SHIFT NOS');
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
  state.speed = 0;
  state.sampleIdx = safe;
  state.lastTrackDist = s.dist;
  state.totalProgress = s.dist;
  state.lastSector = s.sector;
  snapCameraBehindCar();
  showToast(`${track.sectors[s.sector].code} • ${track.sectors[s.sector].name}`);
}

// Wire Menu Buttons
document.querySelectorAll('#mode-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    gameConfig.raceMode = p.dataset.mode;
    document.querySelectorAll('#mode-pills .pill').forEach((x) => x.classList.toggle('active', x === p));
    updateMenuCarUI();
  });
});

document.querySelectorAll('#diff-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    gameConfig.difficulty = p.dataset.diff;
    document.querySelectorAll('#diff-pills .pill').forEach((x) => x.classList.toggle('active', x === p));
  });
});

document.querySelectorAll('#weather-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    applyWeather(p.dataset.weather);
  });
});

btnStartRace.addEventListener('click', startRace);
document.getElementById('menu-controls-btn').addEventListener('click', () => controlsModal.classList.remove('hidden'));
document.getElementById('controls-close').addEventListener('click', () => controlsModal.classList.add('hidden'));
document.getElementById('menu-orbit-btn').addEventListener('click', openOrbitPreview);

// HUD Buttons
btnOrbit.addEventListener('click', () => setMode(mode === 'orbit' ? 'drive' : 'orbit'));
btnChase.addEventListener('click', () => setCameraMode('chase'));
btnHood.addEventListener('click', () => setCameraMode('hood'));
btnHeli.addEventListener('click', () => setCameraMode('heli'));
btnAudio.addEventListener('click', () => {
  sound.unlock();
  const next = !sound.isMuted();
  sound.setMuted(next);
  btnAudio.classList.toggle('active', !next);
  btnAudio.textContent = next ? 'Bisu' : 'Suara';
});
btnAudio.classList.add('active');

btnRain.addEventListener('click', () => {
  applyWeather(particles.isRain() ? 'clear' : 'rain');
  showToast(particles.isRain() ? 'Cuaca: Hujan & semprotan air aktif' : 'Cuaca: Golden Hour cerah');
});
btnReset.addEventListener('click', () => {
  if (appPhase === 'racing' || appPhase === 'finished') startRace();
});
btnPause.addEventListener('click', pauseGame);

// Pause & Finish buttons
document.getElementById('pause-resume').addEventListener('click', resumeGame);
document.getElementById('pause-restart').addEventListener('click', startRace);
document.getElementById('pause-orbit').addEventListener('click', openOrbitPreview);
document.getElementById('pause-menu').addEventListener('click', showMainMenu);
document.getElementById('finish-retry').addEventListener('click', startRace);
document.getElementById('finish-menu').addEventListener('click', showMainMenu);

// Click minimap to teleport (Free Drive / Orbit)
minimapCanvas.addEventListener('click', (e) => {
  if (gameConfig.raceMode !== 'free' && mode !== 'orbit') return;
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
// 6. Camera Helpers
// =============================================================================
const smoothCamPos = new THREE.Vector3();
const smoothLookAt = new THREE.Vector3();
let menuOrbitAngle = 0.62;

function snapCameraBehindCar() {
  const fwdX = Math.sin(state.yaw);
  const fwdZ = Math.cos(state.yaw);
  smoothCamPos.set(state.x - fwdX * 10.6, state.y + 4.1, state.z - fwdZ * 10.6);
  smoothLookAt.set(state.x + fwdX * 18, state.y + 1.5, state.z + fwdZ * 18);
  if (mode !== 'orbit') {
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  }
}

// =============================================================================
// 7. Driving Physics + NOS Turbo + Autopilot
// =============================================================================
function stepDrive(dt) {
  const meta = getCarMeta(gameConfig.carId);
  const gp = readGamepad();
  const throttle = Math.max(input.gas ? 1 : 0, gp ? gp.gas : 0);
  const brake = Math.max(input.brake ? 1 : 0, gp ? gp.brake : 0);
  const handbrake = input.handbrake || (gp ? gp.handbrake : false);
  const nosWant = input.nos || (gp ? gp.nos : false);
  const steerInput = gp && Math.abs(gp.steer) > 0.08
    ? gp.steer
    : ((input.left ? 1 : 0) - (input.right ? 1 : 0));

  state.braking = brake > 0.1 || handbrake;

  // Slipstream drafting behind AI cars recharges NOS fast!
  state.drafting = gameConfig.raceMode !== 'free' && state.speed > 28 && aiCtrl.isDrafting(state);

  // NOS / Turbo activation & recharge
  if (nosWant && state.nos > 1.5 && brake < 0.2) {
    state.nosActive = true;
    state.nos = Math.max(0, state.nos - (26 / meta.nosMul) * dt);
  } else {
    state.nosActive = false;
    const baseRegen = 4.2 + (Math.abs(state.speed) > 25 ? 2.0 : 0);
    const driftRegen = (handbrake || (Math.abs(state.steer) > 0.28 && Math.abs(state.speed) > 25)) ? 10.5 : 0;
    const draftRegen = state.drafting ? 12.0 : 0;
    state.nos = Math.min(100, state.nos + (baseRegen + driftRegen + draftRegen) * meta.nosMul * dt);
  }

  const baseMaxMs = meta.maxSpeedKmh / 3.6;
  const maxMs = state.nosActive ? (meta.nosSpeedKmh / 3.6) : baseMaxMs;
  const effectiveThrottle = state.nosActive ? Math.max(1, throttle) : throttle;

  // Smooth steering scaled by car handling
  const targetSteer = steerInput * Math.max(0.32, 1.0 - (Math.abs(state.speed) / (meta.nosSpeedKmh / 3.6)) * 0.62);
  state.steer += (targetSteer - state.steer) * Math.min(1, dt * 10 * meta.gripMul);

  // Longitudinal dynamics (up to 350–360 km/h normal, 440–452 km/h on NOS!)
  const sr = Math.abs(state.speed) / maxMs;
  const baseAccel = (state.nosActive ? 29.5 : 16.0) * meta.accelMul;
  const accel = baseAccel * Math.max(0.32, 1 - 0.62 * sr * sr);
  if (effectiveThrottle > 0) {
    state.speed += accel * effectiveThrottle * dt;
  } else {
    const drag = 0.28 + sr * sr * 4.5;
    state.speed -= Math.sign(state.speed) * Math.min(Math.abs(state.speed), drag * dt);
  }

  // Softly decay speed above normal max once NOS is released
  if (!state.nosActive && state.speed > baseMaxMs) {
    state.speed -= Math.min(state.speed - baseMaxMs, 11.5 * dt);
  }

  if (brake > 0) {
    if (state.speed > 1.0) state.speed -= 29.0 * brake * dt;
    else state.speed -= 12.0 * brake * dt;
  }
  if (handbrake) state.speed *= Math.max(0, 1 - 2.6 * dt);
  if (state.onGrass && !state.nosActive) state.speed *= Math.max(0, 1 - 0.85 * dt);

  state.speed = Math.max(-22, Math.min(meta.nosSpeedKmh / 3.6, state.speed));
  state.topSpeedKmh = Math.max(state.topSpeedKmh, Math.abs(state.speed) * 3.6);

  // Steering turn rate
  const speedFactor = Math.min(1, Math.abs(state.speed) / 14);
  const turnSign = state.speed >= -0.2 ? 1 : -1;
  const turnRate = state.steer * 1.65 * meta.gripMul * speedFactor * turnSign * (handbrake ? 1.35 : 1.0);
  state.yaw += turnRate * dt;

  state.x += Math.sin(state.yaw) * state.speed * dt;
  state.z += Math.cos(state.yaw) * state.speed * dt;

  const near = track.findNearest(state.x, state.z, state.sampleIdx);
  state.sampleIdx = near.index;
  state.y = near.py;
  state.onGrass = near.absDist > ROAD_WIDTH * 0.5 + 0.8;

  const maxLat = BARRIER_OFFSET - 1.5;
  state.sparkCooldown = Math.max(0, state.sparkCooldown - dt);
  if (near.absDist > maxLat) {
    const sign = near.lateral >= 0 ? 1 : -1;
    state.x = near.px + near.rx * maxLat * sign;
    state.z = near.pz + near.rz * maxLat * sign;

    const wallYaw = Math.atan2(near.tx, near.tz);
    const diff = Math.atan2(Math.sin(wallYaw - state.yaw), Math.cos(wallYaw - state.yaw));
    const grazeFactor = Math.abs(Math.sin(diff));
    state.yaw += diff * Math.min(1, dt * 11.0);
    state.speed *= Math.max(0.75, 1.0 - (0.35 + grazeFactor * 2.2) * dt);

    if (Math.abs(state.speed) > 10 && state.sparkCooldown <= 0) {
      particles.emitSparks(state.x + near.rx * 1.1 * sign, state.y, state.z + near.rz * 1.1 * sign, -near.rx * sign, -near.rz * sign, 10);
      sound.playImpact(Math.min(1, Math.abs(state.speed) / 80));
      state.sparkCooldown = 0.14;
    }
  }
  state.biome = near.biome || track.sectors[near.sector].biome;

  // Progress / lap / sector detection
  if (state.lastTrackDist > track.totalMeters * 0.85 && near.trackDist < track.totalMeters * 0.15) {
    state.lap += 1;
    state.lapTime = 0;
    if (gameConfig.raceMode !== 'race1') {
      showToast(`Lap ${state.lap - 1} selesai!`);
    }
  } else if (near.sector !== state.lastSector) {
    showToast(`${track.sectors[near.sector].code} • ${track.sectors[near.sector].name}`);
  }
  state.lastTrackDist = near.trackDist;
  state.totalProgress = (state.lap - 1) * track.totalMeters + near.trackDist;
  state.lastSector = near.sector;

  state.raceClock += dt;
  if (Math.abs(state.speed) > 0.5 || state.lapTime > 0) state.lapTime += dt;

  const finishProg = getFinishProgress();
  if (finishProg > 0 && state.totalProgress >= finishProg && !state.finished) {
    finishRace();
  }

  return { near, throttle: effectiveThrottle > 0, slip: Math.abs(state.steer) * (Math.abs(state.speed) / 50) + (handbrake ? 0.8 : 0) };
}

// =============================================================================
// 8. Minimap & Floating AI Tags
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

  // AI opponent dots on minimap
  if (gameConfig.raceMode !== 'free') {
    for (const r of aiCtrl.racers) {
      ctx.beginPath();
      ctx.arc(ox + r.x * s, oz + r.z * s, 3.3, 0, Math.PI * 2);
      ctx.fillStyle = r.accent;
      ctx.fill();
      ctx.strokeStyle = '#080d17';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Player arrow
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

const projVec = new THREE.Vector3();
function updateAiLabels() {
  if (mode === 'orbit' || appPhase === 'menu' || gameConfig.raceMode === 'free') {
    aiTagNodes.forEach((n) => (n.style.display = 'none'));
    return;
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const r of aiCtrl.racers) {
    const tag = aiTagNodes.get(r.id);
    if (!tag) continue;
    const dist = Math.hypot(r.x - state.x, r.z - state.z);
    if (dist > 165 || dist < 3.5) {
      tag.style.display = 'none';
      continue;
    }
    projVec.set(r.x, r.smoothY + 2.85, r.z).project(camera);
    if (projVec.z > 1 || projVec.z < -1) {
      tag.style.display = 'none';
      continue;
    }
    const sx = (projVec.x * 0.5 + 0.5) * w;
    const sy = (-projVec.y * 0.5 + 0.5) * h;
    if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) {
      tag.style.display = 'none';
      continue;
    }
    tag.style.display = 'flex';
    tag.style.left = `${sx.toFixed(1)}px`;
    tag.style.top = `${sy.toFixed(1)}px`;
  }
}

// =============================================================================
// 9. Main Render Loop
// =============================================================================
let lastTs = performance.now();
let physAccum = 0;
const FIXED_DT = 1 / 120;
let lastNear = track.findNearest(state.x, state.z, 0);
let standingsTick = 0;
const carTargetPos = new THREE.Vector3();
const carLookTarget = new THREE.Vector3();

function updateHUD(near) {
  const kmh = Math.round(Math.abs(state.speed) * 3.6);
  hudSpeed.textContent = kmh;
  hudGear.textContent = speedToGear(kmh);
  hudSpeedFill.style.width = `${Math.min(100, (kmh / 450) * 100).toFixed(1)}%`;

  hudNosPct.textContent = `${Math.round(state.nos)}%`;
  hudNosFill.style.width = `${Math.max(0, Math.min(100, state.nos)).toFixed(1)}%`;
  telemetryPanel.classList.toggle('nos-firing', state.nosActive);
  draftPill.classList.toggle('show', state.drafting && appPhase === 'racing');

  hudTime.textContent = fmtTime(gameConfig.raceMode === 'free' ? state.lapTime : state.raceClock);
  if (gameConfig.raceMode === 'sprint') {
    const pct = Math.min(100, (state.totalProgress / SPRINT_DISTANCE) * 100);
    hudDist.textContent = `${(state.totalProgress / 1000).toFixed(1)}/6 km`;
    hudLap.textContent = `${Math.round(pct)}%`;
  } else if (gameConfig.raceMode === 'race1') {
    hudDist.textContent = `${(near.trackDist / 1000).toFixed(1)} km`;
    hudLap.textContent = `${Math.min(1, state.lap)}/1`;
  } else {
    hudDist.textContent = `${(near.trackDist / 1000).toFixed(1)} km`;
    hudLap.textContent = String(state.lap);
  }

  const sec = track.sectors[near.sector];
  hudSector.textContent = `${sec.code} • ${BIOME_LABELS[near.biome || sec.biome] || ''}`;
  hudSector.style.color = sec.color;
  const gVal = Math.round(near.gradePct || 0);
  const gStr = Math.abs(gVal) >= 1 ? ` ${gVal > 0 ? '▲' : '▼'}${Math.abs(gVal)}%` : '';
  hudElev.textContent = `${Math.round(state.y)} m${gStr}`;

  standingsTick += 1;
  if (standingsTick % 6 === 0 && gameConfig.raceMode !== 'free') {
    const standings = aiCtrl.getStandings(getCarMeta(gameConfig.carId), state.totalProgress, state.finished, state.finishTime);
    const myPos = standings.findIndex((s) => s.isPlayer) + 1;
    hudPos.textContent = String(myPos);
    hudStandings.innerHTML = standings
      .slice(0, 5)
      .map((s, i) => `<span class="st-item${s.isPlayer ? ' me' : ''}"><span class="st-dot" style="background:${s.accent}"></span>${i + 1}.${s.name.split('-')[0]}</span>`)
      .join('');
  }
}

function animate(now) {
  const frameDt = Math.min(0.05, Math.max(0, (now - lastTs) / 1000));
  const elapsed = now * 0.001;
  lastTs = now;

  let near = lastNear;
  let throttleOn = false;
  let slipVal = 0;

  if (appPhase === 'racing' && mode === 'drive') {
    physAccum += frameDt;
    let steps = 0;
    while (physAccum >= FIXED_DT && steps < 8) {
      const res = stepDrive(FIXED_DT);
      near = res.near;
      throttleOn = res.throttle;
      slipVal = res.slip;
      if (gameConfig.raceMode !== 'free') {
        aiCtrl.step(FIXED_DT, {
          raceActive: true,
          raceClock: state.raceClock,
          difficulty: gameConfig.difficulty,
          playerState: state,
          playerTotalProgress: state.totalProgress,
          finishProgress: getFinishProgress(),
          time: elapsed,
          onCollision: (cx, cy, cz, nx, nz, str) => {
            particles.emitSparks(cx, cy, cz, nx, nz, 12);
            sound.playImpact(str);
          },
        });
      }
      physAccum -= FIXED_DT;
      steps++;
    }
    lastNear = near;
  } else if (appPhase === 'countdown') {
    aiCtrl.step(frameDt, {
      raceActive: false,
      raceClock: 0,
      difficulty: gameConfig.difficulty,
      playerState: state,
      playerTotalProgress: 0,
      finishProgress: getFinishProgress(),
      time: elapsed,
    });
  } else if (mode === 'orbit' || appPhase === 'orbit_preview') {
    near = track.findNearest(state.x, state.z, state.sampleIdx);
    lastNear = near;
    orbit.update();
  }

  // Smooth NOS intensity blend for shader, bloom & FOV
  state.nosAmount += ((state.nosActive ? 1 : 0) - state.nosAmount) * (1 - Math.exp(-9 * frameDt));

  // Glue car cleanly to exact continuous road segment (zero stair-step lag or bounce!)
  const speedNorm = Math.min(1, Math.abs(state.speed) / MAX_SPEED_MS);
  const targetPitch = -Math.asin(Math.max(-0.35, Math.min(0.35, near.ty || 0)));
  const targetRoll = (near.banking || 0) * 0.7;
  const suspDamp = 1 - Math.exp(-14 * frameDt);
  state.smoothY = state.y; // exact surface match now that segment projection is continuous!
  state.smoothPitch += (targetPitch - state.smoothPitch) * suspDamp;
  state.smoothRoll += (targetRoll - state.smoothRoll) * suspDamp;

  if (playerCar) {
    state.wheelSpin += (state.speed * frameDt) / (playerCar.tireRadius || 0.36);
    playerCar.root.position.set(state.x, state.smoothY + 0.04, state.z);
    playerCar.root.rotation.order = 'YXZ';
    playerCar.root.rotation.set(state.smoothPitch, state.yaw, state.smoothRoll);
    playerCar.setState(state.steer * 0.55, state.wheelSpin, state.braking, speedNorm, state.nosActive, elapsed);
  }

  // Update world & particles
  worldBundle.update(frameDt, mode === 'orbit' ? null : state);
  particles.update(frameDt, state, camera);

  // Update synthesized audio
  sound.update({
    active: appPhase === 'racing' && mode === 'drive',
    speedKmh: Math.abs(state.speed) * 3.6,
    nosActive: state.nosActive,
    slip: slipVal,
    throttle: throttleOn,
  });

  // Camera logic
  if (appPhase === 'menu') {
    menuOrbitAngle += frameDt * 0.22;
    const radius = 10.6;
    const angle = menuOrbitAngle + 0.45;
    const gx = state.x + Math.sin(state.yaw + angle) * radius;
    const gz = state.z + Math.cos(state.yaw + angle) * radius;
    const targetX = state.x + Math.sin(state.yaw) * 0.6;
    const targetZ = state.z + Math.cos(state.yaw) * 0.6;
    camera.position.set(gx, state.smoothY + 2.85 + Math.sin(elapsed * 0.4) * 0.14, gz);
    camera.fov = THREE.MathUtils.lerp(camera.fov, 44, 0.08);
    camera.updateProjectionMatrix();
    camera.lookAt(targetX, state.smoothY - 0.45, targetZ);
    if (playerCar && playerCar.beams) playerCar.beams.forEach((b) => (b.visible = false));
  } else if (mode !== 'orbit' && appPhase !== 'orbit_preview') {
    if (playerCar && playerCar.beams) playerCar.beams.forEach((b) => (b.visible = true));
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    const shake = state.nosAmount * 0.08;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    if (camMode === 'chase') {
      const isPortrait = window.innerHeight > window.innerWidth;
      const dist = (isPortrait ? 13.0 : 10.2) + speedNorm * 2.2 + state.nosAmount * 1.4;
      const pitchSlope = Math.sin(-state.smoothPitch);
      const camH = (isPortrait ? 5.0 : 4.0) + speedNorm * 0.35 - pitchSlope * 5.2;
      carTargetPos.set(state.x - fwdX * dist + sx, state.smoothY + camH + sy, state.z - fwdZ * dist);
      carLookTarget.set(state.x + fwdX * 18, state.smoothY + (isPortrait ? 1.0 : 1.5) + pitchSlope * 14, state.z + fwdZ * 18);
      camera.fov = THREE.MathUtils.lerp(
        camera.fov,
        (isPortrait ? 66 : 60) + speedNorm * 13 + state.nosAmount * 12,
        1 - Math.exp(-7 * frameDt)
      );
    } else if (camMode === 'hood') {
      const pitchSlope = Math.sin(-state.smoothPitch);
      carTargetPos.set(state.x + fwdX * 0.65, state.smoothY + 1.56, state.z + fwdZ * 0.65);
      carLookTarget.set(state.x + fwdX * 42, state.smoothY + 1.35 + pitchSlope * 32, state.z + fwdZ * 42);
      camera.fov = THREE.MathUtils.lerp(
        camera.fov,
        68 + speedNorm * 12 + state.nosAmount * 10,
        1 - Math.exp(-7 * frameDt)
      );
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

  if (appPhase !== 'menu') {
    updateHUD(near);
    drawMinimap();
    updateAiLabels();
  }

  if (postfx && mode !== 'orbit' && appPhase !== 'orbit_preview') {
    postfx.setSpeedNorm(speedNorm);
    postfx.setNosAmount(state.nosAmount);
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

// Debug / QA Hook
window.__CIRCUIT__ = {
  getStats: () => ({
    appPhase,
    carsLoaded,
    carId: gameConfig.carId,
    raceMode: gameConfig.raceMode,
    difficulty: gameConfig.difficulty,
    aiCount: aiCtrl.racers.length,
    nosPct: Math.round(state.nos),
    nosActive: state.nosActive,
    speedKmh: Math.round(Math.abs(state.speed) * 3.6),
    carY: Number(state.smoothY.toFixed(3)),
    camY: Number(camera.position.y.toFixed(3)),
    pitch: Number(state.smoothPitch.toFixed(4)),
    segIdx: lastNear.index,
    segT: Number((lastNear.t || 0).toFixed(3)),
    sector: track.sectors[state.lastSector].code,
    totalKm: Number(track.totalKm.toFixed(2)),
    mode,
    camMode,
    worldCounts: {
      trees: worldBundle.treeCount,
      spruce: worldBundle.spruceCount,
      snowSpruce: worldBundle.snowSpruceCount,
      oaks: worldBundle.oakCount,
      grass: worldBundle.grassCount,
      palms: worldBundle.palmCount,
      rocks: worldBundle.rockCount,
      grandstands: worldBundle.grandstandCount,
    },
  }),
  selectPlayerCar,
  startRace,
  showMainMenu,
  openOrbitPreview,
  setMode,
  setCameraMode,
  teleportToSample,
  skipCountdownAndBoost: () => {
    clearCountdown();
    appPhase = 'racing';
    input.gas = true;
    input.nos = true;
    state.speed = 82;
  },
  stopInputs: () => {
    input.gas = false;
    input.nos = false;
    input.brake = false;
  },
  setRain: (enabled) => applyWeather(enabled ? 'rain' : 'clear'),
};

buildCarSelectionUI();
placePlayerAtStart();
preloadAllCars();
requestAnimationFrame(animate);
