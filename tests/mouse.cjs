// Run with Puppeteer and CHROME_PATH as for tests/pad.cjs.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH, headless: 'new', args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err));
    await page.evaluateOnNewDocument(() => {
      window.requestAnimationFrame = fn => window.nextFrame = fn;
      Object.defineProperty(navigator, 'getGamepads', { value: () => [] });
    });
    await page.goto(pathToFileURL(path.resolve(__dirname, '../index.html')).href);
    const frame = async () => {
      if (errors.length) throw errors[0];
      await page.evaluate(() => nextFrame(last + 17));
    };
    let box;
    async function size(width, height) {
      await page.setViewport({ width, height });
      await frame();
      box = await page.$eval('main', el => el.getBoundingClientRect().toJSON());
    }
    const coords = (x, y) => [box.left + box.width * x / 960, box.top + box.height * y / 540];
    async function click(x, y, check) {
      await page.mouse.click(...coords(x, y));
      await frame();
      if (check) assert(await page.evaluate(check), 'Click ' + x + ',' + y + ' expected ' + check);
    }
    async function prompt(key) {
      const x = await page.evaluate(label => {
        // Find the printed legend independently of the registered mouse targets.
        const items = legend.split('      /      ');
        const index = items.findIndex(item => item.endsWith('   ' + label));
        if (index < 0) throw Error(legend + ' missing ' + label);
        return 42 + typeWidth(items.slice(0, index + 1).join('      /      '), 15) - typeWidth(label, 15) / 2;
      }, key);
      await click(x, 497);
    }
    await page.evaluate(() => {
      const draw = type;
      type = (text, x, y, ...args) => {
        if (y === 502) window.legend = text;
        return draw(text, x, y, ...args);
      };
    });
    await size(1000, 800);
    await page.mouse.move(...coords(75, 384));
    await frame();
    assert.equal(await page.evaluate(() => menuIndex), 5);
    await page.keyboard.press('ArrowUp');
    await frame();
    assert.equal(await page.evaluate(() => menuIndex), 4);
    await click(90, 385, () => screen === 'options');
    await click(354, 201, () => panelPage === 'controls');
    await click(661, 150, () => setup.sensitivity > 1);
    await click(310, 265, () => panelPage === 'wheel');
    await click(180, 214, () => wheel.capture?.name === 'steer');
    await click(200, 116, () => !!wheel.capture && panelPage === 'wheel');
    await click(480, 490, () => !wheel.capture);
    await click(220, 188, () => panelPage === 'gates');
    await click(510, 142, () => setup.manual);
    await click(127, 114, () => panelPage === 'wheel');
    await click(170, 166, () => panelPage === 'force');
    await click(510, 163, () => wheel.options.gain === .06);
    await click(510, 212, () => save.opts.wheel.slideEffect === .55);
    await click(200, 236, () => save.opts.wheel.lockEffect === .45);
    await click(190, 308, () => ffbSetup.active);
    await page.click('#ffb .close');
    await frame();
    for (const expected of ['wheel', 'controls', '']) {
      const wheelPage = await page.evaluate(() => wheelPages.includes(panelPage));
      await click(wheelPage ? 142 : 320, 117);
      assert.equal(await page.evaluate(() => panelPage), expected);
    }
    await click(350, 169, () => panelPage === 'audio');
    await click(598, 175, () => volumes.master === .5);
    await click(310, 117);
    await click(340, 114, () => screen === 'menu');
    console.log('PASS hover, keyboard coexistence, options, volume, wheel, binding, gates and native FFB dialog');

    await size(1320, 600);
    await page.evaluate(() => crtOn = false);
    await frame();
    await click(120, 342, () => screen === 'garage');
    await click(180, 384, () => panelFrom === 'garage');
    await click(326, 118, () => screen === 'garage');
    await click(130, 446, () => screen === 'tune');
    await click(320, 169, () => tunePage === 1);
    await prompt('STOCK');
    await click(304, 455, () => !tuneReset);
    await prompt('BACK');
    await prompt('BACK');
    await click(110, 260, () => screen === 'trial');
    await page.evaluate(() => {
      save.stages = Array.from({ length: 10 }, (_, i) => ({
        r: region.id, seed: i, name: 'TEST ' + i, km: 3, at: i, fav: false,
      }));
    });
    await frame();
    await click(48, 246, () => save.stages[0].fav && screen === 'trial');
    await click(368, 450, () => trialTop === 1);
    await click(299, 452, () => trialTop === 0);
    await click(153, 206, () => screen === 'seed');
    const before = await page.evaluate(() => seedText);
    await click(181, 213, () => seedCursor === 3);
    assert.notEqual(await page.evaluate(() => seedText), before);
    await click(181, 278);
    assert.equal(await page.evaluate(() => seedText), before);
    await prompt('BACK');
    await prompt('BACK');
    await click(133, 216, () => screen === 'champ');
    await prompt('BACK');
    await click(139, 305, () => screen === 'mp');
    await click(139, 306, () => screen === 'mpentry');
    await click(119, 222, () => netEntry.cursor === 1);
    await prompt('SAVE');
    await click(139, 260, () => netEntry.title === 'JOIN A RACE');
    await prompt('BACK');
    await page.evaluate(() => {
      net.setup = { mode: 'attack', region: region.id, stage: 0 };
      net.host = net.id;
      screen = 'lobby';
    });
    await frame();
    await click(370, 158, () => net.setup.mode === 'tandem');
    await prompt('LEAVE');
    await prompt('BACK');
    console.log('PASS garage, workshop, trial, seed, championship, driver, room code and lobby');

    await size(960, 540);
    await click(140, 180, () => screen === 'rally');
    await click(91, 196, () => rallyIndex === 1);
    await click(361, 202, () => stagePick === 1);
    await click(361, 162, () => stagePick === 0);
    await click(354, 370, () => save.opts.sky && save.opts.sky !== 'auto');
    await prompt('DRIVE');
    await click(275, 217, () => paused && panelPage === 'car');
    await click(329, 117, () => !paused);
    await click(263, 380, () => gridView === 1);
    await click(74, 502, () => race.phase === 'countdown' && !input.gas);
    await click(700, 40, () => paused);
    await click(349, 113, () => !paused);
    await page.evaluate(() => {
      race.phase = 'finished';
      race.splits = [10, 20, 30, 40];
      for (let i = 0; i < 50; i++) tape.push(car.x, car.y, car.z, car.yaw);
    });
    await frame();
    await click(651, 117, () => screen === 'replay');
    await click(201, 519, () => replay.shift === 1);
    await click(47, 519, () => !screen);
    await click(369, 420, () => race.phase === 'ready');
    console.log('PASS rally, grid, countdown, pause, replay and results');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
