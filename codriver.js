'use strict';
// Distance is measured on the centreline. Use the same signed bends and
// landmarks as the cards, even when the car has cut across a corner.
function nextCall(notes, index, s, speed, early) {
  const n = notes[index];
  if (!n) return;
  const distance = n.s - s;
  // Slippery surfaces need a lower corner speed and a longer stop.
  const grip = road.grip ?? 1;
  const corner = n.kind === 'turn' ? Math.sqrt(n.radius * 6 * grip) : n.kind === 'bridge' ? 22 : 35;
  const braking = max(0, (speed * speed - corner * corner) / (13 * grip));
  const lead = max(75, speed * (early ? 4.7 : 3.6) + braking);
  if (distance > lead && (index || distance > 150)) return;
  const words = [];
  const linked = index && n.s - notes[index - 1].end < 45 && s <= notes[index - 1].end;
  if (linked && distance > speed * 1.8) words.push('into');
  else if (distance >= max(45, speed * 2.7)) {
    const metres = [50, 80, 100, 120, 150, 200, 250, 300].reduce((a, b) =>
      abs(b - distance) < abs(a - distance) ? b : a,
    );
    words.push(String(metres));
  }
  words.push(...callFor(n));
  // Read on through anything that follows within 30 m, as one call.
  let count = 1;
  while (count < 3 && notes[index + count] && notes[index + count].s - notes[index + count - 1].end < 30)
    words.push('into', ...callFor(notes[index + count++]));
  return { words, count };
}
// The words for one corner or landmark, without its distance: direction and
// grade or shape, then plus or minus, short or long, what it tightens to and
// whether something solid sits on the inside.
function callFor(n) {
  if (n.kind !== 'turn') return [n.kind];
  const side = n.dir < 0 ? 'left' : 'right';
  const words = [side + (n.shape || n.severity)];
  if (n.modifier) words.push(n.modifier);
  if (n.extent) words.push(n.extent);
  if (n.tightens) words.push('tightens' + n.tightens);
  if (n.cut) words.push('dontcut');
  return words;
}
// Seconds of sound in a clip: one mu-law byte per sample.
function clipLength(key) {
  const text = voiceClips[key];
  return (text.length * 0.75 - (text.endsWith('==') ? 2 : text.endsWith('=') ? 1 : 0)) / voiceRate;
}
// How a call is said: which clips, when each starts and how fast it plays.
// A corner and its plus or minus are one recorded phrase. Every phrase has
// two takes: the one keyed with a comma was spoken with more to come and
// holds its pitch up, the other falls to a full stop and ends the call.
// Across the call the pitch also drifts down a little, as it does through a
// spoken sentence.
function phrasing(words) {
  const said = [];
  for (let i = 0; i < words.length; i++) {
    const fused = words[i] + words[i + 1];
    if (/minus$|plus$/.test(fused) && voiceClips[fused]) said.push(fused), i++;
    else said.push(words[i]);
  }
  let at = 0;
  const clips = said.map((word, i) => {
    const last = i === said.length - 1,
      held = word + ',';
    const key = voiceClips[last ? word : held] ? (last ? word : held) : last ? held : word;
    const rate = last ? (i ? 0.985 : 1) : 1.015;
    const clip = { key, at, rate };
    at += clipLength(key) / rate + (last ? 0 : 0.04);
    return clip;
  });
  return { clips, length: at };
}

function intercom(ctx, output = ctx.destination) {
  const clips = new Map(),
    active = new Set();
  // A headset microphone: no rumble, a lift where consonants sit so "five",
  // "six" and "fifty" cut through the engine, and a soft ceiling on peaks.
  const low = ctx.createBiquadFilter(),
    high = ctx.createBiquadFilter(),
    presence = ctx.createBiquadFilter(),
    mic = ctx.createWaveShaper();
  high.type = 'highpass';
  high.frequency.value = 245;
  presence.type = 'peaking';
  presence.frequency.value = 2700;
  presence.Q.value = 0.8;
  presence.gain.value = 4;
  low.type = 'lowpass';
  low.frequency.value = 5200;
  mic.curve = Float32Array.from({ length: 257 }, (_, i) => (Math.tanh((i / 128 - 1) * 1.3) / Math.tanh(1.3)) * 0.8);
  mic.oversample = '2x';
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -17;
  compressor.knee.value = 9;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.085;
  high.connect(presence).connect(low).connect(mic).connect(compressor).connect(output);
  function clip(key) {
    if (!clips.has(key)) {
      const bytes = atob(voiceClips[key]),
        buf = ctx.createBuffer(1, bytes.length, voiceRate);
      const samples = buf.getChannelData(0);
      // Expand G.711 mu-law to signed PCM.
      for (let i = 0; i < bytes.length; i++) {
        const u = ~bytes.charCodeAt(i) & 255;
        const magnitude = (((u & 15) * 8 + 132) << ((u >> 4) & 7)) - 132;
        samples[i] = ((u & 128 ? -1 : 1) * magnitude) / 32768;
      }
      clips.set(key, buf);
    }
    return clips.get(key);
  }
  let until = 0,
    index = 0,
    reading = -1;
  function busy() {
    return ctx.currentTime < until;
  }
  function stop(reset = false) {
    for (const source of active) source.stop();
    active.clear();
    if (reset) index = 0;
    else if (busy() && reading >= 0) index = reading;
    reading = -1;
    until = 0;
  }
  function speak(words, note = -1) {
    reading = note;
    const start = ctx.currentTime + 0.008,
      plan = phrasing(words);
    // The same clip is never played at quite the same pitch twice.
    const wobble = 1 + (Math.random() - 0.5) * 0.02;
    for (const { key, at, rate } of plan.clips) {
      const src = ctx.createBufferSource();
      src.buffer = clip(key);
      src.playbackRate.value = rate * wobble;
      src.connect(high);
      active.add(src);
      src.onended = () => active.delete(src);
      src.start(start + at);
    }
    until = start + plan.length;
  }
  function read(notes, c, early) {
    if (busy() || c.speed < 0 || abs(wrap(c.course - c.near.yaw)) > PI / 2) return;
    const s = c.near.s;
    while (index < notes.length && notes[index].s <= s) index++;
    const call = nextCall(notes, index, s, c.speed, early);
    if (!call) return;
    speak(call.words, index);
    index += call.count;
  }
  return { stop, busy, speak, read };
}
