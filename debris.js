'use strict';
// Breakable roadside pieces: marker posts, signs, banners and fence parts.
// A piece stands anchored until the impulse the car would exchange with it
// exceeds its breaking strength. Below that it holds like any obstacle.
// Above it the piece snaps free as a rigid body of boxes, with its own mass
// and inertia, takes the impulse at the point of contact, and tumbles,
// bounces and slides on the ground until it comes to rest.

const qMul = (a, b) => [
    a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3],
    a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
    a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1],
    a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0],
  ],
  qConj = (q) => [q[0], -q[1], -q[2], -q[3]],
  cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function qRot(q, v) {
  const [w, x, y, z] = q,
    tx = 2 * (y * v[2] - z * v[1]),
    ty = 2 * (z * v[0] - x * v[2]),
    tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
// A box's corner in the piece's frame: x across the road, y up, z along it.
// `a` turns the box about the vertical, x towards z.
function boxCorner(box, i) {
  const u = i & 1 ? box.h[0] : -box.h[0],
    v = i & 2 ? box.h[1] : -box.h[1],
    w = i & 4 ? box.h[2] : -box.h[2],
    a = box.a || 0;
  return [box.c[0] + u * cos(a) - w * sin(a), box.c[1] + v, box.c[2] + u * sin(a) + w * cos(a)];
}
// `base` is the foot of the piece and `yaw` the road's heading there. `reach`
// is the part a car can strike, a segment [x0, z0, x1, z1] in the piece's
// frame with a radius, between heights lo and hi. Mass is shared among the
// boxes by volume.
function makePiece({ s, base, yaw, boxes, mass, strength, reach, radius, lo = 0, hi = 1 }) {
  const vols = boxes.map((b) => 8 * max(b.h[0], 0.02) * max(b.h[1], 0.02) * max(b.h[2], 0.02)),
    total = vols.reduce((a, b) => a + b, 0),
    com = [0, 1, 2].map((k) => boxes.reduce((a, b, i) => a + b.c[k] * vols[i], 0) / total);
  const inertia = [0, 0, 0];
  boxes.forEach((b, i) => {
    const m = (mass * vols[i]) / total,
      [hx, hy, hz] = b.h,
      a = b.a || 0,
      ix = (m / 3) * (hy * hy + hz * hz),
      iz = (m / 3) * (hx * hx + hy * hy),
      d = [0, 1, 2].map((k) => b.c[k] - com[k]);
    inertia[0] += ix * cos(a) ** 2 + iz * sin(a) ** 2 + m * (d[1] ** 2 + d[2] ** 2);
    inertia[1] += (m / 3) * (hx * hx + hz * hz) + m * (d[0] ** 2 + d[2] ** 2);
    inertia[2] += ix * sin(a) ** 2 + iz * cos(a) ** 2 + m * (d[0] ** 2 + d[1] ** 2);
  });
  // Boxes and corners about the centre of mass.
  const centred = boxes.map((b) => ({ ...b, c: b.c.map((v, k) => v - com[k]) })),
    corners = centred.flatMap((b) => Array.from({ length: 8 }, (_, i) => boxCorner(b, i)));
  const q0 = [cos(yaw / 2), 0, sin(yaw / 2), 0],
    world = (v) => qRot(q0, v).map((x, k) => x + base[k]);
  const [ax, , az] = world([reach[0], 0, reach[1]]),
    [bx, , bz] = world([reach[2], 0, reach[3]]);
  // Quadratic air drag, 1/2 rho Cd A / m, from each box's broadest face at an
  // average angle to the airflow. A flat sign slows hard; a post barely does.
  const area = boxes.reduce((sum, b) => sum + 4 * max(b.h[0] * b.h[1], b.h[1] * b.h[2], b.h[0] * b.h[2]), 0) * 0.6;
  return {
    s,
    base,
    drag: (0.5 * 1.2 * 1.1 * area) / mass,
    q0,
    p0: world(com),
    boxes: centred,
    corners,
    mass,
    invI: inertia.map((v) => 1 / max(v, 1e-4)),
    strength,
    reach: { ax, az, bx, bz, r: radius },
    lo,
    hi,
    body: null,
  };
}
function applyInvI(piece, q, u) {
  return qRot(q, qRot(qConj(q), u).map((v, k) => v * piece.invI[k]));
}
function impulse(piece, body, r, j) {
  for (let k = 0; k < 3; k++) body.v[k] += j[k] / piece.mass;
  const dw = applyInvI(piece, body.q, cross3(r, j));
  for (let k = 0; k < 3; k++) body.w[k] += dw[k];
}
// Closest points between segments p1q1 and p2q2 in the ground plane.
function closestSegments(p1, q1, p2, q2) {
  const d1 = [q1[0] - p1[0], q1[1] - p1[1]],
    d2 = [q2[0] - p2[0], q2[1] - p2[1]],
    r = [p1[0] - p2[0], p1[1] - p2[1]],
    a = d1[0] * d1[0] + d1[1] * d1[1],
    e = d2[0] * d2[0] + d2[1] * d2[1],
    f = d2[0] * r[0] + d2[1] * r[1];
  let s = 0,
    t = 0;
  if (a < 1e-9 && e < 1e-9) return [p1, p2];
  if (a < 1e-9) t = clamp(f / e, 0, 1);
  else {
    const c = d1[0] * r[0] + d1[1] * r[1];
    if (e < 1e-9) s = clamp(-c / a, 0, 1);
    else {
      const b = d1[0] * d2[0] + d1[1] * d2[1],
        den = a * e - b * b;
      s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
      t = (b * s + f) / e;
      if (t < 0) (t = 0), (s = clamp(-c / a, 0, 1));
      else if (t > 1) (t = 1), (s = clamp((b - c) / a, 0, 1));
    }
  }
  return [
    [p1[0] + d1[0] * s, p1[1] + d1[1] * s],
    [p2[0] + d2[0] * t, p2[1] + d2[1] * t],
  ];
}
// The car's rounded hull (the axle-to-axle segment, 0.88 m round) against a
// standing piece. Returns null without contact; `hold` with the push-out
// normal (piece to car) if the piece withstands the blow; otherwise the piece
// is broken loose and the result carries the car's change of velocity.
function strikePiece(piece, x, z, yaw, vx, vz, mass) {
  const a = sin(yaw),
    b = cos(yaw),
    R = piece.reach;
  const [onCar, onPiece] = closestSegments(
    [x - 1.18 * a, z - 1.18 * b],
    [x + 1.08 * a, z + 1.08 * b],
    [R.ax, R.az],
    [R.bx, R.bz],
  );
  const dx = onCar[0] - onPiece[0],
    dz = onCar[1] - onPiece[1],
    d = hypot(dx, dz),
    reach = R.r + 0.88;
  if (d >= reach) return null;
  const n = d > 1e-6 ? [dx / d, dz / d] : [-a, -b],
    along = (onCar[0] - x) * a + (onCar[1] - z) * b,
    depth = reach - d,
    vn = vx * n[0] + vz * n[1];
  if (vn >= 0) return { hold: true, n, depth, along };
  // Impulse to bring the contact to rest with a little rebound, and the
  // friction that drags the piece along the car's flank.
  const meff = (mass * piece.mass) / (mass + piece.mass),
    jn = 1.1 * meff * -vn,
    tx = vx - vn * n[0],
    tz = vz - vn * n[1],
    slip = hypot(tx, tz),
    jt = min(0.5 * jn, meff * slip),
    t = slip > 1e-6 ? [tx / slip, tz / slip] : [0, 0];
  const total = hypot(jn, jt);
  if (total <= piece.strength) return { hold: true, n, depth, along };
  // The bumper meets the piece low down and its slope lifts it a little.
  const point = [onPiece[0], piece.base[1] + clamp(0.5, piece.lo, piece.hi), onPiece[1]],
    body = { p: [...piece.p0], q: [...piece.q0], v: [0, 0, 0], w: [0, 0, 0], rest: 0, asleep: false },
    r = point.map((v, k) => v - body.p[k]);
  impulse(piece, body, r, [-jn * n[0] + jt * t[0], 0.15 * jn, -jn * n[1] + jt * t[1]]);
  piece.body = body;
  (road.loose ??= []).push(piece);
  return {
    hold: false,
    along,
    n,
    impulse: total,
    dvx: (jn * n[0] - jt * t[0]) / mass,
    dvz: (jn * n[1] - jt * t[1]) / mass,
  };
}
// Ground height under a loose piece: the road's plane carried out across the
// verge, then the embankment falling away beyond the treeline.
function debrisGround(x, z) {
  const n = road.nearest(x, z),
    edge = n.width + road.shoulder + n.verge;
  return n.y - (n.d > edge ? min(6, n.d - edge) : 0);
}
function stepPiece(piece, b, h) {
  b.v[1] -= gravity * h;
  const slow = 1 / (1 + piece.drag * hypot(...b.v) * h);
  for (let k = 0; k < 3; k++) b.v[k] *= slow;
  for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * h;
  const dq = qMul([0, ...b.w], b.q);
  b.q = b.q.map((v, k) => v + 0.5 * h * dq[k]);
  const len = hypot(...b.q);
  b.q = b.q.map((v) => v / len);
  const ground = debrisGround(b.p[0], b.p[2]),
    up = [0, 1, 0],
    inv = 1 / piece.mass;
  let deepest = 0,
    touching = false;
  // Sequential impulses at every corner below the ground: restitution on the
  // first pass only, then Coulomb friction against the sliding velocity.
  for (let pass = 0; pass < 3; pass++)
    for (const c of piece.corners) {
      const r = qRot(b.q, c),
        pen = ground - (b.p[1] + r[1]);
      if (pen <= 0) continue;
      touching = true;
      deepest = max(deepest, pen);
      const vp = cross3(b.w, r).map((v, k) => v + b.v[k]);
      if (vp[1] >= 0) continue;
      const e = pass === 0 && vp[1] < -1.5 ? 0.3 : 0,
        kn = inv + dot3(up, cross3(applyInvI(piece, b.q, cross3(r, up)), r)),
        jn = (-(1 + e) * vp[1]) / kn;
      impulse(piece, b, r, [0, jn, 0]);
      const vq = cross3(b.w, r).map((v, k) => v + b.v[k]),
        slip = hypot(vq[0], vq[2]);
      if (slip < 1e-4) continue;
      const t = [-vq[0] / slip, 0, -vq[2] / slip],
        kt = inv + dot3(t, cross3(applyInvI(piece, b.q, cross3(r, t)), r)),
        jt = min(0.6 * jn, slip / kt);
      impulse(piece, b, r, t.map((v) => v * jt));
    }
  if (deepest > 0) b.p[1] += deepest * 0.6;
  const damp = exp(-(touching ? 1.2 : 0.05) * h);
  for (let k = 0; k < 3; k++) b.w[k] *= damp;
  const still = hypot(...b.v) < 0.12 && hypot(...b.w) < 0.35;
  b.rest = touching && still ? b.rest + h : 0;
  if (b.rest > 0.5 || b.p[1] < ground - 4) {
    b.asleep = true;
    b.v = [0, 0, 0];
    b.w = [0, 0, 0];
  }
}
function tickDebris(dt) {
  const loose = road.loose;
  if (!loose?.length) return;
  for (const piece of loose)
    for (let left = dt; left > 1e-9; left -= 1 / 120) stepPiece(piece, piece.body, min(left, 1 / 120));
  road.loose = loose.filter((piece) => !piece.body.asleep);
}
// Stand every piece back up, for a retry or a replay.
function standPieces() {
  for (const piece of road.pieces ?? []) piece.body = null;
  road.loose = [];
}
// Standing pieces within reach of distance s along the stage.
function* piecesNear(s) {
  const key = floor(s / 16);
  for (let k = key - 1; k <= key + 1; k++)
    for (const piece of road.pieceCells?.get(k) ?? []) if (!piece.body && abs(piece.s - s) < 18) yield piece;
}
// A replayed car has no physics: it breaks whatever it passes through.
function brushPieces(body, vx, vz) {
  for (const piece of piecesNear(body.near.s)) strikePiece(piece, body.x, body.z, body.yaw, vx, vz, chassis.mass);
}
// Box faces as corner indices (bits: +x, +y, +z), the two faces across z
// carrying any texture, as `panel` in world.js maps it.
const boxFaces = [
  [0, 4, 6, 2],
  [1, 5, 7, 3],
  [0, 1, 5, 4],
  [2, 3, 7, 6],
];
function pieceMesh(m, piece) {
  const p = piece.body ? piece.body.p : piece.p0,
    q = piece.body ? piece.body.q : piece.q0;
  for (const box of piece.boxes) {
    const c = Array.from({ length: 8 }, (_, i) => qRot(q, boxCorner(box, i)).map((v, k) => v + p[k])),
      side = box.side ?? box.col;
    for (const [a, b, e, f] of boxFaces) m.quad(c[a], c[b], c[e], c[f], side);
    for (const [a, b, e, f] of box.flip
      ? [
          [1, 0, 2, 3],
          [5, 4, 6, 7],
        ]
      : [
          [0, 1, 3, 2],
          [4, 5, 7, 6],
        ])
      m.quad(c[a], c[b], c[e], c[f], box.col, box.tex || 0);
  }
}
