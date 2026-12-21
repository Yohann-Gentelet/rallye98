'use strict';
const ui = document.querySelector('#hud').getContext('2d');
// Layout stays in 960 × 540 units. The layer itself is the 640 × 360 menu mode,
// drawn with hard pixels and the bitmap face in pixels.js.
ui.hard = true;
const sceneEl = document.querySelector('#scene');
// True on the 320 × 180 grid of a stage, where small print needs more room.
let lowres = false;
// The layer always takes the scene's own grid, so one HUD pixel is one scene
// pixel: 320 × 180 on a stage, 640 × 360 in the menus and on the start line.
// Telemetry keeps the finer grid, for its figures.
function matchGrid() {
  const w = debugOn || wheelPages.includes(panelPage) ? 640 : sceneEl.width;
  if (ui.canvas.width !== w) {
    ui.canvas.width = w;
    ui.canvas.height = (w * 9) / 16;
  }
  lowres = w < 640;
  ui.imageSmoothingEnabled = false;
  ui.setTransform(w / 960, 0, 0, w / 960, 0, 0);
}
const ink = '#0b162e',
  gold = '#ffda26',
  cream = '#fffdf0',
  hot = '#ff3824',
  panelColor = 'rgba(6,16,38,.85)';
function type(str, x, y, size, color = cream, align = 'left', italic = false) {
  pixelText(ui, str, x, y, size, color, align, italic);
}
const typeWidth = (str, size) => textWidth(ui, str, size);
function ribbon(x, y, w, h, color) {
  poly(ui, color, x, y + h, x + 8, y, x + w + 8, y, x + w, y + h);
}
function logo() {
  ui.save();
  ui.translate(25, 20);
  // On the stage grid the title drops to one line of capitals.
  const size = lowres ? 30 : 45,
    base = lowres ? 27 : 32,
    wide = typeWidth('RALLYE', size) + 9,
    year = typeWidth('98', size) + 6;
  for (const [a, col] of [
    [3, ink],
    [0, cream],
  ]) {
    type('RALLYE', a, a + base, size, col, 'left', true);
    type('98', a + wide, a + base, size, a ? ink : gold, 'left', true);
  }
  ribbon(-3, base + 4, wide, 4, hot);
  ribbon(wide - 3, base + 4, year, 4, gold);
  ui.shadowColor = ink;
  ui.shadowBlur = 3;
  ui.shadowOffsetY = 1;
  const reg = road.region;
  type(
    reg
      ? reg.name + '   /   ' + reg.surface + (road.weather !== 'clear' ? '   /   ' + road.sky.name : '')
      : 'GRAVEL TEST',
    33,
    58,
    14,
    cream,
    'left',
    true,
  );
  ui.shadowBlur = 0;
  ui.shadowOffsetY = 0;
  flag(reg?.id ?? 'fin', 1, 45);
  ui.restore();
}
function flag(id, x, y) {
  if (id === 'ita' || id === 'fra') {
    rect(ui, id === 'ita' ? '#1f8a45' : '#1f3f9e', x, y, 8, 14);
    rect(ui, cream, x + 8, y, 8, 14);
    rect(ui, '#d8202c', x + 16, y, 8, 14);
    return;
  }
  if (id === 'jpn') {
    rect(ui, cream, x, y, 24, 14);
    ui.beginPath();
    ui.arc(x + 12, y + 7, 4.2, 0, TAU);
    ui.fillStyle = '#c8202c';
    ui.fill();
    return;
  }
  if (id === 'cor') {
    // White with the Moor's head.
    rect(ui, cream, x, y, 24, 14);
    rect(ui, '#17171c', x + 9, y + 3, 6, 8);
    rect(ui, cream, x + 9, y + 5, 6, 1);
    return;
  }
  if (id === 'wal') {
    rect(ui, cream, x, y, 24, 7);
    rect(ui, '#1f8a45', x, y + 7, 24, 7);
    rect(ui, '#d8202c', x + 7, y + 4, 10, 6);
    return;
  }
  if (id === 'ken') {
    rect(ui, '#17171c', x, y, 24, 14);
    rect(ui, cream, x, y + 4, 24, 6);
    rect(ui, '#c8202c', x, y + 5, 24, 4);
    rect(ui, '#1f7a3d', x, y + 10, 24, 4);
    return;
  }
  const sweden = id === 'swe';
  rect(ui, sweden ? '#1a5ea8' : cream, x, y, 24, 14);
  rect(ui, sweden ? gold : '#16478d', x + 7, y, 4, 14);
  rect(ui, sweden ? gold : '#16478d', x, y + 5, 24, 4);
}
function mapHUD(car) {
  ui.save();
  ui.translate(810, 98);
  ui.scale(0.245, -0.245);
  const pts = road.points.flatMap((p) => [p.x, p.z]);
  hardLine(ui, panelColor, 28, pts, true);
  hardLine(ui, cream, 13, pts, true);
  ui.translate(car.x, car.z);
  ui.rotate(-car.yaw);
  poly(ui, ink, 0, 52, -40, -38, 0, -24, 40, -38);
  poly(ui, gold, 0, 38, -27, -25, 0, -14, 27, -25);
  ui.restore();
}
// Damage, beside the tach: the car from above with each part where it sits
// in the shell, grey while sound, yellow when damaged and red when it has
// all but failed, and the names of the worst of them.
function damagePanel(c) {
  const p = c.parts,
    tyre = (w) => max(1 - w.air, w.leak ? 0.3 : 0),
    wheel = (w) => max(w.damage, tyre(w), w.damper, w.brakeLoss),
    worst = (of) => max(...c.wheels.map(of)),
    heat = clamp((c.temp - tempHot) / (tempCooking - tempHot), 0, 1),
    gears = c.lostGears.length ? 0.5 : p.gearbox,
    lines = [
      ['ENG', p.engine],
      ['HOT', heat && 0.3 + 0.7 * heat],
      ['RAD', max(p.radiator, c.coolant < 0.8 ? 1 - c.coolant : 0)],
      ['TRB', p.turbo],
      ['GBX', gears],
      ['EXH', p.exhaust],
      ['TYRE', worst(tyre)],
      ['SUSP', worst((w) => max(w.damage, w.damper))],
      ['BRK', worst((w) => w.brakeLoss)],
    ]
      .filter((line) => line[1] >= 0.05)
      .sort((a, b) => b[1] - a[1]);
  if (!lines.length) return;
  const shade = (v) => (v >= 0.5 ? hot : v >= 0.05 ? gold : '#768399'),
    // The T16's engine, turbo and gearbox sit behind the seats.
    y = (front, h) => (chassis.midEngine ? 81 - front - h : front);
  ribbon(-207, 6, 105, 69, panelColor);
  rect(ui, '#27314a', -189, 9, 12, 63);
  rect(ui, shade(max(p.radiator, c.coolant < 0.8 ? 1 - c.coolant : 0)), -189, 9, 12, 3);
  rect(ui, shade(max(p.engine, heat && 0.3 + 0.7 * heat)), -189, y(15, 12), 6, 12);
  rect(ui, shade(rig.turbo ? p.turbo : 0), -183, y(15, 6), 6, 6);
  rect(ui, shade(gears), -183, y(24, 9), 6, 9);
  rect(ui, shade(p.exhaust), -183, 66, 3, 6);
  for (const w of c.wheels) rect(ui, shade(wheel(w)), w.side < 0 ? -198 : -174, w.front ? 15 : 54, 6, 12);
  // Room for the three worst on the stage grid.
  lines.slice(0, 3).forEach(([name, level], i) => type(name, -159, 26 + 21 * i, 13, shade(level), 'left'));
}
function instruments(c) {
  ui.save();
  ui.translate(861, 448);
  const a = -3.54,
    span = 4.03;
  hardDisc(ui, panelColor, 0, 0, 76);
  for (let i = 0; i < 40; i++) {
    const color = i > 33 ? hot : i < 5 ? cream : gold,
      t0 = a + (i * span) / 40,
      t1 = a + ((i + 0.78) * span) / 40;
    poly(
      ui,
      i < c.rpm / 200 ? color : i > 33 ? '#a23c39' : '#505c73',
      cos(t0) * 61,
      sin(t0) * 61,
      cos(t0) * 71,
      sin(t0) * 71,
      cos(t1) * 71,
      sin(t1) * 71,
      cos(t1) * 61,
      sin(t1) * 61,
    );
  }
  for (let i = 0; i < 9; i++) {
    const t = a + (span * i) / 8;
    if (i > 0 && i < 8) type('' + i, cos(t) * 51, sin(t) * 51 + 4, 11, i >= 7 ? hot : cream, 'center');
  }
  type(String(Math.round(abs(c.speed) * 3.6)).padStart(3, '0'), -2, 21, lowres ? 39 : 47, cream, 'center', true);
  type('KM/H', 0, 39, 13, cream, 'center', true);
  ribbon(-94, 20, 48, 41, gold);
  type(c.neutral ? 'N' : c.gear || 'R', -67, 53, 34, ink, 'center', true);
  if (c.braking) type('BRAKE', 0, 58, 12, '#ff5538', 'center');
  // Lamps for the aids, lit while one is holding the car back.
  if (c.tcLamp) type('TC', -36, 58, 12, gold, 'center');
  if (c.absLamp) type('ABS', 40, 58, 12, gold, 'center');
  damagePanel(c);
  // Boost gauge: ten bars under the gear, lit red while anti-lag fires.
  type('BOOST', -94, 75, 9, cream, 'left', true);
  for (let i = 0; i < 10; i++)
    rect(ui, i < Math.round(c.boost * 10) ? (c.antilag ? hot : gold) : '#505c73', -52 + i * 6 + 2, 68, 4, 7);
  ui.restore();
}
function hint() {
  const controls = padMode
    ? [
        ['R2', 'GAS'],
        ['L2', 'BRAKE'],
        ['×', 'HANDBRAKE'],
      ]
    : [
        ['W', 'GAS'],
        ['S', 'BRAKE'],
        ['SPACE', 'HANDBRAKE'],
      ];
  const width = padMode ? 297 : 325;
  mouse.adjust(20, 448, width, 34, 40 + typeWidth(chassis.name, lowres ? 17 : 18) / 2);
  ribbon(20, 448, width, 34, ink);
  ribbon(20, 448, 6, 34, hot);
  type('‹  ' + chassis.name + '  ›', 40, 472, lowres ? 17 : 18, cream, 'left', true);
  type(padMode ? 'PAD  ●' : 'KEYS', width + 9, 471, 14, gold, 'right', true);
  ribbon(12, 483, width, 35, panelColor);
  let x = 28;
  for (const [key, text] of controls) {
    type(key, x, 506, 14, gold);
    x += typeWidth(key, 14) + 8;
    type(text, x, 506, 13);
    x += typeWidth(text, 13) + 17;
  }
}
function tuning() {
  // A pause panel covers every action on the underlying grid or results.
  mouse.begin();
  if (wheelPages.includes(panelPage)) return wheelPanel();
  rect(ui, 'rgba(4,10,26,.52)', 0, 0, 960, 540);
  rect(ui, '#101d37', 245, 37, 470, 466);
  rect(ui, hot, 245, 37, 470, 5);
  const top = panelFrom === 'garage' ? 'GARAGE' : panelFrom === 'grid' ? 'START LINE' : screen ? 'OPTIONS' : 'PAUSED';
  if (panelPage) {
    mouse.add(264, 44, typeWidth(top, 13) + 52, 27, 'back');
    type(top + '  ›', 273, 64, 13, gold, 'left', true);
    type(panelPages[panelPage].toUpperCase(), 273, 90, 33, cream, 'left', true);
  } else type(top, 273, 83, 33, cream, 'left', true);
  // The long page titles need the room.
  if (panelPage !== 'car') type(input.wheel ? 'WHEEL' : padLost ? 'PAD DISCONNECTED' : padMode ? 'PAD CONNECTED' : 'KEYBOARD', 690, 81, 15, gold, 'right');
  // Tighten the rows when the list would run into the input meters.
  const rows = panelRows(),
    meters = !panelPage || panelPage === 'controls',
    top0 = panelPage ? 108 : 100,
    pitch = min(29, ((meters ? 397 : 437) - top0) / rows.length);
  rows.forEach(([s, value, action, extra], i) => {
    const y = top0 + i * pitch,
      on = i === selection,
      base = y + pitch - 8;
    const focus = () => selection = i;
    if (!value) mouse.add(264, y, 429, pitch, 'accept', focus);
    else if (typeof extra === 'number') {
      mouse.adjust(264, y, 429, pitch, 600, focus);
      mouse.add(546, y, 108, pitch, ({ x }) => {
        const step = clamp(Math.round((x - 548) / 10), 0, 10);
        rows[i][2]('level', step - Math.round(extra * 10));
        storeOptions();
      }, focus, ['left', 'right']);
    } else if (action) mouse.adjust(264, y, 429, pitch, 668 - typeWidth(value + '   ›', 16), focus);
    if (on) ribbon(264, y, 421, min(27, pitch - 1), gold);
    const color = on ? ink : action ? cream : '#9fb0c9';
    // Rows with a value beside them drop to small print on the stage grid.
    type(s, lowres ? 276 : 285, base, lowres && panelPage ? 17 : 18, color);
    if (extra?.page) type('›', 668, base, 18, color, 'right', true);
    else if (typeof extra === 'number') {
      // A ten-step volume meter between the arrows.
      type('›', 668, base, 16, color, 'right');
      for (let k = 0; k < 10; k++)
        rect(ui, k < Math.round(extra * 10) ? color : on ? 'rgba(16,29,55,.28)' : '#47516a', 550 + k * 10, base - 12, 7, 12);
      type('‹', 541, base, 16, color, 'right');
      type(value, 520, base, 16, color, 'right');
    } else if (value) type(action ? '‹   ' + value + '   ›' : value, 668, base, 16, color, 'right');
  });
  const note = rows[selection]?.[3]?.note;
  if (note) wrapText(note, 12, 400).forEach((line, i) => type(line, 480, 424 + i * 16, 12, '#c7daee', 'center'));
  if (meters) {
    const channels = [
      ['STEER', input.steer],
      ['GAS', input.gas],
      ['BRAKE', input.brake],
      ['HAND', +input.hand],
    ];
    channels.forEach(([s, v], i) => {
      const x = 275 + i * 107;
      type(s, x, 413, 13);
      rect(ui, '#47516a', x, 422, 89, 6);
      rect(ui, gold, x + (i === 0 ? 44 : 0), 422, v * (i === 0 ? 44 : 89), 6);
    });
  }
  const exit = screen || panelPage ? 'Back' : 'Resume';
  const sep = lowres ? ' ' : '   ';
  const exitKey = padMode ? (exit === 'Back' ? '○' : 'OPTIONS') : 'Esc';
  const actions = [
    [(padMode ? 'D-PAD' : 'Arrows') + sep + 'Adjust', ['left', 'right']],
    [(padMode ? '×' : 'Enter') + sep + 'Select', 'accept'],
    [exitKey + sep + exit, 'back'],
  ];
  type(mouse.labels(actions, lowres ? '   ' : '      ', 480, 473, 13), 480, 473, 13, cream, 'center');
}
function hud(c) {
  matchGrid();
  ui.clearRect(0, 0, 960, 540);
  logo();
  if (screen === 'replay') {
    replayHUD();
    showToast();
    return;
  }
  if (screen) {
    if (screen === 'options') tuning();
    else if (!netHUD()) menuHUD();
    showToast();
    return;
  }
  if (race) stageHUD(c);
  else {
    mapHUD(c);
    if (!started && !paused) hint();
  }
  showToast();
  if (race?.phase !== 'finished' && race?.phase !== 'ready') instruments(c);
  if (!paused && !muted && audio && audio.ctx.state === 'suspended') {
    ribbon(18, 92, lowres ? 200 : 162, 25, panelColor);
    type('CLICK FOR SOUND', 33, 110, 14, cream, 'left', true);
  }
  if (!paused && race?.phase !== 'finished' && (race?.phase !== 'ready' || net.racing)) {
    ribbon(679, 18, 40, 40, panelColor);
    for (const x of [695, 705]) rect(ui, cream, x, 29, 6, 18);
    mouse.add(679, 18, 48, 40, 'pause');
  }
  if (paused) tuning();
  else if (recoverTimer > 0 || noticeTime > 0 || unsupported) {
    const text = unsupported ? 'CONTROLS  ›  WHEEL SETUP' : recoverTimer ? 'RECOVERING …' : notice;
    ribbon(316, 112, 320, 31, panelColor);
    type(text, 480, 133, 16, gold, 'center', true);
  }
}
function stamp(seconds) {
  const ms = Math.round(seconds * 1000);
  return (
    String(floor(ms / 60000)).padStart(2, '0') +
    ':' +
    String(floor(ms / 1000) % 60).padStart(2, '0') +
    '.' +
    String(ms % 1000).padStart(3, '0')
  );
}
function routeDiagram(x, y, w, h) {
  const pts = road.points.filter((p, i) => p.s <= road.length && (i % 5 === 0 || p.s === road.length));
  const low = min(...pts.map((p) => p.x)),
    high = max(...pts.map((p) => p.x));
  const scale = min(w / pts.at(-1).z, h / (high - low));
  const px = (p) => x + (w - pts.at(-1).z * scale) / 2 + p.z * scale,
    py = (p) => y + h / 2 + (p.x - (low + high) * 0.5) * scale;
  hardLine(
    ui,
    cream,
    3,
    pts.flatMap((p) => [px(p), py(p)]),
  );
  for (const p of [pts[0], pts.at(-1)]) hardDisc(ui, p.s ? hot : gold, px(p), py(p), 5);
}
function paceCard(note, s, x, scale) {
  const { kind, severity, dir } = note;
  const color =
    kind === 'turn'
      ? [null, '#ff4538', '#ff7a2d', '#ffcb21', '#c3e446', '#54db89', '#3ce6cd'][severity]
      : gold;
  ui.save();
  ui.translate(x, 18);
  ui.scale(scale, scale);
  ribbon(-52, 0, 96, 76, panelColor);
  ribbon(-46, 0, 90, 4, color);
  if (kind === 'turn') {
    ui.save();
    ui.translate(lowres ? -27 : -19, 45);
    ui.scale(dir, 1);
    const angle = ((165 - severity * 22) * PI) / 180;
    const dx = 14 * (1 - cos(angle)),
      dy = -14 * sin(angle);
    const curve = [-10, 6];
    for (let k = 0; k <= 8; k++) curve.push(4 - 14 * cos((angle * k) / 8), -8 - 14 * sin((angle * k) / 8));
    hardLine(ui, color, 6, curve);
    ui.translate(-10 + dx, -8 + dy);
    ui.rotate(angle);
    poly(ui, color, -10, 2, 0, -12, 10, 2);
    ui.restore();
    const sign = { minus: '-', plus: '+' }[note.modifier] ?? '';
    // A modifier rides small beside the call, to keep it clear of the arrow.
    const call = (dir < 0 ? 'L' : 'R') + severity;
    if (sign) {
      type(call, lowres ? 41 : 37, 40, lowres ? 30 : 26, cream, 'right', true);
      type(sign, lowres ? 44 : 40, 34, 17, cream);
    } else type(call, lowres ? 26 : 23, 40, lowres ? 30 : 26, cream, 'center', true);
  } else if (kind === 'finish') {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) rect(ui, (i + j) % 2 ? ink : cream, -30 + i * 10, 13 + j * 10, 10, 10);
  } else {
    if (kind === 'jump') {
      poly(ui, color, -27, 25, -5, 9, 0, 9, -2, 16, -25, 30, -27, 30);
      for (let i = 0; i < 4; i++) rect(ui, color, 4 + i * 6, 8 + i * i * 1.35, 4, 4);
    }
    if (kind === 'crest') poly(ui, color, -30, 26, -8, 10, 8, 10, 30, 26, 21, 26, 5, 16, -5, 16, -21, 26);
    if (kind === 'bridge')
      for (const side of [-1, 1]) poly(ui, color, side * 27, 28, side * 19, 28, side * 9, 8, side * 16, 8);
    type(kind.toUpperCase(), 0, 46, 16, color, 'center', true);
  }
  type(note.s <= s ? 'NOW' : Math.ceil((note.s - s) / 5) * 5 + ' m', -2, 68, 16, cream, 'center');
  // The rest of the call, one strip each, in the order it is read.
  const tags = [
    note.shape?.toUpperCase(),
    note.extent?.toUpperCase(),
    note.tightens && 'TIGHTENS ' + note.tightens,
    note.cut && "DON'T CUT",
  ].filter(Boolean);
  tags.forEach((tag, i) => {
    const wide = lowres ? 112 : 92;
    ribbon(-5 - wide / 2, 78 + i * 20, wide, 18, tag === "DON'T CUT" || tag.startsWith('TIGHTENS') ? hot : panelColor);
    type(tag, -2, 92 + i * 20, 12, cream, 'center', true);
  });
  ui.restore();
}
function results() {
  rect(ui, 'rgba(6,14,29,.46)', 0, 0, 960, 540);
  rect(ui, ink, 248, 81, 464, 376);
  rect(ui, gold, 248, 81, 464, 6);
  type('STAGE COMPLETE', 278, 128, 29, gold, 'left', true);
  mouse.add(572, 97, 124, 38, 'replay');
  type((padMode ? 'R1' : 'V') + '   REPLAY', 682, 124, 13, cream, 'right', true);
  type(road.name + '   /   ' + (road.length / 1000).toFixed(2) + ' KM', 279, 154, 16);
  // The stage grid's larger figures take the line: car and penalty move round them.
  type(chassis.name, 680, lowres ? 231 : 154, 14, gold, 'right', true);
  type(stamp(race.time + race.penalty), 276, 212, 51, cream, 'left', true);
  if (lowres) type('PENALTY   +' + race.penalty + ' s', 279, 231, 14, gold);
  else type('PENALTY   +' + race.penalty + ' s', 680, 207, 14, gold, 'right');
  if (newRecord) {
    ribbon(lowres ? 588 : 560, 172, lowres ? 112 : 122, 22, hot);
    type(lowres ? 'NEW BEST' : 'NEW RECORD', lowres ? 648 : 623, 188, 13, cream, 'center', true);
  }
  const ch = save.champ,
    champ = mode === 'champ' && ch?.times.length;
  if (champ) {
    // Classification of this special against the field.
    stageBoard(ch, ch.times.length - 1).forEach((row, i, all) => {
      const y = 243 + i * 19,
        color = row.you ? gold : cream;
      type(String(i + 1), 292, y, 14, color, 'right');
      type(row.name === 'YOU' ? chassis.name : row.name, 306, y, 14, color, 'left', true);
      type(i ? '+' + (row.time - all[0].time).toFixed(3) : stamp(row.time), 680, y, 14, color, 'right');
    });
  } else
  for (const [i, t] of race.splits.entries()) {
    const y = 254 + i * 30;
    type(i === 3 ? 'FINISH' : 'SPLIT ' + (i + 1), 280, y, 16, cream, 'left', true);
    type(stamp(t), 523, y, 18, cream, 'right');
    if (race.best) {
      const diff = t - race.best[i];
      type((diff > 0 ? '+' : '') + diff.toFixed(3), 680, y, 17, diff > 0 ? '#ff7754' : '#63eba4', 'right');
    }
  }
  if (!champ) {
    type('SEED ' + road.seed, 279, 378, 13, '#a2b3ca');
    if (race.best) type('VS PERSONAL BEST', 680, 378, 13, '#a2b3ca', 'right');
  }
  ribbon(263, 399, 425, 42, gold);
  const keys = padMode ? ['×', 'L1', '○'] : ['T', 'N', '⌫'];
  const space = lowres ? ' ' : '   ';
  const actions = champ ? [[(padMode ? '×' : 'ENTER') + '   CONTINUE', 'accept']] : [
    [keys[0] + space + 'RETRY', 'accept'],
    mode === 'quick' ? [keys[1] + space + 'NEW SPECIAL', 'next'] : [keys[2] + space + 'MENU', 'back'],
  ];
  const gap = lowres ? '   ' : '      /      ';
  const width = typeWidth(actions.map(([label]) => label).join(gap), 18);
  const label = mouse.labels(actions, gap, 480, 427, 18, 'center', 42, (433 - width) / 2);
  type(label, 480, 427, 18, ink, 'center', true);
  if (!champ) {
    const saved = stageEntry(road)?.fav;
    const links = [
      [(padMode ? '□   ' : 'F   ') + (saved ? 'REMOVE FAVOURITE' : 'SAVE AS FAVOURITE'), 'fav'],
      [(padMode ? 'CREATE' : 'L') + '   SHARE LINK', 'share'],
    ];
    if (mode === 'quick') links.push([(padMode ? '○' : '⌫') + '   MENU', 'back']);
    ui.shadowColor = ink;
    ui.shadowBlur = 3;
    type(mouse.labels(links, '        ', 480, 482, 13), 480, 482, 13, cream, 'center', true);
    ui.shadowBlur = 0;
  }
}
function stageMap(c) {
  ui.save();
  ui.translate(130, 420);
  ui.beginPath();
  ui.rect(-106, -129, 212, 40 + 129);
  ui.clip();
  const a = cos(c.near.yaw),
    b = sin(c.near.yaw);
  const pts = [];
  for (let i = max(0, c.near.index - 14); i <= c.near.index + 85; i++) {
    const p = road.at(i),
      dx = p.x - c.x,
      dz = p.z - c.z;
    if (p.s > road.length) break;
    pts.push((dx * a - dz * b) * 0.73, -(dx * b + dz * a) * 0.73);
  }
  hardLine(ui, panelColor, 9, pts);
  hardLine(ui, cream, 4, pts);
  ui.rotate(c.yaw - c.near.yaw);
  poly(ui, ink, 0, -15, -11, 11, 0, 7, 11, 11);
  poly(ui, gold, 0, -10, -7, 7, 0, 4, 7, 7);
  ui.restore();
}
function stageHUD(c) {
  // A multiplayer stage has its own start panel and results.
  if (netStageHUD()) return;
  if (race.phase === 'finished') {
    results();
    return;
  }
  const dist = clamp(c.near.s, 0, road.length);
  if (race.phase === 'ready') {
    const best = recordFor(road, chassis),
      ch = save.champ;
    mouse.add(24, 204, 300, 26, 'fav');
    mouse.add(213, 363, 111, 36, 'view');
    rect(ui, ink, 24, 204, 300, 26);
    type(tyre.name, 41, 222, 13, cream, 'left', true);
    type(padMode ? '□   TYRES + ASSISTS' : 'F   TYRES + ASSISTS', 310, 222, 13, gold, 'right', true);
    rect(ui, ink, 24, 233, 300, 26);
    type(
      mode === 'champ' && ch
        ? 'CHAMPIONSHIP   SS ' + (ch.times.length + 1) + ' / ' + seasonLength()
        : { quick: 'QUICK RALLY', trial: 'TIME TRIAL', daily: 'DAILY SPECIAL', champ: 'CHAMPIONSHIP' }[mode],
      41,
      251,
      13,
      gold,
      'left',
      true,
    );
    type(best ? 'BEST   ' + stamp(best.splits[3]) : 'NO TIME SET', 310, 251, 13, cream, 'right');
    const locked = mode === 'daily' || mode === 'champ';
    rect(ui, panelColor, 24, 262, 300, 137);
    rect(ui, hot, 24, 262, 6, 35);
    type(road.name, 41, 289, typeWidth(road.name, 21) > 185 ? 17 : 21, cream, 'left', true);
    type((road.length / 1000).toFixed(2) + ' KM', 310, 289, 15, gold, 'right', true);
    routeDiagram(45, 305, 258, 54);
    type('SEED ' + road.seed, 41, 385, 13, '#c7daee');
    type(padMode ? '△   VIEW' : 'C   VIEW', 309, 385, 14, gold, 'right', true);
    if (!locked) mouse.adjust(24, 403, 300, 67, 174);
    rect(ui, ink, 24, 403, 300, 67);
    type(
      locked ? 'EVENT CAR' : padMode ? 'D-PAD   CAR' : '←  →   CAR',
      42,
      425,
      13,
      gold,
      'left',
      true,
    );
    type(classOf(chassis) + '   ' + carCount(), 308, 425, 13, cream, 'right');
    type(chassis.name, 173, 455, 17, cream, 'center', true);
    for (const dir of locked ? [] : [-1, 1]) {
      const x = 174 + dir * 132;
      poly(ui, gold, x + dir * 6, 448, x - dir * 4, 457, x - dir * 4, 439);
    }
    const actions = [[(input.throttle ? 'GAS' : padMode ? 'R2' : 'W') + '   START', 'start']];
    if (mode === 'quick') actions.push([(padMode ? 'L1' : 'N') + '   NEW SPECIAL', 'next']);
    const go = mouse.labels(actions, '      /      ', 42, 502, 15, 'left', 42, 22);
    const wide = max(300, typeWidth(go, 15) + 44);
    if (mode !== 'quick') mouse.add(16, 475, wide + 8, 42, 'start');
    ribbon(16, 475, wide, 42, gold);
    type(go, 20 + wide / 2, 502, 15, ink, 'center', true);
    ui.shadowColor = ink;
    ui.shadowBlur = 3;
    const links = [[(padMode ? '○' : '⌫') + '   MENU', 'back'], [(padMode ? 'CREATE' : 'L') + '   SHARE', 'share']];
    if (mode === 'quick') links.unshift([padMode ? 'D-PAD ▲▼   RALLY' : '↑ ↓   RALLY', 'down']);
    type(mouse.labels(links, '      ', 24, 533, 12, 'left', 22), 24, 533, 12, cream, 'left', true);
    if (mode === 'quick') mouse.add(16, 517, padMode ? 57 : 18, 23, 'up');
    ui.shadowBlur = 0;
    if (!paused) {
      mouse.add(665, 23, 271, 33, 'pause');
      ribbon(665, 23, 263, 33, panelColor);
      type(
        (padMode ? 'OPTIONS' : 'ESC') +
          '   /   CO-DRIVER   ' +
          (muted ? 'OFF' : ['OFF', 'ON', 'EARLY'][voiceMode]),
        800,
        45,
        14,
        cream,
        'center',
        true,
      );
    }
    return;
  }
  ribbon(732, 18, 200, 54, panelColor);
  ribbon(732, 69, 198, 4, hot);
  type(stamp(race.time + race.penalty), 918, 56, lowres ? 30 : 28, cream, 'right', true);
  if (race.phase === 'countdown' || race.time < 0.72) {
    const str = race.phase === 'running' ? 'GO!' : String(max(1, Math.ceil(race.countdown)));
    type(str, 483, 189, 84, ink, 'center', true);
    type(str, 480, 185, 84, gold, 'center', true);
  } else if (abs(wrap(c.yaw - c.near.yaw)) > 2.16) {
    ribbon(386, 26, 180, 41, hot);
    type('WRONG WAY', 480, 54, 20, cream, 'center', true);
  } else if (showNotes) {
    const notes = upcoming(c, voiceMode === 2);
    // Text cannot shrink on the stage grid, so later cards keep full size there.
    const pitch = lowres ? 120 : 96,
      start = 480 - ((notes.length - 1) * pitch) / 2 + (lowres ? 0 : 5);
    notes.forEach((note, i) => paceCard(note, dist, start + pitch * i, i && !lowres ? 0.78 : 1));
  }
  // The telemetry readout takes the map's place.
  if (race.phase === 'running' && !debugOn) stageMap(c);
  ribbon(16, 465, 286, 52, panelColor);
  type(road.name, 35, 489, 16, cream, 'left', true);
  type(((road.length - dist) / 1000).toFixed(2) + (lowres ? ' KM' : ' KM LEFT'), 287, 489, 14, cream, 'right');
  rect(ui, '#637086', 33, 499, 252, 6);
  rect(ui, gold, 33, 499, (252 * dist) / road.length, 6);
  for (let i = 1; i <= 3; i++) rect(ui, cream, 33 + 63 * i, 496, 3, 12);
  if (race.flash > 0) {
    const i = race.splits.length - 1,
      t = race.splits[i];
    ribbon(lowres ? 690 : 734, 80, lowres ? 235 : 191, 32, panelColor);
    type('S' + (i + 1) + '   ' + stamp(t), 912, 102, 18, gold, 'right', true);
    if (race.best) {
      const diff = t - race.best[i];
      ribbon(799, 113, 119, 27, ink);
      type((diff > 0 ? '+' : '') + diff.toFixed(3), 904, 133, 16, diff > 0 ? '#ff7754' : '#63eba4', 'right');
    }
  }
  if (race.penalty) type('+' + race.penalty + ' s', 276, 455, 17, gold, 'right', true);
}
