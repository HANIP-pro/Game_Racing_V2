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
  easy:    { label: 'Santai',  basePace: 0.72, rubberLow: 0.06, rubberHigh: -0.10, nosChance: 0.35 },
  pro:     { label: 'Pro',     basePace: 0.87, rubberLow: 0.08, rubberHigh: -0.08, nosChance: 0.65 },
  extreme: { label: 'Ekstrem', basePace: 1.00, rubberLow: 0.11, rubberHigh: -0.04, nosChance: 0.90 },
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

      // Dynamic lane weaving for lively pack racing
      r.laneTimer -= dt;
      if (r.laneTimer <= 0) {
        r.laneTimer = 2.6 + Math.random() * 3.8;
        const idxAhead = (r.sampleIdx + 10) % M;
        const curv = track.samples[idxAhead].curvSigned;
        // Lean toward apex on corners, spread out on straights
        if (Math.abs(curv) > 0.0022) {
          r.laneTarget = Math.max(-halfRoad, Math.min(halfRoad, curv > 0 ? -4.8 : 4.8));
        } else {
          r.laneTarget = (Math.random() - 0.5) * (halfRoad * 1.65);
        }
      }
      r.laneCurrent += (r.laneTarget - r.laneCurrent) * Math.min(1, dt * 1.4);

      // Look ahead on the spline for smooth pursuit steering
      const lookSamples = Math.max(4, Math.min(12, Math.round(3 + r.speed * 0.09)));
      const tgtIdx = (r.sampleIdx + lookSamples) % M;
      const tgt = track.samples[tgtIdx];
      const tx = tgt.x + tgt.rx * r.laneCurrent;
      const tz = tgt.z + tgt.rz * r.laneCurrent;

      const desiredYaw = Math.atan2(tx - r.x, tz - r.z);
      const yawErr = Math.atan2(Math.sin(desiredYaw - r.yaw), Math.cos(desiredYaw - r.yaw));
      const maxTurn = Math.max(1.2, Math.min(2.6, 2.2 - (r.speed / 120) * 0.85));
      const steerCmd = Math.max(-1, Math.min(1, yawErr * 2.4));
      r.steer += (steerCmd * 0.5 - r.steer) * Math.min(1, dt * 9);
      r.yaw += Math.max(-maxTurn * dt, Math.min(maxTurn * dt, yawErr * 4.5 * dt));

      // Compute target speed with subtle competitive rubber-banding
      const curSample = track.samples[r.sampleIdx];
      const aheadSample = track.samples[(r.sampleIdx + 6) % M];
      let targetSpeed = Math.min(curSample.speedMs, aheadSample.speedMs * 1.04) * cfg.basePace * r.personality;

      const gapToPlayer = r.totalProgress - playerTotalProgress; // + means AI ahead
      let rubber = 1.0;
      if (gapToPlayer < -180) {
        rubber = 1.0 + cfg.rubberLow * Math.min(1, (-gapToPlayer - 180) / 550);
      } else if (gapToPlayer > 220) {
        rubber = 1.0 + cfg.rubberHigh * Math.min(1, (gapToPlayer - 220) / 600);
      }
      targetSpeed *= rubber;

      // AI NOS burst on open straights when trailing or racing hard
      const isStraight = Math.abs(aheadSample.curvSigned) < 0.0012 && Math.abs(yawErr) < 0.14;
      if (!r.finished && isStraight && r.nos > 35 && r.speed > 38 && (gapToPlayer < 80 || Math.random() < cfg.nosChance * 0.02)) {
        r.nosActive = true;
      }
      if (r.nosActive) {
        r.nos = Math.max(0, r.nos - 24 * dt);
        targetSpeed *= 1.24;
        if (r.nos <= 2 || !isStraight) r.nosActive = false;
      } else {
        r.nos = Math.min(100, r.nos + 5.8 * dt);
      }

      // Slightly cruise slower once finished
      if (r.finished) {
        targetSpeed = Math.min(targetSpeed, 46);
        r.nosActive = false;
      }

      const maxSpeedCap = r.nosActive ? 116 : 98;
      targetSpeed = Math.max(14, Math.min(maxSpeedCap, targetSpeed));

      const prevSpeed = r.speed;
      if (targetSpeed > r.speed) {
        const accel = (r.nosActive ? 22.0 : 14.2) * cfg.basePace * r.personality;
        r.speed = Math.min(targetSpeed, r.speed + accel * dt);
      } else {
        r.speed = Math.max(targetSpeed, r.speed - 22.0 * dt);
      }
      r.braking = r.speed < prevSpeed - 0.18;

      // Integrate motion
      r.x += Math.sin(r.yaw) * r.speed * dt;
      r.z += Math.cos(r.yaw) * r.speed * dt;

      // Project cleanly onto road corridor
      const near = track.findNearest(r.x, r.z, r.sampleIdx);
      const maxLat = BARRIER_OFFSET - 2.0;
      if (near.absDist > maxLat) {
        const sign = near.lateral >= 0 ? 1 : -1;
        r.x = near.px + near.rx * maxLat * sign;
        r.z = near.pz + near.rz * maxLat * sign;
        r.speed *= Math.max(0.82, 1 - 1.2 * dt);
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

      // Smooth visual pose
      const damp = 1 - Math.exp(-16 * dt);
      r.smoothY += (r.y - r.smoothY) * damp;
      r.smoothPitch += (-Math.asin(Math.max(-0.35, Math.min(0.35, near.ty || 0))) - r.smoothPitch) * damp;
      r.smoothRoll += ((near.banking || 0) * 0.65 - r.smoothRoll) * damp;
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
