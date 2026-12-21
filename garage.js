'use strict';
// The garage and workshop screens: the car alone under one lamp in a big dark
// hall, in place of the start line. The hall is one mesh around the origin.
// Only the pool of light around the car is bright; rows of ceiling lamps and
// pillars run off into the dark to give it size. The right stick, or W A S D,
// moves the camera around the car, which otherwise turns slowly by itself.
function garageScene(render) {
  const m = new Mesh(),
    glow = new Mesh(),
    half = 20,
    roof = 6,
    r = randomStream(1998);
  // Floor slabs, brighter under each ceiling lamp. The lamp over the car is
  // left to the renderer's own pool of light.
  const lampSpots = [];
  for (let x = -16; x <= 16; x += 8) for (let z = -16; z <= 16; z += 8) lampSpots.push([x, z]);
  const lit = (x, z) => {
    let sum = 0;
    for (const [lx, lz] of lampSpots) if (lx || lz) sum += 1 / (1 + ((x - lx) ** 2 + (z - lz) ** 2) / 4);
    return sum;
  };
  const shade = (grey, x, z) => {
    const v = min(255, Math.round(grey * (1 + 1.5 * lit(x, z))));
    return (v << 16) | (v << 8) | min(255, v + 6);
  };
  for (let x = -half; x < half; x += 2)
    for (let z = -half; z < half; z += 2) {
      const grey = 34 + r() * 7;
      m.quad([x, 0, z], [x + 2, 0, z], [x + 2, 0, z + 2], [x, 0, z + 2], shade(grey, x + 1, z + 1));
    }
  // The car's shadow under the lamp.
  const patch = (w, d, y, col) => m.quad([-w / 2, y, -d / 2], [w / 2, y, -d / 2], [w / 2, y, d / 2], [-w / 2, y, d / 2], col);
  patch(2.06, 4.2, 0.005, 0x25242a);
  patch(1.86, 3.9, 0.01, 0x17161b);
  // Ceiling, walls with a painted band, and a roller shutter in one of them.
  m.quad([-half, roof, -half], [half, roof, -half], [half, roof, half], [-half, roof, half], 0x191a20);
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const wide = dx ? 0.4 : half * 2,
      deep = dx ? half * 2 : 0.4,
      x = dx * half,
      z = dz * half;
    m.box(x, roof / 2, z, wide, roof, deep, 0x3b3e4a);
    m.box(x - dx * 0.22, 1.25, z - dz * 0.22, dx ? 0.05 : half * 2, 0.5, dx ? half * 2 : 0.05, 0x8f2a26);
    m.box(x - dx * 0.22, 0.95, z - dz * 0.22, dx ? 0.05 : half * 2, 0.1, dx ? half * 2 : 0.05, 0xd8d2c0);
  }
  for (let k = 0; k < 16; k++) m.box(0, 0.14 + k * 0.28, half - 0.26, 7, 0.24, 0.1, k % 2 ? 0x6c707c : 0x7b808d);
  m.box(0, 4.6, half - 0.26, 7.4, 0.3, 0.2, 0x2a2c34);
  // Pillars in a ring, hazard stripes at the foot, and beams between them.
  for (const x of [-12, -4, 4, 12])
    for (const z of [-12, -4, 4, 12]) {
      if (abs(x) === 4 && abs(z) === 4) continue;
      m.box(x, roof / 2, z, 0.7, roof, 0.7, 0x4b4e59, 0x41444e);
      for (let k = 0; k < 4; k++) m.box(x, 0.15 + k * 0.3, z, 0.74, 0.3, 0.74, k % 2 ? 0x1b1b1f : 0xc9a52e);
    }
  for (const at of [-12, -4, 4, 12]) {
    m.box(at, roof - 0.25, 0, 0.4, 0.5, half * 2, 0x23252c);
    m.box(0, roof - 0.25, at, half * 2, 0.5, 0.4, 0x23252c);
  }
  // Workshop clutter by the pillars, out of the camera's way.
  const tyres = (x, z, n) => {
    for (let k = 0; k < n; k++) m.box(x + (r() - 0.5) * 0.06, 0.12 + k * 0.24, z + (r() - 0.5) * 0.06, 0.64, 0.22, 0.64, 0x1c1c21, 0x26262c, 0x121216);
  };
  const chest = (x, z, col) => {
    m.box(x, 0.55, z, 1.1, 0.95, 0.55, col, col, 0x2a2a30);
    for (let k = 0; k < 4; k++) m.box(x, 0.24 + k * 0.21, z - 0.28, 0.9, 0.03, 0.02, 0xd9d6cc);
  };
  const drum = (x, z, col) => {
    m.box(x, 0.45, z, 0.58, 0.9, 0.58, col);
    m.box(x, 0.6, z, 0.61, 0.06, 0.61, 0xd8d2c0);
  };
  const cone = (x, z) => {
    m.box(x, 0.03, z, 0.36, 0.06, 0.36, 0x1b1b1f);
    for (const [ax, az, bx, bz] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ])
      m.tri([x + ax * 0.13, 0.06, z + az * 0.13], [x + bx * 0.13, 0.06, z + bz * 0.13], [x, 0.62, z], ax + az ? 0xe2571e : 0xc9460f);
  };
  tyres(11.1, 4.2, 4);
  tyres(11.2, 3.4, 3);
  tyres(10.4, 4.5, 2);
  tyres(-4.9, 11.3, 4);
  tyres(-5.7, 11.5, 4);
  chest(-11, -3.2, 0xa52320);
  chest(-11, -1.9, 0x24468f);
  drum(4.9, -11.2, 0x1f5a92);
  drum(5.6, -11.6, 0x1f5a92);
  drum(-11.3, 5.1, 0xb8b03a);
  // A bench with a vice and a lamp against the wall behind.
  m.box(-8, 0.86, -half + 0.9, 4.2, 0.08, 0.9, 0x6b5238);
  for (const s of [-1, 1]) m.box(-8 + s * 1.95, 0.42, -half + 0.9, 0.1, 0.84, 0.8, 0x2c2e36);
  m.box(-9.2, 1.02, -half + 0.9, 0.3, 0.24, 0.3, 0x35527a);
  for (const [x, z] of [
    [-3.3, 5.6],
    [3.3, 5.6],
    [-3.3, -5.6],
    [3.3, -5.6],
  ])
    cone(x, z);
  // Strip lamps. They glow by themselves and fade with distance.
  for (const [x, z] of lampSpots) {
    m.box(x, roof - 0.62, z, 2.7, 0.14, 0.5, 0x2a2c34);
    glow.box(x, roof - 0.72, z, 2.5, 0.06, 0.36, 0xfff3cf);
  }
  glow.box(-8, 1.9, -half + 0.5, 1.2, 0.05, 0.12, 0xfff3cf);
  const hall = render.upload(m),
    lamps = render.upload(glow);
  // Frame a new part once. Keep the driver's view while swapping variants.
  const views = {
    aero: [2.03, 0.13], arches: [1.01, 0.16], hood: [2.42, 0.46],
    wing: [0.55, 0.21], rims: [1.34, 0.09], exhaust: [0.29, 0.08],
    ride: [1.34, 0.07], trackFront: [2.56, 0.09], trackRear: [0.17, 0.09],
  };
  let part, angle = 0,
    tilt = 0.165,
    idle = 9,
    seen = 0;
  // `look` is the stick: [right, down], each -1 to 1.
  return function paint(now, look) {
    const dt = min(0.1, (now - seen) / 1000);
    // Coming in from the menu, carry on from its slow turn around the car.
    if (now - seen > 250) {
      angle = wrap(now * 0.00021 - 2.4);
      tilt = 0.165;
      idle = 9;
    }
    const selected = screen === 'tune' && classOf(chassis) === 'JDM' && tuneRows()[tuneRow - 1]?.key;
    if (selected !== part) {
      part = selected;
      if (views[part]) [angle, tilt] = views[part];
    }
    seen = now;
    const [turn, lift] = look.map((v) => (abs(v) < 0.15 ? 0 : clamp(v, -1, 1)));
    const [dx, dy] = mouse.orbit();
    angle += dx * .009;
    tilt -= dy * .004;
    idle = turn || lift || dx || dy || views[part] ? 0 : idle + dt;
    // Left alone for a while, the camera drifts on around the car.
    angle = wrap(angle + (turn * 2.1 + 0.21 * clamp((idle - 4) / 2, 0, 1)) * dt);
    tilt = clamp(tilt - lift * 1.1 * dt, 0.03, 0.72);
    const jdm = classOf(chassis) === 'JDM',
      dist = jdm ? 8.25 : 7.2,
      offset = jdm ? 1.86 : 1.75,
      eye = [-dist * cos(tilt) * sin(angle) - cos(angle) * offset, 0.74 + dist * sin(tilt), -dist * cos(tilt) * cos(angle) + sin(angle) * offset];
    rect(sky, '#040508', 0, 0, 320, 180);
    render.light([0.3, 0.31, 0.36]);
    render.fog([0.012, 0.014, 0.022]);
    render.range(9, 31);
    render.lamp(0, 0.6, 0, 0, 1, 0, 0.8);
    render.begin(eye, angle, tilt, 246, true);
    render.draw(hall);
    render.emit(1);
    render.draw(lamps);
    render.emit(0);
    // The car as it stands in the bay: level, clean and straight.
    drawCar(
      {
        ...car,
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        roll: 0,
        heave: 0,
        groundPitch: 0,
        groundRoll: 0,
        braking: false,
        near: { y: 0, grade: 0, bank: 0, yaw: 0 },
        wheels: car.wheels.map((w) => ({ ...w, angle: 0, hang: 0, spin: 0 })),
      },
      true,
    );
  };
}
