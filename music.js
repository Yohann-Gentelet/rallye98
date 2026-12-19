'use strict';
// Original soundtrack: ambient drum and bass, one tune for the menus and one
// for each rally. The break kit, percussion, pads and keys are samples from
// samples.js (built by tools/samples.py, mostly from public-domain recordings
// of real instruments). The acid line and the sub are
// synthesised live so slides, accents and filter sweeps follow the arrangement.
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
  for (const track of Object.values(tracks)) {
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
      groove = !intro && !down,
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
    // Wine glasses, high above the chord.
    if (track.shimmer && i === 0 && bar % 2 === 0)
      for (const [k, note] of notes.slice(-2).entries())
        play('glass', t, { note: note + 12, level: 0.05, pan: k ? 0.5 : -0.5, len: sd * 32, attack: 0.9, release: 1.6, to: padBus });
    if (groove) {
      const hit = (bar % 8 === 7 ? FILL : track.drums[bar % track.drums.length])[i];
      if (hit === 'k') play('kick', t, { level: 0.85 });
      if (hit === 's') play('snare', t, { level: 0.85, rate: snare });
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
    if ((cyc >= 16 && cyc < 32) || cyc >= 36) {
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

  let current = null,
    stepIndex = 0,
    nextTime = 0,
    timer = null;
  const place = {};
  function pump(until = ctx.currentTime + 0.2) {
    if (!current) return;
    const track = tracks[current],
      sd = 60 / track.bpm / 4;
    // After a stall, such as a hidden tab, resume in time instead of catching up.
    if (nextTime < ctx.currentTime - 0.05) nextTime = ctx.currentTime + 0.05;
    while (nextTime < until) {
      step(track, Math.floor(stepIndex / 16), stepIndex % 16, nextTime, sd);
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
    // `name` is 'menu' or a rally id. Each tune picks up where it left off.
    want(name, level) {
      const next = name ? (tracks[name] ? name : 'menu') : null;
      if (next !== current) {
        if (current) place[current] = Math.floor(stepIndex / 32) * 32;
        hush();
        current = next;
        if (next) {
          const sd = 60 / tracks[next].bpm / 4;
          stepIndex = place[next] ?? 0;
          nextTime = ctx.currentTime + 0.4;
          left.delayTime.value = right.delayTime.value = sd * 3;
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
