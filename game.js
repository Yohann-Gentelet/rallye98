'use strict';
const baseAtlas = makeAtlas();
const render = createRenderer(document.querySelector('#scene'), baseAtlas);
const sky = document.querySelector('#sky').getContext('2d'),
  skies = new Map();
let panorama,
  dressed = null;
// Swap the location's textures, sky and fog. The meshes are rebuilt by landscape().
function dress(reg) {
  if (reg === dressed) return;
  dressed = reg;
  render.atlas(regionAtlas(baseAtlas, reg));
  // A fresh sheet has the standard paint again.
  wearing = '';
  render.fog(reg.fog);
  if (!skies.has(reg.id)) skies.set(reg.id, skyArt(reg));
  panorama = skies.get(reg.id);
}
// Weather and time of day for the loaded stage: light, fog and dirt colour.
const haze = { overcast: 0.7, fog: 0.82, rain: 0.85, snow: 0.6 };
let mist = [0.69, 0.815, 0.86];
function outlook() {
  const cond = road.sky ?? conditions.clear,
    reg = road.region ?? regions[0];
  render.light(cond.light);
  render.range(...cond.range);
  mist = cond.veil ?? reg.fog.map((v, i) => min(1, v * cond.light[i]));
  render.fog(mist);
  render.mud(rgb(reg.pal.spray[1]).map((v) => v * 0.8));
  render.lamp(0, 0, 0, 0, 1, 0);
}
const spray = gravelSpray(render);
const models = {
  206: peugeot(render),
  delta: delta(render),
  impreza: impreza(render),
  lancer: lancer(render),
  celica: celica(render),
  t16: t16(render),
  ...jdmModels(render),
};
const drawCar = (c, ghost, wear) => models[chassis.id](c, ghost, wear);
const garage = garageScene(render);
// True while the renderer still has the garage's light instead of the stage's.
let garageLit = false;
const rainfall = precipitation(render);
const query = new URLSearchParams(location.search);
chassis =
  cars.find((c) => c.id === query.get('car')) ?? cars.find((c) => c.id === save.opts.car) ?? cars[1];
// A link goes straight to its stage. A plain launch opens the main menu.
const direct = ['seed', 'practice', 'car', 'rally'].some((k) => query.has(k));
let region =
  regions.find((r) => r.id === query.get('rally')) ??
  (query.has('seed') ? regions[0] : (regions.find((r) => r.id === save.opts.region) ?? regions[0]));
let voiceMode = save.opts.voiceMode ?? 1,
  // The pace note cards drawn at the top of the screen during a stage.
  showNotes = save.opts.notes ?? true,
  gridView = 0,
  // Driving camera: chase, close chase or roof.
  driveView = save.opts.camera ?? 0,
  screen = direct ? null : 'menu',
  mode = 'quick',
  showGhost = save.opts.ghost ?? true,
  ghost = null,
  tape = [],
  tapeTick = 0,
  newRecord = false,
  toastText = '',
  toastUntil = 0,
  // Telemetry overlay (G, or ?debug), its time scale and whether the run used it.
  debugOn = query.has('debug') || (save.opts.debug ?? false),
  timeScale = 1,
  tainted = false;
setup.sensitivity = save.opts.sensitivity ?? 1;
setup.deadzone = save.opts.deadzone ?? 0.09;
setup.assist = save.opts.assist ?? true;
setup.speedLock = save.opts.speedLock ?? true;
setup.manual = save.opts.manual ?? false;
setup.tc = tcNames[save.opts.tc] ? save.opts.tc : 0;
setup.abs = save.opts.abs ?? false;
setup.damage = save.opts.damage ?? true;
// Tyres: the saved setup, or ?tyre=snow in a link.
setup.tyre = tyres.find((t) => t.id === (query.get('tyre') ?? save.opts.tyre))?.id ?? 'auto';
// Workshop tunes, one per car, saved with the options. The daily special is
// the same car for everybody, so it is driven as it left the factory.
save.opts.tunes = Object.assign(tunes, save.opts.tunes);
Object.defineProperty(setup, 'stock', { get: () => mode === 'daily' });
delete save.opts.drive;
delete save.opts.drives;
// Music: 0 off, 1 menus, start line, results and replays, 2 during stages as well.
let musicMode = save.opts.music ?? 1;
const freshSeed = () => floor(Math.random() * 4294967296);
if (!query.has('practice'))
  road = buildStage(/^\d{1,10}$/.test(query.get('seed')) ? Number(query.get('seed')) >>> 0 : freshSeed(),
    region,
    // ?weather=night and so on previews a condition. Normally the seed decides.
    conditionOf(query.get('weather')) ? query.get('weather') : undefined,
  );
dress(road.region ?? regions[0]);
outlook();
let world = landscape(render),
  race = road.notes ? startClock(recordFor(road, chassis)?.splits ?? null) : null;
let car = race ? startCar() : spawn(),
  started = false,
  paused = false,
  selection = 0,
  muted = save.opts.muted ?? false,
  vibration = save.opts.vibration ?? true,
  shiftLight = save.opts.shiftLight ?? true,
  // Pause menu page: '' for the top level, or 'car', 'audio', 'controls', 'game'.
  panelPage = '',
  // Where a page opened on its own goes back to: '', 'grid' or 'garage'.
  panelFrom = '';
// Volume of each kind of sound, 0 to 1 in tenths.
const volumes = Object.assign({ master: 1, engine: 1, turbo: 1, antilag: 1, road: 1, voice: 1, music: 1, cues: 1 }, save.opts.volumes);
// The CRT stage is optional and never fatal: without it the layers show as they are.
let crt = null,
  crtOn = save.opts.crt ?? true;
try {
  crt = createCRT(document.querySelector('#crt'), ['#sky', '#scene', '#hud'].map((id) => document.querySelector(id)));
} catch (error) {
  console.warn('CRT unavailable', error);
}
const screenEl = document.querySelector('main');
const rumble = haptics();
const wheel = wheelInputs(save.opts.wheel);
const ffbSetup = forceFeedbackSetup();
const mouse = menuMouse(screenEl);
const lights = lightbar();
lights.connect(false);
let padMode = false,
  padLost = false,
  padIndex = null,
  previous = [],
  unsupported = false;
let cameraLag = 0,
  recoverTimer = 0,
  recovered = false,
  notice = '',
  noticeTime = 0;
const input = { gas: 0, brake: 0, steer: 0, hand: 0, clutch: 0, wheel: false, up: false, down: false },
  keys = new Set(),
  // Keyboard gear changes (E up, Q down) waiting for the next poll.
  shiftKeys = { up: false, down: false };
let leverArmed = true;
let audio;
function enableAudio() {
  if (!window.AudioContext) return;
  if (!audio) {
    const ctx = new AudioContext(),
      master = ctx.createGain();
    // One fader per kind of sound, all meeting at the main fader.
    const fader = (to) => {
      const node = ctx.createGain();
      node.connect(to);
      return node;
    };
    const out = fader(ctx.destination),
      faders = {
        engine: fader(master),
        turbo: fader(master),
        antilag: fader(master),
        grit: fader(master),
        wind: fader(out),
        voice: fader(out),
        music: fader(out),
        cues: fader(out),
      };
    master.gain.value = 0;
    master.connect(out);
    const engine = createEngine(ctx, faders.engine);
    const gravel = ctx.createBufferSource(),
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const grit = ctx.createGain(),
      band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1400;
    grit.gain.value = 0;
    gravel.buffer = noise;
    gravel.loop = true;
    gravel.connect(band);
    band.connect(grit);
    grit.connect(faders.grit);
    gravel.start();
    const tyres = createTyres(ctx, faders.grit, noise);
    // Wind rush over the body. It has its own gain so lifting off the
    // throttle doesn't quieten the air.
    const air = ctx.createBufferSource(),
      wind = ctx.createGain(),
      gust = ctx.createBiquadFilter();
    gust.type = 'lowpass';
    gust.frequency.value = 400;
    gust.Q.value = 0.9;
    wind.gain.value = 0;
    air.buffer = noise;
    air.loop = true;
    air.loopStart = 0.37;
    air.connect(gust);
    gust.connect(wind);
    wind.connect(faders.wind);
    air.start(0, 0.37);
    // Turbocharger: the compressor's whistle and the rush of air it draws.
    // Flutter and anti-lag bangs are one-shots made in `flutter` and `bang`.
    const whistle = ctx.createOscillator(),
      whine = ctx.createGain(),
      intake = ctx.createBufferSource(),
      hiss = ctx.createBiquadFilter(),
      rush = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.value = 2000;
    whine.gain.value = rush.gain.value = 0;
    whistle.connect(whine);
    whine.connect(faders.turbo);
    hiss.type = 'bandpass';
    hiss.frequency.value = 2600;
    hiss.Q.value = 0.8;
    intake.buffer = noise;
    intake.loop = true;
    intake.loopStart = 0.61;
    intake.connect(hiss);
    hiss.connect(rush);
    rush.connect(faders.turbo);
    whistle.start();
    intake.start(0, 0.61);
    audio = {
      ctx,
      engine,
      noise,
      whistle,
      whine,
      hiss,
      rush,
      // Seconds until the next anti-lag bang, and the clock at the last frame.
      nextBang: 0,
      clock: ctx.currentTime,
      shifting: false,
      master,
      grit,
      gravel,
      tyres,
      wind,
      gust,
      out,
      faders,
      radio: intercom(ctx, faders.voice),
      music: soundtrack(ctx, faders.music),
      blips: menuSounds(ctx, faders.cues),
    };
    applyVolumes(true);
  }
  if (audio.ctx.state === 'suspended') audio.ctx.resume();
}
// Faders follow the square of the setting, which sounds closer to even steps.
function applyVolumes(now) {
  if (!audio) return;
  const { ctx, out, faders } = audio,
    set = (node, v) => (now ? (node.gain.value = v * v) : node.gain.setTargetAtTime(v * v, ctx.currentTime, 0.03));
  set(out, volumes.master);
  set(faders.engine, volumes.engine);
  set(faders.turbo, volumes.turbo);
  set(faders.antilag, volumes.antilag);
  set(faders.grit, volumes.road);
  set(faders.wind, volumes.road);
  set(faders.voice, volumes.voice);
  set(faders.music, volumes.music);
  set(faders.cues, volumes.cues);
}
function cue(frequency, duration) {
  if (!audio || muted) return;
  const { ctx } = audio,
    osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = frequency < 100 ? 'sawtooth' : 'sine';
  osc.frequency.value = frequency;
  gain.gain.value = 0.12;
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audio.faders.cues);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}
// One explosion in the exhaust: a low thump with a burst of noise over it.
// These join the engine's chain, which `master` holds near a tenth.
function bang(strength) {
  const { ctx, noise, faders } = audio,
    t = ctx.currentTime,
    long = 0.035 + Math.random() * 0.05;
  const crack = ctx.createBufferSource(),
    tone = ctx.createBiquadFilter(),
    body = ctx.createGain(),
    thump = ctx.createOscillator(),
    low = ctx.createGain();
  crack.buffer = noise;
  tone.type = 'lowpass';
  tone.frequency.value = 600 + Math.random() * 1500;
  tone.Q.value = 1.5;
  body.gain.setValueAtTime(2.1 * strength, t);
  body.gain.exponentialRampToValueAtTime(0.001, t + long);
  crack.connect(tone);
  tone.connect(body);
  body.connect(faders.antilag);
  thump.frequency.setValueAtTime(110 + Math.random() * 50, t);
  thump.frequency.exponentialRampToValueAtTime(42, t + long);
  low.gain.setValueAtTime(1.7 * strength, t);
  low.gain.exponentialRampToValueAtTime(0.001, t + long * 1.3);
  thump.connect(low);
  low.connect(faders.antilag);
  crack.start(t, Math.random() * 0.9, long + 0.02);
  thump.start(t);
  thump.stop(t + long * 1.3 + 0.02);
}
// The throttle shuts on a full pipe: the air stalls against the compressor
// and chatters back through it, each pulse weaker and slower than the last.
function flutter(boost) {
  const { ctx, noise, faders } = audio,
    t = ctx.currentTime,
    long = 0.28 + 0.22 * boost;
  const air = ctx.createBufferSource(),
    band = ctx.createBiquadFilter(),
    gain = ctx.createGain(),
    shape = new Float32Array(96);
  let phase = 0;
  for (let i = 0; i < shape.length; i++) {
    const f = i / (shape.length - 1);
    phase += (long / shape.length) * mix(34, 15, f);
    shape[i] = 1.7 * boost * exp(-3.4 * f) * (0.12 + 0.88 * (1 - (phase % 1)) ** 2) * (1 - f);
  }
  air.buffer = noise;
  band.type = 'bandpass';
  band.Q.value = 2.2;
  band.frequency.setValueAtTime(3400, t);
  band.frequency.exponentialRampToValueAtTime(1300, t + long);
  gain.gain.setValueCurveAtTime(shape, t, long);
  air.connect(band);
  band.connect(gain);
  gain.connect(faders.turbo);
  air.start(t, Math.random() * 0.5, long + 0.02);
}
function sound() {
  if (!audio) return;
  const { ctx, engine, master, grit, gravel, wind, gust } = audio;
  const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.034);
  const replaying = screen === 'replay',
    c = replaying ? replay.body : car,
    load = replaying ? 0.55 : car.shift ? 0.1 : input.gas;
  const silent = paused || muted || (!replaying && (screen || race?.phase === 'finished')),
    level = (audio.radio.busy() ? 0.45 : 1) * (replaying ? 0.6 : 1),
    v = abs(c.speed);
  set(master.gain, silent ? 0 : (0.092 + 0.065 * load) * level);
  // Aerodynamic noise grows with the square of speed and brightens.
  set(wind.gain, silent ? 0 : min(0.34, 0.3 * (v / 50) ** 2) * level);
  set(gust.frequency, 380 + v * 17);
  const misfire = c.misfire ?? 0;
  engine.play(rig, c.rpm, load, misfire, c.parts?.exhaust ?? 0);
  // Rolling noise follows speed. A slide has its own voice, by surface.
  set(grit.gain, c.airborne ? 0 : min(v * 0.024, 0.56));
  audio.tyres.play(c.airborne ? 0 : c.slide, v, surfaceOf(road), c.wheels.reduce((sum, w) => sum + w.grass, 0) / c.wheels.length, road.sky?.fall === 'rain');
  // The whistle follows the turbine, the rush the air the engine is taking.
  set(audio.whistle.frequency, 1900 + 4700 * c.turbo);
  set(audio.whine.gain, 0.085 * c.turbo ** 3);
  set(audio.hiss.frequency, 1800 + 1900 * c.turbo);
  set(audio.rush.gain, 0.55 * c.boost * (0.25 + 0.75 * load));
  const elapsed = min(0.1, ctx.currentTime - audio.clock);
  audio.clock = ctx.currentTime;
  if (silent) c.dump = 0;
  else {
    if (c.dump) flutter(c.dump);
    c.dump = 0;
    // Anti-lag fires unevenly, and harder the faster the engine turns.
    audio.nextBang -= elapsed;
    if (!c.antilag) audio.nextBang = min(audio.nextBang, 0.05);
    else if (audio.nextBang <= 0) {
      bang(c.antilag * (0.35 + 0.65 * Math.random()) * clamp(c.rpm / 6000, 0.45, 1));
      audio.nextBang = 0.035 + Math.random() ** 2 * 0.16;
    }
    // Fuel a dead cylinder did not burn lights in the exhaust.
    audio.nextPop = (audio.nextPop ?? 0) - elapsed;
    if (misfire && audio.nextPop <= 0) {
      bang((0.12 + 0.3 * Math.random()) * clamp(c.rpm / 5000, 0.4, 1));
      audio.nextPop = (0.15 + Math.random() * 0.9) / (2 * misfire);
    }
    // The ignition cut of a full-throttle change lights what is in the pipe.
    const shifting = !replaying && car.shift > 0;
    if (shifting && !audio.shifting && input.gas > 0.5 && c.boost > 0.5) bang(0.7);
    audio.shifting = shifting;
  }
  set(gravel.playbackRate, 0.5 + abs(c.speed) * 0.029);
}
// Music: the menu tune in the menus, the showroom tunes one after another in
// the garage and workshop, the highlighted rally's tune while
// choosing one, the rally's own tune on the start line, at the results and in
// replays, and during the stage itself if asked.
function tune() {
  if (!audio) return;
  const driving = !screen && started && race?.phase !== 'finished',
    name =
      muted || !musicMode
        ? null
        : screen === 'rally'
          ? regions[rallyIndex].id
          : screen === 'garage' || screen === 'tune'
            ? 'garage'
            : screen && screen !== 'replay'
            ? 'menu'
            : !driving || (musicMode === 2 && !paused)
              ? (road.region ?? regions[0]).id
              : null;
  audio.music.want(name, (driving ? 0.26 : 0.5) * (audio.radio.busy() ? 0.5 : 1));
}
function pause(value) {
  audio?.radio.stop();
  wheel.cancel();
  if (value) wheel.pause();
  if (race) race.startRequested = false;
  paused = value;
  selection = 0;
  panelPage = panelFrom = '';
  sound();
}
function tell(s) {
  notice = s;
  noticeTime = 1.35;
}
function toast(s) {
  toastText = s;
  toastUntil = performance.now() + 1900;
}
function storeOptions() {
  Object.assign(save.opts, {
    sensitivity: setup.sensitivity,
    deadzone: setup.deadzone,
    assist: setup.assist,
    speedLock: setup.speedLock,
    manual: setup.manual,
    wheel: wheel.options,
    tyre: setup.tyre,
    tc: setup.tc,
    abs: setup.abs,
    damage: setup.damage,
    muted,
    music: musicMode,
    vibration,
    shiftLight,
    voiceMode,
    notes: showNotes,
    ghost: showGhost,
    crt: crtOn,
    region: region.id,
    camera: driveView,
    debug: debugOn,
    volumes: { ...volumes },
  });
  if (mode !== 'daily' && mode !== 'champ') save.opts.car = chassis.id;
  persist();
}
function loadStage(seed, reg, practice = false, weather) {
  road = practice ? testRoad() : buildStage(seed >>> 0, reg, weather ?? weatherFor(seed >>> 0, reg));
  dress(road.region ?? regions[0]);
  outlook();
  world.dispose();
  world = landscape(render);
  race = practice ? null : startClock();
  restart();
}
// A fresh special has the sky and time of day chosen on the rally screen.
function changeRoad(practice) {
  let seed = freshSeed();
  if (seed === road.seed) seed = (seed + 1) >>> 0;
  loadStage(seed, region, practice, chooseWeather(seed, region, save.opts.sky, save.opts.time));
}
// The personal best for this road and car, replayed from its 10 Hz tape.
function loadGhost() {
  ghost = null;
  const rec = race && recordFor(road, chassis);
  if (!rec?.ghost || !showGhost) return;
  const data = unpackGhost(rec.ghost);
  if (data.length >= 8) ghost = { data, body: startCar() };
}
function placeGhost() {
  const { data, body } = ghost,
    n = data.length / 4 - 1;
  const t = min(race.time * 10, n),
    i = min(floor(t), n - 1),
    f = t - i,
    k = i * 4;
  const x = mix(data[k], data[k + 4], f),
    z = mix(data[k + 2], data[k + 6], f);
  const moved = hypot(x - body.x, z - body.z);
  body.x = x;
  body.z = z;
  body.y = mix(data[k + 1], data[k + 5], f);
  body.yaw = wrap(data[k + 3] + wrap(data[k + 7] - data[k + 3]) * f);
  const near = (body.near = road.nearest(x, z)),
    dir = body.yaw - near.yaw;
  body.groundPitch = near.grade * cos(dir) + near.bank * sin(dir);
  body.groundRoll = near.bank * cos(dir) - near.grade * sin(dir);
  if (moved < 5) for (const w of body.wheels) w.spin += moved / chassis.radius;
  return t < n;
}
function restart(turn = 0) {
  spray.clear();
  standPieces();
  audio?.radio.stop(true);
  if (turn) {
    // 'class' jumps to the other class, at the car last driven in it.
    chassis = turn === 'class' ? otherClass(chassis) : cars[(cars.indexOf(chassis) + turn + cars.length) % cars.length];
    storeOptions();
  }
  if (race) race = startClock(recordFor(road, chassis)?.splits ?? null);
  car = race ? startCar() : spawn();
  loadGhost();
  applyLivery();
  tape = [];
  tapeTick = 0;
  newRecord = false;
  tainted = timeScale !== 1;
  debugReset();
  started = false;
  noticeTime = 0;
  recoverTimer = 0;
  pause(false);
}
function finishRun() {
  tape.push(car.x, car.y, car.z, car.yaw);
  // A run driven in slow motion or stepped is not a record.
  newRecord = !tainted && submitRun(road, chassis, race.splits, tape);
  const ch = save.champ;
  if (mode === 'champ' && ch && ch.times.length < seasonLength() && ch.field[ch.times.length]) {
    ch.times.push(race.splits[3]);
    persist();
  }
}
function shareLink() {
  if (!road.notes) return;
  const url =
    location.href.split(/[?#]/)[0] +
    '?seed=' + road.seed + '&rally=' + road.region.id + '&car=' + chassis.id +
    (road.custom ? '&weather=' + road.custom : '');
  try {
    history.replaceState(null, '', url);
  } catch {}
  const fallback = () => toast('LINK IS IN THE ADDRESS BAR');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(() => toast('LINK COPIED'), fallback);
  else fallback();
}
function openMenu() {
  netLeave();
  audio?.radio.stop(true);
  if (!race) loadStage(freshSeed(), region);
  else if (race.phase !== 'ready') restart();
  pause(false);
  screen = 'menu';
}
// Rows of the pause menu, or of Options when opened from the main menu. Each
// row is [label, value, action, extra]: extra is a 0 to 1 level drawn as a
// meter, or { page } for a row that opens a sub-menu.
// A row's extra can also be { note }, a line shown under the list while the
// row is highlighted.
const panelPages = {
  car: 'Tyres and assists', audio: 'Audio', controls: 'Controls', game: 'Game',
  wheel: 'Wheel setup', gates: 'Gearbox and H-pattern', force: 'Force feedback and tuning',
};
function panelRows() {
  const percent = (v) => Math.round(v * 100) + '%';
  // Show the wheel's effective settings without overwriting the player's
  // stick preferences. Menu arrow keys must not switch these back on.
  const usingWheel = wheel.steering;
  const back = ['Back', null, (k) => k === 'accept' && closePage()];
  const page = (id) => [panelPages[id], null, (k) => k === 'accept' && openPage(id), { page: id }];
  const cycle = (value, d, n) => (value + (d || 1) + n) % n;
  if (wheelPages.includes(panelPage)) return wheelRows(back, page);
  if (panelPage === 'car') {
    // Tyres go on before the start; the assists switch at any time.
    const fixed = started || mode === 'mp';
    return [
      back,
      [
        'Tyres',
        tyreLabel(),
        (k, d) => (fixed ? toast(mode === 'mp' ? 'TYRES ARE FITTED IN THE GARAGE' : 'TYRES ARE FITTED ON THE START LINE') : changeTyre(d || 1)),
        { note: tyre.blurb },
      ],
      [
        'Traction control',
        tcNames[setup.tc],
        (k, d) => (setup.tc = cycle(setup.tc, d, tcNames.length)),
        {
          note: [
            'THE DRIVEN WHEELS SPIN AS FAR AS YOUR RIGHT FOOT LETS THEM',
            'CUTS THE ENGINE ONLY ON HEAVY WHEELSPIN. THE CAR STILL SLIDES',
            'CUTS THE ENGINE AS SOON AS A DRIVEN WHEEL SPINS',
          ][setup.tc],
        },
      ],
      [
        'Anti-lock brakes',
        setup.abs ? 'ON' : 'OFF',
        () => (setup.abs = !setup.abs),
        {
          note: setup.abs
            ? 'EASES A BRAKE BEFORE ITS WHEEL LOCKS. THE HANDBRAKE STILL LOCKS'
            : 'A HARD PEDAL LOCKS THE WHEELS, AND LOCKED FRONTS DO NOT STEER',
        },
      ],
      usingWheel ? ['Countersteer assist', 'OFF', null, { note: 'WHEEL STEERING IS DIRECT' }] : [
        'Countersteer assist',
        setup.assist ? 'ON' : 'OFF',
        () => (setup.assist = !setup.assist),
        { note: setup.assist ? 'IN A SLIDE THE STICK STEERS EITHER SIDE OF THE ROAD AHEAD' : 'THE STICK IS THE STEERING WHEEL AND NOTHING ELSE' },
      ],
      [
        'Car damage',
        setup.damage ? 'ON' : 'OFF',
        () => {
          setup.damage = !setup.damage;
          if (!setup.damage) {
            repairCar(car, race);
            noticeTime = 0;
          }
        },
        { note: setup.damage ? 'SWITCH OFF TO REPAIR THE CAR AND PREVENT DAMAGE' : 'IMPACTS STILL SLOW THE CAR DOWN' },
      ],
    ];
  }
  if (panelPage === 'audio') {
    const level = (label, key, preview) => [
      label,
      percent(volumes[key]),
      (k, d) => {
        if (!d) return;
        volumes[key] = clamp(Math.round(volumes[key] * 10 + d), 0, 10) / 10;
        applyVolumes();
        if (audio?.ctx.state === 'running' && !muted) preview?.();
      },
      volumes[key],
    ];
    return [
      back,
      ['Sound', muted ? 'OFF' : 'ON', () => (muted = !muted)],
      level('Master volume', 'master', () => cue(540, 0.11)),
      level('Engine', 'engine'),
      level('Turbo', 'turbo'),
      level('Anti-lag', 'antilag'),
      level('Gravel and wind', 'road'),
      level('Co-driver voice', 'voice', () => {
        audio.radio.stop();
        audio.radio.speak(['100', 'right4']);
      }),
      level('Music', 'music'),
      ['Music plays', ['OFF', 'MENUS', 'ALWAYS'][musicMode], (k, d) => (musicMode = cycle(musicMode, d, 3))],
      level('Beeps and impacts', 'cues', () => cue(540, 0.11)),
    ];
  }
  if (panelPage === 'controls')
    return [
      back,
      [
        'Steering sensitivity',
        percent(setup.sensitivity),
        (k, d) => (setup.sensitivity = clamp(setup.sensitivity + d * 0.05, 0.5, 1.5)),
      ],
      usingWheel ? ['Stick dead zone', '0%', null] :
        ['Stick dead zone', percent(setup.deadzone), (k, d) => (setup.deadzone = clamp(setup.deadzone + d * 0.01, 0.01, 0.3))],
      usingWheel ? ['Steering lock', 'FULL', null] :
        ['Steering lock', setup.speedLock ? 'BY SPEED' : 'FULL', () => (setup.speedLock = !setup.speedLock)],
      gearboxRow(),
      page('wheel'),
      ['Vibration', vibration ? 'ON' : 'OFF', () => (vibration = !vibration)],
      [
        'Shift light',
        !shiftLight ? 'OFF' : { on: 'ON', unpaired: 'CLICK SCREEN', error: 'ERROR', none: 'NO WEBHID' }[lights.state],
        () => (shiftLight = !shiftLight),
      ],
    ];
  if (panelPage === 'game') {
    const rows = [
      back,
      [
        'Co-driver calls',
        ['OFF', 'NORMAL', 'EARLY'][voiceMode],
        (k, d) => {
          voiceMode = cycle(voiceMode, d, 3);
          audio?.radio.stop();
          if (audio?.ctx.state === 'running' && !muted && voiceMode) audio.radio.speak(['100', 'right4']);
        },
      ],
      ['Pace note cards', showNotes ? 'ON' : 'OFF', () => (showNotes = !showNotes)],
      [
        'Ghost car',
        showGhost ? 'ON' : 'OFF',
        () => {
          showGhost = !showGhost;
          if (race?.phase === 'ready') loadGhost();
          else if (!showGhost) ghost = null;
        },
      ],
    ];
    rows.push(['Telemetry', debugOn ? 'ON' : 'OFF', () => (debugOn = !debugOn)]);
    if (crt) rows.push(['CRT screen', crtOn ? 'ON' : 'OFF', () => (crtOn = !crtOn)]);
    return rows;
  }
  const rows = [
    screen ? ['Back', null, (k) => k === 'accept' && (screen = 'menu')] : ['Resume', null, (k) => k === 'accept' && pause(false)],
  ];
  const quick = !screen && mode === 'quick';
  if (!screen && mode !== 'champ' && mode !== 'mp')
    rows.push([race ? 'Retry special' : 'Restart test', null, (k) => k === 'accept' && restart()]);
  if (quick) rows.push(['New special', null, (k) => k === 'accept' && changeRoad(false)]);
  if (quick) rows.push([race ? 'Practice loop' : 'Return to specials', null, (k) => k === 'accept' && changeRoad(!!race)]);
  rows.push(page('car'), page('audio'), page('controls'), page('game'));
  if (!screen) rows.push([mode === 'mp' ? 'Leave the race' : 'Main menu', null, (k) => k === 'accept' && openMenu()]);
  return rows;
}
function openPage(id) {
  panelPage = id;
  selection = 0;
}
// Back to the top level, with the sub-menu just left highlighted.
function closePage() {
  const from = panelPage;
  if (wheelPages.includes(from)) {
    panelPage = from === 'wheel' ? 'controls' : 'wheel';
    selection = panelRows().findIndex((row) => row[3]?.page === from);
    return;
  }
  // A page opened from the start line or the garage goes back there.
  if (panelFrom === 'grid') return pause(false);
  if (panelFrom === 'garage') screen = 'garage';
  panelPage = panelFrom = '';
  selection = max(0, panelRows().findIndex((row) => row[3]?.page === from));
}
// Tyres and assists on its own, from the start line or the garage.
function openSetup(from) {
  if (from === 'garage') screen = 'options';
  else pause(true);
  panelPage = 'car';
  panelFrom = from;
  selection = 1;
}
// Fits the next tyre and puts the car back on the line, leaving the menu open.
function changeTyre(turn) {
  const keep = [paused, selection, panelPage, panelFrom];
  cycleTyre(turn);
  restart();
  [paused, selection, panelPage, panelFrom] = keep;
}
function panelCommand(key) {
  const rows = panelRows();
  if (key === 'up' || key === 'down') selection = (selection + (key === 'up' ? rows.length - 1 : 1)) % rows.length;
  const dir = key === 'left' ? -1 : key === 'right' ? 1 : 0;
  if ((dir || key === 'accept') && rows[selection][2]) {
    rows[selection][2](key, dir);
    storeOptions();
  }
  if (muted) audio?.radio.stop();
}
function recover() {
  spray.clear();
  if (race) {
    if (race.phase === 'running') {
      audio?.radio.stop();
      resetOnRoad(car, race);
      tell('RECOVERY   +4 S');
    }
    return;
  }
  const { p, x, z } = car.near;
  car = spawn(x, z, p.yaw);
  tell('BACK ON TRACK');
}
// Where the player is, for the menu sounds: a screen and its page, the pause
// menu, the start line or the results. Null while driving or in a replay.
const menuPlace = () =>
  screen === 'replay'
    ? null
    : screen
      ? screen + '/' + panelPage
      : paused
        ? 'pause/' + panelPage
        : !started
          ? 'grid'
          : race?.phase === 'finished'
            ? 'results'
            : null;
function command(key) {
  if (!key || ffbSetup.active) return;
  const from = menuPlace();
  act(key);
  if (audio && !muted) audio.blips.play(menuSound(key, from, menuPlace()));
}
// The sound a key makes, given where it was pressed and where it led.
function menuSound(key, from, to) {
  if (!from && !to) return;
  const still = ['grid', 'results'],
    leaving = key === 'back' || key === 'pause';
  if (from === to) {
    if (key === 'up' || key === 'down') return 'move';
    // The volume rows answer with a sound of their own.
    if (key === 'left' || key === 'right') return from.endsWith('/audio') ? null : 'turn';
    if (still.includes(from)) return ['fav', 'view', 'next', 'share'].includes(key) ? 'turn' : null;
    return key === 'accept' ? 'accept' : leaving ? 'back' : 'turn';
  }
  if (key === 'pause' && paused) return 'open';
  if (!from) return 'back';
  if (!to) return key === 'replay' ? 'accept' : 'back';
  if (to === 'grid' && from !== 'results' && !from.startsWith('pause')) return 'start';
  return leaving ? 'back' : 'accept';
}
function act(key) {
  if (screen === 'replay') {
    if (key === 'view') replay.shift++;
    else if (['accept', 'back', 'pause', 'replay'].includes(key)) screen = null;
    return;
  }
  if (screen === 'options') {
    if (key === 'back' || key === 'pause') panelPage ? closePage() : (screen = 'menu');
    else panelCommand(key);
    return;
  }
  if (netCommand(key)) return;
  if (screen) {
    menuCommand(key);
    return;
  }
  if (key === 'pause') {
    // On the keyboard Esc steps out of a sub-menu first. Options on a pad resumes.
    if (paused && panelPage && !padMode) closePage();
    else pause(!paused);
    return;
  }
  if (paused) {
    if (key === 'back') panelPage ? closePage() : pause(false);
    else panelCommand(key);
    return;
  }
  const grid = race?.phase === 'ready',
    done = race?.phase === 'finished',
    idle = !started || done,
    turn = key === 'left' ? -1 : key === 'right' ? 1 : 0;
  if (key === 'view') {
    if (grid) gridView = (gridView + 1) % 3;
    else {
      driveView = (driveView + 1) % 3;
      storeOptions();
      if (!done) tell(['CHASE', 'CLOSE CHASE', 'ROOF'][driveView] + ' CAM');
    }
  }
  // The mouse can start the countdown without applying throttle.
  if (grid && key === 'start') race.startRequested = true;
  // Tyres are chosen on the start line, once the road and weather are known.
  // The assists share their menu.
  if (grid && key === 'fav') {
    openSetup('grid');
    return;
  }
  if (done && key === 'fav' && mode !== 'champ') toast(toggleFavourite(road) ? 'STAGE SAVED' : 'STAGE REMOVED');
  // The daily special and a championship season fix the car.
  if (!started && turn && mode !== 'daily' && mode !== 'champ') restart(turn);
  if (grid && mode === 'quick' && (key === 'up' || key === 'down')) {
    region = regions[(regions.indexOf(region) + (key === 'up' ? regions.length - 1 : 1)) % regions.length];
    storeOptions();
    changeRoad(false);
  }
  if (done && key === 'accept' && mode === 'champ') {
    restart();
    screen = 'champ';
  } else if ((key === 'restart' && mode !== 'champ') || (key === 'accept' && done)) restart();
  if (key === 'next' && idle && mode === 'quick') changeRoad(false);
  if (key === 'back' && idle) openMenu();
  if (key === 'share' && idle) shareLink();
  if (key === 'replay' && done && !startReplay(tape)) toast('RUN TOO SHORT TO REPLAY');
}
const binds = {
  Escape: 'pause',
  Enter: 'accept',
  KeyT: 'restart',
  KeyN: 'next',
  KeyC: 'view',
  KeyF: 'fav',
  KeyL: 'share',
  KeyV: 'replay',
  Backspace: 'back',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
function clearBinding() {
  const name = panelRows()[selection][3]?.bind;
  if (name) {
    wheel.clear(name);
    storeOptions();
  }
}
window.onkeydown = (e) => {
  if (ffbSetup.handles(e.target)) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  // Enter can transfer focus into the FFB dialog. Don't also activate its Close button.
  if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Enter') e.preventDefault();
  if (e.repeat) return;
  padMode = false;
  if (wheel.capture) {
    if (e.code === 'Escape' || e.code === 'Backspace') wheel.cancel();
    return;
  }
  if (wheelPages.includes(panelPage) && e.code === 'Delete') return clearBinding();
  keys.add(e.code);
  if (e.code === 'KeyE') shiftKeys.up = true;
  if (e.code === 'KeyQ') shiftKeys.down = true;
  enableAudio();
  if (screen === 'seed' && /^(Digit|Numpad)\d$/.test(e.code)) {
    seedDigit(Number(e.code.at(-1)));
    if (!muted) audio?.blips.play('turn');
  }
  if (debugKey(e.code)) return;
  command(binds[e.code]);
};
// G toggles the telemetry overlay. With it on: H cycles the time scale down to
// a freeze, J advances one physics tick while frozen and K saves the log.
function debugKey(code) {
  if (code === 'KeyG') {
    debugOn = !debugOn;
    if (!debugOn) timeScale = 1;
    storeOptions();
    return true;
  }
  if (!debugOn || screen) return false;
  if (code === 'KeyH') {
    const scales = [1, 0.25, 0.0625, 0];
    timeScale = scales[(scales.indexOf(timeScale) + 1) % scales.length];
    if (started) tainted = true;
  } else if (code === 'KeyJ' && !timeScale) {
    accumulator += 1 / 120;
    tainted = true;
  } else if (code === 'KeyK') toast(debugExport() ? 'TELEMETRY SAVED' : 'NOTHING LOGGED YET');
  else return false;
  return true;
}
window.onkeyup = (e) => keys.delete(e.code);
window.onpointerdown = (event) => {
  if (ffbSetup.handles(event.target)) return;
  enableAudio();
  if (mouse.handles(event)) return;
  // A click is the gesture WebHID needs to ask for the DualSense lightbar.
  const pads = Array.from(navigator.getGamepads?.() || []);
  lights.connect(shiftLight, pads.some((p) => p?.connected && /dualsense|054c/i.test(p.id)));
};
function loseFocus() {
  keys.clear();
  wheel.cancel();
  wheel.disarm();
  if (started && !paused) pause(true);
}
window.onblur = loseFocus;
window.addEventListener('pagehide', wheel.disarm);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) loseFocus();
});
function poll() {
  const all = Array.from(navigator.getGamepads?.() || []).filter((p) => p?.connected);
  const learning = !!wheel.capture, sim = wheel.poll(all);
  if (sim.learned) storeOptions();
  if (sim.lost && !screen && !paused && started) pause(true);
  if (!learning && !screen && !wheelPages.includes(panelPage)) {
    if (sim.pause && !sim.lost) command('pause');
    if (sim.view) command('view');
    if (!audio && sim.gas > 0.03) enableAudio();
  }
  const pads = all.filter((p) => !sim.owns(p));
  const p =
    pads.find((p) => p.index === padIndex && p.mapping === 'standard') ||
    pads.find((p) => p.mapping === 'standard' && /dualsense|054c|wireless controller/i.test(p.id)) ||
    pads.find((p) => p.mapping === 'standard');
  unsupported = !p && pads.length > 0 && !Object.keys(wheel.bindings()).length && wheel.options.source === 'browser';
  rumble.pad = p ?? null;
  if (padIndex !== null && p?.index !== padIndex) {
    padLost = !all.some((p) => p.index === padIndex);
    if (padLost && !paused && !screen) pause(true);
    padMode = false;
    previous = [];
    padIndex = null;
    recoverTimer = 0;
  }
  const b = p ? p.buttons.map((k) => k.pressed) : [],
    axis = steerAxis(p?.axes[0] || 0);
  if (p) {
    const first = padIndex === null,
      reconnecting = first && padLost;
    padIndex = p.index;
    padLost = false;
    if (first || b.some(Boolean) || axis) {
      padMode = true;
    }
    if ((b.some(Boolean) || p.buttons[7]?.value > 0.03) && !audio) enableAudio();
    // In a run, Triangle cycles the camera, Square saves a favourite at the
    // finish (hold it to recover) and L1 asks for a new special. Menus keep
    // Triangle for their own action.
    for (const [i, name] of [
      [9, 'pause'],
      [3, screen ? 'next' : 'view'],
      [2, 'fav'],
      [4, screen ? null : 'next'],
      [12, 'up'],
      [13, 'down'],
      [14, 'left'],
      [15, 'right'],
      [0, 'accept'],
      [1, 'back'],
      [8, 'share'],
      [5, 'replay'],
    ]) {
      if (!learning && b[i] && !previous[i] && !reconnecting) command(name);
    }
  }
  previous = b;
  const key = (a, b) => Number(keys.has(a) || keys.has(b));
  const trigger = (i) => clamp(((p?.buttons[i]?.value || 0) - 0.025) / 0.975, 0, 1);
  input.gas = max(sim.gas || 0, trigger(7), key('KeyW', 'ArrowUp'));
  input.brake = max(sim.brake || 0, trigger(6), key('KeyS', 'ArrowDown'));
  input.clutch = sim.clutch || 0;
  input.gate = sim.gate;
  input.throttle = sim.throttle;
  const keyboard = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft');
  input.wheel = sim.wheel && !keyboard && !axis;
  input.steer = keyboard ? keyboard * setup.sensitivity : input.wheel ? sim.steer : axis;
  input.steer = clamp(input.steer, -1, 1);
  input.hand = b[0] || keys.has('Space') ? 1 : sim.hand || 0;
  // Manual gearbox, like a sequential lever on the right stick: pull back
  // to change up, push forward to change down. Each throw changes one gear
  // and the stick must come back towards the centre before the next.
  const lever = p?.axes[3] || 0;
  if (abs(lever) < 0.35) leverArmed = true;
  const pull = leverArmed && lever > 0.65,
    push = leverArmed && lever < -0.65;
  if (pull || push) leverArmed = false;
  input.up ||= pull || shiftKeys.up || sim.up;
  input.down ||= push || shiftKeys.down || sim.down;
  shiftKeys.up = shiftKeys.down = false;
  if (!b[2] && !keys.has('KeyR') && !(sim.recover > 0.5)) {
    recovered = false;
    recoverTimer = 0;
  } else if (!recovered && !paused) recoverTimer = max(0.001, recoverTimer);
}
function update(dt) {
  if (screen === 'replay') {
    replayTick(dt);
    return;
  }
  netTick(dt);
  // A multiplayer stage cannot stop for one player: paused, the car coasts.
  if (screen || (paused && !netRacing()) || race?.phase === 'finished') {
    input.up = input.down = false;
    return;
  }
  noticeTime = max(0, noticeTime - dt);
  // The chase camera trails the car's acceleration on a soft spring.
  cameraLag = smooth(cameraLag, car.az, 4, dt);
  if (recoverTimer > 0) {
    recoverTimer += dt;
    if (recoverTimer > 0.5) {
      recover();
      recovered = true;
      recoverTimer = 0;
    }
  }
  if (race) {
    const wasAirborne = car.airborne,
      previous = race.phase,
      sec = Math.ceil(race.countdown),
      impact = race.impact,
      penalty = race.penalty;
    if (previous === 'running' && tapeTick++ % 12 === 0) tape.push(car.x, car.y, car.z, car.yaw);
    const message = netSpecial(car, race, input, dt);
    input.up = input.down = false;
    if (debugOn && race.phase === 'running') debugSample(car, input, dt);
    // Dirt builds with distance, faster sideways and in the wet.
    if (race.phase === 'running')
      race.dirt = min(1, race.dirt + abs(car.speed) * dt * (0.00022 + 0.0008 * car.slide) * (road.sky?.dirt ?? 1));
    if (previous === 'running' && race.phase === 'finished') finishRun();
    if (penalty !== race.penalty) spray.clear();
    else if (race.phase === 'running') spray.tick(car, dt);
    started = race.phase !== 'ready';
    if (message) tell(message);
    if (audio?.ctx.state === 'running' && !muted && voiceMode) {
      const radio = audio.radio;
      if (penalty !== race.penalty) radio.stop();
      if (race.phase === 'countdown' && (previous === 'ready' || Math.ceil(race.countdown) !== sec)) {
        radio.stop();
        radio.speak([String(Math.ceil(race.countdown))]);
      } else if (previous === 'countdown' && race.phase === 'running') {
        radio.stop();
        radio.speak(['go']);
      } else if (race.phase === 'running' && race.time > 0.5) radio.read(road.notes, car, voiceMode === 2);
      else if (race.phase === 'finished') {
        radio.stop();
        radio.speak(['done']);
      }
    }
    if (
      (previous === 'ready' && started) ||
      (race.phase === 'countdown' && Math.ceil(race.countdown) !== sec)
    )
      cue(540, 0.11);
    if (previous === 'countdown' && race.phase === 'running') cue(960, 0.28);
    if (race.impact > impact && !message) cue(72, 0.16);
    if (wasAirborne && !car.airborne && car.landing > 0.025) cue(58, 0.15);
    // Closing speeds run from 2 m/s (a scrape) to about 18 m/s (a big hit).
    if (race.knock) {
      const s = clamp((race.knock - 2) / 16, 0, 1);
      rumble.pulse(0.35 + 0.65 * s, 0.25 + 0.5 * s, 0.12 + 0.28 * s);
      race.knock = 0;
    }
    // A roadside piece breaking: from a marker post's tick to a sign's crack.
    if (race.thump) {
      const s = clamp(race.thump / 500, 0, 1);
      if (!message) cue(200 - 110 * s, 0.06 + 0.1 * s);
      rumble.pulse(0.15 + 0.45 * s, 0.1 + 0.35 * s, 0.05 + 0.1 * s);
      race.thump = 0;
    }
    // car.landing tops out at 0.085, a touchdown at about 5 m/s.
    if (wasAirborne && !car.airborne && car.landing > 0.012) {
      const s = car.landing / 0.085;
      rumble.pulse(0.2 + 0.8 * s, 0.35 * s, 0.08 + 0.2 * s);
    }
    return;
  }
  if (input.gas > 0.03 || input.brake > 0.03) started = true;
  drive(car, input, dt);
  input.up = input.down = false;
  if (debugOn) debugSample(car, input, dt);
  spray.tick(car, dt);
  if (car.near.d > 10.5) recover();
}
function paint() {
  if (screen === 'garage' || screen === 'tune') {
    // The right stick, or W A S D, moves the camera around the car.
    const pad = padIndex === null ? null : navigator.getGamepads?.()[padIndex],
      key = (code) => Number(keys.has(code));
    garage(performance.now(), [(pad?.axes[2] || 0) + key('KeyD') - key('KeyA'), (pad?.axes[3] || 0) + key('KeyS') - key('KeyW')]);
    garageLit = true;
    hud(car);
    return;
  }
  if (garageLit) {
    outlook();
    garageLit = false;
  }
  // Menus slowly circle the selected car on the start line.
  const shot = screen === 'replay' ? replayCamera() : null,
    subject = shot ? replay.body : car,
    orbit = !!screen && !shot,
    grid = !shot && (orbit || race?.phase === 'ready');
  // The roof camera sits on the body, just behind the windscreen, and
  // pitches with it. The two chase cameras trail the direction of travel.
  const roof = !grid && driveView === 2,
    chase = [
      [5.96, 2.64, 0.208],
      [4.25, 1.98, 0.19],
    ][driveView] ?? [];
  const a = orbit
      ? wrap(performance.now() * 0.00021 - 2.4)
      : grid
        ? [-2.64, -PI / 2, -0.63][gridView]
        : roof
          ? car.yaw
          : car.camera,
    v = abs(car.speed),
    bodyPitch = car.pitch + car.groundPitch,
    // Road texture under the wheels: the shake is indexed by distance
    // travelled, so its frequency as well as its size rises with speed.
    travelled = car.spin * chassis.radius,
    rough = grid || car.airborne ? 0 : min(1, v / 50) ** 1.5,
    shake = rough * (sin(travelled * 0.83) * 0.55 + sin(travelled * 1.97 + 1.3) * 0.3 + sin(travelled * 3.11 + 2.6) * 0.15),
    // The view widens with speed and pulls the car down the frame.
    lens = grid ? 246 : roof ? max(140, 176 - v * 0.72) : max(138, 198 - v * 1.12),
    pitch = (orbit
      ? 0.165
      : grid
        ? [0.178, 0.093, 0.198][gridView]
        : roof
          ? 0.06 - bodyPitch
          : chase[2] - car.cameraSlope * 0.74) + (grid ? 0 : shake * (roof ? 0.013 : 0.01));
  // The chase cameras sit a little lower at speed, and the car pulls away
  // from them under power and runs back towards them under braking.
  const dist = orbit
    ? 6.5
    : grid
      ? 6.1
      : roof
        ? car.cgOffset - 0.12
        : chase[0] + clamp(cameraLag, -11, 10) * 0.048;
  const height = orbit
    ? car.y + 1.82
    : grid
      ? [1.87, 1.24, 2.03][gridView]
      : roof
        ? car.y + car.heave - bodyPitch * dist + 1.63
        : car.y - car.cameraSlope * dist * 0.74 + chase[1] - v * 0.003 + shake * 0.06 - car.landing * 0.7;
  const eye = [car.x - dist * sin(a), height, car.z - dist * cos(a)];
  if (grid) {
    const aside = orbit ? 1.75 : gridView === 2 ? 1.52 : 1.13;
    eye[0] -= cos(a) * aside;
    eye[2] += sin(a) * aside;
  }
  const view = shot ?? { eye, a, pitch, lens };
  const scroll = Math.round((-wrap(view.a) / TAU) * 1280 + 160);
  const horizon = Math.round(-view.pitch * view.lens - 1),
    reg = road.region ?? regions[0],
    look = reg.sky,
    cond = road.sky ?? conditions.clear;
  if (horizon > 0) rect(sky, look.stops[0], 0, 0, 320, horizon);
  for (let i = -1; i <= 1; i++) sky.drawImage(panorama, scroll + 1280 * i, horizon);
  if (horizon + 150 < 180) rect(sky, look.hills[2], 0, horizon + 150, 320, 180);
  if (cond !== conditions.clear) {
    // Tint the backdrop like the scene, then veil it in the weather.
    const css = (c, alpha = 1) => 'rgba(' + c.map((v) => Math.round(min(1, v) * 255)).join(',') + ',' + alpha + ')';
    sky.globalCompositeOperation = 'multiply';
    rect(sky, css(cond.light), 0, 0, 320, 180);
    sky.globalCompositeOperation = 'source-over';
    const thick = haze[cond.kind ?? road.weather];
    if (thick) rect(sky, css(mist, thick), 0, 0, 320, 180);
  }
  if (cond.lamps) {
    // Lamps sit across the nose, about 1.9 m ahead of the car's centre.
    const fx = sin(subject.yaw),
      fz = cos(subject.yaw);
    // A broken headlamp leaves the beam of the other, from its side of the
    // nose. With both gone only the night is left.
    const [left, right] = subject.lights?.front ?? [true, true],
      side = 0.55 * (right - left);
    render.lamp(
      subject.x + fx * 1.9 + fz * side,
      subject.y + 0.6,
      subject.z + fz * 1.9 - fx * side,
      fx,
      fz,
      left && right ? 1 : left || right ? 0.6 : 0.001,
      grid ? 0.35 : 0,
    );
  }
  render.begin(view.eye, view.a, view.pitch, view.lens, grid);
  world(view.eye, view.a);
  drawCar(subject, false, shot ? replay.wear : race);
  if (ghost && !orbit && (race.phase === 'running' || race.phase === 'countdown') && placeGhost()) {
    render.ghost(true);
    drawCar(ghost.body, true);
    render.ghost(false);
  }
  if (!orbit && !shot) netDraw(view);
  spray.draw(view.a);
  if (cond.fall) rainfall(view.eye, view.a, cond.fall);
  hud(car);
  netOverlay(view);
  if (debugOn && !screen && !paused) telemetry(car, view);
}
// Rumble only while a pad drives a live run: never in menus, pause or the countdown.
function vibrate(now) {
  const driving = !screen && !paused && started && (!race || race.phase === 'running');
  wheel.frame(car, driving, input.wheel && !document.hidden && document.hasFocus() && (!debugOn || timeScale > 0));
  const live = vibration && padMode && driving;
  rumble.frame(now, live ? rumble.slide(car) : 0, live, live ? rumble.front(car) : null);
  // The lightbar follows the rev counter from the countdown on, so a launch can be revved.
  lights.frame(now, car.rpm, shiftLight && padMode && !screen && !paused && started);
}
let last = performance.now(),
  accumulator = 0,
  // ?fps shows the smoothed frame rate under the HUD.
  last0 = last,
  frameTime = 16.7;
function frame(now) {
  accumulator += clamp((now - last) / 1000, 0, 0.1) * (debugOn ? timeScale : 1);
  last = now;
  poll();
  while (accumulator >= 1 / 120) {
    update(1 / 120);
    accumulator -= 1 / 120;
  }
  sound();
  tune();
  frameTime = mix(frameTime, now - last0, 0.05);
  last0 = now;
  vibrate(now);
  ffbSetup.refresh();
  mouse.begin();
  paint();
  mouse.end();
  if (query.has('fps')) type(Math.round(1000 / frameTime) + ' FPS', 480, 534, 13, gold, 'center');
  const tube = crtOn && !!crt;
  screenEl.classList.toggle('crt', tube);
  if (tube) crt(now);
  requestAnimationFrame(frame);
}
applyLivery();
requestAnimationFrame(frame);
