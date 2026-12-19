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

function jdmModels(render) {
  const models = {},
    body = 0xf4f5f8;
  for (const [id, def] of Object.entries(jdmCars)) {
    const s = shell({ table: def.table, axle: def.axle, tiles: def.tiles, flare: body, flaps: null, profile: def.profile });
    const headlights = def.extras({ ...s, body });
    models[id] = assembleCar(render, s.m, s.lamp, def.tiles.wheel, headlights);
  }
  return models;
}
