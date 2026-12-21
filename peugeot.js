'use strict';
// Peugeot 206 WRC. The short three-door shell tucks in above the wide
// gravel tyres. Keep the 2.44 m axle spacing and 1.642 m track from drive.js.
const peugeotAxle = 1.22,
  peugeotTiles = shellTiles(17);
const peugeotSections = [
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  [-1.764, 0.817, 0.226, 0.575, 0.794, 0.943, 0.426, 0.971, 0.976, -0.058, 0.742, 0.959, 0.601, 0.969],
  [-1.709, 0.871, 0.205, 0.664, 0.817, 0.965, 0.615, 0.98, 0.99, -0.047, 0.768, 0.967, 0.702, 0.971],
  [-1.619, 0.918, 0.192, 0.741, 0.821, 0.979, 0.634, 1.076, 1.099, -0.047, 0.774, 0.991, 0.698, 1.044],
  [-1.483, 0.939, 0.185, 0.784, 0.814, 0.986, 0.621, 1.219, 1.247, -0.053, 0.759, 1.046, 0.675, 1.179],
  [-1.34, 0.944, 0.175, 0.797, 0.797, 0.978, 0.61, 1.323, 1.361, -0.042, 0.752, 1.105, 0.671, 1.278],
  [-1.22, 0.944, 0.169, 0.79, 0.789, 0.971, 0.601, 1.363, 1.397, -0.019, 0.748, 1.11, 0.665, 1.295],
  [-1.027, 0.937, 0.167, 0.766, 0.783, 0.963, 0.593, 1.383, 1.416, 0, 0.745, 1.104, 0.651, 1.31],
  [-0.884, 0.919, 0.163, 0.691, 0.776, 0.956, 0.589, 1.39, 1.427, 0, 0.744, 1.097, 0.645, 1.31],
  [-0.767, 0.875, 0.161, 0.604, 0.774, 0.947, 0.586, 1.393, 1.43, 0, 0.741, 1.089, 0.644, 1.307],
  [-0.649, 0.849, 0.16, 0.577, 0.776, 0.935, 0.586, 1.391, 1.429, 0, 0.739, 1.083, 0.643, 1.304],
  [-0.407, 0.84, 0.159, 0.557, 0.78, 0.919, 0.589, 1.38, 1.418, 0, 0.74, 1.069, 0.643, 1.297],
  [-0.19, 0.836, 0.158, 0.542, 0.784, 0.902, 0.597, 1.36, 1.394, 0, 0.746, 1.054, 0.653, 1.277],
  [0, 0.834, 0.158, 0.532, 0.789, 0.889, 0.614, 1.306, 1.346, 0, 0.748, 1.031, 0.662, 1.242],
  [0.264, 0.835, 0.158, 0.531, 0.794, 0.872, 0.644, 1.184, 1.224, 0.022, 0.754, 0.989, 0.689, 1.134],
  [0.547, 0.847, 0.159, 0.538, 0.801, 0.856, 0.681, 1.034, 1.071, 0.058, 0.765, 0.921, 0.712, 0.998],
  [0.688, 0.872, 0.159, 0.589, 0.811, 0.848, 0.703, 0.955, 0.991, 0.069, 0.774, 0.89, 0.739, 0.933],
  [0.829, 0.919, 0.16, 0.661, 0.833, 0.838, 0.727, 0.882, 0.921, 0.087, 0.79, 0.863, 0.758, 0.874],
  [0.95, 0.936, 0.161, 0.744, 0.864, 0.829, 0.563, 0.865, 0.887, 0.061, 0.799, 0.841, 0.739, 0.86],
  [1.22, 0.944, 0.162, 0.757, 0.881, 0.803, 0.501, 0.821, 0.844, 0.026, 0.81, 0.82, 0.692, 0.829],
  [1.427, 0.94, 0.164, 0.696, 0.877, 0.768, 0.471, 0.767, 0.799, 0.039, 0.801, 0.785, 0.677, 0.781],
  [1.602, 0.927, 0.165, 0.586, 0.857, 0.715, 0.441, 0.705, 0.731, 0.079, 0.799, 0.741, 0.665, 0.733],
  [1.736, 0.911, 0.166, 0.531, 0.847, 0.671, 0.385, 0.636, 0.656, 0.114, 0.79, 0.693, 0.644, 0.673],
  [1.854, 0.867, 0.166, 0.488, 0.826, 0.605, 0.343, 0.575, 0.579, 0.137, 0.761, 0.607, 0.593, 0.59],
];

const peugeotRed = '#de1026',
  peugeotNavy = '#142248',
  peugeotWhite = '#f5fbff',
  peugeotBlack = '#101523';
// Tint only the metal before laying down the glass, lenses and lettering.
function peugeotPaint(tile, paint, ink = peugeotNavy) {
  function metal(hex) {
    if (!paint) return hex;
    const c = parseInt(hex.slice(1), 16);
    return 'rgb(' + paint(c >> 16, (c >> 8) & 255, c & 255).join(',') + ')';
  }
  const kit = paintKit(tile, peugeotTiles);
  kit.sides((c) => {
    const { g, left, T } = c;
    g.save();
    const { path, oval, gradient } = coupeSurface(c);
    g.fillStyle = gradient(
      0.145,
      0.98,
      metal('#838998'),
      metal('#c5c9d4'),
      metal('#a2aab8'),
      metal('#c4cbd6'),
      metal('#e2e6f0'),
      metal('#f8faff'),
      metal('#c6cddd'),
    );
    g.fillRect(-2.2, 0.085, 4.4, 1.44);
    // Red sweep over the sill and around the rear wheel opening.
    path('M.736 .184 L.715 .268 C.239 .289 .273 .565 -.29 .589 Q-.685 .611 -.978 .658 L-1.304 .28 L-.801 .189Z', peugeotRed);
    path('M.707 .261 C.253 .288 .274 .563 -.29 .589 L-.831 .625 Q-.227 .647 -.057 .569 Q.276 .319 .707 .285Z', '#aa0d25');
    path('M.72 .736 Q.286 .846 -.343 .819 L-.38 .694 L.709 .64Z', '#c6d3e347');
    path('M-.453 .944 Q-.529 .535 -.501 .234 L.635 .224 Q.71 .511 .693 .842', null, '#464d61', 0.011);
    path('M-.428 .771 H-.253 Q-.24 .699 -.349 .687 Q-.45 .689 -.428 .771Z', '#575c69');
    path('M-.436 .761 H-.246 L-.264 .729 H-.426Z', metal('#ebedf3'), '#777b8d', 0.007);
    oval(-0.394, 0.706, 0.013, 0.012, '#171c27');
    path('M-1.716 .985 Q-1.582 1.19 -1.292 1.358 Q-.549 1.492 -.021 1.315 L.845 .836', null, '#656b79', 0.011);
    // Three-door glasshouse, small sliding window, cage and quarter window.
    path(
      'M-1.453 1.009 Q-1.426 1.27 -1.175 1.327 C-.768 1.383 -.311 1.383 -.061 1.284 Q.288 1.117 .792 .845 L-.366 .897 L-1.297 .946 Q-1.441 .947 -1.453 1.009Z',
      peugeotBlack,
      peugeotBlack,
      0.015,
    );
    const glass = gradient(0.89, 1.34, '#0c182b', '#374c63', '#1f2c42', '#0f1726');
    path(
      'M-1.399 1.006 Q-1.368 1.25 -1.149 1.287 Q-.889 1.323 -.599 1.317 L-.558 .947 L-1.274 .979 Q-1.386 .979 -1.399 1.006Z',
      glass,
    );
    path('M-.438 .932 L-.482 1.308 Q-.221 1.307 -.071 1.241 Q.213 1.115 .59 .884Z', glass);
    path(
      'M-.362 .941 L-.064 1.231 M-.122 .939 L-.306 1.28 M-1.208 .988 L-.755 1.294 M-.694 .968 L-1.046 1.294',
      null,
      '#8eb0cc80',
      0.024,
    );
    path('M-.011 .927 Q.071 1.085 .16 1.079 L.322 .914Z M-.41 .95 L-.386 1.141 Q-.28 1.215 -.234 1.158 L-.173 .946Z', '#101b2c');
    path('M-.367 .981 H-.083 V1.147 H-.367Z', '#5a839826', '#7997b8a8', 0.008);
    path('M-.219 1.289 L.039 .921 L.183 .907 L-.095 1.24Z M-1.111 1.283 L-.882 .976 L-.742 .971 L-.982 1.301Z', '#b7dcff29');
    path('M.54 .889 L.52 .979 L.754 .852Z', '#272e3d');
    // Gravel arch lips and the break where each bumper meets the wing.
    for (const z of [-peugeotAxle, peugeotAxle]) {
      for (const [r, w, col] of [
        [0.407, 0.033, '#eaf3ff76'],
        [0.39, 0.014, '#343b4f99'],
      ]) {
        g.beginPath();
        g.arc(z, 0.326, r, 0, PI);
        g.strokeStyle = col;
        g.lineWidth = w;
        g.stroke();
      }
    }
    path('M-1.79 .604 L-1.533 .554 M1.534 .558 L1.882 .526', null, '#515a69', 0.011);
    path('M-1.798 .94 Q-1.529 .961 -1.442 .883 C-1.435 .812 -1.675 .759 -1.792 .735Z', '#60122c', peugeotBlack, 0.011);
    path('M-1.785 .926 Q-1.568 .942 -1.465 .882 Q-1.505 .816 -1.785 .803Z', '#ef1c2a');
    path('M-1.778 .794 L-1.52 .842 L-1.773 .755Z', '#ff754a');
    oval(0.777, 0.735, 0.036, 0.017, '#58637a');
    oval(0.777, 0.737, 0.028, 0.012, '#e28b27');
    path('M1.745 .212 L1.745 .505 L1.842 .555 L1.803 .24Z', '#192236');
    path('M1.723 .246 V.493 L1.741 .492 L1.743 .224Z', '#757988');
    path('M-.77 .539 L.772 .48', null, '#2a183138', 0.024);
    path('M-.77 .554 L.772 .495', null, '#ffffff40', 0.008);
    path('M.172 .295 H.642 V.798 H.172Z', peugeotWhite, '#4e576b', 0.009);
    path('M.172 .707 H.642 V.798 H.172Z', peugeotNavy);
    path('M-.788 .249 L.135 .29 V.376 L-.762 .382Z', peugeotRed);
    path('M-.73 .821 H-.555 V.89 H-.73Z', peugeotNavy);
    path('M-.431 .244 H.146 V.326 H-.431Z', peugeotNavy);
    if (!left) {
      oval(-1.377, 0.744, 0.059, 0.059, '#151927');
      oval(-1.377, 0.744, 0.046, 0.046, '#a5bfda');
      oval(-1.377, 0.744, 0.024, 0.024, '#19223a');
    }
    g.restore();
    T('3', 0.292, 0.349, 0.22, 0.314, peugeotBlack);
    T('RALLY GREECE', 0.194, 0.731, 0.419, 0.049, peugeotWhite);
    T('PEUGEOT', -0.412, 0.617, 0.525, 0.063, ink);
    T('TOTAL', -0.695, 0.361, 0.718, 0.141, peugeotWhite);
    T('206', -1.312, 0.76, 0.528, 0.141, ink);
    T('PPG', -0.716, 0.837, 0.143, 0.04, peugeotWhite);
    T('MICHELIN', -0.4, 0.26, 0.514, 0.052, peugeotWhite);
    T('A. BLUETAMERACING', -1.254, 1.119, 0.56, 0.052, peugeotWhite);
    T('A. LEBERTRE', left ? -1.118 : -1.254, 1.034, 0.414, 0.052, peugeotWhite);
    for (const y of [1.036, 1.119]) {
      const x = c.X(left ? -0.626 : -1.35);
      ['#19925c', peugeotWhite, peugeotRed].forEach((col, i) => rect(g, col, x + (left ? -1 : 1) * i * 3, c.Y(y) - 9, 3, 9));
    }
    T('V-RALLY 3', 1.607, 0.331, 0.115, 0.041, ink);
    T('TOTAL', -1.751, 0.436, 0.166, 0.055, peugeotRed);
  });
  peugeotTop(kit, metal);
  peugeotFront(kit, metal, ink);
  peugeotRear(kit, metal, ink);
}

function peugeotTop(kit, metal) {
  kit.tops((c) => {
    const { g, X, Y, sx } = c;
    g.save();
    const { path, oval, gradient, pair } = coupeSurface(c);
    g.fillStyle = gradient(
      -2,
      2.1,
      metal('#a8b2c4'),
      metal('#dbe0ec'),
      metal('#f2f5fc'),
      metal('#c4cbd7'),
      metal('#e7ebf3'),
      metal('#bbc1d1'),
    );
    g.fillRect(-1, -2.2, 2, 4.4);
    // Steep glazed tailgate and the single rear wiper below the wing.
    path(
      'M-.555 -1.32 Q0 -1.398 .555 -1.32 L.647 -1.738 Q0 -1.822 -.647 -1.738Z',
      gradient(-1.32, -1.77, '#0c1826', '#364b66', '#131c2c', '#080d19'),
      peugeotBlack,
      0.034,
    );
    path('M-.473 -1.422 L.407 -1.722 M.473 -1.422 L-.407 -1.722', null, '#8faad197', 0.025);
    for (let i = 0; i < 6; i++) path('M-.58 ' + (-1.428 - i * 0.046) + ' h1.16', null, '#0b1425ac', 0.008);
    path('M-.073 -1.772 L.296 -1.691 M.06 -1.701 L.554 -1.653', null, peugeotBlack, 0.019);
    path('M-.208 -1.378 L.211 -1.378 V-1.397 H-.208Z', '#a7142b');
    path(
      'M-.541 .007 Q0 .122 .541 .007 L.706 .848 Q0 1.002 -.706 .848Z',
      gradient(0, 0.92, '#152339', '#394d66', '#112034', '#293951'),
      peugeotBlack,
      0.032,
    );
    path('M-.59 .78 L-.182 .103 M.59 .78 L.182 .103 M-.51 .252 L-.287 .21 M.51 .252 L.287 .21', null, '#9cc6ec8c', 0.025);
    pair(() => {
      path('M.122 .856 L.145 .602 Q.163 .473 .232 .462 H.383 Q.426 .482 .431 .566 L.484 .839Z', '#0a1121');
      path('M.191 .564 H.388 V.606 H.191Z', '#33465d');
      path('M.596 -.103 L.555 -1.268', null, '#4e596f', 0.009);
    });
    path('M-.132 .681 Q0 .719 .132 .681 L.588 .774 L.591 .841 Q0 .972 -.591 .841 L-.588 .774Z', '#111c30');
    path('M-.587 .802 L-.288 .857 L.033 .805 M-.018 .871 L.287 .822 L.579 .783', null, '#070d1d', 0.02);
    path('M.448 .242 L-.057 .899 L-.321 .86 L.243 .189Z M-.41 .23 L-.663 .571 L-.628 .722 L-.289 .219Z', '#abd8ff25');
    path('M-.554 .004 Q0 .11 .554 .004 L.587 .187 Q0 .266 -.587 .187Z', '#d4d9e3');
    path('M-.325 -.478 H.325 V-1.048 H-.325Z', peugeotWhite);
    // Hood pins, two hot air exits and smaller vents against the cowl.
    path('M-.254 .985 H.254 L.308 1.166 H-.308Z', peugeotWhite, '#768093');
    path('M-.219 1.015 H.219 L.24 1.128 H-.24Z', peugeotNavy);
    path(
      'M-.442 1.946 Q0 2.013 .442 1.946 L.589 1.616 Q0 1.538 -.589 1.616Z',
      gradient(1.569, 1.968, '#a90421', '#f72130', '#cf0826'),
    );
    pair(() => {
      path('M.587 .902 L.56 1.156 Q.556 1.589 .341 1.937', null, '#6d7482', 0.01);
      path('M.174 1.231 L.472 1.208 L.447 1.415 L.152 1.443Z', metal('#8a92a2'), '#f9fbff', 0.018);
      path('M.175 1.272 L.465 1.235 L.446 1.367 L.163 1.409Z', gradient(1.239, 1.408, '#0c121e', '#475364', '#111622'));
      path('M.182 1.306 L.452 1.27 M.176 1.353 L.45 1.318', null, '#8293ab', 0.008);
      path('M.359 .979 L.537 .954 L.533 1.033 L.35 1.062Z', peugeotBlack, '#697c93');
      oval(0.43, 1.601, 0.032, 0.03, '#202732');
      oval(0.43, 1.601, 0.018, 0.017, '#bfd6f1');
      // Red brows taper back along the crease of the fender.
      path('M.316 1.948 Q.754 1.314 .847 1.484 Q.903 1.663 .757 1.841 L.674 1.887Z', peugeotRed);
      path(
        'M.314 1.964 C.398 1.788 .719 1.483 .771 1.544 Q.85 1.645 .768 1.823 Q.665 1.949 .314 1.964Z',
        peugeotBlack,
        '#5e6572',
        0.018,
      );
      path(
        'M.354 1.938 Q.556 1.638 .746 1.57 Q.82 1.673 .74 1.816 Q.669 1.91 .354 1.938Z',
        gradient(1.57, 1.932, '#b3d6fd', '#50647b', '#1c2a43', '#c2e6ff'),
      );
      for (const [x, z, r] of [
        [0.512, 1.828, 0.069],
        [0.651, 1.745, 0.091],
      ]) {
        oval(x, z, r, r * 1.27, '#91b6de');
        oval(x, z, r * 0.84, r * 1.01, '#48566d');
        oval(x, z + 0.021, r * 0.72, r * 0.73, '#fff5c3');
        oval(x - 0.014, z - 0.064, r * 0.55, 0.014, '#ceebff');
      }
      path('M.739 1.635 Q.781 1.691 .729 1.789', null, '#eefaff', 0.018);
      path('M.402 1.917 L.658 1.871 L.725 1.816', null, '#cdecff', 0.014);
    });
    g.restore();
    kit.turned(g, '206 WRC', X(0), Y(0.143), 0.696 * sx, 13, peugeotNavy);
    kit.turned(g, 'TOTAL', X(0), Y(1.751), 0.721 * sx, 24, peugeotWhite);
    kit.turned(g, 'GREECE', X(0), Y(1.076), 0.346 * sx, 8, peugeotWhite);
    kit.turned(g, '3', X(0), Y(-0.763), 0.324 * sx, 46, peugeotBlack);
  });
}

// Faceted silver lion on the grille and tailgate, in panel coordinates.
function peugeotLion(g, x, y, w, front) {
  g.save();
  g.translate(x, y);
  g.scale(front ? -w : w, w);
  const emblem = new Path2D(
    'M-.4 .362 L-.274 .398 L-.24 .45 L-.045 .472 L.032 .414 L-.009 .31 L.045 .179 L.191 .024 Q.365 .034 .308 .222 L.282 .344 L.433 .456 L.396 .303 Q.493 .02 .229 -.068 L.337 -.22 L.314 -.448 H.069 L.092 -.385 L.206 -.333 L.132 -.223 L.002 -.161 L-.22 -.448 H-.46 L-.439 -.379 L-.296 -.337 L-.186 -.214 L-.155 -.051 L-.311 -.134 L-.456 -.103 L-.474 -.02 L-.371 .007 L-.331 -.032 L-.152 .103 L-.369 .123 L-.441 .198 L-.355 .239 L-.296 .197 L-.172 .22 L-.2 .299 L-.348 .261Z',
  );
  g.fillStyle = peugeotWhite;
  g.fill(emblem);
  g.restore();
}
function peugeotFront(kit, metal, ink) {
  kit.face(peugeotTiles.front, 0.7, 0.6, (c) => {
    const { g, X, Y } = c;
    g.save();
    const { path, gradient, pair, corners } = coupeSurface(c);
    g.fillStyle = gradient(
      0.153,
      0.61,
      metal('#777f90'),
      metal('#d4dbe8'),
      metal('#adb2c0'),
      metal('#bdc5d3'),
      metal('#fafcff'),
      metal('#818898'),
      metal('#d6dae4'),
    );
    g.fillRect(-1, 0.091, 2, 0.7);
    path('M-.383 .604 L-.297 .531 Q0 .473 .297 .531 L.383 .604Z', peugeotBlack, '#717e93', 0.012);
    path('M-.103 .586 H.103 L.066 .483 L0 .47 L-.066 .483Z', '#0c192d', '#a9c5d9', 0.011);
    peugeotLion(g, 0, 0.531, 0.104, true);
    path('M-.767 .502 Q0 .453 .767 .502', null, '#535968', 0.008);
    path('M-.314 .463 H.314 V.392 H-.314Z', peugeotNavy);
    // Broad, rounded radiator mouth with the cooler set back in shadow.
    path(
      'M-.591 .405 Q0 .375 .591 .405 C.653 .359 .483 .212 .249 .201 H-.249 C-.483 .212 -.653 .359 -.591 .405Z',
      '#747d8d',
      '#e4e6ed',
      0.012,
    );
    path('M-.558 .388 Q0 .371 .558 .388 C.616 .342 .433 .217 .237 .215 H-.237 C-.433 .217 -.616 .342 -.558 .388Z', '#0b0f19');
    path('M-.412 .366 H.412 V.266 L.262 .222 H-.262 L-.412 .266Z', '#1d2534');
    for (let i = -13; i <= 13; i++) path('M' + i * 0.029 + ' .249 v.111', null, '#3a4452', 0.009);
    for (let i = 0; i < 5; i++) path('M-.392 ' + (0.26 + 0.02 * i) + ' h.784', null, '#101624', 0.006);
    pair(() => {
      path('M.34 .24 V.371 M.128 .229 V.371', null, '#070b13', 0.017);
      path('M.551 .488 L.808 .499 L.814 .429 L.541 .421Z', peugeotRed);
      path('M.79 .397 L.853 .511 L.851 .216 L.8 .205Z', '#3c4353');
      path('M.782 .202 L.86 .182', null, '#8d929c', 0.013);
    });
    path('M-.134 .215 H.134 V.166 H-.134Z', peugeotWhite, peugeotBlack, 0.005);
    corners();
    g.restore();
    const text = (str, x, y, w, h, col) => kit.word(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, true);
    text('MICHELIN', -0.257, 0.402, 0.514, 0.052, peugeotWhite);
    text('BW 274 HX', -0.116, 0.175, 0.232, 0.033, peugeotBlack);
    for (const s of [-1, 1]) {
      text('TOTAL', s * 0.668 - 0.102, 0.443, 0.204, 0.039, peugeotWhite);
      text('V-RALLY 3', s * 0.654 - 0.1, 0.265, 0.2, 0.044, ink);
      text('EURODATACAR', s * 0.346 - 0.16, 0.176, 0.32, 0.034, ink);
    }
  });
}

function peugeotRear(kit, metal, ink) {
  for (const lit of [false, true])
    kit.face(lit ? peugeotTiles.lit : peugeotTiles.rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const { path, oval, gradient, pair, corners } = coupeSurface(c);
      if (!lit) {
        g.fillStyle = gradient(
          0.211,
          0.981,
          metal('#676e81'),
          metal('#b9becb'),
          metal('#d3d9e3'),
          metal('#e6eaf2'),
          metal('#8e95a3'),
          metal('#bac1cf'),
          metal('#d8dfe8'),
          metal('#f1f5ff'),
        );
        g.fillRect(-1, 0.11, 2, 1.02);
        path('M-.89 .571 Q0 .518 .89 .571', null, '#434956', 0.011);
        path('M-.677 .966 L-.463 .926 L-.38 .602 Q0 .565 .38 .602 L.463 .926 L.677 .966', null, '#6a7485', 0.01);
        path('M-.827 .316 Q0 .202 .827 .316 V.148 H-.827Z', '#15192a');
        path(
          'M-.361 .758 L-.281 .8 H.281 L.361 .758 L.314 .61 H-.314Z',
          gradient(0.604, 0.803, metal('#b3b8c2'), '#565d71', '#232639'),
        );
        path('M-.289 .74 H.289 V.626 H-.289Z', '#2360ae', peugeotBlack, 0.009);
        path('M-.244 .74 H.244 V.626 H-.244Z', peugeotWhite);
        path('M-.351 .954 Q0 .926 .351 .954 L.282 .801 H-.282Z', metal('#c5cbd6'));
        path('M-.32 .794 H.32 L.277 .765 H-.277Z', '#3c4254');
        oval(0, 0.866, 0.068, 0.063, peugeotNavy);
        peugeotLion(g, 0, 0.865, 0.113, false);
        path('M-.101 .37 H.101 V.295 H-.101Z', peugeotBlack);
        path('M-.083 .358 H.083 V.311 H-.083Z', '#cd1523');
        path('M-.302 .501 H.302 V.404 H-.302Z', peugeotRed);
        pair(() => {
          path('M.536 .49 L.798 .521 V.441 L.524 .41Z', peugeotNavy);
          path(
            'M.414 .722 Q.426 .942 .594 .95 L.823 .937 Q.879 .849 .762 .78 Q.659 .731 .414 .722Z',
            '#571227',
            peugeotBlack,
            0.012,
          );
          path('M.444 .744 Q.663 .757 .817 .841 L.791 .799 Q.67 .741 .444 .744Z', '#ff783e');
        });
        corners();
      }
      pair(() => {
        path(
          'M.441 .781 Q.469 .939 .593 .933 L.819 .921 Q.856 .843 .706 .811Z',
          lit ? '#ff3e1a' : gradient(0.779, 0.936, '#a30e21', '#eb1729', '#b5111d'),
        );
        path('M.47 .808 Q.681 .831 .807 .877', null, lit ? '#ff9b37' : '#ff4350', 0.016);
        path('M.511 .898 Q.638 .932 .771 .908', null, lit ? '#ffcf60' : '#fa5c66', 0.012);
        for (const x of [0.518, 0.607, 0.694]) oval(x, 0.86 + 0.13 * (x - 0.607), 0.033, 0.034, lit ? '#ff8124' : '#e6222a');
      });
      g.restore();
      if (!lit) {
        const text = (str, x, y, w, h, col) => label(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, true);
        text('BW 274 HX', -0.214, 0.65, 0.428, 0.071, peugeotBlack);
        text('PEUGEOT', -0.401, 0.838, 0.286, 0.055, ink);
        text('206', 0.144, 0.829, 0.23, 0.086, ink);
        text('TOTAL', -0.236, 0.42, 0.472, 0.069, peugeotWhite);
        for (const x of [-0.778, 0.546]) text('MICHELIN', x, 0.445, 0.231, 0.046, peugeotWhite);
      }
    });
}
function peugeotWheel(tile) {
  tile(peugeotTiles.wheel, 128, (g) => {
    g.translate(64, 64);
    function disc(r, col, x = 0, y = 0) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    }
    disc(65, '#11121b');
    disc(60, '#232532');
    disc(52, '#131622');
    label(g, 'MICHELIN', -23, -51, 46, 6, '#a0b0ce', true);
    disc(46, '#afb4c1');
    disc(44, '#fafcfc');
    disc(42, '#868c98');
    disc(40, '#edeeed');
    // Fifteen-slot gravel rim with recessed centre and four wheel bolts.
    for (let i = 0; i < 15; i++) {
      g.rotate(TAU / 15);
      poly(g, '#868c9b', -5, -39, 5, -39, 4, -28, -4, -28);
      poly(g, '#161826', -4, -38, 4, -38, 3, -30, -3, -30);
    }
    disc(26, '#c6ccd6');
    disc(24, '#f5f6f3');
    disc(16, '#a1a5b3');
    disc(9, '#292d38');
    disc(6, '#a8b0bc');
    disc(4, '#101421');
    for (let i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      disc(3.1, '#141921', 0, -13);
      disc(1.4, '#858d98', 0, -13);
    }
  });
}

function peugeot(render) {
  const profile = coupeProfile({
    arch: 0.382,
    glass: [-1.709, 0.829],
    nose: [0.219, 0.23, 0.224, 0.182],
    tail: [-0.148, -0.157, -0.139, -0.086],
    lift: [0.031, 0.02, 0.004, 0],
    chin: false,
  });
  const { m, lamp, loft, dim, exhaust } = shell({
    table: peugeotSections,
    axle: peugeotAxle,
    tiles: peugeotTiles,
    frontCap: [0.7, 0.6],
    profile,
  });
  const silver = 0xd6dae4,
    black = 0x141721;
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = (k) => dim(silver, k * (s < 0 ? 1 : 0.87));
    // Rolled end plates curve out from the hatch to meet the upper blade.
    const sides = [
      [0.565, 0.624, 1.014, -1.581, -1.734],
      [0.606, 0.657, 1.113, -1.602, -1.815],
      [0.661, 0.707, 1.232, -1.69, -1.9],
      [0.684, 0.731, 1.318, -1.704, -1.926],
      [0.662, 0.71, 1.388, -1.606, -1.929],
      [0.621, 0.676, 1.427, -1.597, -1.931],
      [0.547, 0.604, 1.441, -1.596, -1.942],
    ].map(([i, o, y, f, r]) => [p(i, y, f), p(o, y, f), p(o, y, r), p(i, y, r)]);
    loft(sides, [shade(0.98), shade(0.81), shade(0.66), shade(0.5)]);
    m.quad(...sides.at(-1), shade(1));
    // Compact mirror and black tubular stalk.
    const mirror = [
      [0.759, 0.873, 0.911, 0.556, 0.48],
      [0.832, 0.921, 0.953, 0.536, 0.472],
      [0.855, 0.91, 0.985, 0.564, 0.446],
      [0.972, 0.921, 0.998, 0.553, 0.442],
      [1.01, 0.934, 0.984, 0.518, 0.451],
    ].map(([x, l, h, f, r]) => [p(x, l, r), p(x, l, f), p(x, h, f), p(x, h, r)]);
    loft(mirror, [black, 0x263344, 0x485669, 0x121823]);
    m.quad(...mirror.at(-1), black);
    m.quad(p(0.863, 0.928, 0.438), p(0.869, 0.975, 0.438), p(0.97, 0.982, 0.437), p(0.97, 0.936, 0.437), 0x89b0ca);
    const skirt = [
      [-0.84, 0.91],
      [-0.64, 0.844],
      [0.57, 0.839],
      [0.842, 0.914],
    ].map(([z, x]) => [p(x - 0.041, 0.219, z), p(x, 0.18, z), p(x - 0.012, 0.137, z), p(x - 0.104, 0.145, z)]);
    loft(skirt, [shade(0.92), shade(0.69), black, shade(0.51)]);
    for (const zc of [-peugeotAxle, peugeotAxle]) {
      const z = zc - 0.415;
      m.quad(p(0.695, 0.307, z), p(0.933, 0.307, z), p(0.94, 0.062, z - 0.061), p(0.707, 0.062, z - 0.061), 0xaa1222);
      m.quad(p(0.706, 0.32, z - 0.006), p(0.931, 0.32, z - 0.006), p(0.934, 0.248, z - 0.026), p(0.709, 0.248, z - 0.026), black);
    }
  }
  // Both aerofoils have a slight crown. Five fences follow the upper one.
  function blade(w, y, f, r, rise) {
    const sections = [-1, -0.8, -0.4, 0, 0.4, 0.8, 1].map((t) => {
      const h = y - 0.042 * t * t;
      return [
        [w * t, h, f],
        [w * t, h + rise, r],
        [w * t, h + rise - 0.041, r],
        [w * t, h - 0.032, f],
      ];
    });
    loft(sections, [silver, 0x676e81, 0x383c4a, 0xacb3be]);
    m.quad(...sections[0], 0xabb1bd);
    m.quad(...sections.at(-1), 0x9197a3);
  }
  const span = 0.636,
    height = 1.464;
  blade(span, height, -1.596, -1.945, 0.042);
  blade(0.658, 1.141, -1.573, -1.826, 0.031);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.4 * span,
      y = height - 0.042 * (i * 0.4) ** 2;
    const fin = [
      [-1.624, 0.001],
      [-1.692, 0.051],
      [-1.889, 0.103],
      [-1.94, 0.108],
    ].map(([z, h]) => [
      [x - 0.008, y - 0.01, z],
      [x + 0.008, y - 0.01, z],
      [x + 0.008, y + h, z],
      [x - 0.008, y + h, z],
    ]);
    loft(fin, [black, 0x7d8699, 0xf1f4fa, 0xb7bfcd]);
    m.quad(...fin.at(-1), 0x606978);
  }
  // Cockpit air intake and whip antennae.
  const scoop = [
    [-0.481, 0.151, 1.397, 1.424],
    [-0.288, 0.191, 1.389, 1.468],
    [-0.106, 0.201, 1.353, 1.47],
    [-0.069, 0.191, 1.347, 1.454],
  ].map(([z, x, l, h]) => [
    [-x, l, z],
    [x, l, z],
    [x * 0.86, h, z],
    [-x * 0.86, h, z],
  ]);
  loft(scoop, [black, 0x7f879c, silver, 0xa9b4c6]);
  m.quad(...scoop.at(-1), silver);
  m.quad([-0.158, 1.383, -0.066], [0.158, 1.383, -0.066], [0.139, 1.441, -0.066], [-0.139, 1.441, -0.066], black);
  for (const [x, y, z, h] of [
    [-0.238, 1.404, -0.284, 0.306],
    [0.226, 1.412, -0.384, 0.186],
    [0, 1.398, -1.169, 0.184],
  ]) {
    m.box(x, y, z, 0.04, 0.05, 0.043, black);
    const pole = (l, w) => [
      [x - w, y + l, z - l * 0.29],
      [x, y + l, z - l * 0.29 - w],
      [x + w, y + l, z - l * 0.29],
      [x, y + l, z - l * 0.29 + w],
    ];
    loft([pole(0.019, 0.011), pole(h, 0.005)], [black, black, black, black]);
  }
  exhaust(-0.491, 0.221, -1.774, -1.973, 0xa9c6df);
  return assembleCar(render, m, lamp, peugeotTiles.wheel);
}

function assembleCar(render, m, lamp, wheelTile, popUps, rims = 0, ride = 0) {
  const wheel = new Mesh(),
    shadow = new Mesh(),
    white = 0xffffff;
  // Give the tread enough vertices to sit flat through a rotation. The
  // inner ring keeps the painted rim rigid as the sidewall flexes.
  const segments = 32, radius = 0.326, bead = 0.26;
  for (let j = 0; j < segments; j++) {
    const p = (i, x, r) => [x, r * sin((i * TAU) / segments), r * cos((i * TAU) / segments)];
    wheel.quad(
      p(j, -0.117, radius),
      p(j, 0.117, radius),
      p(j + 1, 0.117, radius),
      p(j + 1, -0.117, radius),
      j % 4 < 2 ? 0x23232c : 0x2d2c32,
    );
    for (const s of [-1, 1]) {
      const x = s * 0.119, color = rims ? 0x191922 : white, tile = rims ? 0 : wheelTile;
      const uv = ([, y, z]) => [0.5 + s * 0.498 * z / radius, 0.5 - 0.498 * y / radius];
      const face = (a, b, c) => wheel.tri(a, b, c, color, tile, [...uv(a), ...uv(b), ...uv(c)]);
      const a = p(j, x, bead), b = p(j + 1, x, bead),
        outer = p(j, s * 0.117, radius), next = p(j + 1, s * 0.117, radius);
      face([x, 0, 0], a, b);
      face(a, outer, next);
      face(a, next, b);
    }
  }
  if (rims) jdmRims(wheel, rims);
  shadow.quad(
    [-0.93, 0.003, -1.755],
    [0.932, 0.003, -1.755],
    [0.932, 0.003, 1.707],
    [-0.93, 0.003, 1.707],
    0x211c22,
  );
  shadow.quad([-0.94, 0, -2.04], [1.08, 0, -2.04], [1.26, 0, 2.05], [-0.93, 0, 2.05], 0x52382a);
  shadow.quad([-0.81, 0, -2.146], [0.93, 0, -2.146], [1.08, 0, -2.04], [-0.94, 0, -2.04], 0x52382a);
  const body = render.upload(m),
    raised = popUps && render.upload(popUps),
    brakes = render.upload(lamp),
    tyre = render.upload(wheel),
    blob = render.upload(shadow);
  const draw = (c, ghost = false, wear = null) => {
    const a = cos(c.yaw),
      b = sin(c.yaw);
    const { cgOffset } = c;
    const x = c.x - b * cgOffset,
      z = c.z - a * cgOffset;
    const y = c.y - c.groundPitch * cgOffset;
    const roadPitch = road.notes
      ? c.near.grade * cos(c.yaw - c.near.yaw) + c.near.bank * sin(c.yaw - c.near.yaw)
      : 0;
    if (!ghost)
      render.draw(blob, x, (c.near.y || 0) - roadPitch * cgOffset + 0.03, z, c.yaw, roadPitch, c.groundRoll);
    // The body rides on its springs: `heave`, `pitch` and `roll` are where
    // the suspension holds it over the road.
    const pose = [x, y + ride + (c.heave || 0), z, c.yaw, c.pitch + c.groundPitch, c.roll + c.groundRoll];
    if (wear) render.wear(wear);
    render.draw(body, ...pose);
    // Tail lamps glow at night, and fully under braking.
    // A lamp broken in a crash stays dark: draw the side that still works.
    const night = render.lampsOn(),
      working = ([left, right]) => (left && right ? 0 : left ? -1 : right ? 1 : null),
      tail = working(c.lights?.rear ?? [true, true]),
      head = working(c.lights?.front ?? [true, true]);
    if ((c.braking || night) && tail !== null) {
      render.emit(c.braking ? 1 : 0.6);
      render.half(tail);
      render.draw(brakes, ...pose);
      render.half(0);
      render.emit(0);
    }
    if (night && raised) render.draw(raised, ...pose);
    if (night && !ghost && head !== null) {
      // Headlamps: a second pass over the body keeps only the lit lenses.
      render.lenses(true);
      render.emit(1);
      render.half(head);
      render.draw(raised || body, ...pose);
      render.half(0);
      render.emit(0);
      render.lenses(false);
    }
    if (wear) render.wear();
    for (const w of c.wheels) {
      const squash = c.airborne ? 0 : w.squash;
      render.tyreFlex(w.spin, squash, squash ? w.flexX : 0, squash ? w.flexZ : 0);
      const cs = cos(w.angle), sn = sin(w.angle);
      render.draw(
        tyre,
        c.x + a * w.x + b * w.z,
        // A wheel at full droop hangs from the body, clear of the road.
        c.y + chassis.radius - squash + c.groundPitch * w.z + c.groundRoll * w.x + (w.hang || 0),
        c.z + a * w.z - b * w.x,
        c.yaw + w.angle,
        c.groundPitch * cs + c.groundRoll * sn,
        c.groundRoll * cs - c.groundPitch * sn,
      );
    }
    render.tyreFlex();
  };
  // A livery repaints the untextured panels. Textured ones follow the atlas.
  function repaint(mesh, buffer, paint) {
    const data = mesh.data.slice();
    if (paint)
      for (let i = 0; i < data.length; i += 9)
        if (data[i + 8] === 0) {
          const out = paint(data[i + 3] * 255, data[i + 4] * 255, data[i + 5] * 255);
          for (let k = 0; k < 3; k++) data[i + 3 + k] = out[k] / 255;
        }
    render.stream(buffer, { data });
  }
  draw.recolor = (paint) => {
    repaint(m, body, paint);
    if (raised) repaint(popUps, raised, paint);
  };
  draw.release = () => [body, raised, brakes, tyre, blob].filter(Boolean).forEach(render.release);
  return draw;
}
