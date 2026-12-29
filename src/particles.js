// =============================================================================
// GPU Particle System (THREE.Points + Custom GLSL)
// - Tire smoke (drift / handbrake / hard steering)
// - Biome wheel spray (dust/gravel, snow mist, coastal water spray)
// - Guardrail impact sparks (bright glowing orange/gold streaks)
// - Toggleable high-speed Rain streaks rushing past the camera
// =============================================================================
import * as THREE from 'three';

function createSoftParticlePass(maxCount, colorAdditive = false) {
  const positions = new Float32Array(maxCount * 3);
  const velocities = new Float32Array(maxCount * 3);
  const colors = new Float32Array(maxCount * 3);
  const sizes = new Float32Array(maxCount);
  const lives = new Float32Array(maxCount);
  const maxLives = new Float32Array(maxCount);

  for (let i = 0; i < maxCount; i++) {
    positions[i * 3 + 1] = -9999;
    lives[i] = 0;
    maxLives[i] = 1;
    sizes[i] = 1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(maxCount), 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: colorAdditive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aAlpha;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * (210.0 / max(1.0, -mv.z)), 1.0, 42.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.02, d);
        soft = soft * soft;
        gl_FragColor = vec4(vColor, soft * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  let cursor = 0;
  let dirty = false;
  let hadActive = false;
  function emit(x, y, z, vx, vy, vz, r, g, b, size, life) {
    const i = cursor;
    cursor = (cursor + 1) % maxCount;
    positions[i * 3] = x; positions[i * 3 + 1] = y; positions[i * 3 + 2] = z;
    velocities[i * 3] = vx; velocities[i * 3 + 1] = vy; velocities[i * 3 + 2] = vz;
    colors[i * 3] = r; colors[i * 3 + 1] = g; colors[i * 3 + 2] = b;
    sizes[i] = size;
    lives[i] = life;
    maxLives[i] = life;
    dirty = true;
  }

  function update(dt, gravity, drag) {
    const alphas = geo.attributes.aAlpha.array;
    let anyAlive = false;
    for (let i = 0; i < maxCount; i++) {
      if (lives[i] <= 0) {
        alphas[i] = 0;
        continue;
      }
      lives[i] -= dt;
      if (lives[i] <= 0) {
        alphas[i] = 0;
        positions[i * 3 + 1] = -9999;
        dirty = true;
        continue;
      }
      anyAlive = true;
      velocities[i * 3 + 1] -= gravity * dt;
      const damp = Math.max(0, 1 - drag * dt);
      velocities[i * 3] *= damp;
      velocities[i * 3 + 2] *= damp;
      positions[i * 3] += velocities[i * 3] * dt;
      positions[i * 3 + 1] += velocities[i * 3 + 1] * dt;
      positions[i * 3 + 2] += velocities[i * 3 + 2] * dt;
      alphas[i] = Math.max(0, (lives[i] / maxLives[i]) * (colorAdditive ? 0.85 : 0.22));
    }
    // Skip expensive GPU attribute uploads when no particles are active!
    if (anyAlive || hadActive || dirty) {
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aColor.needsUpdate = true;
      geo.attributes.aSize.needsUpdate = true;
      geo.attributes.aAlpha.needsUpdate = true;
      hadActive = anyAlive;
      dirty = false;
    }
  }

  return { points, emit, update };
}

export function createParticleSystem(scene) {
  const smoke = createSoftParticlePass(320, false);
  const sparks = createSoftParticlePass(180, true);
  scene.add(smoke.points, sparks.points);

  // Toggleable high-speed Rain Streaks following camera
  const RAIN_COUNT = 700;
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  const rainOffsets = new Float32Array(RAIN_COUNT * 3);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainOffsets[i * 3] = (Math.random() - 0.5) * 90;
    rainOffsets[i * 3 + 1] = Math.random() * 44;
    rainOffsets[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcbe8ff,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  scene.add(rainLines);

  // Toggleable 3D drifting Snowflakes following camera
  const SNOW_COUNT = 850;
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowOffsets = new Float32Array(SNOW_COUNT * 3);
  const snowPhase = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowOffsets[i * 3] = (Math.random() - 0.5) * 95;
    snowOffsets[i * 3 + 1] = Math.random() * 48;
    snowOffsets[i * 3 + 2] = (Math.random() - 0.5) * 95;
    snowPhase[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uOpacity: { value: 0.88 } },
    vertexShader: `
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(180.0 / max(1.0, -mv.z), 2.0, 9.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.08, d) * uOpacity;
        gl_FragColor = vec4(0.95, 0.98, 1.0, a);
      }
    `,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  snowPoints.visible = false;
  scene.add(snowPoints);

  let weather = 'clear'; // target: 'clear' | 'rain' | 'snow' | 'fog'
  let rainLevel = 0;     // smooth 0..1 intensity (drizzle -> heavy rain)
  let snowLevel = 0;     // smooth 0..1 intensity (flurries -> heavy snow)
  let instantSnap = false;
  let snowClock = 0;
  let emitAccum = 0;

  function setWeather(next, immediate = false) {
    weather = ['clear', 'rain', 'snow', 'fog'].includes(next) ? next : 'clear';
    instantSnap = Boolean(immediate);
    if (instantSnap) {
      rainLevel = weather === 'rain' ? 1 : 0;
      snowLevel = weather === 'snow' ? 1 : 0;
      rainLines.visible = rainLevel > 0.01;
      snowPoints.visible = snowLevel > 0.01;
    }
  }

  return {
    setWeather,
    getWeather() {
      return weather;
    },
    getIntensities() {
      return { rainLevel, snowLevel };
    },
    setRain(enabled) {
      setWeather(enabled ? 'rain' : 'clear', true);
    },
    isRain() {
      return weather === 'rain';
    },
    emitSparks(x, y, z, nx, nz, count = 14) {
      for (let i = 0; i < count; i++) {
        sparks.emit(
          x + (Math.random() - 0.5) * 0.8,
          y + 0.45 + Math.random() * 0.5,
          z + (Math.random() - 0.5) * 0.8,
          nx * (4 + Math.random() * 10) + (Math.random() - 0.5) * 8,
          3.5 + Math.random() * 7.5,
          nz * (4 + Math.random() * 10) + (Math.random() - 0.5) * 8,
          1.0, 0.55 + Math.random() * 0.35, 0.14,
          1.6 + Math.random() * 1.4,
          0.25 + Math.random() * 0.25
        );
      }
    },
    update(dt, carState, camera) {
      const speedAbs = Math.abs(carState.speed);
      const fwdX = Math.sin(carState.yaw);
      const fwdZ = Math.cos(carState.yaw);
      const rightX = Math.cos(carState.yaw);
      const rightZ = -Math.sin(carState.yaw);

      const slipAmount = Math.abs(carState.steer) * Math.min(1, speedAbs / 35) + (carState.braking && speedAbs > 18 ? 0.85 : 0);
      const offTrack = carState.onGrass && speedAbs > 8;
      const wetRoad = (weather === 'rain' || carState.biome === 'coast') && speedAbs > (carState.onHazard ? 12 : 26);
      const snowSpray = (weather === 'snow' || (carState.biome === 'mountain' && carState.y > 280)) && speedAbs > (carState.onHazard ? 12 : 22);

      emitAccum += dt * (slipAmount > 0.28 || offTrack || wetRoad || snowSpray ? (carState.onHazard ? 82 : 45) : 0);
      while (emitAccum >= 1) {
        emitAccum -= 1;
        for (const side of [-1.05, 1.05]) {
          const jitter = (Math.random() - 0.5) * 0.9;
          const wx = carState.x - fwdX * (1.7 + Math.random() * 0.9) + rightX * (side + jitter);
          const wz = carState.z - fwdZ * (1.7 + Math.random() * 0.9) + rightZ * (side + jitter);
          const wy = carState.y + 0.18 + Math.random() * 0.2;

          if (offTrack) {
            smoke.emit(
              wx, wy, wz,
              (Math.random() - 0.5) * 4.0 - fwdX * 4,
              1.6 + Math.random() * 2.2,
              (Math.random() - 0.5) * 4.0 - fwdZ * 4,
              0.62, 0.52, 0.38,
              2.6 + Math.random() * 2.4,
              0.5 + Math.random() * 0.28
            );
          } else if (snowSpray) {
            smoke.emit(
              wx, wy, wz,
              (Math.random() - 0.5) * 3.8 - fwdX * 5,
              1.0 + Math.random() * 1.9,
              (Math.random() - 0.5) * 3.8 - fwdZ * 5,
              0.92, 0.96, 1.0,
              2.2 + Math.random() * 2.2,
              0.38 + Math.random() * 0.22
            );
          } else if (wetRoad) {
            smoke.emit(
              wx, wy, wz,
              (Math.random() - 0.5) * 3.2 - fwdX * 6,
              0.8 + Math.random() * 1.5,
              (Math.random() - 0.5) * 3.2 - fwdZ * 6,
              0.78, 0.88, 0.96,
              1.9 + Math.random() * 1.8,
              0.30 + Math.random() * 0.2
            );
          } else if (slipAmount > 0.28) {
            smoke.emit(
              wx, wy, wz,
              (Math.random() - 0.5) * 2.8,
              1.0 + Math.random() * 1.8,
              (Math.random() - 0.5) * 2.8,
              0.84, 0.86, 0.90,
              3.0 + Math.random() * 2.6,
              0.55 + Math.random() * 0.3
            );
          }
        }
      }

      smoke.update(dt, -0.8, 1.4);
      sparks.update(dt, 14.0, 0.5);

      // Smoothly ramp rain & snow intensities (drizzle -> downpour, flurries -> heavy snow!)
      const rampRate = 1 - Math.exp(-0.55 * dt); // silky ~3-4 second transition
      const tRain = weather === 'rain' ? 1 : 0;
      const tSnow = weather === 'snow' ? 1 : 0;
      rainLevel += (tRain - rainLevel) * rampRate;
      snowLevel += (tSnow - snowLevel) * rampRate;
      if (Math.abs(tRain - rainLevel) < 0.005) rainLevel = tRain;
      if (Math.abs(tSnow - snowLevel) < 0.005) snowLevel = tSnow;

      rainLines.visible = rainLevel > 0.01;
      snowPoints.visible = snowLevel > 0.01;

      if (rainLevel > 0.01) {
        const activeDrops = Math.max(12, Math.floor(RAIN_COUNT * rainLevel));
        rainGeo.setDrawRange(0, activeDrops * 2);
        rainMat.opacity = 0.14 + rainLevel * 0.36;
        const cx = camera.position.x;
        const cy = camera.position.y;
        const cz = camera.position.z;
        const fall = (36 + rainLevel * 22) * dt;
        const streakY = 1.6 + rainLevel * 1.4;
        const streakZ = fwdZ * Math.min(2.8, speedAbs * 0.03);
        const streakX = fwdX * Math.min(2.8, speedAbs * 0.03);
        for (let i = 0; i < activeDrops; i++) {
          let ry = rainOffsets[i * 3 + 1] - fall;
          if (ry < -4) ry = 40;
          rainOffsets[i * 3 + 1] = ry;
          const x = cx + rainOffsets[i * 3];
          const y = cy - 12 + ry;
          const z = cz + rainOffsets[i * 3 + 2];
          const p = i * 6;
          rainPos[p] = x; rainPos[p + 1] = y; rainPos[p + 2] = z;
          rainPos[p + 3] = x + streakX * 0.4; rainPos[p + 4] = y - streakY; rainPos[p + 5] = z + streakZ * 0.4;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      if (snowLevel > 0.01) {
        const activeFlakes = Math.max(18, Math.floor(SNOW_COUNT * snowLevel));
        snowGeo.setDrawRange(0, activeFlakes);
        snowMat.uniforms.uOpacity.value = 0.25 + snowLevel * 0.68;
        snowClock += dt;
        const cx = camera.position.x;
        const cy = camera.position.y;
        const cz = camera.position.z;
        const fall = (4.2 + snowLevel * 3.8) * dt;
        for (let i = 0; i < activeFlakes; i++) {
          let sy = snowOffsets[i * 3 + 1] - fall;
          if (sy < -4) sy = 44;
          snowOffsets[i * 3 + 1] = sy;
          const p = i * 3;
          const sway = Math.sin(snowClock * 1.6 + snowPhase[i]) * 1.8;
          snowPos[p] = cx + snowOffsets[i * 3] + sway;
          snowPos[p + 1] = cy - 10 + sy;
          snowPos[p + 2] = cz + snowOffsets[i * 3 + 2] + Math.cos(snowClock * 1.2 + snowPhase[i]) * 1.4;
        }
        snowGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}
