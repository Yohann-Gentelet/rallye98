'use strict';
// A finished run is replayed from its 10 Hz tape through a sequence of
// trackside, chase, nose and helicopter cameras. Speed, slide, steering and
// engine note are derived from the recorded path, so dust and sound follow.
let replay = null;
function followTape(data, body, t) {
  const n = data.length / 4 - 1;
  t = min(t, n);
  const i = min(floor(t), n - 1),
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
function startReplay(samples) {
  if (samples.length < 160) return false;
  replay = { data: Float32Array.from(samples), body: startCar(), t: 0, shift: 0, pace: 0 };
  replay.wear = { dent: Array(10).fill(0), dirt: 0 };
  replay.damageIndex = 0;
  spray.clear();
  standPieces();
  screen = 'replay';
  return true;
}
function replayTick(dt) {
  const b = replay.body,
    n = replay.data.length / 4 - 1;
  replay.t += dt * 10;
  if (replay.t >= n) {
    replay.t = 0;
    replay.damageIndex = 0;
    replay.wear.dent = Array(10).fill(0);
    b.lights = { front: [true, true], rear: [true, true] };
    spray.clear();
    standPieces();
  }
  while (race.damageLog[replay.damageIndex]?.time <= replay.t / 10) {
    const entry = race.damageLog[replay.damageIndex++];
    replay.wear.dent = entry.dent;
    if (entry.lights) b.lights = entry.lights;
  }
  replay.wear.dirt = race.dirt * replay.t / n;
  const px = b.x,
    pz = b.z,
    pyaw = b.yaw;
  followTape(replay.data, b, replay.t);
  const dx = b.x - px,
    dz = b.z - pz,
    v = hypot(dx, dz) / dt;
  // A jump in position is the loop point or a recovery.
  if (v > 95) {
    spray.clear();
    b.speed = replay.pace = 0;
    return;
  }
  b.braking = v < replay.pace - 5 * dt && v > 1;
  replay.pace = v;
  if (road.pieces) {
    brushPieces(b, dx / dt, dz / dt);
    tickDebris(dt);
  }
  b.speed = smooth(b.speed, v, 10, dt);
  if (v > 2) b.course = atan2(dx, dz);
  const drift = wrap(b.yaw - b.course);
  b.slide = smooth(b.slide, v > 6 ? clamp(abs(drift) * 2.4 - 0.1, 0, 1) : 0, 8, dt);
  // Front wheels point where the car is going, which shows the opposite lock in a slide.
  const lock = clamp((wrap(b.yaw - pyaw) / dt) * (chassis.wheelbase / max(5, v)) - drift * 0.9, -0.5, 0.5);
  b.steer = smooth(b.steer, lock, 12, dt);
  const verge = b.near.d > (b.near.width ?? road.width) + road.shoulder;
  for (const w of b.wheels) {
    if (w.front) w.angle = b.steer;
    w.grass = +verge;
  }
  b.airborne = b.y > b.near.y + 0.06;
  b.roll = clamp(-drift * 0.12, -0.07, 0.07);
  b.camera = wrap(b.camera + wrap(b.course - b.camera) * (1 - exp(-5 * dt)));
  let gear = 1;
  while (gear < chassis.gears.length - 1 && b.speed * 3.6 > chassis.gears[gear] * 0.96) gear++;
  b.rpm = clamp(1000 + ((b.speed * 3.6) / chassis.gears[gear]) * 6600, 1000, 7900);
  // The tape has no pedals: the turbo hears a lift wherever the car slows.
  spool(b, b.rpm, b.braking ? 0 : 0.75, true, dt);
  spray.tick(b, dt);
}
// Every 150 m of road is one sequence: a moving shot, then a camera standing
// on the outside of the road that picks the car up and pans as it passes.
function replayCamera() {
  const b = replay.body,
    s = clamp(b.near.s, 0, road.length),
    block = floor(s / 150),
    turn = block + replay.shift;
  const fwd = [sin(b.camera), cos(b.camera)];
  if (s - block * 150 < 48) {
    const kind = ['chase', 'nose', 'heli'][((turn % 3) + 3) % 3];
    if (kind === 'chase')
      return { eye: [b.x - fwd[0] * 4.3, b.y + 1.2, b.z - fwd[1] * 4.3], a: b.camera, pitch: 0.1, lens: 172 };
    if (kind === 'heli')
      return { eye: [b.x - fwd[0] * 17, b.y + 14, b.z - fwd[1] * 17], a: b.camera, pitch: 0.66, lens: 235 };
    const a = wrap(b.yaw + PI + 0.22);
    return { eye: [b.x - sin(a) * 6.4, b.y + 0.95, b.z - cos(a) * 6.4], a, pitch: 0.04, lens: 230 };
  }
  const index = floor(min(block * 150 + 118, road.length - 6) / step),
    p = road.at(index),
    bend = wrap(road.at(index + 6).yaw - road.at(index - 14).yaw),
    side = abs(bend) > 0.04 ? -Math.sign(bend) : block % 2 ? 1 : -1,
    off = side * ((p.width ?? road.width) + (p.bridge ? 2.6 : 0.95)),
    high = turn % 2 === 1;
  const eye = [p.x + p.rx * off, p.y + p.bank * off + (high ? 3.2 : 0.85), p.z + p.rz * off];
  const ex = b.x - eye[0],
    ez = b.z - eye[2],
    reach = hypot(ex, ez);
  return {
    eye,
    a: atan2(ex, ez),
    pitch: atan2(eye[1] - b.y - 0.6, max(2, reach)),
    lens: clamp(reach * (high ? 24 : 19), 200, 1150),
  };
}
function replayHUD() {
  if (performance.now() % 1100 < 760) {
    ribbon(398, 22, 156, 34, hot);
    type('●  REPLAY', 480, 46, 18, cream, 'center', true);
  }
  ribbon(732, 18, 200, 54, panelColor);
  ribbon(732, 69, 198, 4, hot);
  type(stamp(replay.t / 10), 918, 56, lowres ? 30 : 28, cream, 'right', true);
  ribbon(16, 424, 400, 30, ink);
  type(road.name + '   /   ' + road.region.name, 36, 445, 15, gold, 'left', true);
  type(stamp(race.splits.at(-1) ?? 0), 400, 445, 15, cream, 'right', true);
  ribbon(10, 454, 400, 26, panelColor);
  type(chassis.name, 30, 472, 13, cream, 'left', true);
  type(Math.round(abs(replay.body.speed) * 3.6) + ' KM/H', 392, 472, 13, cream, 'right', true);
  ui.shadowColor = ink;
  ui.shadowBlur = 3;
  const actions = [[(padMode ? '×' : 'ENTER') + '   EXIT', 'accept'], [(padMode ? '△' : 'C') + '   NEXT CAMERA', 'view']];
  type(mouse.labels(actions, '        ', 24, 520, 13, 'left'), 24, 520, 13, cream, 'left', true);
  ui.shadowBlur = 0;
}
