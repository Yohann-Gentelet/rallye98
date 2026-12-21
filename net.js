'use strict';
// Multiplayer. Up to four players meet in a room on server.js, choose a stage
// and start together on a countdown the server times. Each player simulates
// only their own car and sends its state 30 times a second; everybody else's
// car is carried forward from its last report to the present moment.
//
// TIME ATTACK shows the others as ghosts: everybody starts on the same line
// and nothing touches. TANDEM makes the cars solid and starts them in line,
// leader in front. Each player works out the contact for their own car, from
// the other car's reported position, velocity, mass and yaw inertia, so both
// ends of a hit come out of the same two-body sum.

// ---- Contact between two cars -------------------------------------------
// Every car's hull as the scenery sees it (hullTouch in stage.js): the line
// from 1.18 m behind the centre of mass to 1.08 m ahead of it, 0.88 m round.
const hullAft = 1.18,
  hullFore = 1.08,
  hullRound = 0.88,
  // Sliding panels resist up to this fraction of the normal impulse.
  bodyRub = 0.35;
// What a meeting of car `a` with car `b` does to `a`. Both are bodies with x,
// z, yaw and turn (yaw rate); `a` moves at speed along course, `b` at vx, vz.
// The specs give mass and yaw inertia. Returns null if they are apart, else
// the push-out normal (from b to a), the overlap, the closing speed at the
// point of contact and a's change of velocity and yaw rate. `b` gets the
// equal and opposite on its own machine.
function carContact(a, specA, b, specB) {
  if (hypot(a.x - b.x, a.z - b.z) > 2 * (hullAft + hullRound)) return null;
  const fa = [sin(a.yaw), cos(a.yaw)],
    fb = [sin(b.yaw), cos(b.yaw)];
  const [pa, pb] = closestSegments(
    [a.x - fa[0] * hullAft, a.z - fa[1] * hullAft],
    [a.x + fa[0] * hullFore, a.z + fa[1] * hullFore],
    [b.x - fb[0] * hullAft, b.z - fb[1] * hullAft],
    [b.x + fb[0] * hullFore, b.z + fb[1] * hullFore],
  );
  let nx = pa[0] - pb[0],
    nz = pa[1] - pb[1];
  const d = hypot(nx, nz),
    depth = 2 * hullRound - d;
  if (depth <= 0) return null;
  if (d > 1e-6) {
    nx /= d;
    nz /= d;
  } else {
    // The two lines cross: part along the line between the centres.
    const l = hypot(a.x - b.x, a.z - b.z);
    nx = l > 1e-6 ? (a.x - b.x) / l : fa[0];
    nz = l > 1e-6 ? (a.z - b.z) / l : fa[1];
  }
  const cx = (pa[0] + pb[0]) / 2,
    cz = (pa[1] + pb[1]) / 2,
    ra = [cx - a.x, cz - a.z],
    rb = [cx - b.x, cz - b.z];
  // A yaw rate w carries a point at r along at w × (r.z, -r.x).
  const ux = a.speed * sin(a.course) + a.turn * ra[1] - b.vx - b.turn * rb[1],
    uz = a.speed * cos(a.course) - a.turn * ra[0] - b.vz + b.turn * rb[0],
    closing = -(ux * nx + uz * nz);
  const out = { nx, nz, depth, closing, dvx: 0, dvz: 0, dw: 0 };
  if (closing <= 0) return out;
  const lever = (r, x, z) => r[1] * x - r[0] * z,
    give = (x, z) =>
      1 / specA.mass + 1 / specB.mass + lever(ra, x, z) ** 2 / specA.inertia + lever(rb, x, z) ** 2 / specB.inertia;
  // Crush absorbs the closing speed. Solve friction and compression
  // together because either impulse can turn the panels back into contact.
  const tx = -nz,
    tz = nx,
    normal = give(nx, nz),
    tangent = give(tx, tz),
    coupling = lever(ra, nx, nz) * lever(ra, tx, tz) / specA.inertia +
      lever(rb, nx, nz) * lever(rb, tx, tz) / specB.inertia,
    slip = ux * tx + uz * tz,
    stick = -(slip * normal + closing * coupling) / (normal * tangent - coupling ** 2),
    // At the sliding limit, rub = ±bodyRub * push.
    rub = clamp(stick, -bodyRub * closing / (normal - bodyRub * coupling),
      bodyRub * closing / (normal + bodyRub * coupling)),
    push = (closing - coupling * rub) / normal,
    ix = push * nx + rub * tx,
    iz = push * nz + rub * tz;
  out.dvx = ix / specA.mass;
  out.dvz = iz / specA.mass;
  out.dw = lever(ra, ix, iz) / specA.inertia;
  out.along = (pa[0] - a.x) * fa[0] + (pa[1] - a.z) * fa[1];
  out.peer = { dvx: -ix / specB.mass, dvz: -iz / specB.mass, dw: -lever(rb, ix, iz) / specB.inertia };
  return out;
}
// Move car `c` out of the overlap by its share and give it its side of the hit.
function applyContact(c, hit, clock, share = 0.5) {
  c.x += hit.nx * hit.depth * share;
  c.z += hit.nz * hit.depth * share;
  if (hit.closing > 0) {
    const sign = c.gear ? 1 : -1,
      vx = c.speed * sin(c.course) + hit.dvx,
      vz = c.speed * cos(c.course) + hit.dvz;
    c.speed = sign * hypot(vx, vz);
    if (abs(c.speed) > 0.1) c.course = atan2(sign * vx, sign * vz);
    c.turn += hit.dw;
    if (clock && hit.closing > 1.5) {
      clock.impact = 0.33;
      clock.knock = max(clock.knock, hit.closing);
      dentBody(c, clock, hit.nx, hit.nz, hit.closing * 0.025, hit.along, hypot(hit.dvx, hit.dvz));
    }
  }
  c.near = road.nearest(c.x, c.z);
}

// ---- Connection ----------------------------------------------------------
const netModes = { attack: 'TIME ATTACK', tandem: 'TANDEM' },
  netPort = 9898,
  // A server.js kept on the internet, for when the game's own address has none
  // (a static site, or index.html opened from disk). Empty for none.
  netHome = 'wss://rallye98.onrender.com/mp',
  // A free host puts an idle server to sleep. Waking takes up to a minute.
  netWake = 75000,
  // Metres between cars lined up for a tandem run.
  netGap = 8,
  netNames = ['ACE', 'FOX', 'JET', 'KIT', 'MAX', 'REX', 'SKY', 'ZED', 'NEO', 'RAY', 'IVY', 'LEO', 'SAM', 'TOM', 'ZOE', 'KAI'];
const net = {
  ws: null,
  // '' offline, 'connecting', or 'room' once the server has let us in.
  state: '',
  error: '',
  id: 0,
  code: '',
  host: 0,
  peers: new Map(),
  // The room's stage: { mode, region, stage (0 fresh, 1 to 4 classic), seed }.
  setup: null,
  // The setup changed while this player was still on the last stage.
  pending: false,
  // Server clock minus this machine's, in ms, and the round trip it was measured over.
  offset: 0,
  rtt: Infinity,
  timer: 0,
  // The server's time of GO, and the running order of player ids, leader first.
  goAt: 0,
  order: [],
  // On a stage with the room, from the start message until back in the lobby.
  racing: false,
  me: { ready: false, state: 'lobby', time: null },
  ticks: 0,
  // Seconds for which this car passes through the others after a recovery.
  ghostly: 0,
  lan: [],
  port: netPort,
  // Connected to the server at netHome rather than one beside the game.
  hosted: false,
  // Counts connection attempts, so that an abandoned one stops retrying.
  attempt: 0,
  // Menu rows, and the time until which a second press starts the race regardless.
  pick: 0,
  row: 4,
  armed: 0,
  round: 0,
  booted: false,
};
// Code or name entry: the characters, the cursor and what to do with the result.
let netEntry = null;
const netNow = () => performance.now() + net.offset;
// The moment the simulation has reached with the step now running, on the
// server's clock. Physics runs in steps behind the frame, several at once on a
// slow frame, so reports and the other cars are timed by the step and not by
// when the frame happened to be drawn. (`last` and `accumulator` are game.js's.)
const netStepNow = () => last - (accumulator - 1 / 120) * 1000 + net.offset;
const netHosting = () => net.host === net.id;
const netTandem = () => net.setup?.mode === 'tandem';
// True while a multiplayer stage is live: it cannot stop for one player's pause.
const netRacing = () => mode === 'mp' && net.racing && !screen;
function netName() {
  if (!/^[A-Z0-9]{3}$/.test(save.opts.name ?? '')) {
    save.opts.name = netNames[floor(Math.random() * netNames.length)];
    persist();
  }
  return save.opts.name;
}
const netInfo = () => ({
  name: netName(),
  car: chassis.id,
  livery: liveryIndex(chassis),
  parts: classOf(chassis) === 'JDM' ? jdmOptions(rig.steps) : undefined,
  ready: net.me.ready,
  state: net.me.state,
  time: net.me.time,
  mass: Math.round(rig.mass),
  inertia: Math.round(rig.inertia),
});
// Everything from the network is somebody else's text: keep only what fits.
function netPeerInfo(raw) {
  const o = raw && typeof raw === 'object' ? raw : {},
    spec = cars.find((c) => c.id === o.car) ?? cars[0],
    num = (v, lo, hi, d) => (Number.isFinite(v) ? clamp(v, lo, hi) : d);
  return {
    name:
      String(o.name ?? '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 3) || '???',
    spec,
    livery: floor(num(o.livery, 0, liveries[spec.id].length - 1, 0)),
    parts: classOf(spec) === 'JDM' ? tuneSteps(spec, jdmOptions(o.parts)) : null,
    ready: o.ready === true,
    state: ['lobby', 'race', 'done'].includes(o.state) ? o.state : 'lobby',
    time: Number.isFinite(o.time) && o.time > 0 ? o.time : null,
    mass: num(o.mass, 400, 4000, spec.mass),
    inertia: num(o.inertia, 300, 9000, spec.inertia),
  };
}
function netSetupFrom(raw) {
  const o = raw && typeof raw === 'object' ? raw : {};
  if (!netModes[o.mode] || !regions.some((r) => r.id === o.region) || !Number.isFinite(o.seed)) return null;
  return {
    mode: o.mode,
    region: o.region,
    stage: clamp(floor(Number(o.stage) || 0), 0, 4),
    seed: o.seed >>> 0,
    // The host's weather and time of day. 'auto' leaves them to the road.
    sky: skyChoices.includes(o.sky) ? o.sky : 'auto',
    time: timeChoices.includes(o.time) ? o.time : 'auto',
  };
}
function netSend(message) {
  if (net.ws?.readyState === 1) net.ws.send(JSON.stringify(message));
}
const netTell = () => netSend({ t: 'me', info: netInfo() });
const netPing = () => netSend({ t: 'ping', c: performance.now() });
// Open the connection and send `first` (a host or join request) once it is up.
// The game's own address is tried first, then server.js on its usual port.
function netConnect(first) {
  netClose();
  const urls = [];
  if (location.protocol.startsWith('http'))
    urls.push((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/mp');
  const usual = 'ws://' + (location.hostname || 'localhost') + ':' + netPort + '/mp';
  if (!urls.includes(usual) && location.protocol !== 'https:') urls.push(usual);
  if (netHome && !urls.includes(netHome)) urls.push(netHome);
  net.state = 'connecting';
  net.error = '';
  const run = ++net.attempt,
    none = netHome ? 'THE RACE SERVER DID NOT ANSWER' : 'NO RACE SERVER.  RUN  NODE SERVER.JS';
  let waking = 0;
  const attempt = (i) => {
    if (run !== net.attempt) return;
    let ws = null;
    try {
      ws = new WebSocket(urls[i]);
    } catch {}
    if (!ws) return i + 1 < urls.length ? attempt(i + 1) : netDrop(none);
    let opened = false;
    net.ws = ws;
    ws.onopen = () => {
      opened = true;
      net.hosted = urls[i] === netHome;
      net.rtt = Infinity;
      // A burst of pings finds the server's clock, then one every two seconds keeps it.
      for (let k = 0; k < 5; k++) setTimeout(netPing, k * 120);
      clearInterval(net.timer);
      net.timer = setInterval(netPing, 2000);
      netSend(first);
    };
    ws.onmessage = (e) => net.ws === ws && netMessage(e.data);
    ws.onclose = () => {
      if (net.ws !== ws) return;
      net.ws = null;
      if (opened) netDrop('CONNECTION TO THE RACE LOST');
      else if (i + 1 < urls.length) attempt(i + 1);
      else if (urls[i] === netHome && performance.now() - (waking ||= performance.now()) < netWake) {
        // The hosted server may be asleep: keep knocking while it starts.
        net.error = 'WAKING THE RACE SERVER.  UP TO A MINUTE …';
        setTimeout(() => attempt(i), 3000);
      } else netDrop(none);
    };
  };
  attempt(0);
}
function netClearPeers() {
  for (const p of net.peers.values()) p.model?.release();
  net.peers.clear();
}
function netClose() {
  net.attempt++;
  clearInterval(net.timer);
  const ws = net.ws;
  net.ws = null;
  try {
    ws?.close();
  } catch {}
  net.state = '';
  netClearPeers();
  net.racing = false;
  net.pending = false;
}
// Leave the room and multiplayer. Safe to call when not connected.
function netLeave() {
  netClose();
  if (mode === 'mp') mode = 'quick';
}
// The connection failed or was lost: back to the multiplayer menu with the reason.
function netDrop(why) {
  const live = mode === 'mp';
  netLeave();
  net.error = why;
  if (live && !screen) openMenu();
  if (live || screen === 'mpentry' || screen === 'lobby') screen = 'mp';
  if (live) toast(why);
}
function netMessage(data) {
  let m;
  try {
    m = JSON.parse(data);
  } catch {
    return;
  }
  if (!m || typeof m !== 'object') return;
  if (m.t === 'pong') {
    if (!Number.isFinite(m.c) || !Number.isFinite(m.s)) return;
    const rtt = performance.now() - m.c;
    // The quickest round trip measures the clock best. It ages, so drift gets corrected.
    if (rtt <= net.rtt) {
      net.rtt = rtt;
      net.offset = m.s + rtt / 2 - performance.now();
    } else net.rtt += 2;
  } else if (m.t === 'error') {
    netDrop(
      String(m.why ?? 'REFUSED')
        .toUpperCase()
        .replace(/[^A-Z0-9 .]/g, '')
        .slice(0, 40),
    );
  } else if (m.t === 'room') {
    net.state = 'room';
    net.error = '';
    net.id = m.you | 0;
    net.host = m.host | 0;
    net.code = String(m.code).replace(/\D/g, '').slice(0, 4);
    net.lan = (Array.isArray(m.lan) ? m.lan : []).filter((a) => /^\d{1,3}(\.\d{1,3}){3}$/.test(a)).slice(0, 3);
    net.port = Number.isInteger(m.port) && m.port > 0 && m.port < 65536 ? m.port : netPort;
    netClearPeers();
    for (const p of Array.isArray(m.peers) ? m.peers.slice(0, 8) : []) netAddPeer(p?.id, p?.info);
    net.me = { ready: false, state: 'lobby', time: null };
    net.racing = false;
    net.row = 6;
    mode = 'mp';
    screen = 'lobby';
    const given = netSetupFrom(m.setup);
    if (given) net.setup = given;
    netApplySetup();
    netTell();
  } else if (net.state !== 'room') return;
  else if (m.t === 'joined') {
    const p = netAddPeer(m.id, m.info);
    if (p) toast(p.info.name + ' JOINED');
  } else if (m.t === 'left') {
    const p = net.peers.get(m.id);
    p?.model?.release();
    net.peers.delete(m.id);
    if (Number.isInteger(m.host)) net.host = m.host;
    if (p) toast(p.info.name + ' LEFT');
  } else if (m.t === 'me') {
    const p = net.peers.get(m.from);
    if (p) p.info = netPeerInfo(m.info);
  } else if (m.t === 'setup') {
    const given = netSetupFrom(m.setup);
    if (!given) return;
    net.setup = given;
    // A player still on the last stage keeps it until they come back.
    if (net.racing) net.pending = true;
    else netApplySetup();
  } else if (m.t === 'start') {
    const given = netSetupFrom(m.setup);
    if (given) net.setup = given;
    netBegin(m.at, m.order);
  } else if (m.t === 's') netSnapshot(net.peers.get(m.from), m.d);
}
function netAddPeer(id, info) {
  if (!Number.isInteger(id) || id === net.id || net.peers.has(id) || net.peers.size >= 8) return null;
  const p = { id, info: netPeerInfo(info), body: null, rig: null, snap: null, at: 0, err: [0, 0, 0], heard: 0, stale: false, spray: null };
  net.peers.set(id, p);
  return p;
}

// ---- The room's stage ------------------------------------------------------
// The host's choice of seed for the chosen stage: a classic one, or a new road.
function netRoll() {
  const s = net.setup,
    reg = regionOf(s.region);
  s.seed = s.stage ? classicStages(reg)[s.stage - 1].seed : freshSeed();
}
// Load the room's stage if it is not the one already standing.
function netApplySetup() {
  const s = net.setup;
  if (!s) return;
  const reg = regionOf(s.region);
  region = reg;
  for (let tries = 0; tries < 6; tries++) {
    try {
      const weather = chooseWeather(s.seed, reg, s.sky, s.time);
      if (road.seed !== s.seed || road.region !== reg || road.weather !== weather || !race) loadStage(s.seed, reg, false, weather);
      else restart();
      break;
    } catch {
      // No safe road for this seed. Only the host may pick another.
      if (!netHosting() || s.stage) break;
      s.seed = freshSeed();
    }
  }
  ghost = null;
}
// Host: the setup changed. Load it here and tell the room.
function netShare() {
  netApplySetup();
  netSend({ t: 'setup', setup: net.setup });
}
function netHost() {
  const reg = road.region ?? region;
  net.setup = {
    mode: 'attack',
    region: reg.id,
    stage: 0,
    seed: (road.notes ? road.seed : freshSeed()) >>> 0,
    sky: save.opts.sky ?? 'auto',
    time: save.opts.time ?? 'auto',
  };
  netConnect({ t: 'host', info: netInfo(), setup: net.setup });
}
function netJoin(code) {
  netConnect({ t: 'join', code, info: netInfo() });
}
// The address friends open, on this network if the game was opened as localhost.
function netAddress() {
  const local = /^(localhost|127\.0\.0\.1|\[::1\])?$/.test(location.hostname);
  if (!local) return location.origin + location.pathname.replace(/index\.html$/, '');
  // From a copy on this machine, friends open the game the hosted server carries.
  if (net.hosted) return netHome.replace(/^ws/, 'http').replace(/mp$/, '');
  return 'http://' + (net.lan[0] ?? 'localhost') + ':' + net.port + '/';
}

// ---- A race ------------------------------------------------------------------
// Run `fn` with another player's car as the selected one, then put ours back.
function netAs(spec, fn) {
  const mine = chassis;
  chassis = spec;
  try {
    return fn();
  } finally {
    chassis = mine;
    fit();
  }
}
// Metres up the road from the start line. A tandem run lines up leader first.
const netSlot = (id) => (netTandem() ? (net.order.length - 1 - net.order.indexOf(id)) * netGap : 0);
// Host: start the race for everybody. Players who are not ready need a second press.
function netStartRace() {
  const waiting = [...net.peers.values()].filter((p) => !p.info.ready || p.info.state === 'race');
  if (waiting.length && performance.now() > net.armed) {
    net.armed = performance.now() + 2500;
    toast('WAITING FOR ' + waiting.map((p) => p.info.name).join(' ') + '.   AGAIN TO START ANYWAY');
    return;
  }
  net.armed = 0;
  // The lead of a tandem run passes down the room from one run to the next.
  const ids = [net.id, ...net.peers.keys()].sort((a, b) => a - b),
    k = net.round++ % ids.length;
  netSend({ t: 'start', order: ids.slice(k).concat(ids.slice(0, k)) });
}
// The start message: everybody goes to the line and GO falls at server time `at`.
function netBegin(at, order) {
  if (!Number.isFinite(at) || !net.setup) return;
  netApplySetup();
  const ids = [net.id, ...net.peers.keys()].sort((a, b) => a - b),
    listed = Array.isArray(order) ? order.filter((id) => ids.includes(id)) : [];
  net.order = [...new Set([...listed, ...ids])];
  net.goAt = at;
  net.racing = true;
  net.pending = false;
  net.ghostly = 0;
  net.ticks = 0;
  mode = 'mp';
  screen = null;
  restart();
  if (netTandem()) {
    car = startCar(netSlot(net.id));
    // Staggered starts and contact: not a time for the record book.
    tainted = true;
  }
  ghost = null;
  for (const p of net.peers.values()) {
    const spec = p.info.spec;
    p.info.state = 'race';
    p.info.time = null;
    p.info.ready = false;
    p.snap = null;
    p.at = 0;
    p.err = [0, 0, 0];
    p.stale = false;
    p.heard = performance.now();
    p.spray?.clear();
    netAs(spec, () => {
      p.body = startCar(netSlot(p.id));
      p.rig = rig;
    });
    p.body.vx = p.body.vz = 0;
    // The paint atlas is shared per chassis, but even two identical cars
    // can have different spoilers, wheels and bodywork.
    p.model?.release();
    p.model = p.info.parts && jdmModel(render, spec.id, p.info.parts);
    p.model?.recolor(liveries[spec.id][spec === chassis ? liveryIndex(chassis) : p.info.livery].paint);
    if (spec !== chassis) paintLivery(spec, p.info.livery);
  }
  net.me = { ready: false, state: 'race', time: null };
  netTell();
}
// Our own car's state for the others, with the server's time.
function netReport(c) {
  const r = (v, k = 1000) => Math.round(v * k) / k,
    front = c.wheels.find((w) => w.front),
    grass = c.wheels.reduce((sum, w) => sum + w.grass, 0) > c.wheels.length / 2;
  netSend({
    t: 's',
    d: [
      r(netStepNow(), 10),
      r(c.x),
      r(c.y),
      r(c.z),
      r(c.yaw, 10000),
      r(c.speed * sin(c.course)),
      r(c.speed * cos(c.course)),
      r(c.airborne ? c.vy : 0),
      r(c.turn, 10000),
      r(front?.angle ?? 0, 10000),
      r(c.roll, 10000),
      r(c.pitch, 10000),
      r(c.slide, 100),
      (c.braking ? 1 : 0) | (c.airborne ? 2 : 0) | (c.gear ? 0 : 4) | (grass ? 8 : 0) | (net.ghostly > 0 ? 16 : 0),
      r(c.near.s, 10),
      ...race.dent.map((v) => r(v, 100)),
    ],
  });
}
// A report from another car. The car stays where it is drawn and eases onto
// the new prediction, unless it jumped (a recovery), which it follows at once.
function netSnapshot(p, d) {
  if (!p || !p.body || !net.racing || !Array.isArray(d) || d.length < 15) return;
  if (!d.every((v) => Number.isFinite(v) && abs(v) < 1e12)) return;
  if (p.snap && d[0] <= (p.snap.hitAt ?? p.snap.t)) return;
  const s = { t: d[0], x: d[1], y: d[2], z: d[3], yaw: d[4], vx: d[5], vz: d[6], vy: d[7], w: d[8], steer: d[9], roll: d[10], pitch: d[11], slide: d[12], f: d[13] | 0, s: d[14] };
  // Compare at the moment the car was last drawn for, or every report would
  // add the time since then to the error and hold the car back.
  const b = p.body,
    age = clamp(((p.at || s.t) - s.t) / 1000, -0.1, 0.3),
    ex = b.x - (s.x + s.vx * age),
    ez = b.z - (s.z + s.vz * age);
  p.err = p.snap && hypot(ex, ez) < 6 ? [ex, ez, wrap(b.yaw - (s.yaw + s.w * age))] : [0, 0, 0];
  // Older clients send only the pose.
  if (d.length >= 25) s.dent = d.slice(15, 25).map((v) => clamp(v, 0, 1));
  p.snap = s;
  p.heard = performance.now();
}
// Predict the other half of the impact until a post-hit report arrives.
// Otherwise each physics tick hits the same incoming car again. Keep the
// original timestamp for packet age and pivot the prediction at contact.
function predictContact(p, hit) {
  const s = p.snap,
    age = clamp((p.at - s.t) / 1000, -0.1, 0.3),
    { dvx, dvz, dw } = hit.peer;
  s.x -= dvx * age + hit.nx * hit.depth / 2;
  s.z -= dvz * age + hit.nz * hit.depth / 2;
  s.yaw -= dw * age;
  s.vx += dvx;
  s.vz += dvz;
  s.w += dw;
  s.hitAt = max(s.t, p.at);
}
// Carry a remote car from its last report to now.
function netPose(p, now, dt) {
  const b = p.body,
    s = p.snap;
  if (!b || !s) return;
  const late = (now - s.t) / 1000,
    age = clamp(late, -0.1, 0.3),
    fade = exp(-9 * dt);
  p.at = now;
  // With no news for half a second the car is taken to have stopped where it is.
  p.stale = late > 0.5;
  for (let k = 0; k < 3; k++) p.err[k] *= fade;
  const x = s.x + s.vx * age + p.err[0],
    z = s.z + s.vz * age + p.err[1],
    back = s.f & 4 ? -1 : 1,
    moved = hypot(x - b.x, z - b.z);
  b.x = x;
  b.z = z;
  b.yaw = wrap(s.yaw + s.w * age + p.err[2]);
  const near = (b.near = road.nearest(x, z)),
    dir = b.yaw - near.yaw;
  b.groundPitch = near.grade * cos(dir) + near.bank * sin(dir);
  b.groundRoll = near.bank * cos(dir) - near.grade * sin(dir);
  b.airborne = !!(s.f & 2);
  b.y = b.airborne ? max(near.y, s.y + s.vy * age - (gravity * age * age) / 2) : near.y;
  b.vx = p.stale ? 0 : s.vx;
  b.vz = p.stale ? 0 : s.vz;
  b.turn = p.stale ? 0 : s.w;
  b.speed = back * hypot(b.vx, b.vz);
  if (abs(b.speed) > 1) b.course = atan2(back * b.vx, back * b.vz);
  b.roll = s.roll;
  b.pitch = s.pitch;
  b.slide = p.stale ? 0 : s.slide;
  b.braking = !!(s.f & 1);
  const turn = moved < 5 ? (back * moved) / p.info.spec.radius : 0;
  b.spin += turn;
  for (const w of b.wheels) {
    w.spin += turn;
    if (w.front) w.angle = clamp(s.steer, -1, 1);
    w.grass = s.f & 8 ? 1 : 0;
  }
}
// A remote car that can be hit: racing, heard from lately and not just recovered.
const netSolid = (p) =>
  netTandem() && !!p.snap && p.info.state === 'race' && !(p.snap.f & 16) && performance.now() - p.heard < 5000;
// Called for every physics tick, whatever the screen.
function netTick(dt) {
  if (!net.booted) {
    net.booted = true;
    // An invitation link: ?join=1234
    const code = query.get('join');
    if (/^\d{4}$/.test(code ?? '') && screen === 'menu') {
      screen = 'mp';
      netJoin(code);
    }
  }
  if (!net.racing || screen === 'lobby') return;
  const now = netStepNow(),
    tandem = netTandem();
  for (const p of net.peers.values()) {
    netPose(p, now, dt);
    if (!tandem || !p.body || !p.snap || p.info.state !== 'race') continue;
    // In a tandem run the other cars raise dust and knock the signs down too.
    p.spray ??= gravelSpray(render);
    p.spray.tick(p.body, dt);
    if (road.pieces && netSolid(p) && !p.stale) netAs(p.info.spec, () => brushPieces(p.body, p.body.vx, p.body.vz));
  }
}
const netStill = { gas: 0, brake: 0, steer: 0, hand: false, up: false, down: false };
// One tick of a multiplayer stage: tickSpecial with the room's start in place
// of the throttle, contact with the other cars, and our report to them.
function netSpecial(c, clock, controls, dt) {
  if (!net.racing) return tickSpecial(c, clock, controls, dt);
  let pedals = paused ? netStill : controls;
  if (clock.phase === 'ready' || clock.phase === 'countdown') {
    const left = (net.goAt - netNow()) / 1000;
    // The last three seconds are the countdown everybody sees and hears.
    if (clock.phase === 'ready') {
      if (left > 3) pedals = netStill;
      else clock.phase = 'countdown';
    }
    if (clock.phase === 'countdown') clock.countdown = clamp(left, 0, 3);
  }
  const before = clock.phase,
    penalty = clock.penalty,
    message = tickSpecial(c, clock, pedals, dt);
  // Put back on the road, the car passes through the others until it is clear of them.
  if (clock.penalty !== penalty) net.ghostly = 1.5;
  if (clock.phase === 'running' && netTandem()) {
    let touching = false;
    for (const p of net.peers.values()) {
      if (!netSolid(p)) continue;
      const hit = carContact(c, rig, p.body, p.info);
      if (!hit) continue;
      touching = true;
      if (net.ghostly <= 0) {
        applyContact(c, hit, clock, p.stale ? 1 : 0.5);
        if (!p.stale && hit.peer) predictContact(p, hit);
      }
    }
    if (net.ghostly > 0) net.ghostly = touching ? max(net.ghostly - dt, 0.2) : net.ghostly - dt;
  }
  if (before === 'running' && clock.phase === 'finished') {
    net.me.state = 'done';
    net.me.time = clock.splits.at(-1) ?? null;
    netReport(c);
    netTell();
  } else if (clock.phase !== 'finished' && net.ticks++ % 4 === 0) netReport(c);
  return message;
}
// Back from the stage to the room.
function netToLobby() {
  net.racing = false;
  net.me = { ready: false, state: 'lobby', time: null };
  screen = 'lobby';
  net.pending = false;
  // A fresh special is a new road for every race.
  if (netHosting() && !net.setup.stage) {
    netRoll();
    netShare();
  } else netApplySetup();
  netTell();
}

// ---- Drawing ---------------------------------------------------------------
const netInside = (p) => hypot(p.body.x - car.x, p.body.z - car.z) < 3;
// The other cars, after our own. Ghosts where they cannot be touched.
function netDraw(view) {
  if (!net.racing) return;
  const mine = chassis,
    mineRig = rig;
  try {
    for (const p of net.peers.values()) {
      if (!p.body || p.info.state === 'lobby') continue;
      const pale = !netSolid(p) && !(netTandem() && !p.snap && p.info.state === 'race');
      // A ghost standing in our own car, as on the start line, is left out.
      if (pale && netInside(p)) continue;
      chassis = p.info.spec;
      rig = p.rig ?? mineRig;
      if (pale) render.ghost(true);
      (p.model ?? models[chassis.id])(p.body, pale, p.snap?.dent ? p.snap : null);
      if (pale) render.ghost(false);
    }
  } finally {
    chassis = mine;
    rig = mineRig;
  }
  if (netTandem()) for (const p of net.peers.values()) if (p.info.state === 'race') p.spray?.draw(view.a);
}
// Everybody on the stage, best placed first: finishers by time, then by distance.
function netBoard() {
  const rows = [
    { you: true, name: netName(), spec: chassis, time: net.me.time, s: car.near.s, state: net.me.state },
    ...[...net.peers.values()].map((p) => ({
      name: p.info.name,
      spec: p.info.spec,
      time: p.info.state === 'done' ? p.info.time : null,
      s: p.snap?.s ?? 0,
      state: p.info.state,
    })),
  ];
  return rows.sort((a, b) => (a.time ?? Infinity) - (b.time ?? Infinity) || b.s - a.s);
}
// Over the stage HUD: names above the cars, the running order and the map.
function netOverlay(view) {
  if (!netRacing() || paused || !race || race.phase === 'finished' || race.phase === 'ready') return;
  for (const p of net.peers.values()) {
    const b = p.body;
    if (!b || p.info.state === 'lobby' || hypot(b.x - car.x, b.z - car.z) > 90 || (!netSolid(p) && netInside(p))) continue;
    const at = project(view, b.x, b.y + 1.72, b.z);
    if (!at) continue;
    const wide = typeWidth(p.info.name, 13);
    ribbon(at[0] - wide / 2 - 9, at[1] - 15, wide + 10, 19, panelColor);
    type(p.info.name, at[0], at[1], 13, gold, 'center', true);
  }
  const mine = car.near.s;
  netBoard().forEach((row, i) => {
    const y = 124 + i * 22;
    ribbon(14, y, 178, 20, row.you ? gold : panelColor);
    const color = row.you ? ink : cream,
      gap = Math.round(row.s - mine);
    type(String(i + 1), 34, y + 16, 13, color, 'right', true);
    type(row.name, 44, y + 16, 13, color, 'left', true);
    const right = row.time ? stamp(row.time) : row.state === 'lobby' ? 'OUT' : row.you ? '' : (gap > 0 ? '+' : '') + gap + ' M';
    type(right, 184, y + 16, 12, color, 'right');
  });
  if (race.phase !== 'running' || debugOn) return;
  // The same frame as stageMap in hud.js: our car at the centre, the road ahead up.
  ui.save();
  ui.translate(130, 420);
  ui.beginPath();
  ui.rect(-106, -129, 212, 40 + 129);
  ui.clip();
  const a = cos(car.near.yaw),
    b = sin(car.near.yaw);
  for (const p of net.peers.values()) {
    if (!p.body || !p.snap || p.info.state !== 'race') continue;
    const dx = p.body.x - car.x,
      dz = p.body.z - car.z,
      x = (dx * a - dz * b) * 0.73,
      y = -(dx * b + dz * a) * 0.73;
    hardDisc(ui, ink, x, y, 8);
    hardDisc(ui, hot, x, y, 5);
  }
  ui.restore();
}
// On the stage, in place of the solo start panel and results. True if it drew.
function netStageHUD() {
  if (mode !== 'mp' || !net.racing) return false;
  if (race.phase === 'ready') {
    ribbon(300, 150, 360, 74, panelColor);
    ribbon(300, 150, 360, 5, hot);
    type('GET READY', 480, 190, 29, gold, 'center', true);
    type(netModes[net.setup.mode] + '   /   ' + road.name, 480, 213, 13, cream, 'center', true);
    if (netTandem()) {
      const place = net.order.indexOf(net.id);
      ribbon(340, 228, 280, 24, ink);
      type(place ? 'YOU CHASE.   ' + place + ' AHEAD' : 'YOU LEAD', 480, 245, 13, cream, 'center', true);
    }
    return true;
  }
  if (race.phase !== 'finished') return false;
  const rows = netBoard();
  rect(ui, 'rgba(6,14,29,.46)', 0, 0, 960, 540);
  rect(ui, ink, 248, 81, 464, 376);
  rect(ui, gold, 248, 81, 464, 6);
  type(netTandem() ? 'TANDEM RUN' : 'TIME ATTACK', 278, 128, 29, gold, 'left', true);
  mouse.add(572, 97, 124, 38, 'replay');
  type((padMode ? 'R1' : 'V') + '   REPLAY', 682, 124, 13, cream, 'right', true);
  type(road.name + '   /   ' + (road.length / 1000).toFixed(2) + ' KM', 279, 154, 16);
  if (newRecord) {
    ribbon(lowres ? 588 : 560, 136, lowres ? 112 : 122, 22, hot);
    type(lowres ? 'NEW BEST' : 'NEW RECORD', lowres ? 648 : 623, 152, 13, cream, 'center', true);
  }
  const best = rows[0].time;
  rows.forEach((row, i) => {
    const y = 176 + i * 52,
      color = row.you ? gold : cream;
    if (row.you) rect(ui, 'rgba(255,218,38,.13)', 262, y, 436, 46);
    type(String(i + 1), 296, y + 31, 26, color, 'right', true);
    type(row.name, 314, y + 20, 20, color, 'left', true);
    type(row.spec.name, 314, y + 41, 11, '#9fb0c9');
    if (row.time) {
      type(stamp(row.time), 684, y + 20, 20, color, 'right');
      if (i) type('+' + (row.time - best).toFixed(3), 684, y + 41, 12, '#ff7754', 'right');
    } else
      type(
        row.state === 'lobby' ? 'DID NOT FINISH' : 'RACING   ' + Math.round(clamp(row.s / road.length, 0, 1) * 100) + ' %',
        684,
        y + 30,
        14,
        '#9fb0c9',
        'right',
      );
  });
  ribbon(263, 399, 425, 42, gold);
  mouse.add(263, 399, 433, 42, 'accept');
  type((padMode ? '×' : 'ENTER') + '   BACK TO THE LOBBY', 480, 427, 18, ink, 'center', true);
  return true;
}
// The multiplayer menu, the code and name entry, and the lobby. True if it drew.
function netHUD() {
  if (screen === 'mp') {
    sheet(24, 150, 400, 256, 'MULTIPLAYER', net.state === 'connecting' ? 'CONNECTING …' : '');
    ['HOST A RACE', 'JOIN A RACE', 'DRIVER'].forEach((s, i) => {
      const y = 200 + i * 44,
        on = i === net.pick;
      mouse.add(32, y, 388, 40, 'accept', () => net.pick = i);
      if (on) ribbon(32, y, 380, 38, gold);
      type(s, 52, y + 27, 21, on ? ink : cream, 'left', true);
      if (i === 2) type(netName(), 396, y + 27, 21, on ? ink : gold, 'right', true);
    });
    const about = [
      'OPEN A ROOM AND GIVE YOUR FRIENDS ITS CODE.',
      "TYPE THE FOUR-DIGIT CODE OF A FRIEND'S ROOM.",
      'THREE CHARACTERS SHOWN ABOVE YOUR CAR.',
    ][net.pick];
    type(net.error || about, 41, 356, 12, net.error ? (net.state === 'connecting' ? gold : '#ff7754') : '#c7daee');
    type('TIME ATTACK: GHOSTS, NO CONTACT.   TANDEM: SOLID CARS.', 41, 384, 12, '#c7daee');
    prompts(['×', 'ENTER', 'SELECT'], ['D-PAD', '↑ ↓', 'CHOOSE'], ['○', '⌫', 'BACK']);
    return true;
  }
  if (screen === 'mpentry') {
    const e = netEntry,
      n = e.chars.length;
    sheet(24, 170, 70 + n * 46, 200, e.title);
    for (let i = 0; i < n; i++) {
      const x = 52 + i * 46,
        on = i === e.cursor;
      mouse.digit(x - 2, 211, 42, 86, () => e.cursor = i);
      rect(ui, on ? gold : '#22304f', x, 228, 38, 52);
      type(e.chars[i], x + 19, 266, 32, on ? ink : cream, 'center', true);
      if (on) {
        poly(ui, gold, x + 19, 215, x + 10, 224, x + 28, 224);
        poly(ui, gold, x + 19, 293, x + 10, 284, x + 28, 284);
      }
    }
    type(padMode ? 'D-PAD  ◄ ►  MOVE      ▲ ▼  CHANGE' : '←  →  MOVE      ↑  ↓  CHANGE      OR TYPE', 41, 330, 12, '#c7daee');
    type(e.note, 41, 352, 12, '#c7daee');
    prompts(['×', 'ENTER', e.go], ['○', '⌫', 'BACK']);
    return true;
  }
  if (screen !== 'lobby') return false;
  const s = net.setup,
    host = netHosting(),
    reg = regionOf(s.region);
  sheet(24, 104, 372, 360, 'ROOM ' + net.code, host ? 'YOU HOST' : '');
  const sayWeather = (id) => (id === 'auto' ? 'ANY' : id === 'day' ? 'DAY' : conditions[id].name);
  const rows = [
    ['MODE', netModes[s.mode]],
    ['RALLY', reg.name + '   /   ' + reg.surface],
    ['STAGE', s.stage ? 'SS' + s.stage + '   ' + road.name : 'FRESH SPECIAL'],
    ['WEATHER', sayWeather(s.sky ?? 'auto')],
    ['TIME OF DAY', sayWeather(s.time ?? 'auto')],
    ['CAR', chassis.name],
  ];
  rows.forEach(([name, value], i) => {
    const y = 148 + i * 30,
      on = i === net.row,
      mine = host || i === 5;
    if (mine) mouse.adjust(32, y, 364, 29, 378 - typeWidth(value + '   ►', 13), () => net.row = i);
    if (on) ribbon(32, y, 356, 26, gold);
    type(name, 46, y + 18, 13, on ? ink : mine ? cream : '#7d8aa3', 'left', true);
    type((on ? '◄   ' : '') + value + (on ? '   ►' : ''), 378, y + 18, 13, on ? ink : mine ? gold : '#9fb0c9', 'right', true);
  });
  const go = host ? 'START THE RACE' : net.me.ready ? 'READY.   WAITING FOR THE HOST' : 'PRESS WHEN READY',
    on = net.row === 6;
  mouse.add(32, 332, 364, 32, 'accept', () => net.row = 6);
  mouse.add(32, 414, 356, 34, 'share');
  mouse.add(16, 517, 280, 23, 'share');
  ribbon(32, 332, 356, 32, on ? gold : ink);
  type(go, 214, 354, 15, on ? ink : cream, 'center', true);
  type(
    s.mode === 'tandem' ? 'SOLID CARS. START IN LINE, LEADER IN FRONT.' : 'GHOSTS, NO CONTACT. ONE START LINE FOR ALL.',
    41,
    386,
    12,
    '#c7daee',
  );
  type(
    road.name + '   ' + (road.length / 1000).toFixed(2) + ' KM   ' + (road.sky?.name ?? ''),
    41,
    406,
    12,
    '#c7daee',
  );
  type('INVITE   ' + netAddress().replace(/^https?:\/\//, '').replace(/\/$/, ''), 41, 436, 12, gold, 'left', true);
  type('CODE ' + net.code, 380, 436, 12, gold, 'right', true);
  sheet(408, 104, 300, 360, 'DRIVERS', net.peers.size + 1 + ' / 4');
  const people = [{ id: net.id, info: { ...net.me, name: netName(), spec: chassis }, you: true }, ...net.peers.values()].sort(
    (a, b) => a.id - b.id,
  );
  people.slice(0, 5).forEach((p, i) => {
    const y = 148 + i * 48,
      color = p.you ? gold : cream,
      info = p.info;
    if (p.you) rect(ui, 'rgba(255,218,38,.13)', 416, y, 284, 44);
    type(info.name, 430, y + 22, 19, color, 'left', true);
    type(info.spec.name, 430, y + 38, 11, '#9fb0c9');
    const status =
      info.state === 'race'
        ? 'RACING'
        : info.state === 'done'
          ? stamp(info.time ?? 0)
          : p.id === net.host
            ? 'HOST'
            : info.ready
              ? 'READY'
              : 'NOT READY';
    type(status, 692, y + 22, 13, status === 'NOT READY' ? '#ff7754' : color, 'right', true);
  });
  const extra = host && !s.stage ? [['△', 'N', 'NEW ROAD']] : [];
  prompts(['×', 'ENTER', host ? 'START' : 'READY'], ['D-PAD', 'ARROWS', 'ROW  /  CHANGE'], ...extra, ['○', '⌫', 'LEAVE']);
  ui.shadowColor = ink;
  ui.shadowBlur = 3;
  type((padMode ? 'CREATE' : 'L') + '   COPY THE INVITATION LINK', 24, 533, 12, cream, 'left', true);
  ui.shadowBlur = 0;
  return true;
}

// ---- Controls --------------------------------------------------------------
function netOpenEntry(title, text, alphabet, note, go, done) {
  netEntry = { title, chars: text.split(''), alphabet, cursor: 0, note, go, done };
  screen = 'mpentry';
}
// Menu and race commands that belong to multiplayer. True if the key was taken.
function netCommand(key) {
  const turn = key === 'left' ? -1 : key === 'right' ? 1 : 0,
    move = key === 'up' ? -1 : key === 'down' ? 1 : 0;
  if (screen === 'mp') {
    net.pick = (net.pick + move + 3) % 3;
    if (key === 'back' || key === 'pause') {
      netLeave();
      screen = 'menu';
    } else if (key === 'accept' && net.state !== 'connecting') {
      net.error = '';
      if (net.pick === 0) netHost();
      else if (net.pick === 1)
        netOpenEntry('JOIN A RACE', net.code.padEnd(4, '0').slice(0, 4), '0123456789', 'THE HOST SEES THE CODE IN THEIR LOBBY.', 'JOIN', (code) => {
          screen = 'mp';
          netJoin(code);
        });
      else
        netOpenEntry('DRIVER', netName(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 'YOUR NAME ABOVE YOUR CAR AND ON THE BOARD.', 'SAVE', (name) => {
          save.opts.name = name;
          persist();
          screen = 'mp';
        });
    }
    return true;
  }
  if (screen === 'mpentry') {
    const e = netEntry,
      n = e.chars.length;
    if (key === 'back' || key === 'pause') screen = 'mp';
    else if (key === 'accept') e.done(e.chars.join(''));
    else if (turn) e.cursor = (e.cursor + turn + n) % n;
    else if (move) {
      const k = e.alphabet.indexOf(e.chars[e.cursor]);
      e.chars[e.cursor] = e.alphabet[(k - move + e.alphabet.length) % e.alphabet.length];
    }
    return true;
  }
  if (screen === 'lobby') {
    const host = netHosting(),
      s = net.setup,
      allowed = host ? [0, 1, 2, 3, 4, 5, 6] : [5, 6];
    if (!allowed.includes(net.row)) net.row = 6;
    if (move) net.row = allowed[(allowed.indexOf(net.row) + move + allowed.length) % allowed.length];
    if (key === 'back' || key === 'pause') {
      netLeave();
      screen = 'mp';
    } else if (turn && net.row === 0) {
      s.mode = s.mode === 'attack' ? 'tandem' : 'attack';
      netSend({ t: 'setup', setup: s });
    } else if (turn && net.row === 1) {
      s.region = regions[(regions.indexOf(regionOf(s.region)) + turn + regions.length) % regions.length].id;
      netRoll();
      netShare();
    } else if (turn && net.row === 2) {
      s.stage = (s.stage + turn + 5) % 5;
      netRoll();
      netShare();
    } else if (turn && (net.row === 3 || net.row === 4)) {
      // Remembered as the host's own choice for the next room and Quick Rally.
      const [name, list] = net.row === 3 ? ['sky', skyChoices] : ['time', timeChoices];
      s[name] = list[(list.indexOf(s[name] ?? 'auto') + turn + list.length) % list.length];
      save.opts[name] = s[name];
      persist();
      netShare();
    } else if (turn && net.row === 5) {
      restart(turn);
      ghost = null;
      netTell();
    } else if (key === 'next' && host && !s.stage) {
      netRoll();
      netShare();
      toast('NEW ROAD');
    } else if (key === 'accept') {
      if (host) netStartRace();
      else {
        net.me.ready = !net.me.ready;
        netTell();
      }
    } else if (key === 'share') {
      const url = netAddress() + '?join=' + net.code,
        fallback = () => toast('CODE ' + net.code + '   AT   ' + netAddress().replace(/^https?:\/\//, ''));
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(() => toast('INVITATION LINK COPIED'), fallback);
      else fallback();
    }
    return true;
  }
  if (screen || mode !== 'mp' || !net.racing) return false;
  // On the stage: pausing and the camera work as ever, nothing restarts the run.
  if (key === 'pause' || paused || key === 'view') return false;
  const done = race?.phase === 'finished';
  if (done && (key === 'accept' || key === 'back')) netToLobby();
  else if (done && key === 'replay' && !startReplay(tape)) toast('RUN TOO SHORT TO REPLAY');
  return true;
}
// Typing a code or a name. Taken before the game's own keys, so that letters
// which are shortcuts elsewhere (G, L, N …) are only letters here.
window.addEventListener(
  'keydown',
  (e) => {
    if (screen !== 'mpentry' || !netEntry || e.metaKey || e.ctrlKey || e.altKey) return;
    const digit = /^(Digit|Numpad)\d$/.test(e.code) ? e.code.at(-1) : '',
      ch = digit || (e.key.length === 1 ? e.key.toUpperCase() : '');
    if (!digit && !/^Key[A-Z]$/.test(e.code) && !netEntry.alphabet.includes(ch)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    padMode = false;
    if (e.repeat || !netEntry.alphabet.includes(ch)) return;
    netEntry.chars[netEntry.cursor] = ch;
    netEntry.cursor = min(netEntry.chars.length - 1, netEntry.cursor + 1);
  },
  true,
);
