'use strict';
// Metres, seconds and radians. Forward is +Z, positive steering turns right.
const { sin, cos, atan2, hypot, abs, min, max, PI, exp, floor } = Math;
const TAU = 2 * PI,
  clamp = (x, a, b) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t;
const wrap = (a) => atan2(sin(a), cos(a)),
  smooth = (a, b, rate, dt) => mix(a, b, 1 - exp(-rate * dt));
function randomStream(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function testRoad() {
  const nodes = [
    [0, 0],
    [0, 85],
    [32, 157],
    [115, 191],
    [197, 200],
    [237, 248],
    [285, 283],
    [356, 262],
    [401, 187],
    [443, 108],
    [432, 74],
    [400, 72],
    [355, 134],
    [299, 157],
    [244, 118],
    [250, 49],
    [305, -25],
    [293, -97],
    [209, -135],
    [140, -107],
    [78, -124],
    [16, -95],
  ];
  const points = [];
  for (let i = 0; i < nodes.length; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((j) => nodes[(i + j + nodes.length) % nodes.length]);
    const n = Math.ceil(hypot(c[0] - b[0], c[1] - b[1]) / 2.3);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const [x, z] = [0, 1].map(
        (j) =>
          b[j] +
          0.5 *
            t *
            (c[j] -
              a[j] +
              t * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + t * (3 * (b[j] - c[j]) + d[j] - a[j]))),
      );
      points.push({ x, z });
    }
  }
  let length = 0;
  const at = (i) => points[(i + points.length) % points.length];
  points.forEach((p, i) => {
    const a = at(i - 1),
      b = at(i + 1);
    p.s = length;
    p.yaw = atan2(b.x - a.x, b.z - a.z);
    p.rx = cos(p.yaw);
    p.rz = -sin(p.yaw);
    p.dx = b.x - p.x;
    p.dz = b.z - p.z;
    p.len = hypot(p.dx, p.dz);
    length += p.len;
  });
  function nearest(x, z) {
    let best = Infinity,
      index = 0,
      t = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        u = x - p.x,
        v = z - p.z;
      // Distance from the segment's start bounds how much closer it can get.
      if (u * u + v * v > 2 * (best + p.len * p.len)) continue;
      const f = clamp((u * p.dx + v * p.dz) / (p.len * p.len), 0, 1);
      const dist = (u - f * p.dx) ** 2 + (v - f * p.dz) ** 2;
      if (dist < best) {
        best = dist;
        index = i;
        t = f;
      }
    }
    const p = points[index];
    return { p, index, d: Math.sqrt(best), x: p.x + p.dx * t, z: p.z + p.dz * t, s: p.s + p.len * t };
  }
  return { points, at, length, nearest, width: 5.25, shoulder: 0.72 };
}
let road = testRoad();
// `tyre` is 'auto' for the crew's pick or a tyre id.
// Road-wheel angle at full lock, in radians (about 30 degrees).
const maxLock = 0.52;
// `assist` moves the centre of the steering to the direction of the road
// while the car slides, so the stick steers around opposite lock.
// `manual` hands the sequential box to the driver: `input.up` and
// `input.down` each ask for one change.
// `speedLock` shortens the steering lock as the car goes faster, so the whole
// travel of the stick stays inside the angles at which the front tyres work.
// `tc` is the traction control: 0 for none, or an index into `tcSlip`. `abs`
// fits the anti-lock brakes.
const setup = { sensitivity: 1, deadzone: 0.09, tyre: 'auto', assist: true, manual: false, speedLock: true, tc: 0, abs: false, damage: true };
// Traction control and anti-lock brakes work as the hardware does: a speed
// sensor at each wheel is compared with the road passing under it, and the
// only things they can do are cut engine torque and let brake pressure out
// of one caliper. Neither adds grip or touches a tyre force.
// Slip is counted in multiples of the slip at which that tyre's contact
// patch lets go on the ground it is on. Traction control starts to cut at
// `tcSlip` times that, by setting: SPORT leaves enough wheelspin to steer the
// car on the throttle. The cut is complete half as far again.
const tcNames = ['OFF', 'SPORT', 'FULL'],
  tcSlip = [0, 2.6, 1.1],
  // Wheelspin in m/s that is always allowed, to get the car off the line.
  tcFree = 0.35,
  // Least share of its torque the engine is left with.
  tcFloor = 0.04,
  // The anti-lock valve starts to release a brake at `absSlip` times the slip
  // at which the tyre lets go and has released it fully at `absOpen` times.
  absSlip = 1,
  absOpen = 1.5,
  // Below this road speed in m/s the anti-lock brakes switch off, so the car
  // can come to rest.
  absSlow = 2;
// With `speedLock`, full stick puts the front tyres at this multiple of the
// slip angle at which they let go. Below `lockSlow` m/s the lock is the full
// one, and the limit comes in over the next `lockBlend` m/s.
const lockSlip = 1.4,
  lockSlow = 5,
  lockBlend = 7;
// Pads rarely report a full 1.0 at the gate, so the last few percent of
// travel count as full lock.
const outerZone = 0.04;
// The steering assist starts to follow a slide once the rear axle's slip
// angle passes the angle at which its tyres let go, and follows it fully at
// this multiple of that angle.
const assistFull = 1.7,
  // How many road points ahead of the car it aims.
  assistAhead = 3;
function steerAxis(raw) {
  const n = clamp((abs(raw) - setup.deadzone) / (1 - outerZone - setup.deadzone), 0, 1);
  return Math.sign(raw) * clamp((0.55 * n + 0.45 * n * n) * setup.sensitivity, 0, 1);
}
// Planar rigid body. These are tuning values for the game, in SI units.
// `turbo` describes the turbocharger: `base` is the share of full torque the
// engine makes with no boost, `threshold` the engine speed (as a share of the
// redline) from which full throttle can hold full boost, `lag` the time
// constant of the turbine in seconds at the redline, and `antilag` the
// turbine speed the anti-lag system holds off the throttle (0 for none).
const cars = [
  {
    id: '206',
    name: 'PEUGEOT 206 WRC',
    blurb: 'COMPACT, AGILE, EAGER TO ROTATE',
    stars: 2,
    gears: [40, 58, 87, 118, 148, 176, 207],
    thrust: 8.7,
    power: 175,
    limit: 56,
    frontTorque: 0.5,
    drive: 'AWD',
    mass: 1230,
    inertia: 1940,
    height: 0.47,
    wheelbase: 2.44,
    track: 1.642,
    frontShare: 0.535,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.5, threshold: 0.36, lag: 0.24, antilag: 0.85 },
  },
  {
    id: 'delta',
    name: 'LANCIA DELTA EVO',
    blurb: 'PUNCHY, PLANTED, TEMPERAMENTAL',
    stars: 3,
    gears: [40, 55, 85, 119, 156, 196],
    thrust: 9.4,
    power: 168,
    limit: 53,
    frontTorque: 0.43,
    drive: 'AWD',
    mass: 1290,
    inertia: 2220,
    height: 0.51,
    wheelbase: 2.48,
    track: 1.596,
    frontShare: 0.555,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.5, threshold: 0.42, lag: 0.36, antilag: 0.45 },
  },
  {
    // Flat-four low in a longer shell: the lowest centre of mass here,
    // an even torque split and more yaw inertia than the 206.
    id: 'impreza',
    name: 'SUBARU IMPREZA WRC',
    blurb: 'BALANCED, PREDICTABLE, STABLE',
    stars: 1,
    gears: [40, 57, 86, 117, 149, 180, 208],
    thrust: 8.9,
    power: 172,
    limit: 55,
    frontTorque: 0.5,
    drive: 'AWD',
    mass: 1230,
    inertia: 2140,
    height: 0.45,
    wheelbase: 2.52,
    track: 1.6,
    frontShare: 0.55,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.5, threshold: 0.36, lag: 0.26, antilag: 0.8 },
  },
  {
    // Transverse engine ahead of the front axle: the most nose-heavy car,
    // with short gearing and strong traction out of slow corners.
    id: 'lancer',
    name: 'MITSUBISHI EVO VI',
    blurb: 'POWERFUL, AGGRESSIVE ACCELERATION',
    stars: 3,
    gears: [40, 56, 84, 116, 152, 195],
    thrust: 9.6,
    power: 180,
    limit: 55,
    frontTorque: 0.5,
    drive: 'AWD',
    mass: 1260,
    inertia: 2200,
    height: 0.5,
    wheelbase: 2.51,
    track: 1.57,
    frontShare: 0.59,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.5, threshold: 0.37, lag: 0.26, antilag: 0.85 },
  },
  {
    // The heaviest and longest: high yaw inertia makes it slow to rotate
    // and steady at speed, with the tallest top gear.
    id: 'celica',
    name: 'TOYOTA CELICA GT-4',
    blurb: 'HEAVIER, STABLE AT HIGH SPEED',
    stars: 2,
    gears: [40, 58, 88, 120, 152, 184, 214],
    thrust: 8.6,
    power: 176,
    limit: 57.5,
    frontTorque: 0.5,
    drive: 'AWD',
    mass: 1340,
    inertia: 2420,
    height: 0.48,
    wheelbase: 2.54,
    track: 1.57,
    frontShare: 0.6,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.5, threshold: 0.38, lag: 0.3, antilag: 0.75 },
  },
  {
    // Group B: under a tonne, engine behind the seats, two thirds of the
    // torque to the rear. Low yaw inertia and a rearward mass make it turn
    // at once and hard to catch. It has far more power than it can put down.
    id: 't16',
    midEngine: true,
    name: 'PEUGEOT 205 T16',
    blurb: 'WILD, LIGHTWEIGHT, EXPLOSIVE',
    stars: 5,
    gears: [40, 60, 92, 128, 166, 208],
    thrust: 11.4,
    power: 330,
    limit: 58,
    frontTorque: 0.34,
    drive: 'AWD',
    mass: 960,
    inertia: 1380,
    height: 0.46,
    wheelbase: 2.54,
    track: 1.56,
    frontShare: 0.45,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.4, threshold: 0.5, lag: 0.42, antilag: 0.55 },
  },
  // The JDM class: road cars for the touge. Rear-wheel drive except the
  // Skyline, no anti-lag, taller gearing and narrower tracks than the rally
  // cars. A drift is the rear tyres giving up under power or the handbrake.
// `brakes` is the share of brake torque at the front axle. With no centre
// coupling to carry front brake torque to the rear wheels, the rear-drive
// cars have their rear brakes sized to do more of the work, so the pedal
// slows the lightened rear tyres enough to let the tail move.
  {
    // Front-mid rotary: half the weight on each axle and little yaw inertia,
    // so it turns in at once and swaps ends as quickly.
    id: 'rx7',
    class: 'JDM',
    name: 'MAZDA RX-7 FD',
    blurb: 'LIGHT ROTARY, TURNS IN AT ONCE, SNAPPY',
    stars: 4,
    gears: [40, 60, 100, 142, 186, 232],
    thrust: 6.4,
    power: 172,
    limit: 63,
    frontTorque: 0,
    drive: 'RWD',
    mass: 1280,
    inertia: 1850,
    height: 0.44,
    wheelbase: 2.425,
    track: 1.5,
    frontShare: 0.5,
    brakes: 0.64,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.55, threshold: 0.34, lag: 0.24, antilag: 0 },
  },
  {
    // A long, heavy grand tourer with one big turbine: little happens, then
    // all of the torque arrives at the rear wheels together.
    id: 'supra',
    class: 'JDM',
    name: 'TOYOTA SUPRA MK4',
    blurb: 'HEAVY, LAGGY, THEN A WALL OF TORQUE',
    stars: 4,
    gears: [40, 62, 102, 144, 186, 228, 270],
    thrust: 6.6,
    power: 185,
    limit: 68,
    frontTorque: 0,
    drive: 'RWD',
    mass: 1510,
    inertia: 2700,
    height: 0.47,
    wheelbase: 2.55,
    track: 1.52,
    frontShare: 0.53,
    brakes: 0.66,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.45, threshold: 0.46, lag: 0.42, antilag: 0 },
  },
  {
    // Under a tonne and no turbo: too little power to spin the tyres on
    // demand, so the slide has to be carried in on weight and speed.
    id: 'ae86',
    class: 'JDM',
    name: 'TOYOTA AE86 TRUENO',
    blurb: 'FEATHERWEIGHT, NO TURBO, ALL MOMENTUM',
    stars: 2,
    gears: [40, 50, 84, 120, 156, 190],
    thrust: 5.6,
    power: 117,
    limit: 51,
    frontTorque: 0,
    drive: 'RWD',
    mass: 940,
    inertia: 1300,
    height: 0.47,
    wheelbase: 2.4,
    track: 1.38,
    frontShare: 0.53,
    brakes: 0.63,
    radius: 0.326,
    tyreWidth: 0.234,
  },
  {
    // Nose-heavy four-cylinder coupe with a long wheelbase for its weight:
    // the slide builds slowly and holds a steady angle.
    id: 'silvia',
    class: 'JDM',
    name: 'NISSAN SILVIA S15',
    blurb: 'PROGRESSIVE, HOLDS A STEADY ANGLE',
    stars: 3,
    gears: [40, 56, 92, 128, 164, 200, 240],
    thrust: 6.2,
    power: 150,
    limit: 62,
    frontTorque: 0,
    drive: 'RWD',
    mass: 1240,
    inertia: 2000,
    height: 0.46,
    wheelbase: 2.525,
    track: 1.47,
    frontShare: 0.55,
    brakes: 0.64,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.5, threshold: 0.4, lag: 0.3, antilag: 0 },
  },
  {
    // The heaviest car in the game. Three quarters of the torque goes to
    // the rear, and the centre coupling brings the front in as they spin.
    id: 'skyline',
    class: 'JDM',
    name: 'NISSAN SKYLINE GT-R',
    blurb: 'HEAVY, REAR-BIASED AWD, HUGE TRACTION',
    stars: 2,
    gears: [40, 58, 96, 134, 172, 212, 255],
    thrust: 8.8,
    power: 160,
    limit: 67,
    frontTorque: 0.25,
    drive: 'AWD',
    mass: 1560,
    inertia: 2850,
    height: 0.49,
    wheelbase: 2.665,
    track: 1.5,
    frontShare: 0.55,
    radius: 0.326,
    tyreWidth: 0.234,
    turbo: { base: 0.5, threshold: 0.42, lag: 0.34, antilag: 0 },
  },
];
// Cars are grouped in classes. A car with no `class` is a rally car.
const carClasses = ['RALLY', 'JDM'],
  classOf = (car) => car.class ?? 'RALLY',
  classmates = (car) => cars.filter((c) => classOf(c) === classOf(car)),
  rallyCars = cars.filter((c) => classOf(c) === 'RALLY');
// The car last driven in each class, so changing class comes back to it.
const lastInClass = {};
function otherClass(car, turn = 1) {
  lastInClass[classOf(car)] = car;
  const next = carClasses[(carClasses.indexOf(classOf(car)) + turn + carClasses.length) % carClasses.length];
  return lastInClass[next] ?? cars.find((c) => classOf(c) === next);
}
let chassis = cars[0];
// The car as it leaves the workshop: `chassis` with its tune applied. The
// simulation reads this one. `fit` rebuilds it.
let rig = null;
const gravity = 9.81;

// What the ground does under a contact patch. `shear` is how stiffly the
// surface itself resists being dragged along (N/m, a loose top layer gives
// before the rubber does), `slide` the share of peak friction left once the
// patch is sliding, `drag` the rolling resistance the surface adds, `rough`
// the height in metres of its bumps and hollows either side of the mean.
const surfaces = {
  GRAVEL: { shear: 3.0e5, slide: 0.94, drag: 0.017, rough: 0.009 },
  DIRT: { shear: 3.0e5, slide: 0.93, drag: 0.017, rough: 0.011 },
  MUD: { shear: 1.8e5, slide: 0.9, drag: 0.03, rough: 0.013 },
  SNOW: { shear: 2.2e5, slide: 0.88, drag: 0.022, rough: 0.006 },
  TARMAC: { shear: Infinity, slide: 0.8, drag: 0, rough: 0.002 },
  VERGE: { shear: 1.5e5, slide: 0.92, drag: 0.13, rough: 0.025 },
};
const vergeGrip = 0.54,
  lateralStiffness = 1.15;
// Shape of the ground under a wheel, from -1 to 1: swells 2 to 7 m long that
// differ from one wheel track to the other. The surface gives their height.
const relief = (x, z) =>
  0.4 * sin(0.9 * x + 0.35 * z) +
  0.3 * sin(1.7 * z - 0.5 * x + 1) +
  0.2 * sin(2.1 * x + 1.2 * z + 2) +
  0.1 * sin(1.3 * x - 2.6 * z + 4);
// Tyres. `mu` is the friction on each surface relative to the tyre made for
// it, `verge` the same on grass, `wet` how much of the weather's loss of
// friction this tread suffers. `kx` and `ky` are the stiffness of carcass and
// tread between rim and contact patch (N/m), `relax` the distance rolled
// before the patch is renewed at the reference load of 3 kN, `load` the loss
// of friction coefficient per unit of extra load, `rolling` the tyre's own
// rolling resistance and `width` the tread width in metres.
const tyres = [
  {
    id: 'gravel',
    name: 'GRAVEL',
    blurb: 'MEDIUM BLOCK TREAD FOR LOOSE ROADS',
    mu: { GRAVEL: 1, DIRT: 1, MUD: 0.95, TARMAC: 0.88, SNOW: 0.74 },
    verge: 1,
    wet: 1,
    kx: 3.4e5,
    ky: 1.9e5,
    relax: 0.19,
    load: 0.12,
    rolling: 0.015,
    width: 0.234,
  },
  {
    id: 'mud',
    name: 'SOFT GRAVEL',
    blurb: 'NARROW OPEN TREAD THAT CUTS INTO MUD',
    mu: { GRAVEL: 0.95, DIRT: 0.97, MUD: 1.07, TARMAC: 0.8, SNOW: 0.82 },
    verge: 1.1,
    wet: 0.45,
    kx: 2.9e5,
    ky: 1.6e5,
    relax: 0.2,
    load: 0.12,
    rolling: 0.019,
    width: 0.2,
  },
  {
    id: 'tarmac',
    name: 'TARMAC DRY',
    blurb: 'WIDE, STIFF, BARELY CUT. HOPELESS ON LOOSE',
    mu: { GRAVEL: 0.7, DIRT: 0.7, MUD: 0.5, TARMAC: 1, SNOW: 0.38 },
    verge: 0.6,
    wet: 1.9,
    kx: 3.6e5,
    ky: 2.3e5,
    relax: 0.23,
    load: 0.14,
    rolling: 0.015,
    width: 0.245,
  },
  {
    id: 'wet',
    name: 'TARMAC WET',
    blurb: 'GROOVED TO CLEAR STANDING WATER',
    mu: { GRAVEL: 0.76, DIRT: 0.76, MUD: 0.62, TARMAC: 0.95, SNOW: 0.5 },
    verge: 0.75,
    wet: 0.3,
    kx: 3.0e5,
    ky: 1.9e5,
    relax: 0.22,
    load: 0.13,
    rolling: 0.017,
    width: 0.225,
  },
  {
    id: 'snow',
    name: 'SNOW STUDS',
    blurb: 'VERY NARROW, STUDDED TO BITE THROUGH SNOW',
    mu: { GRAVEL: 0.84, DIRT: 0.84, MUD: 0.86, TARMAC: 0.72, SNOW: 1 },
    verge: 1.1,
    wet: 0.6,
    kx: 2.8e5,
    ky: 1.7e5,
    relax: 0.19,
    load: 0.1,
    rolling: 0.012,
    width: 0.145,
  },
];
const surfaceOf = (stage) => (surfaces[stage.region?.surface] ? stage.region.surface : 'GRAVEL');
// Peak friction coefficient of a lightly loaded tyre on this road. The
// reference tyre on its own surface in its own weather gives 1.11 × grip.
function roadFriction(t, stage) {
  const base = stage.region && stage.sky ? stage.region.grip * (1 - (1 - stage.sky.grip) * t.wet) : (stage.grip ?? 1);
  return 1.11 * base * t.mu[surfaceOf(stage)];
}
// The service crew fits whatever grips best on the day.
const tyreFor = (stage) => tyres.reduce((best, t) => (roadFriction(t, stage) > roadFriction(best, stage) + 1e-9 ? t : best));
// Which wheels the engine turns is part of the car: FWD, RWD or AWD.
let tyre = tyres[0],
  layout = 'AWD';
function fit() {
  tyre = tyres.find((t) => t.id === setup.tyre) ?? tyreFor(road);
  layout = chassis.drive ?? 'AWD';
  rig = build(chassis, setup.stock ? {} : tunes[chassis.id]);
}

// Radial spring in N/m at nominal pressure. The sidewall bottoms out
// just short of the rim. Use the chord of the flattened tread to scale
// patch renewal relative to a 3 kN load. Keep the rolling radius for gearing.
const radialRate = 200000,
  maxSquash = 0.06;
function tyreHardness(w) {
  return w.pressure * (0.3 + 0.7 * w.air);
}
function tyreSquash(w, hard = tyreHardness(w)) {
  return min(maxSquash, w.normal / (radialRate * hard));
}
function patchLength(radius, squash) {
  return 2 * Math.sqrt(squash * (2 * radius - squash));
}

function spawn(x = 0, z = 0, yaw = 0) {
  fit();
  const cgOffset = (rig.frontShare - 0.5) * rig.wheelbase;
  const wheels = [];
  for (const axle of [1, -1])
    for (const side of [-1, 1]) {
      // Toe-in turns the front of each wheel towards the middle of the car.
      const toe = -side * (axle > 0 ? rig.toeFront : rig.toeRear);
      wheels.push({
        front: axle > 0,
        side,
        x: (side * (axle > 0 ? rig.trackFront : rig.trackRear)) / 2,
        z: (axle * rig.wheelbase) / 2 - cgOffset,
        toe,
        // Inflation relative to the tyre's nominal pressure.
        pressure: axle > 0 ? rig.pressFront : rig.pressRear,
        angle: toe,
        ...freshCorner(),
        spin: 0,
        // Angular velocity in rad/s. Unset until the first tick, when the
        // wheel is found rolling at the speed of the road under it.
        omega: null,
        // Stretch of the tyre between rim and contact patch, in metres.
        dx: 0,
        dy: 0,
        // Movement of the rubber alone, excluding shear of loose ground.
        flexX: 0,
        flexZ: 0,
        sliding: 0,
        locked: false,
        // Share of the pedal's brake pressure the anti-lock valve lets through.
        abs: 1,
        grass: 0,
        // Load on the contact patch in N. At rest, this corner's share of
        // the weight.
        normal: (rig.mass * gravity * (axle > 0 ? rig.frontShare : 1 - rig.frontShare)) / 2,
        // Height of the ground under the wheel above the mean road, in
        // metres, and how fast it is changing.
        bump: null,
        bumpRate: 0,
        // Suspension travel from the height at rest, in metres: negative
        // when the spring is compressed.
        ride: 0,
        // How far the wheel hangs clear of the ground at full droop.
        hang: 0,
        capacity: 0,
        lateral: 0,
        longitudinal: 0,
      });
    }
  for (const w of wheels) w.squash = tyreSquash(w);
  return {
    x,
    z,
    yaw,
    cgOffset,
    ...freshCondition(),
    // Crank angle in rad, which times a damaged engine's misfires.
    crank: 0,
    course: yaw,
    airborne: false,
    y: 0,
    vy: 0,
    groundPitch: 0,
    groundRoll: 0,
    cameraSlope: 0,
    landing: 0,
    speed: 0,
    turn: 0,
    steer: 0,
    centre: 0,
    // Share of the engine's torque that traction control leaves it, and
    // whether each aid is at work, for the lamps on the dash.
    tc: 1,
    tcLamp: false,
    absLamp: false,
    lock: rig.lock,
    slide: 0,
    ax: 0,
    az: 0,
    // The body on its springs, measured from where it sits at rest on the
    // plane of the road under the car: height in metres, roll and pitch in
    // radians, and their rates.
    heave: 0,
    heaveRate: 0,
    roll: 0,
    rollRate: 0,
    pitch: 0,
    pitchRate: 0,
    // The plane of the road as the suspension last saw it.
    plane: null,
    rpm: 1050,
    // Turbine speed as a share of the speed at which the wastegate opens,
    // and the boost it makes as a share of full boost.
    turbo: 0,
    boost: 0,
    // Strength of the anti-lag system while it is firing, else 0.
    antilag: 0,
    // Boost that was in the pipes when the throttle last snapped shut. The
    // sound engine plays it as wastegate flutter and clears it.
    dump: 0,
    open: false,
    gear: 1,
    shift: 0,
    spin: 0,
    braking: false,
    reverseTime: 0,
    near: road.nearest(x, z),
    camera: yaw,
    wheels,
  };
}

// Engine and driveline. The gear table gives the road speed of each gear at
// the redline, which fixes its ratio for this wheel size.
const redline = 7600,
  idle = 1000,
  rads = TAU / 60,
  engineInertia = 0.14,
  wheelInertia = 1.1,
  // Limited-slip couplings, N·m per rad/s of speed difference. The axle
  // differentials are 1.5-way: drive torque on their ramps clamps the plates,
  // and off the throttle little more than the preload is left, so each wheel
  // is free to follow its own path into a corner. `axleRamp` is the engine
  // torque in N·m that clamps them fully.
  axleLock = 45,
  axleCoast = 8,
  axleRamp = 40,
  centreLock = 90,
  // Share of the brake torque that goes to the front axle, unless the car
  // gives its own as `brakes`.
  brakeBias = 0.7,
  handbrakeTorque = 2600,
  substeps = 4;
const curve = [
  [1000, 0.55],
  [2500, 0.8],
  [3500, 1],
  [5500, 1],
  [6500, 0.92],
  [7600, 0.78],
];
// The workshop. A tune is a number of whole steps away from the stock part or
// setting, one per item, kept per car id in `tunes`. Zero is stock, so an
// empty tune is the stock car. `build` turns a car and its tune into the car
// the simulation drives. Nothing here acts on the car except through the
// masses, stiffnesses, torques and angles the stock car is already made of.
const tunes = {};
const degree = PI / 180,
  // Limited-slip couplings, as `axleLock` and `axleCoast` above. A two-way
  // locks nearly as hard off the throttle; a welded one never lets go.
  diffKinds = [
    { name: 'OPEN', lock: 3, coast: 3 },
    { name: 'LSD 1.5-WAY', lock: axleLock, coast: axleCoast },
    { name: 'LSD 2-WAY', lock: 110, coast: 80 },
    { name: 'WELDED', lock: 2e4, coast: 2e4 },
  ],
  centreKinds = [
    { name: 'OPEN', lock: 10 },
    { name: 'VISCOUS', lock: centreLock },
    { name: 'LOCKED', lock: 900 },
  ],
  // Turbochargers, against the one the car came with: peak torque at full
  // boost, the exhaust energy needed to hold it and the turbine's inertia.
  turboSizes = [
    { name: 'SMALL QUICK-SPOOL', power: 0.93, threshold: 0.75, lag: 0.6 },
    { name: 'STOCK', power: 1, threshold: 1, lag: 1 },
    { name: 'BIG', power: 1.15, threshold: 1.2, lag: 1.45 },
    { name: 'HUGE', power: 1.32, threshold: 1.4, lag: 2 },
  ],
  // The same for an engine that never had one.
  turboKits = [
    { name: 'NONE' },
    { name: 'TURBO KIT', power: 1.3, threshold: 0.4, lag: 0.3 },
    { name: 'BIG TURBO KIT', power: 1.6, threshold: 0.52, lag: 0.48 },
  ],
  engineBuilds = [
    { name: 'STOCK', power: 1 },
    { name: 'PORTED HEAD', power: 1.07 },
    { name: 'FORGED BUILD', power: 1.15 },
    { name: 'RACE BUILD', power: 1.25 },
  ],
  exhausts = [
    { name: 'STOCK', power: 1, lag: 1 },
    { name: 'SPORT', power: 1.03, lag: 0.93 },
    { name: 'STRAIGHT PIPE', power: 1.05, lag: 0.86 },
  ],
  shells = ['STOCK', 'STRIPPED', 'LIGHTWEIGHT', 'BARE SHELL'],
  springRates = ['SOFT', 'COMPLIANT', 'STOCK', 'FIRM', 'STIFF', 'RIGID'];
const tunePlus = (n, unit) => (n ? (n > 0 ? '+' : '') + n + unit : 'STOCK'),
  boosted = (car, v) => !!car.turbo || v.turbo > 0,
  drivesFront = (car) => (car.drive ?? 'AWD') !== 'RWD',
  drivesRear = (car) => (car.drive ?? 'AWD') !== 'FWD',
  drivesBoth = (car) => (car.drive ?? 'AWD') === 'AWD';
// `lo` and `hi` bound the steps, `text` names a step given the built car,
// `when` says whether the car has the part at all.
const styling = [
  ['aero', 'BODY KIT', ['STOCK', 'STREET', 'CIRCUIT'], 'DEEP SIDE SKIRTS AND A FRONT LIP. CIRCUIT ADDS A SPLITTER AND REAR DIFFUSER'],
  ['arches', 'OVERFENDERS', ['STOCK', 'PAINTED', 'SATIN BLACK'], 'FLARED ARCHES FOLLOW EACH WHEEL OPENING. SET WHEEL SPACING IN GEOMETRY'],
  ['hood', 'BONNET', ['STOCK', 'CARBON'], 'EXPOSED CARBON BETWEEN THE FRONT WINGS'],
  ['wing', 'REAR SPOILER', ['STOCK', 'DELETE', 'DUCKTAIL', 'GT WING'], 'REMOVE THE FACTORY SPOILER OR FIT A NEW ONE TO THE REAR DECK'],
  ['rims', 'WHEELS', ['STOCK', 'BRONZE 6', 'WHITE 5', 'SILVER MESH'], 'DEEP RIMS WITH SIX SPOKES, FIVE SPOKES OR A SPLIT SPOKE PATTERN'],
];
const tuneItems = [
  ...styling.map(([key, name, choices, note]) => ({
    page: 'STYLING', key, name, note, lo: 0, hi: choices.length - 1,
    text: (v) => choices[v],
    when: (car) => classOf(car) === 'JDM',
  })),
  {
    page: 'ENGINE',
    key: 'engine',
    name: 'ENGINE',
    lo: 0,
    hi: 3,
    text: (v) => engineBuilds[v].name,
    note: 'MORE POWER AT THE TOP, LESS LOW DOWN, A LUMPIER IDLE',
  },
  {
    page: 'ENGINE',
    key: 'turbo',
    name: 'TURBO',
    lo: (car) => (car.turbo ? -1 : 0),
    hi: 2,
    text: (v, rig, car) => (car.turbo ? turboSizes[v + 1] : turboKits[v]).name,
    note: 'A BIGGER TURBINE MAKES MORE, LATER, ALL AT ONCE',
  },
  {
    page: 'ENGINE',
    key: 'boost',
    name: 'BOOST PRESSURE',
    lo: -2,
    hi: 4,
    when: boosted,
    text: (v) => 100 + 10 * v + ' %',
    note: 'MORE TORQUE ON BOOST. IT NEEDS MORE REVS TO HOLD',
  },
  {
    page: 'ENGINE',
    key: 'antilag',
    name: 'ANTI-LAG',
    lo: (car) => (car.turbo?.antilag ? -1 : 0),
    hi: (car) => (car.turbo?.antilag ? 1 : 2),
    when: boosted,
    text: (v, rig) => (rig.turbo.antilag ? Math.round(rig.turbo.antilag * 100) + ' %' : 'OFF'),
    note: 'KEEPS THE TURBINE SPINNING OFF THE THROTTLE',
  },
  {
    page: 'ENGINE',
    key: 'exhaust',
    name: 'EXHAUST',
    lo: 0,
    hi: 2,
    text: (v) => exhausts[v].name,
    note: 'LESS BACK PRESSURE: A LITTLE POWER, A QUICKER TURBINE, LOUD',
  },
  {
    page: 'DRIVELINE',
    key: 'final',
    name: 'FINAL DRIVE',
    lo: -4,
    hi: 4,
    text: (v, rig) => Math.round(rig.gears.at(-1)) + ' KM/H' + (v ? (v > 0 ? '  LONG' : '  SHORT') : ''),
    note: 'SHORT GEARS PULL HARDER, LONG GEARS RUN FASTER',
  },
  {
    page: 'DRIVELINE',
    key: 'diffFront',
    name: 'FRONT DIFF',
    lo: -1,
    hi: 2,
    when: drivesFront,
    text: (v) => diffKinds[v + 1].name,
    note: 'A TIGHT FRONT DIFF PULLS OUT OF CORNERS BUT PUSHES IN',
  },
  {
    page: 'DRIVELINE',
    key: 'centre',
    name: 'CENTRE DIFF',
    lo: -1,
    hi: 1,
    when: drivesBoth,
    text: (v) => centreKinds[v + 1].name,
    note: 'HOW HARD THE TWO AXLES ARE TIED TOGETHER',
  },
  {
    page: 'DRIVELINE',
    key: 'diffRear',
    name: 'REAR DIFF',
    lo: -1,
    hi: 2,
    when: drivesRear,
    text: (v) => diffKinds[v + 1].name,
    note: 'LOCKED REAR WHEELS BREAK AWAY TOGETHER AND HOLD A SLIDE',
  },
  {
    page: 'DRIVELINE',
    key: 'split',
    name: 'TORQUE SPLIT',
    lo: (car) => -min(4, floor((car.frontTorque - 0.1) / 0.05 + 1e-6)),
    hi: 4,
    when: drivesBoth,
    text: (v, rig) => Math.round(rig.frontTorque * 100) + ' / ' + Math.round(100 - rig.frontTorque * 100),
    note: 'SHARE OF THE TORQUE SENT TO THE FRONT AND REAR AXLES',
  },
  {
    page: 'CHASSIS',
    key: 'weight',
    name: 'WEIGHT',
    lo: 0,
    hi: 3,
    text: (v, rig) => shells[v] + '  ' + Math.round(rig.mass) + ' KG',
    note: 'SEATS, GLASS AND TRIM OUT. THE ENGINE STAYS AS STRONG',
  },
  {
    page: 'CHASSIS',
    key: 'bias',
    name: 'WEIGHT BIAS',
    lo: -3,
    hi: 3,
    text: (v, rig) => Math.round(rig.frontShare * 100) + ' % FRONT',
    note: 'BALLAST MOVED ALONG THE CAR. A LIGHT TAIL STEPS OUT',
  },
  {
    page: 'CHASSIS',
    key: 'ride',
    name: 'RIDE HEIGHT',
    lo: -3,
    hi: 3,
    text: (v) => tunePlus(v * 10, ' MM'),
    note: 'A LOWER CAR MOVES LESS WEIGHT ONTO ITS OUTER TYRES',
  },
  {
    page: 'CHASSIS',
    key: 'springs',
    name: 'SPRINGS + DAMPERS',
    lo: -2,
    hi: 3,
    text: (v) => springRates[v + 2],
    note: 'STIFF MOVES THE WEIGHT AT ONCE. SOFT GIVES YOU TIME',
  },
  {
    page: 'CHASSIS',
    key: 'roll',
    name: 'ANTI-ROLL BARS',
    lo: -4,
    hi: 4,
    text: (v) => (v ? (v > 0 ? 'FRONT +' : 'REAR +') + abs(v) : 'STOCK'),
    note: 'THE STIFFER END TAKES THE LOAD AND SLIDES FIRST',
  },
  {
    page: 'GEOMETRY',
    key: 'trackFront',
    name: 'FRONT WHEEL SPACING',
    lo: -2,
    hi: 5,
    text: (v, rig) => Math.round(rig.trackFront * 1000) + ' MM',
    note: 'A WIDER AXLE LEANS LESS ON ITS OUTER TYRE AND GRIPS MORE',
  },
  {
    page: 'GEOMETRY',
    key: 'trackRear',
    name: 'REAR WHEEL SPACING',
    lo: -2,
    hi: 5,
    text: (v, rig) => Math.round(rig.trackRear * 1000) + ' MM',
    note: 'A NARROW REAR GIVES UP EARLIER THAN A WIDE FRONT',
  },
  {
    page: 'GEOMETRY',
    key: 'lock',
    name: 'STEERING ANGLE',
    lo: -2,
    hi: 5,
    text: (v, rig) => Math.round(rig.lock / degree) + ' DEG',
    note: 'MORE LOCK TURNS TIGHTER AND CATCHES A DEEPER SLIDE',
  },
  {
    page: 'GEOMETRY',
    key: 'ackermann',
    name: 'ACKERMANN',
    lo: 0,
    hi: 4,
    text: (v) => (v ? 25 * v + ' %' : 'PARALLEL'),
    note: 'THE INNER WHEEL TURNS FURTHER, SO TIGHT TURNS SCRUB LESS',
  },
  {
    page: 'GEOMETRY',
    key: 'toeFront',
    name: 'FRONT TOE',
    lo: -4,
    hi: 4,
    text: (v) => (v ? (abs(v) / 2).toFixed(1) + ' DEG ' + (v > 0 ? 'IN' : 'OUT') : 'ZERO'),
    note: 'TOE-OUT BITES INTO A CORNER. TOE-IN RUNS STRAIGHT',
  },
  {
    page: 'GEOMETRY',
    key: 'toeRear',
    name: 'REAR TOE',
    lo: -4,
    hi: 4,
    text: (v) => (v ? (abs(v) / 2).toFixed(1) + ' DEG ' + (v > 0 ? 'IN' : 'OUT') : 'ZERO'),
    note: 'TOE-IN STEADIES THE TAIL. TOE-OUT LETS IT ROTATE',
  },
  {
    page: 'BRAKES + TYRES',
    key: 'brakes',
    name: 'BRAKE FORCE',
    lo: -2,
    hi: 3,
    text: (v) => 100 + 10 * v + ' %',
    note: 'BIGGER BRAKES LOCK A WHEEL WITH LESS PEDAL',
  },
  {
    page: 'BRAKES + TYRES',
    key: 'brakeBias',
    name: 'BRAKE BIAS',
    lo: -6,
    hi: 6,
    text: (v, rig) => Math.round((rig.brakes ?? brakeBias) * 100) + ' % FRONT',
    note: 'REARWARD BIAS TURNS THE CAR IN ON THE PEDAL',
  },
  {
    page: 'BRAKES + TYRES',
    key: 'handbrake',
    name: 'HANDBRAKE',
    lo: 0,
    hi: 1,
    text: (v) => ['CABLE', 'HYDRAULIC'][v],
    note: 'A HYDRAULIC LEVER LOCKS THE REAR WHEELS AT ANY SPEED',
  },
  {
    page: 'BRAKES + TYRES',
    key: 'pressFront',
    name: 'FRONT TYRE PRESSURE',
    lo: -4,
    hi: 6,
    text: (v) => (2 + 0.1 * v).toFixed(1) + ' BAR',
    note: 'HARD TYRES ANSWER SOONER AND GRIP LESS',
  },
  {
    page: 'BRAKES + TYRES',
    key: 'pressRear',
    name: 'REAR TYRE PRESSURE',
    lo: -4,
    hi: 6,
    text: (v) => (2 + 0.1 * v).toFixed(1) + ' BAR',
    note: 'PUMP UP THE REARS TO MAKE THE TAIL SLIDE EARLIER',
  },
];
const tunePages = [...new Set(tuneItems.map((it) => it.page))];
// What a drift car usually gets: lock with some Ackermann, a wider front, a
// welded rear, a proper handbrake, a little front toe-out and hard rear tyres.
const driftSetup = { lock: 5, ackermann: 2, diffRear: 2, handbrake: 1, toeFront: -1, pressRear: 4, trackFront: 2 };
const tuneBound = (bound, car) => (typeof bound === 'function' ? bound(car) : bound);
// The tune's steps, each within its bounds and zero where the car lacks the part.
function tuneSteps(car, tune = {}) {
  const v = {};
  for (const it of tuneItems)
    v[it.key] =
      !it.when || it.when(car, v)
        ? clamp(Math.round(tune[it.key]) || 0, tuneBound(it.lo, car), tuneBound(it.hi, car))
        : 0;
  return v;
}
function build(car, tune) {
  const v = tuneSteps(car, tune),
    r = Object.create(car);
  r.steps = v;
  r.mass = car.mass * (1 - 0.035 * v.weight);
  r.inertia = (car.inertia * r.mass) / car.mass;
  r.frontShare = car.frontShare + 0.01 * v.bias;
  r.height = car.height + 0.01 * v.ride;
  // Hotter cams move the torque up the rev range.
  r.curve = curve.map(([rpm, share]) => [rpm, share * (1 + v.engine * (rpm < 3000 ? -0.05 : rpm > 6000 ? 0.04 : 0))]);
  let power = engineBuilds[v.engine].power * exhausts[v.exhaust].power,
    turbo = null;
  const size = car.turbo ? turboSizes[v.turbo + 1] : turboKits[v.turbo];
  if (car.turbo)
    turbo = { ...car.turbo, threshold: car.turbo.threshold * size.threshold, lag: car.turbo.lag * size.lag };
  else if (v.turbo) turbo = { base: 1, threshold: size.threshold, lag: size.lag, antilag: 0 };
  // An untouched turbocharger is left as the car's own.
  if (turbo && (v.turbo || v.boost || v.antilag || v.exhaust)) {
    // The engine off boost is the same engine: only the boosted share grows.
    const pressure = 1 + 0.1 * v.boost,
      gain = size.power * (turbo.base + (1 - turbo.base) * pressure);
    turbo.base = min(0.95, turbo.base / gain);
    turbo.threshold = min(0.85, turbo.threshold * pressure);
    turbo.lag *= exhausts[v.exhaust].lag;
    turbo.antilag = car.turbo?.antilag
      ? [0, car.turbo.antilag, min(1, car.turbo.antilag + 0.15)][v.antilag + 1]
      : [0, 0.45, 0.85][v.antilag];
    power *= gain;
    r.turbo = turbo;
  }
  // `power` is per kilogram: a lighter shell keeps the engine it had.
  r.power = (car.power * power * car.mass) / r.mass;
  r.gears = car.gears.map((kmh) => kmh * (1 + 0.05 * v.final));
  r.frontTorque = clamp(car.frontTorque + 0.05 * v.split, 0, 0.9);
  r.diffFront = diffKinds[v.diffFront + 1];
  r.diffRear = diffKinds[v.diffRear + 1];
  r.centre = centreKinds[v.centre + 1];
  r.stiff = 1 + 0.2 * v.springs;
  // Share of the roll stiffness moved to the front axle.
  r.rollBias = 0.04 * v.roll;
  r.trackFront = car.track + 0.02 * v.trackFront;
  r.trackRear = car.track + 0.02 * v.trackRear;
  r.track = (r.trackFront + r.trackRear) / 2;
  // Suspension. Each corner's spring is sized for the weight it carries, so
  // both ends of the car ride at the same frequency, and each damper for its
  // spring: softer as the wheel rises than as it comes back. Rates are at
  // the wheel, in N/m and N·s/m.
  const pulse = TAU * (car.springs ?? rideHz[classOf(car)]) * Math.sqrt(r.stiff);
  r.spring = [r.frontShare, 1 - r.frontShare].map((share) => ((r.mass * share) / 2) * pulse * pulse);
  r.bump = r.spring.map((k) => (2 * bumpDamping * k) / pulse);
  r.rebound = r.spring.map((k) => (2 * reboundDamping * k) / pulse);
  // Anti-roll bars. Each resists a difference in travel across its axle. As
  // delivered, the bars share the roll between the axles as the springs do,
  // so each axle resists its share of the weight. The tune moves roll
  // stiffness from one bar to the other.
  const roll = r.spring.map((k, i) => (k * (1 + 2 * barRate) * (i ? r.trackRear : r.trackFront) ** 2) / 2),
    rollFront = clamp(roll[0] / (roll[0] + roll[1]) + r.rollBias, 0.05, 0.95);
  r.bar = [rollFront, 1 - rollFront].map((share, i) =>
    max(0, ((share * (roll[0] + roll[1]) * 2) / (i ? r.trackRear : r.trackFront) ** 2 - r.spring[i]) / 2),
  );
  // Travel in metres from rest to the bump stop and to full droop. A lowered
  // car gives up the travel it was lowered by.
  r.bumpTravel = (car.travel ?? wheelTravel[classOf(car)]) + 0.01 * v.ride;
  r.droop = car.travel ?? wheelTravel[classOf(car)];
  // The body's inertia in roll and pitch, from its inertia in yaw.
  r.rollInertia = 0.26 * r.inertia;
  r.pitchInertia = 0.9 * r.inertia;
  r.lock = maxLock + 3 * degree * v.lock;
  // How far the front wheels follow their own arcs about the turn centre:
  // 0 steers them in parallel, 1 lets each roll without scrubbing.
  r.ackermann = 0.25 * v.ackermann;
  r.toeFront = 0.5 * degree * v.toeFront;
  r.toeRear = 0.5 * degree * v.toeRear;
  r.brakeForce = 1 + 0.1 * v.brakes;
  if (v.brakeBias) r.brakes = clamp((car.brakes ?? brakeBias) + 0.02 * v.brakeBias, 0.4, 0.9);
  r.handbrake = handbrakeTorque * (v.handbrake ? 1.7 : 1);
  r.pressFront = 1 + 0.05 * v.pressFront;
  r.pressRear = 1 + 0.05 * v.pressRear;
  // For the sound of it.
  r.exhaust = v.exhaust;
  r.lumpy = v.engine;
  return r;
}
// Crankshaft power at the peak, in metric horsepower.
// Suspension data. `rideHz` is the frequency at which the body rides on its
// springs and `wheelTravel` the travel either side of rest, for a gravel
// rally car and for a road car. The dampers are given as a share of critical
// damping. `barRate` is each anti-roll bar's rate as a share of its axle's
// spring rate. Past its travel a wheel meets a bump stop `stopRate` times
// stiffer than the spring.
const rideHz = { RALLY: 1.6, JDM: 1.85 },
  wheelTravel = { RALLY: 0.13, JDM: 0.08 },
  bumpDamping = 0.32,
  reboundDamping = 0.62,
  barRate = 0.35,
  stopRate = 6;
// Heave, roll and pitch of the body on its four springs, over one substep.
// `forceX` and `forceZ` are what the tyres push on the car with at the
// ground, across and along the body: they act below the centre of mass, so
// they lean the body, the springs on the loaded side shorten and that is
// what puts the weight on those tyres. Returns nothing: each wheel's `load`
// is the force its spring, damper, bar and bump stop press it down with.
function suspend(c, forceX, forceZ, h) {
  const [fl, fr, rl, rr] = c.wheels;
  for (const w of c.wheels) {
    w.bump += w.bumpRate * h;
    w.ride = c.heave + c.pitch * w.z + c.roll * w.x - w.bump;
  }
  let lift = 0,
    rollMoment = forceX * (rig.height + c.heave),
    pitchMoment = forceZ * (rig.height + c.heave);
  for (const [w, other] of [
    [fl, fr],
    [fr, fl],
    [rl, rr],
    [rr, rl],
  ]) {
    const i = w.front ? 0 : 1,
      rate = c.heaveRate + c.pitchRate * w.z + c.rollRate * w.x - w.bumpRate;
    let load = 0;
    // A wheel at full droop hangs from the body and carries nothing.
    if (w.ride < rig.droop) {
      load =
        (rig.mass * gravity * (i ? 1 - rig.frontShare : rig.frontShare)) / 2 -
        rig.spring[i] * w.ride -
        // A blown damper has lost its oil: the spring is left to bounce.
        (rate < 0 ? rig.bump[i] : rig.rebound[i]) * (1 - 0.85 * w.damper) * rate -
        rig.bar[i] * (w.ride - min(other.ride, rig.droop));
      if (w.ride < -rig.bumpTravel) load += stopRate * rig.spring[i] * (-rig.bumpTravel - w.ride);
    }
    w.load = max(0, load);
    lift += w.load;
    rollMoment += w.load * w.x;
    pitchMoment += w.load * w.z;
  }
  c.heaveRate += (lift / rig.mass - gravity) * h;
  c.rollRate += (rollMoment / rig.rollInertia) * h;
  c.pitchRate += (pitchMoment / rig.pitchInertia) * h;
  c.heave += c.heaveRate * h;
  c.roll += c.rollRate * h;
  c.pitch += c.pitchRate * h;
  // The floor of the car meets the road a little past the bump stops.
  const floor = -rig.bumpTravel - 0.03;
  if (c.heave < floor) {
    c.heave = floor;
    c.heaveRate = max(0, c.heaveRate);
  }
}
// Crash damage. A blow reaches the parts behind the panel it lands on
// (`dentBody` in stage.js decides which) and each part then fails the way
// the real one does: the simulation carries on with what is left of it.
//   radiator  loses coolant; with too little the engine overheats, which
//             costs power and then damages the engine itself
//   turbo     intercooler, pipes and the turbocharger: boost leaks away and
//             the turbine is slower to spin up
//   engine    loses compression and misfires
//   gearbox   loses gears and changes slowly
//   exhaust   crushed: back pressure costs power at high revs and spool
// Each wheel has its own: bent suspension, a punctured tyre, a blown damper
// and a damaged brake.
const freshCorner = () => ({
  // How far the upright and arms are bent, and damping and braking lost.
  damage: 0, damper: 0, brakeLoss: 0,
  // Air left in the tyre and the share a puncture lets out each second.
  air: 1, leak: 0,
});
const freshCondition = () => ({
  parts: { radiator: 0, turbo: 0, engine: 0, gearbox: 0, exhaust: 0 },
  lostGears: [],
  lights: { front: [true, true], rear: [true, true] },
  // Share of the engine's cycles in which a cylinder fails to fire.
  misfire: 0,
  // Coolant left as a share of a full system, and its temperature in °C.
  coolant: 1,
  temp: 88,
});
// Move the condition of one car onto another: a recovery does not repair it.
function carryDamage(from, to) {
  to.parts = { ...from.parts };
  to.lostGears = from.lostGears.slice();
  to.lights = { front: from.lights.front.slice(), rear: from.lights.rear.slice() };
  to.coolant = from.coolant;
  to.temp = from.temp;
  to.wheels.forEach((w, i) => {
    const old = from.wheels[i];
    for (const key of ['damage', 'damper', 'brakeLoss', 'air', 'leak']) w[key] = old[key];
  });
}
// The nearest gear above (`dir` 1) or below (-1) `gear` that the box still
// has, or 0 if there is none.
function gearFrom(c, gear, dir) {
  for (let g = gear + dir; g >= 1 && g < rig.gears.length; g += dir) if (!c.lostGears.includes(g)) return g;
  return 0;
}
// A blow to the gearbox breaks the gear that was carrying the load, or the
// one next to it. The box always keeps two forward gears.
function breakGear(c) {
  const left = rig.gears.length - 1 - c.lostGears.length;
  if (left <= 2) return 0;
  const gear = c.gear && !c.lostGears.includes(c.gear) ? c.gear : gearFrom(c, c.gear, 1) || gearFrom(c, c.gear, -1);
  if (gear) c.lostGears.push(gear);
  return gear;
}
const ambient = 20,
  // °C per second the engine heats its coolant by at full power, and the
  // share of the coolant's excess over the air that a whole radiator sheds
  // each second at speed. They balance a little under 100 °C.
  heating = 2.6,
  shedding = 0.033,
  // Above `tempHot` the engine pulls timing and loses power; above `tempCooking` it
  // is being damaged.
  tempHot = 108,
  tempCooking = 118;
// Cooling, over one tick. `load` is the power the engine is making as a
// share of its peak.
function cool(c, load, dt) {
  if (!setup.damage) return;
  const p = c.parts;
  // A holed radiator empties in half a minute, a weeping one over a stage.
  c.coolant = max(0, c.coolant - (p.radiator / 30) * dt);
  // The thermostat opens from 80 °C. Air through the core comes from the
  // car's speed, with the fan at a standstill. The system has some coolant
  // in reserve; with none, only the air over the block itself sheds heat.
  const flow = 0.4 + 0.6 * clamp(abs(c.speed) / 25, 0, 1),
    carry = max(0.15, min(1, 1.25 * c.coolant) * clamp((c.temp - 80) / 10, 0, 1)) * flow;
  c.temp = min(140, c.temp + (heating * (0.06 + 0.94 * load) - shedding * carry * (c.temp - ambient)) * dt);
  if (c.temp > tempCooking) p.engine = min(1, p.engine + ((c.temp - tempCooking) / 2000) * dt);
}
const horsepower = (r) => (r.power * r.mass) / 735.5;
const gearRatio = (gear) => ((gear ? 1 : -1) * redline * rads * rig.radius * 3.6) / rig.gears[gear];
// Crankshaft torque in N·m. `power` is the peak output in W per kg of car,
// made at full boost. `antilag` is the strength of the anti-lag system while
// it fires.
function engineTorque(rpm, throttle, boost = 1, antilag = 0) {
  const peak = (rig.power * rig.mass) / 626.2,
    curve = rig.curve;
  let shape = curve[0][1];
  for (let i = 1; i < curve.length; i++)
    if (rpm > curve[i - 1][0])
      shape = mix(curve[i - 1][1], curve[i][1], min(1, (rpm - curve[i - 1][0]) / (curve[i][0] - curve[i - 1][0])));
  // Pumping and friction losses brake the car through the driven wheels.
  // Anti-lag holds the throttle ajar to feed the fire in the manifold, so the
  // engine pumps against less vacuum and brakes the car less.
  const friction = peak * (0.05 + (0.11 * rpm) / redline) * (1 - 0.35 * antilag);
  // The limiter cuts the fuel.
  throttle *= clamp((redline + 150 - rpm) / 150, 0, 1);
  // Cylinder filling, and so torque, follows the pressure in the manifold.
  const fill = mix(rig.turbo?.base ?? 1, 1, boost);
  return throttle * (peak * shape * fill + friction) - friction;
}
const // Off the throttle the turbine coasts down against the compressor.
  coastDown = 0.9,
  // Engine speed below which the anti-lag system stops firing.
  antilagFloor = 2600;
// Turbocharger. The exhaust drives a turbine whose speed sets the boost, and
// the boost feeds the engine more air, which makes more exhaust: that loop is
// the lag and then the surge. `loaded` is false while the clutch is open and
// the engine revs against nothing.
function spool(c, rpm, throttle, loaded, dt) {
  // A naturally aspirated engine has no turbine to spin or boost to dump.
  if (!rig.turbo) {
    c.turbo = c.boost = c.antilag = c.dump = 0;
    return;
  }
  const t = rig.turbo,
    rev = rpm / redline;
  // Exhaust energy reaching the turbine, relative to what holds full boost.
  // The wastegate bleeds off anything beyond that.
  // A damaged turbocharger drags on its bearings and a crushed exhaust holds
  // the gas back: both are slower to spin the turbine up.
  const hurt = c.parts.turbo,
    drag = (1 + 1.5 * hurt) * (1 + 0.8 * c.parts.exhaust);
  let target = min(1, (rev * throttle * (0.5 + 0.5 * c.boost) * (loaded ? 1 : 0.35)) / t.threshold),
    tau = target > c.turbo ? (t.lag * drag) / (0.35 + rev) : coastDown;
  // Anti-lag: off the throttle, and on the start line with the clutch open,
  // the ignition is retarded and air is fed past the throttle so the charge
  // burns in the exhaust manifold and keeps the turbine spinning.
  const firing = t.antilag > 0 && rpm > antilagFloor && (throttle < 0.2 || (!loaded && throttle > 0.5));
  c.antilag = firing ? t.antilag : 0;
  if (firing) {
    const held = t.antilag * clamp((rpm - 2000) / 1500, 0, 1);
    if (held > target) {
      target = held;
      if (held > c.turbo) tau = 0.3;
    }
  }
  // Past a leak the turbocharger itself is failing: the bearings go, the
  // wheels touch the housing and the turbine stops, anti-lag or not.
  const seized = clamp((hurt - 0.6) / 0.2, 0, 1);
  if (seized) {
    target *= 1 - seized;
    if (target < c.turbo) tau = coastDown * (1 - 0.8 * seized);
  }
  c.turbo += (target - c.turbo) * (1 - exp(-dt / tau));
  // Compressor pressure rises with the square of its speed.
  // A split pipe or holed intercooler lets most of it out before the engine.
  c.boost = c.turbo * c.turbo * (1 - 0.85 * hurt);
  if (throttle > 0.5) c.open = true;
  else if (throttle < 0.2 && c.open) {
    c.open = false;
    if (c.boost > 0.3) c.dump = c.boost;
  }
}

function drive(c, input, dt) {
  const { mass, inertia, wheelbase, radius } = rig;
  const { gas, brake, hand } = input;
  const speed = abs(c.speed),
    gearMax = rig.gears,
    maxLock = rig.lock;
  // A calibrated rim sets the rack directly, including when countersteering.
  c.steer = input.wheel ? input.steer : smooth(c.steer, input.steer, input.steer * c.steer < 0 ? 14 : 10, dt);
  let vx = c.speed * sin(c.course),
    vz = c.speed * cos(c.course);
  // Which wheels the gearbox turns. An open differential splits torque in
  // fixed shares and lets its outputs turn at different speeds.
  const frontDrive = layout === 'FWD' ? 1 : layout === 'RWD' ? 0 : rig.frontTorque;
  // The body carries on as it was going while the road under the wheels
  // rises, falls and tilts: over a crest the ground drops away from it and
  // the springs lengthen, in a dip or on landing it comes up and they
  // shorten. Roll, pitch and height are measured from the road, so a change
  // in the road is the opposite change in them.
  const plane = c.plane;
  if (plane && !c.airborne) {
    c.pitch -= c.groundPitch - plane.pitch;
    c.roll -= c.groundRoll - plane.roll;
    c.heaveRate -= c.vy - plane.vy;
  }
  c.plane = { pitch: c.groundPitch, roll: c.groundRoll, vy: c.vy };
  if (c.airborne) {
    // Off the ground the wheels drop to the end of their travel.
    c.heave = smooth(c.heave, rig.droop, 14, dt);
    c.roll = smooth(c.roll, 0, 14, dt);
    c.pitch = smooth(c.pitch, 0, 14, dt);
    c.heaveRate = c.rollRate = c.pitchRate = 0;
  }
  const a0 = cos(c.yaw),
    b0 = sin(c.yaw),
    u0 = vx * a0 - vz * b0,
    v0 = vx * b0 + vz * a0;
  // Steering assist. Once the rear axle is running wide, the centre of the
  // steering swings from straight ahead to the direction of the road just
  // ahead of the car, so the front wheels at rest point down the road
  // however far the tail is out, and the stick steers either side of that.
  // With the rear tyres tracking, the centre is straight ahead.
  const rearDrift = atan2(u0 - c.turn * (wheelbase / 2 + c.cgOffset), v0),
    ahead = wrap(road.at(c.near.index + assistAhead).yaw - c.yaw);
  // Slip angle at which the rear tyres ran out of grip on the last tick.
  let letGo = 0;
  for (const w of c.wheels) if (!w.front && w.normal) letGo += w.capacity / (w.ky * w.relax) / 2;
  const centre =
    setup.assist && letGo && c.gear
      ? clamp(ahead, -maxLock, maxLock) * clamp((abs(rearDrift) / letGo - 1) / (assistFull - 1), 0, 1) * clamp((v0 - 3) / 4, 0, 1)
      : 0;
  c.centre = input.wheel ? 0 : smooth(c.centre, centre, 12, dt);
  // Full stick is full lock, from wherever the centre is. Too much angle
  // scrubs the front tyres, as it would in the real car, and a stick has
  // none of the weight a steering wheel gains to warn of it. So at speed the
  // lock ends a little past the angle at which the front tyres let go,
  // measured from the direction the front axle is travelling: that leaves
  // room for the corner itself and for opposite lock in a slide. Only the
  // wheel angle changes, never a force.
  let lock = maxLock;
  if (!input.wheel && setup.speedLock && v0 > lockSlow) {
    let frontGo = 0;
    for (const w of c.wheels) if (w.front && w.normal) frontGo += w.capacity / (w.ky * w.relax) / 2;
    const frontDrift = atan2(u0 + c.turn * (wheelbase / 2 - c.cgOffset), v0);
    // Steering further into a slide than straight ahead gains nothing, so
    // on that side the lock stays at the tyres' own angle.
    if (frontGo)
      lock = mix(
        maxLock,
        clamp(Math.sign(c.steer) * frontDrift + lockSlip * frontGo, lockSlip * frontGo, maxLock),
        clamp((v0 - lockSlow) / lockBlend, 0, 1),
      );
  }
  c.lock = input.wheel ? maxLock : smooth(c.lock ?? maxLock, lock, 10, dt);
  const steerAngle = mix(c.centre, Math.sign(c.steer) * c.lock, abs(c.steer));
  const kind = surfaces[surfaceOf(road)],
    friction = roadFriction(tyre, road),
    referencePatch = patchLength(radius, 3000 / radialRate),
    quarter = (mass * gravity) / 4;
  let shaftSpeed = 0;
  for (const w of c.wheels) {
    // Only the part of this tyre beyond the gravel shoulder touches grass.
    const ground = road.nearest(c.x + a0 * w.x + b0 * w.z, c.z + a0 * w.z - b0 * w.x);
    w.grass = clamp(0.5 + (ground.d - (ground.width ?? road.width) - road.shoulder) / tyre.width, 0, 1);
    // The ground under this wheel, which it reaches by the end of the tick.
    // A punctured tyre goes down, and the corner sinks onto it.
    w.air = max(0, w.air - w.leak * dt);
    const height =
      relief(c.x + a0 * w.x + b0 * w.z, c.z + a0 * w.z - b0 * w.x) * mix(kind.rough, surfaces.VERGE.rough, w.grass) - 0.06 * (1 - w.air);
    w.bump ??= height;
    w.bumpRate = (height - w.bump) / dt;
    // The load is what the suspension pressed the wheel down with last tick.
    if (c.airborne) w.normal = 0;
    w.load = w.pressed = 0;
    // Loaded rubber gains grip at a diminishing rate.
    const loadFactor = clamp(1 + tyre.load * (1 - w.normal / quarter), 1 - tyre.load, 1.1);
    // The most the contact patch can transmit before it lets go. Loose
    // verges stay worse than the road.
    // A harder tyre stands on a shorter patch: it grips less, its carcass is
    // stiffer, it renews its patch sooner and it rolls more freely.
    // A tyre that has lost its air is that much softer again, and below half
    // its pressure the carcass folds and the car comes down onto the rim.
    const hard = tyreHardness(w),
      flat = clamp(1 - w.air / 0.5, 0, 1),
      patch = (hard > 1 ? 1 - 0.35 * (hard - 1) : 1 + 0.1 * (1 - hard)) * (1 - 0.55 * flat);
    w.capacity = w.normal * loadFactor * patch * mix(friction, vergeGrip * (road.grip ?? 1) * tyre.verge, w.grass);
    w.slideRatio = mix(kind.slide, surfaces.VERGE.slide, w.grass);
    // Tyre and ground deform in series.
    const shear = 1 / mix(1 / kind.shear, 1 / surfaces.VERGE.shear, w.grass);
    w.kx = 1 / (1 / (tyre.kx * hard) + 1 / shear);
    w.ky = lateralStiffness / (1 / (tyre.ky * hard) + 1 / shear);
    // Pressure shortens the footprint and stiffens the carcass. Keep a
    // finite renewal distance even as the last bit of load comes off.
    const footprint = patchLength(radius, tyreSquash(w, hard)) / referencePatch;
    w.relax = tyre.relax * max(Math.sqrt(0.15), footprint) / Math.sqrt(hard);
    // Slip, as a share of its speed, at which this tyre's patch lets go.
    w.peak = w.capacity / (w.kx * w.relax);
    w.resistance = w.normal * radius * (tyre.rolling / hard + mix(kind.drag, surfaces.VERGE.drag, w.grass));
    // A bent upright adds toe-out and drag. The rear wheels steer the
    // chassis too, so a damaged rear corner needs less toe change.
    w.capacity *= 1 - 0.38 * w.damage;
    w.resistance += w.normal * radius * 0.045 * w.damage;
    w.angle = (w.toe ?? 0) + w.side * (w.front ? 0.044 : 0.023) * w.damage;
    if (w.front)
      w.angle +=
        rig.ackermann && abs(steerAngle) > 1e-4
          ? mix(steerAngle, Math.atan(wheelbase / (wheelbase / Math.tan(steerAngle) - w.x)), rig.ackermann)
          : steerAngle;
    w.share = 0.5 * (w.front ? frontDrive : 1 - frontDrive);
    if (w.omega === null) {
      const cs = cos(w.angle),
        sn = sin(w.angle);
      w.omega = ((v0 - c.turn * w.x) * cs + (u0 + c.turn * w.z) * sn) / radius;
    }
    shaftSpeed += w.share * w.omega;
  }
  // Gearbox. A spin must never select reverse. Only change direction at rest.
  const gated = Number.isInteger(input.gate);
  c.reverseTime = !gated && brake > 0.08 && !gas && !hand && speed < 0.05 ? c.reverseTime + dt : 0;
  if (c.reverseTime > 0.32) c.gear = 0;
  else if (!gated && !c.gear && speed < 0.05 && (gas || !brake)) c.gear = gearFrom(c, 0, 1);
  c.shift = max(0, c.shift - dt);
  // The box follows the engine, but holds its gear on the limiter while the
  // driven wheels are spinning far ahead of the road. It only changes down
  // once the car itself has slowed, or locked wheels would select first
  // at speed.
  const shaftKmh = abs(shaftSpeed) * radius * 3.6,
    fastest = max(shaftKmh, speed * 3.6),
    // The gears either side of this one that the box still has.
    upper = c.gear ? gearFrom(c, c.gear, 1) : 0,
    lower = c.gear ? gearFrom(c, c.gear, -1) : 0,
    // A damaged box baulks at every change.
    baulk = 1 + 1.5 * c.parts.gearbox;
  // Between gates (or in an unavailable gear) the clutch is open. Keep the
  // last gear for the sign of velocity until it is safe to change direction.
  const wasNeutral = c.neutral;
  c.neutral = false;
  if (gated) {
    const g = input.gate;
    if (g < 0 || g >= gearMax.length || c.lostGears.includes(g) ||
        (!!g !== !!c.gear && speed >= 0.05) || (g !== c.gear && fastest >= gearMax[g] * 1.04)) {
      c.neutral = true;
    } else if (g !== c.gear || wasNeutral) {
      c.gear = g;
      c.shift = 0.08 * baulk;
    }
  } else if (c.gear && c.lostGears.includes(c.gear)) {
    // The gear it was in has just broken: it drops into the next one down,
    // or up if that would send the engine past the limiter.
    c.gear = lower && fastest < gearMax[lower] * 1.04 ? lower : upper || lower;
    c.shift = 0.13 * baulk;
  } else if (setup.manual) {
    // Sequential box: one gear per request. A change down that would send
    // the engine well past the limiter is refused, as the box's lockout would.
    if (input.up && upper) {
      c.gear = upper;
      c.shift = 0.13 * baulk;
    } else if (input.down && lower && fastest < gearMax[lower] * 1.04) {
      c.gear = lower;
      c.shift = 0.08 * baulk;
    }
  } else if (c.gear && !c.shift) {
    if (upper && shaftKmh > gearMax[c.gear] * 0.96 && speed * 3.6 > gearMax[c.gear] * 0.55) {
      c.gear = upper;
      c.shift = 0.13 * baulk;
    } else if (lower && fastest < gearMax[lower] * 0.76) {
      c.gear = lower;
      c.shift = 0.08 * baulk;
    }
  }
  const power = gated || c.gear ? gas : brake,
    stop = gated || c.gear ? brake : gas;
  c.braking = stop > 0.05 || !!hand;
  const ratio = gearRatio(c.gear),
    // The ignition is cut while the dogs engage.
    throttle = power * (c.shift > 0.04 ? 0.24 : 1),
    // The driver dips the clutch for a handbrake start, and whenever the
    // handbrake would otherwise stall an engine that drives the rear axle.
    clutch = c.neutral || (hand && (speed < 1 || frontDrive === 0)) ? 1 : input.clutch || 0,
    declutched = clutch === 1,
    // Below this engine speed the clutch slips to keep the engine alive.
    launch = (idle + power * 2800) * rads;
  const brakeTorque = stop * mass * 10.2 * radius * 0.5 * rig.brakeForce,
    brakeFront = rig.brakes ?? brakeBias,
    h = dt / substeps;
  let sumX = 0,
    sumZ = 0,
    slip = 0,
    engineSpeed = idle * rads,
    driving = false,
    work = 0;
  // What the engine has left. Lost compression costs torque everywhere, a
  // crushed exhaust chokes it at high revs, and an engine that is too hot
  // pulls its timing back.
  const worn = c.parts.engine,
    health =
      (1 - 0.4 * worn) *
      (1 - 0.15 * c.parts.exhaust * clamp(c.rpm / redline, 0, 1)) *
      (1 - 0.3 * clamp((c.temp - tempHot) / 20, 0, 1)),
    // Share of the engine's cycles in which a cylinder fails to fire.
    missing = 0.5 * clamp((worn - 0.2) / 0.8, 0, 1);
  c.misfire = missing;
  for (let n = 0; n < substeps; n++) {
    const a = cos(c.yaw),
      b = sin(c.yaw);
    // Velocity at the centre of mass, expressed along the body axes.
    let u = vx * a - vz * b,
      v = vx * b + vz * a;
    let shaft = 0;
    for (const w of c.wheels) shaft += w.share * w.omega;
    shaft *= ratio;
    // Engine torque at the gearbox input, and the engine inertia the wheels
    // have to turn while the clutch is locked.
    let torque = 0,
      reflected = 0;
    if (declutched) engineSpeed = (idle + power * 5600) * rads;
    else if (shaft < launch) {
      engineSpeed = launch;
      torque = max(0, engineTorque(launch / rads, throttle, c.boost, c.antilag));
    } else {
      engineSpeed = shaft;
      torque = engineTorque(shaft / rads, throttle, c.boost, c.antilag);
      reflected = engineInertia * ratio * ratio;
    }
    // Blend the normal launch clutch into free revs as the pedal goes down.
    if (clutch && !declutched) {
      torque *= 1 - clutch;
      reflected *= 1 - clutch;
      engineSpeed = mix(engineSpeed, (idle + power * 5600) * rads, clutch);
    }
    // Damage takes from the torque the engine makes, never from engine
    // braking or the clutch's reflected inertia. The fuel is burnt all the
    // same, so the heat is that of the whole engine.
    c.crank += engineSpeed * h;
    if (torque > 0) {
      // Traction control cuts the ignition: less torque and less fuel burnt.
      torque *= c.tc;
      work += torque * engineSpeed;
      torque *= health;
      // One four-stroke cycle is two turns of the crank.
      if (missing && (abs(sin(floor(c.crank / (2 * TAU)) * 12.9898) * 43758.5453) % 1) < missing) torque *= 0.35;
    }
    driving = torque > 0;
    // The worst wheelspin among the driven wheels, in multiples of the slip
    // at which each lets go.
    let wheelspin = 0;
    let forceX = 0,
      forceZ = 0,
      moment = 0;
    for (const w of c.wheels) {
      const cs = cos(w.angle),
        sn = sin(w.angle);
      // Rigid body velocity at this contact, rotated into the tyre's frame.
      const ux = u + c.turn * w.z,
        vw = v - c.turn * w.x;
      const along = vw * cs + ux * sn,
        across = ux * cs - vw * sn,
        roll = w.omega * radius;
      w.travel = hypot(along, across);
      w.along = along;
      if (w.share && w.normal && w.peak)
        wheelspin = max(wheelspin, ((ratio < 0 ? along - roll : roll - along) - tcFree) / max(abs(along), abs(roll), 1) / w.peak);
      if (!w.normal) {
        w.dx = w.dy = w.sliding = w.longitudinal = w.lateral = 0;
      } else {
        // The tread at the ground moves at the wheel's surface speed, the
        // ground at the contact velocity. The difference stretches the tyre,
        // and rolling feeds unstretched rubber into the patch.
        const sx = roll - along,
          sy = -across,
          rate = abs(roll) / w.relax,
          decay = exp(-rate * h),
          gain = rate * h < 1e-6 ? h : (1 - decay) / rate;
        const px = w.dx,
          py = w.dy;
        w.dx = px * decay + sx * gain;
        w.dy = py * decay + sy * gain;
        // Spring force of the stretched tyre, with the rubber's own damping.
        const ex = w.kx * w.dx,
          ey = w.ky * w.dy;
        let fx = ex + (520 * (w.dx - px)) / h,
          fy = ey + (2400 * (w.dy - py)) / h;
        // Friction holds the patch until the tyre pulls harder than the
        // ground can hold. A sliding patch grips less than a stuck one.
        const hold = w.capacity * (w.slideRatio + (1 - w.slideRatio) * exp(-w.sliding / 2.5));
        const elastic = hypot(ex, ey),
          total = hypot(fx, fy);
        let sliding = 0;
        if (elastic > hold) {
          w.dx *= hold / elastic;
          w.dy *= hold / elastic;
          sliding = hypot(sx - rate * w.dx, sy - rate * w.dy);
        }
        if (total > hold) {
          fx *= hold / total;
          fy *= hold / total;
        }
        w.sliding = smooth(w.sliding, sliding, 60, h);
        w.longitudinal = fx;
        w.lateral = fy;
      }
      const bodyX = w.lateral * cs + w.longitudinal * sn,
        bodyZ = w.longitudinal * cs - w.lateral * sn;
      forceX += bodyX;
      forceZ += bodyZ;
      moment += w.z * bodyX - w.x * bodyZ;
      // The road pushes back on the wheel as hard as the tyre pushes the car.
      w.torque = w.share * ratio * torque - w.longitudinal * radius;
    }
    // Traction control: quick to cut, slower to give the torque back.
    const allowed = tcSlip[setup.tc] ?? 0,
      leave = allowed && power ? clamp(1 - (wheelspin - allowed) / (0.5 * allowed), tcFloor, 1) : 1;
    c.tc = smooth(c.tc, leave, leave < c.tc ? 70 : 14, h);
    // Limited-slip couplings resist a speed difference across each driven
    // axle and between the axles. Pulling the handbrake frees the centre.
    const [fl, fr, rl, rr] = c.wheels,
      clamped = clamp(torque / axleRamp, 0, 1);
    for (const [p, q, diff] of [
      [fl, fr, rig.diffFront],
      [rl, rr, rig.diffRear],
    ]) {
      if (!p.share) continue;
      const axle = mix(diff.coast, diff.lock, clamped);
      const t = (axle * (p.omega - q.omega)) / (1 + (axle * h * 2) / wheelInertia);
      p.torque -= t;
      q.torque += t;
    }
    if (frontDrive > 0 && frontDrive < 1 && !hand) {
      const centreLock = rig.centre.lock;
      const t =
        (centreLock * (fl.omega + fr.omega - rl.omega - rr.omega) * 0.5) / (1 + (centreLock * h) / wheelInertia);
      fl.torque -= t / 2;
      fr.torque -= t / 2;
      rl.torque += t / 2;
      rr.torque += t / 2;
    }
    // The locked clutch ties the wheels to one engine: their accelerations
    // are solved together. Brakes and rolling resistance are friction: they
    // can stop a wheel and hold it, never turn it backwards.
    let spread = 0;
    for (const w of c.wheels) spread += (w.share * w.share) / wheelInertia;
    const coupling = reflected / (1 + reflected * spread);
    const solve = () => {
      let sum = 0;
      for (const w of c.wheels) sum += (w.share * w.torque) / wheelInertia;
      for (const w of c.wheels) w.spinUp = w.torque / wheelInertia - (w.share / wheelInertia) * coupling * sum;
    };
    solve();
    for (const w of c.wheels) {
      // A damaged brake on one corner: the car pulls towards the other side.
      // Anti-lock brakes: a wheel turning slower than the road under it has
      // pressure let out of its caliper, and gets it back as it spins up
      // again. The handbrake has its own line and still locks the rear wheels.
      let through = 1;
      if (setup.abs && stop && w.normal && w.peak && abs(w.along) > absSlow) {
        const behind = (abs(w.along) - Math.sign(w.along) * w.omega * radius) / abs(w.along) / w.peak;
        through = 1 - clamp((behind - absSlip) / (absOpen - absSlip), 0, 1);
      }
      w.abs = smooth(w.abs, through, through < w.abs ? 120 : 30, h);
      const grab =
        (w.front ? brakeFront : 1 - brakeFront) * brakeTorque * (1 - w.brakeLoss) * w.abs +
        (hand && !w.front ? rig.handbrake * hand : 0);
      const most = grab + w.resistance,
        response = 1 / wheelInertia - (w.share * w.share * coupling) / (wheelInertia * wheelInertia),
        needed = -(w.omega / h + w.spinUp) / response;
      w.held = abs(needed) <= most;
      w.torque += clamp(needed, -most, most);
      w.locked = w.held && grab > 0 && w.travel > 1;
    }
    solve();
    for (const w of c.wheels) {
      w.omega = w.held ? 0 : w.omega + w.spinUp * h;
      w.spin += w.omega * h;
    }
    if (!c.airborne) {
      suspend(c, forceX, forceZ, h);
      for (const w of c.wheels) w.pressed += w.load;
    }
    // The only forces on the body are the four contacts, the slope and the air.
    const ax = forceX / mass,
      az = forceZ / mass;
    sumX += ax;
    sumZ += az;
    const drag = 1 - 0.00065 * hypot(u, v) * h;
    // Only the terrain contributes additional acceleration on a special.
    const slope = c.airborne || hypot(u, v) < 0.1 ? 0 : gravity;
    u = (u + (ax - slope * c.groundRoll) * h) * drag;
    v = (v + (az - slope * c.groundPitch) * h) * drag;
    vx = a * u + b * v;
    vz = a * v - b * u;
    c.turn += (moment * h) / inertia;
    c.x += vx * h;
    c.z += vz * h;
    c.yaw = wrap(c.yaw + c.turn * h);
  }
  c.tcLamp = c.tc < 0.9;
  c.absLamp = c.wheels.some((w) => w.abs < 0.9);
  for (const w of c.wheels) {
    slip += w.sliding;
    w.normal = w.pressed / substeps;
    w.hang = max(0, w.ride - rig.droop);
  }
  // Acceleration as the driver feels it, for the camera and the instruments.
  c.ax = smooth(c.ax, sumX / substeps, 9, dt);
  c.az = smooth(c.az, sumZ / substeps, 12, dt);
  const a = cos(c.yaw),
    b = sin(c.yaw),
    lateral = vx * a - vz * b,
    forward = vx * b + vz * a,
    sign = c.gear ? 1 : -1;
  c.speed = sign * hypot(lateral, forward);
  if (abs(c.speed) < 0.035 && abs(c.turn) < 0.035 && !driving) {
    // Parked: let the tyres relax.
    c.speed = c.turn = 0;
    c.course = c.yaw;
    for (const w of c.wheels) w.omega = w.dx = w.dy = w.sliding = 0;
  } else c.course = wrap(c.yaw + atan2(sign * lateral, sign * forward));
  for (const w of c.wheels) {
    // Split the patch displacement between tread and ground in proportion
    // to their compliance. Only the tread follows the wheel mesh.
    const hard = tyreHardness(w);
    w.squash = tyreSquash(w, hard);
    w.flexX = w.normal ? w.dy * w.ky / (lateralStiffness * tyre.ky * hard) : 0;
    w.flexZ = w.normal ? w.dx * w.kx / (tyre.kx * hard) : 0;
  }
  c.rpm = smooth(c.rpm, clamp(engineSpeed / rads, idle, redline + 300), 14, dt);
  cool(c, work / substeps / (rig.power * rig.mass), dt);
  spool(c, clamp(engineSpeed / rads, idle, redline), throttle * clamp((redline + 150 - engineSpeed / rads) / 150, 0, 1), !declutched, dt);
  c.near = road.nearest(c.x, c.z);
  c.camera = wrap(c.camera + wrap(c.course + wrap(c.yaw - c.course) * 0.36 - c.camera) * (1 - exp(-8 * dt)));
  c.spin += (c.speed * dt) / radius;
  c.slide = smooth(c.slide, clamp(slip / 16, 0, 1), 12, dt);
}
