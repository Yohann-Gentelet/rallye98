'use strict';
// Original soundtrack: ambient drum and bass, four tunes that take turns in
// the menus and one for each rally. The garage rotates through three slower jazz-fusion pieces
// in the manner of a late-90s car showroom. The break kit, percussion, pads and keys
// are samples from samples.js (built by tools/samples.py, mostly from
// public-domain recordings of real instruments). The acid line, the basses,
// the wind-synth lead and the brass are synthesised live.
function soundtrack(ctx, output = ctx.destination) {
  const bank = {};
  for (const [name, s] of Object.entries(musicSamples)) {
    const bytes = atob(s.data),
      buffer = ctx.createBuffer(1, bytes.length / 2, s.rate),
      pcm = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++)
      pcm[i] = ((((bytes.charCodeAt(i * 2 + 1) << 8) | bytes.charCodeAt(i * 2)) << 16) >> 16) / 32768;
    bank[name] = { buffer, base: s.base ?? 60, loop: !!s.loop };
  }
  const gain = (value, ...to) => {
    const node = ctx.createGain();
    node.gain.value = value;
    for (const dest of to) node.connect(dest);
    return node;
  };
  const lowpass = (freq, q = 0.7) => {
    const node = ctx.createBiquadFilter();
    node.frequency.value = freq;
    node.Q.value = q;
    return node;
  };
  const curve = (drive) => Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 511.5 - 1) * drive));

  // Mix: everything meets at `mix`, which ducks for a moment on a tune change.
  const out = gain(0),
    squash = ctx.createDynamicsCompressor(),
    mix = gain(1, out);
  squash.threshold.value = -15;
  squash.knee.value = 8;
  squash.ratio.value = 4;
  squash.attack.value = 0.008;
  squash.release.value = 0.18;
  out.connect(squash).connect(output);

  // A long, dark hall. The impulse is noise that dulls as it decays.
  const hall = ctx.createConvolver(),
    hallIn = gain(1, hall),
    seconds = 3,
    impulse = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let low = 0;
    for (let i = Math.floor(ctx.sampleRate * 0.018); i < data.length; i++) {
      const t = i / ctx.sampleRate;
      low += (Math.random() * 2 - 1 - low) * (0.55 - (0.4 * t) / seconds);
      data[i] = low * Math.exp(-t / 0.6);
    }
  }
  hall.buffer = impulse;
  hall.connect(gain(0.55, mix));

  // Ping-pong echo on dotted eighths, darker with every repeat.
  const left = ctx.createDelay(1),
    right = ctx.createDelay(1),
    echoIn = gain(1, left),
    echoTone = lowpass(2600),
    panTo = (pan, dest) => {
      const node = ctx.createStereoPanner();
      node.pan.value = pan;
      node.connect(dest);
      return node;
    };
  left.connect(right).connect(echoTone).connect(gain(0.42, left));
  left.connect(panTo(-0.8, mix));
  right.connect(panTo(0.8, mix));

  const drumBus = gain(1, mix, gain(0.05, hallIn)),
    keys = gain(1.3, mix, gain(0.5, hallIn), gain(0.3, echoIn)),
    padTone = lowpass(2400, 0.5),
    padBus = gain(1, padTone),
    sway = ctx.createOscillator();
  padTone.connect(mix);
  padTone.connect(gain(0.65, hallIn));
  // The pads open and close slowly on their own.
  sway.frequency.value = 0.045;
  sway.connect(gain(1100, padTone.frequency));
  sway.start();

  // Acid: one saw through a squelchy four-pole filter, then overdrive.
  const acidOsc = ctx.createOscillator(),
    poleA = lowpass(300, 12),
    poleB = lowpass(300, 2.5),
    acidAmp = gain(0),
    acidDrive = ctx.createWaveShaper(),
    acidOut = gain(0.2, mix, gain(0.35, echoIn), gain(0.2, hallIn));
  acidOsc.type = 'sawtooth';
  acidDrive.curve = curve(3);
  acidOsc.connect(poleA).connect(poleB).connect(acidAmp).connect(acidDrive).connect(acidOut);
  acidOsc.start();
  let acidTied = false;

  const subDrive = ctx.createWaveShaper();
  subDrive.curve = curve(1.6);
  subDrive.connect(gain(0.27, mix));

  // The fusion band: a drier bus for comping, a plucked bass, a wind-synth
  // lead with a slow vibrato and a section of sawtooth brass.
  const compBus = gain(1, mix, gain(0.28, hallIn)),
    bassOut = gain(0.26, mix),
    leadTone = lowpass(2400, 0.8),
    brassOut = gain(0.03, mix, gain(0.45, hallIn)),
    vibrato = ctx.createOscillator(),
    wobble = gain(8);
  leadTone.connect(gain(0.1, mix, gain(0.5, hallIn), gain(0.3, echoIn)));
  vibrato.frequency.value = 5.2;
  vibrato.connect(wobble);
  vibrato.start();

  const hz = (note) => 440 * 2 ** ((note - 69) / 12),
    live = new Set(),
    vary = (level) => level * (0.8 + Math.random() * 0.4);
  function track_(src) {
    live.add(src);
    src.onended = () => live.delete(src);
  }
  // Play a sample. With `len` it is held (and looped if it is a loop) and
  // then released; without, it rings out.
  function play(name, t, { note, rate = 1, level = 1, pan = 0, len, attack = 0.003, release = 0.1, to = drumBus } = {}) {
    const s = bank[name],
      src = ctx.createBufferSource(),
      amp = ctx.createGain();
    src.buffer = s.buffer;
    src.playbackRate.value = note == null ? rate : 2 ** ((note - s.base) / 12);
    src.connect(amp).connect(pan ? panTo(pan, to) : to);
    if (len == null) {
      amp.gain.value = level;
      src.start(t);
    } else {
      src.loop = s.loop;
      amp.gain.setValueAtTime(0, t);
      amp.gain.linearRampToValueAtTime(level, t + attack);
      amp.gain.setValueAtTime(level, t + Math.max(len, attack));
      amp.gain.linearRampToValueAtTime(0, t + Math.max(len, attack) + release);
      src.start(t, s.loop ? Math.random() * s.buffer.duration : 0);
      src.stop(t + Math.max(len, attack) + release + 0.02);
    }
    track_(src);
  }
  function sub(t, note, len) {
    const osc = ctx.createOscillator(),
      amp = gain(0, subDrive);
    osc.frequency.value = hz(note);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.8, t + 0.012);
    amp.gain.setValueAtTime(0.8, t + len);
    amp.gain.linearRampToValueAtTime(0, t + len + 0.05);
    osc.connect(amp);
    osc.start(t);
    osc.stop(t + len + 0.07);
    track_(osc);
  }
  const wave = (type, note, cents, t, end, to) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = hz(note);
    osc.detune.value = cents;
    osc.connect(to);
    osc.start(t);
    osc.stop(end);
    track_(osc);
    return osc;
  };
  // A fingered electric bass: the filter closes as the string settles. A pop
  // is the octave snapped with the finger, brighter and shorter.
  function pluckBass(t, note, len, pop) {
    const f = hz(note),
      tone = lowpass(f, pop ? 4 : 2),
      amp = gain(0, bassOut),
      end = t + len + 0.2;
    tone.frequency.setValueAtTime(Math.min(f * (pop ? 14 : 8), 4200), t);
    tone.frequency.setTargetAtTime(f * 2.4, t, pop ? 0.045 : 0.08);
    tone.connect(amp);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(pop ? 0.85 : 1, t + 0.005);
    amp.gain.setTargetAtTime(0.5, t + 0.005, 0.13);
    amp.gain.setTargetAtTime(0, t + len, 0.025);
    wave('sawtooth', note, 0, t, end, tone);
    wave('sine', note, 0, t, end, gain(pop ? 0.3 : 0.8, amp));
  }
  function windSynth(t, note, len) {
    const amp = gain(0, leadTone),
      end = t + len + 0.3;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(1, t + 0.03);
    amp.gain.setTargetAtTime(0.72, t + 0.03, 0.22);
    amp.gain.setTargetAtTime(0, t + len, 0.04);
    wobble.connect(wave('sawtooth', note, -5, t, end, amp).detune);
    wobble.connect(wave('square', note, 5, t, end, gain(0.45, amp)).detune);
  }
  function brass(t, notes, len) {
    const tone = lowpass(500, 1.2),
      amp = gain(0, brassOut),
      end = t + len + 0.2;
    tone.frequency.setValueAtTime(500, t);
    tone.frequency.linearRampToValueAtTime(3400, t + 0.03);
    tone.frequency.setTargetAtTime(1200, t + 0.03, 0.12);
    tone.connect(amp);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(1, t + 0.012);
    amp.gain.setTargetAtTime(0, t + len, 0.03);
    for (const note of notes) for (const cents of [-8, 8]) wave('sawtooth', note, cents, t, end, tone);
  }
  // `knob` is the cutoff, 0 to 1. A slide glides into the next note without
  // retriggering the envelope, as on the original hardware.
  function acid(t, sd, step, root, knob) {
    const freq = hz(root + step.note),
      rest = 170 * 2 ** (knob * 2.9);
    if (acidTied) acidOsc.frequency.exponentialRampToValueAtTime(freq, t + sd * 0.5);
    else {
      acidOsc.frequency.setValueAtTime(freq, t);
      for (const pole of [poleA, poleB]) {
        pole.frequency.setValueAtTime(Math.min(rest * (step.accent ? 8 : 3.5), 9000), t);
        pole.frequency.setTargetAtTime(rest, t + 0.004, step.accent ? 0.05 : 0.11);
      }
      acidAmp.gain.setTargetAtTime(step.accent ? 1 : 0.62, t, 0.003);
    }
    if (step.slide) acidOsc.frequency.setValueAtTime(freq, t + sd * 0.98);
    else acidAmp.gain.setTargetAtTime(0, t + sd * 0.62, 0.012);
    acidTied = step.slide;
  }
  function acidOff(t) {
    if (acidTied) acidAmp.gain.setTargetAtTime(0, t, 0.012);
    acidTied = false;
  }

  // --- Tunes ---------------------------------------------------------------
  // Chords last two bars: [sub note, pad notes]. Lead phrases are two bars of
  // sixteenths: a digit picks a note of the scale, a dash holds it. Acid lines
  // are semitones above the acid root; ! is an accent, ~ slides to the next.
  const line = (text) =>
    text.split(' ').map((token) =>
      token === '.' ? null : { note: parseInt(token), accent: token.includes('!'), slide: token.includes('~') },
    );
  const phrase = (text) => {
    const notes = [];
    for (let i = 0; i < text.length; i++)
      if (text[i] >= '0' && text[i] <= '9') {
        let len = 1;
        while (text[i + len] === '-') len++;
        notes.push([i, Number(text[i]), len]);
      }
    return notes;
  };
  const FILL = 'k..s..s.k.s.sgss',
    PERC = {
      x: ['shaker', 0.3, 0.35],
      c: ['congaLow', 0.4, -0.3],
      C: ['congaHigh', 0.34, 0.3],
      t: ['tambourine', 0.24, -0.35],
      v: ['clave', 0.2, 0.4],
      s: ['sleigh', 0.26, -0.35],
      d: ['doum', 0.4, -0.25],
      D: ['tek', 0.3, 0.3],
    };
  const tracks = {
    // Service park at dusk. F minor, unhurried.
    menu: {
      bars: 64,
      bpm: 160,
      pad: 'warm',
      chords: [
        [29, [53, 56, 60, 63, 67]],
        [37, [49, 53, 56, 60, 63]],
        [39, [51, 55, 58, 60, 65]],
        [36, [48, 51, 55, 58, 65]],
      ],
      drums: ['k...s.....k.s...', 'k...s..g..k.s...'],
      hats: ['h.h.h.h.h.h.h.o.'],
      perc: ['x.x.x.x.x.x.x.x.'],
      lead: {
        inst: 'rhodes',
        level: 0.2,
        scale: [65, 68, 70, 72, 75, 77, 80],
        phrases: [
          '3-----4---3---1-------0-........',
          '....1---3-----4-5-------........',
          '4-----2---1---2-------4-........',
          '....3---1-----0---2---1-........',
        ],
      },
      arp: { inst: 'bell', level: 0.05, steps: '......x.......x.' },
      acidRoot: 53,
      acid: ['0 . . 0 . . 12~ 10 . . 0 . . 7 . .', '0 . . 0 . . 12~ 10 . . 0 . 7! . 10~ 12'],
    },
    // Fast forest gravel. D dorian, vibraphone over a rolling break.
    fin: {
      bpm: 172,
      pad: 'warm',
      chords: [
        [38, [50, 53, 57, 60, 64]],
        [40, [52, 55, 59, 62, 69]],
        [41, [53, 57, 60, 64, 67]],
        [31, [55, 59, 62, 64, 69]],
      ],
      drums: ['k.k.s..g.gk.s..g', 'k.k.s..g.gk...s.', 'k.k.s..g.gk.s..g', '.gk.s..g.gk...s.'],
      hats: ['h.h.h.h.h.h.h.h.', 'h.h.h.h.h.h.h.o.'],
      perc: ['..x...x...x...x.'],
      snare: 1.06,
      lead: {
        inst: 'bell',
        level: 0.1,
        scale: [62, 64, 67, 69, 72, 74, 76, 79],
        phrases: [
          '5-------....3---4-------....2---',
          '3-------....1---2-------........',
          '4-------....6---5-------....3---',
          '2-------....3---1-------........',
        ],
      },
      arp: { inst: 'rhodes', level: 0.1, steps: 'x..x..x.x..x..x.' },
      acidRoot: 50,
      acid: ['0 0 . 12 . 0 . 7! . 0 12~ 10 . 0 . 7', '0 0 . 12 . 0 . 7! . 12 . 10~ 12! . 7~ 10'],
    },
    // Snowbanks and silence. F sharp minor, glockenspiel, wine glasses and sleigh bells.
    swe: {
      bpm: 164,
      pad: 'air',
      chords: [
        [30, [54, 57, 61, 64, 68]],
        [38, [50, 54, 57, 61, 64]],
        [33, [57, 59, 61, 64, 69]],
        [40, [52, 56, 59, 61, 66]],
      ],
      drums: ['k...s.....k.s...', 'k...s..g..k.s..g'],
      hats: ['hhhhhhhhhhhhhhhh', 'hhhhhhhhhhhhhho.'],
      perc: ['s...s...s...s...'],
      shimmer: true,
      snare: 1.12,
      lead: {
        inst: 'glock',
        level: 0.294,
        scale: [78, 81, 83, 85, 88, 90, 93],
        phrases: [
          '3---------------1-------2-------',
          '4-----------3---........1-------',
          '2---------------3-----4---------',
          '1-----------....0---------------',
        ],
      },
      arp: { inst: 'rhodes', level: 0.08, steps: '..x...x...x...x.' },
      acidRoot: 54,
      acid: ['0 . . 12! . . 0 . 7~ 10 . . 0 . 12 .', '0 . . 12! . . 0 . 7~ 10 . 12~ 19! . 12 .'],
    },
    // Open savannah. E minor pentatonic, kalimba and congas.
    ken: {
      bpm: 168,
      pad: 'warm',
      chords: [
        [40, [52, 55, 59, 62, 66]],
        [36, [48, 52, 55, 59, 62]],
        [31, [55, 59, 62, 64, 69]],
        [38, [50, 57, 62, 64, 67]],
      ],
      drums: ['k...s..k..k.s...', 'k...s..g.kk.s.g.'],
      hats: ['h.h.h.h.h.h.h.o.'],
      perc: ['x.xxx.xxx.xxx.xx', 'c..c..C...c.C.c.'],
      lead: {
        inst: 'kalimba',
        level: 0.34,
        scale: [76, 79, 81, 83, 86, 88, 91],
        phrases: ['0.2.3.2.4.3.2.0.2.3.4.3.5.4.3.2.', '1.2.3.1.4.3.1.2.3.1.4.3.5.4.3.1.'],
      },
      arp: { inst: 'pluck', level: 0.176, steps: '...x..x....x..x.' },
      acidRoot: 52,
      acid: ['0 . 0 . 12! . 0 7 . 0 . 10~ 12 . 7 .', '0 . 0 . 12! . 0 7 . 10 . 12~ 15! . 12~ 10'],
    },
    // Sunlit hill roads. A major, electric piano over a plucked harp.
    ita: {
      bpm: 170,
      pad: 'warm',
      chords: [
        [33, [57, 61, 64, 68, 71]],
        [30, [54, 57, 61, 64, 71]],
        [38, [50, 54, 57, 61, 64]],
        [40, [52, 57, 59, 62, 66]],
      ],
      drums: ['k...s.....k.s..g', 'k.k.s....gk.s...'],
      hats: ['h.h.h.h.h.h.h.o.', 'h.hhh.h.h.hhh.o.'],
      perc: ['....t.......t...', 'x.xxx.xxx.xxx.xx'],
      lead: {
        inst: 'rhodes',
        level: 0.2,
        scale: [69, 71, 73, 76, 78, 81, 83],
        phrases: [
          '3-----2-1-----0-....1---2-3-----',
          '4-------3---2---1-------........',
          '2-----3-4-----5-....4---3-2-----',
          '3-------1---2---0-------........',
        ],
      },
      arp: { inst: 'pluck', level: 0.208, steps: 'x.x.x..x.x.x..x.' },
      acidRoot: 57,
      acid: ['0 . 12 . 0 7! . 0 . 12 . 0 9~ 7 . .', '0 . 12 . 0 7! . 0 . 12 . 14~ 16! . 12 .'],
    },
    // Three more for the menus, lusher: both pads at once under wine glasses,
    // a softer break and the acid line kept low. `bars` is where a menu tune
    // ends and the next begins.
    // Last light. E flat major, vibraphone.
    dusk: {
      bars: 64,
      lush: true,
      shimmer: true,
      bpm: 164,
      pad: 'warm',
      chords: [
        [32, [56, 60, 63, 67, 70]],
        [31, [55, 58, 62, 65, 70]],
        [36, [51, 55, 58, 62, 67]],
        [39, [51, 55, 58, 62, 65]],
      ],
      drums: ['k...s.....k.s...', 'k...s..g..k...s.'],
      hats: ['h.h.h.h.h.h.h.o.'],
      perc: ['x.x.x.x.x.x.x.x.'],
      snare: 0.96,
      lead: {
        inst: 'bell',
        level: 0.1,
        scale: [70, 72, 75, 77, 79, 82, 84],
        phrases: [
          '4-------....2---3-------....1---',
          '2-----------....0-------........',
          '3-------....5---4-----------2---',
          '1-------2-------0---------......',
        ],
      },
      arp: { inst: 'rhodes', level: 0.07, steps: '..x..x....x..x..' },
      acidRoot: 46,
      acidLevel: 0.55,
      acid: ['0 . . . 7 . . 0 . . 12~ 7 . . . .', '0 . . . 7 . . 0 . . 12~ 14 . 7 . .'],
    },
    // Low cloud. D major, electric piano over a harp.
    mist: {
      bars: 64,
      lush: true,
      shimmer: true,
      bpm: 168,
      pad: 'air',
      chords: [
        [31, [55, 59, 62, 66, 69]],
        [35, [54, 57, 59, 62, 66]],
        [40, [52, 55, 59, 62, 66]],
        [33, [52, 57, 59, 61, 66]],
      ],
      drums: ['k...s.....k.s..g', 'k.k.s..g..k.s...'],
      hats: ['h.hhh.h.h.hhh.o.'],
      perc: ['..x...x...x...x.'],
      snare: 1.04,
      lead: {
        inst: 'rhodes',
        level: 0.2,
        scale: [66, 69, 71, 74, 76, 78, 81],
        phrases: [
          '3-----2-1-------....0---1-------',
          '2-----------1---0-------........',
          '3-----4-5-------....4---3-------',
          '2---1-------....1-----------....',
        ],
      },
      arp: { inst: 'pluck', level: 0.15, steps: 'x..x..x..x..x.x.' },
      acidRoot: 50,
      acidLevel: 0.55,
      acid: ['0 . 0 . . 12 . . 7~ 9 . . 0 . . .', '0 . 0 . . 12 . . 7~ 9 . 12~ 14! . 9 .'],
    },
    // Slack water. F major into A minor, glockenspiel.
    tide: {
      bars: 64,
      lush: true,
      shimmer: true,
      bpm: 160,
      pad: 'warm',
      chords: [
        [29, [53, 57, 60, 64, 67]],
        [33, [55, 57, 60, 64, 71]],
        [38, [53, 57, 60, 64, 69]],
        [36, [52, 55, 59, 62, 67]],
      ],
      drums: ['k...s.....k.s...', 'k...s..g.gk.s...'],
      hats: ['h.h.h.h.h.h.h.h.', 'h.h.h.h.h.h.h.o.'],
      perc: ['x.xxx.xxx.xxx.xx'],
      lead: {
        inst: 'glock',
        level: 0.26,
        scale: [76, 79, 81, 84, 86, 88, 91],
        phrases: [
          '2---------------4-------3-------',
          '1-----------2---........0-------',
          '3---------------5-----4---------',
          '2-----------....1---------------',
        ],
      },
      arp: { inst: 'rhodes', level: 0.08, steps: '...x..x...x..x..' },
      acidRoot: 45,
      acidLevel: 0.55,
      acid: ['0 . . 12 . . 0 . . 7 . . 10~ 12 . .', '0 . . 12 . . 0 . . 7 . 15! . 12~ 10 .'],
    },
    // Rain in the forest. C minor, a recorder over a darker, heavier line.
    wal: {
      bpm: 162,
      pad: 'warm',
      chords: [
        [36, [48, 51, 55, 58, 62]],
        [32, [51, 56, 60, 63, 67]],
        [34, [53, 58, 60, 62, 65]],
        [31, [55, 58, 62, 65]],
      ],
      drums: ['k...s..g.gk.s...', 'k.k.s..g..k..s.g'],
      hats: ['h.h.h.h.h.h.h.h.', 'h.h.h.o.h.h.h.h.'],
      perc: ['x...x...x...x...'],
      snare: 0.94,
      lead: {
        inst: 'whistle',
        level: 0.075,
        scale: [72, 74, 75, 77, 79, 82, 84],
        phrases: [
          '4-------5---4---2-------1---0---',
          '2-----------1---0---------------',
          '4-------5---6-------5---4-------',
          '2---1---0-------1---------------',
        ],
      },
      arp: { inst: 'rhodes', level: 0.09, steps: 'x.....x.....x...' },
      acidRoot: 48,
      acidLevel: 1.25,
      acid: ['0 0 12! 0 . 0 10~ 12 . 0 0 7! . 3~ 0 .', '0 0 12! 0 . 0 10~ 12 . 0 15! 12 . 10~ 7 3'],
    },
    // Alpine passes. A two-five-one in F with jazz chords and a harmonica.
    fra: {
      bpm: 166,
      pad: 'warm',
      chords: [
        [31, [55, 58, 62, 65, 69]],
        [36, [48, 52, 58, 62, 67]],
        [29, [53, 57, 60, 64, 67]],
        [38, [50, 53, 57, 60, 64]],
      ],
      drums: ['k...s..g..k.s...', 'k...s.g...k.s.gg'],
      hats: ['h.h.h.h.h.h.h.o.', 'h.hhh.h.h.hhh.h.'],
      perc: ['x..x..x.x..x..x.'],
      lead: {
        inst: 'reed',
        level: 0.072,
        scale: [62, 65, 67, 69, 72, 74, 77],
        phrases: [
          '3-----4---5-------4-3---2-------',
          '4-------2---3---4---------......',
          '3-----2---3-------5-4---3-------',
          '1-------2---3---1---------......',
        ],
      },
      stab: { inst: 'rhodes', level: 0.085, steps: [3, 10] },
      acidRoot: 55,
      acid: ['0 . . 7 . 0 . 5~ 7 . 12! . 0 . 10 .', '0 . . 7 . 0 . 5~ 7 . 12! . 10~ 12 . 5'],
    },
    // Ten thousand corners. A phrygian, restless harp, darbuka and tambourine.
    cor: {
      bpm: 174,
      pad: 'air',
      chords: [
        [33, [57, 60, 62, 64, 67]],
        [34, [58, 62, 64, 65, 69]],
        [38, [50, 53, 57, 60, 64]],
        [31, [55, 58, 62, 64]],
      ],
      drums: ['k.k.s..g.gk.s..g', 'k..ks..g.gk.s.s.'],
      hats: ['h.h.h.h.h.h.h.h.', 'h.h.h.h.h.h.h.o.'],
      perc: ['..t...t...t...t.', 'd..D..D.d.D...D.'],
      snare: 1.08,
      lead: {
        inst: 'pluck',
        level: 0.32,
        scale: [69, 70, 72, 74, 76, 77, 79, 81],
        phrases: ['0.0.4.0.3.0.2.0.1.0.2.0.3.2.1.0.', '4.0.5.0.4.0.3.0.2.0.3.0.4.3.2.1.'],
      },
      arp: { inst: 'rhodes', level: 0.08, steps: '...x......x..x..' },
      acidRoot: 57,
      acid: ['0 0 . 12! . 0 1~ 0 . 7 . 0 12! . 10 1', '0 0 . 12! . 0 1~ 0 . 13! 12 10 . 7 . 5'],
    },
    // A mountain pass after dark. D in-sen scale, a plucked koto line and claves.
    jpn: {
      bpm: 176,
      pad: 'air',
      chords: [
        [38, [50, 55, 57, 60, 63]],
        [31, [55, 57, 62, 63, 67]],
        [36, [48, 55, 57, 62, 63]],
        [33, [57, 60, 62, 63, 67]],
      ],
      drums: ['k...s..g..k.s...', 'k.k.s..g.gk.s..g'],
      hats: ['h.h.h.h.h.h.h.o.', 'h.hhh.h.h.hhh.h.'],
      perc: ['..v...v..v....v.', 'x.x.x.x.x.x.x.x.'],
      snare: 1.05,
      lead: {
        inst: 'pluck',
        level: 0.3,
        scale: [62, 63, 67, 69, 72, 74, 75, 79],
        phrases: ['5-4-3---2-1---0-....2-3-5---4---', '7---5-4---3-2-..3-2-1---0-------', '0-1-3---2-3---5-....4-3-2---1---', '5---4-3---1-0-..1-0-1---0-------'],
      },
      arp: { inst: 'kalimba', level: 0.12, steps: 'x..x..x...x..x..' },
      acidRoot: 50,
      acid: ['0 . 0 12! . 0 1~ 0 . 5 . 7 12! . 7 .', '0 . 0 12! . 0 1~ 0 . 13! 12 . 10~ 7 5 1'],
    },
  };
  // --- Garage tunes ----------------------------------------------------------
  // Jazz-fusion pieces in sections of a few bars, played in the order `form`
  // gives. A section names a chord per bar, or two for half a bar each, and
  // rows of sixteenths that cycle bar by bar:
  //   drums  k kick, s snare, r rim, g ghost note
  //   bass   1 3 5 7 are chord tones (7 is the sixth on a major chord), o pops the octave, a leans into the
  //          next root from a semitone below, - holds
  //   comp   x strikes the chord on the electric piano, - holds it
  //   brass  the same, for the brass section
  //   lead   one string per bar. A digit or letter picks a note of `scale`
  // Off-beat sixteenths are played late by `swing` of a step.
  const KINDS = {
    maj9: [0, 4, 7, 11, 14],
    m7: [0, 3, 7, 10],
    m9: [0, 3, 7, 10, 14],
    13: [0, 4, 10, 14, 21],
    9: [0, 4, 10, 14],
    '7#9': [0, 4, 10, 15],
    '7b9': [0, 4, 10, 13],
    m7b5: [0, 3, 6, 10],
  };
  const within = (note, low) => low + ((((note - low) % 12) + 12) % 12);
  // The bass takes the root. The hands take the rest close around middle C,
  // with ninths and thirteenths on top.
  function chord(symbol) {
    const [, letter, mark, kind] = symbol.match(/^([A-G])([b#]?)(.*)$/),
      pc = 'C D EF G A B'.indexOf(letter) + (mark === '#' ? 1 : mark === 'b' ? -1 : 0),
      steps = KINDS[kind];
    return {
      root: within(pc, 28),
      steps,
      notes: steps.slice(1).map((s) => within(pc + s, s < 12 ? 53 : 65)),
    };
  }
  const bassStep = (c, token) =>
    token === '3' ? c.steps[1] : token === '5' ? (c.steps.includes(6) ? 6 : 7) : token === '7' ? (c.steps.includes(11) ? 9 : 10) : token === '1' ? 0 : 12;
  const cMinor = [67, 68, 70, 72, 74, 75, 77, 79, 80, 82, 84, 86, 87],
    fMajor = [65, 67, 69, 70, 72, 74, 76, 77, 79, 81, 82, 84, 86],
    aMinor = [64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86, 88];
  // Parc ferme. C minor at an easy funk tempo: wind synth over electric piano.
  const parcHead = {
    chords: ['Cm9', 'F13', 'Bbmaj9', 'Ebmaj9', 'Abmaj9', 'Dm7b5 G7#9', 'Cm9', 'G7b9'],
    drums: ['k...s..k..k.s...', 'k...s.....kks..g'],
    fill: 'k...s..k..s.s.ss',
    hats: ['h.h.h.h.h.h.h.o.'],
    perc: ['x.xxx.xxx.xxx.xx'],
    bass: ['1-...1.o..1...7.', '1-...1.o..1.5.a.'],
    comp: ['x--..x-...x-....', '..x-....x--..x-.'],
    voice: 'wind',
    lead: [
      '7-----5-4---3-4-',
      '5-------....2-3-',
      '4-----3-2---4-6-',
      '7-------5---....',
      '8-----7-5---3-5-',
      '6-----5-4---2-4-',
      '5-4-3-----------',
      '........2-3-5-6-',
    ],
  };
  const parcBridge = {
    ...parcHead,
    chords: ['Abmaj9', 'Gm7', 'Fm9', 'Bb13', 'Ebmaj9', 'Abmaj9', 'Dm7b5', 'G7#9'],
    perc: ['x.xxx.xxx.xxx.xx', '....t.......t...'],
    pad: 0.07,
    lead: [
      'a-----8-7---5-7-',
      '9-------6---4---',
      '8-----7-8---a-8-',
      '7-------....4-6-',
      '7-----9-7---6-5-',
      '3-------5---7---',
      '8-----6-4---6-8-',
      '7-------6-5-4-2-',
    ],
  };
  // Showroom. F major, slow and shuffled: vibraphone over held chords.
  const showHead = {
    chords: ['Fmaj9', 'Em7b5 A7b9', 'Dm9', 'Cm7 F13', 'Bbmaj9', 'Am7 Dm7', 'Gm9', 'C13'],
    drums: ['k...r.k...k.r...', 'k...r..k..k.r..g'],
    hats: ['h.hhh.hhh.hhh.hh'],
    perc: ['x.x.x.x.x.x.x.x.'],
    bass: ['1-----.51---..a.', '1---..1.1-..5.8.'],
    comp: ['x-------x-------', 'x-----..x----x-.'],
    pad: 0.09,
    voice: 'bell',
    level: 0.15,
    lead: [
      '6-------4---2-4-',
      '5-------6---5-3-',
      '2-------....2-5-',
      '8-----7-5-------',
      '5---4---5---9---',
      '8-------7---5---',
      '3---5---8---a---',
      '9---------8-6-4-',
    ],
  };
  const showBridge = {
    ...showHead,
    chords: ['Dm9', 'G13', 'Cmaj9', 'Cm7 F13', 'Bbmaj9', 'Bbm7 Eb9', 'Am7 Dm7', 'Gm7 C13'],
    perc: ['x.x.x.x.x.x.x.x.', 'c.....C...c..C..'],
    voice: 'wind',
    lead: [
      '7-----5-7---9---',
      '8-------6---5---',
      '6-----8-6---5-4-',
      '8-------9-8-5---',
      '9-----7-5---7---',
      '7-------8---7---',
      '6-----4-5-------',
      '3---5---6-------',
    ],
  };
  // Night service. A minor, quicker and straighter: popped bass and brass.
  const nightHead = {
    chords: ['Am9', 'Am9', 'D13', 'D13', 'Fmaj9', 'Em7', 'Dm9', 'E7#9'],
    drums: ['k..ks.....k.s...', 'k..ks..g.gk.s.k.'],
    fill: 'k..ks..k..s.ssss',
    hats: ['h.hhh.hhh.hhh.o.'],
    perc: ['....t.......t...'],
    bass: ['1-.1..o.1.1..7a.', '1-.1..o...1.5.o.'],
    comp: ['x..x..x.....x...', '....x..x..x.....'],
    voice: 'wind',
    lead: [
      '7-..7-9-a---9-7-',
      '6---5-..3-5-6-7-',
      '7-----6-4---....',
      '..4-6-7-a---7-6-',
      '5-..5-7-9---7-5-',
      '4-----6-7---9---',
      'a-----9-8---7-6-',
      '7-------....7-9-',
    ],
  };
  const nightBridge = {
    ...nightHead,
    chords: ['Fmaj9', 'G13', 'Em7', 'Am9', 'Dm9', 'G13', 'Cmaj9', 'E7#9'],
    perc: ['....t.......t...', 'c..c..C...c.C.c.'],
    pad: 0.07,
    lead: [
      'c-----a-9---7---',
      'b-------9-7-6---',
      '9-----7-6---4---',
      '5-------....7-a-',
      'c-----a-8---a---',
      'b-----9-b---d---',
      'e-------c-b-9-7-',
      '9---------......',
    ],
  };
  Object.assign(tracks, {
    parc: {
      bpm: 104,
      swing: 0.12,
      scale: cMinor,
      form: 'IAABAVBA',
      last: 'Cm9',
      sections: {
        I: { ...parcHead, chords: ['Cm9', 'F13', 'Cm9', 'G7b9'], drums: ['....r.......r...'], fill: 0, perc: [], bass: ['1-----------....', '1-----......5.a.'], lead: 0 },
        A: parcHead,
        B: parcBridge,
        // The vibraphone takes a chorus.
        V: {
          ...parcHead,
          voice: 'bell',
          level: 0.16,
          perc: ['x.xxx.xxx.xxx.xx', 'c..c..C...c.C.c.'],
          lead: [
            '3-5-7-9-7---5-4-',
            '5---4-3---2-3---',
            '4-6-9-b-9---6-4-',
            '5---7---9-7-5---',
            '3-5-8-a-8---7-5-',
            '6---8-6-4---2---',
            '3-----4-5-----7-',
            '4---------......',
          ],
        },
      },
    },
    showroom: {
      bpm: 86,
      swing: 0.3,
      scale: fMajor,
      form: 'IAABEBA',
      last: 'Fmaj9',
      sections: {
        I: { ...showHead, chords: showHead.chords.slice(0, 4), drums: ['................'], hats: ['................'], bass: ['1-------1-------'], lead: 0 },
        A: showHead,
        B: showBridge,
        // The electric piano takes a chorus.
        E: {
          ...showHead,
          voice: 'rhodes',
          level: 0.2,
          perc: ['x.x.x.x.x.x.x.x.', 'c.....C...c..C..'],
          lead: [
            '4-6-8-9---8-6-4-',
            '5-3-5-8---6-3-2-',
            '5-----7-9---7-5-',
            '8-a-8-7---9-8-5-',
            '7-5-3-5-7---9-a-',
            'b-----9-7---5---',
            '3-5-8-5-9-----8-',
            '6-------........',
          ],
        },
      },
    },
    night: {
      bpm: 118,
      swing: 0.04,
      scale: aMinor,
      form: 'IAHBAEBH',
      last: 'Am9',
      sections: {
        I: { ...nightHead, chords: ['Am9', 'Am9', 'D13', 'D13'], fill: 0, comp: ['x..x............'], lead: 0 },
        A: nightHead,
        // The head again, with the brass answering.
        H: { ...nightHead, perc: nightBridge.perc, brass: ['..........x.x-..', 'x..x............'] },
        B: nightBridge,
        E: {
          ...nightHead,
          voice: 'rhodes',
          level: 0.2,
          perc: nightBridge.perc,
          lead: [
            '3-5-7-a-9-7-5-7-',
            '6---5-3-2-3-5---',
            '4-6-7-a---b-a-7-',
            '6-------..3-4-6-',
            '7-5-3-5-7-9-c---',
            'b---9-7-6-4-6---',
            '5-6-8-a-c---a-8-',
            '7---........7-7-',
          ],
        },
      },
    },
  });
  for (const track of Object.values(tracks)) {
    if (!track.form) continue;
    track.map = [];
    track.last = chord(track.last);
    for (const sec of Object.values(track.sections)) {
      sec.harm = sec.chords.map((bar) => {
        const [first, second = first] = bar.split(' ').map(chord);
        return [first, second];
      });
      sec.notes = new Map();
      const text = (sec.lead || []).join('');
      for (let i = 0; i < text.length; i++)
        if (text[i] !== '.' && text[i] !== '-') {
          let len = 1;
          while (text[i + len] === '-') len++;
          sec.notes.set(i, [track.scale[parseInt(text[i], 36)], len]);
        }
    }
    for (const key of track.form) {
      const sec = track.sections[key];
      for (let at = 0; at < sec.harm.length; at++) track.map.push({ sec, at });
    }
    // Two more bars for the last chord to ring.
    track.bars = track.map.length + 2;
  }
  function lounge(track, bar, i, beat, sd) {
    const t = beat + (i % 2 ? sd * track.swing : 0),
      spot = track.map[bar],
      strike = (c, level, len) =>
        c.notes.forEach((note, k) =>
          play('rhodes', t + k * 0.007, { note, level: vary(level), pan: (k - 1.5) * 0.22, len, attack: 0.004, release: 0.2, to: compBus }),
        );
    if (!spot) {
      if (bar === track.map.length && i === 0) {
        strike(track.last, 0.085, sd * 24);
        pluckBass(t, track.last.root, sd * 14);
        play('kick', t, { level: 0.55 });
        play('ride', t, { level: 0.3, pan: -0.3 });
      }
      return;
    }
    const { sec, at } = spot,
      row = (rows) => rows?.[at % rows.length],
      held = (pattern) => {
        let len = 1;
        while (pattern[i + len] === '-') len++;
        return len * sd;
      },
      harm = sec.harm[at],
      here = harm[i >> 3],
      after = i < 8 && harm[1] !== harm[0] ? harm[1] : (track.map[bar + 1] ? track.map[bar + 1].sec.harm[track.map[bar + 1].at][0] : track.last);
    const hit = (at === sec.harm.length - 1 && sec.fill) || row(sec.drums),
      tick = row(sec.hats)[i];
    if (hit[i] === 'k') play('kick', t, { level: 0.6 });
    if (hit[i] === 's') play('snare', t, { level: 0.42, rate: 1.1 });
    if (hit[i] === 'r') play('rim', t, { level: 0.4, pan: 0.15 });
    if (hit[i] === 'g') play('ghost', t, { level: vary(0.13), rate: 1.1 });
    if (tick === 'h') play(i % 4 ? 'hat2' : 'hat', t, { level: vary(i % 4 === 2 ? 0.42 : i % 2 ? 0.18 : 0.3), pan: 0.25 });
    if (tick === 'o') play('open', t, { level: 0.2, pan: 0.25 });
    for (const line of sec.perc) {
      const p = PERC[line[i]];
      if (p) play(p[0], t, { level: vary(p[1] * 0.6), pan: p[2] });
    }
    const pluck = row(sec.bass),
      token = pluck[i];
    if (token === 'a') pluckBass(t, after.root - 1, held(pluck) * 0.9);
    else if (token !== '.' && token !== '-') pluckBass(t, here.root + bassStep(here, token), held(pluck) * 0.9, token === 'o');
    const comp = row(sec.comp);
    if (comp[i] === 'x') strike(here, 0.09, held(comp));
    const stab = row(sec.brass);
    if (stab?.[i] === 'x')
      brass(
        t,
        here.notes.map((note) => (note < 60 ? note + 12 : note)),
        held(stab) * 0.8,
      );
    if (sec.pad && i % 8 === 0 && (i === 0 || harm[1] !== harm[0]))
      for (const [k, note] of here.notes.entries())
        play('warm', t, { note, level: sec.pad, pan: k % 2 ? 0.6 : -0.6, len: sd * (harm[1] !== harm[0] ? 8 : 16), attack: 0.3, release: 0.9, to: padBus });
    const sung = sec.notes.get(at * 16 + i);
    if (sung && sec.voice === 'wind') windSynth(t, sung[0], sung[1] * sd * 0.92);
    else if (sung) play(sec.voice, t, { note: sung[0], level: vary(sec.level), pan: 0.12, to: keys });
  }

  for (const track of Object.values(tracks)) {
    if (track.form) continue;
    track.acid = track.acid.map(line);
    track.lead.phrases = track.lead.phrases.map(phrase);
    if (track.arp) {
      let count = 0;
      track.arp.order = [...track.arp.steps].map((c) => (c === 'x' ? count++ : -1));
      track.arp.count = count;
    }
  }

  // A 64-bar arrangement: a four-bar intro, drums and sub, the acid line
  // opening up from bar 16, an eight-bar breakdown at 32, then everything.
  function step(track, bar, i, t, sd) {
    const cyc = bar % 64,
      intro = cyc < 4,
      down = cyc >= 32 && cyc < 40,
      // A menu tune drops its drums, bass and acid for its last four bars.
      leaving = track.bars && bar >= track.bars - 4,
      soft = track.lush ? 0.8 : 1,
      groove = !intro && !down && !leaving,
      [root, notes] = track.chords[(bar >> 1) % track.chords.length],
      late = i % 2 ? sd * 0.07 : 0,
      snare = track.snare ?? 1;
    if (i === 0 && bar % 2 === 0)
      for (const note of notes)
        for (const side of [-1, 1])
          play(track.pad, t, {
            note: note + side * 0.05,
            level: 0.14,
            pan: side * 0.7,
            len: sd * 32,
            attack: 0.5,
            release: 1.6,
            to: padBus,
          });
    // The other pad an octave up, for a wider wash.
    if (track.lush && i === 0 && bar % 2 === 0)
      for (const [k, note] of notes.slice(1).entries())
        play(track.pad === 'warm' ? 'air' : 'warm', t, { note: note + 12, level: 0.06, pan: k % 2 ? 0.45 : -0.45, len: sd * 32, attack: 1.2, release: 1.6, to: padBus });
    // Wine glasses, high above the chord.
    if (track.shimmer && i === 0 && bar % 2 === 0)
      for (const [k, note] of notes.slice(-2).entries())
        play('glass', t, { note: note + 12, level: 0.05, pan: k ? 0.5 : -0.5, len: sd * 32, attack: 0.9, release: 1.6, to: padBus });
    if (groove) {
      const hit = (bar % 8 === 7 ? FILL : track.drums[bar % track.drums.length])[i];
      if (hit === 'k') play('kick', t, { level: 0.85 * soft });
      if (hit === 's') play('snare', t, { level: 0.85 * soft, rate: snare });
      if (hit === 'g') play('ghost', t + late, { level: 0.14 + Math.random() * 0.14, rate: snare * 1.06 });
      if (i === 0) sub(t, root, sd * 5.5);
      if (i === 10) sub(t, root, sd * 3.5);
      if (i === 14 && bar % 2) sub(t, root + 12, sd * 1.6);
    } else if (down) {
      if (i === 4 || i === 12) play('rim', t, { level: 0.3, pan: 0.2, to: keys });
      if (cyc === 39 && i >= 8) play('snare', t, { level: 0.1 + (i - 8) * 0.07, rate: snare * (1 + (i - 8) * 0.02) });
    }
    if (cyc >= 2) {
      const tick = track.hats[bar % track.hats.length][i];
      if (tick === 'h') play(i % 4 ? 'hat2' : 'hat', t + late, { level: vary(i % 4 === 2 ? 0.6 : i % 2 ? 0.26 : 0.4), pan: 0.25 });
      if (tick === 'o') play('open', t, { level: 0.32, pan: 0.25 });
    }
    if (((cyc >= 24 && cyc < 32) || cyc >= 40) && i % 4 === 2) play('ride', t, { level: 0.3, pan: -0.3 });
    if (cyc >= 8)
      for (const row of track.perc) {
        const p = PERC[row[i]];
        if (p) play(p[0], t + late, { level: vary(p[1]), pan: p[2] });
      }
    if (((cyc >= 16 && cyc < 32) || cyc >= 36) && !leaving) {
      const note = track.acid[bar % 4 === 3 ? 1 : 0][i],
        at = cyc + i / 16,
        knob = cyc < 32 ? 0.1 + (0.6 * (at - 16)) / 16 : cyc < 40 ? 0.05 + (0.45 * (at - 36)) / 4 : 0.55 + 0.35 * Math.sin(((at - 40) * Math.PI) / 6);
      acidOut.gain.setValueAtTime(0.2 * (track.acidLevel ?? 1), t);
      if (note) acid(t, sd, note, track.acidRoot, knob);
      else acidOff(t);
    } else acidOff(t);
    const lead = track.lead,
      arp = track.arp,
      stab = track.stab,
      voice = (layer, note, len) =>
        bank[layer.inst].loop
          ? play(layer.inst, t, { note, level: layer.level, len, attack: 0.06, release: 0.3, pan: -0.15, to: keys })
          : play(layer.inst, t, { note, level: vary(layer.level), pan: 0.15, to: keys });
    if (cyc < 16 || down || cyc >= 48)
      for (const [at, index, len] of lead.phrases[(bar >> 1) % lead.phrases.length])
        if (at === (bar % 2) * 16 + i) voice(lead, lead.scale[index], len * sd * 0.92);
    if (arp && ((cyc >= 8 && cyc < 32) || cyc >= 40) && arp.order[i] >= 0)
      voice(arp, notes[(arp.order[i] + bar * arp.count) % notes.length] + 12, sd);
    if (stab && cyc >= 4 && stab.steps.includes(i)) for (const note of notes) voice(stab, note + 12, sd);
  }

  // The menus and the garage each play their tunes in turn, starting anywhere.
  const lists = { menu: ['menu', 'dusk', 'mist', 'tide'], garage: ['parc', 'showroom', 'night'] },
    turns = {},
    listOf = (name) => Object.keys(lists).find((key) => lists[key].includes(name));
  for (const key in lists) turns[key] = Math.floor(Math.random() * lists[key].length);
  let current = null,
    stepIndex = 0,
    nextTime = 0,
    timer = null;
  const place = {};
  const echoTime = (name, t) => {
    for (const delay of [left, right]) delay.delayTime.setValueAtTime((60 / tracks[name].bpm / 4) * 3, t);
  };
  function pump(until = ctx.currentTime + 0.2) {
    if (!current) return;
    // After a stall, such as a hidden tab, resume in time instead of catching up.
    if (nextTime < ctx.currentTime - 0.05) nextTime = ctx.currentTime + 0.05;
    while (nextTime < until) {
      let track = tracks[current];
      // A tune that has run its course hands over to the next on its list.
      const list = listOf(current);
      if (list && stepIndex >= track.bars * 16) {
        acidOff(nextTime);
        turns[list] = (lists[list].indexOf(current) + 1) % lists[list].length;
        current = lists[list][turns[list]];
        track = tracks[current];
        stepIndex = 0;
        echoTime(current, nextTime + 1);
        nextTime += 1.3;
      }
      const sd = 60 / track.bpm / 4;
      (track.form ? lounge : step)(track, Math.floor(stepIndex / 16), stepIndex % 16, nextTime, sd);
      stepIndex++;
      nextTime += sd;
    }
  }
  // Fade out whatever is ringing so two tunes never overlap.
  function hush() {
    const now = ctx.currentTime;
    mix.gain.cancelScheduledValues(now);
    mix.gain.setTargetAtTime(0, now, 0.05);
    mix.gain.setTargetAtTime(1, now + 0.36, 0.02);
    for (const src of live) src.stop(now + 0.36);
    for (const param of [acidAmp.gain, acidOsc.frequency, poleA.frequency, poleB.frequency, acidOut.gain])
      param.cancelScheduledValues(now);
    acidAmp.gain.setTargetAtTime(0, now, 0.02);
    acidTied = false;
  }
  return {
    get playing() {
      return current;
    },
    // Schedule ahead by hand. Used to render a tune offline.
    pump,
    // `name` is a rally id, or 'menu' or 'garage' for the tune whose turn it
    // is there. The menu and rally tunes pick up where they left off; each
    // visit to the garage starts its next tune.
    want(name, level) {
      const asked = lists[name] ? null : listOf(name);
      if (asked) turns[asked] = lists[asked].indexOf(name);
      const next = name ? (lists[name] ? lists[name][turns[name]] : tracks[name] ? name : lists.menu[turns.menu]) : null;
      if (next !== current) {
        if (lists.garage.includes(current)) turns.garage = (lists.garage.indexOf(current) + 1) % lists.garage.length;
        else if (current) place[current] = Math.floor(stepIndex / 32) * 32;
        hush();
        current = next;
        if (next) {
          stepIndex = place[next] ?? 0;
          nextTime = ctx.currentTime + 0.4;
          echoTime(next, ctx.currentTime);
          if (!timer) timer = setInterval(pump, 40);
        } else if (timer) {
          clearInterval(timer);
          timer = null;
        }
      }
      out.gain.setTargetAtTime(next ? level : 0, ctx.currentTime, 0.09);
    },
  };
}
