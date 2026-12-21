// Optional integration test. Set CHROME_PATH to a local Chrome executable.
const puppeteer = require('puppeteer');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: process.env.CHROME_PATH,
    args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--no-first-run'],
  });
  try {
    const page = await browser.newPage();
    page.on('console', (msg) => console.log(msg.text()));
    const errors = [];
    page.on('pageerror', (msg) => errors.push(msg));
    await page.setViewport({ width: 1280, height: 720 });
    await page.evaluateOnNewDocument(() => {
      window.requestAnimationFrame = (cb) => (window.nextFrame = cb);
      const pad = {
        index: 1,
        id: 'DualSense (simulated)',
        mapping: 'standard',
        connected: true,
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
        axes: [0, 0, 0, 0],
        vibrationActuator: {
          effects: ['dual-rumble'],
          playEffect: (type, params) => (window.rumbles.push(params), Promise.resolve('complete')),
          reset: () => (window.rumbles.push(null), Promise.resolve('complete')),
        },
      };
      window.rumbles = [];
      window.pad = pad;
      window.button = (i, value) => (pad.buttons[i] = { pressed: value > 0.5, value });
      window.simDevices = [];
      Object.defineProperty(navigator, 'getGamepads', { value: () => [null, pad.connected ? pad : null, ...simDevices] });
    });
    const base = pathToFileURL(path.resolve(__dirname, '../index.html')).href;
    await page.goto(base);
    await page.evaluate(() => {
      if (screen !== 'menu' || race.phase !== 'ready') throw Error('main menu on a plain launch');
      console.log('PASS main menu on a plain launch');
    });
    // A real Enter used to open the dialog and click its newly focused Close
    // button in the same event. Calling command() alone misses that default.
    const installerY = await page.evaluate(() => {
      screen = 'options';
      openPage('force');
      selection = panelRows().findIndex((row) => row[3]?.page === 'installer');
      window.nextFrame(performance.now() + 16);
      return 116 + 24 * selection;
    });
    await page.keyboard.press('Enter');
    if (!(await page.$eval('#ffb', (d) => d.open))) throw Error('Enter on FFB helper');
    await page.keyboard.press('Escape');
    await page.keyboard.press('ArrowDown');
    await page.setViewport({ width: 1000, height: 750 });
    const area = await page.$eval('main', (el) => el.getBoundingClientRect().toJSON());
    await page.mouse.click(area.left + area.width * 190 / 960, area.top + area.height * installerY / 540);
    await page.evaluate(() => {
      if (selection !== 0 || !ffbSetup.active) throw Error('click on unselected FFB helper row');
      console.log('PASS FFB helper opens with Enter and a scaled canvas click');
    });
    await page.keyboard.press('Escape');
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto(base + '?seed=1');
    await page.mouse.click(100, 100);
    await page.evaluate(() => {
      window.nextFrame(performance.now() + 16);
    });

    await page.evaluate(async () => {
      const ok = (b, msg) => {
        if (!b) throw Error(msg);
        console.log('PASS', msg);
      };
      const ticks = (n) => {
        poll();
        for (let i = 0; i < n; i++) update(1 / 120);
      };
      const press = (b) => {
        button(b, 1);
        ticks(1);
        button(b, 0);
        ticks(1);
      };
      ok(padMode && !paused, 'pad detected on slot 2');
      ok(road.seed === 1 && race.phase === 'ready', 'ready on known seed');
      ok(chassis.id === 'delta' && chassis.gears.length === 6, 'five-speed Delta ready');
      press(3);
      paint();
      ok(gridView === 1 && document.querySelector('#scene').width === 640, 'Triangle inspects the car');
      const original = road;
      press(14);
      ok(
        chassis.id === '206' && road === original && car.wheels[0].x === -chassis.track / 2,
        'left selects Peugeot without changing stage',
      );
      press(15);
      ok(chassis.id === 'delta' && road === original, 'right selects Delta');
      press(9);
      // Game is two rows up from Resume.
      press(12);
      press(12);
      press(0);
      ok(panelPage === 'game', 'Cross opens the Game sub-menu');
      press(13);
      press(15);
      ok(voiceMode === 2 && audio.radio.busy(), 'early pace notes and intercom preview');
      press(15);
      ok(voiceMode === 0 && !audio.radio.busy(), 'co-driver off');
      press(15);
      press(9);
      ok(voiceMode === 1 && !audio.radio.busy(), 'resume clears preview');
      button(7, 0.5);
      ticks(120);
      ok(car.speed === 0 && race.time === 0 && race.phase === 'countdown', 'countdown holds the car');
      ticks(240);
      ok(race.phase === 'running' && race.time === 0, 'clock starts on GO');
      paint();
      ok(
        audio.radio.busy() && document.querySelector('#scene').width === 320,
        'voiced start and chase camera',
      );
      pad.axes[0] = -0.055;
      ticks(150);
      ok(
        input.gas > 0.47 && input.gas < 0.51 && input.steer === 0 && car.speed > 2,
        'analog throttle and stick dead zone',
      );
      button(7, 1);
      ticks(230);
      button(7, 0.28);
      pad.axes[0] = 0.62;
      ticks(34);
      button(7, 0);
      button(0, 1);
      ticks(1);
      const spin = car.wheels.map((w) => w.spin);
      const turn = car.turn;
      ticks(29);
      ok(
        input.hand &&
          car.wheels.every((w, i) =>
            w.front ? !w.locked && w.spin !== spin[i] : w.locked && w.omega === 0,
          ),
        'Cross locks just the rear tyres',
      );
      ok(car.turn > turn, 'rear lock increases rotation during turn-in');
      // The stiffer tyres take slightly longer to build body slip. Check
      // the slide after 0.30 s, keeping the lock and yaw checks at 0.25 s.
      ticks(6);
      ok(wrap(car.yaw - car.course) > 0.045, 'holding the handbrake starts a slide');
      const buzz = () => (vibrate(performance.now()), rumbles.at(-1));
      for (let i = 0; i < 30 && rumble.slide(car) < 0.1; i++) ticks(1);
      ok(buzz()?.weakMagnitude > 0.2, 'a slide rumbles the weak motor');
      button(0, 0);
      pad.axes[0] = -0.6;
      ticks(15);
      ok(
        car.wheels.every((w, i) => !w.locked && w.spin !== spin[i]),
        'releasing Cross restores rolling',
      );
      ok(input.steer < -0.3 && input.steer > -0.6, 'analog countersteer');
      button(6, 0.7);
      button(7, 0);
      ticks(4);
      paint();
      sound();
      ok(input.brake > 0.65 && car.braking, 'brake trigger');
      race.knock = 14;
      ticks(1);
      ok(!race.knock && buzz()?.strongMagnitude > 0.8, 'a hard wall hit thumps the strong motor');
      rumble.stop();
      car.airborne = true;
      car.y += 0.8;
      car.vy = -2;
      let air = 0;
      while (car.airborne && air++ < 120) ticks(1);
      const thud = buzz();
      ok(!car.airborne && thud?.strongMagnitude > 0.5, 'a heavy touchdown thumps the strong motor');
      press(9);
      ok(buzz() === null, 'pausing stops the rumble');
      const before = car.x,
        timeBefore = race.time;
      ticks(100);
      ok(paused && car.x === before && race.time === timeBefore, 'Options pauses timer and car');
      ok(!audio.radio.busy(), 'pause cancels speech');
      ok(panelPage === '', 'pause opens at the top level');
      for (let i = 0; i < 3; i++) press(12);
      press(0);
      ok(panelPage === 'controls', 'Controls sub-menu');
      press(13);
      press(15);
      ok(setup.sensitivity > 1, 'sensitivity');
      press(13);
      press(14);
      ok(setup.deadzone < 0.09, 'dead zone');
      press(1);
      ok(paused && panelPage === '' && panelRows()[selection][3]?.page === 'controls', 'Circle steps back to the top level on Controls');
      press(12);
      press(0);
      ok(panelPage === 'audio', 'Audio sub-menu');
      for (let i = 0; i < panelRows().findIndex(([label]) => label === 'Co-driver voice'); i++) press(13);
      press(14);
      ok(volumes.voice === 0.9 && save.opts.volumes.voice === 0.9, 'co-driver volume is stored');
      press(15);
      press(1);
      pad.axes[0] = 0;
      button(6, 0);
      press(9);
      button(2, 1);
      ticks(50);
      ok(race.penalty === 0, 'a short Square press does not recover');
      ticks(20);
      button(2, 0);
      ticks(1);
      ok(car.near.d < 0.01 && car.speed === 0 && race.penalty === 4, 'holding Square recovers once with penalty');
      const cam = driveView;
      for (let i = 1; i <= 3; i++) {
        press(3);
        paint();
        ok(driveView === (cam + i) % 3 && document.querySelector('#scene').width === 320, 'Triangle cycles the driving camera');
      }
      button(7, 1);
      ticks(100);
      pad.connected = false;
      ticks(1);
      ok(paused && padLost && !input.gas, 'unplug pauses and releases throttle');
      button(7, 0);
      button(0, 1);
      pad.connected = true;
      ticks(1);
      ok(paused && !padLost, 'reconnect does not auto-resume');
      button(0, 0);
      ticks(1);
      press(0);
      ok(!paused, 'resume with Cross');
      press(9);
      press(13);
      press(0);
      ok(
        !started && car.z === 0 && !paused && race.penalty === 0 && road.seed === 1,
        'retry resets the clock and keeps the seed',
      );
      const old = road;
      press(4);
      ok(road.seed !== old.seed && race.phase === 'ready', 'L1 generates a fresh stage');
      paint();
      press(13);
      ok(road.region.id === 'swe' && road.grip < 1 && race.phase === 'ready', 'D-pad down moves the rally to Sweden');
      paint();
      press(12);
      // The new stage can be rainy. Check Finland's base grip and weather separately.
      ok(road.region.id === 'fin' && road.region.grip === 1 && road.grip === road.sky.grip, 'D-pad up returns to Finland');
      press(9);
      for (let i = 0; i < 3; i++) press(13);
      press(0);
      ok(!race && !road.notes, 'practice loop still accessible');
      paint();
      press(9);
      for (let i = 0; i < 3; i++) press(13);
      press(0);
      ok(race.phase === 'ready' && road.notes, 'return to specials');
      // Cross each timing line at speed, without waiting for a full stage.
      race.phase = 'running';
      for (const line of race.checkpoints) {
        car = startCar(line - 4);
        car.speed = 20;
        car.gear = 3;
        ticks(60);
      }
      paint();
      ok(race.phase === 'finished' && race.splits.length === 4, 'finish screen');
      ok(newRecord && recordFor(road, chassis).ghost && save.stages[0].seed === road.seed, 'record and ghost stored');
      press(2);
      ok(save.stages[0].fav, 'Square saves the stage as a favourite');
      const time = race.time,
        seed = road.seed;
      ticks(120);
      ok(time === race.time, 'finished time is frozen');
      press(0);
      ok(
        road.seed === seed && race.phase === 'ready' && race.best.length === 4,
        'Cross retries against best splits',
      );
      ok(ghost && ghost.data.length >= 8, 'ghost loaded for the retry');
      press(1);
      paint();
      ok(screen === 'menu' && race.phase === 'ready', 'Circle opens the main menu');
      press(13);
      press(13);
      press(0);
      press(13);
      press(13);
      paint();
      ok(screen === 'trial' && trialRows()[trialIndex].title.includes(road.name), 'time trial lists the saved stage');
      press(0);
      ok(!screen && mode === 'trial' && road.seed === seed && ghost, 'time trial reloads the seed with its ghost');
      press(1);
      press(12);
      press(0);
      paint();
      ok(screen === 'champ', 'championship screen');
      press(0);
      press(0);
      ok(!screen && mode === 'champ' && save.champ.field[0].length === rivals.length, 'season start fixes the field');
      race.phase = 'running';
      for (const line of race.checkpoints) {
        car = startCar(line - 4);
        car.speed = 20;
        car.gear = 3;
        ticks(60);
      }
      paint();
      press(0);
      paint();
      ok(screen === 'champ' && save.champ.times.length === 1, 'stage time enters the standings');
      press(3);
      press(3);
      ok(!save.champ, 'Triangle twice abandons the season');
      press(1);
      press(12);
      press(0);
      ok(screen === 'rally', 'Quick Rally opens the stage picker');
      press(0);
      ok(!screen && mode === 'quick' && race.phase === 'ready', 'quick rally from the menu');
      const fresh = road.seed;
      loadStage(seed, regions[0]);
      ok(road.seed !== fresh, 'back on the test stage');
      race.best = recordFor(road, chassis).splits;
      press(14);
      ok(!race.best && road.seed === seed, 'Peugeot has its own comparison splits');
      press(15);
      ok(race.best?.length === 4 && road.seed === seed, 'returning to Delta restores best');
      ok(audio.ctx.state === 'running', 'Web Audio unlocked');
      console.log('secure context', isSecureContext);
      paint();
    });
    await page.evaluate(async () => {
      // Render a real scheduled call through the filters and compressor.
      const ctx = new OfflineAudioContext(1, 32000, 16000);
      const radio = intercom(ctx);
      radio.read(road.notes, { speed: 30, course: 0, near: { s: road.notes[0].s - 65, yaw: 0 } }, false);
      const pcm = (await ctx.startRendering()).getChannelData(0);
      const rms = Math.sqrt(pcm.reduce((sum, s) => sum + s * s, 0) / pcm.length);
      if (!(rms > 0.015 && rms < 0.4)) throw Error('voice output ' + rms);
      console.log('PASS rendered pace note, RMS', rms);
    });
    await page.keyboard.down('w');
    await page.evaluate(() => {
      poll();
      for (let i = 0; i < 600; i++) update(1 / 120);
      if (car.speed < 12) throw Error('keyboard');
      paint();
      console.log('PASS keyboard');
    });
    await page.keyboard.up('w');
    await page.keyboard.press('t');
    await page.keyboard.press('n');
    await page.evaluate(() => {
      if (race.phase !== 'ready' || race.best) throw Error('new keyboard stage');
      openSetup('grid');
      selection = panelRows().findIndex(([label]) => label === 'Car damage');
      if (panelRows()[selection][1] !== 'ON') throw Error('damage default');
      command('left');
      if (setup.damage || panelRows()[selection][1] !== 'OFF') throw Error('disable damage');
      paint();
    });
    await page.goto(base + '?practice');
    await page.evaluate(() => {
      if (setup.damage !== false) throw Error('damage preference was not saved');
      console.log('PASS car damage toggle and saved preference');
      pad.connected = false;
      const [rim, pedals, shifter, lever] = ['Simagic', 'USB pedals', 'SHH', 'Handbrake'].map((id, i) => ({
        index: i + 2, id, connected: true, axes: [0, 1], buttons: [{ value: 0 }],
      }));
      simDevices.push(rim, pedals, shifter, lever);
      poll();
      command('pause');
      const choose = (label) => {
        selection = panelRows().findIndex(([s]) => s === label);
        command('accept');
      };
      choose('Controls');
      choose('Wheel setup');
      choose('Steering');
      for (const n of [0.55, -0.75, 0]) {
        rim.axes[0] = n;
        poll();
        paint();
      }
      const saved = [setup.speedLock, setup.assist, setup.deadzone];
      for (const [page, label, value] of [
        ['car', 'Countersteer assist', 'OFF'],
        ['controls', 'Steering lock', 'FULL'],
        ['controls', 'Stick dead zone', '0%'],
        ['force', 'Steering dead zone', '0%'],
      ]) {
        openPage(page);
        choose(label);
        command('right');
        const row = panelRows()[selection];
        if (row[1] !== value || row[2]) throw Error(label + ' still adjustable with a wheel');
        paint();
      }
      if (saved.some((v, i) => v !== [setup.speedLock, setup.assist, setup.deadzone][i]))
        throw Error('wheel changed gamepad preferences');
      openPage('wheel');
      choose('Throttle');
      pedals.axes[1] = -1;
      poll();
      pedals.axes[1] = 1;
      poll();
      choose('Handbrake');
      lever.axes[0] = 1;
      poll();
      lever.axes[0] = 0;
      poll();
      choose('Gearbox and H-pattern');
      choose('Gearbox');
      choose('Gearbox');
      choose('Gear 2');
      shifter.buttons[0].value = 1;
      poll();
      paint();
      if (input.gate !== 2 || wheel.capture) throw Error('H-pattern binding');
      command('back');
      if (panelPage !== 'wheel') throw Error('return to wheel setup');
      paint();
      pause(false);
      lever.axes[0] = 0.4;
      pedals.axes[1] = 0;
      rim.axes[0] = -0.375;
      poll();
      update(1 / 120);
      if (car.gear !== 2 || !input.wheel || car.steer > -0.48 || input.gas < 0.48 || input.hand < 0.38)
        throw Error('simultaneous calibrated inputs');
      pedals.connected = false;
      poll();
      if (!paused || input.gas) throw Error('unplugging pedals');
      rim.connected = false;
      poll();
      openPage('controls');
      if (!panelRows().find(([name]) => name === 'Steering lock')[2]) throw Error('stick controls still disabled');
      console.log('PASS wheel setup, four devices, direct steering and disconnect');
    });
    await page.reload();
    await page.evaluate(() => {
      simDevices.push({ index: 2, id: 'USB pedals', connected: true, axes: [0, -1], buttons: [] });
      poll();
      if (input.gas !== 1 || wheel.armed) throw Error('saved wheel settings');
      console.log('PASS saved calibration after device order change');
    });
    if (errors.length) throw errors[0];
  } finally {
    await browser.close();
  }
})();
