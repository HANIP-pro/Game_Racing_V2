// =============================================================================
// Apexia Grand Endurance Circuit (v3 — Mountain, Sparse Forest & Coastal Beach)
// Single source of truth for 3D geometry, terrain elevation, biomes, physics,
// and minimap. Steep realistic climbs up to ~420 m and plunges to ocean level!
// Calibrated so a 350 km/h top-speed car completes 1 lap in ~10:00 (600 s).
// =============================================================================

export const CONTROL_POINTS = [
  // S1: Coastal Valley Pit Straight -> Rolling Sparse Forest Inner Arena
  { x: 0.34, y: 0.87, e: 18,  biome: 'coast' },    // 0: Start/Finish (just above beach!)
  { x: 0.56, y: 0.87, e: 24,  biome: 'forest' },   // 1: Pit Straight slight rise
  { x: 0.73, y: 0.86, e: 48,  biome: 'forest' },   // 2: T1 uphill braking
  { x: 0.86, y: 0.82, e: 74,  biome: 'forest' },   // 3: T1 Forest Sweeper
  { x: 0.89, y: 0.71, e: 98,  biome: 'forest' },   // 4: Outer East climb
  { x: 0.74, y: 0.70, e: 82,  biome: 'forest' },   // 5: Dip into Inner Arena grove
  { x: 0.61, y: 0.72, e: 62,  biome: 'forest' },   // 6: Arena valley floor
  { x: 0.57, y: 0.62, e: 92,  biome: 'forest' },   // 7: Inner Arena Hairpin rise
  { x: 0.72, y: 0.59, e: 132, biome: 'forest' },   // 8: Climb toward foothills
  { x: 0.86, y: 0.57, e: 186, biome: 'mountain' }, // 9: Mountain Foothill Gate

  // S2: Alpine Mountain Pass (STEEP dramatic climbs & switchbacks to 420 m!)
  { x: 0.91, y: 0.45, e: 268, biome: 'mountain' }, // 10: Steep Cliff Ascent
  { x: 0.90, y: 0.28, e: 365, biome: 'mountain' }, // 11: High Ridge Ledge
  { x: 0.84, y: 0.14, e: 420, biome: 'mountain' }, // 12: Eagle Summit (+420m Peak!)
  { x: 0.72, y: 0.12, e: 356, biome: 'mountain' }, // 13: Plunging Crest
  { x: 0.68, y: 0.27, e: 274, biome: 'mountain' }, // 14: Dive into Central Switchback
  { x: 0.78, y: 0.37, e: 318, biome: 'mountain' }, // 15: East Mountain Pocket climb
  { x: 0.69, y: 0.48, e: 215, biome: 'mountain' }, // 16: Central Hub Overlook plunge
  { x: 0.57, y: 0.45, e: 162, biome: 'forest' },   // 17: Back down into canopy pass
  { x: 0.57, y: 0.28, e: 245, biome: 'mountain' }, // 18: Climb second mountain spur
  { x: 0.51, y: 0.14, e: 310, biome: 'mountain' }, // 19: North Pass Crest (+310m)

  // S3: Canyon Forest Infield (Plunging downhill esses -> deep valley -> hill climb)
  { x: 0.39, y: 0.14, e: 228, biome: 'forest' },   // 20: Downhill forest entry
  { x: 0.43, y: 0.33, e: 138, biome: 'forest' },   // 21: Fast canyon descent
  { x: 0.48, y: 0.54, e: 84,  biome: 'forest' },   // 22: Mid-forest straight
  { x: 0.41, y: 0.68, e: 46,  biome: 'forest' },   // 23: Deepest Valley Hairpin
  { x: 0.34, y: 0.52, e: 96,  biome: 'forest' },   // 24: Rolling forest climb
  { x: 0.29, y: 0.33, e: 154, biome: 'forest' },   // 25: Upper woodland ridge
  { x: 0.29, y: 0.16, e: 112, biome: 'forest' },   // 26: Descent toward the coast

  // S4: Coastal Beachfront & Oceanfront Viaduct (sweeping ocean shoreline!)
  { x: 0.17, y: 0.15, e: 32,  biome: 'coast' },    // 27: Oceanview Cliff drop!
  { x: 0.09, y: 0.27, e: 11,  biome: 'coast' },    // 28: Golden Beach Corner
  { x: 0.18, y: 0.41, e: 22,  biome: 'coast' },    // 29: Coastal Dune Sweep
  { x: 0.16, y: 0.57, e: 10,  biome: 'coast' },    // 30: Shoreline Viaduct
  { x: 0.08, y: 0.65, e: 9,   biome: 'coast' },    // 31: Lighthouse Outer Bend

  // S5: Coastal Thunder Straight (350 km/j seaside sprint back to Start/Finish!)
  { x: 0.09, y: 0.80, e: 12,  biome: 'coast' },    // 32: Beach launch corner
  { x: 0.20, y: 0.87, e: 15,  biome: 'coast' },    // 33: Full-throttle seaside straight
];

export const SECTORS = [
  { id: 0, code: 'S1', name: 'Forest Arena',      biome: 'forest',   color: '#3b82f6', startPt: 0,  endPt: 9  },
  { id: 1, code: 'S2', name: 'Mountain Pass',     biome: 'mountain', color: '#22c55e', startPt: 9,  endPt: 19 },
  { id: 2, code: 'S3', name: 'Canyon Woodland',   biome: 'forest',   color: '#f59e0b', startPt: 19, endPt: 26 },
  { id: 3, code: 'S4', name: 'Coastal Beach',     biome: 'coast',    color: '#06b6d4', startPt: 26, endPt: 31 },
  { id: 4, code: 'S5', name: 'Seaside Straight',  biome: 'coast',    color: '#ef4444', startPt: 31, endPt: 34 },
];

export const BIOME_LABELS = {
  coast: 'Pantai',
  forest: 'Hutan Ringan',
  mountain: 'Gunung',
};

export const LANDMARKS = [
  { pt: 0,  label: 'Start / Finish',    kind: 'sf' },
  { pt: 7,  label: 'Forest Arena',      kind: 'arena' },
  { pt: 12, label: 'Eagle Summit 420m', kind: 'summit' },
  { pt: 16, label: 'Hub Overlook',      kind: 'hub' },
  { pt: 23, label: 'Valley Hairpin',    kind: 'hairpin' },
  { pt: 28, label: 'Golden Beach',      kind: 'lake' },
  { pt: 31, label: 'Lighthouse Bend',   kind: 'lake' },
  { pt: 33, label: 'Seaside Straight',  kind: 'fast' },
];

export const ROAD_WIDTH = 22;
export const SHOULDER_WIDTH = 9.0;
export const BARRIER_OFFSET = ROAD_WIDTH * 0.5 + SHOULDER_WIDTH;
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
        e: Math.max(7.5, catmullRom(p0.e, p1.e, p2.e, p3.e, t)),
        ptIndex: i,
        biome: p1.biome,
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

  // Smooth elevation slightly so crests and valleys feel thrilling yet drivable (no harsh kinks)
  const smoothE = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    let sum = 0;
    for (let k = -10; k <= 10; k++) sum += raw[(i + k + M) % M].e;
    smoothE[i] = sum / 21;
  }
  for (let i = 0; i < M; i++) raw[i].e = smoothE[i];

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
  // Includes realistic uphill drag and downhill speed boost!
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
      const vCorner = k > 1e-5 ? Math.sqrt(A_LAT / (k * 1.45)) : MAX_SPEED_MS;
      vCap[i] = Math.max(V_MIN, Math.min(MAX_SPEED_MS, vCorner));
    }
    const v = new Float64Array(M);
    for (let i = 0; i < M; i++) v[i] = vCap[i];

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < M; i++) {
        const ni = (i + 1) % M;
        const sr = v[i] / MAX_SPEED_MS;
        const slope = (raw[ni].e - raw[i].e) / Math.max(1, ds[i]);
        const grav = -9.81 * slope * 0.42; // subtle uphill/downhill acceleration feel
        const effAccel = Math.max(0.8, A_ACC * Math.max(0.24, 1 - 0.68 * sr * sr) + grav);
        const vNext = Math.sqrt(Math.max(25, v[i] * v[i] + 2 * effAccel * ds[i]));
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

  let lo = 24000, hi = 60000, phys = null;
  for (let it = 0; it < 24; it++) {
    const mid = (lo + hi) * 0.5;
    phys = solvePhysics(mid);
    if (phys.totalTime < 600) lo = mid;
    else hi = mid;
  }

  const meterPerUnit = phys.meterPerUnit;
  const cx = 0.5, cz = 0.5;
  const samples = new Array(M);
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, minY = Infinity, maxY = -Infinity;

  for (let i = 0; i < M; i++) {
    const x = (raw[i].nx - cx) * meterPerUnit;
    const z = (raw[i].nz - cz) * meterPerUnit;
    const y = raw[i].e;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;

    samples[i] = {
      i, x, y, z,
      nx: raw[i].nx,
      nz: raw[i].nz,
      ptIndex: raw[i].ptIndex,
      biome: raw[i].biome,
      curvSigned: rawCurv[i] / meterPerUnit,
      curvAbs: Math.abs(rawCurv[i]) / meterPerUnit,
      speedMs: phys.v[i],
      speedKmh: phys.v[i] * 3.6,
      dist: phys.cumDist[i],
      time: phys.cumTime[i],
      sector: 0,
      tx: 1, ty: 0, tz: 0,
      rx: 0, rz: 1,
      banking: 0,
      gradePct: 0,
    };
  }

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

  // Tangents, right vectors, banking, grade %
  let maxGradePct = 0;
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
    samples[i].rx = -dz / hl;
    samples[i].rz = dx / hl;
    samples[i].banking = Math.max(-0.095, Math.min(0.095, samples[i].curvSigned * 20));
    const grade = (dy / hl) * 100;
    samples[i].gradePct = grade;
    if (Math.abs(grade) > maxGradePct) maxGradePct = Math.abs(grade);

    for (let s = 0; s < sectors.length; s++) {
      if (i >= sectors[s].i0 && i < sectors[s].i1) {
        samples[i].sector = s;
        break;
      }
    }
  }

  // Smooth banking
  const smoothBank = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    let sum = 0;
    for (let k = -5; k <= 5; k++) sum += samples[(i + k + M) % M].banking;
    smoothBank[i] = sum / 11;
  }
  for (let i = 0; i < M; i++) samples[i].banking = smoothBank[i];

  // Validate zero self-intersections
  let intersections = 0;
  const segsIntersect = (a, b, c, d) => {
    const ccw = (p1, p2, p3) => (p3.z - p1.z) * (p2.x - p1.x) > (p2.z - p1.z) * (p3.x - p1.x);
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
  };
  const coarse = [];
  for (let i = 0; i < M; i += 3) coarse.push(samples[i]);
  const C = coarse.length;
  for (let i = 0; i < C; i++) {
    for (let j = i + 3; j < C; j++) {
      if (i === 0 && j >= C - 2) continue;
      if (segsIntersect(coarse[i], coarse[(i + 1) % C], coarse[j], coarse[(j + 1) % C])) intersections++;
    }
  }

  // Spatial grid hash for fast nearest lookup
  const CELL = 220;
  const grid = new Map();
  for (let i = 0; i < M; i++) {
    const key = `${Math.floor(samples[i].x / CELL)},${Math.floor(samples[i].z / CELL)}`;
    let list = grid.get(key);
    if (!list) { list = []; grid.set(key, list); }
    list.push(i);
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
    return {
      index: idx,
      t, px,
      py: py + lateral * Math.tan(bank),
      pz,
      lateral,
      absDist: Math.abs(lateral),
      tx: s.tx, ty: s.ty, tz: s.tz,
      rx, rz,
      banking: bank,
      sector: s.sector,
      biome: s.biome,
      gradePct: s.gradePct,
      trackDist: s.dist + (phys.cumDist[idx + 1] - phys.cumDist[idx]) * t,
    };
  }

  function findNearest(x, z, hintIndex = -1, searchRadius = 28) {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIndex >= 0) {
      for (let k = -searchRadius; k <= searchRadius; k++) {
        const idx = (hintIndex + k + M) % M;
        const s = samples[idx];
        const d2 = (x - s.x) ** 2 + (z - s.z) ** 2;
        if (d2 < bestDistSq) { bestDistSq = d2; bestIdx = idx; }
      }
      if (bestDistSq < 150 * 150) return computeProjection(bestIdx, x, z);
    }

    const gx0 = Math.floor(x / CELL);
    const gz0 = Math.floor(z / CELL);
    for (let r = 0; r <= 4; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (r > 0 && Math.abs(dx) < r && Math.abs(dz) < r) continue;
          const list = grid.get(`${gx0 + dx},${gz0 + dz}`);
          if (!list) continue;
          for (let j = 0; j < list.length; j++) {
            const idx = list[j];
            const s = samples[idx];
            const d2 = (x - s.x) ** 2 + (z - s.z) ** 2;
            if (d2 < bestDistSq) { bestDistSq = d2; bestIdx = idx; }
          }
        }
      }
      if (bestDistSq < Infinity && r >= 1) break;
    }

    if (!isFinite(bestDistSq)) {
      for (let i = 0; i < M; i += 4) {
        const s = samples[i];
        const d2 = (x - s.x) ** 2 + (z - s.z) ** 2;
        if (d2 < bestDistSq) { bestDistSq = d2; bestIdx = i; }
      }
    }
    return computeProjection(bestIdx, x, z);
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
      biome: s.biome,
      gradePct: s.gradePct,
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
    maxGradePct,
    intersections,
    meterPerUnit,
    bounds: { minX, maxX, minZ, maxZ, minY, maxY, width: maxX - minX, depth: maxZ - minZ },
    cumTime: phys.cumTime,
    cumDist: phys.cumDist,
    findNearest,
    sampleAtTime,
  };
}
