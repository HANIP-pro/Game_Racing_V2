// =============================================================================
// Apexia Grand Endurance 3D — Full Racing Game Entry Point
// - Extensible cars & maps via ./assets/catalog.json (auto-populates menu!)
// - 4 Time of Day modes: Pagi / Siang / Sore / Malam (with stars & moon!)
// - 4 Weather modes: Cerah / Hujan / Salju / Kabut
// - Manual (Q/E + RPM rev-limit) & Otomatis (Matic) gear transmission
// - NOS / Turbo boost (Shift / N / Touch), 4 AI Opponents, Menu, Pause & Podium
// =============================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/controls/OrbitControls';
import {
  buildTrackData,
  BIOME_LABELS,
  ROAD_WIDTH,
  BARRIER_OFFSET,
  MAX_SPEED_MS,
} from './trackData.js?v=20';
import { buildCircuitWorld } from './sceneBuilder.js?v=21';
import { CARS, getCarMeta, loadCarCatalog, loadGlbCar } from './carCatalog.js?v=23';
import { MAPS, getMapMeta, loadMapCatalog } from './mapCatalog.js?v=21';
import { createAiController, DIFFICULTY_CFG } from './aiRacers.js';
import { createSoundEngine } from './audio.js?v=22';
import { createParticleSystem } from './particles.js?v=20';
import { createPostFX } from './postfx.js?v=20';
import { createMultiplayerManager, normalizeRoomCode } from './netMultiplayer.js?v=23';

const TIME_LABELS = { morning: 'Pagi', noon: 'Siang', sunset: 'Sore', night: 'Malam' };
const TIME_ORDER = ['morning', 'noon', 'sunset', 'night'];
const WEATHER_LABELS = { clear: 'Cerah', rain: 'Hujan', snow: 'Salju', fog: 'Kabut' };
const WEATHER_ORDER = ['clear', 'rain', 'snow', 'fog'];

// 7-speed gear table (km/h top per gear)
const GEAR_MAX_KMH = [0, 74, 122, 172, 224, 276, 326, 455];

// Load dynamic map catalog first if URL param specifies a custom map
const urlParams = new URLSearchParams(window.location.search);
const requestedMapId = urlParams.get('map') || localStorage.getItem('apexia_map') || 'apexia_endurance';
const initialMapMeta = getMapMeta(requestedMapId);
const track = buildTrackData(32, initialMapMeta);
const sound = createSoundEngine();
const aiCtrl = createAiController(track);

// Sprint target = end of Sector 1
const SPRINT_DISTANCE = track.samples[track.sectors[0].i1]?.dist || 6000;
const SPRINT_KM = Math.round(SPRINT_DISTANCE / 1000);
// Sync Sprint & 1-Lap button labels with true measured track lengths
const sprintPillBtn = document.querySelector('#mode-pills [data-mode="sprint"]');
if (sprintPillBtn) sprintPillBtn.textContent = `Sprint ${SPRINT_KM} km`;
const race1PillBtn = document.querySelector('#mode-pills [data-mode="race1"]');
if (race1PillBtn) race1PillBtn.textContent = `1 Lap (${track.totalKm.toFixed(1)} km)`;

// DOM refs
const viewport = document.getElementById('viewport');
const fallbackCanvas = document.getElementById('fallback-canvas');
const minimapWrap = document.getElementById('minimap-wrap');
const minimapCanvas = document.getElementById('minimap');
const minimapCtx = minimapCanvas.getContext('2d');
const btnMinimapMode = document.getElementById('btn-minimap-mode');
const btnMinimapShow = document.getElementById('btn-minimap-show');
const menuSetupDrawer = document.getElementById('menu-setup-drawer');
const btnMenuSettings = document.getElementById('btn-menu-settings');
const btnDrawerClose = document.getElementById('btn-drawer-close');
const btnDrawerDone = document.getElementById('btn-drawer-done');
const menuQuickSummary = document.getElementById('menu-quick-summary');
const aiLabelsEl = document.getElementById('ai-labels');
const loadingPill = document.getElementById('loading-pill');

const hudEl = document.getElementById('hud');
const wrongWayEl = document.getElementById('wrong-way');
const toastEl = document.getElementById('toast');
const draftPill = document.getElementById('draft-pill');
const touchControlsEl = document.getElementById('touch-controls');
const touchGearDown = document.getElementById('touch-gear-down');
const touchGearUp = document.getElementById('touch-gear-up');

const hudPosBadge = document.getElementById('hud-pos-badge');
const hudPos = document.getElementById('hud-pos');
const hudCarName = document.getElementById('hud-car-name');
const hudMeta = document.getElementById('hud-meta');
const hudStandings = document.getElementById('hud-standings');
const hudSector = document.getElementById('hud-sector');
const hudElev = document.getElementById('hud-elev');
const hudSpeed = document.getElementById('hud-speed');
const gaugeArc = document.getElementById('gauge-arc');
const gaugeNeedle = document.getElementById('gauge-needle');
const hudGear = document.getElementById('hud-gear');
const hudShiftHint = document.getElementById('hud-shift-hint');
const hudTransTag = document.getElementById('hud-trans-tag');
const hudSpeedFill = document.getElementById('hud-speed-fill');
const hudNosPct = document.getElementById('hud-nos-pct');
const hudNosFill = document.getElementById('hud-nos-fill');
const telemetryPanel = document.getElementById('telemetry-panel');
const hudTime = document.getElementById('hud-time');
const hudDist = document.getElementById('hud-dist');
const hudLap = document.getElementById('hud-lap');

const btnOrbit = document.getElementById('mode-orbit');
const btnChase = document.getElementById('cam-chase');
const btnCockpit = document.getElementById('cam-cockpit');
const btnHood = document.getElementById('cam-hood');
const btnHeli = document.getElementById('cam-heli');
const btnTime = document.getElementById('btn-time');
const btnWeather = document.getElementById('btn-weather');
const btnGearMode = document.getElementById('btn-gear-mode');
const btnAudio = document.getElementById('btn-audio');
const btnFullscreen = document.getElementById('btn-fullscreen');
const btnReset = document.getElementById('btn-reset');
const btnPause = document.getElementById('btn-pause');
const menuFullscreenBtn = document.getElementById('menu-fullscreen-btn');
const pauseFullscreenBtn = document.getElementById('pause-fullscreen');

// Menu / Modals / Countdown
const menuOverlay = document.getElementById('menu-overlay');
const menuCarGrid = document.getElementById('menu-car-grid');
const menuCarTag = document.getElementById('menu-car-tag');
const menuTrackInfo = document.getElementById('menu-track-info');
const mapPillsEl = document.getElementById('map-pills');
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
const mpModal = document.getElementById('mp-modal');
const mpNameInput = document.getElementById('mp-name');
const mpCodeInput = document.getElementById('mp-code-input');
const mpSetupView = document.getElementById('mp-setup-view');
const mpLobbyView = document.getElementById('mp-lobby-view');
const mpRoomCodeEl = document.getElementById('mp-room-code');
const mpFillAiWrap = document.getElementById('mp-fill-ai-wrap');
const mpFillAiChk = document.getElementById('mp-fill-ai');
const mpHostSettingsGrid = document.getElementById('mp-host-settings-grid');
const mpGuestSummary = document.getElementById('mp-guest-summary');
const mpSettingsNote = document.getElementById('mp-settings-note');
const mpMapSelect = document.getElementById('mp-map-select');
const mpModeSelect = document.getElementById('mp-mode-select');
const mpTransSelect = document.getElementById('mp-trans-select');
const mpDiffSelect = document.getElementById('mp-diff-select');
const mpTimeSelect = document.getElementById('mp-time-select');
const mpWeatherSelect = document.getElementById('mp-weather-select');
const mpPlayersList = document.getElementById('mp-players-list');
const mpStartBtn = document.getElementById('mp-start-btn');
const mpStatusEl = document.getElementById('mp-status');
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

function autoSpeedToGear(kmh) {
  for (let g = 1; g <= 7; g++) {
    if (kmh < GEAR_MAX_KMH[g]) return g;
  }
  return 7;
}

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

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
    antialias: localStorage.getItem('apexia_gfx') === 'low', // EffectComposer handles offscreen AA on med/high
    powerPreference: 'high-performance',
  });
} catch {
  startFallback2D();
  throw new Error('WebGL unavailable, switched to 2D fallback.');
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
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
// 3. Game Config, Phases & Car/Map Pool (Driven by assets/catalog.json!)
// =============================================================================
const savedOr = (k, allowed, fallback) => {
  const v = localStorage.getItem(k);
  return allowed.includes(v) ? v : fallback;
};

const gameConfig = {
  mapId: requestedMapId,
  carId: localStorage.getItem('apexia_car') || 'valkyrie_x',
  raceMode: savedOr('apexia_mode', ['sprint', 'race1', 'free'], 'sprint'),
  transmission: savedOr('apexia_trans', ['auto', 'manual'], 'auto'),
  difficulty: savedOr('apexia_diff', ['easy', 'pro', 'extreme'], 'pro'),
  timeOfDay: savedOr('apexia_time', TIME_ORDER, 'sunset'),
  timeMode: savedOr('apexia_time_mode', ['manual', 'dynamic'], 'manual'),
  weather: savedOr('apexia_weather', WEATHER_ORDER, 'clear'),
  weatherMode: savedOr('apexia_weather_mode', ['manual', 'dynamic'], 'manual'),
  graphics: savedOr('apexia_gfx', ['low', 'med', 'high'], 'med'),
};

function saveSettings() {
  localStorage.setItem('apexia_car', gameConfig.carId);
  localStorage.setItem('apexia_mode', gameConfig.raceMode);
  localStorage.setItem('apexia_trans', gameConfig.transmission);
  localStorage.setItem('apexia_diff', gameConfig.difficulty);
  localStorage.setItem('apexia_time', gameConfig.timeOfDay);
  localStorage.setItem('apexia_time_mode', gameConfig.timeMode);
  localStorage.setItem('apexia_weather', gameConfig.weather);
  localStorage.setItem('apexia_weather_mode', gameConfig.weatherMode);
  localStorage.setItem('apexia_gfx', gameConfig.graphics);
}

function resolveRegionWeather(near) {
  if (!near) return 'clear';
  const idx = near.index || 0;
  const biome = near.biome || track.sectors[near.sector]?.biome || 'coast';
  // Start area approaching forest -> Clear
  if (idx < 64) return 'clear';
  // Mountain region -> Snow
  if (biome === 'mountain') return 'snow';
  // Swamp -> Atmospheric Mist/Fog
  if (biome === 'swamp') return 'fog';
  // River valley -> Rain
  if (biome === 'river') return 'rain';
  // Beach / Coast & Hills -> Clear
  if (biome === 'coast' || biome === 'hill') return 'clear';
  // Forest entry -> Fog, deeper forest -> Rain
  const s1Entry = idx >= 64 && idx < 155;
  const s3Start = track.sectors[2]?.i0 || 704;
  const s3Entry = idx >= s3Start && idx < s3Start + 92;
  if (s1Entry || s3Entry) return 'fog';
  return 'rain';
}

let usePostFX = true;
let minimapTick = 0;
let lastFov = 60;

function applyGraphics(preset) {
  const g = ['low', 'med', 'high'].includes(preset) ? preset : 'med';
  gameConfig.graphics = g;
  localStorage.setItem('apexia_gfx', g);

  const dpr = window.devicePixelRatio || 1;
  if (g === 'low') {
    renderer.setPixelRatio(1.0);
    renderer.shadowMap.enabled = false;
    usePostFX = false;
  } else if (g === 'med') {
    renderer.setPixelRatio(Math.min(dpr, 1.5));
    renderer.shadowMap.enabled = true;
    worldBundle.sun.shadow.mapSize.set(1024, 1024);
    if (worldBundle.sun.shadow.map) { worldBundle.sun.shadow.map.dispose(); worldBundle.sun.shadow.map = null; }
    usePostFX = true;
  } else {
    renderer.setPixelRatio(Math.min(dpr, 2.0));
    renderer.shadowMap.enabled = true;
    worldBundle.sun.shadow.mapSize.set(2048, 2048);
    if (worldBundle.sun.shadow.map) { worldBundle.sun.shadow.map.dispose(); worldBundle.sun.shadow.map = null; }
    usePostFX = true;
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (postfx) postfx.setSize(window.innerWidth, window.innerHeight);

  document.querySelectorAll('#gfx-pills .pill, #pause-gfx-pills .pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.gfx === g);
  });
  worldBundle.setGraphics(g);
}

const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.matchMedia?.('(pointer: coarse)').matches;
if (isTouchDevice) document.documentElement.classList.add('is-touch');

async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const target = document.documentElement;
      if (target.requestFullscreen) {
        try {
          await target.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await target.requestFullscreen();
        }
      } else if (target.webkitRequestFullscreen) {
        target.webkitRequestFullscreen();
      }
      // Auto-rotate to landscape when entering fullscreen on mobile/touch devices!
      if (isTouchDevice && screen.orientation?.lock) {
        try {
          await screen.orientation.lock('landscape');
        } catch {
          // iOS Safari / some browsers ignore orientation.lock silently
        }
      }
      setTimeout(handleViewportResize, 120);
    } else {
      try { screen.orientation?.unlock?.(); } catch {}
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      setTimeout(handleViewportResize, 120);
    }
  } catch {
    showToast('Browser tidak mengizinkan mode layar penuh');
  }
}

function syncFullscreenLabels() {
  const isFull = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const shortTxt = isFull ? '✕ Keluar' : '⛶ Full';
  const longTxt = isFull ? '✕ Keluar Layar Penuh' : '⛶ Layar Penuh';
  if (btnFullscreen) btnFullscreen.textContent = shortTxt;
  if (menuFullscreenBtn) menuFullscreenBtn.textContent = longTxt;
  if (pauseFullscreenBtn) pauseFullscreenBtn.textContent = longTxt;
}
document.addEventListener('fullscreenchange', syncFullscreenLabels);

let appPhase = 'menu';     // 'menu' | 'countdown' | 'racing' | 'paused' | 'finished' | 'orbit_preview'
let mode = 'drive';        // 'drive' | 'orbit'
let camMode = 'chase';     // 'chase' | 'hood' | 'heli'

const carPool = new Map();
let playerCar = null;
let carsLoaded = false;
const aiTagNodes = new Map();

function applyHeadlightBlend(nightFactor, weather) {
  const wf = weather === 'fog' ? 0.65 : weather === 'rain' ? 0.42 : 0.0;
  const f = Math.max(nightFactor, wf);
  const beamOpacity = Math.max(0.025, 0.11 * Math.max(nightFactor, wf * 1.1));
  const spotIntensity = 24.0 * Math.max(nightFactor, weather === 'fog' ? 0.5 : weather === 'rain' ? 0.27 : 0.0);
  const poolOpacity = 0.28 * f;
  if (playerCar && playerCar.beams) {
    for (const b of playerCar.beams) {
      if (b.material && b.material.uniforms && b.material.uniforms.uOpacity) {
        b.material.uniforms.uOpacity.value = beamOpacity;
      }
    }
  }
  if (playerCar && playerCar.headSpot) playerCar.headSpot.intensity = spotIntensity;
  if (playerCar && playerCar.roadLightPool && playerCar.roadLightPool.material) {
    playerCar.roadLightPool.material.opacity = poolOpacity;
  }
}

function applyEnvironment(timeOfDay = gameConfig.timeOfDay, weather = gameConfig.weather, smooth = false) {
  gameConfig.timeOfDay = TIME_ORDER.includes(timeOfDay) ? timeOfDay : 'sunset';
  gameConfig.weather = WEATHER_ORDER.includes(weather) ? weather : 'clear';
  saveSettings();

  particles.setWeather(gameConfig.weather, !smooth);
  worldBundle.setEnvironment(gameConfig.timeOfDay, gameConfig.weather, driveFog, smooth);
  worldBundle.setDynamicTime(gameConfig.timeMode === 'dynamic', gameConfig.timeMode === 'dynamic' ? gameConfig.timeOfDay : null);

  applyHeadlightBlend(gameConfig.timeOfDay === 'night' ? 1.0 : 0.0, gameConfig.weather);

  const isDynT = gameConfig.timeMode === 'dynamic';
  const isDynW = gameConfig.weatherMode === 'dynamic';
  const mpActive = typeof mp !== 'undefined' && mp.isActive();
  const mpLockedInGame = typeof mpActiveRace !== 'undefined' && mpActiveRace;
  const lockTime = isDynT || mpLockedInGame || (mpActive && mp.isGuest());
  const lockWeather = isDynW || mpLockedInGame || (mpActive && mp.isGuest());

  btnTime.textContent = isDynT ? `Auto: ${TIME_LABELS[gameConfig.timeOfDay]}` : TIME_LABELS[gameConfig.timeOfDay];
  btnTime.classList.toggle('locked', lockTime);
  btnTime.title = mpLockedInGame
    ? 'Waktu terkunci selama balapan Mabar (hanya Host di lobby)'
    : isDynT
      ? 'Waktu Dinamis aktif (terkunci saat balapan — ubah di Menu Utama)'
      : 'Ganti waktu: Pagi / Siang / Sore / Malam';

  btnWeather.textContent = isDynW ? `Auto: ${WEATHER_LABELS[gameConfig.weather]}` : WEATHER_LABELS[gameConfig.weather];
  btnWeather.classList.toggle('locked', lockWeather);
  btnWeather.title = mpLockedInGame
    ? 'Cuaca terkunci selama balapan Mabar'
    : isDynW
      ? 'Cuaca Dinamis per wilayah (terkunci saat balapan — ubah di Menu Utama)'
      : 'Ganti cuaca: Cerah / Hujan / Salju / Kabut';

  document.querySelectorAll('#time-pills .pill').forEach((p) => {
    const activeVal = isDynT ? 'dynamic' : gameConfig.timeOfDay;
    p.classList.toggle('active', p.dataset.time === activeVal);
    p.classList.toggle('locked', mpActive && mp.isGuest());
  });
  document.querySelectorAll('#weather-pills .pill').forEach((p) => {
    const activeVal = isDynW ? 'dynamic' : gameConfig.weather;
    p.classList.toggle('active', p.dataset.weather === activeVal);
    p.classList.toggle('locked', mpActive && mp.isGuest());
  });
  updateQuickSummary();
}

function applyTransmission(next) {
  gameConfig.transmission = next === 'manual' ? 'manual' : 'auto';
  saveSettings();
  const mpActive = typeof mp !== 'undefined' && mp.isActive();
  const mpLockedInGame = typeof mpActiveRace !== 'undefined' && mpActiveRace;
  const lockTrans = mpLockedInGame || (mpActive && mp.isGuest());

  btnGearMode.textContent = gameConfig.transmission === 'manual' ? 'Manual' : 'Matic';
  btnGearMode.classList.toggle('active', gameConfig.transmission === 'manual');
  btnGearMode.classList.toggle('locked', lockTrans);
  btnGearMode.title = lockTrans
    ? 'Transmisi mengikuti setelan Host selama Mabar'
    : 'Ganti transmisi: Matic / Manual (G)';
  hudTransTag.textContent = gameConfig.transmission === 'manual' ? 'MT' : 'AT';
  hudTransTag.classList.toggle('manual', gameConfig.transmission === 'manual');
  touchGearDown.classList.toggle('hidden', gameConfig.transmission !== 'manual');
  touchGearUp.classList.toggle('hidden', gameConfig.transmission !== 'manual');
  document.querySelectorAll('#trans-pills .pill').forEach((p) => {
    p.classList.toggle('active', p.dataset.trans === gameConfig.transmission);
    p.classList.toggle('locked', mpActive && mp.isGuest());
  });
  if (gameConfig.transmission === 'auto') {
    state.gear = autoSpeedToGear(Math.abs(state.speed) * 3.6);
    hudShiftHint.classList.add('hidden');
  }
  updateQuickSummary();
}

function buildMapSelectionUI() {
  mapPillsEl.innerHTML = '';
  if (mpMapSelect) mpMapSelect.innerHTML = '';
  const activeMap = getMapMeta(track.mapId);
  gameConfig.mapId = activeMap.id;
  for (const m of MAPS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pill${m.id === track.mapId ? ' active' : ''}`;
    btn.textContent = `${m.name} — ${m.tag}`;
    btn.addEventListener('click', () => {
      sound.unlock();
      if (m.id === track.mapId) return;
      if (typeof mp !== 'undefined' && mp.isActive() && mp.isGuest()) {
        showToast('Hanya pembuat room (Host) yang dapat mengganti sirkuit');
        return;
      }
      if (typeof mp !== 'undefined' && mp.isActive() && mp.isHost()) {
        switchHostRoomMap(m.id);
        return;
      }
      saveSettings();
      localStorage.setItem('apexia_map', m.id);
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('map', m.id);
      window.location.href = nextUrl.toString();
    });
    mapPillsEl.appendChild(btn);

    if (mpMapSelect) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `${m.name} (${m.tag})`;
      opt.selected = m.id === track.mapId;
      mpMapSelect.appendChild(opt);
    }
  }
  menuTrackInfo.textContent = `${activeMap.name} • ${track.totalKm.toFixed(1)} km • ${CARS.length} mobil 3D GLB • NOS • Lawan AI`;
}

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
  if (!CARS.some((c) => c.id === gameConfig.carId)) {
    gameConfig.carId = CARS[0].id;
  }
  updateMenuCarUI();
}

const MINIMAP_MODES = ['full', 'follow', 'zoom', 'hidden'];
const MINIMAP_LABELS = { full: 'Full', follow: 'Ikuti', zoom: 'Zoom', hidden: 'Sembunyi' };
let minimapMode = localStorage.getItem('apexia_minimap') || 'full';
if (!MINIMAP_MODES.includes(minimapMode)) minimapMode = 'full';

function applyMinimapMode(next, toast = false) {
  minimapMode = MINIMAP_MODES.includes(next) ? next : 'full';
  localStorage.setItem('apexia_minimap', minimapMode);
  const hidden = minimapMode === 'hidden';
  minimapWrap.classList.toggle('hidden', hidden);
  btnMinimapShow.classList.toggle('hidden', !hidden);
  btnMinimapMode.textContent = MINIMAP_LABELS[minimapMode];
  if (toast) showToast(`Peta: ${MINIMAP_LABELS[minimapMode]}`);
  if (!hidden) drawMinimap();
}

function cycleMinimapMode() {
  const next = MINIMAP_MODES[(MINIMAP_MODES.indexOf(minimapMode) + 1) % MINIMAP_MODES.length];
  applyMinimapMode(next, true);
}

function updateQuickSummary() {
  if (!menuQuickSummary) return;
  const activeMap = getMapMeta(track.mapId);
  const modeShort = gameConfig.raceMode === 'sprint' ? `Sprint ${SPRINT_KM}km` :
    gameConfig.raceMode === 'race1' ? '1 Lap' : 'Free Drive';
  const transShort = gameConfig.transmission === 'manual' ? 'Manual' : 'Matic';
  const tLabel = gameConfig.timeMode === 'dynamic' ? `Auto:${TIME_LABELS[gameConfig.timeOfDay]}` : TIME_LABELS[gameConfig.timeOfDay];
  const wLabel = gameConfig.weatherMode === 'dynamic' ? 'Dinamis' : WEATHER_LABELS[gameConfig.weather];
  menuQuickSummary.textContent = `${activeMap.name} • ${modeShort} • ${transShort} • ${tLabel} • ${wLabel}`;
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

  const aiCount = Math.max(0, Math.min(4, CARS.length - 1));
  const modeLabel =
    gameConfig.raceMode === 'sprint' ? `Sprint ${SPRINT_KM} km • vs ${aiCount} AI` :
    gameConfig.raceMode === 'race1' ? `1 Lap (${track.totalKm.toFixed(0)} km) • vs ${aiCount} AI` :
    'Free Drive • Jelajah Bebas';
  startSubLabel.textContent = modeLabel;
  diffGroup.style.opacity = gameConfig.raceMode === 'free' ? '0.45' : '1';
  updateQuickSummary();
}

function setupGridModels() {
  if (!carsLoaded) return;
  const meta = getCarMeta(gameConfig.carId);
  const nextPlayer = carPool.get(meta.id);
  if (!nextPlayer) return;

  for (const bundle of carPool.values()) {
    scene.remove(bundle.root);
    bundle.root.visible = false;
    if (bundle.beams) bundle.beams.forEach((b) => (b.visible = false));
    if (bundle.headSpot) bundle.headSpot.visible = false;
    if (bundle.roadLightPool) bundle.roadLightPool.visible = false;
    if (bundle.nosLight) bundle.nosLight.visible = false;
  }

  playerCar = nextPlayer;
  playerCar.root.visible = true;
  if (playerCar.beams) playerCar.beams.forEach((b) => (b.visible = appPhase !== 'menu'));
  if (playerCar.headSpot) playerCar.headSpot.visible = appPhase !== 'menu';
  if (playerCar.roadLightPool) playerCar.roadLightPool.visible = appPhase !== 'menu';
  if (playerCar.nosLight) playerCar.nosLight.visible = true;
  scene.add(playerCar.root);

  // Up to 4 AI rival cars from catalog (excluding player's car)
  const rivals = [];
  for (const c of CARS) {
    if (c.id === meta.id) continue;
    if (rivals.length >= 4) break;
    const b = carPool.get(c.id);
    if (b) {
      scene.add(b.root);
      rivals.push(b);
    }
  }

  aiCtrl.initGrid(rivals, meta, gameConfig.difficulty);
  aiCtrl.setVisible(gameConfig.raceMode !== 'free' || appPhase === 'menu');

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

  applyEnvironment(gameConfig.timeOfDay, gameConfig.weather);
  placePlayerAtStart();
}

function selectPlayerCar(id) {
  gameConfig.carId = id;
  sound.setCarProfile(id);
  saveSettings();
  updateMenuCarUI();
  setupGridModels();
  if (typeof mp !== 'undefined' && mp.isActive()) {
    mp.updateSelfLobby({ name: getMyPlayerName(), carId: id });
  }
}

async function initCatalogsAndCars() {
  await Promise.all([loadCarCatalog(), loadMapCatalog()]);
  buildMapSelectionUI();
  buildCarSelectionUI();
  const results = await Promise.all(
    CARS.map((c) => loadGlbCar(c.id, { isPlayer: true }))
  );
  results.forEach((bundle, i) => {
    carPool.set(CARS[i].id, bundle);
  });
  carsLoaded = true;
  setupGridModels();
  loadingPill.classList.add('done');
  tryResumeMultiplayerAfterMapSwitch();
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
  gear: 1,
  rpm: 0.2,
  steer: 0,
  wheelSpin: 0,
  sampleIdx: 0,
  lapTime: 0,
  raceClock: 0,
  lap: 1,
  checkpoint: 0,
  wrongWayTimer: 0,
  lastTrackDist: 0,
  totalProgress: 0,
  lastSector: 0,
  biome: 'coast',
  braking: false,
  brakeHold: 0,
  slipYaw: 0,
  onHazard: false,
  onGrass: false,
  offRoadTime: 0,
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

let prevGpUp = false;
let prevGpDown = false;

function shiftGear(delta) {
  if (gameConfig.transmission !== 'manual') return;
  const next = Math.max(1, Math.min(7, state.gear + delta));
  if (next !== state.gear) {
    state.gear = next;
    showToast(`Gigi G${state.gear}`);
  }
}

const keyMap = {
  KeyW: 'gas', ArrowUp: 'gas',
  KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'handbrake',
  ShiftLeft: 'nos', ShiftRight: 'nos',
  KeyN: 'nos',
};

window.addEventListener('keydown', (e) => {
  sound.unlock();
  if (keyMap[e.code]) {
    input[keyMap[e.code]] = true;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  } else if (!e.repeat && (e.code === 'KeyE' || e.code === 'Period' || e.code === 'BracketRight')) {
    if (appPhase === 'racing') shiftGear(1);
  } else if (!e.repeat && (e.code === 'KeyQ' || e.code === 'Comma' || e.code === 'BracketLeft')) {
    if (appPhase === 'racing') shiftGear(-1);
  } else if (e.code === 'KeyG' && appPhase === 'racing') {
    if (mpActiveRace) {
      showToast('Transmisi mengikuti setelan Host selama Mabar');
      return;
    }
    applyTransmission(gameConfig.transmission === 'manual' ? 'auto' : 'manual');
    showToast(`Transmisi: ${gameConfig.transmission === 'manual' ? 'Manual (Q/E)' : 'Otomatis (Matic)'}`);
  } else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (!menuSetupDrawer.classList.contains('hidden')) {
      menuSetupDrawer.classList.add('hidden');
      return;
    }
    if (!controlsModal.classList.contains('hidden')) {
      controlsModal.classList.add('hidden');
      return;
    }
    if (appPhase === 'racing' || appPhase === 'countdown') pauseGame();
    else if (appPhase === 'paused') resumeGame();
    else if (appPhase === 'orbit_preview') showMainMenu();
  } else if ((e.code === 'KeyV' || e.code === 'Tab') && appPhase === 'racing') {
    e.preventDefault();
    cycleMinimapMode();
  } else if (e.code === 'KeyR' && (appPhase === 'racing' || appPhase === 'finished')) {
    startRace();
  } else if (e.code === 'KeyF') {
    toggleFullscreen();
  } else if (e.code === 'KeyC' && appPhase === 'racing') {
    const order = ['chase', 'cockpit', 'hood', 'heli'];
    setCameraMode(order[(order.indexOf(camMode) + 1) % order.length]);
  } else if (e.code === 'KeyM' && appPhase === 'racing') {
    setMode(mode === 'orbit' ? 'drive' : 'orbit');
  }
});

window.addEventListener('keyup', (e) => {
  if (keyMap[e.code]) input[keyMap[e.code]] = false;
});

// =============================================================================
// True Native Multi-Touch Controller (3–5+ simultaneous fingers, zero link feel!)
// Supports seamless thumb-slide steering (◀ ↔ ▶), generous forgiving hit-boxes,
// and simultaneous GAS + REM/NOS + STEER + GEAR combos on Android & iOS.
// =============================================================================
const touchBtnEls = {
  left: document.getElementById('touch-left'),
  right: document.getElementById('touch-right'),
  gas: document.getElementById('touch-gas'),
  brake: document.getElementById('touch-brake'),
  nos: document.getElementById('touch-nos'),
};
const activeTouchFields = { left: false, right: false, gas: false, brake: false, nos: false };
const activePointerMap = new Map(); // pointerId -> field (desktop/fallback pointer events)
const HIT_PAD_PX = 14;
let lastShiftUpTouch = false;
let lastShiftDownTouch = false;

function hitTestBtn(el, x, y, pad = HIT_PAD_PX) {
  if (!el || el.classList.contains('hidden')) return false;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}

function applyTouchVisualAndInput(field, nextPressed) {
  if (activeTouchFields[field] !== nextPressed) {
    activeTouchFields[field] = nextPressed;
    input[field] = nextPressed;
    const el = touchBtnEls[field];
    if (el) el.classList.toggle('pressed', nextPressed);
    if (nextPressed && isTouchDevice) {
      try { navigator.vibrate?.(8); } catch {}
    }
  }
}

function resetTouchInputs() {
  activePointerMap.clear();
  for (const f of Object.keys(activeTouchFields)) {
    activeTouchFields[f] = false;
    input[f] = false;
    touchBtnEls[f]?.classList.remove('pressed');
  }
  touchGearUp?.classList.remove('pressed');
  touchGearDown?.classList.remove('pressed');
  lastShiftUpTouch = false;
  lastShiftDownTouch = false;
}

function syncFromTouchList(touches) {
  const next = { left: false, right: false, gas: false, brake: false, nos: false };
  let gearUpHit = false;
  let gearDownHit = false;

  for (let i = 0; i < touches.length; i++) {
    const t = touches[i];
    const tx = t.clientX;
    const ty = t.clientY;
    // Check steering left/right (slide-friendly: pick closer if overlapping hit pad)
    const hitL = hitTestBtn(touchBtnEls.left, tx, ty, HIT_PAD_PX);
    const hitR = hitTestBtn(touchBtnEls.right, tx, ty, HIT_PAD_PX);
    if (hitL && hitR) {
      const rl = touchBtnEls.left.getBoundingClientRect();
      const rr = touchBtnEls.right.getBoundingClientRect();
      if (Math.abs(tx - (rl.left + rl.width * 0.5)) <= Math.abs(tx - (rr.left + rr.width * 0.5))) next.left = true;
      else next.right = true;
    } else if (hitL) next.left = true;
    else if (hitR) next.right = true;

    if (hitTestBtn(touchBtnEls.gas, tx, ty, HIT_PAD_PX)) next.gas = true;
    if (hitTestBtn(touchBtnEls.brake, tx, ty, HIT_PAD_PX)) next.brake = true;
    if (hitTestBtn(touchBtnEls.nos, tx, ty, HIT_PAD_PX + 2)) next.nos = true;
    if (hitTestBtn(touchGearUp, tx, ty, 10)) gearUpHit = true;
    if (hitTestBtn(touchGearDown, tx, ty, 10)) gearDownHit = true;
  }

  for (const f of Object.keys(next)) {
    applyTouchVisualAndInput(f, next[f]);
  }
  touchGearUp?.classList.toggle('pressed', gearUpHit);
  touchGearDown?.classList.toggle('pressed', gearDownHit);
  if (gearUpHit && !lastShiftUpTouch) shiftGear(1);
  if (gearDownHit && !lastShiftDownTouch) shiftGear(-1);
  lastShiftUpTouch = gearUpHit;
  lastShiftDownTouch = gearDownHit;
}

if (touchControlsEl) {
  // Block context menus, text selection & drag popups completely (zero "web link" feel!)
  ['contextmenu', 'selectstart', 'dragstart'].forEach((ev) => {
    touchControlsEl.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  });

  // Primary multi-touch engine: scans ALL simultaneous active touches on screen!
  const onTouchUpdate = (e) => {
    if (appPhase !== 'racing') {
      resetTouchInputs();
      return;
    }
    e.preventDefault();
    sound.unlock();
    syncFromTouchList(e.touches);
  };
  touchControlsEl.addEventListener('touchstart', onTouchUpdate, { passive: false });
  touchControlsEl.addEventListener('touchmove', onTouchUpdate, { passive: false });
  touchControlsEl.addEventListener('touchend', onTouchUpdate, { passive: false });
  touchControlsEl.addEventListener('touchcancel', onTouchUpdate, { passive: false });

  // Also capture touch releases if a finger slides outside #touch-controls bounds
  window.addEventListener('touchend', (e) => {
    if (Object.values(activeTouchFields).some(Boolean)) syncFromTouchList(e.touches);
  }, { passive: true });
  window.addEventListener('touchcancel', (e) => {
    if (Object.values(activeTouchFields).some(Boolean)) syncFromTouchList(e.touches);
  }, { passive: true });
}

// Mouse / Pointer fallback (desktop tests or stylus — skips real touch already handled above)
function bindPointerFallback(el, field) {
  if (!el) return;
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    e.preventDefault();
    sound.unlock();
    activePointerMap.set(e.pointerId, field);
    applyTouchVisualAndInput(field, true);
  });
  const release = (e) => {
    if (e.pointerType === 'touch') return;
    if (activePointerMap.get(e.pointerId) === field) {
      activePointerMap.delete(e.pointerId);
      const stillHeld = Array.from(activePointerMap.values()).includes(field);
      applyTouchVisualAndInput(field, stillHeld);
    }
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);
}
Object.entries(touchBtnEls).forEach(([field, el]) => bindPointerFallback(el, field));
touchGearUp?.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  e.preventDefault(); sound.unlock(); shiftGear(1);
});
touchGearDown?.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') return;
  e.preventDefault(); sound.unlock(); shiftGear(-1);
});

function readGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = pads && pads[0];
  if (!gp) return null;
  const steer = Math.abs(gp.axes[0]) > 0.08 ? -gp.axes[0] : 0;
  const gas = gp.buttons[7] ? gp.buttons[7].value : 0;
  const brake = gp.buttons[6] ? gp.buttons[6].value : 0;
  const nos = Boolean(gp.buttons[0]?.pressed || gp.buttons[2]?.pressed);
  const gUp = Boolean(gp.buttons[5]?.pressed);
  const gDown = Boolean(gp.buttons[4]?.pressed);
  if (gUp && !prevGpUp) shiftGear(1);
  if (gDown && !prevGpDown) shiftGear(-1);
  prevGpUp = gUp;
  prevGpDown = gDown;
  return { steer, gas, brake, handbrake: Boolean(gp.buttons[1]?.pressed), nos };
}

// =============================================================================
// 5. Phase Transitions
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
  return 0;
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
  state.gear = 1;
  state.rpm = 0.2;
  state.steer = 0;
  state.sampleIdx = 0;
  state.lapTime = 0;
  state.raceClock = 0;
  state.lap = 1;
  state.checkpoint = 0;
  state.wrongWayTimer = 0;
  state.lastTrackDist = 0;
  state.totalProgress = 0;
  wrongWayEl.classList.add('hidden');
  state.lastSector = 0;
  state.biome = s.biome;
  state.braking = false;
  state.brakeHold = 0;
  state.slipYaw = 0;
  state.onHazard = false;
  state.onGrass = false;
  state.offRoadTime = 0;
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

function showMainMenu() {
  clearCountdown();
  resetTouchInputs();
  mpActiveRace = false;
  clearRemotePeers();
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
  wrongWayEl.classList.add('hidden');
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

  // Remote multiplayer car entities (peerId -> { id, name, carId, accent, model, tag, x,y,z,yaw,pitch,roll, tx,ty,tz,tyaw,tpitch,troll, speed, steer, braking, nosActive, wheelSpin, totalProgress, finished, finishTime })
  const remotePeers = new Map();
  const mpFinishResults = new Map(); // id -> { id, name, accent, finishTime, totalProgress, finished }
  const MP_GRID_SLOTS = [
    { lat: -5.4, dist: 0 },
    { lat: 5.4, dist: 0 },
    { lat: -1.8, dist: 10 },
    { lat: 1.8, dist: 10 },
    { lat: 0.0, dist: 20 },
  ];
  let mpAiSyncTick = 0;
  let mpActiveRace = false;
  let mpSwitchingMap = false;

  function collectHostSettings() {
    // Syncs ALL room settings EXCEPT graphics (kept strictly per-player!)
    return {
      mapId: track.mapId,
      raceMode: gameConfig.raceMode,
      difficulty: gameConfig.difficulty,
      transmission: gameConfig.transmission,
      timeOfDay: gameConfig.timeOfDay,
      timeMode: gameConfig.timeMode,
      weather: gameConfig.weather,
      weatherMode: gameConfig.weatherMode,
    };
  }

  function applySyncedRoomSettings(s) {
    if (!s) return;
    if (s.raceMode && ['sprint', 'race1', 'free'].includes(s.raceMode)) {
      gameConfig.raceMode = s.raceMode;
    }
    if (s.difficulty && ['easy', 'pro', 'extreme'].includes(s.difficulty)) {
      gameConfig.difficulty = s.difficulty;
    }
    if (s.timeMode && ['manual', 'dynamic'].includes(s.timeMode)) {
      gameConfig.timeMode = s.timeMode;
    }
    if (s.weatherMode && ['manual', 'dynamic'].includes(s.weatherMode)) {
      gameConfig.weatherMode = s.weatherMode;
    }
    if (s.transmission && ['auto', 'manual'].includes(s.transmission)) {
      applyTransmission(s.transmission);
    }
    applyEnvironment(
      s.timeOfDay || gameConfig.timeOfDay,
      s.weather || gameConfig.weather
    );
    document.querySelectorAll('#mode-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.mode === gameConfig.raceMode));
    document.querySelectorAll('#diff-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.diff === gameConfig.difficulty));
    updateMenuCarUI();
  }

  function renderMpRoomSettingsUI(info) {
    const isHost = info.role === 'host';
    const s = isHost ? collectHostSettings() : (info.settings || collectHostSettings());
    mpHostSettingsGrid.classList.toggle('hidden', !isHost);
    mpGuestSummary.classList.toggle('hidden', isHost);
    mpSettingsNote.textContent = isHost
      ? 'Semua pemain ikut (kecuali Grafis)'
      : 'Mengikuti Host • Grafis masing-masing';

    if (isHost) {
      if (mpMapSelect) mpMapSelect.value = track.mapId;
      if (mpModeSelect) mpModeSelect.value = s.raceMode;
      if (mpTransSelect) mpTransSelect.value = s.transmission;
      if (mpDiffSelect) mpDiffSelect.value = s.difficulty;
      if (mpTimeSelect) mpTimeSelect.value = s.timeMode === 'dynamic' ? 'dynamic' : s.timeOfDay;
      if (mpWeatherSelect) mpWeatherSelect.value = s.weatherMode === 'dynamic' ? 'dynamic' : s.weather;
    } else {
      const mMeta = getMapMeta(s.mapId || track.mapId);
      const modeLbl = s.raceMode === 'sprint' ? 'Sprint' : s.raceMode === 'race1' ? '1 Lap' : 'Free Drive';
      const transLbl = s.transmission === 'manual' ? 'Manual' : 'Matic';
      const diffLbl = (DIFFICULTY_CFG[s.difficulty] || DIFFICULTY_CFG.pro).label;
      const timeLbl = s.timeMode === 'dynamic' ? 'Waktu Dinamis' : (TIME_LABELS[s.timeOfDay] || s.timeOfDay);
      const weatherLbl = s.weatherMode === 'dynamic' ? 'Cuaca Dinamis' : (WEATHER_LABELS[s.weather] || s.weather);
      mpGuestSummary.innerHTML = [
        `🗺 ${mMeta.name}`,
        `🏁 ${modeLbl}`,
        `⚙ ${transLbl}`,
        `🤖 AI ${diffLbl}`,
        `☀ ${timeLbl}`,
        `🌧 ${weatherLbl}`,
      ].map((t) => `<span class="mp-guest-pill">${t}</span>`).join('');
    }
  }

  function redirectWithMpResume(resumeObj, targetMapId) {
    if (mpSwitchingMap) return;
    mpSwitchingMap = true;
    saveSettings();
    localStorage.setItem('apexia_map', targetMapId);
    try {
      sessionStorage.setItem('apexia_mp_resume', JSON.stringify({ ...resumeObj, mapId: targetMapId }));
    } catch {}
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('map', targetMapId);
    nextUrl.searchParams.delete('room');
    window.location.href = nextUrl.toString();
  }

  function switchHostRoomMap(newMapId) {
    if (!mp.isHost() || newMapId === track.mapId) return;
    const roomCode = mp.getRoomCode();
    const nextSettings = { ...collectHostSettings(), mapId: newMapId };
    showToast('Mengganti sirkuit untuk semua pemain...');
    mp.hostBroadcastMapSwitch(newMapId, nextSettings);
    setTimeout(() => {
      redirectWithMpResume({
        role: 'host',
        roomCode,
        name: getMyPlayerName(),
        carId: gameConfig.carId,
        settings: nextSettings,
        fillAi: mpFillAiChk.checked,
      }, newMapId);
    }, 180);
  }

  async function tryResumeMultiplayerAfterMapSwitch() {
    let raw = null;
    try {
      raw = sessionStorage.getItem('apexia_mp_resume');
      if (raw) sessionStorage.removeItem('apexia_mp_resume');
    } catch {}
    if (!raw) return;

    let info = null;
    try { info = JSON.parse(raw); } catch {}
    if (!info || !info.roomCode) return;

    mpModal.classList.remove('hidden');
    if (info.name) {
      mpNameInput.value = info.name;
      localStorage.setItem('apexia_name', info.name);
    }

    if (info.role === 'host') {
      if (info.settings) applySyncedRoomSettings(info.settings);
      if (typeof info.fillAi === 'boolean') mpFillAiChk.checked = info.fillAi;
      try {
        await mp.createRoom({
          name: info.name || getMyPlayerName(),
          carId: info.carId || gameConfig.carId,
          settings: collectHostSettings(),
          fillAi: mpFillAiChk.checked,
          preferredCode: info.roomCode,
        });
        showToast(`Sirkuit diganti ke ${getMapMeta(track.mapId).name} — menunggu teman masuk lagi`);
      } catch {
        showToast('Gagal membuka ulang room setelah ganti sirkuit');
      }
      return;
    }

    if (info.role === 'guest') {
      showToast(`Memuat ${getMapMeta(track.mapId).name} & masuk kembali ke room ${info.roomCode}...`);
      for (let attempt = 0; attempt < 8; attempt++) {
        try {
          await mp.joinRoom({
            code: info.roomCode,
            name: info.name || getMyPlayerName(),
            carId: info.carId || gameConfig.carId,
          });
          showToast(`Berhasil tersambung ke Room ${info.roomCode}!`);
          return;
        } catch {
          await new Promise((r) => setTimeout(r, 1200));
        }
      }
      showToast(`Gagal masuk ulang ke Room ${info.roomCode}. Coba tekan Gabung.`);
      mpCodeInput.value = info.roomCode;
    }
  }

  function recordFinishEntry(entry) {
    if (!entry || !entry.id) return;
    const ft = Number(entry.finishTime);
    if (!Number.isFinite(ft) || ft <= 0) return;
    const existing = mpFinishResults.get(entry.id);
    if (!existing || ft < existing.finishTime) {
      mpFinishResults.set(entry.id, {
        id: entry.id,
        name: entry.name || existing?.name || 'Pemain',
        accent: entry.accent || existing?.accent || '#38bdf8',
        finishTime: ft,
        totalProgress: entry.totalProgress ?? existing?.totalProgress ?? getFinishProgress(),
        finished: true,
      });
    }
    const rp = remotePeers.get(entry.id);
    if (rp) {
      rp.finished = true;
      rp.finishTime = mpFinishResults.get(entry.id).finishTime;
      rp.totalProgress = Math.max(rp.totalProgress || 0, entry.totalProgress || 0);
    }
    const aiRacer = aiCtrl.racers.find((r) => r.id === entry.id);
    if (aiRacer) {
      aiRacer.finished = true;
      aiRacer.finishTime = mpFinishResults.get(entry.id).finishTime;
    }
  }

  function buildAuthoritativeResultsList() {
    const list = [];
    for (const r of mpFinishResults.values()) list.push({ ...r });
    for (const r of aiCtrl.racers) {
      if (r.finished && r.finishTime > 0 && !mpFinishResults.has(r.id)) {
        list.push({
          id: r.id,
          name: `${r.name} [AI]`,
          accent: r.accent,
          finishTime: r.finishTime,
          totalProgress: r.totalProgress,
          finished: true,
        });
      }
    }
    list.sort((a, b) => a.finishTime - b.finishTime);
    return list;
  }

  const mp = createMultiplayerManager({
    onStatus(msg, kind) {
      if (!mpStatusEl) return;
      mpStatusEl.textContent = msg;
      mpStatusEl.className = `mp-status${kind === 'connected' ? ' connected' : kind === 'error' ? ' error' : ''}`;
    },
    onLobbyUpdate(info) {
      const inRoom = info.role !== 'offline';
      mpSetupView.classList.toggle('hidden', inRoom);
      mpLobbyView.classList.toggle('hidden', !inRoom);
      mpRoomCodeEl.textContent = info.roomCode || '-----';
      mpFillAiChk.checked = Boolean(info.fillAi);
      mpFillAiWrap.classList.toggle('hidden', info.role !== 'host');
      mpStartBtn.classList.toggle('hidden', info.role !== 'host');

      mpPlayersList.innerHTML = '';
      for (const p of info.players || []) {
        const meta = getCarMeta(p.carId);
        const row = document.createElement('div');
        row.className = `mp-player-row${p.id === info.myId ? ' me' : ''}`;
        row.innerHTML = `<span class="st-dot" style="background:${meta.accent}"></span><span>${p.name} • ${meta.name}</span><span class="mp-badge${p.isHost ? ' host' : ''}">${p.isHost ? 'HOST' : `P${p.slot + 1}`}</span>`;
        mpPlayersList.appendChild(row);
      }

      if (inRoom) renderMpRoomSettingsUI(info);

      // Sync ALL guest settings from Host (except Graphics!) and auto-switch Map if different!
      if (info.role === 'guest' && info.settings) {
        applySyncedRoomSettings(info.settings);
        if (info.settings.mapId && info.settings.mapId !== track.mapId && !mpSwitchingMap) {
          showToast(`Sirkuit room adalah ${getMapMeta(info.settings.mapId).name} — memuat otomatis...`);
          redirectWithMpResume({
            role: 'guest',
            roomCode: info.roomCode || mp.getRoomCode(),
            name: getMyPlayerName(),
            carId: gameConfig.carId,
          }, info.settings.mapId);
        }
      }
    },
    onMapSwitch(msg) {
      if (mp.isHost() || !msg?.mapId) return;
      if (msg.mapId !== track.mapId) {
        if (msg.settings) applySyncedRoomSettings(msg.settings);
        showToast(`Host mengganti sirkuit ke ${getMapMeta(msg.mapId).name} — memuat...`);
        redirectWithMpResume({
          role: 'guest',
          roomCode: msg.roomCode || mp.getRoomCode(),
          name: getMyPlayerName(),
          carId: gameConfig.carId,
        }, msg.mapId);
      }
    },
    onRaceStart(payload) {
      mpModal.classList.add('hidden');
      if (payload.settings) {
        if (payload.settings.mapId && payload.settings.mapId !== track.mapId && !mpSwitchingMap) {
          showToast(`Menyamakan sirkuit ke ${getMapMeta(payload.settings.mapId).name}...`);
          redirectWithMpResume({
            role: 'guest',
            roomCode: mp.getRoomCode(),
            name: getMyPlayerName(),
            carId: gameConfig.carId,
          }, payload.settings.mapId);
          return;
        }
        applySyncedRoomSettings(payload.settings);
      }
      beginRaceInternal({ isMultiplayer: true, mpPayload: payload });
    },
    onRemoteState(data) {
      const rp = remotePeers.get(data.id);
      if (!rp) return;
      rp.tx = data.x; rp.ty = data.y; rp.tz = data.z;
      rp.tyaw = data.yaw; rp.tpitch = data.pitch || 0; rp.troll = data.roll || 0;
      rp.speed = data.speed || 0;
      rp.steer = data.steer || 0;
      rp.braking = Boolean(data.braking);
      rp.nosActive = Boolean(data.nosActive);
      rp.totalProgress = Math.max(rp.totalProgress || 0, data.totalProgress || 0);
      if (data.finished && data.finishTime > 0) {
        recordFinishEntry({
          id: data.id,
          name: rp.name,
          accent: rp.accent,
          finishTime: data.finishTime,
          totalProgress: rp.totalProgress,
        });
        if (mp.isHost()) mp.hostSendResults(buildAuthoritativeResultsList());
        if (appPhase === 'finished') renderFinishModal();
      }
    },
    onPlayerFinished(data) {
      const rp = remotePeers.get(data.id);
      recordFinishEntry({
        id: data.id,
        name: data.name || rp?.name || 'Pemain',
        accent: data.accent || rp?.accent || '#38bdf8',
        finishTime: data.finishTime,
        totalProgress: data.totalProgress,
      });
      if (mp.isHost()) mp.hostSendResults(buildAuthoritativeResultsList());
      if (appPhase === 'finished') renderFinishModal();
    },
    onResultsSync(results) {
      if (!Array.isArray(results)) return;
      for (const entry of results) {
        recordFinishEntry(entry);
      }
      if (appPhase === 'finished') renderFinishModal();
    },
    onAiSync(aiStates) {
      if (mp.isHost() || !Array.isArray(aiStates)) return;
      let anyFinishedChanged = false;
      for (const s of aiStates) {
        const r = aiCtrl.racers.find((x) => x.id === s.id);
        if (!r) continue;
        r.x = THREE.MathUtils.lerp(r.x, s.x, 0.45);
        r.y = s.y;
        r.smoothY = THREE.MathUtils.lerp(r.smoothY, s.y, 0.45);
        r.z = THREE.MathUtils.lerp(r.z, s.z, 0.45);
        const dYaw = Math.atan2(Math.sin(s.yaw - r.yaw), Math.cos(s.yaw - r.yaw));
        r.yaw += dYaw * 0.45;
        r.speed = s.speed;
        r.braking = Boolean(s.braking);
        r.nosActive = Boolean(s.nosActive);
        r.totalProgress = s.totalProgress || 0;
        if (s.finished && !r.finished) anyFinishedChanged = true;
        r.finished = Boolean(s.finished);
        r.finishTime = s.finishTime || 0;
      }
      if (anyFinishedChanged && appPhase === 'finished') renderFinishModal();
    },
    onPeerLeft(peerId) {
      removeRemotePeer(peerId);
      showToast('Seorang pemain keluar dari room');
    },
    onHostDisconnected() {
      if (mpSwitchingMap) return;
      clearRemotePeers();
      mpActiveRace = false;
      showToast('Host keluar dari room — kembali ke menu');
      showMainMenu();
    },
    onError(msg) {
      showToast(msg);
    },
  });

  function removeRemotePeer(peerId) {
    const rp = remotePeers.get(peerId);
    if (!rp) return;
    if (rp.model && rp.model.root) scene.remove(rp.model.root);
    if (rp.tag && rp.tag.parentNode) rp.tag.parentNode.removeChild(rp.tag);
    remotePeers.delete(peerId);
  }

  function clearRemotePeers() {
    for (const pid of Array.from(remotePeers.keys())) removeRemotePeer(pid);
  }

  async function ensureRemotePeerEntity(pInfo, slotIdx) {
    const meta = getCarMeta(pInfo.carId);
    removeRemotePeer(pInfo.id);
    const model = await loadGlbCar(meta.id, { isPlayer: false });
    const gSlot = MP_GRID_SLOTS[slotIdx % MP_GRID_SLOTS.length];
    const sp = track.samples[0];
    const sx = sp.x + sp.tx * gSlot.dist + sp.rx * gSlot.lat;
    const sz = sp.z + sp.tz * gSlot.dist + sp.rz * gSlot.lat;
    const near = track.findNearest(sx, sz, 0);
    const yaw = Math.atan2(near.tx, near.tz);

    model.root.position.set(near.px + near.rx * gSlot.lat, near.py + 0.04, near.pz + near.rz * gSlot.lat);
    model.root.rotation.order = 'YXZ';
    model.root.rotation.set(0, yaw, 0);
    model.root.visible = true;
    scene.add(model.root);

    const tag = document.createElement('div');
    tag.className = 'ai-tag';
    tag.innerHTML = `<span class="ai-dot" style="background:${meta.accent}"></span><span>${pInfo.name}</span>`;
    tag.style.display = 'none';
    aiLabelsEl.appendChild(tag);

    remotePeers.set(pInfo.id, {
      id: pInfo.id,
      name: pInfo.name,
      carId: meta.id,
      accent: meta.accent,
      model,
      tag,
      x: near.px + near.rx * gSlot.lat,
      y: near.py,
      z: near.pz + near.rz * gSlot.lat,
      yaw, pitch: 0, roll: 0,
      tx: near.px + near.rx * gSlot.lat,
      ty: near.py,
      tz: near.pz + near.rz * gSlot.lat,
      tyaw: yaw, tpitch: 0, troll: 0,
      speed: 0, steer: 0, braking: false, nosActive: false, wheelSpin: 0,
      totalProgress: 0, finished: false, finishTime: 0,
    });
  }

  function getMyPlayerName() {
    const raw = (mpNameInput?.value || localStorage.getItem('apexia_name') || '').trim();
    return raw.slice(0, 14) || 'Pemain';
  }

  // Restore saved player name + auto-open invite link ?room=CODE
  mpNameInput.value = localStorage.getItem('apexia_name') || '';
  mpNameInput.addEventListener('input', () => {
    const nm = getMyPlayerName();
    localStorage.setItem('apexia_name', nm);
    if (mp.isActive()) mp.updateSelfLobby({ name: nm, carId: gameConfig.carId });
  });

  document.getElementById('menu-mp-btn').addEventListener('click', () => {
    sound.unlock();
    mpModal.classList.remove('hidden');
  });
  document.getElementById('mp-close').addEventListener('click', () => mpModal.classList.add('hidden'));
  document.getElementById('mp-create-btn').addEventListener('click', () => {
    sound.unlock();
    mp.createRoom({
      name: getMyPlayerName(),
      carId: gameConfig.carId,
      settings: collectHostSettings(),
      fillAi: mpFillAiChk.checked,
    }).catch(() => {});
  });
  document.getElementById('mp-join-btn').addEventListener('click', () => {
    sound.unlock();
    mp.joinRoom({
      code: mpCodeInput.value,
      name: getMyPlayerName(),
      carId: gameConfig.carId,
    }).catch(() => {});
  });
  mpFillAiChk.addEventListener('change', () => {
    if (mp.isHost()) mp.updateHostSettings(collectHostSettings(), mpFillAiChk.checked);
  });

  // Wire Host Room Settings controls directly inside #mp-lobby-view!
  mpMapSelect?.addEventListener('change', () => {
    if (!mp.isHost()) return;
    switchHostRoomMap(mpMapSelect.value);
  });
  mpModeSelect?.addEventListener('change', () => {
    if (!mp.isHost()) return;
    gameConfig.raceMode = mpModeSelect.value;
    saveSettings();
    document.querySelectorAll('#mode-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.mode === gameConfig.raceMode));
    updateMenuCarUI();
    mp.updateHostSettings(collectHostSettings());
  });
  mpTransSelect?.addEventListener('change', () => {
    if (!mp.isHost()) return;
    applyTransmission(mpTransSelect.value);
    mp.updateHostSettings(collectHostSettings());
  });
  mpDiffSelect?.addEventListener('change', () => {
    if (!mp.isHost()) return;
    gameConfig.difficulty = mpDiffSelect.value;
    saveSettings();
    document.querySelectorAll('#diff-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.diff === gameConfig.difficulty));
    mp.updateHostSettings(collectHostSettings());
  });
  mpTimeSelect?.addEventListener('change', () => {
    if (!mp.isHost()) return;
    const v = mpTimeSelect.value;
    if (v === 'dynamic') {
      gameConfig.timeMode = 'dynamic';
      applyEnvironment(gameConfig.timeOfDay, gameConfig.weather, true);
    } else {
      gameConfig.timeMode = 'manual';
      applyEnvironment(v, gameConfig.weather);
    }
    mp.updateHostSettings(collectHostSettings());
  });
  mpWeatherSelect?.addEventListener('change', () => {
    if (!mp.isHost()) return;
    const v = mpWeatherSelect.value;
    if (v === 'dynamic') {
      gameConfig.weatherMode = 'dynamic';
      applyEnvironment(gameConfig.timeOfDay, resolveRegionWeather(lastNear));
    } else {
      gameConfig.weatherMode = 'manual';
      applyEnvironment(gameConfig.timeOfDay, v);
    }
    mp.updateHostSettings(collectHostSettings());
  });

  document.getElementById('mp-copy-link').addEventListener('click', async () => {
    const link = mp.getInviteUrl(track.mapId);
    try {
      await navigator.clipboard.writeText(link);
      showToast(`Link room disalin: ${mp.getRoomCode()} (${getMapMeta(track.mapId).name})`);
    } catch {
      showToast(`Kode room: ${mp.getRoomCode()}`);
    }
  });
  document.getElementById('mp-leave-btn').addEventListener('click', () => {
    mp.leaveRoom();
    clearRemotePeers();
    mpFinishResults.clear();
    mpActiveRace = false;
  });
  mpStartBtn.addEventListener('click', () => {
    if (!mp.isHost()) return;
    const players = mp.getPlayers();
    const payload = {
      settings: collectHostSettings(),
      fillAi: mpFillAiChk.checked,
      players,
    };
    mp.hostStartRace(payload);
    mpModal.classList.add('hidden');
    beginRaceInternal({ isMultiplayer: true, mpPayload: payload });
  });

  // Auto-open Mabar modal if URL has ?room=CODE invite link (skip if auto-resuming after map switch)
  const inviteRoom = normalizeRoomCode(urlParams.get('room'));
  if (inviteRoom.length >= 4 && !sessionStorage.getItem('apexia_mp_resume')) {
    mpCodeInput.value = inviteRoom;
    setTimeout(() => { mpModal.classList.remove('hidden'); }, 350);
  }

  function getCombinedStandings() {
    const meta = getCarMeta(gameConfig.carId);
    const myId = mpActiveRace ? mp.getMyId() : meta.id;
    const myName = mpActiveRace ? `${getMyPlayerName()}` : meta.name;
    const myAuth = mpActiveRace ? mpFinishResults.get(myId) : null;
    const entries = [
      {
        id: myId,
        name: myName,
        accent: meta.accent,
        isPlayer: true,
        progress: state.totalProgress,
        finished: Boolean(state.finished || myAuth?.finished),
        finishTime: myAuth?.finishTime || state.finishTime,
      },
    ];
    if (mpActiveRace) {
      const seenIds = new Set(entries.map((e) => e.id));
      for (const rp of remotePeers.values()) {
        const auth = mpFinishResults.get(rp.id);
        seenIds.add(rp.id);
        entries.push({
          id: rp.id,
          name: rp.name,
          accent: rp.accent,
          isPlayer: false,
          isHuman: true,
          progress: Math.max(rp.totalProgress || 0, auth?.totalProgress || 0),
          finished: Boolean(rp.finished || auth?.finished),
          finishTime: auth?.finishTime || rp.finishTime || 0,
        });
      }
      // Include any authoritative finished players even if they disconnected after crossing!
      for (const auth of mpFinishResults.values()) {
        if (seenIds.has(auth.id)) continue;
        seenIds.add(auth.id);
        entries.push({
          id: auth.id,
          name: auth.name,
          accent: auth.accent,
          isPlayer: false,
          isHuman: true,
          progress: auth.totalProgress || getFinishProgress(),
          finished: true,
          finishTime: auth.finishTime,
        });
      }
    }
    if (!mpActiveRace || mp.getFillAi()) {
      for (const r of aiCtrl.racers) {
        const auth = mpActiveRace ? mpFinishResults.get(r.id) : null;
        entries.push({
          id: r.id,
          name: mpActiveRace ? `${r.name} [AI]` : r.name,
          accent: r.accent,
          isPlayer: false,
          progress: r.totalProgress,
          finished: Boolean(r.finished || auth?.finished),
          finishTime: auth?.finishTime || r.finishTime || 0,
        });
      }
    }
    entries.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
    return entries;
  }

  function startRace() {
    if (mp.isActive() && mp.isHost()) {
      mpStartBtn.click();
      return;
    }
    if (mp.isActive() && mp.isGuest()) {
      showToast('Menunggu Host memulai ulang balapan');
      return;
    }
    mpActiveRace = false;
    mpFinishResults.clear();
    clearRemotePeers();
    beginRaceInternal({ isMultiplayer: false });
  }

  function beginRaceInternal({ isMultiplayer = false, mpPayload = null } = {}) {
  mpActiveRace = Boolean(isMultiplayer);
  mpFinishResults.clear();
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
  applyTransmission(gameConfig.transmission);

  if (mpActiveRace && mpPayload) {
    const myId = mp.getMyId();
    const list = mpPayload.players || [];
    const wantAi = Boolean(mpPayload.fillAi);
    aiCtrl.setVisible(wantAi && gameConfig.raceMode !== 'free');
    clearRemotePeers();

    list.forEach((p, idx) => {
      if (p.id === myId) {
        // Place local player in assigned MP grid slot
        const gSlot = MP_GRID_SLOTS[idx % MP_GRID_SLOTS.length];
        const sp = track.samples[0];
        const near = track.findNearest(sp.x + sp.tx * gSlot.dist + sp.rx * gSlot.lat, sp.z + sp.tz * gSlot.dist + sp.rz * gSlot.lat, 0);
        state.x = near.px + near.rx * gSlot.lat;
        state.z = near.pz + near.rz * gSlot.lat;
        state.y = near.py;
        state.smoothY = near.py;
        state.yaw = Math.atan2(near.tx, near.tz);
      } else {
        ensureRemotePeerEntity(p, idx);
      }
    });
  } else {
    aiCtrl.setVisible(gameConfig.raceMode !== 'free');
  }

  snapCameraBehindCar();

  const meta = getCarMeta(gameConfig.carId);
  const aiCount = (!mpActiveRace || mp.getFillAi()) ? aiCtrl.racers.length : 0;
  const totalRacers = mpActiveRace ? ((mpPayload?.players?.length || 1) + aiCount) : (1 + aiCount);
  hudMeta.textContent =
    mpActiveRace ? `Mabar ${mp.getRoomCode()} • ${totalRacers} pembalap` :
    gameConfig.raceMode === 'sprint' ? `Sprint Sektor 1 • ${SPRINT_KM} km vs ${aiCount} AI` :
    gameConfig.raceMode === 'race1' ? `1 Lap • ${track.totalKm.toFixed(1)} km vs ${aiCount} AI` :
    `Free Drive • ${track.totalKm.toFixed(1)} km`;
  hudPosBadge.classList.toggle('hidden', gameConfig.raceMode === 'free');
  hudStandings.classList.toggle('hidden', gameConfig.raceMode === 'free');
  hudCarName.textContent = mpActiveRace ? `${getMyPlayerName()} • ${meta.name}` : meta.name;
  const posTotalEl = hudPosBadge.querySelector('.pos-total');
  if (posTotalEl) posTotalEl.textContent = `/${totalRacers}`;
  standingsTick = 5;

  if (gameConfig.raceMode === 'free') {
    appPhase = 'racing';
    showToast(`Free Drive • ${gameConfig.transmission === 'manual' ? 'Manual (Q/E)' : 'Matic'} • SHIFT NOS`);
    return;
  }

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
      showToast(gameConfig.transmission === 'manual' ? 'GAS! Q/E ganti gigi • SHIFT NOS' : 'GAS! Tahan SHIFT untuk NOS!');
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
  resetTouchInputs();
  appPhase = 'paused';
  pauseModal.classList.remove('hidden');
  draftPill.classList.remove('show');
}

function resumeGame() {
  if (appPhase !== 'paused') return;
  pauseModal.classList.add('hidden');
  appPhase = 'racing';
}

function renderFinishModal() {
  const standings = getCombinedStandings();
  const myRank = standings.findIndex((s) => s.isPlayer) + 1;

  document.getElementById('finish-kicker').textContent =
    gameConfig.raceMode === 'sprint'
      ? `SPRINT ${SPRINT_KM} KM SELESAI`
      : `BALAP 1 LAP (${track.totalKm.toFixed(1)} KM) SELESAI`;
  document.getElementById('finish-title').textContent =
    myRank === 1 ? 'JUARA! POSISI 1' : `POSISI ${myRank} / ${standings.length}`;
  document.getElementById('finish-time').textContent = fmtTimeMs(state.finishTime);
  document.getElementById('finish-topspeed').textContent = `${Math.round(state.topSpeedKmh)} km/j`;
  document.getElementById('finish-diff').textContent = (DIFFICULTY_CFG[gameConfig.difficulty] || DIFFICULTY_CFG.pro).label;

  const tableEl = document.getElementById('finish-table');
  tableEl.innerHTML = '';
  const targetProg = getFinishProgress();
  standings.forEach((row, idx) => {
    let gap;
    if (row.finished) {
      gap = idx === 0
        ? fmtTimeMs(row.finishTime)
        : `+${Math.max(0.1, row.finishTime - standings[0].finishTime).toFixed(1)} dtk`;
    } else {
      const remKm = Math.max(0, (targetProg - row.progress) / 1000);
      gap = `Sisa ${remKm.toFixed(2)} km`;
    }
    const div = document.createElement('div');
    div.className = `ft-row${row.isPlayer ? ' me' : ''}`;
    div.innerHTML = `<span>#${idx + 1}</span><span class="ft-name"><span class="st-dot" style="background:${row.accent}"></span>${row.name}${row.isPlayer ? ' (Kamu)' : ''}</span><span>${gap}</span>`;
    tableEl.appendChild(div);
  });
  return myRank;
}

function finishRace() {
  if (state.finished) return;
  state.finished = true;
  state.finishTime = state.raceClock;
  appPhase = 'finished';

  if (mpActiveRace) {
    const meta = getCarMeta(gameConfig.carId);
    const finishPayload = {
      id: mp.getMyId(),
      name: getMyPlayerName(),
      accent: meta.accent,
      finishTime: state.finishTime,
      topSpeedKmh: state.topSpeedKmh,
      totalProgress: Math.max(state.totalProgress, getFinishProgress()),
    };
    recordFinishEntry(finishPayload);
    // Reliable immediate broadcast (NOT throttled!) so every peer receives our exact finish!
    mp.sendFinish(finishPayload);
    mp.sendRaceState({
      x: state.x, y: state.smoothY, z: state.z,
      yaw: state.yaw, pitch: state.smoothPitch, roll: state.smoothRoll,
      speed: state.speed, steer: state.steer,
      braking: state.braking, nosActive: false,
      totalProgress: finishPayload.totalProgress,
      finished: true, finishTime: state.finishTime,
    }, true);
    if (mp.isHost()) {
      mp.hostSendResults(buildAuthoritativeResultsList());
    }
  }

  const myRank = renderFinishModal();

  finishModal.classList.remove('hidden');
  touchControlsEl.classList.add('hidden');
  resetTouchInputs();
  wrongWayEl.classList.add('hidden');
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
    camera.near = camMode === 'cockpit' ? 0.08 : 0.8;
    camera.updateProjectionMatrix();
    showToast('Drive Mode — WASD / Panah • SHIFT NOS');
  }
}

function setCameraMode(next) {
  camMode = ['chase', 'cockpit', 'hood', 'heli'].includes(next) ? next : 'chase';
  btnChase.classList.toggle('active', camMode === 'chase');
  btnCockpit?.classList.toggle('active', camMode === 'cockpit');
  btnHood.classList.toggle('active', camMode === 'hood');
  btnHeli.classList.toggle('active', camMode === 'heli');
  if (playerCar && playerCar.setCockpitMode) {
    playerCar.setCockpitMode(camMode === 'cockpit');
  }
  if (mode === 'orbit') {
    setMode('drive');
  } else {
    camera.near = camMode === 'cockpit' ? 0.08 : 0.8;
    camera.updateProjectionMatrix();
  }
  if (camMode === 'cockpit') {
    showToast('Kamera Cockpit (Dalam Mobil) • C untuk ganti');
  }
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
  state.gear = 1;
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
    if (mp.isActive() && mp.isGuest()) {
      showToast('Hanya Host yang dapat mengubah mode balap');
      return;
    }
    gameConfig.raceMode = p.dataset.mode;
    saveSettings();
    document.querySelectorAll('#mode-pills .pill').forEach((x) => x.classList.toggle('active', x === p));
    updateMenuCarUI();
    if (mp.isActive() && mp.isHost()) mp.updateHostSettings(collectHostSettings());
  });
});

document.querySelectorAll('#trans-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    if (mp.isActive() && mp.isGuest()) {
      showToast('Hanya Host yang dapat mengubah transmisi');
      return;
    }
    applyTransmission(p.dataset.trans);
    if (mp.isActive() && mp.isHost()) mp.updateHostSettings(collectHostSettings());
  });
});

document.querySelectorAll('#diff-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    if (mp.isActive() && mp.isGuest()) {
      showToast('Hanya Host yang dapat mengubah kesulitan AI');
      return;
    }
    gameConfig.difficulty = p.dataset.diff;
    saveSettings();
    document.querySelectorAll('#diff-pills .pill').forEach((x) => x.classList.toggle('active', x === p));
    if (mp.isActive() && mp.isHost()) mp.updateHostSettings(collectHostSettings());
  });
});

document.querySelectorAll('#time-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    if (mp.isActive() && mp.isGuest()) {
      showToast('Hanya pembuat room (Host) yang dapat mengubah waktu');
      return;
    }
    const val = p.dataset.time;
    if (val === 'dynamic') {
      gameConfig.timeMode = 'dynamic';
      applyEnvironment(gameConfig.timeOfDay, gameConfig.weather, true);
      showToast('Waktu Dinamis aktif: Pagi → Siang → Sore → Malam');
    } else {
      gameConfig.timeMode = 'manual';
      applyEnvironment(val, gameConfig.weather);
    }
    if (mp.isActive() && mp.isHost()) {
      mp.updateHostSettings(collectHostSettings());
    }
  });
});

document.querySelectorAll('#weather-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    if (mp.isActive() && mp.isGuest()) {
      showToast('Hanya pembuat room (Host) yang dapat mengubah cuaca');
      return;
    }
    const val = p.dataset.weather;
    if (val === 'dynamic') {
      gameConfig.weatherMode = 'dynamic';
      applyEnvironment(gameConfig.timeOfDay, resolveRegionWeather(lastNear));
      showToast('Cuaca Dinamis aktif: Cerah → Kabut → Hujan → Salju → Pantai Cerah');
    } else {
      gameConfig.weatherMode = 'manual';
      applyEnvironment(gameConfig.timeOfDay, val);
    }
    if (mp.isActive() && mp.isHost()) {
      mp.updateHostSettings(collectHostSettings());
    }
  });
});

document.querySelectorAll('#gfx-pills .pill, #pause-gfx-pills .pill').forEach((p) => {
  p.addEventListener('click', () => {
    sound.unlock();
    applyGraphics(p.dataset.gfx);
    showToast(`Grafis: ${p.dataset.gfx === 'low' ? 'Rendah (Cepat)' : p.dataset.gfx === 'high' ? 'Tinggi' : 'Sedang'}`);
  });
});

btnStartRace.addEventListener('click', startRace);
document.getElementById('menu-controls-btn').addEventListener('click', () => controlsModal.classList.remove('hidden'));
document.getElementById('controls-close').addEventListener('click', () => controlsModal.classList.add('hidden'));
document.getElementById('menu-orbit-btn').addEventListener('click', openOrbitPreview);
btnFullscreen.addEventListener('click', toggleFullscreen);
menuFullscreenBtn.addEventListener('click', toggleFullscreen);
pauseFullscreenBtn.addEventListener('click', toggleFullscreen);

// HUD quick toggles
btnOrbit.addEventListener('click', () => setMode(mode === 'orbit' ? 'drive' : 'orbit'));
btnChase.addEventListener('click', () => setCameraMode('chase'));
btnCockpit?.addEventListener('click', () => setCameraMode('cockpit'));
btnHood.addEventListener('click', () => setCameraMode('hood'));
btnHeli.addEventListener('click', () => setCameraMode('heli'));
btnTime.addEventListener('click', () => {
  if (mpActiveRace || (mp.isActive() && mp.isGuest())) {
    showToast('Waktu terkunci selama balapan Mabar');
    return;
  }
  if (gameConfig.timeMode === 'dynamic') {
    showToast('Waktu Dinamis terkunci — ubah dari Menu Utama');
    return;
  }
  const next = TIME_ORDER[(TIME_ORDER.indexOf(gameConfig.timeOfDay) + 1) % TIME_ORDER.length];
  applyEnvironment(next, gameConfig.weather);
  showToast(`Waktu: ${TIME_LABELS[next]}`);
});
btnWeather.addEventListener('click', () => {
  if (mpActiveRace || (mp.isActive() && mp.isGuest())) {
    showToast('Cuaca terkunci selama balapan Mabar');
    return;
  }
  if (gameConfig.weatherMode === 'dynamic') {
    showToast('Cuaca Dinamis terkunci — ubah dari Menu Utama');
    return;
  }
  const next = WEATHER_ORDER[(WEATHER_ORDER.indexOf(gameConfig.weather) + 1) % WEATHER_ORDER.length];
  applyEnvironment(gameConfig.timeOfDay, next);
  showToast(`Cuaca: ${WEATHER_LABELS[next]}`);
});
btnGearMode.addEventListener('click', () => {
  if (mpActiveRace || (mp.isActive() && mp.isGuest())) {
    showToast('Transmisi mengikuti setelan Host selama Mabar');
    return;
  }
  const next = gameConfig.transmission === 'manual' ? 'auto' : 'manual';
  applyTransmission(next);
  showToast(`Transmisi: ${next === 'manual' ? 'Manual (Q/E)' : 'Otomatis (Matic)'}`);
});
btnAudio.addEventListener('click', () => {
  sound.unlock();
  const next = !sound.isMuted();
  sound.setMuted(next);
  btnAudio.classList.toggle('active', !next);
  btnAudio.textContent = next ? 'Bisu' : 'Suara';
});
btnAudio.classList.add('active');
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

minimapCanvas.addEventListener('click', (e) => {
  if (minimapMode !== 'full' || (gameConfig.raceMode !== 'free' && mode !== 'orbit')) return;
  const rect = minimapCanvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const { ox, oz, s } = getMinimapTransform(rect.width, rect.height);
  const near = track.findNearest((mx - ox) / s, (my - oz) / s);
  teleportToSample(near.index);
});

btnMinimapMode.addEventListener('click', () => { sound.unlock(); cycleMinimapMode(); });
btnMinimapShow.addEventListener('click', () => { sound.unlock(); cycleMinimapMode(); });

btnMenuSettings.addEventListener('click', () => {
  sound.unlock();
  menuSetupDrawer.classList.remove('hidden');
});
btnDrawerClose.addEventListener('click', () => menuSetupDrawer.classList.add('hidden'));
btnDrawerDone.addEventListener('click', () => {
  menuSetupDrawer.classList.add('hidden');
  updateQuickSummary();
});
menuSetupDrawer.addEventListener('click', (e) => {
  if (e.target === menuSetupDrawer) menuSetupDrawer.classList.add('hidden');
});

// =============================================================================
// 6. Camera Helpers
// =============================================================================
const smoothCamPos = new THREE.Vector3();
const smoothLookAt = new THREE.Vector3();
let menuOrbitAngle = 0.45;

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
// 7. Driving Physics (NOS + Manual / Matic Gearbox)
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

  // Slipstream drafting behind AI cars
  state.drafting = gameConfig.raceMode !== 'free' && state.speed > 28 && aiCtrl.isDrafting(state);

  // NOS / Turbo activation & recharge
  if (nosWant && state.nos > 1.5 && brake < 0.2) {
    state.nosActive = true;
    state.nos = Math.max(0, state.nos - (22 / meta.nosMul) * dt);
  } else {
    state.nosActive = false;
    const baseRegen = 4.2 + (Math.abs(state.speed) > 25 ? 2.0 : 0);
    const driftRegen = (handbrake || (Math.abs(state.steer) > 0.28 && Math.abs(state.speed) > 25)) ? 10.5 : 0;
    const draftRegen = state.drafting ? 12.0 : 0;
    state.nos = Math.min(100, state.nos + (baseRegen + driftRegen + draftRegen) * meta.nosMul * dt);
  }

  // Slippery road grip & track hazard (rain puddles / snow drifts)
  state.onHazard = worldBundle.isOnRoadHazard(state.x, state.z);
  const weatherGrip =
    gameConfig.weather === 'snow' ? (state.onHazard ? 0.50 : 0.68) :
    gameConfig.weather === 'rain' ? (state.onHazard ? 0.60 : 0.78) : 1.0;

  const curKmh = Math.abs(state.speed) * 3.6;
  const baseMaxMs = meta.maxSpeedKmh / 3.6;
  let maxMs = state.nosActive ? (meta.nosSpeedKmh / 3.6) : baseMaxMs;
  const effectiveThrottle = state.nosActive ? Math.max(1, throttle) : throttle;

  // Manual vs Automatic gearbox physics
  let gearTorqueMul = 1.0;
  if (gameConfig.transmission === 'manual' && state.speed >= 0) {
    const gMin = state.gear === 1 ? 0 : GEAR_MAX_KMH[state.gear - 1] * 0.55;
    const gMax = state.gear === 7
      ? (state.nosActive ? meta.nosSpeedKmh : meta.maxSpeedKmh)
      : GEAR_MAX_KMH[state.gear] * (state.nosActive ? 1.12 : 1.0);
    const gMaxMs = gMax / 3.6;
    maxMs = Math.min(maxMs, gMaxMs);

    state.rpm = Math.max(0.18, Math.min(1.0, (curKmh - gMin * 0.6) / Math.max(25, gMax - gMin * 0.6)));
    if (curKmh < gMin * 0.72) gearTorqueMul = state.nosActive ? 0.96 : 0.45;
    else gearTorqueMul = 1.18 - (state.gear - 1) * 0.05;
    if (state.nosActive) gearTorqueMul = Math.max(gearTorqueMul, 0.98);

    if (state.speed > gMaxMs) {
      state.speed -= Math.min(state.speed - gMaxMs, 18 * dt);
      gearTorqueMul = 0;
    }
  } else {
    state.gear = autoSpeedToGear(curKmh);
    const prev = state.gear === 1 ? 0 : GEAR_MAX_KMH[state.gear - 1];
    state.rpm = Math.max(0.2, Math.min(1.0, (curKmh - prev) / Math.max(25, GEAR_MAX_KMH[state.gear] - prev)));
  }

  // Steering response + slippery oversteer slide in rain/snow!
  const targetSteer = steerInput * Math.max(0.32, 1.0 - (Math.abs(state.speed) / (meta.nosSpeedKmh / 3.6)) * 0.60);
  const steerResp = 10 * meta.gripMul * (gameConfig.weather === 'snow' ? 0.62 : gameConfig.weather === 'rain' ? 0.76 : 1.0);
  state.steer += (targetSteer - state.steer) * Math.min(1, dt * steerResp);

  // Subtle lateral slide momentum so rain puddles & snow drifts feel genuinely slippery
  const isSlippery = gameConfig.weather === 'rain' || gameConfig.weather === 'snow';
  if (isSlippery && Math.abs(state.speed) > 16) {
    const slidePush = state.steer * (state.onHazard ? 0.95 : 0.42) * (Math.abs(state.speed) / 80);
    state.slipYaw += (slidePush - state.slipYaw) * Math.min(1, dt * (state.onHazard ? 4.2 : 2.2));
  } else {
    state.slipYaw *= Math.max(0, 1 - 6.5 * dt);
  }

  // Acceleration / Drag — dedicated punchy NOS jet thrust across ALL speeds (low, mid, and high!)
  const sr = Math.abs(state.speed) / Math.max(10, maxMs);
  const baseAccel = 15.0 * meta.accelMul * gearTorqueMul;
  const engineAccel = baseAccel * Math.max(0.28, 1 - 0.64 * sr * sr);
  const nosThrust = state.nosActive ? (22.5 * meta.nosMul * (0.85 + 0.30 * (1 - Math.min(1, sr)))) : 0;
  const accel = engineAccel + nosThrust;
  if (effectiveThrottle > 0) {
    state.speed += accel * effectiveThrottle * dt;
  } else {
    const drag = 0.28 + sr * sr * 4.5;
    state.speed -= Math.sign(state.speed) * Math.min(Math.abs(state.speed), drag * dt);
  }

  if (!state.nosActive && state.speed > baseMaxMs) {
    state.speed -= Math.min(state.speed - baseMaxMs, 11.5 * dt);
  }

  // Realistic LESS-sensitive progressive braking (ramping smoothly instead of instant lock-up!)
  if (brake > 0) {
    state.brakeHold = Math.min(1.0, state.brakeHold + dt * 2.1);
    const progBrake = (0.35 + 0.65 * state.brakeHold) * brake;
    if (state.speed > 1.0) state.speed -= 14.2 * weatherGrip * progBrake * dt;
    else state.speed -= 9.5 * progBrake * dt;
  } else {
    state.brakeHold = Math.max(0, state.brakeHold - dt * 4.5);
  }
  if (handbrake) state.speed *= Math.max(0, 1 - (1.35 * weatherGrip) * dt);
  // Smooth gradual off-road deceleration (ramps gently over ~1.8s based on dirt depth — never an abrupt slam!)
  if (state.onGrass) {
    state.offRoadTime = Math.min(1.0, state.offRoadTime + dt * 0.56);
    if (!state.nosActive && state.speed > 18) {
      const offDepth = Math.max(0.25, Math.min(1.0, (lastNear.absDist - ROAD_WIDTH * 0.5) / 5.5));
      const dirtDrag = (0.09 + 0.34 * state.offRoadTime) * offDepth;
      state.speed *= Math.max(0, 1 - dirtDrag * dt);
    }
  } else {
    state.offRoadTime = Math.max(0, state.offRoadTime - dt * 2.2);
  }

  state.speed = Math.max(-22, Math.min(meta.nosSpeedKmh / 3.6, state.speed));
  state.topSpeedKmh = Math.max(state.topSpeedKmh, Math.abs(state.speed) * 3.6);

  const speedFactor = Math.min(1, Math.abs(state.speed) / 14);
  const turnSign = state.speed >= -0.2 ? 1 : -1;
  const turnRate = (state.steer + state.slipYaw * 0.45) * 1.65 * meta.gripMul * weatherGrip * speedFactor * turnSign * (handbrake ? 1.4 : 1.0);
  state.yaw += turnRate * dt;

  // Apply gentle lateral drift vector when slipping on rain/snow
  const moveYaw = state.yaw - state.slipYaw * (isSlippery ? 0.24 : 0.0);
  state.x += Math.sin(moveYaw) * state.speed * dt;
  state.z += Math.cos(moveYaw) * state.speed * dt;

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

  // Bulletproof monotonic checkpoint lap & progress tracking (zero reverse-finish exploit!)
  const T = track.totalMeters;
  if (state.lastTrackDist > 0 || near.sector !== state.lastSector) {
    // Dynamic Biome Weather automatic transitions (only when Dinamis mode selected in menu!)
    if (gameConfig.weatherMode === 'dynamic') {
      const regionW = resolveRegionWeather(near);
      if (regionW !== gameConfig.weather) {
        applyEnvironment(gameConfig.timeOfDay, regionW, true); // SMOOTH gradual weather ramp!
        const bName = BIOME_LABELS[near.biome] || track.sectors[near.sector].name;
        showToast(`${bName} • Cuaca: ${WEATHER_LABELS[regionW]}`);
      }
    }
  }
  if (state.checkpoint === 0 && near.trackDist >= T * 0.25 && near.trackDist < T * 0.55) {
    state.checkpoint = 1;
  } else if (state.checkpoint === 1 && near.trackDist >= T * 0.50 && near.trackDist < T * 0.80) {
    state.checkpoint = 2;
  } else if (state.checkpoint === 2 && near.trackDist >= T * 0.75) {
    state.checkpoint = 3;
  } else if (state.checkpoint === 3 && near.trackDist < T * 0.15) {
    state.lap += 1;
    state.checkpoint = 0;
    state.lapTime = 0;
    if (gameConfig.raceMode !== 'race1') showToast(`Lap ${state.lap - 1} selesai!`);
  } else if (near.sector !== state.lastSector && !(state.checkpoint === 0 && near.trackDist > T * 0.80)) {
    showToast(`${track.sectors[near.sector].code} • ${track.sectors[near.sector].name}`);
  }
  state.lastTrackDist = near.trackDist;
  const lapDist = (state.checkpoint === 0 && near.trackDist > T * 0.80)
    ? (near.trackDist - T) // reversed behind Start/Finish = negative progress!
    : near.trackDist;
  state.totalProgress = (state.lap - 1) * T + lapDist;
  state.lastSector = near.sector;

  // Wrong-Way detection
  const headingDot = Math.sin(state.yaw) * near.tx + Math.cos(state.yaw) * near.tz;
  if (headingDot < -0.35 && Math.abs(state.speed) > 1.5) {
    state.wrongWayTimer += dt;
  } else if (state.speed < -2.0 && headingDot > 0.2) {
    state.wrongWayTimer += dt * 0.8;
  } else {
    state.wrongWayTimer = Math.max(0, state.wrongWayTimer - dt * 2.5);
  }
  wrongWayEl.classList.toggle('hidden', state.wrongWayTimer < 0.35);

  state.raceClock += dt;
  if (Math.abs(state.speed) > 0.5 || state.lapTime > 0) state.lapTime += dt;

  const finishProg = getFinishProgress();
  if (finishProg > 0 && state.raceClock >= 8.0 && state.totalProgress >= finishProg && !state.finished) {
    finishRace();
  }

  return { near, throttle: effectiveThrottle > 0, slip: Math.abs(state.steer) * (Math.abs(state.speed) / 50) + (handbrake ? 0.8 : 0) };
}

// =============================================================================
// 8. Minimap & Floating AI Tags
// =============================================================================
function getMinimapTransform(w, h) {
  const pad = 12;
  const s = Math.min((w - pad * 2) / track.bounds.width, (h - pad * 2) / track.bounds.depth);
  const ox = w * 0.5 - ((track.bounds.minX + track.bounds.maxX) * 0.5) * s;
  const oz = h * 0.5 - ((track.bounds.minZ + track.bounds.maxZ) * 0.5) * s;
  return { ox, oz, s };
}

function drawMinimap() {
  if (minimapMode === 'hidden') return;
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const ctx = minimapCtx;
  ctx.clearRect(0, 0, w, h);

  const isFollow = minimapMode === 'follow' || minimapMode === 'zoom';
  const fx = Math.sin(state.yaw);
  const fz = Math.cos(state.yaw);
  const rx = -fz;
  const rz = fx;
  const followScale = minimapMode === 'zoom' ? Math.min(w, h) / 760 : Math.min(w, h) / 1900;
  const { ox, oz, s } = getMinimapTransform(w, h);

  const toScreen = (wx, wz) => {
    if (!isFollow) return [ox + wx * s, oz + wz * s];
    const dx = wx - state.x;
    const dz = wz - state.z;
    return [w * 0.5 + (dx * rx + dz * rz) * followScale, h * 0.5 - (dx * fx + dz * fz) * followScale];
  };

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (isFollow) {
    const r = Math.min(w, h) * 0.47;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2);
    ctx.clip();
  }

  // Subtle swamp basin + winding river overlay for valley maps (Map 2)
  if (track.isValleyMap && track.riverPoints && track.riverPoints.length > 1) {
    ctx.save();
    ctx.beginPath();
    track.riverPoints.forEach((rp, idx) => {
      const [px, py] = toScreen(rp.x, rp.z);
      if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.55)';
    ctx.lineWidth = isFollow ? (minimapMode === 'zoom' ? 12 : 7) : 4.2;
    ctx.stroke();
    ctx.restore();
  }

  const haloW = isFollow ? (minimapMode === 'zoom' ? 11.5 : 8.5) : 7.8;
  const roadW = isFollow ? (minimapMode === 'zoom' ? 6.2 : 4.4) : 3.6;

  // High-contrast dark halo pass (guarantees crystal clarity WITHOUT any box/border!)
  ctx.beginPath();
  for (let i = 0; i < track.count; i += 2) {
    const pt = track.samples[i];
    const [x, y] = toScreen(pt.x, pt.z);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = 'rgba(4, 8, 16, 0.85)';
  ctx.lineWidth = haloW;
  ctx.stroke();

  // Vibrant sector-colored road ribbon pass
  for (let i = 0; i < track.count; i += 2) {
    const a = track.samples[i];
    const b = track.samples[(i + 2) % track.count];
    const [ax, ay] = toScreen(a.x, a.z);
    const [bx, by] = toScreen(b.x, b.z);
    if (isFollow && (Math.abs(ax - w * 0.5) > w * 0.8 && Math.abs(bx - w * 0.5) > w * 0.8)) continue;
    if (isFollow && (Math.abs(ay - h * 0.5) > h * 0.8 && Math.abs(by - h * 0.5) > h * 0.8)) continue;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.strokeStyle = track.sectors[a.sector].color;
    ctx.lineWidth = roadW;
    ctx.stroke();
  }

  // Crisp Start/Finish marker bar
  const sf = track.samples[0];
  const [sfx, sfy] = toScreen(sf.x, sf.z);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#080d17';
  ctx.lineWidth = 1.4;
  ctx.fillRect(sfx - 2.5, sfy - 4.5, 5, 9);
  ctx.strokeRect(sfx - 2.5, sfy - 4.5, 5, 9);

  if (gameConfig.raceMode !== 'free') {
    if (!mpActiveRace || mp.getFillAi()) {
      for (const r of aiCtrl.racers) {
        const [ax, ay] = toScreen(r.x, r.z);
        ctx.beginPath();
        ctx.arc(ax, ay, isFollow ? 4.4 : 3.6, 0, Math.PI * 2);
        ctx.fillStyle = r.accent;
        ctx.fill();
        ctx.strokeStyle = '#080d17';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
    if (mpActiveRace) {
      for (const rp of remotePeers.values()) {
        const [px, py] = toScreen(rp.x, rp.z);
        ctx.beginPath();
        ctx.arc(px, py, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = rp.accent;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  // Player heading chevron (points straight UP in Follow/Zoom, true heading in Full!)
  const [cx, cy] = isFollow ? [w * 0.5, h * 0.5] : toScreen(state.x, state.z);
  ctx.save();
  ctx.translate(cx, cy);
  if (!isFollow) ctx.rotate(-state.yaw + Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(0, -7.5);
  ctx.lineTo(-5.2, 5.2);
  ctx.lineTo(0, 2.4);
  ctx.lineTo(5.2, 5.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Subtle floating North tick on circular follow/zoom radar
  if (isFollow) {
    const r = Math.min(w, h) * 0.45;
    const nx = w * 0.5 + (0 * rx + (-1) * rz) * r;
    const ny = h * 0.5 - (0 * fx + (-1) * fz) * r;
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(0,0,0,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText('N', nx, ny);
    ctx.fillStyle = '#fca5a5';
    ctx.fillText('N', nx, ny);
  }
}

const projVec = new THREE.Vector3();
function updateAiLabels() {
  if (mode === 'orbit' || appPhase === 'menu' || gameConfig.raceMode === 'free' || (mpActiveRace && !mp.getFillAi())) {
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
const _cockpitLook = new THREE.Vector3();

function updateHUD(near) {
  const kmh = Math.round(Math.abs(state.speed) * 3.6);
  hudSpeed.textContent = kmh;
  hudGear.textContent = state.speed < -0.5 ? 'R' : `G${state.gear}`;
  // Drive SVG Analog Speedometer Gauge arc & sweeping needle (-120° -> +120°)
  const gaugeNorm = Math.max(0, Math.min(1, kmh / 450));
  if (gaugeArc) gaugeArc.setAttribute('stroke-dashoffset', (284 * (1 - gaugeNorm)).toFixed(1));
  if (gaugeNeedle) gaugeNeedle.setAttribute('transform', `rotate(${(-120 + gaugeNorm * 240).toFixed(1)} 100 92)`);
  const barPct = gameConfig.transmission === 'manual' ? state.rpm * 100 : Math.min(100, (kmh / 450) * 100);
  hudSpeedFill.style.width = `${Math.max(0, Math.min(100, barPct)).toFixed(1)}%`;
  const needShift = gameConfig.transmission === 'manual' && state.gear < 7 && state.rpm > 0.9;
  hudShiftHint.classList.toggle('hidden', !needShift);

  hudNosPct.textContent = `${Math.round(state.nos)}%`;
  hudNosFill.style.width = `${Math.max(0, Math.min(100, state.nos)).toFixed(1)}%`;
  telemetryPanel.classList.toggle('nos-firing', state.nosActive);
  draftPill.classList.toggle('show', state.drafting && appPhase === 'racing');

  hudTime.textContent = fmtTime(gameConfig.raceMode === 'free' ? state.lapTime : state.raceClock);
  if (gameConfig.raceMode === 'sprint') {
    const progKm = Math.max(0, state.totalProgress) / 1000;
    const pct = Math.max(0, Math.min(100, (state.totalProgress / SPRINT_DISTANCE) * 100));
    hudDist.textContent = `${progKm.toFixed(1)}/${SPRINT_KM} km`;
    hudLap.textContent = `${Math.round(pct)}%`;
  } else if (gameConfig.raceMode === 'race1') {
    const progKm = Math.max(0, state.totalProgress) / 1000;
    hudDist.textContent = `${progKm.toFixed(1)} km`;
    hudLap.textContent = `${Math.min(1, state.lap)}/1`;
  } else {
    hudDist.textContent = `${(Math.max(0, near.trackDist) / 1000).toFixed(1)} km`;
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
    const standings = getCombinedStandings();
    const myPos = standings.findIndex((s) => s.isPlayer) + 1;
    hudPos.textContent = String(myPos);
    hudStandings.innerHTML = standings
      .slice(0, 5)
      .map((s, i) => `<span class="st-item${s.isPlayer ? ' me' : ''}"><span class="st-dot" style="background:${s.accent}"></span>${i + 1}.${s.name.split('-')[0].replace(' [AI]', '')}</span>`)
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
      if (gameConfig.raceMode !== 'free' && (!mpActiveRace || (mp.isHost() && mp.getFillAi()))) {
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

    // Broadcast player state over PeerJS P2P (~18 Hz) + host AI sync (~12 Hz)
    if (mpActiveRace) {
      mp.sendRaceState({
        x: state.x, y: state.smoothY, z: state.z,
        yaw: state.yaw, pitch: state.smoothPitch, roll: state.smoothRoll,
        speed: state.speed, steer: state.steer,
        braking: state.braking, nosActive: state.nosActive,
        totalProgress: state.totalProgress,
        finished: state.finished, finishTime: state.finishTime,
      });
      if (mp.isHost() && mp.getFillAi()) {
        mpAiSyncTick += 1;
        if (mpAiSyncTick % 4 === 0) {
          mp.hostSendAiSync(aiCtrl.racers.map((r) => ({
            id: r.id, x: r.x, y: r.y, z: r.z, yaw: r.yaw, speed: r.speed,
            braking: r.braking, nosActive: r.nosActive,
            totalProgress: r.totalProgress, finished: r.finished, finishTime: r.finishTime,
          })));
        }
      }
    }
  } else if (appPhase === 'finished' && mpActiveRace && mp.isHost() && mp.getFillAi() && gameConfig.raceMode !== 'free') {
    // Keep stepping & syncing AI after Host finishes so guests still see live AI racers!
    state.raceClock += frameDt;
    aiCtrl.step(frameDt, {
      raceActive: true,
      raceClock: state.raceClock,
      difficulty: gameConfig.difficulty,
      playerState: state,
      playerTotalProgress: state.totalProgress,
      finishProgress: getFinishProgress(),
      time: elapsed,
    });
    mpAiSyncTick += 1;
    if (mpAiSyncTick % 4 === 0) {
      mp.hostSendAiSync(aiCtrl.racers.map((r) => ({
        id: r.id, x: r.x, y: r.y, z: r.z, yaw: r.yaw, speed: r.speed,
        braking: r.braking, nosActive: r.nosActive,
        totalProgress: r.totalProgress, finished: r.finished, finishTime: r.finishTime,
      })));
    }
    let anyAiFinished = false;
    for (const r of aiCtrl.racers) {
      if (r.finished && r.finishTime > 0 && !mpFinishResults.has(r.id)) {
        recordFinishEntry({ id: r.id, name: `${r.name} [AI]`, accent: r.accent, finishTime: r.finishTime, totalProgress: r.totalProgress });
        anyAiFinished = true;
      }
    }
    if (anyAiFinished) {
      mp.hostSendResults(buildAuthoritativeResultsList());
      renderFinishModal();
    }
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

  state.nosAmount += ((state.nosActive ? 1 : 0) - state.nosAmount) * (1 - Math.exp(-9 * frameDt));

  // Exact 2-axle road-hugging elevation & pitch (ZERO sinking uphill / floating downhill at 450 km/h!)
  const speedNorm = Math.min(1, Math.abs(state.speed) / MAX_SPEED_MS);
  const fdx = Math.sin(state.yaw);
  const fdz = Math.cos(state.yaw);
  const rearNear = track.findNearest(state.x - fdx * 1.4, state.z - fdz * 1.4, state.sampleIdx);
  const frontNear = track.findNearest(state.x + fdx * 1.4, state.z + fdz * 1.4, state.sampleIdx);
  state.smoothY = Math.max(state.y, 0.5 * (rearNear.py + frontNear.py));
  const exactPitch = -Math.atan2(frontNear.py - rearNear.py, 2.8);
  const targetRoll = (near.banking || 0) * 0.72;
  const suspDamp = 1 - Math.exp(-22 * frameDt);
  state.smoothPitch += (exactPitch - state.smoothPitch) * suspDamp;
  state.smoothRoll += (targetRoll - state.smoothRoll) * suspDamp;

  if (playerCar) {
    state.wheelSpin += (state.speed * frameDt) / (playerCar.tireRadius || 0.36);
    playerCar.root.position.set(state.x, state.smoothY + 0.04, state.z);
    playerCar.root.rotation.order = 'YXZ';
    playerCar.root.rotation.set(state.smoothPitch, state.yaw, state.smoothRoll);
    playerCar.setState(state.steer * 0.55, state.wheelSpin, state.braking, speedNorm, state.nosActive, elapsed);
  }

  worldBundle.update(frameDt, mode === 'orbit' ? null : state);
  if (gameConfig.timeMode === 'dynamic' && worldBundle.getDynamicTimeInfo) {
    const ti = worldBundle.getDynamicTimeInfo();
    applyHeadlightBlend(ti.nightMix, gameConfig.weather);
    if (ti.activeKey && ti.activeKey !== gameConfig.timeOfDay) {
      gameConfig.timeOfDay = ti.activeKey;
      btnTime.textContent = `Auto: ${TIME_LABELS[ti.activeKey]}`;
      updateQuickSummary();
    }
  }
  particles.update(frameDt, state, camera);

  // Smoothly interpolate remote multiplayer players & update their floating name tags
  if (mpActiveRace) {
    const rDamp = 1 - Math.exp(-14 * frameDt);
    const rw = window.innerWidth;
    const rh = window.innerHeight;
    for (const rp of remotePeers.values()) {
      rp.x += (rp.tx - rp.x) * rDamp;
      rp.y += (rp.ty - rp.y) * rDamp;
      rp.z += (rp.tz - rp.z) * rDamp;
      const dYaw = Math.atan2(Math.sin(rp.tyaw - rp.yaw), Math.cos(rp.tyaw - rp.yaw));
      rp.yaw += dYaw * rDamp;
      rp.pitch += (rp.tpitch - rp.pitch) * rDamp;
      rp.roll += (rp.troll - rp.roll) * rDamp;
      rp.wheelSpin += (rp.speed * frameDt) / (rp.model.tireRadius || 0.36);

      rp.model.root.position.set(rp.x, rp.y + 0.04, rp.z);
      rp.model.root.rotation.order = 'YXZ';
      rp.model.root.rotation.set(rp.pitch, rp.yaw, rp.roll);
      rp.model.setState(rp.steer * 0.5, rp.wheelSpin, rp.braking, Math.min(1, Math.abs(rp.speed) / 100), rp.nosActive, elapsed);

      if (rp.tag) {
        const dist = Math.hypot(rp.x - state.x, rp.z - state.z);
        if (mode === 'orbit' || appPhase === 'menu' || dist > 260 || dist < 3.5) {
          rp.tag.style.display = 'none';
        } else {
          projVec.set(rp.x, rp.y + 2.95, rp.z).project(camera);
          if (projVec.z > 1 || projVec.z < -1) {
            rp.tag.style.display = 'none';
          } else {
            const sx = (projVec.x * 0.5 + 0.5) * rw;
            const sy = (-projVec.y * 0.5 + 0.5) * rh;
            rp.tag.style.display = (sx >= -50 && sx <= rw + 50 && sy >= -50 && sy <= rh + 50) ? 'flex' : 'none';
            rp.tag.style.left = `${sx.toFixed(1)}px`;
            rp.tag.style.top = `${sy.toFixed(1)}px`;
          }
        }
      }
    }
  }

  sound.update({
    active: appPhase === 'racing' && mode === 'drive',
    speedKmh: Math.abs(state.speed) * 3.6,
    nosActive: state.nosActive,
    slip: slipVal,
    throttle: throttleOn,
    carId: gameConfig.carId,
    rpm: state.rpm,
  });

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
    camera.lookAt(targetX, state.smoothY - 0.55, targetZ);
    if (playerCar && playerCar.beams) playerCar.beams.forEach((b) => (b.visible = false));
    if (playerCar && playerCar.headSpot) playerCar.headSpot.visible = false;
    if (playerCar && playerCar.roadLightPool) playerCar.roadLightPool.visible = false;
  } else if (mode !== 'orbit' && appPhase !== 'orbit_preview') {
    const inCockpit = camMode === 'cockpit';
    if (playerCar && playerCar.beams) playerCar.beams.forEach((b) => (b.visible = !inCockpit));
    if (playerCar && playerCar.headSpot) playerCar.headSpot.visible = true;
    if (playerCar && playerCar.roadLightPool) playerCar.roadLightPool.visible = true;
    const fwdX = Math.sin(state.yaw);
    const fwdZ = Math.cos(state.yaw);
    const shake = state.nosAmount * (inCockpit ? 0.025 : 0.08);
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    if (inCockpit && playerCar) {
      // Exact driver eye position inside Blender interior (`cockpit_cam` node!)
      const isPortrait = window.innerHeight > window.innerWidth;
      const eyeLocal = playerCar.cockpitOffset || new THREE.Vector3(0, 1.24, -0.11);
      const isF1 = gameConfig.carId === 'apex_09';
      carTargetPos.set(eyeLocal.x, eyeLocal.y + (isF1 ? 0.07 : 0), eyeLocal.z)
        .applyEuler(playerCar.root.rotation).add(playerCar.root.position);
      carTargetPos.x += sx;
      carTargetPos.y += sy;
      _cockpitLook.set(
        eyeLocal.x - state.steer * 0.9,
        eyeLocal.y + (isF1 ? -0.10 : -0.14),
        eyeLocal.z + 24.0
      );
      carLookTarget.copy(_cockpitLook).applyEuler(playerCar.root.rotation).add(playerCar.root.position);
      camera.fov = THREE.MathUtils.lerp(
        camera.fov,
        (isPortrait ? 84 : 66) + speedNorm * 10 + state.nosAmount * 8,
        1 - Math.exp(-8 * frameDt)
      );
    } else if (camMode === 'chase') {
      const isPortrait = window.innerHeight > window.innerWidth;
      const dist = (isPortrait ? 13.0 : 10.2) + speedNorm * 2.2 + state.nosAmount * 1.4;
      const camH = (isPortrait ? 5.0 : 4.0) + speedNorm * 0.35 - (near.ty || 0) * 5.2;
      carTargetPos.set(state.x - fwdX * dist + sx, state.smoothY + camH + sy, state.z - fwdZ * dist);
      carLookTarget.set(state.x + fwdX * 18, state.smoothY + (isPortrait ? 1.0 : 1.5) + (near.ty || 0) * 14, state.z + fwdZ * 18);
      camera.fov = THREE.MathUtils.lerp(
        camera.fov,
        (isPortrait ? 66 : 60) + speedNorm * 13 + state.nosAmount * 12,
        1 - Math.exp(-7 * frameDt)
      );
    } else if (camMode === 'hood') {
      carTargetPos.set(state.x + fwdX * 0.65, state.smoothY + 1.56, state.z + fwdZ * 0.65);
      carLookTarget.set(state.x + fwdX * 42, state.smoothY + 1.35 + (near.ty || 0) * 28, state.z + fwdZ * 42);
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
    if (Math.abs(camera.fov - lastFov) > 0.05) {
      camera.updateProjectionMatrix();
      lastFov = camera.fov;
    }

    const lerpRate = (camMode === 'hood' || camMode === 'cockpit') ? 1 : (1 - Math.exp(-12 * frameDt));
    smoothCamPos.lerp(carTargetPos, lerpRate);
    smoothLookAt.lerp(carLookTarget, lerpRate);
    camera.position.copy(smoothCamPos);
    camera.lookAt(smoothLookAt);
  }

  if (appPhase !== 'menu') {
    updateHUD(near);
    minimapTick += 1;
    if (gameConfig.graphics !== 'low' || minimapTick % 3 === 0) {
      drawMinimap();
    }
    updateAiLabels();
  }

  if (usePostFX && postfx && mode !== 'orbit' && appPhase !== 'orbit_preview') {
    postfx.setSpeedNorm(speedNorm);
    postfx.setNosAmount(state.nosAmount);
    postfx.render();
  } else {
    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
}

function handleViewportResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (postfx) postfx.setSize(w, h);
}
window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => setTimeout(handleViewportResize, 120));
if (window.visualViewport) window.visualViewport.addEventListener('resize', handleViewportResize);
document.addEventListener('fullscreenchange', () => setTimeout(handleViewportResize, 120));

// Debug / QA Hook
window.__CIRCUIT__ = {
  getStats: () => ({
    appPhase,
    carsLoaded,
    carCount: CARS.length,
    mapCount: MAPS.length,
    carId: gameConfig.carId,
    raceMode: gameConfig.raceMode,
    transmission: gameConfig.transmission,
    graphics: gameConfig.graphics,
    gear: state.gear,
    checkpoint: state.checkpoint,
    totalProgress: Math.round(state.totalProgress),
    wrongWay: !wrongWayEl.classList.contains('hidden'),
    timeOfDay: gameConfig.timeOfDay,
    weather: gameConfig.weather,
    weatherMode: gameConfig.weatherMode,
    difficulty: gameConfig.difficulty,
    aiCount: aiCtrl.racers.length,
    nosPct: Math.round(state.nos),
    nosActive: state.nosActive,
    speedKmh: Math.round(Math.abs(state.speed) * 3.6),
    sector: track.sectors[state.lastSector].code,
    totalKm: Number(track.totalKm.toFixed(2)),
    mode,
    camMode,
    cameraNear: camera.near,
    hasCockpitOffset: Boolean(playerCar?.cockpitOffset),
    hasSteerWheel: Boolean(playerCar?.steerWheel),
    mpActiveRace,
    inputs: { ...input },
  }),
  selectPlayerCar,
  startRace,
  showMainMenu,
  openOrbitPreview,
  setMode,
  setCameraMode,
  setEnvironment: applyEnvironment,
  setTransmission: applyTransmission,
  setGraphics: applyGraphics,
  setMinimapMode: applyMinimapMode,
  shiftGear,
  triggerWrongWayTest: () => {
    state.yaw += Math.PI;
    state.speed = 18;
    state.wrongWayTimer = 1.0;
  },
  reverseOverStartTest: () => {
    const s = track.samples[track.count - 1];
    state.x = s.x; state.z = s.z;
    state.sampleIdx = track.count - 1;
    state.lastTrackDist = s.dist;
    state.speed = 12;
  },
  teleportToSample,
  skipCountdownAndBoost: () => {
    clearCountdown();
    appPhase = 'racing';
    input.gas = true;
    input.nos = true;
    state.speed = 82;
    state.gear = 6;
  },
  stopInputs: () => {
    input.gas = false;
    input.nos = false;
    input.brake = false;
  },
  setDriveInputs: (opts = {}) => {
    input.gas = Boolean(opts.gas);
    input.nos = Boolean(opts.nos);
    input.brake = Boolean(opts.brake);
    input.left = Boolean(opts.left);
    input.right = Boolean(opts.right);
  },
  testMpLobbyAndFinish: () => {
    // Open MP modal in simulated Host lobby state to inspect layout & selectors
    mpSetupView.classList.add('hidden');
    mpLobbyView.classList.remove('hidden');
    mpRoomCodeEl.textContent = 'APX92';
    mpFillAiWrap.classList.remove('hidden');
    mpStartBtn.classList.remove('hidden');
    renderMpRoomSettingsUI({ role: 'host', settings: collectHostSettings() });
    mpPlayersList.innerHTML = `<div class="mp-player-row me"><span class="st-dot" style="background:#94f514"></span><span>Hanif • Valkyrie-X</span><span class="mp-badge host">HOST</span></div><div class="mp-player-row"><span class="st-dot" style="background:#ff3040"></span><span>Budi • Rosso-Veloce</span><span class="mp-badge">P2</span></div>`;
    mpModal.classList.remove('hidden');
  },
  testMpFinishOrder: () => {
    // Simulate Player 1 finishing at 24.5s, local Player 2 finishing at 27.8s
    mpActiveRace = true;
    mpFinishResults.clear();
    mpFinishResults.set('peer_p1', { id: 'peer_p1', name: 'Budi', accent: '#ff3040', finishTime: 24.5, totalProgress: getFinishProgress(), finished: true });
    state.raceClock = 27.8;
    state.totalProgress = getFinishProgress();
    state.finished = false;
    finishRace();
    return {
      title: document.getElementById('finish-title').textContent,
      rows: Array.from(document.querySelectorAll('#finish-table .ft-row')).map((el) => el.textContent),
    };
  },
  getCockpitDebug: () => ({
    cockpitOffset: playerCar?.cockpitOffset?.toArray?.() || null,
    steerWheel: Boolean(playerCar?.steerWheel),
    carBoxMinY: playerCar ? Number(playerCar.root.position.y.toFixed(3)) : null,
    camPos: camera.position.toArray().map((v) => Number(v.toFixed(3))),
    camNear: camera.near,
  }),
};

// Hydrate saved mode & difficulty pills so switching maps NEVER resets settings!
document.querySelectorAll('#mode-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.mode === gameConfig.raceMode));
document.querySelectorAll('#diff-pills .pill').forEach((x) => x.classList.toggle('active', x.dataset.diff === gameConfig.difficulty));
applyGraphics(gameConfig.graphics);
applyEnvironment(gameConfig.timeOfDay, gameConfig.weather);
applyTransmission(gameConfig.transmission);
applyMinimapMode(minimapMode);
sound.setCarProfile(gameConfig.carId);
syncFullscreenLabels();
placePlayerAtStart();
initCatalogsAndCars();
requestAnimationFrame(animate);
