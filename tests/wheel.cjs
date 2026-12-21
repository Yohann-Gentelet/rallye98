// Run with node tests/wheel.cjs. No drivers, USB devices or server required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = ['drive', 'wheel'].map((name) => fs.readFileSync(path.join(__dirname, '../' + name + '.js'), 'utf8')).join('\n');
let socket, now = 0;
class Bridge {
  constructor() {
    socket = this;
    this.readyState = 1;
  }
  send(text) { this.request = text.startsWith('[') ? JSON.parse(text) : text; }
  close() { this.readyState = 3; }
  reply(devices, state = 'idle') { this.onmessage({ data: JSON.stringify({ devices, state }) }); }
}
const location = { origin: 'http://localhost:9898' };
const { wheelInputs, steeringForce, spawn, drive, setup } = Function('location', 'WebSocket', 'performance',
  src + ';return {wheelInputs,steeringForce,spawn,drive,setup}')(location, Bridge, { now: () => now });
const rim = { id: 'DD', index: 4, axes: [0], buttons: [0, 0] };
const pedals = { id: 'USB', index: 5, axes: [0], buttons: [] };
const w = wheelInputs();
const read = () => w.poll([rim, pedals]);
// Even old profiles with a large centre dead zone should respond to the
// first step from rest, with independent travel on each side.
for (const sign of [-1, 1]) {
  const steer = { key: 'DD#0', index: 0, axis: true, rest: 0.125, span: sign * 0.5, left: -sign * 0.75 };
  const calibrated = wheelInputs({ centre: 0.2, browser: { steer } });
  for (const n of [-1, -1 / 4096, 0, 1 / 4096, 1]) {
    rim.axes[0] = steer.rest + Math.abs(n) * (n < 0 ? steer.left : steer.span);
    assert.equal(calibrated.poll([rim]).steer, n);
  }
  assert(calibrated.steering);
  calibrated.poll([]);
  assert(!calibrated.steering);
}
rim.axes[0] = 0;
console.log('PASS direct steering with legacy settings, reversed axes and asymmetric calibration');
read();
for (const [action, direction] of [['brake', -1], ['gas', 1]]) {
  w.begin(action);
  pedals.axes[0] = direction;
  read();
  pedals.axes[0] = 0;
  assert(read().learned);
}
pedals.axes[0] = -0.5;
assert(read().brake > 0.48 && !read().gas);
pedals.axes[0] = 1;
assert(read().gas === 1 && !read().brake);
w.begin('up');
rim.buttons[0] = 1;
assert(read().learned);
rim.buttons[0] = 0;
read();
rim.buttons[0] = 1;
assert(read().up && !read().up);
w.begin('gear1');
rim.buttons[0] = 0;
w.cancel();
assert(!w.bindings().gear1);

function run(c, input, n = 1) {
  while (n--) drive(c, { gas: 1, brake: 0, steer: 0, hand: 0, ...input }, 1 / 120);
}
setup.manual = true;
const car = spawn();
run(car, { gate: -1 }, 120);
assert(car.neutral && car.speed === 0 && car.rpm > 3000);
run(car, { gate: 1, clutch: 1 }, 120);
assert(!car.neutral && car.speed === 0);
run(car, { gate: 1 }, 120);
assert(car.speed > 1);
run(car, { gate: 0 });
assert(car.neutral && car.gear === 1);
car.lostGears.push(2);
run(car, { gate: 2 });
assert(car.neutral);
run(car, { gate: 3 });
assert(!car.neutral && car.gear === 3);
const reverse = spawn();
run(reverse, { gate: 0 }, 120);
assert(reverse.gear === 0 && reverse.speed < -1);
const seq = spawn();
run(seq, { up: true });
run(seq, {}, 30);
assert.equal(seq.gear, 2);
const launch = (clutch) => {
  const c = spawn();
  run(c, { clutch, gas: 0.45 }, 100);
  return c.speed;
};
assert(launch(0) > launch(0.65) && launch(0.65) > launch(1));
console.log('PASS combined pedals, sequential throws, H gates, clutch and reverse lockout');

const tyre = { front: true, normal: 3000, lateral: 3000, sliding: 0 };
const testCar = { wheels: [tyre, tyre], speed: 15 };
const grip = steeringForce(testCar);
assert(grip < 0);
tyre.sliding = 4;
assert(steeringForce(testCar) > grip);
tyre.lateral = -3000;
assert(steeringForce(testCar) > 0);
assert(!steeringForce({ ...testCar, airborne: true }));
assert(!steeringForce({ ...testCar, speed: 0 }));
const native = wheelInputs({ source: 'local' });
const frame = (live = true) => native.frame(testCar, live);
const sample = (state) => {
  socket.reply([rim], state);
  native.poll([]);
};
frame();
sample();
native.begin('steer');
for (const n of [-0.75, 0.8, 0]) {
  rim.axes[0] = n;
  frame();
  sample();
}
assert.deepEqual(socket.request, [null, 0]);
rim.axes[0] = -0.75 / 4096;
frame();
sample();
assert.equal(native.value('steer'), 1 / 4096);
rim.axes[0] = 0;
native.arm();
frame();
assert.deepEqual(socket.request, [4, 0]);
sample('ready');
frame();
assert(socket.request[1] > 0 && socket.request[1] <= 0.05);
// The stage can finish while the last force command is still in flight.
// Stop immediately and keep the same SDL target through the menu.
frame(false);
assert.deepEqual(socket.request, [4, 0]);
rim.axes[0] = 0.4;
now += 500;
frame(false);
assert(native.armed && socket.readyState === 1);
sample('ready');
assert(!native.bridge.ready);
sample('ready');
frame(false);
assert.deepEqual(socket.request, [4, 0]);
now += 600;
frame(false);
assert(native.armed && socket.readyState === 1);
// Resume before the delayed menu response arrives. Ignore stale input,
// then require a fresh zero-force sample before requesting force again.
frame();
assert.equal(native.poll([]).steer, 0);
assert.deepEqual(socket.request, [4, 0]);
assert.equal(native.bridge.status, 'CONNECTED');
sample('ready');
assert.equal(native.poll([]).steer, 0);
frame();
assert.deepEqual(socket.request, [4, 0]);
sample('ready');
assert.equal(native.poll([]).steer, -0.5);
native.pause();
assert.deepEqual(socket.request, [4, 0]);
assert(native.armed && !native.bridge.ready);
now += 350;
frame(false);
sample('ready');
frame(false);
sample('ready');
native.options.invert = true;
frame();
assert(socket.request[1] < 0);
now += 200;
frame();
assert(native.poll([]).lost && !native.armed && socket.readyState === 3);
console.log('PASS tyre force, session arming, direction, pause and stale bridge cutoff');

// Measure the actual force commands, with no cornering load to mask the
// alternating signals. No real wheel or motor is involved.
const feedback = wheelInputs({ source: 'local', local: native.options.local, gain: 0.3 });
const contact = { front: true, normal: 3000, lateral: 0, sliding: 0, travel: 20 };
const rigCar = { wheels: [contact, contact], speed: 20 };
function pulseFrame(live = true, ms = 1000 / 60) {
  now += ms;
  feedback.frame(rigCar, live);
  const [target, force] = socket.request;
  assert(Math.abs(force) <= feedback.options.gain);
  socket.reply([rim], target === 4 ? 'ready' : 'idle');
  feedback.poll([]);
  return force;
}
const trace = (frames = 60) => Array.from({ length: frames }, () => pulseFrame());
const peak = values => Math.max(...values.map(Math.abs));
const cycles = values => values.filter((x, i) => x > 0 && values[i - 1] <= 0).length;
pulseFrame();
feedback.arm();
assert.equal(pulseFrame(), 0);
assert.equal(peak(trace()), 0);
contact.sliding = 6;
const slideTrace = trace();
assert(peak(slideTrace) > 0.04 && cycles(slideTrace) >= 11 && cycles(slideTrace) <= 14);
feedback.options.slideEffect = 0;
assert.equal(peak(trace()), 0);
contact.locked = true;
const lockTrace = trace();
assert(peak(lockTrace) > peak(slideTrace) && cycles(lockTrace) >= 5 && cycles(lockTrace) <= 8);
feedback.options.lockEffect = 0;
feedback.options.slideEffect = 1;
assert.equal(peak(trace()), 0); // A lock must not also generate scrub.
feedback.options.lockEffect = 1;
contact.front = false;
assert(peak(trace().slice(30)) > 0 && peak(trace()) < peak(lockTrace));
contact.locked = false;
contact.sliding = 0;
assert.equal(peak(trace().slice(30)), 0);
contact.sliding = 5;
assert(peak(trace()) > 0);
assert.equal(pulseFrame(false), 0);
assert.equal(pulseFrame(), 0);
rigCar.airborne = true;
assert.equal(peak(trace()), 0);
rigCar.airborne = false;
rigCar.speed = 0;
assert.equal(peak(trace()), 0);
rigCar.speed = 20;
assert.equal(peak(Array.from({ length: 10 }, () => pulseFrame(true, 80))), 0);
contact.front = true;
contact.lateral = 15000;
assert(trace().every(f => f === -feedback.options.gain));
feedback.disarm();
assert.deepEqual(socket.request, [null, 0]);
console.log('PASS slide vibration, distinct lockup judder, rear cues, fade, muting and force ceiling');

for (const origin of ['https://yohann-gentelet.github.io', 'https://rallye98.onrender.com']) {
  location.origin = origin;
  const hosted = wheelInputs({ source: 'local' });
  socket = null;
  hosted.frame(testCar, true);
  assert.equal(socket, null);
  hosted.bridge.pair('012345');
  socket.onopen();
  assert.equal(socket.request, '012345');
  hosted.frame(testCar, true);
  assert.deepEqual(socket.request, [null, 0]);
  // Driver enumeration on Windows can take much longer than a live frame.
  now += 900;
  hosted.frame(testCar, true);
  assert.equal(hosted.bridge.status, 'DETECTING');
  socket.reply([rim]);
  assert.equal(hosted.bridge.status, 'CONNECTED');
  assert(!hosted.armed);
}
console.log('PASS hosted helper requires pairing and starts with force off');

const slow = wheelInputs({ source: 'local' });
function pair() {
  slow.bridge.pair('012345');
  socket.onopen();
  slow.frame(testCar, false);
  assert.deepEqual(socket.request, [null, 0]);
}
pair();
now += 11000;
slow.frame(testCar, false);
assert.equal(slow.bridge.status, 'SCAN TIMEOUT');
assert.equal(socket.readyState, 3);
const expired = socket;
pair();
expired.reply([rim]);
assert.equal(slow.bridge.status, 'DETECTING');
socket.onclose({ code: 4401 });
assert.equal(slow.bridge.status, 'CHECK CODE');
pair();
socket.reply([rim]);
assert.equal(slow.bridge.status, 'CONNECTED');
slow.frame(testCar, false);
now += 800;
slow.frame(testCar, false);
assert.equal(slow.bridge.status, 'CONNECTED');
assert.equal(socket.readyState, 1);
socket.reply([rim]);
slow.frame(testCar, true, false);
now += 160;
slow.frame(testCar, true, false);
assert.equal(slow.bridge.status, 'LINK LOST');
assert.deepEqual(slow.bridge.devices, []);
assert(!slow.armed);
pair();
socket.reply([rim]);
slow.frame(testCar, false);
now += 11000;
slow.frame(testCar, false);
assert.equal(slow.bridge.status, 'LINK LOST');
assert.equal(socket.readyState, 3);
slow.bridge.pair('012345');
socket.readyState = 0;
now += 21000;
slow.frame(testCar, false);
assert.equal(slow.bridge.status, 'OPEN TIMEOUT');
console.log('PASS slow scan, wrong code, retry, delayed menu frames, idle timeout and live cutoff');
