'use strict';
// Martini Delta HF Integrale Evoluzione, 1992 1000 Lakes. Keep the game’s
// axle centres. The wings step out from the five-door shell below the belt.
const deltaTiles = { ...shellTiles(33), spoiler: 43, lens: 44 },
  deltaAxle = 1.24;
const deltaSections = [
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  [-1.855, 0.829, 0.224, 0.52, 0.801, 0.923, 0.47, 0.949, 0.951, -0.034, 0.747, 0.939, 0.646, 0.946],
  [-1.796, 0.865, 0.202, 0.539, 0.817, 0.948, 0.639, 0.969, 0.979, -0.023, 0.773, 0.954, 0.701, 0.966],
  [-1.687, 0.891, 0.178, 0.59, 0.825, 0.963, 0.657, 1.055, 1.075, -0.022, 0.789, 0.981, 0.706, 1.026],
  [-1.577, 0.918, 0.172, 0.677, 0.826, 0.968, 0.654, 1.145, 1.163, -0.02, 0.779, 1.026, 0.701, 1.116],
  [-1.371, 0.92, 0.17, 0.735, 0.825, 0.963, 0.649, 1.302, 1.326, -0.014, 0.771, 1.083, 0.69, 1.256],
  [-1.24, 0.92, 0.168, 0.75, 0.822, 0.959, 0.651, 1.383, 1.409, -0.007, 0.77, 1.094, 0.683, 1.307],
  [-1.158, 0.92, 0.167, 0.747, 0.819, 0.956, 0.655, 1.403, 1.43, 0, 0.769, 1.097, 0.681, 1.308],
  [-0.969, 0.918, 0.166, 0.711, 0.815, 0.952, 0.655, 1.41, 1.439, 0, 0.77, 1.093, 0.68, 1.313],
  [-0.845, 0.904, 0.164, 0.65, 0.814, 0.95, 0.654, 1.415, 1.444, 0, 0.769, 1.093, 0.68, 1.316],
  [-0.704, 0.867, 0.164, 0.608, 0.812, 0.947, 0.654, 1.417, 1.447, 0, 0.769, 1.092, 0.68, 1.318],
  [-0.512, 0.836, 0.164, 0.592, 0.811, 0.944, 0.653, 1.418, 1.448, 0, 0.768, 1.091, 0.68, 1.319],
  [-0.247, 0.83, 0.164, 0.588, 0.81, 0.94, 0.653, 1.417, 1.447, 0, 0.768, 1.088, 0.68, 1.319],
  [0, 0.83, 0.164, 0.584, 0.809, 0.936, 0.654, 1.41, 1.439, 0, 0.768, 1.083, 0.68, 1.314],
  [0.167, 0.831, 0.164, 0.58, 0.808, 0.933, 0.656, 1.396, 1.425, 0.006, 0.768, 1.077, 0.682, 1.305],
  [0.239, 0.832, 0.164, 0.579, 0.808, 0.93, 0.664, 1.372, 1.401, 0.011, 0.769, 1.068, 0.692, 1.286],
  [0.435, 0.834, 0.165, 0.579, 0.81, 0.926, 0.705, 1.213, 1.246, 0.017, 0.779, 1.019, 0.731, 1.159],
  [0.661, 0.845, 0.165, 0.602, 0.816, 0.921, 0.75, 1.027, 1.058, 0.027, 0.792, 0.957, 0.772, 1.008],
  [0.789, 0.899, 0.166, 0.68, 0.827, 0.918, 0.77, 0.927, 0.954, 0.035, 0.806, 0.922, 0.784, 0.923],
  [0.92, 0.92, 0.166, 0.723, 0.832, 0.904, 0.399, 0.947, 0.953, 0.012, 0.706, 0.909, 0.478, 0.92],
  [1.24, 0.92, 0.166, 0.747, 0.838, 0.874, 0.394, 0.929, 0.937, 0.006, 0.702, 0.882, 0.468, 0.89],
  [1.508, 0.919, 0.166, 0.705, 0.84, 0.842, 0.381, 0.892, 0.899, 0.01, 0.7, 0.852, 0.456, 0.856],
  [1.669, 0.896, 0.166, 0.64, 0.839, 0.824, 0.362, 0.857, 0.865, 0.016, 0.69, 0.832, 0.439, 0.836],
  [1.864, 0.877, 0.167, 0.587, 0.835, 0.806, 0.347, 0.82, 0.824, 0.024, 0.68, 0.812, 0.428, 0.814],
  [1.948, 0.847, 0.17, 0.551, 0.82, 0.791, 0.341, 0.801, 0.804, 0.033, 0.709, 0.795, 0.506, 0.799],
];
const deltaProfile = {
  ...coupeProfile({
    arch: 0.368,
    glass: [-1.796, 0.789],
    chin: false,
    nose: [0.056, 0.065, 0.065, 0.035],
    tail: [-0.045, -0.055, -0.05, -0.042],
    lift: [0.014, 0.004, 0, 0],
  }),
  ring(c, low, s) {
    const { hw, xb, yb, xe, ye, yc, cz, v } = c,
      z = v[0],
      shoulder = max(c.ym, low + 0.014),
      front = clamp((z - 1.68) / 0.268, 0, 1),
      rear = clamp((-z - 1.66) / 0.195, 0, 1),
      // Proud bumpers return round both corners, stepping back under the lights.
      point = (x, y, n = 0, r = 0) => [s * x, y, z + front * n - rear * r],
      top = (x, y) => [s * x, y, z + cz * (1 - (x / xb) ** 3)];
    return [
      point(hw - 0.009, low, 0.012, 0.016),
      point(hw - 0.003, mix(low, shoulder, 0.295), 0.047, 0.063),
      point(hw, mix(low, shoulder, 0.94), 0.055, 0.065),
      point(mix(hw, xb, 0.12), shoulder),
      top(xb, yb),
      top(v[10], v[11]),
      top(v[12], v[13]),
      top(xe, ye),
      top(xe * 0.78, mix(ye, yc, 0.8)),
      top(0, yc),
    ];
  },
};

const deltaNavy = '#102049',
  deltaBlue = '#28aee9',
  deltaRed = '#e81d39',
  deltaBlack = '#121723',
  deltaWhite = '#fffefa';
const deltaBands = [deltaNavy, deltaBlue, deltaNavy, deltaBlue, deltaNavy, deltaRed];

// The 1992 Sportline roundel is drawn at the physical aspect ratio of
// each panel. Turn the whole device, including the lettering, as a unit.
function deltaBadge(g, x, y, w, h, flip = false, turn = false) {
  g.save();
  g.translate(x, y);
  if (flip) g.scale(-1, 1);
  if (turn) g.rotate(PI);
  g.scale(w / 100, h / 100);
  const disc = (r, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
  };
  disc(50, deltaNavy);
  disc(47, '#d7c289');
  disc(46, deltaNavy);
  disc(35, deltaWhite);
  disc(21, '#c6a557');
  disc(19, deltaRed);
  rect(g, '#c6a557', -40, -10, 80, 20);
  rect(g, '#101523', -39, -9, 78, 18);
  label(g, 'MARTINI', -36, 6, 72, 12, deltaWhite);
  for (const [text, sign] of [
    ['SPORTLINE', 1],
    ['RACING', -1],
  ]) {
    for (let j = 0; j < text.length; j++) {
      g.save();
      g.rotate(sign * (j - (text.length - 1) / 2) * 0.21);
      label(g, text[j], -3.7, 3.8 - sign * 40.2, 7.4, 8.2, deltaWhite);
      g.restore();
    }
  }
  g.restore();
}
function deltaShield(g, x, y, w, h, turn = false) {
  g.save();
  g.translate(x, y);
  if (turn) g.rotate(PI);
  g.scale(w / 100, h / 100);
  for (const [r, color] of [
    [1, deltaNavy],
    [0.91, '#cad9e8'],
    [0.82, deltaNavy],
  ]) {
    g.save();
    g.scale(r, r);
    poly(g, color, -50, -36, 0, -50, 50, -36, 39, 13, 0, 50, -39, 13);
    g.restore();
  }
  g.strokeStyle = '#c9d6ec';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, -5, 29, 0, TAU);
  g.stroke();
  rect(g, '#c9d6ec', -23, -30, 3, 44);
  rect(g, deltaNavy, -33, -17, 66, 21);
  label(g, 'LANCIA', -31, 0, 62, 14, deltaWhite);
  g.restore();
}

function deltaPaint(tile, paint, ink = deltaBlack) {
  const kit = paintKit(tile, deltaTiles);
  function metal(hex) {
    if (!paint) return hex;
    const c = parseInt(hex.slice(1), 16);
    return 'rgb(' + paint(c >> 16, (c >> 8) & 255, c & 255).join(',') + ')';
  }
  kit.sides((c) => {
    const { g, left, X, Y, T, sx, sy } = c;
    g.save();
    const { path, oval, gradient } = coupeSurface(c);
    g.fillStyle = gradient(
      0.153,
      0.96,
      ...['#858b9b', '#e2e4e9', '#c9cdd5', '#e7e8e9', '#fdfdf9', '#edeff3', '#fdfdfb'].map(metal),
    );
    g.fillRect(-2.2, 0.09, 4.4, 1.43);
    // Nested stripes. The lower edge turns around each arch while the
    // top red band runs along the door tops and fills the rear pillar.
    deltaBands.forEach((color, i) => {
      const t = i / 5,
        y = 0.854 + t * 0.055;
      path(
        `M-1.872 .526 H-1.64 C-1.49 ${0.789 + 0.063 * t} -1.113 ${0.804 + 0.105 * t} -.883 ${0.839 + 0.073 * t}
         Q-.526 ${y + 0.024} .619 ${y} Q.873 ${0.853 + 0.048 * t} 1.097 ${0.745 + 0.101 * t}
         Q1.29 ${0.68 + 0.145 * t} 1.521 ${0.702 + 0.087 * t} L1.961 ${0.654 + 0.097 * t}
         V.805 L.79 .918 L-1.534 .963 L-1.893 .945Z`,
        color,
      );
    });
    // The ribbons fan out over the back wheel, then turn up the C pillar.
    deltaBands.forEach((color, i) => {
      const t = i / 5;
      path(
        `M${-1.855 + 0.264 * t} .524 L${-1.854 + 0.23 * t} .926 L${-1.259 + 0.184 * t} 1.461
         H-1.014 L-1.434 .948 L-1.587 .524Z`,
        color,
      );
    });
    deltaBands.slice(0, 5).forEach((color, i) => {
      const t = i / 4;
      path(
        `M${-1.557 + 0.207 * t} ${0.571 + 0.132 * t} Q${-1.357 + 0.102 * t} ${0.812 + 0.056 * t} -.68 .893
       Q${-1.335 + 0.102 * t} ${0.798 + 0.056 * t} ${-1.519 + 0.207 * t} ${0.591 + 0.132 * t}Z`,
        color,
      );
    });
    path('M-1.564 .954 L-1.079 1.398 L.213 1.376 L.767 .92 L-.248 .936Z', deltaBlack, deltaBlack, 0.018);
    const glass = gradient(0.939, 1.375, '#101929', '#374e65', '#18283e', '#101726');
    path('M-1.459 .985 L-1.039 1.358 H-.976 L-.984 .979Z', glass);
    path('M-.928 .978 L-.917 1.359 H-.314 L-.317 .965Z', glass);
    path('M-.198 .962 L-.196 1.355 L.18 1.338 L.619 .953Z', glass);
    path(
      'M-1.394 .996 L-1.031 1.276 M-.889 1.286 L-.374 .987 M-.865 .987 L-.369 1.315 M-.161 1.311 L.267 .984',
      null,
      '#a9c5e075',
      0.025,
    );
    path('M-.938 .977 L-.935 1.362 M-.271 .963 L-.268 1.367', null, '#75849b', 0.009);
    path('M-.855 1.348 L-.556 .983 L-.389 .977 L-.68 1.351Z M-.082 1.335 L.233 .974 L.385 .965 L.067 1.337Z', '#c2e6ff2e');
    path('M-.135 1.004 H.109 V1.186 H-.135Z', '#21304c66', '#7ca2c8', 0.008);
    path('M.514 .949 H.68 L.489 1.122Z', metal('#f5f6f7'), deltaBlack, 0.009);
    // The flares crease along their upper edges and taper back into the doors.
    path(
      'M-1.686 .59 L-1.577 .677 L-1.371 .735 L-1.24 .75 L-1.158 .747 L-.969 .711 L-.845 .65 L-.704 .608 M.661 .602 L.789 .68 L.92 .723 L1.24 .747 L1.508 .705 L1.669 .64',
      null,
      '#10172957',
      0.01,
    );
    path('M-.99 .96 L-.994 .744 Q-.8 .639 -.786 .234 H.694 L.727 .916 M-.255 .934 L-.253 .236', null, '#505364', 0.01);
    path('M-.827 .235 H.761 M-1.899 .53 L-1.539 .525 M1.55 .54 L2.016 .54', null, '#737787', 0.012);
    path('M-.88 .538 H.876', null, '#444a5c55', 0.011);
    path('M-.88 .554 H.876', null, '#ffffff8c', 0.015);
    for (const z of [-0.949, -0.213]) {
      path('M' + z + ' .854 h.155 v-.061 h-.155Z', deltaBlack);
      path('M' + (z + 0.009) + ' .836 h.135', null, '#8e98a5', 0.013);
    }
    for (const axle of [-deltaAxle, deltaAxle]) {
      for (const [radius, col, width] of [
        [0.389, '#f5f9ff65', 0.024],
        [0.374, '#1b243955', 0.011],
      ]) {
        g.beginPath();
        g.arc(axle, 0.326, radius, 0, PI);
        g.strokeStyle = col;
        g.lineWidth = width;
        g.stroke();
      }
    }
    oval(0.846, 0.785, 0.033, 0.016, '#462817');
    oval(0.846, 0.786, 0.024, 0.011, '#f5942d');
    // 1000 Lakes door card and the vertical scrutineering/sponsor strip.
    path('M-.172 .295 H.371 V.816 H-.172Z', deltaBlack);
    path('M-.15 .318 H.349 V.707 H-.15Z', deltaWhite);
    path('M.419 .304 H.644 V.805 H.419Z', deltaWhite, deltaBlack, 0.006);
    path('M.419 .734 H.644 V.805 H.419Z', deltaNavy);
    path('M-1.202 .987 H-.997 V1.067 H-1.202Z', deltaWhite);
    path('M-1.886 .308 H-1.638 V.49 H-1.886Z', metal('#e6e9f0'));
    g.restore();
    deltaBadge(g, X(-0.583), Y(0.583), sx * 0.441, sy * 0.441, left);
    T('1000 LAKES 92', -0.141, 0.743, 0.478, 0.05, deltaWhite);
    T('3', 0.005, 0.354, 0.19, 0.305, deltaBlack);
    T('ERG', 0.449, 0.751, 0.16, 0.042, deltaWhite);
    for (const [i, t] of ['CECOMP', 'sparco', 'SELÈNIA', 'brembo', 'TRW', 'CHAMPION'].entries())
      T(t, 0.439, 0.684 - 0.068 * i, 0.181, 0.039, deltaBlack);
    T('HF', -1.168, 1.002, 0.127, 0.046, deltaNavy);
    T('MICHELIN', 1.589, 0.557, 0.329, 0.059, ink);
    T('BILSTEIN', 0.744, 0.682, 0.17, 0.035, ink);
    T('SKF', 0.775, 0.622, 0.1, 0.041, ink);
    for (const [i, t] of ['MAGNETI', 'MARELLI', 'WEBER', 'SELÈNIA'].entries()) T(t, 1.69, 0.448 - i * 0.067, 0.218, 0.042, ink);
    T('MICHELIN', -1.846, 0.381, 0.187, 0.041, ink);
  });
  deltaTop(kit, metal, ink);
  deltaFront(kit, metal, ink);
  deltaRear(kit, metal, ink);
  tile(deltaTiles.spoiler, 256, (g) => {
    rect(g, metal('#f8f8f5'), 0, 0, 256, 256);
    label(g, 'MARTINI RACING', 12, 204, 230, 154, ink, true);
  });
  if (!paint) deltaRunningGear(tile);
}

function deltaTop(kit, metal, ink) {
  kit.tops((c) => {
    const { g, X, Y, sx, sz } = c;
    g.save();
    const { path, oval, pair, gradient } = coupeSurface(c);
    g.fillStyle = gradient(-2, 2, ...['#c8d0dd', '#edeeee', '#fcfdfa', '#eceef2', '#dfe2e8', '#fafbf9'].map(metal));
    g.fillRect(-1, -2.2, 2, 4.4);
    // Hood stripes narrow towards the nose. A crease runs round the raised centre.
    pair(() => {
      deltaBands.forEach((color, i) => {
        const t = i / 5;
        path(`M${0.273 + 0.316 * t} .79 Q${0.456 + 0.249 * t} 1.262 ${0.681 + 0.132 * t} 2.003 L.923 2.003 V.769Z`, color);
      });
      path('M.498 .826 L.417 1.862 L.412 1.973 M.199 .8 L.699 .8', null, '#53576a99', 0.008);
      path('M.383 .844 L.363 1.75 L.465 .882Z', '#4c577333');
      path('M.392 .807 L.353 1.783', null, '#ffffff8a', 0.014);
      for (let i = 0; i < 6; i++) path('M.041 ' + (0.852 + i * 0.031) + ' h.282', null, deltaBlack, 0.014);
      for (let i = 0; i < 5; i++) path('M.246 ' + (1.386 + i * 0.044) + ' h.125', null, '#464d59', 0.019);
      oval(0.534, 1.862, 0.027, 0.026, '#151826');
      oval(0.534, 1.862, 0.017, 0.017, '#afd2e9');
      path('M.515 1.847 L.561 1.877', null, deltaBlack, 0.007);
    });
    // Roof bars connect the inclined pillar stripes above the hatch.
    for (const [i, col] of [deltaNavy, deltaBlue, deltaNavy, deltaRed, deltaNavy, deltaBlue, deltaNavy].entries())
      path('M-.68 ' + (-1.233 + i * 0.033) + ' h1.36 v.037 h-1.36Z', col);
    path(
      'M-.629 -1.271 H.629 L.728 -1.775 Q0 -1.815 -.728 -1.775Z',
      gradient(-1.257, -1.784, '#101829', '#354d67', '#0a1525'),
      deltaBlack,
      0.028,
    );
    path(
      'M-.638 .248 Q0 .279 .638 .248 L.739 .762 Q0 .812 -.739 .762Z',
      gradient(0.24, 0.795, '#12253a', '#37516b', '#101926'),
      deltaBlack,
      0.026,
    );
    pair(() => {
      path('M.513 -1.33 L-.433 -1.765 M.51 .309 L.139 .75', null, '#a8c0da92', 0.023);
      for (const z of [-1.745, 0.742]) {
        g.save();
        g.translate(0, z);
        g.scale(1, z < 0 ? 1 : -1);
        path('M.176 0 L.185 .208 L.219 .259 H.411 L.459 .215 L.473 0Z', '#101625');
        path('M.222 0 L.263 .149 M.406 0 L.373 .149', null, '#be1d32', 0.026);
        path('M.229 .186 H.399', null, '#283756', 0.031);
        g.restore();
      }
    });
    for (let i = 0; i < 6; i++) path('M-.63 ' + (-1.322 - i * 0.068) + ' h1.26', null, '#141a2999', 0.008);
    path('M-.498 -1.365 L-.076 -1.746 L.136 -1.742 L-.258 -1.316Z M-.082 .289 L.223 .748 L.494 .744 L.169 .289Z', '#a0d4ff2a');
    path('M-.644 .239 H.644 L.665 .374 Q0 .408 -.665 .374Z', deltaNavy);
    path(
      'M-.592 .74 L-.322 .762 L.023 .732 M-.072 .753 L.273 .734 L.624 .716 M-.053 -1.775 L.331 -1.675 L.561 -1.64',
      null,
      '#060c17',
      0.018,
    );
    g.restore();
    kit.turned(g, 'MARTINI RACING', X(0), Y(0.323), 1.136 * sx, 11, deltaWhite);
    for (const x of [-0.482, 0.482]) kit.turned(g, 'MICHELIN', X(x), Y(1.928), 0.35 * sx, 7, ink);
    deltaBadge(g, X(0), Y(1.527), 0.481 * sx, 0.481 * sz, false, true);
    deltaShield(g, X(0), Y(1.173), 0.167 * sx, 0.174 * sz, true);
    deltaShield(g, X(0), Y(-0.211), 0.411 * sx, 0.452 * sz, true);
    deltaBadge(g, X(0), Y(-0.771), 0.413 * sx, 0.413 * sz, false, true);
  });
}

function deltaFront(kit, metal, ink) {
  kit.face(deltaTiles.front, 0.85, 0.75, (c) => {
    const { g, X, Y } = c;
    g.save();
    const { path, pair, gradient, corners } = coupeSurface(c);
    g.fillStyle = gradient(0.153, 0.588, ...['#9ba1ae', '#f4f4f0', '#c1c6d0', '#fdfdfc', '#f6f7fa', '#b7bcca'].map(metal));
    g.fillRect(-1, 0.094, 2, 0.81);
    path('M-.875 .567 H.875 V.798 H-.875Z', '#080d16');
    path('M-.872 .555 H.872 V.575 H-.872Z', '#595e67');
    // Chrome surround, central spear and shield around two vertical slat grilles.
    path('M-.423 .789 H.423 L.403 .575 H-.403Z', gradient(0.57, 0.79, '#69717e', '#cdd9e7', '#778494', '#fff'));
    pair(() => {
      path('M.039 .596 H.383 L.4 .77 H.066 Q.031 .77 .037 .731Z', '#0a0e17');
      for (let j = 0; j < 13; j++) path('M' + (0.056 + 0.026 * j) + ' .599 l.004 .155', null, '#303544', 0.009);
      path('M.049 .591 H.387 L.407 .76', null, '#c7dded', 0.006);
      // Four square cooling inlets with a second bank of brake and fog ducts.
      path('M.008 .493 H.211 L.201 .351 H.008Z M.23 .493 H.421 L.392 .351 H.22Z', '#111420', '#a2aab5', 0.009);
      path('M.024 .47 H.19 M.243 .47 H.396', null, '#344152', 0.009);
      path('M.443 .483 H.803 L.791 .383 H.429Z', '#161924', '#616d7f', 0.009);
      path('M.666 .473 H.797 L.782 .394 H.662Z', gradient(0.392, 0.483, '#9b410d', '#ffac30', '#e87714'));
      for (let j = 0; j < 7; j++) path('M' + (0.676 + 0.016 * j) + ' .4 v.067', null, '#ffb04a', 0.005);
      path('M.479 .4 H.612 V.471 H.485Z', '#283343');
      path('M.544 .316 H.715 L.689 .221 H.526Z', '#181e2a', '#9296a6', 0.011);
      path('M.557 .303 H.702', null, '#414857', 0.01);
    });
    path('M-.519 .316 H.519 L.502 .219 H-.502Z', '#111520');
    for (let j = -4; j <= 4; j++) path('M' + 0.107 * j + ' .218 v.1', null, metal('#b7c1d0'), 0.009);
    for (const y of [0.249, 0.282]) path('M-.523 ' + y + ' h1.046', null, metal('#dadee5'), 0.014);
    path('M-.85 .172 H.85 V.095 H-.85Z', deltaBlack);
    path('M-.173 .506 H.173 V.552 H-.173Z', deltaWhite);
    corners();
    g.restore();
    deltaShield(g, X(0), Y(0.732), -15, 25);
    const text = (str, x, y, w, h, col = ink) => kit.word(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, true);
    text('TO 13721T', -0.148, 0.512, 0.296, 0.033, deltaBlack);
    text('Fiat Lubrificanti', -0.306, 0.183, 0.612, 0.029);
    for (const x of [-0.736, 0.461]) text('MICHELIN', x, 0.339, 0.275, 0.032);
  });
}

function deltaRear(kit, metal, ink) {
  for (const lit of [false, true])
    kit.face(lit ? deltaTiles.lit : deltaTiles.rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const { path, pair, gradient, corners } = coupeSurface(c);
      if (!lit) {
        g.fillStyle = gradient(
          0.19,
          0.968,
          ...['#848b97', '#c5c9d2', '#eeeff0', '#fafbfc', '#c9ced7', '#f7f6f3', '#e5e9ef', '#fdfef9'].map(metal),
        );
        g.fillRect(-1, 0.145, 2, 0.9);
        path('M-.841 .522 Q0 .49 .841 .522 M-.834 .82 H.834', null, '#565d6c', 0.011);
        path('M-.357 .806 H.357 V.604 H-.357Z', gradient(0.602, 0.8, '#525768', '#121826', '#131721'), '#969da6', 0.014);
        path('M-.274 .766 H.274 V.628 H-.274Z', deltaWhite, '#515661', 0.008);
        path('M-.083 .597 H.083 V.534 H-.083Z', deltaBlack);
        path('M-.07 .583 H.07', null, '#a5a9b5', 0.011);
        path('M.402 .591 H.604 V.542 H.402Z', deltaNavy);
        path('M-.847 .346 H.847 V.332 H-.847Z', '#828795');
        path('M-.088 .306 H.088 V.233 H-.088Z', '#202431');
        path('M-.045 .268 H.045', null, '#db3918', 0.018);
        pair(() => {
          path('M.687 .83 H.857 V.53 H.615 V.647Z', deltaBlack);
          path('M.698 .815 H.85 V.745 H.673Z', '#9c1020');
          path('M.671 .732 H.846 V.653 H.642Z', gradient(0.649, 0.738, '#bd3d07', '#ff9d17', '#e7630c'));
          path('M.786 .838 L.739 .897 H.684', null, deltaBlack, 0.012);
          for (let i = 0; i < 6; i++) path('M' + (0.682 + i * 0.023) + ' .659 v.068', null, '#ffd85d66', 0.006);
          path('M.304 .758 V.635', null, '#b3b8c2', 0.024);
        });
        corners();
      }
      // The transparent overlay contains only the red brake segments.
      pair(() => {
        path('M.633 .642 H.843 V.543 H.633Z', lit ? '#ff3e1a' : '#b00d21');
        path('M.65 .614 H.824 M.65 .579 H.824', null, lit ? '#ffac49' : '#ee2537', 0.019);
        for (let j = 0; j < 6; j++) path('M' + (0.65 + j * 0.031) + ' .548 v.088', null, lit ? '#ffce5f' : '#8c1328', 0.006);
      });
      g.restore();
      if (!lit) {
        const text = (str, x, y, w, h, col = ink) => label(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, true);
        text('TO 13721T', -0.251, 0.657, 0.502, 0.083, deltaBlack);
        text('integrale', 0.412, 0.549, 0.182, 0.033, '#ffd24a');
        text('LANCIA', -0.597, 0.546, 0.166, 0.035);
        deltaShield(g, X(0), Y(0.877), 14, 23);
        for (const s of [-1, 1]) {
          deltaBadge(g, X(0.514 * s), Y(0.817), X(0.253) - X(0), Y(0) - Y(0.223));
          text('MICHELIN', 0.531 * s - 0.23, 0.397, 0.46, 0.072);
        }
      }
    });
}

// Invariant tiles. The metallic wheel and reflector glass keep their
// finish when the panels change colour.
function deltaRunningGear(tile) {
  tile(deltaTiles.lens, 128, (g) => {
    const glow = g.createRadialGradient(58, 72, 5, 64, 64, 62);
    for (const [k, col] of [
      [0, '#fffdd1'],
      [0.46, '#fff0a5'],
      [0.622, '#ffe99a'],
      [0.706, '#d7eaff'],
      [0.836, '#4d6176'],
      [1, '#243348'],
    ])
      glow.addColorStop(k, col);
    rect(g, glow, 0, 0, 128, 128);
    // Warm fluting stays inside the renderer’s headlight colour mask.
    for (let i = 8; i < 128; i += 9) {
      rect(g, '#f7b94359', i, 0, 2, 128);
      rect(g, '#fffde738', i + 3, 0, 2, 128);
    }
    rect(g, '#ffefcc', 24, 63, 78, 4);
    rect(g, '#effafe', 36, 24, 39, 7);
    rect(g, '#fff6bb', 52, 48, 20, 20);
    rect(g, '#fffada', 30, 42, 16, 23);
    rect(g, '#f4ae4888', 78, 71, 19, 6);
  });
  tile(deltaTiles.wheel, 128, (g) => {
    const disc = (r, col, x = 0, y = 0) => {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fillStyle = col;
      g.fill();
    };
    g.translate(64, 64);
    disc(65, '#11131b');
    disc(61, '#232631');
    disc(51, '#10121a');
    label(g, 'MICHELIN', -21, -52, 42, 6, '#a8b1ce', true);
    disc(46, '#999fab');
    disc(44, deltaWhite);
    disc(42, '#afb4bd');
    disc(40, '#1c202b');
    // Two rings of narrow slotted spokes around a dished five-bolt hub.
    for (let i = 0; i < 20; i++) {
      g.rotate(TAU / 20);
      poly(g, '#9b9faa', -2, -42, 3.8, -42, 2.4, -13, -2, -13);
      poly(g, deltaWhite, -2, -42, 2, -42, 1.3, -17, -1.7, -17);
    }
    disc(31, '#aaaeba');
    disc(29, deltaWhite);
    disc(27, '#343946');
    for (let i = 0; i < 20; i++) {
      g.rotate(TAU / 20);
      poly(g, deltaWhite, -2, -29, 2, -29, 1, -17, -1, -17);
    }
    disc(20, deltaWhite);
    disc(16, '#c7ccd5');
    disc(8, '#777e8c');
    disc(6, '#1c2131');
    for (let i = 0; i < 5; i++) {
      g.rotate(TAU / 5);
      disc(3, deltaBlack, 0, -12);
      disc(1.3, '#9cabb8', 0, -12);
    }
    for (let i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      label(g, i % 2 ? 'O.Z.' : 'Racing', -8, -15, 16, 4, deltaRed, true);
    }
  });
}

function delta(render) {
  const { m, lamp, dim, loft, exhaust } = shell({
    table: deltaSections,
    axle: deltaAxle,
    tiles: deltaTiles,
    profile: deltaProfile,
    frontCap: [0.85, 0.75],
  });
  const white = 0xf5f6f7,
    black = 0x101521;
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = (k) => dim(white, k * (s < 0 ? 1 : 0.87));
    // Concentric bezels sit proud of the black grille. The inner high beam
    // is smaller than the outer lamp and has a cooler, smoked reflector.
    for (const [x, r, z] of [
      [0.511, 0.086, 1.992],
      [0.717, 0.106, 1.983],
    ]) {
      const y = 0.678;
      const point = (a, scale, depth) => p(x + r * scale * cos(a), y + r * scale * sin(a), z + depth);
      const uv = (a) => [0.5 + 0.493 * s * cos(a), 0.5 - 0.493 * sin(a)];
      for (let i = 0; i < 16; i++) {
        const a = (TAU * i) / 16,
          b = (TAU * (i + 1)) / 16;
        m.quad(point(a, 1.04, -0.045), point(b, 1.04, -0.045), point(b, 1, 0.014), point(a, 1, 0.014), 0x212533);
        m.quad(
          point(a, 1, 0.014),
          point(b, 1, 0.014),
          point(b, 0.884, 0.016),
          point(a, 0.884, 0.016),
          i < 8 ? 0xb7bbc4 : 0x646b77,
        );
        m.tri(
          p(x, y, z + 0.022),
          point(a, 0.884, 0.016),
          point(b, 0.884, 0.016),
          x < 0.6 ? 0xced8ef : 0xffffff,
          deltaTiles.lens,
          [0.5, 0.5, ...uv(a), ...uv(b)],
        );
      }
    }
    // Slim rain gutters, tapered mirrors, folded rocker panel and hatch hinges.
    const rail = [
      [-1.222, 0.655, 1.397],
      [-0.984, 0.657, 1.414],
      [-0.37, 0.655, 1.423],
      [0.041, 0.658, 1.412],
      [0.212, 0.666, 1.391],
    ].map(([z, x, y]) => [
      p(x - 0.015, y - 0.013, z),
      p(x + 0.008, y - 0.013, z),
      p(x + 0.008, y + 0.009, z),
      p(x - 0.015, y + 0.009, z),
    ]);
    loft(rail, [black, 0x353949, shade(0.92), black]);
    m.box(s * 0.826, 0.986, 0.538, 0.127, 0.044, 0.088, black);
    const mirror = [
      [0.842, 0.953, 1.034, 0.614, 0.478],
      [0.89, 0.947, 1.059, 0.64, 0.454],
      [0.987, 0.962, 1.052, 0.594, 0.461],
      [1.008, 0.979, 1.032, 0.551, 0.477],
    ].map(([x, l, h, f, r]) => [p(x, l, r), p(x, l, f), p(x, h, f), p(x, h, r)]);
    loft(mirror, [black, shade(0.89), white, black]);
    m.quad(...mirror.at(-1), shade(0.81));
    m.quad(p(0.886, 0.963, 0.448), p(0.886, 1.044, 0.448), p(0.976, 1.039, 0.455), p(0.976, 0.971, 0.455), 0x8eabc4);
    const sill = [
      [-0.877, 0.912],
      [-0.726, 0.875],
      [-0.42, 0.854],
      [0.593, 0.854],
      [0.74, 0.876],
      [0.872, 0.914],
    ].map(([z, x]) => [p(x - 0.047, 0.241, z), p(x, 0.205, z), p(x - 0.007, 0.146, z), p(x - 0.084, 0.154, z)]);
    loft(sill, [shade(0.98), shade(0.79), black, shade(0.58)]);
    for (const hub of [-deltaAxle, deltaAxle]) {
      const z = hub - 0.397;
      m.quad(p(0.664, 0.323, z), p(0.929, 0.323, z), p(0.942, 0.061, z - 0.052), p(0.687, 0.061, z - 0.052), 0x9f151f);
      m.quad(
        p(0.671, 0.301, z - 0.011),
        p(0.934, 0.301, z - 0.011),
        p(0.937, 0.253, z - 0.025),
        p(0.679, 0.253, z - 0.025),
        black,
      );
    }
    m.box(s * 0.591, 1.404, -1.267, 0.046, 0.078, 0.164, 0x242739);
    const hinge = [
      [1.341, -1.303, -1.413],
      [1.419, -1.256, -1.44],
      [1.528, -1.394, -1.461],
    ].map(([y, f, r]) => [p(0.602, y, f), p(0.646, y, f), p(0.646, y, r), p(0.602, y, r)]);
    loft(hinge, [shade(0.8), shade(0.66), black, shade(0.56)]);
    m.quad(...hinge.at(-1), shade(0.95));
  }
  // The roof spoiler is fixed at the steep gravel angle.
  const [a, b] = [-0.632, 0.632].map((x) => [
    [x, 1.39, -1.369],
    [x, 1.534, -1.46],
    [x, 1.534, -1.422],
    [x, 1.391, -1.314],
  ]);
  m.quad(a[0], b[0], b[1], a[1], white, deltaTiles.spoiler);
  m.quad(b[3], a[3], a[2], b[2], white, deltaTiles.spoiler);
  m.quad(a[1], b[1], b[2], a[2], white);
  m.quad(a[3], b[3], b[0], a[0], 0x383b47);
  m.quad(...a, 0xc0c6d1);
  m.quad(...b, 0x9a9fab);
  const mast = (x, y, z, r) => [
    [x - r, y, z],
    [x, y, z + r],
    [x + r, y, z],
    [x, y, z - r],
  ];
  m.box(0, 1.439, 0.064, 0.05, 0.04, 0.05, black);
  loft([mast(0, 1.453, 0.064, 0.012), mast(0, 1.793, -0.033, 0.005)], [black, black, black, black]);
  exhaust(0.422, 0.197, -1.754, -2.015, 0xb6c4d4);
  return assembleCar(render, m, lamp, deltaTiles.wheel);
}
