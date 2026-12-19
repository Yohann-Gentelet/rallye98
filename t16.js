'use strict';
// Peugeot 205 Turbo 16 Evolution 2. Short and wide, engine behind the seats:
// box arches, an intake behind each door, a vented tail and a roof-edge wing.
const t16Tiles = shellTiles(94);
function t16Paint(tile) {
  const kit = paintKit(tile, t16Tiles),
    white = '#fffdf3',
    bands = ['#1c2f8c', '#3fa0e6', '#ffd21f', '#e2202c'],
    black = '#10121c';
  kit.sides(({ g, P, T, glass, X, Y, sx, sy }) => {
    kit.wash(g, ['#ffffff', '#f4f5f8', '#e2e5ec', '#c9cdd8']);
    // Four works stripes run the length of the flank and kick up at the tail.
    bands.forEach((col, i) => {
      const y = 0.66 - i * 0.045;
      P(col, 2.2, y, -1.1, y, -1.5, y + 0.2, -2.2, y + 0.2, -2.2, y + 0.155, -1.5, y + 0.155, -1.1, y - 0.045, 2.2, y - 0.045);
    });
    T('PEUGEOT', -0.3, 0.73, 0.9, 0.13, bands[0]);
    T('TALBOT SPORT', 0.86, 0.36, 0.6, 0.05, bands[0]);
    T('2', 0.2, 0.26, 0.17, 0.2, black);
    T('MICHELIN', -1.86, 0.4, 0.4, 0.05, bands[0]);
    // Intake for the engine, cut into the flank behind the door.
    P(black, -0.5, 0.94, -0.92, 0.94, -0.86, 0.72, -0.5, 0.72);
    for (let i = 0; i < 4; i++) P('#3a3c46', -0.52, 0.91 - i * 0.05, -0.86, 0.91 - i * 0.05, -0.86, 0.9 - i * 0.05, -0.52, 0.9 - i * 0.05);
    for (const z of [0.72, -0.42]) P('#9a9ea8', z, 0.95, z + 0.012, 0.95, z + 0.012, 0.25, z, 0.25);
    P('#3a3c46', -0.36, 0.9, -0.24, 0.9, -0.24, 0.87, -0.36, 0.87);
    P('#22242e', -2.2, 0.25, 2.2, 0.25, 2.2, 0.1, -2.2, 0.1);
    glass(-1.1, 0.99, -1.06, 1.29, -0.42, 1.29, -0.42, 0.975);
    glass(-0.33, 0.975, -0.33, 1.29, 0.02, 1.295, 0.66, 0.955);
    T('A. VIRTA', -0.3, 1.0, 0.3, 0.04, white);
    P('#d0121e', -2.2, 0.9, -1.8, 0.92, -1.8, 0.8, -2.2, 0.78);
    P('#e4edf5', 2.2, 0.68, 1.78, 0.71, 1.78, 0.6, 2.2, 0.57);
    g.strokeStyle = '#a9adb8';
    g.lineWidth = 4;
    for (const zc of [-1.27, 1.27]) {
      g.beginPath();
      g.ellipse(X(zc), Y(0.326), 0.44 * sx, 0.44 * sy, 0, PI, TAU);
      g.stroke();
    }
  });
  kit.tops(({ g, P, X, Y, screen, sx }) => {
    kit.wash(g, ['#dfe2ea', '#ffffff', '#dfe2ea'], true);
    bands.forEach((col, i) => P(col, -0.5 + i * 0.09, 2.2, -0.41 + i * 0.09, 2.2, -0.41 + i * 0.09, 0.8, -0.5 + i * 0.09, 0.8));
    kit.turned(g, 'PEUGEOT', X(0.34), Y(1.5), 0.66 * sx, 14, bands[0]);
    for (const s of [-1, 1]) P(black, s * 0.3, 1.2, s * 0.62, 1.2, s * 0.62, 0.98, s * 0.3, 0.98);
    screen(0.54, 0.09, 0.7, 0.75);
    P(bands[0], -0.54, 0.09, 0.54, 0.09, 0.58, 0.26, -0.58, 0.26);
    kit.turned(g, 'PEUGEOT', X(0), Y(0.175), 96, 12, white);
    bands.forEach((col, i) => P(col, -0.5 + i * 0.09, 0.02, -0.41 + i * 0.09, 0.02, -0.41 + i * 0.09, -1.1, -0.5 + i * 0.09, -1.1));
    P('#c4c8d2', 0.02, -0.1, 0.4, -0.1, 0.4, -0.5, 0.02, -0.5);
    label(g, '2', X(0.14), Y(-0.9), 26, 26, black, true);
    // Hatch glass over the engine, with cooling slats.
    screen(0.54, -1.18, 0.66, -1.72);
    for (let i = 0; i < 4; i++) P('#3a3c46', -0.5, -1.3 - i * 0.1, 0.5, -1.3 - i * 0.1, 0.5, -1.33 - i * 0.1, -0.5, -1.33 - i * 0.1);
  });
  kit.face(t16Tiles.front, 0.8, 0.7, ({ g, X, Y, P }) => {
    kit.wash(g, ['#ffffff', '#eef0f4', '#cdd1dc']);
    P(black, -0.74, 0.67, 0.74, 0.67, 0.74, 0.54, -0.74, 0.54);
    for (let y = 0.57; y < 0.66; y += 0.03) P('#3a3c46', -0.3, y, 0.3, y, 0.3, y - 0.008, -0.3, y - 0.008);
    for (const s of [-1, 1]) {
      // Twin rectangular lamps a side, and a driving lamp in the bumper.
      for (const x of [0.36, 0.57]) P('#fffbe6', s * x, 0.655, s * (x + 0.16), 0.655, s * (x + 0.16), 0.555, s * x, 0.555);
      P('#ff9a1c', s * 0.75, 0.66, s * 0.82, 0.655, s * 0.82, 0.56, s * 0.75, 0.56);
      g.fillStyle = '#20242f';
      g.beginPath();
      g.ellipse(X(s * 0.5), Y(0.4), 19, 24, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#ffe98a';
      g.beginPath();
      g.ellipse(X(s * 0.5), Y(0.4), 15, 19, 0, 0, TAU);
      g.fill();
    }
    bands.forEach((col, i) => P(col, -0.92, 0.52 - i * 0.02, 0.92, 0.52 - i * 0.02, 0.92, 0.5 - i * 0.02, -0.92, 0.5 - i * 0.02));
    P(black, -0.3, 0.42, 0.3, 0.42, 0.28, 0.3, -0.28, 0.3);
    P('#f0f0e6', -0.16, 0.415, 0.16, 0.415, 0.16, 0.36, -0.16, 0.36);
    P(black, -0.92, 0.29, 0.92, 0.29, 0.92, 0.1, -0.92, 0.1);
  });
  for (const lit of [false, true])
    kit.face(lit ? t16Tiles.lit : t16Tiles.rear, 1.05, 0.9, ({ g, X, Y, P }) => {
      kit.wash(g, ['#ffffff', '#eef0f4', '#cdd1dc']);
      // Open mesh over the gearbox, between small lamp clusters.
      P(black, -0.56, 0.9, 0.56, 0.9, 0.56, 0.42, -0.56, 0.42);
      for (let y = 0.46; y < 0.9; y += 0.045) P('#34363f', -0.54, y, 0.54, y, 0.54, y - 0.012, -0.54, y - 0.012);
      for (let x = -0.5; x < 0.51; x += 0.1) P('#34363f', x, 0.89, x + 0.014, 0.89, x + 0.014, 0.43, x, 0.43);
      for (const s of [-1, 1]) {
        P('#3a0a12', s * 0.58, 0.9, s * 0.8, 0.9, s * 0.8, 0.76, s * 0.58, 0.76);
        P(lit ? '#ff4a2c' : '#d0121e', s * 0.6, 0.89, s * 0.79, 0.89, s * 0.79, 0.81, s * 0.6, 0.81);
        P('#ff9a1c', s * 0.6, 0.805, s * 0.79, 0.805, s * 0.79, 0.77, s * 0.6, 0.77);
      }
      P('#f0f0e6', -0.24, 0.56, 0.24, 0.56, 0.24, 0.46, -0.24, 0.46);
      label(g, '205 T16', X(-0.2), Y(0.475), X(0.2) - X(-0.2), 17, black, true);
      bands.forEach((col, i) => P(col, -0.92, 0.4 - i * 0.02, 0.92, 0.4 - i * 0.02, 0.92, 0.38 - i * 0.02, -0.92, 0.38 - i * 0.02));
      P(black, -0.92, 0.31, 0.92, 0.31, 0.92, 0.1, -0.92, 0.1);
    });
  kit.wheel('#f2f2f5', '#e2e2e8', '#fafafc', 12, 4);
}
function t16(render) {
  const body = 0xf4f5f8,
    { m, lamp, exhaust, dim } = shell({
      table: [
        [-1.91, 0.8, 0.27, 0.62, 0.79, 0.93, 0.7, 1.0, 1.01, -0.03],
        [-1.8, 0.86, 0.22, 0.76, 0.845, 0.95, 0.72, 1.06, 1.07, 0],
        [-1.67, 0.875, 0.19, 0.76, 0.86, 0.955, 0.72, 1.1, 1.11, 0],
        [-1.15, 0.875, 0.19, 0.76, 0.86, 0.95, 0.6, 1.33, 1.355, 0],
        [0.05, 0.875, 0.19, 0.76, 0.86, 0.94, 0.6, 1.33, 1.355, 0],
        [0.78, 0.875, 0.19, 0.76, 0.855, 0.925, 0.74, 0.95, 0.97, 0],
        [1.67, 0.865, 0.19, 0.76, 0.83, 0.8, 0.72, 0.82, 0.835, 0],
        [1.82, 0.83, 0.22, 0.58, 0.79, 0.72, 0.68, 0.74, 0.755, 0],
        [1.91, 0.76, 0.27, 0.5, 0.72, 0.66, 0.62, 0.68, 0.69, 0.04],
      ],
      axle: 1.27,
      tiles: t16Tiles,
      flare: body,
      lip: 0.07,
      flaps: 0x1c2f8c,
    });
  for (const s of [-1, 1]) {
    m.box(s * 0.94, 0.99, 0.6, 0.17, 0.09, 0.075, body, 0x10111a, 0xffffff);
    // Side plates carry the wing off the back of the roof.
    m.quad([s * 0.7, 1.12, -1.6], [s * 0.7, 1.3, -1.2], [s * 0.7, 1.5, -1.36], [s * 0.7, 1.46, -1.78], dim(body, s < 0 ? 0.92 : 0.74));
    m.quad([s * 0.67, 1.12, -1.6], [s * 0.67, 1.3, -1.2], [s * 0.67, 1.5, -1.36], [s * 0.67, 1.46, -1.78], dim(body, 0.62));
  }
  m.quad([-0.7, 1.5, -1.36], [0.7, 1.5, -1.36], [0.7, 1.46, -1.78], [-0.7, 1.46, -1.78], 0xffffff);
  m.quad([-0.7, 1.47, -1.36], [0.7, 1.47, -1.36], [0.7, 1.43, -1.78], [-0.7, 1.43, -1.78], dim(body, 0.55));
  m.quad([-0.7, 1.43, -1.78], [0.7, 1.43, -1.78], [0.7, 1.46, -1.78], [-0.7, 1.46, -1.78], 0x1c2f8c);
  // Chin spoiler and roof intake.
  m.box(0, 0.24, 1.97, 1.5, 0.05, 0.16, 0x10111a);
  m.box(0, 1.385, -0.3, 0.36, 0.06, 0.4, 0x10111a, dim(body, 0.8), 0xffffff);
  m.box(-0.3, 1.52, -0.7, 0.018, 0.34, 0.018, 0x20222c);
  exhaust(0, 0.3, -1.75, -2.0);
  return assembleCar(render, m, lamp, t16Tiles.wheel);
}
