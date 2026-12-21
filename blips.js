'use strict';
// Menu sounds, synthesised: a tick for the cursor, glassy two-note chimes to
// confirm and to go back, and a rising flourish when a stage is chosen. The
// chimes are a sine bent by a second one (FM), bright at the strike and
// purer as they ring, like the tone generators of the time.
function menuSounds(ctx, output) {
  const out = ctx.createGain(),
    echo = ctx.createDelay(0.5),
    feed = ctx.createGain(),
    send = ctx.createGain();
  out.connect(output);
  // A short slap of echo gives the chimes some room.
  echo.delayTime.value = 0.13;
  feed.gain.value = 0.28;
  send.gain.value = 0.3;
  send.connect(echo).connect(feed).connect(echo);
  echo.connect(out);
  // One note. `fm` is how hard the second sine bends the first, `ratio` its
  // pitch against it; `bend` slides the pitch over the note's length.
  function ping(t, freq, len, level, { fm = 0, ratio = 3.5, bend = 1, type = 'sine', wet = true } = {}) {
    const osc = ctx.createOscillator(),
      amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(freq * bend, t + len);
    if (fm) {
      const mod = ctx.createOscillator(),
        depth = ctx.createGain();
      mod.frequency.value = freq * ratio;
      depth.gain.setValueAtTime(freq * fm, t);
      depth.gain.exponentialRampToValueAtTime(freq * fm * 0.05, t + len * 0.6);
      mod.connect(depth).connect(osc.frequency);
      mod.start(t);
      mod.stop(t + len + 0.05);
    }
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + 0.004);
    amp.gain.exponentialRampToValueAtTime(0.0005, t + len);
    osc.connect(amp).connect(out);
    if (wet) amp.connect(send);
    osc.start(t);
    osc.stop(t + len + 0.05);
  }
  // A breath of noise swept upwards.
  function sweep(t, len, level) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate),
      data = buffer.getChannelData(0),
      src = ctx.createBufferSource(),
      band = ctx.createBiquadFilter(),
      amp = ctx.createGain();
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    src.buffer = buffer;
    band.type = 'bandpass';
    band.Q.value = 1.4;
    band.frequency.setValueAtTime(700, t);
    band.frequency.exponentialRampToValueAtTime(6500, t + len);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + len * 0.7);
    amp.gain.linearRampToValueAtTime(0, t + len);
    src.connect(band).connect(amp).connect(out);
    amp.connect(send);
    src.start(t);
  }
  const sounds = {
    // Cursor up and down.
    move(t) {
      ping(t, 1320, 0.05, 0.1, { type: 'triangle', bend: 0.82, wet: false });
    },
    // A value changed with left and right.
    turn(t) {
      ping(t, 1760, 0.045, 0.08, { type: 'triangle', bend: 0.9, wet: false });
    },
    accept(t) {
      ping(t, 988, 0.12, 0.1, { fm: 1.2 });
      ping(t + 0.07, 1480, 0.34, 0.11, { fm: 1.2 });
    },
    back(t) {
      ping(t, 880, 0.1, 0.09, { fm: 0.7, ratio: 2 });
      ping(t + 0.065, 587, 0.26, 0.1, { fm: 0.7, ratio: 2 });
    },
    // The pause menu coming up.
    open(t) {
      ping(t, 660, 0.2, 0.08, { fm: 0.8 });
      ping(t, 990, 0.2, 0.06, { fm: 0.8 });
    },
    // Off to the start line.
    start(t) {
      sweep(t, 0.4, 0.07);
      [659, 988, 1319, 1976].forEach((freq, k) => ping(t + k * 0.065, freq, k === 3 ? 0.7 : 0.22, 0.09, { fm: 1.4 }));
    },
  };
  return {
    play(name) {
      sounds[name]?.(ctx.currentTime + 0.005);
    },
  };
}
