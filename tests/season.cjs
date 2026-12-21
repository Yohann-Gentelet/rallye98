// Phase 4 checks: every location is drivable and fair for a careful driver,
// ghosts survive storage, records and the championship add up.
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path');
const memory = new Map();
globalThis.localStorage = {
  getItem: (k) => memory.get(k) ?? null,
  setItem: (k, v) => memory.set(k, v),
};
const src = ['drive', 'stage', 'codriver', 'voice', 'save', 'season']
  .map((name) => fs.readFileSync(path.join(__dirname, '../' + name + '.js'), 'utf8'))
  .join('\n');
const g = Function(
  src +
    `;return {regions,cars,rivals,save,setCar:id=>chassis=cars.find(c=>c.id===id),select:s=>road=s,buildStage,startCar,
    startClock,tickSpecial,wrap,clamp,checkRoute,nextCall,parTime,packGhost,unpackGhost,submitRun,recordFor,
    toggleFavourite,dailySpecial,weatherFor,chooseWeather,conditionOf,newSeason,seasonStage,seasonLength,rivalTimes,standings,stageBoard,persist}`,
)();
const { regions, cars, save, wrap, clamp } = g;
const dt = 1 / 120;
// The careful reference driver from stages.cjs, scaled to the surface.
function pilot(road, c) {
  const { index } = c.near,
    speed = c.speed,
    // The careful driver never leans on more grip than dry gravel offers.
    mu = Math.min(1, road.grip);
  const goal = road.at(index + Math.round(3 + speed * 0.32));
  const delta = wrap(Math.atan2(goal.x - c.x, goal.z - c.z) - c.course);
  let desired = 34;
  for (let j = 0; j < 110; j += 2) {
    const bend = wrap(road.at(index + j + 5).yaw - road.at(index + j - 5).yaw);
    const radius = 20 / Math.max(0.01, Math.abs(bend));
    // Over a crest the road falls away and the car goes light, so the tyres
    // have less to work with: the careful driver allows for it.
    const crest = Math.max(0, road.at(index + j - 5).grade - road.at(index + j + 5).grade) / 20,
      limit = mu * (radius * 6 + 11.6 * Math.max(0, j * 2 - 10));
    desired = Math.min(desired, Math.sqrt(limit / (1 + (limit * crest) / 9.81)));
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
const count = Number(process.argv[2] || 4);
let tape;
for (const reg of regions) {
  for (const car of cars) {
    g.setCar(car.id);
    for (let seed = 0; seed < count; seed++) {
      const road = g.select(g.buildStage(seed, reg));
      assert.equal(road.region, reg);
      assert.equal(road.grip, reg.grip * road.sky.grip);
      assert.equal(road.weather, g.buildStage(seed, reg).weather);
      assert(g.checkRoute(road));
      assert.deepEqual(road.notes, g.buildStage(seed, reg).notes);
      const clock = g.startClock(),
        c = g.startCar();
      let hits = 0,
        maxD = 0,
        next = 0,
        tick = 0;
      tape = [];
      for (let i = 0; i < 120 * 420 && clock.phase !== 'finished'; i++) {
        const call = clock.time > 0.5 && g.nextCall(road.notes, next, c.near.s, c.speed, false);
        if (call) {
          assert(road.notes[next].s - c.near.s > c.speed, 'late call ' + reg.id + ' ' + seed);
          next += call.count;
        }
        if (clock.phase === 'running' && tick++ % 12 === 0) tape.push(c.x, c.y, c.z, c.yaw);
        g.tickSpecial(c, clock, pilot(road, c), dt);
        if (clock.impact) hits++;
        maxD = Math.max(maxD, c.near.d - c.near.width);
      }
      assert.equal(clock.phase, 'finished', reg.id + ' ' + seed);
      assert.equal(hits, 0, 'impact ' + reg.id + ' ' + seed);
      assert.equal(clock.penalty, 0);
      assert(maxD < road.shoulder, 'wide ' + reg.id + ' ' + seed + ' ' + maxD);
      assert(clock.time >= 120 && clock.time <= 330, 'duration ' + clock.time);
      const par = g.parTime(road, car);
      // A committed driver is quicker than the careful one, but not absurdly.
      assert(par < clock.time * 0.95 && par > clock.time * 0.62, 'par ' + par + ' vs ' + clock.time);
      console.log(
        reg.id,
        car.id,
        seed,
        road.name.padEnd(14),
        (road.length / 1000).toFixed(2) + ' km',
        'careful ' + clock.time.toFixed(1),
        'par ' + par.toFixed(1),
        (par / clock.time).toFixed(2),
      );
      if (seed === 0) {
        tape.push(c.x, c.y, c.z, c.yaw);
        assert(g.submitRun(road, car, clock.splits, tape));
        assert(!g.submitRun(road, car, clock.splits.map((t) => t + 1), [0, 0, 0, 0]));
        const rec = g.recordFor(road, car);
        assert.deepEqual(rec.splits, clock.splits);
        const back = g.unpackGhost(rec.ghost);
        assert.equal(back.length, tape.length);
        assert(Math.abs(back[back.length - 2] - c.z) < 0.01);
      }
    }
  }
}
assert.notDeepEqual(g.buildStage(3, regions[0]).notes, g.buildStage(3, regions[1]).notes);
const stored = JSON.parse(memory.get('rallye98.v1'));
assert.equal(Object.keys(stored.records).length, regions.length * cars.length);
assert.equal(stored.stages.length, regions.length);
const first = g.select(g.buildStage(0, regions[0]));
assert.equal(g.toggleFavourite(first), true);
assert.equal(save.stages[0].fav, true);
assert.equal(g.toggleFavourite(first), false);
const day = g.dailySpecial(new Date(1998, 10, 24));
assert.deepEqual(day, g.dailySpecial(new Date(1998, 10, 24)));
assert.notEqual(day.seed, g.dailySpecial(new Date(1998, 10, 25)).seed);
assert.equal(day.label, '24.11.1998');
console.log('Records, ghost storage, favourites and daily special passed.');
// Weather belongs to the seed and scales the surface friction.
const seen = new Set();
for (let seed = 0; seed < 300; seed++) for (const reg of regions) seen.add(reg.id + ':' + g.weatherFor(seed * 7919, reg));
assert(seen.has('fin:rain') && seen.has('fin:night') && seen.has('swe:snow') && !seen.has('ken:snow') && !seen.has('fin:snow'));
const wet = g.buildStage(1, regions[0], 'rain');
assert.equal(wet.weather, 'rain');
assert(Math.abs(wet.grip - 0.86) < 1e-9);
assert.deepEqual(wet.notes, g.buildStage(1, regions[0], 'clear').notes);
// A custom race mixes a sky with a time of day, and keeps its own records.
const own = g.weatherFor(1, regions[0]);
assert.equal(g.chooseWeather(1, regions[0]), own);
assert.equal(g.chooseWeather(1, regions[0], 'rain', 'night'), 'rain-night');
assert.equal(g.chooseWeather(1, regions[0], 'clear', 'dusk'), 'dusk');
assert.equal(g.chooseWeather(1, regions[0], 'fog', 'day'), 'fog');
const storm = g.buildStage(1, regions[0], 'rain-night');
assert.equal(storm.sky.name, 'RAIN AT NIGHT');
assert(storm.sky.lamps && storm.sky.fall === 'rain' && Math.abs(storm.grip - 0.86) < 1e-9);
assert(storm.sky.light.every((v, i) => v < g.conditionOf('night').light[i]));
assert.equal(storm.custom, 'rain-night');
assert.equal(g.buildStage(1, regions[0]).custom, undefined);
assert.equal(g.conditionOf('clear-night'), null);
assert.equal(g.conditionOf('bogus'), null);
g.setCar('206');
g.submitRun(storm, g.cars.find((c) => c.id === '206'), [1, 2, 3, 99], [0, 0, 0, 0]);
assert(g.recordFor(storm, g.cars.find((c) => c.id === '206')));
assert(!g.recordFor(g.buildStage(1, regions[0]), g.cars.find((c) => c.id === '206')));
console.log('Weather passed.');

// A whole season driven at a fixed pace relative to the field.
for (const [pace, expect] of [
  [0.9, (place) => place === 0],
  [1.2, (place) => place === g.rivals.length],
  [1.0, (place) => place > 0 && place < g.rivals.length],
]) {
  const ch = g.newSeason('206');
  for (let i = 0; i < g.seasonLength(); i++) {
    const { region, seed } = g.seasonStage(ch, i);
    const road = g.select(g.buildStage(seed, region));
    ch.field[i] = g.rivalTimes(ch, i, road);
    assert.deepEqual(ch.field[i], g.rivalTimes(ch, i, road));
    assert.equal(ch.field[i].length, g.rivals.length);
    ch.times[i] = g.parTime(road, cars[0]) * pace;
    const board = g.stageBoard(ch, i);
    assert(board.every((row, k) => !k || row.time >= board[k - 1].time));
  }
  const table = g.standings(ch);
  assert.equal(table.length, g.rivals.length + 1);
  assert.equal(
    table.reduce((sum, row) => sum + row.points, 0),
    regions.length * 26,
  );
  const place = table.findIndex((row) => row.you);
  assert(expect(place), 'pace ' + pace + ' finished ' + (place + 1));
  console.log('Season at pace', pace, '→ P' + (place + 1), table.map((r) => r.name + ' ' + r.points).join(', '));
}
assert(g.persist());
console.log('Championship passed.');
