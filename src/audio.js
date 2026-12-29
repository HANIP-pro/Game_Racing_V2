// =============================================================================
// Procedural Web Audio Engine — Zero External Audio Files
// - Unique 3-oscillator engine voice per car (V8 / V10 / F1 / LMP Hybrid / EV!)
// - NOS / Turbo jet-flame filtered noise + rising turbine whine
// - Tire screech when drifting/braking hard
// - Impact thud/spark for guardrail & car-to-car contacts
// - Countdown beeps (3-2-1-GO) & finish fanfare
// =============================================================================

export const ENGINE_PROFILES = {
  valkyrie_x: {
    label: 'Twin-Turbo V8',
    w1: 'sawtooth', w2: 'square', w3: 'triangle',
    baseHz: 46, rpmSpan: 124, mul2: 0.502, mul3: 1.5,
    g1: 0.50, g2: 0.16, g3: 0.34,
    filterBase: 240, filterSpan: 980, filterQ: 2.8,
    turboBase: 920, turboSpan: 1350, turboIdle: 0.012, nosPitch: 28,
    volMul: 1.00,
  },
  rosso_veloce: {
    label: 'Flat-Plane V10',
    w1: 'sawtooth', w2: 'sawtooth', w3: 'triangle',
    baseHz: 70, rpmSpan: 186, mul2: 1.498, mul3: 2.0,
    g1: 0.44, g2: 0.30, g3: 0.26,
    filterBase: 360, filterSpan: 1420, filterQ: 2.3,
    turboBase: 1120, turboSpan: 1200, turboIdle: 0.010, nosPitch: 36,
    volMul: 0.92,
  },
  apex_09: {
    label: 'High-Rev F1',
    w1: 'sawtooth', w2: 'sawtooth', w3: 'sine',
    baseHz: 112, rpmSpan: 292, mul2: 2.0, mul3: 3.01,
    g1: 0.40, g2: 0.32, g3: 0.28,
    filterBase: 500, filterSpan: 2100, filterQ: 3.2,
    turboBase: 1460, turboSpan: 1650, turboIdle: 0.013, nosPitch: 52,
    volMul: 0.82,
  },
  solaris_lmp: {
    label: 'Endurance V12 Hybrid',
    w1: 'sawtooth', w2: 'triangle', w3: 'sine',
    baseHz: 52, rpmSpan: 145, mul2: 1.25, mul3: 3.98,
    g1: 0.48, g2: 0.28, g3: 0.24,
    filterBase: 280, filterSpan: 1100, filterQ: 2.0,
    turboBase: 760, turboSpan: 1600, turboIdle: 0.016, nosPitch: 24,
    volMul: 0.98,
  },
  aerovolt_4wd: {
    label: 'Electric Hyper-Turbine',
    w1: 'triangle', w2: 'sine', w3: 'sine',
    baseHz: 138, rpmSpan: 340, mul2: 1.5, mul3: 2.5,
    g1: 0.42, g2: 0.30, g3: 0.28,
    filterBase: 600, filterSpan: 2250, filterQ: 1.8,
    turboBase: 1820, turboSpan: 2000, turboIdle: 0.020, nosPitch: 68,
    volMul: 0.80,
  },
};

export function createSoundEngine() {
  let ctx = null;
  let master = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineOsc3 = null;
  let engineG1 = null;
  let engineG2 = null;
  let engineG3 = null;
  let engineFilter = null;
  let engineGain = null;
  let nosNoiseGain = null;
  let nosFilter = null;
  let turboOsc = null;
  let turboGain = null;
  let skidGain = null;
  let skidFilter = null;
  let muted = false;
  let unlocked = false;
  let activeCarId = 'valkyrie_x';
  let activeProfile = ENGINE_PROFILES.valkyrie_x;

  function createNoiseBuffer(ac) {
    const len = ac.sampleRate * 1.5;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function applyOscProfile(p) {
    if (!unlocked || !ctx || !engineOsc1) return;
    const now = ctx.currentTime;
    engineOsc1.type = p.w1;
    engineOsc2.type = p.w2;
    engineOsc3.type = p.w3;
    engineG1.gain.setTargetAtTime(p.g1, now, 0.03);
    engineG2.gain.setTargetAtTime(p.g2, now, 0.03);
    engineG3.gain.setTargetAtTime(p.g3, now, 0.03);
    engineFilter.Q.setTargetAtTime(p.filterQ, now, 0.04);
  }

  function setCarProfile(carId) {
    const nextId = ENGINE_PROFILES[carId] ? carId : 'valkyrie_x';
    if (nextId === activeCarId && unlocked) return;
    activeCarId = nextId;
    activeProfile = ENGINE_PROFILES[nextId];
    applyOscProfile(activeProfile);
  }

  function unlock() {
    if (unlocked) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.01;
      comp.release.value = 0.14;

      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.40;
      comp.connect(master);
      master.connect(ctx.destination);

      // 3-oscillator harmonic engine synth customized per car (normalized through comp!)
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = activeProfile.filterBase;
      engineFilter.Q.value = activeProfile.filterQ;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0;

      engineOsc1 = ctx.createOscillator();
      engineOsc2 = ctx.createOscillator();
      engineOsc3 = ctx.createOscillator();
      engineG1 = ctx.createGain();
      engineG2 = ctx.createGain();
      engineG3 = ctx.createGain();

      engineOsc1.connect(engineG1);
      engineOsc2.connect(engineG2);
      engineOsc3.connect(engineG3);
      engineG1.connect(engineFilter);
      engineG2.connect(engineFilter);
      engineG3.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(comp);

      engineOsc1.frequency.value = activeProfile.baseHz;
      engineOsc2.frequency.value = activeProfile.baseHz * activeProfile.mul2;
      engineOsc3.frequency.value = activeProfile.baseHz * activeProfile.mul3;
      engineOsc1.start();
      engineOsc2.start();
      engineOsc3.start();

      // Shared white noise source for NOS jet & tire screech
      const noiseBuf = createNoiseBuffer(ctx);

      const nosSrc = ctx.createBufferSource();
      nosSrc.buffer = noiseBuf;
      nosSrc.loop = true;
      nosFilter = ctx.createBiquadFilter();
      nosFilter.type = 'bandpass';
      nosFilter.frequency.value = 780;
      nosFilter.Q.value = 1.1;
      nosNoiseGain = ctx.createGain();
      nosNoiseGain.gain.value = 0;
      nosSrc.connect(nosFilter);
      nosFilter.connect(nosNoiseGain);
      nosNoiseGain.connect(comp);
      nosSrc.start();

      // Turbo / Hybrid / EV spool whistle
      turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = activeProfile.turboBase;
      turboGain = ctx.createGain();
      turboGain.gain.value = 0;
      turboOsc.connect(turboGain);
      turboGain.connect(comp);
      turboOsc.start();

      // Tire screech
      const skidSrc = ctx.createBufferSource();
      skidSrc.buffer = noiseBuf;
      skidSrc.loop = true;
      skidFilter = ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 1550;
      skidFilter.Q.value = 5.5;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      skidSrc.connect(skidFilter);
      skidFilter.connect(skidGain);
      skidGain.connect(comp);
      skidSrc.start();

      unlocked = true;
      applyOscProfile(activeProfile);
    } catch {
      unlocked = false;
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.40, ctx.currentTime, 0.04);
    }
  }

  function update({ active, speedKmh, nosActive, slip, throttle, carId, rpm: extRpm }) {
    if (!unlocked || !ctx) return;
    if (carId && carId !== activeCarId) setCarProfile(carId);
    const now = ctx.currentTime;
    if (!active || muted) {
      engineGain.gain.setTargetAtTime(0, now, 0.08);
      nosNoiseGain.gain.setTargetAtTime(0, now, 0.06);
      turboGain.gain.setTargetAtTime(0, now, 0.06);
      skidGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const p = activeProfile;
    const kmh = Math.max(0, speedKmh);
    let rpm = 0.25;
    if (typeof extRpm === 'number' && !Number.isNaN(extRpm)) {
      rpm = Math.max(0.18, Math.min(1.0, extRpm));
    } else {
      const gearBands = [72, 118, 166, 214, 262, 308, 455];
      let prev = 0;
      for (let g = 0; g < gearBands.length; g++) {
        if (kmh <= gearBands[g] || g === gearBands.length - 1) {
          rpm = 0.32 + 0.68 * Math.min(1, (kmh - prev) / Math.max(20, gearBands[g] - prev));
          break;
        }
        prev = gearBands[g];
      }
    }

    const baseFreq = p.baseHz + rpm * p.rpmSpan + (nosActive ? p.nosPitch : 0);
    engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    engineOsc2.frequency.setTargetAtTime(baseFreq * p.mul2, now, 0.04);
    engineOsc3.frequency.setTargetAtTime(baseFreq * p.mul3, now, 0.04);
    engineFilter.frequency.setTargetAtTime(p.filterBase + rpm * p.filterSpan + (nosActive ? 500 : 0), now, 0.05);
    const engVol = (0.12 + (throttle ? 0.11 : 0.03) + rpm * 0.07) * p.volMul;
    engineGain.gain.setTargetAtTime(engVol, now, 0.05);

    // Balanced NOS jet rush & turbo whistle blended smoothly alongside engine volume (never overpowering!)
    nosNoiseGain.gain.setTargetAtTime(nosActive ? 0.085 : 0, now, 0.06);
    nosFilter.frequency.setTargetAtTime(nosActive ? 680 + (kmh / 450) * 850 : 400, now, 0.08);
    const speedRatio = Math.min(1, kmh / 450);
    turboGain.gain.setTargetAtTime(
      nosActive ? 0.026 : (kmh > 60 ? p.turboIdle * speedRatio : 0),
      now,
      0.08
    );
    turboOsc.frequency.setTargetAtTime(p.turboBase + speedRatio * p.turboSpan + (nosActive ? 420 : 0), now, 0.08);

    // Tire screech
    skidGain.gain.setTargetAtTime(Math.min(0.09, slip * 0.08), now, 0.05);
  }

  function playBeep(freq = 520, duration = 0.14, gainVal = 0.22) {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playCountdown(step) {
    if (step === 'GO') {
      playBeep(880, 0.42, 0.28);
      setTimeout(() => playBeep(1174, 0.36, 0.18), 70);
    } else {
      playBeep(440, 0.18, 0.22);
    }
  }

  function playImpact(strength = 0.5) {
    if (!unlocked || !ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    g.gain.setValueAtTime(Math.min(0.28, 0.08 + strength * 0.2), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playFinish(win = true) {
    if (!unlocked || !ctx || muted) return;
    const notes = win ? [523, 659, 784, 1046] : [440, 392, 349, 330];
    notes.forEach((n, idx) => {
      setTimeout(() => playBeep(n, 0.26, 0.22), idx * 120);
    });
  }

  return {
    unlock,
    setMuted,
    setCarProfile,
    getActiveProfile: () => activeProfile,
    isMuted: () => muted,
    update,
    playCountdown,
    playImpact,
    playFinish,
  };
}
