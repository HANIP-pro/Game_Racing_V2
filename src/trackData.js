// =============================================================================
// Apexia Grand Endurance Circuit (v5 — Denser, More Complex ~30 km Multi-Biome)
// Single source of truth for 3D geometry, terrain elevation, biomes, physics,
// and minimap. Smoothly interpolated tangents/banking/pitch (zero bounce/hop!).
// Calibrated so a 350 km/h top-speed car completes 1 lap in ~10:00 (600 s).
// =============================================================================

export const CONTROL_POINTS = [
  // S1: Coastal Valley Pit Straight -> Chicane -> Dense Forest Inner Arena
  { x: 0.34, y: 0.87, e: 18,  biome: 'coast' },    // 0: Start/Finish
  { x: 0.54, y: 0.87, e: 22,  biome: 'forest' },   // 1: Pit Straight mid
  { x: 0.69, y: 0.86, e: 36,  biome: 'forest' },   // 2: T1 braking zone
  { x: 0.78, y: 0.81, e: 52,  biome: 'forest' },   // 3: T1-T2 chicane right
  { x: 0.86, y: 0.83, e: 66,  biome: 'forest' },   // 4: T3 outer sweep
  { x: 0.90, y: 0.73, e: 88,  biome: 'forest' },   // 5: East hill climb
  { x: 0.78, y: 0.69, e: 76,  biome: 'forest' },   // 6: Forest dive
  { x: 0.68, y: 0.74, e: 58,  biome: 'forest' },   // 7: Inner chicane dip
  { x: 0.58, y: 0.68, e: 74,  biome: 'forest' },   // 8: Inner Arena entry
  { x: 0.60, y: 0.58, e: 96,  biome: 'forest' },   // 9: Inner Arena hairpin
  { x: 0.73, y: 0.60, e: 118, biome: 'forest' },   // 10: Arena exit esses
  { x: 0.86, y: 0.58, e: 162, biome: 'mountain' }, // 11: Foothill gate

  // S2: Alpine Mountain Pass (complex switchbacks & dramatic summit 380m!)
  { x: 0.92, y: 0.47, e: 228, biome: 'mountain' }, // 12: Steep cliff ascent
  { x: 0.83, y: 0.41, e: 278, biome: 'mountain' }, // 13: Switchback 1
  { x: 0.91, y: 0.30, e: 332, biome: 'mountain' }, // 14: High ridge ledge
  { x: 0.84, y: 0.16, e: 382, biome: 'mountain' }, // 15: Eagle Summit (+382m!)
  { x: 0.72, y: 0.13, e: 325, biome: 'mountain' }, // 16: Ridge crest drop
  { x: 0.68, y: 0.27, e: 248, biome: 'mountain' }, // 17: Central switchback dive
  { x: 0.77, y: 0.36, e: 282, biome: 'mountain' }, // 18: Pocket hairpin
  { x: 0.68, y: 0.49, e: 186, biome: 'mountain' }, // 19: Hub Overlook plunge
  { x: 0.57, y: 0.46, e: 145, biome: 'forest' },   // 20: Canopy pass
  { x: 0.58, y: 0.30, e: 215, biome: 'mountain' }, // 21: Second spur climb
  { x: 0.51, y: 0.15, e: 272, biome: 'mountain' }, // 22: North Pass crest

  // S3: Complex Canyon Woodland Infield (tight S-curves & valley loop)
  { x: 0.40, y: 0.14, e: 198, biome: 'forest' },   // 23: Downhill entry
  { x: 0.46, y: 0.28, e: 138, biome: 'forest' },   // 24: Canyon S1
  { x: 0.39, y: 0.39, e: 102, biome: 'forest' },   // 25: Canyon S2
  { x: 0.48, y: 0.53, e: 72,  biome: 'forest' },   // 26: Mid-forest straight
  { x: 0.41, y: 0.69, e: 44,  biome: 'forest' },   // 27: Deep Valley Hairpin
  { x: 0.33, y: 0.56, e: 76,  biome: 'forest' },   // 28: Valley climb
  { x: 0.35, y: 0.42, e: 112, biome: 'forest' },   // 29: Upper S-curve
  { x: 0.28, y: 0.30, e: 140, biome: 'forest' },   // 30: Woodland ridge
  { x: 0.30, y: 0.16, e: 96,  biome: 'forest' },   // 31: Drop toward coast

  // S4: Coastal Beachfront & Headland Sweepers
  { x: 0.18, y: 0.14, e: 34,  biome: 'coast' },    // 32: Cliff drop to sea
  { x: 0.10, y: 0.24, e: 14,  biome: 'coast' },    // 33: Golden Beach bend
  { x: 0.19, y: 0.36, e: 26,  biome: 'coast' },    // 34: Coastal dune chicane
  { x: 0.12, y: 0.49, e: 14,  biome: 'coast' },    // 35: Beachfront viaduct
  { x: 0.20, y: 0.60, e: 20,  biome: 'coast' },    // 36: Headland loop
  { x: 0.09, y: 0.65, e: 12,  biome: 'coast' },    // 37: Lighthouse outer bend

  // S5: Seaside Thunder Straight (350 km/h sprint back to Start/Finish!)
  { x: 0.10, y: 0.80, e: 14,  biome: 'coast' },    // 38: Beach launch corner
  { x: 0.21, y: 0.87, e: 16,  biome: 'coast' },    // 39: Full-throttle straight
];

export const SECTORS = [
  { id: 0, code: 'S1', name: 'Forest Arena',      biome: 'forest',   color: '#3b82f6', startPt: 0,  endPt: 11 },
  { id: 1, code: 'S2', name: 'Mountain Pass',     biome: 'mountain', color: '#22c55e', startPt: 11, endPt: 22 },
  { id: 2, code: 'S3', name: 'Canyon Woodland',   biome: 'forest',   color: '#f59e0b', startPt: 22, endPt: 31 },
  { id: 3, code: 'S4', name: 'Coastal Beach',     biome: 'coast',    color: '#06b6d4', startPt: 31, endPt: 37 },
  { id: 4, code: 'S5', name: 'Seaside Straight',  biome: 'coast',    color: '#ef4444', startPt: 37, endPt: 40 },
];

export const BIOME_LABELS = {
  coast: 'Pantai',
  hill: 'Bukit',
  forest: 'Hutan',
  mountain: 'Gunung',
  river: 'Sungai',
  swamp: 'Rawa-rawa',
};

export const LANDMARKS = [
  { pt: 0,  label: 'Start / Finish',    kind: 'sf' },
  { pt: 9,  label: 'Forest Arena',      kind: 'arena' },
  { pt: 15, label: 'Eagle Summit 382m', kind: 'summit' },
  { pt: 19, label: 'Hub Overlook',      kind: 'hub' },
  { pt: 27, label: 'Valley Hairpin',    kind: 'hairpin' },
  { pt: 33, label: 'Golden Beach',      kind: 'lake' },
  { pt: 37, label: 'Lighthouse Bend',   kind: 'lake' },
  { pt: 39, label: 'Seaside Straight',  kind: 'fast' },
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

export function buildTrackData(samplesPerSeg = 32, customMap = null) {
  const pts = (customMap && Array.isArray(customMap.controlPoints) && customMap.controlPoints.length >= 6)
    ? customMap.controlPoints
    : CONTROL_POINTS;
  const activeSectors = (customMap && Array.isArray(customMap.sectors) && customMap.sectors.length >= 1)
    ? customMap.sectors
    : SECTORS;
  const activeLandmarks = (customMap && Array.isArray(customMap.landmarks) && customMap.landmarks.length >= 1)
    ? customMap.landmarks
    : LANDMARKS;
  const n = pts.length;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < samplesPerSeg; j++) {
      const t = j / samplesPerSeg;
      raw.push({
        nx: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        nz: catmullRom(p0.y, p1.y, p2.y, p3.y, t),
        e: Math.max(9.0, catmullRom(p0.e, p1.e, p2.e, p3.e, t)),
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

  // Double-pass Gaussian-like elevation smoothing (silky climbs & zero bumps!)
  const elevSmoothPass = (customMap && Number.isFinite(customMap.elevSmoothPass)) ? customMap.elevSmoothPass : 2;
  const elevSmoothHalf = (customMap && Number.isFinite(customMap.elevSmoothHalf)) ? customMap.elevSmoothHalf : 10;
  const elevSmoothWin = elevSmoothHalf * 2 + 1;
  const tmpE = new Float64Array(M);
  for (let pass = 0; pass < elevSmoothPass; pass++) {
    for (let i = 0; i < M; i++) {
      let sum = 0;
      for (let k = -elevSmoothHalf; k <= elevSmoothHalf; k++) sum += raw[(i + k + M) % M].e;
      tmpE[i] = sum / elevSmoothWin;
    }
    for (let i = 0; i < M; i++) raw[i].e = tmpE[i];
  }

  // Scale-invariant curvature chord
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
    rawCurv[i] = ((cross >= 0 ? 1 : -1) * Math.acos(dot)) / ((l1 + l2) * 0.5);
  }

  // Realistic tighter endurance footprint (~31 km, still ~10:00 @ 350 km/h max!)
  // Tighter GT/endurance cornering grip yields rich technical speed variation (70–350 km/h)
  const V_MIN = 68 / 3.6;
  const A_LAT = 8.2;
  const A_ACC = 7.2;
  const A_BRK = 15.5;

  function solvePhysics(totalMeters) {
    const meterPerUnit = totalMeters / rawTotal;
    const ds = new Float64Array(M);
    const vCap = new Float64Array(M);
    for (let i = 0; i < M; i++) {
      ds[i] = rawSegLen[i] * meterPerUnit;
      const k = Math.abs(rawCurv[i]) / meterPerUnit;
      const vCorner = k > 1e-5 ? Math.sqrt(A_LAT / (k * 2.15)) : MAX_SPEED_MS;
      vCap[i] = Math.max(V_MIN, Math.min(MAX_SPEED_MS, vCorner));
    }
    const v = new Float64Array(M);
    for (let i = 0; i < M; i++) v[i] = vCap[i];

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < M; i++) {
        const ni = (i + 1) % M;
        const sr = v[i] / MAX_SPEED_MS;
        const slope = (raw[ni].e - raw[i].e) / Math.max(1, ds[i]);
        const grav = -9.81 * slope * 0.36;
        const effAccel = Math.max(0.9, A_ACC * Math.max(0.24, 1 - 0.68 * sr * sr) + grav);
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

  let phys = null;
  if (customMap && Number.isFinite(customMap.targetMeters) && customMap.targetMeters > 5000) {
    phys = solvePhysics(customMap.targetMeters);
  } else {
    let lo = 18000, hi = 36000;
    for (let it = 0; it < 24; it++) {
      const mid = (lo + hi) * 0.5;
      phys = solvePhysics(mid);
      if (phys.totalTime < 600) lo = mid;
      else hi = mid;
    }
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

  const sectors = activeSectors.map((s) => {
    const i0 = Math.min(M - 1, s.startPt * samplesPerSeg);
    const i1 = Math.min(M, s.endPt * samplesPerSeg);
    return {
      ...s,
      i0, i1,
      distKm: (phys.cumDist[i1] - phys.cumDist[i0]) / 1000,
      estTime: phys.cumTime[i1] - phys.cumTime[i0],
    };
  });

  // Tangents, right vectors, banking, grade %
  let maxGradePct = 0;
  for (let i = 0; i < M; i++) {
    const prev = samples[(i - 2 + M) % M];
    const next = samples[(i + 2) % M];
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
    samples[i].banking = Math.max(-0.085, Math.min(0.085, samples[i].curvSigned * 14));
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

  // Smooth banking & ty so pitch/roll transitions are glass-smooth!
  const smoothBank = new Float64Array(M);
  const smoothTy = new Float64Array(M);
  for (let i = 0; i < M; i++) {
    let sb = 0, st = 0;
    for (let k = -6; k <= 6; k++) {
      const sp = samples[(i + k + M) % M];
      sb += sp.banking;
      st += sp.ty;
    }
    smoothBank[i] = sb / 13;
    smoothTy[i] = st / 13;
  }
  for (let i = 0; i < M; i++) {
    samples[i].banking = smoothBank[i];
    samples[i].ty = smoothTy[i];
  }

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

  // Spatial grid hash
  const CELL = 160;
  const grid = new Map();
  for (let i = 0; i < M; i++) {
    const key = `${Math.floor(samples[i].x / CELL)},${Math.floor(samples[i].z / CELL)}`;
    let list = grid.get(key);
    if (!list) { list = []; grid.set(key, list); }
    list.push(i);
  }

  // FULLY INTERPOLATED projection (eliminates segment-hop stutter & bounce!)
  function computeProjection(idx, x, z) {
    const s = samples[idx];
    const next = samples[(idx + 1) % M];
    const segX = next.x - s.x;
    const segZ = next.z - s.z;
    const segLenSq = segX * segX + segZ * segZ || 1;
    const t = Math.max(0, Math.min(1, ((x - s.x) * segX + (z - s.z) * segZ) / segLenSq));

    const px = s.x + segX * t;
    const pyBase = s.y + (next.y - s.y) * t;
    const pz = s.z + segZ * t;

    const txRaw = s.tx + (next.tx - s.tx) * t;
    const ty = s.ty + (next.ty - s.ty) * t;
    const tzRaw = s.tz + (next.tz - s.tz) * t;
    const tl = Math.hypot(txRaw, ty, tzRaw) || 1;
    const tx = txRaw / tl;
    const tz = tzRaw / tl;

    const rxRaw = s.rx + (next.rx - s.rx) * t;
    const rzRaw = s.rz + (next.rz - s.rz) * t;
    const rl = Math.hypot(rxRaw, rzRaw) || 1;
    const rx = rxRaw / rl;
    const rz = rzRaw / rl;

    const lateral = (x - px) * rx + (z - pz) * rz;
    const bank = s.banking + (next.banking - s.banking) * t;
    const gradePct = s.gradePct + (next.gradePct - s.gradePct) * t;

    return {
      index: idx,
      t, px,
      py: pyBase + lateral * Math.tan(bank),
      pz,
      lateral,
      absDist: Math.abs(lateral),
      tx, ty, tz,
      rx, rz,
      banking: bank,
      sector: s.sector,
      biome: s.biome,
      gradePct,
      trackDist: s.dist + (phys.cumDist[idx + 1] - phys.cumDist[idx]) * t,
    };
  }

  // Helper: squared distance from (x, z) to line segment [idx, idx+1]
  function segDistSq(idx, x, z) {
    const s = samples[idx];
    const next = samples[(idx + 1) % M];
    const segX = next.x - s.x;
    const segZ = next.z - s.z;
    const lenSq = segX * segX + segZ * segZ || 1;
    const t = Math.max(0, Math.min(1, ((x - s.x) * segX + (z - s.z) * segZ) / lenSq));
    const dx = x - (s.x + segX * t);
    const dz = z - (s.z + segZ * t);
    return dx * dx + dz * dz;
  }

  // Always pick the exact closest SEGMENT (prev or next around vertex) — ZERO stair-step clamping!
  function projectBestAround(vertexIdx, x, z) {
    const prevIdx = (vertexIdx - 1 + M) % M;
    const dPrev = segDistSq(prevIdx, x, z);
    const dCurr = segDistSq(vertexIdx, x, z);
    return computeProjection(dPrev < dCurr ? prevIdx : vertexIdx, x, z);
  }

  function findNearest(x, z, hintIndex = -1, searchRadius = 24) {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintIndex >= 0) {
      for (let k = -searchRadius; k <= searchRadius; k++) {
        const idx = (hintIndex + k + M) % M;
        const d2 = segDistSq(idx, x, z);
        if (d2 < bestDistSq) { bestDistSq = d2; bestIdx = idx; }
      }
      if (bestDistSq < 120 * 120) return computeProjection(bestIdx, x, z);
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
    return projectBestAround(bestIdx, x, z);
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
    const txRaw = s.tx + (nS.tx - s.tx) * a;
    const ty = s.ty + (nS.ty - s.ty) * a;
    const tzRaw = s.tz + (nS.tz - s.tz) * a;
    const tl = Math.hypot(txRaw, ty, tzRaw) || 1;
    return {
      index: idx,
      x: s.x + (nS.x - s.x) * a,
      y: s.y + (nS.y - s.y) * a,
      z: s.z + (nS.z - s.z) * a,
      tx: txRaw / tl,
      ty,
      tz: tzRaw / tl,
      rx: s.rx + (nS.rx - s.rx) * a,
      rz: s.rz + (nS.rz - s.rz) * a,
      banking: s.banking + (nS.banking - s.banking) * a,
      speedMs: s.speedMs + (nS.speedMs - s.speedMs) * a,
      speedKmh: (s.speedMs + (nS.speedMs - s.speedMs) * a) * 3.6,
      dist: phys.cumDist[idx] + (phys.cumDist[idx + 1] - phys.cumDist[idx]) * a,
      sector: s.sector,
      biome: s.biome,
      gradePct: s.gradePct + (nS.gradePct - s.gradePct) * a,
      time: wrapped,
    };
  }

  // Smooth world-space river polyline for valley maps (used by terrain carving, water mesh & minimap)
  let riverPoints = null;
  if (customMap && Array.isArray(customMap.riverCtrl) && customMap.riverCtrl.length >= 2) {
    const rc = customMap.riverCtrl;
    riverPoints = [];
    for (let i = 0; i < rc.length - 1; i++) {
      const p0 = rc[Math.max(0, i - 1)];
      const p1 = rc[i];
      const p2 = rc[i + 1];
      const p3 = rc[Math.min(rc.length - 1, i + 2)];
      for (let j = 0; j < 20; j++) {
        const t = j / 20;
        const nx = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
        const nz = catmullRom(p0.y, p1.y, p2.y, p3.y, t);
        riverPoints.push({
          nx, nz,
          x: (nx - cx) * meterPerUnit,
          z: (nz - cz) * meterPerUnit,
        });
      }
    }
    const lastR = rc[rc.length - 1];
    riverPoints.push({
      nx: lastR.x, nz: lastR.y,
      x: (lastR.x - cx) * meterPerUnit,
      z: (lastR.y - cz) * meterPerUnit,
    });
  }

  return {
    mapId: (customMap && customMap.id) || 'apexia_endurance',
    mapName: (customMap && customMap.name) || 'Apexia Endurance',
    isValleyMap: Boolean(customMap && customMap.isValleyMap),
    riverPoints,
    bridgePts: (customMap && Array.isArray(customMap.bridgePts)) ? customMap.bridgePts : [],
    riverWaterY: (customMap && Number.isFinite(customMap.riverWaterY)) ? customMap.riverWaterY : 11.2,
    swampWaterY: (customMap && Number.isFinite(customMap.swampWaterY)) ? customMap.swampWaterY : 5.4,
    samples,
    samplesPerSeg,
    count: M,
    sectors,
    landmarks: activeLandmarks.map((lm) => ({ ...lm, sampleIndex: Math.min(M - 1, lm.pt * samplesPerSeg) })),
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
