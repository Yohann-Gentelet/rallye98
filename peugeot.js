'use strict';
// Local axes are +Z to the nose and +X to the driver's right.
// Each cross-section specifies the centreline and the fall to the shoulders.
function peugeot(render) {
  const m = new Mesh(),
    lamp = new Mesh();
  const white = 0xffffff,
    black = 0x10111a,
    silver = 0xbfc6d4,
    shade = 0x747987;
  const cuts = [-1, -0.91, -0.76, -0.55, 0, 0.55, 0.76, 0.91, 1];
  // [width/2, centre height, centre z, shoulder drop, shoulder z offset]
  function point([w, h, z, drop, sweep], t) {
    const edge = t * t * (0.24 + 0.76 * t * t);
    return [w * t, h - drop * edge, z + sweep * edge];
  }
  function skin(mesh, rows, tile, front = false) {
    for (let i = 1; i < rows.length; i++) {
      const [v0, a] = rows[i - 1],
        [v1, b] = rows[i];
      for (let j = 1; j < cuts.length; j++) {
        const s = cuts[j - 1],
          t = cuts[j],
          x = front ? -s : s;
        const tint = [0xa9a7a5, 0xd4d3d5, 0xe9ebee, white, white, 0xe9eff5, 0xd4dbe6, 0xb7bdcb][j - 1];
        mesh.quad(
          point(a, s),
          point(a, t),
          point(b, t),
          point(b, s),
          tint,
          tile,
          ((front ? -1 : 1) * (t - s)) / 2,
          v1 - v0,
          (x + 1) / 2,
          1 - v1,
        );
      }
    }
  }
  const sill = [0.89, 0.175, -1.937, 0, 0.277],
    waist = [0.907, 0.56, -1.955, 0, 0.295],
    hatch = [0.846, 0.984, -1.835, 0.046, 0.175],
    roofBack = [0.632, 1.416, -1.176, 0.059, 0.036],
    roofFront = [0.613, 1.451, -0.068, 0.055, -0.052],
    cowl = [0.804, 0.948, 0.996, 0.052, -0.192],
    nose = [0.866, 0.666, 1.98, -0.002, -0.32],
    chin = [0.875, 0.163, 1.982, 0, -0.322];
  const tail = [
    [0, waist],
    [0.33, [0.899, 0.699, -1.943, 0.004, 0.283]],
    [0.67, [0.879, 0.838, -1.916, 0.014, 0.256]],
    [1, hatch],
  ];
  skin(
    m,
    [
      [0, sill],
      [0.17, [0.91, 0.236, -1.995, 0, 0.335]],
      [0.73, [0.927, 0.469, -2.015, 0, 0.355]],
      [0.91, [0.92, 0.534, -2, 0, 0.34]],
      [1, waist],
    ],
    15,
  );
  skin(m, tail, 9);
  // Identical vertices let the lit lenses replace the unlit face under LEQUAL.
  skin(lamp, tail, 17);
  skin(
    m,
    [
      [0, hatch],
      [0.56, [0.718, 1.25, -1.565, 0.057, 0.12]],
      [1, roofBack],
    ],
    8,
  );
  const crown = [0.653, 1.478, -0.702, 0.056, 0];
  skin(
    m,
    [
      [0, roofBack],
      [0.44, crown],
      [1, roofFront],
    ],
    0,
  );
  skin(
    m,
    [
      [0, cowl],
      [0.52, [0.71, 1.249, 0.476, 0.068, -0.126]],
      [1, roofFront],
    ],
    19,
    true,
  );
  skin(
    m,
    [
      [0, nose],
      [0.45, [0.92, 0.815, 1.646, 0.044, -0.291]],
      [0.78, [0.895, 0.919, 1.26, 0.051, -0.23]],
      [1, cowl],
    ],
    20,
    true,
  );
  skin(
    m,
    [
      [0, chin],
      [0.16, [0.91, 0.23, 2.025, 0, -0.365]],
      [0.7, [0.923, 0.522, 2.053, 0, -0.393]],
      [0.86, [0.908, 0.595, 2.03, 0, -0.37]],
      [1, nose],
    ],
    21,
    true,
  );
  m.quad([-0.83, 0.17, -1.72], [0.83, 0.17, -1.72], [0.83, 0.17, 1.72], [-0.83, 0.17, 1.72], black);

  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z];
    const side = s < 0 ? 0xc0c1c7 : 0x9ca5b5;
    const edge = s < 0 ? 0xf9fbff : 0xcad3e1;
    // The thin side of the cabin follows the roof, with a much thicker C-pillar.
    const A = point(hatch, s),
      B = point(roofBack, s),
      C = point(crown, s),
      D = point(roofFront, s),
      E = point(cowl, s);
    const mid = p(0.809, 0.944, -0.702),
      base = p(0.817, 0.925, -0.12);
    m.quad(A, mid, C, B, side);
    m.tri(A, B, p(0.718, 1.193, -1.445), side);
    m.tri(D, E, p(0.71, 1.181, 0.35), edge);
    m.quad(mid, base, D, C, edge);
    m.tri(base, E, D, silver);
    const rearWindow = [
      p(0.838, 0.968, -1.425),
      p(0.83, 0.969, -0.606),
      p(0.68, 1.385, -0.555),
      p(0.671, 1.341, -1.09),
    ];
    if (s > 0) m.quad(...rearWindow, white, 24);
    else m.quad(...rearWindow, white, 24, -1, 1, 1);
    m.quad(
      p(0.83, 0.958, -0.61),
      p(0.837, 0.951, -0.512),
      p(0.69, 1.383, -0.445),
      p(0.688, 1.38, -0.544),
      0x242631,
    );
    m.quad(
      p(0.831, 0.952, -0.51),
      p(0.831, 0.918, 0.712),
      p(0.654, 1.352, -0.148),
      p(0.686, 1.379, -0.447),
      0x1e2b42,
    );
    m.tri(p(0.826, 0.92, 0.699), p(0.827, 0.916, 0.524), p(0.801, 1.005, 0.517), black);
    m.box(s * 0.871, 0.967, 0.555, 0.178, 0.047, 0.061, black);
    m.box(s * 0.983, 1.002, 0.541, 0.171, 0.094, 0.116, 0x222531, black, 0x434752);
    m.quad(
      p(0.918, 0.973, 0.48),
      p(1.054, 0.973, 0.48),
      p(1.054, 1.036, 0.48),
      p(0.918, 1.036, 0.48),
      0x637084,
    );
    // Door and sill, with window belt and inset handle.
    const l = p(0.862, 0.193, -0.81),
      r = p(0.862, 0.193, 0.81),
      u = p(0.881, 0.913, 0.81),
      v = p(0.881, 0.942, -0.81);
    m.quad(l, r, u, v, s < 0 ? white : 0xd9e1eb, s < 0 ? 18 : 10, s, 1, s < 0 ? 1 : 0);
    m.quad(v, u, E, mid, edge);
    m.quad(l, r, p(0.838, 0.157, 0.81), p(0.838, 0.157, -0.81), shade);
    m.box(s * 0.902, 0.836, -0.383, 0.023, 0.039, 0.127, 0x505568, 0x696b76, silver);
    // The shoulders flare over actual openings. Bridge each arch to its
    // belt line and build a dark inner return so the tyres can steer.
    for (const a of [-1, 1]) {
      const z = 1.22 * a;
      const belt = (f) =>
        p(
          0.881 + 0.061 * sin(PI * f),
          a < 0 ? 0.942 - 0.004 * f : 0.913 - 0.249 * f,
          0.81 * a + 0.85 * a * f,
        );
      const inner = (i, radius = 0.375, w = 0.941) => {
        const t = (i * PI) / 10;
        return p(w, 0.326 + radius * sin(t), z - a * radius * cos(t));
      };
      for (let i = 0; i < 10; i++) {
        const rim = (k) => inner(k, 0.379, 0.956);
        const outer = (k) => inner(k, a > 0 ? 0.412 : 0.43, 0.943);
        const color = [
          0x858996, 0x939aaa, 0xb1b5c3, 0xc0c6d1, 0xdadee8, 0xdadee8, 0xc7cdd7, 0xb3b6bc, 0x90929d, 0x737882,
        ][i];
        m.quad(rim(i), rim(i + 1), outer(i + 1), outer(i), color);
        m.quad(rim(i), rim(i + 1), inner(i + 1, 0.375, 0.63), inner(i, 0.375, 0.63), black);
        m.tri(p(0.63, 0.24, z), inner(i, 0.375, 0.63), inner(i + 1, 0.375, 0.63), black);
        m.quad(
          outer(i),
          outer(i + 1),
          belt((i + 1) / 10),
          belt(i / 10),
          i < 3 ? side : i < 7 ? edge : silver,
        );
        const top = (f) =>
          a < 0
            ? p(0.809 + 0.037 * f, 0.944 - 0.006 * f, -0.702 - 0.958 * f)
            : p(0.804 + 0.062 * f, 0.896 - 0.232 * f, 0.804 + 0.856 * f);
        m.quad(belt(i / 10), belt((i + 1) / 10), top((i + 1) / 10), top(i / 10), silver);
      }
      for (const end of [0, 10]) {
        const f = end / 10,
          outer = inner(end, a > 0 ? 0.412 : 0.43, 0.943),
          foot = inner(end, 0.379, 0.956);
        const low = f ? (a < 0 ? point(sill, s) : point(chin, s)) : a < 0 ? l : r;
        const shoulder = f ? (a < 0 ? point(waist, s) : p(0.923, 0.522, 1.66)) : belt(0);
        const corner = p(0.944, 0.18, foot[2]);
        m.quad(low, corner, foot, outer, shade);
        m.tri(outer, shoulder, low, side);
        if (f) m.tri(outer, belt(1), shoulder, side);
      }
      m.box(s * 0.821, 0.203, z - 0.365, 0.238, 0.222, 0.031, 0x24242c);
      m.box(s * 0.764, 0.253, z + 0.342, 0.293, 0.177, 0.056, black);
    }
    // Tie the stepped edge of each bumper to the wheel opening.
    const ends = [
      [
        p(0.944, 0.18, -1.599),
        p(0.943, 0.326, -1.65),
        p(0.881, 0.938, -1.66),
        [
          point(sill, s),
          p(0.91, 0.236, -1.66),
          p(0.927, 0.469, -1.66),
          p(0.92, 0.534, -1.66),
          point(waist, s),
          p(0.899, 0.695, -1.66),
          p(0.879, 0.824, -1.66),
          A,
        ],
      ],
      [
        p(0.944, 0.18, 1.599),
        p(0.943, 0.326, 1.632),
        p(0.881, 0.664, 1.66),
        [point(chin, s), p(0.91, 0.23, 1.66), p(0.923, 0.522, 1.66), p(0.908, 0.595, 1.66), point(nose, s)],
      ],
    ];
    for (const [foot, hub, belt, outline] of ends) {
      m.tri(foot, hub, outline[0], shade);
      for (let j = 1; j < outline.length; j++) m.tri(hub, outline[j - 1], outline[j], j < 3 ? shade : side);
      m.tri(hub, belt, outline.at(-1), side);
    }
    m.quad(p(0.89, 0.172, 1.66), p(0.916, 0.172, 1.565), p(0.93, 0.339, 1.561), p(0.911, 0.407, 1.66), shade);
    const shoulder = p(0.932, 0.802, 1.19);
    m.tri(E, shoulder, p(0.895, 0.868, 1.03), silver);
    m.tri(shoulder, p(0.895, 0.868, 1.03), p(0.92, 0.771, 1.355), edge);
    m.tri(shoulder, p(0.92, 0.771, 1.355), point(nose, s), edge);
    // The lenses sweep round the corner, just above the arch lips.
    const lens = [
      [0.882, -1.72, 0.756, 0.907],
      [0.922, -1.621, 0.768, 0.922],
      [0.945, -1.527, 0.785, 0.924],
      [0.954, -1.435, 0.818, 0.908],
      [0.956, -1.377, 0.851, 0.883],
    ];
    for (let j = 1; j < lens.length; j++) {
      const row = (i, h) => {
        const [x, z, bottom, top] = lens[i];
        return p(x, mix(bottom, top, h), z);
      };
      for (const [low, high, tint] of [
        [0, 0.22, 0xf3371c],
        [0.22, 0.84, 0xd4121d],
        [0.84, 1, 0xf33936],
      ]) {
        m.quad(row(j - 1, low), row(j, low), row(j, high), row(j - 1, high), tint);
      }
    }
    m.quad(
      p(0.839, 0.968, -1.661),
      p(0.857, 0.967, -1.424),
      p(0.795, 1.123, -1.312),
      p(0.779, 1.118, -1.546),
      white,
      25,
      s,
      1,
      s < 0 ? 1 : 0,
    );
    m.quad(
      p(0.956, 0.783, -1.306),
      p(0.962, 0.75, -0.995),
      p(0.955, 0.833, -0.98),
      p(0.953, 0.871, -1.31),
      white,
      27,
      s,
      1,
      s < 0 ? 1 : 0,
    );
    // A black intake at either end of the front bumper.
    m.quad(
      p(0.911, 0.218, 1.709),
      p(0.881, 0.207, 1.804),
      p(0.891, 0.549, 1.795),
      p(0.923, 0.603, 1.694),
      black,
    );
  }

  m.quad(
    [0.081, 0.55, 2.067],
    [-0.081, 0.55, 2.067],
    [-0.118, 0.691, 1.999],
    [0.118, 0.691, 1.999],
    white,
    26,
  );
  // Follow the same rounded plan as the bumper down to the underside.
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i],
      lip = [0.882, 0.131, -1.921, 0, 0.261],
      tray = [0.842, 0.106, -1.872, 0, 0.232];
    m.quad(point(lip, a), point(lip, b), point(sill, b), point(sill, a), 0x494850);
    m.quad(point(tray, a), point(tray, b), point(lip, b), point(lip, a), 0x20202a);
    m.quad(point(tray, a), point(tray, b), [0.827 * b, 0.158, -1.47], [0.827 * a, 0.158, -1.47], black);
  }
  for (const s of [-1, 1]) m.box(0.805 * s, 0.122, -1.624, 0.235, 0.164, 0.052, 0x191922);
  // Twin ram-air ducts. The outer duct is narrower.
  for (const [x, w] of [
    [-0.147, 0.085],
    [0.14, 0.136],
  ]) {
    const left = [x - w, 1.455, -0.108],
      right = [x + w, 1.455, -0.108];
    const upperLeft = [x - w * 0.77, 1.533, -0.121],
      upperRight = [x + w * 0.77, 1.533, -0.121];
    const backLeft = [x - w * 0.77, 1.454, -0.463],
      backRight = [x + w * 0.77, 1.454, -0.463];
    m.quad(left, right, upperRight, upperLeft, black);
    m.quad(upperLeft, upperRight, backRight, backLeft, 0xbfc8d6);
    m.tri(left, upperLeft, backLeft, shade);
    m.tri(right, upperRight, backRight, shade);
  }
  // Two curved aerofoils meet the returns that sweep down to the hatch.
  function blade(w, y, z, drop, sweep, depth, thick, tex) {
    const rear = [w, y, z, drop, sweep],
      bottom = [w, y - thick, z, drop, sweep],
      leading = [w, y - 0.027, z + depth, drop, sweep],
      lower = [w, y - thick - 0.012, z + depth, drop, sweep];
    if (tex)
      skin(
        m,
        [
          [0, bottom],
          [1, rear],
        ],
        tex,
      );
    else
      for (let j = 1; j < cuts.length; j++) {
        const a = cuts[j - 1],
          b = cuts[j];
        m.quad(point(bottom, a), point(bottom, b), point(rear, b), point(rear, a), 0x535969);
      }
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i];
      for (const [u, v, color] of [
        [rear, leading, tex ? 0xc6ceda : 0x9ca8b7],
        [leading, lower, shade],
        [lower, bottom, 0x373d4a],
      ]) {
        m.quad(point(u, a), point(u, b), point(v, b), point(v, a), color);
      }
    }
  }
  blade(0.692, 1.578, -1.834, 0.081, 0.153, 0.197, 0.066, 22);
  blade(0.694, 1.331, -1.831, 0.057, 0.142, 0.192, 0.053, 0);
  for (const s of [-1, 1]) {
    const rail = [
      [0.681, 1.071, -1.68, -1.47],
      [0.695, 1.246, -1.738, -1.555],
      [0.708, 1.423, -1.741, -1.54],
      [0.701, 1.485, -1.72, -1.512],
      [0.661, 1.52, -1.714, -1.512],
    ];
    const vertex = (i, k) => {
      const [x, y, z, d] = rail[i];
      return [s * (x - (k > 1 ? 0.061 : 0)), y, k === 1 || k === 2 ? d : z];
    };
    for (let i = 1; i < rail.length; i++)
      for (let k = 0; k < 4; k++) {
        const n = (k + 1) % 4;
        m.quad(
          vertex(i - 1, k),
          vertex(i - 1, n),
          vertex(i, n),
          vertex(i, k),
          [silver, shade, 0x494e60, 0x969da8][k],
        );
      }
    m.quad(...[0, 1, 2, 3].map((k) => vertex(4, k)), 0xd7d8e1);
  }
  // Exhaust on the driver's left.
  for (let i = 0; i < 10; i++) {
    const pipe = (j, r, z) => [-0.529 + r * cos((j * TAU) / 10), 0.168 + r * sin((j * TAU) / 10), z];
    m.quad(
      pipe(i, 0.079, -1.89),
      pipe(i + 1, 0.079, -1.89),
      pipe(i + 1, 0.079, -2.084),
      pipe(i, 0.079, -2.084),
      i < 5 ? 0x4d4a53 : 0x282736,
    );
    m.tri(pipe(0, 0, -2.085), pipe(i, 0.077, -2.085), pipe(i + 1, 0.077, -2.085), black);
  }
  return assembleCar(render, m, lamp, 23);
}
function assembleCar(render, m, lamp, wheelTile, popUps) {
  const wheel = new Mesh(),
    shadow = new Mesh(),
    white = 0xffffff;
  for (let j = 0; j < 16; j++) {
    const p = (i, x, r) => [x, r * sin((i * TAU) / 16), r * cos((i * TAU) / 16)];
    wheel.quad(
      p(j, -0.117, 0.326),
      p(j, 0.117, 0.326),
      p(j + 1, 0.117, 0.326),
      p(j + 1, -0.117, 0.326),
      j % 2 ? 0x23232c : 0x2d2c32,
    );
    for (const s of [-1, 1]) {
      const x = s * 0.119,
        uv = (i) => [0.5 + s * 0.498 * cos((i * TAU) / 16), 0.5 - 0.498 * sin((i * TAU) / 16)];
      wheel.tri([x, 0, 0], p(j, x, 0.326), p(j + 1, x, 0.326), white, wheelTile, [
        0.5,
        0.5,
        ...uv(j),
        ...uv(j + 1),
      ]);
    }
  }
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
    const bounce = min(abs(c.speed) * 0.001, 0.017) * sin(c.spin * 0.91);
    const pose = [x, y + bounce - c.landing, z, c.yaw, c.pitch + c.groundPitch, c.roll + c.groundRoll];
    if (wear) render.wear(...wear);
    render.draw(body, ...pose);
    // Tail lamps glow at night, and fully under braking.
    const night = render.lampsOn();
    if (c.braking || night) {
      render.emit(c.braking ? 1 : 0.6);
      render.draw(brakes, ...pose);
      render.emit(0);
    }
    if (night && raised) render.draw(raised, ...pose);
    if (night && !ghost) {
      // Headlamps: a second pass over the body keeps only the lit lenses.
      render.lenses(true);
      render.emit(1);
      render.draw(raised || body, ...pose);
      render.emit(0);
      render.lenses(false);
    }
    for (const w of c.wheels) {
      render.draw(
        tyre,
        c.x + a * w.x + b * w.z,
        c.y + chassis.radius + c.groundPitch * w.z + c.groundRoll * w.x,
        c.z + a * w.z - b * w.x,
        c.yaw + w.angle,
        -w.spin,
      );
    }
    if (wear) render.wear();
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
  return draw;
}
