'use strict';
// Toyota Sprinter Trueno GT Apex, three-door AE86. The straight waist crease,
// shallow bonnet and abrupt break at the hatch are all in the cross-sections.
const truenoAE86 = {
  tiles: shellTiles(148),
  axle: 1.2,
  // z, half width, sill, shoulder, belt x/y, rail x/y, crown, end sweep
  table: [
    [-1.96, 0.777, 0.253, 0.615, 0.732, 0.938, 0.638, 0.95, 0.955, -0.13],
    [-1.87, 0.795, 0.236, 0.672, 0.752, 0.949, 0.651, 0.957, 0.961, 0],
    [-1.775, 0.803, 0.214, 0.748, 0.758, 0.95, 0.66, 0.959, 0.969, 0],
    [-1.56, 0.81, 0.192, 0.761, 0.759, 0.94, 0.653, 1.036, 1.054, 0],
    [-1.2, 0.8125, 0.179, 0.769, 0.756, 0.922, 0.633, 1.175, 1.199, 0],
    [-0.943, 0.804, 0.168, 0.774, 0.749, 0.909, 0.62, 1.279, 1.303, 0],
    [-0.855, 0.796, 0.166, 0.773, 0.747, 0.904, 0.615, 1.298, 1.325, 0],
    [-0.492, 0.791, 0.164, 0.765, 0.743, 0.887, 0.613, 1.307, 1.335, 0],
    [0, 0.79, 0.164, 0.754, 0.742, 0.869, 0.615, 1.303, 1.328, 0],
    [0.116, 0.791, 0.165, 0.751, 0.741, 0.865, 0.619, 1.289, 1.31, 0],
    [0.424, 0.794, 0.166, 0.746, 0.742, 0.855, 0.654, 1.08, 1.102, 0],
    [0.763, 0.799, 0.17, 0.739, 0.747, 0.841, 0.693, 0.862, 0.881, 0],
    [1.035, 0.809, 0.173, 0.733, 0.753, 0.823, 0.689, 0.84, 0.852, 0],
    [1.2, 0.8125, 0.176, 0.727, 0.752, 0.807, 0.685, 0.825, 0.836, 0],
    [1.52, 0.807, 0.171, 0.681, 0.749, 0.765, 0.68, 0.783, 0.792, 0],
    [1.718, 0.796, 0.158, 0.64, 0.741, 0.73, 0.676, 0.747, 0.756, 0],
    [1.84, 0.789, 0.153, 0.607, 0.733, 0.705, 0.668, 0.723, 0.733, 0],
    [1.94, 0.766, 0.15, 0.574, 0.718, 0.681, 0.646, 0.693, 0.697, 0.115],
  ],
  profile: {
    arch: 0.365,
    floorWidth: 0.731,
    topFrom: (z) => (z > -1.775 && z < 0.763 ? 6 : 5),
    ring(c, low, s) {
      const { hw, ym, xb, yb, xe, ye, yc, cz, v } = c,
        z = v[0];
      // The bumpers stand proud of the grille and tail panel. Turn their
      // ends back into the side under the marker lamps.
      const point = (x, y, k = 0) => [s * x, y, z + cz * k];
      const shoulder = max(ym, low + 0.02);
      const waist = max(0.51, low + 0.012);
      const tuck = clamp((0.36 - low) * 0.25, 0, 0.041);
      return [
        point(hw - tuck, low, 0.57),
        point(hw - 0.008, mix(low, waist, 0.37), 0.5),
        point(hw, waist, 0.76),
        point(hw - 0.003, mix(waist, shoulder, 0.46), 0.68),
        point(hw - 0.013, shoulder, 0.055),
        point(xb, yb),
        point(xe, ye, 0.21),
        point(xe * 0.56, mix(ye, yc, 0.8), 0.32),
        point(0, yc, 0.36),
      ];
    },
    cap(c, mesh, tile, uv, patch) {
      // The same stepped contour is used for both tail textures so the
      // transparent brake overlay sits exactly on top of the unlit lamps.
      const depth = c.v[0] > 0 ? [1.2, 1.09, 1.39, 1.32, 0.53] : [1.04, 1.19, 1.27, 1.22, 0.48];
      for (const s of [-1, 1]) {
        const ring = this.ring(c, c.low, s);
        let edge = ring.slice(0, 6);
        for (const top of ring.slice(6)) {
          const t = abs(top[0]) / c.xb;
          const next = ring.slice(0, 5).map(([x, y, z], i) => [x * t, y, mix(c.v[0] + depth[i] * c.cz, z, t ** 8)]);
          next.push(top);
          for (let k = 1; k < next.length; k++) patch(mesh, edge[k - 1], edge[k], next[k], next[k - 1], 0xffffff, tile, uv);
          edge = next;
        }
      }
    },
  },
  paint: paintTrueno,
  extras: truenoDetails,
};

// Neutral upper panels take the selected livery. The rub strip, lower
// cladding and window surrounds stay black on all three panda schemes.
function paintTrueno(kit, tile) {
  const seal = '#0b0e16',
    trim = '#1c202a',
    seam = '#747987',
    chrome = '#bcdffa';
  kit.sides((c) => {
    const { g, left, T } = c;
    g.save();
    const { path, oval, gradient } = coupeSurface(c);
    g.fillStyle = gradient(0.43, 0.93, '#c7cbd4', '#eaedf4', '#c7cad5', '#eff1f7', '#ffffff', '#e3e7ed');
    g.fillRect(-2.2, 0.1, 4.4, 1.4);
    path('M-2.2 .805 L.78 .736 L2.1 .57 L2.1 .551 L.78 .69 L-2.2 .746Z', '#ffffff92');
    // Rocker finish and bumper returns follow the same heights as the caps.
    g.fillStyle = gradient(0.15, 0.55, '#101119', '#343743', '#1b1e29', '#252934', '#393e48');
    g.fillRect(-2.2, 0.1, 4.4, 0.354);
    g.fillRect(-2.2, 0.415, 0.47, 0.205);
    g.fillRect(1.688, 0.414, 0.52, 0.161);
    path('M-2 .58 L1.99 .55 L1.99 .511 L-2 .54Z', seal);
    path('M-2 .578 L2 .548', null, '#464a54', 0.009);
    path('M-2 .456 H2 M-1.62 .22 H1.62', null, seal, 0.013);
    path('M-2.09 .333 H-1.682 L-1.599 .193 H-2.09Z M1.59 .246 H2.11 V.137 H1.57Z', seal);
    path('M-.454 .897 L-.419 .642 L-.429 .254 L.607 .254 L.646 .698 L.626 .852', null, seam, 0.012);
    path('M-.419 .452 L-.429 .254 L.607 .254 L.624 .452', null, seal, 0.012);
    path('M-.385 .818 L-.208 .811 L-.21 .763 L-.382 .768Z', seal);
    path('M-.365 .804 L-.227 .798', null, '#687081', 0.012);
    oval(-0.372, 0.735, 0.012, 0.014, seal);
    // Straight-edged panes and a wide black B pillar. The quarter panel
    // ends in a louvred garnish just ahead of the hatch.
    path('M-1.645 .95 L-.886 1.278 L.108 1.269 L.711 .85 L-.444 .884Z', seal);
    const glass = gradient(0.865, 1.274, '#121b2c', '#34455c', '#1d2639');
    path('M-.43 .913 L-.398 1.244 L.099 1.238 L.558 .899Z', glass);
    path('M-.543 .916 L-1.429 .965 L-.847 1.247 L-.506 1.245Z', glass);
    path('M-.11 .91 L-.361 1.228 H-.162 L.095 .905Z M-.935 .956 L-1.102 1.101 L-.966 1.164 L-.721 .938Z', '#8aacd12c');
    path('M-.39 1.233 L.08 1.226 L.496 .923 M-.525 1.233 H-.851 L-1.331 .99', null, '#67829d', 0.01);
    path('M.407 .889 L.476 .983 L.643 .876Z M-1.55 .966 L-1.29 1.07 L-1.321 .959Z', trim);
    for (let i = 0; i < 4; i++) path('M' + (-1.456 + i * 0.041) + ' .973 l.019 ' + (0.025 + i * 0.015), null, seal, 0.015);
    path('M-1.714 .928 L.666 .836', null, '#343842', 0.013);
    for (const z of [-truenoAE86.axle, truenoAE86.axle]) {
      g.beginPath();
      g.arc(z, 0.326, truenoAE86.profile.arch + 0.012, 0, PI);
      g.strokeStyle = '#7d808b';
      g.lineWidth = 0.014;
      g.stroke();
      g.beginPath();
      g.arc(z, 0.326, truenoAE86.profile.arch + 0.031, 0.39, PI - 0.39);
      g.strokeStyle = '#f8fafd';
      g.lineWidth = 0.018;
      g.stroke();
    }
    if (left) path('M-1.743 .819 L-1.559 .815 L-1.552 .677 L-1.737 .68Z', null, seam);
    path('M-2.051 .621 H-1.742 M1.69 .579 H2.051', null, '#565b67', 0.008);
    path('M-2.06 .868 L-1.803 .864 L-1.804 .687 L-2.06 .682Z', seal);
    path('M-2.03 .848 H-1.817 V.789 H-2.03Z', '#bf1425');
    path('M-2.03 .772 H-1.817 V.708 H-2.03Z', '#ce5813');
    path('M1.734 .671 L1.95 .676 L1.953 .586 H1.731Z', trim);
    path('M1.754 .659 L1.946 .665 V.602 H1.745Z', '#f69729');
    path('M1.765 .645 H1.932', null, '#ffcc6c', 0.015);
    g.restore();
    // Keep the entire decal on the front flank tile.
    T('TWIN CAM 16', 0.044, 0.355, 0.467, 0.052, chrome);
  });
  kit.tops((c) => {
    const { g } = c,
      { path, gradient, pair } = coupeSurface(c);
    g.fillStyle = gradient(-2.2, 2.2, '#d7dae3', '#eff1f6', '#fafbfc', '#e4e6ed', '#f6f7fa');
    g.fillRect(-1, -2.2, 2, 4.4);
    // Deep seals at the foot of the screen and along both roof gutters.
    path('M-.597 .129 L.597 .129 L.69 .763 Q0 .811 -.69 .763Z', seal);
    path('M-.571 .151 H.571 L.653 .682 Q0 .719 -.653 .682Z', gradient(0.15, 0.71, '#111a29', '#384960', '#121a29'));
    path('M-.601 -.943 H.601 L.649 -1.776 H-.649Z', seal);
    path('M-.561 -.98 H.561 L.595 -1.717 H-.595Z', gradient(-0.98, -1.72, '#162236', '#304259', '#111927'));
    for (let i = 0; i < 7; i++) path('M-.566 ' + (-1.068 - i * 0.092) + ' h1.132', null, '#a4a8b32e', 0.009);
    path('M-.42 .673 L-.079 .162 H.131 L-.193 .68Z M-.36 -1.702 L.017 -.988 H.252 L-.103 -1.702Z', '#a0c8f328');
    path(
      'M-.584 .685 L-.017 .651 M.049 .685 L.612 .644 M-.063 -1.732 L.328 -1.48 L.448 -1.285 M.223 -1.647 L.485 -1.265',
      null,
      seal,
      0.019,
    );
    path('M-.64 -.924 H.64 M-.658 -1.818 H.658', null, seam);
    pair(() => {
      path('M.595 -.927 L.588 .12 M.634 -.955 L.695 -1.785 V-1.947', null, trim, 0.014);
      path('M.657 .782 L.664 1.634 M0 1.953 L.35 1.953', null, seam, 0.011);
      path('M.366 .836 L.336 1.864 L.308 1.794Z', '#c7ccd6');
      path('M.377 .829 L.344 1.824 L.372 1.768Z', '#ffffff');
      // Closed rectangular headlight cover sits flush in the bonnet.
      path('M.36 1.64 H.686 L.678 1.948 L.351 1.964Z', gradient(1.64, 1.96, '#fcfcff', '#e1e4eb'), '#525765', 0.014);
      for (let i = 0; i < 12; i++) path('M' + (0.12 + i * 0.037) + ' .733 v.027', null, '#4c5462', 0.015);
    });
  });
  // Plates and lettering use pixel coordinates, outside the metre transform.
  function lettering({ g, X, Y }, word, x, y, w, h, col, flip = false) {
    kit.word(g, word, X(x - w / 2), Y(y), X(w) - X(0), Y(y) - Y(y + h), col, flip);
  }
  function plate(c, y, flip = false) {
    const { P } = c;
    P('#090b12', -0.18, y + 0.175, 0.18, y + 0.175, 0.18, y, -0.18, y);
    P('#eff6bc', -0.165, y + 0.161, 0.165, y + 0.161, 0.165, y + 0.014, -0.165, y + 0.014);
    lettering(c, '86-98', 0, y + 0.034, 0.255, 0.075, '#18483c', flip);
    lettering(c, 'TOYOTA', 0, y + 0.123, 0.14, 0.024, '#18483c', flip);
  }
  kit.face(truenoAE86.tiles.front, 0.8, 0.7, (c) => {
    const { g } = c;
    g.save();
    const { path, gradient, pair, corners } = coupeSurface(c);
    g.fillStyle = gradient(0.148, 0.573, '#101119', '#353843', '#1c2028', '#454955', '#1a1b22');
    g.fillRect(-1, 0.1, 2, 0.61);
    path('M-.81 .58 H.81 V.701 H-.81Z', '#e2e5eb');
    path('M-.547 .59 H.547 V.678 H-.547Z', seal);
    path('M-.758 .546 H.758 M-.762 .412 H.762 M-.76 .216 H.76', null, '#070911', 0.015);
    path('M-.78 .557 H.78 M-.741 .202 H.741', null, '#535867', 0.011);
    path('M-.543 .247 L-.576 .38 H.576 L.543 .247Z', '#060710');
    for (let i = 0; i < 3; i++) path('M-.54 ' + (0.275 + i * 0.036) + ' H.54', null, '#363e50', 0.012);
    pair(() => {
      path('M.541 .576 H.772 V.683 H.541Z', trim);
      path('M.56 .593 H.722 V.666 H.56Z', gradient(0.59, 0.67, '#8ca8c6', '#c3eaff', '#91b3da'));
      path('M.71 .593 H.763 V.668 H.71Z', '#ff9318');
      path('M.448 .429 H.75 V.53 H.448Z', seal);
      path('M.463 .445 H.734 V.516 H.463Z', gradient(0.445, 0.516, '#cb570e', '#ffad31', '#c95911'));
      for (let x = 0.49; x < 0.733; x += 0.036) path('M' + x + ' .45 v.06', null, '#a3441688', 0.008);
      path('M.32 .25 V.38 M.464 .25 V.38', null, seal, 0.028);
      path('M.61 .29 H.726 V.353 H.61Z', seal);
    });
    corners();
    // Unused strip above the nose holds the raised rectangular sealed beam.
    path('M-.32 .706 H.32 V.8 H-.32Z', seal);
    path('M-.257 .72 H.257 V.789 H-.257Z', '#7893b3');
    path('M-.238 .725 H.238 V.784 H-.238Z', gradient(0.725, 0.784, '#ffcb83', '#fff9bd', '#ffde90'));
    for (let i = -6; i <= 6; i++) path('M' + i * 0.035 + ' .728 v.054', null, '#fff6bd', 0.009);
    g.restore();
    // From ahead, the face tile's X axis runs right to left.
    lettering(c, 'TRUENO', 0, 0.607, 0.357, 0.053, chrome, true);
    plate(c, 0.313, true);
  });
  for (const lit of [false, true])
    kit.face(lit ? truenoAE86.tiles.lit : truenoAE86.tiles.rear, 1.05, 0.9, (c) => {
      const { g } = c;
      g.save();
      const { path, gradient, pair, corners } = coupeSurface(c);
      if (!lit) {
        g.fillStyle = gradient(0.24, 0.96, '#10111a', '#2e313c', '#494b54', '#1a1c24', '#272932', '#eceef6', '#ffffff');
        g.fillRect(-1, 0.15, 2, 0.86);
        path('M-.805 .603 H.805 V.896 H-.805Z', seal);
        path('M-.77 .879 H.77 V.964 H-.77Z', '#eceff5');
        path('M-.785 .565 H.785 M-.784 .439 H.784 M-.764 .321 H.764', null, seal, 0.018);
        path('M-.77 .544 H.77 M-.754 .406 H.754', null, '#515666', 0.012);
        path('M-.783 .291 H.783 V.158 H-.783Z', '#0a0c12');
        path('M-.232 .831 H.232 L.206 .625 H-.206Z', '#30323b');
        pair(() => {
          path('M.253 .674 H.77 V.86 H.253Z', '#440d19');
          path('M.264 .69 H.369 V.758 H.264Z', '#bde9ff');
          path('M.561 .69 H.765 V.763 H.561Z', gradient(0.69, 0.763, '#b64413', '#ffa52b', '#cd5814'));
          path('M.256 .65 H.762', null, '#393c45', 0.012);
        });
        corners();
      }
      // Leave the reverse lamps, number plate and bumper dark under braking.
      path('M-.766 .86 H.766', null, lit ? '#fb341f' : '#a51a25', 0.018);
      pair(() => {
        path('M.265 .779 H.759 V.843 H.265Z M.382 .692 H.547 V.762 H.382Z', lit ? '#ff3e1e' : '#ac1120');
        path('M.284 .807 H.747 M.396 .726 H.532', null, lit ? '#ffb15e' : '#e62c31', lit ? 0.037 : 0.016);
        path('M.372 .774 V.846 M.552 .774 V.846', null, '#65101c', 0.009);
      });
      g.restore();
      if (!lit) {
        lettering(c, 'TOYOTA', -0.566, 0.898, 0.233, 0.045, seal);
        lettering(c, 'APEX TWIN CAM 16', 0.465, 0.899, 0.409, 0.037, seal);
        lettering(c, 'SPRINTER TRUENO', 0, 0.805, 0.385, 0.034, chrome);
        plate(c, 0.621);
      }
    });
  // Small dark eight-spoke alloys with a machined lip and four lug nuts.
  tile(truenoAE86.tiles.wheel, 128, (g) => {
    g.translate(64, 64);
    function disc(r, col) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.fill();
    }
    disc(66, '#101118');
    disc(58, '#22232e');
    disc(52, '#171922');
    disc(45, '#090a10');
    disc(42, '#e1ebf9');
    disc(40, '#777e8b');
    disc(37, '#383d49');
    disc(34, '#080912');
    disc(26, '#242630');
    for (let i = 0; i < 8; i++) {
      g.rotate(TAU / 8);
      poly(g, '#414450', -7, -37, 7, -37, 4, -28, 7, -10, -7, -10, -4, -28);
      poly(g, '#707482', -7, -37, -3, -35, -1, -15, -6, -12, -4, -28);
      poly(g, '#272b38', 3, -36, 7, -36, 4, -28, 7, -10, 2, -12);
    }
    disc(14, '#323440');
    disc(7, '#a89168');
    disc(5, '#141620');
    for (let i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      rect(g, '#aeb4c2', -2, -13, 4, 4);
    }
  });
}

function truenoDetails({ factoryWing = true, m, body, dim, exhaust }) {
  const lamps = new Mesh(),
    black = 0x10121a;
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z];
    // Triangular sail panel, stalk and black door mirror.
    m.tri(p(0.736, 0.861, 0.625), p(0.735, 0.864, 0.415), p(0.699, 0.989, 0.46), black);
    m.box(s * 0.778, 0.914, 0.486, 0.118, 0.049, 0.081, 0x1b1d27, black, 0x393e47);
    const back = [p(0.785, 0.9, 0.403), p(0.935, 0.907, 0.403), p(0.944, 0.993, 0.403), p(0.787, 0.991, 0.403)];
    const front = [p(0.799, 0.914, 0.513), p(0.924, 0.922, 0.484), p(0.924, 0.981, 0.484), p(0.803, 0.977, 0.513)];
    m.quad(...back, black);
    m.quad(...front, 0x232630);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      m.quad(back[i], back[j], front[j], front[i], [black, 0x181b24, 0x414653, 0x161924][i]);
    }
    m.quad(p(0.798, 0.912, 0.401), p(0.925, 0.919, 0.401), p(0.932, 0.979, 0.401), p(0.797, 0.98, 0.401), 0x44576f);
    // Covers pivot at their rear edge. The black wells and the raised
    // lenses are drawn only when the stage calls for headlights.
    const a = p(0.359, 0.687, 1.958),
      b = p(0.675, 0.685, 1.936),
      c = p(0.678, 0.89, 1.929),
      d = p(0.362, 0.894, 1.948),
      hinge = p(0.366, 0.757, 1.64),
      end = p(0.684, 0.747, 1.64),
      lid = p(0.685, 0.914, 1.956),
      tip = p(0.351, 0.919, 1.975);
    lamps.quad(a, d, hinge, p(0.36, 0.697, 1.658), black);
    lamps.quad(b, c, end, p(0.679, 0.687, 1.665), 0x242730);
    lamps.quad(hinge, end, lid, tip, body);
    lamps.quad(tip, lid, c, d, dim(body, 0.66));
    lamps.tri(end, lid, c, dim(body, 0.8));
    lamps.tri(hinge, tip, d, dim(body, 0.77));
    lamps.quad(a, b, c, d, 0xffffff, truenoAE86.tiles.front, 0.64 / 1.84, 0.092 / 0.7, 0.6 / 1.84, 0.001 / 0.7);
    if (factoryWing) {
      // The thin rubber hatch lip wraps around both corners.
      m.quad(p(0, 0.965, -1.882), p(0.73, 0.951, -1.866), p(0.742, 0.977, -1.992), p(0, 0.997, -2.024), 0x373a46);
      m.quad(p(0, 0.997, -2.024), p(0.742, 0.977, -1.992), p(0.74, 0.937, -1.967), p(0, 0.95, -2.007), black);
      m.tri(p(0.73, 0.951, -1.866), p(0.742, 0.977, -1.992), p(0.74, 0.937, -1.967), black);
    }
    const edge = [
      p(0.785, 0.172, 1.575),
      p(0.764, 0.151, 1.914),
      p(0.712, 0.145, 2.031),
      p(0.638, 0.142, 2.078),
      p(0, 0.141, 2.103),
    ];
    const lower = ([x, y, z]) => [x, y - 0.035, z];
    for (let i = 1; i < edge.length; i++) {
      const a = edge[i - 1],
        b = edge[i];
      m.quad(a, b, lower(b), lower(a), 0x191b22);
      m.quad(a, b, [b[0] * 0.91, b[1] + 0.014, b[2] - 0.043], [a[0] * 0.91, a[1] + 0.014, a[2] - 0.043], 0x383c46);
    }
  }
  exhaust(0.48, 0.221, -1.916, -2.133, 0x97b2cf);
  return lamps;
}
