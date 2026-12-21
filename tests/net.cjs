// Run with node tests/net.cjs. Checks the contact between two cars that tandem
// mode uses, then starts server.js and plays a room through with two clients.
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  { spawn: launch } = require('node:child_process');
const root = path.join(__dirname, '..');
const src = ['drive', 'stage', 'debris', 'net'].map((name) => fs.readFileSync(path.join(root, name + '.js'), 'utf8')).join('\n');
const game = Function(
  'window',
  src +
    ';return {predictContact,netPose,netSnapshot,net,carContact,applyContact,buildStage,startCar,startClock,tickSpecial,drive,select:s=>road=s,rig:()=>rig,hullRound,wrap}',
)({ addEventListener() {} });
const { carContact, applyContact, buildStage, startCar, startClock, tickSpecial, hullRound } = game;
game.select(buildStage(7));
const rig = game.rig() ?? (startCar(), game.rig());
const dt = 1 / 120;
const near = (a, b, eps, what) => assert(Math.abs(a - b) <= eps, what + ': ' + a + ' vs ' + b);
// What the other player's machine is told about a car.
const seen = (c) => ({ x: c.x, z: c.z, yaw: c.yaw, turn: c.turn, vx: c.speed * Math.sin(c.course), vz: c.speed * Math.cos(c.course) });
const velocity = (c) => [c.speed * Math.sin(c.course), c.speed * Math.cos(c.course)];
function body(x, z, yaw, speed, course = yaw, turn = 0) {
  const c = startCar(40);
  return Object.assign(c, { x, z, yaw, speed, course, turn });
}
// Both players resolve the same meeting, each for their own car.
function meet(a, b, specA = rig, specB = rig) {
  const viewA = seen(a),
    viewB = seen(b),
    hitA = carContact(a, specA, viewB, specB),
    hitB = carContact(b, specB, viewA, specA);
  return { hitA, hitB };
}

// Apart: nothing. Side by side at less than two hull radii: contact.
assert.equal(carContact(body(0, 0, 0, 10), rig, seen(body(3, 0, 0, 10)), rig), null);
assert.equal(carContact(body(0, 0, 0, 10), rig, seen(body(0, 30, 0, 10)), rig), null);
{
  const a = body(0, 0, 0, 20),
    b = body(1.5, 0.2, 0, 20),
    { hitA, hitB } = meet(a, b);
  assert(hitA && hitB);
  near(hitA.depth, 2 * hullRound - 1.5, 1e-6, 'overlap of two cars side by side');
  // Running level at the same speed they only lean: pushed apart, no change of speed.
  assert.equal(hitA.dvx, 0);
  assert(hitA.nx < -0.99 && hitB.nx > 0.99, 'each is pushed away from the other');
}
// A square head-on crash stops equal cars, even between network reports.
{
  const a = body(0, 0, 0, 20),
    b = body(0, 3.9, Math.PI, 20),
    p = { body: b, info: { spec: { radius: 0.3 } }, at: 1050, err: [0, 0, 0],
      snap: { t: 1000, x: 0, z: 4.9, yaw: Math.PI, vx: 0, vz: -20, w: 0, f: 0 } };
  const { hitA, hitB } = meet(a, b);
  applyContact(a, hitA);
  near(a.speed, 0, 1e-8, 'no head-on rebound');
  near(hitB.dvz, hitA.peer.dvz, 1e-8, 'peer impulse');
  game.predictContact(p, hitA);
  game.net.racing = true;
  const report = [1030, 0, 0, 4.3, Math.PI, 0, -20, 0, 0, 0, 0, 0, 0, 0, 0];
  game.netSnapshot(p, report);
  game.netPose(p, 1060, dt);
  near(b.vz, 0, 1e-8, 'late pre-impact report cannot repeat the hit');
  near(b.z - a.z, 3.9 + hitA.depth, 1e-8, 'bumpers meet without overlap');
  report[0] = 1070;
  report.push(1, 0, 0.5, 0, 0, 0, 0, 0, 0, 0);
  game.netSnapshot(p, report);
  assert.equal(p.snap.t, 1070);
  assert.deepEqual(p.snap.dent, report.slice(15));
  game.net.racing = false;
}
// A sideswipe retains forward motion while the panels slide past each other.
{
  const a = body(0, 0, 0, Math.hypot(2, 25), Math.atan2(2, 25)),
    b = body(1.7, 0, 0, 15),
    { hitA, hitB } = meet(a, b);
  applyContact(a, hitA);
  applyContact(b, hitB);
  assert(velocity(a)[1] > 24 && velocity(b)[1] > 15);
  near(velocity(a)[0] - 1.18 * a.turn, velocity(b)[0] - 1.18 * b.turn, 1e-8, 'no sideways rebound');
}
// A rear-end hit: the car behind slows, the car ahead gains, momentum is kept.
{
  const a = body(0, 0, 0, 20),
    b = body(0.1, 3.6, 0, 10),
    heavy = { mass: rig.mass * 1.3, inertia: rig.inertia * 1.3 },
    { hitA, hitB } = meet(a, b, rig, heavy);
  assert(hitA.closing > 9.5 && hitA.closing < 10.5);
  near(rig.mass * hitA.dvx + heavy.mass * hitB.dvx, 0, 1e-6, 'momentum across');
  near(rig.mass * hitA.dvz + heavy.mass * hitB.dvz, 0, 1e-6, 'momentum along');
  assert(hitA.dvz < -3 && hitB.dvz > 3);
  const clockA = startClock(),
    clockB = startClock();
  applyContact(a, hitA, clockA);
  applyContact(b, hitB, clockB);
  assert(a.speed < 20 && b.speed > 10 && b.speed - a.speed < 4, 'they leave at nearly one speed');
  assert(clockA.knock > 9 && clockA.dent[0] > 0 && clockB.dent[1] > 0, 'nose of one and tail of the other are marked');
  assert(a.wheels[0].damage > 0 && a.wheels[1].damage > 0 && !a.wheels[2].damage, 'the trailing car took it on the front corners');
  assert(!a.parts.engine && !a.parts.gearbox && !b.parts.engine, 'a tap at this speed stops short of the engine');
  assert(b.wheels[2].damage > 0 && b.wheels[3].damage > 0);
  const again = meet(a, b);
  assert(!again.hitA || again.hitA.closing <= 1e-9, 'no second blow once they are parting');
}
// A blow off-centre turns both cars, and angular momentum about the origin is kept.
{
  const a = body(0, 0, 0.5, 18, 0.5, 0.2),
    b = body(1.2, 2.4, -0.1, 12, -0.1, -0.1),
    { hitA, hitB } = meet(a, b);
  assert(hitA && hitB && hitA.closing > 0);
  near(hitA.dvx + hitB.dvx, 0, 1e-9, 'momentum across');
  near(hitA.dvz + hitB.dvz, 0, 1e-9, 'momentum along');
  // Yaw is positive from +z towards +x, so the moment of (x, z) × (vx, vz) is z·vx − x·vz.
  const spin = (c, hit) => rig.inertia * hit.dw + rig.mass * (c.z * hit.dvx - c.x * hit.dvz);
  near(spin(a, hitA) + spin(b, hitB), 0, 1e-6, 'angular momentum');
  assert(Math.abs(hitA.dw) > 0.05 && Math.abs(hitB.dw) > 0.05);
}
// Two cars driven down the stage nose to tail, the one behind flat out into the
// one ahead, each hearing of the other 50 ms late. They must stay apart.
{
  const lead = startCar(60),
    chase = startCar(52),
    clocks = [startClock(), startClock()],
    late = [[], []];
  for (const clock of clocks) clock.phase = 'running';
  let deepest = 0,
    knocks = 0;
  for (let tick = 0; tick < 120 * 12; tick++) {
    const cars = [lead, chase];
    cars.forEach((c, i) => {
      const aim = game.wrap(c.near.yaw - c.yaw) - c.near.lateral * 0.08;
      tickSpecial(c, clocks[i], { gas: i ? 1 : 0.35, brake: 0, steer: Math.max(-1, Math.min(1, aim * 2)), hand: false }, dt);
      late[i].push(seen(c));
    });
    cars.forEach((c, i) => {
      const other = late[1 - i][Math.max(0, late[1 - i].length - 7)],
        hit = carContact(c, rig, other, rig);
      if (!hit) return;
      deepest = Math.max(deepest, hit.depth);
      if (hit.closing > 1.5) knocks++;
      applyContact(c, hit, clocks[i]);
    });
    for (const c of cars) assert(Number.isFinite(c.x + c.z + c.speed + c.yaw + c.turn), 'a car left the numbers at tick ' + tick);
  }
  assert(knocks > 0, 'the chasing car reached the leader');
  assert(deepest < 0.6, 'cars passed through each other: ' + deepest.toFixed(2) + ' m');
  assert(lead.near.s > chase.near.s, 'the leader is still ahead');
  console.log('Contact: ' + knocks + ' knocks, deepest overlap ' + deepest.toFixed(2) + ' m');
}

// ---- The relay server ------------------------------------------------------
const port = 18000 + Math.floor(Math.random() * 2000);
const server = launch(process.execPath, [path.join(root, 'server.js'), String(port), '127.0.0.1'], { stdio: ['ignore', 'pipe', 'inherit'] });
const up = new Promise((resolve) => server.stdout.on('data', (d) => /localhost/.test(d) && resolve()));
function client() {
  const ws = new WebSocket('ws://127.0.0.1:' + port + '/mp'),
    inbox = [],
    waiting = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data),
      k = waiting.findIndex((w) => w.t === m.t);
    if (k >= 0) waiting.splice(k, 1)[0].resolve(m);
    else inbox.push(m);
  };
  return {
    ws,
    open: new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = reject))),
    send: (m) => ws.send(JSON.stringify(m)),
    // The next message of one kind, waiting up to two seconds for it.
    next: (t) =>
      new Promise((resolve, reject) => {
        const k = inbox.findIndex((m) => m.t === t);
        if (k >= 0) return resolve(inbox.splice(k, 1)[0]);
        waiting.push({ t, resolve });
        setTimeout(() => reject(Error('no "' + t + '" message')), 2000);
      }),
    none: (t) => new Promise((resolve) => setTimeout(() => resolve(!inbox.some((m) => m.t === t)), 150)),
  };
}
async function play() {
  await up;
  const page = await fetch('http://127.0.0.1:' + port + '/');
  assert.equal(page.status, 200);
  assert((await page.text()).includes('net.js'));
  for (const hidden of ['/server.js', '/tests/net.cjs', '/.claude/launch.json', '/..%2f..%2fetc/passwd', '/README.md'])
    assert.equal((await fetch('http://127.0.0.1:' + port + hidden)).status, 404, hidden + ' is served');

  const a = client(),
    b = client(),
    c = client();
  await Promise.all([a.open, b.open, c.open]);
  const setup = { mode: 'attack', region: 'fin', stage: 0, seed: 42 };
  a.send({ t: 'host', info: { name: 'ACE' }, setup });
  const roomA = await a.next('room');
  assert.match(roomA.code, /^\d{4}$/);
  assert.equal(roomA.host, roomA.you);
  assert.deepEqual(roomA.peers, []);
  c.send({ t: 'join', code: roomA.code === '0000' ? '0001' : '0000' });
  assert.match((await c.next('error')).why, /NO RACE/);
  b.send({ t: 'join', code: roomA.code, info: { name: 'FOX' } });
  const roomB = await b.next('room');
  assert.equal(roomB.host, roomA.you);
  assert.deepEqual(roomB.setup, setup);
  assert.deepEqual(roomB.peers, [{ id: roomA.you, info: { name: 'ACE' } }]);
  assert.deepEqual(await a.next('joined'), { t: 'joined', id: roomB.you, info: { name: 'FOX' } });
  // The clock.
  a.send({ t: 'ping', c: 5 });
  const pong = await a.next('pong');
  assert(pong.c === 5 && Number.isFinite(pong.s));
  // Descriptions and car states go to the others, marked with their sender.
  b.send({ t: 'me', info: { name: 'FOX', ready: true } });
  assert.deepEqual(await a.next('me'), { t: 'me', from: roomB.you, info: { name: 'FOX', ready: true } });
  b.send({ t: 's', d: [1, 2, 3], from: 999 });
  assert.deepEqual(await a.next('s'), { t: 's', d: [1, 2, 3], from: roomB.you });
  // Only the host sets the stage and starts the race.
  b.send({ t: 'setup', setup: { mode: 'tandem' } });
  b.send({ t: 'start' });
  assert(await a.none('setup'), 'a guest changed the stage');
  assert(await a.none('start'), 'a guest started the race');
  a.send({ t: 'setup', setup: { ...setup, mode: 'tandem' } });
  assert.equal((await b.next('setup')).setup.mode, 'tandem');
  a.send({ t: 'start', order: [roomB.you, roomA.you] });
  const [goA, goB] = await Promise.all([a.next('start'), b.next('start')]);
  assert.deepEqual(goA, goB);
  assert(goA.at > pong.s + 4000 && goA.at < pong.s + 7000, 'GO is about five seconds off');
  assert.deepEqual(goA.order, [roomB.you, roomA.you]);
  // A third player joins, the host leaves: the next in line takes the room.
  c.send({ t: 'join', code: roomA.code, info: { name: 'JET' } });
  assert.equal((await c.next('room')).peers.length, 2);
  a.ws.close();
  const left = await b.next('left');
  assert.deepEqual(left, { t: 'left', id: roomA.you, host: roomB.you });
  // A message too long for the game closes the connection.
  const closed = new Promise((resolve) => (c.ws.onclose = resolve));
  c.send({ t: 'me', info: 'x'.repeat(5000) });
  await closed;
  assert.equal((await b.next('left')).host, roomB.you);
  b.ws.close();
  console.log('Server: rooms, relay, start and host change pass');
}
play()
  .then(
    () => console.log('Multiplayer checks pass'),
    (error) => {
      console.error(error);
      process.exitCode = 1;
    },
  )
  .finally(() => server.kill());
