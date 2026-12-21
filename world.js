'use strict';
// Lateral distances from the centreline: the outer edge of the gravel
// shoulder, and the treeline where the flat verge ends. Given a side, the
// verge also stops short of the room the stage left there, on the inside of
// a hairpin or next to another arm of the road.
const roadEdge = (p) => (p.width ?? road.width) + road.shoulder,
  roomOn = (p, side) => (side && p.room ? p.room[side > 0 ? 1 : 0] : Infinity),
  treeline = (p, side) => max(roadEdge(p) + 0.3, min(roadEdge(p) + (p.verge ?? 7.2), roomOn(p, side) - 0.4)),
  // The embankment beyond the treeline, six metres out unless room runs out.
  bankRun = (p, side) => clamp(roomOn(p, side) - treeline(p, side), 0.4, 6);
function landscape(render) {
  const special = !!road.notes,
    r = special ? streamFor(road.seed, 54) : randomStream(98),
    white = 0xffffff,
    reg = road.region ?? regions[0],
    pal = reg.pal,
    blocks = new Map();
  function block(x, z) {
    const i = floor(x / 48),
      j = floor(z / 48),
      id = i + ',' + j;
    if (!blocks.has(id)) blocks.set(id, { x: i * 48 + 24, z: j * 48 + 24, mesh: new Mesh() });
    return blocks.get(id).mesh;
  }
  function offset(p, w, y = 0, d = 0) {
    return [p.x + p.rx * w - p.rz * d, (p.y || 0) + (p.bank || 0) * w + y, p.z + p.rz * w + p.rx * d];
  }
  function panel(m, p, x, y, w, h, t, angle = 0, col = white) {
    const a = (cos(angle) * w) / 2,
      b = (sin(angle) * w) / 2;
    m.quad(
      offset(p, x - a, y, -b),
      offset(p, x + a, y, b),
      offset(p, x + a, y + h, b),
      offset(p, x - a, y + h, -b),
      col,
      t,
    );
  }
  // Solid scenery for the stage physics, recorded as it is built so the
  // collision matches what is drawn: trunks and poles as circles, walls as
  // an inner face per road segment, and breakable pieces (debris.js) that are
  // drawn each frame so they can come loose. Practice has no collisions.
  const solids = [],
    walls = [],
    pieces = [];
  function piece(p, x, spec) {
    pieces.push(makePiece({ s: p.s, base: offset(p, x), yaw: p.yaw, ...spec }));
  }
  function post(p, x, radius = 0.1, d = 0, soft = false) {
    if (!special) return;
    const [px, , pz] = offset(p, x, 0, d);
    solids.push({ x: px, z: pz, s: p.s, radius, soft });
  }
  // `at` is the inner face's distance from the centreline on segment i.
  function wall(i, side, at, thick, soft = false) {
    if (special) (walls[i] ??= [null, null])[side > 0 ? 1 : 0] = { at, thick, soft };
  }
  function pole(m, p, x, h, col, w = 0.14, solid = true) {
    const [a, base, b] = offset(p, x);
    m.box(a, base + h / 2 - 0.06, b, w, h + 0.12, w, col, 0x645242);
    if (solid) post(p, x, w / 2 + 0.02);
  }
  function banner(p, s, t) {
    const m = block(p.x, p.z),
      x = s * 7.7,
      turn = -s * 1.04;
    if (special) {
      const a = cos(turn) * 2.75,
        d = sin(turn) * 2.75;
      return piece(p, x, {
        boxes: [
          { c: [0, 1.525, 0], h: [2.75, 0.625, 0.02], a: turn, col: white, tex: t },
          ...[-1, 1].map((i) => ({ c: [i * 1.36, 1, -s * i * 2.35], h: [0.06, 1.075, 0.06], col: 0x524733 })),
        ],
        mass: 25,
        strength: 160,
        reach: [-a, -d, a, d],
        radius: 0.1,
        lo: 0.9,
        hi: 2.15,
      });
    }
    panel(m, p, x, 0.9, 5.5, 1.25, t, turn);
    for (const i of [-1, 1]) {
      const [a, base, b] = offset(p, x + i * 1.36, 0, -s * i * 2.35);
      m.box(a, base + 1, b, 0.12, 2.15, 0.12, 0x524733);
    }
  }
  function barn(x, z, w, h, d, base = 0) {
    const m = block(x, z),
      y = base + h + w * 0.27;
    // Walls, gable, corner posts, trim and the two roof slopes.
    const paint = pal.barn ?? [0x872e23, 0xa4402a, 0x942e21, 0x9c3428, 0xffedc4, 0x444653, 0x62667a];
    m.box(x, base + h / 2 - 1, z, w, h + 1.9, d, paint[0], paint[1]);
    for (const s of [-1, 1]) {
      const a = x + (s * w) / 2,
        b = z + s * (d / 2 + 0.05);
      m.quad(
        [x - w / 2, base, b],
        [x + w / 2, base, b],
        [x + w / 2, base + h, b],
        [x - w / 2, base + h, b],
        white,
        16,
      );
      m.tri([x - w / 2, base + h, b], [x + w / 2, base + h, b], [x, y, b], paint[2]);
      m.quad(
        [a + s * 0.65, base + h - 0.22, z - d * 0.56],
        [a + s * 0.65, base + h - 0.22, z + d * 0.56],
        [x, y, z + d * 0.56],
        [x, y, z - d * 0.56],
        s > 0 ? paint[5] : paint[6],
      );
      m.box(a, base + h * 0.5, z, 0.23, h, d + 0.12, paint[3]);
      for (const q of [-1, 1]) {
        m.box(a, base + h * 0.5, z + (q * d) / 2, 0.27, h, 0.24, paint[4]);
      }
    }
  }
  if (!special)
    for (let x = -240; x < 720; x += 24)
      for (let z = -384; z < 552; z += 24) {
        block(x, z).quad(
          [x, -0.1, z],
          [x + 24, -0.1, z],
          [x + 24, -0.1, z + 24],
          [x, -0.1, z + 24],
          white,
          2,
          4,
          4,
        );
      }
  road.points.forEach((p, i) => {
    const b = road.at(i + 1),
      m = block(p.x, p.z),
      w = p.width ?? road.width,
      next = b.width ?? road.width;
    if (special && p === b) return;
    m.quad(
      offset(p, -w),
      offset(p, w),
      offset(b, next),
      offset(b, -next),
      white,
      p.bridge ? 30 : 1,
      1,
      p.len / 9,
      0,
      -p.s / 9 - p.len / 9,
    );
    for (const s of [-1, 1]) {
      const a = w * s,
        d = s * (w + road.shoulder);
      m.quad(
        offset(p, a),
        offset(p, d, -0.08),
        offset(b, s * (next + road.shoulder), -0.08),
        offset(b, s * next),
        pal.shoulder,
        1,
      );
      if (special) {
        if (p.bridge && b.bridge) {
          const side = s * (w + 0.41),
            sideB = s * (next + 0.41);
          for (const h of [0.14, 0.86])
            m.quad(
              offset(p, side, h),
              offset(b, sideB, h),
              offset(b, sideB, h + 0.24),
              offset(p, side, h + 0.24),
              i % 4 ? 0xaa844f : 0xf5c533,
            );
          // The rails already hold the car; the posts behind them need no hull.
          if (i % 2 === 0) pole(m, p, side, 1.22, 0x56372c, 0.24, false);
          m.quad(
            offset(p, side, -0.26),
            offset(b, sideB, -0.26),
            offset(b, sideB, 0.04),
            offset(p, side, 0.04),
            0x554435,
          );
          continue;
        }
        if (reg.snowbanks && p.s > 60 && p.s < road.length - 66) {
          // Ploughed banks line a winter road. The car leans on them.
          wall(i, s, w + road.shoulder + 0.35, 1.2, true);
          const far = s * (next + road.shoulder),
            lift = 0.62 + 0.2 * sin(p.s * 0.21 + s),
            liftB = 0.62 + 0.2 * sin(b.s * 0.21 + s);
          m.quad(
            offset(p, d, -0.08),
            offset(b, far, -0.08),
            offset(b, far + s * 0.75, liftB),
            offset(p, d + s * 0.75, lift),
            s > 0 ? 0xc9d6e4 : 0xdfe8f2,
          );
          m.quad(
            offset(p, d + s * 0.75, lift),
            offset(b, far + s * 0.75, liftB),
            offset(b, far + s * 2.5, -0.08),
            offset(p, d + s * 2.5, -0.08),
            0xf6f9fc,
          );
        }
        const tree = s * treeline(p, s),
          treeB = s * treeline(b, s);
        m.quad(
          offset(p, d, -0.08),
          offset(p, tree, -0.09),
          offset(b, treeB, -0.09),
          offset(b, s * (next + road.shoulder), -0.08),
          white,
          2,
          1.4,
          0.4,
          0,
          -p.s / 5 - 0.4,
        );
        m.quad(
          offset(p, tree, -0.09),
          offset(p, tree + s * bankRun(p, s), -6 - 7 * (p.cliff === -s ? p.cliffH : 0)),
          offset(b, treeB + s * bankRun(b, s), -6 - 7 * (b.cliff === -s ? b.cliffH : 0)),
          offset(b, treeB, -0.09),
          pal.slope,
          2,
          1.4,
          0.4,
          0,
          -p.s / 5 - 0.4,
        );
      }
      const n = s * (w + 0.6 + r() * 3);
      panel(m, p, n, -0.12, 2 + r() * 2, 0.18 + r() * 0.54, 7, r() * PI);
      if (i % 8 === 3) {
        const [x, y, z] = offset(p, s * (w + 1.05)),
          band = s > 0 ? 0xf62317 : 0xffae19;
        // On a stage the marker posts are drawn each frame, so they can be knocked down.
        if (special) {
          piece(p, s * (w + 1.05), {
            boxes: [
              { c: [0, 0.39, 0], h: [0.07, 0.5, 0.07], col: 0xfff1cf },
              { c: [0, 0.77, 0], h: [0.0775, 0.095, 0.0775], col: 0x33303a },
              { c: [0, 0.79, 0], h: [0.08, 0.04, 0.08], col: band },
            ],
            mass: 3,
            strength: 8,
            reach: [0, 0, 0, 0],
            radius: 0.08,
            hi: 0.89,
          });
        } else {
          m.box(x, y + 0.39, z, 0.14, 1, 0.14, 0xfff1cf);
          m.box(x, y + 0.77, z, 0.155, 0.19, 0.155, 0x33303a);
          m.box(x, y + 0.79, z, 0.16, 0.08, 0.16, band);
        }
      }
      const curve = wrap(road.at(i + 5).yaw - road.at(i - 5).yaw);
      if (i % 5 === 1 && curve * s < -0.43) {
        const x = s * (roadEdge(p) + 1.18);
        if (special)
          piece(p, x, {
            boxes: [
              { c: [0, 0.59, 0], h: [0.07, 0.71, 0.07], col: 0x7d6854, side: 0x645242 },
              { c: [0, 1.41, 0], h: [0.675, 0.65, 0.02], col: white, tex: 14, flip: s > 0 },
            ],
            mass: 14,
            strength: 90,
            reach: [-0.675, 0, 0.675, 0],
            radius: 0.06,
            hi: 2.06,
          });
        else {
          pole(m, p, x, 1.3, 0x7d6854);
          panel(m, p, x, 0.76, -s * 1.35, 1.3, 14);
        }
      }
      if (p.s < 58 || p.s > road.length - 64 || (!special && p.s > 630 && p.s < 712)) {
        const q = s * (roadEdge(p) + 1.1);
        // On a stage, wooden stakes and the tape between them break apart.
        if (special) {
          if (i % 2 === 0)
            piece(p, q, {
              boxes: [{ c: [0, 0.45, 0], h: [0.07, 0.57, 0.07], col: 0xae8452, side: 0x645242 }],
              mass: 6,
              strength: 45,
              reach: [0, 0, 0, 0],
              radius: 0.08,
              hi: 1.02,
            });
          piece(p, q, {
            boxes: [0, 1, 2, 3].map((j) => ({
              c: [0, 0.84, ((j + 0.5) * p.len) / 4],
              h: [0.012, 0.07, p.len / 8],
              col: j % 2 ? 0xffefe0 : 0xea281e,
            })),
            mass: 1.2,
            strength: 5,
            reach: [0, 0, 0, p.len],
            radius: 0.04,
            lo: 0.77,
            hi: 0.91,
          });
        } else if (i % 2 === 0) pole(m, p, q, 1.02, 0xae8452);
        for (let j = 0; j < 4 && !special; j++) {
          const a = (j * p.len) / 4,
            d = ((j + 1) * p.len) / 4;
          m.quad(
            offset(p, q, 0.77, a),
            offset(p, q, 0.77, d),
            offset(p, q, 0.91, d),
            offset(p, q, 0.91, a),
            j % 2 ? 0xffefe0 : 0xea281e,
          );
        }
      }
    }
  });
  for (const s of [-1, 1]) {
    for (const i of [6, 13, 21]) {
      const p = road.at(i),
        m = block(p.x, p.z);
      if (special)
        piece(p, s * 8.9, {
          boxes: [
            { c: [0, 2.615, 0], h: [0.045, 2.735, 0.045], col: 0xe0d4b8, side: 0x645242 },
            { c: [s * 1.25, 4.53, 0], h: [1.26, 0.73, 0.02], a: -0.2, col: white, tex: 12 },
          ],
          mass: 30,
          strength: 350,
          reach: [0, 0, 0, 0],
          radius: 0.05,
          hi: 5.3,
        });
      else {
        pole(m, p, s * 8.9, 5.35, 0xe0d4b8, 0.09);
        panel(m, p, s * 10.15, 3.8, 2.52, 1.46, 12, -0.2);
      }
    }
    if (!special)
      for (const [j, t] of [
        [4, 13],
        [8, 11],
        [15, 13],
        [47, 11],
        [132, 13],
        [265, 11],
        [308, 13],
        [452, 11],
        [526, 13],
      ])
        banner(road.at(j), s, t);
  }
  if (!special) {
    barn(24, 44, 13, 5.5, 12);
    barn(41, 52, 10, 4, 9);
    barn(203, 148, 15, 7, 10);
    barn(171, -68, 12, 5, 16);
    // Alternating lines of conifers, meadows and individual roadside trees.
    for (let x = -168; x < 620; x += 5.5)
      for (let z = -318; z < 440; z += 5.5) {
        const a = x + r() * 5.5,
          b = z + r() * 5.5;
        const d = road.nearest(a, b).d;
        if (d < 11.8 || d > 185 || (a > 0 && a < 51 && b > 0 && b < 62)) continue;
        if (sin(a * 0.043) + cos(b * 0.06) > 0.75 && r() < 0.94) continue;
        const m = block(a, b),
          h = 7 + r() * 13,
          w = h * (0.29 + r() * 0.18),
          t = 3 + floor(r() * 4);
        const shade = [0xd5dbb9, white, 0xcddeed, 0xece7c9][floor(r() * 4)];
        for (const angle of [0, PI / 2]) {
          const dx = w * cos(angle),
            dz = w * sin(angle);
          m.quad(
            [a - dx, -0.12, b - dz],
            [a + dx, -0.12, b + dz],
            [a + dx, h, b + dz],
            [a - dx, h, b - dz],
            shade,
            t,
          );
        }
        if (d > 2 * w + 10)
          m.quad(
            [a - w, 0.001, b],
            [a + w, 0.001, b],
            [a + w * 2, 0.001, b + 4],
            [a, 0.001, b + 5],
            0x8e9b91,
            2,
            2,
            1,
          );
      }
  } else buildTerrain({ block, panel, offset, pole, banner, barn, r, reg, post, piece, wall });
  if (special) {
    // Cap each run of wall, so the car meets its end rather than slipping in.
    for (const [i, pair] of walls.entries())
      for (const k of [0, 1]) {
        const w = pair?.[k];
        if (!w) continue;
        for (const j of [i, i + 1])
          if (!walls[j === i ? i - 1 : j]?.[k]) post(road.at(j), (k ? 1 : -1) * (w.at + w.thick / 2), w.thick / 2 + 0.05, 0, w.soft);
      }
    // Bucketed by distance along the stage for the physics to look up.
    road.solids = new Map();
    for (const o of solids) {
      const key = floor(o.s / 16);
      if (!road.solids.has(key)) road.solids.set(key, []);
      road.solids.get(key).push(o);
    }
    road.walls = walls;
    road.pieces = pieces;
    road.pieceCells = new Map();
    for (const o of pieces) {
      const key = floor(o.s / 16);
      if (!road.pieceCells.has(key)) road.pieceCells.set(key, []);
      road.pieceCells.get(key).push(o);
    }
    road.loose = [];
  }
  const chunks = Array.from(blocks.values(), (p) => ({ x: p.x, z: p.z, mesh: render.upload(p.mesh) }));
  blocks.clear();
  const postMesh = new Mesh(),
    postBuffer = pieces.length ? render.upload(postMesh) : null;
  const draw = (eye, yaw) => {
    for (const { x, z, mesh } of chunks) {
      const a = x - eye[0],
        b = z - eye[2],
        f = a * sin(yaw) + b * cos(yaw);
      if (f > -47 && f < 235 && abs(a * cos(yaw) - b * sin(yaw)) < f + 72) render.draw(mesh);
    }
    if (!postBuffer) return;
    postMesh.data.length = 0;
    for (const one of pieces) {
      const [x, , z] = one.body ? one.body.p : one.p0,
        a = x - eye[0],
        b = z - eye[2],
        f = a * sin(yaw) + b * cos(yaw);
      if (f > -20 && f < 190 && abs(a * cos(yaw) - b * sin(yaw)) < f + 40) pieceMesh(postMesh, one);
    }
    render.stream(postBuffer, postMesh);
    render.draw(postBuffer);
  };
  draw.dispose = () => {
    chunks.forEach((chunk) => render.release(chunk.mesh));
    if (postBuffer) render.release(postBuffer);
  };
  return draw;
}

// A close ribbon follows the road exactly. The coarser landscape beneath it
// extends past the fog plane and is shared by adjacent arms of switchbacks.
function buildTerrain({ block, panel, offset, pole, banner, barn, r, reg, post, piece, wall }) {
  const white = 0xffffff,
    pal = reg.pal,
    // What this location adds of its own: see scenery.js.
    flora = sceneryKit({ block, offset, post, piece, wall, barn, reg });
  const first = road.at(0),
    start = block(0, 0);
  start.quad([-18, -0.12, -26], [18, -0.12, -26], [18, -0.12, 0], [-18, -0.12, 0], white, 2, 6, 5);
  start.quad(
    [-first.width, 0, -18],
    [first.width, 0, -18],
    offset(first, first.width),
    offset(first, -first.width),
    white,
    1,
    1,
    2,
  );
  for (const s of [12, road.length]) {
    const p = road.at(s / step),
      m = block(p.x, p.z);
    panel(m, p, 0, 4.35, 13.3, 1.9, s === 12 ? 28 : 29);
    for (const side of [-1, 1]) {
      pole(m, p, side * 6.43, 6.17, 0x263346, 0.46);
      panel(m, p, side * 6.43, 0.05, 0.52, 4.31, 0, 0, 0x15233e);
      for (let j = 0; j < 4; j++) panel(m, p, side * 6.43, 0.45 + j * 0.77, 0.55, 0.3, 0, 0, 0xfac41d);
      for (const d of [14, 32, 50])
        banner(road.at((s + (s === 12 ? d : -d)) / step), side, d === 32 ? 11 : 13);
    }
    m.quad(
      offset(p, -5, 0.027),
      offset(p, 5, 0.027),
      offset(p, 5, 0.027, 0.42),
      offset(p, -5, 0.027, 0.42),
      0xfff8d7,
    );
  }
  const fans = streamFor(road.seed, 87);
  function crowd(p, side, count) {
    const m = block(p.x, p.z);
    const startArea = side === 0;
    // The start corral is behind the reverse limit. Spectator banks on
    // the course sit outside the recovery boundary, above the verge.
    const pos = (u, h, d = 0) => (startArea ? [u - 11, h, -8.5 - d] : offset(p, side * (treeline(p, side) + 0.4 + d), h, u));
    const length = count * 0.94;
    const quad = (x, y, w, h, t, d, col = white) =>
      m.quad(pos(x, y, d), pos(x + w, y, d), pos(x + w, y + h, d), pos(x, y + h, d), col, t);
    if (!startArea) {
      m.quad(
        pos(0, -0.17, -1.9),
        pos(length, -0.17, -1.9),
        pos(length, 0.58, 0),
        pos(0, 0.58, 0),
        pal.bank[0],
        2,
        2,
        1,
      );
      m.quad(pos(0, 0.58), pos(length, 0.58), pos(length, 0.58, 2), pos(0, 0.58, 2), white, 2, 2, 1);
      for (const x of [0, length]) m.tri(pos(x, -0.17, -1.9), pos(x, 0.58), pos(x, -0.5, 2), pal.bank[2]);
      quad(0, -1, length, 1.58, 0, 1.9, pal.bank[1]);
    }
    const base = startArea ? -0.1 : 0.53;
    for (let j = 0; j < count; j++) {
      const u = j * 0.94,
        height = 1.69 + fans() * 0.31;
      if (j % 4 === 0) quad(u, base - 0.5, 0.09, 1.62, 0, -0.38, 0x764c3b);
      for (let k = 0; k < 2; k++) quad(u + k * 0.47, base + 0.68, 0.47, 0.14, 0, -0.39, k ? white : 0xf12e20);
      if (fans() < 0.13) continue;
      quad(u - 0.143, base, 1.24, height, 47 + (j % 8 === 0 ? 7 : floor(fans() * 7)), 0.18 + fans() * 0.42);
    }
    quad(length, base - 0.5, 0.09, 1.62, 0, -0.38, 0x764c3b);
    quad(length * 0.35, base, 0.065, 3.8, 0, 0.94, 0x9a8d78);
    quad(length * 0.35, base + 2.55, 2.1, 1.25, 12, 0.94);
  }
  crowd(first, 0, 14);
  for (const side of [-1, 1]) {
    crowd(road.at(2), side, 18);
    crowd(road.at((road.length - 28) / step), side, 18);
    for (const f of road.features) if (f.kind === 'jump') crowd(road.at((f.s + 16) / step), side, 14);
  }
  // Braking boards on the outside of tight bends.
  for (const n of road.notes)
    if (min(n.severity, n.tightens || 6) <= 2) {
      for (const distance of [50, 100]) {
        const p = road.at((n.s - distance) / step),
          m = block(p.x, p.z);
        if (p.bridge || p.jump) continue;
        const x = -n.dir * (roadEdge(p) + 1.04);
        piece(p, x, {
          boxes: [
            { c: [0, 0.595, 0], h: [0.07, 0.715, 0.07], col: 0x645036, side: 0x645242 },
            { c: [0, 1.18, 0], h: [0.8, 0.54, 0.02], col: white, tex: distance === 100 ? 31 : 32 },
          ],
          mass: 16,
          strength: 110,
          reach: [-0.8, 0, 0.8, 0],
          radius: 0.06,
          hi: 1.72,
        });
      }
    }
  function pine(x, y, z, h, near = false) {
    // Acacias are low and broad. Pines are tall and narrow. A holm oak's
    // crown is round, so it is shorter and wider than a pine of its tile size.
    const raw = h;
    if (reg.acacia) h *= 0.46;
    const spread = 0.26 + r() * 0.13,
      tile = 3 + floor(r() * 4),
      oak = ['oak', 'maple'].includes(reg.look?.trees[tile - 3]);
    if (oak) h *= 0.55;
    const m = block(x, z),
      w = h * spread * (reg.acacia ? 2.5 : oak ? 1.9 : 1);
    const color = pal.trees[floor(r() * 4)];
    if (!near && flora.tree(x, y, z, raw, color)) return;
    if (near) m.box(x, y + 1.6, z, 0.49, 3.55, 0.49, 0x4c312a, 0x745142);
    for (const angle of [0, PI / 2]) {
      const dx = w * cos(angle),
        dz = w * sin(angle);
      m.quad(
        [x - dx, y - 0.24, z - dz],
        [x + dx, y - 0.24, z + dz],
        [x + dx, y + h, z + dz],
        [x - dx, y + h, z - dz],
        color,
        tile,
      );
    }
  }
  // Maquis: low crossed billboards of evergreen scrub.
  function shrub(x, y, z, h) {
    const m = block(x, z),
      w = h * (0.75 + r() * 0.5),
      tile = r() < 0.6 ? 9 : 10,
      color = pal.trees[floor(r() * 4)],
      turn = r() * PI;
    for (const angle of [turn, turn + PI / 2]) {
      const dx = w * cos(angle),
        dz = w * sin(angle);
      m.quad([x - dx, y - 0.3, z - dz], [x + dx, y - 0.3, z + dz], [x + dx, y + h, z + dz], [x - dx, y + h, z - dz], color, tile);
    }
  }
  // A granite boulder: a ring of faces closed by a ragged cap.
  function boulder(x, y, z, size) {
    const m = block(x, z),
      sides = 6 + floor(r() * 3),
      tall = size * (0.5 + r() * 0.5),
      spin = r() * TAU,
      reach = Array.from({ length: sides }, () => size * (0.7 + r() * 0.5)),
      point = (k, h, f) => {
        const a = spin + (k * TAU) / sides;
        return [x + reach[k % sides] * f * cos(a), y + h, z + reach[k % sides] * f * sin(a)];
      },
      top = [x + (r() - 0.5) * size * 0.4, y + tall, z + (r() - 0.5) * size * 0.4];
    for (let i = 0; i < sides; i++) {
      const a = point(i, tall * 0.6, 0.8),
        b = point(i + 1, tall * 0.6, 0.8);
      m.quad(point(i, -0.4, 1), point(i + 1, -0.4, 1), b, a, pal.granite[i % 2 ? 1 : 3], 254, 0.5, 0.5);
      m.tri(a, b, top, pal.granite[i % 3 ? 0 : 2], 254, [0, 0.5, 0.5, 0.5, 0.25, 0]);
    }
  }
  for (const obj of road.obstacles) {
    const { x, y, z } = obj;
    if (obj.kind === 'tree') {
      pine(x, y, z, 9 + r() * 6, true);
      continue;
    }
    const m = block(x, z);
    for (let i = 0; i < 7; i++) {
      const point = (k, h, w) => [x + w * cos((k * TAU) / 7), y + h, z + w * sin((k * TAU) / 7)];
      const a = point(i, 0.77, 0.62),
        b = point(i + 1, 0.77, 0.62);
      m.quad(point(i, -0.18, 0.97), point(i + 1, -0.18, 0.97), b, a, i % 2 ? 0x67636a : 0x797771);
      m.tri(a, b, [x + 0.2, y + 1.22, z - 0.1], i % 3 ? 0xafada0 : 0x928e87);
    }
  }
  // Meadows and farmhouses break up the forest. Keep buildings outside
  // the driveable strip, including the other side of a switchback.
  const farms = [];
  const meadow = (s) => sin(s * 0.014) + sin(s * 0.041) > 0.55;
  for (let i = 14; i < road.points.length - 80; i += 25) {
    const p = road.at(i);
    if (!reg.farms) break;
    if ((i > 14 && !meadow(p.s)) || p.s - (farms.at(-1)?.s ?? -500) < 330 || p.bridge || p.jump || p.mountain) continue;
    const side = r() < 0.5 ? -1 : 1;
    const [x, y, z] = offset(p, side * (25 + r() * 7));
    if (road.nearest(x, z).d < 24 || road.features.some((f) => f.kind === 'bridge' && abs(f.s - p.s) < 90))
      continue;
    farms.push({ x, z, s: p.s, side });
    barn(x, z, 11 + r() * 3, 6 + r() * 2, 11, y - 2.4);
  }
  const inFarm = (x, z) => farms.some((f) => abs(f.x - x) < 12 && abs(f.z - z) < 12);
  const grid = new Map(),
    cell = 10,
    id = (i, j) => i * 65536 + j;
  for (let n = 0; n < road.points.length; n += 4) {
    const p = road.at(n),
      a = Math.round(p.x / cell),
      b = Math.round(p.z / cell);
    for (let i = a - 22; i <= a + 22; i++)
      for (let j = b - 22; j <= b + 22; j++) {
        const x = i * cell,
          z = j * cell,
          d2 = (x - p.x) ** 2 + (z - p.z) ** 2,
          k = id(i, j);
        if (d2 > 220 * 220) continue;
        let v = grid.get(k);
        if (!v) {
          v = { x, z, d2: Infinity };
          grid.set(k, v);
        }
        if (d2 < v.d2) {
          v.d2 = d2;
          v.p = p;
        }
      }
  }
  const bridge = road.features.find((f) => f.kind === 'bridge'),
    mid = road.at(bridge.s / step);
  flora.survey({ grid, id, cell, farms, bridge });
  for (const v of grid.values()) {
    const { p, x, z } = v,
      d = Math.sqrt(v.d2);
    const river = Math.abs(p.s - bridge.s) < 32;
    const hills = (8 + 6 * sin(x * 0.047) + 4 * cos(z * 0.056) + r() * 3) * (reg.relief ?? 1);
    let y = p.y - 3.1 + clamp((d - 19) / 43, 0, 1) * hills - (river ? 4 : 0);
    if (p.cliffH) {
      // The mountain rises behind the rock wall and falls away past the rail.
      const across = ((x - p.x) * p.rx + (z - p.z) * p.rz) * p.cliff;
      // The ground mesh is coarse, so it only starts to climb well behind the
      // wall, where no cell can reach back over the road. Next to another arm
      // of the road it climbs or falls no further than that arm's level.
      const room = roomOn(p, across > 0 ? p.cliff : -p.cliff),
        limit = room < 1e3 ? 0.3 * room : Infinity;
      y += p.cliffH * (across > 0 ? min(clamp((across - 12) * 2.2, 0, 34), limit + 2) : -min(clamp((-across - 5) / 22, 0, 1) * 15, limit));
    }
    v.pos = [x, y, z];
    const line = treeline(p);
    if (d > line + 5 && d < 171 && !river && !inFarm(x, z) && r() < (meadow(p.s) ? 0.1 : reg.forest)) {
      pine(x, y - 1.6, z, 11 + r() * 14);
      if (d < 48 && r() < 0.65) pine(x + 3, y - 1, z + 4, 10 + r() * 11);
    }
    if (reg.boulders && d > line + 7 && d < 150 && !river && !inFarm(x, z) && r() < reg.boulders) {
      boulder(x, y - 0.4, z, 1.6 + r() * 2.6);
      for (let j = floor(r() * 3); j > 0; j--) boulder(x + (r() - 0.5) * 6, y - 0.5, z + (r() - 0.5) * 6, 0.8 + r() * 1.4);
    }
  }
  for (const [k, v] of grid) {
    const right = grid.get(k + 65536),
      far = grid.get(k + 1),
      other = grid.get(k + 65537);
    if (!right || !far || !other) continue;
    flora.ground(v, right, other, far);
    // Dense scrub near the road, thinning out into the fog.
    if (!reg.maquis || v.d2 < (treeline(v.p) + 2) ** 2 || v.d2 > 150 * 150 || abs(v.p.s - bridge.s) < 32 || inFarm(v.x, v.z)) continue;
    for (let n = 0; n < 2; n++) {
      if (r() > reg.maquis * (v.d2 < 60 * 60 ? 0.9 : 0.3)) continue;
      // Bilinear position inside the cell.
      const u = r(),
        t = r(),
        lerp = (a, b, f) => a.map((c, i) => c + (b[i] - c) * f),
        pos = lerp(lerp(v.pos, right.pos, u), lerp(far.pos, other.pos, u), t);
      shrub(pos[0], pos[1], pos[2], 1.1 + r() * 2.2);
    }
  }
  for (let i = 0; i < road.points.length; i += 3) {
    const p = road.at(i);
    if (
      p.bridge ||
      road.features.some((f) => f.kind === 'jump' && p.s > f.s + 7 && p.s < f.s + 40) ||
      p.s < 38 ||
      p.s > road.length - 32
    )
      continue;
    for (const side of [-1, 1]) {
      if (farms.some((f) => f.side === side && abs(p.s - f.s) < 42)) continue;
      if (r() < (meadow(p.s) ? 0.06 : reg.roadside) && !(p.mountain > 0.02)) {
        const [x, y, z] = offset(p, side * (treeline(p, side) - 0.02));
        pine(x, y - 0.15, z, 7 + r() * 11);
        post(p, side * (treeline(p, side) - 0.02), 0.32);
      }
      if (reg.maquis)
        for (const d of [-1.2, 0.6])
          if (r() < reg.maquis * 0.8) {
            const [x, y, z] = offset(p, side * (treeline(p, side) + d + r()), 0, (r() - 0.5) * 4);
            const n = road.nearest(x, z);
            if (n.d > treeline(n) - 2.2) shrub(x, y - 0.1, z, 0.9 + r() * 1.5);
          }
    }
  }
  // Dry-stone parapets stand at the recovery limit, so leaving the road
  // where there is a wall ends as it would against the wall.
  if (reg.parapet || reg.guardrail)
    for (let i = 0; i < road.points.length - 1; i++) {
      const p = road.at(i),
        b = road.at(i + 1);
      if (p.bridge || b.bridge || p.s < 70 || p.s > road.length - 70) continue;
      if (road.features.some((f) => (f.kind === 'jump' && p.s > f.s - 20 && p.s < f.s + 45) || (f.kind === 'bridge' && abs(p.s - f.s) < 40)))
        continue;
      for (const side of [-1, 1]) {
        // A guardrail runs nearly the whole pass, a parapet comes and goes.
        // On a mountainside the rail is unbroken and stands by the gutter.
        if (!(p.mountain > 0.1) && sin(p.s * 0.019 + side * 1.9) + 0.6 * sin(p.s * 0.057 + side) < (reg.guardrail ? -0.85 : 0.25)) continue;
        if (farms.some((f) => f.side === side && abs(p.s - f.s) < 42)) continue;
        const inset = (q) => max(treeline(q, side) - 2.1, min(roadEdge(q) + 1, treeline(q, side)) * (q.mountain > 0 ? 1 : 0)),
          near = inset(p) * side,
          far = (abs(near) + 0.55) * side,
          nearB = inset(b) * side,
          farB = (abs(nearB) + 0.55) * side,
          a = offset(p, near, -0.3),
          c = offset(b, nearB, -0.3);
        // Skip the inside of a tight bend, where the wall would fold over itself,
        // and anywhere the wall would stand near another arm of the road.
        if (Math.hypot(c[0] - a[0], c[2] - a[2]) < step * 0.75) continue;
        const behind = road.nearest(...offset(p, near - side * 0.4).filter((_, k) => k !== 1));
        if (behind.d < treeline(behind) - 2.6) continue;
        // Room behind the wall before another arm of the road or the centre
        // of the bend. The rock tapers to nothing as that runs out, and the
        // slope above it never reaches further.
        const spare = (q) => clamp(roomOn(q, side) - inset(q) - 1.5, 0, 6.5),
          top = (q) => (q.cliff === side ? q.cliffH : 0) * clamp(spare(q) / 5, 0, 1) * (6.5 + 1.6 * sin(q.s * 0.11) + 0.9 * sin(q.s * 0.37)),
          rock = top(p),
          rockB = top(b);
        if (max(rock, rockB) > 0.3) {
          // Rock face above a concrete retaining wall, then the slope above.
          wall(i, side, abs(near), 3);
          const m = block(p.x, p.z),
            back = side * 0.12,
            lean = (q, t) => side * (0.12 + 0.1 * t),
            out = spare(p),
            outB = spare(b);
          m.quad(a, c, offset(b, nearB, min(1.1, rockB)), offset(p, near, min(1.1, rock)), 0xb1b0aa);
          m.quad(offset(p, near + back, min(0.9, rock)), offset(b, nearB + back, min(0.9, rockB)), offset(b, nearB + lean(b, rockB), rockB), offset(p, near + lean(p, rock), rock), i % 2 ? 0xffffff : 0xe9e4dc, 254, p.len / 3, max(rock, rockB) / 3, p.s / 3);
          m.quad(offset(p, near + lean(p, rock), rock), offset(b, nearB + lean(b, rockB), rockB), offset(b, nearB + side * (0.8 + outB), rockB * (1 + outB / 6.2)), offset(p, near + side * (0.8 + out), rock * (1 + out / 6.2)), pal.slope, 2, 1.4, 2, 0, -p.s / 5);
          continue;
        }
        if (reg.guardrail) {
          // Corrugated steel beam on posts every four metres.
          wall(i, side, abs(near), 0.3);
          const m = block(p.x, p.z);
          for (const [lo, hi, col] of [
            [0.4, 0.52, 0xb4bac0],
            [0.52, 0.62, 0x8d949c],
            [0.62, 0.76, 0xdde2e6],
          ])
            m.quad(offset(p, near, lo), offset(b, nearB, lo), offset(b, nearB, hi), offset(p, near, hi), col);
          if (i % 2 === 0) pole(m, p, near + side * 0.1, 0.72, 0x7b8188, 0.12, false);
          continue;
        }
        wall(i, side, abs(near), 0.55);
        const h = 0.85 + 0.08 * sin(p.s * 0.7),
          hb = 0.85 + 0.08 * sin(b.s * 0.7),
          m = block(p.x, p.z),
          u = p.len / 3;
        m.quad(a, c, offset(b, nearB, hb), offset(p, near, h), 0xffffff, 254, u, 0.4, p.s / 3);
        m.quad(offset(p, near, h), offset(b, nearB, hb), offset(b, farB, hb), offset(p, far, h), 0xe6ddd2, 254, u, 0.1, p.s / 3);
        m.quad(offset(p, far, h), offset(b, farB, hb), offset(b, farB, -0.6), offset(p, far, -0.6), 0xb9b0a6, 254, u, 0.4, p.s / 3);
      }
    }
  for (let i = -6; i < 6; i++) {
    const [x, , z] = offset(mid, i * 13);
    const a = offset(mid, i * 13, -3.3, -20),
      b = offset(mid, i * 13 + 13, -3.3, -20);
    const c = offset(mid, i * 13 + 13, -3.3, 20),
      d = offset(mid, i * 13, -3.3, 20);
    block(x, z).quad(a, b, c, d, pal.water);
  }
  for (const side of [-1, 1]) {
    const end = road.at((bridge.s + side * 24) / step),
      m = block(end.x, end.z);
    m.quad(
      offset(end, -14, -8),
      offset(end, 14, -8),
      offset(end, 14, -0.11),
      offset(end, -14, -0.11),
      0x6b604b,
    );
    for (const w of [-1, 1].map((k) => k * (end.width + 0.42))) {
      pole(m, end, w, 1.8, 0xf8da27, 0.3);
      panel(m, end, w, 0.72, 0.44, 0.8, 0, 0, 0x13182d);
    }
  }
  flora.dress();
}

// One streamed mesh per frame for the gravel thrown up by the rear wheels.
// Chips follow ballistic paths. A stippled cloud expands and thins behind them.
function gravelSpray(render) {
  const r = randomStream(414),
    particles = [],
    mesh = new Mesh(),
    buffer = render.upload(mesh);
  let emitted = 0,
    vented = 0;
  function clear() {
    particles.length = 0;
    emitted = vented = 0;
  }
  // A puff rising from the car at `along` metres ahead of its middle.
  function puff(c, along, color, size) {
    const a = cos(c.yaw),
      b = sin(c.yaw),
      across = (r() - 0.5) * 0.9;
    particles.push({
      x: c.x + across * a + along * b,
      y: c.y + 0.75,
      z: c.z + along * a - across * b,
      dx: c.speed * sin(c.course) * 0.35 + (r() - 0.5) * 0.8,
      dy: 1.1 + r() * 1.2,
      dz: c.speed * cos(c.course) * 0.35 + (r() - 0.5) * 0.8,
      dust: true,
      age: 0,
      life: 0.45 + r() * 0.3,
      size,
      color,
    });
  }
  function tick(c, dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age > p.life) {
        particles.splice(i, 1);
        continue;
      }
      p.x += dt * p.dx;
      p.y += dt * p.dy;
      p.z += dt * p.dz;
      if (!p.dust) p.dy -= 9.81 * dt;
    }
    // Steam from a leaking radiator for as long as there is coolant to lose,
    // more of it once the engine boils, and oil smoke from a damaged engine.
    const parts = c.parts,
      bay = chassis.midEngine ? -1.5 : 1.5;
    if (parts) {
      const steam = c.coolant > 0 ? 5 * parts.radiator + (c.temp > tempHot ? 4 : 0) : 0,
        smoke = 5 * max(0, parts.engine - 0.3);
      vented += dt * (steam + smoke);
      while (vented >= 1) {
        vented--;
        if (r() * (steam + smoke) < steam) puff(c, 1.7, r() > 0.5 ? 0xf2f5f7 : 0xd3dade, 0.05 + r() * 0.06);
        else puff(c, bay, r() > 0.5 ? 0x33363c : 0x54585f, 0.05 + r() * 0.07);
      }
    }
    const speed = abs(c.speed);
    if (c.airborne || speed < 3 || c.near.p.bridge) return;
    const tint = (road.region ?? regions[0]).pal.spray,
      amount = (road.region ?? regions[0]).pal.dust;
    emitted += dt * (speed * 2.7 + c.slide * 52) * amount;
    while (emitted >= 1) {
      emitted--;
      const w = c.wheels[2 + floor(r() * 2)];
      const a = cos(c.yaw),
        b = sin(c.yaw),
        grass = w.grass > 0.5;
      const dust = !grass && r() < 0.57;
      const sideways = w.side * (r() * 3.8 + 1.3),
        back = c.speed * 0.66 - Math.sign(c.speed) * (1 + r() * 3);
      particles.push({
        x: c.x + w.x * a + w.z * b,
        y: c.y + 0.07 + c.groundPitch * w.z + c.groundRoll * w.x,
        z: c.z + w.z * a - w.x * b,
        dx: sideways * a + back * b,
        dy: dust ? 1.2 + r() * 1.7 : 1.9 + r() * 2.6,
        dz: back * a - sideways * b,
        dust,
        age: 0,
        life: dust ? 0.49 : 0.32,
        size: dust ? 0.12 + r() * 0.2 : 0.018 + r() * 0.022,
        color: grass ? tint[0] : dust ? (r() > 0.5 ? tint[1] : tint[2]) : r() > 0.5 ? tint[3] : tint[4],
      });
    }
  }
  function draw(yaw) {
    if (!particles.length) return;
    mesh.data.length = 0;
    for (const p of particles) {
      const size = p.size + (p.dust ? p.age * 1.3 : 0);
      const x = cos(yaw) * size,
        z = -sin(yaw) * size;
      const v = (a, b) => [p.x + x * a, p.y + b * size, p.z + z * a];
      if (p.dust)
        mesh.quad(v(-1, -1), v(1, -1), v(1, 1), v(-1, 1), p.color, 55 + floor((p.age / p.life) * 4));
      else mesh.tri(v(-1, -1), v(1, 0), v(-0.35, 1), p.color);
    }
    render.stream(buffer, mesh);
    render.draw(buffer);
  }
  return { clear, tick, draw };
}

// Rain and snow fall through a box that wraps around the camera, so the
// drops stay put in the world while the car drives through them.
function precipitation(render) {
  const r = randomStream(77),
    mesh = new Mesh(),
    buffer = render.upload(mesh),
    drops = Array.from({ length: 170 }, () => [r() * 36, r() * 13, r() * 36, r()]);
  const fold = (v, centre, span) => centre + ((((v - centre) % span) + span * 1.5) % span) - span / 2;
  return (eye, yaw, kind) => {
    const time = performance.now() / 1000,
      snow = kind === 'snow',
      w = snow ? 0.045 : 0.014,
      h = snow ? 0.045 : 0.5;
    const ax = cos(yaw) * w,
      az = -sin(yaw) * w;
    mesh.data.length = 0;
    for (const [dx, dy, dz, k] of drops) {
      const sway = snow ? sin(time * 1.4 + k * 40) * 0.5 : 0;
      const x = fold(dx + sway, eye[0], 36),
        z = fold(dz, eye[2], 36),
        y = eye[1] - 4 + ((((dy - time * (snow ? 2.1 + k : 21 + k * 5)) % 13) + 13) % 13);
      mesh.quad(
        [x - ax, y, z - az],
        [x + ax, y, z + az],
        [x + ax, y + h, z + az],
        [x - ax, y + h, z - az],
        snow ? 0xffffff : 0xc4d6ea,
      );
    }
    render.stream(buffer, mesh);
    render.emit(0.45);
    render.draw(buffer);
    render.emit(0);
  };
}
