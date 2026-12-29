// =============================================================================
// AI Opponent System (4 GLB Rivals on the Multi-Biome Endurance Circuit)
// - Follows spline centerline + dynamic racing lane offsets + overtaking weaves
// - Difficulty scaling ('easy' | 'pro' | 'extreme') + subtle rubber-banding
// - AI NOS turbo bursts on straights with live exhaust flame cones
// - Smooth car-to-car separation physics (player <-> AI & AI <-> AI)
// - Accurate live race standings & gap calculation
// =============================================================================
import { ROAD_WIDTH, BARRIER_OFFSET } from './trackData.js';

export const DIFFICULTY_CFG = {
  easy:    { label: 'Santai',  basePace: 0.78, cornerMul: 0.96, maxKmh: 315, nosMaxKmh: 375, accel: 15.0, rubberLow: 0.10, rubberHigh: -0.06, nosChance: 0.35, nosRegen: 6.5 },
  pro:     { label: 'Pro',     basePace: 1.02, cornerMul: 1.18, maxKmh: 375, nosMaxKmh: 448, accel: 22.0, rubberLow: 0.18, rubberHigh: -0.02, nosChance: 0.72, nosRegen: 10.5 },
  extreme: { label: 'Ekstrem', basePace: 1.38, cornerMul: 1.52, maxKmh: 432, nosMaxKmh: 495, accel: 38.0, rubberLow: 0.30, rubberHigh: 0.0,   nosChance: 0.96, nosRegen: 16.5 },
};

const LANE_PRESETS = [-5.4, -1.8, 1.8, 5.4];

export function createAiController(track) {
  const racers = [];

  function initGrid(carBundles, playerMeta, difficulty = 'pro') {
    racers.length = 0;
    const cfg = DIFFICULTY_CFG[difficulty] || DIFFICULTY_CFG.pro;
    const n = track.count;

    // Place 4 AI rivals in staggered 2x2 grid strictly AHEAD of Start/Finish (trackDist > 0!)
    carBundles.forEach((bundle, idx) => {
      const lateralOffset = LANE_PRESETS[idx % LANE_PRESETS.length];
      const baseDist = idx < 2 ? 11.0 : 21.0; // strictly ahead of player at sample 0
      const sp = track.samples[0];
      const sx = sp.x + sp.tx * baseDist + sp.rx * lateralOffset;
      const sz = sp.z + sp.tz * baseDist + sp.rz * lateralOffset;
      const near = track.findNearest(sx, sz, 0);
      const startDist = near.trackDist > track.totalMeters * 0.8 ? 0 : near.trackDist;

      racers.push({
        id: bundle.meta.id,
        name: bundle.meta.name,
        accent: bundle.meta.accent,
        model: bundle,
        x: near.px + near.rx * lateralOffset,
        y: near.py,
        smoothY: near.py,
        z: near.pz + near.rz * lateralOffset,
        yaw: Math.atan2(near.tx, near.tz),
        smoothPitch: -Math.asin(Math.max(-0.35, Math.min(0.35, near.ty))),
        smoothRoll: near.banking * 0.65,
        speed: 0,
        wheelSpin: 0,
        steer: 0,
        braking: false,
        nos: 100,
        nosActive: false,
        laneTarget: lateralOffset,
        laneTimer: 1.5 + idx * 1.1,
        laneCurrent: lateralOffset,
        personality: 0.94 + (idx * 0.032) + (cfg.basePace - 0.87) * 0.05,
        sampleIdx: near.index,
        trackDist: startDist,
        totalProgress: startDist,
        checkpoint: 0,
        lap: 1,
        finished: false,
        finishTime: 0,
        lastTrackDist: startDist,
        sparkCooldown: 0,
      });

      bundle.root.position.set(racers[idx].x, racers[idx].y + 0.04, racers[idx].z);
      bundle.root.rotation.order = 'YXZ';
      bundle.root.rotation.set(racers[idx].smoothPitch, racers[idx].yaw, racers[idx].smoothRoll);
      bundle.root.visible = true;
    });
    return { playerGridLane: 0, playerName: playerMeta.name };
  }

  function resetToGrid(difficulty = 'pro') {
    const bundles = racers.map((r) => r.model);
    if (bundles.length > 0) initGrid(bundles, { name: '' }, difficulty);
  }

  function setVisible(v) {
    for (const r of racers) r.model.root.visible = v;
  }

  function step(dt, {
    raceActive,
    raceClock,
    difficulty = 'pro',
    playerState,
    playerTotalProgress,
    finishProgress,
    onCollision,
    time,
  }) {
    const cfg = DIFFICULTY_CFG[difficulty] || DIFFICULTY_CFG.pro;
    const M = track.count;
    const halfRoad = ROAD_WIDTH * 0.5 - 2.6;

    for (let i = 0; i < racers.length; i++) {
      const r = racers[i];
      r.sparkCooldown = Math.max(0, r.sparkCooldown - dt);

      if (!raceActive) {
        r.speed = 0;
        r.nosActive = false;
        r.braking = true;
        r.model.setState(0, r.wheelSpin, true, 0, false, time);
        continue;
      }

      // Smart overtaking lane detection (prevents AI from stalling behind slower cars!)
      let blockedAhead = false;
      for (let j = 0; j < racers.length; j++) {
        if (i === j) continue;
        const other = racers[j];
        const dx = other.x - r.x;
        const dz = other.z - r.z;
        const fwdD = dx * Math.sin(r.yaw) + dz * Math.cos(r.yaw);
        const latD = Math.abs(dx * Math.cos(r.yaw) - dz * Math.sin(r.yaw));
        if (fwdD > 2.5 && fwdD < 26 && latD < 3.6) {
          blockedAhead = true;
          r.laneTarget = Math.max(-halfRoad, Math.min(halfRoad, r.laneCurrent >= 0 ? -halfRoad * 0.75 : halfRoad * 0.75));
          r.laneTimer = 1.4;
          break;
        }
      }

      // Dynamic lane weaving for lively pack racing
      r.laneTimer -= dt;
      if (r.laneTimer <= 0 && !blockedAhead) {
        r.laneTimer = 2.4 + Math.random() * 3.2;
        const idxAhead = (r.sampleIdx + 10) % M;
        const curv = track.samples[idxAhead].curvSigned;
        if (Math.abs(curv) > 0.0022) {
          r.laneTarget = Math.max(-halfRoad, Math.min(halfRoad, curv > 0 ? -4.8 : 4.8));
        } else {
          r.laneTarget = (Math.random() - 0.5) * (halfRoad * 1.65);
        }
      }
      r.laneCurrent += (r.laneTarget - r.laneCurrent) * Math.min(1, dt * (blockedAhead ? 3.2 : 1.7));

      // Adaptive lookahead: shorter on tight corners so AI follows tarmac curve instead of cutting dirt chord!
      const curSample = track.samples[r.sampleIdx];
      const aheadSample = track.samples[(r.sampleIdx + 6) % M];
      const cornerTight = Math.max(curSample.curvAbs, aheadSample.curvAbs);
      const lookSamples = cornerTight > 0.0022
        ? Math.max(3, Math.min(6, Math.round(3 + r.speed * 0.025)))
        : Math.max(5, Math.min(12, Math.round(4 + r.speed * 0.08)));

      // Strictly keep target lane inside asphalt tarmac (never on gravel/dirt shoulder!)
      const safeAsphalt = ROAD_WIDTH * 0.5 - 3.2;
      r.laneTarget = Math.max(-safeAsphalt, Math.min(safeAsphalt, r.laneTarget));
      const curOffRoad = Math.abs(r.laneCurrent) > ROAD_WIDTH * 0.5 - 2.0;
      r.laneCurrent += (r.laneTarget - r.laneCurrent) * Math.min(1, dt * (curOffRoad ? 6.0 : blockedAhead ? 3.4 : 2.1));

      const tgtIdx = (r.sampleIdx + lookSamples) % M;
      const tgt = track.samples[tgtIdx];
      const tx = tgt.x + tgt.rx * r.laneCurrent;
      const tz = tgt.z + tgt.rz * r.laneCurrent;

      const desiredYaw = Math.atan2(tx - r.x, tz - r.z);
      const yawErr = Math.atan2(Math.sin(desiredYaw - r.yaw), Math.cos(desiredYaw - r.yaw));
      const maxTurn = Math.max(2.2, Math.min(4.2, 3.8 - (r.speed / 160) * 0.65));
      const steerCmd = Math.max(-1, Math.min(1, yawErr * 3.0));
      r.steer += (steerCmd * 0.5 - r.steer) * Math.min(1, dt * 12);
      r.yaw += Math.max(-maxTurn * dt, Math.min(maxTurn * dt, yawErr * 6.8 * dt));

      // Compute aggressive target speed with cornering grip multiplier + anti-stall floor
      const baseCorner = Math.max(curSample.speedMs, aheadSample.speedMs * 0.96) * cfg.cornerMul;
      let targetSpeed = Math.max(26, baseCorner) * cfg.basePace * r.personality;

      const gapToPlayer = r.totalProgress - playerTotalProgress; // + means AI ahead
      let rubber = 1.0;
      if (gapToPlayer < -100) {
        rubber = 1.0 + cfg.rubberLow * Math.min(1, (-gapToPlayer - 100) / 380);
      } else if (gapToPlayer > 220 && cfg.rubberHigh < 0) {
        rubber = 1.0 + cfg.rubberHigh * Math.min(1, (gapToPlayer - 220) / 600);
      }
      targetSpeed *= rubber;

      // Aggressive AI NOS burst on straights & high-speed exits
      const isStraight = Math.abs(aheadSample.curvSigned) < 0.0018 && Math.abs(yawErr) < 0.20;
      if (!r.finished && isStraight && r.nos > 22 && r.speed > 26 && (gapToPlayer < 160 || Math.random() < cfg.nosChance * 0.04)) {
        r.nosActive = true;
      }
      if (r.nosActive) {
        r.nos = Math.max(0, r.nos - 20 * dt);
        targetSpeed *= 1.24;
        if (r.nos <= 2 || !isStraight) r.nosActive = false;
      } else {
        r.nos = Math.min(100, r.nos + cfg.nosRegen * dt);
      }

      if (r.finished) {
        targetSpeed = Math.min(targetSpeed, 52);
        r.nosActive = false;
      }

      const maxSpeedCap = (r.nosActive ? cfg.nosMaxKmh : cfg.maxKmh) / 3.6;
      targetSpeed = Math.max(24, Math.min(maxSpeedCap, targetSpeed));

      const prevSpeed = r.speed;
      if (targetSpeed > r.speed) {
        // Extra anti-stall launch boost whenever AI is moving slowly!
        const stallBoost = r.speed < 28 ? 1.55 : 1.0;
        const accel = (r.nosActive ? cfg.accel * 1.4 : cfg.accel) * stallBoost * r.personality;
        r.speed = Math.min(targetSpeed, r.speed + accel * dt);
      } else {
        r.speed = Math.max(targetSpeed, r.speed - 20.0 * dt);
      }
      r.braking = r.speed < prevSpeed - 0.3;

      // Integrate motion
      r.x += Math.sin(r.yaw) * r.speed * dt;
      r.z += Math.cos(r.yaw) * r.speed * dt;

      // Active Asphalt-Edge & Wall-Slide Recovery (AI NEVER stays stuck on dirt/shoulder!)
      const near = track.findNearest(r.x, r.z, r.sampleIdx);
      const tarmacEdge = ROAD_WIDTH * 0.5 - 1.2;
      if (near.absDist > tarmacEdge) {
        const sign = near.lateral >= 0 ? 1 : -1;
        // Actively steer and pull AI cleanly back onto the fast asphalt tarmac!
        const excess = near.absDist - tarmacEdge;
        const pull = Math.min(excess + 0.25, (10.0 + excess * 4.5) * dt);
        r.x -= near.rx * sign * pull;
        r.z -= near.rz * sign * pull;

        // Aim target lane back toward clean inner asphalt
        r.laneTarget = -sign * 2.0;
        r.laneTimer = 1.2;

        // Smoothly re-align heading back onto the road tangent
        const roadYaw = Math.atan2(near.tx, near.tz);
        const yawDiff = Math.atan2(Math.sin(roadYaw - r.yaw), Math.cos(roadYaw - r.yaw));
        r.yaw += yawDiff * Math.min(1, dt * 12.0);
      }

      const maxLat = ROAD_WIDTH * 0.5 + 1.0; // hard cap so AI never lingers deep in gravel/grass
      if (near.absDist > maxLat) {
        const sign = near.lateral >= 0 ? 1 : -1;
        r.x = near.px + near.rx * (maxLat - 0.35) * sign;
        r.z = near.pz + near.rz * (maxLat - 0.35) * sign;
        r.speed = Math.max(26, r.speed * Math.max(0.95, 1 - 0.2 * dt));
      }
      r.sampleIdx = near.index;
      r.y = near.py;
      r.trackDist = near.trackDist;

      // Bulletproof monotonic checkpoint lap & progress tracking
      const T = track.totalMeters;
      if (r.checkpoint === 0 && near.trackDist >= T * 0.25 && near.trackDist < T * 0.55) {
        r.checkpoint = 1;
      } else if (r.checkpoint === 1 && near.trackDist >= T * 0.50 && near.trackDist < T * 0.80) {
        r.checkpoint = 2;
      } else if (r.checkpoint === 2 && near.trackDist >= T * 0.75) {
        r.checkpoint = 3;
      } else if (r.checkpoint === 3 && near.trackDist < T * 0.15) {
        r.lap += 1;
        r.checkpoint = 0;
      }
      r.lastTrackDist = near.trackDist;
      const lapDist = (r.checkpoint === 0 && near.trackDist > T * 0.80)
        ? (near.trackDist - T) // reversed behind Start line = negative progress!
        : near.trackDist;
      r.totalProgress = (r.lap - 1) * T + lapDist;

      if (!r.finished && finishProgress > 0 && raceClock >= 5.0 && r.totalProgress >= finishProgress) {
        r.finished = true;
        r.finishTime = raceClock;
      }

      // Exact road-hugging elevation (zero sinking uphill / floating downhill at 430+ km/h!)
      const fx = Math.sin(r.yaw);
      const fz = Math.cos(r.yaw);
      const rearNear = track.findNearest(r.x - fx * 1.4, r.z - fz * 1.4, r.sampleIdx);
      const frontNear = track.findNearest(r.x + fx * 1.4, r.z + fz * 1.4, r.sampleIdx);
      r.smoothY = Math.max(r.y, 0.5 * (rearNear.py + frontNear.py));
      const exactPitch = -Math.atan2(frontNear.py - rearNear.py, 2.8);
      const damp = 1 - Math.exp(-22 * dt);
      r.smoothPitch += (exactPitch - r.smoothPitch) * damp;
      r.smoothRoll += ((near.banking || 0) * 0.72 - r.smoothRoll) * damp;
      r.wheelSpin += (r.speed * dt) / (r.model.tireRadius || 0.36);

      r.model.root.position.set(r.x, r.smoothY + 0.04, r.z);
      r.model.root.rotation.order = 'YXZ';
      r.model.root.rotation.set(r.smoothPitch, r.yaw, r.smoothRoll);
      r.model.setState(r.steer, r.wheelSpin, r.braking, Math.min(1, r.speed / 100), r.nosActive, time);
    }

    // Smooth car-to-car collision separation (AI <-> AI)
    for (let i = 0; i < racers.length; i++) {
      for (let j = i + 1; j < racers.length; j++) {
        const a = racers[i];
        const b = racers[j];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dz);
        const minDist = 3.2;
        if (dist > 0.01 && dist < minDist) {
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          a.x -= nx * overlap;
          a.z -= nz * overlap;
          b.x += nx * overlap;
          b.z += nz * overlap;
        }
      }
    }

    // Player <-> AI collision separation + sparks
    if (playerState) {
      for (let i = 0; i < racers.length; i++) {
        const r = racers[i];
        const dx = playerState.x - r.x;
        const dz = playerState.z - r.z;
        const dist = Math.hypot(dx, dz);
        const minDist = 3.45;
        if (dist > 0.01 && dist < minDist) {
          const overlap = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          playerState.x += nx * overlap * 0.65;
          playerState.z += nz * overlap * 0.65;
          r.x -= nx * overlap * 0.35;
          r.z -= nz * overlap * 0.35;

          const relSpeed = Math.abs(playerState.speed - r.speed);
          playerState.speed *= 0.985;
          r.speed *= 0.985;

          if (r.sparkCooldown <= 0 && onCollision) {
            onCollision(
              (playerState.x + r.x) * 0.5,
              Math.max(playerState.y, r.y) + 0.5,
              (playerState.z + r.z) * 0.5,
              nx,
              nz,
              Math.min(1, 0.3 + relSpeed / 40)
            );
            r.sparkCooldown = 0.22;
          }
        }
      }
    }
  }

  function getStandings(playerMeta, playerProgress, playerFinished, playerFinishTime) {
    const entries = [
      {
        id: playerMeta.id,
        name: playerMeta.name,
        accent: playerMeta.accent,
        isPlayer: true,
        progress: playerProgress,
        finished: playerFinished,
        finishTime: playerFinishTime,
      },
      ...racers.map((r) => ({
        id: r.id,
        name: r.name,
        accent: r.accent,
        isPlayer: false,
        progress: r.totalProgress,
        finished: r.finished,
        finishTime: r.finishTime,
      })),
    ];

    entries.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });

    return entries;
  }

  function isDrafting(playerState) {
    const fx = Math.sin(playerState.yaw);
    const fz = Math.cos(playerState.yaw);
    for (const r of racers) {
      const dx = r.x - playerState.x;
      const dz = r.z - playerState.z;
      const d = Math.hypot(dx, dz);
      if (d > 5.5 && d < 32) {
        const dot = (dx * fx + dz * fz) / d;
        if (dot > 0.93) return true;
      }
    }
    return false;
  }

  return {
    racers,
    initGrid,
    resetToGrid,
    setVisible,
    step,
    getStandings,
    isDrafting,
  };
}
