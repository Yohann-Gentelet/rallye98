const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const src = ['drive', 'stage', 'codriver', 'voice']
  .map((name) => fs.readFileSync(path.join(__dirname, '../' + name + '.js'), 'utf8'))
  .join('\n');
const {
  select,
  nextCall,
  callFor,
  phrasing,
  voiceClips,
  setCar,
  buildStage,
  startCar,
  startClock,
  tickSpecial,
  wrap,
  clamp,
  checkRoute,
  drive,
  resetOnRoad,
  setup,
  repairCar,
  dentBody,
  stageCollision,
  upcoming,
} = Function(
  src +
    ';return {nextCall,callFor,phrasing,voiceClips,setCar:id=>chassis=cars.find(c=>c.id===id),select:s=>road=s,buildStage,startCar,startClock,tickSpecial,wrap,clamp,checkRoute,drive,resetOnRoad,setup,repairCar,dentBody,stageCollision,upcoming}',
)();
const model = process.argv[3] || '206';
assert(setCar(model));
console.log('Driving', model);
const dt = 1 / 120;
function pilot(road, c) {
  const { index } = c.near,
    speed = c.speed;
  const goal = road.at(index + Math.round(3 + speed * 0.32));
  const delta = wrap(Math.atan2(goal.x - c.x, goal.z - c.z) - c.course);
  let desired = 34;
  for (let j = 0; j < 90; j += 2) {
    const bend = wrap(road.at(index + j + 5).yaw - road.at(index + j - 5).yaw);
    const radius = 20 / Math.max(0.01, Math.abs(bend));
    desired = Math.min(desired, Math.sqrt(radius * 6 + 11.6 * Math.max(0, j * 2 - 10)));
  }
  const steer = clamp(delta * 3.1 - wrap(c.yaw - c.course) * 3.1 - c.turn * 0.3, -1, 1);
  return {
    // Spinning the driven wheels costs them their cornering grip, so the
    // power goes in as the steering comes off.
    gas: Math.min(clamp(0.24 + (desired - speed) * 0.42, 0, 1), Math.max(0.3, 1.15 - Math.abs(steer))),
    brake: clamp((speed - desired - 0.7) * 0.44, 0, 1),
    steer,
    hand: false,
  };
}
// Compare the numeric geometry and collision layout, not just the name.
const a = select(buildStage(206)),
  b = buildStage(206);
for (const key of ['points', 'obstacles', 'notes']) assert.deepEqual(a[key], b[key]);
assert.notDeepEqual(a.notes, buildStage(207).notes);
const clock = startClock();
const tree = a.obstacles.find((obj) => obj.kind === 'tree');
const c = startCar(tree.s);
const toward = Math.sign(tree.x - c.x);
c.x = tree.x - 2 * toward;
c.z = tree.z;
c.course = c.yaw = (toward * Math.PI) / 2;
c.speed = 20;
c.near = a.nearest(c.x, c.z);
const protectedCar = structuredClone(c);
stageCollision(c, clock);
assert(c.speed < 1e-8 && clock.impact > 0 && clock.penalty === 0);
assert(clock.dent[0] > 0.8 && clock.dent[2] > 0.8, 'a direct tree hit crushes both halves of the nose');
{
  setup.damage = false;
  const clean = startClock();
  stageCollision(protectedCar, clean);
  assert.equal(protectedCar.speed, c.speed, 'disabling damage keeps the collision response');
  assert.equal(clean.knock, clock.knock);
  assert(!clean.dent.some(Boolean) && !clean.damageLog.length);
  assert(protectedCar.lights.front.every(Boolean) && protectedCar.wheels.every((w) => !w.damage));
  assert(!Object.values(protectedCar.parts).some(Boolean));
  clock.time = 2;
  repairCar(c, clock);
  assert.deepEqual(c, protectedCar, 'repair leaves position and motion intact');
  assert(clock.damageLog[0].dent[0] > 0.8 && !clock.damageLog[0].lights.front[0]);
  assert.equal(clock.damageLog[1].time, 2);
  assert(!clock.damageLog[1].dent.some(Boolean) && clock.damageLog[1].lights.front.every(Boolean));
  setup.damage = true;
}
{
  const side = startClock();
  const body = { yaw: Math.PI / 2, lights: { front: [true, true], rear: [true, true] } };
  side.time = 3;
  dentBody(body, side, 0, 1, 0.4);
  assert(Math.abs(side.dent[8] - 0.4) < 1e-8, 'right door');
  assert(side.dent.slice(4, 7).every((v) => v === 0), 'opposite side stays straight');
  side.time = 5;
  dentBody(body, side, 0, 1, 0.8);
  assert.equal(side.dent[8], 1, 'repeated impacts accumulate up to the crush limit');
  assert.equal(side.damageLog[0].time, 3);
  assert(side.damageLog[0].dent[8] < 0.41, 'replay retains the earlier damage');
  dentBody(body, side, -0.8, -0.6, 1, 1.08);
  assert(side.dent[0] > 0.7 && side.dent[6] > 0.5 && side.dent[2] < 0.05, 'front left corner');
  assert(startClock().dent.every((v) => v === 0), 'clean at restart');
}
// Compare identical cars on the same road, changing only the impact.
{
  function crash(nx, nz, along, deltaV) {
    const car = startCar();
    car.yaw = car.course = 0;
    dentBody(car, startClock(), nx, nz, deltaV * 0.045, along, deltaV);
    return car;
  }
  setCar('206');
  const clean = crash(0, -1, 0, 0),
    light = crash(0, -1, 0, 3),
    medium = crash(0, -1, 0, 12),
    hard = crash(0, -1, 0, 23),
    rear = crash(0, 1, 0, 23),
    left = crash(1, 0, 1.15, 23),
    right = crash(-1, 0, 1.15, 23);
  // Lamp glass goes before anything mechanical, on the side that was hit.
  const lamps = (car) => [...car.lights.front, ...car.lights.rear].map(Number).join('');
  assert.equal(lamps(light), '1111');
  assert.equal(lamps(crash(0, -1, 0, 9)), '0011', 'square on at 32 km/h: both headlamps');
  assert.equal(lamps(crash(0.6, -0.8, 0.9, 6)), '0111', 'a tap on the front left corner: that lamp alone');
  assert.equal(lamps(crash(-0.6, -0.8, 0.9, 6)), '1011');
  assert.equal(lamps(rear), '1100', 'the tail lamps go in a rear hit');
  assert.equal(lamps(crash(1, 0, 0, 23)), '1111', 'a blow on the door reaches none of them');
  assert(!crash(0, -1, 0, 9).parts.engine);
  const sum = (car) => Object.values(car.parts).reduce((t, v) => t + v, 0);
  assert.equal(sum(light), 0);
  assert(light.wheels.every((w) => !w.damage && !w.leak && !w.damper && !w.brakeLoss));
  // A blow reaches the parts in the order they sit behind the nose.
  assert(medium.parts.radiator > 0 && medium.parts.turbo > 0 && !medium.parts.engine && !medium.parts.gearbox);
  assert(hard.parts.radiator === 1 && hard.parts.engine > 0.8 && hard.parts.turbo > medium.parts.turbo);
  assert.equal(hard.lostGears.length, 2, 'a wrecked gearbox has lost two gears');
  assert(hard.lostGears.includes(1), 'starting with the one it was in');
  assert(!rear.parts.engine && !rear.parts.radiator && !rear.parts.turbo && rear.parts.exhaust > 0.9);
  assert(rear.wheels[2].damage > 0 && !rear.wheels[0].damage);
  assert(left.wheels[0].damage > 0.9 && left.wheels.slice(1).every((w) => !w.damage));
  assert(left.wheels[0].leak > 0.9 && left.wheels[0].damper === 1 && left.wheels[0].brakeLoss > 0.7);
  assert(left.wheels.slice(1).every((w) => !w.leak && !w.damper && !w.brakeLoss), 'only the wheel that was hit');
  assert(left.parts.engine < 0.2 && !left.parts.gearbox && left.parts.radiator < 0.5, 'a blow on the wheel barely reaches the engine');
  const controls = { gas: 1, brake: 0, steer: 0, hand: false };
  for (const car of [clean, medium, hard, left, right]) drive(car, controls, dt);
  assert(left.wheels[0].capacity < clean.wheels[0].capacity);
  assert(left.wheels[0].resistance > clean.wheels[0].resistance);
  assert(left.wheels[0].angle < clean.wheels[0].angle && right.wheels[1].angle > clean.wheels[1].angle);
  for (let i = 1; i < 360; i++)
    for (const car of [clean, medium, hard, left, right]) drive(car, controls, dt);
  assert(clean.speed > medium.speed && medium.speed > hard.speed && hard.speed > 0);
  assert(clean.boost > 0.9 && medium.boost < clean.boost && hard.boost < 0.2, 'boost leaks away');
  assert(hard.gear > 1 && !hard.lostGears.includes(hard.gear), 'the box pulls away in a gear it still has');
  assert(medium.turbo > 0.5 && hard.turbo < 0.02 && hard.boost < 1e-3, 'a leak still whistles, a wrecked turbo has stopped');
  assert(left.yaw < clean.yaw && clean.yaw < right.yaw, 'opposite corner hits pull in opposite directions');
  assert.equal(left.wheels[0].air, 0, 'a blowout is flat within seconds');
  assert(Math.abs(left.roll - clean.roll) > 0.005 && left.wheels[0].normal < 0.5 * left.wheels[1].normal, 'the car sits down on the flat tyre');
  console.log('Speed after 3s (clean, medium, hard) km/h', [clean, medium, hard].map((car) => Math.round(car.speed * 3.6)));
  // A holed radiator: fine at first, then the engine boils and wears.
  const flatOut = (car, seconds) => {
    for (let i = 0; i < seconds * 120; i++) {
      drive(car, controls, dt);
      // Hold it on the test road: only the engine is of interest here.
      car.x = car.z = 0;
      car.near = a.nearest(0, 0);
    }
  };
  const holed = crash(0, -1, 0, 0),
    sound = crash(0, -1, 0, 0);
  holed.parts.radiator = 0.5;
  flatOut(holed, 10);
  flatOut(sound, 10);
  assert(holed.coolant < 1 && holed.temp < 108 && !holed.parts.engine, 'no harm while coolant is left');
  flatOut(holed, 110);
  flatOut(sound, 110);
  console.log('Coolant °C after 2 min flat out (sound, holed radiator)', Math.round(sound.temp), Math.round(holed.temp), 'engine', holed.parts.engine.toFixed(2));
  assert(sound.temp > 85 && sound.temp < 105 && !sound.parts.engine, 'a sound engine holds its temperature');
  assert(holed.coolant === 0 && holed.temp > 118 && holed.parts.engine > 0.2 && holed.parts.engine < 1, 'out of coolant it overheats and is damaged');
  // Lifting off lets it cool.
  const peak = holed.temp;
  for (let i = 0; i < 20 * 120; i++) drive(holed, { gas: 0, brake: 0, steer: 0, hand: false }, dt);
  assert(holed.temp < peak - 5);
  // A damaged brake on one side pulls the car to the other under braking.
  const pull = crash(0, -1, 0, 0);
  pull.wheels[0].brakeLoss = 1;
  pull.speed = 30;
  for (let i = 0; i < 120; i++) drive(pull, { gas: 0, brake: 1, steer: 0, hand: false }, dt);
  assert(pull.yaw > 0.02, 'no front left brake: the right one turns the car right');
  // A blown damper leaves its corner bouncing after a bump.
  const travel = (blown) => {
    const car = crash(0, -1, 0, 0);
    car.wheels[0].damper = blown;
    car.heaveRate = -1.5;
    let swing = 0;
    for (let i = 0; i < 240; i++) {
      drive(car, { gas: 0, brake: 0, steer: 0, hand: false }, dt);
      if (i > 60) swing = Math.max(swing, Math.abs(car.wheels[0].ride));
    }
    return swing;
  };
  assert(travel(1) > travel(0) * 1.5, 'the corner keeps moving');
  const before = JSON.stringify([left.wheels.map((w) => [w.damage, w.air, w.leak, w.damper, w.brakeLoss]), left.parts]);
  hard.temp = 111;
  resetOnRoad(left, startClock());
  resetOnRoad(hard, startClock());
  assert.equal(JSON.stringify([left.wheels.map((w) => [w.damage, w.air, w.leak, w.damper, w.brakeLoss]), left.parts]), before, 'recovery repairs nothing');
  assert(hard.lostGears.length === 2 && hard.temp === 111 && hard.parts.engine > 0.8 && lamps(hard) === '0011');
  assert(startCar().wheels.every((w) => !w.damage && w.air === 1) && !sum(startCar()) && !startCar().lostGears.length);
  // Failures are announced once each, one at a time.
  {
    const car = startCar(60),
      clock = startClock();
    clock.phase = 'running';
    car.yaw = car.course = car.near.yaw;
    dentBody(car, clock, -Math.sin(car.yaw), -Math.cos(car.yaw), 1, 0, 23);
    const lines = [];
    for (let i = 0; i < 12 * 120; i++) {
      const line = tickSpecial(car, clock, { gas: 0, brake: 0, steer: 0, hand: true }, dt);
      if (line) lines.push(line);
    }
    assert(['RADIATOR LEAKING', 'TURBO GONE', 'ENGINE MISFIRING', '1ST GEAR LOST', 'DAMPER BLOWN'].every((l) => lines.includes(l)), lines.join());
    assert.equal(new Set(lines).size, lines.length, 'nothing is said twice: ' + lines.join());
  }
  setCar('t16');
  const mid = crash(0, 1, 0, 23),
    nose = crash(0, -1, 0, 23);
  assert(mid.parts.engine > 0.8 && mid.parts.turbo === 1 && !mid.parts.radiator, 'the engine is behind the seats');
  assert(nose.parts.radiator === 1 && !nose.parts.engine && !nose.parts.turbo, 'and the radiator in the nose');
  dentBody(mid, startClock(), 0, 1, 1, 0, 40);
  assert(mid.parts.engine === 1 && mid.lostGears.length === 2, 'never more than two gears');
  for (let i = 0; i < 600; i++) drive(mid, controls, dt);
  assert(mid.speed > 5, 'a wrecked car still limps to the finish');
  assert(mid.wheels.every((w) => w.damage <= 1));
  setCar(model);
  startCar();
}
const bridge = a.features.find((f) => f.kind === 'bridge');
const rail = startCar(bridge.s);
const railLimit = rail.near.width + 0.34 - 0.9;
rail.x += rail.near.p.rx * (railLimit + 0.6);
rail.z += rail.near.p.rz * (railLimit + 0.6);
rail.near = a.nearest(rail.x, rail.z);
rail.course = rail.near.yaw + 0.1;
rail.speed = 25;
const railYaw = rail.near.yaw;
stageCollision(rail, clock);
assert(rail.speed > 23 && rail.speed < 25);
assert(Math.abs(wrap(rail.course - railYaw)) < 1e-8);
assert(rail.near.d < railLimit + 0.01);
assert(!rail.powerLoss && rail.wheels.every((w) => !w.damage), 'light scrape stays cosmetic');
const off = startCar(50);
off.x += 14;
off.near = a.nearest(off.x, off.z);
stageCollision(off, clock);
assert(off.near.d < 0.01 && off.near.s <= 50 && clock.penalty === 4);
console.log('Seed replay, tree impact, bridge rails and recovery passed.');
for (let seed = 0; seed < Number(process.argv[2] || 10); seed++) {
  const road = select(buildStage(seed));
  const clock = startClock(),
    c = startCar();
  assert(checkRoute(road));
  assert(road.notes.some((n) => n.shape === 'hairpin' && n.severity === 1));
  assert(
    road.obstacles.every((o) => {
      const n = road.nearest(o.x, o.z);
      return n.d - o.radius > n.width + road.shoulder && n.d < n.width + road.shoulder + n.verge - 0.5;
    }),
  );
  // Widths vary along the stage, between a narrow track and a wide road.
  const widths = road.points.filter((p) => p.s > 120 && p.s < road.length - 120).map((p) => p.width);
  assert(Math.min(...widths) >= 2.15 && Math.max(...widths) <= 4.45);
  assert(Math.max(...widths) - Math.min(...widths) > 0.8);
  for (let i = 1; i < road.points.length; i++) assert(Math.abs(road.points[i].width - road.points[i - 1].width) < 0.12);
  const calls = new Set();
  const schedules = [false, true].map((early) => ({ early, next: 0, free: 0.5 }));
  let maxD = 0,
    jumps = 0,
    maxY = 0,
    hits = 0;
  for (let i = 0; i < 120 * 320 && clock.phase !== 'finished'; i++) {
    if (i % 12 === 0) for (const n of upcoming(c)) if (c.near.s < n.s) calls.add(n);
    for (const schedule of schedules) {
      if (clock.time < schedule.free) continue;
      const { next, early } = schedule;
      const call = nextCall(road.notes, next, c.near.s, c.speed, early);
      if (!call) continue;
      const { words, count } = call;
      const n = road.notes[next];
      assert(n.s - c.near.s > c.speed, 'late call ' + JSON.stringify([seed, n, c.near.s, c.speed, early]));
      // Every note read in this breath appears in order, linked by "into".
      const said = road.notes.slice(next, next + count).map(callFor);
      assert.deepEqual(words.slice(words.length - said.flat().length - count + 1), said.flatMap((w, k) => (k ? ['into', ...w] : w)));
      const plan = phrasing(words);
      for (const { key } of plan.clips) assert(voiceClips[key], key);
      schedule.free = clock.time + 0.008 + plan.length;
      schedule.next += count;
    }
    const inAir = c.airborne;
    tickSpecial(c, clock, pilot(road, c), dt);
    if (!inAir && c.airborne) jumps++;
    if (clock.impact) hits++;
    maxD = Math.max(maxD, c.near.d - c.near.width);
    maxY = Math.max(maxY, c.y - c.near.y);
  }
  assert.equal(clock.phase, 'finished');
  assert.equal(clock.splits.length, 4);
  assert(clock.splits.every((s, i) => i === 0 || s > clock.splits[i - 1]));
  assert.equal(hits, 0);
  assert.equal(clock.penalty, 0);
  assert(clock.time >= 120 && clock.time <= 300);
  assert(maxD < road.shoulder, 'off the gravel ' + seed + ' ' + maxD);
  assert(jumps >= 2 && maxY > 0);
  assert.equal(calls.size, road.notes.length);
  for (const s of schedules) assert.equal(s.next, road.notes.length);
  console.log(
    seed,
    road.name,
    road.length,
    clock.phase,
    clock.time.toFixed(1),
    maxD.toFixed(2),
    jumps,
    maxY.toFixed(2),
    hits,
    clock.penalty,
  );
}
