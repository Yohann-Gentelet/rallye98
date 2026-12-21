'use strict';
// Saved controls use device identity and control number. The live slot is
// only used to address the current connection (in particular, for torque).
function wheelInputs(saved) {
  const options = Object.assign({
    source: 'browser', browser: {}, local: {}, pattern: false,
    pedal: 0.03, gain: 0.05, invert: false, slideEffect: 0.5, lockEffect: 0.5,
  }, saved);
  // Older profiles stored a steering dead zone alongside the pedal setting.
  delete options.centre;
  const bridge = wheelBridge();
  const effects = tyreFeedback();
  let devices = [], capture = null, last = {}, connected = new Set(), armed = false;
  const bindings = () => options[options.source] || {};
  const device = (binding) => binding && devices.find((p) => p.key === binding.key);
  const steering = () => !!device(bindings().steer);
  const target = () => armed && options.source === 'local' ? device(bindings().steer)?.index ?? null : null;
  const raw = (p, b) => b.axis ? p.axes[b.index] : p.buttons[b.index];
  function value(name) {
    const b = bindings()[name], p = device(b);
    if (!p) return 0;
    const v = raw(p, b);
    if (!Number.isFinite(v)) return 0;
    if (!b.axis) return v;
    const delta = v - b.rest;
    if (name === 'steer') {
      // Map each calibrated half of the rim linearly, including the first
      // encoder step either side of centre and axes that run in reverse.
      if (!delta) return 0;
      return clamp(delta / (delta * b.span < 0 ? -b.left : b.span), -1, 1);
    }
    return clamp((delta / b.span - options.pedal) / (1 - options.pedal), 0, 1);
  }
  function disarm() {
    effects.reset();
    if (armed) bridge.stop();
    armed = false;
  }
  function clear(name) {
    if (name === 'steer') disarm();
    delete bindings()[name];
  }
  function begin(name) {
    capture = { name, baseline: devices.slice() };
  }
  function learn() {
    const c = capture;
    // The first deliberate movement picks the device and direction. Record
    // both actual stops of a wheel, or the full stroke of a single pedal.
    if (!c.binding) {
      for (const p of devices) {
        const base = c.baseline.find((d) => d.key === p.key);
        if (!base) {
          c.baseline.push(p);
          continue;
        }
        const index = p.axes.findIndex((v, i) => abs(v - base.axes[i]) > 0.12);
        if (index >= 0) {
          c.binding = { key: p.key, index, axis: true, rest: base.axes[index], span: p.axes[index] - base.axes[index] };
          return;
        }
        if (c.name === 'steer') continue;
        const button = p.buttons.findIndex((v, i) => v > 0.5 && base.buttons[i] < 0.3);
        if (button >= 0) {
          c.binding = { key: p.key, index: button, axis: false };
          break;
        }
      }
    }
    const b = c.binding;
    if (!b) return false;
    const p = device(b);
    if (!p) {
      capture = null;
      return false;
    }
    if (b.axis) {
      const travel = raw(p, b) - b.rest;
      if (travel / b.span > 1) b.span = travel;
      if (c.name === 'steer') {
        if (travel / b.span < 0 && abs(travel) > abs(b.left || 0)) b.left = travel;
        if (!(abs(b.left) > 0.12)) return false;
      }
      if (abs(travel / b.span) > 0.08) return false;
    }
    // A sequential throw and an H gate may share a button in different
    // shifter modes. Opposite halves of a combined pedal axis are distinct.
    for (const [other, old] of Object.entries(bindings())) {
      if ((other.startsWith('gear') && ['up', 'down'].includes(c.name)) ||
          (c.name.startsWith('gear') && ['up', 'down'].includes(other))) continue;
      if (old.key === b.key && old.axis === b.axis && old.index === b.index &&
          (!b.axis || other === 'steer' || c.name === 'steer' || old.span * b.span > 0)) clear(other);
    }
    if (c.name === 'steer') disarm();
    bindings()[c.name] = b;
    capture = null;
    return true;
  }
  function poll(pads) {
    const local = options.source === 'local';
    const stale = local && bridge.stale;
    const sources = local ? bridge.devices : pads;
    const counts = new Map();
    devices = sources.map((p) => {
      const n = counts.get(p.id) || 0;
      counts.set(p.id, n + 1);
      return {
        name: p.name || p.id, key: p.id + '#' + n, index: p.index,
        axes: Array.from(p.axes), buttons: Array.from(p.buttons, (b) => typeof b === 'number' ? b : b.value ?? +b.pressed),
      };
    });
    const learned = !stale && capture && learn();
    const bound = bindings();
    const active = Object.values(bound).map(device).filter(Boolean);
    const next = new Set(active.map((p) => p.key + '/' + p.index));
    const lost = [...connected].some((id) => !next.has(id));
    if (lost || (armed && bridge.failed)) disarm();
    const v = {};
    // Keep device identity through a slow menu frame, but never drive on a
    // held pedal or fire a button from the old sample when resuming.
    for (const name of Object.keys(bound)) v[name] = stale ? 0 : value(name);
    const pressed = (name) => {
      const p = device(bound[name]);
      return !!p && !learned && connected.has(p.key + '/' + p.index) && v[name] > 0.55 && last[name] <= 0.55;
    };
    const gates = [];
    for (let i = 0; i <= 6; i++) if (v['gear' + i] > 0.55) gates.push(i);
    const state = {
      ...v, learned, lost,
      wheel: steering(), throttle: !!device(bound.gas),
      gate: options.pattern && setup.manual && options.source !== 'off'
        ? (gates.length === 1 ? gates[0] : -1) : undefined,
      up: pressed('up'), down: pressed('down'), view: pressed('view'), pause: pressed('pause'),
      // A mapped standard controller must not also run the stock pad bindings.
      owns: (p) => local ? Object.keys(bound).length > 0 : active.some((d) => d.index === p.index),
    };
    connected = next;
    if (!stale) last = v;
    return state;
  }
  return {
    options, bridge, bindings, device, value, poll, begin, clear, disarm,
    get steering() { return steering(); },
    get devices() { return devices; },
    get capture() { return capture; },
    cancel() { capture = null; },
    get armed() { return armed; },
    arm() {
      if (options.source === 'local' && device(bindings().steer)) {
        bridge.failed = false;
        armed = true;
      }
    },
    pause() {
      // Zero force on the open effect. Only disarming releases the SDL handle.
      effects.reset();
      if (armed) bridge.stop(target());
    },
    frame(car, driving, allowForce = true) {
      let torque = 0;
      if (!driving || !allowForce || !armed || !bridge.ready || bridge.stale || !options.gain) {
        effects.reset();
      } else if (bridge.canSend) {
        const rack = steeringForce(car);
        const vibration = effects.sample(car, options, performance.now());
        // Leave equal room for both halves of a pulse, even at full cornering load.
        const room = 1 - abs(rack);
        torque = (rack + clamp(vibration, -room, room)) * options.gain * (options.invert ? -1 : 1);
      }
      bridge.frame(options.source === 'local', target(), torque, driving);
    },
  };
}

// A positive lateral tyre force accelerates the car right and pulls the rim
// left through the trail. As the patch slides, pneumatic trail falls away.
function steeringForce(car) {
  if (car.airborne) return 0;
  let force = 0;
  for (const w of car.wheels) {
    if (!w.front || !w.normal) continue;
    const trail = w.locked ? 0.12 : 0.22 + 0.78 / (1 + w.sliding * 0.6);
    force -= w.lateral * trail;
  }
  return clamp(force / 6500, -1, 1) * clamp(abs(car.speed) / 4, 0, 1);
}

// Two alternating signals mixed into the helper's existing constant-force
// command. Sliding tread buzzes faster than a locked tyre skipping along the road.
function tyreFeedback() {
  let last = null, slide = 0, lock = 0, slidePhase = 0, lockPhase = 0;
  function reset() {
    last = null;
    slide = lock = slidePhase = lockPhase = 0;
  }
  function sample(car, options, now) {
    const speed = abs(car.speed);
    let scrub = 0, drag = 0, grounded = false;
    for (const w of car.wheels) {
      if (!w.normal) continue;
      grounded = true;
      // The front axle transmits most of the vibration through the rack.
      // A rear slide or a handbrake lock still gives a lighter cue.
      const weight = w.front ? 0.5 : 0.18;
      if (w.locked) drag += weight * clamp((w.travel - 1) / 7, 0, 1);
      else scrub += weight * clamp((w.sliding - 0.4) / 4, 0, 1);
    }
    if (car.airborne || !grounded || speed <= 1) {
      reset();
      return 0;
    }
    const dt = last === null ? 0 : (now - last) / 1000;
    last = now;
    // Ease in and out with real elapsed time. Drop the effect on long stalls
    // so a missed oscillation cannot turn into a sustained steering pull.
    if (dt > 0.1) {
      reset();
      return 0;
    }
    slide = smooth(slide, min(scrub, 1), 32, dt);
    lock = smooth(lock, min(drag, 1), 40, dt);
    if (slide < 0.001) slide = 0;
    if (lock < 0.001) lock = 0;
    const pace = min(speed / 35, 1);
    const slideCycles = (11 + 3 * pace) * dt, lockCycles = (5 + 3 * pace) * dt;
    slidePhase = (slidePhase + TAU * slideCycles) % TAU;
    lockPhase = (lockPhase + TAU * lockCycles) % TAU;
    // Fade out frequencies the actual helper update rate cannot reproduce.
    const pulse = (phase, cycles) => sin(phase) * clamp((0.5 - cycles) / 0.1, 0, 1);
    const buzz = 0.30 * options.slideEffect * slide * pulse(slidePhase, slideCycles);
    const judder = 0.50 * options.lockEffect * lock * pulse(lockPhase, lockCycles);
    return clamp((speed - 1) / 4, 0, 1) * (buzz + judder);
  }
  return { sample, reset };
}

function wheelBridge() {
  let socket, pending = 0, sent = 0, retry = 0, opening = 0;
  let drivingSince = null, forcePending = false, staleSample = false;
  const liveTimeout = 150, idleTimeout = 10000;
  const local = ['http://localhost:9898', 'http://127.0.0.1:9898'].includes(location.origin);
  const hosted = ['https://yohann-gentelet.github.io', 'https://rallye98.onrender.com'].includes(location.origin);
  const idle = local ? 'OFFLINE' : hosted ? 'PAIR IN FFB SETUP' : 'USE LOCALHOST:9898';
  const bridge = {
    devices: [], status: idle, local, hosted,
    ready: false, failed: false,
    get canSend() { return !pending && socket?.readyState === 1; },
    get stale() { return staleSample || (pending > 0 && performance.now() - sent > liveTimeout); },
    // Never send the pairing code to the game server or store it with the bindings.
    pair(code) {
      if (!hosted || !/^\d{6}$/.test(code) || socket) return;
      connect(code);
    },
    stop(target = null) {
      if (socket?.readyState === 1 && pending < 2) {
        socket.send(JSON.stringify([target, 0]));
        pending++;
        sent = performance.now();
        forcePending = false;
      }
      bridge.ready = false;
    },
    frame(enabled, target, force, driving) {
      if (!local && !socket) return;
      const now = performance.now();
      if (!enabled) return disconnect(idle);
      // Finishing or restarting a stage can bypass the pause menu. Queue a
      // stop immediately, even if the last driving command hasn't replied.
      if (!driving && forcePending) bridge.stop(target);
      drivingSince = driving ? drivingSince ?? now : null;
      if (socket && bridge.status === 'CONNECTING' && now - opening > 20000)
        return disconnect('OPEN TIMEOUT');
      // A stage rebuild can delay the browser's delivery of an idle reply.
      // Give a pending menu poll one live timeout to finish on resume.
      const detecting = bridge.status === 'DETECTING';
      const liveStall = driving && !detecting && now - Math.max(sent, drivingSince) > liveTimeout;
      if (pending && (liveStall || now - sent > idleTimeout))
        return disconnect(detecting ? 'SCAN TIMEOUT' : 'LINK LOST');
      if (local && !socket && now >= retry) connect();
      if (bridge.canSend) {
        if (bridge.status === 'CONNECTING') {
          bridge.status = 'DETECTING';
          socket.send('[null,0]');
        } else {
          socket.send(JSON.stringify([target, force]));
          forcePending = force !== 0;
        }
        sent = now;
        pending++;
      }
    },
  };
  function disconnect(status) {
    const ws = socket;
    socket = null;
    ws?.close();
    bridge.devices = [];
    bridge.ready = false;
    bridge.status = status;
    pending = 0;
    drivingSince = null;
    forcePending = false;
    staleSample = false;
    retry = performance.now() + (status === idle ? 0 : 2000);
  }
  function connect(code) {
    let ws;
    try {
      ws = socket = new WebSocket('ws://127.0.0.1:9899');
    } catch {
      bridge.status = 'ACCESS BLOCKED';
      retry = performance.now() + 2000;
      return;
    }
    opening = performance.now();
    bridge.failed = false;
    bridge.status = 'CONNECTING';
    if (hosted) ws.onopen = () => {
      if (ws === socket) ws.send(code);
      code = '';
    };
    ws.onmessage = (e) => {
      if (ws !== socket) return;
      let data;
      try {
        data = JSON.parse(e.data);
      } catch {
        return disconnect('INVALID RESPONSE');
      }
      if (!Array.isArray(data?.devices) || !['idle', 'ready', 'unavailable', 'error'].includes(data.state))
        return disconnect('INVALID RESPONSE');
      bridge.devices = data.devices;
      // Old replies keep the connection alive but cannot restore torque or
      // pedal input. The next timely zero-force exchange does that.
      staleSample = pending > 1 || performance.now() - sent > liveTimeout;
      bridge.ready = !staleSample && data.state === 'ready';
      if (pending === 1) forcePending = false;
      if (data.state !== 'idle') bridge.failed = ['unavailable', 'error'].includes(data.state);
      bridge.status = bridge.failed ? 'NO CONSTANT FORCE' : 'CONNECTED';
      pending--;
    };
    ws.onclose = (e) => {
      if (ws !== socket) return;
      const reason = { 4401: 'CHECK CODE', 4403: 'RESTART HELPER', 1013: 'HELPER IN USE', 1011: 'HELPER ERROR' };
      disconnect(reason[e.code] || (bridge.status === 'CONNECTING' ? 'OFFLINE' : 'LINK LOST'));
    };
  }
  return bridge;
}

// The shifter keeps both sets of bindings when changing modes.
function gearboxRow() {
  const o = wheel.options;
  const mode = !setup.manual ? 0 : o.pattern ? 2 : 1;
  return ['Gearbox', ['AUTO', 'SEQUENTIAL', 'H-PATTERN'][mode], (key, dir) => {
    const next = (mode + (dir || 1) + 3) % 3;
    setup.manual = next !== 0;
    o.pattern = next === 2;
  }];
}
const wheelPages = ['wheel', 'gates', 'force'];
function wheelRows(back, page) {
  const o = wheel.options;
  function bind(label, name) {
    const b = wheel.bindings()[name], p = wheel.device(b);
    const value = !b ? 'BIND' : !p ? 'OFFLINE' :
      'D' + (wheel.devices.indexOf(p) + 1) + '   ' + (b.axis ? 'AXIS ' : 'BTN ') + (b.index + 1);
    return [label, value, (key) => {
      if (key === 'accept' && o.source !== 'off') wheel.begin(name);
    }, { bind: name }];
  }
  function level(label, key, limit, step = 1) {
    return [label, Math.round(o[key] * 100) + '%', (_, dir) => {
      o[key] = clamp(Math.round(o[key] * 100) + dir * step, 0, limit) / 100;
    }];
  }
  if (panelPage === 'gates') return [
    back, gearboxRow(),
    ...Array.from({ length: 6 }, (_, i) => bind('Gear ' + (i + 1), 'gear' + (i + 1))),
    bind('Reverse', 'gear0'),
  ];
  if (panelPage === 'force') return [
    back,
    ['Force feedback', wheel.armed ? wheel.bridge.ready ? 'ON' : 'WAIT' : 'OFF', (key) => {
      if (key === 'accept') wheel.armed ? wheel.disarm() : wheel.arm();
    }, { toggle: true }],
    level('Force gain', 'gain', 30),
    ['Force direction', o.invert ? 'INVERTED' : 'NORMAL', () => {
      wheel.disarm();
      o.invert = !o.invert;
    }],
    level('Slide vibration', 'slideEffect', 100, 5),
    level('Lockup judder', 'lockEffect', 100, 5),
    ['Steering dead zone', '0%', null],
    level('Pedal dead zone', 'pedal', 25),
    ['Install or pair FFB helper', null, (key) => key === 'accept' && ffbSetup.open(), { page: 'installer' }],
  ];
  const sources = ['off', 'browser', 'local'];
  return [
    back,
    ['Input source', o.source === 'local' ? 'LOCAL SDL' : o.source, (_, dir) => {
      wheel.disarm();
      o.source = sources[(sources.indexOf(o.source) + (dir || 1) + 3) % 3];
    }],
    page('force'), page('gates'),
    bind('Steering', 'steer'), bind('Throttle', 'gas'), bind('Brake', 'brake'),
    bind('Clutch', 'clutch'), bind('Handbrake', 'hand'),
    bind('Shift up', 'up'), bind('Shift down', 'down'),
    bind('Recover', 'recover'), bind('Camera', 'view'), bind('Pause', 'pause'),
  ];
}

function wheelPanel() {
  const rows = panelRows(), o = wheel.options, learning = wheel.capture, devices = wheel.devices;
  const local = o.source === 'local';
  const dim = '#abc1de';
  rect(ui, 'rgba(4,10,26,.65)', 0, 0, 960, 540);
  rect(ui, '#101d37', 66, 24, 828, 492);
  rect(ui, hot, 66, 24, 828, 5);
  if (!learning) mouse.add(86, 35, 198, 29, 'back');
  type('CONTROLS   /   ' + (local ? 'LOCAL SDL' : o.source), 96, 56, 13, gold);
  type(panelPages[panelPage], 96, 87, 30, cream, 'left', true);
  type(local ? wheel.bridge.status : o.source === 'off' ? 'OFF' : 'GAMEPAD API', 861, 80, 15, gold, 'right');
  rect(ui, ink, 552, 104, 315, 339);
  rows.forEach(([label, value, action, extra], i) => {
    const on = i === selection, y = 105 + i * 24;
    if (extra?.page === 'installer') ffbSetup.positionRow(86, y - 1, 446, 24);
    const focus = () => selection = i;
    if (action && !learning && extra?.page !== 'installer') {
      if (!value || extra?.bind || extra?.toggle) mouse.add(86, y - 1, 446, 24, 'accept', focus);
      else mouse.adjust(86, y - 1, 446, 24, 513 - typeWidth(value + '  ›', 15), focus);
      if (extra?.bind && wheel.bindings()[extra.bind]) {
        type('×', 538, y + 17, 15, gold, 'center');
        mouse.add(525, y - 1, 26, 24, clearBinding, focus);
      }
    }
    const color = on ? ink : cream;
    if (on) ribbon(86, y - 1, 438, 23, gold);
    type(label, 103, y + 17, 15, color);
    const lit = extra?.bind && abs(wheel.value(extra.bind)) > 0.1;
    if (lit) rect(ui, on ? ink : gold, 365, y + 7, 7, 7);
    if (on && learning) {
      const found = wheel.device(learning.binding);
      value = found ? 'D' + (devices.indexOf(found) + 1) + '   AXIS ' + (learning.binding.index + 1) : 'LISTENING';
    }
    else if (extra?.page) value = '›';
    else if (action && value && !extra?.bind) value = '‹  ' + value + '  ›';
    if (value) type(value, 513, y + 17, 15, on ? ink : lit ? gold : dim, 'right');
  });
  type('LIVE INPUTS', 572, 130, 15, gold);
  type('GEAR   ' + (input.gate === undefined ? '-' : input.gate < 0 ? 'N' : input.gate || 'R'), 846, 130, 14, cream, 'right');
  ['steer', 'gas', 'brake', 'clutch', 'hand'].forEach((name, i) => {
    const v = wheel.value(name), y = 157 + i * 25;
    type(name, 572, y, 13);
    rect(ui, '#344964', 648, y - 9, 138, 8);
    if (!i) rect(ui, cream, 716, y - 12, 2, 14);
    rect(ui, gold, i ? 648 : 717, y - 9, v * (i ? 138 : 69), 8);
    type(Math.round(v * 100) + '%', 846, y, 13, dim, 'right');
  });
  type('DEVICES   /   ' + devices.length, 572, 291, 15, gold);
  if (!devices.length) {
    type(local ? 'CHECK FFB SETUP AND USB' : 'CONNECT AND PRESS A BUTTON', 572, 320, 13, dim);
  }
  const focus = wheel.device(learning?.binding || wheel.bindings()[rows[selection]?.[3]?.bind]);
  const start = max(0, devices.indexOf(focus) - 4);
  devices.slice(start, start + 5).forEach((p, i) => {
    let name = p.name.slice(0, 48);
    while (typeWidth(name, 13) > 226) name = name.slice(0, -2) + '…';
    type('D' + (i + start + 1), 572, 318 + 24 * i, 13, gold);
    type(name, 607, 318 + 24 * i, 13, p === focus ? cream : dim);
  });
  let hint = 'CENTRE WHEEL AND RELEASE PEDALS BEFORE BINDING';
  if (panelPage === 'gates') hint = 'BIND FROM NEUTRAL. SELECT H-PATTERN TO DRIVE WITH THE GATES.';
  if (panelPage === 'force') {
    const instructions = [
      'START WITH LOW WHEELBASE TORQUE.',
      'FORCE STOPS ON PAUSE OR DISCONNECT.',
      'LEAVING THE WINDOW DISARMS IT.',
      'WRONG DIRECTION? STOP AND INVERT.',
    ];
    instructions.forEach((s, i) => type(s, 100, 350 + i * 25, 13, dim));
    hint = !local ? 'FOR STEERING TORQUE, SELECT LOCAL SDL AS THE INPUT SOURCE' :
      !wheel.device(wheel.bindings().steer) ? 'BIND THE STEERING AXIS ON YOUR WHEELBASE FIRST' :
      'CLICK FORCE FEEDBACK OR PRESS ENTER TO ARM. ONLY ACTIVE WHEN DRIVING.';
  }
  if (o.source === 'off') hint = 'CHOOSE BROWSER OR LOCAL SDL TO BIND INPUTS';
  if (local && !['CONNECTED', 'NO CONSTANT FORCE'].includes(wheel.bridge.status))
    hint = 'OPEN FORCE FEEDBACK AND TUNING TO INSTALL OR PAIR THE HELPER';
  if (learning) {
    hint = learning.name === 'steer'
      ? !learning.binding ? 'TURN RIGHT TO YOUR DESIRED LOCK' :
        !learning.binding.left ? 'FINISH RIGHT LOCK, THEN TURN TO LEFT LOCK' : 'FINISH LEFT LOCK, THEN RETURN TO CENTRE'
      : 'PRESS FULLY AND RELEASE, OR PRESS A BUTTON';
  }
  type(hint, 480, 467, 14, gold, 'center');
  const actions = learning ? [['ESC   CANCEL', wheel.cancel]] : [
    ['ARROWS   ADJUST', ['left', 'right']], ['ENTER   SELECT / BIND', 'accept'], ['DEL   CLEAR', clearBinding], ['ESC   BACK', 'back'],
  ];
  type(mouse.labels(actions, '      ', 480, 495, 13), 480, 495, 13, cream, 'center');
}
