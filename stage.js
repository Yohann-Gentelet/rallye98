'use strict';
// Point-to-point specials. Every centreline interval is two horizontal metres.
// Separate streams keep route, profile and scenery stable across retries.
const step = 2;
// Pace-note grades follow how far the steering wheel turns, as in the
// steering-zone recce tools crews use: upper limits in wheel degrees for 6,
// 5, 4, 3 and 2, with 1 beyond. The rack is a quick 12:1 rally ratio.
const steeringRatio = 12,
  steeringZones = [14, 43, 72, 103, 134],
  // Typical seconds of hard turning for a 2 to 6 on these roads.
  usualTurn = [0, 0, 2.8, 1.45, 1.6, 2.4, 1.8];
// Rally locations. `grip` is the tyre friction of the road surface relative
// to Finnish gravel. Everything else is route flavour and palette.
const regions = [
  {
    id: 'fin',
    name: 'FINLAND',
    surface: 'GRAVEL',
    grip: 1,
    salt: 0,
    stretch: 1,
    sections: ['jump', 'bridge', 'flow', 'hairpin', 'technical', 'jump', 'flow', 'technical', 'chicane'],
    extra: [
      ['hairpin', 0.6],
      ['flow', 0.55],
    ],
    names: [
      ['KIVI', 'MÄKI', 'LAHTI', 'KORPI', 'HARJU', 'RANTA'],
      ['VAARA', 'MÄKI', 'JÄRVI', 'KOSKI', 'SALMI', 'NIEMI'],
    ],
    fog: [0.69, 0.815, 0.86],
    sky: {
      stops: ['#1b59a9', '#549ddd', '#fffae0'],
      cloud: ['#d7e4f2', '#fffdf3'],
      clouds: 36,
      hills: ['#9bbbd0', '#789baa', '#597f8d'],
    },
    forest: 0.88,
    roadside: 0.72,
    farms: true,
    pal: {
      shoulder: 0xb79a76,
      slope: 0xaabe83,
      terrain: 0xc4d29e,
      bank: [0xa2ae78, 0x596534, 0x526330],
      water: 0x5f9faa,
      trees: [0xe5ebd7, 0xb7d2c6, 0xc0c7a6, 0xffffff],
      spray: [0x757532, 0xcca57b, 0xf1d1a3, 0x76513a, 0xb08863],
      dust: 1,
    },
  },
  {
    id: 'swe',
    name: 'SWEDEN',
    surface: 'SNOW',
    grip: 0.62,
    salt: 7919,
    stretch: 1,
    sections: ['jump', 'bridge', 'flow', 'hairpin', 'flow', 'jump', 'flow', 'technical', 'chicane'],
    extra: [
      ['hairpin', 0.35],
      ['flow', 0.6],
    ],
    names: [
      ['STOR', 'LILL', 'NORR', 'BJÖRN', 'ÄLG', 'VARG'],
      ['SJÖN', 'BERGET', 'FORSEN', 'VIKEN', 'ÅSEN', 'DALEN'],
    ],
    fog: [0.87, 0.905, 0.94],
    sky: {
      stops: ['#3f74ad', '#9fc3e2', '#f6f9fc'],
      cloud: ['#dfe8f1', '#ffffff'],
      clouds: 52,
      hills: ['#cbd9e6', '#abc0d2', '#8fa8bc'],
    },
    forest: 0.8,
    roadside: 0.6,
    farms: true,
    snowbanks: true,
    art: 'snow',
    pal: {
      shoulder: 0xdde5ee,
      slope: 0xdfe8f1,
      terrain: 0xeef3f8,
      bank: [0xe6edf4, 0xb7c5d4, 0xa6b6c7],
      water: 0xc3dfee,
      trees: [0xffffff, 0xe6eff6, 0xdbe8f0, 0xffffff],
      spray: [0xf4f8fc, 0xf2f6fb, 0xffffff, 0xdfe9f3, 0xffffff],
      dust: 1.25,
      barn: [0x9c2f22, 0xb23a28, 0x8e2a1f, 0x9c3428, 0xffffff, 0xe9f0f7, 0xffffff],
    },
  },
  {
    id: 'ken',
    name: 'KENYA',
    surface: 'DIRT',
    grip: 0.9,
    salt: 15485,
    stretch: 1.45,
    sections: ['jump', 'bridge', 'flow', 'flow', 'technical', 'jump', 'flow', 'chicane', 'flow'],
    extra: [
      ['hairpin', 0.4],
      ['flow', 0.6],
    ],
    names: [
      ['MARA', 'TSAVO', 'SUSWA', 'NAROK', 'ISIOLO', 'KITUI'],
      [' KUSINI', ' NDOGO', ' MTONI', ' JUU', ' KUU', ' PORI'],
    ],
    fog: [0.91, 0.82, 0.64],
    sky: {
      stops: ['#2468bd', '#86bde8', '#ffe7b0'],
      cloud: ['#f1e3c8', '#fff9ea'],
      clouds: 9,
      hills: ['#d2b684', '#b9975f', '#9c7b49'],
    },
    forest: 0.07,
    roadside: 0.06,
    farms: false,
    acacia: true,
    art: 'savannah',
    pal: {
      shoulder: 0xc28350,
      slope: 0xd6b574,
      terrain: 0xe6cc8e,
      bank: [0xd1ae6e, 0x8e7140, 0x7c6136],
      water: 0x8e7a50,
      trees: [0xffffff, 0xece2c2, 0xdcd9b0, 0xfff1d2],
      spray: [0xa8924a, 0xd9935c, 0xf0b888, 0x8a4a2a, 0xc07a48],
      dust: 1.9,
    },
  },
  {
    id: 'ita',
    name: 'ITALY',
    surface: 'TARMAC',
    grip: 1.3,
    salt: 23333,
    stretch: 0.9,
    sections: ['jump', 'bridge', 'technical', 'hairpin', 'technical', 'jump', 'flow', 'technical', 'chicane'],
    extra: [
      ['hairpin', 0.5],
      ['technical', 0.5],
    ],
    names: [
      ['MONTE', 'COLLE', 'PASSO', 'POGGIO', 'VALLE', 'BORGO'],
      [' ROSSO', ' ALTO', ' LUNGO', ' BIANCO', ' VERDE', ' ANTICO'],
    ],
    fog: [0.84, 0.83, 0.76],
    sky: {
      stops: ['#2a6fd0', '#7db6ec', '#fff2cf'],
      cloud: ['#e9e4d2', '#fffaf0'],
      clouds: 14,
      hills: ['#a9b79a', '#8a9c7e', '#6f8468'],
    },
    forest: 0.34,
    roadside: 0.3,
    farms: true,
    look: {
      tarmac: true,
      road: [96, 97, 102],
      ground: '#a9a45a',
      dabs: ['#98964f', '#b9b266', '#8a8a48', '#c7bd72', '#7c7c40'],
      trees: ['cypress', 'cypress', 'umbrella', 'umbrella'],
      leaves: ['#1f3a22', '#2c4f2a', '#40662f', '#5d7d38'],
      tuft: ['#a39a48', '#c4b85c', '#d6c96c', '#8a8440'],
      flag: 'ita',
      wall: ['#c9b891', '#a9987a', '#3f6a44'],
    },
    pal: {
      shoulder: 0x9a958a,
      slope: 0xb7b77a,
      terrain: 0xd2cf92,
      bank: [0xb9b97c, 0x77783e, 0x686a36],
      water: 0x4f8fa8,
      trees: [0xffffff, 0xe8e8cc, 0xd8dcc0, 0xfff6dc],
      spray: [0x8a8f4a, 0xb4b4b8, 0xd6d6da, 0x55555a, 0x77777c],
      dust: 0.2,
      barn: [0xb9a888, 0xcdbd9a, 0xb39f80, 0xa89474, 0xf3ead2, 0xb5532e, 0xd06a3c],
    },
  },
  {
    id: 'wal',
    name: 'WALES',
    surface: 'MUD',
    grip: 0.88,
    salt: 31337,
    stretch: 1,
    narrow: 0.45,
    sections: ['jump', 'bridge', 'flow', 'hairpin', 'technical', 'jump', 'technical', 'flow', 'chicane'],
    extra: [
      ['technical', 0.5],
      ['flow', 0.5],
    ],
    names: [
      ['COED', 'BRYN', 'LLYN', 'PEN', 'NANT', 'CWM'],
      [' MAWR', ' BACH', ' DU', ' GWYN', ' HIR', ' COCH'],
    ],
    fog: [0.72, 0.76, 0.76],
    sky: {
      stops: ['#5f7f9c', '#9fb4c4', '#dfe6e6'],
      cloud: ['#b8c2cc', '#e6eaee'],
      clouds: 64,
      hills: ['#8a9e96', '#6f877c', '#587066'],
    },
    forest: 0.9,
    roadside: 0.78,
    farms: true,
    look: {
      road: [104, 86, 66],
      rut: 26,
      specks: ['#5c4a3a', '#8f7a62', '#7f8a92'],
      ground: '#5f8a3c',
      dabs: ['#557d36', '#6c9a42', '#4a6e30', '#7aa64a', '#3f5f2a'],
      trees: ['pine', 'pine', 'pine', 'pine'],
      leaves: ['#0e2622', '#143a2c', '#225238', '#3a6a40'],
      tuft: ['#5a7a30', '#7a9a3c', '#8aa846', '#48622a'],
      flag: 'wal',
      wall: ['#8f9090', '#74777a', '#2c3a52'],
    },
    pal: {
      shoulder: 0x6e5a44,
      slope: 0x86a060,
      terrain: 0xa2bc74,
      bank: [0x8aa05e, 0x4d5c30, 0x445228],
      water: 0x5a7f86,
      trees: [0xd8e4d0, 0xb9cfc0, 0xc8d0b0, 0xffffff],
      spray: [0x5f6a2c, 0x8a6f52, 0xa08566, 0x5a4534, 0x7a6048],
      dust: 0.55,
      barn: [0x8f9090, 0xa4a6a6, 0x848686, 0x767878, 0xe8e8e0, 0x3a3e4a, 0x565c6c],
    },
  },
  {
    id: 'fra',
    name: 'FRANCE',
    surface: 'TARMAC',
    grip: 1.28,
    salt: 52711,
    stretch: 1.05,
    sections: ['jump', 'bridge', 'flow', 'hairpin', 'technical', 'jump', 'flow', 'technical', 'chicane'],
    extra: [
      ['hairpin', 0.55],
      ['flow', 0.5],
    ],
    names: [
      ['COL', 'MONT', 'VAL', 'PONT', 'PAS', 'LAC'],
      [' NOIR', ' BLANC', ' ROUGE', ' VERT', ' DU LOUP', ' PERDU'],
    ],
    fog: [0.76, 0.83, 0.88],
    sky: {
      stops: ['#2c66bc', '#79addf', '#f3f4e6'],
      cloud: ['#dde6ee', '#ffffff'],
      clouds: 26,
      hills: ['#b9c6d2', '#8ea2b2', '#6f8794'],
    },
    forest: 0.7,
    roadside: 0.5,
    farms: true,
    look: {
      tarmac: true,
      road: [88, 90, 97],
      ground: '#7f9a48',
      dabs: ['#728c40', '#8fa850', '#63803a', '#9cb25a', '#577233'],
      trees: ['pine', 'pine', 'cypress', 'pine'],
      leaves: ['#10302a', '#17463a', '#2c6248', '#4c7a48'],
      tuft: ['#6f8a38', '#93a644', '#b4b652', '#5a7230'],
      flag: 'fra',
      wall: ['#d8cfb8', '#b3a88e', '#7a2f2a'],
    },
    pal: {
      shoulder: 0x8f8f8c,
      slope: 0x9cb46e,
      terrain: 0xb4c884,
      bank: [0x9ab068, 0x566a32, 0x4c5e2c],
      water: 0x5f9db4,
      trees: [0xe5ebd7, 0xbdd4c8, 0xc6ceac, 0xffffff],
      spray: [0x6f7f34, 0xb4b4b8, 0xd6d6da, 0x55555a, 0x77777c],
      dust: 0.2,
      barn: [0xd8cfb8, 0xe6dec8, 0xcfc4aa, 0x6b4a36, 0xf5efdc, 0x5a4a44, 0x7a6860],
    },
  },
  {
    id: 'cor',
    name: 'CORSICA',
    surface: 'TARMAC',
    grip: 1.32,
    salt: 41999,
    stretch: 0.75,
    sections: ['jump', 'bridge', 'hairpin', 'technical', 'technical', 'jump', 'technical', 'hairpin', 'chicane'],
    extra: [
      ['hairpin', 0.5],
      ['technical', 0.5],
    ],
    names: [
      ['COL', 'CAPU', 'MONTE', 'PUNTA', 'BOCCA', 'SERRA'],
      [' ROSSU', ' NERU', ' ALTU', ' DI MARE', ' BIANCU', ' VERDE'],
    ],
    fog: [0.8, 0.86, 0.9],
    sky: {
      stops: ['#1c5cc0', '#5ea4ea', '#e6f3fb'],
      cloud: ['#dfeaf6', '#ffffff'],
      clouds: 8,
      // Granite ridges inland, the Mediterranean in the gaps between them.
      hills: ['#a3aec0', '#7c8a96', '#4c5e40'],
      sea: ['#2b6cb4', '#6fa6d8'],
      peaks: true,
    },
    // Low forest of laricio pine and holm oak over dense maquis scrub, with
    // granite outcrops, stone parapets and stone villages with tiled roofs.
    forest: 0.16,
    roadside: 0.08,
    farms: true,
    relief: 1.7,
    maquis: 0.75,
    boulders: 0.035,
    parapet: true,
    look: {
      tarmac: true,
      road: [88, 87, 88],
      patches: 22,
      ground: '#56632f',
      dabs: ['#45552a', '#67753a', '#384624', '#7d7450', '#9c8f84'],
      trees: ['laricio', 'laricio', 'oak', 'oak'],
      leaves: ['#14281d', '#1f3c26', '#305430', '#4b6e3c'],
      shrubs: ['#1d321f', '#2a4426', '#3b5a2d', '#56723a', '#6f7f58'],
      tuft: ['#6a7a3a', '#9a9a58', '#c2b67a', '#4d6230'],
      granite: ['#ab9c90', '#bcad9e', '#978b83', '#c9bbab', '#665d57'],
      flag: 'cor',
      wall: ['#a99c8f', '#756a62', '#4f6452'],
    },
    pal: {
      shoulder: 0xa3907f,
      slope: 0x8e9a64,
      terrain: 0xe2e2cc,
      bank: [0x8a7c60, 0x5f5442, 0x544a3b],
      water: 0x3a8c96,
      trees: [0xffffff, 0xe4ead6, 0xd4dec4, 0xf3f6e8],
      spray: [0x6f7a44, 0xb4b4b8, 0xd6d6da, 0x55555a, 0x77777c],
      dust: 0.2,
      granite: [0xc4b4a6, 0xa89a8e, 0xd6c8b8, 0x8f837b],
      barn: [0xb2a596, 0xc4b7a6, 0xa69888, 0x8a7e72, 0xe4dccc, 0xa4563a, 0xbc6c4a],
    },
  },
  {
    // Touge: a narrow mountain pass run downhill, hairpin stacked on hairpin
    // between steel guardrails, through cedar forest and autumn maples.
    id: 'jpn',
    name: 'JAPAN',
    surface: 'TARMAC',
    grip: 1.3,
    salt: 60493,
    stretch: 0.7,
    narrow: 0.35,
    // Average fall of the road, as a grade.
    descent: 0.045,
    sections: ['jump', 'bridge', 'hairpin', 'hairpin', 'technical', 'flow', 'technical', 'hairpin', 'chicane'],
    extra: [
      ['hairpin', 0.6],
      ['technical', 0.5],
    ],
    names: [
      ['AKA', 'KURO', 'SHIO', 'TAKA', 'KITA', 'MIZU'],
      ['GI TOUGE', 'NE TOUGE', 'NO TOUGE', 'SE TOUGE', 'DA TOUGE', 'MI TOUGE'],
    ],
    fog: [0.74, 0.8, 0.84],
    sky: {
      stops: ['#35629f', '#8fb4d6', '#f6e6cf'],
      cloud: ['#d5dde6', '#fbf6ec'],
      clouds: 20,
      hills: ['#9cb0bd', '#66878c', '#3a5c4c'],
      peaks: true,
    },
    forest: 0.85,
    roadside: 0.3,
    farms: true,
    relief: 1.9,
    guardrail: true,
    cliffs: true,
    look: {
      tarmac: true,
      road: [74, 75, 82],
      patches: 14,
      ground: '#4f7038',
      dabs: ['#456532', '#5f8440', '#3a552b', '#7a7a3c', '#8a5a30'],
      trees: ['pine', 'pine', 'pine', 'maple'],
      leaves: ['#0d261c', '#143a28', '#215236', '#386a42'],
      maple: ['#6e1a16', '#a3281a', '#cf4a1c', '#e98a2c'],
      tuft: ['#5a7a34', '#86963e', '#b08a3a', '#48602c'],
      granite: ['#7f7b74', '#8e897f', '#6d6a63', '#9a958a', '#3f3d3a'],
      flag: 'jpn',
      wall: ['#e6e1d2', '#bdb6a4', '#4a3a30'],
    },
    pal: {
      shoulder: 0x7e7f80,
      slope: 0x7c9458,
      terrain: 0xa9bc80,
      bank: [0x84985a, 0x4a5a30, 0x414f2a],
      water: 0x4a8a90,
      trees: [0xffffff, 0xdfe8d8, 0xcfdcc8, 0xf4f0e2],
      spray: [0x5f7034, 0xb4b4b8, 0xd6d6da, 0x55555a, 0x77777c],
      dust: 0.2,
      granite: [0xc9c4ba, 0xaea99f, 0xd8d3c8, 0x96918a],
      barn: [0xd9d4c6, 0xe6e1d4, 0xcbc5b6, 0x4a3a30, 0xf2eee2, 0x3c4048, 0x565c66],
    },
  },
];
function streamFor(seed, salt) {
  const r = randomStream(Math.imul(seed ^ salt, 0x9e3779b1));
  r();
  r();
  return r;
}
// Weather and time of day. `grip` multiplies the surface friction, `light`
// tints the scene and its fog, `range` is where the fog starts and ends.
// A grey `veil` replaces the location's own fog colour under cloud.
const conditions = {
  clear: { name: 'CLEAR', grip: 1, light: [1, 1, 1], range: [27, 198], dirt: 1 },
  overcast: { name: 'OVERCAST', grip: 1, light: [0.72, 0.76, 0.84], range: [22, 170], dirt: 1, veil: [0.62, 0.65, 0.7] },
  dusk: { name: 'DUSK', grip: 1, light: [1.02, 0.74, 0.55], range: [24, 185], dirt: 1 },
  fog: { name: 'FOG', grip: 1, light: [0.93, 0.95, 0.97], range: [7, 92], dirt: 1 },
  rain: { name: 'RAIN', grip: 0.86, light: [0.54, 0.6, 0.7], range: [14, 135], dirt: 2.4, fall: 'rain', veil: [0.43, 0.46, 0.52] },
  snow: { name: 'SNOWFALL', grip: 0.93, light: [0.86, 0.89, 0.94], range: [12, 135], dirt: 1.3, fall: 'snow' },
  night: { name: 'NIGHT', grip: 1, light: [0.17, 0.21, 0.34], range: [16, 125], dirt: 1, lamps: true },
};
const forecast = {
  fin: { clear: 5, overcast: 2, dusk: 2, rain: 2, fog: 1, night: 1 },
  swe: { clear: 4, overcast: 2, snow: 3, dusk: 2, night: 1 },
  ken: { clear: 6, dusk: 3, fog: 1, rain: 1, night: 1 },
  ita: { clear: 6, dusk: 3, overcast: 1, rain: 1, night: 2 },
  wal: { overcast: 4, rain: 4, fog: 2, clear: 1, dusk: 1, night: 1 },
  fra: { clear: 4, overcast: 2, dusk: 2, rain: 2, fog: 1, night: 2 },
  cor: { clear: 6, dusk: 3, fog: 1, rain: 1, night: 2 },
  jpn: { night: 5, dusk: 3, clear: 3, fog: 2, rain: 2, overcast: 1 },
};
// Part of the seed, on its own stream, so a shared road has shared weather.
function weatherFor(seed, reg) {
  const odds = Object.entries(forecast[reg.id]),
    total = odds.reduce((sum, [, n]) => sum + n, 0);
  let pick = streamFor(seed >>> 0, 71 + reg.salt)() * total;
  for (const [id, n] of odds) if ((pick -= n) < 0) return id;
  return 'clear';
}
// A custom race chooses the sky and the time of day apart. 'auto' leaves
// that half to the seed.
const skyChoices = ['auto', 'clear', 'overcast', 'fog', 'rain', 'snow'],
  timeChoices = ['auto', 'day', 'dusk', 'night'];
// A condition id split into its sky and its time of day: 'rain-night',
// 'dusk' (clear at dusk) and 'rain' (rain by day) all name one.
function splitWeather(id) {
  const [a, b] = id.split('-'),
    time = timeChoices.includes(b) ? b : timeChoices.includes(a) ? a : 'day';
  return { sky: skyChoices.includes(a) && a !== 'auto' ? a : 'clear', time };
}
// The id for a sky and a time of day, the plain one where it exists.
function joinWeather(sky, time) {
  if (time === 'day') return sky;
  return sky === 'clear' ? time : sky + '-' + time;
}
// The seed's own weather with either half replaced, or the seed's alone.
function chooseWeather(seed, reg, sky = 'auto', time = 'auto') {
  const own = splitWeather(weatherFor(seed, reg));
  return joinWeather(sky === 'auto' ? own.sky : sky, time === 'auto' ? own.time : time);
}
// The condition for an id, mixing a sky with a time of day on first use:
// the light multiplies (the sky's own dimming softened once it is already
// dark), the fog closes to the nearer of the two and the sky keeps its grip,
// spray and precipitation.
function conditionOf(id) {
  if (conditions[id]) return conditions[id];
  const [sky, time] = String(id).split('-');
  if (!['overcast', 'fog', 'rain', 'snow'].includes(sky) || !['dusk', 'night'].includes(time)) return null;
  const s = conditions[sky],
    t = conditions[time];
  return (conditions[id] = {
    ...s,
    name: s.name + ' AT ' + t.name,
    kind: sky,
    light: t.light.map((v, i) => v * Math.sqrt(s.light[i])),
    range: [min(s.range[0], t.range[0]), min(s.range[1], t.range[1])],
    veil: s.veil?.map((v, i) => v * t.light[i]),
    lamps: t.lamps,
  });
}
function buildStage(seed, reg = regions[0], weather = weatherFor(seed, reg)) {
  // Reject a bad candidate deterministically, retaining the requested seed.
  for (let trial = 0; trial < 16; trial++) {
    const stage = stageCandidate(seed, trial, reg);
    if (stage) {
      stage.weather = weather;
      stage.sky = conditionOf(weather) ?? conditions.clear;
      // A sky other than the seed's own, kept with the stage's records.
      if (weather !== weatherFor(seed, reg)) stage.custom = weather;
      stage.grip = reg.grip * stage.sky.grip;
      return stage;
    }
  }
  throw Error('Could not generate a safe special for seed ' + seed);
}
// Half widths in metres. Start and finish areas keep the old wide apron
// that the gates, banners and crowds were laid out on.
const apronWidth = 5.1,
  apronVerge = 7.2,
  bridgeWidth = 2.95;
// A forest road changes class every few hundred metres: a main forestry
// road, then a narrow track through a felling area, then an open stretch
// past fields. Twisty sections tend narrow and fast ones wider. Tight
// hairpins are worn wider where cars cut them. Per point, `width` is half
// the gravel and `verge` is the flat grass between the shoulder and the
// treeline or ditch.
function roadWidths(points, length, reg, r) {
  const n = points.length,
    total = n * step;
  const knots = [];
  for (let s = -300; s < total + 400; s += 150 + r() * 240) knots.push({ s, wide: r(), open: r() });
  let k = 0;
  const character = (s, key) => {
    while (k > 0 && knots[k].s > s) k--;
    while (knots[k + 1].s <= s) k++;
    const a = knots[k],
      b = knots[k + 1],
      t = (s - a.s) / (b.s - a.s);
    return mix(a[key], b[key], t * t * (3 - 2 * t));
  };
  // Average curvature over 120 m, with a prefix sum.
  const sum = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) sum[i + 1] = sum[i] + abs(points[i].curvature);
  const window = 30;
  const twist = (i) => {
    const a = max(0, i - window),
      b = min(n, i + window + 1);
    return clamp((sum[b] - sum[a]) / (b - a) / 0.014, 0, 1);
  };
  const phase = r() * TAU,
    phase2 = r() * TAU;
  const raw = points.map((p, i) => {
    const s = p.s;
    const open = clamp(0.62 * character(s, 'wide') + 0.38 * (1 - twist(i)), 0, 1);
    // Rounding the tight end of the range off keeps most roads two cars wide.
    let width = 2.3 + 1.85 * open ** 1.3;
    const bend = (abs(points[max(0, i - 3)].curvature) + abs(p.curvature) + abs(points[min(n - 1, i + 3)].curvature)) / 3;
    width += 0.9 * clamp((bend - 1 / 45) / (1 / 24 - 1 / 45), 0, 1);
    // Worn edges and washouts.
    width += 0.14 * sin(s / 37 + phase) + 0.08 * sin(s / 17 + phase2);
    width = clamp(width - 0.55 * (reg.narrow ?? 0), 2.15, 4.45);
    const verge = 3.9 + 2.6 * clamp(0.5 * open + 0.5 * character(s, 'open'), 0, 1);
    // Blend into the start and finish aprons.
    const apron = max(clamp((110 - s) / 70, 0, 1), clamp((s - (length - 95)) / 60, 0, 1));
    return [mix(width, apronWidth, apron), mix(verge, apronVerge, apron)];
  });
  // A final moving average removes any kink between the terms above.
  for (let i = 0; i < n; i++) {
    let w = 0,
      v = 0,
      count = 0;
    for (let j = max(0, i - 7); j <= min(n - 1, i + 7); j++, count++) {
      w += raw[j][0];
      v += raw[j][1];
    }
    points[i].width = w / count;
    points[i].verge = v / count;
  }
}
function stageCandidate(seed, trial, reg = regions[0]) {
  seed = seed >>> 0;
  const r = streamFor(seed, 11 + trial * 101 + reg.salt),
    between = (a, b) => a + (b - a) * r(),
    sign = () => (r() < 0.5 ? -1 : 1);
  const points = [],
    features = [];
  let x = 0,
    z = 0,
    yaw = 0;
  function lay(turn = 0) {
    const mid = yaw + turn / 2;
    points.push({
      x,
      z,
      s: step * points.length,
      yaw,
      rx: cos(yaw),
      rz: -sin(yaw),
      dx: step * sin(mid),
      dz: step * cos(mid),
      len: step,
      curvature: turn / step,
    });
    x += step * sin(mid);
    z += step * cos(mid);
    yaw += turn;
  }
  function straight(distance) {
    const count = Math.ceil(distance / step);
    for (let i = 0; i < count; i++) lay();
  }
  // Ease curvature into and out of each arc. Bound absolute heading so
  // even a full switchback keeps advancing through the landscape.
  let lastExit = 0,
    previousSpeed = 0;
  function bend(target, radius, tighten = false) {
    target = clamp(target, -1.38, 1.38);
    const angle = target - yaw;
    const count = max(7, Math.ceil((abs(angle) * radius) / (step * 0.78)));
    const weights = Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5) / count;
      return min(1, t / 0.22, (1 - t) / 0.22) * (tighten ? 0.65 + 0.7 * t : 1);
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    // Include reaction distance and room to brake between successive bends.
    const entry = Math.sqrt((6 * step * sum) / (abs(angle) * max(...weights)));
    const need = (previousSpeed ** 2 - entry ** 2) / 12 + 0.65 * previousSpeed;
    if (need > 0) straight(max(0, need - (points.length * step - lastExit)));
    for (const k of weights) lay((angle * k) / sum);
    previousSpeed = entry;
    lastExit = points.length * step;
  }
  function sweep(minAngle, maxAngle, radius, tighten = false) {
    const change = between(minAngle, maxAngle);
    let direction = sign();
    if (abs(yaw + direction * change) > 1.24) direction = -Math.sign(yaw);
    bend(yaw + direction * change, radius, tighten);
  }
  function feature(kind, approach, exit) {
    straight(approach);
    features.push({ kind, s: points.length * step });
    straight(exit);
  }
  const route = () => {
    straight(between(106, 156));
    sweep(0.52, 0.9, between(98, 155));
    const sections = reg.sections.slice();
    for (const [kind, chance] of reg.extra) if (r() < chance) sections.push(kind);
    for (let i = sections.length - 1; i > 0; i--) {
      const j = floor(r() * (i + 1));
      [sections[i], sections[j]] = [sections[j], sections[i]];
    }
    for (const section of sections) {
      straight(between(44, 88) * reg.stretch);
      // A slight kink on a straight: the near-flat sixes.
      if (r() < 0.35) {
        sweep(0.1, 0.26, between(160, 320));
        straight(between(30, 60) * reg.stretch);
      }
      if (section === 'hairpin') {
        const direction = abs(yaw) > 0.2 ? -Math.sign(yaw) : sign();
        bend(direction * between(1.13, 1.35), between(15, 30));
        straight(between(60, 100));
        bend(-direction * between(1.21, 1.36), between(5, 6.5));
        straight(between(38, 60));
        bend(direction * between(-0.29, 0.29), between(30, 60));
      } else if (section === 'flow') {
        sweep(0.54, 0.91, between(35, 100));
        straight(between(20, 54));
        sweep(0.68, 1.16, between(14, 40), true);
      } else if (section === 'technical') {
        // Swing across the line of travel so the bends turn through
        // 60 to 120 degrees: the squares and medium corners of a twisty road.
        const d = yaw > 0.1 ? -1 : yaw < -0.1 ? 1 : sign();
        bend(d * between(0.75, 1.15), between(9, 18));
        straight(between(34, 58));
        bend(-d * between(0.75, 1.15), between(8, 16), true);
        straight(between(48, 80));
        sweep(0.6, 1.1, between(12, 28));
      } else if (section === 'chicane') {
        const dir = yaw > 0 ? -1 : 1;
        bend(yaw + dir * 0.62, 12);
        straight(18);
        bend(yaw - dir * 1.03, 11);
        straight(24);
        bend(yaw + dir * 0.65, 14);
      } else {
        if (section === 'jump') feature('jump', between(106, 146), between(167, 196));
        else feature('bridge', between(60, 92), between(107, 145));
        sweep(0.57, 0.98, between(50, 130));
      }
    }
    straight(between(124, 182));
  };
  route();
  const length = points.length * step;
  straight(80); // run-out beyond the finish
  const at = (i) => points[clamp(i, 0, points.length - 1)];
  const profile = streamFor(seed, 22 + trial * 101 + reg.salt);
  const phase = profile() * TAU,
    phase2 = profile() * TAU;
  const terrain = (s) => 5.3 * sin(s / 121 + phase) + 1.9 * sin(s / 52 + phase2) + 1.05 * sin(s / 40 + phase);
  const startHeight = terrain(0);
  roadWidths(points, length, reg, streamFor(seed, 33 + trial * 101 + reg.salt));
  for (const [i, p] of points.entries()) {
    const s = p.s;
    p.y = (terrain(s) - startHeight - (reg.descent ?? 0) * s) * clamp((s - 52) / 130, 0, 1);
    p.bank = clamp(-(at(i - 3).curvature + p.curvature + at(i + 3).curvature) * 0.52, -0.052, 0.052);
    for (const f of features) {
      const d = abs(s - f.s);
      if (f.kind === 'bridge') {
        const blend = clamp((60 - d) / 30, 0, 1);
        p.width = mix(p.width, bridgeWidth, blend);
        p.verge = mix(p.verge, 7.2, blend);
        p.bridge = d <= 24;
      } else if (d <= 32) {
        // Smooth approach and landing with a convex launch lip.
        p.y += 1.42 * (1 + cos((PI * d) / 32));
        p.jump = true;
      }
    }
  }
  for (const [i, p] of points.entries()) {
    p.grade = (at(i + 1).y - at(i - 1).y) / (2 * step);
  }
  if (reg.cliffs) mountainside(points, features, length, phase2);
  drivenLine(points);
  const notes = [];
  for (let i = 0; i < points.length; ) {
    if (!points[i].curvature) {
      i++;
      continue;
    }
    const start = i,
      dir = Math.sign(points[i].curvature);
    let peak = 0,
      angle = 0;
    while (i < points.length && dir * points[i].curvature > 0) {
      peak = max(peak, abs(points[i].curvature));
      angle += abs(points[i].curvature) * step;
      i++;
    }
    notes.push(turnNote(points, start, i, dir, 1 / peak, angle));
  }
  for (const f of features)
    notes.push({ s: f.s - (f.kind === 'bridge' ? 24 : 0), kind: f.kind, end: f.s + 24 });
  for (const [i, p] of points.entries()) {
    if (
      p.s > 170 &&
      p.s < length - 140 &&
      p.grade <= 0 &&
      at(i - 1).grade > 0 &&
      at(i - 20).grade - at(i + 20).grade > 0.07 &&
      notes.every((n) => abs(n.s - p.s) > 68)
    ) {
      notes.push({ kind: 'crest', s: p.s, end: p.s + 8 });
    }
  }
  notes.push({ kind: 'finish', s: length, end: length });
  notes.sort((a, b) => a.s - b.s);
  // Spatial lookup keeps tyre queries local even on long stages.
  const cells = new Map(),
    key = (i, j) => i * 65536 + j;
  points.forEach((p, index) => {
    const k = key(floor(p.x / 32), floor(p.z / 32));
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(index);
  });
  function nearest(x, z) {
    let best = Infinity,
      index = 0,
      t = 0;
    const a = floor(x / 32),
      b = floor(z / 32);
    function test(i) {
      const p = points[i],
        u = x - p.x,
        v = z - p.z;
      const f = clamp((u * p.dx + v * p.dz) / 4, 0, 1);
      const dist = (u - f * p.dx) ** 2 + (v - f * p.dz) ** 2;
      if (dist < best) {
        best = dist;
        index = i;
        t = f;
      }
    }
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++) {
        const list = cells.get(key(i, j));
        if (list) for (const k of list) test(k);
      }
    if (best > 900) for (let i = 0; i < points.length; i++) test(i);
    const p = points[index],
      q = at(index + 1);
    const px = p.x + t * p.dx,
      pz = p.z + t * p.dz;
    const lateral = ((x - px) * p.dz - (z - pz) * p.dx) / step;
    const bank = mix(p.bank, q.bank, t),
      width = mix(p.width, q.width, t),
      verge = mix(p.verge, q.verge, t);
    // Hermite interpolation avoids a second take-off on a mesh seam.
    const delta = q.y - p.y;
    const y =
      mix(p.y, q.y, t) +
      bank * lateral +
      t * (1 - t) * ((1 - t) * (step * p.grade - delta) - t * (step * q.grade - delta));
    return {
      p,
      index,
      d: Math.sqrt(best),
      lateral,
      x: px,
      z: pz,
      s: p.s + step * t,
      y,
      width,
      verge,
      bank,
      grade: mix(p.grade, q.grade, t),
      yaw: mix(p.yaw, q.yaw, t),
    };
  }
  const stage = {
    seed,
    points,
    at,
    nearest,
    length,
    features,
    notes,
    // Fallbacks only: each point carries its own width and verge.
    width: 3.1,
    shoulder: 0.72,
    region: reg,
    grip: reg.grip,
    name: reg.names[0][floor(profile() * 6)] + reg.names[1][floor(profile() * 6)],
  };
  if (stage.name === 'MÄKIMÄKI') stage.name = 'MÄKIRINNE';
  if (!checkRoute(stage)) return null;
  roadRoom(stage);
  stage.obstacles = stageObjects(stage);
  // Something solid just off the inside edge where the line meets it, at
  // the apex of a corner that needs real lock: don't cut.
  for (const n of notes) {
    if (n.kind !== 'turn') continue;
    let apex = n.s;
    for (let j = n.s / step, best = -Infinity; j < n.end / step; j++)
      if (n.dir * points[j].line > best) [best, apex] = [n.dir * points[j].line, j * step];
    n.cut = n.severity <= 5 && stage.obstacles.some((o) => o.side === n.dir && o.gap < 1.7 && abs(o.s - apex) < 10);
  }
  return stage;
}

// Stretches of a pass cut into the mountainside, between stretches through
// forest. The mountain falls the way the stage runs, so the uphill side is
// the one the road has turned away from, and it swaps at each switchback.
// Per point: `mountain` is 0 in forest and 1 on the mountainside, `cliff` the
// uphill side, and `cliffH` the rock wall's height as a fraction, which
// fades out where the sides swap. The verge narrows to a gutter.
function mountainside(points, features, length, phase) {
  let side = 0;
  for (const p of points) {
    if (abs(p.yaw) > 0.3) side = Math.sign(p.yaw);
    p.cliff = side;
  }
  const first = points.find((p) => p.cliff)?.cliff ?? 1;
  for (const p of points) p.cliff ||= first;
  const flips = [];
  for (let i = 1; i < points.length; i++) if (points[i].cliff !== points[i - 1].cliff) flips.push(i);
  for (const [i, p] of points.entries()) {
    let zone = clamp((sin(p.s / 230 + phase * 1.7) + 0.25) / 0.3, 0, 1);
    zone *= clamp((p.s - 150) / 60, 0, 1) * clamp((length - 150 - p.s) / 60, 0, 1);
    for (const f of features) zone *= clamp((abs(p.s - f.s) - 80) / 50, 0, 1);
    let swap = Infinity;
    for (const f of flips) swap = min(swap, abs(i - f) * step);
    p.mountain = zone;
    p.cliffH = zone * clamp((swap - 6) / 36, 0, 1);
    p.verge = mix(p.verge, 2.2, zone);
  }
}

// The line a driver takes: the smoothest path inside the gravel, keeping the
// car's half width and a margin off each edge. Projected Gauss-Seidel on the
// squared second difference of the path, coarse to fine. Each point gets its
// lateral offset `line` and the signed curvature of the line there.
function drivenLine(points) {
  const n = points.length,
    e = new Float64Array(n),
    room = points.map((p) => max(0, p.width - 1.5));
  const X = (i) => points[i].x + points[i].rx * e[i],
    Z = (i) => points[i].z + points[i].rz * e[i];
  for (const k of [16, 8, 4, 2, 1])
    for (let pass = 0; pass < (k > 2 ? 40 : 120); pass++)
      for (let i = 2 * k; i < n - 2 * k; i++) {
        const p = points[i],
          x = (4 * (X(i - k) + X(i + k)) - X(i - 2 * k) - X(i + 2 * k)) / 6,
          z = (4 * (Z(i - k) + Z(i + k)) - Z(i - 2 * k) - Z(i + 2 * k)) / 6;
        e[i] = clamp((x - p.x) * p.rx + (z - p.z) * p.rz, -room[i], room[i]);
      }
  for (const [i, p] of points.entries()) {
    p.line = e[i];
    p.lineCurvature = 0;
    if (i < 2 || i >= n - 2) continue;
    const ax = X(i) - X(i - 2),
      az = Z(i) - Z(i - 2),
      bx = X(i + 2) - X(i),
      bz = Z(i + 2) - Z(i);
    p.lineCurvature = -atan2(ax * bz - az * bx, ax * bx + az * bz) / ((hypot(ax, az) + hypot(bx, bz)) / 2);
  }
}
// Wheel degrees at the steering wheel for a line curvature, and the grade.
const wheelFor = (k) => (steeringRatio * Math.atan(2.5 * k) * 180) / PI,
  gradeFor = (wheel) => 6 - steeringZones.filter((v) => wheel >= v).length;
// A corner's call, read off the driven line between `start` and `end`.
// The number is how far the wheel turns at the tightest point. If the second
// half needs a lower number than the first, the call is the entry grade and
// it tightens to the exit one. Plus and minus mark the easy and hard quarter
// of a grade's wheel range. A hairpin is a 1 turning past 115 degrees, a
// square a 1 to 3 turning through roughly a right angle. Short and long
// compare the time spent turning hard with what a corner of that grade
// usually takes.
function turnNote(points, start, end, dir, radius, angle) {
  // The line starts turning before the road does and straightens after it.
  const from = max(0, start - 6),
    to = min(points.length, end + 6),
    mid = (start + end) >> 1;
  let entry = 0,
    exit = 0;
  for (let j = from; j < to; j++) {
    const k = dir * points[j].lineCurvature;
    if (j < mid) entry = max(entry, k);
    else exit = max(exit, k);
  }
  const peak = max(entry, exit, 1e-6),
    tightest = gradeFor(wheelFor(peak)),
    opening = gradeFor(wheelFor(entry));
  const note = { s: start * step, end: end * step, kind: 'turn', dir, radius, severity: tightest, tightens: 0 };
  note.shape =
    tightest === 1 && angle > 2 ? 'hairpin' : tightest <= 3 && angle > 1.2 && angle < 1.95 ? 'square' : '';
  if (note.shape) return Object.assign(note, { modifier: '', extent: '' });
  if (opening > tightest) Object.assign(note, { severity: opening, tightens: tightest });
  const g = note.severity,
    lo = g === 6 ? 0 : steeringZones[5 - g],
    hi = g === 1 ? Infinity : steeringZones[6 - g],
    part = (wheelFor(note.tightens ? entry : peak) - lo) / (hi - lo);
  note.modifier = g === 1 ? '' : part > 0.75 ? 'minus' : g < 6 && part < 0.25 ? 'plus' : '';
  // Seconds spent above half the peak line curvature, at the grade's speed.
  let hard = 0;
  for (let j = from; j < to; j++) if (dir * points[j].lineCurvature >= 0.5 * peak) hard += step;
  const seconds = hard / min(45, Math.sqrt(6 / peak));
  const usual = usualTurn[g] || Infinity;
  note.extent = seconds > 1.5 * usual ? 'long' : seconds < 0.7 * usual ? 'short' : '';
  return note;
}
// Lateral room on each side, left then right, before the ground reaches the
// centre of a tight bend or meets the verge of another arm of the road.
// The verge, its slope and roadside objects stop short of it.
function roadRoom(stage) {
  const points = stage.points;
  for (const [i, p] of points.entries()) {
    let k = 0;
    for (let j = -4; j <= 4; j++) k += stage.at(i + j).curvature / 9;
    p.room = [Infinity, Infinity];
    // Positive curvature turns right, towards +rx.
    if (abs(k) > 1e-4) p.room[k > 0 ? 1 : 0] = 0.92 / abs(k);
  }
  for (const [i, p] of points.entries())
    for (let j = i + 12; j < points.length; j++) {
      const q = points[j],
        dx = q.x - p.x,
        dz = q.z - p.z;
      // Points advance in z, so nothing later can come closer.
      if (dz > 60) break;
      const dist = hypot(dx, dz),
        across = dx * p.rx + dz * p.rz,
        back = -(dx * q.rx + dz * q.rz);
      if (dist > 60) continue;
      if (abs(across) > dist / 2) p.room[across > 0 ? 1 : 0] = min(p.room[across > 0 ? 1 : 0], dist / 2);
      if (abs(back) > dist / 2) q.room[back > 0 ? 1 : 0] = min(q.room[back > 0 ? 1 : 0], dist / 2);
    }
}

function stageObjects(stage) {
  const r = streamFor(stage.seed, 37),
    objects = [];
  for (const [i, p] of stage.points.entries()) {
    if (p.s < 74 || p.s > stage.length - 72 || p.bridge || p.jump || i % 4) continue;
    if (stage.features.some((f) => f.kind === 'jump' && p.s > f.s && p.s < f.s + 95)) continue;
    for (const side of [-1, 1]) {
      if (r() > 0.27) continue;
      const rock = r() < 0.45;
      // Between the shoulder and the treeline, never on the gravel.
      const d = side * (p.width + stage.shoulder + 1.8 + r() * (p.verge - 2.4));
      if (p.mountain > 0.02) continue;
      if (abs(d) + 0.8 > p.room[side > 0 ? 1 : 0] - 0.6) continue;
      const radius = rock ? 0.78 : 0.32;
      objects.push({
        kind: rock ? 'rock' : 'tree',
        side,
        // Clear ground between the shoulder and the obstacle.
        gap: abs(d) - radius - p.width - stage.shoulder,
        x: p.x + p.rx * d,
        z: p.z + p.rz * d,
        y: p.y + d * p.bank,
        s: p.s,
        radius,
      });
    }
  }
  return objects;
}

// Positive forward steps rule out centreline crossings. Check the full
// ribbon and the space between neighbouring limbs of a hairpin as well.
function checkRoute(stage) {
  for (const [i, p] of stage.points.entries()) {
    if (p.dz <= 0 || abs(p.grade) > 0.26 || abs(p.curvature) > 1 / 4.8) return false;
    // Keep at least 2 m of verge on each arm between neighbouring limbs.
    if (i % 4 === 0)
      for (let j = i + 32; j < stage.points.length; j += 4) {
        const other = stage.at(j);
        if (other.z - p.z > 36) break;
        if (hypot(other.x - p.x, other.z - p.z) < p.width + other.width + 2 * stage.shoulder + 4) return false;
      }
  }
  let previous;
  for (const n of stage.notes) {
    if (n.kind === 'jump') {
      for (let d = -60; d <= 154; d += step) {
        if (stage.at((n.s + d) / step).curvature) return false;
      }
    }
    if (n.kind !== 'turn') continue;
    if (previous) {
      const v = Math.sqrt(previous.radius * 6);
      if (n.s - previous.end + 0.01 < (v * v - n.radius * 6) / 12 + 0.65 * v) return false;
    }
    previous = n;
  }
  return true;
}

// A countdown starts on throttle input. The stage clock advances only on
// live simulation ticks. The same seed retains its best splits for retries.
function startClock(best = null) {
  return {
    phase: 'ready',
    countdown: 3,
    time: 0,
    penalty: 0,
    splits: [],
    best,
    flash: 0,
    impact: 0,
    // Hardest closing speed into a wall or obstacle since the game last read it.
    knock: 0,
    // Largest impulse, in N s, that broke a roadside piece since the game last read it.
    thump: 0,
    // Nose/tail on each half, then rear arch, door and front arch on each side.
    dent: Array(10).fill(0),
    damageLog: [],
    // Mechanical failures still to be announced, and what has been already.
    news: [],
    told: {},
    newsWait: 0,
    dirt: 0,
    checkpoints: [0.25, 0.5, 0.75, 1].map((f) => f * road.length),
  };
}
function startCar(s = 0) {
  const p = road.at(floor(s / step));
  const c = spawn(p.x, p.z, p.yaw);
  c.y = p.y;
  c.groundPitch = c.cameraSlope = p.grade;
  c.groundRoll = p.bank;
  return c;
}
function resetOnRoad(c, clock) {
  const s = clamp(c.near.s - 4, 0, road.length - 6);
  // Recovery puts the car back on the road without repairing it.
  const recovered = startCar(s);
  carryDamage(c, recovered);
  Object.assign(c, recovered);
  clock.penalty += 4;
  clock.impact = 0.65;
}
function stageHeight(c, dt) {
  const n = c.near,
    dir = c.yaw - n.yaw;
  const grade = n.grade * cos(dir) + n.bank * sin(dir);
  const roll = n.bank * cos(dir) - n.grade * sin(dir);
  const travel = c.course - n.yaw;
  const surfaceRate = c.speed * (n.grade * cos(travel) + n.bank * sin(travel));
  c.cameraSlope = smooth(
    c.cameraSlope,
    n.grade * cos(c.camera - n.yaw) + n.bank * sin(c.camera - n.yaw),
    6,
    dt,
  );
  c.landing *= exp(-10 * dt);
  // A convex crest unloads the car if the road falls away faster than
  // gravity can keep it in contact. Preserve the take-off velocity.
  if (!c.airborne && n.p.jump && c.vy - surfaceRate > gravity * dt + 0.002 && abs(c.speed) > 16) {
    c.airborne = true;
  }
  if (c.airborne) {
    c.y += c.vy * dt - (gravity * dt * dt) / 2;
    c.vy -= gravity * dt;
    c.groundPitch -= 0.16 * dt;
    if (c.y > n.y + 0.00001) return;
    c.airborne = false;
    c.landing = clamp((surfaceRate - c.vy) * 0.016, 0, 0.085);
  }
  c.y = n.y;
  c.vy = surfaceRate;
  c.groundPitch = grade;
  c.groundRoll = roll;
}

// Rounded hull against a round obstacle: closest point on the axle-to-axle
// segment. The normal points from the obstacle to the car.
function hullTouch(c, obj) {
  const u = c.x - obj.x,
    v = c.z - obj.z,
    a = sin(c.yaw),
    b = cos(c.yaw);
  const t = clamp(-u * a - v * b, -1.18, 1.08);
  const x = u + t * a,
    z = v + t * b,
    d = hypot(x, z);
  if (d < 1e-6) return { nx: -a, nz: -b, along: t, depth: obj.radius + 2 };
  if (d < obj.radius + 0.88) return { nx: x / d, nz: z / d, along: t, depth: obj.radius + 0.88 - d };
  return null;
}
// Replays need both the impacts and the moment the driver switched damage off.
function logDamage(c, clock) {
  clock.damageLog.push({
    time: clock.time,
    dent: clock.dent.slice(),
    lights: { front: c.lights.front.slice(), rear: c.lights.rear.slice() },
  });
}
function repairCar(c, clock) {
  Object.assign(c, freshCondition());
  for (const w of c.wheels) Object.assign(w, freshCorner());
  if (!clock) return; // Practice loop.
  clock.news.length = 0;
  clock.newsWait = 0;
  clock.told = {};
  clock.dent.fill(0);
  if (clock.damageLog.length) logDamage(c, clock);
}
// The contact normal points inward. Project it onto the car's axes to
// split a corner blow across the bumper and the adjacent wing.
function dentBody(c, clock, nx, nz, force, along = 0, deltaV = 0) {
  if (!setup.damage) return;
  const x = nz * sin(c.yaw) - nx * cos(c.yaw),
    z = -nx * sin(c.yaw) - nz * cos(c.yaw),
    dent = clock.dent;
  function press(i, amount) {
    dent[i] = min(1, dent[i] + force * amount);
  }
  const end = z > 0 ? 0 : 1;
  press(end, abs(z) * clamp(1 - 1.6 * x, 0, 1));
  press(end + 2, abs(z) * clamp(1 + 1.6 * x, 0, 1));
  const side = x > 0 ? 7 : 4,
    location = clamp((along + 0.88 * z) / 1.15, -1, 1);
  press(side, abs(x) * max(0, -location));
  press(side + 1, abs(x) * (1 - abs(location)));
  press(side + 2, abs(x) * max(0, location));
  // Lamp glass breaks long before anything behind it bends: about 30 km/h
  // square on, less on the corner that takes the blow, or a side blow at
  // the very end of the wing.
  [c.lights.front, c.lights.rear].forEach((pair, i) => {
    const end = i ? -1 : 1;
    [-1, 1].forEach((s, k) => {
      const reach =
        max(0, end * z) * clamp(0.6 + 1.2 * s * x, 0, 1) + 1.5 * max(0, s * x) * max(0, end * location - 0.5);
      if (deltaV * reach > 5) pair[k] = false;
    });
  });
  logDamage(c, clock);

  // Use the speed change of this car in m/s. A glancing scrape can
  // dent sheet metal without bending the suspension or reaching the engine.
  if (deltaV <= 3) return;
  const severity = clamp((deltaV - 3) / 20, 0, 1) ** 1.4,
    // A part behind others is reached only once the blow is hard enough to
    // crush what is in front of it.
    past = (blow, depth) => max(0, blow - depth) / (1 - depth);
  for (const w of c.wheels) {
    const axle = w.front ? 1 : -1,
      // Straight bumper hits load both corners. A side blow acts mainly
      // on the nearest upright, with less load transmitted through a door.
      bumper = max(0, axle * z) * clamp(0.55 + w.side * x, 0, 1),
      arch = max(0, w.side * x) * max(0, 0.18 + 0.82 * axle * location),
      blow = severity * min(1, bumper + arch),
      // What lands on the wheel itself, from the side.
      direct = severity * arch;
    w.damage = min(1, w.damage + blow);
    // The damper stands behind the arms that bend first.
    w.damper = min(1, w.damper + past(blow, 0.3));
    // A wheel driven into a rail or a rock: the rim cuts the tyre, from a
    // slow puncture to a blowout, and a harder blow tears the brake line
    // or cracks the disc.
    if (direct > 0.15) w.leak = max(w.leak, 1.2 * (direct - 0.15));
    w.brakeLoss = min(1, w.brakeLoss + 0.8 * past(direct, 0.45));
  }
  // The radiator is across the nose, the first thing a frontal blow meets.
  // Behind it in the engine bay come the intercooler and turbo pipes, then
  // the engine and last the gearbox. The T16 carries its engine behind the
  // seats, so there it is the tail that guards them. The exhaust ends under
  // the tail of every car.
  const p = c.parts,
    bay = chassis.midEngine ? -1 : 1,
    exposure = severity * min(1, max(0, bay * z) + 0.45 * abs(x) * max(0, bay * location)),
    nose = severity * min(1, max(0, z) + 0.35 * abs(x) * max(0, location)),
    harm = (key, amount) => (p[key] = min(1, p[key] + amount));
  harm('radiator', 1.2 * past(nose, 0.1));
  if (rig.turbo) harm('turbo', past(exposure, 0.2));
  harm('engine', 0.9 * past(exposure, 0.35));
  harm('exhaust', past(severity * max(0, -z), 0.15));
  // Each third of the way to a wrecked gearbox costs a gear.
  const box = p.gearbox;
  harm('gearbox', past(exposure, 0.55));
  for (let k = floor(box * 3 + 1e-9); k < floor(p.gearbox * 3 + 1e-9) && k < 2; k++) breakGear(c);
}
// Tell the driver what has just failed, one thing at a time. Returns the
// next line for the notice, if it is time for one.
const cornerName = (w) => (w.front ? 'FRONT ' : 'REAR ') + (w.side < 0 ? 'LEFT' : 'RIGHT'),
  gearNames = ['', '1ST', '2ND', '3RD', '4TH', '5TH', '6TH', '7TH'];
function damageNews(c, clock, dt) {
  if (!setup.damage) return;
  const p = c.parts,
    told = clock.told;
  // Each line is announced when it first becomes true, and again only if it
  // stops being true in between: an engine that cooled down and boiled again.
  function report(key, now, line) {
    if (now && !told[key] && !clock.news.includes(line)) clock.news.push(line);
    told[key] = now;
  }
  report('radiator', p.radiator > 0.05, 'RADIATOR LEAKING');
  report('boost', p.turbo > 0.08 && p.turbo <= 0.6, 'BOOST LEAK');
  report('turbo', p.turbo > 0.6, 'TURBO GONE');
  report('engine', p.engine > 0.1 && p.engine <= 0.45, 'ENGINE DAMAGED');
  report('misfire', p.engine > 0.45, 'ENGINE MISFIRING');
  report('exhaust', p.exhaust > 0.2, 'EXHAUST CRUSHED');
  report('hot', c.temp > tempHot, 'ENGINE OVERHEATING');
  const [lampL, lampR] = c.lights.front;
  report('lamps', !lampL && !lampR, 'HEADLIGHTS OUT');
  report('lamp', lampL !== lampR, (lampL ? 'RIGHT' : 'LEFT') + ' HEADLIGHT OUT');
  c.lostGears.forEach((g) => report('gear' + g, true, gearNames[g] + ' GEAR LOST'));
  c.wheels.forEach((w, i) => {
    report('bent' + i, w.damage > 0.25, 'SUSPENSION BENT');
    report('leak' + i, w.leak > 0 && w.air > 0.5, 'PUNCTURE ' + cornerName(w));
    report('flat' + i, w.air <= 0.5 && w.leak > 0, 'TYRE FLAT ' + cornerName(w));
    report('damper' + i, w.damper > 0.3, 'DAMPER BLOWN');
    report('brake' + i, w.brakeLoss > 0.25, 'BRAKE DAMAGED');
  });
  clock.newsWait = max(0, clock.newsWait - dt);
  if (!clock.news.length || clock.newsWait) return;
  clock.newsWait = 1.5;
  return clock.news.shift();
}
function stageCollision(c, clock) {
  const n = c.near;
  // Recover at the treeline, before the verge falls away into the ditch.
  if (n.d > n.width + road.shoulder + n.verge - 0.5 || c.z < -3 || (n.s >= road.length && n.d > n.width + 0.72)) {
    resetOnRoad(c, clock);
    return 'RECOVERY   +4 S';
  }
  // Absorb motion into the obstacle and let the car slide along it.
  // Limit friction by the impact speed so a light scrape barely slows it.
  function hit(nx, nz, depth, soft = false, along = 0) {
    c.x += nx * depth;
    c.z += nz * depth;
    const dx = c.speed * sin(c.course),
      dz = c.speed * cos(c.course);
    const into = nx * dx + nz * dz;
    if (into >= 0) return;
    const tangent = dz * nx - dx * nz,
      friction = (soft ? 0.2 : 0.45) * -into,
      slide = tangent - clamp(tangent, -friction, friction),
      vx = -nz * slide,
      vz = nx * slide;
    const sign = c.gear ? 1 : -1;
    c.speed = sign * hypot(vx, vz);
    if (abs(c.speed) > 0.1) c.course = atan2(sign * vx, sign * vz);
    c.turn *= soft ? 0.8 : 0.45;
    if (into < (soft ? -6 : -2)) {
      clock.impact = 0.33;
      clock.knock = max(clock.knock, -into);
      if (!soft) dentBody(c, clock, nx, nz, -into * 0.045, along, -into);
    }
  }
  function bump(obj) {
    if (abs(n.s - obj.s) > 18) return;
    const touch = hullTouch(c, obj);
    if (touch) hit(touch.nx, touch.nz, touch.depth, obj.soft, touch.along);
  }
  // Signs, posts and fences: a piece that withstands the blow is an obstacle,
  // one that breaks takes its share of the car's momentum with it.
  function strike(piece) {
    const sign = c.gear ? 1 : -1,
      vx = c.speed * sin(c.course),
      vz = c.speed * cos(c.course),
      res = strikePiece(piece, c.x, c.z, c.yaw, vx, vz, chassis.mass);
    if (!res) return;
    if (res.hold) return hit(res.n[0], res.n[1], res.depth, false, res.along);
    const ux = vx + res.dvx,
      uz = vz + res.dvz;
    c.speed = sign * hypot(ux, uz);
    if (abs(c.speed) > 0.1) c.course = atan2(sign * ux, sign * uz);
    clock.thump = max(clock.thump, res.impulse);
    // Heavier pieces mark the panel that struck them.
    if (res.impulse > 250) dentBody(c, clock, res.n[0], res.n[1], res.impulse / 12000, res.along, res.impulse / chassis.mass);
  }
  // Broadside, the hull reaches about a metre further than straight on, so
  // rails and walls near the edge are checked from well inside it.
  if (n.d > n.width - 2) {
    for (const obj of road.obstacles) bump(obj);
    // Posts, boards and roadside trees the landscape recorded.
    const key = floor(n.s / 16);
    for (let k = key - 1; k <= key + 1; k++) for (const obj of road.solids?.get(k) ?? []) bump(obj);
    if (road.pieces) for (const piece of piecesNear(n.s)) strike(piece);
    const cross = abs(sin(c.yaw - n.yaw));
    const onBridge = road.features.some((f) => f.kind === 'bridge' && abs(n.s - f.s) < 25);
    const atGate = abs(n.s - 12) < 2.1 || abs(n.s - road.length) < 2.1;
    // A wall only holds a car that is still on the road side of it.
    const wall = road.walls?.[n.index]?.[n.lateral > 0 ? 1 : 0],
      face = wall && abs(n.lateral) < wall.at + wall.thick / 2 ? wall.at : Infinity,
      edge = onBridge ? n.width + 0.34 : atGate ? 6.25 : Infinity;
    const limit = min(face, edge) - 0.9 - cross;
    if (abs(n.lateral) > limit) {
      const side = -Math.sign(n.lateral),
        // The leading arch meets the rail first on an angled impact.
        along = clamp(-side * sin(c.yaw - n.yaw) * 6, -1.18, 1.08);
      hit(side * cos(n.yaw), -side * sin(n.yaw), abs(n.lateral) - limit, face < edge && wall.soft, along);
    }
    c.near = road.nearest(c.x, c.z);
  }
}
function tickSpecial(c, clock, controls, dt) {
  if (clock.phase === 'finished') return;
  if (clock.phase === 'ready') {
    if (controls.gas <= 0.05 && !clock.startRequested) return;
    clock.phase = 'countdown';
  }
  if (clock.phase === 'countdown') {
    clock.countdown -= dt;
    c.rpm = smooth(c.rpm, 1050 + controls.gas * 4400, 8, dt);
    // Held on the line with the clutch open: anti-lag builds boost for the start.
    spool(c, c.rpm, controls.gas, false, dt);
    if (clock.countdown <= 1e-8) clock.phase = 'running';
    return;
  }
  clock.flash = max(0, clock.flash - dt);
  clock.impact = max(0, clock.impact - dt);
  const before = c.near.s;
  drive(c, controls, dt);
  const notice = stageCollision(c, clock) ?? damageNews(c, clock, dt);
  if (road.pieces) tickDebris(dt);
  stageHeight(c, dt);
  const line = clock.checkpoints[clock.splits.length];
  if (before < line && c.near.s >= line) {
    const stamp = clock.time + clock.penalty + (dt * (line - before)) / (c.near.s - before);
    clock.splits.push(stamp);
    clock.flash = 3;
    if (line === road.length) {
      clock.phase = 'finished';
      clock.time = stamp - clock.penalty;
      return;
    }
  }
  clock.time += dt;
  return notice;
}
function upcoming(c, early = false) {
  const s = c.near.s;
  // Include a reaction interval and enough approach to slow for a hairpin.
  const v = abs(c.speed),
    range = max(150, (early ? 4.7 : 3.6) * v + (v * v) / (13 * (road.grip ?? 1)));
  return road.notes.filter((n) => n.s - s <= range && s <= min(n.s + 22, n.end)).slice(0, 3);
}
