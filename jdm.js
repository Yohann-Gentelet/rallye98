'use strict';
// Each road car supplies its own sections, trim and paint. The neutral
// base takes the selected factory colour when the livery is applied.
const jdmCars = {
  rx7: rx7FD,
  supra: supraA80,
  ae86: truenoAE86,
  silvia: silviaS15,
  skyline: skylineR34,
};

function jdmPaint(tile) {
  for (const def of Object.values(jdmCars)) def.paint(paintKit(tile, def.tiles), tile);
}

// The deck, nose and sill dimensions are in model space. The bonnet follows
// the panel seams in each car's own cross sections (leave the lamps exposed).
const jdmFit = {
  //          deck height, rear edge, half span, chin tip, sill width, bonnet start/end, first bonnet strip
  rx7:     [0.86, -2.02, 0.74, 2.17, 0.87, 0.71, 1.64, 6],
  supra:   [0.95, -2.14, 0.75, 2.265, 0.88, 0.771, 1.777, 5],
  ae86:    [0.95, -2.01, 0.73, 2.105, 0.80, 0.763, 1.718, 6],
  silvia:  [0.95, -2.15, 0.73, 2.235, 0.84, 0.79, 1.823, 5],
  skyline: [1.01, -2.22, 0.78, 2.30, 0.88, 0.762, 1.96, 5],
};

function jdmModel(render, id, v) {
  const def = jdmCars[id],
    [deck, rear, span, nose, width, start, end, strip] = jdmFit[id],
    body = 0xf4f5f8;
  const kit = {
    carbon: (z, k) => v.hood && z > start && z < end && k >= strip,
    flare(m, edge, s, axle, hub, dim) {
      if (!v.arches) return;
      const paint = v.arches === 1 ? body : 0x414653;
      // Extend the lip outboard and roll it back onto the fender. The two
      // vertical legs stay straight below the wheel centre.
      const rings = edge.map(([x, y, z]) => {
        const dy = max(0, y - hub) / def.profile.arch,
          dz = (z - axle) / def.profile.arch,
          p = (out, r) => [x + s * out, y + dy * r, z + dz * r];
        return [p(0, 0), p(0.078, 0), p(0.084, 0.043), p(-0.035, 0.095)];
      });
      for (let i = 1; i < rings.length; i++) {
        const a = rings[i - 1], b = rings[i];
        for (let j = 0; j < 3; j++)
          m.quad(a[j], b[j], b[j + 1], a[j + 1], dim(paint, [0.32, s < 0 ? 0.79 : 0.65, 0.97][j]));
      }
      m.quad(...rings[0], dim(paint, 0.55));
      m.quad(...rings.at(-1), dim(paint, 0.55));
    },
  };
  const shellParts = shell({ ...def, kit, flare: body, flaps: null }),
    { m, lamp, exhaust, loft, dim } = shellParts;
  const headlights = def.extras({
    ...shellParts, body, factoryWing: !v.wing,
    exhaust(x, y, from, to, metal) {
      if (!v.exhaust) return exhaust(x, y, from, to, metal);
      if (v.exhaust === 1) {
        for (const side of [-1, 1]) exhaust(x + side * 0.061, y, from, to - 0.04, 0xd7e3ff, 0.057);
      } else {
        exhaust(x, y, from, to, 0x7d8ca6, 0.088);
        exhaust(x, y, to + 0.01, to - 0.063, 0x548ee7, 0.085);
      }
    },
  });
  const carbon = [0x424957, 0x242837, 0x10121a, 0x191c25],
    painted = [body, dim(body, 0.73), dim(body, 0.43), dim(body, 0.6)];
  for (const s of [-1, 1]) {
    const p = (x, y, z) => [x * s, y, z];
    if (v.hood) {
      // The louvres follow the crown of the bonnet as it falls to the nose.
      const vent = (x, z, lift) => {
        const c = shellParts.section(z);
        return p(x, mix(c.yc, c.ye, x / c.xe) + lift, z);
      };
      for (let i = 0; i < 4; i++) {
        const z = start + 0.28 + i * 0.106, x = 0.24 - i * 0.016;
        const a = vent(0.038, z, 0.043), b = vent(x, z, 0.043),
          c = vent(x, z + 0.096, 0.003), d = vent(0.038, z + 0.096, 0.003),
          e = vent(0.038, z, 0), f = vent(x, z, 0);
        m.quad(a, b, c, d, 0x636e80);
        m.quad(a, b, f, e, 0x10121a);
        m.tri(a, d, e, 0x242837);
        m.tri(b, c, f, 0x242837);
      }
    }
    if (v.wing === 2) {
      // Rolled ducktail, swept forward at the tips.
      const lip = [0, 0.65, 1].map((t) => {
        const x = t * span, y = deck - 0.021 * t, z = rear + 0.125 * t ** 3;
        return [p(x, y, z + 0.19), p(x, y + 0.12, z - 0.06), p(x, y + 0.085, z - 0.08), p(x, y - 0.055, z + 0.026)];
      });
      loft(lip, painted);
      m.quad(...lip.at(-1), painted[1]);
    }
    if (v.wing === 3) {
      const h = deck + 0.46, w = width + 0.095;
      const stay = [[deck - 0.04, 0.37, 0.09], [deck + 0.09, 0.21, 0.08], [h, 0.025, -0.084]]
        .map(([y, a, b]) => [p(0.425, y, rear + a), p(0.46, y, rear + a), p(0.46, y, rear + b), p(0.425, y, rear + b)]);
      loft(stay, [0x70798b, 0x45495a, 0x272b35, 0x4f5665]);
      const blade = [0, 0.58, 1].map((t) => {
        const x = w * t, y = h + t * t * 0.045, z = rear - t * 0.049;
        return [p(x, y - 0.017, z + 0.132), p(x, y + 0.044, z - 0.165), p(x, y + 0.012, z - 0.165), p(x, y - 0.055, z + 0.132)];
      });
      loft(blade, carbon);
      const fin = [[0.109, -0.015, 0.068], [-0.14, -0.065, 0.141], [-0.256, -0.035, 0.153]]
        .map(([z, b, t]) => [p(w - 0.018, h + t, rear + z), p(w, h + t, rear + z), p(w, h + b, rear + z), p(w - 0.018, h + b, rear + z)]);
      loft(fin, painted);
      for (const ring of [fin[0], fin.at(-1)]) m.quad(...ring, painted[2]);
    }
    if (v.aero) {
      const track = v.aero === 2, trim = track ? carbon : painted,
        length = def.axle - def.profile.arch, out = width + (track ? 0.088 : 0.04);
      const skirt = [[-1, 0.317, out], [-0.78, 0.195, out - 0.02], [0.73, 0.19, out - 0.03], [1, 0.258, out]]
        .map(([t, y, x]) => {
          const z = t * length;
          return [p(width - 0.07, y, z), p(x, 0.127, z), p(x, 0.068, z), p(width - 0.105, 0.097, z)];
        });
      loft(skirt, [painted[1], trim[0], trim[2], trim[3]]);
      for (const ring of [skirt[0], skirt.at(-1)]) m.quad(...ring, trim[1]);
      const tip = nose + (track ? 0.154 : 0.053);
      const chin = [[out, def.axle + def.profile.arch], [out, nose - 0.29], [out * 0.88, tip - 0.135], [out * 0.57, tip - 0.027], [0, tip]]
        .map(([x, z]) => [p(x * 0.82, 0.151, max(def.axle + def.profile.arch, z - 0.21)), p(x, 0.106, z), p(x, 0.065, z), p(x * 0.8, 0.068, max(def.axle + def.profile.arch, z - 0.216))]);
      loft(chin, trim);
      if (track) {
        m.quad(p(out, 0.09, nose - 0.29), p(out, 0.238, nose - 0.29), p(out * 0.88, 0.142, tip - 0.135), p(out * 0.88, 0.09, tip - 0.135), carbon[0]);
        for (const x of [0.095, 0.24, 0.376]) {
          const fin = [[rear + 0.48, 0.087, 0.21], [rear - 0.142, 0.105, 0.247]]
            .map(([z, b, t]) => [p(x, t, z), p(x + 0.024, t, z), p(x + 0.024, b, z), p(x, b, z)]);
          loft(fin, carbon);
          m.quad(...fin[1], carbon[0]);
        }
      }
    }
  }
  if (v.aero === 2) m.box(0, 0.194, rear + 0.179, 0.84, 0.087, 0.58, 0x252835, 0x191b22, 0x373c48);
  return assembleCar(render, m, lamp, def.tiles.wheel, headlights, v.rims, (v.ride || 0) * 0.01);
}

// Both faces use wheel-local coordinates so steering and spin carry the
// recessed spokes, polished lip and centre cap with the tyre.
function jdmRims(m, style) {
  const [count, face, edge] = [
    null, [6, 0xd89a53, 0x86552e], [5, 0xfffdf4, 0x959daf], [8, 0xdde8ff, 0x818b9d],
  ][style];
  for (const s of [-1, 1]) {
    const p = (a, r, depth) => [s * depth, r * sin(a), r * cos(a)];
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24, b = (i + 1) * TAU / 24;
      m.quad(p(a, 0.26, 0.13), p(b, 0.26, 0.13), p(b, 0.236, 0.13), p(a, 0.236, 0.13), i < 12 ? 0xf1eff0 : edge);
      m.quad(p(a, 0.236, 0.13), p(b, 0.236, 0.13), p(b, 0.218, 0.12), p(a, 0.218, 0.12), edge);
      m.tri(p(0, 0, 0.142), p(a, 0.064, 0.139), p(b, 0.064, 0.139), face);
      m.tri(p(0, 0, 0.145), p(a, 0.028, 0.143), p(b, 0.028, 0.143), 0x303443);
    }
    for (let i = 0; i < count; i++) {
      const a = i * TAU / count, w = style === 3 ? 0.055 : 0.14;
      for (const offset of style === 3 ? [-0.19, 0.19] : [0]) {
        const b = a + offset;
        m.quad(p(a - 3 * w, 0.045, 0.136), p(a + 3 * w, 0.045, 0.136), p(b + w, 0.24, 0.125), p(b - w, 0.24, 0.125), face);
      }
    }
  }
}

// Only send the parts that change the model, including the two mechanical
// settings with different meshes. Keep the order stable across peers.
const jdmParts = [...styling.map(([key]) => key), 'ride', 'exhaust'];
const jdmOptions = (steps) =>
  Object.fromEntries(jdmParts.map((key) => [key, Number.isFinite(steps?.[key]) ? steps[key] : 0]));

function jdmModels(render) {
  const models = {};
  for (const id of Object.keys(jdmCars)) {
    let model = jdmModel(render, id, {}), fitted = JSON.stringify(jdmOptions({}));
    const draw = (car, ghost, wear) => model(car, ghost, wear);
    draw.recolor = (paint) => model.recolor(paint);
    draw.fit = (steps) => {
      const key = JSON.stringify(jdmOptions(steps));
      if (key === fitted) return false;
      const next = jdmModel(render, id, steps);
      model.release();
      model = next;
      fitted = key;
      return true;
    };
    models[id] = draw;
  }
  return models;
}
