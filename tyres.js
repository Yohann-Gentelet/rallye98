'use strict';
// Tyre noise while the contact patches slide. Three layers, mixed by what is
// under the wheels:
//   squeal  rubber sticking and letting go on a hard surface. Each of two
//           tyres is a narrow resonance excited by noise, so the note wavers
//           the way a real one does, and the pair is overdriven a little for
//           the harsh upper harmonics. It chirps in and out near the limit
//           and becomes a steady howl deep in a slide.
//   scrub   the low roar of the tread being dragged sideways.
//   spray   loose stones, earth or snow thrown into the wheel arches: short
//           grains of noise, denser and brighter the faster the patch slides.
//
// A surface gives the level of each layer and the pitch of scrub and spray.
const slideVoices = {
  TARMAC: { squeal: 1, scrub: 0.55, spray: 0, low: 430, high: 3000 },
  GRAVEL: { squeal: 0, scrub: 0.75, spray: 1, low: 310, high: 2700 },
  DIRT: { squeal: 0, scrub: 0.95, spray: 0.6, low: 260, high: 2000 },
  MUD: { squeal: 0, scrub: 1, spray: 0.3, low: 180, high: 1100 },
  // Snow packs under the tyre: a soft, bright hiss with little body.
  SNOW: { squeal: 0, scrub: 0.4, spray: 0.45, low: 560, high: 5200 },
  VERGE: { squeal: 0, scrub: 0.8, spray: 0.15, low: 220, high: 1500 },
};
// The sliding-tyre chain, feeding `out`. `noise` is a buffer of white noise.
// `play` is called every frame.
function createTyres(ctx, out, noise) {
  const source = (buffer, offset) => {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.start(0, offset);
    return node;
  };
  const filter = (type, frequency, q) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  };
  const gain = (value) => {
    const node = ctx.createGain();
    node.gain.value = value;
    return node;
  };
  const chain = (...nodes) => nodes.reduce((a, b) => (a.connect(b), b));
  const hiss = source(noise, 0.13);

  // Squeal. Two tyres a little apart in pitch, each wandering on its own.
  const squeal = gain(0),
    drive = gain(1),
    shaper = ctx.createWaveShaper(),
    curve = new Float32Array(257);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(2.2 * (i / 128 - 1));
  shaper.curve = curve;
  // The shaper's harmonics run past what a tyre makes: take the top off.
  chain(drive, shaper, filter('lowpass', 5200, 0.5), squeal, out);
  const tyres = [1, 1.122].map((ratio, i) => {
    const ring = filter('bandpass', 700 * ratio, 30),
      wander = gain(0);
    // Slow noise on the pitch, about 0.013 RMS before the gain.
    chain(source(noise, 0.29 + 0.4 * i), filter('lowpass', 7, 0.7), wander, ring.detune);
    chain(hiss, ring, gain(i ? 9 : 12), drive);
    return { ring, wander, ratio };
  });
  // Near the limit the rubber grips and lets go: the level flutters.
  const chirp = gain(0);
  chain(source(noise, 0.71), filter('lowpass', 11, 0.7), chirp, squeal.gain);

  // Scrub.
  const drag = filter('bandpass', 300, 0.9),
    scrub = gain(0);
  chain(hiss, drag, scrub, out);

  // Spray. Two seconds of grains: each a burst of noise a few milliseconds
  // long, at random strengths, a little over a hundred a second.
  const grains = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    data = grains.getChannelData(0);
  let env = 0,
    decay = 0;
  for (let i = 0; i < data.length; i++) {
    if (Math.random() < 110 / ctx.sampleRate) {
      const hit = Math.random() ** 2;
      if (hit > env) {
        env = hit;
        decay = Math.exp(-1 / (ctx.sampleRate * (0.0012 + 0.005 * Math.random())));
      }
    }
    // Fade the last tenth of a second so the loop closes silently.
    data[i] = env * (Math.random() * 2 - 1) * Math.min(1, (data.length - i) / (ctx.sampleRate * 0.1));
    env *= decay;
  }
  const stones = source(grains, 0),
    rattle = filter('bandpass', 2600, 0.7),
    spray = gain(0);
  chain(stones, rattle, spray, out);

  // `slide` is 0 to 1, `speed` in m/s, `kind` a surface name, `grass` the
  // share of the wheels on the verge, `wet` whether it is raining.
  function play(slide, speed, kind, grass, wet) {
    const t = ctx.currentTime,
      set = (p, v, tau = 0.04) => p.setTargetAtTime(v, t, tau),
      a = slideVoices[kind] ?? slideVoices.GRAVEL,
      b = slideVoices.VERGE,
      of = (key) => a[key] + (b[key] - a[key]) * grass,
      ease = (x) => x * x * (3 - 2 * x);
    // Water between rubber and road all but silences the squeal.
    const howl = of('squeal') * (wet ? 0.2 : 1) * ease(Math.min(1, Math.max(0, (slide - 0.04) / 0.5)));
    // The note rises with how fast the rubber is dragged and how hard it is
    // pressed, which goes with the car's speed.
    const pitch = 610 * (1 + 0.3 * slide) + 5 * Math.min(speed, 45);
    for (const tyre of tyres) {
      set(tyre.ring.frequency, pitch * tyre.ratio, 0.09);
      // Cents: steadier once the tyre has let go completely.
      set(tyre.wander.gain, 2600 - 1300 * slide);
    }
    set(drive.gain, 0.55 + 0.75 * slide);
    set(squeal.gain, 0.21 * howl);
    // The slow noise is about 0.016 RMS before the gain.
    set(chirp.gain, 6.3 * howl * (1 - slide));
    // Loose layers come in as soon as anything slides.
    const loose = Math.sqrt(slide);
    set(drag.frequency, of('low') * (1 + 0.7 * slide));
    set(scrub.gain, 1.9 * of('scrub') * loose * (0.4 + 0.6 * slide));
    set(rattle.frequency, of('high') * (0.8 + 0.5 * slide));
    set(stones.playbackRate, 0.6 + 0.8 * slide + 0.012 * Math.min(speed, 45));
    set(spray.gain, 1.5 * of('spray') * loose);
  }
  return { play };
}
