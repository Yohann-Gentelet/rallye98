'use strict';
// Championship: one rally per location, two specials each. Rival times come
// from a speed profile of the actual road under the same friction limits
// as the player's tyres, then each driver's pace, form and mistakes.
const rivals = [
  { name: 'M. HALONEN', pace: 0.972, home: 'fin' },
  { name: 'K. LINDQVIST', pace: 0.988, home: 'swe' },
  { name: 'L. BERTRAND', pace: 1.0, home: 'fra' },
  { name: 'D. MWANGI', pace: 1.014, home: 'ken' },
  { name: 'G. RINALDI', pace: 1.032, home: 'ita' },
  { name: 'R. ASHWORTH', pace: 1.07, home: 'wal' },
  { name: 'P. NOVAK', pace: 1.12 },
];
const legsPerRally = 2,
  rallyPoints = [10, 6, 4, 3, 2, 1];

// Time for a committed, tidy run. Corner speed uses most of the available
// lateral friction, braking and traction share the rest.
function parTime(stage, car) {
  const mu = 1.1 * stage.grip * gravity,
    n = floor(stage.length / step);
  const v = new Float64Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const p = stage.points[i];
    v[i] = min(car.limit * 0.97, Math.sqrt((0.74 * mu) / max(1e-4, abs(p.curvature))));
    if (p.bridge) v[i] = min(v[i], 38);
  }
  for (let i = n - 1; i >= 0; i--) v[i] = min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * 0.7 * mu * step));
  let t = 0,
    speed = 0;
  for (let i = 0; i < n; i++) {
    const grade = stage.points[i].grade;
    const push = min(car.thrust, car.power / max(1, speed), 0.8 * mu) - gravity * grade - 0.0008 * speed * speed;
    const next = min(v[i + 1], Math.sqrt(max(1, speed * speed + 2 * push * step)));
    t += (2 * step) / (speed + next);
    speed = next;
  }
  return t;
}
function newSeason(carId) {
  save.champ = { seed: floor(Math.random() * 4294967296), car: carId, times: [], field: [] };
  persist();
  return save.champ;
}
const seasonLength = () => regions.length * legsPerRally;
function seasonStage(ch, index) {
  return {
    region: regions[floor(index / legsPerRally)],
    seed: Math.imul(ch.seed ^ (index * 0x632be5ab), 0x9e3779b1) >>> 0,
  };
}
// Deterministic for a season: the field is fixed before the player drives.
function rivalTimes(ch, index, stage) {
  const car = cars.find((c) => c.id === ch.car) ?? cars[0],
    par = parTime(stage, car);
  return rivals.map((rival, j) => {
    const r = streamFor(stage.seed, 900 + j * 13);
    const form = 1 + (r() - 0.5) * 0.024 - (rival.home === stage.region.id ? 0.012 : 0);
    const trouble = r() < 0.08 ? 5 + r() * 11 : 0;
    return par * rival.pace * form + trouble;
  });
}
// Rows sorted by points, then by time in the current or latest rally.
function standings(ch) {
  const rows = [{ name: 'YOU', you: true }, ...rivals.map((r) => ({ name: r.name }))];
  for (const row of rows) Object.assign(row, { points: 0, rally: 0, total: 0 });
  const time = (leg, k) => (k ? ch.field[leg][k - 1] : ch.times[leg]);
  const done = ch.times.length;
  for (let rally = 0; rally * legsPerRally < done; rally++) {
    const first = rally * legsPerRally,
      legs = min(legsPerRally, done - first);
    rows.forEach((row, k) => {
      row.rally = 0;
      for (let leg = first; leg < first + legs; leg++) row.rally += time(leg, k);
      row.total += row.rally;
    });
    if (legs === legsPerRally)
      rows
        .slice()
        .sort((a, b) => a.rally - b.rally)
        .forEach((row, place) => (row.points += rallyPoints[place] ?? 0));
  }
  return rows.sort((a, b) => b.points - a.points || a.rally - b.rally || a.total - b.total);
}
// Classification of one finished special.
function stageBoard(ch, index) {
  return [{ name: 'YOU', you: true, time: ch.times[index] }]
    .concat(rivals.map((r, j) => ({ name: r.name, time: ch.field[index][j] })))
    .sort((a, b) => a.time - b.time);
}
