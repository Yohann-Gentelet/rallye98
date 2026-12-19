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
  stageCollision,
  upcoming,
} = Function(
  src +
    ';return {nextCall,callFor,phrasing,voiceClips,setCar:id=>chassis=cars.find(c=>c.id===id),select:s=>road=s,buildStage,startCar,startClock,tickSpecial,wrap,clamp,checkRoute,stageCollision,upcoming}',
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
stageCollision(c, clock);
assert(c.speed < 10 && clock.impact > 0 && clock.penalty === 0);
const bridge = a.features.find((f) => f.kind === 'bridge');
const rail = startCar(bridge.s);
const railLimit = rail.near.width + 0.34 - 0.9;
rail.x += rail.near.p.rx * (railLimit + 0.6);
rail.z += rail.near.p.rz * (railLimit + 0.6);
rail.near = a.nearest(rail.x, rail.z);
stageCollision(rail, clock);
assert(rail.near.d < railLimit + 0.01);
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
