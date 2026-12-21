'use strict';
// Telemetry overlay for analysing the handling. It only reads the car: nothing
// here writes to the model, so a run looks the same with it on or off.
const debugLog = { rows: [], t: 0, tick: 0 };
const debugWheels = ['FL', 'FR', 'RL', 'RR'];
const debugHeader = [
  't_s',
  'x_m',
  'z_m',
  'speed_kmh',
  'yaw_deg',
  'course_deg',
  'body_slip_deg',
  'yaw_rate_dps',
  'steer_input',
  'steer_deg',
  'gas',
  'brake',
  'handbrake',
  'gear',
  'rpm',
  'lat_g',
  'long_g',
  'airborne',
  ...debugWheels.flatMap((n) =>
    ['load_N', 'long_N', 'lat_N', 'limit_N', 'use', 'slip_angle_deg', 'slip_ratio', 'wheel_kmh', 'patch_slide_ms', 'verge'].map(
      (f) => n + '_' + f,
    ),
  ),
  ...debugWheels.flatMap((n) => [n + '_squash_mm', n + '_flex_side_mm', n + '_flex_forward_mm']),
];
const debugCol = Object.fromEntries(debugHeader.map((n, i) => [n, i]));
const deg = 180 / PI;
function debugReset() {
  debugLog.rows.length = 0;
  debugLog.t = 0;
  debugLog.tick = 0;
}
// Velocity of the centre of mass along the body axes: u to the right, v ahead.
function bodyVelocity(c) {
  return [c.speed * sin(c.course - c.yaw), c.speed * cos(c.course - c.yaw)];
}
function wheelState(c, w) {
  const [u, v] = bodyVelocity(c),
    cs = cos(w.angle),
    sn = sin(w.angle);
  // Rigid body velocity at the contact, then in the tyre's own frame.
  const ux = u + c.turn * w.z,
    vw = v - c.turn * w.x;
  const along = vw * cs + ux * sn,
    across = ux * cs - vw * sn,
    roll = (w.omega ?? 0) * chassis.radius;
  // Mirrors `hold` in drive(): a sliding patch grips less than a stuck one.
  const ratio = w.slideRatio ?? 1,
    hold = w.capacity * (ratio + (1 - ratio) * exp(-(w.sliding || 0) / 2.5));
  const force = hypot(w.longitudinal, w.lateral),
    moving = hypot(along, across) > 0.5;
  const kappa = (roll - along) / max(1, abs(along));
  return {
    ux,
    vw,
    along,
    across,
    roll,
    hold,
    force,
    use: hold > 1 ? min(1, force / hold) : 0,
    alpha: moving ? atan2(across, max(1, abs(along))) : 0,
    kappa,
    // Force on the body from this tyre, in body axes.
    fx: w.lateral * cs + w.longitudinal * sn,
    fz: w.longitudinal * cs - w.lateral * sn,
    state: !w.normal
      ? 'AIR'
      : w.locked
        ? 'LOCKED'
        : (w.sliding || 0) > 0.6
          ? kappa > 0.12
            ? 'SPIN'
            : kappa < -0.12
              ? 'BRK SLIP'
              : 'SLIDE'
          : w.grass > 0.5
            ? 'VERGE'
            : 'GRIP',
  };
}
function bodySlip(c) {
  const [u, v] = bodyVelocity(c);
  return abs(c.speed) > 0.5 ? atan2(u, abs(v)) : 0;
}
// Called every physics tick. Logs at 60 Hz and keeps the last 30 s.
function debugSample(c, controls, dt) {
  debugLog.t += dt;
  if (debugLog.tick++ % 2) return;
  const row = [
    debugLog.t,
    c.x,
    c.z,
    c.speed * 3.6,
    c.yaw * deg,
    c.course * deg,
    bodySlip(c) * deg,
    c.turn * deg,
    controls.steer,
    c.wheels[0].angle * deg,
    controls.gas,
    controls.brake,
    +controls.hand,
    c.gear,
    c.rpm,
    c.ax / gravity,
    c.az / gravity,
    +c.airborne,
  ];
  for (const w of c.wheels) {
    const s = wheelState(c, w);
    row.push(w.normal, w.longitudinal, w.lateral, s.hold, s.use, s.alpha * deg, s.kappa, s.roll * 3.6, w.sliding || 0, w.grass);
  }
  for (const w of c.wheels) row.push(w.squash * 1000, w.flexX * 1000, w.flexZ * 1000);
  debugLog.rows.push(row);
  if (debugLog.rows.length > 1800) debugLog.rows.shift();
}
function debugExport() {
  if (!debugLog.rows.length) return false;
  const text = [debugHeader.join(',')]
    .concat(debugLog.rows.map((r) => r.map((v) => +v.toFixed(4)).join(',')))
    .join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  link.download = 'rallye98-' + chassis.id + '-' + (road.seed ?? 'practice') + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  return true;
}

const dbg = {
  panel: 'rgba(6,16,38,.74)',
  dim: '#8fa0bd',
  vel: '#4fe3ff',
  acc: '#ff6be6',
  yaw: gold,
  good: '#63eba4',
};
// Green while the tyre has grip in hand, red when it is using all of it.
const heat = (use) => 'hsl(' + Math.round(120 * (1 - clamp((use - 0.5) / 0.48, 0, 1))) + ',95%,56%)';
const signed = (v, digits = 1) => (v < 0 ? '-' : '+') + abs(v).toFixed(digits);
function mono(str, x, y, color = cream, align = 'left', size = 12) {
  ui.font = '700 ' + size + 'px Menlo, Consolas, monospace';
  ui.textAlign = align;
  ui.fillStyle = color;
  ui.fillText(str, x, y);
}
function arrow(x0, y0, x1, y1, color, width = 2) {
  const dx = x1 - x0,
    dy = y1 - y0,
    len = hypot(dx, dy);
  ui.strokeStyle = ui.fillStyle = color;
  ui.lineWidth = width;
  ui.lineCap = 'round';
  ui.beginPath();
  ui.moveTo(x0, y0);
  ui.lineTo(x1, y1);
  ui.stroke();
  if (len < 4) return;
  const h = min(8, len * 0.5) + width,
    nx = dx / len,
    ny = dy / len;
  ui.beginPath();
  ui.moveTo(x1 + nx * width, y1 + ny * width);
  ui.lineTo(x1 - nx * h - ny * h * 0.5, y1 - ny * h + nx * h * 0.5);
  ui.lineTo(x1 - nx * h + ny * h * 0.5, y1 - ny * h - nx * h * 0.5);
  ui.fill();
}
// The scene's projection, onto the 960 × 540 HUD canvas.
function project(view, x, y, z) {
  const a = cos(view.a),
    b = sin(view.a),
    c = cos(view.pitch),
    d = sin(view.pitch);
  const vx = x - view.eye[0],
    vy = y - view.eye[1],
    vz = z - view.eye[2];
  const depth = b * c * vx - d * vy + a * c * vz;
  if (depth < 0.4) return null;
  const k = (3 * view.lens) / depth;
  return [480 + (a * vx - b * vz) * k, 270 - (b * d * vx + c * vy + a * d * vz) * k];
}
// Arrows in the world: tyre forces on the ground, heading and travel over the roof.
function worldArrows(c, states, view) {
  const a = cos(c.yaw),
    b = sin(c.yaw);
  const at = (lx, lz, h) =>
    project(view, c.x + a * lx + b * lz, c.y + h + c.groundPitch * lz + c.groundRoll * lx, c.z + a * lz - b * lx);
  const line = (p, q, color, width) => p && q && arrow(p[0], p[1], q[0], q[1], color, width);
  c.wheels.forEach((w, i) => {
    const s = states[i],
      sn = sin(w.angle),
      cs = cos(w.angle);
    // Where the tyre points.
    const p = at(w.x - sn * 0.5, w.z - cs * 0.5, 0.05),
      q = at(w.x + sn * 0.5, w.z + cs * 0.5, 0.05);
    if (p && q) {
      ui.strokeStyle = cream;
      ui.lineWidth = 2;
      ui.beginPath();
      ui.moveTo(p[0], p[1]);
      ui.lineTo(q[0], q[1]);
      ui.stroke();
    }
    // 1 m of arrow for each 3 kN.
    line(at(w.x, w.z, 0.05), at(w.x + s.fx / 3000, w.z + s.fz / 3000, 0.05), heat(s.use), 3);
  });
  const [u, v] = bodyVelocity(c),
    speed = hypot(u, v),
    roof = 1.5;
  line(at(0, 0, roof), at(0, 2.6, roof), cream, 2);
  if (speed > 0.5) {
    const len = clamp(speed * 0.14, 0.6, 5) / speed;
    line(at(0, 0, roof), at(u * len, v * len, roof), dbg.vel, 3);
  }
}
// Plan view of the car, nose up. Each tyre sits in its friction circle.
function schematic(c, states, cx, cy) {
  const S = 44,
    { mass, track, wheelbase } = chassis;
  rect(ui, dbg.panel, cx - 156, cy - 114, 312, 226);
  mono('TYRES', cx - 148, cy - 99, gold, 'left', 11);
  mono(layout + '  ' + tyre.name, cx + 148, cy - 99, dbg.dim, 'right', 10);
  // Pixels per newton, so a tyre at its static load on the road has a 22 px circle.
  const reference = ((mass * gravity) / 4) * roadFriction(tyre, road),
    F = 22 / reference;
  ui.save();
  ui.translate(cx, cy);
  ui.strokeStyle = '#51607c';
  ui.lineWidth = 1.5;
  const front = c.wheels[0].z,
    rear = c.wheels[2].z;
  ui.strokeRect((-track / 2) * S - 3, -(front + 0.72) * S, track * S + 6, (front - rear + 1.36) * S);
  ui.beginPath();
  ui.moveTo(-6, -(front + 0.72) * S);
  ui.lineTo(0, -(front + 0.72) * S - 6);
  ui.lineTo(6, -(front + 0.72) * S);
  ui.stroke();
  c.wheels.forEach((w, i) => {
    const s = states[i],
      x = w.x * S,
      y = -w.z * S,
      color = heat(s.use);
    ui.save();
    ui.translate(x, y);
    // Static reference, then what the patch can hold right now.
    ui.setLineDash([2, 3]);
    ui.strokeStyle = '#6c7b98';
    ui.lineWidth = 1;
    ui.beginPath();
    ui.arc(0, 0, 22, 0, TAU);
    ui.stroke();
    ui.setLineDash([]);
    const r = min(42, s.hold * F);
    ui.beginPath();
    ui.arc(0, 0, r, 0, TAU);
    ui.globalAlpha = 0.16;
    ui.fillStyle = color;
    ui.fill();
    ui.globalAlpha = 1;
    ui.strokeStyle = color;
    ui.lineWidth = 1.5;
    ui.stroke();
    // The tyre itself, turned to its steering angle.
    ui.save();
    ui.rotate(w.angle);
    rect(ui, w.grass > 0.5 ? '#5d8a4a' : '#d9dfeb', -3.5, -9, 7, 18);
    // Tread speed against ground speed: a bar ahead of the tyre is wheelspin.
    if (abs(s.kappa) > 0.03) rect(ui, color, 5, 0, 2.5, -clamp(s.kappa, -1, 1) * 16);
    ui.restore();
    // Where the contact is actually going.
    const travel = hypot(s.ux, s.vw);
    if (travel > 0.5) {
      ui.strokeStyle = dbg.vel;
      ui.lineWidth = 1;
      ui.beginPath();
      ui.moveTo(0, 0);
      ui.lineTo((s.ux / travel) * 19, (-s.vw / travel) * 19);
      ui.stroke();
    }
    arrow(0, 0, clamp(s.fx * F, -42, 42), clamp(-s.fz * F, -42, 42), color, 2.5);
    const side = w.side,
      tx = side * 78 - x,
      align = side < 0 ? 'right' : 'left',
      ty = (w.front ? -76 : 30) - y;
    mono(Math.round(s.use * 100) + '%', tx, ty, color, align, 13);
    mono((w.normal / 1000).toFixed(1) + 'kN ' + signed(-(w.ride || 0) * 1000, 0) + 'mm', tx, ty + 12, cream, align, 10);
    mono('α' + signed(s.alpha * deg), tx, ty + 23, cream, align, 10);
    mono('κ' + signed(clamp(s.kappa, -9.99, 9.99) * 100, 0) + '%', tx, ty + 34, cream, align, 10);
    mono('FLEX ' + Math.round(w.squash * 1000) + 'mm', tx, ty + 45, cream, align, 10);
    mono(s.state, tx, ty + 56, s.state === 'GRIP' ? dbg.good : s.state === 'VERGE' ? gold : hot, align, 10);
    ui.restore();
  });
  // Centre of mass: travel, acceleration and yaw rate.
  const [u, v] = bodyVelocity(c),
    speed = hypot(u, v);
  if (speed > 0.5) {
    const len = clamp(speed * 1.3, 10, 46) / speed;
    arrow(0, 0, u * len, -v * len, dbg.vel, 2);
  }
  arrow(0, 0, (c.ax / gravity) * 30, (-c.az / gravity) * 30, dbg.acc, 2);
  if (abs(c.turn) > 0.02) {
    const sweep = clamp(c.turn, -1.5, 1.5);
    ui.strokeStyle = dbg.yaw;
    ui.lineWidth = 3;
    ui.beginPath();
    ui.arc(0, 0, 13, -PI / 2, -PI / 2 + sweep, sweep < 0);
    ui.stroke();
  }
  ui.beginPath();
  ui.arc(0, 0, 3, 0, TAU);
  ui.fillStyle = cream;
  ui.fill();
  ui.restore();
  let x = cx - 114;
  for (const [text, color] of [
    ['FORCE', dbg.good],
    ['TRAVEL', dbg.vel],
    ['ACCEL', dbg.acc],
    ['YAW', dbg.yaw],
    ['┄ STATIC', dbg.dim],
  ]) {
    mono(text, x, cy + 105, color, 'left', 10);
    x += ui.measureText(text).width + 9;
  }
}
function readout(c, states, x, y) {
  const [fl, fr, rl, rr] = states,
    v = abs(c.speed),
    steer = c.wheels[0].angle,
    weight = c.wheels.reduce((sum, w) => sum + w.normal, 0) || 1;
  const frontAlpha = (abs(fl.alpha) + abs(fr.alpha)) / 2,
    rearAlpha = (abs(rl.alpha) + abs(rr.alpha)) / 2,
    busiest = max(...states.map((s) => s.use)),
    diff = (frontAlpha - rearAlpha) * deg;
  const balance =
    v < 5 || busiest < 0.6
      ? ['-', dbg.dim]
      : diff > 1.5
        ? ['UNDERSTEER', gold]
        : diff < -1.5
          ? ['OVERSTEER', hot]
          : ['NEUTRAL', dbg.good];
  // Yaw moment of the four contacts about the centre of mass.
  const moment = c.wheels.reduce((sum, w, i) => sum + w.z * states[i].fx - w.x * states[i].fz, 0);
  const near = c.near,
    surface = surfaceOf(road),
    mu = roadFriction(tyre, road);
  const lines = [
    ['SPEED', v.toFixed(1).padStart(5) + ' m/s  ' + (c.gear || 'R') + '  ' + Math.round(c.rpm) + ' rpm'],
    ['BODY SLIP β', signed(bodySlip(c) * deg) + '°', dbg.vel],
    // What a car with no slip at either axle would turn at for this steering.
    ['YAW RATE', signed(c.turn * deg) + '°/s   no-slip ' + signed(((c.speed * Math.tan(steer)) / chassis.wheelbase) * deg), dbg.yaw],
    ['STEER δ', signed(steer * deg) + '°   stick ' + signed(c.steer, 2)],
    ['SLIP α', 'F ' + (frontAlpha * deg).toFixed(1) + '°   R ' + (rearAlpha * deg).toFixed(1) + '°'],
    ['BALANCE', balance[0], balance[1]],
    ['G', 'lat ' + signed(c.ax / gravity, 2) + '   long ' + signed(c.az / gravity, 2), dbg.acc],
    [
      'LOAD',
      'F ' +
        Math.round(((c.wheels[0].normal + c.wheels[1].normal) / weight) * 100) +
        '%   L ' +
        Math.round(((c.wheels[0].normal + c.wheels[2].normal) / weight) * 100) +
        '%' +
        (c.airborne ? '   AIRBORNE' : ''),
    ],
    ['YAW MOMENT', signed(moment / 1000, 2) + ' kN·m'],
    ['SURFACE', surface + '  μ ' + mu.toFixed(2)],
    ['GRADE', signed((near.grade ?? 0) * 100) + '%   bank ' + signed((near.bank ?? 0) * 100) + '%'],
    ['TIME', timeScale ? '×' + timeScale : 'FROZEN', timeScale === 1 ? cream : hot],
  ];
  rect(ui, dbg.panel, x, y, 262, lines.length * 14 + 12);
  lines.forEach(([name, value, color = cream], i) => {
    mono(name, x + 8, y + 18 + i * 14, dbg.dim, 'left', 11);
    mono(value, x + 96, y + 18 + i * 14, color, 'left', 11);
  });
  return y + lines.length * 14 + 12;
}
// Lateral against longitudinal acceleration over the last two seconds.
function ggDiagram(c, x, y, size) {
  const r = size / 2 - 6,
    scale = r / 1.2;
  rect(ui, dbg.panel, x, y, size, size);
  ui.save();
  ui.translate(x + size / 2, y + size / 2);
  ui.strokeStyle = '#51607c';
  ui.lineWidth = 1;
  ui.beginPath();
  ui.arc(0, 0, scale, 0, TAU);
  ui.moveTo(-r, 0);
  ui.lineTo(r, 0);
  ui.moveTo(0, -r);
  ui.lineTo(0, r);
  ui.stroke();
  const rows = debugLog.rows.slice(-120);
  ui.strokeStyle = dbg.acc;
  ui.globalAlpha = 0.55;
  ui.beginPath();
  for (const row of rows) ui.lineTo(row[debugCol.lat_g] * scale, -row[debugCol.long_g] * scale);
  ui.stroke();
  ui.globalAlpha = 1;
  ui.beginPath();
  ui.arc((c.ax / gravity) * scale, (-c.az / gravity) * scale, 3, 0, TAU);
  ui.fillStyle = cream;
  ui.fill();
  ui.restore();
  mono('G-G  1g', x + 4, y + 11, dbg.dim, 'left', 9);
}
// Grip in use at each axle over the last six seconds, with the steering input.
function strip(x, y, w, h) {
  rect(ui, dbg.panel, x, y, w, h);
  const rows = debugLog.rows.slice(-360),
    top = y + 16,
    span = h - 22;
  rect(ui, '#51607c', x + 4, top, w - 8, 1);
  rect(ui, '#51607c', x + 4, top + span, w - 8, 1);
  const trace = (value, color, width) => {
    ui.strokeStyle = color;
    ui.lineWidth = width;
    ui.beginPath();
    rows.forEach((row, i) => ui.lineTo(x + w - 4 - (rows.length - 1 - i) * ((w - 8) / 359), top + span * (1 - value(row))));
    ui.stroke();
  };
  const use = (a, b) => (row) => (row[debugCol[a + '_use']] + row[debugCol[b + '_use']]) / 2;
  trace((row) => 0.5 + row[debugCol.steer_input] * 0.5, dbg.dim, 1);
  trace(use('FL', 'FR'), gold, 1.5);
  trace(use('RL', 'RR'), dbg.vel, 1.5);
  mono('GRIP USED', x + 4, y + 11, dbg.dim, 'left', 9);
  mono('FRONT', x + w - 40, y + 11, gold, 'right', 9);
  mono('REAR', x + w - 4, y + 11, dbg.vel, 'right', 9);
}
function telemetry(c, view) {
  if (race && race.phase !== 'running' && race.phase !== 'countdown') return;
  const states = c.wheels.map((w) => wheelState(c, w));
  ui.save();
  worldArrows(c, states, view);
  schematic(c, states, 796, 260);
  const y = readout(c, states, 10, 92) + 4;
  ggDiagram(c, 10, y, 96);
  strip(110, y, 162, 96);
  ui.shadowColor = ink;
  ui.shadowBlur = 3;
  mono('G telemetry   H slow / freeze   J step   K save csv', 520, 530, cream, 'center', 11);
  ui.restore();
}
