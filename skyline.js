'use strict';
// BNR34 V-Spec II. Keep a high, almost level shoulder across the doors.
// The wings flare out either side of the narrower cabin and bonnet.
const skylineR34 = {
  tiles: shellTiles(168),
  axle: 1.3325,
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  table: [
    [-2.145, 0.818, 0.233, 0.63, 0.801, 0.978, 0.438, 1.016, 1.019, -0.098, 0.752, 1.005, 0.668, 1.012],
    [-2.057, 0.86, 0.205, 0.706, 0.829, 0.996, 0.539, 1.032, 1.034, -0.047, 0.782, 1.018, 0.704, 1.029],
    [-1.888, 0.881, 0.188, 0.794, 0.836, 0.998, 0.631, 1.036, 1.037, -0.009, 0.774, 1.02, 0.702, 1.03],
    [-1.676, 0.888, 0.173, 0.818, 0.829, 0.987, 0.673, 1.028, 1.035, 0, 0.776, 1.011, 0.722, 1.021],
    [-1.55, 0.89, 0.169, 0.829, 0.818, 0.978, 0.665, 1.05, 1.065, 0, 0.76, 1.009, 0.713, 1.029],
    [-1.3325, 0.89, 0.164, 0.837, 0.797, 0.962, 0.647, 1.148, 1.166, 0, 0.752, 1.025, 0.69, 1.106],
    [-1.113, 0.885, 0.158, 0.823, 0.787, 0.949, 0.626, 1.25, 1.266, 0, 0.75, 1.046, 0.681, 1.192],
    [-0.949, 0.873, 0.154, 0.803, 0.781, 0.941, 0.613, 1.312, 1.335, 0, 0.744, 1.068, 0.676, 1.238],
    [-0.806, 0.86, 0.153, 0.783, 0.779, 0.936, 0.604, 1.327, 1.354, 0, 0.741, 1.071, 0.673, 1.258],
    [-0.56, 0.845, 0.152, 0.764, 0.779, 0.928, 0.603, 1.333, 1.36, 0, 0.74, 1.073, 0.673, 1.264],
    [-0.285, 0.84, 0.15, 0.754, 0.78, 0.918, 0.607, 1.33, 1.358, 0, 0.742, 1.064, 0.675, 1.259],
    [-0.093, 0.839, 0.15, 0.747, 0.781, 0.911, 0.617, 1.315, 1.343, 0, 0.747, 1.052, 0.684, 1.234],
    [0.009, 0.84, 0.15, 0.744, 0.783, 0.907, 0.635, 1.276, 1.307, 0.01, 0.752, 1.04, 0.697, 1.2],
    [0.34, 0.842, 0.151, 0.734, 0.786, 0.897, 0.679, 1.108, 1.137, 0.034, 0.763, 0.981, 0.722, 1.066],
    [0.639, 0.853, 0.153, 0.737, 0.793, 0.891, 0.721, 0.951, 0.975, 0.049, 0.772, 0.919, 0.748, 0.944],
    [0.762, 0.863, 0.154, 0.749, 0.805, 0.89, 0.728, 0.904, 0.923, 0.044, 0.78, 0.902, 0.753, 0.905],
    [1.035, 0.882, 0.16, 0.768, 0.839, 0.89, 0.39, 0.893, 0.905, 0.004, 0.757, 0.902, 0.577, 0.878],
    [1.3325, 0.89, 0.164, 0.773, 0.855, 0.874, 0.391, 0.872, 0.878, 0, 0.757, 0.898, 0.566, 0.859],
    [1.547, 0.887, 0.159, 0.759, 0.854, 0.86, 0.373, 0.851, 0.858, 0.009, 0.74, 0.876, 0.551, 0.842],
    [1.761, 0.88, 0.153, 0.728, 0.846, 0.837, 0.349, 0.825, 0.833, 0.039, 0.726, 0.851, 0.531, 0.818],
    [1.96, 0.865, 0.15, 0.638, 0.834, 0.805, 0.341, 0.797, 0.803, 0.097, 0.72, 0.819, 0.504, 0.799],
    [2.067, 0.831, 0.147, 0.552, 0.812, 0.77, 0.333, 0.77, 0.777, 0.153, 0.733, 0.79, 0.51, 0.781],
  ],
  profile: coupeProfile({
    arch: 0.376,
    glass: [-1.676, 0.762],
    nose: [0.202, 0.233, 0.223, 0.171],
    tail: [-0.104, -0.155, -0.138, -0.098],
    lift: [0.04, 0.017, 0.007, 0.003],
  }),
  paint: paintSkyline,
  extras: skylineDetails,
};

function paintSkyline(kit, tile) {
  const seal = '#10121b',
    seam = '#686c79',
    silver = '#badaff';
  kit.sides((c) => {
    const { g, left } = c,
      { path, oval, gradient } = coupeSurface(c);
    g.fillStyle = gradient(0.145, 0.975, '#8e929e', '#d7dbe5', '#aeb3be', '#bdc3cf', '#d6dbe4', '#f4f6fb', '#cfd3df');
    g.fillRect(-2.2, 0.09, 4.4, 1.44);
    // Wide rear quarters fold into the door skin just below the handle.
    path(
      'M-2.163 .826 L-1.763 .866 L-1.057 .869 L-.489 .776 L.605 .744 L1.12 .803 L1.701 .786 L2.1 .706 L2.1 .648 L1.569 .717 L1.096 .738 L.608 .682 L-.501 .711 L-1.148 .804 L-1.693 .799 L-2.16 .765Z',
      '#ffffffaa',
    );
    path(
      'M-2.182 .731 L-1.49 .774 L-1.102 .766 L-.523 .694 L.643 .661 L1.29 .722 L2.128 .603 L2.129 .579 L1.268 .657 L.656 .588 L-.476 .617 L-1.087 .713 L-1.6 .737Z',
      '#9097ab58',
    );
    path(
      'M-.958 .374 L-.584 .305 L.677 .281 L.973 .389 L.94 .224 L-.939 .236Z',
      gradient(0.24, 0.38, '#fafbff', '#9399a8', '#aeb3c2'),
    );
    path('M.605 .905 Q.703 .847 .652 .265 Q.635 .237 .602 .237 L-.537 .246 Q-.62 .263 -.624 .505 L-.639 .924', null, seam, 0.012);
    path('M-.57 .828 H-.36 L-.369 .792 L-.549 .791Z', '#757989');
    path('M-.545 .837 H-.371 V.816 H-.545Z', '#fafaff', seam, 0.007);
    oval(-0.579, 0.814, 0.013, 0.012, '#393b49');
    // Tall B-pillar and the almost straight upper edge of the side glass.
    path(
      'M-1.416 .985 L-.997 1.259 Q-.942 1.295 -.84 1.295 L-.156 1.287 Q-.067 1.285 .006 1.241 L.641 .9 L-.64 .934Z',
      seal,
      seal,
      0.014,
    );
    const glass = gradient(0.927, 1.292, '#101929', '#334960', '#142033');
    path('M-.554 .96 L-.569 1.261 L-.176 1.254 Q-.096 1.254 -.035 1.22 L.52 .932Z', glass);
    path('M-.683 .964 L-1.326 1.007 L-.963 1.233 Q-.923 1.26 -.861 1.26 L-.696 1.26Z', glass);
    path('M-.525 1.254 L-.23 .954 L-.011 .948 L-.302 1.25Z M-1.102 1.14 L-.94 .992 L-.746 .975 L-1 1.201Z', '#9ec7f52f');
    path('M-.533 1.243 L-.141 1.24 L.415 .975 M-1.228 1.048 L-.917 1.241 H-.715', null, '#86a6c3', 0.01);
    path('M-.7 .951 L-.714 1.275 M-.581 .95 L-.594 1.27', null, '#3a4252', 0.009);
    path('M.623 .905 L.454 1.002 L.413 .911Z', seal);
    for (const z of [-skylineR34.axle, skylineR34.axle]) {
      for (const [r, a, col, w] of [
        [0.013, 0, '#7e8494', 0.016],
        [0.031, 0.252, '#f9fbff', 0.02],
      ]) {
        g.beginPath();
        g.arc(z, 0.326, skylineR34.profile.arch + r, a, PI - a);
        g.strokeStyle = col;
        g.lineWidth = w;
        g.stroke();
      }
    }
    if (!left) path('M-1.901 .88 H-1.732 V.733 H-1.901Z', null, seam, 0.011);
    path('M-2.151 .687 L-1.798 .691 L-1.624 .574 M1.642 .562 L1.78 .593 L2.12 .582', null, seam, 0.011);
    path('M-2.178 .967 Q-2.012 .964 -2.046 .807 L-2.18 .748Z', '#57111f', seal);
    path('M-2.164 .941 Q-2.067 .934 -2.082 .823 L-2.169 .79Z', '#c51b2a');
    path('M2.104 .773 L1.865 .794 L1.916 .655 L2.106 .622Z', '#293044', seal);
    path('M2.077 .745 L1.903 .773 L1.945 .677 L2.089 .652Z', '#8baecf');
    path('M2.081 .72 L1.936 .748 L1.952 .716 L2.079 .685Z', silver);
    path('M2.11 .497 L1.945 .5 L1.958 .446 L2.109 .441Z', '#ff8c17', '#6c3319');
    oval(0.819, 0.695, 0.051, 0.022, '#563528');
    oval(0.819, 0.697, 0.043, 0.015, '#ffa526');
    path('M.773 .607 H.854 L.847 .529 L.813 .508 L.777 .529Z', silver, seal, 0.008);
    path('M.781 .566 H.846 L.841 .534 L.813 .517 L.783 .534Z', '#ca1021');
    path('M-2.17 .347 L-1.718 .227 V.11 H-2.17Z M1.705 .221 L2.107 .22 V.107 H1.705Z', seal);
  });
  kit.tops((c) => {
    const { g } = c,
      { path, gradient, pair } = coupeSurface(c);
    g.fillStyle = gradient(-2.2, 2.2, '#d7dbe6', '#f4f6fb', '#f9faff', '#d9dee8', '#eef2fa');
    g.fillRect(-1, -2.2, 2, 4.4);
    path(
      'M-.563 -.078 Q0 -.123 .563 -.078 L.709 .721 Q0 .821 -.709 .721Z',
      gradient(-0.099, 0.768, '#18273c', '#465d77', '#101724'),
      seal,
      0.035,
    );
    path(
      'M-.547 -.944 Q0 -.89 .547 -.944 L.637 -1.561 Q0 -1.647 -.637 -1.561Z',
      gradient(-0.92, -1.613, '#19263c', '#384966', '#0d1523'),
      seal,
      0.032,
    );
    for (let i = 0; i < 7; i++) path('M-.531 ' + (-1.018 - i * 0.078) + ' h1.062', null, '#c7daff24', 0.008);
    path('M-.457 .677 L-.106 -.07 H.12 L-.213 .706Z M-.354 -1.542 L-.029 -.94 H.175 L-.133 -1.548Z', '#aacff927');
    path(
      'M-.63 .69 L-.298 .718 L.024 .672 M-.06 .722 L.25 .731 L.609 .69 M-.347 -1.513 L.222 -1.548 L.052 -1.567',
      null,
      seal,
      0.019,
    );
    pair(() => {
      path(
        'M.621 -.942 L.615 -.124 M.692 -1.617 L.594 -2.189 M.741 .799 L.673 1.81 L.423 2.162 L.28 2.188 H0',
        null,
        seam,
        0.012,
      );
      path('M.427 .843 L.31 2.147 L.365 2.069 L.474 .847Z', '#aeb5c2');
      path('M.432 .846 L.31 2.147 L.292 2.148 L.35 .895Z', '#fdfdff');
      path('M.69 .879 L.622 1.752 L.652 1.987 L.759 1.316Z', '#ffffff88');
      path('M.693 -1.914 L.542 -1.845 L.499 -2.082 L.721 -2.128Z', '#acb4c4');
    });
    // The V-Spec II's offset NACA inlet widens towards the windscreen.
    path(
      'M-.42 1.17 Q-.414 1.303 -.332 1.528 L-.281 1.528 Q-.257 1.321 -.182 1.17Z',
      gradient(1.17, 1.5, '#414858', '#9ea6b6', '#e1e5ed'),
      '#787f92',
      0.009,
    );
    path('M-.419 1.17 L-.39 1.24 L-.216 1.24 L-.181 1.17Z', seal);
  });
  skylineFront(kit);
  skylineRear(kit);
  skylineWheel(tile);
}

// A small stacked emblem, mirrored on the front projection only.
function skylineBadge(g, x, y, scale) {
  g.save();
  g.translate(x, y);
  g.scale(scale, Math.abs(scale));
  const draw = (d, fill, stroke, width) => {
    const p = new Path2D(d);
    g.fillStyle = fill;
    g.fill(p);
    if (stroke) {
      g.lineWidth = width;
      g.strokeStyle = stroke;
      g.stroke(p);
    }
  };
  draw('M-.058 .061 H.054 L.048 .022 H-.063Z', '#151821');
  draw(
    'M-.004 .056 H-.052 L-.058 .026 H-.009 L-.006 .044 H-.032 V.038 H-.024 V.034 H-.043 L-.04 .048 H-.005Z M0 .056 H.05 V.047 H.033 L.029 .026 H.013 L.017 .047 H0Z',
    '#c2e8ff',
  );
  draw(
    'M-.044 .017 H.031 Q.068 .015 .044 -.016 L.027 -.025 L.055 -.056 H.016 L-.004 -.031 H-.015 L-.021 -.056 H-.057Z',
    '#d81026',
    '#c1e6ff',
    0.008,
  );
  draw('M-.008 .004 H.018 L.013 -.009 H-.011Z', '#2e1321');
  g.restore();
}

function skylineFront(kit) {
  kit.face(skylineR34.tiles.front, 0.8, 0.7, (c) => {
    const { g } = c,
      { path, oval, pair, gradient, corners } = coupeSurface(c);
    g.fillStyle = gradient(0.135, 0.786, '#8e949e', '#eef1f7', '#b8bdcc', '#d0d5df', '#f8faff', '#b4b8c5', '#f8faff');
    g.fillRect(-1, 0.095, 2, 0.75);
    // Upper mesh grille, bumper slots and deep, finned intercooler.
    path('M-.347 .75 Q0 .74 .347 .75 L.286 .598 Q0 .58 -.286 .598Z', '#171921', '#6e7482', 0.015);
    path('M-.312 .732 H.312 L.27 .609 H-.27Z', '#090b12');
    for (let i = -9; i <= 9; i++) {
      const x = i * 0.027;
      path('M' + x + ' .619 l.039 .103 M' + x + ' .619 l-.039 .103', null, '#303747', 0.005);
    }
    skylineBadge(g, 0, 0.672, -0.91);
    path('M-.5 .474 H.5 L.439 .224 H-.439Z', '#808795', '#fdfdff', 0.014);
    path('M-.473 .451 H.473 L.422 .244 H-.422Z', '#090b12');
    path('M-.386 .432 H.386 V.259 H-.386Z', '#222736');
    for (let i = 0; i < 8; i++) path('M-.38 ' + (0.27 + i * 0.021) + ' h.76', null, '#566781', 0.011);
    path('M-.857 .223 L-.505 .196 L-.441 .21 H.441 L.505 .196 L.857 .223 V.103 H-.857Z', '#161822');
    path('M-.838 .19 L-.496 .167 H.496 L.838 .19', null, '#3b4050', 0.016);
    pair(() => {
      path('M.148 .263 V.43 M.372 .26 V.437', null, '#151826', 0.017);
      path('M.146 .548 H.381 L.363 .499 H.137Z', '#0d0f18', '#868d9b', 0.009);
      path('M.514 .427 L.803 .428 L.772 .243 L.484 .229Z', '#828a9d', '#fafbfc', 0.011);
      path('M.536 .41 H.777 L.746 .267 H.51Z', '#0a0c14');
      path('M.562 .394 L.549 .29 M.59 .394 L.578 .29 M.615 .394 L.603 .29', null, '#33384a', 0.011);
      path('M.669 .398 L.705 .28 H.736 L.757 .398Z', '#282f40');
      path('M.542 .509 L.829 .505 L.817 .438 L.537 .441Z', '#2f2023', '#767b8a', 0.009);
      path('M.553 .495 L.824 .49 L.817 .451 L.551 .453Z', '#ec7316');
      path('M.566 .484 H.783', null, '#ffc057', 0.013);
      // Angular two-lamp housing with a clear, ribbed corner lens.
      path(
        'M.35 .747 L.808 .762 L.831 .625 L.42 .59Z',
        gradient(0.585, 0.771, '#0e111c', '#424e62', '#151826'),
        '#07090e',
        0.016,
      );
      path('M.378 .728 L.734 .74 L.703 .627 L.434 .61Z', '#0c1120');
      path('M.403 .704 L.439 .624 L.528 .624 L.503 .698Z', '#87a6c8');
      oval(0.486, 0.664, 0.061, 0.049, '#182437');
      oval(0.486, 0.663, 0.048, 0.036, '#a2bddc');
      oval(0.485, 0.675, 0.037, 0.021, '#c3e6ff');
      path('M.534 .719 L.706 .725 L.68 .633 H.552Z', '#52667d');
      oval(0.615, 0.68, 0.076, 0.057, '#101421');
      oval(0.615, 0.68, 0.062, 0.05, '#aedafa');
      oval(0.615, 0.68, 0.053, 0.043, '#283549');
      path('M.73 .737 L.799 .74 L.81 .644 L.701 .634Z', '#89abc9');
      path('M.752 .723 L.735 .65 M.778 .724 L.769 .653 M.399 .731 L.796 .745', null, '#c7e9ff', 0.011);
      path('M.413 .578 L.835 .599', null, '#7d8490', 0.009);
    });
    corners();
    // Paint the bulbs last so corner shading cannot dim them below the
    // renderer's warm headlamp threshold.
    pair(() => oval(0.615, 0.68, 0.044, 0.037, '#fff6bb'));
  });
}

function skylineRear(kit) {
  const { rear, lit } = skylineR34.tiles;
  for (const on of [false, true])
    kit.face(on ? lit : rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const { path, oval, pair, gradient, corners } = coupeSurface(c);
      if (!on) {
        g.fillStyle = gradient(0.207, 1.019, '#878996', '#c0c6d1', '#f5f7fb', '#d1d6e0', '#a4a9b5', '#e7eaf3', '#f7f9ff');
        g.fillRect(-1, 0.146, 2, 0.93);
        path('M-.861 .674 Q0 .649 .861 .674', null, '#676b78', 0.016);
        path('M-.788 .636 Q0 .604 .788 .636', null, '#fdfdff', 0.015);
        path(
          'M-.622 1.028 L-.63 .999 Q-.335 .988 -.305 .912 L-.285 .704 H.285 L.305 .912 Q.335 .988 .63 .999 L.622 1.028',
          null,
          '#727888',
          0.011,
        );
        // High stop strip and central Nissan roundel over the pressed lettering.
        path('M-.187 .998 H.187 L.161 .971 H-.161Z', '#820c19', '#441223', 0.006);
        oval(0, 0.888, 0.052, 0.045, '#344056');
        oval(0, 0.888, 0.045, 0.04, '#bcdfff');
        oval(0, 0.888, 0.035, 0.031, '#46546a');
        path('M-.057 .889 H.057', null, '#c2e8ff', 0.024);
        path('M-.288 .579 H.288 L.254 .344 H-.254Z', gradient(0.343, 0.578, '#bcc2cf', '#5b6277', '#171b29'), '#828795', 0.011);
        path('M-.197 .549 H.197 V.369 H-.197Z', '#111725', '#7996ba', 0.008);
        path('M-.86 .383 H-.711 L-.664 .318 H.664 L.711 .383 H.86 V.117 H-.86Z', '#151721');
        for (const s of [-1, 1]) {
          const x = s * 0.631;
          path('M' + (x - 0.103) + ' .535 h.206 v-.082 h-.206Z', '#242432', '#7c8090', 0.01);
          path('M' + (x - 0.091) + ' .522 h.182 v-.054 h-.182Z', s < 0 ? '#99bddb' : '#9e1123');
          path('M' + (x - 0.084) + ' .506 h.168', null, s < 0 ? '#cfebff' : '#fa2732', 0.019);
        }
        skylineBadge(g, 0.39, 0.556, 0.88);
        corners();
      } else {
        path('M-.178 .995 H.178 L.156 .977 H-.156Z', '#ff4125');
      }
      // Outer lenses are larger. Keep the centre of each inner indicator
      // separate from the concentric red brake light rings.
      pair(() => {
        for (const [x, r, outer] of [
          [0.64, 0.113, true],
          [0.411, 0.089, false],
        ]) {
          const y = 0.851;
          if (!on) {
            oval(x, y, r + 0.022, r + 0.022, '#f9faff');
            oval(x, y + 0.005, r + 0.021, r + 0.021, '#676977');
            oval(x, y, r + 0.014, r + 0.014, '#280916');
            oval(x, y, r + 0.005, r + 0.005, '#6a0815');
            oval(x, y, r * 0.54, r * 0.54, '#540b1a');
            oval(x, y, r * 0.38, r * 0.38, outer ? '#bf0c1e' : '#d95d21');
            oval(x - 0.004, y + 0.01, r * 0.25, r * 0.16, outer ? '#ee2832' : '#ffb559');
          }
          g.beginPath();
          g.arc(x, y, r * 0.737, 0, TAU);
          g.lineWidth = r * 0.45;
          g.strokeStyle = on ? '#ff3e1a' : '#d61122';
          g.stroke();
          g.beginPath();
          g.arc(x, y, r * 0.767, 0.15, PI - 0.15);
          g.lineWidth = r * (on ? 0.21 : 0.12);
          g.strokeStyle = on ? '#ffb152' : '#fa4e4b';
          g.stroke();
          if (on && outer) oval(x, y, r * 0.38, r * 0.38, '#ff6541');
        }
      });
      g.restore();
      if (!on) {
        const word = (str, x, y, w, h, col, italic = false) =>
          label(g, str, X(x), Y(y), X(w) - X(0), Y(y) - Y(y + h), col, italic);
        word('S K Y L I N E', -0.239, 0.743, 0.478, 0.044, '#313b52');
        word('S K Y L I N E', -0.242, 0.75, 0.478, 0.044, '#b7dafa');
        word('GT-R', -0.154, 0.416, 0.299, 0.085, '#bfdeff', true);
        word('V·spec II', -0.482, 0.572, 0.164, 0.035, '#263048', true);
      }
    });
}

function skylineWheel(tile) {
  tile(skylineR34.tiles.wheel, 128, (g) => {
    g.translate(64, 64);
    function disc(r, col) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fillStyle = col;
      g.fill();
    }
    disc(66, '#101119');
    disc(58, '#262632');
    disc(53, '#141520');
    disc(48, '#a6afc0');
    disc(46, '#555d70');
    disc(43, '#202330');
    disc(40, '#0e111a');
    disc(34, '#676e77');
    disc(31, '#454a55');
    disc(23, '#212633');
    for (let i = 0; i < 6; i++) {
      g.rotate(TAU / 6);
      poly(g, '#343949', -10, -44, 11, -44, 8, -27, 13, -12, -12, -12, -8, -27);
      poly(g, '#788195', -9, -44, 7, -44, 4, -21, 9, -12, -11, -12, -6, -23);
      poly(g, '#c5cddc', -9, -44, -6, -44, -3, -23, -10, -12, -6, -24);
      poly(g, '#545d70', 7, -44, 9, -44, 7, -24, 11, -12, 6, -14, 4, -24);
    }
    disc(17, '#858da0');
    disc(14, '#555e71');
    disc(8, '#202535');
    disc(6, '#a3aec1');
    rect(g, '#454e61', -7, -2, 14, 4);
    for (let i = 0; i < 5; i++) {
      g.rotate(TAU / 5);
      g.save();
      g.translate(0, -12);
      disc(3, '#151927');
      disc(1.7, '#c1cde3');
      g.restore();
    }
  });
}

function skylineDetails({ factoryWing = true, m, body, dim, exhaust, loft, section }) {
  if (factoryWing) {
    // Body-colour leading edge and the darker adjustable trailing blade.
    const span = (x) => [
      [x, 1.22, -1.936],
      [x, 1.248, -2.059],
      [x, 1.258, -2.226],
      [x, 1.23, -2.226],
      [x, 1.207, -2.059],
      [x, 1.183, -1.936],
    ];
    const a = span(-0.76),
      b = span(0.76);
    [0xfafcff, 0x444955, 0x1e202b, 0x12131a, dim(body, 0.51), dim(body, 0.77)].forEach((col, i) => {
      const j = (i + 1) % a.length;
      m.quad(a[i], a[j], b[j], b[i], col);
    });
  }
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = (k) => dim(body, k * (s < 0 ? 1 : 0.92));
    if (factoryWing) {
      const stand = [
        [0.536, 0.716, 1.005, -1.781, -2.105],
        [0.581, 0.684, 1.061, -1.815, -2.084],
        [0.633, 0.693, 1.117, -1.919, -2.071],
        [0.673, 0.752, 1.214, -1.963, -2.142],
      ].map(([i, o, y, f, r]) => [p(i, y, f), p(o, y, f), p(o, y, r), p(i, y, r)]);
      loft(stand, [shade(0.86), shade(0.81), shade(0.55), shade(0.44)]);
      const end = [
        [-1.868, 1.177, 1.215, 0.754],
        [-1.956, 1.156, 1.249, 0.778],
        [-2.129, 1.154, 1.282, 0.785],
        [-2.253, 1.193, 1.295, 0.794],
      ].map(([z, l, h, x]) => [p(x - 0.057, h, z), p(x, h, z), p(x, l, z), p(x - 0.057, l, z)]);
      loft(end, [0xfbfcff, shade(0.83), shade(0.52), shade(0.62)]);
      m.quad(...end[0], shade(0.83));
      m.quad(...end.at(-1), shade(0.66));
    }
    // Slender foot and faceted mirror shell with a recessed blue lens.
    const mirror = [
      [0.747, 0.897, 0.98, 0.528, 0.392],
      [0.849, 0.932, 0.986, 0.502, 0.398],
      [0.87, 0.928, 1.029, 0.541, 0.366],
      [0.981, 0.934, 1.027, 0.511, 0.367],
      [1.035, 0.952, 1.004, 0.468, 0.386],
    ].map(([x, l, h, f, r]) => [p(x, l, r), p(x, l, f), p(x, h, f), p(x, h, r)]);
    loft(mirror, [0x151723, shade(0.86), body, 0x18202d]);
    m.quad(...mirror.at(-1), shade(0.71));
    m.quad(p(0.878, 0.942, 0.363), p(0.884, 1.016, 0.363), p(1.009, 1.003, 0.37), p(1.018, 0.956, 0.374), 0x6a87a3);
    const sill = [
      [-0.953, 0.886, 0.301],
      [-0.784, 0.877, 0.222],
      [-0.53, 0.864, 0.202],
      [0.618, 0.866, 0.195],
      [0.953, 0.883, 0.265],
    ].map(([z, x, y]) => [p(x - 0.044, y, z), p(x, 0.18, z), p(x - 0.008, 0.119, z), p(x - 0.088, 0.13, z)]);
    loft(sill, [shade(0.95), shade(0.61), shade(0.38), shade(0.49)]);
    m.quad(...sill[0], shade(0.51));
    m.quad(...sill.at(-1), shade(0.58));
    const lip = [
      [1.705, 0.85, 0.174],
      [1.96, 0.852, 0.172],
      [2.067, 0.804, 0.168],
    ].map(([z, x, y]) => [p(x - 0.041, y, z), p(x, 0.146, z), p(x, 0.098, z), p(x - 0.093, 0.114, z)]);
    // Meet the projecting chin on the last section of the bumper.
    const tip = skylineR34.table.at(-1);
    const edge = skylineR34.profile.ring(section(tip[0]), tip[2], s)[0];
    lip.push([edge, coupeLip(edge, 0.138), coupeLip(edge, 0.098), [edge[0] * 0.92, 0.114, edge[2]]]);
    loft(lip, [0x373a48, 0x181a24, 0x11131b, 0x171820]);
    m.quad(...lip[0], 0x181923);
    // Outer bumper skirts and the fins below the rear valance.
    const skirt = [
      [-1.715, 0.88, 0.296, 0.147],
      [-1.977, 0.87, 0.322, 0.18],
      [-2.15, 0.823, 0.376, 0.205],
    ].map(([z, x, y, l]) => [p(x - 0.039, y, z), p(x, y - 0.025, z), p(x - 0.02, l, z), p(x - 0.126, l, z)]);
    loft(skirt, [shade(0.94), shade(0.79), shade(0.45), shade(0.52)]);
    m.quad(...skirt[0], shade(0.53));
    m.quad(...skirt.at(-1), shade(0.69));
    for (const x of [0.21, 0.402])
      m.quad(p(x, 0.243, -1.843), p(x, 0.289, -2.263), p(x, 0.184, -2.276), p(x, 0.158, -1.845), 0x10121c);
  }
  m.quad([-0.724, 0.217, -1.808], [0.724, 0.217, -1.808], [0.705, 0.282, -2.272], [-0.705, 0.282, -2.272], 0x20232b);
  exhaust(-0.563, 0.248, -2.036, -2.321, 0xb4d0ea);
}
