// =============================================================================
// Apexia Grand Endurance Circuit (v2 Infield-Weaving Layout)
// Single source of truth for 3D geometry, terrain blending, physics, & minimap.
// Calibrated so a 350 km/h top-speed car completes 1 lap in ~10:00 (600 s).
// =============================================================================

export const CONTROL_POINTS = [
  // S1: Pit Straight (bottom, going RIGHT) -> T1 -> East-South Inner Arena
  { x: 0.34, y: 0.87, e: 12 },   // 0: Start/Finish
  { x: 0.56, y: 0.87, e: 12 },   // 1: Pit Straight mid
  { x: 0.74, y: 0.87, e: 14 },   // 2: T1 Braking zone
  { x: 0.86, y: 0.83, e: 18 },   // 3: T1 Sweeper
  { x: 0.89, y: 0.72, e: 26 },   // 4: Outer East turn-in
  { x: 0.74, y: 0.71, e: 30 },   // 5: Dive into Inner Arena
  { x: 0.61, y: 0.73, e: 24 },   // 6: Arena entry
  { x: 0.57, y: 0.63, e: 28 },   // 7: Inner Arena Hairpin
  { x: 0.71, y: 0.60, e: 38 },   // 8: Arena exit straight
  { x: 0.85, y: 0.59, e: 54 },   // 9: East flank climb

  // S2: Alpine Ridge -> Deep Central Switchback Loop
  { x: 0.91, y: 0.48, e: 88 },   // 10: Outer Alpine climb
  { x: 0.90, y: 0.30, e: 138 },  // 11: East Cliff
  { x: 0.85, y: 0.16, e: 176 },  // 12: Alpine Summit (+176m)
  { x: 0.73, y: 0.13, e: 162 },  // 13: Ridge crest
  { x: 0.68, y: 0.28, e: 124 },  // 14: Dive into Central Switchback
  { x: 0.78, y: 0.38, e: 108 },  // 15: East pocket hairpin
  { x: 0.69, y: 0.49, e: 86 },   // 16: Central Hub apex
  { x: 0.57, y: 0.46, e: 78 },   // 17: Central Hub exit
  { x: 0.57, y: 0.29, e: 104 },  // 18: Climb back north
  { x: 0.52, y: 0.15, e: 132 },  // 19: North-Center Crest

  // S3: Deep Canyon Infield (weaves deep down the middle!)
  { x: 0.40, y: 0.14, e: 118 },  // 20: North-West turn-in
  { x: 0.44, y: 0.34, e: 82 },   // 21: Canyon descent
  { x: 0.48, y: 0.55, e: 52 },   // 22: Parallel infield straight (near S1)
  { x: 0.41, y: 0.69, e: 32 },   // 23: Deepest Center Hairpin
  { x: 0.34, y: 0.53, e: 44 },   // 24: Infield return climb
  { x: 0.29, y: 0.34, e: 66 },   // 25: Canyon exit esses
  { x: 0.30, y: 0.16, e: 78 },   // 26: Back to North ridge

  // S4: Lakeside Outer & West Dip
  { x: 0.17, y: 0.15, e: 54 },   // 27: Banked Carousel entry
  { x: 0.10, y: 0.27, e: 32 },   // 28: Outer lake bend
  { x: 0.20, y: 0.41, e: 24 },   // 29: Lakeside infield dip
  { x: 0.18, y: 0.57, e: 18 },   // 30: West viaduct parallel
  { x: 0.09, y: 0.64, e: 14 },   // 31: Outer SW bend

  // S5: Thunder Straight launch into Start/Finish
  { x: 0.10, y: 0.80, e: 12 },   // 32: Launch corner
  { x: 0.20, y: 0.87, e: 12 },   // 33: Full-throttle straight
];

export const SECTORS = [
  { id: 0, code: 'S1', name: 'Pit & Inner Arena',     color: '#3b82f6', startPt: 0,  endPt: 9  },
  { id: 1, code: 'S2', name: 'Alpine & Central Loop', color: '#22c55e', startPt: 9,  endPt: 19 },
  { id: 2, code: 'S3', name: 'Deep Canyon Infield',   color: '#f59e0b', startPt: 19, endPt: 26 },
  { id: 3, code: 'S4', name: 'Lakeside Dip',          color: '#06b6d4', startPt: 26, endPt: 31 },
  { id: 4, code: 'S5', name: 'Thunder Straight',      color: '#ef4444', startPt: 31, endPt: 34 },
];

export const LANDMARKS = [
  { pt: 0,  label: 'Start / Finish',  kind: 'sf' },
  { pt: 7,  label: 'Inner Arena',     kind: 'arena' },
  { pt: 12, label: 'Alpine Summit',   kind: 'summit' },
  { pt: 16, label: 'Central Hub',     kind: 'hub' },
  { pt: 23, label: 'Canyon Hairpin',  kind: 'hairpin' },
  { pt: 28, label: 'Lakeside Bank',   kind: 'lake' },
  { pt: 33, label: 'Thunder Straight', kind: 'fast' },
];

export const ROAD_WIDTH = 22;         // Playable tarmac width (m) — generous for 350 km/h racing
export const SHOULDER_WIDTH = 8.5;    // Gravel/grass runoff margin each side
export const BARRIER_OFFSET = ROAD_WIDTH * 0.5 + SHOULDER_WIDTH; // Distance from center to guardrail
export const MAX_SPEED_KMH = 350;
export const MAX_SPEED_MS = MAX_SPEED_KMH / 3.6;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

export function buildTrackData(samplesPerSeg = 36) {
  const n = CONTROL_POINTS.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let j = 0; j < samplesPerSeg; j++) {
      const t = j / samplesPerSeg;
      raw.push({
        nx: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        nz: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
        e: catmullRom(p0.e, p1.e, p2.e, p3.e, t),
        ptIndex: i,
      });
    }
  }

  const M = raw.length;
  const rawSegLen = new Float64Array(M);
  let rawTotal = 0;
  for (let i = 0; i < M; i++) {
    const a = raw[i];
    const b = raw[(i + 1) % M];
    const d = Math.hypot(b.nx - a.nx, b.nz - a.nz);
    rawSegLen[i] = d;
    rawTotal += d;
  }

  // Raw curvature (scale-invariant chord scaled with samplesPerSeg)
  const chord = Math.max(4, Math.round(samplesPerSeg * 0.28));
  const rawCurv = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    const prev = raw[(i - chord + M) % M];
    const curr = raw[i];
    const next = raw[(i + chord) % M];
    const v1x = curr.nx - prev.nx, v1z = curr.nz - prev.nz;
    const v2x = next.nx - curr.nx, v2z = next.nz - curr.nz;
    const l1 = Math.hypot(v1x, v1z) || 1e-6;
    const l2 = Math.hypot(v2x, v2z) || 1e-6;
    const dot = Math.max(-1, Math.min(1, (v1x * v2x + v1z * v2z) / (l1 * l2)));
    const cross = v1x * v2z - v1z * v2x;
    const sign = cross >= 0 ? 1 : -1;
    rawCurv[i] = (sign * Math.acos(dot)) / ((l1 + l2) * 0.5);
  }

  // Physics-based speed calibration -> exact ~600s (10:00) at 350 km/h max
  // Hypercar / GT-endurance cornering pace (~200 km/h avg with hairpins & S5 350 km/h straight)
  const V_MIN = 72 / 3.6;
  const A_LAT = 10.5;
  const A_ACC = 7.6;
  const A_BRK = 16.5;

  function solvePhysics(totalMeters) {
    const meterPerUnit = totalMeters / rawTotal;
    const ds = new Float64Array(M);
    const vCap = new Float64Array(M);
    for (let i = 0; i < M; i++) {
      ds[i] = rawSegLen[i] * meterPerUnit;
      const k = Math.abs(rawCurv[i]) / meterPerUnit;
      // Add realistic corner-speed factor (braking/turn-in margin on tight infield radii)
      const vCorner = k > 1e-5 ? Math.sqrt(A_LAT / (k * 1.45)) : MAX_SPEED_MS;
      vCap[i] = Math.max(V_MIN, Math.min(MAX_SPEED_MS, vCorner));
    }
    const v = new Float64Array(M);
    for (let i = 0; i < M; i++) v[i] = vCap[i];

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < M; i++) {
        const ni = (i + 1) % M;
        const sr = v[i] / MAX_SPEED_MS;
        const effAccel = A_ACC * Math.max(0.24, 1 - 0.68 * sr * sr);
        const vNext = Math.sqrt(v[i] * v[i] + 2 * effAccel * ds[i]);
        if (vNext < v[ni]) v[ni] = vNext;
      }
      for (let i = M - 1; i >= 0; i--) {
        const pi = (i - 1 + M) % M;
        const vPrev = Math.sqrt(v[i] * v[i] + 2 * A_BRK * ds[pi]);
        if (vPrev < v[pi]) v[pi] = vPrev;
      }
    }

    let totalTime = 0;
    const cumTime = new Float64Array(M + 1);
    const cumDist = new Float64Array(M + 1);
    for (let i = 0; i < M; i++) {
      const vAvg = Math.max(5, 0.5 * (v[i] + v[(i + 1) % M]));
      totalTime += ds[i] / vAvg;
      cumTime[i + 1] = totalTime;
      cumDist[i + 1] = cumDist[i] + ds[i];
    }
    return { meterPerUnit, ds, v, totalTime, cumTime, cumDist, totalMeters };
  }

  // First check baseline speed-profile average, then lock total length to hit ~600s exactly
  let lo = 24000, hi = 60000, phys = null;
  for (let it = 0; it < 24; it++) {
    const mid = (lo + hi) * 0.5;
    phys = solvePhysics(mid);
    if (phys.totalTime < 600) lo = mid;
    else hi = mid;
  }

  const meterPerUnit = phys.meterPerUnit;
  const cx = 0.5, cz = 0.5;

  // Build world-space samples centered near (0, 0)
  const samples = new Array(M);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, minY = Infinity, maxY = -Infinity;

  for (let i = 0; i < M; i++) {
    const x = (raw[i].nx - cx) * meterPerUnit;
    const z = (raw[i].nz - cz) * meterPerUnit;
    const y = raw[i].e; // 12m to ~176m real-world elevation!
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    samples[i] = {
      i,
      x,
      y,
      z,
      nx: raw[i].nx,
      nz: raw[i].nz,
      ptIndex: raw[i].ptIndex,
      curvSigned: rawCurv[i] / meterPerUnit,
      curvAbs: Math.abs(rawCurv[i]) / meterPerUnit,
      speedMs: phys.v[i],
      speedKmh: phys.v[i] * 3.6,
      dist: phys.cumDist[i],
      time: phys.cumTime[i],
      sector: 0,
      tx: 1, ty: 0, tz: 0,   // forward tangent
      rx: 0, rz: 1,          // horizontal right vector
      banking: 0,            // subtle realistic superelevation (radians)
    };
  }

  // Assign sector boundaries
  const sectors = SECTORS.map((s) => {
    const i0 = s.startPt * samplesPerSeg;
    const i1 = Math.min(M, s.endPt * samplesPerSeg);
    return {
      ...s,
      i0,
      i1,
      distKm: (phys.cumDist[i1] - phys.cumDist[i0]) / 1000,
      estTime: phys.cumTime[i1] - phys.cumTime[i0],
    };
  });

  // Compute tangents, right vectors, and smooth banking
  for (let i = 0; i < M; i++) {
    const prev = samples[(i - 1 + M) % M];
    const next = samples[(i + 1) % M];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const dz = next.z - prev.z;
    const dl = Math.hypot(dx, dy, dz) || 1;
    const hl = Math.hypot(dx, dz) || 1;
    samples[i].tx = dx / dl;
    samples[i].ty = dy / dl;
    samples[i].tz = dz / dl;
    // Right-hand horizontal vector pointing to driver's right (forward x up)
    samples[i].rx = -dz / hl;
    samples[i].rz = dx / hl;
    // Gentle inward banking on fast corners (max ~5 degrees)
    const rawBank = Math.max(-0.085, Math.min(0.085, samples[i].curvSigned * 18));
    samples[i].banking = rawBank;

    for (let s = 0; s < sectors.length; s++) {
      if (i >= sectors[s].i0 && i < sectors[s].i1) {
        samples[i].sector = s;
        break;
      }
    }
  }

  // Smooth banking slightly so curb transitions are silky
  const smoothBank = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    let sum = 0;
    for (let k = -4; k <= 4; k++) sum += samples[(i + k + M) % M].banking;
    smoothBank[i] = sum / 9;
  }
  for (let i = 0; i < M; i++) samples[i].banking = smoothBank[i];

  // Validate zero self-intersections (coarse stride check)
  let intersections = 0;
  function segsIntersect(a, b, c, d) {
    const ccw = (p1, p2, p3) => (p3.z - p1.z) * (p2.x - p1.x) > (p2.z - p1.z) * (p3.x - p1.x);
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  }
  const stride = 3;
  const coarse = [];
  for (let i = 0; i < M; i += stride) coarse.push(samples[i]);
  const C = coarse.length;
  for (let i = 0; i < C; i++) {
    const a = coarse[i], b = coarse[(i + 1) % C];
    for (let j = i + 3; j < C; j++) {
      if (i === 0 && j >= C - 2) continue;
      if (segsIntersect(a, b, coarse[j], coarse[(j + 1) % C])) intersections++;
    }
  }

  // Build spatial grid hash for super-fast nearest-track lookup (car physics & terrain height)
  const CELL = 180;
  const grid = new Map();
  for (let i = 0; i < M; i++) {
    const gx = Math.floor(samples[i].x / CELL);
    const gz = Math.floor(samples[i].z / CELL);
    const key = `${gx},${gz}`;
    let list = grid.get(key);
    if (!list) {
      list = [];
      grid.set(key, list);
    }
    list.push(i);
  }

  function findNearest(x, z, hintIndex = -1, searchRadius = 28) {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIndex >= 0) {
      // Fast local search around previous sample index
      for (let k = -searchRadius; k <= searchRadius; k++) {
        const idx = (hintIndex + k + M) % M;
        const s = samples[idx];
        const dx = x - s.x;
        const dz = z - s.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = idx;
        }
      }
      if (bestDistSq < 120 * 120) {
        return computeProjection(bestIdx, x, z);
      }
    }

    // Spatial hash fallback for arbitrary world coordinates (terrain/trees)
    const gx0 = Math.floor(x / CELL);
    const gz0 = Math.floor(z / CELL);
    for (let r = 0; r <= 3; r++) {
      for (let dxCell = -r; dxCell <= r; dxCell++) {
        for (let dzCell = -r; dzCell <= r; dzCell++) {
          if (r > 0 && Math.abs(dxCell) < r && Math.abs(dzCell) < r) continue;
          const list = grid.get(`${gx0 + dxCell},${gz0 + dzCell}`);
          if (!list) continue;
          for (let j = 0; j < list.length; j++) {
            const idx = list[j];
            const s = samples[idx];
            const d2 = (x - s.x) ** 2 + (z - s.z) ** 2;
            if (d2 < bestDistSq) {
              bestDistSq = d2;
              bestIdx = idx;
            }
          }
        }
      }
      if (bestDistSq < Infinity && r >= 1) break;
    }

    if (!isFinite(bestDistSq)) {
      for (let i = 0; i < M; i += 4) {
        const s = samples[i];
        const d2 = (x - s.x) ** 2 + (z - s.z) ** 2;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }
    }

    return computeProjection(bestIdx, x, z);
  }

  function computeProjection(idx, x, z) {
    const s = samples[idx];
    const next = samples[(idx + 1) % M];
    const segX = next.x - s.x;
    const segZ = next.z - s.z;
    const segLenSq = segX * segX + segZ * segZ || 1;
    const t = Math.max(0, Math.min(1, ((x - s.x) * segX + (z - s.z) * segZ) / segLenSq));

    const px = s.x + segX * t;
    const py = s.y + (next.y - s.y) * t;
    const pz = s.z + segZ * t;
    const hl = Math.hypot(segX, segZ) || 1;
    const rx = -segZ / hl;
    const rz = segX / hl;
    const lateral = (x - px) * rx + (z - pz) * rz;
    const bank = s.banking + (next.banking - s.banking) * t;
    const roadY = py + lateral * Math.tan(bank);
    const dist = s.dist + (phys.cumDist[idx + 1] - phys.cumDist[idx]) * t;

    return {
      index: idx,
      t,
      px,
      py: roadY,
      pz,
      lateral,
      absDist: Math.abs(lateral),
      tx: s.tx,
      ty: s.ty,
      tz: s.tz,
      rx,
      rz,
      banking: bank,
      sector: s.sector,
      trackDist: dist,
    };
  }

  function sampleAtTime(timeSec) {
    const wrapped = ((timeSec % phys.totalTime) + phys.totalTime) % phys.totalTime;
    let l = 0, r = M;
    while (l < r) {
      const mid = (l + r) >> 1;
      if (phys.cumTime[mid] < wrapped) l = mid + 1;
      else r = mid;
    }
    const idx = Math.min(M - 1, Math.max(0, l - 1));
    const t0 = phys.cumTime[idx], t1 = phys.cumTime[idx + 1];
    const a = t1 > t0 ? (wrapped - t0) / (t1 - t0) : 0;
    const s = samples[idx];
    const nS = samples[(idx + 1) % M];
    return {
      index: idx,
      x: s.x + (nS.x - s.x) * a,
      y: s.y + (nS.y - s.y) * a,
      z: s.z + (nS.z - s.z) * a,
      tx: s.tx + (nS.tx - s.tx) * a,
      ty: s.ty + (nS.ty - s.ty) * a,
      tz: s.tz + (nS.tz - s.tz) * a,
      rx: s.rx + (nS.rx - s.rx) * a,
      rz: s.rz + (nS.rz - s.rz) * a,
      banking: s.banking + (nS.banking - s.banking) * a,
      speedMs: s.speedMs + (nS.speedMs - s.speedMs) * a,
      speedKmh: (s.speedMs + (nS.speedMs - s.speedMs) * a) * 3.6,
      dist: phys.cumDist[idx] + (phys.cumDist[idx + 1] - phys.cumDist[idx]) * a,
      sector: s.sector,
      time: wrapped,
    };
  }

  return {
    samples,
    samplesPerSeg,
    count: M,
    sectors,
    landmarks: LANDMARKS.map((lm) => ({ ...lm, sampleIndex: lm.pt * samplesPerSeg })),
    totalMeters: phys.totalMeters,
    totalKm: phys.totalMeters / 1000,
    totalTime: phys.totalTime,
    avgSpeedKmh: (phys.totalMeters / phys.totalTime) * 3.6,
    intersections,
    meterPerUnit,
    bounds: { minX, maxX, minZ, maxZ, minY, maxY, width: maxX - minX, depth: maxZ - minZ },
    cumTime: phys.cumTime,
    cumDist: phys.cumDist,
    findNearest,
    sampleAtTime,
  };
}
