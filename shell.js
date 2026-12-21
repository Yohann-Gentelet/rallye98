'use strict';
// Shared builder for cars lofted from a table of cross-sections, with the
// livery projected: side tiles map (z, y), top tiles map (x, z), and the nose
// and tail caps map (x, y). Each car takes ten atlas tiles from `first`:
// four side, two top, front, rear, rear lit and wheel.
const shellTiles = (first) => ({
  side: first,
  top: first + 4,
  front: first + 6,
  rear: first + 7,
  lit: first + 8,
  wheel: first + 9,
});
function paintKit(tile, ids) {
  // Lettering on the driver's left is mirrored in the tile so it reads on the car.
  function word(g, str, x, y, w, h, col, flip = false) {
    if (!flip) return label(g, str, x, y, w, h, col, true);
    g.save();
    g.translate(x + w, 0);
    g.scale(-1, 1);
    label(g, str, 0, y, w, h, col, true);
    g.restore();
  }
  function turned(g, str, cx, cy, w, h, col) {
    g.save();
    g.translate(cx, cy);
    g.rotate(PI);
    label(g, str, -w / 2, h / 2, w, h, col, true);
    g.restore();
  }
  function wash(g, stops, across = false) {
    const grad = g.createLinearGradient(0, 0, across ? 256 : 0, across ? 0 : 256);
    stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
    rect(g, grad, 0, 0, 256, 256);
  }
  return {
    word,
    turned,
    wash,
    // paint({ g, left, front, X, Y, P, T, glass })
    sides(paint) {
      for (const left of [true, false])
        for (const front of [false, true])
          tile(ids.side + (left ? 0 : 2) + (front ? 1 : 0), 256, (g) => {
            const z0 = front ? 0 : -2.2,
              sx = 256 / 2.2,
              sy = 256 / 1.4;
            const X = (z) => (z - z0) * sx,
              Y = (y) => (1.5 - y) * sy;
            const P = (col, ...zy) => poly(g, col, ...zy.map((v, i) => (i % 2 ? Y(v) : X(v))));
            const T = (str, z, y, len, h, col) => word(g, str, X(z), Y(y), len * sx, h * sy, col, left);
            // Dark glass inside a black frame, with a reflection and a cage tube.
            const glass = (...pane) => {
              P('#10121c', ...pane);
              g.save();
              g.beginPath();
              pane.forEach((v, i) => i % 2 || g.lineTo(X(v) + (v < -0.5 ? 2 : -1), Y(pane[i + 1]) + (pane[i + 1] > 1.1 ? 2 : -2)));
              g.clip();
              rect(g, '#0b1322', 0, 0, 256, 256);
              const z = (pane[0] + pane[4]) / 2;
              P('#1b2a45', z - 0.35, 0.9, z - 0.1, 0.9, z + 0.3, 1.45, z + 0.05, 1.45);
              P('#5b6477', z + 0.28, 0.9, z + 0.33, 0.9, z + 0.02, 1.4, z - 0.03, 1.4);
              g.restore();
            };
            paint({ g, left, front, X, Y, P, T, glass, sx, sy });
          });
    },
    // paint({ g, front, X, Y, P }) with X across the car and Y along it.
    tops(paint) {
      for (const front of [false, true])
        tile(ids.top + (front ? 1 : 0), 256, (g) => {
          const z0 = front ? 0 : -2.2,
            sx = 256 / 1.84,
            sz = 256 / 2.2;
          const X = (x) => (x + 0.92) * sx,
            Y = (z) => (z0 + 2.2 - z) * sz;
          const P = (col, ...xz) => poly(g, col, ...xz.map((v, i) => (i % 2 ? Y(v) : X(v))));
          // A screen: black surround, glass, reflection and two cage tubes.
          const screen = (w0, z0s, w1, z1s) => {
            P('#10121c', -w0 - 0.03, z0s + 0.03, w0 + 0.03, z0s + 0.03, w1 + 0.03, z1s - 0.03, -w1 - 0.03, z1s - 0.03);
            P('#0b1322', -w0, z0s, w0, z0s, w1, z1s, -w1, z1s);
            P('#1b2a45', -0.45, mix(z0s, z1s, 0.4), -0.15, mix(z0s, z1s, 0.4), 0.15, z1s, -0.2, z1s);
            P('#5b6477', -0.03, z0s, 0.03, z0s, 0.36, z1s, 0.3, z1s);
            P('#5b6477', 0.03, z0s, -0.03, z0s, -0.36, z1s, -0.3, z1s);
          };
          paint({ g, front, X, Y, P, screen, sx, sz });
        });
    },
    face(id, top, span, paint) {
      tile(id, 256, (g) => {
        const X = (x) => ((x + 0.92) / 1.84) * 256,
          Y = (y) => ((top - y) / span) * 256;
        paint({ g, X, Y, P: (col, ...xy) => poly(g, col, ...xy.map((v, i) => (i % 2 ? Y(v) : X(v)))) });
      });
    },
    wheel(rim, spokeA, spokeB, count, width) {
      tile(ids.wheel, 128, (g) => {
        const disc = (r, c) => {
          g.fillStyle = c;
          g.beginPath();
          g.arc(64, 64, r, 0, TAU);
          g.fill();
        };
        disc(66, '#151721');
        disc(59, '#262732');
        disc(50, '#13141e');
        disc(46, rim);
        disc(41, '#15151b');
        for (let k = 0; k < count; k++) {
          g.save();
          g.translate(64, 64);
          g.rotate((k * TAU) / count);
          poly(g, k % 2 ? spokeA : spokeB, -width, -44, width, -44, width + 2, -9, -width - 2, -9);
          g.restore();
        }
        disc(15, spokeA);
        disc(6, '#2e2d35');
      });
    },
  };
}
// table rows: z, half-width, floor edge, shoulder y, belt x and y,
// roof-rail x and y, centreline y, centreline z offset.
// A sculpted profile can supply its own ring, projection boundary and end
// caps. All three use the same section samples, including the wheel cutouts.
function shell({ kit, table, axle, tiles, flare, lip = 0.042, flaps = 0x15182a, rearCap = [1.05, 0.9], frontCap = [0.8, 0.7], profile }) {
  const m = new Mesh(),
    lamp = new Mesh(),
    black = 0x10111a,
    white = 0xffffff,
    arch = profile?.arch ?? 0.4,
    hub = 0.326;
  function section(z) {
    let i = 1;
    while (i < table.length - 1 && table[i][0] < z) i++;
    const a = table[i - 1],
      b = table[i],
      t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
    const v = a.map((value, k) => mix(value, b[k], t));
    return { hw: v[1], low: v[2], ym: v[3], xb: v[4], yb: v[5], xe: v[6], ye: v[7], yc: v[8], cz: v[9], v };
  }
  const dim = (c, k) => (floor((c >> 16) * k) << 16) | (floor(((c >> 8) & 255) * k) << 8) | floor((c & 255) * k);
  const columns = [0, ...table.map((row) => row[0])];
  for (const a of [-1, 1]) for (let k = 0; k <= 8; k++) columns.push(a * axle - arch * cos((k * PI) / 8));
  columns.sort((a, b) => a - b);
  const zs = columns.filter((z, i) => !i || z - columns[i - 1] > 1e-4);
  const unit = (v) => clamp(v, 0.004, 0.996);
  const archHeight = (z, zc) => hub + Math.sqrt(max(0, arch * arch - (z - zc) ** 2));
  function patch(mesh, a, b, c, d, tint, tile, uv) {
    mesh.tri(a, b, c, tint, tile, [...uv(a), ...uv(b), ...uv(c)]);
    mesh.tri(a, c, d, tint, tile, [...uv(a), ...uv(c), ...uv(d)]);
  }
  for (let i = 1; i < zs.length; i++) {
    const za = zs[i - 1],
      zb = zs[i],
      mid = (za + zb) / 2,
      half = mid >= 0 ? 1 : 0,
      z0 = half ? 0 : -2.2;
    const wheel = [-axle, axle].find((zc) => abs(mid - zc) < arch);
    const sideUV = (p) => [unit((p[2] - z0) / 2.2), unit((1.5 - p[1]) / 1.4)],
      topUV = (p) => [unit((p[0] + 0.92) / 1.84), unit((z0 + 2.2 - p[2]) / 2.2)];
    for (const s of [-1, 1]) {
      const ring = (z) => {
        const c = section(z);
        const low = wheel === undefined ? c.low : archHeight(z, wheel);
        if (profile) return profile.ring(c, low, s);
        return [
          [s * c.hw, low, z],
          [s * c.hw, c.ym, z],
          [s * c.xb, c.yb, z],
          [s * c.xe, c.ye, z],
          [0, c.yc, z + c.cz],
        ];
      };
      const a = ring(za),
        b = ring(zb),
        tile = tiles.side + (s < 0 ? 0 : 2) + half;
      // The sunlit left flank is brighter, as on the other cars.
      const tints = s < 0 ? [0xd9dbe4, white, 0xf2f4fa] : [0xaeb4c6, 0xcfd5e4, 0xc4cbdc];
      if (profile) {
        for (let k = 0; k < a.length - 1; k++) {
          const flat = k >= profile.topFrom(mid);
          // Outward normal of the panel, lit from above and from the left.
          const u = [0, 1, 2].map((i) => b[k][i] - a[k][i]),
            w = [0, 1, 2].map((i) => (a[k + 1][i] + b[k + 1][i] - a[k][i] - b[k][i]) / 2);
          let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
          const len = hypot(...n) || 1,
            out = n[0] * s + n[1] * 0.5 < 0 ? -1 : 1;
          n = n.map((x) => (x * out) / len);
          const lit = clamp(0.28 - 0.21 * n[0] + 0.69 * n[1] + 0.08 * n[2], 0, 1),
            grey = floor(255 * mix(0.56, 1, lit));
          if (kit?.carbon(mid, k)) {
            m.quad(a[k], b[k], b[k + 1], a[k + 1], dim(0x424957, grey / 255));
            continue;
          }
          patch(m, a[k], b[k], b[k + 1], a[k + 1], (grey << 16) | (grey << 8) | min(255, grey + 6), flat ? tiles.top + half : tile, flat ? topUV : sideUV);
        }
        continue;
      }
      for (let k = 0; k < 3; k++) patch(m, a[k], b[k], b[k + 1], a[k + 1], tints[k], tile, sideUV);
      patch(m, a[3], b[3], b[4], a[4], s < 0 ? white : 0xe6eaf4, tiles.top + half, topUV);
    }
  }
  // Nose and tail close on the centreline with a slight prow.
  function cap(mesh, z, tile, [top, span]) {
    const c = section(z),
      uv = (p) => [unit((p[0] + 0.92) / 1.84), unit((top - p[1]) / span)];
    if (profile) return profile.cap(c, mesh, tile, uv, patch);
    const rows = [
      [c.hw, c.low],
      [c.hw, c.ym],
      [c.xb, c.yb],
      [c.xe, c.ye],
    ];
    for (const s of [-1, 1]) {
      for (let k = 1; k < rows.length; k++) {
        const [w0, y0] = rows[k - 1],
          [w1, y1] = rows[k];
        patch(mesh, [s * w0, y0, z], [0, y0, z + c.cz], [0, y1, z + c.cz], [s * w1, y1, z], white, tile, uv);
      }
      const [w, y] = rows.at(-1);
      mesh.tri([s * w, y, z], [0, y, z + c.cz], [0, c.yc, z + c.cz], white, tile, [
        ...uv([s * w, y]),
        ...uv([0, y]),
        ...uv([0, c.yc]),
      ]);
    }
  }
  const nose = table.at(-1)[0],
    tail = table[0][0];
  cap(m, nose, tiles.front, frontCap);
  cap(m, tail, tiles.rear, rearCap);
  // Identical vertices let the lit lenses replace the unlit face under LEQUAL.
  cap(lamp, tail, tiles.lit, rearCap);
  // Narrow cars tuck the floor inside their sills and bumper corners.
  const floorWidth = profile?.floorWidth ?? 0.82;
  m.quad([-floorWidth, 0.2, tail + 0.15], [floorWidth, 0.2, tail + 0.15], [floorWidth, 0.2, nose - 0.15], [-floorWidth, 0.2, nose - 0.15], black);
  for (const s of [-1, 1])
    for (const a of [-1, 1]) {
      const zc = a * axle;
      if (profile) {
        // A flush wheel opening. Join the well directly to each cut edge so
        // the arch follows the wing even at intermediate body sections.
        const arc = zs.filter((z) => abs(z - zc) <= arch + 1e-5);
        const foot = (c) => profile.ring(c, c.low, s)[0];
        const edge = [
          foot(section(arc[0])),
          ...arc.map((z) => profile.ring(section(z), archHeight(z, zc), s)[0]),
          foot(section(arc.at(-1))),
        ];
        kit?.flare(m, edge, s, zc, hub, dim);
        const inside = ([, y, z]) => [s * 0.6, y, z];
        for (let i = 1; i < edge.length; i++) {
          const p = edge[i - 1], q = edge[i];
          m.quad(p, q, inside(q), inside(p), black);
          m.tri([s * 0.6, hub, zc], inside(p), inside(q), black);
        }
        continue;
      }
      const rim = (k, radius, x) => {
        const t = (k * PI) / 8,
          z = zc - radius * cos(t);
        return [s * (x ?? section(z).hw + 0.006), hub + radius * sin(t), z];
      };
      const edge = section(zc).hw + lip;
      for (let k = 0; k < 8; k++) {
        // Flared lip, then a dark well so the tyre can steer inside it.
        const shade = dim(flare, [0.62, 0.74, 0.88, 1, 1, 0.88, 0.74, 0.62][k] * (s < 0 ? 1 : 0.86));
        m.quad(rim(k, 0.385, edge), rim(k + 1, 0.385, edge), rim(k + 1, 0.475), rim(k, 0.475), shade);
        m.quad(rim(k, 0.385, edge), rim(k + 1, 0.385, edge), rim(k + 1, 0.385, 0.6), rim(k, 0.385, 0.6), black);
        m.tri([s * 0.6, 0.22, zc], rim(k, 0.385, 0.6), rim(k + 1, 0.385, 0.6), black);
      }
      // Road cars pass `flaps: null` and carry no mudflaps.
      if (flaps !== null) m.box(s * 0.8, 0.215, zc - 0.445, 0.25, 0.27, 0.03, flaps);
    }
  function exhaust(x, y, z0, z1, metal, radius = 0.07) {
    const inner = radius - (metal ? 0.013 : 0.002);
    const pipe = (j, r, z) => [x + r * cos((j * TAU) / 10), y + r * sin((j * TAU) / 10), z];
    for (let i = 0; i < 10; i++) {
      m.quad(pipe(i, radius, z0), pipe(i + 1, radius, z0), pipe(i + 1, radius, z1), pipe(i, radius, z1), i < 5 ? (metal ?? 0x8c8f99) : 0x4b4d58);
      if (metal) m.quad(pipe(i, radius, z1), pipe(i + 1, radius, z1), pipe(i + 1, inner, z1), pipe(i, inner, z1), metal);
      m.tri(pipe(0, 0, z1 - 0.001), pipe(i, inner, z1 - 0.001), pipe(i + 1, inner, z1 - 0.001), black);
    }
  }
  // Join successive four-point sections, keeping a different shade on
  // the top, edge and underside of each moulding.
  function loft(rings, colors) {
    for (let i = 1; i < rings.length; i++)
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4,
          a = rings[i - 1],
          b = rings[i];
        m.quad(a[j], a[k], b[k], b[j], colors[j]);
      }
  }
  return { m, lamp, section, exhaust, dim, loft };
}

// Shared by the front cap and the side returns on the Skyline splitter.
function coupeLip([x, , z], y) {
  return [x * 1.012, y, z + 0.029];
}

// Smooth coupes have two extra x/y pairs on each section. These trace the
// fenders on the bonnet and deck, and the bowed glass between the screens.
// Bumper offsets run from sill to upper shoulder, with lift at the rear.
function coupeProfile({ arch, glass, nose, tail, lift, chin = true }) {
  return {
    arch,
    topFrom: (z) => (z > glass[0] && z < glass[1] ? 7 : 4),
    ring(c, low, s) {
      const { hw, xb, yb, xe, ye, yc, cz, v } = c,
        z = v[0],
        shoulder = max(c.ym, low + 0.012),
        tuck = clamp((0.38 - low) * 0.23, 0, 0.045),
        // The corners turn back from the centre of each bumper.
        point = (x, y) => [s * x, y, z + cz * (1 - (x / xb) ** 3)];
      return [
        [s * (hw - tuck), low, z],
        [s * (hw - tuck * 0.42), mix(low, shoulder, 0.28), z],
        [s * hw, shoulder, z],
        [s * mix(hw, xb, 0.32), mix(shoulder, yb, 0.63), z],
        point(xb, yb),
        point(v[10], v[11]),
        point(v[12], v[13]),
        point(xe, ye),
        point(xe * 0.72, mix(ye, yc, 0.75)),
        point(0, yc),
      ];
    },
    // Turn the flank around the bumper to meet each point on the bonnet
    // or deck. The tail lamps sit back from the bulge of the bumper.
    cap(c, mesh, tile, uv, patch) {
      const front = c.v[0] > 0,
        offsets = front ? nose : tail;
      for (const s of [-1, 1]) {
        const ring = this.ring(c, c.low, s);
        let edge = ring.slice(0, 5);
        for (const top of ring.slice(5)) {
          const t = abs(top[0]) / c.xb,
            sweep = 1 - t ** 3;
          const next = ring.slice(0, 4).map(([x, y, z], i) => [
            x * t,
            y + sweep * (front ? 0 : lift[i]),
            z + sweep * offsets[i],
          ]);
          next.push(top);
          for (let k = 1; k < next.length; k++) patch(mesh, edge[k - 1], edge[k], next[k], next[k - 1], 0xffffff, tile, uv);
          if (front && chin) {
            // The dark chin projects just beyond the bottom of the bumper.
            const a = edge[0],
              b = next[0];
            mesh.quad(a, b, coupeLip(b, 0.138), coupeLip(a, 0.138), 0x393941);
            mesh.quad(coupeLip(a, 0.138), coupeLip(b, 0.138), coupeLip(b, 0.098), coupeLip(a, 0.098), 0x171820);
          }
          edge = next;
        }
      }
    },
  };
}

// Paint the curves of a coupe directly in metres on any projected tile.
function coupeSurface({ g, X, Y }) {
  g.translate(X(0), Y(0));
  g.scale(X(1) - X(0), Y(1) - Y(0));
  g.lineJoin = g.lineCap = 'round';
  function path(d, fill, stroke, width = 0.01) {
    const p = new Path2D(d);
    if (fill) {
      g.fillStyle = fill;
      g.fill(p);
    }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.stroke(p);
    }
  }
  function oval(x, y, w, h, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, TAU);
    g.fill();
  }
  function gradient(y0, y1, ...colors) {
    const grad = g.createLinearGradient(0, y0, 0, y1);
    colors.forEach((col, i) => grad.addColorStop(i / (colors.length - 1), col));
    return grad;
  }
  function pair(draw) {
    for (const s of [-1, 1]) {
      g.save();
      g.scale(s, 1);
      draw();
      g.restore();
    }
  }
  function corners() {
    const shadow = g.createLinearGradient(-0.81, 0, 0.81, 0);
    for (const [x, a] of [
      [0, 0.36],
      [0.05, 0.17],
      [0.17, 0],
      [0.83, 0],
      [0.95, 0.19],
      [1, 0.44],
    ])
      shadow.addColorStop(x, 'rgba(12,13,22,' + a + ')');
    g.fillStyle = shadow;
    g.fillRect(-0.82, 0.12, 1.64, 0.8);
  }
  return { path, oval, gradient, pair, corners };
}
