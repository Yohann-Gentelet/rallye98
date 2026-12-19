'use strict';
// Subaru Impreza WRC '97, the two-door shell. One table of cross-sections
// drives the body, so the side, glass and top share edges without seams.
// The livery is projected: side tiles map (z, y), top tiles map (x, z).
const imprezaTiles = { side: 64, top: 68, front: 70, rear: 71, lit: 72, wheel: 73 };
function imprezaPaint(tile) {
  // Painted from the supplied photos of the 1997 works car. Crew names are invented.
  const yellow = '#ffe21a',
    amber = '#f2b40e',
    sky = '#58a6f2',
    white = '#fffdf3',
    glass = '#0b1322',
    black = '#10121c';
  // Lettering on the driver's left is mirrored in the tile so it reads on the car.
  function word(g, str, x, y, w, h, col, flip = false) {
    if (!flip) return label(g, str, x, y, w, h, col, true);
    g.save();
    g.translate(x + w, 0);
    g.scale(-1, 1);
    label(g, str, 0, y, w, h, col, true);
    g.restore();
  }
  function turned(g, str, cx, cy, w, h, col) {
    g.save();
    g.translate(cx, cy);
    g.rotate(PI);
    label(g, str, -w / 2, h / 2, w, h, col, true);
    g.restore();
  }
  // A crescent is a disc with an offset disc removed. Sizes are in pixels.
  function crescent(g, col, cx, cy, rx, ry, ox, oy, scale = 0.86) {
    g.save();
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
    g.clip();
    g.beginPath();
    g.rect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);
    g.ellipse(cx + ox * rx, cy + oy * ry, rx * scale, ry * scale, 0, 0, TAU);
    g.fillStyle = col;
    g.fill('evenodd');
    g.restore();
  }
  function paintBody(g) {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#5a92ee');
    grad.addColorStop(0.28, '#2a5fd2');
    grad.addColorStop(0.7, '#1f4cba');
    grad.addColorStop(1, '#153691');
    rect(g, grad, 0, 0, 256, 256);
  }
  function sticker(g, str, x, y, w, h, flip = false) {
    rect(g, yellow, x, y, w, h);
    word(g, str, x + 2, y + h * 0.8, w - 4, h * 0.62, black, flip);
  }
  for (const left of [true, false])
    for (const front of [false, true])
      tile(imprezaTiles.side + (left ? 0 : 2) + (front ? 1 : 0), 256, (g) => {
        const z0 = front ? 0 : -2.2,
          sx = 256 / 2.2,
          sy = 256 / 1.4;
        const X = (z) => (z - z0) * sx,
          Y = (y) => (1.5 - y) * sy;
        const P = (col, ...zy) => poly(g, col, ...zy.map((v, i) => (i % 2 ? Y(v) : X(v))));
        const T = (str, z, y, len, h, col) => word(g, str, X(z), Y(y), len * sx, h * sy, col, left);
        // Crescent in metres: centre, radius, and the direction it opens.
        const C = (col, z, y, r, oz, oy, scale) => crescent(g, col, X(z), Y(y), r * sx, r * sy, oz, -oy, scale);
        paintBody(g);
        // Three stacked crescents over the rear arch.
        for (const [z, y, r] of [
          [-1.33, 0.74, 0.19],
          [-1.15, 0.66, 0.19],
          [-0.98, 0.56, 0.19],
        ]) {
          C(sky, z - 0.03, y + 0.03, r, -0.42, -0.3);
          C(yellow, z, y, r, -0.5, -0.32);
        }
        // The large one low on the door, opening rearward.
        C(amber, -0.58, 0.6, 0.31, -0.36, 0.12, 0.84);
        C(yellow, -0.57, 0.62, 0.3, -0.42, 0.14, 0.86);
        // Number panel.
        P(white, -0.2, 0.93, 0.22, 0.93, 0.22, 0.34, -0.2, 0.34);
        P('#1d7fd0', -0.2, 0.38, 0.22, 0.38, 0.22, 0.34, -0.2, 0.34);
        T('RALLYE 98', -0.17, 0.86, 0.36, 0.035, '#102344');
        T('3', -0.1, 0.46, 0.2, 0.34, black);
        // A flat crescent sweeps along the front wing.
        crescent(g, sky, X(1.02), Y(0.7), 0.4 * sx, 0.11 * sy, 0.14, -0.42, 0.9);
        crescent(g, yellow, X(0.92), Y(0.62), 0.44 * sx, 0.13 * sy, 0.12, -0.4, 0.9);
        sticker(g, 'PIRELLI', X(left ? 1.72 : 1.72), Y(0.5), 0.3 * sx, 0.055 * sy, left);
        // Shut lines, handle and sill.
        for (const z of [0.78, -0.32]) P('#12307f', z, 0.93, z + 0.012, 0.93, z + 0.012, 0.25, z, 0.25);
        P('#0a1024', -0.26, 0.875, -0.12, 0.875, -0.12, 0.845, -0.26, 0.845);
        P('#102a78', -2.2, 0.25, 2.2, 0.25, 2.2, 0.1, -2.2, 0.1);
        // Glass with the roll cage showing through.
        const panes = [
          [-1.3, 0.985, -0.87, 1.3, -0.37, 1.325, -0.37, 0.98],
          [-0.29, 0.98, -0.29, 1.325, 0.1, 1.33, 0.8, 0.965],
        ];
        for (const pane of panes) {
          P(black, ...pane);
          g.save();
          g.beginPath();
          pane.forEach((v, i) => i % 2 || g.lineTo(X(v) + (v < -0.5 ? 2 : -1), Y(pane[i + 1]) + (pane[i + 1] > 1.1 ? 2 : -2)));
          g.clip();
          rect(g, glass, 0, 0, 256, 256);
          P('#1b2a45', -1.4, 0.95, -1.1, 0.95, -0.5, 1.4, -0.8, 1.4);
          P('#1b2a45', -0.1, 0.95, 0.1, 0.95, 0.5, 1.4, 0.3, 1.4);
          P('#5b6477', 0.3, 0.95, 0.35, 0.95, 0.02, 1.35, -0.03, 1.35);
          g.restore();
        }
        T('SUBARU', -0.98, 1.02, 0.5, 0.07, white);
        T('H. AALTO', -0.86, 1.14, 0.36, 0.04, white);
        T('J. REID', -0.8, 1.21, 0.3, 0.04, white);
        // Lamps wrap round the corners.
        P('#c8101c', -2.2, 0.94, -2.04, 0.94, -2.04, 0.79, -2.2, 0.79);
        P('#e4edf5', 2.2, 0.66, 2.03, 0.69, 2.03, 0.57, 2.2, 0.55);
        P('#ff9a1c', 2.2, 0.5, 2.06, 0.5, 2.06, 0.44, 2.2, 0.44);
        g.strokeStyle = '#143287';
        g.lineWidth = 3;
        for (const zc of [-1.26, 1.26]) {
          g.beginPath();
          g.ellipse(X(zc), Y(0.326), 0.435 * sx, 0.435 * sy, 0, PI, TAU);
          g.stroke();
        }
      });
  for (const front of [false, true])
    tile(imprezaTiles.top + (front ? 1 : 0), 256, (g) => {
      const z0 = front ? 0 : -2.2,
        sx = 256 / 1.84,
        sz = 256 / 2.2;
      const X = (x) => (x + 0.92) * sx,
        Y = (z) => (z0 + 2.2 - z) * sz;
      const P = (col, ...xz) => poly(g, col, ...xz.map((v, i) => (i % 2 ? Y(v) : X(v))));
      const grad = g.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, '#2250be');
      grad.addColorStop(0.5, '#3f78e2');
      grad.addColorStop(1, '#2250be');
      rect(g, grad, 0, 0, 256, 256);
      // Bonnet: crescents and name face the front, as on the works car.
      crescent(g, sky, X(0.3), Y(1.66), 0.3 * sx, 0.2 * sz, 0.05, -0.4, 0.9);
      crescent(g, yellow, X(0.34), Y(1.84), 0.34 * sx, 0.2 * sz, 0.1, -0.42, 0.88);
      crescent(g, yellow, X(0.12), Y(1.7), 0.2 * sx, 0.12 * sz, 0.1, -0.45, 0.85);
      turned(g, 'SUBARU', X(-0.36), Y(1.9), 0.52 * sx, 11, yellow);
      P(white, -0.1, 1.72, 0.2, 1.72, 0.2, 1.62, -0.1, 1.62);
      P('#16347f', -0.28, 1.5, 0.28, 1.5, 0.3, 1.2, -0.3, 1.2);
      P(black, -0.24, 1.46, 0.24, 1.46, 0.22, 1.36, -0.22, 1.36);
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) P('#12296c', s * 0.4, 1.36 - i * 0.07, s * 0.6, 1.36 - i * 0.07, s * 0.6, 1.33 - i * 0.07, s * 0.4, 1.33 - i * 0.07);
      g.fillStyle = '#0d1a52';
      g.beginPath();
      g.ellipse(X(0), Y(2.1), 12, 5, 0, 0, TAU);
      g.fill();
      // Windscreen with the black sun strip.
      P(black, -0.57, 0.17, 0.57, 0.17, 0.73, 0.93, -0.73, 0.93);
      P(glass, -0.54, 0.2, 0.54, 0.2, 0.7, 0.9, -0.7, 0.9);
      P('#1b2a45', -0.5, 0.5, -0.2, 0.5, 0.15, 0.9, -0.2, 0.9);
      P('#5b6477', -0.03, 0.2, 0.03, 0.2, 0.36, 0.9, 0.3, 0.9);
      P('#5b6477', 0.03, 0.2, -0.03, 0.2, -0.36, 0.9, -0.3, 0.9);
      P('#05070d', -0.54, 0.2, 0.54, 0.2, 0.585, 0.4, -0.585, 0.4);
      turned(g, 'SUBARU', X(0), Y(0.3), 100, 14, white);
      // Roof vent.
      P('#1b3f9e', -0.2, 0.12, 0.2, 0.12, 0.2, -0.3, -0.2, -0.3);
      // Rear window with the name along its top edge.
      P(black, -0.57, -0.81, 0.57, -0.81, 0.73, -1.49, -0.73, -1.49);
      P(glass, -0.54, -0.84, 0.54, -0.84, 0.7, -1.46, -0.7, -1.46);
      P('#1b2a45', 0.1, -1.0, 0.4, -1.0, 0.1, -1.46, -0.2, -1.46);
      P('#5b6477', -0.42, -0.98, -0.36, -0.98, 0.42, -1.46, 0.36, -1.46);
      P('#5b6477', 0.42, -0.98, 0.36, -0.98, -0.42, -1.46, -0.36, -1.46);
      label(g, 'SUBARU', X(-0.36), Y(-0.97), 0.72 * sx, 13, white, true);
    });
  const face = (g, top, span) => {
    const X = (x) => ((x + 0.92) / 1.84) * 256,
      Y = (y) => ((top - y) / span) * 256;
    return { X, Y, P: (col, ...xy) => poly(g, col, ...xy.map((v, i) => (i % 2 ? Y(v) : X(v)))) };
  };
  tile(imprezaTiles.front, 256, (g) => {
    const { X, Y, P } = face(g, 0.8, 0.7);
    paintBody(g);
    P(black, -0.3, 0.6, 0.3, 0.6, 0.27, 0.53, -0.27, 0.53);
    g.fillStyle = '#c9d2e4';
    g.beginPath();
    g.ellipse(X(0), Y(0.565), 11, 8, 0, 0, TAU);
    g.fill();
    g.fillStyle = '#0d1a52';
    g.beginPath();
    g.ellipse(X(0), Y(0.565), 9, 6, 0, 0, TAU);
    g.fill();
    for (const s of [-1, 1]) {
      // Clear lamps, amber repeaters in the bumper, tyre stickers and covered fog lamps.
      P('#20242f', s * 0.33, 0.64, s * 0.76, 0.625, s * 0.76, 0.535, s * 0.33, 0.53);
      P('#dfe8f0', s * 0.35, 0.63, s * 0.75, 0.615, s * 0.75, 0.545, s * 0.35, 0.54);
      P('#fffbe6', s * 0.4, 0.615, s * 0.56, 0.615, s * 0.56, 0.555, s * 0.4, 0.555);
      P('#9aa7b8', s * 0.6, 0.61, s * 0.72, 0.605, s * 0.72, 0.555, s * 0.6, 0.555);
      P('#e8791a', s * 0.36, 0.445, s * 0.56, 0.445, s * 0.56, 0.405, s * 0.36, 0.405);
      const x = X(s * 0.67) - 21;
      rect(g, yellow, x, Y(0.5), 42, 14);
      word(g, 'PIRELLI', x + 2, Y(0.5) + 11, 38, 8, black, true);
      g.fillStyle = '#1b46b0';
      g.beginPath();
      g.ellipse(X(s * 0.6), Y(0.33), 17, 22, 0, 0, TAU);
      g.fill();
      word(g, 'STi', X(s * 0.6) - 13, Y(0.33) + 6, 26, 12, white, true);
    }
    P(black, -0.4, 0.43, 0.4, 0.43, 0.38, 0.27, -0.38, 0.27);
    for (let y = 0.3; y < 0.42; y += 0.035) P('#232a44', -0.38, y, 0.38, y, 0.38, y - 0.008, -0.38, y - 0.008);
    P(white, -0.15, 0.5, 0.15, 0.5, 0.15, 0.455, -0.15, 0.455);
    P('#102a78', -0.92, 0.26, 0.92, 0.26, 0.92, 0.1, -0.92, 0.1);
  });
  for (const lit of [false, true])
    tile(lit ? imprezaTiles.lit : imprezaTiles.rear, 256, (g) => {
      const { X, Y, P } = face(g, 1.05, 0.9);
      paintBody(g);
      for (const s of [-1, 1]) {
        P('#3a0a12', s * 0.4, 0.945, s * 0.8, 0.945, s * 0.8, 0.79, s * 0.4, 0.79);
        P(lit ? '#ff4a2c' : '#d0121e', s * 0.42, 0.935, s * 0.79, 0.935, s * 0.79, 0.8, s * 0.42, 0.8);
        P(lit ? '#fff0a0' : '#ee3a2e', s * 0.48, 0.915, s * 0.74, 0.915, s * 0.74, 0.87, s * 0.48, 0.87);
        const x = X(s * 0.6) - 24;
        rect(g, yellow, x, Y(0.47), 48, 11);
        label(g, 'PIRELLI', x + 2, Y(0.47) + 9, 44, 7, black, true);
      }
      // Crescent badge and name between the lamps.
      crescent(g, sky, X(-0.12), Y(0.87), 38, 16, 0.08, 0.42, 0.9);
      crescent(g, yellow, X(-0.1), Y(0.85), 42, 17, 0.1, 0.45, 0.88);
      label(g, 'SUBARU', X(0.02), Y(0.805), X(0.34) - X(0.02), 9, yellow, true);
      label(g, 'SUBARU RALLYE 98', X(-0.3), Y(0.5), X(0.2) - X(-0.3), 7, yellow, true);
      P(white, 0.16, 0.5, 0.52, 0.5, 0.52, 0.39, 0.16, 0.39);
      label(g, '98·IN', X(0.19), Y(0.455), 34, 8, black, false);
      label(g, '6043', X(0.19), Y(0.4), 44, 10, black, false);
      P('#102a78', -0.92, 0.33, 0.92, 0.33, 0.92, 0.1, -0.92, 0.1);
    });
  // Gold six-spoke rims.
  tile(imprezaTiles.wheel, 128, (g) => {
    function disc(r, c) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(64, 64, r, 0, TAU);
      g.fill();
    }
    disc(66, '#151721');
    disc(59, '#262732');
    disc(50, '#13141e');
    disc(46, '#c9a548');
    disc(41, '#15151b');
    for (let k = 0; k < 6; k++) {
      g.save();
      g.translate(64, 64);
      g.rotate((k * TAU) / 6);
      poly(g, k % 2 ? '#b8943c' : '#d2ae52', -8, -44, 8, -44, 10, -10, -10, -10);
      poly(g, '#8f7430', 6, -44, 8, -44, 10, -10, 8, -10);
      g.restore();
    }
    disc(16, '#b8943c');
    disc(7, '#2e2d35');
  });
}

function impreza(render) {
  const m = new Mesh(),
    lamp = new Mesh();
  const black = 0x10111a,
    white = 0xffffff;
  // z, half-width, floor edge, shoulder y, belt x and y, roof-rail x and y,
  // centreline y, centreline z offset.
  const table = [
    [-2.17, 0.79, 0.26, 0.6, 0.78, 0.93, 0.7, 0.975, 0.99, -0.035],
    [-2.05, 0.86, 0.21, 0.76, 0.845, 0.95, 0.74, 0.995, 1.01, 0],
    [-1.66, 0.885, 0.19, 0.76, 0.86, 0.96, 0.76, 1.005, 1.025, 0],
    [-1.5, 0.885, 0.19, 0.76, 0.86, 0.96, 0.76, 1.01, 1.03, 0],
    [-0.8, 0.89, 0.19, 0.76, 0.865, 0.955, 0.6, 1.355, 1.385, 0],
    [0.15, 0.89, 0.19, 0.76, 0.865, 0.945, 0.6, 1.365, 1.395, 0],
    [0.95, 0.89, 0.19, 0.76, 0.86, 0.935, 0.76, 0.965, 0.99, 0],
    [1.66, 0.88, 0.19, 0.76, 0.845, 0.86, 0.73, 0.885, 0.905, 0],
    [2.02, 0.84, 0.21, 0.58, 0.8, 0.73, 0.67, 0.755, 0.77, 0],
    [2.17, 0.76, 0.26, 0.5, 0.73, 0.65, 0.6, 0.67, 0.685, 0.06],
  ];
  function section(z) {
    let i = 1;
    while (i < table.length - 1 && table[i][0] < z) i++;
    const a = table[i - 1],
      b = table[i],
      t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
    const v = a.map((value, k) => mix(value, b[k], t));
    return { hw: v[1], low: v[2], ym: v[3], xb: v[4], yb: v[5], xe: v[6], ye: v[7], yc: v[8], cz: v[9] };
  }
  const axle = 1.26,
    arch = 0.4,
    hub = 0.326;
  const columns = [0, ...table.map((row) => row[0])];
  for (const a of [-1, 1]) for (let k = 0; k <= 8; k++) columns.push(a * axle - arch * cos((k * PI) / 8));
  columns.sort((a, b) => a - b);
  const zs = columns.filter((z, i) => !i || z - columns[i - 1] > 1e-4);
  const unit = (v) => clamp(v, 0.004, 0.996);
  function patch(mesh, a, b, c, d, tint, tile, uv) {
    mesh.tri(a, b, c, tint, tile, [...uv(a), ...uv(b), ...uv(c)]);
    mesh.tri(a, c, d, tint, tile, [...uv(a), ...uv(c), ...uv(d)]);
  }
  for (let i = 1; i < zs.length; i++) {
    const za = zs[i - 1],
      zb = zs[i],
      mid = (za + zb) / 2,
      half = mid >= 0 ? 1 : 0,
      z0 = half ? 0 : -2.2;
    const wheel = [-axle, axle].find((zc) => abs(mid - zc) < arch);
    const sideUV = (p) => [unit((p[2] - z0) / 2.2), unit((1.5 - p[1]) / 1.4)],
      topUV = (p) => [unit((p[0] + 0.92) / 1.84), unit((z0 + 2.2 - p[2]) / 2.2)];
    for (const s of [-1, 1]) {
      const ring = (z) => {
        const c = section(z);
        const low = wheel === undefined ? c.low : hub + Math.sqrt(max(0, arch * arch - (z - wheel) ** 2));
        return [
          [s * c.hw, low, z],
          [s * c.hw, c.ym, z],
          [s * c.xb, c.yb, z],
          [s * c.xe, c.ye, z],
          [0, c.yc, z + c.cz],
        ];
      };
      const a = ring(za),
        b = ring(zb),
        tile = imprezaTiles.side + (s < 0 ? 0 : 2) + half;
      // The sunlit left flank is brighter, as on the other cars.
      const tints = s < 0 ? [0xd9dbe4, white, 0xf2f4fa] : [0xaeb4c6, 0xcfd5e4, 0xc4cbdc];
      for (let k = 0; k < 3; k++) patch(m, a[k], b[k], b[k + 1], a[k + 1], tints[k], tile, sideUV);
      patch(m, a[3], b[3], b[4], a[4], s < 0 ? white : 0xe6eaf4, imprezaTiles.top + half, topUV);
    }
  }
  // Nose and tail close on the centreline with a slight prow.
  function cap(mesh, z, tile, top, span) {
    const c = section(z),
      uv = (p) => [unit((p[0] + 0.92) / 1.84), unit((top - p[1]) / span)];
    const rows = [
      [c.hw, c.low],
      [c.hw, c.ym],
      [c.xb, c.yb],
      [c.xe, c.ye],
    ];
    for (const s of [-1, 1]) {
      for (let k = 1; k < rows.length; k++) {
        const [w0, y0] = rows[k - 1],
          [w1, y1] = rows[k];
        patch(mesh, [s * w0, y0, z], [0, y0, z + c.cz], [0, y1, z + c.cz], [s * w1, y1, z], white, tile, uv);
      }
      const [w, y] = rows[3];
      mesh.tri([s * w, y, z], [0, y, z + c.cz], [0, c.yc, z + c.cz], white, tile, [
        ...uv([s * w, y]),
        ...uv([0, y]),
        ...uv([0, c.yc]),
      ]);
    }
  }
  cap(m, 2.17, imprezaTiles.front, 0.8, 0.7);
  cap(m, -2.17, imprezaTiles.rear, 1.05, 0.9);
  // Identical vertices let the lit lenses replace the unlit face under LEQUAL.
  cap(lamp, -2.17, imprezaTiles.lit, 1.05, 0.9);
  m.quad([-0.82, 0.2, -2.02], [0.82, 0.2, -2.02], [0.82, 0.2, 2.02], [-0.82, 0.2, 2.02], black);

  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) {
      const zc = a * axle;
      const rim = (k, radius, x) => {
        const t = (k * PI) / 8,
          z = zc - radius * cos(t);
        return [s * (x ?? section(z).hw + 0.006), hub + radius * sin(t), z];
      };
      const lip = section(zc).hw + 0.042;
      for (let k = 0; k < 8; k++) {
        // Flared lip, then a dark well so the tyre can steer inside it.
        const shade = [0x1b3f9e, 0x2450b8, 0x2f62cf, 0x3f78e2, 0x3f78e2, 0x2f62cf, 0x2450b8, 0x1b3f9e][k];
        m.quad(rim(k, 0.385, lip), rim(k + 1, 0.385, lip), rim(k + 1, 0.475), rim(k, 0.475), s < 0 ? shade : shade - 0x050a1c);
        m.quad(rim(k, 0.385, lip), rim(k + 1, 0.385, lip), rim(k + 1, 0.385, 0.6), rim(k, 0.385, 0.6), black);
        m.tri([s * 0.6, 0.22, zc], rim(k, 0.385, 0.6), rim(k + 1, 0.385, 0.6), black);
      }
      m.box(s * 0.8, 0.215, zc - 0.445, 0.25, 0.27, 0.03, 0x131a38);
    }
    m.box(s * 0.945, 1.0, 0.7, 0.17, 0.1, 0.075, 0x2450b8, 0x0f1220, 0x3f78e2);
    // The tall wing stands on full-height end plates at the edges of the boot.
    const plate = s < 0 ? 0x3a6fdc : 0x2450b8,
      x = s * 0.79;
    m.quad([x, 0.99, -2.14], [x, 0.99, -1.62], [x, 1.33, -1.72], [x, 1.45, -2.16], plate);
    m.quad([x - s * 0.035, 0.99, -2.14], [x - s * 0.035, 0.99, -1.62], [x - s * 0.035, 1.33, -1.72], [x - s * 0.035, 1.45, -2.16], 0x1b3f9e);
    m.quad([x, 0.99, -1.62], [x - s * 0.035, 0.99, -1.62], [x - s * 0.035, 1.33, -1.72], [x, 1.33, -1.72], 0x2f62cf);
    m.quad([x, 1.33, -1.72], [x - s * 0.035, 1.33, -1.72], [x - s * 0.035, 1.45, -2.16], [x, 1.45, -2.16], 0x4a80e6);
    m.box(s * 0.3, 1.19, -1.9, 0.03, 0.33, 0.1, 0x1b3f9e, 0x2450b8);
  }
  // Blade, tilted up toward the trailing edge.
  m.quad([-0.79, 1.33, -1.74], [0.79, 1.33, -1.74], [0.79, 1.42, -2.14], [-0.79, 1.42, -2.14], 0x3f78e2);
  m.quad([-0.79, 1.3, -1.74], [0.79, 1.3, -1.74], [0.79, 1.37, -2.14], [-0.79, 1.37, -2.14], 0x16347f);
  m.quad([-0.79, 1.37, -2.14], [0.79, 1.37, -2.14], [0.79, 1.42, -2.14], [-0.79, 1.42, -2.14], 0x2450b8);
  m.quad([-0.79, 1.3, -1.74], [0.79, 1.3, -1.74], [0.79, 1.33, -1.74], [-0.79, 1.33, -1.74], 0x2f62cf);
  // Roof and bonnet intakes open toward the front.
  m.box(0, 1.428, -0.08, 0.36, 0.07, 0.4, black, 0x2450b8, 0x3f78e2);
  m.box(0, 0.965, 1.3, 0.5, 0.06, 0.3, black, 0x2450b8, 0x3f78e2);
  m.box(-0.32, 1.56, -0.58, 0.018, 0.38, 0.018, 0x20222c);
  for (let i = 0; i < 10; i++) {
    const pipe = (j, r, z) => [-0.36 + r * cos((j * TAU) / 10), 0.25 + r * sin((j * TAU) / 10), z];
    m.quad(pipe(i, 0.07, -1.95), pipe(i + 1, 0.07, -1.95), pipe(i + 1, 0.07, -2.26), pipe(i, 0.07, -2.26), i < 5 ? 0x8c8f99 : 0x4b4d58);
    m.tri(pipe(0, 0, -2.261), pipe(i, 0.068, -2.261), pipe(i + 1, 0.068, -2.261), black);
  }
  return assembleCar(render, m, lamp, imprezaTiles.wheel);
}
