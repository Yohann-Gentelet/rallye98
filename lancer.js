'use strict';
// Group A Lancer Evolution VI. Keep the 2.51 m wheelbase from drive.js.
// The tall four-door glasshouse sits well inboard of the box flares.
const lancerTiles = shellTiles(74),
  lancerAxle = 1.255,
  lancerProfile = coupeProfile({
    arch: 0.39,
    glass: [-1.446, 0.917],
    nose: [0.159, 0.176, 0.162, 0.109],
    tail: [-0.108, -0.14, -0.111, -0.085],
    lift: [0.016, 0.005, 0, 0],
    chin: false,
  });
const lancerSections = [
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  [-2.034, 0.795, 0.236, 0.672, 0.766, 0.977, 0.452, 1.008, 1.013, -0.089, 0.719, 0.997, 0.611, 1.005],
  [-1.943, 0.839, 0.211, 0.702, 0.794, 0.996, 0.513, 1.026, 1.032, -0.041, 0.741, 1.011, 0.651, 1.021],
  [-1.797, 0.862, 0.206, 0.774, 0.8, 1, 0.617, 1.038, 1.043, -0.004, 0.745, 1.017, 0.68, 1.032],
  [-1.612, 0.876, 0.198, 0.811, 0.803, 1, 0.677, 1.041, 1.046, 0, 0.761, 1.021, 0.719, 1.034],
  [-1.446, 0.88, 0.193, 0.821, 0.798, 0.994, 0.681, 1.044, 1.052, 0, 0.752, 1.017, 0.714, 1.031],
  [-1.255, 0.885, 0.19, 0.824, 0.789, 0.987, 0.651, 1.16, 1.181, 0, 0.753, 1.053, 0.7, 1.122],
  [-1.029, 0.882, 0.188, 0.798, 0.781, 0.976, 0.619, 1.303, 1.327, 0, 0.744, 1.089, 0.677, 1.226],
  [-0.888, 0.868, 0.185, 0.771, 0.778, 0.969, 0.606, 1.369, 1.392, 0, 0.741, 1.098, 0.666, 1.284],
  [-0.752, 0.849, 0.182, 0.763, 0.778, 0.966, 0.605, 1.38, 1.406, 0, 0.744, 1.095, 0.668, 1.294],
  [-0.51, 0.839, 0.179, 0.749, 0.78, 0.96, 0.607, 1.387, 1.414, 0, 0.746, 1.087, 0.669, 1.297],
  [-0.146, 0.836, 0.177, 0.74, 0.781, 0.95, 0.611, 1.385, 1.412, 0, 0.747, 1.083, 0.674, 1.291],
  [0.123, 0.837, 0.177, 0.734, 0.782, 0.944, 0.618, 1.369, 1.395, 0, 0.75, 1.07, 0.677, 1.275],
  [0.238, 0.837, 0.18, 0.732, 0.782, 0.942, 0.634, 1.319, 1.346, 0.01, 0.752, 1.058, 0.685, 1.237],
  [0.502, 0.839, 0.182, 0.725, 0.782, 0.934, 0.67, 1.171, 1.2, 0.022, 0.757, 1.01, 0.71, 1.112],
  [0.771, 0.852, 0.184, 0.727, 0.787, 0.924, 0.708, 1.02, 1.043, 0.038, 0.76, 0.96, 0.736, 0.995],
  [0.917, 0.878, 0.188, 0.749, 0.8, 0.913, 0.73, 0.941, 0.957, 0.043, 0.776, 0.935, 0.75, 0.938],
  [1.08, 0.884, 0.192, 0.767, 0.826, 0.906, 0.46, 0.932, 0.944, 0.009, 0.761, 0.919, 0.562, 0.921],
  [1.255, 0.885, 0.194, 0.771, 0.831, 0.883, 0.428, 0.909, 0.926, 0, 0.748, 0.901, 0.561, 0.902],
  [1.518, 0.877, 0.192, 0.726, 0.828, 0.851, 0.393, 0.872, 0.887, 0.011, 0.722, 0.862, 0.537, 0.87],
  [1.733, 0.87, 0.19, 0.682, 0.817, 0.819, 0.372, 0.835, 0.847, 0.045, 0.701, 0.838, 0.532, 0.838],
  [1.889, 0.863, 0.189, 0.612, 0.807, 0.783, 0.357, 0.798, 0.805, 0.081, 0.695, 0.795, 0.513, 0.799],
  [2, 0.818, 0.183, 0.54, 0.793, 0.736, 0.35, 0.745, 0.751, 0.106, 0.699, 0.751, 0.542, 0.75],
];

// The small grille badge and the larger works emblem share three rhombi.
function lancerDiamonds(g, x, y, r, color) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  for (let i = 0; i < 3; i++) {
    poly(g, color, 0, 0, -0.433, 0.75, 0, 1.5, 0.433, 0.75);
    g.rotate(TAU / 3);
  }
  g.restore();
}

function lancerPaint(tile) {
  const kit = paintKit(tile, lancerTiles);
  const white = '#fffef8',
    ink = '#10131c',
    navy = '#16243d',
    seam = '#740d17';
  // Limit the paint to the red hue band used by Azzurro and Verde.
  kit.sides((c) => {
    const { g, left, T } = c;
    g.save();
    const { path, oval, gradient } = coupeSurface(c);
    g.fillStyle = gradient(0.169, 0.995, '#850b15', '#bf111a', '#d71b25', '#ee2530', '#fa3941', '#dd151f', '#ff5359');
    g.fillRect(-2.2, 0.1, 4.4, 1.4);
    path(
      'M-2.06 .768 L-1.33 .821 L-.722 .752 L.623 .705 L1.23 .779 L2.032 .662 L2.1 .614 L1.245 .721 L.61 .656 L-.716 .701 L-1.334 .758 L-2.064 .718Z',
      '#ffffff30',
    );
    path('M-.897 .328 L-.567 .262 L.641 .263 L.892 .34 L.861 .216 L-.898 .216Z', '#76131c77');
    // Shoulder stripe, dark flashes over the front wings and the white
    // chevron on the rear doors of the game's no. 7 entry.
    path('M-2.07 .954 L.721 .885 L1.244 .892 L1.522 .807 L.729 .793 L-2.073 .844Z', navy);
    path('M-2.071 .96 L.72 .897 L1.194 .91 L1.287 .891 L.712 .869 L-2.064 .918Z', white);
    path('M-1.917 .823 L-1.819 .989 H-1.756 L-1.852 .821Z M-1.816 .82 L-1.72 .99 H-1.654 L-1.752 .818Z', white);
    path('M-1.671 .821 L-1.585 .989 H-1.565 L-1.647 .817Z', '#feae20');
    path('M-.765 .409 L-.765 .609 L-.54 .814 L-.312 .604 L-.312 .409Z', white);
    path('M-.831 .815 L-.309 .804', null, ink, 0.012);
    path('M.046 .296 H.583 V.886 H.046Z', white, ink, 0.012);
    path('M.049 .794 H.579 V.882 H.049Z', '#ffd445');
    path(
      'M-.15 .957 L-.155 .258 M.729 .932 L.706 .253 H-.613 Q-.751 .354 -.799 .586 L-.996 .788 L-1.025 .98',
      null,
      '#3b172099',
      0.013,
    );
    for (const z of [-0.899, -0.096]) {
      path('M' + z + ' .893 h.145 l-.01 -.045 h-.131Z', ink);
      path('M' + (z + 0.01) + ' .884 h.117', null, '#727a85', 0.008);
    }
    // Black window seals, fixed quarter pane, competition cage and sliders.
    path(
      'M-1.274 1.016 L-.898 1.332 Q-.862 1.359 -.749 1.358 L.088 1.342 Q.169 1.342 .246 1.286 L.801 .946 L-.19 .966Z',
      ink,
      ink,
      0.018,
    );
    const glass = gradient(0.945, 1.353, '#101928', '#314661', '#121e34');
    path('M-1.192 1.04 L-.878 1.303 L-.253 1.316 L-.239 .997Z', glass);
    path('M-.128 .997 L-.147 1.315 L.106 1.306 L.676 .984Z', glass);
    path('M-.92 1.018 L-.908 1.324', null, ink, 0.023);
    path(
      'M-.891 1.036 L-.641 1.305 M-.724 1.314 L-.443 1.011 M-.081 1.003 L.18 1.255 M.081 1.299 L.376 .99',
      null,
      '#76829a88',
      0.023,
    );
    path('M-.066 1.297 L.168 1.001 H.32 L.104 1.295Z M-1.067 1.066 L-.985 1.035 L-.872 1.046 L-1.01 1.172Z', '#c2e8ff29');
    path('M-.079 1.04 H.217 V1.205 H-.079Z', null, '#8eacc170', 0.009);
    path('M.752 .945 L.581 1.053 L.537 .954Z', ink);
    for (const h of [1.214, 1.108]) {
      const z = left ? -0.405 : -0.875;
      g.fillStyle = white;
      g.fillRect(z, h, 0.104, 0.06);
      g.fillStyle = '#175699';
      g.fillRect(z, h + 0.023, 0.104, 0.016);
      g.fillRect(z + 0.03, h, 0.018, 0.06);
    }
    if (!left) path('M-1.788 .795 H-1.647 V.662 H-1.788Z', null, seam);
    path('M-2.081 .959 L-1.821 .922 L-1.87 .755 L-2.086 .74Z', '#531b23', ink);
    path('M-2.055 .943 L-1.852 .91 L-1.871 .864 L-2.056 .846Z', '#fc8726');
    path('M-2.054 .839 L-1.871 .858 L-1.89 .774 L-2.051 .756Z', '#de2812');
    path('M-2.052 .684 L-1.715 .652 L-1.577 .567 M1.59 .558 L2.025 .55', null, seam, 0.012);
    path('M2.074 .737 L1.834 .777 L1.854 .643 L2.075 .612Z', '#fc9016', ink, 0.012);
    path('M1.867 .738 L1.971 .716', null, '#ffce60', 0.025);
    oval(0.899, 0.738, 0.043, 0.019, '#f68e21');
    path('M1.68 .523 H1.976 V.451 H1.68Z', navy);
    path('M-2.067 .35 L-1.629 .278 V.093 H-2.09Z', ink);
    g.restore();
    T('RALLYE 98', 0.084, 0.815, 0.45, 0.048, ink);
    T('7', 0.163, 0.343, 0.285, 0.406, ink);
    T('MITSUBISHI', -0.748, 0.321, 0.437, 0.058, white);
    T('RALLIART', -1.503, 0.849, 0.449, 0.052, white);
    T('LANCER', 1.693, 0.466, 0.267, 0.043, white);
    T('T. KALLIO', left ? -0.869 : -0.735, 1.21, 0.438, 0.059, white);
    T('A. LAINE', left ? -0.869 : -0.735, 1.105, 0.438, 0.059, white);
    for (const z of [-0.29, 0.608]) {
      for (const [i, t] of ['OZ', '4WD', 'EVO', 'VI'].entries()) T(t, z, 0.691 - i * 0.091, 0.113, 0.045, white);
    }
  });
  lancerTop(kit);
  lancerFront(kit);
  lancerRear(kit);
  lancerWheel(tile);
}

function lancerTop(kit) {
  kit.tops((c) => {
    const { g, X, Y, sx } = c;
    g.save();
    const { path, oval, pair, gradient } = coupeSurface(c);
    g.fillStyle = gradient(-2.2, 2.2, '#ac111e', '#ea2832', '#ff404b', '#ef202c', '#c21a22');
    g.fillRect(-1, -2.2, 2, 4.4);
    path(
      'M-.586 .18 Q0 .142 .586 .18 L.725 .878 Q0 .978 -.725 .878Z',
      gradient(0.17, 0.926, '#152237', '#3a4b64', '#0c1421'),
      '#11141d',
      0.034,
    );
    path('M-.582 .176 Q0 .14 .582 .176 L.613 .331 Q0 .298 -.613 .331Z', '#cb1824');
    path(
      'M-.548 -.899 Q0 -.864 .548 -.899 L.647 -1.392 Q0 -1.491 -.647 -1.392Z',
      gradient(-0.89, -1.47, '#172232', '#344663', '#0d1729'),
      '#10131c',
      0.033,
    );
    path('M-.442 -.95 L.391 -1.409 M-.391 -1.409 L.442 -.95 M-.482 .344 L-.162 .9 M.482 .344 L.162 .9', null, '#77879d', 0.03);
    path('M-.627 .844 L-.255 .884 L-.016 .841 M-.085 .894 L.211 .908 L.63 .842', null, '#11141e', 0.02);
    path('M-.474 .812 L-.165 .34 L.029 .34 L-.19 .846Z M-.536 -1.377 L-.304 -.945 L-.114 -.939 L-.323 -1.39Z', '#badaff29');
    // White wedge and two banks of extractor slots on the Group A bonnet.
    path('M-.708 2.178 L-.699 1.94 L0 1.228 L.699 1.94 L.708 2.178Z', gradient(1.219, 2.183, '#fefdf5', '#dce1ee', '#fffefa'));
    path('M-.641 1.883 L-.35 1.532 L.35 1.532 L.641 1.883Z', '#fffef8');
    path('M-.475 1.817 L-.379 1.549 H.379 L.475 1.817Z', '#bcc2d0', '#727889', 0.009);
    pair(() => {
      path(
        'M.601 -.874 L.621 .134 M.687 -1.435 L.604 -2.146 M.72 .949 L.682 1.639 L.681 1.996 L.349 2.091 H0',
        null,
        '#681620',
        0.011,
      );
      path('M.782 .961 L.75 1.458 L.662 1.221 L.451 .959Z', '#1d273b', '#f4f4ef', 0.018);
      path('M.146 .966 L.384 1.408 L.332 1.399Z', '#ff666b');
      path('M.627 1.067 L.5 1.284 L.472 1.088Z', '#740b14');
      for (let i = 0; i < 5; i++) {
        const x = 0.023 + i * 0.076;
        path('M' + x + ' 1.564 l.045 0 l.059 .233 h-.056Z', '#171921');
        path('M' + x + ' 1.564 l.049 .23', null, '#626877', 0.01);
      }
      oval(0.565, 1.914, 0.043, 0.027, '#303341');
      oval(0.565, 1.914, 0.023, 0.013, '#e1e7eb');
      path('M.542 1.882 L.596 1.957', null, '#272d39', 0.009);
    });
    path('M-.22 -.304 H.22 V-.795 H-.22Z', '#fffef9', '#8f0d17', 0.018);
    path('M-.63 -1.522 H.63 V-1.583 H-.63Z', '#f4f3ef');
    g.restore();
    kit.turned(g, 'MITSUBISHI', X(0), Y(0.243), 0.852 * sx, 11, '#ffffff');
    kit.turned(g, 'RALLIART', X(0), Y(1.966), 0.674 * sx, 10, '#161921');
    label(g, '7', X(-0.138), Y(-0.74), 0.264 * sx, 37, '#161924', true);
    label(g, 'MITSUBISHI', X(-0.371), Y(-1.043), 0.742 * sx, 10, '#fffefa', true);
  });
}

function lancerFront(kit) {
  kit.face(lancerTiles.front, 0.8, 0.7, (c) => {
    const { g, X, Y } = c;
    g.save();
    const { path, oval, pair, gradient, corners } = coupeSurface(c);
    g.fillStyle = gradient(0.173, 0.761, '#820d16', '#fa3941', '#c61520', '#e3202c', '#ff4951', '#c2101f', '#ef2931');
    g.fillRect(-1, 0.091, 2, 0.77);
    path('M-.719 .788 H.719 L.66 .728 L0 .718 L-.66 .728Z', '#fbfaf4');
    path('M-.365 .729 L.365 .729 L.298 .586 L-.298 .586Z', '#771421', '#a60f1c');
    path('M-.332 .718 H.332 L.277 .602 H-.277Z', '#0a0c11');
    for (let i = -9; i <= 9; i++)
      path('M' + i * 0.027 + ' .615 l.022 .088 M' + i * 0.027 + ' .615 l-.022 .088', null, '#333846', 0.006);
    lancerDiamonds(g, 0, 0.654, 0.043, '#f63514');
    // Intercooler with vertical supports and deep air passages either side.
    path('M-.436 .51 H.436 L.397 .239 H-.397Z', '#810b18', '#fe6971', 0.012);
    path('M-.409 .499 H.409 L.373 .26 H-.373Z', '#0f1119');
    path('M-.352 .477 H.352 V.279 H-.352Z', '#30394c');
    for (let i = 0; i < 9; i++) path('M-.35 ' + (0.286 + i * 0.022) + ' h.7', null, '#788793', 0.013);
    path('M-.203 .58 H.203 V.494 H-.203Z', '#fffef5', '#222532', 0.011);
    path('M-.204 .254 H.204 L.232 .19 H-.232Z', '#151e33');
    pair(() => {
      path('M.162 .278 V.48 M.323 .282 V.472', null, '#222635', 0.018);
      path('M.46 .508 L.762 .498 L.723 .292 L.435 .265Z', '#9a101b', '#fb545e', 0.012);
      path('M.485 .485 L.736 .477 L.693 .31 L.465 .293Z', '#0c0e18');
      path('M.515 .469 L.498 .314 M.544 .469 L.524 .314', null, '#444a56', 0.01);
      // The works bumper carries small lamp blanks outboard of the ducts.
      path(
        'M.838 .506 H.687 Q.588 .499 .584 .405 Q.584 .302 .675 .297 L.82 .291Z',
        gradient(0.29, 0.508, '#940f1a', '#ee2832', '#ff454e', '#bb121e'),
      );
      oval(0.696, 0.402, 0.096, 0.083, '#9b121b');
      oval(0.696, 0.405, 0.084, 0.071, '#df1923');
      path('M.615 .433 H.778 V.376 H.615Z', '#101723');
      path('M.55 .251 H.75 L.733 .21 H.534Z', '#141721', '#720c12', 0.006);
      path('M.351 .736 L.803 .747 L.808 .604 L.382 .592Z', '#151722', '#76101a', 0.013);
      path('M.374 .718 L.67 .728 L.664 .611 L.403 .606Z', gradient(0.606, 0.728, '#58697e', '#f2faff', '#7f92b0'));
      oval(0.463, 0.661, 0.066, 0.048, '#50647f');
      oval(0.588, 0.664, 0.066, 0.051, '#637289');
      oval(0.464, 0.667, 0.056, 0.034, '#d7eaff');
      oval(0.588, 0.674, 0.055, 0.036, '#e0efff');
      path('M.524 .615 V.716 M.398 .709 L.654 .719', null, '#bccce0', 0.011);
      path('M.681 .731 L.796 .738 L.808 .612 H.679Z', '#ee791a');
      path('M.698 .714 H.795 M.697 .677 H.795 M.698 .641 H.795', null, '#ffb647', 0.017);
      path('M.347 .571 L.82 .567', null, '#891320', 0.008);
    });
    corners();
    pair(() => {
      oval(0.46, 0.659, 0.042, 0.032, '#fff7ce');
      oval(0.586, 0.662, 0.042, 0.034, '#fff6ce');
    });
    g.restore();
    for (const [text, x, y, width, h, color] of [
      ['EVO 6 MR', -0.164, 0.513, 0.328, 0.049, '#121826'],
      ['RALLIART', -0.181, 0.2, 0.362, 0.043, '#fffef8'],
      ['4WD', 0.63, 0.387, 0.128, 0.034, '#fffef8'],
      ['4WD', -0.758, 0.387, 0.128, 0.034, '#fffef8'],
    ])
      kit.word(g, text, X(x), Y(y), X(width) - X(0), Y(0) - Y(h), color, true);
  });
}

function lancerRear(kit) {
  for (const on of [false, true])
    kit.face(on ? lancerTiles.lit : lancerTiles.rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const { path, pair, gradient, corners } = coupeSurface(c);
      if (!on) {
        g.fillStyle = gradient(0.219, 1.02, '#810b15', '#d51924', '#fe3641', '#a8111b', '#ec1925', '#fe4854');
        g.fillRect(-1, 0.14, 2, 0.955);
        path('M-.827 .36 L-.611 .344 L-.495 .292 H.495 L.611 .344 L.827 .36 V.09 H-.827Z', '#151723');
        path('M-.782 .698 L-.411 .67 H.411 L.782 .698', null, '#70111a', 0.014);
        path('M-.746 .651 L-.401 .623 H.401 L.746 .651', null, '#ff7379', 0.013);
        path('M-.392 .61 H.392 L.321 .349 H-.321Z', gradient(0.35, 0.61, '#f13a45', '#9c131e', '#49131b'), '#b41520', 0.015);
        path('M-.261 .561 H.261 V.413 H-.261Z', '#ffcf47', '#16131b', 0.012);
        path('M-.271 .6 H.271 L.203 .565 H-.203Z', '#28151b');
        path(
          'M-.781 .955 L-.414 .967 L-.331 .801 H.331 L.414 .967 L.781 .955 L.782 .75 L.311 .728 H-.311 L-.782 .75Z',
          '#1b1721',
        );
        path('M-.398 .964 L.398 .964 L.318 .794 H-.318Z', '#ce1822');
        path('M-.328 .785 H.328 L.308 .736 H-.308Z', '#11151e');
        lancerDiamonds(g, 0, 0.915, 0.043, '#f5f8ff');
        pair(() => {
          path('M.348 .788 L.404 .965 L.788 .946 L.797 .754 L.425 .745Z', '#5a131e', '#20101b', 0.012);
          path('M.401 .882 L.427 .947 L.775 .931 L.78 .871Z', '#eb6c1a');
          path('M.43 .899 L.756 .893', null, '#ffb748', 0.016);
          path('M.408 .881 L.552 .878 L.577 .933 L.432 .94Z', '#c6d9e7');
          path('M.428 .918 L.548 .913', null, '#ffffff', 0.016);
          path('M.415 .552 L.741 .577 L.722 .49 L.399 .464Z', '#161e31');
          path('M.447 .418 H.71 V.393 H.447Z', '#f6f7ee');
        });
        corners();
      }
      // Warm orange-red stays outside the paint hue band on both lamp tiles.
      pair(() => {
        path('M.376 .801 L.402 .87 L.773 .858 L.78 .769 L.423 .763Z', on ? '#fe4416' : '#c42a12');
        path('M.426 .828 L.754 .82', null, on ? '#ffc355' : '#ff6234', on ? 0.04 : 0.014);
        path('M.511 .773 L.519 .86 M.69 .773 V.855', null, on ? '#ed4015' : '#781909', 0.01);
      });
      g.restore();
      if (!on) {
        const word = (t, x, y, w, h, col, italic = true) => label(g, t, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, italic);
        word('MITSUBISHI', -0.246, 0.808, 0.482, 0.047, '#fffdf3');
        word('E V O L U T I O N   V I', -0.276, 0.744, 0.552, 0.033, '#e5e9f1', false);
        word('EVO 6 MR', -0.222, 0.444, 0.444, 0.084, '#111421', false);
        word('RALLIART', -0.713, 0.495, 0.279, 0.053, '#fffefa');
        word('LANCER', 0.434, 0.495, 0.279, 0.053, '#fffefa');
      }
    });
}

function lancerWheel(tile) {
  tile(lancerTiles.wheel, 128, (g) => {
    g.translate(64, 64);
    function disc(r, col) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fillStyle = col;
      g.fill();
    }
    disc(66, '#101119');
    disc(59, '#24252d');
    disc(52, '#1c1c24');
    disc(46, '#11121a');
    disc(42, '#e3e5e9');
    disc(39, '#949bab');
    disc(36, '#fafaf5');
    disc(33, '#161723');
    for (let i = 0; i < 16; i++) {
      g.rotate(TAU / 16);
      poly(g, '#868c9c', -4, -35, 5, -35, 5, -14, -4, -14);
      poly(g, '#f9f9ee', -4, -35, 2, -35, 4, -15, -4, -15);
    }
    disc(21, '#c7c9d2');
    disc(19, '#fffefa');
    disc(9, '#171924');
    disc(6, '#949eab');
    for (let i = 0; i < 5; i++) {
      g.rotate(TAU / 5);
      g.save();
      g.translate(0, -14);
      disc(3, '#222635');
      disc(1.4, '#959ba5');
      g.restore();
    }
  });
}

function lancer(render) {
  const { m, lamp, dim, loft, exhaust, section } = shell({
    table: lancerSections,
    axle: lancerAxle,
    tiles: lancerTiles,
    profile: lancerProfile,
  });
  const body = 0xe8202c,
    shine = 0xff4a54,
    dark = 0x141721;
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = (k) => dim(body, k * (s < 0 ? 1 : 0.87));
    // Fold each arch back into the wing. Close the arch at the sill,
    // leaving a narrow dark reveal behind the lip of the flare.
    for (const hub of [-lancerAxle, lancerAxle]) {
      const rim = (angle, drop = 0) => {
        const vertex = (r, x) => p(x, 0.326 + r * sin(angle) - drop, hub - r * cos(angle));
        // Follow the sill tuck where the ends turn down behind the tyre.
        const outer = 0.465;
        const panel = section(hub - outer * cos(angle));
        const [x] = lancerProfile.ring(panel, 0.326 + outer * sin(angle) - drop, 1)[0];
        return [vertex(0.384, x - 0.055), vertex(0.384, 0.904), vertex(0.412, 0.906), vertex(outer, x - 0.009)];
      };
      const rings = [rim(0, 0.141)];
      for (let j = 0; j <= 10; j++) rings.push(rim((PI * j) / 10));
      rings.push(rim(PI, 0.141));
      for (let j = 1; j < rings.length; j++) {
        const a = rings[j - 1],
          b = rings[j];
        const k = sin(((j - 1) * PI) / 11);
        m.quad(a[0], a[1], b[1], b[0], dark);
        m.quad(a[1], a[2], b[2], b[1], shade(0.64 + 0.25 * k));
        m.quad(a[2], a[3], b[3], b[2], shade(0.77 + 0.31 * k));
      }
      m.quad(...rings[0], dark);
      m.quad(...rings.at(-1), dark);
      const z = hub - 0.427;
      m.quad(p(0.648, 0.34, z), p(0.916, 0.34, z), p(0.915, 0.072, z - 0.053), p(0.669, 0.072, z - 0.053), shade(0.71));
      m.quad(p(0.65, 0.326, z - 0.006), p(0.917, 0.326, z - 0.006), p(0.917, 0.298, z - 0.011), p(0.65, 0.298, z - 0.011), dark);
    }
    const sill = [
      [-0.849, 0.884, 0.293],
      [-0.646, 0.864, 0.239],
      [0.62, 0.858, 0.231],
      [0.833, 0.888, 0.292],
    ].map(([z, x, t]) => [p(x - 0.058, t, z), p(x, 0.204, z), p(x - 0.011, 0.152, z), p(x - 0.106, 0.17, z)]);
    loft(sill, [shade(1.03), shade(0.72), dark, shade(0.51)]);
    m.quad(...sill[0], shade(0.68));
    m.quad(...sill.at(-1), shade(0.66));
    const mirror = [
      [0.746, 0.93, 1.008, 0.721, 0.597],
      [0.852, 0.954, 1.025, 0.71, 0.605],
      [0.88, 0.95, 1.067, 0.743, 0.58],
      [0.972, 0.961, 1.068, 0.703, 0.581],
      [1.003, 0.974, 1.036, 0.671, 0.592],
    ].map(([x, l, h, f, r]) => [p(x, l, r), p(x, l, f), p(x, h, f), p(x, h, r)]);
    loft(mirror, [dark, shade(0.95), shine, 0x151928]);
    m.quad(...mirror.at(-1), shade(0.83));
    m.quad(p(0.885, 0.963, 0.576), p(0.893, 1.052, 0.576), p(0.98, 1.046, 0.58), p(0.986, 0.978, 0.581), 0x6a829c);
    // Swept end plates with a broad mounting foot on the boot.
    const end = [
      [1.004, 0.716, 0.808, -1.682, -2.085],
      [1.079, 0.724, 0.803, -1.739, -2.107],
      [1.142, 0.741, 0.795, -1.816, -2.124],
      [1.316, 0.748, 0.788, -1.941, -2.15],
      [1.351, 0.748, 0.784, -1.978, -2.132],
    ].map(([y, i, o, f, r]) => [p(i, y, f), p(o, y, f), p(o, y, r), p(i, y, r)]);
    loft(end, [shade(0.91), shade(0.94), shade(0.57), shade(0.68)]);
    m.quad(...end.at(-1), shine);
    // Three diamonds follow the slight inward lean of each end plate.
    const badge = (z, y) => p(0.797 - 0.04 * y, 1.195 + y, -2.01 + z);
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3,
        q = (t, r) => badge(r * sin(t), r * cos(t));
      m.quad(badge(0, 0), q(a - PI / 6, 0.06), q(a, 0.104), q(a + PI / 6, 0.06), 0xfffdf7);
    }
  }
  // The rally wing's lower opening was blanked off. The upper blade
  // has a thin dark underside that stays visible from the chase camera.
  const wing = (sections, colors) =>
    loft(
      sections.map(([y, f, r]) => [
        [-0.761, y, f],
        [0.761, y, f],
        [0.761, y, r],
        [-0.761, y, r],
      ]),
      colors,
    );
  wing(
    [
      [1.003, -1.887, -2.03],
      [1.097, -1.931, -2.098],
      [1.124, -1.87, -2.121],
    ],
    [body, body, dim(body, 0.73), body],
  );
  m.quad([-0.761, 1.124, -1.87], [0.761, 1.124, -1.87], [0.761, 1.124, -2.121], [-0.761, 1.124, -2.121], shine);
  const blade = [-0.762, 0.762].map((x) => [
    [x, 1.293, -1.921],
    [x, 1.323, -2.135],
    [x, 1.287, -2.135],
    [x, 1.257, -1.921],
  ]);
  loft(blade, [0xf4f5f8, 0xacb1c1, 0x282e3a, 0xc2c9d4]);
  const scoop = [
    [-0.242, 0.119, 1.404, 1.415],
    [-0.114, 0.159, 1.389, 1.464],
    [0.121, 0.163, 1.381, 1.481],
  ].map(([z, x, l, h]) => [
    [-x, l, z],
    [x, l, z],
    [x * 0.887, h, z],
    [-x * 0.887, h, z],
  ]);
  loft(scoop, [dark, dim(body, 0.8), shine, body]);
  m.quad(...scoop.at(-1), body);
  m.quad([-0.135, 1.413, 0.122], [0.135, 1.413, 0.122], [0.124, 1.468, 0.122], [-0.124, 1.468, 0.122], dark);
  for (const [x, z, height] of [
    [-0.273, -0.463, 1.749],
    [0.312, -0.673, 1.642],
  ]) {
    m.box(x, 1.414, z, 0.041, 0.045, 0.052, dark);
    // Crossed strips keep the aerial visible from a side-on camera.
    for (const [dx, dz] of [
      [0.01, 0],
      [0, 0.01],
    ])
      m.quad(
        [x - dx, 1.42, z - dz],
        [x + dx, 1.42, z + dz],
        [x + dx * 0.9, height, z - 0.089 + dz * 0.9],
        [x - dx * 0.9, height, z - 0.089 - dz * 0.9],
        dark,
      );
  }
  exhaust(0.489, 0.249, -1.935, -2.226, 0xc4d8ec);
  return assembleCar(render, m, lamp, lancerTiles.wheel);
}
