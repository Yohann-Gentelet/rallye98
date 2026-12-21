// Run with node tests/styling.cjs. Inspect the same triangle buffers sent to WebGL.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = ['drive', 'render', 'shell', 'peugeot', 'rx7', 'supra', 'ae86', 'silvia', 'skyline', 'jdm']
  .map((name) => fs.readFileSync(path.join(__dirname, '../' + name + '.js'), 'utf8'))
  .join('\n');
const { cars, classOf, build, styling, jdmModel, jdmModels } =
  Function(src + ';return {cars,classOf,build,styling,jdmModel,jdmModels}')();
const live = new Set();
const render = {
  upload(mesh) {
    assert(mesh.data.length && mesh.data.length % 27 === 0);
    assert(mesh.data.every(Number.isFinite));
    live.add(mesh);
    return mesh;
  },
  release: (mesh) => assert(live.delete(mesh)),
};
function geometry(car, tune) {
  const draw = jdmModel(render, car.id, build(car, tune).steps);
  const data = [...live].map((mesh) => mesh.data);
  draw.release();
  assert.equal(live.size, 0);
  return data;
}
for (const car of cars) {
  const stock = build(car, {});
  if (classOf(car) !== 'JDM') {
    for (const [part] of styling) assert.equal(build(car, { [part]: 1 }).steps[part], 0);
    continue;
  }
  const base = geometry(car, {});
  for (const [part, , choices] of styling) {
    const variants = [base];
    for (let i = 1; i < choices.length; i++) {
      const tune = { [part]: i };
      const { steps, ...physics } = build(car, tune);
      const { steps: _, ...original } = stock;
      assert.deepEqual(physics, original);
      const data = geometry(car, tune);
      for (const other of variants) assert.notDeepEqual(data, other, car.id + ' ' + choices[i]);
      variants.push(data);
    }
  }
  assert(geometry(car, { wing: 1 })[0].length < base[0].length);
  assert.notDeepEqual(geometry(car, { exhaust: 1 }), geometry(car, { exhaust: 2 }));
  console.log(car.id, 'passed');
}
const models = jdmModels(render);
const buffers = live.size;
for (const car of cars.filter((c) => classOf(c) === 'JDM')) {
  const fit = models[car.id].fit;
  const tuned = build(car, { hood: 1, wing: 3, rims: 2, aero: 2, arches: 2, exhaust: 2, ride: -3 }).steps;
  assert(fit(tuned));
  assert(!fit({ ...tuned, engine: 2 }));
  assert(fit(build(car, {}).steps));
  assert.equal(live.size, buffers);
}
