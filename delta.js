'use strict';
// Hand-painted from the supplied Martini Delta photos. The two sides
// share body-space UVs, with lettering turned around on the driver's side.
function deltaPaint(tile) {
  const navy = '#0a1a39',
    blue = '#23aeef',
    red = '#f21636',
    black = '#11131e',
    white = '#fffef9',
    gold = '#ba975f';
  const base = (g, c = white) => rect(g, c, 0, 0, 256, 256);
  function oval(g, x, y, w, h, c) {
    g.fillStyle = c;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, TAU);
    g.fill();
  }
  function martini(g, x, y, w, h) {
    oval(g, x, y, w * 0.224, h * 0.5, gold);
    oval(g, x, y, w * 0.211, h * 0.475, red);
    rect(g, gold, x - w / 2, y - h * 0.253, w, h * 0.51);
    rect(g, navy, x - w * 0.49, y - h * 0.226, w * 0.98, h * 0.452);
    label(g, 'MARTINI', x - w * 0.457, y + h * 0.159, w * 0.914, h * 0.326, white);
  }
  function badge(g, x, y, w, h) {
    oval(g, x, y, w * 0.5, h * 0.5, navy);
    oval(g, x, y + 1, w * 0.357, h * 0.324, white);
    label(g, 'SPORTLINE', x - w * 0.26, y - h * 0.31, w * 0.52, h * 0.108, white);
    martini(g, x, y + 1, w * 0.67, h * 0.48);
    rect(g, navy, x - w * 0.2, y + h * 0.284, w * 0.27, h * 0.17);
  }
  function shield(g, x, y, w, h) {
    for (const [scale, c] of [
      [1, navy],
      [0.89, white],
      [0.78, navy],
    ]) {
      const a = w * 0.5 * scale,
        b = h * 0.5 * scale;
      poly(
        g,
        c,
        x - a,
        y - b * 0.68,
        x,
        y - b,
        x + a,
        y - b * 0.68,
        x + a * 0.69,
        y + b * 0.51,
        x,
        y + b,
        x - a * 0.69,
        y + b * 0.51,
      );
    }
    label(g, 'LANCIA', x - w * 0.3, y + h * 0.07, w * 0.6, h * 0.22, white);
  }
  // Each band follows the arch, climbing up the C pillar to the roof.
  const bands = [navy, blue, navy, blue, navy, red];
  function ribbonPath(g, centres, colors = bands) {
    for (let i = 0; i < colors.length; i++) {
      const points = [];
      for (const [x, y, w] of centres) points.push(x, y - i * w);
      for (const [x, y, w] of [...centres].reverse()) points.push(x, y - (i + 1) * w - 0.55);
      poly(g, colors[i], ...points);
    }
  }
  for (const s of [-1, 1]) {
    tile(s === 1 ? 33 : 34, 256, (g) => {
      base(g);
      // z=-1.9 to +2.08. Split the two sweeps at each wheel centre.
      poly(g, red, 0, 0, 256, 0, 256, 101, 215, 68, 198, 70, 166, 35, 102, 25, 53, 35, 29, 81, 0, 151);
      ribbonPath(
        g,
        [
          [0, 161, 10],
          [14, 136, 15],
          [28, 94, 15],
          [38, 76, 15],
          [45, 69, 12],
          [53, 57, 9],
          [66, 44, 6],
          [82, 38, 5],
          [104, 37, 5],
          [140, 42, 5],
          [165, 56, 6],
          [181, 70, 8],
          [196, 86, 10],
          [202, 86, 10],
          [219, 82, 7],
          [233, 88, 5],
          [256, 110, 5],
        ],
        bands.slice(0, 5),
      );
      poly(g, white, 0, 159, 9, 147, 19, 136, 28, 106, 38, 84, 38, 150, 0, 225);
      // Join the pillar at the belt line and curl behind the back wheel.
      for (const [i, col] of [navy, blue, navy, blue, navy, red].entries()) {
        const a = i * 3.35,
          b = a + 3.8;
        poly(g, col, 6 + a, 0, 6 + b, 0, -1 + b, 53, -3 + b * 0.75, 146, -3 + a * 0.75, 146, -1 + a, 53);
      }
      for (const x of [36, 107, 169]) rect(g, '#78747a', x, 3, 1, 228);
      for (const x of [39, 110]) {
        rect(g, black, x, 14, 12, 16);
        rect(g, '#bfc1c4', x + 1, 16, 6, 11);
      }
      const text = (title, x, y, w, h, c = black) => {
        g.save();
        if (s < 0) {
          g.translate(2 * x + w, 0);
          g.scale(-1, 1);
        }
        label(g, title, x, y, w, h, c);
        g.restore();
      };
      g.save();
      if (s < 0) {
        g.translate(181, 0);
        g.scale(-1, 1);
      }
      martini(g, 90.5, 91, 51, 96);
      g.restore();
      rect(g, '#d7d9de', 36, 142, 133, 4);
      rect(g, '#faf9f2', 36, 146, 133, 3);
      for (const [i, title] of [
        'ERG',
        'CECOMP',
        'sparco',
        'SELÈNIA',
        'brembo',
        'TRW',
        'CHAMPION',
      ].entries()) {
        const y = 77 + i * 19;
        rect(g, black, 148, y - 15, 15, 17);
        if (i) rect(g, white, 148.5, y - 14, 14, 15);
        text(title, 149, y, 13, 13, i ? black : white);
      }
      text('BILSTEIN', 172, 99, 13, 12);
      text('SKF', 173, 116, 11, 14);
      text('MICHELIN', 226, 130, 25, 17);
      for (const [i, t] of ['MAGNETI', 'MARELLI', 'WEBER', 'SELÈNIA'].entries())
        text(t, 235, 166 + 18 * i, 17, 14);
      text('MARTINI RACING', 198, 52, 32, 12, white);
      oval(g, 177, 49, 1.15, 5, '#ff912a');
      rect(g, '#c7c9d0', 0, 226, 256, 3);
    });
  }
  function glass(g) {
    const t = g.createLinearGradient(0, 0, 0, 256);
    t.addColorStop(0, '#1b2435');
    t.addColorStop(0.55, '#495f79');
    t.addColorStop(1, '#141827');
    base(g, t);
    for (const i of [0, 1]) {
      g.save();
      if (i) {
        g.translate(256, 0);
        g.scale(-1, 1);
      }
      poly(g, '#607888', 36, 0, 45, 0, 214, 256, 205, 256);
      rect(g, '#161c29', 43, 117, 54, 143);
      rect(g, '#912534', 52, 187, 6, 73);
      rect(g, '#912534', 82, 187, 6, 73);
      g.restore();
    }
    poly(g, '#a2bbcc26', 0, 0, 141, 0, 45, 256, 0, 256);
    for (const x of [0, 249]) rect(g, black, x, 0, 7, 256);
    for (const y of [0, 244]) rect(g, black, 0, y, 256, 12);
  }
  tile(35, 256, (g) => {
    glass(g);
    for (let y = 31; y < 250; y += 19) rect(g, '#8997a444', 0, y, 256, 1);
    for (const x of [0, 243]) {
      rect(g, white, x, 0, 13, 256);
      rect(g, black, x === 0 ? 13 : 238, 0, 5, 256);
    }
    rect(g, '#171c2d', 99, 192, 58, 50);
  });
  tile(36, 256, (g) => {
    glass(g);
    rect(g, navy, 0, 0, 256, 54);
    label(g, 'MARTINI RACING', 16, 44, 224, 36, white, true);
    for (let i = 0; i < 2; i++)
      poly(g, black, 26 + i * 107, 256, 89 + i * 107, 211, 97 + i * 107, 211, 47 + i * 107, 256);
    for (const x of [0, 250]) rect(g, white, x, 0, 6, 256);
  });
  for (const lit of [false, true])
    tile(lit ? 38 : 37, 256, (g) => {
      base(g, '#efeee9');
      for (let i = 0; i < 2; i++) {
        g.save();
        if (i) {
          g.translate(256, 0);
          g.scale(-1, 1);
        }
        poly(g, black, 0, 0, 21, 0, 32, 155, 32, 256, 0, 256);
        poly(g, '#801023', 0, 5, 20, 5, 23, 65, 0, 65);
        poly(g, '#eb6315', 0, 73, 23, 73, 29, 150, 0, 150);
        rect(g, lit ? '#ff3e24' : '#b11628', 0, 158, 30, 90);
        if (lit) rect(g, '#ffeb71', 3, 173, 23, 55);
        for (let y = 8; y < 249; y += 13) rect(g, '#360d1644', 0, y, 19 + y * 0.04, 3);
        g.restore();
      }
      rect(g, black, 68, 8, 120, 158);
      for (const x of [71, 177]) rect(g, '#a69b83', x, 17, 8, 139);
      for (const x of [49, 207]) badge(g, x, 85, 29, 123);
      rect(g, black, 115, 183, 26, 54);
      rect(g, '#797579', 118, 192, 19, 10);
      rect(g, navy, 190, 195, 31, 42);
      label(g, 'integrale', 192, 226, 27, 23, '#ffc347', true);
      label(g, 'TECHNO', 35, 201, 22, 18, black);
      rect(g, black, 0, 250, 256, 6);
    });
  tile(39, 256, (g) => {
    base(g);
    for (let j = 0; j < 2; j++) {
      g.save();
      if (j) {
        g.translate(256, 0);
        g.scale(-1, 1);
      }
      for (const [i, c] of [navy, blue, navy, blue, navy, red].entries()) {
        const x = 89 - i * 10;
        poly(g, c, 0, 0, x, 0, x * 0.63, 78, 27 - i * 4, 248, 0, 248);
      }
      for (let i = 0; i < 5; i++) rect(g, '#727a82', 73, 11 + i * 5, 54, 2);
      g.restore();
    }
    for (const x of [25, 172]) label(g, 'MICHELIN', x, 254, 59, 12, black);
    shield(g, 128, 70, 52, 58);
    for (let i = 0; i < 5; i++) rect(g, '#929ba4', 59, 157 + i * 6, 138, 2);
    badge(g, 128, 174, 86, 105);
  });
  tile(40, 256, (g) => {
    base(g, black);
    for (let i = 0; i < 29; i++) rect(g, '#333339', 66 + i * 4.4, 8, 1.4, 240);
    for (const x of [64, 126, 189]) rect(g, '#c9cace', x, 0, 3, 256);
    for (const y of [0, 243]) rect(g, '#c9cace', 64, y, 128, 13);
    shield(g, 128, 60, 14, 89);
    for (const x of [16, 48, 208, 240]) {
      for (const [r, c] of [
        [15.8, '#525156'],
        [14.9, black],
        [13.2, '#b57711'],
        [11, '#ffcc2b'],
        [7, '#ffe86c'],
      ]) {
        oval(g, x, 128, r, r * 7.75, c);
      }
      rect(g, '#fff6b8', x - 6, 64, 5, 41);
    }
  });
  tile(41, 256, (g) => {
    base(g);
    for (const x of [6, 224]) {
      rect(g, black, x, 41, 26, 61);
      rect(g, '#fa7617', x + 2, 46, 22, 51);
      label(g, 'CARELLO', x - 2, 126, 31, 18, black);
    }
    for (let i = 0; i < 6; i++) rect(g, '#20222a', 40 + i * 30, 40, 25, 74);
    rect(g, '#23242b', 26, 149, 204, 78);
    for (let j = 0; j < 9; j++) rect(g, '#e1e2e4', 45 + j * 21, 146, 2.5, 85);
    for (let j = 0; j < 3; j++) rect(g, '#e1e2e4', 44, 165 + j * 20, 172, 6);
    label(g, 'TO 23312P', 96, 31, 64, 25, black);
    label(g, 'Fiat Lubrificanti', 72, 254, 112, 21, black, true);
  });
  tile(42, 256, (g) => {
    base(g);
    shield(g, 128, 98, 51, 45);
    badge(g, 128, 186, 75, 63);
    for (const [i, c] of [navy, blue, navy, red, navy, blue, navy].entries())
      rect(g, c, 0, 216 + i * 6, 256, 7);
  });
  tile(43, 128, (g) => {
    const dot = (r, c) => oval(g, 64, 64, r, r, c);
    for (const [r, c] of [
      [66, black],
      [60, '#2c2d34'],
      [51, black],
      [46, '#a9a9ad'],
      [44, white],
      [40, '#303038'],
      [30, '#eeeae0'],
    ])
      dot(r, c);
    for (let i = 0; i < 24; i++) {
      g.save();
      g.translate(64, 64);
      g.rotate((i * PI) / 12);
      poly(g, white, -2, 28, 2, 28, 2, 42, -2, 42);
      g.restore();
    }
    dot(17, '#dad8cd');
    dot(7, white);
    dot(4, '#757773');
    for (let i = 0; i < 5; i++)
      oval(g, 64 + 12 * cos((i * TAU) / 5), 64 + 12 * sin((i * TAU) / 5), 2, 2, black);
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(64, 64);
      g.rotate((i * PI) / 2);
      label(g, i % 2 ? 'O.Z.' : 'Racing', -12, -19, 24, 7, red, true);
      g.restore();
    }
  });
  tile(44, 256, (g) => {
    base(g);
    label(g, 'MARTINI RACING', 8, 206, 240, 164, black);
  });
  tile(45, 256, (g) => {
    base(g, '#243047');
    poly(g, '#44566c', 0, 0, 256, 0, 256, 36, 0, 175);
    poly(g, '#132030', 0, 219, 256, 132, 256, 256, 0, 256);
    poly(g, '#a8c1cb55', 0, 136, 256, 95, 256, 107, 0, 148);
  });
  tile(46, 256, (g) => {
    base(g, '#e8e8e5');
    for (const x of [35, 173]) label(g, 'MICHELIN', x, 143, 50, 53, black);
    rect(g, '#c3c4c6', 0, 213, 256, 43);
  });
  tile(59, 256, (g) => {
    base(g);
    for (const x of [64, 192]) martini(g, x, 123, 62, 220);
    shield(g, 128, 119, 13, 103);
    for (const x of [10, 239]) rect(g, '#75787f', x, 101, 7, 31);
    rect(g, '#b9bac1', 0, 238, 256, 18);
  });
  tile(60, 256, (g) => {
    base(g, red);
    for (const [i, c] of bands.entries()) rect(g, i === 5 ? red : c, 0, i * 35, 256, 36);
    oval(g, 138, 91, 25, 40, '#99aabb');
    oval(g, 138, 91, 17, 31, '#dee2ea');
    rect(g, black, 121, 86, 34, 8);
  });
}
function delta(render) {
  const m = new Mesh(),
    lamp = new Mesh();
  const white = 0xfffef9,
    grey = 0xb3b6c1,
    dark = 0x141522;
  // Each cross section gives half width, height, station (+Z forward).
  const row = (x, y, z) => [
    [-x, y, z],
    [x, y, z],
  ];
  const strip = (a, b, c, t = 0, front = false, mesh = m) => {
    const i = +front;
    mesh.quad(a[i], a[1 - i], b[1 - i], b[i], c, t);
  };
  const sill = row(0.79, 0.19, -1.879),
    lower = row(0.85, 0.285, -1.965),
    cap = row(0.855, 0.495, -1.958),
    rear = row(0.82, 0.52, -1.897),
    tail = row(0.81, 0.825, -1.896),
    belt = row(0.807, 0.949, -1.8),
    wing = row(0.662, 1.389, -1.165),
    roof = row(0.658, 1.415, -1.123),
    header = row(0.672, 1.406, 0.24),
    screen = row(0.797, 0.912, 0.78),
    nose = row(0.844, 0.799, 1.966),
    grille = row(0.844, 0.582, 1.986),
    rim = row(0.857, 0.56, 2.067),
    apron = row(0.816, 0.185, 1.985);
  strip(sill, lower, grey);
  strip(lower, cap, white, 46);
  strip(cap, rear, white);
  strip(rear, tail, white, 37);
  strip(rear, tail, white, 38, false, lamp);
  strip(tail, belt, white, 59);
  strip(belt, wing, white, 35);
  strip(wing, roof, white);
  strip(roof, header, white, 42, true);
  strip(screen, header, white, 36, true);
  strip(nose, screen, white, 39, true);
  strip(grille, nose, white, 40, true);
  strip(rim, grille, white, 0, true);
  strip(apron, rim, white, 41, true);
  m.box(0, 0.176, 1.944, 1.59, 0.04, 0.14, grey, dark, white);
  m.box(0, 0.174, 0, 1.52, 0.093, 3.737, dark);
  m.box(0, 0.368, 0.01, 1.265, 0.39, 3.696, dark);
  m.box(0, 0.237, -1.937, 0.137, 0.049, 0.043, dark);
  m.box(0, 0.231, -1.962, 0.083, 0.012, 0.013, 0xffcb29);
  for (const s of [-1, 1]) {
    const i = +(s > 0);
    const point = (z, y, w = 0.826) => [w * s, y, z];
    // UVs in body space keep the livery registered across the wheel wells.
    function side(a, b, c, d, shade) {
      const uv = ([, y, z]) => [(z + 1.9) / 3.98, (0.955 - y) / 0.805];
      const tex = s > 0 ? 33 : 34;
      m.tri(a, b, c, shade, tex, [...uv(a), ...uv(b), ...uv(c)]);
      if (c !== d) m.tri(a, c, d, shade, tex, [...uv(a), ...uv(c), ...uv(d)]);
    }
    const waist = (z) => point(z, 0.949 - (0.037 * (z + 1.8)) / 2.58 - max(0, z - 0.78) * 0.081);
    const surface = s > 0 ? 0xeeedef : 0xe1e0e2;
    for (const axle of [-1, 1]) {
      const z = 1.24 * axle;
      const arc = [
        [-0.366, 0.187],
        [-0.356, 0.414],
        [-0.299, 0.533],
        [-0.224, 0.609],
        [-0.122, 0.664],
        [0, 0.684],
        [0.122, 0.664],
        [0.224, 0.609],
        [0.299, 0.533],
        [0.356, 0.414],
        [0.366, 0.187],
      ];
      const shoulder = [
        [-0.5, 0.187],
        [-0.5, 0.52],
        [-0.455, 0.68],
        [-0.35, 0.715],
        [-0.183, 0.741],
        [0, 0.747],
        [0.183, 0.742],
        [0.35, 0.717],
        [0.455, 0.68],
        [0.5, 0.52],
        [0.5, 0.187],
      ];
      for (let j = 1; j < arc.length; j++) {
        const a = (u, k, w) => point(z + u[k][0], u[k][1], w);
        const p = a(arc, j - 1, 0.927),
          q = a(arc, j, 0.927),
          b = a(shoulder, j - 1, 0.826),
          c = a(shoulder, j, 0.826);
        m.quad(p, q, a(arc, j, 0.629), a(arc, j - 1, 0.629), dark);
        side(
          p,
          q,
          c,
          b,
          [0, 0xd1d2d7, 0xdcdde1, 0xd1d2de, 0xf3f3ff, white, white, white, 0xe7e7ea, 0xd3d4d7, 0xc8cad1][j],
        );
        if (j >= 2 && j <= 9) side(b, c, waist(c[2]), waist(b[2]), surface);
      }
    }
    side(point(-0.74, 0.187), point(0.74, 0.187), point(0.74, 0.52), point(-0.74, 0.52), surface);
    side(point(-0.74, 0.52), point(0.74, 0.52), waist(0.74), waist(-0.74), surface);
    side(point(1.74, 0.187), apron[i], rim[i], point(1.74, 0.52), surface);
    side(point(1.74, 0.52), rim[i], nose[i], waist(1.74), surface);
    m.tri(rim[i], grille[i], nose[i], grey);
    side(waist(1.74), nose[i], screen[i], waist(0.78), white);
    m.quad(sill[i], point(-1.74, 0.187), point(-1.74, 0.52), lower[i], 0xd0d0d5);
    m.tri(lower[i], cap[i], point(-1.74, 0.52), 0xeeeeec);
    m.tri(cap[i], point(-1.74, 0.52), rear[i], white);
    side(rear[i], point(-1.74, 0.52), waist(-1.74), tail[i], surface);
    side(tail[i], waist(-1.74), belt[i], belt[i], surface);

    m.box(s * 0.833, 0.201, 0, 0.082, 0.08, 1.535, grey, 0xe5e5e9, white);
    // More rake at the hatch than at the windscreen. The broad coloured
    // pillar runs from the outer corner of the rear light to the roof.
    const bottom = point(-1.425, 0.944),
      top = point(-0.965, 1.388, 0.695);
    m.quad(bottom, top, wing[i], belt[i], white, 60);

    m.quad(bottom, waist(0.78), header[i], top, white);
    m.tri(wing[i], roof[i], top, white);
    m.tri(top, roof[i], header[i], white);
    m.tri(waist(0.78), screen[i], header[i], white);
    const windowPt = (z, y, out = 0) => point(z, y, 0.827 - (y - 0.92) * 0.305 + out);
    for (const [a, b, c, d] of [
      [-1.397, -0.95, -0.91, -0.975],
      [-0.94, -0.278, -0.277, -0.908],
      [-0.248, 0.708, 0.222, -0.248],
    ]) {
      const pane = (k, r, col, tex) =>
        m.quad(
          windowPt(a + k, 0.944 + k, r),
          windowPt(b - k, 0.932 + k, r),
          windowPt(c - k, 1.391 - k, r),
          windowPt(d + k, 1.391 - k, r),
          col,
          tex,
        );
      pane(0, 0.019, dark, 0);
      pane(0.019, 0.028, white, 45);
    }
    m.box(s * 0.675, 1.408, -0.444, 0.027, 0.023, 1.335, grey, dark, grey);
    m.box(s * 0.86, 0.979, 0.612, 0.192, 0.055, 0.113, dark);
    m.quad(
      point(0.496, 0.962, 0.965),
      point(0.716, 0.957, 0.965),
      point(0.519, 1.115, 0.965),
      point(0.496, 1.113, 0.965),
      white,
    );
    m.box(s * 0.918, 1.018, 0.623, 0.118, 0.114, 0.098, 0x232433, 0x343646, white);
    m.box(s * 0.619, 1.415, -1.255, 0.033, 0.1, 0.152, dark, grey, white);
    // Rolled red flaps under the rear valance.
    m.box(s * 0.721, 0.206, -1.883, 0.345, 0.148, 0.029, 0xb01926);
    for (let k = 0; k < 8; k++) {
      const flap = (x, n) => point(-1.96 + 0.037 * cos((n * PI) / 4), 0.178 + 0.037 * sin((n * PI) / 4), x);
      m.quad(
        flap(0.542, k),
        flap(0.91, k),
        flap(0.91, k + 1),
        flap(0.542, k + 1),
        k < 4 ? 0xf02b2e : 0x9f1323,
      );
    }
  }
  const tip = row(0.637, 1.536, -1.34),
    lip = row(0.628, 1.414, -1.306),
    root = row(0.634, 1.532, -1.296);
  strip(lip, tip, white, 44);
  strip(tip, root, white);
  strip(lip, root, white, 44, true);
  for (const i of [0, 1]) m.tri(root[i], tip[i], lip[i], grey);
  for (let i = 0; i < 10; i++) {
    const p = (j, r, z) => [0.428 + r * cos((j * TAU) / 10), 0.154 + r * sin((j * TAU) / 10), z];
    m.quad(
      p(i, 0.063, -1.82),
      p(i + 1, 0.063, -1.82),
      p(i + 1, 0.063, -2.047),
      p(i, 0.063, -2.047),
      i < 5 ? grey : 0x555867,
    );
    m.tri(p(0, 0, -2.048), p(i, 0.061, -2.048), p(i + 1, 0.061, -2.048), dark);
  }
  return assembleCar(render, m, lamp, 43);
}
