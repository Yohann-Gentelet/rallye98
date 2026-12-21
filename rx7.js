'use strict';
// Mazda RX-7 FD3S. The last two pairs trace the outer and inner slopes of
// each wing, then climb the curved side glass between the two screens.
const rx7FD = {
  tiles: shellTiles(128),
  axle: 1.2125,
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, sweep, two x/y pairs
  table: [
    [-1.89, 0.808, 0.245, 0.54, 0.785, 0.824, 0.39, 0.862, 0.866, -0.155, 0.742, 0.847, 0.61, 0.858],
    [-1.79, 0.853, 0.218, 0.61, 0.787, 0.842, 0.39, 0.866, 0.869, -0.06, 0.732, 0.86, 0.61, 0.866],
    [-1.61, 0.88, 0.188, 0.67, 0.78, 0.843, 0.615, 0.866, 0.884, 0, 0.73, 0.857, 0.665, 0.862],
    [-1.39, 0.893, 0.175, 0.696, 0.772, 0.842, 0.588, 0.935, 0.957, 0, 0.716, 0.87, 0.649, 0.908],
    [-1.2125, 0.895, 0.168, 0.703, 0.77, 0.84, 0.564, 1.005, 1.033, 0, 0.705, 0.888, 0.633, 0.954],
    [-0.98, 0.886, 0.161, 0.69, 0.763, 0.83, 0.535, 1.099, 1.135, 0, 0.699, 0.922, 0.62, 1.038],
    [-0.82, 0.872, 0.154, 0.678, 0.756, 0.821, 0.517, 1.146, 1.184, 0, 0.692, 0.942, 0.61, 1.088],
    [-0.64, 0.86, 0.15, 0.664, 0.753, 0.811, 0.509, 1.17, 1.209, 0, 0.69, 0.948, 0.6, 1.102],
    [-0.36, 0.846, 0.149, 0.65, 0.751, 0.795, 0.509, 1.176, 1.218, 0, 0.688, 0.94, 0.601, 1.106],
    [-0.15, 0.842, 0.15, 0.641, 0.75, 0.784, 0.515, 1.16, 1.201, 0, 0.69, 0.923, 0.605, 1.092],
    [0, 0.842, 0.151, 0.638, 0.748, 0.779, 0.53, 1.115, 1.155, 0, 0.69, 0.912, 0.608, 1.056],
    [0.28, 0.846, 0.153, 0.634, 0.744, 0.772, 0.581, 0.986, 1.022, 0.028, 0.699, 0.86, 0.638, 0.95],
    [0.52, 0.855, 0.155, 0.637, 0.741, 0.773, 0.633, 0.864, 0.894, 0.046, 0.71, 0.812, 0.669, 0.85],
    [0.71, 0.865, 0.157, 0.643, 0.778, 0.759, 0.68, 0.782, 0.803, 0.055, 0.745, 0.774, 0.712, 0.778],
    [0.89, 0.88, 0.159, 0.664, 0.807, 0.75, 0.321, 0.78, 0.785, 0, 0.688, 0.788, 0.464, 0.752],
    [1.2125, 0.89, 0.16, 0.695, 0.825, 0.752, 0.296, 0.752, 0.761, 0, 0.673, 0.792, 0.46, 0.731],
    [1.45, 0.887, 0.159, 0.67, 0.828, 0.734, 0.291, 0.72, 0.727, 0, 0.676, 0.766, 0.466, 0.703],
    [1.64, 0.875, 0.15, 0.586, 0.82, 0.683, 0.297, 0.675, 0.682, 0.032, 0.676, 0.72, 0.467, 0.664],
    [1.795, 0.857, 0.144, 0.49, 0.81, 0.598, 0.302, 0.599, 0.605, 0.08, 0.703, 0.651, 0.471, 0.604],
    [1.91, 0.801, 0.136, 0.368, 0.794, 0.492, 0.326, 0.507, 0.511, 0.184, 0.744, 0.512, 0.59, 0.516],
  ],
  profile: coupeProfile({
    arch: 0.369,
    glass: [-1.61, 0.71],
    nose: [0.23, 0.216, 0.243, 0.227],
    tail: [-0.184, -0.257, -0.255, -0.151],
    lift: [0.027, 0.035, 0.006, 0.016],
  }),
  paint: paintRX7,
  extras: rx7Details,
};

// Draw curves in the same metre coordinates as the mesh. Neutral shades
// take the selected paint. Blue glass, warm lenses and dark trim stay fixed.
function paintRX7(kit, tile) {
  const seam = '#737682',
    rubber = '#10121b',
    bright = '#c2e8ff';
  kit.sides((c) => {
    const { g, left } = c,
      { path, oval, gradient } = coupeSurface(c);
    // A broad reflected horizon rolls over the door into both haunches.
    g.fillStyle = gradient(0.12, 0.79, '#8a8b94', '#dde0e5', '#aaaeb8', '#bfc1c9', '#d5d7df', '#f5f6fa', '#eceffa');
    g.fillRect(-2.2, 0, 4.4, 1.5);
    path(
      'M-2 .64 Q-1.42 .73 -.79 .684 Q.14 .628 .92 .685 Q1.6 .737 1.94 .43 L1.94 .38 Q1.52 .688 .92 .62 Q0 .55 -.84 .616 Q-1.42 .665 -2 .59Z',
      '#ffffff95',
    );
    path('M.41 .778 C.52 .713 .497 .39 .47 .222 C-.33 .202 -.788 .331 -.786 .77 L-.754 .868', null, seam, 0.012);
    path('M.46 .207 Q-.29 .164 -.66 .405 Q-.395 .132 .46 .175Z', '#ffffff65');
    // Single arched door glass with the handle recessed in its trailing corner.
    path(
      'M.52 .787 Q.242 1.018 -.025 1.108 C-.125 1.15 -.49 1.16 -.58 1.112 Q-.694 1.046 -.78 .913 Q-.813 .844 -.721 .833Z',
      gradient(0.78, 1.14, '#111a2b', '#35445c', '#1d273a'),
      rubber,
      0.025,
    );
    path('M.27 .793 L-.05 1.1 Q-.153 1.132 -.351 1.127 L-.063 .81Z', '#95b6db26');
    path('M.406 .79 Q.05 1.104 -.203 1.114 L-.402 1.117', null, '#7090af', 0.009);
    path('M-.73 .844 Q-.826 .857 -.649 1.03 L-.607 .833Z M.495 .795 L.356 .89 L.34 .798Z', rubber);
    oval(-0.692, 0.89, 0.046, 0.026, '#47505e');
    oval(-0.692, 0.882, 0.042, 0.017, '#11111a');
    // Brake duct just aft of the front wheel.
    path(
      'M.53 .26 Q.657 .215 .719 .32 Q.84 .488 .664 .476 L.599 .471 Q.615 .389 .53 .26Z',
      gradient(0.24, 0.47, '#ffffff', '#989ba5', '#676976'),
      seam,
    );
    path('M.61 .282 Q.695 .285 .734 .424 Q.74 .468 .66 .447 L.63 .438 Q.66 .382 .61 .282Z', '#292530');
    path('M.636 .293 Q.703 .398 .662 .446 Q.785 .47 .716 .353Z', '#13141c');
    for (const z of [-rx7FD.axle, rx7FD.axle]) {
      g.beginPath();
      g.arc(z, 0.326, rx7FD.profile.arch + 0.004, 0, PI);
      g.strokeStyle = '#8c8f99';
      g.lineWidth = 0.016;
      g.stroke();
    }
    if (left) {
      oval(-1.637, 0.593, 0.079, 0.079, seam);
      oval(-1.637, 0.593, 0.069, 0.069, '#e1e3e9');
    }
    path('M-1.89 .825 L-1.846 .818 Q-1.774 .8 -1.793 .69 Q-1.799 .655 -1.89 .651Z', rubber);
    path('M-1.89 .785 Q-1.793 .797 -1.824 .694 L-1.89 .679Z', '#68111d');
    path('M-1.86 .46 Q-1.633 .46 -1.695 .411 L-1.843 .405Z', '#761224', rubber);
    path('M1.685 .421 Q1.632 .406 1.685 .37 L1.811 .379 Q1.863 .402 1.811 .426Z', '#ff9815', '#532d25');
    path('M1.59 .15 L1.96 .12 L1.96 .193 L1.61 .194Z', '#22232c');
  });
  kit.tops((c) => {
    const { g } = c,
      { path, oval, gradient, pair } = coupeSurface(c);
    g.fillStyle = '#e9ebef';
    g.fillRect(-1, -2.2, 2, 4.4);
    // Both screens have a bowed bottom edge and a continuous rubber seal.
    path(
      'M-.468 -.045 Q0 -.106 .468 -.045 Q.506 -.028 .531 .066 L.629 .631 Q.64 .703 .526 .714 Q0 .764 -.526 .714 Q-.64 .703 -.629 .631 L-.531 .066 Q-.506 -.028 -.468 -.045Z',
      gradient(-0.07, 0.74, '#162235', '#394863', '#101521'),
      rubber,
      0.03,
    );
    path(
      'M-.442 -.777 Q0 -.731 .442 -.777 Q.505 -.79 .517 -.896 L.572 -1.454 Q.578 -1.535 .48 -1.552 Q0 -1.606 -.48 -1.552 Q-.578 -1.535 -.572 -1.454 L-.517 -.896 Q-.505 -.79 -.442 -.777Z',
      gradient(-0.76, -1.59, '#111726', '#2e3b51', '#121a27'),
      rubber,
      0.031,
    );
    path('M-.458 .66 L-.075 -.04 L.143 -.04 L-.211 .675Z M-.312 -1.5 L.047 -.8 L.26 -.81 L-.088 -1.501Z', '#8eb1d426');
    path('M-.59 .662 Q-.325 .681 -.044 .632 M-.082 .681 Q.23 .692 .548 .62 M-.478 -1.501 L.141 -1.465', null, rubber, 0.021);
    // Shadow of the raised blade on the rear deck.
    path('M-.64 -1.793 Q0 -1.734 .64 -1.793 L.659 -1.921 Q0 -1.88 -.659 -1.921Z', '#9a9ba8');
    path('M-.135 -.796 L.135 -.796', null, '#94151e', 0.024);
    pair(() => {
      path(
        'M0 .83 Q.324 .797 .394 1.09 Q.418 1.558 .226 1.772 Q.169 1.846 0 1.896Z',
        gradient(0.83, 1.896, '#f9faff', '#f3f5fa', '#e9eaf1'),
      );
      path('M.704 .754 Q.765 1.121 .705 1.55 M0 1.946 Q.275 1.944 .505 1.911', null, seam);
      path('M.409 .811 Q.464 1.159 .416 1.7 Q.382 1.332 .409 .811Z', '#c6cad4');
      path('M.536 .84 Q.802 .841 .678 1.499 Q.72 1.077 .536 .84Z', gradient(0.84, 1.499, '#ffffff', '#fcfdff', '#eeeff5'));
      path(
        'M.48 1.872 L.496 1.603 Q.499 1.533 .599 1.522 Q.794 1.491 .778 1.631 Q.754 1.88 .598 1.916 Q.467 1.95 .48 1.872Z',
        '#f0f1f5',
        seam,
        0.012,
      );
    });
    oval(0, 2, 0.044, 0.036, '#34374a');
    oval(0, 2, 0.033, 0.027, bright);
    oval(0, 2, 0.019, 0.02, '#474962');
  });
  kit.face(rx7FD.tiles.front, 0.8, 0.7, (c) => {
    const { g } = c,
      { path, oval, pair, gradient, corners } = coupeSurface(c);
    g.fillStyle = gradient(0.13, 0.525, '#9496a1', '#eaebf1', '#bfc3cf', '#e8eaf2', '#f6f6f9', '#e6e9f2');
    g.fillRect(-1, 0.1, 2, 0.7);
    path('M-.91 .158 Q0 .143 .91 .158 L.91 .09 L-.91 .09Z', '#1b1b24');
    path(
      'M-.43 .209 Q0 .165 .43 .209 Q.485 .218 .428 .313 Q.407 .342 .338 .342 L-.338 .342 Q-.407 .342 -.428 .313 Q-.485 .218 -.43 .209Z',
      '#878996',
      '#f9f9ff',
      0.011,
    );
    path('M-.411 .243 Q-.415 .329 -.339 .329 L.339 .329 Q.415 .329 .411 .243 Q0 .224 -.411 .243Z', '#0a0a11');
    pair(() => {
      path('M.144 .239 L.144 .326 M.297 .24 L.297 .326', null, '#292a32', 0.012);
      path('M.516 .294 Q.469 .235 .55 .217 L.722 .23 Q.781 .235 .751 .313Z', '#777985', '#f7f8fa');
      path('M.554 .29 L.742 .304 Q.758 .253 .701 .249 L.578 .247Z', rubber);
      path(
        'M.476 .41 Q.467 .377 .517 .379 L.721 .396 Q.776 .403 .745 .462 Q.563 .464 .476 .41Z',
        gradient(0.38, 0.46, '#84b8e3', '#c1efff', '#7899cc'),
        rubber,
        0.015,
      );
      oval(0.662, 0.426, 0.037, 0.021, '#d7984b');
      for (let x = 0.565; x < 0.73; x += 0.027) path('M' + x + ' .411 l.009 .036', null, '#bceeffb0', 0.006);
    });
    corners();
    // The pop-up mesh samples this spare area above the bumper.
    path('M-.27 .55 H.27 V.79 H-.27Z', rubber);
    path(
      'M-.218 .666 Q-.218 .588 -.146 .588 H.146 Q.218 .588 .218 .666 Q.218 .747 .146 .747 H-.146 Q-.218 .747 -.218 .666Z',
      gradient(0.59, 0.744, '#ffcf86', '#fffac5', '#ffecad'),
      '#977854',
    );
    for (let i = -4; i <= 4; i++) path('M' + i * 0.044 + ' .608 v.122', null, '#fff4bd', 0.01);
  });
  for (const lit of [false, true])
    kit.face(lit ? rx7FD.tiles.lit : rx7FD.tiles.rear, 1.05, 0.9, (c) => {
      const { g, X, Y } = c;
      g.save();
      const { path, oval, pair, gradient, corners } = coupeSurface(c);
      // The lit tile is a transparent overlay so only the lenses emit at night.
      function lenses() {
        path('M-.328 .78 Q0 .806 .328 .78', null, lit ? '#ff3e21' : '#7b1622', 0.019);
        pair(() => {
          for (const x of [0.444, 0.599]) {
            oval(x, 0.737, 0.076, 0.068, '#080911');
            oval(x, 0.737, 0.065, 0.057, lit ? '#ff431e' : '#8c1020');
            oval(x, 0.737, 0.047, 0.042, lit ? '#ffbb57' : '#540d1b');
            oval(x, 0.745, 0.034, 0.027, lit ? '#ffefa9' : '#b4232d');
          }
        });
      }
      if (lit) {
        lenses();
        g.restore();
        return;
      }
      g.fillStyle = gradient(0.25, 0.87, '#777a87', '#e9ebf5', '#f8f8fa', '#b0b3c0', '#f5f6fa', '#dbdee6');
      g.fillRect(-1, 0.15, 2, 0.9);
      path('M-.81 .28 Q-.57 .332 0 .315 Q.57 .332 .81 .28 V.15 H-.81Z', '#181920');
      path(
        'M-.846 .82 Q0 .89 .846 .82 L.846 .65 L.464 .65 C.324 .65 .38 .747 .285 .753 Q0 .789 -.285 .753 C-.38 .747 -.324 .65 -.464 .65 L-.846 .65Z',
        gradient(0.65, 0.847, '#101019', '#282533', '#0c0b11'),
      );
      path('M-.81 .594 Q0 .565 .81 .594', null, '#8e929e');
      pair(() => {
        oval(0.73, 0.734, 0.054, 0.038, '#a74622');
        path('M.423 .492 Q.382 .488 .408 .44 L.609 .44 Q.682 .446 .677 .486Z', '#31141f', rubber);
        oval(0.577, 0.462, 0.072, 0.014, '#a21b22');
        oval(0.463, 0.463, 0.04, 0.016, '#b4d7ec');
      });
      path('M-.223 .289 L-.21 .49 Q-.209 .513 -.168 .513 H.168 Q.209 .513 .21 .49 L.223 .289Z', '#161621');
      path('M-.18 .305 L-.175 .481 H.175 L.18 .305Z', '#353746');
      path('M-.042 .709 Q0 .731 .042 .709 L0 .664Z', null, bright, 0.011);
      corners();
      lenses();
      g.restore();
      label(g, 'RX-7', X(-0.136), Y(0.356), X(0.129) - X(-0.136), Y(0.356) - Y(0.424), bright, true);
    });
  tile(rx7FD.tiles.wheel, 128, (g) => {
    const disc = (r, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(64, 64, r, 0, TAU);
      g.fill();
    };
    disc(66, '#101018');
    disc(59, '#22232c');
    disc(53, '#0c0c14');
    disc(48, '#ecf2ff');
    disc(46, '#6f778a');
    disc(42, '#bcc2cc');
    disc(40, '#15141c');
    disc(33, '#44444e');
    disc(29, '#30313d');
    disc(21, '#181821');
    for (let i = 0; i < 5; i++) {
      g.save();
      g.translate(64, 64);
      g.rotate((i * TAU) / 5);
      poly(g, '#787984', -9, -42, 10, -42, 11, -9, -11, -9);
      poly(g, '#d0d5df', -7, -42, 6, -42, 8, -11, -9, -10);
      poly(g, '#ffffff', -7, -42, -4, -42, -3, -14, -9, -10);
      g.restore();
    }
    disc(16, '#a9afbd');
    disc(12, '#414455');
    disc(9, '#d4b880');
    disc(7, '#171821');
    for (let i = 0; i < 5; i++) rect(g, '#1d2027', 62 + 13 * cos((i * TAU) / 5), 62 + 13 * sin((i * TAU) / 5), 4, 4);
  });
}

function rx7Details({ factoryWing = true, m, body, dim, exhaust }) {
  const raised = new Mesh(),
    black = 0x14141c;
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z],
      shade = (f) => dim(body, f * (s < 0 ? 1 : 0.9));
    // Continue the splitter back to the front tyre.
    const arch = rx7FD.axle + rx7FD.profile.arch;
    m.quad(p(0.846, 0.15, arch), p(0.756, 0.136, 1.91), p(0.765, 0.098, 1.939), p(0.846, 0.11, arch), 0x202129);
    // The stalk grows into a teardrop mirror with a dark rear face.
    const mirror = [
      [0.735, 0.751, 0.838, 0.34, 0.268],
      [0.811, 0.815, 0.9, 0.312, 0.228],
      [0.867, 0.847, 0.95, 0.323, 0.199],
      [0.954, 0.852, 0.947, 0.315, 0.204],
      [0.984, 0.879, 0.923, 0.277, 0.239],
    ].map(([x, b, t, f, r]) => [p(x, b, r), p(x, b, f), p(x, t, f), p(x, t, r)]);
    for (let i = 1; i < mirror.length; i++) {
      const a = mirror[i - 1],
        b = mirror[i];
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        m.quad(a[j], a[k], b[k], b[j], j === 3 && i >= 3 ? 0x222836 : shade([0.49, 0.86, 1, 0.65][j]));
      }
    }
    m.quad(...mirror.at(-1), shade(0.78));

    if (factoryWing) {
      // Swept wing pedestals, with the blade between their raised tips.
      const fin = (x) => [
        p(x, 0.838, -1.555),
        p(x, 0.846, -1.896),
        p(x, 1.018, -2.04),
        p(x, 1.055, -2.01),
        p(x, 1.05, -1.912),
        p(x, 0.918, -1.727),
      ];
      const inner = fin(0.56),
        outer = fin(0.665);
      for (let j = 1; j < inner.length; j++) {
        const k = (j + 1) % inner.length;
        if (k) {
          m.tri(inner[0], inner[j], inner[k], shade(0.64));
          m.tri(outer[0], outer[j], outer[k], shade(0.85));
        }
        m.quad(inner[j], outer[j], outer[k], inner[k], shade([0, 0.55, 0.91, 1, 0.95, 0.81][j]));
      }
      m.quad(p(0, 0.993, -1.844), p(0.648, 1.007, -1.887), p(0.648, 1.034, -2.023), p(0, 1.028, -1.997), 0xfcfcff);
      m.quad(p(0, 1.028, -1.997), p(0.648, 1.034, -2.023), p(0.648, 1.01, -2.023), p(0, 0.996, -1.997), shade(0.47));
      m.quad(p(0, 0.996, -1.997), p(0.648, 1.01, -2.023), p(0.648, 1.007, -1.887), p(0, 0.993, -1.844), shade(0.48));
    }
    // Lamps hinge at the back of their covers and share the bumper tile.
    const base = p(0.493, 0.599, 1.888),
      edge = p(0.753, 0.614, 1.856),
      top = p(0.753, 0.81, 1.843),
      corner = p(0.493, 0.8, 1.877),
      hinge = p(0.506, 0.68, 1.554),
      end = p(0.754, 0.699, 1.541);
    raised.quad(base, corner, hinge, p(0.493, 0.61, 1.62), black);
    raised.quad(edge, top, end, p(0.748, 0.613, 1.63), shade(0.69));
    const rim = p(0.756, 0.83, 1.86),
      tip = p(0.49, 0.819, 1.894);
    raised.quad(hinge, end, rim, tip, body);
    raised.quad(tip, rim, top, corner, shade(0.66));
    raised.tri(end, rim, top, shade(0.84));
    raised.tri(hinge, tip, corner, shade(0.74));
    raised.quad(base, edge, top, corner, 0xffffff, rx7FD.tiles.front, 0.54 / 1.84, 0.24 / 0.7, 0.65 / 1.84, 0.01 / 0.7);
  }
  exhaust(0.537, 0.238, -1.872, -2.17, 0xacc4df);
  return raised;
}
