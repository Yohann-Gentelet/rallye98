'use strict';
// Engine note. One oscillator plays a whole four-stroke cycle (two turns of
// the crank) as a train of exhaust pulses, one per cylinder, so the pitch is
// the engine's real firing frequency and the timbre comes from how the pulses
// are spaced and how alike they are. A fixed resonance stands for the exhaust
// and intake, and a low-pass opens with engine speed and throttle.
//
// `pulses` lists each firing in the cycle as [delay, strength]: the delay is
// in firing intervals after an even spacing. `rise` and `decay` shape one
// pulse, in firing intervals: a short rise is raspy, a long one smooth.
// `formant` is the resonance [Hz, Q, dB], `bright` scales how far the
// low-pass opens, `lump` is how unevenly the engine turns at idle, in cents,
// and `gain` trims the car's level against the others.
const even = (...strengths) => strengths.map((g) => [0, g]);
const voices = {
  // 2.0 turbo four with a short rally exhaust: hard and metallic.
  206: { pulses: even(1, 0.9, 0.96, 0.88), rise: 0.05, decay: 0.45, formant: [950, 1.2, 5], bright: 1.1, lump: 5, gain: 0.85 },
  // Long-stroke Lampredi four: gruff and deep, with uneven cylinders.
  delta: { pulses: even(1, 0.8, 0.92, 0.76), rise: 0.12, decay: 0.6, formant: [280, 1, 6], bright: 0.85, lump: 8, gain: 0.7 },
  // Flat four with unequal-length headers: the pulses arrive in pairs,
  // which puts a beat at half the firing frequency under the note.
  impreza: {
    pulses: [
      [0, 1],
      [0.22, 0.62],
      [0, 0.95],
      [0.22, 0.6],
    ],
    rise: 0.1,
    decay: 0.55,
    formant: [130, 1.1, 7],
    bright: 0.9,
    lump: 9,
    gain: 0.6,
  },
  // 4G63: an iron-block four, harsh in the middle.
  lancer: { pulses: even(1, 0.88, 0.97, 0.85), rise: 0.04, decay: 0.4, formant: [620, 1.2, 5], bright: 1.05, lump: 5, gain: 0.82 },
  // 3S-GTE: the smoothest of the rally fours.
  celica: { pulses: even(1, 0.93, 0.97, 0.9), rise: 0.1, decay: 0.5, formant: [420, 1, 4], bright: 0.95, lump: 4, gain: 0.8 },
  // Group B four on an open pipe: raw, lumpy and bright.
  t16: { pulses: even(1, 0.7, 0.9, 0.66), rise: 0.02, decay: 0.35, formant: [1150, 1.4, 7], bright: 1.35, lump: 12, gain: 0.9 },
  // Twin-rotor 13B: two firings a turn like a four, but every one alike and
  // the port snaps open, so the note is a clean, nasal buzz.
  rx7: { pulses: even(1, 0.98, 1, 0.98), rise: 0.015, decay: 0.25, formant: [1500, 1.6, 8], bright: 1.5, lump: 10, gain: 0.8 },
  // 2JZ straight six: three firings a turn, even and smooth, a deep hum.
  supra: { pulses: even(1, 0.95, 0.98, 0.93, 0.97, 0.95), rise: 0.16, decay: 0.6, formant: [210, 1, 6], bright: 0.9, lump: 3, gain: 0.58 },
  // 4A-GE: a small unblown four heard mostly through its intake.
  ae86: { pulses: even(1, 0.9, 0.95, 0.87), rise: 0.03, decay: 0.35, formant: [1300, 1.2, 7], bright: 1.3, lump: 6, gain: 0.85 },
  // SR20DET: a plain turbo four through a road exhaust.
  silvia: { pulses: even(1, 0.86, 0.95, 0.83), rise: 0.07, decay: 0.5, formant: [520, 1.1, 5], bright: 1, lump: 6, gain: 0.8 },
  // RB26 straight six: the Supra's pitch with a harder, metallic edge.
  skyline: { pulses: even(1, 0.92, 0.97, 0.9, 0.96, 0.93), rise: 0.06, decay: 0.45, formant: [850, 1.3, 6], bright: 1.15, lump: 3, gain: 0.78 },
};
// Fourier series of one cycle of a voice's pulse train. Harmonic k of the
// cycle is engine order k/2. Each pulse is exp(-t/decay) - exp(-t/rise).
function engineSpectrum(voice, harmonics = 96) {
  const n = voice.pulses.length,
    real = new Float32Array(harmonics + 1),
    imag = new Float32Array(harmonics + 1),
    slow = n / voice.decay,
    fast = n / voice.rise;
  let power = 0;
  for (let k = 1; k <= harmonics; k++) {
    const w = 2 * Math.PI * k;
    // The pulse's transform: 1/(slow + jw) - 1/(fast + jw).
    const pr = slow / (slow * slow + w * w) - fast / (fast * fast + w * w),
      pi = -w / (slow * slow + w * w) + w / (fast * fast + w * w);
    let sr = 0,
      si = 0;
    voice.pulses.forEach(([delay, strength], i) => {
      const at = (w * (i + delay)) / n;
      sr += strength * Math.cos(at);
      si -= strength * Math.sin(at);
    });
    real[k] = pr * sr - pi * si;
    imag[k] = -(pr * si + pi * sr);
    power += (real[k] ** 2 + imag[k] ** 2) / 2;
  }
  const scale = 0.45 / Math.sqrt(power);
  for (let k = 1; k <= harmonics; k++) {
    real[k] *= scale;
    imag[k] *= scale;
  }
  return { real, imag };
}
// The engine's sound chain, feeding `out`. `play` is called every frame.
function createEngine(ctx, out) {
  const osc = ctx.createOscillator(),
    level = ctx.createGain(),
    tone = ctx.createBiquadFilter(),
    filter = ctx.createBiquadFilter(),
    // Slow noise on the pitch: no two turns of an engine are quite alike.
    drift = ctx.createBufferSource(),
    slow = ctx.createBiquadFilter(),
    wobble = ctx.createGain(),
    // Damage. `stumble` drops the note for each cycle a cylinder fails to
    // fire in. A crushed exhaust blows at its split joints: `rasp` is noise
    // let through in time with the firing pulses.
    stumble = ctx.createGain(),
    hiss = ctx.createBufferSource(),
    band = ctx.createBiquadFilter(),
    rasp = ctx.createGain(),
    pulse = ctx.createGain(),
    buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate),
    waves = new Map();
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  tone.type = 'peaking';
  filter.type = 'lowpass';
  filter.frequency.value = 720;
  slow.type = 'lowpass';
  slow.frequency.value = 14;
  wobble.gain.value = 0;
  osc.frequency.value = 8;
  osc.connect(level);
  level.connect(stumble);
  stumble.connect(tone);
  band.type = 'bandpass';
  band.frequency.value = 420;
  band.Q.value = 0.7;
  rasp.gain.value = 0;
  pulse.gain.value = 0;
  hiss.buffer = buffer;
  hiss.loop = true;
  hiss.connect(band);
  band.connect(rasp);
  rasp.connect(out);
  osc.connect(pulse);
  pulse.connect(rasp.gain);
  tone.connect(filter);
  filter.connect(out);
  drift.buffer = buffer;
  drift.loop = true;
  drift.connect(slow);
  slow.connect(wobble);
  wobble.connect(osc.detune);
  osc.start();
  drift.start();
  hiss.start(0, 1.3);
  let playing = null,
    voice = voices[206],
    // Workshop parts: a freer exhaust is louder and brighter, a hotter
    // engine build idles less evenly.
    pipe = 0,
    cam = 0,
    nextMiss = 0;
  // `misfire` is the share of the engine's cycles in which a cylinder fails
  // to fire and `crushed` how far the exhaust is flattened, each 0 to 1.
  function play(car, rpm, load, misfire = 0, crushed = 0) {
    const t = ctx.currentTime,
      set = (p, v) => p.setTargetAtTime(v, t, 0.034);
    if (car !== playing) {
      playing = car;
      voice = voices[car.id] ?? voices[206];
      if (!waves.has(voice)) {
        const { real, imag } = engineSpectrum(voice);
        waves.set(voice, ctx.createPeriodicWave(real, imag, { disableNormalization: true }));
      }
      osc.setPeriodicWave(waves.get(voice));
      const [hz, q, db] = voice.formant;
      tone.frequency.value = hz;
      tone.Q.value = q;
      pipe = car.exhaust ?? 0;
      cam = car.lumpy ?? 0;
      tone.gain.value = db + 2 * pipe;
      level.gain.value = voice.gain * (1 + 0.2 * pipe);
    }
    // One cycle is two turns of the crank.
    set(osc.frequency, rpm / 120);
    // A flattened pipe muffles the note and booms.
    set(filter.frequency, 205 + (rpm * 0.115 + load * 760) * voice.bright * (1 + 0.18 * pipe) * (1 - 0.5 * crushed));
    set(tone.frequency, voice.formant[0] * (1 - 0.35 * crushed));
    set(tone.gain, voice.formant[2] + 2 * pipe + 5 * crushed);
    set(pulse.gain, 5 * crushed * (0.3 + 0.7 * load));
    // A miss is a hole one or two cycles long, at random: `misfire` of them
    // for every cycle the engine turns.
    if (misfire > 0 && t >= nextMiss) {
      const cycle = 120 / rpm,
        hole = cycle * (Math.random() < 0.3 ? 2 : 1);
      stumble.gain.cancelScheduledValues(t);
      stumble.gain.setValueAtTime(0.2, t);
      stumble.gain.setTargetAtTime(1, t + hole, 0.008);
      nextMiss = t + hole + (cycle * -Math.log(1 - Math.random())) / misfire;
    }
    // The filtered noise is about 0.018 RMS, and an engine runs most
    // unevenly at idle.
    set(wobble.gain, ((voice.lump + 4 * cam + 30 * misfire) / 0.018) * (1.5 - rpm / 7600));
  }
  return { play };
}
