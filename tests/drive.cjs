// Run with node tests/drive.cjs. No browser, test framework or controller needed.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../drive.js'), 'utf8');
const { road, spawn, drive, wrap, clamp, chassis, gravity, steerAxis, setup, tyres, tyreFor, roadFriction, fitted, tunes, tuneItems, tuneSteps, driftSetup, built, surfaces } =
  vm.runInNewContext(
    source +
      ';({road,spawn,drive,wrap,clamp,chassis,gravity,steerAxis,setup,tyres,tyreFor,roadFriction,fitted:()=>({tyre,layout}),tunes,tuneItems,tuneSteps,driftSetup,built:()=>rig,surfaces})',
  );
const dt = 1 / 120;
// These tests steer by road-wheel angle, so the lock is the fixed one except
// where the speed-sensitive lock is itself under test.
setup.speedLock = false;
function advance(c, ticks, controls) {
  for (let i = 0; i < ticks; i++) drive(c, { gas: 0, brake: 0, steer: 0, hand: false, ...controls }, dt);
}
assert.equal(steerAxis(0.08), 0);
assert.equal(steerAxis(-1), -1);
assert(steerAxis(0.5) > 0 && steerAxis(0.5) < 0.5);
const full = spawn(),
  half = spawn();
advance(full, 360, { gas: 1 });
advance(half, 360, { gas: 0.5 });
assert(full.speed > half.speed && half.speed > 0 && full.gear > 1);
// A full stop precedes reverse. Measure the stopping time rather than
// assuming the much shorter stopping distance of the original arcade car.
let stoppingTicks = 0;
while (full.speed > 0 && stoppingTicks++ < 400) advance(full, 1, { brake: 1 });
assert(full.speed === 0 && full.braking && full.gear > 0);
advance(full, 20, { brake: 1 });
assert.equal(full.speed, 0);
advance(full, 80, { brake: 1 });
assert(full.speed < 0 && full.gear === 0);
advance(full, 200, { gas: 1 });
assert(full.speed > 0 && full.gear === 1);

const slip = (c) => wrap(c.yaw - c.course);
function branch(c, ticks, controls) {
  const copy = structuredClone(c);
  advance(copy, ticks, controls);
  return copy;
}
function axle(c, front, field) {
  return c.wheels.filter((w) => w.front === front).reduce((sum, w) => sum + w[field], 0);
}
function moving(x = 0, yaw = 0) {
  const c = spawn(x, 0, yaw);
  c.speed = 20;
  c.gear = 3;
  // It arrives on boost, as a car already at speed would.
  c.turbo = c.boost = 1;
  return c;
}
// Same speed, steering, roll and tyre loads at the instant pedals change.
// About five degrees at the road wheels.
const steer = 0.165;
const entry = branch(moving(-2.2, -0.12), 60, { steer, gas: 0.3 });
const powered = branch(entry, 60, { steer, gas: 0.7 });
const steady = branch(entry, 60, { steer, gas: 0.28 });
const lift = branch(entry, 60, { steer });
const trail = branch(entry, 60, { steer, brake: 0.15 });
const stamped = branch(entry, 60, { steer, brake: 1 });
// The pedals move load between the axles, and friction follows the load.
for (const [a, b] of [
  [powered, steady],
  [steady, lift],
  [lift, trail],
]) {
  for (const field of ['normal', 'capacity']) {
    assert(axle(a, true, field) < axle(b, true, field));
    assert(axle(a, false, field) > axle(b, false, field));
  }
}
// Lifting or brushing the brake loads the nose and turns the car in.
// Standing on the pedal overwhelms the front tyres and it ploughs on.
assert(lift.turn > steady.turn && trail.turn > steady.turn && stamped.turn < steady.turn);
for (const c of [powered, steady, lift, trail, stamped]) {
  assert(c.wheels.every((w) => w.grass === 0));
  // The springs carry the car's weight, give or take what the bumps add and take away.
  assert(Math.abs((axle(c, true, 'normal') + axle(c, false, 'normal')) / (chassis.mass * gravity) - 1) < 0.2);
  // No tyre transmits more than its contact patch can hold.
  assert(c.wheels.every((w) => Math.hypot(w.lateral, w.longitudinal) <= w.capacity + 1e-6));
}
// Turning in from a straight at speed: the axle differentials free up off
// the throttle, so the weight on the nose turns the car harder than power does.
const approach = branch(moving(-2.2), 60, { gas: 0.4 });
const entered = {};
for (const [name, pedals] of Object.entries({ power: { gas: 0.4 }, lift: {}, trail: { brake: 0.3 } }))
  entered[name] = branch(approach, 60, { steer: 0.3, ...pedals });
assert(entered.lift.turn > entered.power.turn * 1.04 && entered.trail.turn > entered.power.turn * 1.04);
assert(Object.values(entered).every((c) => c.wheels.every((w) => w.grass === 0)));
console.log(
  'Turn-in from a straight, yaw rate at 0.5 s in deg/s (power, lift, trail)',
  Object.values(entered).map((c) => Math.round((c.turn * 180) / Math.PI)),
);
console.log(
  'AWD yaw rate at 0.5 s in deg/s (power, steady, lift, trail, full brake)',
  [powered, steady, lift, trail, stamped].map((c) => Math.round((c.turn * 180) / Math.PI)),
);

// The driven wheels move the car, and nothing else does.
// The layout is the car's own data, so the same chassis is tried as each.
const works = chassis.drive;
const launch = {};
for (const layout of ['FWD', 'RWD', 'AWD']) {
  chassis.drive = layout;
  const c = branch(spawn(), 90, { gas: 1 });
  launch[layout] = c;
  assert.equal(fitted().layout, layout);
  for (const front of [true, false]) {
    const driven = layout === 'AWD' || front === (layout === 'FWD');
    for (const w of c.wheels.filter((w) => w.front === front)) {
      const surface = w.omega * chassis.radius;
      if (driven) assert(w.longitudinal > 500 && surface > c.speed);
      // A free wheel is only dragged along: it rolls at road speed and
      // holds the car back by its rolling resistance.
      else assert(w.longitudinal < 0 && w.longitudinal > -200 && Math.abs(surface - c.speed) < 0.2);
    }
  }
}
// Two tyres cannot put down what four can, and accelerating unloads the front.
assert(launch.AWD.speed > launch.RWD.speed && launch.RWD.speed > launch.FWD.speed);
assert(launch.FWD.wheels[0].omega > launch.AWD.wheels[0].omega);
// Mid-corner power: front drive spends front grip and runs wide, rear drive
// spends rear grip and rotates.
const pushed = {};
for (const layout of ['FWD', 'RWD', 'AWD']) {
  chassis.drive = layout;
  const turnIn = branch(moving(-2.2, -0.12), 60, { steer, gas: 0.3 });
  pushed[layout] = branch(turnIn, 60, { steer, gas: 1 });
}
assert(pushed.FWD.turn < pushed.AWD.turn && pushed.AWD.turn < pushed.RWD.turn);
assert(slip(pushed.RWD) > slip(pushed.AWD) && slip(pushed.AWD) > slip(pushed.FWD));
console.log(
  'Full throttle mid-corner, yaw rate in deg/s (FWD, AWD, RWD)',
  ['FWD', 'AWD', 'RWD'].map((k) => Math.round((pushed[k].turn * 180) / Math.PI)),
);
// Brake balance is the car's data. With rear drive there is no centre
// coupling to share the front brakes' torque, so at the default balance a
// firm pedal overworks the front tyres and the car stops turning. Rear brakes
// that do more of the work leave the fronts their grip and slow the unloaded
// rear tyres, so the same pedal carries the tail round.
chassis.drive = 'RWD';
road.region = { surface: 'TARMAC', grip: 1.3 };
road.sky = { grip: 1 };
// A skid pan: no verge to run onto, and the wheels go where the stick says.
const lane = road.width;
road.width = 1e6;
setup.assist = false;
function trailed(controls = { steer: 0.14, brake: 0.7 }) {
  const c = spawn();
  c.speed = 33;
  c.gear = 3;
  c.turbo = c.boost = 1;
  advance(c, 24, { brake: controls.brake });
  advance(c, 150, controls);
  return c;
}
const noseHeavy = trailed();
chassis.brakes = 0.64;
const balanced = trailed();
// Speed-sensitive lock. At full stick and full lock the front tyres are
// turned far past the angle at which they grip, and the car ploughs on
// whatever the pedals do. With the lock shortened to suit the speed the same
// stick keeps the front tyres working, so the brake brings the tail round.
// At a crawl the lock is the full one.
const stick = { steer: 1, brake: 0.5 };
const ploughed = trailed(stick);
setup.speedLock = true;
const worked = trailed(stick),
  crawl = spawn();
crawl.speed = 3;
advance(crawl, 90, { steer: 1, gas: 0.1 });
setup.speedLock = false;
assert(Math.abs(ploughed.wheels[0].angle) > 0.5 && Math.abs(crawl.wheels[0].angle) > 0.5);
assert(worked.wheels[0].angle > 0.05 && worked.wheels[0].angle < 0.4);
assert(slip(worked) > slip(ploughed) + 0.1 && worked.turn > ploughed.turn);
console.log(
  'RWD full stick and half pedal at 119 km/h, slip angle in degrees (full lock, speed-sensitive lock)',
  [ploughed, worked].map((c) => Math.round((slip(c) * 180) / Math.PI)),
);
delete chassis.brakes;
delete road.region;
delete road.sky;
road.width = lane;
setup.assist = true;
// Back on the gravel loop, with the tyres for it.
spawn();
chassis.drive = works;
console.log(
  'RWD firm pedal into a tarmac corner, slip angle in degrees (70% front, 64% front)',
  [noseHeavy, balanced].map((c) => Math.round((slip(c) * 180) / Math.PI)),
);
assert(slip(balanced) > slip(noseHeavy) + 0.1 && balanced.turn > noseHeavy.turn);

// Tyres: the crew fits gravel tyres to the gravel loop. Anything else has
// less friction there and takes longer to stop.
assert.equal(tyreFor(road).id, 'gravel');
assert.equal(fitted().tyre.id, 'gravel');
const response = {};
for (const t of tyres) {
  setup.tyre = t.id;
  const hard = branch(moving(), 90, { brake: 1 });
  assert.equal(fitted().tyre, t);
  // The gravel tyre has grip to spare at full pedal, so a tyre only slightly
  // worse (soft gravel) stops within a few cm/s of it.
  if (t.id !== 'gravel') assert(hard.speed > response.stop - 0.05 && roadFriction(t, road) < roadFriction(tyres[0], road));
  else response.stop = hard.speed;
}
setup.tyre = 'auto';
const wetTarmac = { region: { surface: 'TARMAC', grip: 1.3 }, sky: { grip: 0.86 } },
  dryTarmac = { region: { surface: 'TARMAC', grip: 1.3 }, sky: { grip: 1 } };
assert.equal(tyreFor(dryTarmac).id, 'tarmac');
assert.equal(tyreFor(wetTarmac).id, 'wet');
assert.equal(tyreFor({ region: { surface: 'SNOW', grip: 0.62 }, sky: { grip: 0.93 } }).id, 'snow');
assert.equal(tyreFor({ region: { surface: 'MUD', grip: 0.88 }, sky: { grip: 1 } }).id, 'mud');

// Pure longitudinal braking on even ground produces zero yaw torque. The
// road's own bumps differ from one wheel track to the other, so they are
// rolled flat for this.
const bumps = Object.values(surfaces).map((kind) => kind.rough);
for (const kind of Object.values(surfaces)) kind.rough = 0;
for (const controls of [{ hand: true }, { brake: 1 }]) {
  const straight = branch(moving(), 60, controls);
  assert(straight.speed < 20 && straight.yaw === 0 && straight.turn === 0);
  // With nothing to disturb it the car only pitches, nose down, and far
  // more on the brakes than on the handbrake.
  assert(straight.roll === 0 && straight.pitch < (controls.hand ? -0.002 : -0.015));
}
{
// Suspension. At rest each wheel carries its share of the weight and the
// body sits still on its springs.
const carried = (c) => c.wheels.reduce((sum, w) => sum + w.normal, 0) / (built().mass * gravity);
const parked = spawn();
advance(parked, 120, {});
assert(Math.abs(parked.heave) < 1e-9 && Math.abs(carried(parked) - 1) < 1e-9);
assert(parked.wheels[0].normal > parked.wheels[2].normal === built().frontShare > 0.5);
// At equal load a softer sidewall flattens more and takes longer to
// renew the rubber in contact with the road.
const softTyre = structuredClone(parked);
softTyre.wheels[0].pressure = 0.8;
advance(softTyre, 1, {});
const [softWheel, standardWheel] = softTyre.wheels;
assert.equal(softWheel.normal, standardWheel.normal);
assert(softWheel.squash > standardWheel.squash && standardWheel.squash > 0);
assert(softWheel.relax > standardWheel.relax);
// On gravel only part of the sideways travel is tyre flex. The loose
// surface takes up the rest. The outside tyre carries more of the load.
const corner = branch(moving(), 60, { wheel: true, steer: 0.16, gas: 0.2 });
const [outside, inside] = corner.wheels;
assert(outside.squash > inside.squash && outside.squash > parked.wheels[0].squash);
assert(outside.flexX > 0 && outside.flexX < outside.dy);
assert(Math.abs(outside.flexZ) > 0 && Math.abs(outside.flexZ) < Math.abs(outside.dx));
assert(Math.abs(outside.ky * (1 / tyres[0].ky + 1 / surfaces.GRAVEL.shear) - 1.15) < 1e-9);
corner.airborne = true;
advance(corner, 1, {});
assert(corner.wheels.every((w) => w.squash === 0 && w.flexX === 0 && w.flexZ === 0));
// Pushed down and let go, the body comes back up past its rest height once,
// and the dampers settle it.
const pushed = spawn();
pushed.heaveRate = -0.8;
let lowest = 0,
  highest = 0,
  hardest = 0;
for (let i = 0; i < 360; i++) {
  advance(pushed, 1, {});
  lowest = Math.min(lowest, pushed.heave);
  highest = Math.max(highest, pushed.heave);
  hardest = Math.max(hardest, carried(pushed));
}
assert(lowest < -0.03 && lowest > -built().bumpTravel && hardest > 1.3);
assert(highest > 0.002 && highest < -lowest / 3 && Math.abs(pushed.heave) < 1e-4 && Math.abs(carried(pushed) - 1) < 1e-3);
// Over a crest the road falls away from under the car and the tyres go
// light. In a dip it comes up at the car and they are pressed down.
const lightest = (rate) => {
  const c = moving();
  let least = 1,
    most = 1;
  for (let i = 0; i < 60; i++) {
    c.vy += rate / 120;
    advance(c, 1, { gas: 0.2 });
    least = Math.min(least, carried(c));
    most = Math.max(most, carried(c));
  }
  return [least, most];
};
assert(lightest(-3)[0] < 0.8 && lightest(3)[1] > 1.2);
// Off the ground the wheels hang at full droop and carry nothing. Landing
// drives the body down onto its springs and into the bump stops, the tyres
// are pressed hard, and the car comes back up to rest.
const flown = moving();
advance(flown, 30, { gas: 0.2 });
flown.airborne = true;
advance(flown, 40, {});
assert(carried(flown) === 0 && flown.heave > built().droop * 0.95);
flown.airborne = false;
flown.plane.vy = -3.5;
let deepest = 0,
  thump = 0;
for (let i = 0; i < 300; i++) {
  advance(flown, 1, { gas: 0.2 });
  deepest = Math.min(deepest, flown.heave);
  thump = Math.max(thump, carried(flown));
}
assert(deepest < -built().bumpTravel && deepest >= -built().bumpTravel - 0.03 - 1e-9 && thump > 2.5);
assert(Math.abs(flown.heave) < 0.002 && Math.abs(carried(flown) - 1) < 0.02);
// Softer springs let the body lean further in the same corner, and the
// outside wheels' springs are the ones that shorten.
const lean = (springs) => {
  tunes[chassis.id] = { springs };
  const c = moving();
  advance(c, 120, { steer: 0.12, gas: 0.3 });
  delete tunes[chassis.id];
  assert(c.wheels[0].ride < 0 && c.wheels[1].ride > 0 && c.wheels[0].normal > c.wheels[1].normal);
  return c.roll;
};
const soft = lean(-2),
  stock = lean(0),
  stiff = lean(3);
assert(soft > stock * 1.3 && stock > stiff * 1.3 && stiff > 0);
spawn();
console.log(
  'Body roll at the same steering in degrees (soft, stock, rigid)',
  [soft, stock, stiff].map((r) => +((r * 180) / Math.PI).toFixed(2)),
  '· landing at 3.5 m/s: deepest',
  Math.round(-deepest * 1000),
  'mm, peak load',
  +thump.toFixed(1),
  '× weight',
);
}
Object.values(surfaces).forEach((kind, i) => (kind.rough = bumps[i]));
// Turbo: boost lags the throttle from a standstill, then reaches the wastegate.
const lagged = branch(spawn(), 24, { gas: 1 }),
  spooled = branch(spawn(), 300, { gas: 1 });
assert(lagged.boost < 0.5 && spooled.boost > 0.95 && spooled.boost <= 1);
// The same engine speed makes less torque off boost.
const cold = moving();
cold.turbo = cold.boost = 0;
assert(branch(moving(), 12, { gas: 1 }).speed > branch(cold, 12, { gas: 1 }).speed);
// Lifting off dumps the boost. Anti-lag fires and keeps the turbine spinning;
// without it the turbine coasts down, and the next throttle finds less boost.
const lifted = branch(spooled, 120, {});
assert(lifted.dump > 0.9 && lifted.antilag > 0 && lifted.turbo > 0.7);
const kept = chassis.turbo.antilag;
chassis.turbo.antilag = 0;
const coasted = branch(spooled, 120, {});
chassis.turbo.antilag = kept;
assert(coasted.antilag === 0 && coasted.turbo < 0.5);
assert(branch(lifted, 30, { gas: 1 }).speed - lifted.speed > branch(coasted, 30, { gas: 1 }).speed - coasted.speed);
// With the clutch open on the start line, anti-lag builds boost for the launch.
const staged = branch(spawn(), 240, { hand: true, gas: 1 });
assert(staged.antilag > 0 && staged.boost > 0.5);
assert.equal(branch(spawn(), 240, {}).boost, 0);
const parked = branch(spawn(), 240, { hand: true, gas: 1 });
assert.equal(parked.speed, 0);
// The handbrake stops the rear wheels turning. The fronts keep rolling.
const lock = branch(entry, 30, { steer, hand: true });
assert(lock.turn > branch(entry, 30, { steer }).turn);
for (const w of lock.wheels) {
  assert.equal(w.locked, !w.front);
  assert.equal(w.omega === 0, !w.front);
}
const released = branch(lock, 30, { steer });
assert(released.wheels.every((w) => !w.locked && w.omega > 0));
// Nothing straightens the car but the driver: opposite lock in proportion
// to the slide and the yaw rate catches it, a fixed wheel does not.
function catchSlide(gas, countersteer) {
  const c = structuredClone(lock);
  for (let i = 0; i < 117; i++)
    advance(c, 1, { gas, steer: countersteer ? clamp(-slip(c) * 3.1 - c.turn * 0.3, -1, 1) : 0 });
  return c;
}
const caught = catchSlide(0.55, true);
assert(caught.wheels.every((w) => !w.locked && w.grass === 0));
assert(Math.abs(slip(caught)) < 0.1);
assert(Math.abs(slip(catchSlide(0, true))) < 0.1);
const handsOff = catchSlide(0, false);
setup.assist = false;
assert(Math.abs(slip(catchSlide(0, false))) > 0.2);
assert(Math.abs(slip(catchSlide(0, true))) < 0.1);
setup.assist = true;
// The steering assist centres the front wheels on the direction of the
// road while the tail is out: opposite lock with the stick at rest.
const sliding = branch(lock, 20, {});
assert(sliding.centre * wrap(sliding.near.p.yaw - sliding.yaw) > 0 && sliding.wheels[0].angle * slip(sliding) < 0);
// Switching to the wheel must immediately clear both kinds of assistance.
setup.speedLock = true;
const direct = branch(sliding, 1, { wheel: true, steer: 0.001 });
assert.equal(direct.centre, 0);
assert.equal(direct.steer, 0.001);
assert.equal(branch(worked, 1, { wheel: true, steer: 1 }).lock, built().lock);
setup.speedLock = false;
assert(Math.abs(slip(handsOff)) < 0.1 && Math.abs(handsOff.centre) < 0.01);
// The stick still reaches full lock either way from that centre.
for (const side of [-1, 1]) assert(Math.abs(branch(sliding, 90, { steer: side }).wheels[0].angle - side * 0.52) < 0.02);

// Test all four corners individually at the edge, including the first
// tick before the unequal forces have had time to redistribute the load.
for (const x of [-5.35, 5.35])
  for (const direction of [-1, 1]) {
    const yaw = direction * Math.sign(x) * 0.5;
    const dry = branch(moving(0, yaw), 1, { brake: 1 });
    const edge = branch(moving(x, yaw), 1, { brake: 1 });
    edge.wheels.forEach((w, i) => {
      const wet = w.side === Math.sign(x) && w.front === (direction === 1);
      assert.equal(w.grass, Number(wet));
      if (wet) {
        const ratio = w.capacity / dry.wheels[i].capacity;
        assert(ratio > 0.48 && ratio < 0.5, 'grass keeps just under half the grip of dry gravel');
      } else assert.equal(w.capacity, dry.wheels[i].capacity);
    });
  }
const edge = road.width + road.shoulder;
const right = branch(moving(edge), 10, { brake: 1 }),
  left = branch(moving(-edge), 10, { brake: 1 });
assert(right.turn < 0 && left.turn > 0);
const grass = branch(moving(8), 45, {}),
  gravel = branch(moving(), 45, {});
assert(grass.speed < gravel.speed);
console.log('Drivetrains, turbo, tyres, rear lock, slide recovery, individual surfaces and split-grip braking passed.');

// The test driver plans for 6 m/s² lateral and 5.8 m/s² braking, eases
// the pedals and countersteers according to measured slip and yaw rate.
for (const [target, layout] of [[15], [22], [28], [34], [28, 'FWD'], [28, 'RWD']]) {
  chassis.drive = layout ?? works;
  const c = spawn();
  let total = 0,
    maxError = 0;
  for (let i = 0; i < 18000 && total < road.length; i++) {
    const { index, s } = c.near;
    const goal = road.at(index + Math.round(3 + c.speed * 0.32));
    const delta = wrap(Math.atan2(goal.x - c.x, goal.z - c.z) - c.course);
    let desired = target;
    for (let j = 0; j < 65; j += 2) {
      const bend = wrap(road.at(index + j + 5).yaw - road.at(index + j - 5).yaw);
      const radius = 22 / Math.max(0.01, Math.abs(bend));
      desired = Math.min(desired, Math.sqrt(radius * 6 + 11.6 * Math.max(0, j * 2.15 - 10)));
    }
    drive(
      c,
      {
        gas: clamp(0.24 + (desired - c.speed) * 0.42, 0, 1),
        brake: clamp((c.speed - desired - 0.7) * 0.44, 0, 1),
        steer: clamp(delta * 3.1 - slip(c) * 3.1 - c.turn * 0.3, -1, 1),
        hand: false,
      },
      dt,
    );
    const diff = c.near.s - s;
    total += diff + (diff < -road.length / 2 ? road.length : 0);
    maxError = Math.max(maxError, c.near.d);
  }
  assert(total >= road.length && maxError < road.width - 1);
  console.log(fitted().layout, 'completed loop at target', target, 'm/s. Max offset', maxError.toFixed(2), 'm');
}

// Workshop. A tune is steps away from stock, and the built car is the stock
// car's data with those steps applied.
{
  const tuned = (tune, layout) => {
    chassis.drive = layout ?? works;
    tunes[chassis.id] = tune;
    const c = spawn();
    return c;
  };
  const run = (tune, ticks, controls, layout) => {
    const c = tuned(tune, layout);
    advance(c, ticks, controls);
    return c;
  };
  const stock = run({}, 480, { gas: 1 });
  // Out-of-range and unknown steps are clamped or ignored.
  assert.equal(tuneSteps(chassis, { engine: 99, nonsense: 3, lock: -99 }).engine, 3);
  assert.equal(tuneSteps(chassis, { lock: -99 }).lock, -2);
  // Power parts and a lighter shell are quicker in a straight line.
  assert(run({ engine: 3 }, 480, { gas: 1 }).z > stock.z + 3);
  assert(run({ weight: 3 }, 480, { gas: 1 }).z > stock.z + 1);
  tuned({ weight: 3 });
  assert(Math.abs(built().power * built().mass - chassis.power * chassis.mass) < 1e-6);
  // A big turbo is slower off the line and faster once it is spinning.
  const big = tuned({ turbo: 2 }),
    small = tuned({ turbo: -1 });
  tunes[chassis.id] = { turbo: 2 };
  spawn();
  advance(big, 60, { gas: 1 });
  const bigBoost = big.boost;
  tunes[chassis.id] = { turbo: -1 };
  spawn();
  advance(small, 60, { gas: 1 });
  assert(small.boost > bigBoost);
  // Short gearing lowers the top of every gear.
  tuned({ final: -4 });
  assert(built().gears.at(-1) < chassis.gears.at(-1) * 0.85);
  // Wheel spacing moves the wheels, and over time the loads still add up to
  // the weight: bumps only move it about.
  const wide = run({ trackFront: 5, trackRear: -2, roll: 4, ride: -3 }, 60, {});
  assert(Math.abs(wide.wheels[1].x - wide.wheels[0].x - chassis.track - 0.1) < 1e-9);
  const cornering = moving();
  let carried = 0;
  for (let i = 0; i < 120; i++) {
    advance(cornering, 1, { steer: 0.3, gas: 0.4 });
    carried += (axle(cornering, true, 'normal') + axle(cornering, false, 'normal')) / 120;
  }
  assert(Math.abs(carried / (built().mass * gravity) - 1) < 0.03);
  // A stiffer front bar puts more of the transfer on the front axle.
  const outerFront = (tune) => {
    tuned(tune);
    const c = moving();
    advance(c, 90, { steer: 0.3, gas: 0.4 });
    return Math.max(c.wheels[0].normal, c.wheels[1].normal) / (c.wheels[0].normal + c.wheels[1].normal);
  };
  assert(outerFront({ roll: 4 }) > outerFront({}) && outerFront({}) > outerFront({ roll: -4 }));
  // More steering angle turns a tighter circle at walking pace.
  const circle = (tune) => {
    tuned(tune);
    const c = spawn();
    // Measured before the circle carries the car off the road.
    let sum = 0;
    for (let i = 0; i < 300; i++) {
      advance(c, 1, { steer: 1, gas: c.speed < 2 ? 0.6 : 0 });
      if (i >= 200) sum += Math.abs(c.speed / c.turn) / 100;
    }
    return sum;
  };
  const tight = circle({ lock: 5, ackermann: 4 }),
    normal = circle({}),
    wideCircle = circle({ lock: -2 });
  console.log('Turning radius at a crawl in m (45, 30, 24 degrees of lock)', [tight, normal, wideCircle].map((r) => +r.toFixed(1)));
  assert(tight < normal && normal < wideCircle);
  // Toe-in on the rear wheels is drawn on the wheels themselves.
  const toed = tuned({ toeRear: 2 });
  assert(toed.wheels[2].angle > 0 && toed.wheels[3].angle < 0);
  // A welded rear differential keeps both rear wheels at one speed in a corner.
  const spread = (tune) => {
    tuned(tune, 'RWD');
    const c = moving();
    advance(c, 120, { steer: 0.35, gas: 0.5 });
    return Math.abs(c.wheels[2].omega - c.wheels[3].omega);
  };
  const open = spread({ diffRear: -1 }),
    welded = spread({ diffRear: 2 });
  console.log('Rear wheel speed difference in a corner in rad/s (open, welded)', [open, welded].map((r) => +r.toFixed(2)));
  assert(welded < 1.5 && open > welded * 10);
  // Hard rear tyres let the tail go earlier.
  const tail = (tune) => {
    tuned(tune, 'RWD');
    const c = moving();
    advance(c, 150, { steer: 0.4, gas: 0.6 });
    return Math.abs(slip(c));
  };
  assert(tail({ pressRear: 6 }) > tail({}));
  // Every item at either end of its range, on every layout, still drives.
  for (const layout of ['FWD', 'RWD', 'AWD'])
    for (const end of ['lo', 'hi']) {
      chassis.drive = layout;
      const tune = {};
      for (const it of tuneItems) tune[it.key] = typeof it[end] === 'function' ? it[end](chassis) : it[end];
      const c = run(tune, 240, { gas: 1 }, layout);
      advance(c, 240, { gas: 0.6, steer: 0.5 });
      advance(c, 120, { brake: 1, steer: -1, hand: true });
      for (const k of ['x', 'z', 'yaw', 'speed', 'turn', 'rpm']) assert(Number.isFinite(c[k]), layout + ' ' + end + ' ' + k);
      assert(Math.abs(c.speed) < 90);
    }
  run(driftSetup, 240, { gas: 1 }, 'RWD');
  chassis.drive = works;
  delete tunes[chassis.id];
  spawn();
}

// Driver aids. Anti-lock brakes and traction control only let brake pressure
// out of a caliper or cut the engine, so each is judged by what the wheels do.
{
  const works = chassis.drive,
    width = road.width;
  road.width = 1e5;
  road.region = { surface: 'TARMAC' };
  setup.tyre = 'tarmac';
  chassis.drive = 'RWD';
  const radius = built().radius;
  function stop(abs, steer = 0) {
    setup.abs = abs;
    const c = moving();
    c.speed = 30;
    c.gear = 4;
    advance(c, 30, {});
    const from = { x: c.x, z: c.z, yaw: c.yaw };
    let locked = 0,
      lamp = 0,
      ticks = 0;
    while (c.speed > 3 && ticks++ < 600) {
      advance(c, 1, { brake: 1, steer });
      if (c.wheels.some((w) => w.locked)) locked++;
      if (c.absLamp) lamp++;
    }
    return { locked, lamp, ticks, distance: Math.hypot(c.x - from.x, c.z - from.z), turned: Math.abs(wrap(c.yaw - from.yaw)) };
  }
  const skid = stop(false),
    pulsed = stop(true);
  // A hard pedal on tarmac locks the wheels and they stay locked. With the
  // valves working no wheel locks, the lamp shows, and the car stops shorter.
  assert(skid.locked > 100 && skid.lamp === 0);
  assert(pulsed.locked === 0 && pulsed.lamp > 0);
  assert(pulsed.distance < skid.distance - 2);
  // Locked front wheels do not steer. Turning ones do.
  assert(stop(true, 0.3).turned > 2 * stop(false, 0.3).turned);
  function launch(tc, layout = 'RWD') {
    setup.tc = tc;
    chassis.drive = layout;
    const c = spawn();
    let spin = 0,
      lamp = 0,
      least = 1;
    for (let i = 0; i < 360; i++) {
      advance(c, 1, { gas: 1 });
      for (const w of c.wheels) if (w.share) spin = Math.max(spin, w.omega * radius - w.along);
      if (c.tcLamp) lamp++;
      least = Math.min(least, c.tc);
    }
    return { spin, lamp, least, speed: c.speed };
  }
  for (const layout of ['RWD', 'FWD', 'AWD']) {
    const free = launch(0, layout),
      sport = launch(1, layout),
      full = launch(2, layout);
    // Off, it never touches the engine. SPORT leaves more wheelspin than FULL.
    assert(free.lamp === 0 && free.least === 1, layout);
    assert(sport.lamp > 0 && full.lamp > 0 && full.least < 1, layout);
    assert(full.spin < sport.spin && sport.spin < free.spin * 0.6, layout);
    // Two driven wheels on tarmac waste the engine in wheelspin without it.
    if (layout !== 'AWD') assert(full.speed > free.speed + 1 && sport.speed > free.speed + 1, layout);
  }
  console.log('Anti-lock brakes stop in', pulsed.distance.toFixed(1), 'm against', skid.distance.toFixed(1), 'm locked. Traction control passed.');
  setup.tc = 0;
  setup.abs = false;
  setup.tyre = 'auto';
  chassis.drive = works;
  road.width = width;
  delete road.region;
  spawn();
}
