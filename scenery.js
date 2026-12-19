'use strict';
// What sets one rally apart from the next: a second and third kind of tree,
// undergrowth, animals, field parcels, lakes, roadside furniture and
// landmarks. Each location repaints atlas tiles 120 to 127 and lists what
// grows and stands there. buildTerrain() in world.js calls the kit as it lays
// out the ground, on a random stream of its own, so the trees and solids
// that were already there stay where they were.
// The last row of the sheet, clear of the cars, which take ten tiles each from 64 up.
const sceneTiles = { tree: 120, bush: 122, fauna: 124, field: 125, stone: 126, logs: 127 };
const greens = ['#1f3a22', '#2c5229', '#3f6a30', '#5a8438', '#7a9a44'];
// `trees`: stands of kind A where a slow noise runs above `above`, kind B
// where it runs below minus `above`; `h` scales the pine's height and `w` is
// half the width over the height. `bushes`: `h` in metres. `field`: the share
// of parcels farmed on open and on wooded stretches. `lake`: the share of
// hollows that hold water. `herds` per kilometre, `range` metres from the road.
const sceneryPlans = {
  fin: {
    trees: [
      { paint: 'birch', pal: ['#3f6a2a', '#5c8a34', '#7fa83e', '#a9c650'], h: 0.85, w: 0.3, above: 0.55 },
      { paint: 'slim', pal: ['#35602c', '#4f8236', '#74a342', '#9cc052'], trunk: '#c9c8b8', wide: 19, h: 0.8, w: 0.3, above: 1.25 },
    ],
    bushes: [
      // Lupins, then bilberry and juniper.
      { paint: 'spikes', stalk: ['#3f6a2a', '#5c8a34', '#2f5226'], bloom: ['#8a4fc4', '#b36ad8', '#e07ab8', '#f2eef6'], tall: [50, 118], head: 0.45, n: 46, h: [1, 1.6], w: 0.9 },
      { paint: 'domes', pal: greens, bloom: ['#3a4a8a', '#5a3f7a'], tall: 54, h: [0.6, 1.2], w: 1.3 },
    ],
    bush: 0.45,
    edge: 0.3,
    fauna: ['elk', 'elkCow'],
    faunaSize: 3.6,
    herds: 1.2,
    herd: [1, 2],
    range: 40,
    field: { paint: 'rows', open: 0.8, wooded: 0.14, kinds: [{ tint: 0xe9d27c, bales: 0xd9c06a }, { tint: 0xc4dc84 }, { tint: 0xf0e06a }] },
    lake: 0.8,
    rocks: { rate: 0.012, cols: [0x8f8f8a, 0x7a7c78, 0xa6a69c, 0x6f8a52] },
    poles: 0.1,
    fence: [0x9a8468, 0x6f5d48],
    logs: true,
  },
  swe: {
    trees: [
      { paint: 'twiggy', trunk: '#dcd9cf', twig: '#8d8985', tips: '#ffffff', h: 0.62, w: 0.4, above: 0.85 },
      { paint: 'conifer', pal: ['#112e2a', '#17493b', '#2f6a53', '#4a8262'], snow: true, fat: 0.5, h: 0.5, w: 0.42, above: 1.1 },
    ],
    bushes: [
      { paint: 'drift', h: [0.7, 1.3], w: 1.4 },
      { paint: 'spikes', stalk: ['#b9a070', '#d2bc8a', '#8f7a52'], bloom: ['#ffffff', '#e6eef6'], tall: [40, 110], head: 0.2, n: 40, h: [0.9, 1.5], w: 0.9 },
    ],
    bush: 0.35,
    edge: 0.3,
    fauna: ['reindeer', 'reindeerCow', 'elk'],
    faunaSize: 3.6,
    herds: 1.6,
    herd: [2, 6],
    range: 45,
    field: { paint: 'ice', open: 0, wooded: 0, kinds: [] },
    lake: 0.8,
    ice: true,
    rocks: { rate: 0.008, cols: [0x8f9498, 0x7a8086, 0xffffff, 0xa6acb2] },
    poles: 0.2,
    fence: [0x8a7660, 0x5f5040],
    snow: true,
    stakes: true,
    logs: true,
  },
  ken: {
    trees: [
      { paint: 'baobab', pal: ['#4f5a26', '#6a742e', '#8a8e3a', '#a8a648'], h: 0.7, w: 0.5, above: 0.6 },
      { paint: 'twiggy', trunk: '#5a4636', twig: '#6b5644', tips: '#8a8a4a', h: 0.4, w: 0.45, above: 0.9 },
    ],
    bushes: [
      // Thorn scrub, then aloes.
      { paint: 'domes', pal: ['#4a4a2a', '#5f5f34', '#7a7840', '#96904c', '#b0a65a'], tall: 50, h: [1, 2.2], w: 1.3 },
      { paint: 'spikes', stalk: ['#5f7a4a', '#7a9460', '#4a6238'], bloom: ['#d8482c', '#e87a30'], tall: [30, 90], head: 0.25, share: 0.3, n: 44, h: [0.8, 1.4], w: 1 },
    ],
    bush: 0.3,
    edge: 0.22,
    fauna: ['giraffe', 'zebra', 'elephant', 'antelope'],
    faunaSize: 5.6,
    herds: 6,
    herd: [2, 7],
    range: 48,
    roam: true,
    field: { paint: 'mottle', open: 0.25, wooded: 0.25, kinds: [{ tint: 0xd98a5a }, { tint: 0xf2dfa2 }, { tint: 0xc97a4a }] },
    lake: 0.25,
    rocks: { rate: 0.02, cols: [0xb08a6a, 0x96745a, 0xd9b892, 0xc9a482], big: 1.6 },
    mounds: 0.03,
    huts: 800,
  },
  ita: {
    trees: [
      // Olive, then chestnut.
      { paint: 'broadleaf', pal: ['#4a5a3a', '#66775a', '#8c9a74', '#b2bd96'], trunk: '#5a4a3c', cy: 60, rx: 58, ry: 36, h: 0.38, w: 0.55, above: 0.4 },
      { paint: 'broadleaf', pal: ['#2a4a22', '#3f6a2c', '#5f8a36', '#86a844'], h: 0.6, w: 0.5, above: 1.2 },
    ],
    bushes: [
      // Oleander, then poppies in dry grass.
      { paint: 'domes', pal: ['#2a4426', '#3b5a2d', '#56723a', '#6f8a44', '#8fa052'], bloom: ['#e8609a', '#f08ab4', '#ffffff'], blooms: 9, tall: 60, h: [1, 2], w: 1.2 },
      { paint: 'spikes', stalk: ['#c9b45a', '#b09a48', '#d9c870'], bloom: ['#d8302a', '#e84a3a'], tall: [30, 80], head: 0.12, share: 0.35, n: 70, h: [0.6, 1], w: 1.2 },
    ],
    bush: 0.4,
    edge: 0.3,
    fauna: ['chianina', 'sheep'],
    faunaSize: 3.6,
    herds: 1.5,
    herd: [2, 5],
    range: 45,
    // Ploughed sienna earth, stubble, vines.
    field: { paint: 'rows', open: 0.9, wooded: 0.4, kinds: [{ tint: 0xb8754a }, { tint: 0xe8cf7a, bales: 0xdcc060 }, { tint: 0x8fa650 }, { tint: 0xc98a58 }] },
    stone: ['#c9b891', '#b8a57e', '#a9987a', '#d6c8a2', '#6f6450'],
    walls: { inset: 1.6, tall: 0.75 },
    armco: 2,
    borne: [0xf4f2e6, 0x2a2a30],
    poles: 0.3,
    village: { every: 800, tower: 13, cap: 1.6, hill: 9 },
  },
  wal: {
    trees: [
      // Oak in November, then larch.
      { paint: 'broadleaf', pal: ['#5a3a1e', '#8a4f22', '#b8742a', '#d99a3a'], h: 0.62, w: 0.5, above: 0.6 },
      { paint: 'conifer', pal: ['#6a4a1c', '#9a6f24', '#c99a30', '#e6c04a'], fat: 0.4, h: 0.9, w: 0.3, above: 1 },
    ],
    bushes: [
      // Gorse, then bracken and heather.
      { paint: 'domes', pal: ['#1f3a22', '#2c5229', '#3f6a30', '#55803a', '#6f9444'], bloom: ['#f0d020', '#e6c010'], blooms: 14, tall: 56, h: [0.9, 1.8], w: 1.3 },
      { paint: 'domes', pal: ['#5a3a26', '#7a4f2c', '#9a6a34', '#8a5a8a', '#a874a8'], tall: 40, h: [0.5, 1], w: 1.5 },
    ],
    bush: 0.6,
    edge: 0.4,
    fauna: ['sheep', 'sheepDark', 'blackCow', 'sheep'],
    faunaSize: 3.6,
    herds: 4,
    herd: [3, 9],
    range: 45,
    // Heather, bracken and bright pasture.
    field: { paint: 'mottle', open: 0.9, wooded: 0.22, kinds: [{ tint: 0x9a6a9a }, { tint: 0xb8743a }, { tint: 0xa9cc6a }, { tint: 0xa9cc6a }] },
    lake: 0.35,
    rocks: { rate: 0.01, cols: [0x7f8486, 0x6a7074, 0x969a9a, 0x5f7a4a] },
    stone: ['#8f9090', '#7d8082', '#9c9e9c', '#6f7274', '#3f4244'],
    walls: { inset: 1.1, tall: 1, meadow: true },
    logs: true,
    village: { every: 1100, tower: 0, cap: 0 },
  },
  fra: {
    trees: [
      // Beech, then poplar.
      { paint: 'broadleaf', pal: ['#2c5226', '#44742e', '#689a3a', '#93bc4c'], h: 0.65, w: 0.5, above: 0.7 },
      { paint: 'slim', pal: ['#2f5a2a', '#487a30', '#6a9a3a', '#8fb648'], wide: 13, h: 0.95, w: 0.2, above: 1.2 },
    ],
    bushes: [
      // Lavender, then broom.
      { paint: 'spikes', stalk: ['#6f8a6a', '#8a9c7a', '#5a7458'], bloom: ['#7a5ac8', '#9a74e0', '#6a4ab0'], tall: [40, 80], head: 0.4, share: 0.95, n: 80, h: [0.5, 0.9], w: 1.4 },
      { paint: 'domes', pal: greens, bloom: ['#f0d020', '#e6c010'], blooms: 10, tall: 58, h: [0.8, 1.6], w: 1.2 },
    ],
    bush: 0.4,
    edge: 0.3,
    fauna: ['cow', 'cowPale', 'sheep'],
    faunaSize: 3.6,
    herds: 2.5,
    herd: [2, 6],
    range: 45,
    // Lavender, wheat, rapeseed, pasture.
    field: { paint: 'rows', open: 0.9, wooded: 0.25, kinds: [{ tint: 0x8f70d8 }, { tint: 0xe8d27a, bales: 0xdcc060 }, { tint: 0xf0e040 }, { tint: 0xa6cc6a }] },
    lake: 0.25,
    rocks: { rate: 0.006, cols: [0x9a9c9e, 0x84878a, 0xb4b6b4, 0x74926a] },
    armco: 3,
    borne: [0xf4f2e6, 0xd8202c],
    poles: 0.25,
    village: { every: 900, tower: 9, cap: 7 },
  },
  cor: {
    trees: [
      // Umbrella pine, then olive.
      { paint: 'parasol', pal: ['#1c3a22', '#2c5229', '#44702f', '#628a3a'], h: 0.7, w: 0.5, above: 0.9 },
      { paint: 'broadleaf', pal: ['#4a5a3a', '#66775a', '#8c9a74', '#b2bd96'], trunk: '#5a4a3c', cy: 60, rx: 58, ry: 36, h: 0.38, w: 0.55, above: 1.1 },
    ],
    bushes: [
      // Prickly pear, then asphodel.
      { paint: 'cactus', h: [1.2, 2.2], w: 0.9 },
      { paint: 'spikes', stalk: ['#7a8a5a', '#96a070', '#5f6e44'], bloom: ['#f6f2ea', '#e6d8d0'], tall: [50, 120], head: 0.3, n: 30, h: [1, 1.6], w: 0.8 },
    ],
    bush: 0.18,
    edge: 0.12,
    fauna: ['goat', 'goatDark', 'brownCow', 'pig'],
    faunaSize: 3.6,
    herds: 2.5,
    herd: [2, 6],
    range: 40,
    roam: true,
    // Bare granite and burnt ground among the scrub.
    field: { paint: 'mottle', open: 0.3, wooded: 0.12, kinds: [{ tint: 0xd9d2c4 }, { tint: 0xb9a680 }] },
    borne: [0xf4f2e6, 0xf0c020],
    poles: 0.35,
    village: { every: 1000, tower: 10, cap: 2 },
    watchtower: 1300,
  },
};

function sceneryArt(tile, reg) {
  const plan = sceneryPlans[reg.id];
  if (!plan) return;
  const r = randomStream(7300 + reg.salt),
    T = sceneTiles,
    pick = (list) => list[floor(r() * list.length)];
  // Hard-edged shapes: an ellipse of scanlines and a stepped line.
  const span = (g, col, cx, cy, rx, ry) => {
    for (let y = -floor(ry); y <= ry; y++) {
      const half = rx * Math.sqrt(max(0, 1 - (y / ry) ** 2));
      rect(g, col, Math.round(cx - half), Math.round(cy + y), max(1, Math.round(half * 2)), 1);
    }
  };
  const line = (g, col, x0, y0, x1, y1, w = 1) => {
    const n = max(abs(x1 - x0), abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) rect(g, col, Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
  };
  // Leaves lit from above.
  const blob = (g, pal, cx, cy, rx, ry, n) => {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU,
        d = Math.sqrt(r()),
        x = cx + cos(a) * d * rx,
        y = cy + sin(a) * d * ry;
      rect(g, pal[clamp(floor(((cy - y) / ry) * 1.6 + 1.3 + r() * 1.4), 0, pal.length - 1)], floor(x) - 2, floor(y) - 2, 3 + floor(4 * r()), 2 + floor(3 * r()));
    }
  };
  const treeArt = {
    broadleaf(g, o, k) {
      const lean = k ? -4 : 4,
        t = o.trunk ?? '#3b2c24';
      poly(g, t, 59, 128, 69, 128, 67 + lean, 72, 61 + lean, 72);
      for (const s of [-1, 1]) line(g, t, 63 + lean, 82, 63 + lean + s * 24, 58, 3);
      blob(g, o.pal, 64 + lean * 0.7, o.cy ?? 52, o.rx ?? 56, o.ry ?? 44, 1500);
    },
    birch(g, o) {
      rect(g, '#e9e6da', 62, 14, 4, 114);
      rect(g, '#bdb9ab', 65, 14, 1, 114);
      for (let y = 20; y < 126; y += 3 + floor(r() * 6)) rect(g, '#2b2622', 62 + floor(r() * 2), y, 2 + floor(r() * 2), 1);
      for (let i = 0; i < 9; i++) {
        const y = 18 + i * 9,
          s = i % 2 ? 1 : -1,
          reach = 12 + r() * 20 + i * 1.5;
        line(g, '#4a4038', 64, y + 8, 64 + s * reach, y, 1);
        blob(g, o.pal, 64 + s * reach * 0.7, y + 4, 9 + r() * 8, 7 + r() * 5, 70);
      }
      blob(g, o.pal, 64, 16, 14, 12, 120);
    },
    // Bare branches, frosted or with a few dry leaves at the tips.
    twiggy(g, o) {
      const grow = (x, y, a, len, w, depth) => {
        const x1 = x + sin(a) * len,
          y1 = y - cos(a) * len;
        line(g, depth > 1 ? o.trunk : o.twig, x, y, x1, y1, max(1, Math.round(w)));
        if (depth < 1) {
          if (o.tips) rect(g, o.tips, Math.round(x1) - 1, Math.round(y1) - 1, 3, 2);
          return;
        }
        const n = 2 + (r() < 0.4 ? 1 : 0);
        for (let i = 0; i < n; i++) grow(x1, y1, a + (i - (n - 1) / 2) * 0.7 + (r() - 0.5) * 0.4, len * (0.62 + r() * 0.15), w * 0.6, depth - 1);
      };
      grow(64, 128, 0, 42, 5, 4);
    },
    baobab(g, o) {
      poly(g, '#8f7a6a', 46, 128, 84, 128, 78, 56, 52, 56);
      rect(g, '#a89484', 51, 60, 5, 66);
      rect(g, '#6f5d50', 75, 60, 4, 66);
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.42 + (r() - 0.5) * 0.2,
          len = 26 + r() * 14,
          x0 = 55 + i * 3,
          x1 = x0 + sin(a) * len,
          y1 = 58 - cos(a) * len;
        line(g, '#8f7a6a', x0, 58, x1, y1, 4);
        for (const t of [-0.6, 0.6]) line(g, '#7a6658', x1, y1, x1 + sin(a + t) * 11, y1 - cos(a + t) * 11, 2);
        blob(g, o.pal, x1, y1 - 5, 9, 5, 34);
      }
    },
    // Poplar or aspen: a column of leaves.
    slim(g, o) {
      rect(g, o.trunk ?? '#4a3a2c', 62, 96, 4, 32);
      for (let y = 118; y > 4; y -= 2) {
        const t = (118 - y) / 114,
          half = (3 + o.wide * Math.sin(PI * min(1, t * 1.1 + 0.05)) ** 0.6) * (0.85 + 0.3 * r());
        for (let i = 0; i < 8; i++) {
          const a = r() * 2 - 1;
          rect(g, o.pal[clamp(floor(r() * 2 + (a > 0.1 ? 1 : 0) + (a > 0.6 ? 1 : 0)), 0, 3)], floor(64 + a * half) - 1, y - 2, 3, 4);
        }
      }
    },
    parasol(g, o, k) {
      const lean = k ? 4 : -4;
      poly(g, '#5a3f30', 61, 128, 67, 128, 66 + lean, 34, 62 + lean, 34);
      rect(g, '#7a5a44', 62, 76, 2, 52);
      for (const s of [-1, 1]) line(g, '#5a3f30', 64 + lean, 46, 64 + lean + s * 30, 27, 2);
      blob(g, o.pal, 64 + lean, 22, 58, 14, 900);
      blob(g, o.pal, 64 + lean, 31, 44, 8, 300);
    },
    conifer(g, o) {
      rect(g, '#3b2d2a', 61, 30, 6, 98);
      for (let y = 103; y > 0; y -= 4) {
        const size = (5 + y * o.fat) * (0.68 + 0.37 * r());
        for (const s of [-1, 1]) {
          const w = s * size * (0.6 + 0.4 * r());
          poly(g, o.pal[0], 64, y - 13, 64 + w, y + 8, 64, y + 3);
          for (let i = 0; i < 44; i++) {
            const a = r(),
              snowy = o.snow && i > 24;
            rect(
              g,
              snowy ? (r() < 0.8 ? '#ffffff' : '#d5e2ee') : o.pal[min(3, floor(r() * 2) + (s < 0 ? 1 : 0) + (i > 33 ? 1 : 0))],
              floor(64 + w * a),
              floor(y + (a - 0.6) * 15 + r() * 8) - (snowy ? 8 : 4),
              2 + floor(5 * r()),
              snowy ? 2 + floor(3 * r()) : 2 + floor(7 * r()),
            );
          }
        }
      }
    },
  };
  const bushArt = {
    domes(g, o) {
      for (let n = 0; n < 6; n++) {
        const cx = 16 + r() * 96,
          rx = 16 + r() * 24,
          ry = o.tall * (0.5 + r() * 0.5) * 2;
        for (let i = 0; i < 340; i++) {
          const a = r() * 2 - 1,
            y = 128 - Math.sqrt(1 - a * a) * ry * Math.sqrt(r());
          rect(g, o.pal[clamp(floor(((128 - y) / ry) * 3 + r() * 1.5), 0, o.pal.length - 1)], floor(cx + a * rx) - 2, floor(y) - 1, 3 + floor(4 * r()), 2 + floor(3 * r()));
        }
        for (let i = 0; o.bloom && i < (o.blooms ?? 6); i++) {
          const a = r() * 2 - 1;
          rect(g, pick(o.bloom), floor(cx + a * rx * 0.8), floor(128 - Math.sqrt(1 - a * a) * ry * (0.5 + 0.45 * r())), 2, 2);
        }
      }
    },
    // Stalks with a flower head: lupin, lavender, reed, aloe.
    spikes(g, o) {
      for (let i = 0; i < 170; i++) rect(g, pick(o.stalk), floor(r() * 126), 126 - floor(r() * r() * o.tall[0] * 0.7), 2 + floor(r() * 3), 2);
      for (let i = 0; i < o.n; i++) {
        const x = 5 + floor(r() * 118),
          h = floor(o.tall[0] + r() * (o.tall[1] - o.tall[0])),
          lean = (r() - 0.5) * 10;
        line(g, pick(o.stalk), x, 127, x + lean, 128 - h, r() < 0.4 ? 2 : 1);
        if (r() > (o.share ?? 0.7)) continue;
        for (let j = 0; j < h * o.head; j += 2) rect(g, pick(o.bloom), Math.round(x + lean * (1 - j / h)) - 1, 128 - h + j, 3, 2);
      }
    },
    cactus(g) {
      const pad = (x, y, a, size, depth) => {
        const cx = x + sin(a) * size,
          cy = y - cos(a) * size;
        span(g, depth % 2 ? '#5f8a4a' : '#4f7a40', cx, cy, size * 0.75, size);
        span(g, '#7fa85a', cx - size * 0.2, cy - size * 0.3, size * 0.3, size * 0.45);
        if (depth < 1) {
          if (r() < 0.6) rect(g, r() < 0.5 ? '#d8482c' : '#e6c040', Math.round(cx) - 1, Math.round(cy - size) - 2, 3, 3);
          return;
        }
        for (const t of [-0.7, 0.6])
          if (r() < 0.85) pad(cx + sin(a) * size * 0.7, cy - cos(a) * size * 0.7, a + t + (r() - 0.5) * 0.4, size * 0.78, depth - 1);
      };
      for (const x of [30, 66, 100]) pad(x, 132, (r() - 0.5) * 0.5, 13 + r() * 5, 3);
    },
    // A bush under snow, twigs showing.
    drift(g) {
      for (let i = 0; i < 16; i++) {
        const x = 12 + r() * 104,
          h = 50 + r() * 60;
        line(g, '#5a4a40', x, 128, x + (r() - 0.5) * 30, 128 - h, 1);
      }
      bushArt.domes(g, { pal: ['#b7c5d4', '#d5e0ec', '#e6eef6', '#f6f9fc', '#ffffff'], tall: 36 });
    },
  };
  [0, 1].forEach((k) => {
    const tree = plan.trees?.[k],
      bush = plan.bushes?.[k];
    if (tree) tile(T.tree + k, 128, (g) => treeArt[tree.paint](g, tree, k));
    if (bush) tile(T.bush + k, 128, (g) => bushArt[bush.paint](g, bush));
  });
  // Animals in profile, facing right, four to a tile. `gy` is the ground.
  function body(g, ox, gy, o) {
    const x0 = ox + o.x,
      x1 = x0 + o.len,
      top = gy - o.tall - o.deep,
      [nx, ny, nw] = o.neck,
      [hw, hh, hc] = o.head,
      hx = x1 + nx - 2,
      hy = top - ny,
      leg = o.leg ?? o.col;
    for (const x of [x0 + 4, x1 - 7]) rect(g, o.shade, x, gy - o.tall - 1, 2, o.tall + 1);
    rect(g, o.col, x0, top, o.len, o.deep);
    rect(g, o.col, x0 + 1, top - 1, o.len - 3, 1);
    rect(g, o.shade, x0 + 1, top + o.deep - 2, o.len - 2, 2);
    for (const x of [x0 + 1, x1 - 3]) rect(g, leg, x, gy - o.tall - 1, 2, o.tall + 1);
    poly(g, o.col, x1 - nw, top, x1, top + o.deep * 0.6, hx + nw * 0.8, hy + hh, hx, hy + 1);
    rect(g, hc ?? o.col, hx, hy, hw, hh);
    rect(g, '#15120f', hx + hw - 4, hy + 1, 1, 1);
    rect(g, o.shade, x0 - 1, top + 1, 1, o.tail ?? 5);
    return { x0, x1, top, hx, hy };
  }
  const horns = (g, col, b, len) => {
    for (const x of [1, 3]) rect(g, col, b.hx + x, b.hy - len, 1, len);
  };
  function cattle(g, x, gy, col, shade, patch, face) {
    const b = body(g, x, gy, { x: 10, len: 32, deep: 15, tall: 11, col, shade, neck: [4, 1, 8], head: [9, 8, face ?? col] });
    for (let i = 0; patch && i < 5; i++) span(g, patch, b.x0 + 4 + r() * 24, b.top + 3 + r() * 9, 3 + r() * 4, 2 + r() * 3);
    rect(g, '#e9a8a0', b.x0 + 7, gy - 11, 4, 2);
    rect(g, '#3a2c28', b.hx + 7, b.hy + 5, 2, 3);
    horns(g, '#e6dcc0', b, 2);
  }
  function deer(g, x, gy, col, shade, big, antlers) {
    const b = body(g, x, gy, big ? { x: 9, len: 30, deep: 14, tall: 20, col, shade, leg: '#9a8a78', neck: [5, 5, 9], head: [11, 6] } : { x: 16, len: 24, deep: 10, tall: 13, col, shade, neck: [4, 7, 5], head: [8, 4] });
    if (big) {
      rect(g, col, b.x1 - 10, b.top - 3, 9, 3);
      rect(g, shade, b.hx + 8, b.hy + 5, 3, 3);
      rect(g, shade, b.hx + 2, b.hy + 6, 2, 4);
      if (antlers) {
        rect(g, '#cdbb9a', b.hx - 5, b.hy - 6, 11, 3);
        for (const k of [-5, -2, 1, 4]) rect(g, '#cdbb9a', b.hx + k, b.hy - 9, 1, 3);
        rect(g, '#cdbb9a', b.hx + 1, b.hy - 3, 2, 3);
      }
    } else {
      rect(g, '#e6e2d8', b.x1 - 5, b.top + 1, 5, 7);
      rect(g, '#e6e2d8', b.x0, b.top + 2, 2, 4);
      if (antlers) {
        line(g, '#d9cdb4', b.hx + 1, b.hy, b.hx - 4, b.hy - 10);
        line(g, '#d9cdb4', b.hx - 4, b.hy - 10, b.hx + 3, b.hy - 14);
        line(g, '#d9cdb4', b.hx - 1, b.hy - 5, b.hx + 4, b.hy - 8);
      }
    }
  }
  function sheep(g, x, gy, face) {
    const b = body(g, x, gy, { x: 20, len: 18, deep: 11, tall: 6, col: '#e6e1d4', shade: '#2a2622', neck: [2, 1, 5], head: [6, 5, face], tail: 2 });
    span(g, '#f4f1e8', (b.x0 + b.x1) / 2, b.top + 5, 10.5, 6.5);
    for (let i = 0; i < 12; i++) rect(g, '#d2ccbe', b.x0 + floor(r() * 17), b.top + 2 + floor(r() * 8), 2, 1);
  }
  function goat(g, x, gy, col, shade) {
    const b = body(g, x, gy, { x: 20, len: 18, deep: 8, tall: 9, col, shade, neck: [2, 5, 4], head: [6, 4] });
    line(g, '#3a302a', b.hx + 1, b.hy, b.hx - 3, b.hy - 5);
    rect(g, shade, b.hx + 3, b.hy + 4, 1, 3);
    rect(g, shade, b.x0 + 2, b.top + 8, 14, 2);
  }
  const beasts = {
    elk: (g, x, gy) => deer(g, x, gy, '#4a3628', '#33241c', true, true),
    elkCow: (g, x, gy) => deer(g, x, gy, '#56402e', '#3a2a20', true, false),
    reindeer: (g, x, gy) => deer(g, x, gy, '#8a7a6a', '#5f5248', false, true),
    reindeerCow: (g, x, gy) => deer(g, x, gy, '#9a8c7c', '#6a5d52', false, false),
    giraffe(g, x, gy) {
      const b = body(g, x, gy, { x: 14, len: 20, deep: 9, tall: 22, col: '#dcae62', shade: '#b98a48', neck: [6, 22, 5], head: [7, 4], tail: 9 });
      for (let i = 0; i < 26; i++) rect(g, '#8a5a2c', b.x0 + 1 + floor(r() * 18), b.top + floor(r() * 8), 2, 2);
      for (let i = 2; i < 21; i += 3) rect(g, '#8a5a2c', Math.round(b.x1 - 3 + (i / 22) * 6), b.top - i, 2, 2);
      horns(g, '#5a3a20', b, 2);
      for (const x0 of [b.x0 + 1, b.x1 - 3]) rect(g, '#3a2a1c', x0, gy - 1, 2, 2);
    },
    zebra(g, x, gy) {
      const b = body(g, x, gy, { x: 16, len: 20, deep: 9, tall: 10, col: '#f2f0ea', shade: '#bdb9b0', neck: [3, 7, 5], head: [8, 5] });
      for (let i = 1; i < 20; i += 3) rect(g, '#17171c', b.x0 + i, b.top, 1, 9);
      for (let i = 1; i < 8; i += 2) rect(g, '#17171c', b.x1 - 3 + Math.round(i / 3), b.top - i, 4, 1);
      rect(g, '#17171c', b.hx + 6, b.hy + 2, 2, 3);
      rect(g, '#17171c', b.x1 - 5, b.top - 8, 2, 8);
      for (const x0 of [b.x0 + 1, b.x1 - 3]) for (let y = gy - 9; y < gy; y += 3) rect(g, '#17171c', x0, y, 2, 1);
    },
    elephant(g, x, gy) {
      for (const [lx, c] of [[16, '#5f5a57'], [38, '#5f5a57'], [11, '#6f6a66'], [33, '#6f6a66']]) rect(g, c, x + lx, gy - 15, 6, 15);
      span(g, '#7f7a76', x + 27, gy - 25, 18, 13);
      span(g, '#86817c', x + 47, gy - 28, 8, 9);
      span(g, '#6a6561', x + 41, gy - 27, 5, 9);
      rect(g, '#7f7a76', x + 52, gy - 27, 3, 21);
      rect(g, '#7f7a76', x + 53, gy - 7, 4, 2);
      rect(g, '#f2ead2', x + 50, gy - 18, 6, 1);
      rect(g, '#15120f', x + 49, gy - 30, 1, 1);
      rect(g, '#5f5a57', x + 8, gy - 32, 1, 13);
    },
    antelope(g, x, gy) {
      const b = body(g, x, gy, { x: 22, len: 15, deep: 6, tall: 9, col: '#b9743a', shade: '#f2e6d2', leg: '#a8662f', neck: [2, 6, 3], head: [5, 3], tail: 3 });
      rect(g, '#2a1c14', b.x0 + 1, b.top + 3, 13, 1);
      line(g, '#2a1c14', b.hx + 1, b.hy, b.hx - 1, b.hy - 7);
    },
    sheep: (g, x, gy) => sheep(g, x, gy, '#e6e1d4'),
    sheepDark: (g, x, gy) => sheep(g, x, gy, '#2a2622'),
    cow: (g, x, gy) => cattle(g, x, gy, '#f1ece0', '#c9c2b4', '#9a4a26', '#9a4a26'),
    cowPale: (g, x, gy) => cattle(g, x, gy, '#efe6d0', '#cdbfa2'),
    chianina: (g, x, gy) => cattle(g, x, gy, '#eeeae0', '#c9c4b8'),
    blackCow: (g, x, gy) => cattle(g, x, gy, '#232024', '#121013'),
    brownCow: (g, x, gy) => cattle(g, x, gy, '#8a5a34', '#5f3c22'),
    goat: (g, x, gy) => goat(g, x, gy, '#d9d0c0', '#8a7e6e'),
    goatDark: (g, x, gy) => goat(g, x, gy, '#4a3a30', '#2a201a'),
    pig(g, x, gy) {
      for (const lx of [22, 26, 38, 42]) rect(g, '#2a2220', x + lx, gy - 6, 2, 6);
      span(g, '#3f3430', x + 32, gy - 11, 13, 7);
      span(g, '#3f3430', x + 46, gy - 9, 5, 5);
      rect(g, '#6a5650', x + 50, gy - 9, 3, 3);
      poly(g, '#2a2220', x + 43, gy - 13, 47 + x, gy - 17, x + 47, gy - 12);
      rect(g, '#2a2220', x + 18, gy - 14, 1, 4);
    },
  };
  tile(T.fauna, 128, (g) => (plan.fauna ?? []).forEach((name, k) => beasts[name](g, (k % 2) * 64, floor(k / 2) * 64 + 61)));
  // Pale ground, tinted by the mesh into crops, heather or bare earth.
  tile(T.field, 64, (g) => {
    const kind = plan.field?.paint ?? 'mottle';
    if (kind === 'rows') {
      rect(g, '#f4f2e6', 0, 0, 64, 64);
      for (let i = 0; i < 500; i++) rect(g, pick(['#ffffff', '#e6e3d2', '#d6d2be']), floor(r() * 64), floor(r() * 64), 1 + floor(r() * 3), 1);
      for (let y = 0; y < 64; y += 8) {
        rect(g, '#b0ad98', 0, y, 64, 2);
        rect(g, '#d2cfba', 0, y + 2, 64, 1);
        for (let i = 0; i < 9; i++) rect(g, '#9a9782', floor(r() * 64), y + floor(r() * 2), 2 + floor(r() * 4), 1);
      }
    } else if (kind === 'ice') {
      rect(g, '#e6eff7', 0, 0, 64, 64);
      for (let i = 0; i < 70; i++) rect(g, r() < 0.6 ? '#ffffff' : '#cfdfee', floor(r() * 64), floor(r() * 64), 6 + floor(r() * 26), 1 + floor(r() * 2));
      for (let i = 0; i < 4; i++) {
        const x = r() * 64,
          y = r() * 64;
        line(g, '#b4cbe0', x, y, x + (r() - 0.5) * 40, y + (r() - 0.5) * 40);
      }
    } else {
      rect(g, '#e6e3d8', 0, 0, 64, 64);
      for (let i = 0; i < 1500; i++)
        rect(g, pick(['#ffffff', '#cfcabb', '#b9b3a2', '#f2efe6', '#a8a290']), floor(r() * 64), floor(r() * 64), 1 + floor(r() * 4), 1 + floor(r() * 3));
    }
  });
  if (plan.stone)
    tile(T.stone, 128, (g) => {
      // Dry-laid courses with dark joints.
      const blocks = plan.stone.slice(0, 4);
      rect(g, plan.stone[4], 0, 0, 128, 128);
      for (let y = 0; y < 128; ) {
        const h = 10 + floor(r() * 10);
        for (let x = -floor(r() * 20); x < 128; ) {
          const w = 14 + floor(r() * 22);
          rect(g, pick(blocks), x + 1, y + 1, w - 2, h - 2);
          for (let i = 0; i < 14; i++) rect(g, pick(blocks), x + 1 + floor(r() * (w - 3)), y + 1 + floor(r() * (h - 3)), 2, 1);
          x += w;
        }
        y += h;
      }
    });
  if (plan.logs)
    tile(T.logs, 64, (g) => {
      // The sawn ends of a timber stack.
      rect(g, '#2e221a', 0, 0, 64, 64);
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 4; i++) {
          const cx = i * 16 + (row % 2 ? 16 : 8),
            cy = row * 16 + 8,
            rad = 6.5 + r() * 1.5;
          for (const x of [cx, cx - 64]) {
            span(g, '#a87a48', x, cy, rad, rad);
            span(g, '#d2a86c', x, cy, rad - 2, rad - 2);
            span(g, '#b98a54', x, cy, rad - 4, rad - 4);
            rect(g, '#8a6238', x, cy, 1, 1);
          }
        }
    });
}

function sceneryKit({ block, offset, post, piece, wall, barn, reg }) {
  const plan = sceneryPlans[reg.id] ?? {},
    pal = reg.pal,
    T = sceneTiles,
    white = 0xffffff,
    rr = streamFor(road.seed, 311),
    relief = reg.relief ?? 1,
    meadow = (s) => sin(s * 0.014) + sin(s * 0.041) > 0.55,
    hills = (x, z) => 8 + 6 * sin(x * 0.047) + 4 * cos(z * 0.056),
    lots = [],
    // Stretches that have a stone wall take no steel barrier.
    walled = new Set();
  let grid,
    keyOf,
    cell,
    farms = [],
    bridge;
  const hash = (i, j, k) => {
    let h = Math.imul(i * 374761393 + j * 668265263 + k * 362437 + road.seed, 1274126177);
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
  const cellAt = (x, z) => grid?.get(keyOf(Math.round(x / cell), Math.round(z / cell)));
  function groundAt(x, z) {
    const i = floor(x / cell),
      j = floor(z / cell),
      a = grid.get(keyOf(i, j))?.pos,
      b = grid.get(keyOf(i + 1, j))?.pos,
      c = grid.get(keyOf(i, j + 1))?.pos,
      d = grid.get(keyOf(i + 1, j + 1))?.pos;
    if (!a || !b || !c || !d) return null;
    const u = x / cell - i;
    return mix(mix(a[1], b[1], u), mix(c[1], d[1], u), z / cell - j);
  }
  const nearJump = (s) => road.features.some((f) => f.kind === 'jump' && s > f.s - 12 && s < f.s + 46),
    // Clear of the start, the finish, the bridge and the crowds.
    free = (p) => !p.bridge && !p.jump && p.s > 72 && p.s < road.length - 74 && !nearJump(p.s) && abs(p.s - bridge.s) > 38;

  // Lakes fill the hollows of the landscape, one candidate to each dip of
  // the hills. The surface sits 0.9 m under the road where the road is level
  // and follows it down where it is not, so water never reaches the gravel.
  const sites = new Map();
  function siteAt(x, z) {
    if (!plan.lake || !grid) return null;
    const k = Math.round((x * 0.047 - 1.5 * PI) / TAU),
      m = Math.round((z * 0.056 - PI) / TAU),
      key = k * 4096 + m;
    if (!sites.has(key)) {
      const v = cellAt((1.5 * PI + TAU * k) / 0.047, (PI + TAU * m) / 0.056);
      let base = null;
      if (v && hash(k, m, 7) < plan.lake && abs(v.p.s - bridge.s) > 110 && v.p.s > 130 && v.p.s < road.length - 130) {
        base = v.p.y;
        const i = Math.round(v.p.s / step);
        for (let j = -30; j <= 30; j += 5) if (abs(road.at(i + j).y - base) > 1) base = null;
      }
      sites.set(key, base);
    }
    return sites.get(key);
  }
  function waterAt(x, z, v) {
    const base = siteAt(x, z);
    return base == null || !v ? null : min(base, v.p.y) - 3.2 + 2.3 * clamp((5 - hills(x, z)) / 2.5, 0, 1);
  }
  const dry = (x, y, z) => {
    const w = waterAt(x, z, cellAt(x, z));
    return w == null || y > w + 0.25;
  };

  // Farmland is divided into parcels with wandering boundaries.
  function fieldAt(x, z, s) {
    const f = plan.field;
    if (!f?.kinds.length) return null;
    const i = floor((x + 13 * sin(z * 0.05)) / 38),
      j = floor((z + 11 * sin(x * 0.043)) / 46);
    if (hash(i, j, 3) > (meadow(s) ? f.open : f.wooded)) return null;
    return { ...f.kinds[floor(hash(i, j, 4) * f.kinds.length)], turn: hash(i, j, 5) < 0.5 };
  }

  function cross(x, y, z, w, h, tile, col, turn = 0) {
    const m = block(x, z);
    for (const a of [turn, turn + PI / 2]) {
      const dx = w * cos(a),
        dz = w * sin(a);
      m.quad([x - dx, y, z - dz], [x + dx, y, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], col, tile);
    }
  }
  function bushAt(x, y, z) {
    const k = sin(x * 0.07) + cos(z * 0.09) > 0.3 ? 1 : 0,
      spec = plan.bushes[k],
      h = mix(spec.h[0], spec.h[1], rr());
    cross(x, y - 0.2, z, h * spec.w * (0.4 + 0.2 * rr()), h, T.bush + k, pal.trees[floor(rr() * 4)], rr() * PI);
  }
  function rock(x, y, z, size, cols) {
    const m = block(x, z),
      sides = 5 + floor(rr() * 3),
      tall = size * (0.5 + rr() * 0.5),
      spin = rr() * TAU,
      reach = Array.from({ length: sides }, () => size * (0.7 + rr() * 0.5)),
      point = (k, h, f) => {
        const a = spin + (k * TAU) / sides;
        return [x + reach[k % sides] * f * cos(a), y + h, z + reach[k % sides] * f * sin(a)];
      },
      top = [x + (rr() - 0.5) * size * 0.4, y + tall, z + (rr() - 0.5) * size * 0.4];
    for (let i = 0; i < sides; i++) {
      const a = point(i, tall * 0.8, 0.72),
        b = point(i + 1, tall * 0.8, 0.72);
      m.quad(point(i, -0.5, 1), point(i + 1, -0.5, 1), b, a, cols[i % 2]);
      m.tri(a, b, top, cols[i % 3 ? 2 : 3]);
    }
  }
  // A ring of faces between two radii, and a cone above it.
  function drum(m, x, y, z, r0, r1, h, sides, paint) {
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides,
        b = ((i + 1) * TAU) / sides;
      m.quad([x + r0 * cos(a), y, z + r0 * sin(a)], [x + r0 * cos(b), y, z + r0 * sin(b)], [x + r1 * cos(b), y + h, z + r1 * sin(b)], [x + r1 * cos(a), y + h, z + r1 * sin(a)], ...paint(i));
    }
  }
  function cone(m, x, y, z, radius, h, sides, cols) {
    for (let i = 0; i < sides; i++) {
      const a = (i * TAU) / sides,
        b = ((i + 1) * TAU) / sides;
      m.tri([x + radius * cos(a), y, z + radius * sin(a)], [x + radius * cos(b), y, z + radius * sin(b)], [x, y + h, z], cols[i % cols.length]);
    }
  }
  function bale(x, y, z, col) {
    const m = block(x, z),
      t = rr() * PI,
      ax = cos(t) * 0.65,
      az = sin(t) * 0.65,
      point = (k, e) => {
        const f = (k * TAU) / 8;
        return [x + e * ax - az * cos(f), y + 0.6 + 0.65 * sin(f), z + e * az + ax * cos(f)];
      },
      dark = ((col >> 1) & 0x7f7f7f) + 0x403828;
    for (let k = 0; k < 8; k++) {
      m.quad(point(k, -1), point(k + 1, -1), point(k + 1, 1), point(k, 1), k % 2 ? col : dark);
      for (const e of [-1, 1]) m.tri(point(k, e), point(k + 1, e), [x + e * ax, y + 0.6, z + e * az], k % 2 ? dark : col);
    }
  }

  // Called for every forest tree. Returns true where the tree gives way to
  // water, a field or a building, or where another kind grows instead.
  function tree(x, y, z, h, color) {
    const v = cellAt(x, z);
    if (!v) return false;
    if (lots.some((l) => (l.x - x) ** 2 + (l.z - z) ** 2 < l.r * l.r)) return true;
    const w = waterAt(x, z, v);
    if (w != null && y + 1.6 < w + 1.4) return true;
    // A lone tree is left standing in one field in twelve.
    if (v.d2 > 144 && fieldAt(x, z, v.p.s) && hash(floor(x * 3), floor(z * 3), 9) > 0.08) return true;
    if (!plan.trees) return false;
    const n = sin(x * 0.019 + 1.3) + sin(z * 0.023 + 4.1) + 0.6 * sin((x + z) * 0.051),
      k = n > plan.trees[0].above ? 0 : n < -plan.trees[1].above ? 1 : -1;
    if (k < 0) return false;
    const spec = plan.trees[k],
      tall = h * spec.h * (0.85 + 0.3 * hash(floor(x * 5), floor(z * 5), 2));
    cross(x, y - 0.24, z, tall * spec.w, tall + 0.24, T.tree + k, color);
    return true;
  }

  // One cell of the open landscape: water, a field or plain ground, and
  // what lies scattered on it.
  function ground(v, right, other, far) {
    const m = block(v.x, v.z),
      corners = [v, right, other, far],
      cx = v.x + cell / 2,
      cz = v.z + cell / 2,
      d = Math.sqrt(v.d2),
      levels = corners.map((c) => waterAt(c.x, c.z, c));
    let shore = -Infinity;
    if (levels.every((w) => w != null) && corners.some((c, k) => c.pos[1] < levels[k])) {
      shore = max(...levels);
      m.quad(...corners.map((c, k) => [c.x, levels[k], c.z]), plan.ice ? 0xc4dcf0 : pal.water, plan.ice ? T.field : 0, 2, 2);
      if (corners.every((c, k) => c.pos[1] < levels[k] - 0.3)) return;
    }
    const river = abs(v.p.s - bridge.s) < 34,
      field = d > 12 && !river ? fieldAt(cx, cz, v.p.s) : null;
    if (!field) m.quad(v.pos, right.pos, other.pos, far.pos, pal.terrain, 2, 2, 2);
    else if (field.turn) {
      m.tri(v.pos, right.pos, other.pos, field.tint, T.field, [0, 0, 0, 2, 2, 2]);
      m.tri(v.pos, other.pos, far.pos, field.tint, T.field, [0, 0, 2, 2, 2, 0]);
    } else m.quad(v.pos, right.pos, other.pos, far.pos, field.tint, T.field, 2, 2);
    if (d < 10 || d > 125 || river || farms.some((f) => abs(f.x - cx) < 14 && abs(f.z - cz) < 14)) return;
    const spot = () => {
      const u = rr(),
        t = rr(),
        p = [v.x + u * cell, mix(mix(v.pos[1], right.pos[1], u), mix(far.pos[1], other.pos[1], u), t), v.z + t * cell];
      return p[1] > shore + 0.25 && !lots.some((l) => (l.x - p[0]) ** 2 + (l.z - p[2]) ** 2 < l.r * l.r * 0.5) ? p : null;
    };
    let p;
    if (field?.bales && rr() < 0.3 && (p = spot())) bale(...p, field.bales);
    if (plan.bushes && rr() < plan.bush * (field ? 0.12 : d < 60 ? 1 : 0.35) && (p = spot())) bushAt(...p);
    if (plan.rocks && rr() < plan.rocks.rate && (p = spot())) {
      const big = plan.rocks.big ?? 1;
      rock(p[0], p[1], p[2], (1.1 + rr() * 1.6) * big, plan.rocks.cols);
      for (let j = floor(rr() * 3); j > 0; j--) rock(p[0] + (rr() - 0.5) * 5, p[1] - 0.2, p[2] + (rr() - 0.5) * 5, 0.6 + rr() * big, plan.rocks.cols);
    }
    // Termite mounds.
    if (plan.mounds && rr() < plan.mounds && (p = spot())) cone(m, p[0], p[1] - 0.3, p[2], 0.5 + rr() * 0.5, 1.4 + rr() * 1.8, 5, [0xb5623a, 0x9a5230, 0xc87446]);
  }

  // Before the ground is laid: where the buildings will stand, so that the
  // forest leaves room for them.
  function survey(at) {
    ({ grid, id: keyOf, cell, farms, bridge } = at);
    function scout(kind, every, out, radius, ok) {
      let last = -Infinity;
      for (let i = 80; i < road.points.length - 80; i += 9) {
        const p = road.at(i);
        if (p.s - last < every || !free(p) || abs(p.s - bridge.s) < 110) continue;
        const side = rr() < 0.5 ? -1 : 1,
          [x, , z] = offset(p, side * (out[0] + rr() * (out[1] - out[0])));
        if (road.nearest(x, z).d < out[0] - 3 || !cellAt(x, z) || (ok && !ok(x, z))) continue;
        if (farms.some((f) => hypot(f.x - x, f.z - z) < 34) || lots.some((l) => hypot(l.x - x, l.z - z) < 60)) continue;
        if (siteAt(x, z) != null && hills(x, z) < 7) continue;
        lots.push({ kind, x, z, r: radius, yaw: p.yaw });
        last = p.s;
      }
    }
    if (plan.watchtower) scout('tower', plan.watchtower, [38, 90], 9, (x, z) => hills(x, z) > 9.5);
    if (plan.village) scout('village', plan.village.every, [36, 70], 21, plan.village.hill ? (x, z) => hills(x, z) > plan.village.hill : null);
    if (plan.huts) scout('huts', plan.huts, [30, 55], 16);
  }

  function church(x, y, z, o) {
    const m = block(x, z),
      paint = pal.barn,
      w = 3.2;
    barn(x, z, 7, 5, 12, y - 0.6);
    if (!o.tower) {
      // A chapel: a bellcote on the gable.
      m.box(x, y + 7.2, z - 5.6, 0.9, 1.8, 0.6, paint[1], paint[0]);
      return;
    }
    const tz = z - 7.7,
      top = y + o.tower;
    m.box(x, y + o.tower / 2 - 1, tz, w, o.tower + 2, w, paint[1], paint[0]);
    // Belfry openings and a clock.
    for (const s of [-1, 1]) {
      m.quad([x - 0.6, top - 2.4, tz + s * (w / 2 + 0.03)], [x + 0.6, top - 2.4, tz + s * (w / 2 + 0.03)], [x + 0.6, top - 0.7, tz + s * (w / 2 + 0.03)], [x - 0.6, top - 0.7, tz + s * (w / 2 + 0.03)], 0x2a2a34);
      m.quad([x + s * (w / 2 + 0.03), top - 2.4, tz - 0.6], [x + s * (w / 2 + 0.03), top - 2.4, tz + 0.6], [x + s * (w / 2 + 0.03), top - 0.7, tz + 0.6], [x + s * (w / 2 + 0.03), top - 0.7, tz - 0.6], 0x2a2a34);
    }
    const e = w / 2 + 0.25,
      eaves = [
        [x - e, top - 0.05, tz - e],
        [x + e, top - 0.05, tz - e],
        [x + e, top - 0.05, tz + e],
        [x - e, top - 0.05, tz + e],
      ];
    for (let i = 0; i < 4; i++) m.tri(eaves[i], eaves[(i + 1) % 4], [x, top + o.cap, tz], paint[i % 2 ? 5 : 6]);
  }
  function hut(x, y, z) {
    const m = block(x, z),
      door = floor(rr() * 8);
    drum(m, x, y - 1, z, 2.1, 2.1, 3, 8, (i) => [i === door ? 0x3a2418 : i % 2 ? 0xb5754a : 0xa2663e]);
    cone(m, x, y + 1.8, z, 2.9, 2.5, 8, [0xc9a868, 0xb08e50, 0xd6b878, 0x9a7a44]);
  }
  // A Genoese watchtower: a tapering drum under a jutting parapet.
  function watchtower(x, y, z) {
    const m = block(x, z);
    drum(m, x, y - 2.5, z, 3.5, 2.9, 12, 10, (i) => [i % 2 ? white : 0xe2d8cc, 17, 1, 3]);
    drum(m, x, y + 9.5, z, 3.4, 3.4, 1.5, 10, (i) => [i % 2 ? 0xc9bdb0 : 0xb0a498, 17, 1, 0.4]);
    cone(m, x, y + 10.4, z, 3.4, 0.01, 10, [0x8f857c]);
  }

  // After the ground: roadside undergrowth and furniture, herds, landmarks.
  function dress() {
    const all = road.points.length;
    for (const lot of lots) {
      const y = groundAt(lot.x, lot.z);
      if (y == null) continue;
      if (lot.kind === 'tower') watchtower(lot.x, y, lot.z);
      else if (lot.kind === 'village') {
        church(lot.x, y, lot.z, plan.village);
        const turn = rr() * TAU;
        for (let k = 0; k < 4; k++) {
          const a = turn + k * 1.5 + rr() * 0.4,
            hx = lot.x + cos(a) * (11 + rr() * 4),
            hz = lot.z + sin(a) * (13 + rr() * 4),
            base = groundAt(hx, hz);
          if (base != null && road.nearest(hx, hz).d > 26) barn(hx, hz, 6 + rr() * 3, 4 + rr() * 2.5, 6 + rr() * 3, base - 0.6);
        }
      } else
        for (let k = 0, n = 3 + floor(rr() * 3); k < n; k++) {
          const a = (k * TAU) / n + rr(),
            hx = lot.x + cos(a) * 7,
            hz = lot.z + sin(a) * 7,
            base = groundAt(hx, hz);
          if (base != null) hut(hx, base, hz);
        }
    }
    // Undergrowth on the bank, just past the treeline.
    if (plan.bushes)
      for (let i = 36; i < all - 34; i += 2) {
        const p = road.at(i);
        if (!free(p)) continue;
        for (const side of [-1, 1]) {
          const line = treeline(p, side),
            out = 0.5 + rr() * 1.4;
          if (rr() > plan.edge || roomOn(p, side) - line < 3.5) continue;
          const [x, y, z] = offset(p, side * (line + out), 0, rr() * 2);
          bushAt(x, y - 0.25 - (out / bankRun(p, side)) * 5.9, z);
        }
      }
    // Telephone poles down one side, the wires sagging between them.
    if (plan.poles != null) {
      let last = null;
      for (let i = 44; i < all - 44; i += 16) {
        const p = road.at(i),
          side = sin(p.s * 0.0017 + 2) > 0 ? 1 : -1,
          line = treeline(p, side) + 1.3;
        if (sin(p.s * 0.004 + 1) + sin(p.s * 0.0105) < plan.poles || !free(p) || roomOn(p, side) < line + 6 || farms.some((f) => f.side === side && abs(f.s - p.s) < 60)) {
          last = null;
          continue;
        }
        const [x, y, z] = offset(p, side * line),
          m = block(x, z),
          arm = [-0.75, 0.75].map((k) => offset(p, side * line + k, 6.15));
        m.box(x, y + 1.6, z, 0.2, 9.8, 0.2, 0x5a4636, 0x473729);
        m.quad(arm[0], arm[1], [arm[1][0], arm[1][1] + 0.14, arm[1][2]], [arm[0][0], arm[0][1] + 0.14, arm[0][2]], 0x473729);
        if (last?.side === side)
          arm.forEach((b, k) => {
            const a = last.arm[k],
              mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.5, (a[2] + b[2]) / 2];
            for (const [u, w] of [
              [a, mid],
              [mid, b],
            ])
              m.quad([u[0], u[1] + 0.2, u[2]], [w[0], w[1] + 0.2, w[2]], [w[0], w[1] + 0.29, w[2]], [u[0], u[1] + 0.29, u[2]], 0x24222a);
          });
        last = { side, arm };
      }
    }
    // Orange plough stakes on the snowbanks.
    if (plan.stakes)
      for (let i = 34; i < all - 34; i += 12) {
        const p = road.at(i);
        if (p.bridge) continue;
        for (const side of [-1, 1]) {
          const [x, y, z] = offset(p, side * (roadEdge(p) + 0.95)),
            m = block(x, z);
          m.box(x, y + 1.1, z, 0.06, 1.7, 0.06, 0xf26a1b, 0xc9500f);
          m.box(x, y + 1.7, z, 0.075, 0.16, 0.075, 0xf2f2ea);
        }
      }
    // Split-rail fences along the meadows. They break.
    if (plan.fence)
      for (let i = 36; i < all - 36; i += 2) {
        const p = road.at(i),
          side = sin(p.s * 0.003 + 0.5) > 0 ? 1 : -1,
          line = treeline(p, side),
          len = p.len + road.at(i + 1).len,
          [col, dark] = plan.fence;
        if (!meadow(p.s) || !free(p) || roomOn(p, side) < line + 1) continue;
        const rail = (h) => ({ c: [0, h, len / 2], h: [0.03, 0.05, len / 2], col });
        piece(p, side * (line - 0.4), {
          boxes: [{ c: [0, 0.5, 0], h: [0.06, 0.62, 0.06], col, side: dark }, rail(0.48), rail(0.9), ...(plan.snow ? [{ c: [0, 0.97, len / 2], h: [0.05, 0.03, len / 2], col: white }] : [])],
          mass: 20,
          strength: 70,
          reach: [0, 0, 0, len],
          radius: 0.06,
          lo: 0.3,
          hi: 1.12,
        });
      }
    // Solid runs: dry-stone walls, and steel barriers round the tight bends.
    const behindClear = (p, side, at) => {
      const n = road.nearest(...offset(p, side * (at + 0.4)).filter((_, k) => k !== 1));
      // Nothing but this stretch of road nearby: not another arm of a hairpin.
      return abs(n.s - p.s) < 15;
    };
    if (plan.walls)
      for (let i = 36; i < all - 36; i++) {
        const p = road.at(i),
          b = road.at(i + 1);
        if (!free(p) || !free(b)) continue;
        for (const side of [-1, 1]) {
          if (plan.walls.meadow ? !meadow(p.s) || sin(p.s * 0.011 + side * 2) < -0.2 : sin(p.s * 0.017 + side * 1.9) + 0.6 * sin(p.s * 0.049 + side) < 0.55) continue;
          const at = treeline(p, side) - plan.walls.inset,
            atB = treeline(b, side) - plan.walls.inset,
            a = offset(p, side * at, -0.3),
            c = offset(b, side * atB, -0.3);
          if (hypot(c[0] - a[0], c[2] - a[2]) < step * 0.75 || !behindClear(p, side, at)) continue;
          wall(i, side, at, 0.5);
          walled.add(i * 2 + (side > 0 ? 1 : 0));
          const h = plan.walls.tall + 0.07 * sin(p.s * 0.7),
            hb = plan.walls.tall + 0.07 * sin(b.s * 0.7),
            m = block(p.x, p.z),
            u = p.len / 3,
            far = side * (at + 0.5),
            farB = side * (atB + 0.5);
          m.quad(a, c, offset(b, side * atB, hb), offset(p, side * at, h), white, T.stone, u, 0.4, p.s / 3);
          m.quad(offset(p, side * at, h), offset(b, side * atB, hb), offset(b, farB, hb), offset(p, far, h), 0xe6ddd2, T.stone, u, 0.1, p.s / 3);
          m.quad(offset(p, far, h), offset(b, farB, hb), offset(b, farB, -0.6), offset(p, far, -0.6), 0xb9b0a6, T.stone, u, 0.4, p.s / 3);
        }
      }
    if (plan.armco)
      for (const n of road.notes) {
        if (n.kind !== 'turn' || min(n.severity, n.tightens || 6) > plan.armco) continue;
        const side = -n.dir;
        for (let i = Math.round((n.s - 14) / step); i < (n.end + 14) / step; i++) {
          const p = road.at(i),
            b = road.at(i + 1),
            at = roadEdge(p) + 1.55,
            atB = roadEdge(b) + 1.55;
          if (!free(p) || !free(b) || roomOn(p, side) < at + 3 || walled.has(i * 2 + (side > 0 ? 1 : 0)) || !behindClear(p, side, at)) continue;
          wall(i, side, at, 0.22);
          const m = block(p.x, p.z);
          for (const [lo, hi, col, out] of [
            [0.4, 0.74, 0xc9ced4, 0],
            [0.53, 0.61, 0x8f969e, -0.02],
          ])
            m.quad(offset(p, side * (at + out), lo), offset(b, side * (atB + out), lo), offset(b, side * (atB + out), hi), offset(p, side * (at + out), hi), col);
          m.quad(offset(p, side * at, 0.74), offset(b, side * atB, 0.74), offset(b, side * (atB + 0.1), 0.74), offset(p, side * (at + 0.1), 0.74), 0xe2e6ea);
          if (i % 2 === 0) {
            const [x, y, z] = offset(p, side * (at + 0.14));
            m.box(x, y + 0.3, z, 0.1, 0.84, 0.1, 0x6f747c);
          }
        }
      }
    // Kilometre stones on the right, capped in the colour of the road's class.
    if (plan.borne)
      for (let i = 110; i < all - 60; i += 125) {
        const p = road.at(i),
          at = treeline(p, 1) - 0.3;
        if (!free(p) || roomOn(p, 1) < at + 1) continue;
        const [x, y, z] = offset(p, at),
          m = block(x, z);
        m.box(x, y + 0.22, z, 0.34, 0.62, 0.26, plan.borne[0], 0xd6d2c2);
        m.box(x, y + 0.62, z, 0.35, 0.2, 0.27, plan.borne[1]);
        post(p, at, 0.22);
      }
    // Timber stacked at the forest edge, sawn ends to the road.
    if (plan.logs)
      for (let i = 70; i < all - 70; i += 30) {
        const p = road.at(i + floor(rr() * 12)),
          side = rr() < 0.5 ? -1 : 1,
          at = treeline(p, side) + 0.45,
          len = 5 + rr() * 4,
          tall = 1.3 + rr() * 0.6;
        if (rr() > 0.3 || meadow(p.s) || !free(p) || roomOn(p, side) < at + 7 || abs(p.curvature) > 0.012) continue;
        const m = block(p.x, p.z),
          at2 = at + 3.2,
          corner = (w, h, d) => offset(p, side * w, h, d);
        m.quad(corner(at, -1.2, 0), corner(at, -1.2, len), corner(at, tall, len), corner(at, tall, 0), white, T.logs, len / 1.6, (tall + 1.2) / 1.6);
        for (const d of [0, len]) m.quad(corner(at, -1.2, d), corner(at2, -1.2, d), corner(at2, tall, d), corner(at, tall, d), 0x6a4c30);
        m.quad(corner(at, tall, 0), corner(at, tall, len), corner(at2, tall, len), corner(at2, tall, 0), plan.snow ? 0xf4f8fc : 0x8a6842);
        for (let d = 0.5; d < len; d += 1) post(p, side * (at + 0.6), 0.6, d);
      }
    // Herds, in the open where there is forest.
    if (plan.fauna) {
      const size = plan.faunaSize,
        count = Math.round((plan.herds * road.length) / 1000);
      for (let n = 0, tries = 0; n < count && tries < count * 40; tries++) {
        const p = road.at(30 + floor(rr() * (all - 60))),
          side = rr() < 0.5 ? -1 : 1,
          [x, , z] = offset(p, side * (22 + rr() * plan.range)),
          v = cellAt(x, z);
        if (!v || v.d2 < 18 * 18 || abs(v.p.s - bridge.s) < 40 || farms.some((f) => hypot(f.x - x, f.z - z) < 14)) continue;
        if (!plan.roam && !meadow(v.p.s) && !fieldAt(x, z, v.p.s)) continue;
        const kind = floor(rr() * plan.fauna.length),
          herd = plan.herd[0] + floor(rr() * (plan.herd[1] - plan.herd[0] + 1));
        for (let k = 0; k < herd; k++) {
          const ax = x + (rr() - 0.5) * (5 + herd * 2.5),
            az = z + (rr() - 0.5) * (5 + herd * 2.5),
            y = groundAt(ax, az),
            turn = (rr() - 0.5) * 1.6,
            dx = ((-p.rz * cos(turn) - p.rx * sin(turn)) * size) / 2,
            dz = ((p.rx * cos(turn) - p.rz * sin(turn)) * size) / 2,
            flip = rr() < 0.5,
            u = (kind % 2) * 0.5 + 0.004,
            w = floor(kind / 2) * 0.5 + 0.004;
          if (y == null || !dry(ax, y, az) || lots.some((l) => hypot(l.x - ax, l.z - az) < l.r)) continue;
          block(ax, az).quad([ax - dx, y - 0.2, az - dz], [ax + dx, y - 0.2, az + dz], [ax + dx, y - 0.2 + size, az + dz], [ax - dx, y - 0.2 + size, az - dz], white, T.fauna, flip ? -0.492 : 0.492, 0.492, flip ? u + 0.492 : u, w);
        }
        n++;
      }
    }
  }
  return { tree, ground, survey, dress };
}
