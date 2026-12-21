'use strict';
// Front end: main menu, garage, time trial list, seed entry and championship.
// Every screen is drawn over the selected car circling on the start line,
// except the garage and workshop, which have a hall of their own (garage.js).
const mainItems = ['QUICK RALLY', 'CHAMPIONSHIP', 'TIME TRIAL', 'MULTIPLAYER', 'GARAGE', 'OPTIONS'];
let menuIndex = 0,
  trialIndex = 0,
  trialTop = 0,
  seedText = '0000000000',
  seedCursor = 0,
  seedRegion = regions[0],
  abandon = false;
let rallyIndex = 0,
  stagePick = 0;
// Four fixed specials per rally, the same for everybody, beside the fresh ones.
const classics = new Map();
function classicStages(reg) {
  if (!classics.has(reg.id))
    classics.set(
      reg.id,
      [1, 2, 3, 4].map((k) => {
        const seed = (reg.salt * 31 + k * 7919 + 98) >>> 0,
          stage = buildStage(seed, reg);
        return {
          seed,
          name: stage.name,
          km: stage.length / 1000,
          weather: stage.weather,
          outline: stage.points.filter((p, i) => p.s <= stage.length && i % 6 === 0).map((p) => [p.z, p.x]),
        };
      }),
    );
  return classics.get(reg.id);
}
// Garage rows: livery, tyres, class, car, workshop.
let garageRow = 3;
// Workshop: the page of parts shown, the row on it (0 is the page itself)
// and whether a return to stock is waiting to be confirmed.
let tunePage = 0,
  tuneRow = 0,
  tuneReset = false;
// The items on this page that the car has.
const mechanicalPages = tunePages.filter((name) => name !== 'STYLING');
const workshopPages = () => classOf(chassis) === 'JDM' ? tunePages : mechanicalPages;
const tuneRows = () => tuneItems.filter((it) => it.page === workshopPages()[tunePage] && (!it.when || it.when(chassis, rig.steps)));
const tuneChanges = () => Object.values(rig.steps).filter(Boolean).length;
function tuneStep(item, turn) {
  const tune = (tunes[chassis.id] ??= {}),
    now = rig.steps[item.key],
    next = clamp(now + turn, tuneBound(item.lo, chassis), tuneBound(item.hi, chassis));
  if (next === now) return;
  if (next) tune[item.key] = next;
  else delete tune[item.key];
  persist();
  restart();
}
// Breaks a line of small print to fit a width.
function wrapText(text, size, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = lines.at(-1) ? lines.at(-1) + ' ' + word : word;
    if (typeWidth(longer, size) > width && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}
// Place of the car within its class, as '02 / 05'.
const carCount = () => {
  const mates = classmates(chassis);
  return String(mates.indexOf(chassis) + 1).padStart(2, '0') + ' / ' + String(mates.length).padStart(2, '0');
};
const tyreChoices = () => ['auto'].concat(tyres.map((t) => t.id));
function cycleTyre(turn) {
  const list = tyreChoices();
  setup.tyre = list[(list.indexOf(setup.tyre) + turn + list.length) % list.length];
  storeOptions();
}
const tyreLabel = () => tyre.name + (setup.tyre === 'auto' ? '   (CREW)' : '');
function driveLabel() {
  const front = Math.round(rig.frontTorque * 100);
  return layout === 'AWD' ? front + ' / ' + (100 - front) + ' AWD' : layout;
}
const regionOf = (id) => regions.find((r) => r.id === id) ?? regions[0];
const seasonDone = (ch) => ch.times.length >= seasonLength();

function showToast() {
  if (performance.now() > toastUntil) return;
  const wide = max(292, typeWidth(toastText, 15) + 40);
  ribbon(476 - wide / 2, 500, wide, 30, ink);
  type(toastText, 480, 521, 15, gold, 'center', true);
}
function prompts(...pairs) {
  const keys = {
    ENTER: 'accept', '⌫': 'back', F: 'fav', N: 'next',
    '↑ ↓': ['up', 'down'], ARROWS: ['left', 'right'],
  };
  const parts = pairs.map(([pad, keyboard, what]) => [(padMode ? pad : keyboard) + '   ' + what, keys[keyboard]]);
  const text = mouse.labels(parts, '      /      ', 42, 502, 15, 'left', 42, 22);
  const width = typeWidth(text, 15) + 44;
  ribbon(16, 475, width, 42, gold);
  type(text, 16 + width / 2 + 4, 502, 15, ink, 'center', true);
}
function sheet(x, y, w, h, title, right = '') {
  rect(ui, panelColor, x, y, w, h);
  rect(ui, hot, x, y, 6, 35);
  const room = w - 31 - (right ? typeWidth(right, 13) + 16 : 0);
  type(title, x + 17, y + 27, typeWidth(title, 21) > room ? 17 : 21, cream, 'left', true);
  if (right) type(right, x + w - 14, y + 26, 13, gold, 'right', true);
}

function trialRows() {
  const day = dailySpecial();
  const rows = [
    {
      title: 'DAILY SPECIAL',
      detail: day.label + '   ' + day.region.name + '   ' + day.car.name,
      best: save.records[recordKey(day.region.id, day.seed, day.car.id)],
      go() {
        chassis = day.car;
        mode = 'daily';
        loadStage(day.seed, day.region);
        screen = null;
      },
    },
    {
      title: 'ENTER SEED',
      detail: 'DRIVE A STAGE SOMEBODY SHARED',
      go() {
        seedText = String(road.seed ?? 0).padStart(10, '0');
        seedRegion = road.region ?? region;
        seedCursor = 0;
        screen = 'seed';
      },
    },
  ];
  for (const s of save.stages)
    rows.push({
      title: s.name,
      saved: s.fav,
      detail: regionOf(s.r).name + '   ' + s.km.toFixed(2) + ' KM' + (s.w ? '   ' + (conditionOf(s.w)?.name ?? '') : ''),
      best: save.records[recordKey(s.r, s.seed, chassis.id, s.w)],
      go() {
        mode = 'trial';
        loadStage(s.seed, regionOf(s.r), false, s.w);
        screen = null;
      },
      fav() {
        s.fav = !s.fav;
        save.stages.sort((a, b) => b.fav - a.fav || b.at - a.at);
        trialIndex = 2 + save.stages.indexOf(s);
        persist();
      },
    });
  return rows;
}
function seedDigit(n) {
  if (seedCursor > 9) return;
  seedText = seedText.slice(0, seedCursor) + n + seedText.slice(seedCursor + 1);
  seedCursor = min(9, seedCursor + 1);
}
function startChampStage() {
  const ch = save.champ,
    index = ch.times.length,
    next = seasonStage(ch, index);
  chassis = cars.find((c) => c.id === ch.car) ?? chassis;
  mode = 'champ';
  loadStage(next.seed, next.region);
  if (!ch.field[index]) {
    ch.field[index] = rivalTimes(ch, index, road);
    persist();
  }
  screen = null;
}
function menuCommand(key) {
  const turn = key === 'left' ? -1 : key === 'right' ? 1 : 0,
    move = key === 'up' ? -1 : key === 'down' ? 1 : 0;
  if (screen === 'menu') {
    menuIndex = (menuIndex + move + mainItems.length) % mainItems.length;
    if (key !== 'accept') return;
    if (menuIndex === 0) {
      screen = 'rally';
      rallyIndex = max(0, regions.indexOf(region));
      stagePick = 0;
    } else {
      screen = ['', 'champ', 'trial', 'mp', 'garage', 'options'][menuIndex];
      selection = 0;
      panelPage = '';
      abandon = false;
    }
    return;
  }
  if (key === 'back' || key === 'pause') {
    screen = screen === 'seed' ? 'trial' : screen === 'tune' ? 'garage' : 'menu';
    return;
  }
  if (screen === 'rally') {
    rallyIndex = (rallyIndex + move + regions.length) % regions.length;
    if (move) stagePick = 0;
    stagePick = (stagePick + turn + 5) % 5;
    // The fresh special's sky and time of day, kept with the options.
    if (!stagePick && (key === 'fav' || key === 'next')) {
      const [name, list] = key === 'fav' ? ['sky', skyChoices] : ['time', timeChoices];
      save.opts[name] = list[(list.indexOf(save.opts[name] ?? 'auto') + 1) % list.length];
      persist();
    }
    if (key === 'accept') {
      region = regions[rallyIndex];
      chassis = cars.find((c) => c.id === save.opts.car) ?? chassis;
      storeOptions();
      if (stagePick) {
        mode = 'trial';
        loadStage(classicStages(region)[stagePick - 1].seed, region);
      } else {
        mode = 'quick';
        changeRoad(false);
      }
      screen = null;
    }
  } else if (screen === 'garage') {
    garageRow = (garageRow + move + 5) % 5;
    if (turn && garageRow === 0) nextLivery(turn);
    else if (turn && garageRow > 1 && garageRow < 4) {
      if (mode === 'daily' || mode === 'champ') mode = 'trial';
      if (garageRow === 2) restart('class');
      else {
        // The car row stays within the class.
        const mates = classmates(chassis),
          next = mates[(mates.indexOf(chassis) + turn + mates.length) % mates.length];
        restart(cars.indexOf(next) - cars.indexOf(chassis));
      }
    }
    if (key === 'accept' && garageRow === 1) openSetup('garage');
    else if (key === 'accept' && garageRow === 4) {
      screen = 'tune';
      tunePage = 0;
      tuneRow = 0;
      tuneReset = false;
      // The daily special is driven stock, so tuning leaves it.
      if (mode === 'daily') {
        mode = 'trial';
        restart();
      }
    } else if (key === 'accept') screen = 'menu';
  } else if (screen === 'tune') {
    const items = tuneRows();
    tuneRow = (min(tuneRow, items.length) + move + items.length + 1) % (items.length + 1);
    if (key !== 'next') tuneReset = false;
    if (turn && !tuneRow) tunePage = (tunePage + turn + workshopPages().length) % workshopPages().length;
    else if (turn) tuneStep(items[tuneRow - 1], turn);
    if (key === 'fav') {
      Object.assign((tunes[chassis.id] ??= {}), driftSetup);
      persist();
      restart();
      toast('DRIFT SETUP FITTED');
    }
    if (key === 'next') {
      if (tuneReset) {
        delete tunes[chassis.id];
        persist();
        restart();
        toast('BACK TO STOCK');
      }
      tuneReset = !tuneReset;
    }
    if (key === 'accept') screen = 'garage';
  } else if (screen === 'trial') {
    const rows = trialRows();
    trialIndex = (min(trialIndex, rows.length - 1) + move + rows.length) % rows.length;
    if (key === 'accept') rows[trialIndex].go();
    if (key === 'fav') rows[trialIndex].fav?.();
  } else if (screen === 'seed') {
    seedCursor = (seedCursor + turn + 11) % 11;
    if (move && seedCursor === 10)
      seedRegion = regions[(regions.indexOf(seedRegion) + move + regions.length) % regions.length];
    else if (move) {
      const digit = (Number(seedText[seedCursor]) - move + 10) % 10;
      seedText = seedText.slice(0, seedCursor) + digit + seedText.slice(seedCursor + 1);
    }
    if (key === 'accept') {
      const seed = min(Number(seedText), 4294967295);
      try {
        mode = 'trial';
        loadStage(seed, seedRegion);
        screen = null;
      } catch {
        toast('NO SAFE ROAD FOR THIS SEED');
      }
    }
  } else if (screen === 'champ') {
    const ch = save.champ;
    if (key === 'accept') {
      if (!ch || seasonDone(ch)) newSeason(chassis.id);
      else startChampStage();
      abandon = false;
    }
    if (key === 'next' && ch && !seasonDone(ch)) {
      if (abandon) {
        save.champ = null;
        persist();
      }
      abandon = !abandon;
    }
  }
}

function menuHUD() {
  if (screen === 'menu') {
    mainItems.forEach((s, i) => {
      const y = 160 + i * 41,
        on = i === menuIndex;
      mouse.add(30, y, 326, 40, 'accept', () => menuIndex = i);
      ribbon(30, y, on ? 318 : 296, 39, on ? gold : panelColor);
      if (on) ribbon(30, y, 6, 39, hot);
      type(s, 58, y + 28, 24, on ? ink : cream, 'left', true);
    });
    const ch = save.champ;
    const about = [
      'EIGHT RALLIES. FOUR CLASSIC STAGES EACH, OR A FRESH SPECIAL.',
      !ch
        ? 'EIGHT RALLIES, SIXTEEN SPECIALS, SEVEN RIVALS.'
        : seasonDone(ch)
          ? 'SEASON COMPLETE. SEE THE FINAL STANDINGS.'
          : 'SEASON IN PROGRESS   /   SS ' + (ch.times.length + 1) + ' OF ' + seasonLength(),
      'DAILY SPECIAL, SHARED SEEDS AND ' + save.stages.length + ' SAVED STAGES. RACE YOUR GHOST.',
      'RACE FRIENDS ON ONE STAGE. TIME ATTACK, OR TANDEM WITH CONTACT.',
      chassis.name + '   /   ' + chassis.blurb,
      'STEERING, SOUND, CO-DRIVER AND GHOST CAR.',
    ][menuIndex];
    ribbon(22, 410, 520, 30, ink);
    type(about, 44, 430, 13, cream, 'left', true);
    prompts(['×', 'ENTER', 'SELECT'], ['D-PAD', '↑ ↓', 'CHOOSE']);
    return;
  }
  if (screen === 'rally') {
    const reg = regions[rallyIndex],
      stages = classicStages(reg);
    sheet(24, 104, 250, 356, 'RALLY');
    regions.forEach((r, i) => {
      const y = 148 + i * 38,
        on = i === rallyIndex;
      mouse.add(32, y, 236, 36, () => {
        if (rallyIndex !== i) stagePick = 0;
        rallyIndex = i;
      });
      if (on) ribbon(32, y, 228, 36, gold);
      flag(r.id, 48, y + 11);
      type(r.name, 84, y + 15, 17, on ? ink : cream, 'left', true);
      type(r.surface, 84, y + 30, 10, on ? ink : '#9fb0c9');
    });
    const feel = reg.grip >= 1.2 ? 'HIGH GRIP' : reg.grip >= 0.95 ? 'MEDIUM GRIP' : reg.grip >= 0.75 ? 'LOOSE' : 'LOW GRIP';
    sheet(286, 104, 330, 356, reg.name, feel);
    const rows = [{ name: 'FRESH SPECIAL', detail: 'A NEW ROAD EVERY TIME' }].concat(
      stages.map((st, i) => ({
        name: 'SS' + (i + 1) + '   ' + st.name,
        detail: st.km.toFixed(2) + ' KM   ' + conditions[st.weather].name,
        best: save.records[recordKey(reg.id, st.seed, chassis.id)],
      })),
    );
    rows.forEach((row, i) => {
      const y = 148 + i * 38,
        on = i === stagePick,
        color = on ? ink : cream;
      mouse.add(294, y, 314, 34, () => {
        if (stagePick === i) command('accept');
        else stagePick = i;
      });
      if (on) ribbon(294, y, 306, 34, gold);
      type(row.name, 310, y + 14, 15, color, 'left', true);
      type(row.detail, 310, y + 30, 10, on ? ink : '#9fb0c9');
      if (row.best) type(stamp(row.best.splits[3]), 596, y + 22, 13, color, 'right');
    });
    // Outline of the chosen stage, start in yellow and finish in red.
    rect(ui, ink, 296, 346, 310, 100);
    if (stagePick) {
      const pts = stages[stagePick - 1].outline,
        xs = pts.map((p) => p[1]),
        low = min(...xs),
        high = max(...xs),
        far = pts.at(-1)[0];
      const scale = min(286 / far, 80 / max(1, high - low));
      const px = (p) => 308 + (286 - far * scale) / 2 + p[0] * scale,
        py = (p) => 396 + (p[1] - (low + high) / 2) * scale;
      hardLine(
        ui,
        cream,
        3,
        pts.flatMap((p) => [px(p), py(p)]),
      );
      for (const p of [pts[0], pts.at(-1)]) hardDisc(ui, p === pts[0] ? gold : hot, px(p), py(p), 5);
    } else {
      const label = (id) => (id === 'auto' ? 'ANY' : id === 'day' ? 'DAY' : conditions[id].name);
      [
        [padMode ? '□' : 'F', 'WEATHER', save.opts.sky ?? 'auto'],
        [padMode ? '△' : 'N', 'TIME OF DAY', save.opts.time ?? 'auto'],
      ].forEach(([button, name, id], i) => {
        const y = 374 + i * 28;
        mouse.add(296, y - 20, 310, 28, i ? 'next' : 'fav');
        type(button, 318, y, 15, gold, 'center', true);
        type(name, 336, y, 15, cream, 'left', true);
        type(label(id), 590, y, 15, id === 'auto' ? '#9fb0c9' : gold, 'right', true);
      });
      type('ANY LEAVES IT TO THE ROAD', 451, 434, 10, '#9fb0c9', 'center');
    }
    prompts(['×', 'ENTER', 'DRIVE'], ['D-PAD', 'ARROWS', 'RALLY  /  STAGE'], ['○', '⌫', 'BACK']);
    return;
  }
  if (screen === 'garage') {
    const stock = chassis.gears.at(-1),
      changes = tuneChanges();
    sheet(24, 150, 380, 312, chassis.name);
    // Five stars, the unearned ones dimmed.
    type('★'.repeat(5), 41, 208, 17, '#47516a');
    type('★'.repeat(chassis.stars), 41, 208, 17, gold);
    type('DIFFICULTY', 53 + typeWidth('★'.repeat(5), 17), 206, 12, '#c7daee');
    type(classOf(chassis) + '   ' + carCount(), 388, 206, 13, gold, 'right', true);
    type(chassis.blurb, 41, 236, 13, cream, 'left', true);
    const bars = [
      ['TRACTION', ((chassis.thrust * rig.power) / chassis.power - 6.5) / 4],
      ['TOP SPEED', (((chassis.limit * rig.gears.at(-1)) / stock) * 3.6 - 150) / 80],
      ['AGILITY', (2900 - rig.inertia) / 1400],
      ['LIGHTNESS', (1500 - rig.mass) / 420],
    ];
    bars.forEach(([name, value], i) => {
      const y = 254 + i * 21;
      type(name, 41, y + 10, 12, cream);
      rect(ui, '#47516a', 140, y, 246, 10);
      rect(ui, gold, 140, y, 246 * clamp(value, 0.05, 1), 10);
    });
    // What the highlighted setup row does, or the car's data sheet.
    const sheetLine = chassis.gears.length - 1 + '-SPEED      ' + driveLabel() + '      ' + Math.round(rig.mass) + ' KG';
    const about = [
      sheetLine,
      tyre.blurb,
      classOf(chassis) === 'JDM' ? 'ROAD CARS FOR THE TOUGE. MOSTLY RWD' : 'WORKS RALLY CARS. AWD AND ANTI-LAG',
      sheetLine,
      changes ? Math.round(horsepower(rig)) + ' HP      ' + changes + (changes > 1 ? ' PARTS AND SETTINGS CHANGED' : ' PART OR SETTING CHANGED') : 'EVERY PART AND SETTING AS IT LEFT THE FACTORY',
    ][garageRow];
    type(about, 41, 346, 12, '#c7daee');
    const rows = [
      ['LIVERY', liveries[chassis.id][liveryIndex(chassis)].name],
      ['TYRES + ASSISTS', tyre.name + (setup.tc ? '   TC' : '') + (setup.abs ? '   ABS' : '')],
      ['CLASS', classOf(chassis)],
      ['CAR', chassis.name],
      [classOf(chassis) === 'JDM' ? 'WORKSHOP + STYLING' : 'WORKSHOP', changes ? 'TUNED' : 'STOCK'],
    ];
    rows.forEach(([name, value], i) => {
      const y = 353 + i * 21,
        on = i === garageRow,
        door = i === 1 || i === 4;
      const focus = () => garageRow = i;
      if (door) mouse.add(32, y, 372, 21, 'accept', focus);
      else mouse.adjust(32, y, 372, 21, 386 - typeWidth(value + '   ►', 12), focus);
      if (on) ribbon(32, y, 364, 19, gold);
      type(name, 44, y + 14, 12, on ? ink : cream, 'left', true);
      type((on && !door ? '◄   ' : '') + value + (on ? (door ? '   ' + (padMode ? '×' : 'ENTER') : '   ►') : ''), 386, y + 14, 12, on ? ink : gold, 'right', true);
    });
    prompts(['D-PAD', 'ARROWS', 'ROW  /  CHANGE'], ['R-STICK', 'W A S D', 'LOOK / DRAG'], ['○', '⌫', 'BACK']);
    return;
  }
  if (screen === 'tune') {
    const items = tuneRows(),
      stock = build(chassis, {});
    tuneRow = min(tuneRow, items.length);
    sheet(24, 120, 380, 342, 'WORKSHOP', chassis.name);
    const top = !tuneRow;
    mouse.adjust(32, 160, 372, 22, 214, () => tuneRow = 0);
    if (top) ribbon(32, 160, 364, 21, gold);
    type('◄   ' + workshopPages()[tunePage] + '   ►', 214, 175, 13, top ? ink : gold, 'center', true);
    type(tunePage + 1 + ' / ' + workshopPages().length, 386, 175, 10, top ? ink : '#9fb0c9', 'right');
    items.forEach((it, i) => {
      const y = 188 + i * 23,
        on = i + 1 === tuneRow,
        value = it.text(rig.steps[it.key], rig, chassis);
      mouse.adjust(32, y, 372, 23, 386 - typeWidth(value + '   ►', 12), () => tuneRow = i + 1);
      if (on) ribbon(32, y, 364, 21, gold);
      type((rig.steps[it.key] ? '• ' : '') + it.name, 44, y + 15, 12, on ? ink : cream, 'left', true);
      type((on ? '◄   ' : '') + value + (on ? '   ►' : ''), 386, y + 15, 12, on ? ink : gold, 'right', true);
    });
    const note = !top
      ? items[tuneRow - 1].note
      : items[0]?.page === 'STYLING'
        ? 'VISUAL ONLY. ROTATE WITH ' + (padMode ? 'THE RIGHT STICK' : 'W A S D') + ' TO INSPECT THE FIT'
        : 'CHOOSE A PART OF THE CAR, THEN A ROW TO CHANGE. EVERY CAR KEEPS ITS OWN SETUP';
    wrapText(note, 12, 346).forEach((line, i) => type(line, 41, 342 + i * 15, 12, '#c7daee'));
    rect(ui, '#47516a', 41, 366, 346, 2);
    // What the whole setup adds up to, in gold where it differs from stock.
    const circle = (r) => (2 * r.wheelbase) / sin(r.lock);
    const figures = [
      ['POWER', (r) => Math.round(horsepower(r)) + ' HP'],
      ['WEIGHT', (r) => Math.round(r.mass) + ' KG'],
      ['KG / HP', (r) => (r.mass / horsepower(r)).toFixed(2)],
      ['TOP GEAR', (r) => Math.round(r.gears.at(-1)) + ' KM/H'],
      ['FRONT WEIGHT', (r) => Math.round(r.frontShare * 100) + ' %'],
      ['TURN CIRCLE', (r) => circle(r).toFixed(1) + ' M'],
    ];
    figures.forEach(([name, read], i) => {
      const x = 41 + (i % 2) * 180,
        y = 390 + floor(i / 2) * 21,
        value = read(rig);
      type(name, x, y, 11, '#9fb0c9');
      type(value, x + 166, y, 13, value === read(stock) ? cream : gold, 'right', true);
    });
    if (tuneReset) {
      ribbon(250, 440, 300, 28, hot);
      mouse.add(250, 440, 308, 28, 'next');
      type((padMode ? '△' : 'N') + '   AGAIN TO RETURN TO STOCK', 402, 459, 13, cream, 'center', true);
    }
    prompts(['D-PAD', 'ARROWS', 'ROW  /  CHANGE'], ['□', 'F', 'DRIFT SETUP'], ['△', 'N', 'STOCK'], ['○', '⌫', 'BACK']);
    return;
  }
  if (screen === 'trial') {
    const rows = trialRows(),
      visible = 8;
    trialIndex = min(trialIndex, rows.length - 1);
    // Keep the list still when the mouse crosses the last visible row.
    const last = max(0, rows.length - visible);
    trialTop = clamp(trialTop, max(0, trialIndex - visible + 1), min(trialIndex, last));
    const top = trialTop;
    function scroll(dir) {
      trialTop = clamp(top + dir, 0, last);
      trialIndex = clamp(trialIndex, trialTop, trialTop + visible - 1);
    }
    const arrows = [() => scroll(-1), () => scroll(1)];
    sheet(24, 112, 620, 348, 'TIME TRIAL', chassis.name);
    rows.slice(top, top + visible).forEach((row, k) => {
      const y = 158 + k * 36,
        on = top + k === trialIndex,
        color = on ? ink : cream;
      mouse.add(34, y, 602, 36, 'accept', () => trialIndex = top + k, arrows);
      if (on) ribbon(34, y, 594, 32, gold);
      if (row.fav) {
        type('★', 49, y + 21, 14, row.saved ? (on ? ink : gold) : on ? '#b49526' : '#47516a', 'center');
        mouse.add(34, y, 28, 36, 'fav', () => trialIndex = top + k, arrows);
        type(row.title, 65, y + 22, 17, color, 'left', true);
      } else type(row.title, 52, y + 22, 17, color, 'left', true);
      type(row.detail, 215, y + 21, 12, on ? ink : '#c7daee');
      if (row.best) type(stamp(row.best.splits[3]), 628, y + 22, 15, color, 'right');
      else if (row.best !== undefined || top + k !== 1) type('--:--.---', 628, y + 22, 15, on ? ink : '#7d8aa3', 'right');
    });
    if (last) {
      arrows.forEach((action, i) => {
        if (i ? top === last : !top) return;
        const x = 299 + i * 70;
        type(i ? '▼' : '▲', x, 456, 13, gold, 'center');
        mouse.add(x - 34, 444, 68, 23, action, null, arrows);
      });
    }
    const extra = rows[trialIndex].fav ? [['□', 'F', 'FAVOURITE']] : [];
    prompts(['×', 'ENTER', 'DRIVE'], ...extra, ['○', '⌫', 'BACK']);
    return;
  }
  if (screen === 'seed') {
    sheet(24, 170, 470, 250, 'ENTER SEED');
    for (let i = 0; i < 10; i++) {
      const x = 44 + i * 40,
        on = i === seedCursor;
      mouse.digit(x - 2, 206, 38, 80, () => seedCursor = i);
      rect(ui, on ? gold : '#22304f', x, 222, 34, 48);
      type(seedText[i], x + 17, 257, 30, on ? ink : cream, 'center', true);
      if (on) {
        poly(ui, gold, x + 17, 210, x + 9, 218, x + 25, 218);
        poly(ui, gold, x + 17, 282, x + 9, 274, x + 25, 274);
      }
    }
    const on = seedCursor === 10;
    mouse.adjust(38, 300, 404, 34, 424 - typeWidth(seedRegion.name + '   /   ' + seedRegion.surface + '   ▼', 15),
      () => seedCursor = 10, true);
    if (on) ribbon(38, 300, 396, 34, gold);
    type('RALLY', 58, 323, 15, on ? ink : cream, 'left', true);
    type('▲   ' + seedRegion.name + '   /   ' + seedRegion.surface + '   ▼', 424, 323, 15, on ? ink : gold, 'right', true);
    type(
      padMode ? 'D-PAD  ◄ ►  MOVE      ▲ ▼  CHANGE' : '←  →  MOVE      ↑  ↓  CHANGE      0–9  TYPE',
      44,
      372,
      12,
      '#c7daee',
    );
    type('A SEED, A RALLY AND A CAR ALWAYS GIVE THE SAME ROAD.', 44, 398, 12, '#c7daee');
    prompts(['×', 'ENTER', 'DRIVE'], ['○', '⌫', 'BACK']);
    return;
  }
  // Championship
  const ch = save.champ,
    live = ch ?? { times: [], field: [] },
    table = standings(live),
    car = cars.find((c) => c.id === ch?.car) ?? chassis;
  sheet(24, 104, 520, 360, 'CHAMPIONSHIP', car.name);
  const finished = ch && seasonDone(ch),
    place = table.findIndex((row) => row.you) + 1;
  let status;
  if (!ch) status = regions.length + ' RALLIES      ' + legsPerRally + ' SPECIALS EACH      10-6-4-3-2-1 POINTS';
  else if (finished) status = place === 1 ? 'CHAMPION!   THE TITLE IS YOURS.' : 'SEASON COMPLETE   /   YOU FINISHED P' + place;
  else {
    const stage = seasonStage(ch, ch.times.length);
    status =
      'ROUND ' +
      (regions.indexOf(stage.region) + 1) +
      ' / ' +
      regions.length +
      '      ' +
      stage.region.name +
      '   /   ' +
      stage.region.surface +
      '      SS ' +
      (ch.times.length + 1) +
      ' / ' +
      seasonLength();
  }
  rect(ui, ink, 24, 143, 520, 28);
  type(status, 41, 162, 13, finished && place === 1 ? gold : cream, 'left', true);
  type('DRIVER', 84, 192, 11, '#8fa0bb');
  type(live.times.length % legsPerRally ? 'RALLY SO FAR' : 'LAST RALLY', 430, 192, 11, '#8fa0bb', 'right');
  type('PTS', 526, 192, 11, '#8fa0bb', 'right');
  const lead = min(...table.map((row) => row.rally));
  table.forEach((row, i) => {
    const y = 200 + i * 29,
      color = row.you ? gold : cream;
    if (row.you) rect(ui, 'rgba(255,218,38,.13)', 34, y, 500, 26);
    type(String(i + 1), 62, y + 19, 16, color, 'right', true);
    type(row.you ? 'YOU   /   ' + car.name : row.name, 84, y + 19, 16, color, 'left', true);
    if (row.rally)
      type(row.rally === lead ? stamp(row.rally) : '+' + (row.rally - lead).toFixed(1), 430, y + 19, 14, color, 'right');
    type(String(row.points), 526, y + 19, 17, color, 'right', true);
  });
  if (abandon && ch) {
    ribbon(250, 440, 300, 28, hot);
    mouse.add(250, 440, 308, 28, 'next');
    type((padMode ? '△' : 'N') + '   AGAIN TO ABANDON THE SEASON', 402, 459, 13, cream, 'center', true);
  }
  if (!ch || finished) prompts(['×', 'ENTER', 'NEW SEASON'], ['○', '⌫', 'BACK']);
  else prompts(['×', 'ENTER', 'START STAGE'], ['△', 'N', 'ABANDON'], ['○', '⌫', 'BACK']);
}
