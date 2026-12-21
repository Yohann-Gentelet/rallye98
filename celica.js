'use strict';
// Toyota Celica GT-Four ST205, Group A. The bonnet drops between the
// front wings. The long backlight runs nearly to the spoiler feet.
const celicaTiles = shellTiles(84),
  celicaAxle = 1.27,
  celicaProfile = coupeProfile({
    arch: 0.38,
    glass: [-1.727, 0.844],
    chin: false,
    nose: [0.246, 0.288, 0.274, 0.208],
    tail: [-0.093, -0.156, -0.142, -0.107],
    lift: [0.038, 0.014, 0.006, 0.003],
  });
const celicaSections = [
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  [-2.046, 0.793, 0.239, 0.567, 0.787, 0.866, 0.388, 0.928, 0.946, -0.094, 0.713, 0.904, 0.595, 0.917],
  [-1.965, 0.848, 0.219, 0.654, 0.81, 0.9, 0.528, 0.947, 0.96, -0.042, 0.737, 0.927, 0.657, 0.937],
  [-1.852, 0.872, 0.207, 0.715, 0.82, 0.92, 0.594, 0.957, 0.973, -0.012, 0.753, 0.938, 0.692, 0.949],
  [-1.727, 0.881, 0.195, 0.758, 0.817, 0.926, 0.632, 0.966, 0.985, 0, 0.756, 0.942, 0.694, 0.954],
  [-1.548, 0.884, 0.192, 0.772, 0.802, 0.923, 0.635, 1.016, 1.04, 0, 0.746, 0.948, 0.682, 0.99],
  [-1.27, 0.885, 0.19, 0.775, 0.781, 0.912, 0.608, 1.103, 1.136, 0, 0.723, 0.972, 0.656, 1.056],
  [-1.047, 0.878, 0.185, 0.752, 0.768, 0.899, 0.591, 1.176, 1.21, 0, 0.707, 0.996, 0.637, 1.119],
  [-0.804, 0.863, 0.179, 0.722, 0.76, 0.884, 0.57, 1.238, 1.271, 0, 0.695, 1.022, 0.623, 1.173],
  [-0.627, 0.852, 0.175, 0.701, 0.758, 0.87, 0.566, 1.26, 1.293, 0, 0.697, 1.024, 0.62, 1.19],
  [-0.412, 0.846, 0.172, 0.685, 0.76, 0.86, 0.567, 1.267, 1.3, 0, 0.699, 1.018, 0.626, 1.193],
  [-0.194, 0.844, 0.17, 0.672, 0.761, 0.852, 0.572, 1.26, 1.293, 0, 0.704, 1.009, 0.631, 1.181],
  [0, 0.845, 0.169, 0.663, 0.765, 0.843, 0.584, 1.23, 1.259, 0, 0.709, 0.988, 0.645, 1.161],
  [0.129, 0.847, 0.17, 0.657, 0.768, 0.837, 0.606, 1.179, 1.21, 0.009, 0.718, 0.955, 0.663, 1.113],
  [0.405, 0.85, 0.173, 0.655, 0.772, 0.826, 0.655, 1.042, 1.072, 0.026, 0.732, 0.904, 0.692, 0.994],
  [0.669, 0.855, 0.175, 0.662, 0.775, 0.817, 0.688, 0.91, 0.942, 0.047, 0.741, 0.851, 0.714, 0.891],
  [0.844, 0.867, 0.178, 0.683, 0.795, 0.809, 0.717, 0.834, 0.864, 0.052, 0.77, 0.825, 0.741, 0.831],
  [1.046, 0.88, 0.182, 0.721, 0.829, 0.804, 0.362, 0.825, 0.852, 0.006, 0.724, 0.821, 0.53, 0.803],
  [1.27, 0.885, 0.185, 0.734, 0.84, 0.795, 0.352, 0.813, 0.844, 0, 0.721, 0.818, 0.526, 0.79],
  [1.498, 0.883, 0.183, 0.7, 0.834, 0.78, 0.342, 0.799, 0.825, 0.014, 0.7, 0.804, 0.517, 0.777],
  [1.683, 0.877, 0.179, 0.646, 0.831, 0.754, 0.33, 0.766, 0.787, 0.048, 0.686, 0.784, 0.51, 0.752],
  [1.834, 0.857, 0.175, 0.558, 0.815, 0.722, 0.304, 0.722, 0.738, 0.112, 0.68, 0.754, 0.514, 0.706],
  [1.934, 0.823, 0.174, 0.47, 0.79, 0.685, 0.291, 0.669, 0.684, 0.187, 0.691, 0.723, 0.514, 0.682],
];
const celicaGreen = '#079358',
  celicaRed = '#e1222c',
  celicaInk = '#111521',
  celicaSilver = '#c4e7ff',
  celicaPaper = '#f3faff',
  celicaSponsor = '#132953';

// Three ellipses, drawn in the same projected coordinates as the panels.
function celicaEmblem(g, x, y, w, color) {
  g.save();
  g.translate(x, y);
  g.scale(w, w);
  g.strokeStyle = color;
  g.lineWidth = 0.063;
  for (const [cy, rx, ry] of [
    [0, 0.5, 0.317],
    [0.109, 0.382, 0.15],
    [-0.045, 0.139, 0.264],
  ]) {
    g.beginPath();
    g.ellipse(0, cy, rx, ry, 0, 0, TAU);
    g.stroke();
  }
  g.restore();
}

function celicaPaint(tile) {
  const kit = paintKit(tile, celicaTiles),
    seam = '#797e8b';
  kit.sides((c) => {
    const { g, left, T, front } = c;
    g.save();
    const { path, oval, gradient } = coupeSurface(c);
    g.fillStyle = gradient(0.153, 0.96, '#878b96', '#d2d7e3', '#adb3c1', '#c4cbd7', '#e3e5ee', '#fff', '#dde1e9');
    g.fillRect(-2.2, 0.093, 4.4, 1.41);
    // Each arch gets a separate pair of curved Castrol stripes.
    path(
      'M-2.084 .67 Q-2.004 .952 -1.738 .932 C-2.029 .711 -1.43 .739 -1.078 .625 Q-.594 .48 -.86 .234 Q-1.202 .401 -1.423 .585 L-2.088 .575Z',
      celicaGreen,
    );
    path(
      'M-1.718 .927 C-1.97 .676 -1.33 .742 -.97 .612 Q-.551 .468 -.855 .247 Q-.33 .374 -.451 .488 C-.71 .704 -1.732 .675 -1.556 .903 Q-1.6 .946 -1.718 .927Z',
      celicaRed,
    );
    path('M1.032 .674 Q.546 .581 .874 .199 L1.139 .335Z', celicaGreen);
    path('M.862 .683 C.589 .546 .737 .291 .81 .213 C.425 .302 .472 .615 .862 .683Z', celicaRed);
    path('M1.449 .789 Q1.828 .69 1.565 .55 Q1.786 .523 1.984 .676 L2.01 .727Z', celicaGreen);
    path('M-.514 .332 Q-.225 .249 .554 .294 L.587 .232 L-.493 .218Z', '#85899c6b');
    path('M-.424 .889 Q-.495 .79 -.457 .255 Q-.303 .22 .648 .241 Q.733 .637 .679 .839', null, seam, 0.012);
    path('M-.377 .806 H-.188 L-.205 .759 H-.371Z', seam);
    path('M-.363 .805 H-.196 L-.21 .779 H-.351Z', '#f8faff', seam, 0.007);
    oval(-0.392, 0.777, 0.013, 0.012, '#393b49');
    // Quarter glass is set into the broad painted sail panel.
    path('M-1.543 .928 C-1.331 1.041 -.999 1.246 -.632 1.272 L-.422 1.227 Q-.968 1.192 -1.421 .89Z', celicaRed);
    path(
      'M-1.346 .929 Q-1.039 1.186 -.673 1.228 Q-.277 1.315 .038 1.219 L.729 .839 L.62 .84 L.007 1.158 Q-.466 1.331 -1.245 .925Z',
      celicaGreen,
    );
    path('M-1.287 .936 Q-.924 1.19 -.515 1.212 Q-.207 1.242 -.025 1.186 L.684 .838 L-.396 .886Z', celicaInk, celicaInk, 0.019);
    const glass = gradient(0.87, 1.211, '#0d1626', '#354960', '#162033');
    path('M-1.191 .961 Q-.939 1.126 -.544 1.179 L-.465 .92Z', glass);
    path('M-.361 .91 L-.44 1.18 Q-.219 1.207 -.051 1.161 L.581 .869Z', glass);
    path(
      'M-1.073 .955 L-.725 1.128 M-.785 1.144 L-.527 .93 M-.31 .936 L.028 1.122 M-.212 1.172 L.111 .905',
      null,
      '#869bb088',
      0.024,
    );
    path('M-.321 1.184 L-.046 .903 L.153 .887 L-.135 1.175Z M-.919 1.103 L-.757 .948 L-.589 .941 L-.811 1.125Z', '#bbdaff24');
    path('M-.299 .938 L.003 .92 V1.082 H-.299Z', null, '#799db376', 0.007);
    path('M.653 .85 L.481 .945 L.434 .86Z', celicaInk);
    for (const hub of [-celicaAxle, celicaAxle]) {
      for (const [r, a, col, w] of [
        [0.391, 0, '#444a5577', 0.015],
        [0.407, 0.25, '#ffffff8c', 0.015],
      ]) {
        g.beginPath();
        g.arc(hub, 0.326, r, a, PI - a);
        g.strokeStyle = col;
        g.lineWidth = w;
        g.stroke();
      }
    }
    // Rally plate and small printed markings stay pale on the dark paint.
    path('M-.124 .316 H.343 V.824 H-.124Z', celicaPaper, '#677486', 0.006);
    path('M-.122 .739 H.34 V.823 H-.122Z', '#153273');
    path('M.36 .765 H.571 L.502 .689 H.36Z', celicaRed);
    celicaEmblem(g, left ? -0.558 : -1.12, 0.813, 0.112, celicaRed);
    oval(0.813, 0.647, 0.034, 0.02, '#e97620');
    if (left) {
      oval(-1.655, 0.833, 0.063, 0.056, '#20242c');
      oval(-1.655, 0.833, 0.047, 0.042, '#9cb2d1');
      oval(-1.655, 0.833, 0.028, 0.025, '#263345');
    }
    path('M-2.073 .825 Q-1.853 .853 -1.771 .751 L-1.804 .649 L-2.083 .615Z', '#481423', celicaInk);
    path('M-2.065 .807 Q-1.874 .83 -1.802 .748 L-1.826 .669 L-2.069 .647Z', '#ed8520');
    path('M-2.059 .593 L-1.75 .588 L-1.595 .532 M1.597 .512 L1.968 .469', null, seam);
    path('M1.961 .701 Q1.797 .711 1.839 .578 L1.974 .53Z', '#283042', celicaInk);
    path('M1.975 .405 L1.824 .427 L1.839 .355 L1.984 .339Z', '#e57919', '#482a19');
    path('M-2.058 .312 L-1.634 .244 V.102 H-2.073Z M1.621 .213 L1.952 .194 V.092 H1.621Z', celicaInk);
    g.restore();
    T('2', -0.01, 0.364, 0.229, 0.339, celicaInk);
    T('RALLYE 98', -0.091, 0.758, 0.399, 0.045, celicaSilver);
    T('TOYOTA', left ? -1.127 : -1.038, 0.774, 0.502, 0.074, celicaRed);
    T('Castrol', -0.939, 0.67, 0.412, 0.084, celicaRed);
    T('Castrol', 1.004, 0.737, 0.416, 0.074, celicaRed);
    T('REPSOL', -0.097, 0.258, 0.409, 0.056, celicaSponsor);
    T('MICHELIN', -1.992, 0.442, 0.316, 0.057, celicaSponsor);
    T('CIBIE', 1.679, 0.365, 0.13, 0.046, celicaSponsor);
    T('TOYOTA', 0.369, 0.714, 0.15, 0.035, celicaSilver);
    T('J. KANERVA', -0.951, 0.982, 0.423, 0.052, celicaSilver);
    for (const [i, t] of ['OZ', 'RECARO', 'DENSO', '4WD'].entries()) T(t, -0.353, 0.664 - i * 0.069, 0.195, 0.039, celicaSponsor);
    // Use otherwise empty space above the front fender for the wing decals.
    if (front && !left) {
      rect(g, '#f8f9fd', 115, 5, 140, 41);
      label(g, 'Castrol', 136, 38, 96, 24, celicaRed, true);
      rect(g, '#fff', 120, 50, 135, 32);
      label(g, 'GT-FOUR', 132, 74, 108, 16, celicaSponsor, true);
    }
  });
  celicaTop(kit);
  celicaFront(kit);
  celicaRear(kit);
  celicaWheel(tile);
}

function celicaTop(kit) {
  kit.tops((c) => {
    const { g, X, Y, sx } = c;
    g.save();
    const { path, oval, gradient, pair } = coupeSurface(c);
    g.fillStyle = gradient(-2.2, 2.2, '#d7dae3', '#eff1f7', '#fafbfd', '#d9dee4', '#fff');
    g.fillRect(-1, -2.2, 2, 4.4);
    // Wrap the roof sweeps around the screens and down the hatch pillars.
    pair(() => {
      path(
        'M.219 .075 Q.519 .182 .595 .063 L.593 -.468 Q.597 -.644 .648 -1.285 L.522 -.604 Q.504 -.223 .401 -.162 Q.148 -.072 .219 .075Z',
        celicaGreen,
      );
      path('M.22 -.085 Q.437 -.128 .472 -.394 L.622 -1.47 L.612 -.992 L.498 -.218 Q.398 .041 .22 -.085Z', celicaRed);
      path(
        'M.658 .822 Q.757 1.653 .654 2.141 L.476 2.127 C.713 1.731 .552 1.518 .302 1.255 Q.206 1.019 .428 1.047 Q.632 1.083 .658 .822Z',
        celicaGreen,
      );
      path('M.474 2.109 Q.565 1.548 .317 1.38 Q.19 1.257 .371 1.369 Q.611 1.452 .553 1.988 L.537 2.112Z', celicaRed);
      path('M.721 .905 L.653 1.633 L.638 1.964 L.45 2.095 L0 2.122 M.679 -1.724 L.592 -2.153', null, '#757c89', 0.01);
      path('M.377 .935 L.313 1.606 L.365 1.526Z', '#b7bcc7');
      oval(0.403, 1.928, 0.032, 0.03, '#192335');
      oval(0.403, 1.928, 0.017, 0.016, '#b3cde4');
    });
    path(
      'M-.54 .066 Q0 .005 .54 .066 L.695 .792 Q0 .917 -.695 .792Z',
      gradient(0.03, 0.861, '#122136', '#394c64', '#0e1725'),
      celicaInk,
      0.034,
    );
    path(
      'M-.522 -.671 Q0 -.626 .522 -.671 L.61 -1.58 Q0 -1.692 -.61 -1.58Z',
      gradient(-0.672, -1.615, '#14223a', '#364963', '#0f1725'),
      celicaInk,
      0.039,
    );
    path('M-.445 .21 L-.197 .816 M.445 .21 L.197 .816 M-.49 -1.566 L.408 -.784 M-.408 -.784 L.49 -1.566', null, '#829fb9', 0.034);
    path('M-.429 .754 L-.039 .148 H.144 L-.161 .812Z M-.345 -1.585 L.082 -.764 H.281 L-.123 -1.603Z', '#b8e4ff26');
    for (let i = 0; i < 8; i++) path('M-.51 ' + (-0.901 - i * 0.081) + ' h1.02', null, '#b1b8c633', 0.008);
    path('M-.57 .755 L-.303 .806 L.009 .747 M-.02 .824 L.246 .809 L.595 .745', null, celicaInk, 0.019);
    path(
      'M-.548 .084 Q0 .028 .548 .084 L.589 .278 Q0 .195 -.589 .278Z M-.543 -.661 Q0 -.618 .543 -.661 L.56 -.889 Q0 -.821 -.56 -.889Z',
      celicaInk,
    );
    celicaEmblem(g, 0.357, 0.176, 0.143, celicaSilver);
    celicaEmblem(g, -0.357, -0.763, 0.143, celicaSilver);
    // Roof roundel, forward-facing number, bonnet outlet and washer jet.
    path('M-.303 -.278 H.303 V-.616 H-.303Z', celicaGreen);
    oval(0, -0.446, 0.26, 0.159, celicaSilver);
    oval(0, -0.446, 0.23, 0.143, celicaGreen);
    path('M-.254 -.524 H.254 V-.368 H-.254Z', celicaSilver);
    path('M-.25 1.484 Q0 1.572 .25 1.484 L.276 1.266 Q0 1.214 -.276 1.266Z', '#8e97a8', '#fff', 0.019);
    path('M-.226 1.467 Q0 1.532 .226 1.467 L.248 1.289 Q0 1.249 -.248 1.289Z', '#10121a');
    for (let i = 0; i < 5; i++) path('M-.209 ' + (1.307 + i * 0.034) + ' h.418', null, '#394052', 0.012);
    celicaEmblem(g, 0, 1.401, 0.144, celicaSilver);
    oval(0.304, 1.376, 0.043, 0.049, '#415062');
    oval(0.304, 1.389, 0.031, 0.034, celicaInk);
    path('M-.257 1.047 H.257 L.279 1.191 H-.279Z', '#202431');
    g.restore();
    kit.turned(g, 'TOYOTA', X(-0.07), Y(0.176), 0.586 * sx, 12, celicaSilver);
    label(g, 'TOYOTA', X(-0.221), Y(-0.829), 0.578 * sx, 13, celicaSilver, true);
    kit.turned(g, 'Castrol', X(0), Y(-0.445), 0.447 * sx, 13, celicaRed);
    kit.turned(g, '2', X(0), Y(-0.181), 0.139 * sx, 17, celicaSponsor);
    kit.turned(g, 'GT-FOUR', X(0), Y(1.122), 0.45 * sx, 9, '#ffd250');
    kit.turned(g, 'Castrol', X(0), Y(1.804), 0.774 * sx, 25, celicaRed);
  });
}

function celicaFront(kit) {
  kit.face(celicaTiles.front, 0.8, 0.7, (c) => {
    const { g, X, Y } = c;
    g.save();
    const { path, oval, gradient, pair, corners } = coupeSurface(c);
    g.fillStyle = gradient(0.153, 0.73, '#949aa7', '#f7f8fb', '#cdd2db', '#e3e7ed', '#fff', '#dde1eb');
    g.fillRect(-1, 0.091, 2, 0.75);
    // Narrow oval grille and the horizontal cooling slot below it.
    path(
      'M-.26 .619 Q0 .642 .26 .619 Q.285 .606 .242 .535 Q.23 .505 .194 .504 H-.194 Q-.23 .505 -.242 .535 Q-.285 .606 -.26 .619Z',
      '#10111a',
      '#79808e',
      0.013,
    );
    for (let j = -8; j <= 8; j++) {
      const x = j * 0.025;
      path('M' + x + ' .517 l.047 .093 M' + x + ' .517 l-.047 .093', null, '#323848', 0.005);
    }
    celicaEmblem(g, 0, 0.652, 0.096, '#354152');
    path('M-.318 .471 H.318 L.294 .441 H-.294Z', '#141821');
    path('M-.559 .407 Q0 .42 .559 .407 L.524 .229 Q0 .194 -.524 .229Z', '#797f8c', '#f9fbfe', 0.016);
    path('M-.533 .39 H.533 L.502 .243 Q0 .217 -.502 .243Z', '#10131b');
    for (let i = 0; i < 5; i++) path('M-.48 ' + (0.252 + 0.029 * i) + ' h.96', null, '#393c45', 0.01);
    path('M-.217 .401 H.217 V.273 H-.217Z', celicaPaper, celicaInk, 0.01);
    path('M-.88 .193 L-.51 .177 Q0 .138 .51 .177 L.88 .193 V.09 H-.88Z', '#191d28');
    pair(() => {
      path('M.29 .243 V.383 M.423 .25 V.381 M.219 .469 V.446 M.093 .468 V.447', null, '#545963', 0.014);
      path('M.599 .382 L.806 .394 L.803 .31 L.606 .298Z', '#632711', '#323746', 0.012);
      path('M.608 .368 L.8 .38 L.793 .327 L.617 .315Z', '#ef8017');
      path('M.637 .35 L.785 .359', null, '#ffb740', 0.011);
      path('M.592 .271 L.77 .284 L.748 .234 L.574 .228Z', '#151822', '#fff', 0.009);
      path('M.785 .717 Q.895 .498 .704 .553 L.62 .708Z', celicaGreen);
      path('M.54 .715 Q.455 .474 .64 .501 L.685 .529 L.595 .73Z', celicaRed);
      path('M.033 .68 L.304 .672 Q.411 .711 .523 .681', null, '#697583', 0.008);
    });
    corners();
    // Four independent reflectors. The larger outer lamps sit higher on
    // the fenders. Only their warm centres pass the night lighting mask.
    pair(() => {
      for (const [x, y, r] of [
        [0.391, 0.578, 0.085],
        [0.636, 0.609, 0.106],
      ]) {
        oval(x, y, r + 0.022, r + 0.018, '#898f9c');
        oval(x, y + 0.005, r + 0.016, r + 0.016, '#151826');
        oval(x, y, r + 0.003, r + 0.002, gradient(y - r, y + r, '#b2d8ff', '#182337', '#667f98', '#0f1524'));
        oval(x, y, r * 0.84, r * 0.84, '#bfdff9');
        oval(x, y + 0.006, r * 0.746, r * 0.69, '#637d94');
        oval(x, y + 0.017, r * 0.639, r * 0.484, '#35475d');
        oval(x, y - 0.009, r * 0.465, r * 0.39, '#fff6bd');
        oval(x - 0.014, y + r * 0.49, r * 0.39, r * 0.124, '#caeaff');
        for (const offset of [-0.61, 0.61]) {
          const u = x + r * offset;
          path('M' + u + ' ' + (y - 0.032) + ' v.061', null, '#e1f3ff', 0.006);
        }
      }
    });
    g.restore();
    const text = (str, x, y, w, h, color) => kit.word(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), color, true);
    text('ST 205', -0.164, 0.302, 0.328, 0.067, celicaInk);
    for (const x of [-0.792, 0.556]) text('MICHELIN', x, 0.414, 0.236, 0.043, celicaSponsor);
  });
}

function celicaRear(kit) {
  for (const on of [false, true])
    kit.face(on ? celicaTiles.lit : celicaTiles.rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const { path, gradient, pair, corners } = coupeSurface(c);
      if (!on) {
        g.fillStyle = gradient(0.238, 0.94, '#969ca8', '#d0d5df', '#f3f5fa', '#fff', '#acb3be', '#dfe4ec', '#fcfcff');
        g.fillRect(-1, 0.149, 2, 0.92);
        path('M-.85 .326 L-.645 .293 H.645 L.85 .326 V.09 H-.85Z', '#171921');
        path('M-.833 .607 Q0 .554 .833 .607', null, '#717782', 0.011);
        path('M-.592 .962 L-.559 .8 H.559 L.592 .962', null, '#7f8796');
        // Rear hatch lock panel sits between two separate lamp clusters.
        path('M-.405 .817 H.405 L.381 .596 Q.368 .559 .322 .557 H-.322 Q-.368 .559 -.381 .596Z', '#151821', '#525767', 0.012);
        path('M-.359 .796 H.359 V.593 H-.359Z', '#090b12');
        path('M-.277 .764 H.277 V.63 H-.277Z', celicaPaper, '#6d87a2', 0.009);
        path('M-.536 .827 Q-.569 .898 -.296 .924 Q-.364 .867 -.306 .816Z', celicaRed);
        path('M-.277 .817 Q-.372 .933 -.085 .928 Q-.142 .882 -.113 .818Z', celicaGreen);
        celicaEmblem(g, -0.024, 0.867, 0.114, celicaRed);
        path('M.014 .552 Q.088 .494 .014 .373 Q.233 .342 .227 .52 L.184 .55Z', celicaRed);
        path('M.224 .553 Q.302 .492 .223 .376 Q.421 .357 .47 .459 Q.465 .534 .347 .548Z', celicaGreen);
        pair(() => {
          path(
            'M.364 .809 L.709 .796 Q.803 .797 .813 .741 L.807 .648 Q.792 .624 .716 .625 L.37 .618Z',
            '#3c0d19',
            celicaInk,
            0.013,
          );
          path('M.68 .785 L.76 .778 Q.805 .761 .799 .65 L.679 .643Z', '#ea761b');
          path('M.698 .719 L.777 .713', null, '#ffb342', 0.022);
          path('M.309 .784 L.32 .642', null, '#a2bdd8', 0.012);
        });
        corners();
      }
      // Leave the plate, indicators and reverse lights out of the lit tile.
      pair(() => {
        const color = on ? '#fb381f' : '#ba1226';
        path('M.382 .784 H.519 V.639 H.382Z M.535 .784 L.667 .78 V.643 H.535Z', color);
        path('M.41 .727 V.684 M.573 .742 V.682 M.634 .735 V.688', null, on ? '#ff9b43' : '#e62f32', on ? 0.044 : 0.029);
        if (on) g.clearRect(0.454, 0.674, 0.047, 0.094);
        else {
          path('M.454 .768 H.501 V.674 H.454Z', '#bed9f0');
          path('M.462 .739 H.496', null, '#f8faff', 0.027);
        }
        path('M.391 .776 H.512 M.547 .768 H.652', null, on ? '#ffcb71' : '#fa4954', 0.011);
      });
      g.restore();
      if (!on) {
        const word = (str, x, y, w, h, col, italic = false) => label(g, str, X(x), Y(y), X(w) - X(0), Y(0) - Y(h), col, italic);
        word('TOYOTA', 0.051, 0.835, 0.383, 0.063, celicaRed);
        word('ST 205', -0.216, 0.656, 0.432, 0.083, celicaInk);
        word('Castrol', -0.492, 0.386, 0.455, 0.12, celicaRed, true);
        for (const x of [-0.794, 0.525]) word('MICHELIN', x, 0.44, 0.279, 0.047, celicaSponsor, true);
      }
    });
}

function celicaWheel(tile) {
  tile(celicaTiles.wheel, 128, (g) => {
    g.translate(64, 64);
    function disc(r, col) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fillStyle = col;
      g.fill();
    }
    disc(66, '#101119');
    disc(59, '#242630');
    disc(52, '#151620');
    disc(45, '#f7f8f2');
    disc(43, '#a9b0c1');
    disc(40, '#e3e7e9');
    disc(38, '#10121b');
    disc(30, '#686d7e');
    disc(25, '#494c59');
    disc(18, '#181a24');
    for (let i = 0; i < 5; i++) {
      g.rotate(TAU / 5);
      poly(g, '#858a96', -9, -42, 10, -42, 9, -26, 14, -10, -14, -10, -8, -24);
      poly(g, '#fafbf4', -8, -42, 7, -42, 6, -25, 11, -11, -12, -11, -6, -25);
      poly(g, '#d0d3d9', -7, -39, -4, -38, -2, -24, -10, -12, -6, -26);
      if (i === 2) label(g, 'OZ', -6, -30, 12, 6, celicaRed, true);
    }
    disc(16, '#f6f7ee');
    disc(9, '#292d38');
    disc(6, '#a2aab8');
    disc(4, '#1a1c24');
    for (let i = 0; i < 5; i++) {
      g.rotate(TAU / 5);
      g.save();
      g.translate(0, -12);
      disc(3, '#20232c');
      disc(1.3, '#969baa');
      g.restore();
    }
  });
}

function celica(render) {
  const { m, lamp, dim, loft, exhaust } = shell({
    table: celicaSections,
    axle: celicaAxle,
    tiles: celicaTiles,
    profile: celicaProfile,
  });
  const body = 0xf5f6fa,
    ink = 0x131521;
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = (k) => dim(body, k * (s < 0 ? 1 : 0.91));
    // The wing feet follow the sloping hatch. The top curves inwards in
    // three steps so it meets the blade without a separate end plate.
    const wing = [
      [0.536, 0.698, 0.908, -1.592, -2.015],
      [0.553, 0.681, 0.977, -1.655, -2.089],
      [0.576, 0.657, 1.065, -1.796, -2.129],
      [0.567, 0.642, 1.131, -1.849, -2.143],
      [0.538, 0.624, 1.168, -1.864, -2.15],
      [0.487, 0.587, 1.192, -1.869, -2.151],
      [0.443, 0.536, 1.202, -1.873, -2.152],
    ].map(([i, o, y, f, r]) => [p(i, y, f), p(o, y, f), p(o, y, r), p(i, y, r)]);
    // Map the lettering directly onto the outside face of the second section.
    const shades = [shade(0.9), shade(0.81), shade(0.68), shade(0.56)];
    loft(wing.slice(0, 2), shades);
    const lower = wing[1],
      upper = wing[2];
    m.quad(lower[0], lower[1], upper[1], upper[0], shades[0]);
    m.quad(
      lower[2],
      lower[1],
      upper[1],
      upper[2],
      shades[1],
      celicaTiles.side + 3,
      (s * 124) / 256,
      28 / 256,
      (s > 0 ? 124 : 248) / 256,
      52 / 256,
    );
    m.quad(lower[2], lower[3], upper[3], upper[2], shades[2]);
    m.quad(lower[3], lower[0], upper[0], upper[3], shades[3]);
    loft(wing.slice(2), shades);
    m.quad(...wing.at(-1), body);
    const mirror = [
      [0.748, 0.826, 0.918, 0.604, 0.48],
      [0.829, 0.859, 0.932, 0.579, 0.469],
      [0.856, 0.855, 0.975, 0.606, 0.416],
      [0.953, 0.866, 0.969, 0.575, 0.418],
      [0.991, 0.885, 0.947, 0.524, 0.43],
    ].map(([x, l, h, f, r]) => [p(x, l, r), p(x, l, f), p(x, h, f), p(x, h, r)]);
    loft(mirror, [ink, 0x272d3b, 0x464e5c, 0x141c2b]);
    m.quad(...mirror.at(-1), 0x212335);
    m.quad(p(0.871, 0.869, 0.413), p(0.874, 0.956, 0.413), p(0.964, 0.948, 0.416), p(0.967, 0.888, 0.418), 0x7393b4);
    // Folded rocker panels between the wheels, flexible green mudguards.
    const sill = [
      [-0.882, 0.875, 0.246],
      [-0.642, 0.847, 0.223],
      [0.611, 0.845, 0.21],
      [0.873, 0.878, 0.249],
    ].map(([z, x, t]) => [p(x - 0.05, t, z), p(x, 0.185, z), p(x - 0.012, 0.15, z), p(x - 0.103, 0.161, z)]);
    loft(sill, [shade(0.91), shade(0.68), ink, shade(0.51)]);
    m.quad(...sill[0], shade(0.56));
    m.quad(...sill.at(-1), shade(0.62));
    for (const hub of [-celicaAxle, celicaAxle]) {
      const z = hub - 0.412;
      m.quad(p(0.65, 0.319, z), p(0.908, 0.319, z), p(0.916, 0.069, z - 0.049), p(0.669, 0.069, z - 0.049), 0x0b7048);
      m.quad(p(0.658, 0.314, z - 0.003), p(0.908, 0.314, z - 0.003), p(0.91, 0.286, z - 0.01), p(0.658, 0.286, z - 0.01), ink);
    }
  }
  const blade = [-0.535, 0.535].map((x) => [
    [x, 1.197, -1.872],
    [x, 1.225, -2.152],
    [x, 1.182, -2.152],
    [x, 1.15, -1.872],
  ]);
  const [a, b] = blade;
  // The forward right-hand tile carries the Castrol print above its fender.
  m.quad(a[1], b[1], b[0], a[0], 0xffffff, celicaTiles.side + 3, 136 / 256, 37 / 256, 117 / 256, 7 / 256);
  m.quad(a[2], b[2], b[1], a[1], dim(body, 0.78));
  m.quad(a[3], b[3], b[2], a[2], dim(body, 0.47));
  m.quad(a[0], b[0], b[3], a[3], body);
  const scoop = [
    [-0.099, 0.129, 1.27, 1.277],
    [-0.043, 0.158, 1.254, 1.32],
    [0.012, 0.163, 1.248, 1.321],
  ].map(([z, x, l, h]) => [
    [-x, l, z],
    [x, l, z],
    [x * 0.86, h, z],
    [-x * 0.86, h, z],
  ]);
  loft(scoop, [ink, dim(body, 0.76), body, dim(body, 0.85)]);
  m.quad(...scoop.at(-1), dim(body, 0.82));
  m.quad([-0.136, 1.268, 0.014], [0.136, 1.268, 0.014], [0.117, 1.309, 0.014], [-0.117, 1.309, 0.014], ink);
  for (const x of [-0.247, 0.247]) {
    m.box(x, 1.298, -0.546, 0.042, 0.034, 0.044, ink);
    const pole = (y, z, r) => [
      [x - r, y, z],
      [x, y, z - r],
      [x + r, y, z],
      [x, y, z + r],
    ];
    loft([pole(1.306, -0.546, 0.011), pole(1.64, -0.674, 0.007)], [ink, ink, ink, ink]);
  }
  exhaust(0.436, 0.242, -1.954, -2.238, 0xb9d8f0);
  return assembleCar(render, m, lamp, celicaTiles.wheel);
}
