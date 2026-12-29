// =============================================================================
// Procedural Web Audio Engine — Zero External Audio Files
// - Multi-harmonic racing engine note modulated by RPM/gear
// - NOS / Turbo jet-flame filtered noise + rising turbine whine
// - Tire screech when drifting/braking hard
// - Impact thud/spark for guardrail & car-to-car contacts
// - Countdown beeps (3-2-1-GO) & finish fanfare
// =============================================================================

export function createSoundEngine() {
  let ctx = null;
  let master = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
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

  function createNoiseBuffer(ac) {
    const len = ac.sampleRate * 1.5;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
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
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.36;
      master.connect(ctx.destination);

      // Engine harmonic synth
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 320;
      engineFilter.Q.value = 2.6;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0;

      engineOsc1 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc1.frequency.value = 72;

      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'triangle';
      engineOsc2.frequency.value = 144;

      engineOsc1.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);

      engineOsc1.start();
      engineOsc2.start();

      // Shared white noise source for NOS jet & tire screech
      const noiseBuf = createNoiseBuffer(ctx);

      const nosSrc = ctx.createBufferSource();
      nosSrc.buffer = noiseBuf;
      nosSrc.loop = true;
      nosFilter = ctx.createBiquadFilter();
      nosFilter.type = 'bandpass';
      nosFilter.frequency.value = 780;
      nosFilter.Q.value = 0.8;
      nosNoiseGain = ctx.createGain();
      nosNoiseGain.gain.value = 0;
      nosSrc.connect(nosFilter);
      nosFilter.connect(nosNoiseGain);
      nosNoiseGain.connect(master);
      nosSrc.start();

      // Turbo spool whistle
      turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.value = 900;
      turboGain = ctx.createGain();
      turboGain.gain.value = 0;
      turboOsc.connect(turboGain);
      turboGain.connect(master);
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
      skidGain.connect(master);
      skidSrc.start();

      unlocked = true;
    } catch {
      unlocked = false;
    }
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (master && ctx) {
      master.gain.setTargetAtTime(muted ? 0 : 0.36, ctx.currentTime, 0.04);
    }
  }

  function update({ active, speedKmh, nosActive, slip, throttle }) {
    if (!unlocked || !ctx) return;
    const now = ctx.currentTime;
    if (!active || muted) {
      engineGain.gain.setTargetAtTime(0, now, 0.08);
      nosNoiseGain.gain.setTargetAtTime(0, now, 0.06);
      turboGain.gain.setTargetAtTime(0, now, 0.06);
      skidGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    // Fake gear RPM sawtooth curve for authentic upshifts
    const kmh = Math.max(0, speedKmh);
    const gearBands = [72, 118, 166, 214, 262, 308, 455];
    let prev = 0;
    let rpm = 0.25;
    for (let g = 0; g < gearBands.length; g++) {
      if (kmh <= gearBands[g] || g === gearBands.length - 1) {
        rpm = 0.32 + 0.68 * Math.min(1, (kmh - prev) / Math.max(20, gearBands[g] - prev));
        break;
      }
      prev = gearBands[g];
    }

    const baseFreq = 62 + rpm * 155 + (nosActive ? 34 : 0);
    engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.04);
    engineFilter.frequency.setTargetAtTime(280 + rpm * 1150 + (nosActive ? 550 : 0), now, 0.05);
    const engVol = 0.09 + (throttle ? 0.09 : 0.03) + rpm * 0.07;
    engineGain.gain.setTargetAtTime(engVol, now, 0.05);

    // NOS turbo roar + turbine whistle
    nosNoiseGain.gain.setTargetAtTime(nosActive ? 0.28 : 0, now, 0.06);
    nosFilter.frequency.setTargetAtTime(nosActive ? 680 + (kmh / 450) * 900 : 400, now, 0.08);
    turboGain.gain.setTargetAtTime(nosActive ? 0.055 : (kmh > 180 ? 0.014 : 0), now, 0.08);
    turboOsc.frequency.setTargetAtTime(950 + (kmh / 450) * 1400 + (nosActive ? 450 : 0), now, 0.08);

    // Tire screech
    skidGain.gain.setTargetAtTime(Math.min(0.11, slip * 0.095), now, 0.05);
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
    isMuted: () => muted,
    update,
    playCountdown,
    playImpact,
    playFinish,
  };
}
