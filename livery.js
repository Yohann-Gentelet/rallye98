'use strict';
// Alternative paint. A livery is a colour transform applied to the car's
// atlas tiles and to its untextured panels, so decals and glass stay put.
const carTiles = {
  206: [17, 18, 19, 20, 21, 22, 23, 24, 25],
  delta: [33, 34, 35, 36, 37, 38, 39, 40, 41, 43],
  impreza: [64, 65, 66, 67, 68, 69, 70, 71, 72],
  lancer: [74, 75, 76, 77, 78, 79, 80, 81, 82],
  celica: [84, 85, 86, 87, 88, 89, 90, 91, 92],
  t16: [94, 95, 96, 97, 98, 99, 100, 101, 102],
};
// JDM bodies: nine tiles each from the car's first, the wheel left alone.
for (const [id, def] of Object.entries(jdmCars)) carTiles[id] = Array.from({ length: 9 }, (_, i) => def.tiles.side + i);
// Bare metal and white paint take the new colour, keeping their shading.
function repaintNeutral(target, gloss = 0) {
  return (r, g, b) => {
    const top = max(r, g, b),
      low = min(r, g, b),
      light = (top + low) / 510;
    if (!top || (top - low) / top > 0.2 || light < 0.36) return [r, g, b];
    const k = min(1, (light - 0.12) * 1.25);
    // On glossy cars the brightest strokes are reflections of the sky.
    if (gloss && low > 246) {
      const shine = gloss * (low - 246) / 9;
      return target.map((value) => mix(value, 255, shine));
    }
    return [target[0] * k, target[1] * k, target[2] * k];
  };
}
// Rotate one band of hues, such as the blue of the Impreza, to another.
function repaintHue(from, to, width = 34) {
  return (r, g, b) => {
    const top = max(r, g, b),
      low = min(r, g, b),
      span = top - low;
    if (span < 40) return [r, g, b];
    const hue = (top === r ? ((g - b) / span + 6) % 6 : top === g ? (b - r) / span + 2 : (r - g) / span + 4) * 60;
    if (abs(((hue - from + 540) % 360) - 180) > width) return [r, g, b];
    const h = (((hue - from + to) % 360) + 360) % 360,
      x = span * (1 - abs(((h / 60) % 2) - 1)),
      out = [
        [span, x, 0],
        [x, span, 0],
        [0, span, x],
        [0, x, span],
        [x, 0, span],
        [span, 0, x],
      ][floor(h / 60) % 6];
    return [out[0] + low, out[1] + low, out[2] + low];
  };
}
// The ST205 number panels stay white. Reverse the small sponsor print on navy.
function repaintCelica(target, dark = false) {
  const paint = repaintNeutral(target),
    white = parseInt(celicaPaper.slice(1), 16),
    ink = [white >> 16, (white >> 8) & 255, white & 255],
    sponsor = parseInt(celicaSponsor.slice(1), 16);
  return (r, g, b) => {
    const color = (r << 16) | (g << 8) | b;
    if (color === white || (dark && color === sponsor)) return ink;
    return paint(r, g, b);
  };
}
const liveries = {
  206: [
    { name: 'WORKS SILVER' },
    { name: 'ROSSO', paint: repaintNeutral([222, 40, 44]), panels: peugeotPaint },
    { name: 'MIDNIGHT', paint: repaintNeutral([52, 62, 104]), panels: peugeotPaint, ink: peugeotWhite },
  ],
  delta: [
    { name: 'MARTINI WHITE' },
    { name: 'GIALLO', paint: repaintNeutral([252, 208, 44]), panels: deltaPaint },
    { name: 'NOTTE', paint: repaintNeutral([46, 54, 92]), panels: deltaPaint, ink: deltaWhite },
  ],
  impreza: [
    { name: 'WORKS BLUE' },
    { name: 'FOREST', paint: repaintHue(220, 146) },
    { name: 'ROSSO', paint: repaintHue(220, 356) },
  ],
  // Body reds sit within a few degrees of hue, apart from the orange lamps.
  lancer: [
    { name: 'WORKS RED' },
    { name: 'AZZURRO', paint: repaintHue(357, 214, 7) },
    { name: 'VERDE', paint: repaintHue(357, 140, 7) },
  ],
  celica: [
    { name: 'WORKS WHITE' },
    { name: 'GIALLO', paint: repaintCelica([252, 208, 44]) },
    { name: 'NOTTE', paint: repaintCelica([46, 54, 92], true) },
  ],
  t16: [
    { name: 'WORKS WHITE' },
    { name: 'ROSSO', paint: repaintNeutral([222, 40, 44]), panels: t16Paint },
    { name: 'NOTTE', paint: repaintNeutral([46, 54, 92]), panels: t16Paint, ink: t16White },
  ],
  // The JDM cars are painted white, so every colour is a repaint.
  rx7: [
    { name: 'VINTAGE RED', paint: repaintNeutral([214, 24, 34], 0.32) },
    { name: 'COMPETITION YELLOW', paint: repaintNeutral([250, 204, 28], 0.32) },
    { name: 'CHASTE WHITE' },
    { name: 'BRILLIANT BLACK', paint: repaintNeutral([50, 52, 62], 0.32) },
  ],
  supra: [
    { name: 'SUPER WHITE' },
    { name: 'RENAISSANCE RED', paint: repaintNeutral([200, 28, 38], 0.32) },
    { name: 'SOLAR ORANGE', paint: repaintNeutral([244, 122, 22], 0.32) },
    { name: 'BLACK', paint: repaintNeutral([50, 52, 62], 0.32) },
  ],
  ae86: [
    { name: 'PANDA WHITE' },
    { name: 'PANDA RED', paint: repaintNeutral([206, 34, 40], 0.24) },
    { name: 'PANDA SILVER', paint: repaintNeutral([168, 174, 186], 0.24) },
  ],
  silvia: [
    { name: 'BRILLIANT BLUE', paint: repaintNeutral([44, 92, 200], 0.32) },
    { name: 'PEARL WHITE' },
    { name: 'LIGHTNING YELLOW', paint: repaintNeutral([250, 214, 40], 0.32) },
    { name: 'SPARKLING SILVER', paint: repaintNeutral([168, 174, 186], 0.32) },
  ],
  skyline: [
    { name: 'BAYSIDE BLUE', paint: repaintNeutral([40, 86, 184], 0.34) },
    { name: 'WHITE' },
    { name: 'MIDNIGHT PURPLE', paint: repaintNeutral([86, 54, 128], 0.34) },
    { name: 'ATHLETE SILVER', paint: repaintNeutral([168, 174, 186], 0.34) },
  ],
};
let wearing = '';
const liveryIndex = (car) => min(save.opts.livery?.[car.id] ?? 0, liveries[car.id].length - 1);
function applyLivery() {
  const index = liveryIndex(chassis),
    key = chassis.id + ':' + index;
  const changed = models[chassis.id].fit?.(rig.steps);
  if (!changed && key === wearing) return;
  wearing = key;
  paintLivery(chassis, index);
}
// One car model's tiles and untextured panels, in one of its liveries.
function paintLivery(car, index) {
  const { paint, panels, ink } = liveries[car.id][index],
    g = canvas(256, 256);
  models[car.id].recolor(paint);
  // A procedural finish can draw the lettering after tinting the bodywork.
  if (panels) {
    panels((tile, size, draw) => {
      g.clearRect(0, 0, size, size);
      g.save();
      draw(g);
      g.restore();
      render.patch(tile, g.canvas);
    }, paint, ink);
    return;
  }
  for (const tile of carTiles[car.id]) {
    g.clearRect(0, 0, 256, 256);
    g.drawImage(baseAtlas, (tile % 16) * 256, floor(tile / 16) * 256, 256, 256, 0, 0, 256, 256);
    if (paint) {
      const image = g.getImageData(0, 0, 256, 256),
        d = image.data;
      for (let i = 0; i < d.length; i += 4) {
        const out = paint(d[i], d[i + 1], d[i + 2]);
        d[i] = out[0];
        d[i + 1] = out[1];
        d[i + 2] = out[2];
      }
      g.putImageData(image, 0, 0);
    }
    render.patch(tile, g.canvas);
  }
}
function nextLivery(turn) {
  const count = liveries[chassis.id].length;
  save.opts.livery = { ...save.opts.livery, [chassis.id]: (liveryIndex(chassis) + turn + count) % count };
  persist();
  applyLivery();
}
