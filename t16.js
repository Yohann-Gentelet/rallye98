'use strict';
// Peugeot 205 Turbo 16 Evolution 2. Keep the 2.54 m wheelbase from drive.js.
// The engine cover, intakes and flared rear quarters lift as a single panel.
const t16Tiles = shellTiles(94),
  t16Axle = 1.27;
const t16Sections = [
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  [-1.789, 0.854, 0.365, 0.55, 0.81, 0.785, 0.478, 0.812, 0.818, -0.023, 0.787, 0.803, 0.697, 0.81],
  [-1.756, 0.887, 0.35, 0.573, 0.842, 0.798, 0.614, 0.837, 0.843, -0.021, 0.787, 0.825, 0.716, 0.833],
  [-1.681, 0.905, 0.334, 0.642, 0.849, 0.81, 0.652, 0.889, 0.901, -0.024, 0.798, 0.846, 0.725, 0.871],
  [-1.582, 0.913, 0.29, 0.715, 0.843, 0.822, 0.647, 0.974, 0.989, -0.025, 0.795, 0.876, 0.717, 0.929],
  [-1.407, 0.921, 0.242, 0.751, 0.831, 0.84, 0.639, 1.116, 1.133, -0.021, 0.775, 0.961, 0.709, 1.062],
  [-1.27, 0.922, 0.223, 0.759, 0.827, 0.85, 0.633, 1.221, 1.243, -0.016, 0.764, 1.006, 0.692, 1.158],
  [-1.164, 0.922, 0.211, 0.76, 0.822, 0.856, 0.631, 1.286, 1.312, -0.012, 0.755, 1.048, 0.686, 1.223],
  [-1.069, 0.921, 0.199, 0.76, 0.816, 0.858, 0.628, 1.307, 1.334, 0, 0.751, 1.047, 0.676, 1.243],
  [-0.903, 0.917, 0.186, 0.755, 0.807, 0.858, 0.627, 1.314, 1.341, 0, 0.747, 1.051, 0.673, 1.25],
  [-0.835, 0.914, 0.182, 0.75, 0.799, 0.857, 0.626, 1.315, 1.342, 0, 0.746, 1.05, 0.672, 1.25],
  [-0.66, 0.899, 0.177, 0.739, 0.794, 0.853, 0.625, 1.316, 1.343, 0, 0.744, 1.046, 0.672, 1.25],
  [-0.516, 0.853, 0.176, 0.709, 0.788, 0.851, 0.626, 1.317, 1.344, 0, 0.74, 1.045, 0.671, 1.252],
  [-0.467, 0.81, 0.176, 0.647, 0.784, 0.85, 0.627, 1.317, 1.344, 0, 0.739, 1.043, 0.673, 1.252],
  [-0.345, 0.802, 0.177, 0.594, 0.78, 0.847, 0.627, 1.316, 1.343, 0, 0.738, 1.043, 0.674, 1.251],
  [0, 0.802, 0.177, 0.585, 0.781, 0.843, 0.632, 1.305, 1.333, 0, 0.74, 1.042, 0.679, 1.239],
  [0.126, 0.805, 0.178, 0.588, 0.782, 0.84, 0.64, 1.29, 1.318, 0.005, 0.742, 1.03, 0.684, 1.224],
  [0.193, 0.807, 0.179, 0.592, 0.783, 0.839, 0.65, 1.258, 1.29, 0.012, 0.747, 1.014, 0.693, 1.193],
  [0.429, 0.812, 0.178, 0.618, 0.786, 0.836, 0.694, 1.087, 1.122, 0.034, 0.754, 0.955, 0.724, 1.047],
  [0.626, 0.824, 0.177, 0.687, 0.791, 0.835, 0.734, 0.941, 0.974, 0.052, 0.77, 0.884, 0.748, 0.923],
  [0.748, 0.865, 0.176, 0.734, 0.803, 0.833, 0.748, 0.855, 0.888, 0.049, 0.79, 0.843, 0.767, 0.85],
  [0.867, 0.902, 0.173, 0.746, 0.822, 0.826, 0.535, 0.849, 0.867, 0.02, 0.78, 0.845, 0.703, 0.848],
  [1.046, 0.919, 0.172, 0.747, 0.837, 0.817, 0.513, 0.834, 0.852, 0.01, 0.79, 0.835, 0.701, 0.835],
  [1.27, 0.921, 0.171, 0.74, 0.844, 0.797, 0.511, 0.813, 0.832, 0.011, 0.793, 0.817, 0.705, 0.816],
  [1.492, 0.918, 0.17, 0.707, 0.851, 0.775, 0.501, 0.794, 0.807, 0.015, 0.805, 0.797, 0.706, 0.794],
  [1.657, 0.906, 0.169, 0.63, 0.848, 0.75, 0.481, 0.773, 0.784, 0.02, 0.805, 0.774, 0.706, 0.77],
  [1.774, 0.895, 0.168, 0.553, 0.841, 0.724, 0.462, 0.752, 0.761, 0.021, 0.798, 0.753, 0.691, 0.747],
  [1.826, 0.864, 0.17, 0.539, 0.833, 0.706, 0.425, 0.735, 0.744, 0.025, 0.79, 0.732, 0.693, 0.729],
];

const t16Profile = {
  ...coupeProfile({
    arch: 0.381,
    glass: [-1.756, 0.748],
    chin: false,
    nose: [0.056, 0.087, 0.089, 0.033],
    tail: [-0.084, -0.093, -0.092, -0.033],
    lift: [0, 0, 0, 0],
  }),
  ring(c, low, s) {
    const { hw, xb, yb, xe, ye, yc, cz, v } = c,
      z = v[0],
      shoulder = max(c.ym, low + 0.014),
      nose = clamp((z - 1.66) / 0.166, 0, 1),
      tail = clamp((-z - 1.656) / 0.133, 0, 1),
      point = (x, y, n = 0, r = 0) => [s * x, y, z + nose * n - tail * r],
      top = (x, y) => [s * x, y, z + cz * (1 - (x / xb) ** 3)];
    // The door skin stops short of the rear wing. Fold its trailing edge
    // inward between the sill and the shoulder to form the air duct.
    const duct = clamp(min((z + 0.835) / 0.071, (-z - 0.486) / 0.153), 0, 1);
    return [
      point(hw - 0.017, low, 0.018, 0.061),
      point(hw - 0.055 * duct, mix(low, shoulder, 0.52), 0.058, 0.064),
      point(hw - 0.085 * duct, shoulder - 0.019, 0.062, 0.063),
      point(mix(hw, xb, 0.18), shoulder + 0.009),
      top(xb, yb),
      top(v[10], v[11]),
      top(v[12], v[13]),
      top(xe, ye),
      top(xe * 0.76, mix(ye, yc, 0.8)),
      top(0, yc),
    ];
  },
};

function t16(render) {
  const { m, lamp, loft, exhaust, dim } = shell({
    table: t16Sections,
    axle: t16Axle,
    tiles: t16Tiles,
    profile: t16Profile,
    frontCap: [0.81, 0.71],
  });
  const white = 0xf5f6fa,
    black = 0x10121a;
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = (k) => dim(white, k * (s < 0 ? 1 : 0.86));
    // Swept dive planes in front of the wheels, with turned-up outer edges.
    const fin = [
      [1.661, 0.851, 0.91, 0.37, 0.443],
      [1.829, 0.764, 0.961, 0.293, 0.361],
      [1.95, 0.584, 0.948, 0.269, 0.291],
      [2.013, 0.594, 0.892, 0.259, 0.271],
      [2.035, 0.651, 0.802, 0.257, 0.26],
    ].map(([z, x, w, y, h]) => [p(x, y, z), p(w, h, z), p(w, h - 0.021, z), p(x, y - 0.021, z)]);
    loft(fin, [white, shade(0.77), shade(0.55), shade(0.82)]);
    m.quad(...fin.at(-1), shade(0.86));
    // Vertical fences turn up along the outer edges of the dive planes.
    m.tri(fin[0][1], fin[1][1], p(0.94, 0.412, 1.815), shade(0.83));
    m.tri(fin[1][1], fin[2][1], p(0.94, 0.412, 1.815), shade(0.88));
    // Blue rocker extension and the forward-facing mouth of the side scoop.
    const skirt = [
      [-0.893, 0.919],
      [-0.784, 0.934],
      [-0.66, 0.922],
      [-0.516, 0.874],
      [-0.482, 0.835],
      [0.567, 0.837],
      [0.728, 0.871],
      [0.876, 0.902],
    ].map(([z, x]) => [p(x - 0.071, 0.292, z), p(x, 0.25, z), p(x - 0.015, 0.151, z), p(x - 0.121, 0.149, z)]);
    loft(skirt, [0x369ed0, 0x227eae, 0x112f53, 0x144365]);
    m.quad(...skirt[0], 0x14345a);
    m.quad(...skirt.at(-1), 0x14345a);
    const lip = [p(0.919, 0.5, -0.766), p(0.919, 0.726, -0.842), p(0.797, 0.726, -0.538), p(0.81, 0.496, -0.473)];
    const inner = [p(0.898, 0.514, -0.752), p(0.898, 0.708, -0.815), p(0.795, 0.708, -0.552), p(0.813, 0.514, -0.502)];
    loft([lip, inner], [0x1b2b50, 0x13182b, 0x1e4581, 0x3c88b6]);
    m.quad(...inner, black);
    for (let i = 1; i < 4; i++) {
      const t = i / 4;
      m.quad(
        p(0.898, 0.514 + 0.194 * t, -0.752 - 0.063 * t),
        p(0.813, 0.514 + 0.194 * t, -0.502 - 0.05 * t),
        p(0.813, 0.523 + 0.194 * t, -0.502 - 0.05 * t),
        p(0.898, 0.523 + 0.194 * t, -0.752 - 0.063 * t),
        0x293748,
      );
    }
    m.quad(lip[0], lip[1], p(0.915, 0.738, -0.875), p(0.914, 0.457, -0.82), 0x2864a0);
    // Bullet mirrors on small triangular bases.
    const mirror = [
      [0.755, 0.824, 0.915, 0.474, 0.605],
      [0.853, 0.825, 0.963, 0.492, 0.628],
      [0.919, 0.845, 0.946, 0.504, 0.612],
      [0.94, 0.869, 0.918, 0.522, 0.576],
    ].map(([x, y, h, r, f]) => [p(x, y, r), p(x, y, f), p(x, h, f), p(x, h, r)]);
    loft(mirror, [black, 0x202431, 0x343b47, black]);
    m.quad(...mirror.at(-1), 0x252731);
    m.quad(p(0.823, 0.843, 0.48), p(0.84, 0.938, 0.483), p(0.912, 0.92, 0.494), p(0.912, 0.857, 0.494), 0x7d99b2);
    // A pair of narrow stays tie the black wing to the sloping engine lid.
    const stay = (y, z) => [p(0.602, y, z), p(0.619, y, z), p(0.619, y, z + 0.016), p(0.602, y, z + 0.016)];
    loft([stay(1.109, -1.421), stay(1.379, -1.46)], [0xacc5df, 0x424652, 0x8c9fbc, black]);
    m.box(0.611 * s, 1.137, -1.417, 0.058, 0.031, 0.062, black);
    const tip = [
      [-0.941, 0.621, 0.703, 1.294, 1.315],
      [-1.137, 0.611, 0.746, 1.266, 1.345],
      [-1.353, 0.658, 0.757, 1.316, 1.386],
      [-1.511, 0.688, 0.744, 1.375, 1.418],
      [-1.549, 0.699, 0.729, 1.403, 1.42],
    ].map(([z, x, w, y, h]) => [p(x, y, z), p(w, y + 0.012, z), p(w, h, z), p(x, h, z)]);
    loft(tip, [black, 0x20212a, 0x383c46, black]);
    m.quad(...tip.at(-1), black);
    // Lower engine guard and transverse shaft visible below the rear valance.
    const guard = [
      [-1.872, 0.376, 0.267],
      [-1.818, 0.34, 0.201],
      [-1.692, 0.263, 0.159],
      [-1.341, 0.225, 0.161],
    ].map(([z, y, b]) => [p(0.083, y, z), p(0.398, y, z), p(0.386, b, z), p(0.085, b, z)]);
    loft(guard, [0x3784ba, 0x13456e, 0x1d3d5a, black]);
    m.quad(...guard[0], 0x327caf);
    m.box(0.49 * s, 0.281, -1.48, 0.46, 0.045, 0.059, 0x313442);
  }
  // Map the underside and top of the blade to the same lettering in the
  // unused strip behind the hatch on the rear top tile.
  const wing = (x, z, b, t) => [
    [-x, b, z],
    [x, b, z],
    [x, t, z],
    [-x, t, z],
  ];
  const a = wing(0.668, -1.102, 1.286, 1.334),
    b = wing(0.713, -1.537, 1.378, 1.414);
  m.quad(a[0], a[1], b[1], b[0], 0xb8bdc9, t16Tiles.top, 0.82, 0.133, 0.09, 0.856);
  m.quad(b[3], b[2], a[2], a[3], 0xffffff, t16Tiles.top, 0.82, 0.133, 0.09, 0.856);
  m.quad(...a, black);
  m.quad(...b, 0x252732);
  m.quad(a[0], a[3], b[3], b[0], black);
  m.quad(a[1], a[2], b[2], b[1], black);
  m.box(0, 1.345, -0.15, 0.054, 0.03, 0.063, black);
  m.box(0, 1.552, -0.15, 0.012, 0.391, 0.012, 0x22232c);
  m.box(0, 0.271, -1.616, 1.29, 0.163, 0.266, 0x181821);
  exhaust(0, 0.266, -1.639, -1.942, 0x99b3ce);
  return assembleCar(render, m, lamp, t16Tiles.wheel);
}

const t16Red = '#eb2331',
  t16Navy = '#182665',
  // Keep the badges below the warm-white headlamp threshold in render.js.
  t16Yellow = '#f5d622',
  t16Blue = '#299bd5',
  t16Ink = '#121421',
  t16White = '#fafcff';
// Paint metal separately from lamps, window seals and the white rally board.
function t16Paint(tile, paint, ink = t16Ink) {
  const kit = paintKit(tile, t16Tiles);
  function metal(hex) {
    if (!paint) return hex;
    const n = parseInt(hex.slice(1), 16);
    return 'rgb(' + paint(n >> 16, (n >> 8) & 255, n & 255).join(',') + ')';
  }
  kit.sides((c) => {
    const { g, T } = c;
    g.save();
    const { path, oval, gradient } = coupeSurface(c);
    rect(
      g,
      gradient(0.17, 0.883, ...['#8e96a9', '#dbdce3', '#eff1f6', '#cfd3dd', '#f2f4f8', '#ffffff', '#eef1f8'].map(metal)),
      -2.2,
      0.09,
      4.4,
      1.42,
    );
    // Nested Peugeot Talbot Sport ribbons, interrupted by the door.
    path('M-1.446 .51 L-1.585 .757 Q-1.615 .84 -1.479 .836 Q-.834 .829 -.478 .77 L-.47 .642 Z', t16Red);
    path('M-1.372 .514 L-1.416 .748 Q-1.434 .809 -1.332 .804 L-.482 .759 -.427 .489Z', t16Navy);
    path('M-1.101 .543 L-1.174 .706 Q-1.203 .775 -1.119 .772 L-.476 .742 -.464 .641Z', t16Yellow);
    path(
      'M-1.063 .528 L-1.122 .693 Q-1.144 .748 -1.057 .747 L-.473 .721 -.243 .257 H-1.031Z',
      gradient(0.27, 0.741, '#1c518a', t16Blue, '#328ac5'),
    );
    path('M.539 .802 L1.217 .799 Q1.319 .792 1.433 .647 L.913 .405Z', t16Red);
    path('M.566 .778 L1.023 .776 Q1.13 .775 1.235 .62 L.928 .394Z', t16Navy);
    path('M.61 .722 H.847 Q.904 .722 .944 .676 L1.127 .485 .915 .386Z', t16Yellow);
    path('M.633 .697 H.824 Q.88 .698 .924 .652 L1.044 .521 .925 .18Z', t16Blue);
    path('M-1.04 .227 L-.49 .288 H.722 L.964 .214 V.107 H-1.033Z', '#2175a9');
    // The intake faces forward, just behind the trailing edge of the door.
    path('M-.846 .736 L-.531 .711 -.466 .496 -.771 .495Z', '#0a1020');
    path('M-.807 .714 L-.56 .695 -.498 .511 -.742 .512Z', '#142637');
    for (let i = 0; i < 7; i++) {
      g.save();
      g.translate(0.024 * i, 0);
      path('M-.781 .694 L-.727 .524', null, '#3b4e60', 0.008);
      g.restore();
    }
    path('M-.845 .734 L-.774 .49 -.463 .49', null, '#76bfe9', 0.009);
    // Black seals and the small sliding polycarbonate side window.
    const glass = gradient(0.853, 1.282, '#0b1322', '#23334b', '#475364');
    path('M-.99 .875 Q-1.054 .884 -1.026 1.027 L-1.006 1.266 -.523 1.286 -.489 .866Z', glass, t16Ink, 0.023);
    path('M-.431 .87 L-.46 1.286 Q.062 1.296 .152 1.247 L.601 .902 .598 .858Z', glass, t16Ink, 0.023);
    path('M-.978 1.154 L-.932 1.266 -.664 1.27 -.855 .885 -1 .89 M-.19 .88 L-.024 1.27 .092 1.26 -.076 .88', '#c5def920');
    path('M-.996 1.006 L-.522 1.258 M-.343 .879 L-.437 1.251', null, '#808998', 0.032);
    path('M-.28 .879 L-.259 1.16 Q-.23 1.213 -.114 1.178 L-.081 1.11 .067 1.006 .093 .876Z', t16Ink);
    path('M-.185 .928 L-.178 1.151 H.209 V.924Z', '#69829a46', '#929ba8', 0.008);
    path('M-.197 .922 H.251 M-.19 1.16 H.247 M.104 1.15 V.937', null, '#111a28', 0.016);
    path('M.166 1.224 L.503 .955 .42 .938', '#b6d2e526');
    path(
      'M-.49 1.311 L-.463 .823 -.395 .303 Q-.373 .27 -.327 .27 H.69 L.761 .298 .738 .667 .678 .841 .137 1.275',
      null,
      '#222431b5',
      0.011,
    );
    path('M-.501 1.306 L-.478 .83 M-.422 .839 H.635', null, '#ffffffaa', 0.009);
    oval(-0.45, 0.689, 0.048, 0.029, '#474e5b');
    oval(-0.443, 0.698, 0.05, 0.024, metal('#e6e9ef'));
    // Sponsors and the game's own start number.
    rect(g, '#0b1937', -0.884, 0.38, 0.43, 0.08);
    rect(g, '#a4a8ae', -0.274, 0.306, 0.559, 0.497);
    rect(g, t16White, -0.263, 0.328, 0.537, 0.464);
    rect(g, t16Red, -0.263, 0.691, 0.537, 0.066);
    rect(g, t16Navy, -0.263, 0.757, 0.537, 0.047);
    path('M-.941 .538 L.945 .515', null, '#20253542', 0.016);
    path('M-.925 .524 L.945 .504', null, '#ffffff84', 0.011);
    // Scallop marks on the rear pillars and front wings.
    for (const [x, y, r] of [
      [-1.243, 1.034, 0.078],
      [1.612, 0.662, 0.069],
    ]) {
      g.save();
      g.translate(x, y);
      g.scale(r, r);
      path('M-.906 -.192 A.925 .925 0 1 0 .906 -.192 L.602 -.764 H-.602Z', t16Yellow, '#be1f26', 0.146);
      for (let j = -2; j <= 2; j++) {
        const a = j * 0.49;
        path('M0 -.57 L' + 0.85 * sin(a) + ' ' + 0.87 * cos(a), null, '#da2926', 0.087);
      }
      g.restore();
    }
    // Wrap the rear lights, amber indicators and bumper seams around the ends.
    path('M-1.8 .554 L-1.688 .558 -1.706 .719 -1.8 .724Z', '#671722', t16Ink);
    rect(g, '#f16920', -1.808, 0.57, 0.068, 0.134);
    path(
      'M-1.907 .551 L-1.654 .55 M-1.91 .475 L-1.661 .468 M1.678 .543 L1.967 .546 M1.687 .422 L1.948 .42',
      null,
      '#2525318c',
      0.011,
    );
    path(
      'M1.846 .546 L1.77 .562 1.738 .703 1.841 .712Z',
      gradient(0.545, 0.705, '#953511', '#ff932b', '#cc4919'),
      '#672917',
      0.009,
    );
    for (const hub of [-t16Axle, t16Axle]) {
      g.save();
      g.translate(hub, 0.326);
      path('M-.385 -.16 V0 A.385 .385 0 0 0 .385 0 V-.16', null, '#11121d', 0.02);
      path('M-.407 -.11 V0 A.407 .407 0 0 0 .407 0 V-.11', null, '#52526060', 0.015);
      path('M-.421 -.04 V0 A.421 .421 0 0 0 .421 0 V-.04', null, '#ffffff65', 0.009);
      g.restore();
    }
    g.restore();
    T('A. VIRTA', -0.959, 0.907, 0.364, 0.051, t16White);
    T('MICHELIN', -1.393, 0.903, 0.298, 0.045, ink);
    T('BILSTEIN', -0.837, 0.395, 0.348, 0.046, t16White);
    T('FACOM', -0.702, 0.329, 0.265, 0.033, t16White);
    T('RALLYE 98', -0.198, 0.765, 0.398, 0.032, t16White);
    T('PEUGEOT', -0.197, 0.706, 0.391, 0.041, t16White);
    T('2', -0.11, 0.375, 0.228, 0.273, t16Ink);
  });
  t16Top(kit, metal, ink);
  t16Front(kit, metal, ink);
  t16Rear(kit, metal, ink, paint ? t16White : t16Red);
  if (!paint) t16Wheel(tile);
}

function t16Top(kit, metal, ink) {
  kit.tops((c) => {
    const { g, X, Y, sx, front } = c;
    g.save();
    const { path, oval, gradient, pair } = coupeSurface(c);
    const surface = g.createLinearGradient(-0.915, 0, 0.915, 0);
    ['#959ead', '#fefefe', '#e9ecf2', '#fafafd', '#f6f7fa', '#ffffff', '#a6acb9'].forEach((col, i) =>
      surface.addColorStop(i / 6, metal(col)),
    );
    rect(g, surface, -0.92, -2.2, 1.84, 4.4);
    if (front) {
      // A shallow radiator exit in the bonnet with the four offset ribbons.
      path('M-.583 .971 L-.417 1.429 H.417 L.583 .971Z', gradient(0.98, 1.42, ...['#838d9f', '#cad0da', '#f3f4f7'].map(metal)));
      path('M-.587 .968 H.587 L.512 1.021 H-.512Z', '#263040');
      path('M.088 1.425 Q.044 1.171 -.068 .99 H-.555 Q-.384 1.192 -.336 1.425Z', t16Red);
      path('M-.044 1.425 Q-.078 1.198 -.176 .99 H-.562 Q-.416 1.24 -.336 1.425Z', t16Navy);
      path('M-.17 1.425 Q-.183 1.21 -.282 .99 H-.574 Q-.396 1.16 -.336 1.425Z', t16Yellow);
      path('M-.213 1.425 Q-.235 1.19 -.34 .99 H-.58 Q-.41 1.16 -.336 1.425Z', t16Blue);
      pair(() => {
        path('M.705 .81 L.696 1.685 .68 1.842', null, '#424857', 0.01);
        path('M.687 1.74 L.393 1.741 .364 1.851 .701 1.851Z', '#2e353e');
        path('M.703 1.723 L.414 1.725 .394 1.754 .68 1.758Z', metal('#e1e4eb'));
        oval(0.68, 1.475, 0.027, 0.035, '#757e8e');
        oval(0.68, 1.475, 0.014, 0.021, t16Ink);
      });
      path('M-.618 .156 Q0 .126 .618 .156 L.718 .788 Q0 .851 -.718 .788Z', t16Ink);
      path('M-.598 .263 H.598 L.689 .765 Q0 .809 -.689 .765Z', gradient(0.254, 0.798, '#465060', '#23324c', '#101725'));
      pair(() => {
        path('M.437 .787 L-.292 .258 -.368 .258 .364 .784Z', '#717989');
        path('M.1 .78 L.124 .495 Q.19 .408 .341 .446 L.397 .501 .445 .776Z', '#0a101d');
        path('M.606 .763 L.45 .266 .54 .266 .665 .76Z', '#d4e5ef22');
      });
      path('M-.635 .281 Q0 .242 .635 .281 L.617 .151 Q0 .108 -.617 .151Z', t16Navy);
      path('M-.539 .764 L-.038 .712 M.03 .764 L.576 .724', null, '#090d17', 0.018);
    } else {
      path('M-.604 -1.152 L.604 -1.152 .621 -1.58 Q.622 -1.627 .551 -1.636 H-.551 Q-.622 -1.627 -.621 -1.58Z', t16Ink);
      path('M-.574 -1.185 H.574 L.586 -1.594 H-.586Z', gradient(-1.6, -1.19, '#182232', '#3f495a', '#111925'));
      path('M-.459 -1.58 L.331 -1.179 H.424 L-.37 -1.59Z', '#828a96');
      pair(() => {
        path('M.57 -1.206 L.392 -1.181 .123 -1.6 .589 -1.6Z', '#0e1321af');
        path('M.626 -1.681 L.649 -1.785', null, '#6a7282', 0.009);
        path('M.554 -1.534 L.391 -1.197 .469 -1.191 .586 -1.447Z', '#d1edff1b');
      });
      rect(g, '#0e11185e', -0.649, -1.47, 1.298, 0.313);
      rect(g, t16White, -0.222, -0.858, 0.444, 0.51);
      rect(g, t16Red, -0.222, -0.431, 0.444, 0.082);
      // Both wing faces sample this strip outside the clamshell.
      rect(g, gradient(-2.2, -1.853, '#13151e', '#373944', '#11121c'), -0.92, -2.2, 1.84, 0.347);
    }
    g.restore();
    if (front) {
      kit.turned(g, 'PEUGEOT TALBOT SPORT', X(0), Y(0.207), 1.094 * sx, 10, t16White);
      kit.turned(g, 'Shell', X(0), Y(1.604), 0.758 * sx, 22, ink);
    } else {
      label(g, 'RALLYE 98', X(-0.174), Y(-0.414), 0.351 * sx, 6, t16White, true);
      label(g, '2', X(-0.127), Y(-0.812), 0.254 * sx, 39, t16Ink, true);
      label(g, 'PEUGEOT', X(-0.426), Y(-2.098), 0.852 * sx, 16, t16White, true);
    }
  });
}
function t16Front(kit, metal, ink) {
  kit.face(t16Tiles.front, 0.81, 0.71, (c) => {
    const { g, X, Y } = c;
    g.save();
    const { gradient, path, pair, corners } = coupeSurface(c);
    rect(
      g,
      gradient(0.17, 0.744, ...['#a1a7b5', '#eef0f4', '#c9ced7', '#ffffff', '#d5d8e0', '#fefeff'].map(metal)),
      -0.92,
      0.1,
      1.84,
      0.71,
    );
    path('M-.389 .542 H.389 L.432 .714 H-.432Z', t16Ink);
    for (let i = 0; i < 3; i++) {
      const w = 0.384 + 0.013 * i;
      rect(g, metal('#9ca3af'), -w, 0.576 + i * 0.05, 2 * w, 0.025);
      rect(g, metal('#ffffff'), -w, 0.582 + i * 0.05, 2 * w, 0.019);
    }
    rect(g, t16Ink, -0.052, 0.584, 0.104, 0.101);
    // Upright lion on the centre of the grille.
    path(
      'M-.034 .657 L-.018 .672 .003 .67 .016 .636 .029 .653 .024 .668 .039 .655 .031 .626 .014 .62 .034 .597 .018 .597 -.002 .616 -.024 .593 -.04 .598 -.013 .621 -.028 .634 -.038 .633 -.035 .645 -.004 .636 -.011 .655Z',
      '#e7e8ee',
    );
    path('M-.915 .536 H.915 M-.91 .414 H.91', null, '#4e515d', 0.01);
    rect(g, '#262934', -0.395, 0.437, 0.79, 0.06);
    rect(g, '#0d1016', -0.37, 0.45, 0.74, 0.035);
    path(
      'M-.524 .248 L-.484 .402 H.484 L.524 .248Z',
      gradient(0.246, 0.403, '#a8a6a4', '#626366', '#8b8b8b'),
      metal('#ffffff'),
      0.015,
    );
    for (let i = -22; i <= 22; i++) rect(g, '#20222c77', i * 0.021, 0.254, 0.006, 0.138);
    for (let i = 0; i < 7; i++) rect(g, '#e0e3e955', -0.475, 0.259 + i * 0.021, 0.95, 0.005);
    rect(g, t16Ink, -0.16, 0.172, 0.32, 0.058);
    pair(() => {
      path('M.372 .545 L.417 .722 .72 .72 .739 .544Z', '#12131b');
      path('M.391 .555 L.436 .696 .706 .695 .711 .556Z', gradient(0.554, 0.695, '#85858a', '#fff2c7', '#c7cad0'));
      path('M.418 .577 L.455 .677 H.667 L.686 .577Z', '#ffedb9');
      path('M.471 .581 L.491 .666 .621 .663 .633 .582Z', '#fffbe7');
      for (let i = 0; i < 11; i++) rect(g, '#77766d48', 0.452 + i * 0.021, 0.568, 0.006, 0.11);
      path('M.72 .704 L.791 .698 .816 .55 .732 .55Z', gradient(0.55, 0.704, '#af3917', '#fa8420', '#d55317'), '#4b3533');
      path('M.747 .677 L.754 .572', null, '#f4d080', 0.011);
      path('M.611 .235 L.76 .378 .82 .384', null, '#6f7584', 0.009);
    });
    corners();
    g.restore();
    const text = (str, x, y, w, h, col) => kit.word(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, true);
    text('PEUGEOT', -0.414, 0.272, 0.828, 0.104, t16Ink);
    text('205 T16', -0.128, 0.185, 0.256, 0.034, t16White);
    for (const s of [-1, 1]) text('MICHELIN', s * 0.614 - 0.183, 0.438, 0.366, 0.054, ink);
  });
}

function t16Rear(kit, metal, ink, badge) {
  for (const lit of [false, true])
    kit.face(lit ? t16Tiles.lit : t16Tiles.rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const { gradient, path, pair, corners } = coupeSurface(c);
      const lens = 'M.596 .637 L.604 .702 H.739 V.57 H.679 V.637Z';
      if (lit) {
        pair(() => path(lens, gradient(0.565, 0.702, '#ff261d', '#ff5e30', '#ffb380', '#ff2616')));
        g.restore();
        return;
      }
      rect(
        g,
        gradient(0.347, 0.815, ...['#acb3bf', '#e3e5e9', '#fafbfc', '#b8bec9', '#f6f7fa', '#ffffff'].map(metal)),
        -0.92,
        0.15,
        1.84,
        0.9,
      );
      // Four body-coloured slats across the engine outlet. Only the horizontal
      // bars carry the diagonal colours, leaving the space behind them open.
      rect(g, t16Ink, -0.585, 0.546, 1.17, 0.179);
      for (let i = 0; i < 4; i++) {
        const y = 0.552 + 0.046 * i;
        rect(g, metal('#f4f4f6'), -0.59, y, 1.18, 0.023);
        g.save();
        g.translate(-0.348 + 0.031 * i, y);
        for (const [x, w, col] of [
          [0, 0.087, t16Red],
          [0.087, 0.174, t16Navy],
          [0.261, 0.045, t16Yellow],
          [0.306, 0.209, t16Blue],
        ]) {
          g.save();
          g.translate(x, 0);
          path('M0 0 L.016 .023 H' + (w + 0.016) + ' L' + w + ' 0Z', col);
          g.restore();
        }
        g.restore();
      }
      path('M-.92 .536 H.92 M-.906 .462 H-.304 L-.28 .484 H.28 L.304 .462 H.906', null, '#3b3e498c', 0.012);
      path('M-.306 .374 V.463 L-.275 .487 H.275 L.306 .463 V.374Z', metal('#9ca1aa'));
      rect(g, t16Ink, -0.261, 0.38, 0.522, 0.092);
      pair(() => {
        path('M.576 .555 L.593 .718 .801 .723 .812 .554Z', '#4e131a', t16Ink);
        path('M.589 .563 L.602 .704 H.747 V.563Z', '#a31228');
        path(lens, gradient(0.567, 0.707, '#9b121b', '#e51a2a', '#fb4636', '#aa1021'));
        rect(g, '#ff8773', 0.616, 0.68, 0.096, 0.008);
        rect(g, '#971b24', 0.664, 0.64, 0.009, 0.063);
        path('M.596 .574 L.598 .627 H.662 V.574Z', gradient(0.574, 0.626, '#948691', '#f2eade', '#c2b9bc'));
        path('M.747 .564 V.711 H.794 L.801 .564Z', gradient(0.56, 0.71, '#a93e1a', '#ff8022', '#dc4a1f'));
        rect(g, '#ffc075', 0.758, 0.594, 0.008, 0.102);
      });
      corners();
      g.restore();
      const text = (str, x, y, w, h, col) => kit.word(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col);
      text('PEUGEOT', -0.608, 0.746, 0.459, 0.048, ink);
      text('205 turbo 16', 0.103, 0.746, 0.501, 0.049, badge);
      text('205 T16', -0.186, 0.395, 0.372, 0.059, t16White);
      for (const s of [-1, 1]) text('MICHELIN', s * 0.561 - 0.168, 0.391, 0.336, 0.045, ink);
    });
}
function t16Wheel(tile) {
  tile(t16Tiles.wheel, 128, (g) => {
    g.translate(64, 64);
    const disc = (r, col, x = 0, y = 0) => {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fillStyle = col;
      g.fill();
    };
    disc(65, '#11111a');
    disc(61, '#2c2d34');
    disc(58, '#22232b');
    disc(50, '#13141b');
    disc(44, '#90929d');
    disc(42, '#fafbfa');
    disc(39, '#c7cbd4');
    disc(37, '#191b25');
    disc(27, '#474854');
    // Eight thick cast spokes with flared roots and a four-bolt hub.
    for (let i = 0; i < 8; i++) {
      g.rotate(TAU / 8);
      poly(g, '#959eaf', -8, -38, 9, -38, 6, -32, 8, -16, -8, -16, -6, -31);
      poly(g, '#f8f8f9', -8, -38, 7, -38, 4, -32, 5, -19, -8, -17, -5, -31);
    }
    disc(21, '#f6f6f7');
    disc(18, '#c4c7cf');
    disc(14, '#ebeef4');
    disc(8, '#92949e');
    disc(6, '#1c1d26');
    disc(3, '#9a989b');
    for (let i = 0; i < 4; i++) {
      g.rotate(TAU / 4);
      disc(3.4, '#373740', 0, 12);
      disc(1.7, '#c2c2c4', 0, 12);
    }
  });
}
