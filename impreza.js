'use strict';
// Impreza WRC97. The long doors and narrow roof sit inside the two broad
// wheel shoulders. The hubs stay at +/-1.26 m, as in drive.js.
const imprezaAxle = 1.26,
  imprezaFirstTile = 64;
const imprezaSections = [
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  [-2.034, 0.795, 0.256, 0.562, 0.762, 0.931, 0.421, 0.967, 0.968, -0.084, 0.72, 0.958, 0.641, 0.964],
  [-1.988, 0.85, 0.233, 0.621, 0.797, 0.96, 0.477, 0.983, 0.984, -0.068, 0.749, 0.979, 0.662, 0.982],
  [-1.88, 0.881, 0.218, 0.697, 0.812, 0.973, 0.532, 0.985, 0.99, -0.052, 0.772, 0.984, 0.68, 0.984],
  [-1.672, 0.915, 0.186, 0.75, 0.807, 0.973, 0.578, 0.987, 0.992, -0.032, 0.771, 0.986, 0.704, 0.986],
  [-1.517, 0.93, 0.176, 0.779, 0.802, 0.97, 0.674, 0.999, 1.012, -0.048, 0.773, 0.985, 0.717, 0.994],
  [-1.366, 0.938, 0.168, 0.795, 0.798, 0.964, 0.659, 1.101, 1.121, -0.063, 0.758, 1.018, 0.698, 1.079],
  [-1.26, 0.939, 0.166, 0.797, 0.795, 0.961, 0.646, 1.177, 1.201, -0.063, 0.751, 1.068, 0.68, 1.147],
  [-1.035, 0.934, 0.162, 0.784, 0.789, 0.955, 0.619, 1.306, 1.344, -0.043, 0.747, 1.105, 0.662, 1.268],
  [-0.904, 0.92, 0.16, 0.743, 0.787, 0.952, 0.612, 1.347, 1.385, -0.019, 0.744, 1.104, 0.658, 1.293],
  [-0.805, 0.885, 0.158, 0.68, 0.786, 0.95, 0.607, 1.359, 1.396, 0, 0.744, 1.1, 0.657, 1.297],
  [-0.688, 0.85, 0.157, 0.632, 0.784, 0.948, 0.606, 1.364, 1.404, 0, 0.742, 1.1, 0.655, 1.302],
  [-0.46, 0.84, 0.157, 0.601, 0.781, 0.942, 0.606, 1.366, 1.408, 0, 0.741, 1.095, 0.655, 1.303],
  [-0.16, 0.838, 0.157, 0.594, 0.78, 0.935, 0.61, 1.362, 1.405, 0, 0.741, 1.092, 0.656, 1.3],
  [0.083, 0.839, 0.158, 0.59, 0.78, 0.928, 0.619, 1.342, 1.384, 0, 0.74, 1.083, 0.663, 1.28],
  [0.193, 0.84, 0.158, 0.592, 0.781, 0.924, 0.627, 1.304, 1.355, 0.024, 0.74, 1.068, 0.666, 1.257],
  [0.398, 0.844, 0.159, 0.593, 0.785, 0.914, 0.655, 1.19, 1.241, 0.058, 0.744, 1.027, 0.69, 1.158],
  [0.696, 0.859, 0.16, 0.631, 0.791, 0.899, 0.699, 1.015, 1.069, 0.093, 0.762, 0.953, 0.724, 0.998],
  [0.81, 0.895, 0.162, 0.698, 0.803, 0.886, 0.718, 0.94, 0.992, 0.09, 0.766, 0.903, 0.738, 0.932],
  [0.91, 0.926, 0.16, 0.739, 0.829, 0.872, 0.717, 0.895, 0.929, 0.074, 0.787, 0.888, 0.742, 0.89],
  [1.052, 0.936, 0.159, 0.762, 0.849, 0.859, 0.52, 0.883, 0.908, 0.034, 0.797, 0.878, 0.713, 0.88],
  [1.26, 0.939, 0.158, 0.763, 0.854, 0.844, 0.493, 0.861, 0.883, 0.014, 0.786, 0.868, 0.698, 0.86],
  [1.498, 0.934, 0.158, 0.725, 0.847, 0.816, 0.457, 0.829, 0.85, 0.037, 0.784, 0.835, 0.686, 0.828],
  [1.692, 0.918, 0.161, 0.654, 0.837, 0.786, 0.441, 0.801, 0.82, 0.057, 0.771, 0.806, 0.679, 0.801],
  [1.89, 0.876, 0.163, 0.543, 0.821, 0.735, 0.432, 0.761, 0.778, 0.078, 0.764, 0.768, 0.67, 0.759],
  [1.985, 0.843, 0.167, 0.502, 0.806, 0.706, 0.425, 0.732, 0.749, 0.089, 0.75, 0.741, 0.657, 0.732],
  [2.019, 0.805, 0.17, 0.48, 0.783, 0.687, 0.422, 0.713, 0.728, 0.106, 0.735, 0.716, 0.645, 0.712],
];

function impreza(render) {
  const imprezaTiles = shellTiles(imprezaFirstTile);
  const noseOffsets = [0.159, 0.169, 0.162, 0.123];
  const profile = coupeProfile({
    arch: 0.382,
    glass: [-1.517, 0.91],
    nose: noseOffsets,
    tail: [-0.119, -0.155, -0.15, -0.098],
    lift: [0.012, 0.013, 0.003, 0],
    chin: false,
  });
  const { m, lamp, loft, exhaust, dim, section } = shell({
    table: imprezaSections,
    axle: imprezaAxle,
    tiles: imprezaTiles,
    profile,
  });
  const black = 0x10121d,
    blue = 0x2053c4,
    edge = 0x447ee8,
    dark = 0x103184;
  // Rounded shoulders and a recessed black mouth on each intake.
  function scoop(x, z, y, w, h, length) {
    const ring = (dz, b, t, a) => [
      [x - a, b, dz],
      [x - 0.88 * a, t, dz],
      [x + 0.88 * a, t, dz],
      [x + a, b, dz],
    ];
    const opening = ring(z, y, y + h, w);
    loft(
      [ring(z - length, y - 0.035, y + 0.005, 0.75 * w), ring(z - length * 0.42, y - 0.03, y + h * 0.88, 0.94 * w), opening],
      [blue, edge, blue, dark],
    );
    const throat = ring(z + 0.002, y + 0.01, y + h - 0.014, w - 0.026);
    loft([opening, throat], [blue, 0x346adc, dark, blue]);
    m.quad(...throat, black);
  }
  scoop(0, 1.402, 0.863, 0.295, 0.105, 0.431);
  for (const x of [-0.135, 0, 0.135]) m.box(x, 0.913, 1.406, 0.011, 0.077, 0.009, 0x182444);
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = s < 0 ? 1 : 0.8;
    scoop(0.214 * s, 0.044, 1.395, 0.132, 0.068, 0.297);
    // Sweep the painted lower lip round each corner of the bumper.
    const nose = section(imprezaSections.at(-1)[0]);
    const lip = (x, z) => [
      p(x, 0.18, z - 0.036),
      p(x * 1.017, 0.169, z + 0.009),
      p(x * 1.017, 0.144, z + 0.009),
      p(x, 0.142, z - 0.036),
    ];
    const outline = profile.ring(nose, nose.low, 1);
    const rim = outline
      .slice(4)
      .reverse()
      .map(([x]) => {
        const t = x / nose.xb;
        return lip(t * outline[0][0], nose.v[0] + noseOffsets[0] * (1 - t ** 3));
      });
    loft([...rim, lip(0.806, 1.98), lip(0.84, 1.87), lip(0.87, 1.647)], [edge, dim(blue, shade), dark, black]);
    // Sills blend into the flares at the feet of the door.
    const sill = [
      [-0.873, 0.918],
      [-0.685, 0.86],
      [0.647, 0.857],
      [0.869, 0.913],
    ].map(([z, x]) => [p(x - 0.071, 0.239, z), p(x, 0.209, z), p(x - 0.008, 0.151, z), p(x - 0.08, 0.151, z)]);
    loft(sill, [dim(edge, shade), dim(blue, shade), dark, black]);
    m.quad(...sill[0], dark);
    m.quad(...sill.at(-1), dark);
    for (const a of [-1, 1]) {
      const z = a * imprezaAxle - 0.388;
      m.quad(p(0.691, 0.365, z), p(0.948, 0.365, z), p(0.963, 0.067, z - 0.039), p(0.693, 0.067, z - 0.039), 0x171929);
    }
    // Compact black teardrop mirrors.
    const mirror = [
      [0.739, 0.907, 1.012, 0.61, 0.785],
      [0.916, 0.955, 1.062, 0.598, 0.724],
      [0.971, 0.978, 1.044, 0.613, 0.691],
    ].map(([x, b, t, z, f]) => [p(x, b, z), p(x, t, z), p(x, t - 0.013, f), p(x, b + 0.011, f)]);
    loft(mirror, [0x485261, 0x374155, 0x151620, black]);
    m.quad(...mirror.at(-1), black);
    // The slanted endplates carry the blade without centre posts.
    const fin = [
      [0.724, 0.965, -1.993, -1.55],
      [0.719, 1.021, -2.015, -1.62],
      [0.687, 1.226, -2.144, -1.832],
      [0.68, 1.261, -2.144, -1.908],
    ].map(([x, y, z, f]) => [p(x, y, z), p(x, y, f), p(x - 0.033, y, f), p(x - 0.033, y, z)]);
    // The unused area above the tail in each side tile carries the fin lettering.
    const side = imprezaTiles.side + (s < 0 ? 0 : 2);
    const uv = ([, y, z]) => [(z + 2.2) / 2.2, (1.5 - y) / 1.4];
    for (let i = 1; i < fin.length; i++) {
      const a = fin[i - 1],
        b = fin[i];
      const face = (u, v, w) => m.tri(u, v, w, dim(0xf3f6ff, shade), side, [...uv(u), ...uv(v), ...uv(w)]);
      face(a[0], a[1], b[1]);
      face(a[0], b[1], b[0]);
      m.quad(a[1], a[2], b[2], b[1], edge);
      m.quad(a[2], a[3], b[3], b[2], dark);
      m.quad(a[3], a[0], b[0], b[3], blue);
    }
    m.quad(...fin.at(-1), edge);
  }
  const blade = (x, b, t, z) => [
    [-x, b, z],
    [-x, t, z],
    [x, t, z],
    [x, b, z],
  ];
  const wing = [blade(0.68, 1.187, 1.21, -1.851), blade(0.678, 1.194, 1.237, -1.956), blade(0.674, 1.202, 1.249, -2.125)];
  loft(wing, [blue, 0x538af5, blue, dark]);
  m.quad(...wing.at(-1), 0x0b225f);
  m.quad(...wing[0], blue);
  m.box(0, 1.413, -0.525, 0.052, 0.03, 0.063, black);
  m.box(0, 1.563, -0.525, 0.012, 0.29, 0.012, 0x292a34);
  exhaust(-0.383, 0.231, -1.966, -2.23, 0xbec7d4);
  return assembleCar(render, m, lamp, imprezaTiles.wheel);
}

function imprezaPaint(tile) {
  const imprezaTiles = shellTiles(imprezaFirstTile),
    kit = paintKit(tile, imprezaTiles),
    yellow = '#f6e722',
    sky = '#5be2ef',
    white = '#f7fbff',
    black = '#0c101b',
    seam = '#102462',
    red = '#d62226';
  // The same three crescents trail off over the rear arch, bonnet and boot.
  // Draw in local coordinates so they follow the body across tile boundaries.
  function swoosh({ path }, g, x, y, w, h) {
    g.save();
    g.translate(x, y);
    g.scale(w, h);
    path('M0 .03 C.48 .06 .76 .22 .701 .78 Q1.46 .079 .0 .03', yellow);
    for (const [u, v, k] of [
      [0.303, 0.522, 0.331],
      [0.068, 0.698, 0.209],
      [-0.084, 0.779, 0.132],
    ]) {
      g.save();
      g.translate(u, v);
      g.scale(k * 0.86, k * 1.28);
      path('M.95 .9 C.51 .64 .44 -.29 1.12 -.16 C.42 -.71 -.38 .16 .23 .72 Q.51 .99 .95 .9', sky);
      path('M1.13 .71 C.24 1 .23 -.225 1.12 .046 C.38 -.55 -.48 .26 .17 .83 Q.53 1.12 1.13 .71', yellow);
      g.restore();
    }
    g.restore();
  }
  kit.sides((c) => {
    const { g, T } = c;
    g.save();
    const surface = coupeSurface(c),
      { path, oval, gradient } = surface;
    rect(
      g,
      gradient(0.15, 1.14, '#102d85', '#1746bc', '#2055d6', '#1c47b9', '#3477ee', '#245ad4', '#1742b9'),
      -2.2,
      0.09,
      4.4,
      1.45,
    );
    path('M-2.06 .43 L-1.6 .365 -.788 .319 .759 .323 1.76 .418 2.06 .466 V.183 H-2.06Z', '#10287255');
    path('M-2.06 .589 L-.937 .605 .777 .579 1.94 .509', null, '#90bfff70', 0.014);
    path('M-2.04 .624 L-.93 .626 .75 .599 1.94 .528', null, '#102b824a', 0.023);
    // Belt moulding and arched window surrounds.
    path(
      'M-1.341 .97 Q-1.183 1.162 -.97 1.299 Q-.87 1.353 -.701 1.351 L-.062 1.341 Q.119 1.331 .206 1.285 L.788 .926 Q.001 .92 -1.341 .97Z',
      black,
      '#457ce0',
      0.012,
    );
    const glass = gradient(0.925, 1.34, '#0d1625', '#1e2b3d', '#445463');
    path('M-1.26 .992 Q-1.06 1.216 -.902 1.293 Q-.835 1.33 -.43 1.316 L-.419 .968Z', glass);
    path('M-.345 .964 L-.361 1.313 Q.03 1.323 .17 1.262 L.607 .947Z', glass);
    path('M-.268 .964 L.049 1.311 .092 1.293 -.217 .96 M-.929 .984 L-.596 1.319 -.538 1.318 -.865 .981', '#77818f');
    path('M-.137 .958 L-.109 1.18 Q-.078 1.242 .062 1.203 L.081 1.112 .166 1.061 .209 .949', black);
    path('M.056 .95 L.221 1.232 .412 1.111 .313 .946 M-1.059 .988 L-.865 1.299 -.73 1.318 -.942 .983', '#becfe51c');
    path('M-.398 .964 L-.414 1.328 M-.359 .946 L.682 .929', null, '#707a88', 0.009);
    // Number board and sponsor panels.
    swoosh(surface, g, -1.151, 0.336, 1.234, 0.595);
    rect(g, white, 0.146, 0.299, 0.518, 0.561);
    rect(g, black, 0.146, 0.301, 0.518, 0.06);
    rect(g, yellow, 0.581, 0.781, 0.083, 0.079);
    rect(g, yellow, 0.832, 0.778, 0.218, 0.048);
    rect(g, white, 0.836, 0.728, 0.159, 0.039);
    rect(g, gradient(1, 1.25, '#143694', '#204cbb', '#3973e5'), -2.2, 1, 0.682, 0.31);
    path('M-.382 .946 L-.411 .365 Q-.4 .255 -.289 .244 H.723 Q.767 .247 .77 .31 L.798 .848 .773 .931', null, '#091744b0', 0.011);
    path('M-.326 .865 H-.172 L-.189 .813 H-.319Z', seam);
    rect(g, '#608ef2', -0.323, 0.85, 0.153, 0.015);
    oval(-0.29, 0.789, 0.013, 0.012, '#b4c3ce');
    oval(0.852, 0.69, 0.041, 0.018, '#ffa326');
    // Return lenses and bumper shut lines around the corners.
    path('M-2.05 .649 L-1.74 .661 Q-1.667 .706 -1.747 .781 Q-1.83 .861 -2.05 .864Z', '#510f22', black);
    path('M-2.051 .712 L-1.728 .711 Q-1.764 .829 -2.05 .849Z', red);
    path('M-2.05 .744 L-1.82 .745 -1.944 .811 -2.05 .817Z', '#fb4636');
    path('M-2.05 .675 H-1.854 L-1.917 .708 H-2.05Z', '#e7c7a6');
    path('M-2.05 .595 L-1.825 .607 -1.687 .665 M1.708 .545 L1.751 .515 2.05 .494', null, seam);
    path('M2.04 .532 L1.878 .555 1.911 .687 2.04 .691Z', gradient(0.531, 0.69, '#74829b', '#f4f9ff', '#a2b3c9'), seam);
    path('M2.04 .349 L1.958 .365 1.964 .425 2.04 .424Z', '#ee8616', seam);
    for (const a of [-imprezaAxle, imprezaAxle]) {
      g.save();
      g.translate(a, 0.326);
      path('M-.388 -.164 V0 A.388 .388 0 0 0 .388 0 V-.164', null, '#0b2261', 0.018);
      path('M-.408 -.101 V0 A.408 .408 0 0 0 .408 0 V-.101', null, '#97bcff83', 0.013);
      g.restore();
    }
    g.restore();
    T('RALLYE 98', 0.177, 0.797, 0.369, 0.046, black);
    T('A', 0.593, 0.792, 0.054, 0.053, black);
    T('3', 0.292, 0.401, 0.214, 0.343, black);
    T('SUBARU', 0.23, 0.312, 0.35, 0.036, white);
    T('H. AALTO', -0.927, 1.166, 0.379, 0.052, white);
    T('J. REID', -0.922, 1.088, 0.295, 0.052, white);
    T('SUBARU', -1.011, 1.002, 0.511, 0.061, white);
    T('PIRELLI', 0.839, 0.786, 0.192, 0.032, red);
    T('STI', 0.85, 0.733, 0.123, 0.027, black);
    T('STI', -2.024, 1.15, 0.117, 0.052, white);
    T('SUBARU', -2.043, 1.088, 0.218, 0.039, white);
    T('RALLYE 98', -2.004, 1.035, 0.237, 0.036, white);
  });
  kit.tops((c) => {
    const { g, X, Y, sx, front } = c;
    g.save();
    const surface = coupeSurface(c),
      { path, oval, gradient, pair } = surface;
    const metal = g.createLinearGradient(-0.9, 0, 0.9, 0);
    ['#1c49b4', '#437dea', '#235ad6', '#2251c8', '#2459d0', '#437dea', '#1c49b4'].forEach((col, i) =>
      metal.addColorStop(i / 6, col),
    );
    rect(g, metal, -0.92, -2.2, 1.84, 4.4);
    if (front) {
      path('M-.688 .933 L-.591 .215 Q0 .136 .591 .215 L.688 .933 Q0 1.071 -.688 .933', black);
      path(
        'M-.663 .912 L-.574 .251 H.574 L.663 .912 Q0 1.034 -.663 .912',
        gradient(0.315, 0.988, '#425364', '#151f34', '#0a101e'),
      );
      pair(() => {
        path('M.462 .943 L-.345 .319 H-.416 L.398 .951Z', '#637083');
        path('M.092 .972 L.098 .631 Q.122 .52 .335 .55 L.395 .595 .441 .94', black);
        path('M.468 .94 L.213 .322 .42 .321 .648 .899Z', '#dae2ff15');
        path('M.691 1.02 L.663 1.788 .634 2.079', null, seam, 0.012);
        path('M.673 1.08 L.628 1.82 .502 2.106 .637 2.07Z', '#93c4ff47');
        for (let i = 0; i < 4; i++) {
          g.save();
          g.translate(0.391, 1.122 + i * 0.068);
          path('M0 0 L.174 -.018 .16 .025 .009 .038Z', seam, '#699bed', 0.008);
          g.restore();
        }
        oval(0.544, 1.901, 0.043, 0.039, seam);
        oval(0.544, 1.901, 0.031, 0.028, '#b4bdce');
        oval(0.544, 1.901, 0.016, 0.014, black);
      });
      path('M-.614 .333 Q0 .316 .614 .333 L.592 .206 Q0 .16 -.592 .206Z', black);
      path('M-.531 .929 L.018 .883 M.05 .949 L.549 .895', null, black, 0.022);
      rect(g, white, -0.216, 1.452, 0.432, 0.091);
      g.save();
      g.scale(1, -1);
      swoosh(surface, g, -0.415, -2.026, 0.976, 0.455);
      g.restore();
      path('M-.681 2.066 Q0 2.16 .681 2.066', null, seam);
    } else {
      rect(g, gradient(-2.16, -1.769, '#081848b3', '#0a1f698f', '#102a7400'), -0.726, -2.16, 1.452, 0.391);
      path('M-.606 -.896 Q0 -.839 .606 -.896 L.663 -1.526 Q0 -1.628 -.663 -1.526Z', black);
      path('M-.587 -.932 H.587 L.636 -1.509 Q0 -1.6 -.636 -1.509Z', gradient(-1.553, -0.98, '#0a111e', '#263448', '#4b596a'));
      pair(() => {
        path('M.506 -1.527 L-.32 -.979 H-.412 L.421 -1.535Z', '#788598');
        path('M.418 -1.536 L.165 -.983 H.326 L.57 -1.504Z', '#d4e4ff1c');
        path('M.676 -1.575 L.634 -2.08', null, seam, 0.009);
      });
      path('M-.61 -1.022 Q0 -.966 .61 -1.022 L.596 -.89 Q0 -.838 -.596 -.89Z', black);
    }
    g.restore();
    if (front) {
      kit.turned(g, 'SUBARU', X(0), Y(0.265), 0.815 * sx, 13, white);
      kit.turned(g, 'RALLYE 98', X(0), Y(1.498), 0.368 * sx, 7, black);
      kit.turned(g, 'SUBARU', X(-0.222), Y(1.965), 0.46 * sx, 10, yellow);
    } else label(g, 'SUBARU', X(-0.385), Y(-0.983), 0.77 * sx, 11, white, true);
  });

  kit.face(imprezaTiles.front, 0.8, 0.7, (c) => {
    const { g, X, Y } = c;
    g.save();
    const { path, oval, pair, gradient, corners } = coupeSurface(c);
    rect(
      g,
      gradient(0.165, 0.743, '#0e2976', '#265bcb', '#1436a2', '#4079e4', '#1a44af', '#2d63dc', '#2753bd'),
      -0.92,
      0.1,
      1.84,
      0.7,
    );
    path('M-.85 .495 Q0 .451 .85 .495', null, seam, 0.012);
    path('M-.82 .185 Q0 .202 .82 .185', null, '#528af0', 0.019);
    // Upper grille with star badge, recessed radiator and intercooler fins.
    path('M-.35 .699 Q0 .722 .35 .699 L.298 .553 Q0 .541 -.298 .553Z', black, seam, 0.019);
    path('M-.432 .442 H.432 L.346 .244 Q.34 .224 .303 .224 H-.303 Q-.34 .224 -.346 .244Z', '#070a14', '#5792fd', 0.012);
    for (let i = 0; i < 7; i++) {
      const w = 0.305 + 0.011 * i;
      rect(g, '#2d3340', -w, 0.249 + i * 0.026, w * 2, 0.009);
      rect(g, '#222734', -0.289, 0.565 + i * 0.018, 0.578, 0.006);
    }
    for (const x of [-0.235, -0.122, 0.115, 0.228]) rect(g, '#080810', x, 0.234, 0.019, 0.193);
    oval(0, 0.607, 0.082, 0.046, '#d7e1ed');
    oval(0, 0.607, 0.074, 0.039, '#15243b');
    path('M-.056 .613 L-.031 .62 -.02 .638 -.013 .618 .01 .612 -.014 .606 -.02 .591 -.028 .606Z', white);
    for (const [x, y] of [
      [-0.045, 0.595],
      [0.022, 0.593],
      [0.046, 0.617],
      [0.022, 0.625],
    ])
      oval(x, y, 0.009, 0.006, white);
    pair(() => {
      // Reflectors behind fluted glass and a clear wraparound corner.
      path('M.349 .535 Q.332 .542 .344 .569 L.379 .682 Q.565 .724 .813 .697 L.819 .519Z', black);
      path(
        'M.359 .557 L.393 .669 Q.483 .696 .663 .69 L.657 .549Z',
        gradient(0.548, 0.697, '#827055', '#ffe09b', '#fff5d5', '#ac9160'),
      );
      path('M.385 .579 L.405 .654 Q.516 .686 .634 .669 L.636 .576Z', '#ffe8ab');
      oval(0.531, 0.62, 0.086, 0.051, '#fff6d9');
      for (let i = 0; i < 9; i++) rect(g, '#a27d4344', 0.41 + 0.027 * i, 0.568, 0.006, 0.098);
      path('M.676 .548 L.683 .69 Q.785 .707 .82 .678 V.535Z', gradient(0.533, 0.697, '#7c90a6', '#eef8ff', '#b3c1cf'));
      path('M.426 .419 L.591 .42 .559 .232 .365 .229Z', '#214ab4', seam);
      path('M.613 .418 L.817 .427 .774 .36 .612 .348Z', gradient(0.35, 0.422, '#b5480e', '#ffb737', '#e36a12'), black, 0.012);
      path('M.608 .328 L.782 .341 Q.758 .24 .608 .234Z', black, '#4077dd', 0.012);
      path('M.584 .225 L.599 .44 .788 .45', null, '#6394ea', 0.009);
      rect(g, yellow, 0.605, 0.449, 0.177, 0.041);
    });
    rect(g, white, -0.142, 0.374, 0.284, 0.069);
    corners();
    g.restore();
    const frontText = (str, x, y, w, h, col) => kit.word(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, true);
    frontText('98 IN 6043', -0.128, 0.387, 0.256, 0.044, black);
    for (const s of [-1, 1]) {
      frontText('STI', 0.484 * s - 0.072, 0.286, 0.144, 0.065, white);
      frontText('PIRELLI', 0.694 * s - 0.08, 0.454, 0.16, 0.031, red);
    }
  });
  for (const lit of [false, true])
    kit.face(lit ? imprezaTiles.lit : imprezaTiles.rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const surface = coupeSurface(c),
        { path, pair, gradient, corners } = surface;
      // Only the red reflector chambers emit. All other pixels remain clear.
      const lens = 'M.418 .752 L.431 .826 Q.439 .855 .481 .856 L.781 .862 .795 .753Z';
      if (lit) {
        pair(() => path(lens, gradient(0.751, 0.865, '#ed1319', '#ff6732', '#ffbc82', '#ff2920')));
        g.restore();
        return;
      }
      rect(
        g,
        gradient(0.243, 0.98, '#102769', '#1c48b7', '#2a59c9', '#497ff1', '#1941ac', '#2356cb', '#3b70e3', '#152f89'),
        -0.92,
        0.15,
        1.84,
        0.9,
      );
      path('M-.84 .621 Q0 .597 .84 .621', null, seam, 0.015);
      path('M-.84 .592 Q0 .561 .84 .592', null, '#7ba7fb', 0.012);
      path('M-.838 .311 L-.297 .318 -.273 .488 .273 .488 .297 .318 .838 .311', null, '#102566', 0.016);
      path('M-.296 .316 L-.268 .477 H.268 L.296 .316Z', black);
      rect(g, white, -0.244, 0.328, 0.488, 0.128);
      pair(() => {
        path('M.385 .641 L.403 .825 Q.417 .887 .484 .889 L.811 .882 .821 .637Z', black);
        path('M.401 .657 L.421 .824 Q.429 .87 .485 .87 L.813 .873 .813 .651Z', '#961323');
        path(lens, gradient(0.749, 0.866, '#ab0e20', '#f62b22', '#fe503e', '#c5101d'));
        path('M.409 .674 L.415 .737 H.612 L.615 .673Z', gradient(0.67, 0.739, '#886d67', '#fff8e6', '#9a9daf'));
        path('M.624 .672 L.623 .739 H.8 V.67Z', gradient(0.67, 0.739, '#913319', '#ffa72a', '#c64a16'));
        rect(g, '#91162a', 0.674, 0.752, 0.009, 0.109);
        rect(g, '#ffb89d', 0.454, 0.832, 0.189, 0.009);
        rect(g, yellow, 0.326, 0.385, 0.276, 0.063);
      });
      path('M-.518 .362 V.307 L-.541 .319 -.511 .283 -.481 .319 -.503 .307 V.362Z', yellow);
      swoosh(surface, g, -0.31, 0.669, 0.68, 0.259);
      corners();
      g.restore();
      const rearText = (str, x, y, w, h, col) => label(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, true);
      rearText('SUBARU', 0.008, 0.654, 0.322, 0.053, yellow);
      rearText('SUBARU RALLYE 98', -0.266, 0.504, 0.532, 0.035, yellow);
      label(g, '98·IN 6043', X(-0.222), Y(0.353), (0.441 * 256) / 1.84, 20, black);
      for (const s of [-1, 1]) rearText('PIRELLI', 0.464 * s - 0.126, 0.394, 0.252, 0.045, red);
    });
  tile(imprezaTiles.wheel, 128, (g) => {
    g.translate(64, 64);
    function disc(r, col, x = 0, y = 0) {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fillStyle = col;
      g.fill();
    }
    disc(66, '#101119');
    disc(60, '#272832');
    disc(56, '#1c1c25');
    disc(50, '#121319');
    disc(46, '#9b6829');
    disc(44, '#ffe182');
    disc(42, '#ba8132');
    disc(39, '#171722');
    disc(33, '#44444a');
    disc(29, '#303039');
    disc(23, '#161820');
    for (let i = 0; i < 6; i++) {
      g.rotate(TAU / 6);
      poly(g, '#946023', -9, -42, 10, -42, 7, -31, 10, -10, -10, -10, -7, -31);
      poly(g, '#e4ad43', -9, -41, 8, -41, 5, -31, 7, -10, -9, -10, -6, -31);
      poly(g, '#ffe899', -9, -41, -5, -41, -4, -27, -6, -10, -9, -10, -6, -31);
    }
    disc(16, '#f9ce65');
    disc(13, '#c38d39');
    disc(7, '#704a24');
    disc(5, black);
    for (let i = 0; i < 5; i++) {
      g.rotate(TAU / 5);
      disc(2.4, black, 0, 10);
      disc(1.05, '#ece8dc', 0, 10);
    }
  });
}
